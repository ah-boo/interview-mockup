// 새 구상(docs/20261204)의 신입 사전 리포트 · 질문 묶음 DB: 표 2개의 칸을 한 곳(아래 TABLES)에 적고
// 설계 문서의 "표별 칸" 절(docs/20261204/new-grad-generation-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/new-grad-generation-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-newgrad-generation-20261204.js
// 공통 규칙(채용 시즌 키, 끝 다섯 칸, SYSTEM)은 신입 지원자 DB(tools/db/build-newgrad-20261204.js)와 같다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const TS = 'TIMESTAMP'
const N = (p) => `NUMBER(${p})`
const YN = (c) => `${c} IN ('Y', 'N')`
const CAUSES = "'FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'"

const REC = ['recruitment_id', V(20), 'N', '채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-db.md` 3.1)']
const APP = ['applicant_number', V(20), 'N', '접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번)']
// 시도 칸 셋(2.1)
const ATTEMPT = [
  ['attempt_count', N(2), 'N', '이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다(2.1). 최대는 서버 설정(임시 3번)'],
  ['last_attempted_at', TS, 'N', '마지막으로 시도를 시작한 때. 처음에는 등록일과 같다. 만드는 중이 오래 끝나지 않는 줄을 찾는 데 쓴다'],
  ['next_attempt_at', TS, 'Y', '다음에 다시 시도할 때. 다시 시도 기다림(`RETRY`)일 때만 채운다'],
]
const AFTER = [
  ['failure_reason', V(1000), 'Y', '실패 까닭. 다시 시도 기다림 · 실패면 마지막 오류. 질문 묶음은 개수 부족의 까닭도 적는다'],
  ['ai_model_name', V(100), 'Y', '만들 때 쓴 AI 모델 이름. 시작하기 전에 실패했으면 NULL'],
  ['creation_cause', V(30), 'N', '만든 까닭. `FIRST`(처음) · `APPLICANT_INFO_CHANGED`(지원자 정보가 바뀜) · `MANUAL`(사람이 다시 만들기를 누름)'],
  ['is_current', V(1), 'N', '지금 쓰는 줄인가. 다 만든 줄만 `Y` 가 될 수 있다(2.2의 1번)'],
  ['needs_regeneration', V(1), 'N', '다시 만들 것인가(2.3의 2번)'],
  ['needs_regeneration_cause', V(30), 'Y', '다시 만들 까닭. 만든 까닭과 같은 값'],
  ['generated_at', TS, 'Y', '다 만든 때. 결과가 나오면 채운다'],
]
const RETRY_CHECK = (s) => `(${s} = 'RETRY' AND next_attempt_at IS NOT NULL) OR (${s} <> 'RETRY' AND next_attempt_at IS NULL)`
const COMMON_CHECKS = [
  'attempt_count >= 1',
  `creation_cause IN (${CAUSES})`,
  `needs_regeneration_cause IS NULL OR needs_regeneration_cause IN (${CAUSES})`,
  YN('is_current'),
  YN('needs_regeneration'),
]

// 칸: [이름, 형식, NULL 가능(Y/N), 뜻]
const TABLES = [
  {
    name: 'new_grad_pre_interview_report',
    title: '사전 리포트',
    desc: '신입 지원자 한 명의 사전 리포트를 한 번 만든 것. 다시 만들면 새 줄, 다시 시도하면 같은 줄을 고친다.',
    sequence: true,
    cols: [
      ['id', N(19), 'N', '기본 키. `new_grad_pre_interview_report_sequence` 로 매긴다'],
      REC,
      APP,
      ['generation_status', V(20), 'N', '상태. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `SUCCEEDED`(만들어짐) · `FAILED`(실패)'],
      ...ATTEMPT,
      ['content', 'CLOB', 'Y', '사전 리포트 전체(JSON 하나). 모양은 `../20261201/` 3.27과 같다. 다 만들기 전 · 실패는 NULL'],
      ...AFTER,
    ],
    checks: [
      "generation_status IN ('RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED')",
      RETRY_CHECK('generation_status'),
      "is_current = 'N' OR generation_status = 'SUCCEEDED'",
      ...COMMON_CHECKS,
      "needs_regeneration = 'N' OR needs_regeneration_cause IS NOT NULL",
    ],
    fks: [],
    fnUniques: [{ suffix: 'current', cols: ['recruitment_id', 'applicant_number'] }],
    indexes: [['recruitment_id', 'applicant_number'], ['generation_status', 'next_attempt_at']],
    notes: [
      '- 함수 유니크 인덱스 `current`: 지금 쓰는 줄은 (시즌, 접수번호)마다 하나(지운 줄은 세지 않는다).',
      '- 찾기용 인덱스: (`recruitment_id`, `applicant_number`) 지원자의 리포트 찾기, (`generation_status`, `next_attempt_at`) 다시 시도할 줄 찾기(2.1의 7번).',
    ],
  },
  {
    name: 'new_grad_question_set',
    title: '질문 묶음',
    desc: '신입 지원자 한 명 × 면접 종류 하나의 질문을 한 번 만든 것. 기본 묶음(관리자 · 저녁 자동 생성)과 면접위원 묶음을 `creator_kind` 로 나눈다. 질문 한 줄은 `../20261201/` 3.29가 이 `id` 를 가리킨다.',
    sequence: true,
    cols: [
      ['id', N(19), 'N', '기본 키. `new_grad_question_set_sequence` 로 매긴다'],
      REC,
      ['interview_kind_code', V(30), 'N', '면접 종류 코드 `PERSONALITY`(인성 면접) · `JOB`(직무 면접). 코드 그룹 `NEW_GRAD_INTERVIEW_KIND`(codes.md 2.5)'],
      APP,
      ['creator_kind', V(20), 'N', '만든 쪽. `DEFAULT`(기본) · `INTERVIEWER`(면접위원)'],
      ['interviewer_employee_number', V(30), 'Y', '면접위원 묶음을 만든 면접위원의 사번(사내 유저 표, 외래 키 없음). 기본 묶음은 NULL'],
      ['persona_id', N(19), 'Y', '만들 때 쓴 페르소나 → `persona.id`. NULL = 페르소나 없이. 외래 키는 페르소나 표를 다시 정할 때 건다'],
      ['pre_interview_report_id', N(19), 'Y', '만들 때 쓴 사전 리포트 → `new_grad_pre_interview_report.id`. 리포트가 실패했으면 NULL'],
      ['regeneration_scope', V(20), 'N', '만든 범위. `ALL`(전체. 처음 · 저녁 자동 생성도) · `SELECTED`(고른 질문만, `../20261201/` 3.26의 6번)'],
      ['base_question_set_id', N(19), 'Y', '고른 질문만 다시 만들 때 바탕 묶음 → `new_grad_question_set.id`. `ALL` 이면 NULL'],
      ['target_question_count', N(2), 'N', '목표 질문 수(1~10). 만들기 시작할 때 질문 준비의 최대 질문 수를 옮겨 적는다'],
      ['generation_result', V(20), 'N', '상태 · 결과. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `OK`(정상) · `SHORT`(개수 부족) · `FALLBACK`(대체 질문이 들어감) · `FAILED`(실패)'],
      ...ATTEMPT,
      ...AFTER,
    ],
    checks: [
      "interview_kind_code IN ('PERSONALITY', 'JOB')",
      "creator_kind IN ('DEFAULT', 'INTERVIEWER')",
      "(creator_kind = 'DEFAULT' AND interviewer_employee_number IS NULL) OR (creator_kind = 'INTERVIEWER' AND interviewer_employee_number IS NOT NULL)",
      "regeneration_scope IN ('ALL', 'SELECTED')",
      "(regeneration_scope = 'ALL' AND base_question_set_id IS NULL) OR (regeneration_scope = 'SELECTED' AND base_question_set_id IS NOT NULL)",
      'target_question_count BETWEEN 1 AND 10',
      "generation_result IN ('RUNNING', 'RETRY', 'OK', 'SHORT', 'FALLBACK', 'FAILED')",
      RETRY_CHECK('generation_result'),
      "is_current = 'N' OR generation_result IN ('OK', 'SHORT', 'FALLBACK')",
      ...COMMON_CHECKS,
      "needs_regeneration = 'N' OR (creator_kind = 'DEFAULT' AND needs_regeneration_cause IS NOT NULL)",
    ],
    fks: [
      ['pre_interview_report_id', 'new_grad_pre_interview_report', 'id'],
      ['base_question_set_id', 'new_grad_question_set', 'id'],
    ],
    fnUniques: [{ suffix: 'current', cols: ['recruitment_id', 'interview_kind_code', 'applicant_number'], nvl: 'interviewer_employee_number' }],
    indexes: [['recruitment_id', 'interview_kind_code', 'applicant_number'], ['generation_result', 'next_attempt_at'], ['pre_interview_report_id'], ['base_question_set_id'], ['persona_id']],
    notes: [
      '- 함수 유니크 인덱스 `current`: 지금 쓰는 묶음은 (시즌, 면접 종류, 접수번호, 만든 면접위원)마다 하나(기본 묶음은 사번 자리를 `-` 로 센다. 지운 줄은 세지 않는다).',
      '- 찾기용 인덱스: (`recruitment_id`, `interview_kind_code`, `applicant_number`) 면접의 묶음 찾기, (`generation_result`, `next_attempt_at`) 다시 시도할 줄 찾기, 외래 키 칸 `pre_interview_report_id` · `base_question_set_id` · `persona_id`.',
      '- 지원자 일정과는 (시즌, 면접 종류, 접수번호) 글자로 잇는다(외래 키 없음).',
      '- 잠기는 때 · 만든 결과를 가르는 기준 · 고른 질문만 다시 만들기는 `../20261201/` 3.26 · 3.28 그대로다.',
    ],
  },
]

// 끝 다섯 칸(신입 지원자 DB와 같다)
const tail = () => [
  ['is_deleted', V(1), 'N', '삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값)'],
  ['created_by', V(30), 'N', '등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 `SYSTEM`'],
  ['created_at', TS, 'N', '등록일. 만들기 시작한 때'],
  ['updated_by', V(30), 'N', '수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 `SYSTEM`'],
  ['updated_at', TS, 'N', '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다'],
]
const DEFAULTS = { is_deleted: "'N'", is_current: "'N'", needs_regeneration: "'N'", attempt_count: '1' }
const CHECK_DELETED = YN('is_deleted')
const allCols = (t) => [...t.cols, ...tail()]

for (const t of TABLES) {
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
  const names = [t.name, `${t.name}_primary_key`, `${t.name}_sequence`, ...t.fks.map(([c]) => `${t.name}_${c}_foreign_key`), ...t.indexes.map((ix) => `${t.name}_${ix.join('_')}_index`)]
  for (const n of names) if (n.length > 128) throw new Error(`이름이 깁니다: ${n}`)
}

const fnExpr = (f) => {
  const when = "is_current = 'Y' AND is_deleted = 'N'"
  const parts = f.cols.map((c) => `CASE WHEN ${when} THEN ${c} END`)
  if (f.nvl) parts.push(`CASE WHEN ${when} THEN NVL(${f.nvl}, '-') END`)
  return parts.join(', ')
}

// ---- 문서 절 ----
const md = []
TABLES.forEach((t, i) => {
  md.push(`### 3.${i + 1} \`${t.name}\` — ${t.title}`, '', t.desc, '')
  md.push('| 칸 | 형식 | NULL | 기본값 | 뜻 |', '|---|---|---|---|---|')
  for (const [c, ty, nl, m] of allCols(t)) md.push(`| \`${c}\` | ${ty} | ${nl} | ${DEFAULTS[c] ? `\`${DEFAULTS[c]}\`` : ''} | ${m} |`)
  md.push('')
  md.push('- 제약:', '  - 기본 키 `id`')
  for (const c of [CHECK_DELETED, ...t.checks]) md.push(`  - \`CHECK (${c})\``)
  md.push(`- 외래 키: ${['`recruitment_id` → `new_grad_recruitment.recruitment_id`', ...t.fks.map(([c, rt, rc]) => `\`${c}\` → \`${rt}.${rc}\``)].join(', ')}.`)
  md.push(...t.notes, '')
})
const DOC = path.join(__dirname, '../../docs/20261204/new-grad-generation-db.md')
const BEGIN = '<!-- 표별 칸: tools/db/build-newgrad-generation-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표별 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const sql = [
  '-- 새 구상(docs/20261204/new-grad-generation-db.md)의 신입 사전 리포트 · 질문 묶음 표 2개. Oracle 19c.',
  '-- tools/db/build-newgrad-generation-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 채용 시즌(new_grad_recruitment)은 new-grad-db.sql 이 먼저 만든다.',
  '',
]
for (const t of TABLES) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  sql.push(`-- ${t.title}`, `CREATE TABLE ${t.name} (`)
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name}_primary_key PRIMARY KEY (id)`)
  ;[CHECK_DELETED, ...t.checks].forEach((c, k) => lines.push(`  CONSTRAINT ${t.name}_check_${k + 1} CHECK (${c})`))
  sql.push(lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${t.title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`)
  sql.push(`CREATE SEQUENCE ${t.name}_sequence START WITH 1 INCREMENT BY 1;`)
  sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);`)
  for (const [c, rt, rc] of t.fks) sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_${c}_foreign_key FOREIGN KEY (${c}) REFERENCES ${rt}(${rc});`)
  for (const f of t.fnUniques) sql.push(`CREATE UNIQUE INDEX ${t.name}_${f.suffix}_unique ON ${t.name} (${fnExpr(f)});`)
  for (const ix of t.indexes) sql.push(`CREATE INDEX ${t.name}_${ix.join('_')}_index ON ${t.name} (${ix.join(', ')});`)
  sql.push('')
}
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/new-grad-generation-db.sql'), sql.join('\n'))
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))

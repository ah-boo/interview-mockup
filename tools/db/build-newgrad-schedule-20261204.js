// 새 구상(docs/20261204)의 신입 면접 일정 DB: 표 4개의 칸을 한 곳(아래 TABLES)에 적고
// 설계 문서의 "표별 칸" 절(docs/20261204/new-grad-schedule-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/new-grad-schedule-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-newgrad-schedule-20261204.js
// 원본 항목 이름은 docs/20261204/upload-items.md 의 "면접" 절(임원면접(지원자) 10개, 면접위원(면접관) 14개) 그대로다.
// 공통 규칙(채용 시즌 키, 끝 다섯 칸, SYSTEM)은 신입 지원자 DB(tools/db/build-newgrad-20261204.js)와 같다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const TS = 'TIMESTAMP'
const N = (p, s) => (s === undefined ? `NUMBER(${p})` : `NUMBER(${p},${s})`)
const KIND = "interview_kind_code IN ('PERSONALITY', 'JOB')"

const REC = ['recruitment_id', V(20), 'N', '채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-db.md` 3.1)', '-']
const KIND_COL = ['interview_kind_code', V(30), 'N', '면접 종류 코드 `PERSONALITY`(인성 면접) · `JOB`(직무 면접). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정)', '(넣은 칸)']

// 칸: [이름, 형식, NULL 가능(Y/N), 뜻, 원본 항목]
const TABLES = [
  {
    name: 'new_grad_schedule_upload',
    title: '일정 올린 기록',
    desc: '일정 파일을 올리거나 화면에서 조를 고칠 때마다 한 줄. 화면의 일정 파일 네 칸(인성 · 직무 × 지원자 일정 · 면접위원)에 "누가 언제 어떤 파일을 올렸나"를 보여 준다. 다른 표는 이 표를 가리키지 않는다(신입 지원자 DB와 같다).',
    pk: ['schedule_upload_id'],
    sequence: 'new_grad_schedule_upload_sequence',
    cols: [
      ['schedule_upload_id', N(19), 'N', '기본 키. 시퀀스 `new_grad_schedule_upload_sequence` 로 매긴다', '-'],
      REC,
      KIND_COL,
      ['change_kind', V(30), 'N', '무엇을 했나. `APPLICANT_SCHEDULE_FILE`(지원자 일정 파일) · `INTERVIEWER_SCHEDULE_FILE`(면접위원 파일) · `GROUP_EDIT`(화면에서 조 고치기)', '-'],
      ['file_name', V(300), 'Y', '올린 파일 이름. 조 고치기는 NULL', '-'],
      ['group_code', V(30), 'Y', '고친 조의 평가위원조 코드. 파일 올리기는 NULL', '-'],
      ['row_count', N(10), 'N', '바뀐 줄 수(파일에서 읽은 줄 수. 조 고치기는 그 조의 지원자 + 면접위원 수)', '-'],
      ['kept_group_count', N(10), 'N', '면접일이 지나 그대로 둔 조 수. 조 고치기는 0', '-'],
    ],
    checks: [
      "change_kind IN ('APPLICANT_SCHEDULE_FILE', 'INTERVIEWER_SCHEDULE_FILE', 'GROUP_EDIT')",
      KIND,
      "(change_kind = 'GROUP_EDIT' AND group_code IS NOT NULL AND file_name IS NULL) OR (change_kind <> 'GROUP_EDIT' AND file_name IS NOT NULL AND group_code IS NULL)",
    ],
    indexes: [['recruitment_id', 'change_kind', 'created_at']],
    notes: [
      '- 등록아이디 · 등록일 = 올리거나 고친 관리자 · 때. 이 표는 기록이라 고치지 않으므로 수정아이디 · 수정일은 늘 등록 값과 같다.',
      '- 파일 전체가 거절된 올리기(마감한 시즌의 409 `SEASON_CLOSED` 포함)는 남기지 않는다.',
      '- 찾기용 인덱스 (`recruitment_id`, `change_kind`, `created_at`): 시즌의 칸마다 가장 최근 줄.',
    ],
    skipped: [],
  },
  {
    name: 'new_grad_interviewer_group',
    title: '평가위원조',
    desc: '조 하나에 한 줄. 조의 면접일과 동시 수정 막기용 번호를 둔다. 조에서 지원자를 모두 빼도 조는 남는다.',
    pk: ['recruitment_id', 'interview_kind_code', 'group_code'],
    cols: [
      REC,
      KIND_COL,
      ['group_code', V(30), 'N', '평가위원조 코드. 같은 시즌 · 같은 면접 종류 안에서 겹치지 않는다(인성 A1과 직무 A1은 다른 조)', '평가위원조'],
      ['interview_at', TS, 'Y', '면접일(그날 00:00). 지원자 일정 파일의 면접일자에서 정한다. 면접위원 파일만 들어와 아직 모르면 NULL', '면접일자'],
      ['version', N(10), 'N', '고칠 때마다 1씩 늘린다. 두 사람이 같은 조를 함께 고치면 뒤의 사람을 409 `SCHEDULE_CHANGED` 로 막는다', '-'],
    ],
    checks: [KIND],
    notes: [
      '- 다른 표와는 (`recruitment_id`, `interview_kind_code`, `group_code`) 글자로 잇는다(외래 키 없음).',
    ],
    skipped: [],
  },
  {
    name: 'new_grad_applicant_schedule',
    title: '지원자 일정',
    desc: '지원자 한 명이 면접 종류마다 어느 조의 몇 번째인지. 지원자 일정 파일(임원면접(지원자))과 화면의 조 고치기가 채운다.',
    file: '임원면접(지원자)(10개)',
    pk: ['recruitment_id', 'interview_kind_code', 'applicant_number'],
    cols: [
      REC,
      KIND_COL,
      ['applicant_number', V(20), 'N', '접수번호. 같은 시즌 · 같은 면접 종류 안에서 겹치지 않는다(지원자는 면접 종류마다 한 조)', '접수번호'],
      ['group_code', V(30), 'N', '평가위원조 코드', '평가위원조'],
      ['interview_order', N(5), 'N', '조 안의 순번(1부터). 파일의 "평가조"로 본다 **(확인 필요)**', '평가조'],
      ['time_slot', V(10), 'Y', '시각. 지금은 `AM`(오전) · `PM`(오후)로 본다 **(확인 필요: 실제 시각일 수 있다)**. 저장하고 엑셀로 돌려주기만 한다', '시각'],
      ['file_applicant_name', V(50), 'Y', '파일에 적힌 이름. 신입 지원자 표에 그 접수번호가 없을 때만 화면 · 내려받는 엑셀에 쓴다. 조 고치기로 넣은 지원자는 NULL', '한글성명'],
    ],
    checks: [KIND, "time_slot IS NULL OR time_slot IN ('AM', 'PM')"],
    uniques: [['recruitment_id', 'interview_kind_code', 'group_code', 'interview_order']],
    notes: [
      '- 유니크 (`recruitment_id`, `interview_kind_code`, `group_code`, `interview_order`): 조 안에서 순번이 겹치지 않는다. 조로 찾을 때도 쓰인다.',
      '- 신입 지원자 표와는 (채용 시즌, 접수번호), 평가위원조와는 (채용 시즌, 면접 종류, 조 코드) 글자로 잇는다. 신입 지원자 표에 없는 접수번호도 받는다.',
    ],
    skipped: [['NO.', '줄 번호라 저장하지 않는다'], ['부문 · 직군 · 전공계열', '저장하지 않는다(신입 지원자 표 · 기본사항에 있다). **(확인 필요: 일단 저장할지)**'], ['면접일자', '평가위원조 표에 둔다(조마다 하나)']],
  },
  {
    name: 'new_grad_interviewer_schedule',
    title: '면접위원 일정',
    desc: '면접위원 한 명이 면접 종류마다 어느 조에 들었는지. 면접위원 파일(면접위원(면접관))과 화면의 조 고치기가 채운다.',
    file: '면접위원(면접관)(14개)',
    pk: ['recruitment_id', 'interview_kind_code', 'group_code', 'employee_number'],
    cols: [
      REC,
      KIND_COL,
      ['group_code', V(30), 'N', '평가위원조 코드', '평가위원조'],
      ['employee_number', V(30), 'N', '사번 → 사내 유저 표(외래 키 없음)', '사번'],
      ['knox_id', V(50), 'Y', '녹스아이디', 'KnoxID'],
    ],
    checks: [KIND],
    indexes: [['employee_number']],
    notes: [
      '- 찾기용 인덱스 `employee_number`: 내가 맡은 조 찾기(진행 중이고 지우지 않은 시즌의 줄만 쓴다).',
      '- 한 면접위원이 여러 조에 들 수 있다(같은 날이어도 된다. 2026-12-03 현업 요청). 같은 조 안에서 사번이 겹치는 것만 막는다(기본 키).',
    ],
    skipped: [['NO.', '줄 번호라 저장하지 않는다'], ['평가위원번호 · 평가위원ID · 구분 · 성명 · 생년월일(YYMMDD) · 회사명 · 부서명 · 최종로그아웃 · 마감여부', '저장하지 않는다(이름 · 부서는 사내 유저 표에서 읽는다). **(확인 필요: 일단 저장할지)**'], ['직급명', '읽지도 않는다(2026-11-27 사용자 지시)']],
  },
]

// 끝 다섯 칸(신입 지원자 DB와 같다)
const tail = () => [
  ['is_deleted', V(1), 'N', '삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값)', '-'],
  ['created_by', V(30), 'N', '등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 `SYSTEM`', '-'],
  ['created_at', TS, 'N', '등록일. 넣은 때', '-'],
  ['updated_by', V(30), 'N', '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM`', '-'],
  ['updated_at', TS, 'N', '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다', '-'],
]
const DEFAULTS = { is_deleted: "'N'" }
const CHECK_DELETED = "is_deleted IN ('Y', 'N')"
const allCols = (t) => [...t.cols, ...tail()]

for (const t of TABLES) {
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
  for (const n of [t.name, `${t.name}_primary_key`, `${t.name}_recruitment_id_foreign_key`]) if (n.length > 128) throw new Error(`이름이 깁니다: ${n}`)
}

// ---- 문서 절 ----
const md = []
TABLES.forEach((t, i) => {
  md.push(`### 3.${i + 1} \`${t.name}\` — ${t.title}`, '', (t.file ? `원본 파일: ${t.file}. ` : '') + t.desc, '')
  md.push('| 칸 | 형식 | NULL | 뜻 | 원본 항목 |', '|---|---|---|---|---|')
  for (const [c, ty, nl, m, src] of allCols(t)) md.push(`| \`${c}\` | ${ty} | ${nl} | ${m} | ${src} |`)
  md.push('')
  const cons = [`기본 키 (${t.pk.map((c) => `\`${c}\``).join(', ')})`, ...(t.uniques || []).map((u) => `유니크 (${u.map((c) => `\`${c}\``).join(', ')})`), ...[CHECK_DELETED, ...(t.checks || [])].map((c) => `\`CHECK (${c})\``)]
  md.push(`- 제약: ${cons.join(', ')}.`)
  md.push('- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`.')
  md.push(...(t.notes || []))
  if (t.skipped.length) {
    md.push('- 저장하지 않는 원본 항목:')
    for (const [items, why] of t.skipped) md.push(`  - ${items}: ${why}`)
  }
  md.push('')
})
const DOC = path.join(__dirname, '../../docs/20261204/new-grad-schedule-db.md')
const BEGIN = '<!-- 표별 칸: tools/db/build-newgrad-schedule-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표별 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const sql = [
  '-- 새 구상(docs/20261204/new-grad-schedule-db.md)의 신입 면접 일정 표 4개. Oracle 19c.',
  '-- tools/db/build-newgrad-schedule-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 채용 시즌(new_grad_recruitment)은 new-grad-db.sql 이 먼저 만든다.',
  '',
]
for (const t of TABLES) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  sql.push(`-- ${t.title}`, `CREATE TABLE ${t.name} (`)
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name}_primary_key PRIMARY KEY (${t.pk.join(', ')})`)
  ;(t.uniques || []).forEach((u, k) => lines.push(`  CONSTRAINT ${t.name}_unique_${k + 1} UNIQUE (${u.join(', ')})`))
  ;[CHECK_DELETED, ...(t.checks || [])].forEach((c, k) => lines.push(`  CONSTRAINT ${t.name}_check_${k + 1} CHECK (${c})`))
  sql.push(lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${t.title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`)
  sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);`)
  for (const ix of t.indexes || []) sql.push(`CREATE INDEX ${t.name}_${ix.join('_')}_index ON ${t.name} (${ix.join(', ')});`)
  if (t.sequence) sql.push(`CREATE SEQUENCE ${t.sequence} START WITH 1 INCREMENT BY 1;`)
  sql.push('')
}
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/new-grad-schedule-db.sql'), sql.join('\n'))
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))

// 새 구상(docs/20261204)의 페르소나 DB: 표 1개의 칸과 처음 값을 한 곳에 적고
// 설계 문서의 "표 칸" 절(docs/20261204/persona-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/persona-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-persona-20261204.js
// 기준: docs/20261201/db-design.md 3.22, 목업 frontend/src/features/personas · mocks/data.js 의 personas(2026-12-02 참고 목업 기능).
// 공통 규칙(글자 ID, 끝 다섯 칸, SYSTEM)은 docs/20261204/sequences.md · new-grad-db.md 와 같다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const TS = 'TIMESTAMP'

const T = {
  name: 'persona',
  title: '페르소나',
  pk: 'persona_id',
  prefix: 'PSN',
  seq: 'common_sequence',
  cols: [
    ['persona_id', V(20), 'N', '페르소나 ID. `PSN` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 예 `PSN2026120400000001`. 공용 시퀀스 `common_sequence` 를 쓴다(`sequences.md`)'],
    ['persona_name', V(100), 'N', '페르소나 이름. 지우지 않은 페르소나끼리 겹치지 않는다. 화면은 20자까지 받는다'],
    ['description', V(1000), 'N', '설명. 면접위원이 페르소나를 고를 때 보는 문장. 화면은 120자까지 받는다'],
    ['interview_style', V(1000), 'N', '면접 스타일. AI에게 그대로 주는 지시문("~를 묻고, ~하면 ~를 다시 묻는다")'],
    ['question_length', V(10), 'N', '질문 길이 `SHORT`(짧게) · `MEDIUM`(보통) · `LONG`(자세히). 코드 그룹 `QUESTION_LENGTH`(codes.md 2.10)'],
    ['follow_up_guide', V(1000), 'Y', '꼬리 질문 가이드. 경우별(답변이 모호하면 · 성과가 과해 보이면 · 답변이 충분하면) 여러 줄'],
    ['guard_rule', V(1000), 'Y', '이 페르소나만의 지침(예: 모든 지원자에게 같은 표현으로 묻는다)'],
    ['badge_tone', V(30), 'N', '이름 배지의 색. 코드 그룹 `BADGE_COLOR`(codes.md 2.12)의 코드(예 `NAVY`). 관리자가 페르소나를 더하거나 고칠 때 고른다. 처음 값은 사용 중인 색 가운데 다음 차례(persona-db.md 2절 7번)'],
    ['is_enabled', V(1), 'N', '사용 여부. `N` 이면 면접위원이 고를 수 없다'],
  ],
  checks: [
    "REGEXP_LIKE(persona_id, '^PSN[0-9]{16}$')",
    "question_length IN ('SHORT', 'MEDIUM', 'LONG')",
    "is_enabled IN ('Y', 'N')",
  ],
}
const tail = () => [
  ['is_deleted', V(1), 'N', '삭제 유무. `N` = 쓰는 페르소나, `Y` = 지운 페르소나. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다'],
  ['created_by', V(30), 'N', '등록아이디. 만든 관리자의 사번. 설치할 때 넣은 처음 값은 `SYSTEM`'],
  ['created_at', TS, 'N', '등록일. 만든 때'],
  ['updated_by', V(30), 'N', '수정아이디. 마지막으로 고친(끄기 · 지우기 포함) 관리자의 사번. 처음 넣을 때는 등록아이디와 같다'],
  ['updated_at', TS, 'N', '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다'],
]
const DEFAULTS = { is_deleted: "'N'", is_enabled: "'Y'" }
const CHECK_DELETED = "is_deleted IN ('Y', 'N')"
const cols = [...T.cols, ...tail()]
const checks = [CHECK_DELETED, ...T.checks]
const keyExpr = `'${T.prefix}' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(${T.seq}.NEXTVAL, 8, '0')`
const NAME_UNIQUE = `CREATE UNIQUE INDEX persona_persona_name_unique ON persona (CASE WHEN is_deleted = 'N' THEN persona_name END);`

// 처음 값: 목업 mocks/data.js 의 견본 다섯 그대로(2026-12-02)
const SEED = [
  ['전통형', 'NAVY', '이력서 순서대로 학력, 경력, 자격을 차례로 확인합니다.', '질문 유형이 정한 질문을 표준 문장 그대로 묻고, 답변에서 기간 · 수치 · 역할 중 빠진 사실만 짧게 다시 묻는다.', 'MEDIUM', '답변이 모호하면 기간, 수치, 역할 중 빠진 것을 하나만 묻는다.\n성과가 과해 보이면 이력서 내용과 다르면 그 차이만 짧게 확인한다.\n답변이 충분하면 다음 이력 항목으로 넘어간다.', '모든 지원자에게 같은 표현으로 묻는다.'],
  ['행동 탐색형', 'GREEN', '"~했던 경험을 말해 주세요"로 실제 사례를 끝까지 파고듭니다.', '질문 주제를 실제로 있었던 사례로 바꿔 묻고, 상황 · 과제 · 행동 · 결과 중 빠진 단계를 다시 묻는다.', 'LONG', '답변이 모호하면 "우리"나 "열심히"가 나오면 본인이 한 행동을 다시 묻는다.\n성과가 과해 보이면 성과 숫자가 크면 본인 기여분이 얼마인지 나눠서 묻는다.\n답변이 충분하면 결과에서 배운 점이나 다음에 바꿀 점을 묻는다.', '가정이 아니라 실제로 있었던 일만 묻는다.'],
  ['상황 가정형', 'GRAY', '질문 주제를 입사 후 겪을 만한 상황으로 바꿔 어떻게 할지 묻습니다.', '질문 주제를 입사 후 생길 법한 가정 상황으로 바꿔 묻고, 조건을 바꿔도 판단 기준이 유지되는지 확인한다.', 'MEDIUM', '답변이 모호하면 같은 상황에서 가장 먼저 할 행동을 묻는다.\n성과가 과해 보이면 시간, 자원, 사람 중 하나를 줄여 다시 묻는다.\n답변이 충분하면 다른 사람이 반대하면 어떻게 할지 묻는다.', '정답이 정해진 상황은 만들지 않는다.'],
  ['기술 심층형', 'NAVY', '질문 주제는 그대로 두고, 답변의 근거와 판단 기준을 한 단계씩 더 파고듭니다.', '답변의 근거를 구체적인 사례, 수치, 판단 기준으로 한 단계씩 더 파고들고, 다른 선택지와 비교한 이유를 묻는다.', 'MEDIUM', '답변이 모호하면 무엇을 근거로 그렇게 판단했는지 구체적인 사례를 묻는다.\n성과가 과해 보이면 수치가 나오면 어떻게 측정했는지 묻는다.\n답변이 충분하면 다른 선택지와 비교해 그 선택을 한 이유를 묻는다.', '질문 유형의 주제를 벗어나 기술 지식 시험으로 바꾸지 않는다.'],
  ['컬처핏형', 'GREEN', '일하는 방식과 가치관이 조직과 맞는지 대화하듯 확인합니다.', '질문 주제에서 지원자가 중요하게 본 가치와 동기를 묻고, 그 가치가 일하는 방식으로 어떻게 이어지는지 다시 묻는다.', 'MEDIUM', '답변이 모호하면 왜 그 선택을 했는지 이유를 묻는다.\n성과가 과해 보이면 성과보다 과정에서 중요했던 점을 묻는다.\n답변이 충분하면 우리 조직에서 같은 상황이면 어떨지 묻는다.', '종교, 가족 관계, 사생활은 묻지 않는다. 특정 성향을 정답으로 보지 않는다.'],
]

// ---- 문서 절 ----
const md = ['### 3.1 `persona` — 페르소나', '', '이미 만든 질문을 어떻게 물을지 바꾸는 방식. 신입 · 경력과 모든 면접 종류가 같이 쓴다. 신입은 질문 묶음이, 경력은 질문 줄이 만들 때 쓴 페르소나를 가리킨다(2026-12-09에 질문 묶음에서 질문 줄로 옮김).', '']
md.push('| 칸 | 형식 | NULL | 기본값 | 뜻 |', '|---|---|---|---|---|')
for (const [c, ty, nl, m] of cols) md.push(`| \`${c}\` | ${ty} | ${nl} | ${DEFAULTS[c] ? `\`${DEFAULTS[c]}\`` : ''} | ${m} |`)
md.push('', '- 제약:', `  - 기본 키 \`${T.pk}\``)
for (const c of checks) md.push(`  - \`CHECK (${c})\``)
md.push(`- ID 매기기: \`${keyExpr}\`.`)
md.push("- 함수 유니크 인덱스 `persona_persona_name_unique` `(CASE WHEN is_deleted = 'N' THEN persona_name END)`: 지우지 않은 페르소나끼리 이름이 겹치지 않는다. 지운 페르소나와 같은 이름은 다시 쓸 수 있다.")
md.push('- 외래 키: 없음. 신입 질문 묶음(`new_grad_question_set.persona_id`, 2026-12-12)과 경력 질문 줄(`experienced_question.persona_id`)이 이 표를 가리킨다.')
md.push('', '처음 값(설치할 때 `SYSTEM` 으로 넣는다. 모두 사용 `Y`):', '', '| # | 이름 | 색 | 질문 길이 | 설명 |', '|---|---|---|---|---|')
SEED.forEach(([n, tone, d, , len], i) => md.push(`| ${i + 1} | ${n} | \`${tone}\` | \`${len}\` | ${d} |`))
md.push('', '면접 스타일 · 꼬리 질문 가이드 · 지침 글은 `persona-db.sql` 의 처음 값에 있다(목업 `mocks/data.js` 그대로).', '')

const DOC = path.join(__dirname, '../../docs/20261204/persona-db.md')
const BEGIN = '<!-- 표 칸: tools/db/build-persona-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const q = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''").replace(/\n/g, "' || CHR(10) || '")}'`)
const w = Math.max(...cols.map(([c]) => c.length))
const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
lines.push(`  CONSTRAINT persona_primary_key PRIMARY KEY (${T.pk})`)
checks.forEach((c, k) => lines.push(`  CONSTRAINT persona_check_${k + 1} CHECK (${c})`))
const sql = [
  '-- 새 구상(docs/20261204/persona-db.md)의 페르소나 표. Oracle 19c.',
  '-- tools/db/build-persona-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 시퀀스는 sequences.sql 이 먼저 만든다. 질문 묶음(new-grad-generation-db.sql)보다 먼저 돌린다.',
  '',
  `-- ${T.title}`,
  'CREATE TABLE persona (',
  lines.join(',\n'),
  ');',
  `COMMENT ON TABLE persona IS '${T.title}';`,
  ...cols.map(([c, , , m]) => `COMMENT ON COLUMN persona.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`),
  `-- ID: ${keyExpr}`,
  NAME_UNIQUE,
  '',
  '-- 처음 값(목업의 견본 다섯)',
  ...SEED.map(([n, tone, d, st, len, fg, gr]) =>
    `INSERT INTO persona (persona_id, persona_name, description, interview_style, question_length, follow_up_guide, guard_rule, badge_tone, is_enabled, is_deleted, created_by, created_at, updated_by, updated_at) VALUES (${keyExpr}, ${q(n)}, ${q(d)}, ${q(st)}, '${len}', ${q(fg)}, ${q(gr)}, '${tone}', 'Y', 'N', 'SYSTEM', SYSTIMESTAMP, 'SYSTEM', SYSTIMESTAMP);`),
  'COMMIT;',
  '',
]
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/persona-db.sql'), sql.join('\n'))
console.log(`persona ${cols.length}칸, 처음 값 ${SEED.length}줄`)

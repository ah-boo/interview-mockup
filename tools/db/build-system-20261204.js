// 새 구상(docs/20261204)의 시스템 관리 DB: 권한 · 권한 연결 · 질문 은행 · 코드 그룹 · 코드 표 5개의 칸을 한 곳(아래 TABLES)에 적고
// 설계 문서의 "표별 칸" 절(docs/20261204/system-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/system-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-system-20261204.js
// 기준: 2026-12-05 사용자 결정(system-db.md 0절), ../20261201/db-design.md 3.1 · 3.2 · 3.59 · 3.60, 목업 시스템 관리 > 사용자 · 질문 은행 · 코드 관리.
// 코드 그룹 · 코드의 처음 값은 docs/20261204/codes.md 의 1절(그룹 목록) · 2절(그룹별 코드 표)을 읽어 만든다. 코드를 바꿀 때는 codes.md 를 고치고 이 스크립트를 다시 돌린다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const TS = 'TIMESTAMP'
const N = (p) => `NUMBER(${p})`
const YN = (c) => `${c} IN ('Y', 'N')`
const KEY = (col, label, prefix) => [col, V(20), 'N', `${label}. \`${prefix}\` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 \`${prefix}2026120500000001\`. 공용 시퀀스 \`common_sequence\``]
const keyCheck = (col, prefix) => `REGEXP_LIKE(${col}, '^${prefix}[0-9]{16}$')`
const keyExpr = (prefix) => `'${prefix}' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(common_sequence.NEXTVAL, 8, '0')`

// 칸: [이름, 형식, NULL, 뜻]
const TABLES = [
  {
    name: 'permission', title: '권한', pk: ['permission_code'],
    desc: '시스템에서 쓰는 권한의 종류. 화면에서 더하지 않고 설치할 때 넣는다. 처음 두 줄뿐이라 권한 코드를 키로 쓴다(2026-12-05).',
    cols: [
      ['permission_code', V(30), 'N', '권한 코드. 기본 키. 프로그램이 이 값으로 권한을 판단한다(`ADMIN` · `INTERVIEWER`)'],
      ['permission_name', V(100), 'N', '화면에 보이는 이름'],
      ['description', V(1000), 'Y', '이 권한으로 할 수 있는 일'],
      ['sort_order', N(10), 'N', '화면에 보이는 순서'],
      ['is_enabled', V(1), 'N', '사용 여부'],
    ],
    checks: [YN('is_enabled'), 'sort_order >= 1'],
    notes: ['- 권한을 더 잘게 나누면(메뉴별 · 구분별) 줄을 더한다 **(임시)**.'],
  },
  {
    name: 'permission_assignment', title: '권한 연결', pk: ['permission_assignment_id'], prefix: 'PMA',
    desc: '권한을 개인 한 명 또는 부서 하나에 준 기록. 어떤 사람이 가진 권한은 개인으로 받은 줄과 그 사람의 부서로 받은 줄을 합친 것이다. 규칙은 2절.',
    cols: [
      KEY('permission_assignment_id', '권한 연결 ID', 'PMA'),
      ['permission_code', V(30), 'N', '준 권한 → `permission.permission_code`'],
      ['employee_number', V(30), 'Y', '받은 사람의 사번 → 사내 `USERS.EMP_NO`(외래 키 없음). 개인에게 줄 때만'],
      ['department_code', V(30), 'Y', '받은 부서의 코드 → 사내 `DEPARTMENT.DEPT_CODE`(외래 키 없음). 부서에 줄 때만'],
      ['grant_source', V(30), 'N', '받은 곳 `MANUAL`(관리자가 줌) · `NEW_GRAD_SCHEDULE`(신입 일정) · `EXPERIENCED_SCHEDULE`(경력 일정). 코드 그룹 `GRANT_SOURCE`'],
      ['start_at', TS, 'N', '쓰기 시작하는 때'],
      ['end_at', TS, 'Y', '이때부터 못 쓴다(이 시각은 포함하지 않음). 만료일이 12/18이면 12/19 00:00:00. NULL = 기한 없음'],
    ],
    checks: [
      '(employee_number IS NOT NULL AND department_code IS NULL) OR (employee_number IS NULL AND department_code IS NOT NULL)',
      "department_code IS NULL OR grant_source = 'MANUAL'",
      "grant_source IN ('MANUAL', 'NEW_GRAD_SCHEDULE', 'EXPERIENCED_SCHEDULE')",
      'end_at IS NULL OR end_at > start_at',
    ],
    fks: [['permission_code', 'permission', 'permission_code']],
    rawUniques: [{ suffix: 'target', expr: "permission_code, NVL(employee_number, '-'), NVL(department_code, '-'), grant_source" }],
    indexes: [['employee_number'], ['department_code']],
    notes: [
      '- 유니크 인덱스 `target`: 같은 권한을 같은 대상에게 같은 곳에서 두 번 주지 않는다(빈 칸은 `-` 로 센다).',
      '- 찾기용 인덱스: `employee_number`(로그인 · 내 권한), `department_code`(부서 권한). 권한 코드로 찾는 일은 `target` 인덱스가 맡는다.',
      '- 만료 · 거두기는 줄을 실제로 지운다(지움 표시를 쓰지 않는 예외. 2026-12-02 사용자 결정 "회수를 시키는 게 맞다"). 그래서 삭제 유무는 늘 `N` 이다.',
    ],
  },
  {
    name: 'question_bank', title: '질문 은행', pk: ['question_bank_id'], prefix: 'QBK',
    desc: '시스템 관리 > 질문 은행. 면접에서 자주 쓰는 질문을 에이전트마다 모아 둔다. 그 에이전트를 쓰는 면접에서 면접위원이 이 질문을 말하면 알아본다. 에이전트의 질문 유형으로 만드는 질문과는 따로다(2026-12-05 사용자 "권장안대로").',
    cols: [
      KEY('question_bank_id', '질문 은행 ID', 'QBK'),
      ['agent_id', V(20), 'N', '어느 에이전트의 면접에서 쓰는가 → `agent.agent_id`. 고를 때는 사용 여부 · 면접 AI 사용 여부가 모두 `Y` 인 에이전트만'],
      ['job_field', V(30), 'N', '분야(예 SW · AI · HW). 코드 그룹 `QUESTION_BANK_FIELD`. 관리자가 코드 관리에서 더한다'],
      ['category', V(50), 'Y', '분류(예 CS기초). 관리자가 자유롭게 적는다'],
      ['question_text', V(1000), 'N', '질문 글'],
    ],
    checks: [],
    fks: [['agent_id', 'agent', 'agent_id']],
    rawUniques: [{ suffix: 'text', expr: "CASE WHEN is_deleted = 'N' THEN agent_id END, CASE WHEN is_deleted = 'N' THEN question_text END" }],
    indexes: [['agent_id']],
    notes: [
      '- 함수 유니크 인덱스 `text`: 같은 에이전트 안에서 지우지 않은 질문 글이 겹치지 않는다(409 `BANK_QUESTION_EXISTS` **(임시)**).',
      '- 찾기용 인덱스 `agent_id`: 에이전트별 목록 · 에이전트를 지울 때 "쓰인 곳" 세기 · 외래 키 칸.',
      '- 분야에는 `CHECK` 를 두지 않는다(프로그램이 값을 보고 동작하지 않는다. 관리자가 코드를 더한다).',
      '- 지우면 지움 표시한다.',
    ],
  },
  {
    name: 'common_code_group', title: '코드 그룹', pk: ['group_code'],
    desc: '시스템 관리 > 코드 관리의 왼쪽 목록. 그룹 하나가 값 목록 하나다(예: 질문 생성 결과). 처음 줄은 설치할 때 넣고(3.6), 그 뒤에는 관리자가 화면에서 그룹을 더한다. 구조 · 규칙은 `../20261201/db-design.md` 3.59 그대로이고 끝 다섯 칸만 새 규칙으로 맞췄다(2026-12-05 사용자 "새 규칙대로").',
    cols: [
      ['group_code', V(30), 'N', '그룹 코드. 기본 키. 영문 대문자로 시작하고 영문 대문자 · 숫자 · 밑줄만(예 `QUESTION_RESULT`). 관리자가 더할 때 적고 바꾸지 않는다(코드가 이 값으로 그룹을 가리킨다)'],
      ['group_name', V(100), 'N', '그룹 이름(예: 질문 생성 결과). 지우지 않은 그룹끼리 겹치지 않는다'],
      ['description', V(1000), 'Y', '어디에 쓰는지. 추가 내용 칸을 쓰는 그룹은 칸마다 무엇을 적는지도 적는다(예 "추가 내용 1 = 구분")'],
      ['sort_order', N(10), 'N', '목록 순서. 화면에서 더한 그룹은 맨 아래'],
    ],
    checks: ["REGEXP_LIKE(group_code, '^[A-Z][A-Z0-9_]*$')", 'sort_order >= 1'],
    rawUniques: [{ suffix: 'name', expr: "CASE WHEN is_deleted = 'N' THEN group_name END" }],
    notes: [
      '- 함수 유니크 인덱스 `name`: 지우지 않은 그룹끼리 이름이 겹치지 않는다(409 `CODE_GROUP_NAME_TAKEN`).',
      '- 그룹 코드는 지운 그룹과도 겹치지 않는다(기본 키). 지운 그룹의 코드를 다시 쓰지 않는다.',
      '- 화면에서 그룹을 고치거나 지우지 않는다(`../20261201/` 3.59 규칙 4). 그래서 삭제 유무는 지금 늘 `N` 이고, 수정아이디 · 수정일은 등록과 같다. 지우기 · 고치기를 두게 되면 이 칸을 쓴다.',
      '- 그룹을 더할 때의 확인과 오류(`CODE_GROUP_CODE_REQUIRED` 등)는 `../20261201/` 3.59 규칙 1 ~ 3 그대로다.',
    ],
  },
  {
    name: 'common_code', title: '코드', pk: ['group_code', 'code'],
    desc: '그룹 안의 값 하나. 시스템 관리 > 코드 관리의 오른쪽 표. 다른 표에는 코드 값(`code`)이 글자로 저장되고, 화면은 이 표에서 이름 · 순서 · 배지 색을 읽어 붙인다. 구조 · 규칙은 `../20261201/db-design.md` 3.60 그대로이고 끝 다섯 칸만 새 규칙으로 맞췄다(2026-12-05 사용자 "새 규칙대로").',
    cols: [
      ['group_code', V(30), 'N', '어느 그룹인가 → `common_code_group.group_code`'],
      ['code', V(30), 'N', '코드 값. 다른 표에 저장되는 값(예 `FALLBACK`). 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄만. 관리자가 더할 때 적고 바꾸지 않는다'],
      ['code_name', V(100), 'N', '화면에 보이는 이름(예: 대체 질문). 그룹 안에서 겹치지 않는다'],
      ['description', V(1000), 'Y', '어떤 때 쓰는지'],
      ['extra_value_1', V(1000), 'Y', '추가 내용 1. 무엇을 적는지는 그룹의 설명을 따른다. 쓰지 않으면 NULL'],
      ['extra_value_2', V(1000), 'Y', '추가 내용 2'],
      ['extra_value_3', V(1000), 'Y', '추가 내용 3'],
      ['badge_tone', V(30), 'Y', '상태 배지의 점 색. 코드 그룹 `STATUS_COLOR`(상태 배지 색)의 코드(예 `RED`). 화면은 그 코드의 추가 내용 1 · 2(RGB)로 점을 칠한다. NULL이면 점 없이 글자만 보인다 (결정, 2026-12-06 사용자 "권장쪽으로 수정하자"). 이름 배지 색(페르소나)은 이 칸이 아니라 코드 그룹 `BADGE_COLOR` 다'],
      ['sort_order', N(10), 'N', '그룹 안의 순서. 1부터'],
      ['is_enabled', V(1), 'N', '사용 여부. `N` 이면 새로 고를 수 없다. 이미 저장된 값의 이름은 그대로 보인다'],
    ],
    checks: [
      "REGEXP_LIKE(code, '^[A-Z0-9][A-Z0-9_]*$')",
      'sort_order >= 1',
      YN('is_enabled'),
    ],
    fks: [['group_code', 'common_code_group', 'group_code']],
    rawUniques: [{ suffix: 'name', expr: "CASE WHEN is_deleted = 'N' THEN group_code END, CASE WHEN is_deleted = 'N' THEN code_name END" }],
    notes: [
      '- 함수 유니크 인덱스 `name`: 그룹 안에서 지우지 않은 코드끼리 이름이 겹치지 않는다.',
      '- 기본 키가 그룹 코드로 시작하므로 외래 키 칸(`group_code`) 인덱스를 따로 두지 않는다.',
      "- **코드는 지우지 않고 사용을 끈다**(`is_enabled = 'N'`, 2026-12-03 사용자 결정). 다른 표에 이미 저장된 값의 이름을 계속 보여야 하기 때문이다. 그래서 삭제 유무는 늘 `N` 이다.",
      '- 다른 표의 코드 칸에서 이 표로 외래 키를 걸지 않는다. 프로그램이 값을 보고 동작하는 칸은 그 표의 `CHECK` 로 막고, 나머지는 서버가 저장할 때 "그 그룹에 있고 사용 중인 코드인가"를 본다(`codes.md` 0절).',
      '- 코드를 더하거나 고칠 때의 확인과 오류는 `../20261201/` 3.60 규칙 그대로다.',
      '- **배지 색은 색 코드를 가리킨다 (결정, 2026-12-06 사용자 "권장쪽으로 수정하자")**: 실제 색(RGB)은 코드 그룹 `STATUS_COLOR` 의 코드 줄에만 있다. 관리자가 그 색의 RGB를 고치면 그 색을 쓰는 배지가 모두 바뀐다. 전에는 `brand` 등 일곱 이름을 `CHECK` 로 막고 RGB는 화면 프로그램에 두었다. 지금은 `CHECK` 를 두지 않고, 서버가 저장할 때 "`STATUS_COLOR` 에 있고 사용 중인 코드인가"를 본다(사용을 끈 색은 새로 고를 수 없고, 이미 그 색인 코드는 그대로 보인다). `STATUS_COLOR` 자기 코드의 이 칸은 NULL이다. 이름 배지 색을 따로 두는 까닭은 `codes.md` 2.29.',
    ],
  },
]

const tail = () => [
  ['is_deleted', V(1), 'N', '삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값)'],
  ['created_by', V(30), 'N', '등록아이디. 넣은 관리자의 사번. 설치할 때 · 일정으로 넣은 줄은 `SYSTEM`'],
  ['created_at', TS, 'N', '등록일'],
  ['updated_by', V(30), 'N', '수정아이디. 처음 넣을 때는 등록아이디와 같다'],
  ['updated_at', TS, 'N', '수정일. 처음 넣을 때는 등록일과 같다'],
]
const DEFAULTS = { is_deleted: "'N'", is_enabled: "'Y'" }
const allCols = (t) => [...t.cols, ...tail()]
const checksOf = (t) => [YN('is_deleted'), ...(t.prefix ? [keyCheck(t.pk[0], t.prefix)] : []), ...t.checks]
for (const t of TABLES) {
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
}

// ---- codes.md 에서 처음 값 읽기 ----
const CODES_DOC = path.join(__dirname, '../../docs/20261204/codes.md')
const codesDoc = fs.readFileSync(CODES_DOC, 'utf8').replace(/\r\n/g, '\n')
const cells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((x) => x.trim())
const plain = (x) => x.replace(/\*\*\([^)]*\)\*\*/g, '').replace(/\*\*/g, '').replace(/`/g, '').trim()
const sec1 = codesDoc.slice(codesDoc.indexOf('## 1. 그룹 목록'), codesDoc.indexOf('## 2. 그룹별 코드'))
const SEED_GROUPS = sec1.split('\n').filter((l) => /^\| \d+ \| `/.test(l)).map((l) => {
  const [no, gc, gn, used] = cells(l)
  return { order: Number(no), code: plain(gc), name: gn, used: plain(used) }
})
const SEED_CODES = []
for (const g of SEED_GROUPS) {
  const head = `### 2.${g.order} \`${g.code}\``
  const at = codesDoc.indexOf(head)
  if (at < 0) throw new Error(`codes.md 에 ${head} 가 없습니다`)
  const body = codesDoc.slice(at + head.length).split(/\n### /)[0]
  const lines = body.split('\n')
  const hi = lines.findIndex((l) => /^\| 순서 \| 코드 \| 이름/.test(l))
  g.extras = []
  if (hi < 0) continue // 코드를 비워 두는 그룹(예: 신입 유형 판정)
  const hdr = cells(lines[hi])
  hdr.forEach((h, k) => { const m = h.match(/^추가 내용 (\d)(?:: (.+))?$/); if (m) g.extras.push([Number(m[1]), k, m[2] || '']) })
  for (let r = hi + 2; r < lines.length && lines[r].startsWith('|'); r++) {
    const c = cells(lines[r])
    const row = { group: g.code, order: Number(c[0]), code: plain(c[1]), name: plain(c[2]), desc: null, extra: [null, null, null], tone: null }
    hdr.forEach((h, k) => {
      if (k < 3 || !c[k]) return
      const m = h.match(/^추가 내용 (\d)/)
      if (h === '배지 색') row.tone = plain(c[k]) || null
      else if (m) row.extra[Number(m[1]) - 1] = plain(c[k])
      else if (plain(c[k]) !== h) row.desc = [row.desc, plain(c[k])].filter(Boolean).join(' / ') // "뜻" 칸, "저장" 칸의 "화면만(...)"
    })
    if (!/^[A-Z0-9][A-Z0-9_]*$/.test(row.code)) throw new Error(`코드 모양: ${g.code}.${row.code}`)
    SEED_CODES.push(row)
  }
}
const COLOR_CODES = SEED_CODES.filter((c) => c.group === 'STATUS_COLOR').map((c) => c.code)
for (const c of SEED_CODES) if (c.tone && !COLOR_CODES.includes(c.tone)) throw new Error(`배지 색 ${c.group}.${c.code}: ${c.tone} 은 STATUS_COLOR 에 없습니다`)
const groupDesc = (g) => {
  const parts = [g.used.startsWith('(') ? g.used.replace(/^\(|\)$/g, '') : `쓰는 칸: ${g.used}`]
  for (const [n, , label] of g.extras) parts.push(`추가 내용 ${n} = ${label}`)
  return parts.join('. ')
}

// ---- 문서 절 ----
const md = []
TABLES.forEach((t, i) => {
  md.push(`### 3.${i + 1} \`${t.name}\` — ${t.title}`, '', t.desc, '')
  md.push('| 칸 | 형식 | NULL | 기본값 | 뜻 |', '|---|---|---|---|---|')
  for (const [c, ty, nl, m] of allCols(t)) md.push(`| \`${c}\` | ${ty} | ${nl} | ${DEFAULTS[c] ? `\`${DEFAULTS[c]}\`` : ''} | ${m} |`)
  md.push('', '- 제약:', `  - 기본 키 (${t.pk.map((c) => `\`${c}\``).join(', ')})`)
  for (const c of checksOf(t)) md.push(`  - \`CHECK (${c})\``)
  if (t.prefix) md.push(`- ID 매기기: \`${keyExpr(t.prefix)}\`.`)
  md.push(`- 외래 키: ${(t.fks || []).length ? t.fks.map(([c, rt, rc]) => `\`${c}\` → \`${rt}.${rc}\``).join(', ') : '없음'}.`)
  md.push(...(t.notes || []), '')
})
md.push(`### 3.${TABLES.length + 1} 처음 값`, '', '설치할 때 등록아이디 · 수정아이디 `SYSTEM` 으로 넣는다.', '')
md.push('- 권한: `ADMIN`(관리자, 순서 1, "에이전트 · 지원자 · 면접 일정 · 시스템 관리를 모두 쓴다"), `INTERVIEWER`(면접위원, 순서 2, "맡은 면접의 사전 리포트 · 질문 · 면접 방 · 리포트를 본다").')
md.push('- 처음 관리자: 권한 연결 한 줄(`ADMIN`, `MANUAL`, 기한 없음). 사번은 설치할 때 정한다(스크립트의 `&first_admin_employee_number`).')
md.push('- 질문 은행: 없다(관리자가 넣는다).')
md.push(`- 코드 그룹 ${SEED_GROUPS.length}개 · 코드 ${SEED_CODES.length}개: \`codes.md\` 1절의 그룹 목록과 2절의 그룹별 표를 이 스크립트가 읽어 넣는다. 그룹의 설명에는 쓰는 칸과 추가 내용 칸의 뜻을, 코드의 설명에는 표의 "뜻" 칸을 넣는다. 코드가 없는 그룹: ${SEED_GROUPS.filter((g) => !SEED_CODES.some((c) => c.group === g.code)).map((g) => `\`${g.code}\``).join(', ')}(관리자가 더한다).`)
md.push(`- 코드의 배지 색(\`badge_tone\`): \`codes.md\` 2절 표의 "배지 색" 칸을 넣는다(${SEED_CODES.filter((c) => c.tone).length}개 코드. 목업 화면이 쓰던 색 그대로). 칸이 없거나 빈 코드는 NULL(점 없음) ${'(결정, 2026-12-06 사용자 "권장쪽으로 수정하자")'}.`, '')

const DOC = path.join(__dirname, '../../docs/20261204/system-db.md')
const BEGIN = '<!-- 표별 칸: tools/db/build-system-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표별 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`
const sql = [
  `-- 새 구상(docs/20261204/system-db.md)의 시스템 관리 표 ${TABLES.length}개(권한 · 권한 연결 · 질문 은행 · 코드 그룹 · 코드)와 처음 값. Oracle 19c.`,
  '-- tools/db/build-system-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 시퀀스는 sequences.sql 이, 에이전트 표는 agent-db.sql 이 먼저 만든다(질문 은행이 agent 를 가리킨다).',
  '-- 사용자 · 부서는 사내 USERS · DEPARTMENT 를 읽기만 하므로 여기서 만들지 않는다.',
  '',
]
for (const t of TABLES) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name}_primary_key PRIMARY KEY (${t.pk.join(', ')})`)
  checksOf(t).forEach((c, k) => lines.push(`  CONSTRAINT ${t.name}_check_${k + 1} CHECK (${c})`))
  sql.push(`-- ${t.title}`, `CREATE TABLE ${t.name} (`, lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${t.title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`)
  if (t.prefix) sql.push(`-- ID: ${keyExpr(t.prefix)}`)
  for (const [c, rt, rc] of t.fks || []) sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_${c}_foreign_key FOREIGN KEY (${c}) REFERENCES ${rt}(${rc});`)
  for (const u of t.rawUniques || []) sql.push(`CREATE UNIQUE INDEX ${t.name}_${u.suffix}_unique ON ${t.name} (${u.expr});`)
  for (const ix of t.indexes || []) sql.push(`CREATE INDEX ${t.name}_${ix.join('_')}_index ON ${t.name} (${ix.join(', ')});`)
  sql.push('')
}
const AUDIT = "'N', 'SYSTEM', SYSTIMESTAMP, 'SYSTEM', SYSTIMESTAMP"
const AUDIT_COLS = 'is_deleted, created_by, created_at, updated_by, updated_at'
sql.push('-- 처음 값')
sql.push(`INSERT INTO permission (permission_code, permission_name, description, sort_order, is_enabled, ${AUDIT_COLS}) VALUES ('ADMIN', '관리자', ${lit('에이전트 · 지원자 · 면접 일정 · 시스템 관리를 모두 쓴다')}, 1, 'Y', ${AUDIT});`)
sql.push(`INSERT INTO permission (permission_code, permission_name, description, sort_order, is_enabled, ${AUDIT_COLS}) VALUES ('INTERVIEWER', '면접위원', ${lit('맡은 면접의 사전 리포트 · 질문 · 면접 방 · 리포트를 본다')}, 2, 'Y', ${AUDIT});`)
sql.push('-- 처음 관리자: 설치할 때 사번을 넣는다')
sql.push(`INSERT INTO permission_assignment (permission_assignment_id, permission_code, employee_number, department_code, grant_source, start_at, end_at, ${AUDIT_COLS}) VALUES (${keyExpr('PMA')}, 'ADMIN', '&first_admin_employee_number', NULL, 'MANUAL', SYSTIMESTAMP, NULL, ${AUDIT});`)
sql.push('-- 코드 그룹 · 코드: docs/20261204/codes.md 에서 읽는다')
for (const g of SEED_GROUPS) sql.push(`INSERT INTO common_code_group (group_code, group_name, description, sort_order, ${AUDIT_COLS}) VALUES (${lit(g.code)}, ${lit(g.name)}, ${lit(groupDesc(g))}, ${g.order}, ${AUDIT});`)
const nul = (v) => (v == null ? 'NULL' : lit(v))
for (const c of SEED_CODES) sql.push(`INSERT INTO common_code (group_code, code, code_name, description, extra_value_1, extra_value_2, extra_value_3, badge_tone, sort_order, is_enabled, ${AUDIT_COLS}) VALUES (${lit(c.group)}, ${lit(c.code)}, ${lit(c.name)}, ${nul(c.desc)}, ${nul(c.extra[0])}, ${nul(c.extra[1])}, ${nul(c.extra[2])}, ${nul(c.tone)}, ${c.order}, 'Y', ${AUDIT});`)
sql.push('COMMIT;', '')
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/system-db.sql'), sql.join('\n'))
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))
console.log(`코드 그룹 ${SEED_GROUPS.length} · 코드 ${SEED_CODES.length}`)

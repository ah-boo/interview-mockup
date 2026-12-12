// 새 구상(docs/20261204)의 에이전트 관리 DB: 표 6개의 칸과 처음 값을 한 곳(아래 TABLES · 처음 값)에 적고
// 설계 문서의 "표별 칸" 절(docs/20261204/agent-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/agent-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-agent-20261204.js
// 기준: 목업 에이전트 화면(frontend/src/features/agent) · 모의 서버(mocks/server.js 의 /agents, mocks/data.js 의 agents · followUpDefault · reportDefault).
// 참고: docs/20261201/db-design.md 3.14 ~ 3.21. 공통 규칙(글자 ID, 끝 다섯 칸, SYSTEM)은 docs/20261204/sequences.md · new-grad-db.md 와 같다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const TS = 'TIMESTAMP'
const N = (p) => `NUMBER(${p})`
const YN = (c) => `${c} IN ('Y', 'N')`
const NG_TYPES = ['OPEN', 'INTERN', 'SCHOLARSHIP']
const EX_TYPES = ['PHD', 'CAREER', 'CAREER_PHD', 'CAREER_MASTER']
const q = (xs) => xs.map((x) => `'${x}'`).join(', ')

// 글자 ID: 머리글자 3자리 + 만든 날짜 8자리 + 공용 시퀀스 8자리(sequences.md)
const KEY = (col, label, prefix) => [col, V(20), 'N', `${label}. \`${prefix}\` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 \`${prefix}2026120400000001\`. 공용 시퀀스 \`common_sequence\``]
const keyCheck = (col, prefix) => `REGEXP_LIKE(${col}, '^${prefix}[0-9]{16}$')`
const keyExpr = (prefix) => `'${prefix}' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(common_sequence.NEXTVAL, 8, '0')`
const AGENT_FK = (to, label) => ['agent_id', V(20), 'N', `${label} → \`${to}.agent_id\``]

const TABLES = [
  {
    name: 'agent', title: '에이전트(면접 종류)', pk: ['agent_id'], prefix: 'AGT',
    desc: '유형 아래의 면접 종류 하나 = 에이전트 하나. 관리자가 유형마다 더하고 지우고 이름을 고친다(2026-11-27 사용자 결정). 목업 `/agents` 의 한 줄.',
    cols: [
      KEY('agent_id', '에이전트 ID', 'AGT'),
      ['track', V(20), 'N', '구분 `NEW_GRAD`(신입) · `EXPERIENCED`(경력). 코드 그룹 `TRACK`(codes.md 2.13)'],
      ['applicant_type', V(30), 'N', '유형 코드. 코드 그룹 `APPLICANT_TYPE`(codes.md 2.3)의 코드만 넣는다(DB의 `CHECK` · 외래 키는 두지 않고 서버가 코드 그룹에서 확인한다. 구분은 그 코드의 추가 내용 1과 같아야 한다). 처음 값: 신입 `OPEN` · `INTERN` · `SCHOLARSHIP`, 경력 `PHD` · `CAREER` · `CAREER_PHD` · `CAREER_MASTER`'],
      ['interview_kind_code', V(30), 'N', '면접 종류 코드. 처음 두 면접 종류는 `PERSONALITY`(인성) · `JOB`(직무). 경력은 관리자가 채용 시스템의 면접 종류 코드를 적는다(영문 대문자 · 숫자 · `_` · `-`, 30자). 신입은 시스템이 붙인다(2절 3번)'],
      ['interview_kind_name', V(100), 'N', '면접 종류 이름(예 인성 면접). 화면은 20자까지 받는다'],
      ['sort_order', N(10), 'N', '유형 안의 순서(1부터). 더하면 맨 뒤'],
      ['is_ai_enabled', V(1), 'N', '면접 AI 사용 여부. `Y` 면 면접 방에서 녹음을 글로 받고 실시간 꼬리 질문을 추천한다'],
      ['is_enabled', V(1), 'N', '사용 여부. `N` 이면 새 질문을 만들지 않는다. 새로 더하면 `N`'],
      ['has_been_enabled', V(1), 'N', '사용 여부를 켠 적이 있는가(목업 `everUsed`). 켜면 `Y` 가 되고 다시 `N` 이 되지 않는다'],
    ],
    checks: [
      "track IN ('NEW_GRAD', 'EXPERIENCED')",
      "REGEXP_LIKE(interview_kind_code, '^[A-Z0-9_-]{1,30}$')",
      'sort_order >= 1',
      YN('is_ai_enabled'), YN('is_enabled'), YN('has_been_enabled'),
      "is_enabled = 'N' OR has_been_enabled = 'Y'",
    ],
    fks: [],
    rawUniques: [
      { suffix: 'code', expr: "CASE WHEN is_deleted = 'N' THEN applicant_type END, CASE WHEN is_deleted = 'N' THEN interview_kind_code END" },
      { suffix: 'name', expr: "CASE WHEN is_deleted = 'N' THEN applicant_type END, CASE WHEN is_deleted = 'N' THEN interview_kind_name END" },
    ],
    indexes: [['applicant_type', 'sort_order']],
    notes: [
      '- 함수 유니크 인덱스 `code` · `name`: 지우지 않은 면접 종류끼리, 같은 유형 안에서 코드와 이름이 각각 겹치지 않는다(목업 409 `AGENT_CODE_DUPLICATE` · `AGENT_NAME_DUPLICATE`).',
      '- 찾기용 인덱스 (`applicant_type`, `sort_order`): 유형의 면접 종류를 순서대로 읽는다(목록 · 질문 만들기).',
      '- 유형 코드가 구분을 정하므로 `track` 은 겹친 값이다. 목록을 구분으로 나누는 데 쓰고, 둘이 어긋나지 않게 `CHECK` 로 묶는다.',
    ],
  },
  {
    name: 'question_generation_setting', title: '질문 준비', pk: ['agent_id'],
    desc: '에이전트마다 한 줄. 질문 준비 탭에서 질문 유형을 뺀 나머지(공통 금지 질문, 질문 생성 설정).',
    cols: [
      AGENT_FK('agent', '기본 키. 어느 에이전트의 질문 준비인가(1 : 1)'),
      ['max_question_count', N(2), 'N', '최대 질문 수(1~10). 처음 5'],
      ['expected_follow_up_count', N(1), 'N', '질문마다 예상 꼬리 질문 수(0~4). 처음 2'],
      ['banned_question', V(1000), 'Y', '공통 금지 질문. 이 에이전트의 모든 질문 유형에 쓴다'],
      ['question_setting_updated_by', V(30), 'N', '질문 생성 설정(최대 질문 수 · 예상 꼬리 질문 수)을 마지막으로 저장한 관리자의 사번. 관리자가 저장한 적이 없으면 `SYSTEM`(화면은 "기본값")'],
      ['question_setting_updated_at', TS, 'N', '질문 생성 설정을 마지막으로 저장한 때'],
      ['banned_question_updated_by', V(30), 'N', '공통 금지 질문을 마지막으로 저장한 관리자의 사번. 관리자가 저장한 적이 없으면 `SYSTEM`'],
      ['banned_question_updated_at', TS, 'N', '공통 금지 질문을 마지막으로 저장한 때'],
    ],
    checks: [
      'max_question_count BETWEEN 1 AND 10',
      'expected_follow_up_count BETWEEN 0 AND 4',
    ],
    fks: [['agent_id', 'agent', 'agent_id']],
    notes: [
      '- 목업은 공통 금지 질문과 질문 생성 설정을 따로 저장하고 "누가 언제 저장했나"를 따로 보인다. 그래서 둘의 저장 칸을 따로 둔다(끝 다섯 칸의 수정 칸은 둘 가운데 늦은 것과 같다).',
      '- 기본 페르소나 칸은 없다(2026-12-03 사용자 결정으로 없앴다).',
      '- "저장한 적 없음"은 저장 칸의 사번이 `SYSTEM` 인 것으로 가른다(2절 14번).',
    ],
  },
  {
    name: 'question_type', title: '질문 유형', pk: ['question_type_id'], prefix: 'QTP',
    desc: '질문 준비마다 여러 개. 질문의 종류(예 직무 전문성 검증)와 그 질문을 만드는 기준. 질문 준비 탭의 목록 · 질문 유형 팝업.',
    cols: [
      KEY('question_type_id', '질문 유형 ID', 'QTP'),
      AGENT_FK('question_generation_setting', '어느 질문 준비의 질문 유형인가(2026-12-01 사용자 결정: 질문 유형은 질문 준비에 연결)'),
      ['priority_order', N(10), 'N', '우선순위(1부터). 서버가 빈틈없이 다시 매긴다'],
      ['question_type_name', V(100), 'N', '질문 유형 이름. 지우지 않은 것끼리, 같은 에이전트 안에서 겹치지 않는다'],
      ['description', V(500), 'N', '설명(어떤 지원자에게 맞는 질문인가)'],
      ['generation_criteria', 'CLOB', 'N', '질문 생성 기준("이렇게 물어라")'],
      ['target_kind', V(10), 'N', '질문 대상 `RULE`(조건에 해당하는 지원자) · `ALL`(모든 지원자). 코드 그룹 `QUESTION_TARGET`'],
      ['target_rule', V(1000), 'Y', '대상 조건. 「지원자 정보.항목」을 넣은 글 그대로. `ALL` 이면 NULL'],
      ['unsure_action', V(10), 'N', '판단이 애매하면 `SKIP`(질문 만들지 않음) · `ASK`(질문 만들기). 코드 그룹 `RULE_UNSURE`'],
      ['tested_target_rule', V(1000), 'Y', '마지막으로 실제 지원자로 테스트한 대상 조건 글. 지금 글과 다르면 화면이 "테스트 안 함". 테스트한 적이 없거나 `ALL` 이면 NULL'],
      ['question_examples', V(1000), 'Y', '질문 예시. 한 줄에 하나'],
      ['fallback_question', V(500), 'Y', '대체 질문. AI가 질문을 못 만들 때 넣는다'],
      ['banned_question', V(1000), 'Y', '이 질문 유형의 금지 질문'],
      ['is_enabled', V(1), 'N', '사용 여부. `N` 이면 질문을 만들 때 건너뛴다. 새로 더하면 `Y`(목업과 같다)'],
    ],
    checks: [
      "target_kind IN ('RULE', 'ALL')",
      "unsure_action IN ('SKIP', 'ASK')",
      "(target_kind = 'RULE' AND target_rule IS NOT NULL) OR (target_kind = 'ALL' AND target_rule IS NULL AND tested_target_rule IS NULL)",
      'priority_order >= 1',
      YN('is_enabled'),
    ],
    fks: [['agent_id', 'question_generation_setting', 'agent_id']],
    rawUniques: [{ suffix: 'name', expr: "CASE WHEN is_deleted = 'N' THEN agent_id END, CASE WHEN is_deleted = 'N' THEN question_type_name END" }],
    indexes: [['agent_id', 'priority_order']],
    notes: [
      '- 함수 유니크 인덱스 `name`: 같은 에이전트 안에서 지우지 않은 질문 유형끼리 이름이 겹치지 않는다(목업 409 `QUESTION_TYPE_EXISTS`).',
      '- 찾기용 인덱스 (`agent_id`, `priority_order`): 질문 준비 목록 · 질문 만들기가 우선순위 순으로 읽는다. 우선순위는 순서를 바꿀 때 여러 줄을 한꺼번에 고치므로 유니크를 걸지 않는다.',
      '- 신입 · 경력 면접 질문(`new-grad-generation-db.md` 3.3 · `experienced-db.md` 3.16)이 이 ID를 외래 키로 가리킨다.',
    ],
  },
  {
    name: 'follow_up_setting', title: '꼬리 질문 추천', pk: ['agent_id'],
    desc: '에이전트마다 한 줄. 면접 중 AI가 실시간 꼬리 질문을 추천하는 방법. 면접 AI 사용 여부가 `N` 인 에이전트도 줄을 가진다(쓰이지 않을 뿐).',
    cols: [
      AGENT_FK('agent', '기본 키. 어느 에이전트의 설정인가(1 : 1)'),
      ['generation_guide', 'CLOB', 'N', 'AI에게 주는 지침'],
      ['recommendation_count', N(1), 'N', '한 번에 추천할 꼬리 질문 수(1~3)'],
      ['use_persona_tone', V(1), 'N', '페르소나 반영. `Y` 면 그 면접위원이 고른 페르소나(면접 스타일 · 꼬리 질문 가이드 · 지침)를 따라 추천한다 **(임시: 뜻)**. 칸 이름은 목업 `usePersonaTone` 그대로'],
      ['banned_question', V(1000), 'Y', '금지 질문(면접 중)'],
    ],
    checks: ['recommendation_count BETWEEN 1 AND 3', YN('use_persona_tone')],
    fks: [['agent_id', 'agent', 'agent_id']],
    notes: ['- 관리자가 저장한 적이 없으면 수정아이디가 `SYSTEM`(처음 값)이다. 화면의 "저장한 적 없음"은 이것으로 가른다(2절 14번).', '- **질문 하나에 자동으로 추천하는 최대 횟수는 칸으로 두지 않고 서버 설정이다 (결정, 2026-12-05 사용자 "권장대로 하자")**: 처음 값 2번 **(임시)**. 예 추천 수 2 · 최대 횟수 2면 질문 하나에 두 번까지, 한 번에 2개씩 추천한다. 관리자가 바꾸는 화면이 없어서다. 에이전트마다 다르게 하려면 이 표에 칸을 더한다. 개발 코드의 `app.experienced.follow-up-max` 와 같다.'],
  },
  {
    name: 'report_setting', title: '리포트 작성', pk: ['agent_id'],
    desc: '에이전트마다 한 줄. 면접 뒤 AI 리포트를 쓰는 방법. 리포트 항목은 `report_item` 에 따로 둔다.',
    cols: [
      AGENT_FK('agent', '기본 키. 어느 에이전트의 설정인가(1 : 1)'),
      ['include_good', V(1), 'N', '리포트 항목마다 "잘 드러남"을 쓰는가(목업 `include.good`)'],
      ['include_weak', V(1), 'N', '리포트 항목마다 "미흡"을 쓰는가(목업 `include.bad`)'],
      ['include_unknown', V(1), 'N', '리포트 항목마다 "확인 안 됨"을 쓰는가(목업 `include.unknown`)'],
      ['include_quote', V(1), 'N', '리포트 항목마다 근거가 된 답변을 인용하는가(목업 `include.quote`)'],
      ['writing_guide', 'CLOB', 'N', '리포트 작성 지침'],
    ],
    checks: [YN('include_good'), YN('include_weak'), YN('include_unknown'), YN('include_quote'), "include_good = 'Y' OR include_weak = 'Y' OR include_unknown = 'Y' OR include_quote = 'Y'"],
    fks: [['agent_id', 'agent', 'agent_id']],
    notes: ['- 리포트 항목을 고쳐 저장해도 이 줄의 수정 칸을 함께 고친다(목업은 리포트 작성 탭 전체를 한 번에 저장하고 "누가 언제"를 하나로 보인다).', '- 관리자가 저장한 적이 없으면 수정아이디가 `SYSTEM`(처음 값)이다. 화면의 "저장한 적 없음"은 이것으로 가른다(2절 14번).'],
  },
  {
    name: 'report_item', title: '리포트 항목', pk: ['report_item_id'], prefix: 'RPI',
    desc: '리포트 작성마다 여러 개. AI 리포트를 나눠 정리하는 기준(예 직무 역량). 경력은 면접 후 평가 항목이기도 하다(2026-12-03 사용자 결정).',
    cols: [
      KEY('report_item_id', '리포트 항목 ID', 'RPI'),
      AGENT_FK('report_setting', '어느 리포트 작성의 항목인가'),
      ['sort_order', N(10), 'N', '리포트에 나오는 순서(1부터)'],
      ['item_name', V(100), 'N', '리포트 항목 이름. 지우지 않은 것끼리, 같은 에이전트 안에서 겹치지 않는다'],
      ['description', V(500), 'Y', '무엇을 보는 항목인가(화면 "기준")'],
    ],
    checks: ['sort_order >= 1'],
    fks: [['agent_id', 'report_setting', 'agent_id']],
    rawUniques: [{ suffix: 'name', expr: "CASE WHEN is_deleted = 'N' THEN agent_id END, CASE WHEN is_deleted = 'N' THEN item_name END" }],
    indexes: [['agent_id', 'sort_order']],
    notes: [
      '- 함수 유니크 인덱스 `name`: 같은 에이전트 안에서 지우지 않은 항목끼리 이름이 겹치지 않는다(목업 409 `REPORT_ITEM_EXISTS`). Oracle은 유니크를 줄마다 검사하므로 저장은 2절 10번의 순서(지움 표시 → 임시 이름 → 최종 이름)를 따른다.',
      '- 찾기용 인덱스 (`agent_id`, `sort_order`): 리포트 작성 탭 · AI 리포트가 순서대로 읽는다.',
      '- 경력 면접 평가가 이 ID를 가리킨다(경력 DB를 다시 정할 때 외래 키를 건다).',
    ],
  },
]

const tail = () => [
  ['is_deleted', V(1), 'N', '삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다'],
  ['created_by', V(30), 'N', '등록아이디. 넣은 관리자의 사번. 설치할 때 넣은 처음 값은 `SYSTEM`'],
  ['created_at', TS, 'N', '등록일. 넣은 때'],
  ['updated_by', V(30), 'N', '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다'],
  ['updated_at', TS, 'N', '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다'],
]
const DEFAULTS = { is_deleted: "'N'", is_enabled: "'N'", has_been_enabled: "'N'", is_ai_enabled: "'N'", max_question_count: '5', expected_follow_up_count: '2', unsure_action: "'SKIP'", use_persona_tone: "'Y'", recommendation_count: '2' }
// 표마다 다른 기본값: 새 질문 유형은 켜진 채로 만든다(목업과 같다. 2026-12-05 사용자 결정). 새 에이전트는 꺼진 채로(2절 2번)
const TABLE_DEFAULTS = { question_type: { is_enabled: "'Y'" } }
const defOf = (t, c) => (TABLE_DEFAULTS[t.name] || {})[c] || DEFAULTS[c]
const CHECK_DELETED = YN('is_deleted')
const allCols = (t) => [...t.cols, ...tail()]
const checksOf = (t) => [CHECK_DELETED, ...(t.prefix ? [keyCheck(t.pk[0], t.prefix)] : []), ...t.checks]
for (const t of TABLES) {
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
}

// ---- 처음 값(목업 mocks/data.js 의 agents · followUpDefault · reportDefault 그대로) ----
const AGENT_TYPES = [...NG_TYPES.map((x) => ['NEW_GRAD', x]), ...EX_TYPES.map((x) => ['EXPERIENCED', x])]
const KINDS = [['PERSONALITY', '인성 면접'], ['JOB', '직무 면접']]
const FOLLOW_GUIDE = '답변에서 구체적이지 않은 부분을 찾아 사실과 본인의 역할을 확인하는 질문을 만든다.'
const FOLLOW_BAN_EXP = '전 직장의 영업 비밀에 해당하는 내용은 묻지 않는다.'
const REPORT_GUIDE = '점수나 등급은 매기지 않는다. 리포트 항목마다 잘 드러난 부분과 미흡했던 부분을 서술하고 근거가 된 답변을 인용한다. 합격 여부 판단은 쓰지 않는다.'
function reportItems(track, kind) {
  const exp = track === 'EXPERIENCED'
  if (kind === 'JOB' && exp) return [['Job Description', '공고의 직무 내용과 지원자의 경력 · 경험이 맞는가'], ['보유역량 FIT', '업무 경험/성과, 전문지식']]
  if (kind === 'JOB') return [['직무 역량', '직무 지식과 경험을 구체적 사례로 설명하는가'], ['문제 해결', '문제의 원인을 파악하고 해결한 과정이 논리적인가'], ['협업과 소통', '함께 일하는 상황에서 본인의 역할과 행동이 드러나는가']]
  if (exp) return [['협업과 소통', '이해관계가 다른 상대와 일할 때 본인의 역할과 행동이 드러나는가'], ['이직 동기', '회사를 옮긴 기준이 일관되고 이번 지원과 이어지는가'], ['조직 적응', '새 조직의 방식에 맞추고 필요한 변화를 제안한 경험이 있는가']]
  return [['협업과 소통', '갈등 상황에서 본인의 역할과 행동이 드러나는가'], ['태도와 책임감', '맡은 일을 끝까지 해내고 결과에 책임지는 모습이 보이는가'], ['가치관', '중요하게 여기는 원칙이 실제 선택과 행동으로 이어졌는가']]
}

// ---- 문서 절 ----
const md = []
TABLES.forEach((t, i) => {
  md.push(`### 3.${i + 1} \`${t.name}\` — ${t.title}`, '', t.desc, '')
  md.push('| 칸 | 형식 | NULL | 기본값 | 뜻 |', '|---|---|---|---|---|')
  for (const [c, ty, nl, m] of allCols(t)) md.push(`| \`${c}\` | ${ty} | ${nl} | ${defOf(t, c) ? `\`${defOf(t, c)}\`` : ''} | ${m} |`)
  md.push('', '- 제약:', `  - 기본 키 (${t.pk.map((c) => `\`${c}\``).join(', ')})`)
  for (const c of checksOf(t)) md.push(`  - \`CHECK (${c})\``)
  if (t.prefix) md.push(`- ID 매기기: \`${keyExpr(t.prefix)}\`.`)
  md.push(`- 외래 키: ${t.fks.length ? t.fks.map(([c, rt, rc]) => `\`${c}\` → \`${rt}.${rc}\``).join(', ') : '없음'}.`)
  md.push(...(t.notes || []), '')
})
md.push('### 3.7 처음 값', '', '설치할 때 등록아이디 `SYSTEM` 으로 넣는다(목업 `mocks/data.js` 그대로).', '')
md.push('- 에이전트 14개: 유형 7개 × (인성 면접 `PERSONALITY` 순서 1, 직무 면접 `JOB` 순서 2). 면접 AI 사용 여부는 신입 `N` · 경력 `Y`, 사용 여부 `Y`, 켠 적 `Y`(2026-11-26 사용자 결정).')
md.push('- 질문 준비: 최대 질문 수 5, 예상 꼬리 질문 수 2, 공통 금지 질문 없음, 두 저장 칸은 `SYSTEM` · 넣은 때.')
md.push(`- 꼬리 질문 추천: 지침 "${FOLLOW_GUIDE}", 추천 수 2, 페르소나 반영 \`Y\`, 금지 질문은 경력만 "${FOLLOW_BAN_EXP}".`)
md.push(`- 리포트 작성: 잘 드러남 · 미흡 · 인용 \`Y\`, 확인 안 됨 \`N\`, 지침 "${REPORT_GUIDE}"`)
md.push('- 질문 유형: 없다(관리자가 넣는다. 목업의 견본 질문 유형은 화면을 보기 위한 것이다).')
md.push('- 리포트 항목:', '', '| 면접 종류 | 구분 | 항목(순서대로) |', '|---|---|---|')
for (const [kind] of KINDS) for (const tr of ['NEW_GRAD', 'EXPERIENCED']) md.push(`| \`${kind}\` | ${tr === 'NEW_GRAD' ? '신입' : '경력'} | ${reportItems(tr, kind).map(([n]) => n).join(' · ')} |`)
md.push('')

const DOC = path.join(__dirname, '../../docs/20261204/agent-db.md')
const BEGIN = '<!-- 표별 칸: tools/db/build-agent-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표별 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const lit = (s) => (s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`)
const sql = [
  '-- 새 구상(docs/20261204/agent-db.md)의 에이전트 관리 표 6개와 처음 값. Oracle 19c.',
  '-- tools/db/build-agent-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 시퀀스는 sequences.sql 이 먼저 만든다. 신입 질문(new-grad-generation-db.sql)보다 먼저 돌린다.',
  '',
]
for (const t of TABLES) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${defOf(t, c) ? ` DEFAULT ${defOf(t, c)}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name}_primary_key PRIMARY KEY (${t.pk.join(', ')})`)
  checksOf(t).forEach((c, k) => lines.push(`  CONSTRAINT ${t.name}_check_${k + 1} CHECK (${c})`))
  sql.push(`-- ${t.title}`, `CREATE TABLE ${t.name} (`, lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${t.title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`)
  if (t.prefix) sql.push(`-- ID: ${keyExpr(t.prefix)}`)
  for (const [c, rt, rc] of t.fks) sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_${c}_foreign_key FOREIGN KEY (${c}) REFERENCES ${rt}(${rc});`)
  for (const u of t.rawUniques || []) sql.push(`CREATE UNIQUE INDEX ${t.name}_${u.suffix}_unique ON ${t.name} (${u.expr});`)
  for (const ix of t.indexes || []) sql.push(`CREATE INDEX ${t.name}_${ix.join('_')}_index ON ${t.name} (${ix.join(', ')});`)
  sql.push('')
}
const AUDIT = "'N', 'SYSTEM', SYSTIMESTAMP, 'SYSTEM', SYSTIMESTAMP"
const AUDIT_COLS = 'is_deleted, created_by, created_at, updated_by, updated_at'
sql.push('-- 처음 값(목업의 에이전트 14개와 설정)', 'DECLARE', '  v_agent_id VARCHAR2(20 CHAR);', 'BEGIN')
for (const [track, type] of AGENT_TYPES) {
  KINDS.forEach(([kind, kindName], i) => {
    const exp = track === 'EXPERIENCED'
    sql.push(`  -- ${track} ${type} ${kind}`)
    sql.push(`  INSERT INTO agent (agent_id, track, applicant_type, interview_kind_code, interview_kind_name, sort_order, is_ai_enabled, is_enabled, has_been_enabled, ${AUDIT_COLS}) VALUES (${keyExpr('AGT')}, '${track}', '${type}', '${kind}', '${kindName}', ${i + 1}, '${exp ? 'Y' : 'N'}', 'Y', 'Y', ${AUDIT}) RETURNING agent_id INTO v_agent_id;`)
    sql.push(`  INSERT INTO question_generation_setting (agent_id, max_question_count, expected_follow_up_count, question_setting_updated_by, question_setting_updated_at, banned_question_updated_by, banned_question_updated_at, ${AUDIT_COLS}) VALUES (v_agent_id, 5, 2, 'SYSTEM', SYSTIMESTAMP, 'SYSTEM', SYSTIMESTAMP, ${AUDIT});`)
    sql.push(`  INSERT INTO follow_up_setting (agent_id, generation_guide, recommendation_count, use_persona_tone, banned_question, ${AUDIT_COLS}) VALUES (v_agent_id, ${lit(FOLLOW_GUIDE)}, 2, 'Y', ${exp ? lit(FOLLOW_BAN_EXP) : 'NULL'}, ${AUDIT});`)
    sql.push(`  INSERT INTO report_setting (agent_id, include_good, include_weak, include_unknown, include_quote, writing_guide, ${AUDIT_COLS}) VALUES (v_agent_id, 'Y', 'Y', 'N', 'Y', ${lit(REPORT_GUIDE)}, ${AUDIT});`)
    reportItems(track, kind).forEach(([n, d], k) => sql.push(`  INSERT INTO report_item (report_item_id, agent_id, sort_order, item_name, description, ${AUDIT_COLS}) VALUES (${keyExpr('RPI')}, v_agent_id, ${k + 1}, ${lit(n)}, ${lit(d)}, ${AUDIT});`))
  })
}
sql.push('END;', '/', 'COMMIT;', '')
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/agent-db.sql'), sql.join('\n'))
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))

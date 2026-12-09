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

// 기본 키: 채용 시즌 ID와 같은 방식(2026-12-04 사용자 지시 "아이디를 숫자로 하지말고 채용시즌과 동일한 방식으로").
// 머리글자 3자리 + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 시퀀스는 공유 시퀀스 넷 가운데 하나(docs/20261204/sequences.md).
const KEY_DIGITS = 8
const KEY = (col, label, prefix) => [col, V(20), 'N', `${label}. \`${prefix}\` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 ${KEY_DIGITS}자리(앞을 0으로 채움). 예 \`${prefix}20261204${'1'.padStart(KEY_DIGITS, '0')}\`. 만들 때 매기고 바꾸지 않는다`, prefix]
const keyCheck = (t) => `REGEXP_LIKE(${t.pk}, '^${t.prefix}[0-9]{${8 + KEY_DIGITS}}$')`
const keyExpr = (t) => `'${t.prefix}' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(${t.seq}.NEXTVAL, ${KEY_DIGITS}, '0')`

// 칸: [이름, 형식, NULL 가능(Y/N), 뜻]
const TABLES = [
  {
    name: 'new_grad_pre_interview_report',
    title: '사전 리포트',
    pk: 'pre_interview_report_id',
    prefix: 'NGP',
    seq: 'new_grad_sequence',
    desc: '신입 지원자 한 명의 사전 리포트를 한 번 만든 것. 다시 만들면 새 줄, 다시 시도하면 같은 줄을 고친다.',
    sequence: true,
    cols: [
      KEY('pre_interview_report_id', '사전 리포트 ID', 'NGP'),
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
    pk: 'question_set_id',
    prefix: 'NGQ',
    seq: 'question_sequence',
    desc: '신입 지원자 한 명 × 면접 종류 하나의 질문을 한 번 만든 것. 기본 묶음(관리자 · 저녁 자동 생성)과 면접위원 묶음을 `creator_kind` 로 나눈다. 질문 한 줄은 `../20261201/` 3.29가 이 `question_set_id` 를 가리킨다.',
    sequence: true,
    cols: [
      KEY('question_set_id', '질문 묶음 ID', 'NGQ'),
      REC,
      ['agent_id', V(20), 'N', '어느 에이전트(유형 × 면접 종류)로 만든 질문인가 → `agent.agent_id`(`agent-db.md`). 면접 일정과는 `agent.interview_kind_code` 로 잇는다(2026-12-04 에이전트 설계: 신입에도 새 면접 종류를 더할 수 있어 면접 종류 코드 대신)'],
      APP,
      ['creator_kind', V(20), 'N', '만든 쪽. `DEFAULT`(기본) · `INTERVIEWER`(면접위원)'],
      ['interviewer_employee_number', V(30), 'Y', '면접위원 묶음을 만든 면접위원의 사번(사내 유저 표, 외래 키 없음). 기본 묶음은 NULL'],
      ['pre_interview_report_id', V(20), 'Y', '만들 때 쓴 사전 리포트 → `new_grad_pre_interview_report.pre_interview_report_id`. 리포트가 실패했으면 NULL'],
      ['regeneration_scope', V(20), 'N', '만든 범위. `ALL`(전체. 처음 · 저녁 자동 생성도) · `SELECTED`(고른 질문만, `../20261201/` 3.26의 6번)'],
      ['base_question_set_id', V(20), 'Y', '고른 질문만 다시 만들 때 바탕 묶음 → `new_grad_question_set.question_set_id`. `ALL` 이면 NULL'],
      ['target_question_count', N(2), 'N', '목표 질문 수(1~10). 만들기 시작할 때 질문 준비의 최대 질문 수를 옮겨 적는다'],
      ['generation_result', V(20), 'N', '상태 · 결과. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `OK`(정상) · `SHORT`(개수 부족) · `FALLBACK`(대체 질문이 들어감) · `FAILED`(실패). 코드 그룹 `QUESTION_RESULT`(codes.md 2.7)'],
      ...ATTEMPT,
      ...AFTER,
    ],
    checks: [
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
      "creator_kind = 'DEFAULT' OR regeneration_scope = 'SELECTED'",
    ],
    fks: [
      ['pre_interview_report_id', 'new_grad_pre_interview_report', 'pre_interview_report_id'],
      ['base_question_set_id', 'new_grad_question_set', 'question_set_id'],
      ['agent_id', 'agent', 'agent_id'],
    ],
    fnUniques: [{ suffix: 'current', cols: ['recruitment_id', 'agent_id', 'applicant_number'], nvl: 'interviewer_employee_number' }],
    indexes: [['recruitment_id', 'agent_id', 'applicant_number'], ['agent_id'], ['generation_result', 'next_attempt_at'], ['pre_interview_report_id'], ['base_question_set_id']],
    notes: [
      '- 함수 유니크 인덱스 `current`: 지금 쓰는 묶음은 (시즌, 에이전트, 접수번호, 만든 면접위원)마다 하나(기본 묶음은 사번 자리를 `-` 로 센다. 지운 줄은 세지 않는다).',
      '- 찾기용 인덱스: (`recruitment_id`, `agent_id`, `applicant_number`) 면접의 묶음 찾기, `agent_id`(에이전트를 지울 때 쓰였는지 보기), (`generation_result`, `next_attempt_at`) 다시 시도할 줄 찾기, 외래 키 칸 `pre_interview_report_id` · `base_question_set_id`.',
      '- 면접위원 묶음은 늘 고른 질문만(`SELECTED`)이다(`CHECK`). 2026-12-09 전에는 묶음에 `persona_id` 를 두고 "페르소나 적용하기"로 전체를 다시 만들었으나 없앴다. 페르소나는 질문 줄(3.3)에 둔다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘").',
      '- 지원자 일정과는 (시즌, `agent.interview_kind_code`, 접수번호) 글자로 잇는다(외래 키 없음). 신입에 새로 더한 면접 종류는 일정이 없다.',
      '- 잠기는 때 · 만든 결과를 가르는 기준 · 고른 질문만 다시 만들기는 `../20261201/` 3.26 · 3.28 그대로다.',
    ],
  },
  {
    name: 'new_grad_question',
    title: '면접 질문',
    pk: 'question_id',
    prefix: 'NGI',
    seq: 'question_sequence',
    noRecruitment: true,
    desc: '질문 묶음 안의 질문 하나. 예상 꼬리 질문도 이 표에 두고 위 질문을 가리킨다. 결과가 나올 때 묶음의 상태와 한 트랜잭션에서 한꺼번에 넣는다(2.4). 물었음 표시(3.5)가 이 ID를 가리킨다.',
    cols: [
      KEY('question_id', '질문 ID', 'NGI'),
      ['question_set_id', V(20), 'N', '어느 묶음의 질문인가 → `new_grad_question_set.question_set_id`'],
      ['parent_question_id', V(20), 'Y', '예상 꼬리 질문이면 위 질문 → `new_grad_question.question_id`. 준비된 질문은 NULL'],
      ['question_type_id', V(20), 'Y', '어느 질문 유형으로 만들었나 → `question_type.question_type_id`(`agent-db.md`). 예상 꼬리 질문이나 질문 유형 없이 만든 질문은 NULL. 질문 유형을 지워도(지움 표시) 그대로 가리킨다'],
      ['question_type_name', V(100), 'Y', '만든 때의 질문 유형 이름. 질문 유형을 고치거나 지워도 남는다'],
      ['question_type_priority', N(10), 'Y', '만든 때의 질문 유형 우선순위(화면의 "우선순위 n"). 예상 꼬리 질문이거나 질문 유형 없이 만들었으면 NULL'],
      ['copied_from_question_id', V(20), 'Y', '고른 질문만 다시 만들 때 바탕 묶음에서 그대로 옮겨 적은 줄이면 그 줄 → `new_grad_question.question_id`. NULL = 이 묶음에서 AI가 만든 줄'],
      ['persona_id', V(20), 'Y', '이 줄을 만들 때 쓴 페르소나 → `persona.persona_id`. NULL = 페르소나 없이(기본 묶음의 줄, 페르소나 없이 다시 만든 줄). 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 질문과 함께 새로 나온 예상 꼬리 질문에도 같은 페르소나를 적는다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")'],
      ['generated_question_set_id', V(20), 'N', '이 줄을 AI가 실제로 만든 묶음 → `new_grad_question_set.question_set_id`. 이 묶음에서 만든 줄은 자기 묶음, 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 그 묶음이 면접위원 묶음이면 "다시 만든 줄"이고, 예상 꼬리 질문의 값이 위 질문과 다르면 꼬리 질문만 따로 다시 만든 것이다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")'],
      ['sequence_number', N(3), 'N', '순서. 준비된 질문은 묶음 안, 예상 꼬리 질문은 위 질문 안에서 1부터'],
      ['question_text', V(1000), 'N', '질문 글'],
      ['referenced_information', V(500), 'Y', '참고한 지원자 정보. AI가 본 정보의 이름을 쉼표로 잇는다(예: 학력, 대내외활동)'],
      ['is_fallback', V(1), 'N', '대체 질문인가(AI가 못 만들어 질문 유형의 대체 질문을 넣음)'],
    ],
    checks: [YN('is_fallback'), 'sequence_number >= 1', 'parent_question_id IS NULL OR parent_question_id <> question_id', "(copied_from_question_id IS NULL AND generated_question_set_id = question_set_id) OR (copied_from_question_id IS NOT NULL AND generated_question_set_id <> question_set_id)"],
    fks: [
      ['question_set_id', 'new_grad_question_set', 'question_set_id'],
      ['parent_question_id', 'new_grad_question', 'question_id'],
      ['copied_from_question_id', 'new_grad_question', 'question_id'],
      ['question_type_id', 'question_type', 'question_type_id'],
      ['persona_id', 'persona', 'persona_id'],
      ['generated_question_set_id', 'new_grad_question_set', 'question_set_id'],
    ],
    rawUniques: [{ suffix: 'order', expr: "question_set_id, NVL(parent_question_id, '-'), sequence_number" }],
    indexes: [['parent_question_id'], ['copied_from_question_id'], ['question_type_id'], ['persona_id'], ['generated_question_set_id']],
    notes: [
      "- 함수 유니크 인덱스 `order`: (`question_set_id`, `NVL(parent_question_id, '-')`, `sequence_number`). 같은 묶음 · 같은 위 질문 안에서 순서가 겹치지 않는다. 묶음으로 찾을 때도 이 인덱스가 쓰여 `question_set_id` 인덱스를 따로 두지 않는다.",
      '- 찾기용 인덱스: `parent_question_id`(꼬리 질문), `copied_from_question_id`, `question_type_id`, `persona_id`(페르소나를 지울 때 쓰는지 보기), `generated_question_set_id`(외래 키 칸).',
      '- `CHECK`: 이 묶음에서 만든 줄(`copied_from_question_id` NULL)은 `generated_question_set_id` 가 자기 묶음이고, 옮겨 적은 줄은 다른 묶음이다.',
      '- **질문마다 페르소나 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")**: 면접위원의 다시 만들기는 늘 고른 질문 · 예상 꼬리 질문만이고(`SELECTED`), 한 요청에 페르소나는 하나다(없으면 페르소나 없이). 페르소나는 묶음이 아니라 질문 줄의 `persona_id` 에 남고, 옮겨 적을 때 `persona_id` · `generated_question_set_id` 를 그대로 옮기므로 여러 번 다시 만들어도 앞에서 다시 만든 줄의 페르소나가 남는다. 화면의 배지: 준비된 질문은 `generated_question_set_id` 의 묶음이 면접위원 묶음이면 "다시 만듦"(페르소나가 있으면 그 이름 · 색), 예상 꼬리 질문은 그 값이 위 질문과 다를 때만 따로 배지를 붙인다(위 질문과 함께 새로 나온 꼬리 질문은 위 질문의 배지로 보인다). 기본 묶음의 줄은 페르소나가 NULL이다(서버가 지킨다).',
      '- 옮겨 적은 꼬리 질문의 `parent_question_id` 는 새 묶음의 위 질문을 가리킨다(바탕 묶음의 줄을 가리키지 않는다).',
      '- 채용 시즌 칸을 두지 않는다. 묶음(`question_set_id`)을 따라가면 나온다.',
      '- 사람이 질문을 고치거나 더하지 않는다. 수정아이디 · 수정일은 등록과 같고, 지울 때(`is_deleted`)만 바뀐다.',
    ],
  },
  {
    name: 'new_grad_question_type_judgment',
    title: '질문 유형 판단 결과',
    pk: ['question_set_id', 'priority_order'],
    noRecruitment: true,
    desc: '기본 질문 묶음을 만들 때 질문 유형마다 "이 지원자가 대상 조건에 해당하는가"를 판단한 결과. 보여 줄 화면은 아직 없다(목업에 없음, 화면 미정). 표는 2026-12-03 사용자 결정으로 둔다. 규칙은 `../20261201/` 3.30 그대로이고, 다시 시도와의 관계는 2.4.',
    cols: [
      ['question_set_id', V(20), 'N', '어느 질문 묶음을 만들 때의 판단인가 → `new_grad_question_set.question_set_id`. 기본 묶음만'],
      ['priority_order', N(10), 'N', '판단한 때의 질문 유형 우선순위'],
      ['question_type_id', V(20), 'N', '어느 질문 유형인가 → `question_type.question_type_id`(`agent-db.md`). 질문 유형을 지워도(지움 표시) 그대로 가리킨다'],
      ['question_type_name', V(100), 'N', '판단한 때의 질문 유형 이름'],
      ['target_kind', V(10), 'N', '판단한 때의 질문 대상. `RULE`(조건에 해당하는 지원자) · `ALL`(모든 지원자). 코드 그룹 `QUESTION_TARGET`(codes.md 2.11)'],
      ['target_rule', V(1000), 'Y', '판단한 때의 대상 조건 글. `ALL` 이면 NULL'],
      ['judgment_result', V(20), 'N', '판단 결과. `HIT`(해당) · `MISS`(해당 없음) · `UNKNOWN`(판단 불가) · `VALUE_MISMATCH`(값 불일치)'],
      ['judgment_reason', V(1000), 'Y', '근거. 판단에 쓴 지원자 정보의 실제 값(예: 환산학점 4.48 · 졸업여부 졸업예정). 값 불일치면 두 값을 함께. `ALL` 이면 NULL'],
      ['is_question_made', V(1), 'N', '이 질문 유형으로 질문을 만들었나(대체 질문도 만든 것으로 본다)'],
    ],
    checks: [
      "target_kind IN ('RULE', 'ALL')",
      "judgment_result IN ('HIT', 'MISS', 'UNKNOWN', 'VALUE_MISMATCH')",
      YN('is_question_made'),
      "target_kind = 'RULE' OR (judgment_result = 'HIT' AND target_rule IS NULL)",
      "judgment_result IN ('HIT', 'UNKNOWN') OR is_question_made = 'N'",
    ],
    fks: [['question_set_id', 'new_grad_question_set', 'question_set_id'], ['question_type_id', 'question_type', 'question_type_id']],
    indexes: [['question_type_id']],
    notes: [
      '- 아무 표도 이 표를 가리키지 않으므로 ID 없이 (묶음, 우선순위)를 기본 키로 쓴다. 기본 키가 묶음으로 시작하므로 묶음으로 찾는 인덱스를 따로 두지 않는다.',
      '- 찾기용 인덱스: `question_type_id`(외래 키 칸).',
      '- 채용 시즌 칸을 두지 않는다. 묶음을 따라가면 나온다.',
      '- 기본 묶음에만 둔다. DB가 기본 묶음인지 검사하지 못하므로 서버가 지킨다.',
    ],
  },
  {
    name: 'new_grad_question_asked_mark',
    title: '물었음 표시',
    pk: ['question_id', 'employee_number'],
    noRecruitment: true,
    desc: '조면접에서 면접위원 한 명이 질문 하나에 "물었음"을 표시한 것. 면접위원마다 따로 표시한다(2026-12-05 사용자 "각각의 면접관이 물어본걸 체크하기로 하였기 때문에 남겨야해"). 목업은 브라우저에만 두었다.',
    cols: [
      ['question_id', V(20), 'N', '물은 질문(준비된 질문 · 예상 꼬리 질문) → `new_grad_question.question_id`'],
      ['employee_number', V(30), 'N', '표시한 면접위원의 사번(사내 유저 표 `USERS.EMP_NO`, 외래 키 없음). 그 면접의 면접위원만'],
    ],
    checks: [],
    fks: [['question_id', 'new_grad_question', 'question_id']],
    indexes: [['employee_number']],
    notes: [
      '- 기본 키 (질문, 면접위원): 면접위원마다 한 질문에 한 번. 기본 키가 질문으로 시작하므로 질문으로 찾는 인덱스를 따로 두지 않는다.',
      '- 찾기용 인덱스: `employee_number`(면접위원이 연 면접의 표시를 한꺼번에 읽기).',
      '- **표시를 지우면 줄을 실제로 지운다**(지움 표시를 쓰지 않는 예외. 경력 물었음 표시 `experienced-db.md` 3.22와 같다). 다시 표시하면 새 줄이고, 등록일이 표시한 때다. `is_deleted` 는 늘 `N`.',
      '- 채용 시즌 칸을 두지 않는다. 질문 → 묶음을 따라가면 나온다.',
      '- 신입은 면접 중 꼬리 질문 추천을 저장하는 표가 없어 질문 표만 가리킨다. 추천을 저장하게 되면 경력처럼 추천 칸을 더한다.',
      '- 등록아이디 · 수정아이디는 표시한 면접위원의 사번이다(끝 다섯 칸의 설명 가운데 "만들기를 누른 사람 · 저녁 자동 생성"은 이 표에 해당하지 않는다).',
      '- 묶음이 바뀔 때 · 처음 질문으로 돌아갈 때 · 위 질문과 예상 꼬리 질문을 함께 표시하는 규칙은 2.2의 7번.',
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
const DEFAULTS = { is_deleted: "'N'", is_fallback: "'N'",is_current: "'N'", needs_regeneration: "'N'", attempt_count: '1' }
const CHECK_DELETED = YN('is_deleted')
const allCols = (t) => [...t.cols, ...tail()]

for (const t of TABLES) {
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
  const names = [t.name, `${t.name}_primary_key`, ...t.fks.map(([c]) => `${t.name}_${c}_foreign_key`), ...t.indexes.map((ix) => `${t.name}_${ix.join('_')}_index`)]
  for (const n of names) if (n.length > 128) throw new Error(`이름이 깁니다: ${n}`)
}

const pkList = (t) => (Array.isArray(t.pk) ? t.pk : [t.pk])
const checksOf = (t) => [CHECK_DELETED, ...(t.prefix ? [keyCheck(t)] : []), ...t.checks]
const fksOf = (t) => [...(t.noRecruitment ? [] : [['recruitment_id', 'new_grad_recruitment', 'recruitment_id']]), ...t.fks]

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
  md.push('- 제약:', `  - 기본 키 (${pkList(t).map((c) => `\`${c}\``).join(', ')})`)
  for (const c of checksOf(t)) md.push(`  - \`CHECK (${c})\``)
  if (t.prefix) md.push(`- ID 매기기: \`${keyExpr(t)}\`. 시퀀스(\`${t.seq}\`)는 다른 표와 나눠 쓰고, 날짜가 바뀌어도 이어지며, 99,999,999 다음은 1이다(\`sequences.md\`).`)
  md.push(`- 외래 키: ${fksOf(t).map(([c, rt, rc]) => `\`${c}\` → \`${rt}.${rc}\``).join(', ')}.`)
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
  `-- 새 구상(docs/20261204/new-grad-generation-db.md)의 신입 사전 리포트 · 질문 묶음 · 질문 · 판단 결과 · 물었음 표시 표 ${TABLES.length}개. Oracle 19c.`,
  '-- tools/db/build-newgrad-generation-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 시퀀스는 sequences.sql, 채용 시즌(new_grad_recruitment)은 new-grad-db.sql 이 먼저 만든다.',
  '',
]
for (const t of TABLES) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  sql.push(`-- ${t.title}`, `CREATE TABLE ${t.name} (`)
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name}_primary_key PRIMARY KEY (${pkList(t).join(', ')})`)
  ;checksOf(t).forEach((c, k) => lines.push(`  CONSTRAINT ${t.name}_check_${k + 1} CHECK (${c})`))
  sql.push(lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${t.title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`)
  if (t.prefix) {
    sql.push(`-- ID: ${keyExpr(t)}. 시퀀스는 sequences.sql 이 먼저 만든다`)
  }
  for (const [c, rt, rc] of fksOf(t)) sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_${c}_foreign_key FOREIGN KEY (${c}) REFERENCES ${rt}(${rc});`)
  for (const u of t.rawUniques || []) sql.push(`CREATE UNIQUE INDEX ${t.name}_${u.suffix}_unique ON ${t.name} (${u.expr});`)
  for (const f of t.fnUniques || []) sql.push(`CREATE UNIQUE INDEX ${t.name}_${f.suffix}_unique ON ${t.name} (${fnExpr(f)});`)
  for (const ix of t.indexes) sql.push(`CREATE INDEX ${t.name}_${ix.join('_')}_index ON ${t.name} (${ix.join(', ')});`)
  sql.push('')
}
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/new-grad-generation-db.sql'), sql.join('\n'))
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))

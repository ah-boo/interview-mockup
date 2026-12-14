# 9. 경력 면접 방 · 리포트

> 2026-12-14 사용자 결정 "제안대로". 기준은 목업 면접위원 경력 화면(`features/room/RoomPage.vue` 면접 방, `features/interviewer/ReviewPage.vue` 면접 후)과 관리자 경력 리포트(`experiencedApi.reports`), `mocks/server.js` 의 `/rooms/*` · `/follow-ups/*` · `/interviews/*` · `/me/experienced/*` 경로다.
> 12/05 설계(`idea-db-20261212` 브랜치 `docs/20261204/experienced-db.md` 2절 10번 · 3.17 ~ 3.25)를 이어 쓰고, 아래 "12/05와 다른 점"만 바꿨다. 모든 표는 공통 규칙(`common-rules.md`)을 따른다.

## 1. 구성

| # | 표 | 한 줄 | 기본 키 |
|---|---|---|---|
| 1 | `experienced_interview_session` | 면접 한 건의 방 | `interview_session_id`(`ERM`) |
| 2 | `experienced_interview_utterance` | 받아 적은 말 한 토막 | `utterance_id`(`EUT`) |
| 3 | `experienced_follow_up_recommendation` | AI가 추천한 꼬리 질문 하나 | `recommendation_id`(`EFR`) |
| 4 | `experienced_follow_up_adoption` | 면접위원이 추천을 채택한 것 | (추천, 사번) |
| 5 | `experienced_question_asked_mark` | 면접위원의 물었음 표시 | (질문 또는 추천, 사번) |
| 6 | `experienced_interviewer_memo` | 면접위원의 메모 | (면접 키, 사번) |
| 7 | `experienced_interview_evaluation` | 면접위원이 리포트 항목마다 적은 평가 | (면접 키, 사번, 리포트 항목) |
| 8 | `experienced_interview_report` | 면접 한 건의 AI 리포트 | 면접 키 |
| 9 | `experienced_mail_delivery` | AI 리포트를 면접위원에게 보내는 메일 | (면접 키, 사번) |

- 면접 한 건 = 면접 일정 한 줄(`experienced-applicant.md` 4.11), 우리가 만든 면접 키(`interview_id`)로 가리킨다. 화면 주소(`/interviews/면접 키`)와 Agent 연결도 이 키를 쓴다.
- ID는 경력용 시퀀스 `experienced_sequence`.

## 2. 12/05와 다른 점

1. **AI가 만든 줄에 모델 · 지시문 판을 남긴다**(공통 규칙 B4): 실시간 꼬리 질문 추천에 `ai_model_name` · `prompt_version`, AI 리포트에 `prompt_version` 을 더했다.
2. **물었음 표시는 면접 방을 시작한 뒤에만 받는다**: 시작 전이면 409 `ROOM_NOT_STARTED`(목업이 종료에 이미 쓰는 코드). 신입 6-4의 "면접일부터"와 같은 뜻이다(경력 방은 면접일에만 시작할 수 있다). **목업에는 아직 넣지 않았다.**
3. **물었음 표시의 별도 ID(`EAM`)를 없앴다**: (질문, 사번) · (추천, 사번)이 키다(신입 물었음 표시와 같다). 끄면 줄을 실제로 지운다.

## 3. 규칙 (12/05 그대로)

1. 면접 방 · 메모 · 평가 · AI 리포트는 면접 키를, 받아 적은 말 · 꼬리 질문 추천은 면접 방을, 채택은 추천을, 메일은 AI 리포트를 가리킨다. 면접의 질문은 (지원자ID, 에이전트)의 지금 쓰는 질문 묶음이다(면접위원마다 자기 묶음이 있으면 그것).
2. 면접 방은 면접일에만 시작한다(409 `INTERVIEW_NOT_TODAY`). 시작하면 그 면접의 일정 · 면접위원 · 질문 묶음을 바꾸지 않는다(다시 불러와도, 다시 추출해도).
3. 면접 AI 사용 여부가 `N` 인 에이전트의 면접은 녹음 · 받아 적기 · 실시간 꼬리 질문 추천 · AI 리포트가 없다(받아 적기 표 요청은 409 `LIVE_DISABLED`, AI 리포트는 `SKIPPED` · `LIVE_OFF`).
4. 받아 적은 말: 면접 중 실시간(`LIVE`)과 면접 뒤 다시 받아 적은 것(`POST`)을 나눠 둔다. 말한 사람은 면접위원 · 지원자 · 미확인 셋. 보관 기간 없이 남긴다.
5. 채택한 꼬리 질문은 질문 줄을 새로 만들지 않고 채택 표에 남긴다(눌러서 `CLICK` · 말로 물어 저절로 `SPOKEN`).
6. 물었음 표시 · 채택 · 메모 · 평가는 그 면접의 면접위원(면접 일정 × 면접위원)만 적는다. 평가 · 메모는 적은 본인만 본다. 관리자도 볼 수 없다(12/05 "일단").
7. 면접위원 묶음을 다시 만들거나 "처음 질문으로" 하면 그 면접위원의 다시 만든 질문의 물었음 표시를 지운다. 추천의 표시는 그대로 둔다(추천은 면접 방에 붙는다).
8. 면접 평가: 끝나지 않은 면접은 409 `EVAL_NOT_DONE`, 1,000자 넘음 400 `EVAL_TOO_LONG`. 처음 적은 때의 리포트 항목 이름 · 순서를 옮겨 둔다.
9. AI 리포트 · 메일: 상태 `PENDING` · `RUNNING` · `RETRY` · `SUCCEEDED` · `FAILED` · `SKIPPED`, 다시 시도 · 가져가기 규칙은 `experienced-applicant.md` 3절 8번. 면접 방이 끝나면 AI 리포트 줄을 `PENDING` 으로 넣고, 리포트가 되면 그 면접의 면접위원마다 메일 줄을 넣는다.
10. 이 표들이 원본이다. 면접 중에 바로 이 표에 쓴다(옛 `IV_*` 표에 쓰고 옮겨 적는 방식은 없다).
11. 물었음 표시는 지우면 줄을 실제로 지운다(공통 규칙 A5의 예외). 나머지는 지움 표시다.

## 4. 표별 칸

### 4.1 `experienced_interview_session` — 경력 면접 방

경력 면접 한 건(면접ID)의 방 하나. 그 면접의 면접위원이 처음 열 때 만든다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_session_id` | VARCHAR2(20 CHAR) | N |  | 면접 방 ID. `ERM` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `ERM2026120500000001`. 시퀀스 `experienced_sequence` | - |
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 어느 면접의 방인가 → `experienced_interview_schedule.interview_id`(1 : 0..1) | - |
| `session_status` | VARCHAR2(20 CHAR) | N |  | 상태 `CREATED`(열었지만 시작 전) · `LIVE`(진행 중) · `ENDED`(끝남) | - |
| `main_interviewer_employee_number` | VARCHAR2(30 CHAR) | Y |  | 마이크를 맡은 면접위원(메인 면접위원)의 사번. 면접 AI를 쓰지 않거나 정하기 전이면 NULL | - |
| `speech_recognition_model_name` | VARCHAR2(100 CHAR) | Y |  | 받아 적기에 쓴 음성 인식 모델 이름 | - |
| `started_at` | TIMESTAMP | Y |  | 시작한 때 | - |
| `started_by` | VARCHAR2(30 CHAR) | Y |  | 시작을 누른 면접위원의 사번 | - |
| `ended_at` | TIMESTAMP | Y |  | 끝낸 때 | - |
| `ended_by` | VARCHAR2(30 CHAR) | Y |  | 끝내기를 누른 면접위원의 사번 | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_session_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(interview_session_id, '^ERM[0-9]{16}$'))`
  - `CHECK (session_status IN ('CREATED', 'LIVE', 'ENDED'))`
  - `CHECK (started_at IS NOT NULL OR session_status = 'CREATED')`
  - `CHECK (ended_at IS NOT NULL OR session_status <> 'ENDED')`
- ID 매기기: `'ERM' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(experienced_sequence.NEXTVAL, 8, '0')`.
- 외래 키: `interview_id` → `experienced_interview_schedule.interview_id`.
- 함수 유니크 인덱스 `schedule`: 면접 하나에 방 하나.
- 시작은 면접일에만(409 `INTERVIEW_NOT_TODAY`). 시작하면 그 면접의 일정 · 면접위원 · 질문 묶음을 바꾸지 않는다(다시 불러와도, 다시 추출해도).
- 끝내면 AI 리포트 줄을 `PENDING`(또는 `SKIPPED`)으로 넣는다.

### 4.2 `experienced_interview_utterance` — 경력 받아 적은 말

면접 방에서 받아 적은 말 한 토막. 면접 AI를 쓰는 면접에만 생긴다. 보관 기간을 두지 않고 남긴다(2026-12-05 사용자 "추후 필요하면 삭제").

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `utterance_id` | VARCHAR2(20 CHAR) | N |  | 받아 적은 말 ID. `EUT` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `EUT2026120500000001`. 시퀀스 `experienced_sequence` | - |
| `interview_session_id` | VARCHAR2(20 CHAR) | N |  | 어느 방의 말인가 → `experienced_interview_session.interview_session_id` | - |
| `transcript_source` | VARCHAR2(10 CHAR) | N | `'LIVE'` | 어느 받아 적기의 결과인가. `LIVE`(면접 중 실시간) · `POST`(면접 뒤 전체 음성을 다시 받아 적음) (결정, 2026-12-05 사용자 "권장대로 하자") | - |
| `sequence_number` | NUMBER(10) | N |  | 방 · 출처 안의 순번(1부터) | - |
| `speaker` | VARCHAR2(20 CHAR) | N |  | 말한 사람 `INTERVIEWER`(면접위원) · `CANDIDATE`(지원자) · `UNKNOWN`(미확인) | - |
| `speaker_method` | VARCHAR2(20 CHAR) | Y |  | 말한 사람을 어떻게 알아냈나 `MANUAL` · `QUESTION_MATCH` · `RULE` · `LLM` · `CHANNEL`. 코드 그룹 `SPEAKER_METHOD`(codes.md 2.31, 2026-12-06) | - |
| `raw_text` | VARCHAR2(1000 CHAR) | N |  | 받아 적은 그대로의 글. 1000자를 넘으면 받아 적는 쪽이 다음 토막으로 나눈다 | - |
| `refined_text` | VARCHAR2(1000 CHAR) | Y |  | 다듬은 글. 다듬기 전이면 NULL | - |
| `start_offset_milliseconds` | NUMBER(10) | Y |  | 방을 시작한 때부터 말이 시작된 때까지(1/1000초) | - |
| `end_offset_milliseconds` | NUMBER(10) | Y |  | 방을 시작한 때부터 말이 끝난 때까지(1/1000초) | - |
| `question_id` | VARCHAR2(20 CHAR) | Y |  | 어느 질문에 대한 말인가 → `experienced_question.question_id`. 모르면 NULL | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`utterance_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(utterance_id, '^EUT[0-9]{16}$'))`
  - `CHECK (transcript_source IN ('LIVE', 'POST'))`
  - `CHECK (speaker IN ('INTERVIEWER', 'CANDIDATE', 'UNKNOWN'))`
  - `CHECK (speaker_method IS NULL OR speaker_method IN ('MANUAL', 'QUESTION_MATCH', 'RULE', 'LLM', 'CHANNEL'))`
- ID 매기기: `'EUT' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(experienced_sequence.NEXTVAL, 8, '0')`.
- 외래 키: `interview_session_id` → `experienced_interview_session.interview_session_id`, `question_id` → `experienced_question.question_id`.
- 유니크 인덱스 `order`: 방 · 출처 안에서 순번이 겹치지 않는다. 방으로 찾을 때도 쓰인다.
- **두 받아 적기를 모두 남긴다**: 면접 중 화면은 `LIVE` 를 쓴다. 면접 뒤 다시 받아 적기가 끝나면 AI 리포트 · 기록 보기는 `POST` 를 쓰고, `POST` 가 없거나 실패했으면 `LIVE` 를 쓴다. 꼬리 질문 추천은 `LIVE` 토막을 가리킨다.
- 다시 받아 적으려면 면접이 끝날 때까지 음성을 남겨 둔다(Agent 쪽). 다시 받아 적기가 끝나면 음성은 지운다 **(권장)**. 출처는 화면에 이름으로 나오지 않는 내부 값이라 코드 그룹 없이 `CHECK` 만 둔다.
- 찾기용 인덱스 `question_id`: 질문마다 말 읽기 · 외래 키 칸.
- 면접위원이 말한 사람을 고치면 `speaker` · `speaker_method`(`MANUAL`)를 바꾸고 수정아이디 · 수정일에 남는다.

### 4.3 `experienced_follow_up_recommendation` — 경력 실시간 꼬리 질문 추천

면접 방에서 AI가 추천한 꼬리 질문 하나. 면접위원 모두가 같이 본다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `recommendation_id` | VARCHAR2(20 CHAR) | N |  | 추천 ID. `EFR` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `EFR2026120500000001`. 시퀀스 `experienced_sequence` | - |
| `interview_session_id` | VARCHAR2(20 CHAR) | N |  | 어느 방의 추천인가 → `experienced_interview_session.interview_session_id` | - |
| `utterance_id` | VARCHAR2(20 CHAR) | Y |  | 보고 만든 말 → `experienced_interview_utterance.utterance_id` | - |
| `question_id` | VARCHAR2(20 CHAR) | Y |  | 이어 묻는 질문 → `experienced_question.question_id`. 모르면 NULL | - |
| `origin_kind` | VARCHAR2(20 CHAR) | N |  | 출처 `PREPARED`(예상 꼬리 질문을 추천) · `ANSWER`(답변에서 새로 만듦). 코드 그룹 `FOLLOW_UP_ORIGIN`(codes.md 2.30, 2026-12-06) | - |
| `prepared_question_id` | VARCHAR2(20 CHAR) | Y |  | 추천한 예상 꼬리 질문 → `experienced_question.question_id`. `PREPARED` 일 때만 | - |
| `recommendation_text` | VARCHAR2(1000 CHAR) | N |  | 추천한 질문 글 | - |
| `rationale` | VARCHAR2(500 CHAR) | Y |  | 추천한 까닭 | - |
| `agent_recommendation_key` | VARCHAR2(50 CHAR) | Y |  | Agent가 실시간 이벤트에 붙인 추천 번호(예 `f-3-1-0`). 채택할 때 이 번호로 줄을 찾는다 | - |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | 추천을 만든 AI 모델 이름(공통 규칙 B4, 2026-12-14) | - |
| `prompt_version` | VARCHAR2(30 CHAR) | Y |  | 추천을 만든 지시문 판(공통 규칙 B4, 2026-12-14) | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`recommendation_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(recommendation_id, '^EFR[0-9]{16}$'))`
  - `CHECK (origin_kind IN ('PREPARED', 'ANSWER'))`
  - `CHECK ((origin_kind = 'PREPARED' AND prepared_question_id IS NOT NULL) OR (origin_kind = 'ANSWER' AND prepared_question_id IS NULL))`
- ID 매기기: `'EFR' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(experienced_sequence.NEXTVAL, 8, '0')`.
- 외래 키: `interview_session_id` → `experienced_interview_session.interview_session_id`, `utterance_id` → `experienced_interview_utterance.utterance_id`, `question_id` → `experienced_question.question_id`, `prepared_question_id` → `experienced_question.question_id`.
- 함수 유니크 인덱스 `agent_key`: 한 방 안에서 Agent의 추천 번호가 겹치지 않는다.
- 한 번에 추천하는 수는 그 면접 종류의 꼬리 질문 추천 수(`follow_up_setting.recommendation_count`).

### 4.4 `experienced_follow_up_adoption` — 경력 꼬리 질문 채택

면접위원 한 명이 추천 하나를 채택해 자기 질문 목록에 넣은 것. 면접위원마다 따로다(2026-11-27 사용자 결정).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `recommendation_id` | VARCHAR2(20 CHAR) | N |  | 어느 추천인가 → `experienced_follow_up_recommendation.recommendation_id` | - |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 채택한 면접위원의 사번 | - |
| `adoption_method` | VARCHAR2(20 CHAR) | N |  | 채택 방법 `CLICK`(눌러서) · `SPOKEN`(말로 물어 저절로) | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`recommendation_id`, `employee_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (adoption_method IN ('CLICK', 'SPOKEN'))`
- 외래 키: `recommendation_id` → `experienced_follow_up_recommendation.recommendation_id`.
- 물었는지는 물었음 표시에 둔다.

### 4.5 `experienced_question_asked_mark` — 경력 물었음 표시

면접위원 한 명이 질문 하나에 "물었음"을 표시한 것. 한 줄은 면접 질문 또는 꼬리 질문 추천 가운데 하나만 가리킨다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 표시한 면접위원의 사번 | - |
| `question_id` | VARCHAR2(20 CHAR) | Y |  | 물은 준비된 질문 · 예상 꼬리 질문 → `experienced_question.question_id` | - |
| `recommendation_id` | VARCHAR2(20 CHAR) | Y |  | 물은 꼬리 질문(답변에서 만든 것) → `experienced_follow_up_recommendation.recommendation_id` | - |
| `asked_at_sequence_number` | NUMBER(10) | Y |  | 표시한 때의 받아 적은 말 순번 | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 없음. 아래 함수 유니크 인덱스 둘이 키 노릇을 한다(신입 물었음 표시와 같은 "무엇을 · 누가" 키)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK ((question_id IS NOT NULL AND recommendation_id IS NULL) OR (question_id IS NULL AND recommendation_id IS NOT NULL))`
- 외래 키: `question_id` → `experienced_question.question_id`, `recommendation_id` → `experienced_follow_up_recommendation.recommendation_id`.
- 함수 유니크 인덱스 둘: (`question_id`, `employee_number`) · (`recommendation_id`, `employee_number`). 면접위원마다 한 질문(추천)에 한 줄(2026-12-14 사용자 결정. 별도 ID `EAM` 을 없앰).
- 면접 방을 시작한 뒤(`LIVE` · `ENDED`)에만 받는다. 시작 전이면 409 `ROOM_NOT_STARTED`(2026-12-14 사용자 결정).
- **표시를 지우면 줄을 실제로 지운다**(지움 표시를 쓰지 않는 예외. 다시 표시하면 새 줄).

### 4.6 `experienced_interviewer_memo` — 경력 면접위원 메모

면접위원 한 명이 면접 한 건에 남긴 메모. 방을 열기 전에도 쓰고 면접 뒤에 본다. 본인만 본다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 어느 면접의 메모인가 → `experienced_interview_schedule.interview_id` | - |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 쓴 면접위원의 사번. 그 면접의 면접위원만 | - |
| `memo_text` | CLOB | Y |  | 메모. 다 지우면 NULL | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_id`, `employee_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: `interview_id` → `experienced_interview_schedule.interview_id`.
- AI 리포트에는 넣지 않는다.

### 4.7 `experienced_interview_evaluation` — 경력 면접 평가

면접위원 한 명이 면접 한 건에 리포트 항목 하나마다 적은 평가 글(2026-12-03 사용자 결정). **적은 면접위원 본인만 본다. 관리자도 볼 수 없다**(2026-12-05 사용자 "일단").

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 어느 면접의 평가인가 → `experienced_interview_schedule.interview_id` | - |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 적은 면접위원의 사번 | - |
| `report_item_id` | VARCHAR2(20 CHAR) | N |  | 어느 리포트 항목의 평가인가 → `report_item.report_item_id`. 리포트 항목은 지움 표시만 하므로 비지 않는다 | - |
| `report_item_name` | VARCHAR2(100 CHAR) | N |  | 처음 적은 때의 리포트 항목 이름(항목을 지워도 이 이름으로 보인다) | - |
| `report_item_sort_order` | NUMBER(10) | N |  | 처음 적은 때의 리포트 항목 순서 | - |
| `evaluation_text` | VARCHAR2(1000 CHAR) | N |  | 평가 글(1,000자까지) | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_id`, `employee_number`, `report_item_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: `interview_id` → `experienced_interview_schedule.interview_id`, `report_item_id` → `report_item.report_item_id`.
- 화면은 그 면접의 항목 평가를 한꺼번에 보낸다. 글이 있는 항목은 줄을 넣거나 고치고(지움 표시였으면 되살린다), 글을 다 지운 항목은 지움 표시한다.
- `docs/20261201/` 3.55a는 리포트 항목을 실제로 지워 NULL이 될 수 있어 번호 키를 두었다. 새 구상은 지움 표시만 하므로 (면접, 면접위원, 항목)을 기본 키로 쓴다.
- AI 리포트에는 넣지 않는다.

### 4.8 `experienced_interview_report` — 경력 AI 리포트

경력 면접 한 건의 AI 리포트. 면접 방이 끝나면 넣고 서버가 저절로 만든다. 다시 만들기 버튼이 없어 면접마다 한 줄이고, 다시 시도해도 같은 줄을 고친다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. 어느 면접의 리포트인가 → `experienced_interview_schedule.interview_id`(1 : 0..1) | - |
| `report_status` | VARCHAR2(20 CHAR) | N |  | 상태 `PENDING`(대기) · `RUNNING`(하는 중) · `RETRY`(다시 시도 기다림) · `SUCCEEDED`(됨) · `FAILED`(실패) · `SKIPPED`(하지 않음) | - |
| `content` | CLOB | Y |  | 리포트 전체(JSON 하나. 한 줄 제목 · 전체 의견 · 리포트 항목마다 잘 드러남 · 미흡 · 확인 안 됨 · 인용). 만들기 전이면 NULL | - |
| `referenced_question_count` | NUMBER(5) | Y |  | 참고한 질문 수 | - |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | 만들 때 쓴 AI 모델 이름 | - |
| `prompt_version` | VARCHAR2(30 CHAR) | Y |  | 만들 때 쓴 지시문 판(공통 규칙 B4, 2026-12-14) | - |
| `attempt_count` | NUMBER(3) | N |  | 시도한 횟수. 처음 0 | - |
| `last_attempted_at` | TIMESTAMP | Y |  | 마지막으로 시도를 시작한 때. 시작하기 전(`PENDING`)이면 NULL. 하는 중인 채로 오래 멈춘 작업을 찾는 데 쓴다(3절 8번) | - |
| `next_attempt_at` | TIMESTAMP | Y |  | 다음에 다시 시도할 때. `RETRY` 일 때만 | - |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 마지막 실패 까닭 | - |
| `skip_reason` | VARCHAR2(30 CHAR) | Y |  | 만들지 않은 까닭 `NO_AGENT`(맞는 에이전트 없음) · `AGENT_OFF`(사용 여부 N) · `LIVE_OFF`(면접 AI 사용 여부 N). `SKIPPED` 일 때만 | - |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때 | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (report_status IN ('PENDING', 'RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED', 'SKIPPED'))`
  - `CHECK (attempt_count >= 0)`
  - `CHECK ((report_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (report_status <> 'RETRY' AND next_attempt_at IS NULL))`
  - `CHECK ((report_status = 'SKIPPED' AND skip_reason IN ('NO_AGENT', 'AGENT_OFF', 'LIVE_OFF')) OR (report_status <> 'SKIPPED' AND skip_reason IS NULL))`
- 외래 키: `interview_id` → `experienced_interview_schedule.interview_id`.
- 찾기용 인덱스 (`report_status`, `next_attempt_at`): 다시 시도할 리포트 찾기.
- 이 표가 원본이다(옛 `IV_REPORT` · `IV_AI_JOB` 대신). 가져가는 규칙은 3절 8번.

### 4.9 `experienced_mail_delivery` — 경력 메일 발송

AI 리포트를 면접위원 한 명에게 보내는 메일 하나. 리포트가 만들어지면 그 면접의 면접위원마다 한 줄씩 넣는다. 리포트가 `SKIPPED` 이면 넣지 않는다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 어느 리포트의 메일인가 → `experienced_interview_report.interview_id` | - |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 받는 면접위원의 사번 | - |
| `delivery_status` | VARCHAR2(20 CHAR) | N |  | 상태(AI 리포트와 같은 여섯 값) | - |
| `recipient_email` | VARCHAR2(200 CHAR) | Y |  | 보낸 주소. 보낼 때 사용자 표에서 읽어 남긴다 | - |
| `attempt_count` | NUMBER(3) | N |  | 시도한 횟수. 처음 0 | - |
| `last_attempted_at` | TIMESTAMP | Y |  | 마지막으로 시도를 시작한 때. 시작하기 전(`PENDING`)이면 NULL. 하는 중인 채로 오래 멈춘 작업을 찾는 데 쓴다(3절 8번) | - |
| `next_attempt_at` | TIMESTAMP | Y |  | 다음에 다시 시도할 때. `RETRY` 일 때만 | - |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 마지막 실패 까닭(예: 받는 사람의 메일 주소를 찾을 수 없습니다) | - |
| `sent_at` | TIMESTAMP | Y |  | 보낸 때 | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_id`, `employee_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (delivery_status IN ('PENDING', 'RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED', 'SKIPPED'))`
  - `CHECK (attempt_count >= 0)`
  - `CHECK ((delivery_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (delivery_status <> 'RETRY' AND next_attempt_at IS NULL))`
- 외래 키: `interview_id` → `experienced_interview_report.interview_id`.
- 메일 제목 · 본문은 저장하지 않는다. 리포트 내용에서 그때 만든다.
- 화면의 메일 칸은 리포트를 만들기 전에도 면접위원마다 "대기"를 보인다(줄이 없을 때 읽으면서 만드는 값).

<!-- 표별 칸 끝 -->


## 5. 정해지지 않은 것 (12/05부터 이어짐)

1. 받아 적은 말의 보관 기간. 정해지면 면접 방 단위로 지우는 작업을 더한다.
2. 면접 평가를 관리자가 볼 수 있게 할지("일단" 볼 수 없음).
3. 머리글자 `ERM` · `EUT` · `EFR` 는 임시.

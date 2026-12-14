# 2. 에이전트

> 2026-12-14 사용자 결정 "이대로 정하자". 기준은 목업 에이전트 관리(`features/agent/`, 12/14 한 화면으로 바꾼 것)와 `mocks/server.js` 의 `/agents` 경로다.
> 12/04 설계(`idea-db-20261212` 브랜치 `docs/20261204/agent-db.md`)의 표 6개를 이어 쓰고, 아래 "12/04와 다른 점"만 바꿨다.
> 모든 표는 공통 규칙(`common-rules.md`)을 따른다. 아래 칸 표에서 끝 다섯 칸(`is_deleted` · `created_by` · `created_at` · `updated_by` · `updated_at`)은 줄인다.

## 1. 구성

| # | 표 | 화면 | 한 줄 | 기본 키 |
|---|---|---|---|---|
| 1 | `agent` | 위쪽 구분 · 유형 · 면접 종류 줄, 면접 종류 줄(`AgentKindBar`) | 면접 종류 하나 = 에이전트 하나 | `agent_id`(`AGT`) |
| 2 | `question_generation_setting` | 생성 설정 탭 | 에이전트마다 하나 | `agent_id` |
| 3 | `question_type` | 질문 유형 탭 | 질문 유형 하나 | `question_type_id`(`QTP`) |
| 4 | `follow_up_setting` | 꼬리 질문 추천 탭 | 에이전트마다 하나 | `agent_id` |
| 5 | `report_setting` | 리포트 작성 탭(항목 뺀 나머지) | 에이전트마다 하나 | `agent_id` |
| 6 | `report_item` | 리포트 작성 탭의 항목 목록 | 리포트 항목 하나 | `report_item_id`(`RPI`) |

- 잇는 길: `agent` 1 : 1 `question_generation_setting` · `follow_up_setting` · `report_setting`. `question_generation_setting` 1 : N `question_type`. `report_setting` 1 : N `report_item`. 값은 모두 같은 `agent_id` 다.
- ID는 공용 시퀀스 `common_sequence` 를 쓴다.
- 설정을 탭마다 표로 나눈 까닭: 탭마다 저장 줄이 따로라, 동시에 고치기 검사(공통 규칙 B2)를 탭마다 그 표의 `updated_at` 으로 한다.

## 2. 12/04와 다른 점

1. `question_type` 에 칸 넷을 더했다: `purpose`(확인하려는 것) · `priority_rank`(순위) · `group_name`(묶음 이름) · `is_fill_only`(모자랄 때만). 12/14 목업(참고 목업 v4)에 생겼다.
2. `question_type` 의 순서를 둘로 나눴다: `sort_order`(보이는 순서, 1부터 빈틈없이)와 `priority_rank`(같은 묶음이면 같은 수). 12/04의 `priority_order` 는 없앴다.
3. `question_generation_setting` 의 저장 칸 넷(`question_setting_updated_by` · `_at`, `banned_question_updated_by` · `_at`)을 없앴다. 12/14부터 두 값을 생성 설정 탭 한 곳에서 저장하므로 끝 다섯 칸으로 충분하다(공통 규칙 B3).
4. `agent` 의 `sort_order` 와 `has_been_enabled` 를 없앴다. 목업에 면접 종류의 순서를 바꾸는 기능이 없고 늘 맨 뒤에 더하므로 `agent_id` 순으로 늘어놓는다. 지울 수 있는지는 쓰인 곳을 그때 센다(3절 5번).

## 3. 규칙

1. **면접 종류 하나 = 에이전트 하나**. 유형마다 처음에는 인성 · 직무 둘이고, 관리자가 더하고 지우고 이름을 고친다. 유형 안에서는 `agent_id` 순(= 더한 순서)으로 보인다.
2. **더하기**(`POST /agents`): 한 트랜잭션에서 `agent` 한 줄과 설정 세 줄을 넣는다. 사용 여부 `N` 으로 시작한다.
   - 같은 구분의 다른 면접 종류에서 설정을 복사할 수 있다(다르면 400 `COPY_TRACK_MISMATCH`). 부분: `QUESTION`(질문 유형 · 생성 설정 · 공통 금지 질문) · `FOLLOW_UP` · `REPORT`. 질문 유형 · 리포트 항목은 새 ID로 복사한다. 면접 AI 사용 여부는 주지 않으면 복사한 곳의 값.
   - 복사하지 않은 부분은 프로그램의 기본값으로 채운다. 질문 유형은 비어 있다.
   - 이름은 20자까지, 같은 유형 안에서 겹치지 않는다(409 `AGENT_NAME_DUPLICATE`).
3. **면접 종류 코드**: 경력은 관리자가 채용 시스템의 코드를 적는다(영문 대문자 · 숫자 · `_` · `-`, 30자, 같은 유형 안에서 겹치지 않음 409 `AGENT_CODE_DUPLICATE`). 신입은 시스템이 `KIND_` + 에이전트 ID의 뒤 16자리로 붙인다(예 `KIND_2026121400000123`). 처음 둘은 `PERSONALITY` · `JOB`.
4. **고치기**(`PATCH /agents/:id`): 이름 · 면접 AI 사용 여부 · 사용 여부는 언제나. 코드는 경력만, 쓰인 곳이 없을 때만(신입이면 400, 쓰였으면 409 `AGENT_IN_USE`).
5. **지우기**(`DELETE /agents/:id`): 유형의 마지막이면 409 `AGENT_LAST`. 쓰인 곳이 있으면 409 `AGENT_IN_USE`(대신 사용 여부를 N으로).
   - 쓰인 곳(읽을 때 센다): 이 에이전트로 만든 질문 묶음(신입 · 경력), 경력 면접 일정, 질문 은행의 질문.
   - 지우면 `agent` · 설정 세 줄 · 질문 유형 · 리포트 항목을 한 트랜잭션에서 지움 표시한다.
6. **질문 유형**:
   - 필수: 이름 · 설명 · 질문 생성 기준, `RULE` 이면 대상 조건(400 `VALIDATION`). 같은 에이전트 안에 같은 이름이면 409 `QUESTION_TYPE_EXISTS`. 길이를 넘으면 400 `TEXT_TOO_LONG`(4절 3의 길이).
   - 새로 더하면 맨 아래, 순위도 맨 아래 하나 더.
   - **순서 저장**(`POST …/question-types/order`, `{ ids, ranks }`): 모든 ID를 보이는 순서대로 보낸다. 서버가 `sort_order` 를 1부터 다시 매기고, `priority_rank` 는 받은 값을 넣는다. 첫 줄은 1, 다음 줄은 앞 줄과 같거나 하나 더 커야 한다(아니면 400). ID가 빠지거나 남으면 400.
   - **묶음**: 순위가 같은 줄들이 한 묶음이다. 묶음 이름은 그 묶음의 모든 줄에 같은 값을 넣는다(서버가 묶음의 첫 줄 값을 나머지에 옮겨 적는다). 묶음이 한 줄뿐이면 비워도 된다.
   - **모자랄 때만**(`is_fill_only` = `Y`): 다른 질문 유형으로 최대 질문 수를 채우지 못했을 때만 이 질문 유형으로 질문을 만든다.
   - 지우면 지움 표시. 이미 만든 질문은 그 ID를 계속 가리킨다.
   - 다른 면접 종류에서 가져오기: 같은 구분의 질문 유형을 새 ID로 맨 아래에 복사한다. 같은 이름이 있으면 " (가져옴)", " (가져옴 2)" … 를 붙인다. `tested_target_rule` · `group_name` 은 비운다.
   - 대상 조건 테스트 결과는 저장하지 않는다. 테스트한 글만 저장할 때 `tested_target_rule` 에 남는다. 목록의 상태(테스트 안 함 등)는 읽을 때 정한다.
   - 대상 조건에서 고를 수 있는 지원자 정보 · 항목(`GET …/applicant-sources`)은 표로 두지 않고 서버 코드가 준다.
7. **생성 설정**: 최대 질문 수 1~10, 예상 꼬리 질문 수 0~4(벗어나면 400). 공통 금지 질문 1000자.
8. **꼬리 질문 추천**: 지침 필수, 추천 수 1~3, 금지 질문 1000자. 테스트는 저장하지 않는다. 면접 AI 사용 여부가 `N` 이면 테스트는 409 `LIVE_DISABLED`.
9. **리포트 작성**: 탭 전체(항목 · 정리할 내용 넷 · 지침)를 한 번에 저장한다.
   - 항목은 하나 이상, 이름 필수, 같은 이름이면 409 `REPORT_ITEM_EXISTS`. 정리할 내용은 하나 이상. 지침 필수.
   - 항목마다 ID를 주고받는다: 있던 ID면 그 줄을 고치고, 없는 ID면 새 줄, 보내지 않은 항목은 지움 표시. 모두 지우고 다시 넣지 않는다(경력의 내 평가가 항목 ID를 가리킨다).
   - 이름 유니크 인덱스에 걸리지 않게 한 트랜잭션 안에서 이 순서로 저장한다: ① 보내지 않은 항목 지움 표시 → ② 이름이 바뀌는 항목을 잠시 자기 ID로 이름을 바꿈 → ③ 최종 이름 · 순서 · 기준을 넣고 새 항목을 넣음.
10. **동시에 고치기**(공통 규칙 B2): 탭을 저장할 때 화면이 읽어 온 그 탭 표의 `updated_at` 을 보낸다. 생성 설정 → `question_generation_setting`, 꼬리 질문 추천 → `follow_up_setting`, 리포트 작성 → `report_setting`, 질문 유형 한 줄 → 그 `question_type`, 질문 유형 순서 → `question_generation_setting`(순서를 저장하면 이 줄의 `updated_at` 도 바꾼다). 다르면 409 `AGENT_SETTING_CHANGED` **(임시: 코드 이름)**.
11. **기본값**: 꼬리 질문 지침 · 리포트 항목 · 리포트 작성 지침의 기본값은 DB에 두지 않고 프로그램에 둔다(`…/default`). 설치할 때 넣는 처음 값도 같은 값이다.
12. **"저장한 적 없음"**: 시스템이 만든 설정 줄은 `updated_by` = `SYSTEM` 이다. 화면은 이것을 "저장한 적 없음"(생성 설정은 "기본값")으로 보인다.
13. **질문을 만든 뒤에 설정을 바꾸면**: 이미 만든 질문은 질문 표에 저장되어 있어 바뀌지 않는다. 바꾼 설정은 다음에 만드는 질문부터 쓴다.
14. **권한**: 모든 읽기 · 쓰기는 관리자만.

## 4. 표별 칸

### 4.1 `agent` — 에이전트(면접 종류)

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `AGT` + YYYYMMDD + 번호 8자리 |
| `track` | VARCHAR2(20 CHAR) | N |  | 구분 `NEW_GRAD` · `EXPERIENCED`. `CHECK` |
| `applicant_type` | VARCHAR2(30 CHAR) | N |  | 유형 코드(코드 그룹 `APPLICANT_TYPE`). 신입 `OPEN` · `INTERN` · `SCHOLARSHIP`, 경력 `PHD` · `CAREER` · `CAREER_PHD` · `CAREER_MASTER` |
| `interview_kind_code` | VARCHAR2(30 CHAR) | N |  | 면접 종류 코드(3절 3번) |
| `interview_kind_name` | VARCHAR2(100 CHAR) | N |  | 면접 종류 이름(예 인성 면접). 화면은 20자까지 |
| `is_ai_enabled` | VARCHAR2(1 CHAR) | N | `'N'` | 면접 AI 사용 여부. `Y` 면 면접 방에서 녹음을 글로 받고 실시간 꼬리 질문을 추천한다 |
| `is_enabled` | VARCHAR2(1 CHAR) | N | `'N'` | 사용 여부. `N` 이면 새 질문을 만들지 않는다 |

- 유니크(지우지 않은 줄끼리): (`track`, `applicant_type`, `interview_kind_code`), (`track`, `applicant_type`, `interview_kind_name`).

### 4.2 `question_generation_setting` — 생성 설정

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 기본 키, → `agent.agent_id` |
| `max_question_count` | NUMBER(2) | N | `5` | 최대 질문 수 1~10. `CHECK` |
| `expected_follow_up_count` | NUMBER(1) | N | `2` | 질문마다 예상 꼬리 질문 수 0~4. `CHECK` |
| `banned_question` | VARCHAR2(1000 CHAR) | Y |  | 공통 금지 질문. 이 에이전트의 모든 질문 유형에 쓴다 |

### 4.3 `question_type` — 질문 유형

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `question_type_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `QTP` + YYYYMMDD + 번호 8자리 |
| `agent_id` | VARCHAR2(20 CHAR) | N |  | → `question_generation_setting.agent_id` |
| `sort_order` | NUMBER(10) | N |  | 보이는 순서. 1부터 빈틈없이(서버가 다시 매긴다) |
| `priority_rank` | NUMBER(10) | N |  | 순위. 같은 수면 같은 묶음. 1부터, `sort_order` 순으로 줄지 않는다 |
| `group_name` | VARCHAR2(50 CHAR) | Y |  | 묶음 이름(예 경험 심층형). 같은 순위의 줄은 같은 값 |
| `question_type_name` | VARCHAR2(100 CHAR) | N |  | 질문 유형 이름. 같은 에이전트 안에서 겹치지 않는다(지우지 않은 줄끼리) |
| `description` | VARCHAR2(500 CHAR) | N |  | 설명: 어떤 지원자에게 맞는 질문인가(예 학점이 높은 사람) |
| `purpose` | VARCHAR2(200 CHAR) | Y |  | 확인하려는 것(예 개인 역할, 행동, 협업) |
| `generation_criteria` | CLOB | N |  | 질문 생성 기준("이렇게 물어라") |
| `target_kind` | VARCHAR2(10 CHAR) | N |  | `RULE`(조건에 해당하는 지원자) · `ALL`(모든 지원자). `CHECK` |
| `target_rule` | VARCHAR2(1000 CHAR) | Y |  | 대상 조건. 「지원자 정보.항목」을 넣은 글. `ALL` 이면 NULL |
| `unsure_action` | VARCHAR2(10 CHAR) | N | `'SKIP'` | 판단이 애매하면 `SKIP`(만들지 않음) · `ASK`(만듦). `CHECK` |
| `tested_target_rule` | VARCHAR2(1000 CHAR) | Y |  | 마지막으로 실제 지원자로 테스트한 대상 조건 글 |
| `question_examples` | VARCHAR2(1000 CHAR) | Y |  | 질문 예시. 첫 줄은 질문, 다음 줄부터 예상 꼬리 질문 |
| `fallback_question` | VARCHAR2(500 CHAR) | Y |  | 대체 질문. AI가 못 만들 때 넣는다 |
| `banned_question` | VARCHAR2(1000 CHAR) | Y |  | 이 질문 유형의 금지 질문 |
| `is_fill_only` | VARCHAR2(1 CHAR) | N | `'N'` | 모자랄 때만. `Y` 면 다른 질문 유형으로 최대 질문 수를 못 채울 때만 쓴다 |
| `is_enabled` | VARCHAR2(1 CHAR) | N | `'Y'` | 사용 여부. `N` 이면 질문을 만들 때 건너뛴다 |

### 4.4 `follow_up_setting` — 꼬리 질문 추천

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 기본 키, → `agent.agent_id` |
| `generation_guide` | CLOB | N |  | AI에게 주는 지침 |
| `recommendation_count` | NUMBER(1) | N | `2` | 한 번에 추천할 실시간 꼬리 질문 수 1~3. `CHECK` |
| `use_persona_tone` | VARCHAR2(1 CHAR) | N | `'Y'` | 페르소나 지침 반영 |
| `banned_question` | VARCHAR2(1000 CHAR) | Y |  | 면접 중 금지 질문 |

### 4.5 `report_setting` — 리포트 작성

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 기본 키, → `agent.agent_id` |
| `include_good` | VARCHAR2(1 CHAR) | N | `'Y'` | 항목마다 "잘 드러남"을 쓰는가 |
| `include_weak` | VARCHAR2(1 CHAR) | N | `'Y'` | 항목마다 "미흡"을 쓰는가 |
| `include_unknown` | VARCHAR2(1 CHAR) | N | `'N'` | 항목마다 "확인 안 됨"을 쓰는가 |
| `include_quote` | VARCHAR2(1 CHAR) | N | `'Y'` | 근거가 된 답변을 인용하는가 |
| `writing_guide` | CLOB | N |  | 리포트 작성 지침 |

- `CHECK`: 넷 가운데 하나 이상 `Y`.

### 4.6 `report_item` — 리포트 항목

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `report_item_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `RPI` + YYYYMMDD + 번호 8자리 |
| `agent_id` | VARCHAR2(20 CHAR) | N |  | → `report_setting.agent_id` |
| `sort_order` | NUMBER(10) | N |  | 리포트에 나오는 순서(1부터) |
| `item_name` | VARCHAR2(100 CHAR) | N |  | 리포트 항목 이름. 같은 에이전트 안에서 겹치지 않는다(지우지 않은 줄끼리) |
| `description` | VARCHAR2(500 CHAR) | Y |  | 기준: 무엇을 보는 항목인가 |

## 5. 처음 값

설치할 때 `created_by` · `updated_by` = `SYSTEM` 으로 넣는다. 12/04 설계 3.7과 같다.

- 에이전트 14개: 유형 7 × 인성(`PERSONALITY`) · 직무(`JOB`), 이 순서로 넣는다(`agent_id` 순이 보이는 순서). 면접 AI 사용 여부는 신입 `N` · 경력 `Y`, 사용 여부 `Y`(2026-11-26 사용자 결정).
- 생성 설정: 최대 질문 수 5, 예상 꼬리 질문 수 2, 공통 금지 질문 없음.
- 꼬리 질문 추천: 지침 "답변에서 구체적이지 않은 부분을 찾아 사실과 본인의 역할을 확인하는 질문을 만든다.", 추천 수 2, 페르소나 반영 `Y`, 금지 질문은 경력만 "전 직장의 영업 비밀에 해당하는 내용은 묻지 않는다.".
- 리포트 작성: 잘 드러남 · 미흡 · 인용 `Y`, 확인 안 됨 `N`, 지침 "점수나 등급은 매기지 않는다. 리포트 항목마다 잘 드러난 부분과 미흡했던 부분을 서술하고 근거가 된 답변을 인용한다. 합격 여부 판단은 쓰지 않는다."
- 질문 유형: 없다(관리자가 넣는다. 목업의 견본 질문 유형은 화면을 보기 위한 것이다).
- 리포트 항목:

| 면접 종류 | 구분 | 항목(순서대로) |
|---|---|---|
| `PERSONALITY` | 신입 | 협업과 소통 · 태도와 책임감 · 가치관 |
| `PERSONALITY` | 경력 | 협업과 소통 · 이직 동기 · 조직 적응 |
| `JOB` | 신입 | 직무 역량 · 문제 해결 · 협업과 소통 |
| `JOB` | 경력 | Job Description · 보유역량 FIT |

## 6. 임의로 정한 것

- 동시에 고치기의 오류 코드 이름 `AGENT_SETTING_CHANGED`(3절 10번).
- 질문 유형 순서를 저장하면 `question_generation_setting.updated_at` 도 바꿔, 순서 저장끼리 부딪침을 그 줄로 가린다(3절 10번).
- 묶음 이름은 서버가 묶음 첫 줄의 값을 나머지 줄에 옮겨 적는다(목업은 묶음의 줄 가운데 처음 비어 있지 않은 값을 묶음 이름으로 보인다).

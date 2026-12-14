# 6. 신입 사전 리포트 · 질문

> 2026-12-14부터 주제 넷으로 나눠 정한다. 기준은 목업 신입 지원자 탭 · 지원자 상세(`features/newgrad/ApplicantsTab.vue` · `ApplicantDetailDialog.vue`), 면접위원 조 화면(`features/interviewer/`)과 `mocks/server.js` 다.
> 12/04 설계는 `idea-db-20261212` 브랜치 `docs/20261204/new-grad-generation-db.md`(표 5개, 12/12 고친 것).
> 모든 표는 공통 규칙(`common-rules.md`)을 따른다(특히 A9 상태와 다시 시도, A10 지금 쓰는 줄, B1 JSON, B4 지시문 판).

| 주제 | 다룰 것 | 상태 |
|---|---|---|
| 6-1 사전 리포트 | 공통 부분과 면접 종류별 요약, 표 칸, 잠금 | 정함(12/14) |
| 6-2 질문 묶음 · 확인할 점 · 질문 | 기본 묶음과 페르소나 묶음(미리 만들기), 확인할 점 하나에 질문 하나, 예상 꼬리 질문 | 정함(12/14) |
| 6-3 만들기 · 다시 만들기 | 저녁 자동 생성, 다시 만들기 예약(4번 파트에서 미룬 칸), 지원자 정보가 바뀌거나 빠졌을 때 | 정함(12/14) |
| 6-4 면접위원 화면 | 페르소나를 골라 보기, 물었음 표시 | 정함(12/14) |

## 6-1. 사전 리포트

> 2026-12-14 사용자 결정: 요건 "학력 · 경력 요약은 공통이고 면접에 따라 요약하는 게 다르다"에 맞춰, 면접 종류별 요약은 "에이전트에서 질문 유형 기준으로 보여 주는 걸로" · "이렇게 정하자".

### 1. 구성

표 하나(`new_grad_pre_interview_report`)에 두 가지 줄을 둔다.

| 줄 | `agent_id` | 담는 것 | 지금 쓰는 줄 |
|---|---|---|---|
| 공통 줄 | NULL | 한 줄 요약, 학력 · 경력 · 활동 · 수상 · 어학 이력 | (시즌, 접수번호)마다 하나 |
| 면접 종류 줄 | 그 면접 종류의 에이전트 | 그 에이전트의 질문 유형마다 요약 한 칸 | (시즌, 접수번호, 에이전트)마다 하나 |

- 표를 나누지 않은 까닭: 두 줄 모두 상태 · 다시 시도 · 지금 쓰는 줄의 방식이 같다. 나누면 같은 칸과 규칙을 두 번 만든다.
- 면접 종류 줄을 만드는 에이전트: 시즌의 유형으로 찾은 신입 에이전트 가운데 사용 여부 `Y` 인 것.
- 블라인드 항목(생년월일 · 국적 · 병역 · 학교지역)은 두 줄 모두 AI에게 보내지 않고 담지 않는다.

### 2. 면접 종류별 요약 = 질문 유형마다 한 칸

1. **들어가는 질문 유형**: 그 에이전트의 사용 중인 질문 유형 가운데 그 지원자가 대상 조건에 해당하는 것. 해당 없음 · 판단 불가 · 값 불일치는 뺀다. 대상이 "모든 지원자"(`ALL`)인 질문 유형은 늘 넣는다. "모자랄 때만" 질문 유형도 해당하면 넣는다. 순서는 질문 유형의 `sort_order`.
   - 대상 조건 판단 결과는 저장하지 않는다(12/11 결정 그대로). 면접 종류 줄을 만들 때 판단하고, 들어간 질문 유형만 본문에 남는다.
2. **한 칸에 담는 것**: 지원자 정보에 **적혀 있는 사실**만. 질문 유형의 "확인하려는 것"(`purpose`)과 관계있는 내용을 1 ~ 2문장으로, 근거가 된 지원자 정보 항목과 함께.
3. **확인할 점과 나누기**: 면접에서 **물어 확인할 것**(빈 곳 · 의문)은 사전 리포트에 쓰지 않고 확인할 점(6-2)에 쓴다. 그래서 사전 리포트 → 확인할 점 → 질문이 모두 질문 유형 하나를 따라 이어진다.

| | 면접 종류별 요약(사전 리포트) | 확인할 점(6-2) |
|---|---|---|
| 담는 것 | 지원자 정보에 적혀 있는 사실 | 면접에서 물어 확인할 것 |
| 예 | "4인 팀 캡스톤 팀장, 일정 조율 담당" | "팀장으로서 갈등을 직접 풀었는지, 조율만 했는지" |
| 보이는 곳 | 사전 리포트 카드 | 질문 바로 위 |

4. 에이전트 쪽에 따로 "사전 리포트 항목" 설정을 두지 않는다. 관리자가 질문 유형을 고치면 다음에 만드는 사전 리포트부터 그 질문 유형으로 요약한다.

### 3. 본문(`content`, JSON) 모양

```json
// 공통 줄
{ "headline": "한 줄 요약",
  "history": [ { "label": "학력", "text": "…" }, { "label": "경력", "text": "…" }, { "label": "대내외활동", "text": "…" }, { "label": "수상", "text": "…" }, { "label": "어학/자격", "text": "…" } ] }

// 면접 종류 줄
{ "items": [ { "questionTypeId": "QTP2026121400000001", "questionTypeName": "협업과 갈등 조정",
               "summary": "4인 팀 캡스톤 팀장으로 일정 조율을 맡았다.", "sources": ["대내외활동.활동내용"] } ] }
```

- `questionTypeName` 은 만든 때의 이름을 옮겨 적는다(질문 유형 이름이 바뀌어도 그때의 요약이 무엇이었는지 알게). 화면은 이 이름을 보인다.
- 목업의 `points`(핵심 세 줄)는 면접 종류 줄의 `items` 로 바뀐다. 목업의 `checks` 는 확인할 점(6-2)으로 옮겼다. 목업의 `excluded`(제외한 항목 이름)는 저장하지 않고 화면이 고정 글로 보인다.

### 4. 규칙

1. **만드는 순서**: 공통 줄 → 면접 종류 줄(면접 종류마다 따로, 함께 시작해도 된다). 면접 종류 줄은 공통 줄의 본문을 함께 보고 만든다. 공통 줄이 `FAILED` 면 면접 종류 줄은 공통 줄 없이 만든다.
2. **질문은 기다린다**: 면접 종류 X의 기본 질문 묶음은 공통 줄과 X 줄이 모두 끝난 뒤(`SUCCEEDED` 또는 `FAILED`) 만든다. 다시 시도를 기다리는 동안에는 만들지 않는다.
3. **상태와 다시 시도**: 줄마다 따로(공통 규칙 A9). `RUNNING` → `SUCCEEDED` / `RETRY` / `FAILED`. 한 지원자의 같은 줄 자리(공통 또는 같은 에이전트)에 만드는 중 · 다시 시도 기다림인 줄은 하나만 둔다.
4. **잠금**: 면접 종류 줄은 그 면접 종류의 면접일(지원자 일정의 조 면접일)부터 다시 만들 수 없다. 공통 줄은 그 지원자의 가장 이른 면접일부터 다시 만들 수 없다. 일정이 없으면 잠기지 않는다. 잠김은 저장하지 않고 읽을 때 정한다.
5. **"사전 리포트 다시 만들기"**(관리자 지원자 상세의 단추, `POST …/applicants/{접수번호}/pre-interview-report/regenerate`): 잠기지 않은 줄(공통 줄과 면접 종류 줄)을 모두 새로 만든다(까닭 `MANUAL`). 질문은 새로 만들지 않는다. 모든 줄이 잠겼으면 409 `BRIEF_LOCKED`, 만드는 중 · 다시 시도 기다림인 줄이 있으면 409 `BRIEF_RUNNING`.
   - 일부 줄만 잠겼을 때: 잠기지 않은 줄만 만들고, 답에 "면접일이 지난 면접 종류는 그대로 둡니다"를 알린다 **(임시: 글)**.
6. **다시 만들 것**(`needs_regeneration`): 지원자 정보를 다시 올려 그 지원자의 정보가 바뀌면 그 지원자의 지금 쓰는 줄(공통 · 면접 종류 모두)에 `Y` 를 넣는다. 다음 저녁 자동 생성이 다시 만든다(까닭 `APPLICANT_INFO_CHANGED`). 까닭이 하나뿐이라 까닭 칸은 두지 않는다. 자세한 것은 6-3.
7. **질문 유형을 고친 뒤**: 이미 만든 면접 종류 줄은 그대로다. 다음에 만들 때부터 고친 질문 유형으로 요약한다.

### 5. 12/04와 다른 점

1. `agent_id` 를 더했다(NULL = 공통 줄). 지금 쓰는 줄의 유니크가 (시즌, 접수번호) → (시즌, 접수번호, 에이전트 또는 '-')로 바뀌었다.
2. `prompt_version` 을 더했다(공통 규칙 B4).
3. `needs_regeneration_cause` 를 뺐다. 다시 만들 것이 켜지는 까닭이 "지원자 정보가 바뀜" 하나뿐이다.
4. 본문 모양: 공통 줄은 `headline` · `history`, 면접 종류 줄은 `items`(질문 유형마다). 12/04의 `points` 는 없앴다.
5. 다시 만들기 · 잠금이 줄마다 따로다.

### 6. 표 칸 — `new_grad_pre_interview_report`

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `pre_interview_report_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `NGP` + YYYYMMDD + 번호 8자리. 신입용 시퀀스 |
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | → `new_grad_recruitment.recruitment_id` |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 접수번호. 신입 지원자 표와 글자로 잇는다(외래 키 없음) |
| `agent_id` | VARCHAR2(20 CHAR) | Y |  | NULL = 공통 줄. 값이 있으면 그 면접 종류 줄 → `agent.agent_id` |
| `generation_status` | VARCHAR2(20 CHAR) | N |  | `RUNNING` · `RETRY` · `SUCCEEDED` · `FAILED`. `CHECK` |
| `attempt_count` | NUMBER(2) | N | `1` | 이 한 번 만들기에 시도한 횟수 |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때 |
| `next_attempt_at` | TIMESTAMP | Y |  | 다음 시도 때. `RETRY` 일 때만 채운다(`CHECK`) |
| `content` | CLOB | Y |  | 본문 JSON(3절). `IS JSON`. 다 만들기 전 · 실패는 NULL |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패 까닭(마지막 오류) |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | 만들 때 쓴 AI 모델 이름 |
| `prompt_version` | VARCHAR2(30 CHAR) | Y |  | 만들 때 쓴 지시문 판(서버가 정한 글자, 예 `brief-common-v1`). 시작하기 전에 실패했으면 NULL |
| `creation_cause` | VARCHAR2(30 CHAR) | N |  | 만든 까닭 `FIRST` · `APPLICANT_INFO_CHANGED` · `MANUAL`. `CHECK` |
| `is_current` | VARCHAR2(1 CHAR) | N | `'N'` | 지금 쓰는 줄인가. `SUCCEEDED` 인 줄만 `Y`(`CHECK`) |
| `needs_regeneration` | VARCHAR2(1 CHAR) | N | `'N'` | 다시 만들 것인가(지원자 정보가 바뀜) |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때 |

- 함수 유니크 인덱스: 지금 쓰는 줄은 (`recruitment_id`, `applicant_number`, `NVL(agent_id, '-')`)마다 하나(`is_current` = `Y` 이고 지우지 않은 줄만 센다).
- 찾기용 인덱스: (`recruitment_id`, `applicant_number`), (`generation_status`, `next_attempt_at`).
- 등록아이디: 누른 사람의 사번, 저녁 자동 생성은 `SYSTEM`. 다시 시도로 고치면 수정아이디 `SYSTEM`.

### 7. 목업과 다른 곳 (목업에는 아직 넣지 않았다)

- 지원자 상세 · 면접위원 조 화면의 사전 리포트 카드(`components/BriefCard.vue`)는 지원자마다 하나다. 이 결정대로면 "공통(한 줄 요약 · 이력) + 그 면접 종류의 질문 유형별 요약"을 보여야 한다. 지원자 상세는 오른쪽의 면접 종류 탭을 따라 요약이 바뀌고, 면접위원 조 화면은 그 조의 면접 종류 요약만 보인다.
- 지원자 목록의 사전 리포트 상태(`briefState`)는 공통 줄과 면접 종류 줄을 묶어 계산한다(모두 다 만들었으면 준비됨, 하나라도 만드는 중이면 만드는 중) **(권장)**.

### 8. 임의로 정한 것

- 일부 줄만 잠겼을 때의 알림 글(4절 5번).
- `prompt_version` 의 길이(30자)와 값 모양.
- 지원자 목록의 사전 리포트 상태를 묶어 계산하는 방식(7절).

## 6-2. 질문 묶음 · 확인할 점 · 질문

> 2026-12-14 사용자 결정 "제안대로 하자". 12/04 설계의 표 3개(`new_grad_question_set` · `new_grad_check_point` · `new_grad_question`)를 이어 쓰고, 6-1에 맞춰 **질문 유형 하나 → 요약 한 칸 → 확인할 점 하나 → 질문 하나**로 잇는다. 물었음 표시 표는 6-4.

### 1. 구성

| # | 표 | 한 줄 | 기본 키 |
|---|---|---|---|
| 1 | `new_grad_question_set` | 지원자 × 면접 종류(에이전트) × 페르소나의 질문을 한 번 만든 것. 기본 묶음(`persona_id` NULL) 하나 + 사용 중인 페르소나마다 페르소나 묶음 하나 | `question_set_id`(`NGQ`) |
| 2 | `new_grad_check_point` | 면접에서 물어 확인할 것 한 건. 기본 묶음에만 붙는다 | `check_point_id`(`NGC`) |
| 3 | `new_grad_question` | 질문 하나. 예상 꼬리 질문도 이 표에 두고 위 질문을 가리킨다 | `question_id`(`NGI`) |

- 시퀀스는 셋 모두 질문용 `question_sequence`.
- 지금 쓰는 묶음은 (시즌, 에이전트, 접수번호, 페르소나 또는 '-')마다 하나. 페르소나가 다섯이면 한 면접에 여섯.

### 2. 만드는 방법

1. **기본 묶음은 두 단계**(묶음 줄 하나의 상태로 함께 센다):
   1. **확인할 점**: 6-1 면접 종류 줄에 들어간 질문 유형(= 그 지원자가 대상 조건에 해당하는 사용 중인 질문 유형)마다 하나씩 만든다. 사전 리포트의 요약(사실)을 보고, 면접에서 물어 확인할 것을 제목 · 설명으로 쓴다.
   2. **질문 고르기 · 만들기**: 질문 유형의 순위 묶음을 1순위부터 내려가며, 확인할 점 하나에서 질문 하나를 만들어 최대 질문 수(생성 설정)까지 채운다.
      - 같은 순위 묶음 안에서는 지원자에게 더 맞는 것을 AI가 고른다(묶음 안의 순서는 뜻이 없다).
      - "모자랄 때만" 질문 유형은 위 순위로 최대 질문 수를 채우지 못했을 때만 쓴다.
      - 질문마다 같은 확인할 점을 보고 예상 꼬리 질문을 생성 설정의 수(0 ~ 4)만큼 함께 만든다.
      - 질문으로 쓰지 않은 확인할 점도 지우지 않고 남긴다. 화면은 질문으로 쓴 확인할 점만 그 질문의 순서대로 보인다.
   - 6-1 면접 종류 줄이 `FAILED` 여서 요약이 없으면, 1단계에서 대상 조건 판단을 함께 한다.
2. **결과**(`generation_result`): `OK`(최대 질문 수를 채움) · `SHORT`(모자람) · `FALLBACK`(질문을 못 만든 질문 유형에 대체 질문을 넣음) · `FAILED`(질문을 하나도 못 만듦 · 오류가 마지막 시도까지). `SHORT` · `FALLBACK` 은 다시 시도하지 않는다(다시 해도 같다).
3. **페르소나 묶음**: 기본 묶음이 결과를 내 지금 쓰는 줄이 되면, 같은 트랜잭션에서 사용 중인 페르소나마다 페르소나 묶음 줄을 `RUNNING` 으로 넣는다. 기본 묶음의 질문(준비된 질문 · 예상 꼬리 질문 모두)을 그 페르소나의 면접 스타일 · 질문 길이 · 꼬리 질문 가이드 · 지침으로 **말투만** 바꾼다. 질문 수 · 순서 · 질문 유형은 기본 묶음과 같고, 줄마다 `default_question_id` 로 짝인 기본 질문을 가리킨다. 결과는 `OK` · `FAILED` 뿐이다. 페르소나마다 따로 다시 시도하고 따로 실패한다. 기본 묶음이 `FAILED` 면 만들지 않는다.
4. **확인할 점 · 질문 줄은 결과가 나올 때 한꺼번에 넣는다**(그 묶음이 `OK` · `SHORT` · `FALLBACK` 이 되는 트랜잭션). 만드는 중 · 다시 시도 기다림 · 실패한 묶음에는 줄이 없다.
5. 질문 유형 · 페르소나를 고치거나 지워도 이미 만든 줄은 그대로다(ID와 만든 때의 질문 유형 이름이 남는다).

### 3. 12/04와 다른 점

1. 확인할 점을 "AI가 여러 건 → 고르기"에서 **해당하는 질문 유형마다 하나**로 바꿨다.
2. 질문 고르는 순서를 12/14 에이전트의 순위 묶음 · 모자랄 때만 규칙으로 바꿨다.
3. 확인할 점의 `reason`(근거) · `source`(출처)를 뺐다. 사실과 근거 항목은 6-1 요약 칸에 있다.
4. 확인할 점 · 질문의 `question_type_priority` 를 뺐다. 순위는 만드는 그때만 쓰고, 그 뒤에는 질문의 `sequence_number` 로 충분하다.
5. 질문 묶음의 `pre_interview_report_id` 를 `common_report_id` · `kind_report_id` 둘로 바꿨다(6-1에서 사전 리포트가 두 줄).
6. 질문 묶음에 `prompt_version` 을 더하고 `needs_regeneration_cause` 를 뺐다.

### 4. 표 칸

끝 다섯 칸은 줄인다. 등록아이디는 누른 사람의 사번, 저녁 자동 생성 · 페르소나 묶음 자동 생성은 `SYSTEM`.

#### 4.1 `new_grad_question_set` — 질문 묶음

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `NGQ` + YYYYMMDD + 번호 8자리 |
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | → `new_grad_recruitment.recruitment_id` |
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 면접 종류 → `agent.agent_id`. 지원자 일정과는 (시즌, `agent.interview_kind_code`, 접수번호)로 잇는다 |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 접수번호(외래 키 없음) |
| `persona_id` | VARCHAR2(20 CHAR) | Y |  | NULL = 기본 묶음. 값이 있으면 페르소나 묶음 → `persona.persona_id` |
| `default_question_set_id` | VARCHAR2(20 CHAR) | Y |  | 페르소나 묶음이 말투를 바꾼 기본 묶음 → 이 표. 기본 묶음은 NULL |
| `common_report_id` | VARCHAR2(20 CHAR) | Y |  | 만들 때 쓴 사전 리포트 공통 줄 → `new_grad_pre_interview_report`. 실패해 없었으면 NULL. 페르소나 묶음은 기본 묶음의 값을 옮겨 적는다 |
| `kind_report_id` | VARCHAR2(20 CHAR) | Y |  | 만들 때 쓴 사전 리포트 면접 종류 줄 → `new_grad_pre_interview_report`. 위와 같다 |
| `regeneration_scope` | VARCHAR2(20 CHAR) | N | `'ALL'` | 만든 범위 `ALL` · `SELECTED`(고른 질문만, 6-3) |
| `base_question_set_id` | VARCHAR2(20 CHAR) | Y |  | `SELECTED` 일 때 바탕 묶음 → 이 표(6-3) |
| `target_question_count` | NUMBER(2) | N |  | 목표 질문 수 1 ~ 10. 기본 묶음은 시작할 때의 최대 질문 수, 페르소나 묶음은 기본 묶음의 준비된 질문 수 |
| `generation_result` | VARCHAR2(20 CHAR) | N |  | `RUNNING` · `RETRY` · `OK` · `SHORT` · `FALLBACK` · `FAILED`(코드 그룹 `QUESTION_RESULT`). 페르소나 묶음은 `SHORT` · `FALLBACK` 이 없다(`CHECK`) |
| `attempt_count` | NUMBER(2) | N | `1` | 시도 횟수 |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때 |
| `next_attempt_at` | TIMESTAMP | Y |  | `RETRY` 일 때만 |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패 까닭. `SHORT` 의 까닭도 적는다. 어느 단계(확인할 점 · 질문)에서 실패했는지 적는다 |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | AI 모델 이름 |
| `prompt_version` | VARCHAR2(30 CHAR) | Y |  | 지시문 판 |
| `creation_cause` | VARCHAR2(30 CHAR) | N |  | `FIRST` · `APPLICANT_INFO_CHANGED` · `MANUAL` |
| `is_current` | VARCHAR2(1 CHAR) | N | `'N'` | 지금 쓰는 줄. `OK` · `SHORT` · `FALLBACK` 만 `Y`(`CHECK`) |
| `needs_regeneration` | VARCHAR2(1 CHAR) | N | `'N'` | 다시 만들 것인가. 기본 묶음에만 켠다(`CHECK`) |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때 |

- `CHECK`: `persona_id` 와 `default_question_set_id` 는 함께 비거나 함께 찬다. `regeneration_scope` = `ALL` 이면 `base_question_set_id` NULL, `SELECTED` 면 값이 있다.
- 함수 유니크 인덱스: 지금 쓰는 묶음은 (`recruitment_id`, `agent_id`, `applicant_number`, `NVL(persona_id, '-')`)마다 하나.
- 찾기용 인덱스: (`recruitment_id`, `agent_id`, `applicant_number`), `agent_id`(에이전트가 쓰였는지), (`generation_result`, `next_attempt_at`), 외래 키 칸들.

#### 4.2 `new_grad_check_point` — 확인할 점

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `check_point_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `NGC` + YYYYMMDD + 번호 8자리 |
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 만든 기본 묶음(늘 `ALL`) → `new_grad_question_set` |
| `sequence_number` | NUMBER(3) | N |  | 묶음 안의 순서(질문 유형의 `sort_order` 순, 1부터) |
| `question_type_id` | VARCHAR2(20 CHAR) | N |  | 어느 질문 유형의 확인할 점인가 → `question_type.question_type_id` |
| `question_type_name` | VARCHAR2(100 CHAR) | N |  | 만든 때의 질문 유형 이름(화면의 배지) |
| `title` | VARCHAR2(200 CHAR) | N |  | 제목(예 학업 중 휴학) |
| `content` | VARCHAR2(1000 CHAR) | N |  | 설명: 무엇을 물어 확인할지 |

- 유니크: (`question_set_id`, `sequence_number`), (`question_set_id`, `question_type_id`)(질문 유형마다 하나).

#### 4.3 `new_grad_question` — 면접 질문

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `question_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `NGI` + YYYYMMDD + 번호 8자리 |
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 어느 묶음의 질문인가 → `new_grad_question_set` |
| `parent_question_id` | VARCHAR2(20 CHAR) | Y |  | 예상 꼬리 질문이면 위 질문 → 이 표. 준비된 질문은 NULL |
| `check_point_id` | VARCHAR2(20 CHAR) | Y |  | 바탕 확인할 점 → `new_grad_check_point`. 기본 묶음의 준비된 질문만 채운다(꼬리 질문은 위 질문, 페르소나 질문은 짝인 기본 질문을 거쳐 찾는다. 대체 질문은 NULL) |
| `question_type_id` | VARCHAR2(20 CHAR) | Y |  | 만든 질문 유형 → `question_type`. 꼬리 질문은 NULL |
| `question_type_name` | VARCHAR2(100 CHAR) | Y |  | 만든 때의 질문 유형 이름 |
| `default_question_id` | VARCHAR2(20 CHAR) | Y |  | 페르소나 묶음의 줄이면 짝인 기본 질문 → 이 표. 기본 묶음은 NULL |
| `copied_from_question_id` | VARCHAR2(20 CHAR) | Y |  | 고른 질문만 다시 만들 때 옮겨 적은 줄이면 바탕 줄 → 이 표(6-3) |
| `generated_question_set_id` | VARCHAR2(20 CHAR) | N |  | 이 줄을 AI가 실제로 만든 묶음 → `new_grad_question_set`(6-3) |
| `sequence_number` | NUMBER(3) | N |  | 준비된 질문은 묶음 안, 꼬리 질문은 위 질문 안에서 1부터 |
| `question_text` | VARCHAR2(1000 CHAR) | N |  | 질문 글 |
| `referenced_information` | VARCHAR2(500 CHAR) | Y |  | 참고한 지원자 정보 이름들(쉼표로) |
| `is_fallback` | VARCHAR2(1 CHAR) | N | `'N'` | 대체 질문인가 |

- `CHECK`: `check_point_id` 가 있으면 꼬리 질문 · 페르소나 질문 · 대체 질문이 아니다. 옮겨 적지 않은 줄은 `generated_question_set_id` = `question_set_id`.
- 함수 유니크 인덱스: (`question_set_id`, `NVL(parent_question_id, '-')`, `sequence_number`).
- 찾기용 인덱스: `check_point_id`, `parent_question_id`, `default_question_id`, `copied_from_question_id`, `question_type_id`, `generated_question_set_id`.
- 페르소나 묶음의 줄은 기본 묶음의 줄과 하나씩 짝(같은 순서 · 같은 위 질문 짝). 질문 유형 · 참고한 정보 · 대체 질문 여부는 기본 질문의 값을 옮겨 적는다. 짝은 서버가 지킨다.

### 5. 계산하는 것

- "사전 리포트를 다시 만들기 전에 만든 질문"(목업 `briefChanged`): 지금 쓰는 기본 묶음의 `common_report_id` · `kind_report_id` 가운데 하나라도 지금 쓰는 사전 리포트 줄과 다르면 보인다. 저장하지 않는다.

### 6. 목업과 다른 곳 (목업에는 아직 넣지 않았다)

- 목업의 확인할 점은 견본 값이라 질문 유형과 하나씩 짝이 맞는지 보지 않는다. 화면 모양(확인할 점 아래 질문)은 그대로 쓴다.

## 6-3. 만들기 · 다시 만들기

> 2026-12-14 사용자 결정 "제안대로 하자". 새 표는 없다. 채용 시즌 표에 예약 칸 넷을 둔다(4번 파트에서 미룬 것).

### 1. 저녁 자동 생성

1. **설정은 서버 설정 파일**: 켜기 여부 · 시간대(처음 21:00 ~ 06:00) · 동시에 만들 수 · 실패 뒤 멈춤. 화면(시스템 관리 · 신입 지원자 탭)은 보기만 한다(`GET /admin/night-batch`). 표를 두지 않는다(공통 규칙 A9).
2. **대상**: 진행 중(`OPEN`) 시즌의, 잠기지 않은 면접(지원자 × 사용 중인 에이전트).
   - 사전 리포트 줄(공통 · 면접 종류)이나 기본 묶음이 아직 없는 것 → 까닭 `FIRST`.
   - 지금 쓰는 줄에 `needs_regeneration` = `Y` 인 것 → 까닭 `APPLICANT_INFO_CHANGED`.
   - 지금 쓰는 기본 묶음은 있는데 사용 중인 페르소나의 묶음이 없는 것(새로 더하거나 다시 켠 페르소나) → 그 페르소나 묶음만, 까닭 `FIRST`, 바탕은 지금 쓰는 기본 묶음.
3. **순서**: 면접일이 가까운 지원자부터. 일정이 없는 지원자는 맨 뒤. 한 지원자 안에서는 공통 줄 → 면접 종류 줄 → 기본 묶음 → 페르소나 묶음(6-1 · 6-2의 기다림 규칙).
4. 등록아이디 · 수정아이디는 `SYSTEM`.

### 2. 다시 만들기 (관리자)

| 단추 · 경로 | 다시 만드는 것 | 까닭 |
|---|---|---|
| 지원자 상세 "사전 리포트 다시 만들기" `POST …/applicants/{접수번호}/pre-interview-report/regenerate` | 잠기지 않은 사전 리포트 줄 모두(공통 + 면접 종류). 질문은 그대로 | `MANUAL` |
| 질문 팝업에서 면접 종류를 골라 "질문 만들기 · 다시 만들기" `POST …/questions/regenerate { interviewType }` | 그 면접 종류의 기본 묶음(확인할 점부터) + 페르소나 묶음. 사전 리포트는 그대로 | `MANUAL` |
| 목록 줄 "다시 만들기" `POST …/questions/regenerate {}` | 그 지원자의 확인이 필요한 면접 종류마다 **면접 종류 줄 + 기본 묶음 + 페르소나 묶음**. 공통 줄은 다시 만들지 않는다 | `MANUAL` |
| "확인 필요 모두 다시 만들기" `POST …/questions/regenerate-check { startAt?, interviewType? }` | 확인이 필요한 지원자 모두에 위 목록 줄과 같은 일. `interviewType` 을 주면 그 면접 종류만. `startAt` 을 주면 예약(3절) | `MANUAL` |
| 고른 질문만 `POST …/questions/regenerate { interviewType, questionIds }` | 4절 | `MANUAL` |

- **공통 줄을 질문 다시 만들기에서 뺀 까닭**: 공통 줄을 다시 만들면 손대지 않은 다른 면접 종류의 질문까지 "사전 리포트를 다시 만들기 전에 만든 질문"이 된다. 공통 줄은 "사전 리포트 다시 만들기"와 지원자 정보가 바뀌었을 때(1절)만 다시 만든다. 12/09의 "면접 종류를 주지 않은 다시 만들기는 사전 리포트도 함께"를 이렇게 바꿨다(면접 종류 줄은 함께 만든다).
- "확인이 필요한 면접 종류": 지금 쓰는 기본 묶음이 `SHORT` · `FALLBACK` · `FAILED` 이거나 아직 없는 면접 종류.

### 3. 예약

1. 시즌마다 하나. 채용 시즌 표의 칸 넷에 둔다.

| 칸 | 형식 | 비움 | 설명 |
|---|---|---|---|
| `regeneration_scheduled_at` | TIMESTAMP | Y | 시작할 때. "HH:mm" 을 받아 지금보다 뒤인 가장 가까운 그 시각 |
| `regeneration_requested_at` | TIMESTAMP | Y | 예약한 때 |
| `regeneration_requested_by` | VARCHAR2(30 CHAR) | Y | 예약한 관리자의 사번 |
| `regeneration_agent_id` | VARCHAR2(20 CHAR) | Y | **(2026-12-14)** 면접 종류 하나만 예약했으면 그 에이전트 → `agent.agent_id`. NULL = 모든 면접 종류 |

   - `CHECK`: 앞의 셋은 함께 비거나 함께 찬다. `regeneration_agent_id` 는 셋이 찼을 때만 값을 가질 수 있다.
2. 다시 예약하면 앞 예약을 바꾼다. 취소(`DELETE …/questions/regenerate-plan`)하면 넷을 비운다.
3. 다시 만들 것이 없으면 예약을 받지 않는다(409 `QUESTION_NOTHING` "다시 만들 질문이 없습니다.").
4. 시작 시각이 되면 서버가 그때의 확인 필요 대상으로 시작하고, 같은 트랜잭션에서 넷을 비운다(수정아이디 `SYSTEM`).

### 4. 고른 질문만 다시 만들기

1. 관리자는 준비된 질문만 고른다. 고른 질문의 예상 꼬리 질문은 늘 함께 새로 만든다. 꼬리 질문만 고르는 것은 없다.
2. 새 기본 묶음(`regeneration_scope` = `SELECTED`, `base_question_set_id` = 앞 기본 묶음)을 만든다. 고른 질문은 같은 확인할 점을 보고 새로 만들고, 나머지 줄은 옮겨 적는다(`copied_from_question_id`, `generated_question_set_id` 는 바탕 줄의 값). 확인할 점은 새로 만들지 않는다(새 질문도 같은 확인할 점을 가리킨다).
3. 이어서 페르소나마다 새 페르소나 묶음(`SELECTED`, 바탕 = 그 페르소나의 앞 묶음)을 만든다. 새로 만든 기본 질문의 짝만 말투를 새로 바꾸고, 나머지는 앞 페르소나 묶음의 줄을 옮겨 적는다. 옮겨 적은 줄의 `default_question_id` 는 새 기본 묶음의 짝 줄을 가리킨다.
4. 고른 것이 없으면 400 `QUESTION_REQUIRED`. 화면의 질문과 지금 쓰는 묶음이 맞지 않으면 409 `QUESTION_CHANGED`.

### 5. 막는 때

1. **잠금**: 면접 종류의 질문 · 면접 종류 줄은 그 면접 종류의 면접일부터 다시 만들 수 없다(409 `REGEN_LOCKED` **(임시: 코드)**). 공통 줄은 가장 이른 면접일부터(6-1).
2. 마감한 시즌은 다시 만들 수 없다(409 `SEASON_CLOSED`).
3. 같은 지원자 · 같은 면접 종류의 기본 묶음이나 그 페르소나 묶음 가운데 하나라도 만드는 중 · 다시 시도 기다림이면 받지 않는다(409 `GENERATION_RUNNING`). 서버가 검사한다.
4. 한꺼번에 다시 만들기 · 예약은 잠긴 것 · 만드는 중인 것을 건너뛰고 나머지를 한다.

### 6. 지원자 정보 · 설정이 바뀔 때

| 일 | 처리 |
|---|---|
| 지원자 파일을 다시 올려 그 지원자의 정보가 바뀜 | 서버가 지우기 전에 옛 줄과 새 줄을 견준다. 바뀐 지원자의 지금 쓰는 사전 리포트 줄(공통 · 면접 종류)과 기본 묶음에 `needs_regeneration` = `Y`(만드는 중인 줄에도). 페르소나 묶음은 켜지 않는다(기본 묶음을 따라 만든다). 수정아이디는 올린 관리자. 다음 저녁 자동 생성이 다시 만든다 |
| 다시 올린 기본사항에서 지원자가 빠짐 | 그 지원자의 사전 리포트 · 질문 묶음 · 확인할 점 · 질문을 지움 표시. 다시 들어오면 새로 만든다(지운 줄을 되살리지 않는다) |
| 면접일이 지난 지원자 | 지원자 정보를 바꾸지 않으므로 건드리지 않는다 |
| 질문 유형 · 생성 설정 · 페르소나를 고침 | 저절로 다시 만들지 않는다. 다음에 만드는 것부터 쓴다 |
| 페르소나를 더하거나 다시 켬 | 다음 저녁 자동 생성이 잠기지 않은 면접마다 그 페르소나 묶음만 만든다(1절) |
| 페르소나를 끄거나 지움 | 더 만들지 않는다. 만든 묶음은 남긴다 |
| 에이전트의 사용 여부를 N으로 | 그 면접 종류는 더 만들지 않는다. 만든 것은 남긴다 |

### 7. 목업과 다른 곳 (목업에는 아직 넣지 않았다)

- 목업은 지원자 사전 리포트가 하나라서 목록 줄의 "다시 만들기" · "확인 필요 모두 다시 만들기"가 사전 리포트 전체를 다시 만든다. 이 결정대로면 그 면접 종류 줄만 다시 만든다.
- 목업의 예약은 시작 시각이 되어도 스스로 만들지 않는다(흉내).

### 8. 임의로 정한 것

- 잠긴 것을 다시 만들려 할 때의 오류 코드 `REGEN_LOCKED`.
- 예약이 시작되면 칸을 비우는 때(시작할 때).

## 6-4. 면접위원 화면

> 2026-12-14 사용자 결정 "제안대로 하자". 새 표는 없다. 12/04의 물었음 표시 표(`new_grad_question_asked_mark`)를 그대로 쓴다.

### 1. 조 준비 · 조 면접 화면

1. **사전 리포트**: 공통 줄(한 줄 요약 · 이력) + 그 조의 면접 종류 줄(질문 유형별 요약)을 함께 보인다(6-1).
2. **페르소나 칩**: "기본"과 사용 중인 페르소나(다섯까지)를 칩으로 보인다. 칩을 누르면 그 페르소나의 지금 쓰는 묶음을 읽어 보인다. 페르소나 묶음이 만드는 중 · 실패면 칩에 "만드는 중" · "실패"를 붙이고 앞 묶음을 보인다(앞 묶음도 없으면 "아직 만들지 않았습니다").
3. **고른 페르소나는 DB에 저장하지 않는다.** 그 브라우저에 기억해 조 준비 → 조 면접에서 이어지게 한다. 같은 조 면접위원끼리 페르소나를 맞추는 일은 다루지 않는다(12/12 결정).
4. **면접위원의 신입 질문 다시 만들기를 없앤다**: "고른 질문 다시 만들기" · "처음 질문으로" · 페르소나 고르기 팝업과 그 경로(`POST /me/new-grad/…/questions/regenerate` · `…/questions/reset`), 오류(`QUESTION_REQUIRED` · `PERSONA_NOT_AVAILABLE` · `QUESTION_CHANGED` · `REGEN_NO_AGENT` · `GROUP_CLOSED` · `REGEN_LOCKED`)는 면접위원 경로에서 없앤다. 경력은 그대로다.
5. 읽는 경로(제안): 조 하나의 지원자 `GET /me/new-grad/seasons/{시즌}/groups/{면접 종류}/{조}/applicants/{접수번호}?personaId=` → `{ applicant, brief{ common, kind }, personas[{ id, name, tone, state(READY · RUNNING · FAILED · NONE) }], questions }`. `personaId` 가 없으면 기본 묶음.

### 2. 물었음 표시

1. **누가 · 언제**: 그 조의 면접위원만. **면접일 당일부터** 받는다(그 전이면 409 `ASKED_NOT_TODAY` **(임시: 코드)** "면접일부터 표시할 수 있습니다."). 마감한 시즌은 받지 않는다(409 `SEASON_CLOSED`).
   - 까닭: 질문은 면접일부터 잠기므로(6-3), 표시가 붙은 묶음이 그 뒤에 바뀌지 않는다.
2. **기본 질문에 붙인다**: 페르소나 질문을 보고 표시해도 그 줄의 `default_question_id`(기본 질문)에 붙인다. 다른 페르소나로 바꿔 봐도 표시가 그대로 보인다.
3. **꼬리 질문**: 예상 꼬리 질문을 표시하면 위 질문도 함께 표시한다. 위 질문의 표시를 풀면 그 꼬리 질문의 표시도 함께 지운다. 한 트랜잭션.
4. **풀기**: 줄을 실제로 지운다(공통 규칙 A5의 예외). 다시 표시하면 새 줄.
5. 경로(목업 그대로): `GET …/asked` → `{ items: { 접수번호: ["질문 id", "질문 id#꼬리 순번"] } }`, `PUT …/applicants/{접수번호}/asked { interviewType, questionId, followUp, asked }`. 서버가 꼬리 순번을 꼬리 질문의 `question_id` 로 바꿔 저장한다.

### 3. 표 칸 — `new_grad_question_asked_mark`

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `question_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. 물은 질문(늘 기본 묶음의 준비된 질문 · 예상 꼬리 질문) → `new_grad_question.question_id` |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 기본 키. 표시한 면접위원의 사번(사내 사용자 표, 외래 키 없음) |

- 끝 다섯 칸을 둔다. 등록 · 수정아이디는 표시한 면접위원. `is_deleted` 는 늘 `N`(풀면 줄을 지운다).
- 찾기용 인덱스: `employee_number`.
- ID를 두지 않는다(다른 표가 가리키지 않는다). 채용 시즌 칸도 두지 않는다(질문 → 묶음으로 찾는다).

### 4. 목업과 다른 곳 (목업에는 아직 넣지 않았다)

- 조 준비 화면(`features/interviewer/GroupPrepPage.vue`): 질문마다 체크 칸, "고른 질문 다시 만들기", 페르소나 팝업(`RegenerateDialog.vue`), "처음 질문으로"를 빼고 페르소나 칩을 넣는다.
- 조 면접 화면(`GroupRoomPage.vue`): "내가 다시 만든 질문" 띠를 빼고 페르소나 칩을 넣는다. 물었음 표시는 면접일 전에는 누를 수 없게 한다.
- 목업 가짜 서버의 면접위원 다시 만들기 경로(`myApi.regenerateNewGradQuestions` · `resetNewGradQuestions`)를 뺀다.

### 5. 임의로 정한 것

- 오류 코드 `ASKED_NOT_TODAY` 와 그 글.
- 조 지원자 읽기 경로에 `personaId` · `personas[].state` 를 더한 모양(1절 5번).

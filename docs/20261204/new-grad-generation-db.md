# 신입 사전 리포트 · 질문 묶음 DB(새 구상)

> 작성: 2026-12-04 · 브랜치 `db-review-20261204` · 기준: `../20261201/db-design.md` 3.26 ~ 3.28, 2026-12-04 사용자 지시 "지원자 질문 화면을 보면 상태값을 저장하는게 필요할 것 같은데 … 리포트나 질문이 정상적으로 만들어 졌는지 상태값, 실패했다면 몇번 정도 재시도 했는지 값등"
>
> 표별 칸(3절)과 생성 스크립트(`new-grad-generation-db.sql`)는 `tools/db/build-newgrad-generation-20261204.js` 가 한 곳에서 만든다. 칸을 바꿀 때는 그 스크립트를 고치고 `node tools/db/build-newgrad-generation-20261204.js` 를 돌린다.
>
> **표시**: **(결정)** 사용자가 정한 것 · **(권장)** 확인받지 않은 내 권장 · **(임시)** 내가 임의로 정한 것.

## 1. 구성

신입 지원자의 사전 리포트와 질문 묶음을 표 **2개**에 둔다. 저장하는 것과 저장하지 않는 것은 2026-12-04 사용자가 권장안대로 정했다 **(결정)**.

| 저장하는가 | 무엇 | 어디에 |
|---|---|---|
| 저장한다 | 사전 리포트 · 질문을 만든 상태, 시도한 횟수, 마지막 시도 때, 다음 시도 때, 실패 까닭 | 아래 표 2개 |
| 저장하지 않고 계산한다 | 올라온 정보(시즌에 어느 파일을 누가 언제 올렸나) | 지원자 정보 표 8개의 줄 · 등록아이디 · 등록일(2.4) |
| 저장하지 않고 계산한다 | 지원자 한 사람의 종합 상태(화면 목록의 한 줄 상태) | 아래 표 2개의 지금 쓰는 줄과 가장 최근 줄(2.4) |

| # | 표 | 화면 이름 | 한 줄 | 키 |
|---|---|---|---|---|
| 1 | `new_grad_pre_interview_report` | 사전 리포트 | 지원자 한 명의 사전 리포트를 한 번 만든 것 | `id`(시퀀스) |
| 2 | `new_grad_question_set` | 질문 묶음 | 지원자 한 명 × 면접 종류 하나의 질문을 한 번 만든 것(기본 묶음 · 면접위원 묶음) | `id`(시퀀스) |

```mermaid
erDiagram
    new_grad_recruitment ||--o{ new_grad_pre_interview_report : "recruitment_id"
    new_grad_recruitment ||--o{ new_grad_question_set : "recruitment_id"
    new_grad_applicant ||..o{ new_grad_pre_interview_report : "시즌 · 접수번호"
    new_grad_applicant_schedule ||..o{ new_grad_question_set : "시즌 · 면접 종류 · 접수번호"
    new_grad_pre_interview_report |o--o{ new_grad_question_set : "pre_interview_report_id"
    new_grad_question_set |o--o{ new_grad_question_set : "base_question_set_id"

    new_grad_pre_interview_report {
        NUMBER id PK
        VARCHAR2 recruitment_id FK
        VARCHAR2 applicant_number "접수번호"
        VARCHAR2 generation_status "RUNNING RETRY SUCCEEDED FAILED"
        NUMBER attempt_count "시도 횟수"
        TIMESTAMP last_attempted_at
        TIMESTAMP next_attempt_at
        CLOB content
        VARCHAR2 is_current
    }
    new_grad_question_set {
        NUMBER id PK
        VARCHAR2 recruitment_id FK
        VARCHAR2 interview_kind_code
        VARCHAR2 applicant_number "접수번호"
        VARCHAR2 creator_kind "DEFAULT INTERVIEWER"
        VARCHAR2 generation_result "RUNNING RETRY OK SHORT FALLBACK FAILED"
        NUMBER attempt_count "시도 횟수"
        TIMESTAMP last_attempted_at
        TIMESTAMP next_attempt_at
        NUMBER pre_interview_report_id FK
        NUMBER base_question_set_id FK
        VARCHAR2 is_current
    }
```

- 실선은 외래 키, 점선은 외래 키 없이 글자로 잇는 것이다.
- **신입 전용 표로 둔다(권장)**. `../20261201/` 은 신입 · 경력이 함께 쓰는 표(`pre_interview_report` · `interview_question_set`)였고 지원자 번호(`applicant_id`) · 면접 번호(`interview_id`)로 이었다. 새 구상의 신입은 (채용 시즌, 접수번호)가 키이고, 면접 하나는 지원자 일정의 (시즌, 면접 종류, 접수번호) 한 줄이다(`new-grad-schedule-db.md` 3.2). 그래서 같은 글자 키로 잇는다. 경력은 경력 DB를 다시 정할 때 같은 모양의 표를 따로 둘지 함께 쓸지 정한다(4절 1번).
- 질문 한 줄(`../20261201/` 3.29 `interview_question`)과 판단 결과(3.30 `question_type_judgment`)는 이번에 다시 정하지 않았다. 질문 묶음의 `id` 를 그대로 가리키면 된다.

## 2. 공통 규칙

### 2.1 상태와 다시 시도

두 표 모두 상태 칸 하나(사전 리포트 `generation_status`, 질문 묶음 `generation_result`)와 시도 칸 셋(`attempt_count` · `last_attempted_at` · `next_attempt_at`)을 둔다. 면접 뒤 AI 리포트 · 메일의 다시 시도(`../20261201/db-rules.md` 13절 3 · 8번)와 같은 방식이다 **(결정: 방식, 2026-12-04)**.

| 지금 | 다음 | 언제 | 바꾸는 칸 |
|---|---|---|---|
| (줄 없음) | 만드는 중 `RUNNING` | 만들기 시작(저녁 자동 생성 · 다시 만들기 · 고른 질문만 다시 만들기) | 새 줄. `attempt_count` = 1, `last_attempted_at` = 지금 |
| 만드는 중 | 결과 | AI가 결과를 냄. 사전 리포트 `SUCCEEDED`, 질문 묶음 `OK` · `SHORT` · `FALLBACK`(가르는 기준은 `../20261201/` 3.28) | `generated_at` = 지금. 같은 트랜잭션에서 이 줄을 지금 쓰는 줄로(2.2) |
| 만드는 중 | 다시 시도 기다림 `RETRY` | 오류가 났고 `attempt_count` 가 최대 시도 횟수보다 적다 | `next_attempt_at` = 지금 + 다시 시도 간격, `failure_reason` = 이번 오류 |
| 다시 시도 기다림 | 만드는 중 | `next_attempt_at` 이 지나 서버가 집어 감 | `attempt_count` + 1, `last_attempted_at` = 지금, `next_attempt_at` = NULL |
| 만드는 중 | 실패 `FAILED` | 오류가 났고 `attempt_count` 가 최대 시도 횟수에 이르렀다 | `failure_reason` = 마지막 오류 |

1. **오류로 보는 것(권장)**: AI가 응답하지 않음 · 시간 초과 · 결과 모양이 틀림 · 서버 오류. 질문 묶음은 질문을 **하나도** 만들지 못한 것도 오류로 본다(마지막 시도까지 그러면 `FAILED`).
2. **다시 시도하지 않는 것**: 질문 묶음의 개수 부족(`SHORT`) · 대체 질문(`FALLBACK`). 오류가 아니라 지원자 정보 · 질문 유형 때문에 생긴 결과라 다시 해도 같다.
3. **다시 시도는 같은 줄을 고친다.** 새 줄은 새로 만들 때(저녁 자동 생성, 다시 만들기, 고른 질문만 다시 만들기)만 넣는다. 그래서 `attempt_count` 는 "이 한 번 만들기에 몇 번 시도했나"다. 실패한 줄을 사람이 다시 만들면 새 줄이 `attempt_count` = 1부터 시작한다.
4. **숫자 설정(임시)**: 최대 시도 횟수 3번, 다시 시도 간격 5분, 만드는 중이 30분을 넘으면 서버가 멈춘 것으로 보고 오류로 친다(위 표의 "오류가 났고"로 간다). 화면에서 고치지 않는 숫자라 표에 두지 않고 서버 설정 파일에 둔다(`../20261201/db-rules.md` 13절 27번).
5. **사전 리포트가 먼저(권장)**: 기본 질문 묶음은 그 지원자의 사전 리포트가 `SUCCEEDED` 또는 `FAILED` 가 된 뒤에 만든다. 리포트가 다시 시도를 기다리는 동안에는 질문을 만들지 않는다. 리포트가 `FAILED` 면 리포트 없이 만든다(`pre_interview_report_id` NULL, `../20261201/` 과 같다).
6. 다시 시도는 사람이 누른 것이 아니므로 수정아이디는 `SYSTEM` 이다. 처음 줄의 등록아이디는 누른 사람의 사번, 저녁 자동 생성이면 `SYSTEM` 이다.
7. 다시 시도할 줄 찾기: `generation_status = 'RETRY' AND next_attempt_at <= SYSTIMESTAMP`(인덱스 (상태, `next_attempt_at`)). 멈춘 줄 찾기: `generation_status = 'RUNNING' AND last_attempted_at < SYSTIMESTAMP - 30분`.

### 2.2 지금 쓰는 줄 · 지난 줄

`../20261201/` 3.26의 1 ~ 7번을 그대로 따른다. 새 구상에서 달라지는 것만 적는다.

1. 지금 쓰는 줄(`is_current` = `Y`)은 다 만든 줄만 될 수 있다. 사전 리포트는 `SUCCEEDED`, 질문 묶음은 `OK` · `SHORT` · `FALLBACK`(`CHECK`). 만드는 중 · 다시 시도 기다림 · 실패한 줄은 지금 쓰는 줄이 아니고, 그동안 화면은 앞의 지금 쓰는 줄을 그대로 보여 준다.
2. 지금 쓰는 줄은 사전 리포트가 (시즌, 접수번호)마다 하나, 질문 묶음이 (시즌, 면접 종류, 접수번호, 만든 면접위원)마다 하나다(함수 유니크 인덱스. 지운 줄은 세지 않는다).
3. 한 지원자에게 만드는 중 · 다시 시도 기다림인 줄은 사전 리포트 하나, 질문 묶음은 (면접 종류, 만든 면접위원)마다 하나만 둔다. 이미 있으면 새로 만들지 않고 409 `GENERATION_RUNNING` **(임시)** 을 돌려준다. 서버가 검사한다(표의 제약으로는 걸지 않는다).
4. 까닭 코드에서 `ATTACHMENT_CHANGED`(첨부파일이 바뀜)는 경력에만 있어 뺐다. 신입은 `FIRST` · `APPLICANT_INFO_CHANGED` · `MANUAL` 셋이다.
5. 등록아이디가 비지 않는다. `../20261201/` 은 저녁 자동 생성의 등록자를 NULL로 두었으나, 새 구상의 공통 규칙대로 `SYSTEM` 을 넣는다.

### 2.3 지원자 정보를 다시 올릴 때

지원자 정보 표는 다시 올리면 줄을 지우고 다시 넣는다(`new-grad-db.md` 2.1의 3번). 그래서:

1. **외래 키 없이 글자로 잇는다.** 두 표는 신입 지원자 표 · 지원자 일정 표를 (시즌, 접수번호)(질문 묶음은 면접 종류까지) 글자로 가리킨다. 외래 키를 걸면 다시 올릴 때 지원자 줄을 지울 수 없다. 채용 시즌으로만 외래 키를 건다.
2. **바뀐 지원자만 "다시 만들 것"을 켠다(권장)**: 서버가 지우기 전에 그 지원자의 옛 줄과 파일의 새 줄을 견주어, 바뀐 지원자의 지금 쓰는 사전 리포트 · 기본 질문 묶음에 `needs_regeneration` = `Y`, 까닭 `APPLICANT_INFO_CHANGED` 를 넣는다. 만드는 중 · 다시 시도 기다림인 줄에도 켠다(다 만들어 지금 쓰는 줄이 되면 다음 저녁 자동 생성이 다시 만든다). 수정아이디는 올린 관리자다.
3. **새 파일에서 빠진 지원자(권장)**: 그 지원자의 사전 리포트 · 질문 묶음을 지우지 않고 `is_deleted` = `Y` 로 바꾼다. 다시 올린 파일에 다시 들어오면 새로 만든다(지운 줄을 되살리지 않는다).
4. 면접일이 지난 지원자는 지원자 정보를 바꾸지 않으므로(`new-grad-db.md` 2.1의 4번) 두 표도 건드리지 않는다.

### 2.4 저장하지 않고 계산하는 것

**올라온 정보(시즌마다)**: 지원자 정보 파일 8개마다 그 시즌의 줄이 있으면 "올림"으로 보여 준다. 누가 · 언제는 그 표에서 그 시즌의 가장 최근 `created_by` · `created_at` 이다(업로드 기록 표를 두지 않는 대신, 2026-12-04 결정).

```sql
SELECT MAX(created_at), MAX(created_by) KEEP (DENSE_RANK LAST ORDER BY created_at)
  FROM new_grad_applicant_award
 WHERE recruitment_id = :recruitment_id AND is_deleted = 'N';
```

- 한계: 지원자 한 사람에게 수상경력 줄이 없을 때, 수상경력이 없는 것인지 파일을 아직 올리지 않은 것인지는 사람마다 가르지 못한다. 그래서 "올라온 정보"는 시즌 단위로만 보여 준다. 시즌에 그 파일을 올렸는데 아무 줄도 없었다면(그 정보가 있는 지원자가 없음) "올리지 않음"으로 보인다 **(임시: 받아들임)**.

**지원자 한 사람의 종합 상태**: 그 지원자의 사전 리포트와 면접 종류마다 기본 질문 묶음에서 아래 순서로 처음 맞는 것을 보여 준다 **(권장)**.

| 순서 | 조건(지운 줄은 보지 않는다) | 화면 |
|---|---|---|
| 1 | 가장 최근 줄이 `RUNNING` | 만드는 중 |
| 2 | 가장 최근 줄이 `RETRY` | 다시 시도 기다림(n번 시도함, 다음 시도 hh:mm) |
| 3 | 가장 최근 줄이 `FAILED` | 실패(n번 시도함, 까닭). 앞의 지금 쓰는 줄이 있으면 "지난 결과를 보여 주는 중"을 붙인다 |
| 4 | 지금 쓰는 줄이 없다 | 만들기 전 |
| 5 | 지금 쓰는 질문 묶음이 `SHORT` · `FALLBACK` | 확인 필요(개수 부족 · 대체 질문) |
| 6 | 지금 쓰는 줄의 `needs_regeneration` = `Y` | 다시 만들 것 |
| 7 | 그 밖 | 준비됨 |

- 가장 최근 줄 = 그 지원자(질문 묶음은 그 면접 종류 · 기본 묶음)의 `created_at` 이 가장 늦은 줄.
- "만들지 않음"(면접 종류의 사용 여부가 `N`)은 `../20261201/` 3.28처럼 읽을 때 정한다.

## 3. 표별 칸

<!-- 표별 칸: tools/db/build-newgrad-generation-20261204.js 가 만든다. 손으로 고치지 않는다 -->

### 3.1 `new_grad_pre_interview_report` — 사전 리포트

신입 지원자 한 명의 사전 리포트를 한 번 만든 것. 다시 만들면 새 줄, 다시 시도하면 같은 줄을 고친다.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N |  | 기본 키. `new_grad_pre_interview_report_sequence` 로 매긴다 |
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-db.md` 3.1) |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번) |
| `generation_status` | VARCHAR2(20 CHAR) | N |  | 상태. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `SUCCEEDED`(만들어짐) · `FAILED`(실패) |
| `attempt_count` | NUMBER(2) | N | `1` | 이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다(2.1). 최대는 서버 설정(임시 3번) |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때. 처음에는 등록일과 같다. 만드는 중이 오래 끝나지 않는 줄을 찾는 데 쓴다 |
| `next_attempt_at` | TIMESTAMP | Y |  | 다음에 다시 시도할 때. 다시 시도 기다림(`RETRY`)일 때만 채운다 |
| `content` | CLOB | Y |  | 사전 리포트 전체(JSON 하나). 모양은 `../20261201/` 3.27과 같다. 다 만들기 전 · 실패는 NULL |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패 까닭. 다시 시도 기다림 · 실패면 마지막 오류. 질문 묶음은 개수 부족의 까닭도 적는다 |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | 만들 때 쓴 AI 모델 이름. 시작하기 전에 실패했으면 NULL |
| `creation_cause` | VARCHAR2(30 CHAR) | N |  | 만든 까닭. `FIRST`(처음) · `APPLICANT_INFO_CHANGED`(지원자 정보가 바뀜) · `MANUAL`(사람이 다시 만들기를 누름) |
| `is_current` | VARCHAR2(1 CHAR) | N | `'N'` | 지금 쓰는 줄인가. 다 만든 줄만 `Y` 가 될 수 있다(2.2의 1번) |
| `needs_regeneration` | VARCHAR2(1 CHAR) | N | `'N'` | 다시 만들 것인가(2.3의 2번) |
| `needs_regeneration_cause` | VARCHAR2(30 CHAR) | Y |  | 다시 만들 까닭. 만든 까닭과 같은 값 |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때. 결과가 나오면 채운다 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일. 만들기 시작한 때 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 `SYSTEM` |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 `id`
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (generation_status IN ('RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED'))`
  - `CHECK ((generation_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (generation_status <> 'RETRY' AND next_attempt_at IS NULL))`
  - `CHECK (is_current = 'N' OR generation_status = 'SUCCEEDED')`
  - `CHECK (attempt_count >= 1)`
  - `CHECK (creation_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (needs_regeneration_cause IS NULL OR needs_regeneration_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (is_current IN ('Y', 'N'))`
  - `CHECK (needs_regeneration IN ('Y', 'N'))`
  - `CHECK (needs_regeneration = 'N' OR needs_regeneration_cause IS NOT NULL)`
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`.
- 함수 유니크 인덱스 `current`: 지금 쓰는 줄은 (시즌, 접수번호)마다 하나(지운 줄은 세지 않는다).
- 찾기용 인덱스: (`recruitment_id`, `applicant_number`) 지원자의 리포트 찾기, (`generation_status`, `next_attempt_at`) 다시 시도할 줄 찾기(2.1의 7번).

### 3.2 `new_grad_question_set` — 질문 묶음

신입 지원자 한 명 × 면접 종류 하나의 질문을 한 번 만든 것. 기본 묶음(관리자 · 저녁 자동 생성)과 면접위원 묶음을 `creator_kind` 로 나눈다. 질문 한 줄은 `../20261201/` 3.29가 이 `id` 를 가리킨다.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N |  | 기본 키. `new_grad_question_set_sequence` 로 매긴다 |
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-db.md` 3.1) |
| `interview_kind_code` | VARCHAR2(30 CHAR) | N |  | 면접 종류 코드 `PERSONALITY`(인성 면접) · `JOB`(직무 면접). 코드 그룹 `NEW_GRAD_INTERVIEW_KIND`(codes.md 2.5) |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번) |
| `creator_kind` | VARCHAR2(20 CHAR) | N |  | 만든 쪽. `DEFAULT`(기본) · `INTERVIEWER`(면접위원) |
| `interviewer_employee_number` | VARCHAR2(30 CHAR) | Y |  | 면접위원 묶음을 만든 면접위원의 사번(사내 유저 표, 외래 키 없음). 기본 묶음은 NULL |
| `persona_id` | NUMBER(19) | Y |  | 만들 때 쓴 페르소나 → `persona.id`. NULL = 페르소나 없이. 외래 키는 페르소나 표를 다시 정할 때 건다 |
| `pre_interview_report_id` | NUMBER(19) | Y |  | 만들 때 쓴 사전 리포트 → `new_grad_pre_interview_report.id`. 리포트가 실패했으면 NULL |
| `regeneration_scope` | VARCHAR2(20 CHAR) | N |  | 만든 범위. `ALL`(전체. 처음 · 저녁 자동 생성도) · `SELECTED`(고른 질문만, `../20261201/` 3.26의 6번) |
| `base_question_set_id` | NUMBER(19) | Y |  | 고른 질문만 다시 만들 때 바탕 묶음 → `new_grad_question_set.id`. `ALL` 이면 NULL |
| `target_question_count` | NUMBER(2) | N |  | 목표 질문 수(1~10). 만들기 시작할 때 질문 준비의 최대 질문 수를 옮겨 적는다 |
| `generation_result` | VARCHAR2(20 CHAR) | N |  | 상태 · 결과. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `OK`(정상) · `SHORT`(개수 부족) · `FALLBACK`(대체 질문이 들어감) · `FAILED`(실패) |
| `attempt_count` | NUMBER(2) | N | `1` | 이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다(2.1). 최대는 서버 설정(임시 3번) |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때. 처음에는 등록일과 같다. 만드는 중이 오래 끝나지 않는 줄을 찾는 데 쓴다 |
| `next_attempt_at` | TIMESTAMP | Y |  | 다음에 다시 시도할 때. 다시 시도 기다림(`RETRY`)일 때만 채운다 |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패 까닭. 다시 시도 기다림 · 실패면 마지막 오류. 질문 묶음은 개수 부족의 까닭도 적는다 |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | 만들 때 쓴 AI 모델 이름. 시작하기 전에 실패했으면 NULL |
| `creation_cause` | VARCHAR2(30 CHAR) | N |  | 만든 까닭. `FIRST`(처음) · `APPLICANT_INFO_CHANGED`(지원자 정보가 바뀜) · `MANUAL`(사람이 다시 만들기를 누름) |
| `is_current` | VARCHAR2(1 CHAR) | N | `'N'` | 지금 쓰는 줄인가. 다 만든 줄만 `Y` 가 될 수 있다(2.2의 1번) |
| `needs_regeneration` | VARCHAR2(1 CHAR) | N | `'N'` | 다시 만들 것인가(2.3의 2번) |
| `needs_regeneration_cause` | VARCHAR2(30 CHAR) | Y |  | 다시 만들 까닭. 만든 까닭과 같은 값 |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때. 결과가 나오면 채운다 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일. 만들기 시작한 때 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 `SYSTEM` |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 `id`
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (interview_kind_code IN ('PERSONALITY', 'JOB'))`
  - `CHECK (creator_kind IN ('DEFAULT', 'INTERVIEWER'))`
  - `CHECK ((creator_kind = 'DEFAULT' AND interviewer_employee_number IS NULL) OR (creator_kind = 'INTERVIEWER' AND interviewer_employee_number IS NOT NULL))`
  - `CHECK (regeneration_scope IN ('ALL', 'SELECTED'))`
  - `CHECK ((regeneration_scope = 'ALL' AND base_question_set_id IS NULL) OR (regeneration_scope = 'SELECTED' AND base_question_set_id IS NOT NULL))`
  - `CHECK (target_question_count BETWEEN 1 AND 10)`
  - `CHECK (generation_result IN ('RUNNING', 'RETRY', 'OK', 'SHORT', 'FALLBACK', 'FAILED'))`
  - `CHECK ((generation_result = 'RETRY' AND next_attempt_at IS NOT NULL) OR (generation_result <> 'RETRY' AND next_attempt_at IS NULL))`
  - `CHECK (is_current = 'N' OR generation_result IN ('OK', 'SHORT', 'FALLBACK'))`
  - `CHECK (attempt_count >= 1)`
  - `CHECK (creation_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (needs_regeneration_cause IS NULL OR needs_regeneration_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (is_current IN ('Y', 'N'))`
  - `CHECK (needs_regeneration IN ('Y', 'N'))`
  - `CHECK (needs_regeneration = 'N' OR (creator_kind = 'DEFAULT' AND needs_regeneration_cause IS NOT NULL))`
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `pre_interview_report_id` → `new_grad_pre_interview_report.id`, `base_question_set_id` → `new_grad_question_set.id`.
- 함수 유니크 인덱스 `current`: 지금 쓰는 묶음은 (시즌, 면접 종류, 접수번호, 만든 면접위원)마다 하나(기본 묶음은 사번 자리를 `-` 로 센다. 지운 줄은 세지 않는다).
- 찾기용 인덱스: (`recruitment_id`, `interview_kind_code`, `applicant_number`) 면접의 묶음 찾기, (`generation_result`, `next_attempt_at`) 다시 시도할 줄 찾기, 외래 키 칸 `pre_interview_report_id` · `base_question_set_id` · `persona_id`.
- 지원자 일정과는 (시즌, 면접 종류, 접수번호) 글자로 잇는다(외래 키 없음).
- 잠기는 때 · 만든 결과를 가르는 기준 · 고른 질문만 다시 만들기는 `../20261201/` 3.26 · 3.28 그대로다.

<!-- 표별 칸 끝 -->

## 4. 정할 것

1. 경력 지원자의 사전 리포트 · 질문 묶음을 신입과 따로 둘지 함께 쓸지. 경력 DB를 다시 정할 때 함께 본다(권장: 같은 모양으로 따로).
2. 숫자 설정: 최대 시도 횟수(3번) · 다시 시도 간격(5분) · 멈춘 것으로 보는 때(30분)(2.1의 4번, 모두 임시).
3. 오류로 보는 것(2.1의 1번). 특히 질문을 하나도 못 만든 것을 다시 시도할지.
4. 다시 올릴 때 바뀐 지원자를 견주는 방법과, 빠진 지원자의 사전 리포트 · 질문을 지운 줄로 둘지(2.3의 2 · 3번).
5. 질문 한 줄(`interview_question`)과 판단 결과(`question_type_judgment`), 페르소나 표를 새 구상에 맞춰 다시 정하는 것. 그때 질문 묶음의 `persona_id` 에 외래 키를 건다.

## 5. `../20261201/` 설계와 다른 점

- 신입 전용 표 둘로 나눴다(`pre_interview_report` → `new_grad_pre_interview_report`, `interview_question_set` → `new_grad_question_set`).
- 지원자 · 면접을 번호(`applicant_id` · `interview_id`) 대신 (시즌, 접수번호) · (시즌, 면접 종류, 접수번호) 글자로 잇고 외래 키를 걸지 않는다.
- 상태에 `RETRY`(다시 시도 기다림)를 더하고, 시도 칸 셋(`attempt_count` · `last_attempted_at` · `next_attempt_at`)을 더했다.
- 지금 쓰는 줄은 다 만든 줄만 될 수 있다는 것을 `CHECK` 로 걸었다.
- 끝 다섯 칸(삭제 유무 · 등록 · 수정)을 붙이고 등록아이디를 비우지 않는다(자동 생성은 `SYSTEM`).
- 까닭 코드에서 `ATTACHMENT_CHANGED` 를 뺐다(경력 전용).

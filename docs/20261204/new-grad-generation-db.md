# 신입 사전 리포트 · 질문 DB(새 구상)

> 작성: 2026-12-04 · 브랜치 `db-review-20261204` · 기준: `../20261201/db-design.md` 3.26 ~ 3.30, 2026-12-04 사용자 지시 "지원자 질문 화면을 보면 상태값을 저장하는게 필요할 것 같은데 … 리포트나 질문이 정상적으로 만들어 졌는지 상태값, 실패했다면 몇번 정도 재시도 했는지 값등"
>
> 표별 칸(3절)과 생성 스크립트(`new-grad-generation-db.sql`)는 `tools/db/build-newgrad-generation-20261204.js` 가 한 곳에서 만든다. 칸을 바꿀 때는 그 스크립트를 고치고 `node tools/db/build-newgrad-generation-20261204.js` 를 돌린다.
>
> **2026-12-12 고침(브랜치 `idea-db-20261212`)**: 신입은 페르소나별 질문 묶음을 면접 전에 미리 만든다. 면접위원 묶음을 없애고, 페르소나를 질문 줄에서 묶음으로 옮겼다(2.2의 8번). 경력(`experienced-db.md`)은 그대로다.
>
> **표시**: **(결정)** 사용자가 정한 것 · **(권장)** 확인받지 않은 내 권장 · **(임시)** 내가 임의로 정한 것.

## 1. 구성

신입 지원자의 사전 리포트 · 질문 묶음 · 확인할 점 · 질문 · 물었음 표시를 표 **5개**에 둔다. 확인할 점(3.3)은 2026-12-12 사용자 "일단 넣자"로 더했다(참고 목업의 순서: 사전 리포트 → 면접 종류별 확인할 점 → 질문 → 페르소나 질문). 질문(3.4)은 2026-12-04 사용자 "질문에 대한 설계는 안들어가 있는거 같은데??"로 더했다. 질문 유형 판단 결과 표는 2026-12-11 사용자 결정으로 뺐다 **(결정)**: 보여 줄 화면이 없고, 개발 코드 · AI가 쓰거나 읽지 않는다. 대상 조건 판단(값 불일치면 그 질문 유형으로 만들지 않음)은 질문을 만드는 그때 하고 결과를 저장하지 않는다. 그래서 "왜 이 질문 유형의 질문이 없나"의 근거는 남지 않는다. 필요해지면 그때 다시 만든다. 저장하는 것과 저장하지 않는 것은 2026-12-04 사용자가 권장안대로 정했다 **(결정)**.

| 저장하는가 | 무엇 | 어디에 |
|---|---|---|
| 저장한다 | 사전 리포트 · 질문을 만든 상태, 시도한 횟수, 마지막 시도 때, 다음 시도 때, 실패 까닭 | 아래 표 2개 |
| 저장하지 않고 계산한다 | 올라온 정보(시즌에 어느 파일을 누가 언제 올렸나) | 지원자 정보 표 8개의 줄 · 등록아이디 · 등록일(2.5) |
| 저장하지 않고 계산한다 | 지원자 한 사람의 종합 상태(화면 목록의 한 줄 상태) | 아래 표 2개의 지금 쓰는 줄과 가장 최근 줄(2.5) |

| # | 표 | 화면 이름 | 한 줄 | 키 |
|---|---|---|---|---|
| 1 | `new_grad_pre_interview_report` | 사전 리포트 | 지원자 한 명의 사전 리포트를 한 번 만든 것 | `pre_interview_report_id`(`NGP` + 날짜 + 순번) |
| 2 | `new_grad_question_set` | 질문 묶음 | 지원자 한 명 × 면접 종류 하나 × 페르소나 하나의 질문을 한 번 만든 것(기본 묶음 · 페르소나 묶음) | `question_set_id`(`NGQ` + 날짜 + 순번) |
| 3 | `new_grad_check_point` | 확인할 점 | 지원자 한 명 × 면접 종류 하나에서 면접 때 확인해야 할 점 한 건(AI가 만듦. 질문 하나의 바탕) | `check_point_id`(`NGC` + 날짜 + 순번) |
| 4 | `new_grad_question` | 면접 질문 | 묶음 안의 질문 하나(준비된 질문 · 예상 꼬리 질문) | `question_id`(`NGI` + 날짜 + 순번) |
| 5 | `new_grad_question_asked_mark` | 물었음 표시 | 조면접에서 면접위원 한 명이 질문 하나를 물었다고 표시한 것(2026-12-05 사용자 결정) | (`question_id`, `employee_number`) |

```mermaid
erDiagram
    new_grad_recruitment ||--o{ new_grad_pre_interview_report : "recruitment_id"
    new_grad_recruitment ||--o{ new_grad_question_set : "recruitment_id"
    new_grad_applicant ||..o{ new_grad_pre_interview_report : "시즌 · 접수번호"
    agent ||--o{ new_grad_question_set : "agent_id"
    new_grad_applicant_schedule ||..o{ new_grad_question_set : "시즌 · 면접 종류 코드 · 접수번호"
    new_grad_pre_interview_report |o--o{ new_grad_question_set : "pre_interview_report_id"
    new_grad_question_set |o--o{ new_grad_question_set : "base_question_set_id"
    new_grad_question_set |o--o{ new_grad_question_set : "default_question_set_id"
    persona |o--o{ new_grad_question_set : "persona_id"
    new_grad_question_set ||--o{ new_grad_check_point : "question_set_id"
    new_grad_check_point |o--o{ new_grad_question : "check_point_id"
    new_grad_question_set ||--o{ new_grad_question : "question_set_id"
    new_grad_question |o--o{ new_grad_question : "parent_question_id"
    new_grad_question |o--o{ new_grad_question : "default_question_id"
    new_grad_question_set ||--o{ new_grad_question : "generated_question_set_id"
    new_grad_question ||--o{ new_grad_question_asked_mark : "question_id"

    new_grad_pre_interview_report {
        VARCHAR2 pre_interview_report_id PK "NGP + 날짜 + 순번"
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
        VARCHAR2 question_set_id PK "NGQ + 날짜 + 순번"
        VARCHAR2 recruitment_id FK
        VARCHAR2 agent_id FK "유형 × 면접 종류"
        VARCHAR2 applicant_number "접수번호"
        VARCHAR2 persona_id FK "NULL = 기본 묶음"
        VARCHAR2 default_question_set_id FK "페르소나 묶음의 기본 묶음"
        VARCHAR2 generation_result "RUNNING RETRY OK SHORT FALLBACK FAILED"
        NUMBER attempt_count "시도 횟수"
        TIMESTAMP last_attempted_at
        TIMESTAMP next_attempt_at
        VARCHAR2 pre_interview_report_id FK
        VARCHAR2 base_question_set_id FK
        VARCHAR2 is_current
    }
    new_grad_check_point {
        VARCHAR2 check_point_id PK "NGC + 날짜 + 순번"
        VARCHAR2 question_set_id FK "만든 기본 묶음"
        VARCHAR2 question_type_id FK
        VARCHAR2 title "제목"
        VARCHAR2 content "설명"
        VARCHAR2 reason "근거"
        VARCHAR2 source "출처"
    }
    new_grad_question {
        VARCHAR2 question_id PK "NGI + 날짜 + 순번"
        VARCHAR2 question_set_id FK
        VARCHAR2 check_point_id FK "바탕 확인할 점"
        VARCHAR2 parent_question_id FK "예상 꼬리 질문의 위 질문"
        VARCHAR2 copied_from_question_id FK
        VARCHAR2 default_question_id FK "페르소나 질문의 기본 질문"
        VARCHAR2 generated_question_set_id FK "AI가 만든 묶음"
        NUMBER sequence_number
        VARCHAR2 question_text
        VARCHAR2 is_fallback
    }
    new_grad_question_asked_mark {
        VARCHAR2 question_id PK, FK "기본 질문"
        VARCHAR2 employee_number PK "면접위원 사번"
    }
```

- 실선은 외래 키, 점선은 외래 키 없이 글자로 잇는 것이다.
- **기본 키는 채용 시즌 ID와 같은 방식이다(결정, 2026-12-04 사용자 지시 "아이디를 숫자로 하지말고 채용시즌과 동일한 방식으로")**: 머리글자 3자리 + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호를 앞을 0으로 채워 붙인다. 머리글자는 사전 리포트 `NGP`, 질문 묶음 `NGQ`, 번호는 8자리다 **(결정, 2026-12-04 사용자 "그런식으로 만들자")**. 질문은 `NGI`(Interview question) **(임시: 머리글자)**. 물었음 표시는 다른 표가 가리키지 않아 ID 없이 (질문, 면접위원)이 키다. 질문 표에 칸을 더하지 않고 표를 따로 두는 것은 면접위원 여러 명이 같은 기본 묶음에 각자 표시하기 때문이다 **(결정, 2026-12-05 사용자 "권장대로 만들자")**. 예 `NGP2026120400000001`(19자리). 시퀀스는 표마다 두지 않고 공유 시퀀스를 쓴다: 사전 리포트는 신입용 `new_grad_sequence`, 질문 묶음 · 질문은 질문용 `question_sequence`(`sequences.md`, 결정 2026-12-04).
- **신입 전용 표로 둔다(권장)**. `../20261201/` 은 신입 · 경력이 함께 쓰는 표(`pre_interview_report` · `interview_question_set`)였고 지원자 번호(`applicant_id`) · 면접 번호(`interview_id`)로 이었다. 새 구상의 신입은 (채용 시즌, 접수번호)가 키이고, 면접 하나는 지원자 일정의 (시즌, 면접 종류, 접수번호) 한 줄이다(`new-grad-schedule-db.md` 3.2). 그래서 같은 글자 키로 잇는다. 경력은 경력 DB를 다시 정할 때 같은 모양의 표를 따로 둘지 함께 쓸지 정한다(4절 1번).
- 질문에는 채용 시즌 칸을 두지 않는다 **(권장)**. 묶음을 따라가면 나오고, 묶음이 채용 시즌으로 외래 키를 건다.
- 질문 유형(`question_type_id`) · 에이전트(`agent_id`)는 `agent-db.md`, 페르소나는 `persona-db.md` 로 다시 정해 글자 ID로 외래 키를 건다. 질문 묶음은 면접 종류 코드 대신 에이전트 ID를 가리킨다(`agent-db.md` 2절 6번: 신입에도 새 면접 종류를 더할 수 있어서).

## 2. 공통 규칙

### 2.1 상태와 다시 시도

두 표 모두 상태 칸 하나(사전 리포트 `generation_status`, 질문 묶음 `generation_result`)와 시도 칸 셋(`attempt_count` · `last_attempted_at` · `next_attempt_at`)을 둔다. 면접 뒤 AI 리포트 · 메일의 다시 시도(`../20261201/db-rules.md` 13절 3 · 8번)와 같은 방식이다 **(결정: 방식, 2026-12-04)**.

| 지금 | 다음 | 언제 | 바꾸는 칸 |
|---|---|---|---|
| (줄 없음) | 만드는 중 `RUNNING` | 만들기 시작(저녁 자동 생성 · 다시 만들기 · 고른 질문만 다시 만들기 · 기본 묶음이 다 만들어져 페르소나 묶음을 만듦) | 새 줄. `attempt_count` = 1, `last_attempted_at` = 지금 |
| 만드는 중 | 결과 | AI가 결과를 냄. 사전 리포트 `SUCCEEDED`, 질문 묶음 `OK` · `SHORT` · `FALLBACK`(가르는 기준은 `../20261201/` 3.28) | `generated_at` = 지금. 같은 트랜잭션에서 이 줄을 지금 쓰는 줄로(2.2) |
| 만드는 중 | 다시 시도 기다림 `RETRY` | 오류가 났고 `attempt_count` 가 최대 시도 횟수보다 적다 | `next_attempt_at` = 지금 + 다시 시도 간격, `failure_reason` = 이번 오류 |
| 다시 시도 기다림 | 만드는 중 | `next_attempt_at` 이 지나 서버가 집어 감 | `attempt_count` + 1, `last_attempted_at` = 지금, `next_attempt_at` = NULL |
| 만드는 중 | 실패 `FAILED` | 오류가 났고 `attempt_count` 가 최대 시도 횟수에 이르렀다 | `failure_reason` = 마지막 오류 |

1. **오류로 보는 것(권장)**: AI가 응답하지 않음 · 시간 초과 · 결과 모양이 틀림 · 서버 오류. 질문 묶음은 질문을 **하나도** 만들지 못한 것도 오류로 본다(마지막 시도까지 그러면 `FAILED`).
2. **다시 시도하지 않는 것**: 질문 묶음의 개수 부족(`SHORT`) · 대체 질문(`FALLBACK`). 오류가 아니라 지원자 정보 · 질문 유형 때문에 생긴 결과라 다시 해도 같다.
3. **다시 시도는 같은 줄을 고친다.** 새 줄은 새로 만들 때(저녁 자동 생성, 다시 만들기, 고른 질문만 다시 만들기)만 넣는다. 그래서 `attempt_count` 는 "이 한 번 만들기에 몇 번 시도했나"다. 실패한 줄을 사람이 다시 만들면 새 줄이 `attempt_count` = 1부터 시작한다.
4. **숫자 설정(임시)**: 최대 시도 횟수 3번, 다시 시도 간격 5분, 만드는 중이 30분을 넘으면 서버가 멈춘 것으로 보고 오류로 친다(위 표의 "오류가 났고"로 간다). 화면에서 고치지 않는 숫자라 표에 두지 않고 서버 설정 파일에 둔다(`../20261201/db-rules.md` 13절 27번).
5. **사전 리포트가 먼저(권장)**: 기본 질문 묶음은 그 지원자의 사전 리포트가 `SUCCEEDED` 또는 `FAILED` 가 된 뒤에 만든다. 리포트가 다시 시도를 기다리는 동안에는 질문을 만들지 않는다. 리포트가 `FAILED` 면 리포트 없이 만든다(`pre_interview_report_id` NULL, `../20261201/` 과 같다).
   - **기본 묶음은 두 단계로 만든다** **(결정, 2026-12-12 사용자 "일단 넣자")**: ① AI가 사전 리포트와 지원자 정보를 보고 그 면접 종류의 확인할 점을 여러 건 만든다(3.3) → ② 확인할 점을 질문 유형의 우선순위대로 골라, 확인할 점 하나에서 질문 하나를 만든다(3.4의 `check_point_id`). 이때 질문마다 같은 확인할 점을 보고 **예상 꼬리 질문**을 생성 설정의 "질문마다 예상 꼬리 질문 수"(0 ~ 4)만큼 함께 만든다 **(결정, 2026-12-12 사용자 "응 권장안으로 함께 적자")**. 예상 꼬리 질문은 질문 표에 한 줄씩 담고 `parent_question_id` 로 위 질문을 가리키며, 자기 `check_point_id` 는 비운다(위 질문을 거쳐 찾는다). 두 단계를 기본 묶음 줄 하나의 상태 · 시도 칸으로 함께 센다(확인할 점만 따로 다시 만드는 화면이 없다) **(권장)**. 어느 단계에서 실패했는지는 `failure_reason` 에 적는다. 다시 시도는 ①부터 한다.
   - **페르소나 묶음은 기본 묶음 다음**(2026-12-12): 기본 묶음이 결과(`OK` · `SHORT` · `FALLBACK`)를 내 지금 쓰는 줄이 되면, 같은 트랜잭션에서 사용 중인 페르소나마다 페르소나 묶음 줄을 `RUNNING` 으로 넣고 말투 바꾸기를 시작한다. 기본 묶음이 `FAILED` 면 페르소나 묶음을 만들지 않는다. 페르소나 묶음은 페르소나마다 따로 다시 시도하고 따로 실패한다.
6. 다시 시도는 사람이 누른 것이 아니므로 수정아이디는 `SYSTEM` 이다. 처음 줄의 등록아이디는 누른 사람의 사번, 저녁 자동 생성이면 `SYSTEM` 이다.
7. 다시 시도할 줄 찾기: `generation_status = 'RETRY' AND next_attempt_at <= SYSTIMESTAMP`(인덱스 (상태, `next_attempt_at`)). 멈춘 줄 찾기: `generation_status = 'RUNNING' AND last_attempted_at < SYSTIMESTAMP - 30분`.

### 2.2 지금 쓰는 줄 · 지난 줄

`../20261201/` 3.26의 1 ~ 7번을 그대로 따른다. 새 구상에서 달라지는 것만 적는다.

1. 지금 쓰는 줄(`is_current` = `Y`)은 다 만든 줄만 될 수 있다. 사전 리포트는 `SUCCEEDED`, 질문 묶음은 `OK` · `SHORT` · `FALLBACK`(`CHECK`). 만드는 중 · 다시 시도 기다림 · 실패한 줄은 지금 쓰는 줄이 아니고, 그동안 화면은 앞의 지금 쓰는 줄을 그대로 보여 준다.
2. 지금 쓰는 줄은 사전 리포트가 (시즌, 접수번호)마다 하나, 질문 묶음이 (시즌, 에이전트, 접수번호, 페르소나)마다 하나다(함수 유니크 인덱스. 기본 묶음은 페르소나 자리를 `-` 로 센다. 지운 줄은 세지 않는다).
3. 한 지원자에게 만드는 중 · 다시 시도 기다림인 줄은 사전 리포트 하나, 질문 묶음은 (에이전트, 페르소나)마다 하나만 둔다. 기본 묶음이나 그 페르소나 묶음 가운데 하나라도 만드는 중이면 그 면접 종류의 다시 만들기를 받지 않는다. 이미 있으면 새로 만들지 않고 409 `GENERATION_RUNNING` **(임시)** 을 돌려준다. 서버가 검사한다(표의 제약으로는 걸지 않는다).
4. 까닭 코드에서 `ATTACHMENT_CHANGED`(첨부파일이 바뀜)는 경력에만 있어 뺐다. 신입은 `FIRST` · `APPLICANT_INFO_CHANGED` · `MANUAL` 셋이다.
5. 등록아이디가 비지 않는다. `../20261201/` 은 저녁 자동 생성의 등록자를 NULL로 두었으나, 새 구상의 공통 규칙대로 `SYSTEM` 을 넣는다.
6. ~~처음 질문으로~~ **없앰(2026-12-12)**: 면접위원 묶음이 없어 되돌릴 것이 없다. 2026-12-05 결정(면접위원 묶음을 지난 줄로 바꿔 기본 묶음으로 돌아감)은 경력에만 남는다.
7. **물었음 표시는 기본 질문에 붙인다** **(결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고")**: 표시는 늘 기본 묶음의 질문 줄(`question_id`)에 붙는다.
   - 면접위원이 페르소나 질문을 보고 "물었음"을 누르면 서버는 그 줄의 `default_question_id`(기본 질문)에 표시한다. 그래서 면접위원이 다른 페르소나로 바꿔 봐도, 같은 자리의 질문에 표시가 그대로 보인다. 화면은 페르소나 질문을 보여 줄 때 `default_question_id` 로 표시를 찾는다.
   - 면접위원은 질문을 다시 만들지 않으므로, 2026-12-05의 "새 묶음으로 표시 옮기기"와 "처음 질문으로 돌아갈 때 표시 지우기"는 없앴다. 관리자는 질문이 잠긴 뒤(`../20261201/` 3.26) 다시 만들 수 없으므로, 표시가 있는 묶음이 바뀌는 일은 없다 **(권장)**.
   - 예상 꼬리 질문을 표시하면 위 질문도 함께 표시한다. 위 질문의 표시를 풀면 그 예상 꼬리 질문의 표시도 함께 지운다. 서버가 한 트랜잭션에서 한다(그대로).
8. **페르소나별 질문을 미리 만든다** **(결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고")**: 2026-12-10 미팅("실시간 재생성은 동시 접속 시 부하가 큼 → 사전 생성, 페르소나는 5개 이하로 제한") 뒤 사용자 결정 "신입의 경우 페르소나 별로 사전에 모든 질문을 만들어 두어야 할꺼 같아" · "페르소나가 5개이면 페르소나를 set를 5개 만들면 되는거 아냐???"에 맞췄다. 2026-12-09의 "질문마다 페르소나"(면접위원이 고른 질문을 페르소나로 다시 만들기)를 바꾼다.
   - **묶음**: 한 면접(지원자 × 면접 종류)에 지금 쓰는 묶음은 기본 묶음 하나(`persona_id` NULL)와 사용 중인 페르소나마다 하나다. 페르소나가 다섯이면 여섯이다. 페르소나는 묶음 칸(`persona_id`)에 두고, 질문 줄에는 두지 않는다.
   - **만드는 방법**: 기본 묶음은 지금처럼 질문 유형으로 만든다. 페르소나 묶음은 기본 묶음의 질문(준비된 질문 · 예상 꼬리 질문 모두)을 그 페르소나의 면접 스타일 · 질문 길이 · 꼬리 질문 가이드 · 지침으로 **말투만 바꾼다**(2026-12-10 미팅 "먼저 질문 유형 기준으로 질문 생성 → 페르소나는 말투만 조정"). 질문 수 · 순서 · 질문 유형은 기본 묶음과 같고, 줄마다 `default_question_id` 로 기본 질문을 가리킨다(3.4).
   - **면접위원**: 묶음을 만들지 않는다. 화면의 페르소나 칩(기본 + 사용 중인 페르소나)을 누르면 그 페르소나의 지금 쓰는 묶음을 읽어 보여 준다. 고른 페르소나는 저장하지 않는다(2026-12-12 사용자 "일단 이부분은 무시해도 될꺼 같아": 같은 조의 페르소나 통일은 다루지 않는다). 면접위원의 다시 만들기 경로 · 오류(`QUESTION_REQUIRED` · `PERSONA_NOT_AVAILABLE` · `QUESTION_CHANGED` · `REGEN_NO_AGENT` · `GROUP_CLOSED` · `REGEN_LOCKED`)는 신입에서 없앤다.
   - **관리자가 다시 만들 때**: 전체 다시 만들기(`ALL`)는 새 기본 묶음을 만든 뒤 페르소나마다 새 페르소나 묶음(`ALL`)을 만든다. 고른 질문만 다시 만들기(`SELECTED`)는 새 기본 묶음(바탕 = 앞 기본 묶음)을 만든 뒤, 페르소나마다 새 페르소나 묶음(바탕 = 그 페르소나의 앞 묶음, `SELECTED`)을 만든다. 새 페르소나 묶음에서는 다시 만든 기본 질문(그 예상 꼬리 질문 포함)의 짝만 말투를 새로 바꾸고, 나머지는 앞 페르소나 묶음의 줄을 옮겨 적는다(`copied_from_question_id`). 옮겨 적은 줄의 `default_question_id` 는 새 기본 묶음의 짝 줄을 가리킨다.
   - **지금 쓰는 줄로 바꾸는 때**: 기본 묶음과 페르소나 묶음은 따로 지금 쓰는 줄이 된다. 새 기본 묶음이 지금 쓰는 줄이 된 뒤 페르소나 묶음이 아직 만드는 중이면, 그 페르소나는 앞 페르소나 묶음(앞 기본 묶음을 가리킴)이 그대로 보인다 **(권장: 화면은 그 페르소나 칩에 "만드는 중"을 붙인다)**. 페르소나 묶음이 실패하면 그 페르소나 칩에 "실패"를 붙이고 앞 묶음을 보여 준다.
   - **페르소나를 더하거나 다시 켤 때**: 다음 저녁 자동 생성이 질문이 잠기지 않은 면접마다 그 페르소나 묶음만 만든다(만든 까닭 `FIRST`, 바탕은 지금 쓰는 기본 묶음) **(권장)**.
   - **페르소나를 고칠 때**: 이미 만든 페르소나 묶음은 그대로 두고, 고친 뒤에 만드는 묶음부터 적용한다 **(권장. 질문 유형을 고칠 때와 같다)**. "다시 만들 것"(`needs_regeneration`)은 기본 묶음에만 켠다.
   - **페르소나를 끄거나 지울 때**: 그 페르소나 묶음은 지우지 않고 남긴다. 화면은 사용 중인 페르소나의 칩만 보여 준다(`persona-db.md` 2절 3 · 4번).
   - **양(참고)**: 지원자 450명 × 면접 종류 2 × (기본 1 + 페르소나 5)이면 묶음 5,400개다. 페르소나 묶음은 말투만 바꾸므로 기본 묶음보다 짧게 걸린다.
   - 2026-12-09 글: 면접위원의 다시 만들기는 늘 고른 질문만이고(`SELECTED`), 페르소나는 질문 줄의 `persona_id` 에 남겼다. 이 글은 경력(`experienced-db.md`)에 그대로 남는다.
9. **사전 리포트와 질문을 따로 다시 만들기 (결정, 2026-12-09 사용자 "1안으로 만들고" · "없애기")**: 2026-12-09 목업 변경(관리자 지원자 팝업)에 맞췄다. 칸 · 제약은 더하지 않는다.
   - **사전 리포트만**: 팝업 사전 리포트 카드의 "사전 리포트 다시 만들기"는 사전 리포트 줄만 새로 만든다(까닭 `MANUAL`). 질문 묶음은 새로 만들지 않고, 지금 쓰는 묶음은 앞의 사전 리포트를 가리킨 채로 남는다.
     - 경로: `POST /new-grad/applicants/{접수번호}/pre-interview-report/regenerate`(경력 `POST /experienced/applicants/{지원자ID}/pre-interview-report/regenerate`). 요청 본문 없음, 답은 지원자 팝업과 같은 모양. 관리자만.
     - 막는 때(409): `APPLICANT_CLOSED` "면접일이 지난 지원자의 정보는 고칠 수 없습니다." · `BRIEF_LOCKED` "면접일부터는 사전 리포트를 다시 만들 수 없습니다."(면접일이 된 면접 종류가 하나라도 있으면) · `BRIEF_RUNNING` "이미 사전 리포트를 만드는 중입니다."(만드는 중 · 다시 시도 기다림인 사전 리포트 줄이 있으면. 3번의 `GENERATION_RUNNING` 을 이 경로에서는 이 이름으로 쓴다, 목업과 같다).
   - **질문만**: 팝업에서 면접 종류 하나를 골라 하는 "질문 만들기"(질문이 없을 때) · "질문 다시 만들기"(개수 부족 · 대체 질문일 때) · 정상인 질문을 체크 칸으로 골라 다시 만들기(요청에 `interviewType` 이 있는 것)는 기본 질문 묶음과 그 페르소나 묶음(8번)만 새로 만든다. 새 묶음의 `pre_interview_report_id` 는 그때 지금 쓰는 사전 리포트다.
   - **함께**: 목록 줄의 "다시 만들기"(요청에 `interviewType` 이 없는 것) · 한꺼번에 다시 만들기 · 저녁 자동 생성은 전처럼 사전 리포트를 먼저 만들고 질문을 만든다(2.1의 5번).
   - 팝업에서 사전 리포트와 질문을 함께 만들던 "전체 다시 만들기"는 없앴다.
   - "사전 리포트를 다시 만들기 전에 만든 질문"이라는 안내는 저장하지 않고 질문 줄마다 계산한다(2.5).

10. **확인할 점과 다시 만들기** **(결정, 2026-12-12 사용자 "일단 넣자")**:
   - 전체 다시 만들기(`ALL`, 저녁 자동 생성 포함)는 확인할 점부터 새로 만든다. 새 확인할 점은 새 기본 묶음을 가리킨다.
   - **예상 꼬리 질문** **(결정, 2026-12-12 사용자 "응 권장안으로 함께 적자")**: 관리자는 준비된 질문만 고른다. 고른 질문을 다시 만들면 그 질문의 예상 꼬리 질문도 늘 함께 새로 만든다(참고 목업 알림 "페르소나별 질문과 꼬리 질문도 함께 바뀝니다"와 같다). 고르지 않은 질문의 꼬리 질문은 옮겨 적는다. 꼬리 질문만 골라 다시 만드는 것은 두지 않는다(2026-12-09의 "꼬리 질문만 다시 만들기"는 면접위원 묶음과 함께 신입에서 없앴다). 페르소나 묶음도 같은 범위로 따라 만든다(8번).
   - 고른 질문만 다시 만들기(`SELECTED`)는 확인할 점을 새로 만들지 않는다. 새로 만든 질문은 바탕 질문과 같은 확인할 점을 가리키고, 옮겨 적은 질문도 그대로 가리킨다. 그래서 확인할 점 줄은 처음 만든 `ALL` 기본 묶음에 남는다.
   - 화면이 보여 줄 확인할 점은 지금 쓰는 기본 묶음의 질문이 가리키는 확인할 점이다(질문 순서대로). 질문으로 쓰지 않은 확인할 점은 보이지 않는다(참고 목업과 같다) **(권장)**.
   - 사전 리포트만 다시 만들면(9번) 확인할 점은 그대로다. 질문만 다시 만들면 확인할 점도 새로 만든다(전체이면).

### 2.3 지원자 정보를 다시 올릴 때

지원자 정보 표는 다시 올리면 줄을 지우고 다시 넣는다(`new-grad-db.md` 2.1의 3번). 그래서:

1. **외래 키 없이 글자로 잇는다.** 두 표는 신입 지원자 표 · 지원자 일정 표를 (시즌, 접수번호) 글자로 가리킨다(질문 묶음과 일정은 `agent.interview_kind_code` 를 거쳐 면접 종류까지). 외래 키를 걸면 다시 올릴 때 지원자 줄을 지울 수 없다. 채용 시즌으로만 외래 키를 건다.
2. **바뀐 지원자만 "다시 만들 것"을 켠다(권장)**: 서버가 지우기 전에 그 지원자의 옛 줄과 파일의 새 줄을 견주어, 바뀐 지원자의 지금 쓰는 사전 리포트 · 기본 질문 묶음(페르소나 묶음은 켜지 않는다. 기본 묶음을 다시 만들 때 따라 만든다)에 `needs_regeneration` = `Y`, 까닭 `APPLICANT_INFO_CHANGED` 를 넣는다. 만드는 중 · 다시 시도 기다림인 줄에도 켠다(다 만들어 지금 쓰는 줄이 되면 다음 저녁 자동 생성이 다시 만든다). 수정아이디는 올린 관리자다.
3. **새 파일에서 빠진 지원자(권장)**: 그 지원자의 사전 리포트 · 질문 묶음을 지우지 않고 `is_deleted` = `Y` 로 바꾼다. 다시 올린 파일에 다시 들어오면 새로 만든다(지운 줄을 되살리지 않는다).
4. 면접일이 지난 지원자는 지원자 정보를 바꾸지 않으므로(`new-grad-db.md` 2.1의 4번) 두 표도 건드리지 않는다.

### 2.4 질문과 다시 시도 (권장)

1. **확인할 점 · 질문 줄은 결과가 나올 때 한꺼번에 넣는다.** 묶음이 `OK` · `SHORT` · `FALLBACK` 이 되는 트랜잭션에서 그 묶음의 확인할 점 줄(기본 묶음이고 전체로 만들 때)과 질문 줄을 모두 넣는다. 만드는 중 · 다시 시도 기다림 · 실패한 묶음에는 질문 줄이 없다. 그래서 다시 시도할 때 앞 시도의 반쯤 만든 질문을 치울 일이 없다.
2. 질문의 등록 · 수정 칸은 묶음과 같은 사람이다. 다시 시도로 넣은 줄은 `SYSTEM` 이다.
3. 묶음을 `is_deleted` = `Y` 로 바꿀 때(2.3의 3번) 그 묶음의 확인할 점 · 질문도 함께 `Y` 로 바꾼다.

### 2.5 저장하지 않고 계산하는 것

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
- 위 표는 기본 묶음만 본다. 페르소나 묶음의 상태는 페르소나 칩마다 따로 보여 주고(2.2의 8번), 지원자 한 줄의 상태에는 "페르소나 질문 실패 n개"를 덧붙인다 **(권장)**.

**사전 리포트를 다시 만들기 전에 만든 질문(면접 종류마다, 목업 `briefChanged`, 2026-12-09)**: 관리자 팝업의 면접 종류 줄에 "사전 리포트를 다시 만들기 전에 만든 질문입니다" 한 줄을 보일지 정한다. 아래가 모두 맞으면 보인다.

1. 지금 쓰는 사전 리포트가 있고, 그 면접 종류의 지금 쓰는 기본 묶음이 만드는 중이 아니다.
2. 그 묶음의 질문 줄 가운데 하나라도, 그 줄을 실제로 만든 묶음(`generated_question_set_id`)의 `pre_interview_report_id` 가 지금 쓰는 사전 리포트가 아니고, 그 묶음의 `created_at` 이 지금 쓰는 사전 리포트의 `created_at` 보다 앞이다.

- 질문마다 보므로, 사전 리포트를 다시 만든 뒤 고른 질문만 다시 만들면 고르지 않아 옮겨 적은 줄 때문에 계속 보인다. 질문을 모두 골라 다시 만들면 사라진다.
- 사전 리포트를 함께 만드는 다시 만들기(2.2의 9번 "함께")는 새 묶음이 새 사전 리포트를 가리키므로 보이지 않는다(관리자가 사전 리포트만 바꾸려고 한 일이 아니다, 목업과 같다).
- 사전 리포트가 실패해 `pre_interview_report_id` 가 NULL인 묶음도 2번의 "지금 쓰는 사전 리포트가 아니다"에 든다. 그 묶음이 지금 쓰는 사전 리포트보다 뒤에 만들어졌으면 보이지 않는다.

## 3. 표별 칸

<!-- 표별 칸: tools/db/build-newgrad-generation-20261204.js 가 만든다. 손으로 고치지 않는다 -->

### 3.1 `new_grad_pre_interview_report` — 사전 리포트

신입 지원자 한 명의 사전 리포트를 한 번 만든 것. 다시 만들면 새 줄, 다시 시도하면 같은 줄을 고친다.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `pre_interview_report_id` | VARCHAR2(20 CHAR) | N |  | 사전 리포트 ID. `NGP` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 예 `NGP2026120400000001`. 만들 때 매기고 바꾸지 않는다 |
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-db.md` 3.1) |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번) |
| `generation_status` | VARCHAR2(20 CHAR) | N |  | 상태. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `SUCCEEDED`(만들어짐) · `FAILED`(실패) |
| `attempt_count` | NUMBER(2) | N | `1` | 이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다(2.1). 최대는 서버 설정(임시 3번) |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때. 처음에는 등록일과 같다. 만드는 중이 오래 끝나지 않는 줄을 찾는 데 쓴다 |
| `next_attempt_at` | TIMESTAMP | Y |  | 다음에 다시 시도할 때. 다시 시도 기다림(`RETRY`)일 때만 채운다 |
| `content` | CLOB | Y |  | 사전 리포트 전체(JSON 하나). 모양은 `../20261201/` 3.27과 같되, 확인할 점은 넣지 않는다(면접 종류마다 확인할 점 표 3.3에 둔다, 2026-12-12). 다 만들기 전 · 실패는 NULL |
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
  - 기본 키 (`pre_interview_report_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(pre_interview_report_id, '^NGP[0-9]{16}$'))`
  - `CHECK (generation_status IN ('RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED'))`
  - `CHECK ((generation_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (generation_status <> 'RETRY' AND next_attempt_at IS NULL))`
  - `CHECK (is_current = 'N' OR generation_status = 'SUCCEEDED')`
  - `CHECK (attempt_count >= 1)`
  - `CHECK (creation_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (needs_regeneration_cause IS NULL OR needs_regeneration_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (is_current IN ('Y', 'N'))`
  - `CHECK (needs_regeneration IN ('Y', 'N'))`
  - `CHECK (needs_regeneration = 'N' OR needs_regeneration_cause IS NOT NULL)`
- ID 매기기: `'NGP' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(new_grad_sequence.NEXTVAL, 8, '0')`. 시퀀스(`new_grad_sequence`)는 다른 표와 나눠 쓰고, 날짜가 바뀌어도 이어지며, 99,999,999 다음은 1이다(`sequences.md`).
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`.
- 함수 유니크 인덱스 `current`: 지금 쓰는 줄은 (시즌, 접수번호)마다 하나(지운 줄은 세지 않는다).
- 찾기용 인덱스: (`recruitment_id`, `applicant_number`) 지원자의 리포트 찾기, (`generation_status`, `next_attempt_at`) 다시 시도할 줄 찾기(2.1의 7번).

### 3.2 `new_grad_question_set` — 질문 묶음

신입 지원자 한 명 × 면접 종류 하나 × 페르소나 하나의 질문을 한 번 만든 것. 페르소나가 없는 기본 묶음 하나와, 사용 중인 페르소나마다 페르소나 묶음 하나를 면접 전에 미리 만든다(`persona_id` 로 나눈다). 면접위원은 묶음을 만들지 않고 페르소나를 골라 보기만 한다 (결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고"). 확인할 점 한 줄(3.3) · 질문 한 줄(3.4)이 이 `question_set_id` 를 가리킨다.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 질문 묶음 ID. `NGQ` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 예 `NGQ2026120400000001`. 만들 때 매기고 바꾸지 않는다 |
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-db.md` 3.1) |
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 어느 에이전트(유형 × 면접 종류)로 만든 질문인가 → `agent.agent_id`(`agent-db.md`). 면접 일정과는 `agent.interview_kind_code` 로 잇는다(2026-12-04 에이전트 설계: 신입에도 새 면접 종류를 더할 수 있어 면접 종류 코드 대신) |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번) |
| `persona_id` | VARCHAR2(20 CHAR) | Y |  | 어느 페르소나의 묶음인가 → `persona.persona_id`(`persona-db.md`). NULL = 기본 묶음(질문 유형으로 만든 원래 질문). 값이 있으면 페르소나 묶음(기본 묶음의 질문을 그 페르소나 말투로 바꾼 것) (결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고") |
| `default_question_set_id` | VARCHAR2(20 CHAR) | Y |  | 페르소나 묶음이 말투를 바꾼 기본 묶음 → `new_grad_question_set.question_set_id`. 기본 묶음은 NULL. 기본 묶음을 새로 만들면 페르소나 묶음도 새로 만들어 새 기본 묶음을 가리킨다(2.2의 8번) |
| `pre_interview_report_id` | VARCHAR2(20 CHAR) | Y |  | 만들 때 쓴 사전 리포트 → `new_grad_pre_interview_report.pre_interview_report_id`. 리포트가 실패했으면 NULL. 페르소나 묶음은 그 기본 묶음의 값을 옮겨 적는다 |
| `regeneration_scope` | VARCHAR2(20 CHAR) | N |  | 만든 범위. `ALL`(전체. 처음 · 저녁 자동 생성도) · `SELECTED`(관리자가 고른 질문만, `../20261201/` 3.26의 6번). 페르소나 묶음은 그 기본 묶음과 같은 범위다(고른 질문의 페르소나 질문만 새로 만든다) |
| `base_question_set_id` | VARCHAR2(20 CHAR) | Y |  | 고른 질문만 다시 만들 때 바탕 묶음 → `new_grad_question_set.question_set_id`. 바탕 묶음은 같은 페르소나(기본 묶음이면 기본 묶음)의 앞 묶음이다. `ALL` 이면 NULL |
| `target_question_count` | NUMBER(2) | N |  | 목표 질문 수(1~10). 기본 묶음은 만들기 시작할 때 질문 준비의 최대 질문 수를, 페르소나 묶음은 그 기본 묶음의 준비된 질문 수를 옮겨 적는다 |
| `generation_result` | VARCHAR2(20 CHAR) | N |  | 상태 · 결과. `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `OK`(정상) · `SHORT`(개수 부족) · `FALLBACK`(대체 질문이 들어감) · `FAILED`(실패). 코드 그룹 `QUESTION_RESULT`(codes.md 2.7) |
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
  - 기본 키 (`question_set_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(question_set_id, '^NGQ[0-9]{16}$'))`
  - `CHECK ((persona_id IS NULL AND default_question_set_id IS NULL) OR (persona_id IS NOT NULL AND default_question_set_id IS NOT NULL))`
  - `CHECK (regeneration_scope IN ('ALL', 'SELECTED'))`
  - `CHECK ((regeneration_scope = 'ALL' AND base_question_set_id IS NULL) OR (regeneration_scope = 'SELECTED' AND base_question_set_id IS NOT NULL))`
  - `CHECK (target_question_count BETWEEN 1 AND 10)`
  - `CHECK (generation_result IN ('RUNNING', 'RETRY', 'OK', 'SHORT', 'FALLBACK', 'FAILED'))`
  - `CHECK ((generation_result = 'RETRY' AND next_attempt_at IS NOT NULL) OR (generation_result <> 'RETRY' AND next_attempt_at IS NULL))`
  - `CHECK (is_current = 'N' OR generation_result IN ('OK', 'SHORT', 'FALLBACK'))`
  - `CHECK (persona_id IS NULL OR generation_result IN ('RUNNING', 'RETRY', 'OK', 'FAILED'))`
  - `CHECK (attempt_count >= 1)`
  - `CHECK (creation_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (needs_regeneration_cause IS NULL OR needs_regeneration_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL'))`
  - `CHECK (is_current IN ('Y', 'N'))`
  - `CHECK (needs_regeneration IN ('Y', 'N'))`
  - `CHECK (needs_regeneration = 'N' OR (persona_id IS NULL AND needs_regeneration_cause IS NOT NULL))`
- ID 매기기: `'NGQ' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(question_sequence.NEXTVAL, 8, '0')`. 시퀀스(`question_sequence`)는 다른 표와 나눠 쓰고, 날짜가 바뀌어도 이어지며, 99,999,999 다음은 1이다(`sequences.md`).
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `pre_interview_report_id` → `new_grad_pre_interview_report.pre_interview_report_id`, `base_question_set_id` → `new_grad_question_set.question_set_id`, `agent_id` → `agent.agent_id`, `persona_id` → `persona.persona_id`, `default_question_set_id` → `new_grad_question_set.question_set_id`.
- 함수 유니크 인덱스 `current`: 지금 쓰는 묶음은 (시즌, 에이전트, 접수번호, 페르소나)마다 하나(기본 묶음은 페르소나 자리를 `-` 로 센다. 지운 줄은 세지 않는다). 그래서 페르소나가 다섯이면 한 면접에 지금 쓰는 묶음이 여섯(기본 하나 + 페르소나 다섯)이다.
- 찾기용 인덱스: (`recruitment_id`, `agent_id`, `applicant_number`) 면접의 묶음 찾기, `agent_id`(에이전트를 지울 때 쓰였는지 보기), (`generation_result`, `next_attempt_at`) 다시 시도할 줄 찾기, 외래 키 칸 `pre_interview_report_id` · `base_question_set_id` · `persona_id` · `default_question_set_id`.
- `CHECK`: 페르소나 묶음만 기본 묶음을 가리킨다. 페르소나 묶음의 결과는 정상(`OK`) · 실패(`FAILED`)뿐이다(개수 부족 · 대체 질문은 기본 묶음의 결과다. 페르소나 묶음은 기본 묶음에 있는 질문의 말투만 바꾼다). "다시 만들 것"은 기본 묶음에만 켠다(페르소나 묶음은 기본 묶음을 따라 새로 만든다).
- **면접위원 묶음을 없앴다 (결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고")**: 만든 쪽(`creator_kind`) · 만든 면접위원(`interviewer_employee_number`) 칸을 뺐다. 2026-12-09에는 면접위원이 고른 질문을 페르소나로 다시 만들어 면접위원마다 묶음이 생겼으나, 면접 중 동시 접속 부하 때문에 신입은 페르소나별 질문을 미리 만들어 두기로 했다(2026-12-10 미팅 "실시간 재생성은 동시 접속 시 부하가 큼 → 사전 생성"). 경력은 그대로다(`experienced-db.md`).
- 지원자 일정과는 (시즌, `agent.interview_kind_code`, 접수번호) 글자로 잇는다(외래 키 없음). 신입에 새로 더한 면접 종류는 일정이 없다.
- 잠기는 때 · 만든 결과를 가르는 기준 · 고른 질문만 다시 만들기는 `../20261201/` 3.26 · 3.28 그대로다.

### 3.3 `new_grad_check_point` — 확인할 점

신입 지원자 한 명 × 면접 종류 하나에서 면접 때 확인해야 할 점 한 건. 기본 묶음을 만들 때 AI가 사전 리포트와 지원자 정보를 보고 면접 종류마다 여러 건을 만들고, 그 가운데서 골라 질문을 하나씩 만든다(참고 목업, 결정, 2026-12-12 사용자 "일단 넣자"). 화면의 사전 리포트 팝업 · 조 면접 화면의 "확인할 점" 카드 한 장이 한 줄이다. 결과가 나올 때 묶음의 상태 · 질문 줄과 한 트랜잭션에서 한꺼번에 넣는다(2.4).

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `check_point_id` | VARCHAR2(20 CHAR) | N |  | 확인할 점 ID. `NGC` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 예 `NGC2026120400000001`. 만들 때 매기고 바꾸지 않는다 |
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 이 확인할 점을 만든 기본 묶음 → `new_grad_question_set.question_set_id`. 늘 전체로 만든(`ALL`) 기본 묶음이다(고른 질문만 다시 만들 때는 확인할 점을 새로 만들지 않는다, 2.2의 10번) |
| `sequence_number` | NUMBER(3) | N |  | 순서. 그 묶음 안에서 AI가 낸 순서대로 1부터 |
| `question_type_id` | VARCHAR2(20 CHAR) | Y |  | 어느 질문 유형으로 확인할 점인가 → `question_type.question_type_id`(`agent-db.md`). 질문 유형을 지워도(지움 표시) 그대로 가리킨다 |
| `question_type_name` | VARCHAR2(100 CHAR) | Y |  | 만든 때의 질문 유형 이름(화면의 배지). 질문 유형을 고치거나 지워도 남는다 |
| `question_type_priority` | NUMBER(10) | Y |  | 만든 때의 질문 유형 우선순위. 질문으로 고를 때 순서를 정하는 데 쓴다 |
| `title` | VARCHAR2(200 CHAR) | N |  | 제목(예: 학업 중 휴학 · 특이사항) |
| `content` | VARCHAR2(1000 CHAR) | N |  | 설명. 무엇을 확인해야 하는지(예: 학사 과정에 휴학이 있습니다. 그 기간의 활동과 선택 배경 확인이 필요합니다) |
| `reason` | VARCHAR2(1000 CHAR) | Y |  | 근거. 지원서의 어느 내용 때문에 확인하려는지. 이 확인할 점으로 만든 질문의 "질문 선정 근거"로 보인다 |
| `source` | VARCHAR2(200 CHAR) | Y |  | 출처. 근거가 된 지원자 정보의 이름(예: 학력 · 학업과정중특이사항, 자기소개서 2번) |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일. 만들기 시작한 때 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 `SYSTEM` |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`check_point_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(check_point_id, '^NGC[0-9]{16}$'))`
  - `CHECK (sequence_number >= 1)`
- ID 매기기: `'NGC' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(question_sequence.NEXTVAL, 8, '0')`. 시퀀스(`question_sequence`)는 다른 표와 나눠 쓰고, 날짜가 바뀌어도 이어지며, 99,999,999 다음은 1이다(`sequences.md`).
- 외래 키: `question_set_id` → `new_grad_question_set.question_set_id`, `question_type_id` → `question_type.question_type_id`.
- 유니크 인덱스 `order`: (`question_set_id`, `sequence_number`). 묶음 안에서 순서가 겹치지 않는다. 묶음으로 찾을 때도 이 인덱스가 쓰인다.
- 찾기용 인덱스: `question_type_id`(외래 키 칸).
- **질문과 잇기 결정, 2026-12-12 사용자 "일단 넣자"**: 질문 줄(3.4)의 `check_point_id` 가 이 줄을 가리킨다. 확인할 점 하나에서 기본 질문은 0개 또는 1개다(0개 = 최대 질문 수 · 우선순위에 밀려 질문으로 쓰지 않은 확인할 점). 예상 꼬리 질문은 위 질문을, 페르소나 질문은 짝인 기본 질문(`default_question_id`)을 거쳐 찾는다.
- 화면은 질문으로 쓴 확인할 점만, 그 질문의 순서대로 보여 준다(참고 목업과 같다) **(권장)**. 질문으로 쓰지 않은 확인할 점도 지우지 않고 남긴다(AI가 무엇을 찾았는지의 기록).
- 기본 묶음에만 붙는다(페르소나 묶음은 만들지 않는다). 서버가 지킨다(표의 제약으로는 걸지 않는다).
- 채용 시즌 칸을 두지 않는다. 묶음(`question_set_id`)을 따라가면 나온다.
- 사람이 고치거나 더하지 않는다. 수정아이디 · 수정일은 등록과 같고, 지울 때(`is_deleted`)만 바뀐다.

### 3.4 `new_grad_question` — 면접 질문

질문 묶음 안의 질문 하나. 예상 꼬리 질문도 이 표에 두고 위 질문을 가리킨다. 결과가 나올 때 묶음의 상태와 한 트랜잭션에서 한꺼번에 넣는다(2.4). 물었음 표시(3.5)가 이 ID를 가리킨다.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `question_id` | VARCHAR2(20 CHAR) | N |  | 질문 ID. `NGI` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 예 `NGI2026120400000001`. 만들 때 매기고 바꾸지 않는다 |
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 어느 묶음의 질문인가 → `new_grad_question_set.question_set_id` |
| `parent_question_id` | VARCHAR2(20 CHAR) | Y |  | 예상 꼬리 질문이면 위 질문 → `new_grad_question.question_id`. 준비된 질문은 NULL |
| `check_point_id` | VARCHAR2(20 CHAR) | Y |  | 어느 확인할 점으로 만든 질문인가 → `new_grad_check_point.check_point_id`(3.3). 기본 묶음의 준비된 질문만 채운다. 예상 꼬리 질문(위 질문을 거쳐 찾음) · 페르소나 질문(짝인 기본 질문을 거쳐 찾음) · 대체 질문(확인할 점 없이 넣음)은 NULL. 고른 질문만 다시 만들면 새 질문도 같은 확인할 점을 가리킨다 (결정, 2026-12-12 사용자 "일단 넣자") |
| `question_type_id` | VARCHAR2(20 CHAR) | Y |  | 어느 질문 유형으로 만들었나 → `question_type.question_type_id`(`agent-db.md`). 예상 꼬리 질문이나 질문 유형 없이 만든 질문은 NULL. 질문 유형을 지워도(지움 표시) 그대로 가리킨다 |
| `question_type_name` | VARCHAR2(100 CHAR) | Y |  | 만든 때의 질문 유형 이름. 질문 유형을 고치거나 지워도 남는다 |
| `question_type_priority` | NUMBER(10) | Y |  | 만든 때의 질문 유형 우선순위(화면의 "우선순위 n"). 예상 꼬리 질문이거나 질문 유형 없이 만들었으면 NULL |
| `copied_from_question_id` | VARCHAR2(20 CHAR) | Y |  | 고른 질문만 다시 만들 때 바탕 묶음에서 그대로 옮겨 적은 줄이면 그 줄 → `new_grad_question.question_id`. NULL = 이 묶음에서 AI가 만든 줄 |
| `default_question_id` | VARCHAR2(20 CHAR) | Y |  | 페르소나 묶음의 줄이면 말투를 바꾼 기본 질문 → `new_grad_question.question_id`(그 묶음의 `default_question_set_id` 묶음 안의 줄). 기본 묶음의 줄은 NULL. 화면에서 페르소나를 바꿔 볼 때 같은 자리의 질문을 찾고, 물었음 표시(3.5)를 이 기본 질문에 붙이는 데 쓴다 (결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고") |
| `generated_question_set_id` | VARCHAR2(20 CHAR) | N |  | 이 줄을 AI가 실제로 만든 묶음 → `new_grad_question_set.question_set_id`. 이 묶음에서 만든 줄은 자기 묶음, 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 관리자가 고른 질문만 다시 만든 뒤 "다시 만든 줄"을 가르고, 사전 리포트를 다시 만들기 전에 만든 질문인지(2.5) 보는 데 쓴다 |
| `sequence_number` | NUMBER(3) | N |  | 순서. 준비된 질문은 묶음 안, 예상 꼬리 질문은 위 질문 안에서 1부터 |
| `question_text` | VARCHAR2(1000 CHAR) | N |  | 질문 글 |
| `referenced_information` | VARCHAR2(500 CHAR) | Y |  | 참고한 지원자 정보. AI가 본 정보의 이름을 쉼표로 잇는다(예: 학력, 대내외활동) |
| `is_fallback` | VARCHAR2(1 CHAR) | N | `'N'` | 대체 질문인가(AI가 못 만들어 질문 유형의 대체 질문을 넣음) |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일. 만들기 시작한 때 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 `SYSTEM` |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`question_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(question_id, '^NGI[0-9]{16}$'))`
  - `CHECK (is_fallback IN ('Y', 'N'))`
  - `CHECK (sequence_number >= 1)`
  - `CHECK (check_point_id IS NULL OR (parent_question_id IS NULL AND default_question_id IS NULL AND is_fallback = 'N'))`
  - `CHECK (parent_question_id IS NULL OR parent_question_id <> question_id)`
  - `CHECK ((copied_from_question_id IS NULL AND generated_question_set_id = question_set_id) OR (copied_from_question_id IS NOT NULL AND generated_question_set_id <> question_set_id))`
- ID 매기기: `'NGI' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(question_sequence.NEXTVAL, 8, '0')`. 시퀀스(`question_sequence`)는 다른 표와 나눠 쓰고, 날짜가 바뀌어도 이어지며, 99,999,999 다음은 1이다(`sequences.md`).
- 외래 키: `question_set_id` → `new_grad_question_set.question_set_id`, `check_point_id` → `new_grad_check_point.check_point_id`, `parent_question_id` → `new_grad_question.question_id`, `copied_from_question_id` → `new_grad_question.question_id`, `question_type_id` → `question_type.question_type_id`, `default_question_id` → `new_grad_question.question_id`, `generated_question_set_id` → `new_grad_question_set.question_set_id`.
- 함수 유니크 인덱스 `order`: (`question_set_id`, `NVL(parent_question_id, '-')`, `sequence_number`). 같은 묶음 · 같은 위 질문 안에서 순서가 겹치지 않는다. 묶음으로 찾을 때도 이 인덱스가 쓰여 `question_set_id` 인덱스를 따로 두지 않는다.
- 찾기용 인덱스: `check_point_id`(확인할 점의 질문 찾기), `parent_question_id`(꼬리 질문), `copied_from_question_id`, `question_type_id`, `default_question_id`(기본 질문의 페르소나 질문 찾기), `generated_question_set_id`(외래 키 칸).
- `CHECK`: 이 묶음에서 만든 줄(`copied_from_question_id` NULL)은 `generated_question_set_id` 가 자기 묶음이고, 옮겨 적은 줄은 다른 묶음이다.
- **페르소나는 묶음에 둔다 (결정, 2026-12-12 사용자 "우선 신입의 질문 DB 설계를 바꾸고")**: 2026-12-09의 질문 줄 `persona_id` 를 뺐다. 페르소나 묶음의 줄은 기본 묶음의 줄과 하나씩 짝이 된다: 준비된 질문 · 예상 꼬리 질문 모두 같은 `sequence_number` 와 위 질문 짝을 갖고, `default_question_id` 로 기본 질문을 가리킨다. 질문 유형 · 참고한 지원자 정보 · 대체 질문 여부는 기본 질문의 값을 옮겨 적는다. 짝이 맞는지는 서버가 지킨다(표의 제약으로는 걸지 않는다).
- 옮겨 적은 꼬리 질문의 `parent_question_id` 는 새 묶음의 위 질문을 가리킨다(바탕 묶음의 줄을 가리키지 않는다).
- 채용 시즌 칸을 두지 않는다. 묶음(`question_set_id`)을 따라가면 나온다.
- 사람이 질문을 고치거나 더하지 않는다. 수정아이디 · 수정일은 등록과 같고, 지울 때(`is_deleted`)만 바뀐다.

### 3.5 `new_grad_question_asked_mark` — 물었음 표시

조면접에서 면접위원 한 명이 질문 하나에 "물었음"을 표시한 것. 면접위원마다 따로 표시한다(2026-12-05 사용자 "각각의 면접관이 물어본걸 체크하기로 하였기 때문에 남겨야해"). 목업은 브라우저에만 두었다.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `question_id` | VARCHAR2(20 CHAR) | N |  | 물은 질문(준비된 질문 · 예상 꼬리 질문) → `new_grad_question.question_id`. 늘 기본 묶음의 줄이다. 면접위원이 페르소나 질문을 보고 표시해도 그 줄의 `default_question_id`(기본 질문)에 붙인다(2.2의 7번) |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 표시한 면접위원의 사번(사내 유저 표 `USERS.EMP_NO`, 외래 키 없음). 그 면접의 면접위원만 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일. 만들기 시작한 때 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 `SYSTEM` |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`question_id`, `employee_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: `question_id` → `new_grad_question.question_id`.
- 기본 키 (질문, 면접위원): 면접위원마다 한 질문에 한 번. 기본 키가 질문으로 시작하므로 질문으로 찾는 인덱스를 따로 두지 않는다.
- 찾기용 인덱스: `employee_number`(면접위원이 연 면접의 표시를 한꺼번에 읽기).
- **표시를 지우면 줄을 실제로 지운다**(지움 표시를 쓰지 않는 예외. 경력 물었음 표시 `experienced-db.md` 3.21과 같다). 다시 표시하면 새 줄이고, 등록일이 표시한 때다. `is_deleted` 는 늘 `N`.
- 채용 시즌 칸을 두지 않는다. 질문 → 묶음을 따라가면 나온다.
- 신입은 면접 중 꼬리 질문 추천을 저장하는 표가 없어 질문 표만 가리킨다. 추천을 저장하게 되면 경력처럼 추천 칸을 더한다.
- 등록아이디 · 수정아이디는 표시한 면접위원의 사번이다(끝 다섯 칸의 설명 가운데 "만들기를 누른 사람 · 저녁 자동 생성"은 이 표에 해당하지 않는다).
- 기본 질문에 붙이는 까닭 · 묶음이 바뀔 때 · 위 질문과 예상 꼬리 질문을 함께 표시하는 규칙은 2.2의 7번.

<!-- 표별 칸 끝 -->

## 4. 정할 것

1. ~~경력 지원자의 사전 리포트 · 질문 묶음을 신입과 따로 둘지 함께 쓸지~~ **정함**(2026-12-05 경력 설계: 같은 모양으로 따로, `experienced-db.md` 3.13 ~ 3.16).
2. ~~ID 머리글자와 번호 자리 수~~ **정함**(2026-12-04 `NGP` · `NGQ`, 8자리). 숫자 설정: 최대 시도 횟수(3번) · 다시 시도 간격(5분) · 멈춘 것으로 보는 때(30분)(2.1의 4번, 모두 임시).
3. 오류로 보는 것(2.1의 1번). 특히 질문을 하나도 못 만든 것을 다시 시도할지.
4. 다시 올릴 때 바뀐 지원자를 견주는 방법과, 빠진 지원자의 사전 리포트 · 질문을 지운 줄로 둘지(2.3의 2 · 3번).
5. ~~질문 유형 표를 다시 정하는 것~~ **했다**(`agent-db.md`, 2026-12-04).
6. 질문 ID 머리글자 `NGI`(임시).
7. 질문을 다시 시도와 어떻게 맞출지(2.4, 권장).
8. 사전 리포트를 다시 만드는 동안 그 지원자의 "질문만" 다시 만들기를 막을지(2.2의 9번). 목업은 막지 않고, 그때 지금 쓰는 (앞의) 사전 리포트로 만든다. 그래서 다 만든 뒤 2.5의 안내가 보일 수 있다 **(임시: 목업대로)**.
9. 페르소나 묶음(2026-12-12, 2.2의 8번): 페르소나가 다섯을 넘지 않게 막는 곳(`persona-db.md` 2절 11번), 페르소나 묶음이 만드는 중 · 실패일 때 칩의 표시, 페르소나를 고친 뒤 다시 만들지(지금은 고친 뒤 만드는 것부터), 저녁 자동 생성이 한 번에 만드는 양(묶음 5,400개)을 나눌지.
10. 확인할 점(2026-12-12, 3.3): 표 이름 · ID 머리글자 `NGC`(임시), 기본 묶음의 두 단계(확인할 점 → 질문)를 상태 하나로 셀지(2.1의 5번), 질문으로 쓰지 않은 확인할 점을 화면에 보일지(2.2의 10번), 참고 목업의 질문마다 값(첫 질문 추천 · 적합도 지수, 예상 답변 유형, 평가 가이드)을 둘지.

## 5. `../20261201/` 설계와 다른 점

- 신입 전용 표로 나눴다(`pre_interview_report` → `new_grad_pre_interview_report`, `interview_question_set` → `new_grad_question_set`, `interview_question` → `new_grad_question`).
- 질문 줄은 결과가 나올 때 한꺼번에 넣는다(2.4).
- 판단 결과 표(`../20261201/` 3.30)를 두지 않는다(2026-12-11 사용자 결정, 1절).
- 질문 묶음이 면접 종류 코드 대신 에이전트 ID를 가리킨다. 질문의 질문 유형은 글자 ID 외래 키이고, 질문 유형을 지워도(지움 표시) NULL로 바꾸지 않는다.
- 지원자 · 면접을 번호(`applicant_id` · `interview_id`) 대신 (시즌, 접수번호) · (시즌, 면접 종류, 접수번호) 글자로 잇고 외래 키를 걸지 않는다.
- 상태에 `RETRY`(다시 시도 기다림)를 더하고, 시도 칸 셋(`attempt_count` · `last_attempted_at` · `next_attempt_at`)을 더했다.
- 지금 쓰는 줄은 다 만든 줄만 될 수 있다는 것을 `CHECK` 로 걸었다.
- 기본 키를 번호(`id` NUMBER(19))에서 채용 시즌 ID와 같은 방식의 글자 ID(`pre_interview_report_id` · `question_set_id` VARCHAR2(20 CHAR))로 바꿨다(2026-12-04 사용자 지시). 이 ID를 가리키는 칸(`pre_interview_report_id` · `base_question_set_id`, 뒤에 다시 정할 질문 한 줄)도 같은 형식이다.
- 끝 다섯 칸(삭제 유무 · 등록 · 수정)을 붙이고 등록아이디를 비우지 않는다(자동 생성은 `SYSTEM`).
- 까닭 코드에서 `ATTACHMENT_CHANGED` 를 뺐다(경력 전용).
- 물었음 표시 표(`new_grad_question_asked_mark`, 3.5)를 더했다(2026-12-05. 면접위원마다 따로).
- ~~페르소나를 묶음에서 질문 줄로 옮겼다(2026-12-09)~~ 2026-12-12에 바꿈(아래).
- **페르소나별 묶음을 미리 만든다(2026-12-12, 2.2의 8번)**: 묶음에 `persona_id` · `default_question_set_id` 를 두고, 질문 줄에 `default_question_id` 를 더했다. 질문 줄의 `persona_id` 와 묶음의 `creator_kind` · `interviewer_employee_number`(면접위원 묶음)를 뺐다. 물었음 표시는 기본 질문에만 붙인다. 이미 만든 DB를 바꾸는 SQL은 아직 만들지 않았다(`alter-20261209-question-persona.sql` 은 12/09 변경용).
- **확인할 점 표를 더했다(2026-12-12, 3.3)**: 사전 리포트 내용의 확인할 점을 빼고, 면접 종류마다 확인할 점을 줄로 담는다. 질문 줄에 `check_point_id` 를 더했다.

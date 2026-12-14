# 8. 경력 사전 리포트 · 질문

> 2026-12-14 사용자 결정 "경력도 신입이랑 동일하게 수정하자". 신입 6번 파트(`new-grad-generation.md` 6-1 · 6-2 · 6-3)의 방식을 경력에 그대로 쓰고, 경력만의 것(첨부파일로 만들기, 면접위원 묶음, 다시 추출 뒤 자동으로 다시 만들기)은 12/05 설계(`idea-db-20261212` 브랜치 `docs/20261204/experienced-db.md` 2절 9번 · 3.13 ~ 3.16)를 이어 쓴다.
> 기준 화면은 목업 경력 지원자 · 질문 탭의 지원자 팝업(`components/ApplicantQuestionDialog.vue`)과 면접위원 경력 면접 준비(`features/interviewer/PrepPage.vue`). 물었음 표시는 9번 파트.
> 모든 표는 공통 규칙(`common-rules.md`)을 따른다.

## 1. 구성

| # | 표 | 한 줄 | 기본 키 |
|---|---|---|---|
| 1 | `experienced_pre_interview_report` | 사전 리포트 한 번. `agent_id` NULL = 공통 줄, 값 = 면접 종류 줄 | `pre_interview_report_id`(`EPR`) |
| 2 | `experienced_pre_interview_report_attachment` | 사전 리포트 줄 × 첨부파일: 그 첨부파일을 어떻게 썼는지 | (사전 리포트, 첨부파일) |
| 3 | `experienced_question_set` | 지원자 × 면접 종류(에이전트)의 질문을 한 번 만든 것. 기본 묶음 · 면접위원 묶음 | `question_set_id`(`EQS`) |
| 4 | `experienced_check_point` | **(새로)** 확인할 점 한 건. 기본 묶음에만 붙는다 | `check_point_id`(`ECP`) |
| 5 | `experienced_question` | 질문 하나(준비된 질문 · 예상 꼬리 질문) | `question_id`(`EQI`) |

- 시퀀스: 사전 리포트는 경력용 `experienced_sequence`, 질문 묶음 · 확인할 점 · 질문은 질문용 `question_sequence`.
- 지원자ID 글자로 경력 기본사항을 가리킨다(외래 키 없음).
- 페르소나 묶음을 미리 만들지 않는다(3번 파트 결정: 경력은 면접위원이 고른 질문을 고른 페르소나로 다시 만든다).

## 2. 신입과 같은 것

1. **사전 리포트는 공통 줄 + 면접 종류 줄**(`new-grad-generation.md` 6-1): 공통 줄은 한 줄 요약 · 이력, 면접 종류 줄은 그 에이전트의 질문 유형마다 요약 한 칸(지원자 정보와 첨부파일에 **적혀 있는 사실**만, 근거 항목과 함께). 본문 JSON 모양도 같다. 경력의 이력(`history`)은 학력 · 근무경력 · 연구경력 · 어학자격 · 면담지원활동.
2. **확인할 점은 해당하는 질문 유형마다 하나, 질문은 확인할 점 하나에 하나**(6-2): 순위 묶음을 1순위부터, 같은 순위 안에서는 AI가 고르고, "모자랄 때만"은 모자랄 때만. 예상 꼬리 질문은 생성 설정의 수만큼.
3. **질문 묶음은 사전 리포트 두 줄을 가리킨다**(`common_report_id` · `kind_report_id`). "사전 리포트를 다시 만들기 전에 만든 질문"은 계산한다.
4. **관리자 다시 만들기**(6-3의 2절): 지원자 팝업의 "사전 리포트 다시 만들기"(잠기지 않은 줄 모두), 면접 종류를 골라 "질문 다시 만들기"(질문만), 목록 줄 · 확인 필요 모두 다시 만들기(그 면접 종류 줄 + 질문, **공통 줄은 다시 만들지 않는다**), 고른 질문만.
5. **잠금 · 중복**: 면접 종류 줄과 질문은 그 면접일부터, 공통 줄은 가장 이른 면접일부터 다시 만들 수 없다. 만드는 중이면 409 `GENERATION_RUNNING` · `BRIEF_RUNNING`.
6. 칸: `prompt_version` 을 더하고, 확인할 점 · 질문의 질문 유형 우선순위 칸은 두지 않는다.

## 3. 경력만의 것 (12/05 그대로, 줄이 나뉜 것만 맞춤)

1. **만드는 때**: 저녁 자동 생성 · 예약은 없다. 불러오기와 추출을 따라 만든다.
   - **공통 줄**: 새 지원자를 받은 뒤 그 지원자의 첨부파일이 모두 끝난 상태(`OK` · `LOW` · `FAILED` · `DOWNLOAD_FAILED`)가 되면 만든다. 쓰지 못한 파일은 빼고 만들고 2번 표에 남긴다.
   - **면접 종류 줄 → 기본 묶음**: 면접 일정이 맞춰진(`MATCHED`) 면접 종류만, 공통 줄이 끝난 뒤 만든다. 일정이 나중에 맞춰지면 그때 만든다. 유형이 없는 지원자는 만들지 않는다.
2. **다시 추출한 뒤 자동으로 다시 만든다**(까닭 `ATTACHMENT_CHANGED`): 그 지원자의 공통 줄 + 면접 종류 줄 + 기본 묶음. 면접일이 지났거나 면접 방을 시작한 면접 종류, 맞는 에이전트가 없거나 사용 여부가 `N` 인 면접 종류, 이미 만드는 중인 것은 빼고. 그래서 "다시 만들 것"(`needs_regeneration`) 칸은 두지 않는다.
3. **만든 까닭**: `FIRST` · `ATTACHMENT_CHANGED` · `MANUAL`.
4. **면접위원 묶음**(`creator_kind` = `INTERVIEWER`):
   - 면접위원이 면접 전에 고른 질문 · 예상 꼬리 질문만 고른 페르소나(또는 페르소나 없이)로 다시 만든다. 늘 `SELECTED`, 바탕은 그 면접위원의 지금 묶음(없으면 지금 기본 묶음).
   - 새로 만든 질문은 바탕 질문과 같은 확인할 점을 가리킨다. 확인할 점은 새로 만들지 않는다.
   - 페르소나는 질문 줄마다(`persona_id`) 남는다. 옮겨 적은 줄은 바탕 줄의 페르소나를 옮긴다.
   - "처음 질문으로": 그 면접위원의 지금 묶음을 지난 줄로 바꿔 기본 묶음으로 돌아간다. 그 면접위원의 물었음 표시도 지운다(9번 파트).
   - 기본 묶음이 다시 만들어지면 면접위원 묶음은 그대로 두고, "기본 질문이 새로 만들어졌다"를 계산해 보인다.
   - 면접 방을 시작했거나 면접일이 지났으면 다시 만들 수 없다(409 `REGEN_LOCKED`).
5. 질문 묶음과 면접은 따로 잇지 않는다. 한 지원자의 한 면접 종류에는 맞춘 일정이 하나라 (지원자ID, 에이전트)로 찾는다.

## 4. 12/05와 다른 점

1. 사전 리포트에 `agent_id` 를 더해 공통 줄 · 면접 종류 줄로 나눴다. `prompt_version` 을 더했다.
2. 사전 리포트 × 첨부파일은 사전 리포트 줄마다 남긴다(면접 종류 줄도 첨부파일을 본다).
3. 확인할 점 표(`experienced_check_point`)를 새로 두었다.
4. 질문 묶음의 `pre_interview_report_id` 를 `common_report_id` · `kind_report_id` 둘로 바꾸고 `prompt_version` 을 더했다.
5. 질문에 `check_point_id` 를 더하고 `question_type_priority` 를 뺐다.
6. 질문 다시 만들기(목록 줄 · 확인 필요 모두)는 공통 줄을 다시 만들지 않는다.

## 5. 표 칸

끝 다섯 칸은 줄인다. 자동으로 만든 줄의 등록 · 수정아이디는 `SYSTEM`.

### 5.1 `experienced_pre_interview_report` — 사전 리포트

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `pre_interview_report_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `EPR` + YYYYMMDD + 번호 8자리 |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID |
| `agent_id` | VARCHAR2(20 CHAR) | Y |  | NULL = 공통 줄. 값 = 면접 종류 줄 → `agent.agent_id` |
| `generation_status` | VARCHAR2(20 CHAR) | N |  | `RUNNING` · `RETRY` · `SUCCEEDED` · `FAILED` |
| `attempt_count` | NUMBER(2) | N | `1` | 시도 횟수 |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때 |
| `next_attempt_at` | TIMESTAMP | Y |  | `RETRY` 일 때만 |
| `content` | CLOB | Y |  | 본문 JSON(신입 6-1 3절과 같은 모양). `IS JSON` |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패 까닭 |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | AI 모델 이름 |
| `prompt_version` | VARCHAR2(30 CHAR) | Y |  | 지시문 판 |
| `creation_cause` | VARCHAR2(30 CHAR) | N |  | `FIRST` · `ATTACHMENT_CHANGED` · `MANUAL` |
| `is_current` | VARCHAR2(1 CHAR) | N | `'N'` | 지금 쓰는 줄. `SUCCEEDED` 만 `Y` |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때 |

- 함수 유니크 인덱스: 지금 쓰는 줄은 (`applicant_number`, `NVL(agent_id, '-')`)마다 하나.
- 찾기용 인덱스: `applicant_number`, (`generation_status`, `next_attempt_at`), `agent_id`.

### 5.2 `experienced_pre_interview_report_attachment` — 사전 리포트 × 첨부파일 (12/05 그대로)

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `pre_interview_report_id` | VARCHAR2(20 CHAR) | N |  | 기본 키 → `experienced_pre_interview_report` |
| `attachment_id` | VARCHAR2(20 CHAR) | N |  | 기본 키 → `experienced_applicant_attachment` |
| `file_name` | VARCHAR2(255 CHAR) | N |  | 그때의 파일명 |
| `usage_status` | VARCHAR2(20 CHAR) | N |  | `USED` · `FAILED` · `LOW` · `DOWNLOAD_FAILED`(코드 그룹 `ATTACHMENT_USAGE`) |
| `used_extraction_round` | NUMBER(5) | Y |  | 쓴 추출 회차. 쓰지 못했으면 NULL |

### 5.3 `experienced_question_set` — 질문 묶음

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `EQS` + YYYYMMDD + 번호 8자리 |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID |
| `agent_id` | VARCHAR2(20 CHAR) | N |  | → `agent.agent_id` |
| `creator_kind` | VARCHAR2(20 CHAR) | N | `'DEFAULT'` | `DEFAULT`(기본) · `INTERVIEWER`(면접위원) |
| `interviewer_employee_number` | VARCHAR2(30 CHAR) | Y |  | 면접위원 묶음을 만든 면접위원의 사번. 기본 묶음은 NULL |
| `common_report_id` | VARCHAR2(20 CHAR) | Y |  | 쓴 사전 리포트 공통 줄 → `experienced_pre_interview_report` |
| `kind_report_id` | VARCHAR2(20 CHAR) | Y |  | 쓴 사전 리포트 면접 종류 줄 → `experienced_pre_interview_report` |
| `regeneration_scope` | VARCHAR2(20 CHAR) | N | `'ALL'` | `ALL` · `SELECTED` |
| `base_question_set_id` | VARCHAR2(20 CHAR) | Y |  | `SELECTED` 일 때 바탕 묶음 → 이 표 |
| `target_question_count` | NUMBER(2) | N |  | 목표 질문 수 1 ~ 10 |
| `generation_result` | VARCHAR2(20 CHAR) | N |  | `RUNNING` · `RETRY` · `OK` · `SHORT` · `FALLBACK` · `FAILED` |
| `attempt_count` | NUMBER(2) | N | `1` | 시도 횟수 |
| `last_attempted_at` | TIMESTAMP | N |  | 마지막으로 시도를 시작한 때 |
| `next_attempt_at` | TIMESTAMP | Y |  | `RETRY` 일 때만 |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패 까닭 |
| `ai_model_name` | VARCHAR2(100 CHAR) | Y |  | AI 모델 이름 |
| `prompt_version` | VARCHAR2(30 CHAR) | Y |  | 지시문 판 |
| `creation_cause` | VARCHAR2(30 CHAR) | N |  | `FIRST` · `ATTACHMENT_CHANGED` · `MANUAL` |
| `is_current` | VARCHAR2(1 CHAR) | N | `'N'` | 지금 쓰는 줄. `OK` · `SHORT` · `FALLBACK` 만 `Y` |
| `generated_at` | TIMESTAMP | Y |  | 다 만든 때 |

- `CHECK`: `DEFAULT` 면 사번 NULL, `INTERVIEWER` 면 사번이 있고 `regeneration_scope` = `SELECTED`. `ALL` 이면 바탕 묶음 NULL, `SELECTED` 면 값이 있다.
- 함수 유니크 인덱스: 지금 쓰는 묶음은 (`applicant_number`, `agent_id`, `NVL(interviewer_employee_number, '-')`)마다 하나.
- 찾기용 인덱스: (`applicant_number`, `agent_id`), `agent_id`, (`generation_result`, `next_attempt_at`), 외래 키 칸들.

### 5.4 `experienced_check_point` — 확인할 점 (새로)

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `check_point_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `ECP` + YYYYMMDD + 번호 8자리 |
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | 만든 기본 묶음(늘 `DEFAULT` · `ALL`) → `experienced_question_set` |
| `sequence_number` | NUMBER(3) | N |  | 묶음 안의 순서 |
| `question_type_id` | VARCHAR2(20 CHAR) | N |  | → `question_type.question_type_id` |
| `question_type_name` | VARCHAR2(100 CHAR) | N |  | 만든 때의 질문 유형 이름 |
| `title` | VARCHAR2(200 CHAR) | N |  | 제목 |
| `content` | VARCHAR2(1000 CHAR) | N |  | 무엇을 물어 확인할지 |

- 유니크: (`question_set_id`, `sequence_number`), (`question_set_id`, `question_type_id`).

### 5.5 `experienced_question` — 면접 질문

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `question_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `EQI` + YYYYMMDD + 번호 8자리 |
| `question_set_id` | VARCHAR2(20 CHAR) | N |  | → `experienced_question_set` |
| `parent_question_id` | VARCHAR2(20 CHAR) | Y |  | 예상 꼬리 질문이면 위 질문 → 이 표 |
| `check_point_id` | VARCHAR2(20 CHAR) | Y |  | 바탕 확인할 점 → `experienced_check_point`. 준비된 질문만(꼬리 질문은 위 질문을 거쳐 찾는다. 대체 질문은 NULL). 면접위원 묶음의 질문도 바탕 질문의 확인할 점을 가리킨다 |
| `question_type_id` | VARCHAR2(20 CHAR) | Y |  | → `question_type`. 꼬리 질문은 NULL |
| `question_type_name` | VARCHAR2(100 CHAR) | Y |  | 만든 때의 질문 유형 이름 |
| `persona_id` | VARCHAR2(20 CHAR) | Y |  | 이 줄을 만들 때 쓴 페르소나 → `persona`. NULL = 페르소나 없이 |
| `copied_from_question_id` | VARCHAR2(20 CHAR) | Y |  | 옮겨 적은 줄이면 바탕 줄 → 이 표 |
| `generated_question_set_id` | VARCHAR2(20 CHAR) | N |  | 이 줄을 AI가 실제로 만든 묶음 → `experienced_question_set` |
| `sequence_number` | NUMBER(3) | N |  | 순서 |
| `question_text` | VARCHAR2(1000 CHAR) | N |  | 질문 글 |
| `referenced_information` | VARCHAR2(500 CHAR) | Y |  | 참고한 지원자 정보 · 첨부파일 이름들 |
| `is_fallback` | VARCHAR2(1 CHAR) | N | `'N'` | 대체 질문인가 |

- `CHECK`: 옮겨 적지 않은 줄은 `generated_question_set_id` = `question_set_id`.
- 함수 유니크 인덱스: (`question_set_id`, `NVL(parent_question_id, '-')`, `sequence_number`).
- 찾기용 인덱스: `check_point_id`, `parent_question_id`, `copied_from_question_id`, `question_type_id`, `persona_id`(페르소나를 지울 때 쓰는지), `generated_question_set_id`.

## 6. 목업과 다른 곳 (목업에는 아직 넣지 않았다)

- 경력 지원자 팝업 · 면접위원 경력 면접 준비의 사전 리포트 카드: 공통 + 그 면접 종류의 질문 유형별 요약으로.
- 경력 질문에 확인할 점을 붙여 보인다(신입 지원자 상세처럼 확인할 점 아래 질문).
- 목록 줄의 다시 만들기가 공통 사전 리포트를 다시 만들지 않게.

## 7. 임의로 정한 것

- 확인할 점의 머리글자 `ECP`.
- 면접위원 묶음의 질문도 바탕 질문의 확인할 점을 가리키게 한 것.

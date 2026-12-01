# DSInterview 엔티티와 관계 정의 (ERD)

> 작성: 2026-12-01
>
> DB 설계를 아래 순서로 한다(2026-12-01 사용자 지시 "모든 테이블명만 만들고 → 연관도를 그리고 정리한 다음 → 상세 설계").
>
> 1. 표 이름 전체 — 끝(2026-12-01)
> 2. **엔티티와 관계 정의(ERD)** — 이 문서
> 3. 정리 — 이 문서의 4절 "정할 것"을 정하고 겹치거나 빠진 표를 고친다
> 4. 상세 설계 — 표마다 칸 · 형식 · 제약을 `docs/20261201/db-design.md` 에 적는다
>
> 읽는 법
>
> - **엔티티** = 표 하나. "한 줄"은 그 표의 한 줄이 무엇인지(단위)다.
> - **✔** = 상세 설계까지 끝난 표(`docs/20261201/db-design.md` 3절). **(정할 것)** = 둘지 말지부터 정해야 하는 표.
> - **관계**: `1 : N` = 앞의 한 줄에 뒤의 여러 줄. `1 : 0..1` = 뒤가 없거나 하나. 
> - **잇는 칸**: 뒤 표에 두는 칸이다. 실선(외래 키)은 우리 표의 번호 `…_id` 로 잇는다. 점선은 외래 키 없이 글자로 잇는 곳이다(접수번호 · 지원자ID · 사번 · 조 코드).
> - 모든 표의 등록자 `created_by` 는 사내 유저 표의 사번을 가리킨다(점선). 그림마다 반복해서 그리지 않는다.
> - 표 이름은 2026-12-01에 정한 규칙대로 약어 없이, `IV_` 접두 없이 쓴다.

## 1. 엔티티 정의

### 1.1 사람과 권한

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| (사내 유저 표) | 이미 있는 표. 설계하지 않는다 | 사원 한 명 |
| (사내 부서 표) | 이미 있는 표. 설계하지 않는다 | 부서 하나 |
| `permission` ✔ | 권한 종류 | 권한 하나(관리자 · 면접위원) |
| `permission_assignment` ✔ | 권한을 개인이나 부서에 연결 | 한 사람(또는 한 부서)이 한 권한을 한 곳에서 받은 것 |

### 1.2 에이전트 설정

2026-12-01 사용자가 정한 7표(번호는 사용자가 말한 순서). 대상 조건(PoC `IV_QTYPE_CONDITION`)은 개발에서 뺀다(2026-12-01 사용자 결정). 그래서 대상 조건 표와 질문 유형의 조건 방식(AND/OR) 칸을 두지 않는다.

| # | 엔티티 | 뜻 | 한 줄 | 연결 |
|---|---|---|---|---|
| 1 | `applicant_type` | 유형 | 유형 하나(신입: 공채 · 인턴 · 장학생, 경력: 신입박사 · 기업경력 · 기업경력+박사 · 기업경력+석사). 구분(신입 · 경력)을 칸으로 가진다 | - |
| 2 | `interview_kind` | 면접 종류 = 에이전트 | 유형 아래 면접 종류 하나(= 에이전트 하나) | 유형 |
| 3 | `question_generation_setting` | 질문 준비 | 면접 종류마다 한 줄(최대 질문 수 · 질문마다 예상 꼬리 질문 수 · 기본 페르소나 · 공통 금지 질문 등 질문 생성에 필요한 값) | 면접 종류 |
| 4 | `question_type` | 질문 유형 | 질문 유형 하나 | 질문 준비 |
| 5 | `follow_up_setting` | 꼬리 질문 추천 | 면접 종류마다 한 줄 | 면접 종류 |
| 6 | `report_setting` | 리포트 작성 | 면접 종류마다 한 줄(넣을 내용 · 지침) | 면접 종류 |
| 7 | `report_item` | 리포트 항목 | 리포트 항목 하나 | 리포트 작성 |

페르소나(`persona`)와 질문 은행(`question_bank`)은 에이전트 메뉴 밖(페르소나 메뉴, 시스템 관리 > 질문 은행)이라 1.10으로 옮겼다.

### 1.3 신입 원본 ✔

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `new_grad_applicant_upload` ✔ | 신입 지원자 파일을 올린 기록 | 파일 하나를 올린 것 |
| `new_grad_applicant` ✔ | 신입 기본사항 | 신입 지원자 한 명 |
| `new_grad_applicant_education` ✔ | 학력사항 | 학력 하나 |
| `new_grad_applicant_course` ✔ | 입력과목(수강과목) | 과목 하나 |
| `new_grad_applicant_certificate` ✔ | 어학및자격사항 | 어학 · 자격 하나 |
| `new_grad_applicant_award` ✔ | 수상경력 | 수상 하나 |
| `new_grad_applicant_activity` ✔ | 대내외활동 | 활동 하나 |
| `new_grad_applicant_career` ✔ | 경력사항 | 경력 하나 |
| `new_grad_applicant_essay` ✔ | 에세이 | 지원자 한 명의 에세이 |

### 1.4 경력 원본

받은 경력 지원자 DB 구조(`docs/schema-experienced-applicant.sql`, `exp_` 7표)를 바탕으로 한다.

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `experienced_applicant_import` | 채용 시스템에서 가져온 기록 | 가져오기 한 번 |
| `experienced_applicant` | 경력 기본사항 | 경력 지원자 한 명 |
| `experienced_applicant_education` | 학력 | 학력 하나 |
| `experienced_applicant_work_career` | 기업 경력 | 기업 경력 하나 |
| `experienced_applicant_research_career` | 연구 경력 | 연구 경력 하나 |
| `experienced_applicant_language_certificate` | 어학 · 자격 | 어학 · 자격 하나 |
| `experienced_applicant_activity` | 활동 | 활동 하나 |
| `experienced_applicant_attachment` | 첨부파일 | 첨부파일 하나(원본 위치 · 형식 · 크기를 더한다) |
| `experienced_attachment_extraction` | 추출 기록 | 첨부파일 하나를 한 번 추출한 것(다시 추출하면 한 줄 더) |

### 1.5 공통 지원자

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `applicant` | 면접부터 신입 · 경력을 한 번호로 가리키는 표 | 지원자 한 명(구분 · 유형 · 원본 키) |

### 1.6 면접 일정

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `new_grad_schedule_upload` | 신입 일정을 올린 기록 | 일정 한 버전(올리거나 조를 고칠 때마다 한 줄) |
| `new_grad_interviewer_group` | 평가위원조 | 조 하나(조 코드 · 면접일) |
| `new_grad_applicant_schedule` | 신입 지원자 일정 | 지원자 한 명의 조 · 순번 · 오전/오후 |
| `new_grad_interviewer_schedule` | 신입 면접위원 일정 | 면접위원 한 명이 한 조에 든 것 |
| `experienced_interview_schedule` | 경력 면접 일정 | 채용 시스템이 준 면접 한 건(면접ID · 면접 종류 코드 · 날짜 · 장소 · 면접위원) |
| `interview` | 면접 한 건(신입 · 경력 공통) | 지원자 한 명의 면접 종류 하나 |
| `interview_interviewer` | 면접에 들어가는 면접위원(공통) | 면접 한 건에 면접위원 한 명 |

### 1.7 사전 리포트 · 질문

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `pre_interview_report` | 사전 리포트 | 지원자 한 명의 사전 리포트 한 회차 |
| `question_generation_run` | 질문 만들기 기록 | 면접 한 건의 질문을 한 번 만든 것(결과 · 회차 · 그때의 설정) |
| `interview_question` | 만든 질문 | 질문 하나. 예상 꼬리 질문도 같은 표에 두고 어느 질문의 꼬리인지 가리킨다 |
| `question_regeneration_plan` | 모두 다시 만들기 예약 | 예약 하나 |
| `interviewer_question_set` | 면접위원이 다시 만든 질문 묶음 | 면접위원 한 명이 면접 한 건의 질문을 한 번 다시 만든 것(페르소나 · 이유 · 메모) |
| `interviewer_question` | 그 묶음에 든 질문 | 질문 하나 |

### 1.8 면접 방(경력)

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `interview_session` | 면접 방. 장소(호실)와 헷갈리지 않게 "session"이라고 부른다 | 면접 한 건의 방 하나(시작 · 종료 · 메인 면접위원) |
| `interview_session_event` | 방 기록 | 방에서 일어난 일 하나(시작 · 종료 · 들어옴 등) |
| `interview_utterance` | 받아 적은 말 | 말 한 토막 |
| `follow_up_recommendation` | 실시간 꼬리 질문 추천 | 추천 하나(면접위원 모두가 함께 본다) |
| `follow_up_adoption` | 면접위원별 채택 | 면접위원 한 명이 추천 하나를 채택한 것 |
| `question_asked_mark` | 면접위원별 물었음 표시 | 면접위원 한 명이 질문 하나에 "물었음"을 표시한 것 |
| `interviewer_memo` | 내 메모 | 면접위원 한 명의 면접 한 건 메모 |

### 1.9 면접 뒤

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `interview_report` | AI 리포트 | 면접 한 건의 리포트 |
| `interview_report_section` | 리포트 항목마다의 내용 | 리포트 항목 하나의 좋은 점 · 아쉬운 점 · 인용 · 확인 못 한 것 |
| `ai_job` | AI 작업 | 작업 하나(종류 · 상태 · 시도 횟수 · 다음 시도 · 만들지 않는 까닭) |
| `mail_delivery` | 메일 보내기 | 면접위원 한 명에게 보내는 메일 하나 |

### 1.10 공통 · 다른 메뉴

| 엔티티 | 뜻 | 한 줄 |
|---|---|---|
| `persona` | 페르소나(페르소나 메뉴) | 페르소나 하나. 모든 에이전트가 같이 쓴다 |
| `question_bank` | 질문 은행(시스템 관리 > 질문 은행) | 질문 하나. 면접 종류를 가리킨다 |
| `system_setting` | 시스템 설정 | 설정 하나(저녁 자동 생성 시간대 · 동시에 도는 수 등) |

### 1.11 정할 것

| 엔티티 | 뜻 | 정할 것 |
|---|---|---|
| `recruitment_season` | 채용 시즌 | 시즌을 나눌지. 나누면 원본 · 일정 · 공통 지원자가 시즌을 가리킨다 |
| `new_grad_room_assignment` | 신입 방 배치(D2) | 저장할지. 지원자↔방, 방↔면접위원을 따로 둘지 |
| `interview_consent` | 동의 기록(D11) | 무엇에 대한 동의를 누가 언제 남기는지 |
| `data_deletion_log` | 보관 기간이 지나 지운 기록 | 보관 기간과 자동 삭제를 할지 |

사업부 단위 권한(D10)은 표를 따로 두지 않고 `permission_assignment` 에 칸을 더할지로 정한다.

### 1.12 PoC에서 가져오지 않는 표

| PoC 표 | 까닭 |
|---|---|
| `IV_EVAL_CRITERION` · `IV_EVALUATION` · `IV_AI_EVALUATION` | 회의에서 평가 기능을 뺐다(D6) |
| `IV_QTYPE_CONDITION` | 대상 조건. 개발에서 뺀다(2026-12-01 사용자 결정) |
| `IV_UPLOAD_BATCH` · `IV_UPLOAD_ERROR` | 예전 엑셀 올리기. 쓰지 않는다 |
| `IV_QUESTION_FEEDBACK` · `IV_JOB_POSTING` | PoC에서도 쓰지 않는다 |
| `IV_NG_FILE` · `IV_EX_TABLE` | 파일을 통째로 JSON 한 칸에 담는다. 1.3 · 1.4의 줄 단위 표로 바꿨다 |
| `IV_RECRUITMENT` | 구분마다 고정 채용 하나. 채용 시즌(정할 것)으로 다시 정한다 |

## 2. 관계 정의

앞 표 한 줄에 뒤 표 몇 줄이 붙는지, 뒤 표의 어느 칸으로 잇는지 적는다. **(임시)** 는 권장안으로 넣은 것이다.

### 2.1 사람과 권한

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `permission` | `permission_assignment` | 1 : N | `permission_id` | ✔ |
| 사내 유저 | `permission_assignment` | 1 : N | `employee_number`(점선) | 개인에게 준 권한 ✔ |
| 사내 부서 | `permission_assignment` | 1 : N | `department_code`(점선) | 부서에 준 권한 ✔ |
| `new_grad_interviewer_schedule` · `interview_interviewer` | `permission_assignment` | 만들어 냄 | 없음 | 일정이 들어오면 면접위원 권한(받은 곳 신입 일정 · 경력 일정)을 만든다. 외래 키는 없다 ✔ |

### 2.2 에이전트 설정

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `applicant_type` | `interview_kind` | 1 : N | `applicant_type_id` | 유형 아래 면접 종류(처음에는 인성 · 직무) |
| `interview_kind` | `question_generation_setting` | 1 : 1 | `interview_kind_id` | 질문 준비 |
| `question_generation_setting` | `question_type` | 1 : N | `question_generation_setting_id` | 2026-12-01 사용자 결정(질문 유형은 질문 준비에 연결). PoC는 면접 종류에 바로 연결 |
| `interview_kind` | `follow_up_setting` | 1 : 1 | `interview_kind_id` | 꼬리 질문 추천 |
| `interview_kind` | `report_setting` | 1 : 1 | `interview_kind_id` | 리포트 작성 |
| `report_setting` | `report_item` | 1 : N | `report_setting_id` | 2026-12-01 사용자 결정(리포트 항목은 리포트 작성에 연결). PoC와 같다 |
| `persona` | `question_generation_setting` | 1 : N | `default_persona_id` | 기본 페르소나(페르소나는 1.10) |
| `interview_kind` | `question_bank` | 1 : N | `interview_kind_id` | 질문 은행(1.10). PoC의 글자 코드는 빼고 번호 하나로 |

### 2.3 신입 원본 ✔

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `new_grad_applicant_upload` | 원본 8표 각각 | 1 : N | `upload_id` | 줄마다 어느 파일에서 왔는지 |
| `new_grad_applicant` | 학력 · 과목 · 어학자격 · 수상 · 활동 · 경력 | 1 : N | `applicant_number`(점선) | |
| `new_grad_applicant` | `new_grad_applicant_essay` | 1 : 0..1 | `applicant_number`(점선) | |

### 2.4 경력 원본

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `experienced_applicant_import` | 원본 7표 · `experienced_interview_schedule` 각각 | 1 : N | `import_id` | 신입의 `upload_id` 와 같은 구실 (임시) |
| `experienced_applicant` | 학력 · 기업 경력 · 연구 경력 · 어학자격 · 활동 · 첨부파일 | 1 : N | `applicant_identifier`(점선, 받은 구조의 지원자ID) | |
| `experienced_applicant_attachment` | `experienced_attachment_extraction` | 1 : N | `attachment_id` | 추출할 때마다 한 줄. 지난 결과도 남긴다 (임시) |

### 2.5 공통 지원자

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `applicant_type` | `applicant` | 1 : N | `applicant_type_id` | PoC처럼 열거형을 따로 두지 않는다(`CAREER_PHD` 빠짐 문제가 없어진다) |
| `new_grad_applicant` | `applicant` | 1 : 1 | 구분 + 원본 키(점선, 접수번호) | 원본이 들어올 때 함께 만든다 (임시) |
| `experienced_applicant` | `applicant` | 1 : 1 | 구분 + 원본 키(점선, 지원자ID) | 같음 |

### 2.6 면접 일정

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `new_grad_schedule_upload` | 조 · 지원자 일정 · 면접위원 일정 각각 | 1 : N | `upload_id` | 버전마다 한 벌 |
| `new_grad_interviewer_group` | `new_grad_applicant_schedule` | 1 : N | 조 코드(점선) | |
| `new_grad_interviewer_group` | `new_grad_interviewer_schedule` | 1 : N | 조 코드(점선) | |
| `new_grad_applicant` | `new_grad_applicant_schedule` | 1 : 0..1 | `applicant_number`(점선) | 한 버전 안에서 |
| `experienced_applicant` | `experienced_interview_schedule` | 1 : N | 지원자ID(점선) | |
| `applicant` | `interview` | 1 : N | `applicant_id` | |
| `interview_kind` | `interview` | 1 : N | `interview_kind_id` | PoC의 `JOB` · `PERSONALITY` 글자 대신 번호. 관리자가 더한 면접 종류도 면접이 된다 |
| 일정 원본(신입 지원자 일정 · 경력 면접 일정) | `interview` | 만들어 냄 | 없음(경력은 면접ID를 글자로 남김) | 신입은 지원자 일정 한 줄 × 그 유형의 면접 종류 수만큼 면접을 만든다. 일정을 다시 올려도 면접 줄은 남게 외래 키를 걸지 않는다 (임시) |
| `interview` | `interview_interviewer` | 1 : N | `interview_id` | 신입은 조의 면접위원, 경력은 일정의 면접위원 목록에서 만든다 |
| 사내 유저 | `interview_interviewer` | 1 : N | `employee_number`(점선) | |

### 2.7 사전 리포트 · 질문

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `applicant` | `pre_interview_report` | 1 : N | `applicant_id` | 목업처럼 지원자 단위. 다시 만들면 한 줄 더 (임시) |
| `interview` | `question_generation_run` | 1 : N | `interview_id` | 만들 때마다 한 줄. 신입 · 경력 두 벌을 하나로 합친다 |
| `pre_interview_report` | `question_generation_run` | 1 : N | `pre_interview_report_id` | 그때 쓴 사전 리포트 |
| `persona` | `question_generation_run` | 1 : N | `persona_id` | 그때 쓴 페르소나 |
| `question_generation_run` | `interview_question` | 1 : N | `question_generation_run_id` | |
| `question_type` | `interview_question` | 1 : N | `question_type_id` | PoC는 이름 글자. 대체 질문이면 NULL일 수 있다 |
| `interview_question` | `interview_question` | 1 : N | `parent_question_id` | 예상 꼬리 질문이 어느 질문에 붙는지 |
| `interview_kind` | `question_regeneration_plan` | 1 : N | `interview_kind_id` | 다시 만들 범위 (임시) |
| `interview` | `interviewer_question_set` | 1 : N | `interview_id` | 면접위원(사번, 점선)마다 따로 |
| `persona` | `interviewer_question_set` | 1 : N | `persona_id` | |
| `interviewer_question_set` | `interviewer_question` | 1 : N | `interviewer_question_set_id` | PoC는 JSON 한 칸. 줄로 바꾼다 |

### 2.8 면접 방(경력)

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `interview` | `interview_session` | 1 : 0..1 | `interview_id` | 경력만. 신입 조 면접은 방이 없다(D5) |
| `interview_session` | `interview_session_event` | 1 : N | `interview_session_id` | |
| `interview_session` | `interview_utterance` | 1 : N | `interview_session_id` | |
| `interview_question` | `interview_utterance` | 1 : N | `matched_question_id` | 이 말이 어느 질문에 대한 것인지(없으면 NULL) |
| `interview_session` | `follow_up_recommendation` | 1 : N | `interview_session_id` | |
| `interview_question` | `follow_up_recommendation` | 1 : N | `question_id` | 어느 질문에 이어 묻는지 |
| `follow_up_recommendation` | `follow_up_adoption` | 1 : N | `follow_up_recommendation_id` | 면접위원(사번)마다 |
| `interview_question` | `question_asked_mark` | 1 : N | `interview_question_id` | 면접위원(사번)마다. PoC는 질문마다 하나라 2026-11-27 결정과 어긋난다 |
| `interviewer_question` | `question_asked_mark` | 1 : N | `interviewer_question_id` | 면접위원이 다시 만든 질문에도 표시한다면 (정할 것) |
| `interview` | `interviewer_memo` | 1 : N | `interview_id` | 면접위원(사번)마다 하나 |
| `interview_session` | `interview_consent` | 1 : N | `interview_session_id` | (정할 것) |

### 2.9 면접 뒤

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| `interview` | `interview_report` | 1 : 0..1 | `interview_id` | |
| `interview_report` | `interview_report_section` | 1 : N | `interview_report_id` | |
| `report_item` | `interview_report_section` | 1 : N | `report_item_id` | PoC는 정해진 JSON 모양. 에이전트의 리포트 항목대로 나눈다 |
| `interview_report` | `mail_delivery` | 1 : N | `interview_report_id` | 받는 면접위원(사번)마다 |
| 여러 표 | `ai_job` | 1 : N | 작업 종류 + 대상 번호(점선) | 사전 리포트 · 질문 · 추출 · 리포트 작업이 한 표에 들어가므로 외래 키를 걸지 않는다 (임시) |

### 2.10 공통 · 정할 것

| 앞 | 뒤 | 관계 | 잇는 칸 | 설명 |
|---|---|---|---|---|
| - | `system_setting` | - | - | 잇는 표 없음 |
| `recruitment_season` | `applicant` · 올린 기록 · 가져온 기록 · 일정 올린 기록 | 1 : N | `recruitment_season_id` | 시즌을 나누기로 하면 (정할 것) |
| `new_grad_interviewer_group` | `new_grad_room_assignment` | 1 : N | 조 코드 | (정할 것) |
| - | `data_deletion_log` | - | - | 잇는 표 없음 (정할 것) |

## 3. ERD 그림

그림에는 표 이름과 잇는 칸만 보인다. 칸 전체는 상세 설계(`docs/20261201/db-design.md`)에서 정한다. 실선 = 외래 키, 점선 = 글자로 잇는 곳.

### 3.1 전체 흐름

```mermaid
flowchart LR
    people["① 사람과 권한<br/>permission · permission_assignment"]
    agent["② 에이전트 설정<br/>applicant_type · interview_kind · 질문 유형 · 리포트 항목 · persona"]
    newRaw["③ 신입 원본<br/>엑셀 8개"]
    expRaw["④ 경력 원본<br/>채용 시스템 7표 · 첨부파일 · 추출"]
    common["⑤ 공통 지원자<br/>applicant"]
    schedule["⑥ 면접 일정<br/>신입 조 · 경력 일정 → interview"]
    question["⑦ 사전 리포트 · 질문"]
    session["⑧ 면접 방(경력)"]
    after["⑨ 면접 뒤<br/>리포트 · AI 작업 · 메일"]

    newRaw --> common
    expRaw --> common
    common --> schedule
    agent --> schedule
    schedule -. "면접위원 권한을 만듦" .-> people
    schedule --> question
    agent --> question
    question --> session
    session --> after
    agent --> after
```

### 3.2 에이전트 설정

```mermaid
erDiagram
    applicant_type ||--o{ interview_kind : "applicant_type_id"
    interview_kind ||--|| question_generation_setting : "interview_kind_id"
    question_generation_setting ||--o{ question_type : "question_generation_setting_id"
    interview_kind ||--|| follow_up_setting : "interview_kind_id"
    interview_kind ||--|| report_setting : "interview_kind_id"
    report_setting ||--o{ report_item : "report_setting_id"
    persona |o--o{ question_generation_setting : "default_persona_id"
    interview_kind ||--o{ question_bank : "interview_kind_id"
```

### 3.3 신입 원본

`docs/20261201/db-design.md` 1.2의 그림과 같다(✔).

### 3.4 경력 원본

```mermaid
erDiagram
    experienced_applicant_import ||--o{ experienced_applicant : "import_id"
    experienced_applicant_import ||--o{ experienced_applicant_education : "import_id"
    experienced_applicant_import ||--o{ experienced_applicant_work_career : "import_id"
    experienced_applicant_import ||--o{ experienced_applicant_research_career : "import_id"
    experienced_applicant_import ||--o{ experienced_applicant_language_certificate : "import_id"
    experienced_applicant_import ||--o{ experienced_applicant_activity : "import_id"
    experienced_applicant_import ||--o{ experienced_applicant_attachment : "import_id"
    experienced_applicant_import ||--o{ experienced_interview_schedule : "import_id"
    experienced_applicant ||..o{ experienced_applicant_education : "applicant_identifier"
    experienced_applicant ||..o{ experienced_applicant_work_career : "applicant_identifier"
    experienced_applicant ||..o{ experienced_applicant_research_career : "applicant_identifier"
    experienced_applicant ||..o{ experienced_applicant_language_certificate : "applicant_identifier"
    experienced_applicant ||..o{ experienced_applicant_activity : "applicant_identifier"
    experienced_applicant ||..o{ experienced_applicant_attachment : "applicant_identifier"
    experienced_applicant ||..o{ experienced_interview_schedule : "applicant_identifier"
    experienced_applicant_attachment ||--o{ experienced_attachment_extraction : "attachment_id"
```

### 3.5 공통 지원자와 면접 일정

```mermaid
erDiagram
    applicant_type ||--o{ applicant : "applicant_type_id"
    new_grad_applicant ||..|| applicant : "원본 키(접수번호)"
    experienced_applicant ||..|| applicant : "원본 키(지원자ID)"
    new_grad_schedule_upload ||--o{ new_grad_interviewer_group : "upload_id"
    new_grad_schedule_upload ||--o{ new_grad_applicant_schedule : "upload_id"
    new_grad_schedule_upload ||--o{ new_grad_interviewer_schedule : "upload_id"
    new_grad_interviewer_group ||..o{ new_grad_applicant_schedule : "조 코드"
    new_grad_interviewer_group ||..o{ new_grad_interviewer_schedule : "조 코드"
    new_grad_applicant ||..o| new_grad_applicant_schedule : "applicant_number"
    experienced_applicant ||..o{ experienced_interview_schedule : "지원자ID"
    applicant ||--o{ interview : "applicant_id"
    interview_kind ||--o{ interview : "interview_kind_id"
    new_grad_applicant_schedule ||..o{ interview : "만들어 냄"
    experienced_interview_schedule ||..o| interview : "만들어 냄(면접ID)"
    interview ||--o{ interview_interviewer : "interview_id"
```

`interview_interviewer` 는 면접위원을 사번(점선)으로 가리킨다. 사내 유저 표는 그림이 겹쳐 보여 빼고 2.6에만 적었다.

### 3.6 사전 리포트 · 질문

```mermaid
erDiagram
    applicant ||--o{ pre_interview_report : "applicant_id"
    interview ||--o{ question_generation_run : "interview_id"
    pre_interview_report |o--o{ question_generation_run : "pre_interview_report_id"
    persona |o--o{ question_generation_run : "persona_id"
    question_generation_run ||--o{ interview_question : "question_generation_run_id"
    question_type |o--o{ interview_question : "question_type_id"
    interview_question |o--o{ interview_question : "parent_question_id"
    interview_kind ||--o{ question_regeneration_plan : "interview_kind_id"
    interview ||--o{ interviewer_question_set : "interview_id"
    persona |o--o{ interviewer_question_set : "persona_id"
    interviewer_question_set ||--o{ interviewer_question : "interviewer_question_set_id"
```

### 3.7 면접 방(경력)

```mermaid
erDiagram
    interview ||--o| interview_session : "interview_id"
    interview_session ||--o{ interview_session_event : "interview_session_id"
    interview_session ||--o{ interview_utterance : "interview_session_id"
    interview_question |o--o{ interview_utterance : "matched_question_id"
    interview_session ||--o{ follow_up_recommendation : "interview_session_id"
    interview_question |o--o{ follow_up_recommendation : "question_id"
    follow_up_recommendation ||--o{ follow_up_adoption : "follow_up_recommendation_id"
    interview_question |o--o{ question_asked_mark : "interview_question_id"
    interviewer_question |o--o{ question_asked_mark : "interviewer_question_id"
    interview ||--o{ interviewer_memo : "interview_id"
    interview_session ||--o{ interview_consent : "interview_session_id"
```

### 3.8 면접 뒤

```mermaid
erDiagram
    interview ||--o| interview_report : "interview_id"
    interview_report ||--o{ interview_report_section : "interview_report_id"
    report_item ||--o{ interview_report_section : "report_item_id"
    interview_report ||--o{ mail_delivery : "interview_report_id"
    interview ||..o{ ai_job : "대상 번호"
```

## 4. 정할 것 (3단계 "정리"에서 정한다)

관계 모양이 달라지는 것만 적었다. 정한 것은 2절 · 3절을 고치고 여기서 지운다.

| # | 정할 것 | 권장안 | 바뀌는 곳 |
|---|---|---|---|
| 1 | 채용 시즌을 나눌지 | 나누지 않는다(지금 목업 · 받은 구조 모두 한 묶음) | 나누면 `recruitment_season` 을 두고 원본 · 일정 · 공통 지원자가 가리킨다 |
| 2 | 공통 지원자 줄을 언제 만드나 | 원본이 들어올 때 함께 만든다 | 면접이 잡힐 때 만들면 일정이 없는 지원자는 사전 리포트를 못 만든다 |
| 3 | 사전 리포트는 지원자 단위인가, 지난 것을 남기나 | 지원자 단위, 다시 만들면 한 줄 더(지난 것 남김) | 면접 단위로 하면 `interview` 를 가리킨다 |
| 4 | 신입 조 면접의 "물었음"을 저장하나(D5) | 현업 답을 기다린다. 저장하면 `question_asked_mark` 를 신입도 쓴다 | 신입은 방이 없으므로 면접(`interview`)을 기준으로 남긴다 |
| 5 | 면접위원이 다시 만든 질문에도 "물었음"을 표시하나 | 표시한다(그 질문으로 면접을 보므로) | `question_asked_mark` 가 두 질문 표 가운데 하나를 가리킨다 |
| 6 | 신입 방 배치(D2)를 저장하나 | 회의 결정을 따른다(아직 비교용 화면만 있음) | `new_grad_room_assignment` |
| 7 | 동의 기록(D11) | 현업 답(Q6)을 기다린다 | `interview_consent` |
| 8 | 보관 기간과 자동 삭제 | 회의 2.1을 따른다 | `data_deletion_log` |
| 9 | 사내 유저 · 부서 표의 이름 · 키 칸 | 받아서 고친다 | 사번 · 부서 코드로 잇는 모든 점선 |
| 10 | AI 작업이 대상을 어떻게 가리키나 | 작업 종류 + 대상 번호, 외래 키 없음 | 작업 종류마다 칸을 따로 두면 외래 키를 걸 수 있다 |

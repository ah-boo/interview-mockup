# 4. 신입 지원자

> 2026-12-14 사용자 결정 "제안대로 하자". 기준은 목업 신입 화면(`features/newgrad/`, 12/14 "시즌 하나에 유형 하나")과 `mocks/server.js` 의 `/new-grad/seasons` 경로다.
> 표와 칸은 12/04 설계(`idea-db-20261212` 브랜치 `docs/20261204/new-grad-db.md`, 사용자가 준 채용 파일 업로드 항목 목록 `docs/20261204/upload-items.md` 로 정한 것)를 이어 쓰고, 아래 "12/04와 다른 점"만 바꿨다. 목업의 견본 데이터는 그보다 앞서 받은 옛 구조(`docs/schema-newgrad-applicant.sql`)라 칸의 기준으로 삼지 않는다.
> 모든 표는 공통 규칙(`common-rules.md`)을 따른다. 4.1 · 4.2 칸 표에서는 끝 다섯 칸을 줄인다(4.3 ~ 4.10은 12/04 글 그대로라 적혀 있다).

## 1. 구성

| # | 표 | 화면 이름 | 원본 파일 | 한 지원자의 줄 | 기본 키 |
|---|---|---|---|---|---|
| 1 | `new_grad_recruitment` | 채용 시즌 | - | (시즌마다 1줄) | `recruitment_id`(`NGR`) |
| 2 | `new_grad_applicant` | 신입 지원자 | 기본사항 | 1 | (`recruitment_id`, `applicant_number`) |
| 3 | `new_grad_applicant_basic` | 기본사항 | 기본사항 | 1 | (`recruitment_id`, `applicant_number`) |
| 4 | `new_grad_applicant_education` | 학력사항 | 학력사항 | 여러 줄 | + `sequence_number` |
| 5 | `new_grad_applicant_course` | 입력과목 | 입력과목 | 여러 줄 | + `sequence_number` |
| 6 | `new_grad_applicant_certificate` | 어학및자격사항 | 어학및자격사항 | 여러 줄 | + `sequence_number` |
| 7 | `new_grad_applicant_award` | 수상경력 | 수상경력 | 여러 줄 | + `sequence_number` |
| 8 | `new_grad_applicant_activity` | 대내외활동 | 대내외활동 | 여러 줄 | + `sequence_number` |
| 9 | `new_grad_applicant_career` | 경력사항 | 경력사항 | 여러 줄 | + `sequence_number` |
| 10 | `new_grad_applicant_essay` | 에세이 | 에세이 | 1 | (`recruitment_id`, `applicant_number`) |

- 2 ~ 10번 표는 모두 `recruitment_id` 로 채용 시즌을 가리킨다(외래 키). 3 ~ 10번 표에서 2번 표로는 외래 키를 걸지 않고 (시즌, 접수번호) 글자로 잇는다. 기본사항에 없는 접수번호의 줄도 받아 두고 "기본사항에 없는 접수번호 N명"으로 알리기 위해서다.
- 같은 접수번호가 다른 시즌에 다시 나올 수 있어 시즌을 키에 함께 둔다.
- 지원자 파일을 올린 기록 표는 두지 않는다. 화면의 "누가 언제 올렸나"는 그 시즌 · 그 정보의 표에서 등록일이 가장 늦은 줄로 보인다. 줄이 없으면 "올리지 않음". 파일 이름 · 읽은 줄 수 · 그대로 둔 지원자 수는 올린 그 자리의 답으로만 알린다.

## 2. 12/04와 다른 점

1. **채용 시즌에 유형 칸(`applicant_type`)을 더했다.** 시즌을 만들 때 꼭 고르고(신입 유형 하나: `OPEN` · `INTERN` · `SCHOLARSHIP`), 만든 뒤에는 바꾸지 않는다. 없거나 신입 유형이 아니면 400 `SEASON_TYPE_INVALID`.
2. **신입 지원자 표에서 유형 칸을 뺐다.** 지원자의 유형은 시즌의 유형이다.
3. **기본사항의 값으로 유형을 판정하는 규칙을 없앴다.** 판정 규칙 코드 그룹(`NEW_GRAD_APPLICANT_TYPE_RULE`)과 오류 `APPLICANT_TYPE_INVALID` · `APPLICANT_TYPE_RULE_EMPTY` 도 없앤다. 파일에 든 유형 값은 보지 않는다.
4. **"기본사항을 먼저 올린다"는 규칙을 없앴다**(오류 `APPLICANT_BASIC_FIRST` 도). 어느 파일이든 먼저 올릴 수 있다.
5. **다시 올리면 그 시즌의 그 정보 전체를 바꾼다.** "파일에 든 유형의 줄만 바꾸기"는 없앴다.
6. 채용 시즌의 "확인 필요 모두 다시 만들기" 예약 칸 셋(`regeneration_scheduled_at` · `regeneration_requested_at` · `regeneration_requested_by`)은 이 문서에서 뺐다. 12/14 목업은 면접 종류 하나만 골라 예약할 수도 있어, 6번 파트에서 함께 정했다 → `new-grad-generation.md` 6-3의 3절(칸 넷, 면접 종류 칸 `regeneration_agent_id` 를 더함).

## 3. 규칙

### 3.1 채용 시즌

1. **만들기**(`POST /new-grad/seasons`): 이름(60자, 지우지 않은 시즌끼리 겹치면 409 `SEASON_NAME_TAKEN`) · 연도 · 반기(`H1` · `H2`) · 유형. 처음 상태는 준비 중(`READY`).
2. **진행 중으로**: 그 시즌에 지원자 파일을 처음 올리면 `OPEN`.
3. **마감일(`closed_at`)**: 그 시즌의 가장 마지막 면접일 다음 날 00:00. 면접 일정을 올리거나 조를 고칠 때마다 서버가 다시 계산한다. 일정이 없으면 NULL.
   - 자동 마감: 매일 0시 작업이 마감일이 지난 진행 중 시즌을 `CLOSED` 로 바꾼다(수정아이디 `SYSTEM`).
   - 관리자가 직접 마감할 수도 있다(`POST …/close`). 마감일은 바꾸지 않는다. 누가 마감했는지는 수정 칸에 남는다. 화면의 "자동 마감" 표시는 마감한 줄의 수정아이디가 `SYSTEM` 인지로 정한다.
   - 다시 열기는 없다. 마감한 시즌은 보기만 된다(올리기 · 고치기 · 다시 만들기는 409 `SEASON_CLOSED`). 면접위원 화면에서 빠진다.
   - 마감한 때(마감한 줄의 수정일)부터 30일 뒤 목록에서 숨긴다(화면의 `listUntil`, 계산 값).
4. **지우기**(`DELETE …`): 지움 표시. 그 아래 지원자 · 일정 · 질문도 함께 지움 표시한다(지원자 정보 표는 그 시즌의 줄을 지움 표시).
5. **목록의 숫자**(지원자 수 · 조 수 · 면접위원 수 · 첫 · 마지막 면접일 · 앞으로 면접할 지원자 수)는 저장하지 않고 읽을 때 센다.

### 3.2 지원자 파일 올리기

1. 파일 하나 = 정보 하나. 채용 시즌 하나에 올린다. 마감한 시즌에는 올릴 수 없다(409 `SEASON_CLOSED`).
2. **그 정보 전체를 바꾼다**: 한 트랜잭션에서 그 시즌 · 그 정보의 표의 줄을 실제로 지우고(DELETE) 파일의 줄을 새로 넣는다. 새 줄의 등록 · 수정 칸은 올린 사람 · 때다.
   - 기본사항을 올리면 신입 지원자 표 · 기본사항 표를 함께 바꾼다. 앞에 있다가 새 파일에 없는 지원자는 신입 지원자 표에서도 빠진다(그 지원자의 사전 리포트 · 질문은 6번 파트의 규칙).
   - 나머지 일곱 파일은 그 표만 바꾼다. 신입 지원자 표에 없는 접수번호의 줄도 받아 둔다.
3. **면접일이 지난 지원자의 줄은 그대로 둔다**(지우지도 새로 넣지도 않는다). 몇 명을 그대로 두었는지는 올린 답에 준다(`kept`).
4. 신입 지원자 표에 두는 공통 항목(이름 · 채용 구분 넷 · 지원부문 · 그룹직군 · 지원직군)은 기본사항 파일에서만 읽는다. 다른 파일에 같은 항목이 있어도 읽지 않는다.

### 3.3 저장하지 않는 것 (12/04 그대로)

- 주민번호 · 생년월일(접수번호로 잇는다), 국적(블라인드).
- 개인 연락 · 민감 정보: 주소 · 연락처 · 이메일, 보훈 · 장애 · 저소득층.
- 면접 · 질문에 쓰지 않는 것: 정보제공동의회사, 적성검사 응시 정보.
- 병역 8개, 기본사항의 지원학력 학교 정보 14개, 학교지역은 **저장만 한다**(사전 리포트 · 질문 · 면접위원 화면에 보내지 않는다. 쓸지는 필요할 때 정한다).
- 표마다 무엇을 뺐는지는 4.3 ~ 4.10에 있다.

### 3.4 시스템 계산 값의 기준일 (12/04 그대로)

"졸업 후 경과(개월)"는 최종 졸업 연월부터 기준일까지. 기준일은 기본사항에 지원일이 있으면 그 날, 없으면 기본사항 줄의 등록일.

## 4. 표별 칸

### 4.1 `new_grad_recruitment` — 채용 시즌

| 칸 | 형식 | 비움 | 기본값 | 설명 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N |  | 기본 키. `NGR` + YYYYMMDD + 번호 8자리. 신입용 시퀀스 `new_grad_sequence` |
| `recruitment_name` | VARCHAR2(60 CHAR) | N |  | 시즌 이름(예 2026년 하반기 신입 공채). 지우지 않은 시즌끼리 겹치지 않는다(함수 유니크 인덱스) |
| `recruitment_year` | NUMBER(4) | N |  | 연도. `CHECK` 2000 ~ 2100 |
| `recruitment_half` | VARCHAR2(2 CHAR) | N |  | 반기 `H1` · `H2`(코드 그룹 `RECRUITMENT_HALF`). `CHECK` |
| `applicant_type` | VARCHAR2(30 CHAR) | N |  | **유형(2026-12-14)**. 코드 그룹 `APPLICANT_TYPE` 의 신입 코드. 만든 뒤 바꾸지 않는다. 서버가 코드 그룹에서 확인한다 |
| `status` | VARCHAR2(20 CHAR) | N | `'READY'` | 상태 `READY`(준비 중) · `OPEN`(진행 중) · `CLOSED`(마감)(코드 그룹 `RECRUITMENT_STATUS`). `CHECK` |
| `closed_at` | TIMESTAMP | Y |  | 마감일(3.1의 3번) |

- 인덱스: (`status`, `closed_at`)(자동 마감 작업, 마감 30일 뒤 숨김).

### 4.2 `new_grad_applicant` — 신입 지원자

기본사항을 올릴 때만 줄을 만들고 고친다. 목록 · 질문 · 면접 화면이 읽는다. 유형은 시즌에서 읽는다.

| 칸 | 형식 | 비움 | 설명 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 기본 키, → `new_grad_recruitment.recruitment_id` | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 기본 키. 접수번호 | 접수번호 |
| `name` | VARCHAR2(50 CHAR) | N | 이름 | 이름 |
| `company_name` | VARCHAR2(100 CHAR) | Y | 지원회사명 | 지원회사명 |
| `recruitment_year` | NUMBER(4) | Y | 채용년도(파일의 값. 시즌의 연도와 따로) | 채용년도 |
| `recruitment_category` | VARCHAR2(50 CHAR) | Y | 채용구분 | 채용구분 |
| `recruitment_round` | VARCHAR2(20 CHAR) | Y | 채용차수 | 채용차수 |
| `apply_division` | VARCHAR2(50 CHAR) | Y | 지원부문 | 지원부문 |
| `job_group` | VARCHAR2(50 CHAR) | Y | 그룹직군 | 그룹직군 |
| `job_category` | VARCHAR2(50 CHAR) | Y | 지원직군 | 지원직군 |

### 4.3 `new_grad_applicant_basic` — 기본사항

원본 파일: 기본사항(90개). 채용 시즌마다 지원자당 1줄. 기본사항 파일에서 신입 지원자 표에 두지 않은 나머지 가운데 저장하는 것.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `progress_stage` | VARCHAR2(50 CHAR) | Y | 진행단계 | 진행단계 |
| `pass_status` | VARCHAR2(50 CHAR) | Y | 합불상태 | 합불상태 |
| `apply_division_1` | VARCHAR2(50 CHAR) | Y | 지원부문_1(지원부문과 별도 항목. 뜻 확인 필요) | 지원부문_1 |
| `job_group_1` | VARCHAR2(50 CHAR) | Y | 그룹직군_1(그룹직군과 별도 항목. 뜻 확인 필요) | 그룹직군_1 |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | 전공계열 |
| `desired_job_1` | VARCHAR2(50 CHAR) | Y | 희망직군1 | 희망직군1 |
| `desired_job_2` | VARCHAR2(50 CHAR) | Y | 희망직군2 | 희망직군2 |
| `desired_job_3` | VARCHAR2(50 CHAR) | Y | 희망직군3 | 희망직군3 |
| `desired_region_1` | VARCHAR2(50 CHAR) | Y | 희망지역1 | 희망지역1 |
| `desired_region_2` | VARCHAR2(50 CHAR) | Y | 희망지역2 | 희망지역2 |
| `desired_region_3` | VARCHAR2(50 CHAR) | Y | 희망지역3 | 희망지역3 |
| `hobby_and_skill` | VARCHAR2(200 CHAR) | Y | 취미및특기 | 취미및특기 |
| `respected_person` | VARCHAR2(100 CHAR) | Y | 존경인물 | 존경인물 |
| `respected_reason` | CLOB | Y | 존경이유 | 존경이유 |
| `test_type` | VARCHAR2(50 CHAR) | Y | 검사유형 | 검사유형 |
| `job_posting_number` | VARCHAR2(50 CHAR) | Y | 지원공고번호 | 지원공고번호 |
| `final_education` | VARCHAR2(50 CHAR) | Y | 최종학력 | 최종학력 |
| `apply_education` | VARCHAR2(50 CHAR) | Y | 지원학력 | 지원학력 |
| `admission_year_month` | VARCHAR2(6 CHAR) | Y | 입학년월 'YYYYMM' | 입학년월 |
| `graduation_year_month` | VARCHAR2(6 CHAR) | Y | 졸업년월 'YYYYMM' | 졸업년월 |
| `graduation_status` | VARCHAR2(20 CHAR) | Y | 졸업여부 | 졸업여부 |
| `school_name` | VARCHAR2(100 CHAR) | Y | 학교명 | 학교명 |
| `major_name` | VARCHAR2(100 CHAR) | Y | 전공명 | 전공명 |
| `college_name` | VARCHAR2(100 CHAR) | Y | 단과대학 | 단과대학 |
| `school_region` | VARCHAR2(50 CHAR) | Y | 학교지역 | 학교지역 |
| `grade_point_maximum` | NUMBER(3,2) | Y | 만점학점 | 만점학점 |
| `grade_point_earned` | NUMBER(3,2) | Y | 취득학점 | 취득학점 |
| `grade_point_converted` | NUMBER(5,2) | Y | 환산학점 | 환산학점 |
| `academic_note` | CLOB | Y | 학업과정중특기사항 | 학업과정중특기사항 |
| `graduate_detail_major` | VARCHAR2(100 CHAR) | Y | 석사이상세부전공 | 석사이상세부전공 |
| `graduate_thesis_title` | VARCHAR2(300 CHAR) | Y | 석사이상논문명 | 석사이상논문명 |
| `advisor` | VARCHAR2(50 CHAR) | Y | 지도교수 | 지도교수 |
| `major_credit` | NUMBER(5,1) | Y | 전공이수학점 | 전공이수학점 |
| `major_grade_point_average` | NUMBER(5,2) | Y | 전공평균평점 | 전공평균평점 |
| `major_grade_point_maximum` | NUMBER(5,2) | Y | 전공만점 | 전공만점 |
| `major_grade_point_converted` | NUMBER(5,2) | Y | 전공환산학점 | 전공환산학점 |
| `liberal_credit` | NUMBER(5,1) | Y | 교양기타이수학점 | 교양기타이수학점 |
| `liberal_grade_point_average` | NUMBER(5,2) | Y | 교양기타평균평점 | 교양기타평균평점 |
| `liberal_grade_point_maximum` | NUMBER(5,2) | Y | 교양기타만점 | 교양기타만점 |
| `liberal_grade_point_converted` | NUMBER(5,2) | Y | 교양기타환산학점 | 교양기타환산학점 |
| `total_credit` | NUMBER(5,1) | Y | 전체이수학점 | 전체이수학점 |
| `total_grade_point_average` | NUMBER(5,2) | Y | 전체평균평점 | 전체평균평점 |
| `total_grade_point_maximum` | NUMBER(5,2) | Y | 전체만점 | 전체만점 |
| `total_grade_point_converted` | NUMBER(5,2) | Y | 전체환산학점 | 전체환산학점 |
| `main_activities` | CLOB | Y | 주요활동사항 | 주요활동사항 |
| `military_service_status` | VARCHAR2(20 CHAR) | Y | 병역사항(군필 · 미필 · 면제 · 비대상) | 병역사항 |
| `military_exemption_type` | VARCHAR2(20 CHAR) | Y | 비대상면제구분 | 비대상면제구분 |
| `military_exemption_reason` | VARCHAR2(200 CHAR) | Y | 면제세부사유 | 면제세부사유 |
| `military_branch` | VARCHAR2(20 CHAR) | Y | 군별 | 군별 |
| `military_discharge_type` | VARCHAR2(20 CHAR) | Y | 전역구분 | 전역구분 |
| `military_discharge_rank` | VARCHAR2(20 CHAR) | Y | 전역계급 | 전역계급 |
| `military_enlisted_at` | TIMESTAMP | Y | 입대일 | 입대일 |
| `military_discharged_at` | TIMESTAMP | Y | 전역일 | 전역일 |
| `required_language` | VARCHAR2(100 CHAR) | Y | 필수어학 | 필수어학 |
| `required_language_test_at` | TIMESTAMP | Y | 필수어학 응시일자 | 응시일자 |
| `required_language_grade` | VARCHAR2(30 CHAR) | Y | 필수어학 등급 | 등급 |
| `required_language_test_location` | VARCHAR2(100 CHAR) | Y | 필수어학 응시장소 | 응시장소 |
| `required_language_certificate_number` | VARCHAR2(50 CHAR) | Y | 필수어학 자격번호 | 자격번호 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 정보제공동의회사1 ~ 3: 저장하지 않는다(면접 · 질문에 쓰지 않는다)
  - 국적: 저장하지 않는다(블라인드)
  - 보훈구분 · 보훈번호 · 장애구분 · 장애등급: 저장하지 않는다(개인 연락 · 민감 정보)
  - 적성검사응시지역 · 응시언어 · 영어사유 · 도움여부 · 요청사항: 저장하지 않는다(면접 · 질문에 쓰지 않는다)
  - 저소득층여부 · 저소득층구분: 저장하지 않는다(개인 연락 · 민감 정보)
  - 우편번호 · 주소 · 주소상세 · 연락처 · 휴대폰 · 이메일1 · 이메일2: 저장하지 않는다(개인 연락 · 민감 정보)

### 4.4 `new_grad_applicant_education` — 학력사항

원본 파일: 학력사항(27개). 지원자당 여러 줄. 순번은 파일의 "순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "순서") | 순서 |
| `education_level` | VARCHAR2(30 CHAR) | Y | 학력 | 학력 |
| `admission_year_month` | VARCHAR2(6 CHAR) | Y | 입학년월 'YYYYMM' | 입학년월 |
| `graduation_year_month` | VARCHAR2(6 CHAR) | Y | 졸업년월 'YYYYMM' | 졸업년월 |
| `graduation_status` | VARCHAR2(20 CHAR) | Y | 졸업여부 | 졸업여부 |
| `school_code` | VARCHAR2(20 CHAR) | Y | 학교코드 | 학교코드 |
| `school_name` | VARCHAR2(100 CHAR) | Y | 학교명 | 학교명 |
| `is_apply_education` | VARCHAR2(1 CHAR) | Y | 지원학력여부 `Y` · `N` | 지원학력여부 |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | 전공계열 |
| `major_name` | VARCHAR2(100 CHAR) | Y | 전공명 | 전공명 |
| `college_name` | VARCHAR2(100 CHAR) | Y | 단과대학 | 단과대학 |
| `school_region_code` | VARCHAR2(20 CHAR) | Y | 학교지역코드 | 학교지역코드 |
| `school_region` | VARCHAR2(50 CHAR) | Y | 학교지역 | 학교지역 |
| `grade_point_maximum` | NUMBER(3,2) | Y | 만점학점 | 만점학점 |
| `grade_point_earned` | NUMBER(3,2) | Y | 취득학점 | 취득학점 |
| `grade_point_converted` | NUMBER(5,2) | Y | 환산학점 | 환산학점 |
| `academic_note` | CLOB | Y | 학업과정중특기사항 | 학업과정중특기사항 |
| `graduate_detail_major` | VARCHAR2(100 CHAR) | Y | 석사이상세부전공 | 석사이상세부전공 |
| `graduate_thesis_title` | VARCHAR2(300 CHAR) | Y | 석사이상논문명 | 석사이상논문명 |
| `advisor` | VARCHAR2(50 CHAR) | Y | 지도교수 | 지도교수 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (is_apply_education IS NULL OR is_apply_education IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 4.5 `new_grad_applicant_course` — 입력과목

원본 파일: 입력과목(21개). 지원자당 여러 줄. 파일에 순서 항목이 없어 올릴 때 파일의 줄 순서대로 순번을 매긴다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(올릴 때 파일의 줄 순서대로 매김) | - |
| `grade_year` | NUMBER(2) | Y | 학년 | 학년 |
| `course_year` | NUMBER(4) | Y | 수강년도 | 수강년도 |
| `semester` | VARCHAR2(10 CHAR) | Y | 학기 | 학기 |
| `course_type` | VARCHAR2(20 CHAR) | Y | 구분(전공필수 · 전공선택 등) | 구분 |
| `course_name` | VARCHAR2(100 CHAR) | Y | 전공과목명 | 전공과목명 |
| `credit` | NUMBER(3,1) | Y | 취득학점(이수학점, 예 3) | 취득학점 |
| `grade` | VARCHAR2(5 CHAR) | Y | 취득학점_1(성적, 예 A+) | 취득학점_1 |
| `remark` | VARCHAR2(200 CHAR) | Y | 비고 | 비고 |
| `school_name` | VARCHAR2(100 CHAR) | Y | 학교 | 학교 |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | 전공계열 |
| `major_name` | VARCHAR2(100 CHAR) | Y | 전공 | 전공 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 회사 · 회사코드 · 채용년도 · 채용구분 · 채용차수 · 공고번호 · 지원부문: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 성명: 신입 지원자 표에 한 번만 둔다

### 4.6 `new_grad_applicant_certificate` — 어학및자격사항

원본 파일: 어학및자격사항(18개). 지원자당 여러 줄. 파일에 순서 항목이 없어 올릴 때 파일의 줄 순서대로 순번을 매긴다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(올릴 때 파일의 줄 순서대로 매김) | - |
| `category` | VARCHAR2(20 CHAR) | Y | GBN(어학 · 자격증 구분으로 본다. 확인 필요) | GBN |
| `certificate_name` | VARCHAR2(100 CHAR) | Y | 자격종류 | 자격종류 |
| `certificate_grade` | VARCHAR2(30 CHAR) | Y | 자격등급 | 자격등급 |
| `score` | NUMBER(6,1) | Y | 자격취득점수 | 자격취득점수 |
| `maximum_score` | NUMBER(6,1) | Y | 자격만점 | 자격만점 |
| `acquired_at` | TIMESTAMP | Y | 취득일자 | 취득일자 |
| `certificate_number` | VARCHAR2(50 CHAR) | Y | 취득번호 | 취득번호 |
| `test_location` | VARCHAR2(100 CHAR) | Y | 응시장소 | 응시장소 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 4.7 `new_grad_applicant_award` — 수상경력

원본 파일: 수상경력(14개). 지원자당 여러 줄. 순번은 파일의 "입력순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "입력순서") | 입력순서 |
| `award_type` | VARCHAR2(20 CHAR) | Y | 구분 | 구분 |
| `award_year_month` | VARCHAR2(6 CHAR) | Y | 수상년월 'YYYYMM' | 수상년월 |
| `award_name` | VARCHAR2(200 CHAR) | Y | 수상명 | 수상명 |
| `award_organization` | VARCHAR2(100 CHAR) | Y | 수상단체 | 수상단체 |
| `award_detail` | CLOB | Y | 수상상세설명 | 수상상세설명 |
| `season_id` | VARCHAR2(50 CHAR) | Y | SEASONID(뜻 확인 필요) | SEASONID |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 4.8 `new_grad_applicant_activity` — 대내외활동

원본 파일: 대내외활동(19개). 지원자당 여러 줄. 순번은 파일의 "입력순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "입력순서") | 입력순서 |
| `category_code` | VARCHAR2(20 CHAR) | Y | GBNCD(구분의 코드로 본다. 확인 필요) | GBNCD |
| `category` | VARCHAR2(20 CHAR) | Y | 구분 | 구분 |
| `activity_type` | VARCHAR2(30 CHAR) | Y | 활동구분 | 활동구분 |
| `start_year_month` | VARCHAR2(6 CHAR) | Y | 시작년월 'YYYYMM' | 시작년월 |
| `end_year_month` | VARCHAR2(6 CHAR) | Y | 종료년월 'YYYYMM' | 종료년월 |
| `activity_name` | VARCHAR2(200 CHAR) | Y | 활동명 | 활동명 |
| `activity_detail` | CLOB | Y | 활동상세설명 | 활동상세설명 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수 · 지원학력 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 4.9 `new_grad_applicant_career` — 경력사항

원본 파일: 경력사항(21개). 지원자당 여러 줄. 순번은 파일의 "경력입력순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "경력입력순서") | 경력입력순서 |
| `company_name` | VARCHAR2(100 CHAR) | Y | 근무처 | 근무처 |
| `is_employed` | VARCHAR2(1 CHAR) | Y | 재직여부 `Y` · `N` | 재직여부 |
| `join_year_month` | VARCHAR2(6 CHAR) | Y | 입사년월 'YYYYMM' | 입사년월 |
| `leave_year_month` | VARCHAR2(6 CHAR) | Y | 퇴직년월 'YYYYMM'. 재직 중이면 NULL | 퇴직년월 |
| `department` | VARCHAR2(100 CHAR) | Y | 부서명 | 부서명 |
| `position` | VARCHAR2(50 CHAR) | Y | 직위 | 직위 |
| `job_duty` | VARCHAR2(100 CHAR) | Y | 직무 | 직무 |
| `location` | VARCHAR2(100 CHAR) | Y | 소재지 | 소재지 |
| `is_intern` | VARCHAR2(1 CHAR) | Y | 인턴여부 `Y` · `N` | 인턴여부 |
| `career_detail` | CLOB | Y | 경력상세설명 | 경력상세설명 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (is_employed IS NULL OR is_employed IN ('Y', 'N'))`, `CHECK (is_intern IS NULL OR is_intern IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 4.10 `new_grad_applicant_essay` — 에세이

원본 파일: 에세이(16개). 채용 시즌마다 지원자당 1줄.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(4.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `rw` | VARCHAR2(50 CHAR) | Y | RW(뜻 확인 필요) | RW |
| `essay_topic_1` | VARCHAR2(500 CHAR) | Y | 에세이주제1 | 에세이주제1 |
| `essay_1` | CLOB | Y | 에세이1 | 에세이1 |
| `essay_topic_2` | VARCHAR2(500 CHAR) | Y | 에세이주제2 | 에세이주제2 |
| `essay_2` | CLOB | Y | 에세이2 | 에세이2 |
| `essay_topic_3` | VARCHAR2(500 CHAR) | Y | 에세이주제3 | 에세이주제3 |
| `essay_3` | CLOB | Y | 에세이3 | 에세이3 |
| `essay_topic_4` | VARCHAR2(500 CHAR) | Y | 에세이주제4 | 에세이주제4 |
| `essay_4` | CLOB | Y | 에세이4 | 에세이4 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(1절).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

<!-- 표별 칸 끝 -->


## 5. 정해지지 않은 것 (12/04부터 이어짐)

1. 저장하는 쪽으로 둔 항목(진행단계 · 합불상태 · 희망직군 · 희망지역 · 필수어학)이 맞는지.
2. 뜻을 모르는 항목: 지원부문_1 · 그룹직군_1, SEASONID, RW, GBN, GBNCD. 지금은 글자 그대로 저장한다.
3. 파일의 채용 구분 넷(지원회사명 · 채용년도 · 채용구분 · 채용차수)으로 고른 시즌의 파일인지 검사할지. 지금은 저장만 한다.
4. 새로 생긴 칸의 길이 · 자리(값을 받아 보고 맞춘다).
5. 저장만 한 항목(병역 8개, 학교 정보 14개, 학교지역)을 쓸지. 쓰게 되면 블라인드 원칙과 함께 본다.

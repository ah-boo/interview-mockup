# 7. 경력 지원자

> 2026-12-14 사용자 결정 "제안대로". 기준은 목업 경력 화면(`features/experienced/`: 지원자 · 질문, 면접 일정)과 `mocks/server.js` 의 `/experienced/*` 경로다. 목업은 2026-12-06에 12/05 설계에 맞춰 고쳐져 있다.
> 12/05 설계(`idea-db-20261212` 브랜치 `docs/20261204/experienced-db.md`의 표 1 ~ 12와 규칙)를 이어 쓰고, 아래 "12/05와 다른 점"만 바꿨다. 면접 전(사전 리포트 · 질문)은 8번 파트, 면접 중 · 뒤는 9번 파트.
> 모든 표는 공통 규칙(`common-rules.md`)을 따른다.

## 1. 구성

경력에는 채용 시즌이 없다. 채용 시스템의 지원자ID 하나로 지원자를 구분한다. 다시 지원하면 지원자ID가 새로 생기고 다른 지원자로 본다.

| # | 표 | 원본 | 한 줄 | 기본 키 |
|---|---|---|---|---|
| 1 | `experienced_applicant` | 기본사항 | 지원자 | `applicant_number`(지원자ID) |
| 2 | `experienced_applicant_education` | 학력 | 학력 하나 | (지원자ID, 순번) |
| 3 | `experienced_applicant_work_career` | 근무경력 | 근무경력 하나 | (지원자ID, 순번) |
| 4 | `experienced_applicant_research_career` | 연구경력 | 연구경력 하나 | (지원자ID, 순번) |
| 5 | `experienced_applicant_language_certificate` | 어학자격 | 어학 · 자격 하나 | (지원자ID, 순번) |
| 6 | `experienced_applicant_activity` | 면담지원활동 | 활동 하나 | (지원자ID, 순번) |
| 7 | `experienced_applicant_motivation` | 지원동기 | 문항 하나 | (지원자ID, 순번) |
| 8 | `experienced_applicant_attachment` | 관련문서 | 첨부파일 하나 | `attachment_id`(`EXA`) |
| 9 | `experienced_applicant_import` | - | 불러오기 한 번 | `import_id`(`EXI`) |
| 10 | `experienced_applicant_import_result` | - | 불러오기 × 지원자(새로 받음 · 건너뜀) | (불러오기 ID, 지원자ID) |
| 11 | `experienced_interview_schedule` | 면접 일정 뷰 | 면접 한 건 | `interview_id`(`EIV`). 채용 면접 시스템의 면접ID는 기록용 |
| 12 | `experienced_interview_schedule_interviewer` | 면접 일정 뷰 | 면접 × 면접위원 | (면접 키, 사번) |

- 2 ~ 8 · 11번 표는 기본사항으로 외래 키 없이 지원자ID 글자로 잇는다(기본사항에 없는 지원자ID로 와도 받아 두고 알린다).
- ID는 경력용 시퀀스 `experienced_sequence`. 지원자는 뷰의 지원자ID를 그대로 키로 쓴다.
- 불러오기 작업이 넣은 줄의 등록 · 수정아이디는 `SYSTEM`(버튼으로 불렀으면 누른 관리자).

## 2. 12/05와 다른 점

1. **면접 일정은 보기만 한다.** 12/05의 "내부에서 보고 다시 고칠 수 있다"를 뺐다. 고치는 화면 · API를 두지 않는다. 까닭: 목업의 경력 면접 일정 탭이 보기만 하는 화면이고, 일정은 불러올 때마다 채용 시스템 값으로 덮어써서 우리 쪽에서 고친 것이 남지 않는다. 일정은 채용 시스템에서 고친다.
2. **경력 기본사항의 `import_id`(받은 불러오기)를 뺐다.** 어느 불러오기에서 받았는지는 불러오기 결과(4.10)의 `NEW` 줄에 있다.

## 3. 규칙 (12/05 그대로)

1. **불러오기**(`POST /experienced/applicant-sync`): 정해 둔 시각의 작업 또는 관리자의 "지원자 정보 가져오기" 버튼이 채용 시스템 DB의 뷰를 조회한다.
   - 한 번에 하나만 돈다(불러오는 중이면 409 `IMPORT_RUNNING`, 4.9의 함수 유니크 인덱스).
   - 새 지원자의 정보 · 첨부파일 목록과 면접 일정을 한 트랜잭션에서 넣고 바꾸고, 불러오기 기록에 수를 남긴다. 실패하면 모두 되돌린다.
   - 뷰의 칸과 우리 칸의 짝은 실제 뷰 정의를 받은 뒤 맞춘다. 지금은 경력 파일 8개의 항목을 기준으로 둔다(4절 표의 "원본 항목").
2. **새 지원자만 받는다**: 뷰의 지원자ID를 우리 경력 기본사항(지움 표시한 줄 포함)과 견준다. 없는 지원자만 일곱 표와 첨부파일 목록에 넣는다. 이미 있는 지원자는 정보 · 첨부파일을 다시 받지 않는다(채용 시스템에서 나중에 고친 내용은 들어오지 않는다). 뷰에 있던 지원자마다 불러오기 결과에 `NEW` · `EXISTS` 한 줄. 이번에 오지 않은 지원자도 지우지 않는다.
3. **유형 판정**: 불러올 때 서버 코드가 학력 · 근무경력으로 정해 `applicant_type` 에 넣는다. 처음 받을 때 한 번 정한다.

   | 유형 | 학력 | 근무경력 |
   |---|---|---|
   | `CAREER_PHD`(기업경력+박사) | 박사 졸업 있음 | 있음 |
   | `CAREER_MASTER`(기업경력+석사) | 박사 졸업 없음, 석사 졸업 있음 | 있음 |
   | `CAREER`(기업경력) | 박사 · 석사 졸업 없음 | 있음 |
   | `PHD`(신입박사) | 박사 졸업 있음 | 없음 |
   | (유형 없음, NULL) | 박사 졸업 없음 | 없음 |

   - 학위는 그 구분의 줄이 있고 졸업여부가 "졸업"이어야 인정한다(수료 · 재학 · 중퇴는 아니다). 석박사통합은 박사로 본다. 근무경력은 줄이 하나라도 있으면 있음(재직 중 포함). 연구경력은 근무경력이 아니다.
   - 유형이 없는 지원자: 정보는 저장하고, 면접 일정은 `NO_TYPE` 으로 맞추지 않으며, 사전 리포트 · 질문을 만들지 않는다. 불러오기 결과에 "유형을 정할 수 없는 지원자 N명"으로 알린다.
4. **최종 면접 30일 뒤 화면에서 숨기기**: 최종 면접일(맞춘 · 지우지 않은 면접 일정 가운데 가장 늦은 시작 시각의 날짜) + 30일이 지난 다음 날 0시부터 관리자 · 면접위원의 모든 화면에서 보이지 않는다. 저장하지 않고 읽을 때 계산한다. DB의 줄은 지우지 않는다. 30일은 서버 설정 값. 면접 일정이 맞춰지지 않은 지원자는 계속 보인다.
5. **첨부파일**:
   - 목록은 뷰로 받고(새 지원자만), 원본 파일은 원본 파일 키(`source_file_key`)로 API를 불러 하나씩 받는다. 우리가 글자를 뽑는다(텍스트 추출 · OCR). 뷰에 이미 뽑은 글이 있어도 저장하지 않는다.
   - 상태: `WAITING`(받기 전)으로 넣고, 불러오기 트랜잭션이 끝난 뒤 따로 받는다. 받으면 `RUNNING` → `OK` · `LOW` · `FAILED`, 받지 못하면 `DOWNLOAD_FAILED`. 실패 · 받기 실패 · 글자 적음은 "확인 필요"로 센다.
   - **다시 추출**(`…/attachments/re-extract`): 받기 실패한 파일이면 파일부터 다시 받는다. 회차 + 1. 끝나면 사전 리포트 · 기본 질문 묶음을 자동으로 다시 만든다(8번 파트).
   - 받기 전 · 추출 중인 파일은 다시 추출할 수 없다(409 `EXTRACT_RUNNING`).
   - **잠금**: 그 지원자의 맞춘 면접 일정 가운데 가장 늦은 면접일의 다음 날 0시부터 다시 추출을 막는다(409 `APPLICANT_CLOSED`). 일정이 없으면 잠기지 않는다.
   - 추출된 글을 사람이 고치는 기능은 두지 않는다(2026-11-27 결정).
6. **면접 일정**:
   - 같은 불러오기에서 뷰로 받고, **불러올 때마다 갱신한다**. 면접ID로 견주어 바뀐 줄은 고치고, 새 줄은 넣고, 오지 않은 줄은 지움 표시한다. 면접일이 지났거나 면접 방을 시작한 일정은 바꾸지 않는다.
   - **맞추기**: 지원자의 유형 + 면접 종류 코드로 경력 에이전트(`agent`, 지우지 않은 줄)를 찾아 `agent_id` 를 넣는다. 못 찾으면 맞춤 결과에 까닭을 남긴다(`match_status`).
   - 면접위원은 그 일정의 줄을 실제로 지우고 새로 넣는다. 한 면접의 면접위원은 사번 순으로 보인다.
   - 일정이 바뀌면 면접위원 권한의 만료일을 다시 계산한다(`system.md` 3절 3번).
   - **화면에서는 보기만 한다**(2절 1번).
7. **권한**: 경력 지원자 관리의 모든 읽기 · 쓰기는 관리자만. 면접위원은 자기 사번이 들어간 일정의 지원자만 읽는다.
8. **작업을 가져가는 규칙(겹침 방지)**: 서버가 여러 대 돌아도 한 작업을 한 서버만 하게 한다. `UPDATE … SET 상태 = 'RUNNING', last_attempted_at = SYSTIMESTAMP, attempt_count = attempt_count + 1 WHERE 키 = :키 AND 상태 IN (가져갈 수 있는 상태)` 로 가져가고, 바뀐 줄이 0개면 다른 서버가 가져간 것이라 건너뛴다. 여러 줄을 찾을 때는 `SELECT … FOR UPDATE SKIP LOCKED`. 하는 중인데 30분 넘게 지난 줄은 멈춘 것으로 보고 오류로 친다. 첨부파일은 `WAITING` 을 가져간다. 신입 · 경력의 AI 작업 모두 같은 규칙이다(공통 규칙 A9를 자세히 적은 것).
9. **시스템 계산 값의 기준일**: "졸업 후 경과(개월)"는 최종 졸업일부터 기준일까지. 기준일은 뷰에 지원일이 있으면 그 날, 없으면 기본사항 줄의 등록일. 지원일 칸은 뷰 정의를 받은 뒤 더한다.

## 4. 표별 칸

### 4.1 `experienced_applicant` — 경력 기본사항

지원자당 1줄. 뷰의 기본사항과 우리가 정한 값(유형). 처음 받은 뒤에는 다시 받지 않는다(3절 2번). 원본: 기본사항(11).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 기본 키. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID라 다른 지원자로 본다. 2026-12-05 사용자) | 지원자ID |
| `name` | VARCHAR2(50 CHAR) | N |  | 이름 | 성명 |
| `sourcing_channel` | VARCHAR2(50 CHAR) | Y |  | 발굴경로(헤드헌터 · 추천 · 직접지원 등) | 발굴경로 |
| `apply_department_code` | VARCHAR2(20 CHAR) | Y |  | 지원부서코드. DB 뷰라 코드도 받는다(2026-12-05 사용자) | 지원부서 |
| `apply_department_name` | VARCHAR2(100 CHAR) | Y |  | 지원부서명. 화면에 보이는 값 | 지원부서 |
| `recruiter_code` | VARCHAR2(30 CHAR) | Y |  | 채용담당자 사번. 이름은 저장하지 않고 화면에서 사용자 표로 찾는다(없으면 `-`. 2026-12-05 사용자) | 채용담당자 |
| `data_base_at` | TIMESTAMP | Y |  | 데이터기준일 | 데이터기준일 |
| `applicant_type` | VARCHAR2(30 CHAR) | Y |  | 유형 코드. 코드 그룹 `APPLICANT_TYPE` 의 경력 넷(`PHD` · `CAREER` · `CAREER_PHD` · `CAREER_MASTER`). 불러올 때 서버가 학력 · 근무경력으로 정한다(3절 3번). 어느 유형에도 맞지 않으면 NULL | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: 없음. 어느 불러오기에서 받았는지는 불러오기 결과(4.10)의 `NEW` 줄로 찾는다.
- 뺀 원본 항목: 성별 · 국적 · 병역구분 · 병역기간(블라인드. `docs/20261201/db-rules.md` 8절 9번 그대로), 경력유형(유형은 서버가 학력 · 근무경력으로 정하므로 받지 않는다 **(권장)**).
- 유형 칸에는 `CHECK` 를 두지 않는다(코드 그룹으로만 관리. 2026-12-05 사용자 "코드로 관리하자").
- 찾기용 인덱스 `applicant_type`: 유형별 지원자 목록 · 질문 만들기.
- 받은 때 · 받게 한 사람은 등록일 · 등록아이디에 있다.

### 4.2 `experienced_applicant_education` — 경력 학력

지원자당 여러 줄. 유형 판정(박사 · 석사)에 쓴다. 원본: 학력(14).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 뷰가 준 값 그대로 | 순번 |
| `education_level` | VARCHAR2(30 CHAR) | Y |  | 구분(학사 · 석사 · 박사 · 석박사통합 등). 받은 글자 그대로 | 구분 |
| `is_final_education` | VARCHAR2(1 CHAR) | Y |  | 최종학력 `Y` · `N` | 최종학력 |
| `is_integrated_phd` | VARCHAR2(1 CHAR) | Y |  | 석박사통합 `Y` · `N` | 석박사통합 |
| `school_name` | VARCHAR2(100 CHAR) | Y |  | 학교명 | 학교명 |
| `school_location` | VARCHAR2(100 CHAR) | Y |  | 소재지 | 소재지 |
| `major_field` | VARCHAR2(50 CHAR) | Y |  | 전공계열 | 전공계열 |
| `major_name` | VARCHAR2(100 CHAR) | Y |  | 전공 | 전공 |
| `admission_at` | TIMESTAMP | Y |  | 입학일(그 날 00:00) | 입학일 |
| `graduation_at` | TIMESTAMP | Y |  | 졸업일(받은 날 그대로) | 졸업일 |
| `graduation_status` | VARCHAR2(20 CHAR) | Y |  | 졸업여부(졸업 · 수료 · 재학 · 중퇴). 받은 글자 그대로. 유형 판정은 "졸업"만 인정한다 | 졸업여부 |
| `advisor` | VARCHAR2(50 CHAR) | Y |  | 지도교수 | 지도교수 |
| `lab_name` | VARCHAR2(100 CHAR) | Y |  | 연구실 | 연구실 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`, `sequence_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (is_final_education IS NULL OR is_final_education IN ('Y', 'N'))`
  - `CHECK (is_integrated_phd IS NULL OR is_integrated_phd IN ('Y', 'N'))`
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).

### 4.3 `experienced_applicant_work_career` — 경력 근무경력

지원자당 여러 줄. 줄이 하나라도 있으면 "근무경력 있음"(유형 판정). 원본: 근무경력(11).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 뷰가 준 값 그대로 | 순번 |
| `company_name` | VARCHAR2(100 CHAR) | Y |  | 기업명 | 기업명 |
| `is_employed` | VARCHAR2(1 CHAR) | Y |  | 재직여부 `Y` · `N` | 재직여부 |
| `join_at` | TIMESTAMP | Y |  | 입사일 | 입사일 |
| `leave_at` | TIMESTAMP | Y |  | 퇴사일. 재직 중이면 NULL | 퇴사일 |
| `is_main_career` | VARCHAR2(1 CHAR) | Y |  | 대표경력 `Y` · `N` | 대표경력 |
| `job_title` | VARCHAR2(50 CHAR) | Y |  | 직책 | 직책 |
| `job_duty` | VARCHAR2(100 CHAR) | Y |  | 직무 | 직무 |
| `work_country` | VARCHAR2(50 CHAR) | Y |  | 근무국가 | 근무국가 |
| `responsibilities` | CLOB | Y |  | 담당업무 | 담당업무_원문 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`, `sequence_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (is_employed IS NULL OR is_employed IN ('Y', 'N'))`
  - `CHECK (is_main_career IS NULL OR is_main_career IN ('Y', 'N'))`
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).

### 4.4 `experienced_applicant_research_career` — 경력 연구경력

지원자당 여러 줄. 유형 판정에는 쓰지 않는다(근무경력이 아니다). 원본: 연구경력(7).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 뷰가 준 값 그대로 | 순번 |
| `research_organization` | VARCHAR2(100 CHAR) | Y |  | 연구기관 | 연구기관 |
| `start_at` | TIMESTAMP | Y |  | 시작일 | 시작일 |
| `end_at` | TIMESTAMP | Y |  | 종료일(받은 날 그대로) | 종료일 |
| `research_title` | VARCHAR2(300 CHAR) | Y |  | 연구제목 | 연구제목 |
| `research_detail` | CLOB | Y |  | 연구내용 | 연구내용_원문 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`, `sequence_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).

### 4.5 `experienced_applicant_language_certificate` — 경력 어학자격

지원자당 여러 줄. 항목 목록에는 순번이 없지만 뷰에는 있다(2026-12-05 사용자 "순번이 있어"). 원본: 어학자격(5 + 순번).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 뷰가 준 값 그대로(항목 목록에는 없고 뷰에 있다) | 순번 |
| `category` | VARCHAR2(20 CHAR) | Y |  | 구분(어학 · 자격증) | 구분 |
| `certificate_name` | VARCHAR2(100 CHAR) | Y |  | 종류(TOEIC, OPIc 등) | 종류 |
| `language` | VARCHAR2(30 CHAR) | Y |  | 언어 | 언어 |
| `grade_score` | VARCHAR2(30 CHAR) | Y |  | 등급점수(등급 · 점수 섞임. 예 900 / IH) | 등급점수 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`, `sequence_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).

### 4.6 `experienced_applicant_activity` — 경력 면담지원활동

지원자당 여러 줄. 원본: 면담지원활동(7).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 뷰가 준 값 그대로 | 순번 |
| `activity_type` | VARCHAR2(30 CHAR) | Y |  | 활동구분(면담 · 지원활동 등) | 활동구분 |
| `activity_name` | VARCHAR2(200 CHAR) | Y |  | 활동명 | 활동명 |
| `start_at` | TIMESTAMP | Y |  | 활동기간 시작 | 활동기간_시작 |
| `end_at` | TIMESTAMP | Y |  | 활동기간 종료(받은 날 그대로) | 활동기간_종료 |
| `activity_detail` | CLOB | Y |  | 활동내용 | 활동내용_원문 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`, `sequence_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).

### 4.7 `experienced_applicant_motivation` — 경력 지원동기

지원자당 여러 줄(문항마다 한 줄). 새로 더한 표(2026-12-05 사용자 결정). 원본: 지원동기(3).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 원본에 없어 받은 순서대로 1부터 우리가 붙인다. 이 표를 가리키는 표가 없어 불러올 때마다 바뀌어도 된다 | - |
| `item_name` | VARCHAR2(200 CHAR) | Y |  | 항목(문항 제목. 예 지원 동기) | 항목 |
| `content` | CLOB | Y |  | 내용(지원자가 쓴 글). 블라인드 정보가 섞여 있어도 받은 그대로 둔다(거르는 것은 질문을 만들 때 AI 쪽) | 내용 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`applicant_number`, `sequence_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).
- 키를 (지원자ID, 항목)으로 하지 않는다. 같은 제목의 문항이 두 번 오면 불러오기가 실패하기 때문이다.

### 4.8 `experienced_applicant_attachment` — 경력 첨부파일

첨부파일 하나. 목록은 뷰로, 원본 파일은 하나씩 API로 받는다(2026-12-05 사용자). 원본 파일은 파일 저장소에 두고 여기에는 원본 정보와 마지막 추출 결과만 둔다. 원본: 관련문서(6).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `attachment_id` | VARCHAR2(20 CHAR) | N |  | 첨부파일 ID. `EXA` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `EXA2026120500000001`. 시퀀스 `experienced_sequence` | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `sequence_number` | NUMBER(10) | N |  | 순번. 뷰가 준 값 그대로 | 순번 |
| `source_file_key` | VARCHAR2(200 CHAR) | N |  | 원본 파일 키. API로 그 파일을 받을 때 쓰는 뷰의 값 **(임시: 칸 이름 · 길이는 뷰를 받고 맞춘다)** | (뷰) |
| `document_type` | VARCHAR2(30 CHAR) | Y |  | 문서유형(이력서 · 경력기술서 · 포트폴리오 등) | 문서유형 |
| `file_name` | VARCHAR2(255 CHAR) | N |  | 파일명 | 파일명 |
| `file_size` | NUMBER(19) | Y |  | 파일크기(byte). 뷰가 준 값 | 파일크기 |
| `file_kind` | VARCHAR2(20 CHAR) | N |  | 원본 형식 `WORD` · `PPT` · `PDF` · `IMAGE` · `OTHER`. 파일명의 확장자로 정한다 | - |
| `file_fingerprint` | VARCHAR2(64 CHAR) | Y |  | 받은 파일 내용의 SHA-256 64자. 기록으로만 남긴다. 받기 전 · 받기 실패면 NULL | - |
| `storage_path` | VARCHAR2(500 CHAR) | Y |  | 파일 저장소 안의 원본 위치. 받기 전 · 받기 실패면 NULL | - |
| `extraction_status` | VARCHAR2(20 CHAR) | N | `'WAITING'` | 상태 `WAITING`(받기 전) · `DOWNLOAD_FAILED`(받기 실패) · `RUNNING`(추출 중) · `OK`(정상) · `LOW`(글자 적음) · `FAILED`(추출 실패) | - |
| `extraction_method` | VARCHAR2(10 CHAR) | Y |  | 추출 방법 `TEXT`(텍스트 추출) · `OCR`. 추출을 시작하기 전에는 NULL | - |
| `extracted_character_count` | NUMBER(10) | Y |  | 뽑힌 글자 수 | - |
| `extracted_text` | CLOB | Y |  | 뽑힌 글. 사람이 고치지 않는다(2026-11-27 사용자 결정) | - |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 받기 실패 · 추출 실패 · 글자 적음의 까닭 | - |
| `extraction_round` | NUMBER(5) | N | `1` | 추출 회차. 처음 1, 다시 받거나 다시 추출할 때마다 1씩 늘린다 | - |
| `last_attempted_at` | TIMESTAMP | Y |  | 마지막으로 받기 · 추출을 시작한 때. 받기 전이면 NULL. 받는 중 · 추출 중에 멈춘 줄을 다시 집어 가는 데 쓴다(3절 8번) | - |
| `extracted_at` | TIMESTAMP | Y |  | 마지막 추출이 끝난 때 | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`attachment_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(attachment_id, '^EXA[0-9]{16}$'))`
  - `CHECK (file_kind IN ('WORD', 'PPT', 'PDF', 'IMAGE', 'OTHER'))`
  - `CHECK (extraction_status IN ('WAITING', 'DOWNLOAD_FAILED', 'RUNNING', 'OK', 'LOW', 'FAILED'))`
  - `CHECK (extraction_method IS NULL OR extraction_method IN ('TEXT', 'OCR'))`
  - `CHECK (extraction_round >= 1)`
  - `CHECK (extraction_status IN ('WAITING', 'DOWNLOAD_FAILED') OR storage_path IS NOT NULL)`
- ID 매기기: `'EXA' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(experienced_sequence.NEXTVAL, 8, '0')`.
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).
- 찾기용 인덱스 (`extraction_status`, `last_attempted_at`): 받을 파일 · 멈춘 줄 찾기.
- 함수 유니크 인덱스 `sequence`: 지우지 않은 줄끼리 (지원자ID, 순번)이 겹치지 않는다.
- 뺀 원본 항목: 파일내용_원문(뷰에 있어도 저장하지 않고 우리가 뽑은 글만 쓴다. 2026-12-05 사용자).
- **원본 파일은 DB에 넣지 않는다.** 저장소의 종류는 개발 환경에서 정한다.
- 다시 추출한 사람은 수정아이디 · 수정일에 남는다(불러오기에서 저절로 했으면 `SYSTEM` 또는 불러오기를 누른 사람).
- 경력 사전 리포트가 이 ID를 가리킨다(경력 사전 리포트 · 질문 표를 다시 정할 때 외래 키를 건다. `docs/20261201/` 3.44).

### 4.9 `experienced_applicant_import` — 경력 불러오기 기록

불러오기(정해 둔 시각의 작업 또는 "불러오기" 버튼) 한 번에 한 줄. 화면의 "마지막으로 불러온 때"도 여기서 읽는다.

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `import_id` | VARCHAR2(20 CHAR) | N |  | 불러오기 기록 ID. `EXI` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `EXI2026120500000001`. 시퀀스 `experienced_sequence` | - |
| `import_status` | VARCHAR2(20 CHAR) | N |  | 결과 `RUNNING`(불러오는 중) · `SUCCEEDED`(성공) · `FAILED`(실패) | - |
| `failure_reason` | VARCHAR2(1000 CHAR) | Y |  | 실패한 까닭(뷰에 연결하지 못함 등) | - |
| `received_applicant_count` | NUMBER(10) | Y |  | 받은 지원자 수 | - |
| `new_applicant_count` | NUMBER(10) | Y |  | 새로 받은 지원자 수 | - |
| `existing_applicant_count` | NUMBER(10) | Y |  | 우리 쪽에 이미 있어 건너뛴 지원자 수 | - |
| `untyped_applicant_count` | NUMBER(10) | Y |  | 유형을 정할 수 없는 지원자 수(화면 알림 "유형을 정할 수 없는 지원자 N명") | - |
| `new_attachment_count` | NUMBER(10) | Y |  | 새로 받은 지원자의 첨부파일 수(트랜잭션 뒤에 받는다) | - |
| `received_schedule_count` | NUMBER(10) | Y |  | 받은 면접 일정 수 | - |
| `schedule_alert_count` | NUMBER(10) | Y |  | 면접 일정에서 알린 건수(맞춤 결과가 `MATCHED` 가 아닌 것) | - |
| `finished_at` | TIMESTAMP | Y |  | 끝난 때. 불러오는 중이면 NULL | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`import_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(import_id, '^EXI[0-9]{16}$'))`
  - `CHECK (import_status IN ('RUNNING', 'SUCCEEDED', 'FAILED'))`
  - `CHECK ((import_status = 'RUNNING' AND finished_at IS NULL) OR (import_status <> 'RUNNING' AND finished_at IS NOT NULL))`
- ID 매기기: `'EXI' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(experienced_sequence.NEXTVAL, 8, '0')`.
- 외래 키: 없음(기본사항과는 지원자ID 글자로 잇는다).
- 함수 유니크 인덱스 `running`: `RUNNING` 인 줄은 하나뿐이다. 작업과 버튼이 겹치면 나중 것이 막힌다(409 `IMPORT_RUNNING`).
- 등록아이디: 버튼이면 누른 관리자의 사번, 작업이면 `SYSTEM`. 작업인지 버튼인지는 이것으로 가른다.
- 수는 끝날 때 채운다. 실패하면 그때까지 바꾼 것을 모두 되돌리고(한 트랜잭션), 수는 NULL로 둔다. 첨부파일 받기 · 추출은 트랜잭션이 끝난 뒤 따로 돈다(3절 5번).
- 찾기용 인덱스 `created_at`: 마지막으로 불러온 때 · 기록 목록.

### 4.10 `experienced_applicant_import_result` — 경력 불러오기 결과(지원자별)

불러오기 한 번 × 뷰에 있던 지원자 한 명. 새로 받았는지, 우리 쪽에 이미 있어 건너뛰었는지 남긴다(2026-12-05 사용자 "우리 쪽에 정보가 있는 사람들은 받아오면 안 되니까 그거에 대한 기록이 있으면 좋을 것 같아").

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `import_id` | VARCHAR2(20 CHAR) | N |  | 어느 불러오기인가 → `experienced_applicant_import.import_id` | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `result_code` | VARCHAR2(20 CHAR) | N |  | 결과 `NEW`(새로 받음) · `EXISTS`(우리 쪽에 이미 있어 건너뜀) | - |
| `applicant_name` | VARCHAR2(50 CHAR) | Y |  | 그때 뷰의 이름. 건너뛴 지원자도 목록에서 누구인지 보이게 남긴다 | 성명 |
| `applicant_type` | VARCHAR2(30 CHAR) | Y |  | `NEW` 이면 그때 정한 유형 코드(유형이 없으면 NULL). `EXISTS` 이면 NULL | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`import_id`, `applicant_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (result_code IN ('NEW', 'EXISTS'))`
  - `CHECK (result_code = 'NEW' OR applicant_type IS NULL)`
- 외래 키: `import_id` → `experienced_applicant_import.import_id`.
- 찾기용 인덱스 `applicant_number`: 지원자 한 명이 언제 받혔고 언제 건너뛰어졌는지.
- 유형을 정할 수 없는 새 지원자는 `result_code` = `NEW`, `applicant_type` = NULL 이다(불러오기 기록의 `untyped_applicant_count` 와 같다).
- 결과 코드는 프로그램이 값을 보고 화면에 나누어 보이므로 `CHECK` 를 둔다.

### 4.11 `experienced_interview_schedule` — 경력 면접 일정 **(임시)**

채용 면접 시스템의 뷰가 준 면접 한 건. 지원자 정보와 같은 불러오기에서 받고 화면에서는 보기만 한다. 우리 쪽에서 고치지 않는다(2026-12-14 사용자 결정. 불러올 때마다 덮어쓰므로). 원본: (면접 일정 뷰).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 면접 키. 우리가 만든다. 화면 주소 · Agent 연결 · 면접 방 · 메모 · 평가 · 리포트 · 메일이 이 키를 쓴다(2026-12-05 사용자 "면접 키값을 우리가 만들어 사용하고 채용면접시스템에서 주는 건 기록용으로"). `EIV` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `EIV2026120500000001`. 시퀀스 `experienced_sequence` | - |
| `schedule_number` | VARCHAR2(30 CHAR) | N |  | 채용 면접 시스템의 면접ID. 기록용. 다시 불러올 때 같은 면접을 찾는 데만 쓴다 | 면접ID |
| `applicant_number` | VARCHAR2(20 CHAR) | N |  | 지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자) | 지원자ID |
| `interview_kind_code` | VARCHAR2(30 CHAR) | N |  | 면접 종류 코드. 경력 에이전트의 면접 종류 코드(`agent.interview_kind_code`)와 견준다 | 면접 종류 |
| `start_at` | TIMESTAMP | N |  | 시작 시각(면접일 포함) | 시작 시각 |
| `end_at` | TIMESTAMP | Y |  | 끝 시각(이 시각은 포함하지 않음) | 끝 시각 |
| `place_name` | VARCHAR2(100 CHAR) | Y |  | 장소 | 장소 |
| `agent_id` | VARCHAR2(20 CHAR) | Y |  | 맞춘 에이전트 → `agent.agent_id`. 지원자의 유형 + 면접 종류 코드로 찾는다. 맞추지 못했으면 NULL | - |
| `match_status` | VARCHAR2(20 CHAR) | N |  | 맞춘 결과 `MATCHED`(맞춤) · `DUPLICATE`(같은 지원자의 같은 면접 종류가 이미 있음) · `UNKNOWN_KIND`(그 유형에 없는 면접 종류) · `NO_TYPE`(지원자의 유형을 정하지 못함) · `NO_APPLICANT`(기본사항에 없는 지원자) | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(interview_id, '^EIV[0-9]{16}$'))`
  - `CHECK (match_status IN ('MATCHED', 'DUPLICATE', 'UNKNOWN_KIND', 'NO_TYPE', 'NO_APPLICANT'))`
  - `CHECK ((match_status = 'MATCHED' AND agent_id IS NOT NULL) OR (match_status <> 'MATCHED' AND agent_id IS NULL))`
  - `CHECK (end_at IS NULL OR end_at > start_at)`
- ID 매기기: `'EIV' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(experienced_sequence.NEXTVAL, 8, '0')`.
- 외래 키: `agent_id` → `agent.agent_id`.
- 유니크 인덱스 `source`: 채용 면접 시스템의 면접ID는 겹치지 않는다(지운 줄 포함. 다시 오면 그 줄을 되살린다).
- 함수 유니크 인덱스 `matched`: 지원자 한 명의 한 면접 종류에는 맞춘 일정이 하나뿐이다(둘째부터는 `DUPLICATE`).
- 찾기용 인덱스: `applicant_number`(지원자 팝업), `start_at`(날짜별 일정), `agent_id`(외래 키 칸. 에이전트를 지울 때 "쓰인 곳"을 센다).
- "면접 종류 확인 필요" 알림: `UNKNOWN_KIND` 와 함께, 맞췄지만 그 에이전트가 사용 여부 `N` 이고 켠 적이 없는 일정도 알린다. 저장하지 않고 읽을 때 정한다(2026-12-03 목업과 같다).
- "일정이 없는 지원자"는 이 표에 맞춘 줄이 없는 경력 지원자다. 저장하지 않고 읽을 때 센다.

### 4.12 `experienced_interview_schedule_interviewer` — 경력 면접 일정 × 면접위원 **(임시)**

경력 면접 한 건에 들어가는 면접위원 한 명. 원본: (면접 일정 뷰).

| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |
|---|---|---|---|---|---|
| `interview_id` | VARCHAR2(20 CHAR) | N |  | 어느 면접인가 → `experienced_interview_schedule.interview_id` | 면접ID |
| `employee_number` | VARCHAR2(30 CHAR) | N |  | 면접위원 사번. 이름 · 부서는 저장하지 않고 사용자 표에서 찾는다(없으면 `-`) | 사번 |
| `knox_id` | VARCHAR2(50 CHAR) | Y |  | 녹스아이디 | 녹스아이디 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다 | - |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N |  | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다 | - |
| `updated_at` | TIMESTAMP | N |  | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약:
  - 기본 키 (`interview_id`, `employee_number`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
- 외래 키: `interview_id` → `experienced_interview_schedule.interview_id`.
- 찾기용 인덱스 `employee_number`: 면접위원의 "내 경력 면접" 목록.
- 불러올 때 그 일정의 줄을 실제로 지우고 새로 넣는다.


## 5. 정해지지 않은 것 (12/05부터 이어짐)

1. 실제 뷰의 칸과 우리 칸의 짝, "구분" · "졸업여부"에 실제로 오는 글자.
2. 지원일 칸이 뷰에 있는지(3절 9번).
3. 30일을 관리자가 화면에서 바꾸게 할지.
4. 뷰에서 우리 쪽에 없는 지원자를 고르는 방법(뷰를 모두 읽고 견줄지, 우리 목록을 넘겨 걸러 읽을지).
5. 머리글자 `EXA` · `EXI` · `EIV` 는 임시.

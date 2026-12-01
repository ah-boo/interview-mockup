# DSInterview DB 설계

> 마지막 갱신: 2026-12-01
>
> 설계가 끝난 DB만 적는다. 표를 하나 정할 때마다 1절 · 2절 · 3절을 함께 고친다.
>
> - 형식은 Oracle 기준으로 적는다(PoC와 같은 DB). **시간은 `TIMESTAMP`, 글자는 `VARCHAR2`** 로 쓴다(2026-12-01 사용자 결정). 날짜만 필요한 값도 `TIMESTAMP` 로 둔다. 예 · 아니오 값(사용 여부 등)은 `VARCHAR2(1 CHAR)` 에 `Y` · `N` 으로 저장한다(2026-12-01 사용자 결정. 화면의 Y · N과 같게). 예외: 한글 약 1,300자(4,000바이트)를 넘을 수 있는 긴 글(에세이 · 상세 설명 등)은 `CLOB` 으로 둔다(2026-12-01 사용자 결정). 일이 없는 년월('2024-03')은 시간이 아니므로 `VARCHAR2(7 CHAR)` 글자로 둔다.
> - 지원자 원본(받은 정보)은 **신입 · 경력을 나눠** 저장한다. 들어오는 길(신입은 엑셀, 경력은 채용 시스템)과 키(접수번호 · 지원자ID)와 칸이 다르기 때문이다. 면접 · 질문 · 사전 리포트 · 면접 방 · 리포트는 신입 · 경력 공통의 지원자 표 하나를 가리키게 한다(그 표는 면접 · 질문을 정할 때 설계한다. 2026-12-01 사용자 결정).
> - 표별 설명의 `NULL` 열은 그 칸에 NULL을 허용하는지다. `Y` = 허용, `N` = 반드시 채움(NOT NULL). 값이 없는 것은 "빈칸"이라 하지 않고 `NULL` 이라고 쓴다(2026-12-01 사용자 결정).
> - 표 · 칸 이름은 약어를 쓰지 않는다. 번호 칸은 `id` 라고 쓴다(2026-12-01).
> - 이미 있는 표(사내 유저 표 · 부서 표)는 이 문서에서 설계하지 않는다. 연결하는 모습만 그림에 보인다.
> - **(임시)** 라고 적은 것은 확인을 받기 전에 권장안으로 넣은 것이다. 확인되면 표시를 뗀다.

## 1. ERD

### 1.1 사람과 권한

권한은 개인(사번)이나 부서(부서 코드)에 연결한다. 연결 한 줄은 둘 가운데 하나만 가리킨다. 그림의 `existing_user` · `existing_department` 는 이미 있는 사내 표의 자리이고, 실제 이름과 키 칸은 받아서 고친다 **(임시)**.

```mermaid
erDiagram
    permission ||--o{ permission_assignment : "permission_id"
    existing_user |o--o{ permission_assignment : "employee_number"
    existing_department |o--o{ permission_assignment : "department_code"
    existing_department ||--o{ existing_user : "department_code"

    permission {
        NUMBER id PK
        VARCHAR2 permission_code UK
        VARCHAR2 permission_name
        VARCHAR2 description
        NUMBER sort_order
        VARCHAR2 is_enabled
        TIMESTAMP created_at
        VARCHAR2 created_by
        TIMESTAMP updated_at
        VARCHAR2 updated_by
    }
    permission_assignment {
        NUMBER id PK
        NUMBER permission_id FK
        VARCHAR2 employee_number FK "개인일 때만"
        VARCHAR2 department_code FK "부서일 때만"
        VARCHAR2 grant_source
        TIMESTAMP start_at
        TIMESTAMP end_at
        TIMESTAMP granted_at
        VARCHAR2 granted_by
        TIMESTAMP updated_at
        VARCHAR2 updated_by
    }
    existing_user {
        VARCHAR2 employee_number PK "이미 있는 표"
        VARCHAR2 department_code
    }
    existing_department {
        VARCHAR2 department_code PK "이미 있는 표"
    }
```

### 1.2 신입 지원자 정보 등록

관리자가 올린 엑셀 파일 8개(정보 하나 = 파일 하나)를 받은 구조대로 줄 단위로 저장한다. 줄마다 어느 파일에서 왔는지(`upload_id`)를 남긴다. 기본사항과 나머지 일곱 표는 접수번호(`applicant_number`) 글자로 이어지고, 외래 키는 걸지 않는다(점선). 그림에는 키 칸만 보이고, 칸 전체는 3절에 있다.

```mermaid
erDiagram
    new_grad_applicant_upload ||--o{ new_grad_applicant : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_education : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_course : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_certificate : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_award : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_activity : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_career : "upload_id"
    new_grad_applicant_upload ||--o{ new_grad_applicant_essay : "upload_id"
    new_grad_applicant ||..o{ new_grad_applicant_education : "applicant_number"
    new_grad_applicant ||..o{ new_grad_applicant_course : "applicant_number"
    new_grad_applicant ||..o{ new_grad_applicant_certificate : "applicant_number"
    new_grad_applicant ||..o{ new_grad_applicant_award : "applicant_number"
    new_grad_applicant ||..o{ new_grad_applicant_activity : "applicant_number"
    new_grad_applicant ||..o{ new_grad_applicant_career : "applicant_number"
    new_grad_applicant ||..o| new_grad_applicant_essay : "applicant_number"

    new_grad_applicant_upload {
        NUMBER id PK
        VARCHAR2 information_kind
        VARCHAR2 applicant_type_scope
        VARCHAR2 file_name
        TIMESTAMP uploaded_at
        VARCHAR2 uploaded_by
    }
    new_grad_applicant {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number UK
        VARCHAR2 name
        VARCHAR2 applicant_type
    }
    new_grad_applicant_education {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number
        NUMBER sequence_number
    }
    new_grad_applicant_course {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number
    }
    new_grad_applicant_certificate {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number
    }
    new_grad_applicant_award {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number
        NUMBER sequence_number
    }
    new_grad_applicant_activity {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number
        NUMBER sequence_number
    }
    new_grad_applicant_career {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number
        NUMBER sequence_number
    }
    new_grad_applicant_essay {
        NUMBER id PK
        NUMBER upload_id FK
        VARCHAR2 applicant_number UK
    }
```

## 2. 표 목록

| 표 | 무엇 | 가리키는 표 |
|---|---|---|
| `permission` | 권한의 종류(관리자 · 면접위원) | - |
| `permission_assignment` | 권한을 개인 또는 부서에 연결한 것. 받은 곳 · 기간을 함께 둔다 | `permission`, 사내 유저 표, 사내 부서 표 |
| `new_grad_applicant_upload` | 신입 지원자 파일을 올린 기록(올릴 때마다 한 줄) | - |
| `new_grad_applicant` | 신입 기본사항(지원자당 1줄) | `new_grad_applicant_upload` |
| `new_grad_applicant_education` | 신입 학력사항 | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |
| `new_grad_applicant_course` | 신입 입력과목(수강과목) | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |
| `new_grad_applicant_certificate` | 신입 어학및자격사항 | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |
| `new_grad_applicant_award` | 신입 수상경력 | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |
| `new_grad_applicant_activity` | 신입 대내외활동 | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |
| `new_grad_applicant_career` | 신입 경력사항 | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |
| `new_grad_applicant_essay` | 신입 에세이(지원자당 1줄) | `new_grad_applicant_upload`, `new_grad_applicant`(접수번호) |

## 3. 표별 설명

### 3.1 `permission` — 권한

시스템에서 쓰는 권한의 종류. 화면에서 더하지 않고, 처음 설치할 때 넣는다.

| 칸 | 형식 | NULL | 뜻 |
|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 |
| `permission_code` | VARCHAR2(30 CHAR) | N | 권한 코드. 겹치지 않는다. 프로그램은 이 값으로 권한을 판단한다 |
| `permission_name` | VARCHAR2(100 CHAR) | N | 화면에 보이는 이름 |
| `description` | VARCHAR2(1000 CHAR) | Y | 이 권한으로 할 수 있는 일 |
| `sort_order` | NUMBER(10) | N | 화면에 보이는 순서 |
| `is_enabled` | VARCHAR2(1 CHAR) | N | 사용 여부. `Y` = 사용, `N` = 사용 안 함 |
| `created_at` | TIMESTAMP | N | 만든 때 |
| `created_by` | VARCHAR2(30 CHAR) | Y | 만든 사람의 사번. 설치할 때 넣은 줄은 NULL |
| `updated_at` | TIMESTAMP | Y | 마지막으로 고친 때 |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 마지막으로 고친 사람의 사번 |

- 제약: 기본 키 `id`, 유니크 `permission_code`, `is_enabled IN ('Y', 'N')`.
- 처음 값(설치할 때 넣는다):

  | `permission_code` | `permission_name` | `sort_order` | `description` |
  |---|---|---|---|
  | `ADMIN` | 관리자 | 1 | 에이전트 · 지원자 · 면접 일정 · 시스템 관리를 모두 쓴다 |
  | `INTERVIEWER` | 면접위원 | 2 | 맡은 면접의 사전 리포트 · 질문 · 면접 방 · 리포트를 본다 |

- 코드 값은 PoC와 목업의 역할 값(`ADMIN` · `INTERVIEWER`)과 같게 둔다.
- 권한 종류는 이 둘로 시작한다. 메뉴별 · 구분별처럼 더 잘게 나누는 권한은 필요해지면 줄을 더한다 **(임시)**.

### 3.2 `permission_assignment` — 권한 연결

권한을 **개인 한 명 또는 부서 하나**에 준 기록. 어떤 사람이 가진 권한은 **개인으로 받은 줄과 그 사람의 부서로 받은 줄을 합친 것**이다.

| 칸 | 형식 | NULL | 뜻 |
|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 |
| `permission_id` | NUMBER(19) | N | 준 권한 → `permission.id` |
| `employee_number` | VARCHAR2(30 CHAR) | Y | 받은 사람의 사번 → 사내 유저 표. 개인에게 줄 때만 채운다 **(임시: 키 칸 이름)** |
| `department_code` | VARCHAR2(30 CHAR) | Y | 받은 부서의 코드 → 사내 부서 표. 부서에 줄 때만 채운다 **(임시: 키 칸 이름)** |
| `grant_source` | VARCHAR2(30 CHAR) | N | 어디서 받았나(아래 값) |
| `start_at` | TIMESTAMP | N | 쓰기 시작하는 때 |
| `end_at` | TIMESTAMP | Y | 이때부터 못 쓴다(이 시각은 포함하지 않음). 만료일이 12/18이면 12/19 00:00:00. NULL = 기한 없음 |
| `granted_at` | TIMESTAMP | N | 처음 준 때 |
| `granted_by` | VARCHAR2(30 CHAR) | Y | 준 사람의 사번. 일정으로 받은 줄은 NULL |
| `updated_at` | TIMESTAMP | Y | 마지막으로 고친 때(만료일을 다시 계산했을 때 등) |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 마지막으로 고친 사람의 사번. 일정으로 고친 것은 NULL |

`grant_source` 값:

| 값 | 뜻 | 대상 | `end_at` |
|---|---|---|---|
| `MANUAL` | 관리자가 화면에서 줌 | 개인 또는 부서 | 보통 NULL(기한 없음) |
| `NEW_GRAD_SCHEDULE` | 신입 면접 일정(면접위원 파일)에 들어와 받음 | 개인만 | 만료일(신입 마지막 면접일 + 3일)의 다음 날 00:00:00 |
| `EXPERIENCED_SCHEDULE` | 경력 면접 일정(채용 시스템)에 들어와 받음 | 개인만 | 만료일(경력 마지막 면접일 + 3일)의 다음 날 00:00:00 |

제약:

- 기본 키 `id`.
- **둘 중 하나만**: `employee_number` 와 `department_code` 가운데 정확히 하나만 채운다.
  `CHECK ((employee_number IS NOT NULL AND department_code IS NULL) OR (employee_number IS NULL AND department_code IS NOT NULL))`
- **부서는 관리자가 준 것만**: `CHECK (department_code IS NULL OR grant_source = 'MANUAL')`
- `CHECK (grant_source IN ('MANUAL', 'NEW_GRAD_SCHEDULE', 'EXPERIENCED_SCHEDULE'))`
- `CHECK (end_at IS NULL OR end_at > start_at)`
- 유니크 (`permission_id`, `employee_number`, `department_code`, `grant_source`): 같은 권한을 같은 대상에게 같은 곳에서 두 번 주지 않는다.
- 연결: `permission_id` → `permission.id`, `employee_number` → 사내 유저 표, `department_code` → 사내 부서 표. 외래 키를 걸지는 다른 표와 함께 정한다 **(임시)**.
- 찾기용 인덱스: `employee_number`, `department_code`.

규칙:

1. **권한 확인**: `start_at` ≤ 지금 < `end_at`(NULL이면 끝 없음)인 줄만 센다. 그 사람의 사번으로 된 줄 + 그 사람의 부서 코드로 된 줄을 모두 센다.
2. **부서는 그 부서만** 받는다. 하위 부서는 따로 연결한다 **(임시)**.
3. **면접위원 권한 만료**(2026-11-27 결정)
   - 일정을 받을 때마다 일정에 든 사람의 줄을 받은 곳별로 만들거나 `end_at` 을 다시 계산한다.
   - 신입 줄과 경력 줄이 따로 있으므로, 둘 가운데 늦은 만료일까지 쓸 수 있다.
   - 일정에서 빠진 사람의 줄은 그대로 둔다.
   - "+3일"은 설정 값으로 둔다(PoC `app.grant.days`).
4. **권한 상태는 저장하지 않는다.** 사용 중 · 곧 만료(3일 안) · 회수됨 · 없음은 지금 시각과 `end_at` 으로 계산한다(PoC와 같음).
5. **로그인**: 관리자 권한이 없고 면접위원 줄이 모두 만료됐으면 `GRANT_EXPIRED`, 면접위원 줄이 하나도 없으면 `GRANT_NONE` 으로 막는다(PoC와 같음).
6. **거두기**: 줄을 지우지 않고 `end_at` 을 거둔 시각으로 바꿔 기록을 남긴다.
7. **한 사람이 여러 권한**을 가질 수 있다. 관리자이면서 면접위원 일정에 든 사람은 두 줄이 모두 남고, 화면은 관리자로 보여 준다.
8. **관리자는 한 명 이상**(`LAST_ADMIN`): 지금 쓸 수 있는 관리자를 셀 때 부서로 받은 사람도 센다. 자기 권한은 스스로 바꾸지 못한다(`SELF_ROLE`).
9. **처음 관리자**: 설치할 때 관리자 줄 하나를 넣는다(사번은 그때 정한다).
10. **퇴사한 사람**: 사내 유저 표에 재직 여부가 있으면 그것을 함께 본다. 없으면 관리자가 거둔다 **(임시: 사내 표 확인 필요)**.

PoC와 다른 점:

- PoC는 역할 · 만료일을 사용자 표(`IV_USER_ACCOUNT`의 `ROLE_CODE`, `GRANT_*` 세 칸)에 두었다. 사내 유저 표는 고칠 수 없으므로 이 표로 옮겼다.
- PoC는 일정이 들어오면 사용자를 새로 만든다(`ensureInterviewer`). 여기서는 사용자를 만들지 않고 이 표에 줄을 더한다.
- PoC의 `ROLE_BY` 는 사람 이름 글자이고, 일정으로 받으면 "면접 일정"이라는 글자가 들어간다. 여기서는 사번(`granted_by`)과 받은 곳(`grant_source`)으로 나눴다.
- 부서에 권한 주기는 PoC에 없던 것이다.
- PoC의 담당 직무 코드(`JOB_CODES`)는 가져오지 않았다.
- PoC는 예 · 아니오 값을 숫자 1 · 0(`NUMBER(1)`)으로 저장한다. 여기서는 `Y` · `N` 글자로 저장한다.

### 3.3 `new_grad_applicant_upload` — 신입 지원자 파일을 올린 기록

관리자가 신입 지원자 파일 하나를 올릴 때마다 한 줄. 파일 내용 대신 무엇을 언제 누가 올렸는지 남긴다. 화면(신입 > 지원자 · 질문 > "지원자 파일" 카드)에는 정보마다 가장 최근 줄을 보인다.

| 칸 | 형식 | NULL | 뜻 |
|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 |
| `information_kind` | VARCHAR2(30 CHAR) | N | 어느 정보의 파일인가(아래 값) |
| `applicant_type_scope` | VARCHAR2(20 CHAR) | Y | 올린 범위의 유형(`OPEN` · `INTERN` · `SCHOLARSHIP`). 그 유형 지원자의 줄만 바꾼다. NULL = 전체 |
| `file_name` | VARCHAR2(300 CHAR) | N | 올린 파일 이름 |
| `row_count` | NUMBER(10) | N | 파일에서 읽은 줄 수 |
| `kept_applicant_count` | NUMBER(10) | N | 면접일이 지나 앞의 줄을 그대로 둔 지원자 수 |
| `uploaded_at` | TIMESTAMP | N | 올린 때 |
| `uploaded_by` | VARCHAR2(30 CHAR) | N | 올린 사람의 사번 |

`information_kind` 값:

| 값 | 화면 이름 | 채우는 표 |
|---|---|---|
| `APPLICANT` | 기본사항 | `new_grad_applicant` |
| `EDUCATION` | 학력사항 | `new_grad_applicant_education` |
| `COURSE` | 입력과목 | `new_grad_applicant_course` |
| `CERTIFICATE` | 어학및자격사항 | `new_grad_applicant_certificate` |
| `AWARD` | 수상경력 | `new_grad_applicant_award` |
| `ACTIVITY` | 대내외활동 | `new_grad_applicant_activity` |
| `CAREER` | 경력사항 | `new_grad_applicant_career` |
| `ESSAY` | 에세이 | `new_grad_applicant_essay` |

- 제약: 기본 키 `id`, `CHECK (information_kind IN (위 여덟 값))`, `CHECK (applicant_type_scope IS NULL OR applicant_type_scope IN ('OPEN', 'INTERN', 'SCHOLARSHIP'))`.
- 찾기용 인덱스: (`information_kind`, `uploaded_at`).
- 파일 전체가 거절된 올리기(엑셀이 아님 · 알 수 없는 유형 · 고른 유형과 다른 줄)는 아무것도 바뀌지 않으므로 이 표에도 남기지 않는다.
- 기본사항에 없는 접수번호의 줄 수(화면의 주황 안내)는 저장하지 않고 읽을 때 센다.

### 3.4 신입 지원자 정보 여덟 표의 공통 규칙

`new_grad_applicant` 와 그 아래 일곱 표에 함께 쓰는 것. 칸은 2026-11-26에 받은 신입 지원자 DB 구조(`docs/schema-newgrad-applicant.sql`)를 따르고, 아래만 바꿨다(2026-12-01 사용자 결정).

1. **표 이름**: 경력과 나누기 위해 `new_grad_` 를 앞에 붙였다(받은 이름 `applicant` → `new_grad_applicant`).
2. **칸 이름**: 약어를 풀었다. 엑셀은 한글 머리로 받으므로 이름을 바꿔도 올리는 데 지장이 없다. 받은 이름과의 대응은 표마다 "받은 이름" 열에 적었다.
3. **더한 칸**: 모든 표에 `id`(기본 키)와 `upload_id`(그 줄을 넣은 올리기 → `new_grad_applicant_upload.id`). 받은 구조의 `course_id` · `cert_id` 는 `id` 로 바꿨다.
4. **뺀 칸(블라인드)**: 생년월일, 국적, 병역 8칸(병역사항 · 비대상면제구분 · 면제세부사유 · 군별 · 전역구분 · 전역계급 · 입대일 · 전역일), 학교지역. 엑셀에 있어도 읽지 않고 저장하지 않는다. 사전 리포트에서도 빼는 칸이다(PoC와 같음).
5. **형식**: 날짜 → `TIMESTAMP`, 긴 글(`TEXT`) → `CLOB`, 년월 → `VARCHAR2(7 CHAR)`('YYYY-MM'), 여부 → `VARCHAR2(1 CHAR)` `Y` · `N`, 소수 → `NUMBER(전체 자리, 소수 자리)`, 글자 길이는 받은 구조 그대로 `VARCHAR2(n CHAR)`.
6. **채용 시즌**: 나누지 않는다. 신입 지원자는 한 묶음이다(목업과 같음). 회차가 필요해지면 그때 칸을 더한다.

올리기 규칙:

1. 파일 하나 = 정보 하나. 올리면 `new_grad_applicant_upload` 에 한 줄을 넣고, 그 정보의 표에서 바꿀 줄을 지운 뒤 새 줄을 넣는다(한 트랜잭션).
2. 바꿀 줄: 유형을 고르지 않으면 그 표 전체, 고르면 기본사항에서 그 유형인 지원자의 줄만.
3. **면접일이 지난 지원자의 줄은 지우지 않고 그대로 둔다.** 그 줄의 `upload_id` 도 앞의 것 그대로다. 면접일은 신입 면접 일정 표(다음에 설계)에서 읽는다.
4. 유형 칸은 엑셀의 한글(공채 · 인턴 · 장학생)을 코드로 바꿔 저장한다. 알 수 없는 값이면 파일 전체를 거절하고(400 `APPLICANT_TYPE_INVALID`), 고른 유형과 다른 줄이 있어도 거절한다(400 `APPLICANT_TYPE_MISMATCH`).
5. 나머지 일곱 표는 기본사항에 없는 접수번호의 줄도 받는다(기본사항보다 먼저 올라올 수 있다). 그래서 접수번호에 외래 키를 걸지 않는다.
6. 지원자 목록에는 기본사항에 있는 사람만 나온다.
7. 신입 · 경력 공통의 지원자 표(면접 · 질문 단계에서 설계)는 기본사항을 올릴 때 함께 맞춘다.

### 3.5 `new_grad_applicant` — 신입 기본사항

지원자당 1줄.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | (더함) |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호. 겹치지 않는다 | `applicant_no` |
| `name` | VARCHAR2(50 CHAR) | N | 이름 | `name` |
| `applicant_type` | VARCHAR2(20 CHAR) | N | 유형 코드 `OPEN`(공채) · `INTERN`(인턴) · `SCHOLARSHIP`(장학생) | `applicant_type` |
| `apply_division` | VARCHAR2(50 CHAR) | Y | 지원부문 | `apply_division` |
| `job_group` | VARCHAR2(50 CHAR) | Y | 그룹직군 | `job_group` |
| `job_category` | VARCHAR2(50 CHAR) | Y | 지원직군 | `job_category` |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | `major_field` |
| `hobby_and_skill` | VARCHAR2(200 CHAR) | Y | 취미및특기 | `hobby_skill` |
| `respected_person` | VARCHAR2(100 CHAR) | Y | 존경인물 | `respected_person` |
| `respected_reason` | CLOB | Y | 존경이유 | `respected_reason` |
| `test_type` | VARCHAR2(50 CHAR) | Y | 검사유형 | `test_type` |
| `final_education` | VARCHAR2(50 CHAR) | Y | 최종학력 | `final_education` |
| `apply_education` | VARCHAR2(50 CHAR) | Y | 지원학력 | `apply_education` |
| `main_activities` | CLOB | Y | 주요활동사항 | `main_activities` |

- 제약: 기본 키 `id`, 유니크 `applicant_number`, `CHECK (applicant_type IN ('OPEN', 'INTERN', 'SCHOLARSHIP'))`.
- 유형 코드는 에이전트 설정의 유형 표(다음에 설계)의 코드와 같다.
- 뺀 칸: `birth_date`, `nationality`, `military_status`, `exemption_type`, `exemption_reason`, `military_branch`, `discharge_type`, `discharge_rank`, `enlist_date`, `discharge_date`(3.4의 4).

### 3.6 `new_grad_applicant_education` — 신입 학력사항

지원자당 여러 줄.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | (더함) |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | `applicant_no` |
| `sequence_number` | NUMBER(10) | N | 순서 | `seq` |
| `education_level` | VARCHAR2(30 CHAR) | Y | 학력 | `edu_level` |
| `admission_year_month` | VARCHAR2(7 CHAR) | Y | 입학년월 | `admission_ym` |
| `graduation_year_month` | VARCHAR2(7 CHAR) | Y | 졸업년월 | `graduation_ym` |
| `graduation_status` | VARCHAR2(20 CHAR) | Y | 졸업여부(졸업 · 졸업예정 · 재학 · 중퇴) | `graduation_status` |
| `school_name` | VARCHAR2(100 CHAR) | Y | 학교명 | `school_name` |
| `is_apply_education` | VARCHAR2(1 CHAR) | Y | 지원학력여부 `Y` · `N` | `is_apply_education` |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | `major_field` |
| `major_name` | VARCHAR2(100 CHAR) | Y | 전공명 | `major_name` |
| `college_name` | VARCHAR2(100 CHAR) | Y | 단과대학 | `college_name` |
| `grade_point_maximum` | NUMBER(3,2) | Y | 만점학점 | `gpa_max` |
| `grade_point_earned` | NUMBER(3,2) | Y | 취득학점 | `gpa_earned` |
| `grade_point_converted` | NUMBER(5,2) | Y | 환산학점 | `gpa_converted` |
| `academic_note` | CLOB | Y | 학업과정중특이사항 | `academic_note` |
| `graduate_detail_major` | VARCHAR2(100 CHAR) | Y | 석사이상세부전공 | `grad_detail_major` |
| `graduate_thesis_title` | VARCHAR2(300 CHAR) | Y | 석사이상논문명 | `grad_thesis_title` |
| `advisor` | VARCHAR2(50 CHAR) | Y | 지도교수 | `advisor` |

- 제약: 기본 키 `id`, 유니크 (`applicant_number`, `sequence_number`), `CHECK (is_apply_education IS NULL OR is_apply_education IN ('Y', 'N'))`.
- 뺀 칸: `school_region`(학교지역).

### 3.7 `new_grad_applicant_course` — 신입 입력과목(수강과목)

지원자당 여러 줄. 받은 구조에 순서 칸이 없다.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | `course_id` |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | `applicant_no` |
| `grade_year` | NUMBER(2) | Y | 학년 | `grade_year` |
| `course_year` | NUMBER(4) | Y | 수강년도 | `course_year` |
| `semester` | VARCHAR2(10 CHAR) | Y | 학기 | `semester` |
| `course_type` | VARCHAR2(20 CHAR) | Y | 구분(전공필수 · 전공선택 등) | `course_type` |
| `course_name` | VARCHAR2(100 CHAR) | Y | 전공과목명 | `course_name` |
| `credit` | NUMBER(3,1) | Y | 이수학점(예 3) | `credit` |
| `grade` | VARCHAR2(5 CHAR) | Y | 성적(예 A+) | `grade` |
| `remark` | VARCHAR2(200 CHAR) | Y | 비고 | `remark` |
| `school_name` | VARCHAR2(100 CHAR) | Y | 학교 | `school_name` |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | `major_field` |
| `major_name` | VARCHAR2(100 CHAR) | Y | 전공 | `major_name` |

- 제약: 기본 키 `id`. 찾기용 인덱스 `applicant_number`.

### 3.8 `new_grad_applicant_certificate` — 신입 어학및자격사항

지원자당 여러 줄. 받은 구조에 순서 칸이 없다.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | `cert_id` |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | `applicant_no` |
| `category` | VARCHAR2(20 CHAR) | Y | 구분값(어학 · 자격증) | `category` |
| `certificate_name` | VARCHAR2(100 CHAR) | Y | 자격종류 | `cert_name` |
| `certificate_grade` | VARCHAR2(30 CHAR) | Y | 자격등급 | `cert_grade` |
| `score` | NUMBER(6,1) | Y | 자격취득점수 | `score` |
| `maximum_score` | NUMBER(6,1) | Y | 자격만점 | `max_score` |
| `acquired_at` | TIMESTAMP | Y | 취득일자 | `acquired_date` |
| `certificate_number` | VARCHAR2(50 CHAR) | Y | 취득번호 | `cert_number` |
| `test_location` | VARCHAR2(100 CHAR) | Y | 응시장소 | `test_location` |

- 제약: 기본 키 `id`. 찾기용 인덱스 `applicant_number`.

### 3.9 `new_grad_applicant_award` — 신입 수상경력

지원자당 여러 줄.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | (더함) |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | `applicant_no` |
| `sequence_number` | NUMBER(10) | N | 입력순서 | `seq` |
| `award_type` | VARCHAR2(20 CHAR) | Y | 구분(교내 · 교외) | `award_type` |
| `award_year_month` | VARCHAR2(7 CHAR) | Y | 수상년월 | `award_ym` |
| `award_name` | VARCHAR2(200 CHAR) | Y | 수상명 | `award_name` |
| `award_organization` | VARCHAR2(100 CHAR) | Y | 수상단체 | `award_org` |
| `award_detail` | CLOB | Y | 수상상세설명 | `award_detail` |

- 제약: 기본 키 `id`, 유니크 (`applicant_number`, `sequence_number`).

### 3.10 `new_grad_applicant_activity` — 신입 대내외활동

지원자당 여러 줄.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | (더함) |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | `applicant_no` |
| `sequence_number` | NUMBER(10) | N | 입력순서 | `seq` |
| `category` | VARCHAR2(20 CHAR) | Y | 구분(교내 · 교외) | `category` |
| `activity_type` | VARCHAR2(30 CHAR) | Y | 활동구분(동아리 · 봉사 · 공모전 등) | `activity_type` |
| `start_year_month` | VARCHAR2(7 CHAR) | Y | 시작년월 | `start_ym` |
| `end_year_month` | VARCHAR2(7 CHAR) | Y | 종료년월 | `end_ym` |
| `activity_name` | VARCHAR2(200 CHAR) | Y | 활동명 | `activity_name` |
| `activity_detail` | CLOB | Y | 활동상세설명 | `activity_detail` |

- 제약: 기본 키 `id`, 유니크 (`applicant_number`, `sequence_number`).

### 3.11 `new_grad_applicant_career` — 신입 경력사항

지원자당 여러 줄.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | (더함) |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | `applicant_no` |
| `sequence_number` | NUMBER(10) | N | 경력입력순서 | `seq` |
| `company_name` | VARCHAR2(100 CHAR) | Y | 근무처 | `company_name` |
| `department` | VARCHAR2(100 CHAR) | Y | 부서명 | `department` |
| `position` | VARCHAR2(50 CHAR) | Y | 직위 | `position` |
| `job_duty` | VARCHAR2(100 CHAR) | Y | 직무 | `job_duty` |
| `location` | VARCHAR2(100 CHAR) | Y | 소재지 | `location` |
| `is_intern` | VARCHAR2(1 CHAR) | Y | 인턴여부 `Y` · `N` | `is_intern` |
| `career_detail` | CLOB | Y | 경력상세설명 | `career_detail` |

- 제약: 기본 키 `id`, 유니크 (`applicant_number`, `sequence_number`), `CHECK (is_intern IS NULL OR is_intern IN ('Y', 'N'))`.

### 3.12 `new_grad_applicant_essay` — 신입 에세이

지원자당 1줄. 엑셀이 한 줄에 주제와 글 네 쌍을 담아 오므로 받은 모양대로 둔다.

| 칸 | 형식 | NULL | 뜻 | 받은 이름 |
|---|---|---|---|---|
| `id` | NUMBER(19) | N | 기본 키 | (더함) |
| `upload_id` | NUMBER(19) | N | 넣은 올리기 | (더함) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호. 겹치지 않는다 | `applicant_no` |
| `essay_topic_1` | VARCHAR2(500 CHAR) | Y | 에세이주제1 | `essay_topic1` |
| `essay_1` | CLOB | Y | 에세이1 | `essay1` |
| `essay_topic_2` | VARCHAR2(500 CHAR) | Y | 에세이주제2 | `essay_topic2` |
| `essay_2` | CLOB | Y | 에세이2 | `essay2` |
| `essay_topic_3` | VARCHAR2(500 CHAR) | Y | 에세이주제3 | `essay_topic3` |
| `essay_3` | CLOB | Y | 에세이3 | `essay3` |
| `essay_topic_4` | VARCHAR2(500 CHAR) | Y | 에세이주제4 | `essay_topic4` |
| `essay_4` | CLOB | Y | 에세이4 | `essay4` |

- 제약: 기본 키 `id`, 유니크 `applicant_number`.

### 3.13 신입 지원자 정보 등록에서 PoC와 다른 점

- PoC는 파일 하나를 JSON 덩어리 한 칸에 통째로 넣고(`IV_NG_FILE.ROWS_JSON`), 정보 종류마다 시스템 전체에 한 줄만 둔다. 여기서는 받은 구조대로 줄 단위 표로 둔다. 지원자 한 명을 찾거나 고칠 때 파일 전체를 다시 쓰지 않는다.
- PoC는 같은 정보를 요약한 사본(`IV_CANDIDATE.PROFILE_JSON`)도 저장한다. 여기서는 원본 표만 두고, 요약이 필요하면 원본에서 만든다(공통 지원자 표를 정할 때 다시 본다).
- PoC는 마지막 올리기만 남긴다(`UPLOADED_AT` · `UPLOADED_BY` 는 이름 글자). 여기서는 올릴 때마다 한 줄씩, 사람은 사번으로 남긴다.
- 블라인드 칸을 버리는 것은 PoC와 같다. PoC는 버린 칸의 이름을 따로 적어 두지만(`BLINDED_FIELDS`), 여기서는 버리는 칸이 정해져 있어 적지 않는다.

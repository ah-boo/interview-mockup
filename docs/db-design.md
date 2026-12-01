# DSInterview DB 설계

> 마지막 갱신: 2026-12-01
>
> 설계가 끝난 DB만 적는다. 표를 하나 정할 때마다 1절 · 2절 · 3절을 함께 고친다.
>
> - 형식은 Oracle 기준으로 적는다(PoC와 같은 DB). **시간은 `TIMESTAMP`, 글자는 `VARCHAR2`** 로 쓴다(2026-12-01 사용자 결정). 날짜만 필요한 값도 `TIMESTAMP` 로 둔다. 예 · 아니오 값(사용 여부 등)은 `VARCHAR2(1 CHAR)` 에 `Y` · `N` 으로 저장한다(2026-12-01 사용자 결정. 화면의 Y · N과 같게).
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

## 2. 표 목록

| 표 | 무엇 | 가리키는 표 |
|---|---|---|
| `permission` | 권한의 종류(관리자 · 면접위원) | - |
| `permission_assignment` | 권한을 개인 또는 부서에 연결한 것. 받은 곳 · 기간을 함께 둔다 | `permission`, 사내 유저 표, 사내 부서 표 |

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

# 1. 시스템 관리

> 2026-12-14 사용자 결정 "제안대로". 기준은 목업 시스템 관리(`features/admin/`: 사용자와 권한 · AI 모델 · 시스템 상태 · 질문 은행 · 코드 관리)와 `mocks/server.js` 의 `/admin/*` · `/codes` · `/question-bank` 경로다.
> 12/04 설계(`idea-db-20261212` 브랜치 `docs/20261204/system-db.md` · `docs/20261204/codes.md`)를 이어 쓰고, 아래 "12/04와 다른 점"만 바꿨다. 모든 표는 공통 규칙(`common-rules.md`)을 따른다.

## 1. 구성

| 표 | 화면 | 비고 |
|---|---|---|
| 사내 `USERS` · `DEPARTMENT` | 사용자 · 부서 | 읽기만 한다. 우리 쪽에 사용자 표를 두지 않는다 |
| `permission_assignment` | 사용자와 권한 | 권한을 사람 또는 부서에 준 기록 |
| `question_bank` | 질문 은행 | 에이전트마다 자주 쓰는 질문 |
| `common_code_group` · `common_code` | 코드 관리 | 값 목록(코드 그룹)과 값(코드) |

- AI 모델 · 시스템 상태 탭은 보기만 하는 화면이라 표가 없다(서버가 그때 모아 준다).
- 저녁 자동 생성의 설정은 서버 설정 파일에 둔다(`new-grad-generation.md` 6-3).
- AI 작업 대기열 표는 두지 않는다(공통 규칙 A9).

### 1.1 사내 표 (읽기만)

| 표 | 칸 | 뜻 |
|---|---|---|
| `DEPARTMENT` | `DEPT_CODE` · `DEPT_NAME` | 부서코드 · 부서명 |
| `USERS` | `EMP_NO` · `KNOX_ID` · `DEPT_CODE` · `DEPT_NAME` · `NAME` · `MAIL` | 사번 · 녹스아이디 · 부서 · 이름 · 메일 주소(칸 이름 확인 필요) |

- 우리 표의 사번 칸은 `USERS.EMP_NO`, 부서 칸은 `DEPARTMENT.DEPT_CODE` 를 가리킨다. 외래 키는 걸지 않는다.
- 이름 · 부서는 읽을 때 `USERS` 에서 찾는다. 없으면(퇴사 등) `-`.
- 로그인: 사내 인증으로 들어온 사번이 `USERS` 에 있고 쓸 수 있는 권한 줄이 있어야 들어온다(없으면 403 `GRANT_NONE`).

## 2. 12/04와 다른 점

1. **권한 종류 표(`permission`)를 없앴다.** 줄이 둘(`ADMIN` · `INTERVIEWER`)로 고정이고 화면에서 더하지 않는다. 권한 연결의 `permission_code` 는 `CHECK` 로 둘만 받고, 화면 이름은 새 코드 그룹 `PERMISSION`(권한)에서 읽는다(공통 규칙 A7).
2. **코드 그룹 둘을 뺐다**: `NEW_GRAD_APPLICANT_TYPE_RULE`(신입 유형 판정, 4번 파트) · `NEW_GRAD_INTERVIEW_KIND`(신입 면접 종류, 5번 파트). 함께 고친 것: `GENERATION_CAUSE` 는 `creation_cause` 칸에만 쓴다(다시 만들 까닭 칸을 뺐다), `APPLICANT_TYPE` 을 쓰는 신입 칸은 `new_grad_recruitment.applicant_type` 이다(신입 지원자 표에서 옮겼다).
3. **코드 관리에도 동시에 고치기를 막는다**(공통 규칙 B2): 코드를 고치거나(`PATCH`) 순서를 바꿀 때(`PUT …/codes/order`) 화면이 읽어 온 수정일을 보낸다. 순서 바꾸기는 그룹 줄의 `updated_at` 으로 가린다(순서를 바꾸면 그룹 줄의 수정 칸도 바꾼다). 다르면 409 `CODE_CHANGED` **(임시: 코드)**.
4. **코드 목록 전체는 경력 파트(7 ~ 9)를 마친 뒤 다시 맞췄다**(2026-12-14 사용자 "제안대로"): 그룹 29개. `codes.md`.

## 3. 권한 규칙 (12/04 그대로)

1. **권한 확인**: `start_at` ≤ 지금 < `end_at`(NULL이면 끝 없음)인 줄만 센다. 그 사람의 사번 줄 + 그 사람의 부서 줄을 합친다.
2. **관리자 권한**은 관리자가 화면에서 개인 또는 부서에 준다(`MANUAL`). **면접위원 권한은 일정으로만 생긴다**(신입 면접위원 일정 · 경력 면접 일정). 관리자가 면접위원 권한을 손으로 주지 않는다.
3. **면접위원 권한 만료**: 일정을 받을 때마다 받은 곳별로 줄을 만들거나 `end_at` 을 다시 계산한다. 만료일 = 그 사람의 마지막 면접일 + 3일(설정 값)의 다음 날 0시. 신입 줄과 경력 줄이 따로라 늦은 쪽까지 쓴다. 일정으로 넣은 줄의 등록 · 수정아이디는 `SYSTEM`.
4. **만료 · 거두기는 줄을 지운다**(공통 규칙 A5의 예외): 매일 0시 작업이 `end_at` ≤ 지금인 줄을 지운다. 관리자가 거두면 그 자리에서 지운다.
5. **권한 상태는 저장하지 않는다**: 사용 중 · 곧 만료(3일 안) · 없음은 지금 시각과 `end_at` 으로 계산한다.
6. **관리자는 한 명 이상**(409 `LAST_ADMIN`), 자기 권한은 스스로 바꾸지 못한다(409 `SELF_ROLE`). 부서로 받은 관리자도 센다.
7. 한 사람이 여러 권한을 가질 수 있다. 관리자이면서 일정에 든 사람은 관리자로 보인다.

## 4. 표별 칸

### 4.1 `permission_assignment` — 권한 연결

권한을 개인 한 명 또는 부서 하나에 준 기록. 어떤 사람이 가진 권한은 개인으로 받은 줄과 그 사람의 부서로 받은 줄을 합친 것이다. 규칙은 2절.

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `permission_assignment_id` | VARCHAR2(20 CHAR) | N |  | 권한 연결 ID. `PMA` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `PMA2026120500000001`. 공용 시퀀스 `common_sequence` |
| `permission_code` | VARCHAR2(30 CHAR) | N |  | 준 권한 (`ADMIN` · `INTERVIEWER`. 이름은 코드 그룹 `PERMISSION`) |
| `employee_number` | VARCHAR2(30 CHAR) | Y |  | 받은 사람의 사번 → 사내 `USERS.EMP_NO`(외래 키 없음). 개인에게 줄 때만 |
| `department_code` | VARCHAR2(30 CHAR) | Y |  | 받은 부서의 코드 → 사내 `DEPARTMENT.DEPT_CODE`(외래 키 없음). 부서에 줄 때만 |
| `grant_source` | VARCHAR2(30 CHAR) | N |  | 받은 곳 `MANUAL`(관리자가 줌) · `NEW_GRAD_SCHEDULE`(신입 일정) · `EXPERIENCED_SCHEDULE`(경력 일정). 코드 그룹 `GRANT_SOURCE` |
| `start_at` | TIMESTAMP | N |  | 쓰기 시작하는 때 |
| `end_at` | TIMESTAMP | Y |  | 이때부터 못 쓴다(이 시각은 포함하지 않음). 만료일이 12/18이면 12/19 00:00:00. NULL = 기한 없음 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 관리자의 사번. 설치할 때 · 일정으로 넣은 줄은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 처음 넣을 때는 등록아이디와 같다 |
| `updated_at` | TIMESTAMP | N |  | 수정일. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`permission_assignment_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(permission_assignment_id, '^PMA[0-9]{16}$'))`
  - `CHECK ((employee_number IS NOT NULL AND department_code IS NULL) OR (employee_number IS NULL AND department_code IS NOT NULL))`
  - `CHECK (department_code IS NULL OR grant_source = 'MANUAL')`
  - `CHECK (grant_source IN ('MANUAL', 'NEW_GRAD_SCHEDULE', 'EXPERIENCED_SCHEDULE'))`
  - `CHECK (end_at IS NULL OR end_at > start_at)`
- ID 매기기: `'PMA' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(common_sequence.NEXTVAL, 8, '0')`.
- 외래 키: `permission_code` (`ADMIN` · `INTERVIEWER`. 이름은 코드 그룹 `PERMISSION`).
- 유니크 인덱스 `target`: 같은 권한을 같은 대상에게 같은 곳에서 두 번 주지 않는다(빈 칸은 `-` 로 센다).
- 찾기용 인덱스: `employee_number`(로그인 · 내 권한), `department_code`(부서 권한). 권한 코드로 찾는 일은 `target` 인덱스가 맡는다.
- 만료 · 거두기는 줄을 실제로 지운다(지움 표시를 쓰지 않는 예외. 2026-12-02 사용자 결정 "회수를 시키는 게 맞다"). 그래서 삭제 유무는 늘 `N` 이다.

### 4.2 `question_bank` — 질문 은행

시스템 관리 > 질문 은행. 면접에서 자주 쓰는 질문을 에이전트마다 모아 둔다. 그 에이전트를 쓰는 면접에서 면접위원이 이 질문을 말하면 알아본다. 에이전트의 질문 유형으로 만드는 질문과는 따로다(2026-12-05 사용자 "권장안대로").

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `question_bank_id` | VARCHAR2(20 CHAR) | N |  | 질문 은행 ID. `QBK` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 `QBK2026120500000001`. 공용 시퀀스 `common_sequence` |
| `agent_id` | VARCHAR2(20 CHAR) | N |  | 어느 에이전트의 면접에서 쓰는가 → `agent.agent_id`. 고를 때는 사용 여부 · 면접 AI 사용 여부가 모두 `Y` 인 에이전트만 |
| `job_field` | VARCHAR2(30 CHAR) | N |  | 분야(예 SW · AI · HW). 코드 그룹 `QUESTION_BANK_FIELD`. 관리자가 코드 관리에서 더한다 |
| `category` | VARCHAR2(50 CHAR) | Y |  | 분류(예 CS기초). 관리자가 자유롭게 적는다 |
| `question_text` | VARCHAR2(1000 CHAR) | N |  | 질문 글 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 관리자의 사번. 설치할 때 · 일정으로 넣은 줄은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 처음 넣을 때는 등록아이디와 같다 |
| `updated_at` | TIMESTAMP | N |  | 수정일. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`question_bank_id`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(question_bank_id, '^QBK[0-9]{16}$'))`
- ID 매기기: `'QBK' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(common_sequence.NEXTVAL, 8, '0')`.
- 외래 키: `agent_id` → `agent.agent_id`.
- 함수 유니크 인덱스 `text`: 같은 에이전트 안에서 지우지 않은 질문 글이 겹치지 않는다(409 `BANK_QUESTION_EXISTS` **(임시)**).
- 찾기용 인덱스 `agent_id`: 에이전트별 목록 · 에이전트를 지울 때 "쓰인 곳" 세기 · 외래 키 칸.
- 분야에는 `CHECK` 를 두지 않는다(프로그램이 값을 보고 동작하지 않는다. 관리자가 코드를 더한다).
- 지우면 지움 표시한다.

### 4.3 `common_code_group` — 코드 그룹

시스템 관리 > 코드 관리의 왼쪽 목록. 그룹 하나가 값 목록 하나다(예: 질문 생성 결과). 처음 줄은 설치할 때 넣고(5절), 그 뒤에는 관리자가 화면에서 그룹을 더한다. 구조 · 규칙은 `docs/20261201/db-design.md` 3.59 그대로이고 끝 다섯 칸만 새 규칙으로 맞췄다(2026-12-05 사용자 "새 규칙대로").

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `group_code` | VARCHAR2(30 CHAR) | N |  | 그룹 코드. 기본 키. 영문 대문자로 시작하고 영문 대문자 · 숫자 · 밑줄만(예 `QUESTION_RESULT`). 관리자가 더할 때 적고 바꾸지 않는다(코드가 이 값으로 그룹을 가리킨다) |
| `group_name` | VARCHAR2(100 CHAR) | N |  | 그룹 이름(예: 질문 생성 결과). 지우지 않은 그룹끼리 겹치지 않는다 |
| `description` | VARCHAR2(1000 CHAR) | Y |  | 어디에 쓰는지. 추가 내용 칸을 쓰는 그룹은 칸마다 무엇을 적는지도 적는다(예 "추가 내용 1 = 구분") |
| `sort_order` | NUMBER(10) | N |  | 목록 순서. 화면에서 더한 그룹은 맨 아래 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 관리자의 사번. 설치할 때 · 일정으로 넣은 줄은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 처음 넣을 때는 등록아이디와 같다 |
| `updated_at` | TIMESTAMP | N |  | 수정일. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`group_code`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(group_code, '^[A-Z][A-Z0-9_]*$'))`
  - `CHECK (sort_order >= 1)`
- 외래 키: 없음.
- 함수 유니크 인덱스 `name`: 지우지 않은 그룹끼리 이름이 겹치지 않는다(409 `CODE_GROUP_NAME_TAKEN`).
- 그룹 코드는 지운 그룹과도 겹치지 않는다(기본 키). 지운 그룹의 코드를 다시 쓰지 않는다.
- 화면에서 그룹을 고치거나 지우지 않는다(`docs/20261201/db-design.md` 3.59 규칙 4). 그래서 삭제 유무는 지금 늘 `N` 이고, 수정아이디 · 수정일은 등록과 같다. 지우기 · 고치기를 두게 되면 이 칸을 쓴다.
- 그룹을 더할 때의 확인과 오류(`CODE_GROUP_CODE_REQUIRED` 등)는 `docs/20261201/db-design.md` 3.59 규칙 1 ~ 3 그대로다.

### 4.4 `common_code` — 코드

그룹 안의 값 하나. 시스템 관리 > 코드 관리의 오른쪽 표. 다른 표에는 코드 값(`code`)이 글자로 저장되고, 화면은 이 표에서 이름 · 순서 · 배지 색을 읽어 붙인다. 구조 · 규칙은 `docs/20261201/db-design.md` 3.60 그대로이고 끝 다섯 칸만 새 규칙으로 맞췄다(2026-12-05 사용자 "새 규칙대로").

| 칸 | 형식 | NULL | 기본값 | 뜻 |
|---|---|---|---|---|
| `group_code` | VARCHAR2(30 CHAR) | N |  | 어느 그룹인가 → `common_code_group.group_code` |
| `code` | VARCHAR2(30 CHAR) | N |  | 코드 값. 다른 표에 저장되는 값(예 `FALLBACK`). 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄만. 관리자가 더할 때 적고 바꾸지 않는다 |
| `code_name` | VARCHAR2(100 CHAR) | N |  | 화면에 보이는 이름(예: 대체 질문). 그룹 안에서 겹치지 않는다 |
| `description` | VARCHAR2(1000 CHAR) | Y |  | 어떤 때 쓰는지 |
| `extra_value_1` | VARCHAR2(1000 CHAR) | Y |  | 추가 내용 1. 무엇을 적는지는 그룹의 설명을 따른다. 쓰지 않으면 NULL |
| `extra_value_2` | VARCHAR2(1000 CHAR) | Y |  | 추가 내용 2 |
| `extra_value_3` | VARCHAR2(1000 CHAR) | Y |  | 추가 내용 3 |
| `badge_tone` | VARCHAR2(30 CHAR) | Y |  | 상태 배지의 점 색. 코드 그룹 `STATUS_COLOR`(상태 배지 색)의 코드(예 `RED`). 화면은 그 코드의 추가 내용 1 · 2(RGB)로 점을 칠한다. NULL이면 점 없이 글자만 보인다 (결정, 2026-12-06 사용자 "권장쪽으로 수정하자"). 이름 배지 색(페르소나)은 이 칸이 아니라 코드 그룹 `BADGE_COLOR` 다 |
| `sort_order` | NUMBER(10) | N |  | 그룹 안의 순서. 1부터 |
| `is_enabled` | VARCHAR2(1 CHAR) | N | `'Y'` | 사용 여부. `N` 이면 새로 고를 수 없다. 이미 저장된 값의 이름은 그대로 보인다 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | `'N'` | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) |
| `created_by` | VARCHAR2(30 CHAR) | N |  | 등록아이디. 넣은 관리자의 사번. 설치할 때 · 일정으로 넣은 줄은 `SYSTEM` |
| `created_at` | TIMESTAMP | N |  | 등록일 |
| `updated_by` | VARCHAR2(30 CHAR) | N |  | 수정아이디. 처음 넣을 때는 등록아이디와 같다 |
| `updated_at` | TIMESTAMP | N |  | 수정일. 처음 넣을 때는 등록일과 같다 |

- 제약:
  - 기본 키 (`group_code`, `code`)
  - `CHECK (is_deleted IN ('Y', 'N'))`
  - `CHECK (REGEXP_LIKE(code, '^[A-Z0-9][A-Z0-9_]*$'))`
  - `CHECK (sort_order >= 1)`
  - `CHECK (is_enabled IN ('Y', 'N'))`
- 외래 키: `group_code` → `common_code_group.group_code`.
- 함수 유니크 인덱스 `name`: 그룹 안에서 지우지 않은 코드끼리 이름이 겹치지 않는다.
- 기본 키가 그룹 코드로 시작하므로 외래 키 칸(`group_code`) 인덱스를 따로 두지 않는다.
- **코드는 지우지 않고 사용을 끈다**(`is_enabled = 'N'`, 2026-12-03 사용자 결정). 다른 표에 이미 저장된 값의 이름을 계속 보여야 하기 때문이다. 그래서 삭제 유무는 늘 `N` 이다.
- 다른 표의 코드 칸에서 이 표로 외래 키를 걸지 않는다. 프로그램이 값을 보고 동작하는 칸은 그 표의 `CHECK` 로 막고, 나머지는 서버가 저장할 때 "그 그룹에 있고 사용 중인 코드인가"를 본다(`codes.md` 0절).
- 코드를 더하거나 고칠 때의 확인과 오류는 `docs/20261201/db-design.md` 3.60 규칙 그대로다.
- **배지 색은 색 코드를 가리킨다 (결정, 2026-12-06 사용자 "권장쪽으로 수정하자")**: 실제 색(RGB)은 코드 그룹 `STATUS_COLOR` 의 코드 줄에만 있다. 관리자가 그 색의 RGB를 고치면 그 색을 쓰는 배지가 모두 바뀐다. 전에는 `brand` 등 일곱 이름을 `CHECK` 로 막고 RGB는 화면 프로그램에 두었다. 지금은 `CHECK` 를 두지 않고, 서버가 저장할 때 "`STATUS_COLOR` 에 있고 사용 중인 코드인가"를 본다(사용을 끈 색은 새로 고를 수 없고, 이미 그 색인 코드는 그대로 보인다). `STATUS_COLOR` 자기 코드의 이 칸은 NULL이다. 이름 배지 색을 따로 두는 까닭은 `codes.md` 2.29.


## 5. 처음 값

설치할 때 `SYSTEM` 으로 넣는다.

- 처음 관리자: 권한 연결 한 줄(`ADMIN`, `MANUAL`, 기한 없음). 사번은 설치할 때 정한다.
- 질문 은행: 없다.
- 코드 그룹 · 코드: 12/04 목록에서 2절 2번의 둘을 빼고 `PERMISSION`(권한: `ADMIN` 관리자 · `INTERVIEWER` 면접위원, 프로그램이 봄 Y)을 더한다. 전체 목록은 `codes.md`(그룹 29개).

## 6. 정해지지 않은 것

1. 사내 `USERS` 의 메일 칸 이름, 재직 여부를 알 방법, 사내 표를 읽는 방법(뷰 · 시노님 · DB 링크).
2. 질문 은행을 면접 방에서 알아본 기록을 남길지(Agent 쪽 일).
3. 머리글자 `PMA` · `QBK`, 질문 은행 분야 코드의 처음 값(SW · AI · HW)은 임시.

## 7. 임의로 정한 것

- 코드 관리의 동시에 고치기 오류 코드 `CODE_CHANGED` 와, 순서 바꾸기를 그룹 줄의 수정일로 가리는 방식.
- 새 코드 그룹 이름 `PERMISSION`.

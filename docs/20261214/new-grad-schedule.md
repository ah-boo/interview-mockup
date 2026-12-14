# 5. 신입 면접 일정

> 2026-12-14 사용자 결정 "제안대로". 기준은 목업 신입 > 면접 일정 탭(`features/newgrad/Schedule*.vue`)과 `mocks/server.js` 의 `/new-grad/seasons/{시즌}/schedule*` 경로다.
> 표와 칸은 12/04 설계(`idea-db-20261212` 브랜치 `docs/20261204/new-grad-schedule-db.md`, 업로드 항목 목록의 "면접" 절로 정한 것)를 이어 쓰고, 아래 "12/04와 다른 점"만 바꿨다.
> 모든 표는 공통 규칙(`common-rules.md`)을 따른다.

## 1. 구성

표 3개. 모두 채용 시즌(`new_grad_recruitment`) 아래에 있다.

| # | 표 | 화면 이름 | 채우는 것 | 기본 키 |
|---|---|---|---|---|
| 1 | `new_grad_interviewer_group` | 평가위원조 | 조 하나에 한 줄(면접일) | (`recruitment_id`, `interview_kind_code`, `group_code`) |
| 2 | `new_grad_applicant_schedule` | 지원자 일정 | 지원자 일정 파일 · 조 고치기 | (`recruitment_id`, `interview_kind_code`, `applicant_number`) |
| 3 | `new_grad_interviewer_schedule` | 면접위원 일정 | 면접위원 파일 · 조 고치기 | (`recruitment_id`, `interview_kind_code`, `group_code`, `employee_number`) |

- 세 표 모두 채용 시즌으로 외래 키를 건다. 서로는 (시즌, 면접 종류, 조 코드), 신입 지원자 표와는 (시즌, 접수번호) 글자로 잇는다(외래 키 없음). 신입 지원자 표에 없는 접수번호도 받는다(파일 올리는 순서를 자유롭게).
- 신입에는 "면접 한 건" 표를 두지 않는다. 면접 한 건 = 지원자 일정 한 줄, 그 면접의 면접위원 = 같은 조의 면접위원 일정.
- 면접 종류의 에이전트: 시즌의 유형(`new_grad_recruitment.applicant_type`) + `interview_kind_code` 로 `agent` 한 줄을 찾는다(`track` = `NEW_GRAD`).

## 2. 12/04와 다른 점

1. **다시 올리면 그 시즌 · 그 면접 종류의 일정 전체를 바꾼다**(면접일이 지난 조만 그대로). "파일에 든 유형만 바꾸기"는 없앴다. 12/14 목업과 같다. 시즌에 유형이 하나뿐이다.
2. **코드 그룹 `NEW_GRAD_INTERVIEW_KIND` 를 없앴다.** 면접 종류 이름은 에이전트 표(`agent.interview_kind_name`)에서 읽는다. 같은 이름을 두 곳에서 관리하지 않기 위해서다. 일정 칸이 인성 · 직무 둘뿐이라 `interview_kind_code` 의 `CHECK (IN ('PERSONALITY', 'JOB'))` 는 둔다.

## 3. 규칙

### 3.1 올리기 · 다시 올리기

1. **일정 파일은 네 칸**: 면접 종류(인성 `PERSONALITY` · 직무 `JOB`) × 파일(지원자 일정 `APPLICANT` · 면접위원 `INTERVIEWER`). 면접 종류는 파일 안의 열이 아니라 **파일을 넣은 칸이 정한다**. 같은 조 코드(A1)라도 인성 A1과 직무 A1은 다른 조다.
2. 마감한 시즌에는 올릴 수 없다(409 `SEASON_CLOSED`).
3. **다시 올리면 지우고 새로 넣는다**: 한 트랜잭션에서 그 시즌 · 그 면접 종류의 지원자 일정(또는 면접위원 일정) 줄을 실제로 지우고 파일의 줄을 넣는다. 다른 면접 종류 · 다른 파일 칸의 줄은 건드리지 않는다. 지원자 일정을 올릴 때는 평가위원조 줄도 맞춘다(새 조는 넣고, 면접일을 고친다).
4. **면접일이 지난 조는 그대로 둔다**: 그 조의 줄을 지우지 않고, 파일에 그 조가 있어도 바꾸지 않는다. 몇 조를 그대로 두었는지는 올린 답에 준다(`keptGroups`).
5. **올린 기록은 따로 남기지 않는다**: 네 칸의 "누가 언제 올렸나"는 그 시즌 · 그 칸의 표에서 등록일이 가장 늦은 줄로 보인다. 줄이 없으면 "올리지 않음".

### 3.2 평가위원조 · 면접일

1. 조의 면접일은 지원자 일정 파일의 "면접일자"에서 정한다. 한 조에 다른 면접일이 섞이면 파일을 거절한다.
2. 면접위원 파일에만 있는 조는 면접일 NULL로 받는다. 지원자 일정이 들어오면 채운다. 이런 조의 면접위원에게는 아직 면접위원 권한을 주지 않는다.
3. **잠김**: 면접일이 오늘보다 앞인 조는 고칠 수 없다(409 `SCHEDULE_LOCKED`). 오늘의 조는 고칠 수 있다. 잠김은 저장하지 않고 읽을 때 정한다.
4. **마감일 다시 계산**: 일정을 올리거나 조를 고치면 채용 시즌의 `closed_at` 을 가장 늦은 면접일 다음 날 00:00으로 다시 넣는다(없으면 NULL).
5. **동시에 고치기**(공통 규칙 B2): 화면이 조를 읽을 때의 평가위원조 `updated_at` 을 보내고, 다르면 409 `SCHEDULE_CHANGED` "다른 사람이 먼저 고쳤습니다. 다시 읽어 주세요."

### 3.3 조 고치기

1. `PUT …/schedule/groups/{면접 종류}/{조 코드}`: `{ updatedAt, sourceUpdatedAt, interviewers[{ employeeNo }], applicants[접수번호] }`. 그 조의 지원자 · 면접위원 줄을 지우고 새로 넣는다. 평가위원조의 수정 칸을 바꾼다.
2. **다른 조에서 지원자 옮겨 오기**: 지원자는 면접 종류마다 한 조에만 있으므로 원래 조에서 빼고, 남은 지원자의 순번을 1부터 다시 매긴다. 두 조 모두 수정 칸을 바꾸고, 화면이 보낸 두 조의 수정일 가운데 하나라도 다르면 409 `SCHEDULE_CHANGED`. 원래 조가 잠겼으면 409 `SCHEDULE_LOCKED`.
3. 한 면접위원이 여러 조에 들어갈 수 있다(같은 날이어도. 2026-12-03 현업 요청). 같은 조 안에서 사번이 겹치는 것만 막는다.
4. 일정이 바뀌면 면접위원 권한의 만료일(1번 파트 시스템 관리)과 채용 시즌의 마감일을 함께 맞춘다.

### 3.4 그 밖

- 채용 시즌을 지우면 세 표의 그 시즌 줄도 지움 표시한다.
- 엑셀 내려받기는 올리는 양식과 같은 열로 만든다. 저장하지 않은 칸(평가위원번호 · 구분 · 회사명 등)은 넣지 않는다.

## 4. 표별 칸

### 4.1 `new_grad_interviewer_group` — 평가위원조

조 하나에 한 줄. 조의 면접일을 둔다. 동시 수정은 이 줄의 `updated_at` 으로 막는다(3.2의 5번). 조에서 지원자를 모두 빼도 조는 남는다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-applicant.md` 4.1) | - |
| `interview_kind_code` | VARCHAR2(30 CHAR) | N | 면접 종류 코드 `PERSONALITY`(인성 면접) · `JOB`(직무 면접). 이름은 에이전트 표에서 읽는다(시즌의 유형 + 이 코드 = 에이전트 하나). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정) | (넣은 칸) |
| `group_code` | VARCHAR2(30 CHAR) | N | 평가위원조 코드. 같은 시즌 · 같은 면접 종류 안에서 겹치지 않는다(인성 A1과 직무 A1은 다른 조) | 평가위원조 |
| `interview_at` | TIMESTAMP | Y | 면접일(그날 00:00). 지원자 일정 파일의 면접일자에서 정한다. 면접위원 파일만 들어와 아직 모르면 NULL | 면접일자 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `interview_kind_code`, `group_code`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (interview_kind_code IN ('PERSONALITY', 'JOB'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`.
- 다른 표와는 (`recruitment_id`, `interview_kind_code`, `group_code`) 글자로 잇는다(외래 키 없음).

### 4.2 `new_grad_applicant_schedule` — 지원자 일정

원본 파일: 임원면접(지원자)(10개). 지원자 한 명이 면접 종류마다 어느 조의 몇 번째인지. 지원자 일정 파일(임원면접(지원자))과 화면의 조 고치기가 채운다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-applicant.md` 4.1) | - |
| `interview_kind_code` | VARCHAR2(30 CHAR) | N | 면접 종류 코드 `PERSONALITY`(인성 면접) · `JOB`(직무 면접). 이름은 에이전트 표에서 읽는다(시즌의 유형 + 이 코드 = 에이전트 하나). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정) | (넣은 칸) |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호. 같은 시즌 · 같은 면접 종류 안에서 겹치지 않는다(지원자는 면접 종류마다 한 조) | 접수번호 |
| `group_code` | VARCHAR2(30 CHAR) | N | 평가위원조 코드 | 평가위원조 |
| `interview_order` | NUMBER(5) | N | 조 안의 순번(1부터). 파일의 "평가조"로 본다 **(확인 필요)** | 평가조 |
| `time_slot` | VARCHAR2(10 CHAR) | Y | 시각. 파일의 글자 "오전" · "오후"를 그대로 저장한다(2026-12-04 사용자 결정). 다른 글자면 파일을 거절한다(400 `TIME_SLOT_INVALID` **(임시)**). 빈 칸은 NULL. 화면에는 내지 않고 엑셀로 돌려줄 때 그대로 쓴다 | 시각 |
| `file_applicant_name` | VARCHAR2(50 CHAR) | Y | 파일에 적힌 이름. 신입 지원자 표에 그 접수번호가 없을 때만 화면 · 내려받는 엑셀에 쓴다. 조 고치기로 넣은 지원자는 NULL | 한글성명 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `interview_kind_code`, `applicant_number`), 유니크 (`recruitment_id`, `interview_kind_code`, `group_code`, `interview_order`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (interview_kind_code IN ('PERSONALITY', 'JOB'))`, `CHECK (time_slot IS NULL OR time_slot IN ('오전', '오후'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`.
- 유니크 (`recruitment_id`, `interview_kind_code`, `group_code`, `interview_order`): 조 안에서 순번이 겹치지 않는다. 조로 찾을 때도 쓰인다.
- 신입 지원자 표와는 (채용 시즌, 접수번호), 평가위원조와는 (채용 시즌, 면접 종류, 조 코드) 글자로 잇는다. 신입 지원자 표에 없는 접수번호도 받는다.
- 저장하지 않는 원본 항목:
  - NO.: 줄 번호라 저장하지 않는다
  - 부문 · 직군 · 전공계열: 저장하지 않는다. 화면 · 내려받는 엑셀은 신입 지원자 표 · 기본사항 표와 (시즌, 접수번호)로 이어 읽는다. 기본사항에 없는 지원자는 비어 보인다(결정, 2026-12-05 사용자 "지원자 디비랑 동일한 정보가 있기 때문에 따로 저장할 필요가 없을 듯")
  - 면접일자: 평가위원조 표에 둔다(조마다 하나)

### 4.3 `new_grad_interviewer_schedule` — 면접위원 일정

원본 파일: 면접위원(면접관)(14개). 면접위원 한 명이 면접 종류마다 어느 조에 들었는지. 면접위원 파일(면접위원(면접관))과 화면의 조 고치기가 채운다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(`new-grad-applicant.md` 4.1) | - |
| `interview_kind_code` | VARCHAR2(30 CHAR) | N | 면접 종류 코드 `PERSONALITY`(인성 면접) · `JOB`(직무 면접). 이름은 에이전트 표에서 읽는다(시즌의 유형 + 이 코드 = 에이전트 하나). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정) | (넣은 칸) |
| `group_code` | VARCHAR2(30 CHAR) | N | 평가위원조 코드 | 평가위원조 |
| `employee_number` | VARCHAR2(30 CHAR) | N | 사번 → 사내 유저 표(외래 키 없음) | 사번 |
| `knox_id` | VARCHAR2(50 CHAR) | Y | 녹스아이디 | KnoxID |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 `SYSTEM` | - |
| `created_at` | TIMESTAMP | N | 등록일. 넣은 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | N | 수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM` | - |
| `updated_at` | TIMESTAMP | N | 수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다 | - |

- 제약: 기본 키 (`recruitment_id`, `interview_kind_code`, `group_code`, `employee_number`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (interview_kind_code IN ('PERSONALITY', 'JOB'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`.
- 찾기용 인덱스 `employee_number`: 내가 맡은 조 찾기(진행 중이고 지우지 않은 시즌의 줄만 쓴다).
- 한 면접위원이 여러 조에 들 수 있다(같은 날이어도 된다. 2026-12-03 현업 요청). 같은 조 안에서 사번이 겹치는 것만 막는다(기본 키).
- 저장하지 않는 원본 항목:
  - NO.: 줄 번호라 저장하지 않는다
  - 평가위원번호 · 평가위원ID · 구분 · 성명 · 생년월일(YYMMDD) · 회사명 · 부서명 · 최종로그아웃 · 마감여부: 저장하지 않는다. 이름 · 부서 · 메일은 사내 유저 표에서 읽는다. 내려받는 엑셀은 사번 · 녹스아이디와 사내 유저 표의 값으로 만들고, 저장하지 않은 칸(평가위원번호 · 구분 · 회사명 등)은 넣지 않는다. 조 안의 면접위원은 사번 순으로 보인다(결정, 2026-12-05 사용자. 평가위원번호를 저장하지 않으므로)
  - 직급명: 읽지도 않는다(2026-11-27 사용자 지시)


## 5. 정해지지 않은 것 (12/04부터 이어짐)

1. 파일의 "평가조"가 조 안의 순번인지.
2. 더 저장할 항목: 면접위원 파일의 평가위원번호 · 평가위원ID · 구분 · 성명 · 생년월일 · 회사명 · 부서명 · 최종로그아웃 · 마감여부.
3. 한 조가 여러 날 면접하는 일이 있는지(지금은 조마다 면접일 하나).
4. "임원면접" 양식 하나를 인성 · 직무에 같이 쓰는지.

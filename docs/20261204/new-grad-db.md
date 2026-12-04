# 신입 지원자 DB(새 구상)

> 작성: 2026-12-04 · 브랜치 `db-review-20261204` · 기준: 사용자가 준 업로드 항목 목록(`upload-items.md`)과 같은 날 이야기한 것(`upload-items-vs-db.md` 3a절)
>
> 표별 칸(3절)과 생성 스크립트(`new-grad-db.sql`)는 `tools/db/build-newgrad-20261204.js` 가 한 곳에서 만든다. 칸을 바꿀 때는 그 스크립트를 고치고 `node tools/db/build-newgrad-20261204.js` 를 돌린다.
>
> **표시**: **(결정)** 사용자가 정한 것 · **(권장)** 내가 권한 것으로 아직 확인받지 않은 것 · **(임시)** 내가 임의로 정한 것.

## 1. 구성

신입 지원자 정보는 표 **9개**다 **(결정, 2026-12-04 사용자 제안)**. 모든 표를 접수번호로 잇는다.

| # | 표 | 화면 이름 | 원본 파일 | 한 지원자의 줄 |
|---|---|---|---|---|
| 1 | `new_grad_applicant` | 신입 지원자 | 기본사항 | 1 |
| 2 | `new_grad_applicant_basic` | 기본사항 | 기본사항 | 1 |
| 3 | `new_grad_applicant_education` | 학력사항 | 학력사항 | 여러 줄 |
| 4 | `new_grad_applicant_course` | 입력과목 | 입력과목 | 여러 줄 |
| 5 | `new_grad_applicant_certificate` | 어학및자격사항 | 어학및자격사항 | 여러 줄 |
| 6 | `new_grad_applicant_award` | 수상경력 | 수상경력 | 여러 줄 |
| 7 | `new_grad_applicant_activity` | 대내외활동 | 대내외활동 | 여러 줄 |
| 8 | `new_grad_applicant_career` | 경력사항 | 경력사항 | 여러 줄 |
| 9 | `new_grad_applicant_essay` | 에세이 | 에세이 | 1 |

```mermaid
erDiagram
    new_grad_recruitment ||--o{ new_grad_applicant : "recruitment_id"
    new_grad_applicant ||..|| new_grad_applicant_basic : "접수번호"
    new_grad_applicant ||..o{ new_grad_applicant_education : "접수번호"
    new_grad_applicant ||..o{ new_grad_applicant_course : "접수번호"
    new_grad_applicant ||..o{ new_grad_applicant_certificate : "접수번호"
    new_grad_applicant ||..o{ new_grad_applicant_award : "접수번호"
    new_grad_applicant ||..o{ new_grad_applicant_activity : "접수번호"
    new_grad_applicant ||..o{ new_grad_applicant_career : "접수번호"
    new_grad_applicant ||..o| new_grad_applicant_essay : "접수번호"

    new_grad_recruitment {
        VARCHAR2 recruitment_id PK "NGR + 연월 + 순번"
        VARCHAR2 recruitment_name UK "시즌 이름"
        NUMBER recruitment_year "연도"
        VARCHAR2 recruitment_half "반기 H1 · H2"
        VARCHAR2 status "OPEN · CLOSED"
        TIMESTAMP closed_at
        VARCHAR2 closed_by
        VARCHAR2 deleted_date "YYYYMMDD"
        VARCHAR2 deleted_by
        TIMESTAMP regeneration_scheduled_at
        TIMESTAMP regeneration_requested_at
        VARCHAR2 regeneration_requested_by
        VARCHAR2 is_deleted "Y · N"
        VARCHAR2 created_by
        TIMESTAMP created_at
        VARCHAR2 updated_by
        TIMESTAMP updated_at
    }
    new_grad_applicant {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK "접수번호"
        NUMBER upload_id FK
        VARCHAR2 name "이름"
        VARCHAR2 applicant_type "유형"
        VARCHAR2 company_name "지원회사명"
        NUMBER recruitment_year "채용년도"
        VARCHAR2 recruitment_category "채용구분"
        VARCHAR2 recruitment_round "채용차수"
        VARCHAR2 apply_division "지원부문"
        VARCHAR2 job_group "그룹직군"
        VARCHAR2 job_category "지원직군"
    }
    new_grad_applicant_basic {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER upload_id FK
        VARCHAR2 etc "기본사항 나머지 36칸(3.3)"
    }
    new_grad_applicant_education {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER sequence_number PK "순서"
        NUMBER upload_id FK
    }
    new_grad_applicant_course {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER sequence_number PK "줄 순서"
        NUMBER upload_id FK
    }
    new_grad_applicant_certificate {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER sequence_number PK "줄 순서"
        NUMBER upload_id FK
    }
    new_grad_applicant_award {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER sequence_number PK "입력순서"
        NUMBER upload_id FK
    }
    new_grad_applicant_activity {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER sequence_number PK "입력순서"
        NUMBER upload_id FK
    }
    new_grad_applicant_career {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER sequence_number PK "경력입력순서"
        NUMBER upload_id FK
    }
    new_grad_applicant_essay {
        VARCHAR2 recruitment_id PK, FK
        VARCHAR2 applicant_number PK
        NUMBER upload_id FK
    }
```

실선은 외래 키, 점선은 외래 키 없이 (채용 시즌, 접수번호) 글자로 잇는다는 뜻이다(2절 5번). 그림에는 키 칸만 적었다. 모든 칸은 3절에 있다. 2 ~ 9번 표도 모두 `recruitment_id` 로 채용 시즌을 가리키지만(외래 키), 그림이 복잡해지지 않게 선은 1번 표에만 그렸다.

### 1.1 채용 시즌 표

채용 시즌 표(`new_grad_recruitment`)는 `../20261201/db-design.md` 3.2a의 표를 가져와 이 구상에서 다시 정의한다. 칸은 3.1에 있다. 바꾼 것(2026-12-04 사용자 지시):

- **키 이름과 형식**: `id` NUMBER(19) → `recruitment_id` VARCHAR2(20 CHAR) **(결정)**. 값은 `NGR2026120000` 같은 모양이다 **(결정)**. `NGR` + 만든 연월 6자리 + 시퀀스 번호 4자리(앞을 0으로 채움)다 **(결정)**. 매기는 방법은 3.1. 신입 표 9개의 `recruitment_id` 도 같은 형식이다.
- **끝 다섯 칸의 순서**: 삭제 유무 · 등록아이디 · 등록일 · 수정아이디 · 수정일 순서로 옮겼다(다른 표와 같게). 삭제일 · 지운 사람은 그대로 둔다.
- 마감 · 지우기 · 다시 만들기 예약 규칙과 제약은 3.2a와 같다.

신입 지원자 표의 채용년도 · 채용구분 · 채용차수(파일의 값)와 이 표의 연도 · 반기(관리자가 정한 값)는 따로다. 파일 값으로 시즌을 검사할지는 4절 6번에서 정한다.

그대로 쓰는 표(`../20261201/db-design.md`):

- 지원자 파일을 올린 기록 `new_grad_applicant_upload`(3.3). 모든 표의 `upload_id` 가 가리킨다. 정보 종류(`information_kind`) 여덟 값도 그대로다. 기본사항 파일 하나가 1 · 2번 표를 함께 채운다. 다만 이 표의 `recruitment_id` 는 VARCHAR2(20 CHAR)로 바꿔야 한다(채용 시즌 키가 바뀌었다).

`../20261201/` 의 `new_grad_applicant`(3.5)는 이 구성의 1 · 2번으로 나뉜다.

## 2. 공통 규칙

1. **키(결정, 2026-12-04 사용자가 권장안대로 정함)**: 기본 키는 (`recruitment_id`, `applicant_number`), 여러 줄인 표는 (`recruitment_id`, `applicant_number`, `sequence_number`)다. 사용자는 "접수번호로 잇는다"고 했다. 같은 접수번호가 다른 채용 시즌에 다시 나올 수 있으므로(2026-12-03 결정) 채용 시즌을 함께 둔다. 접수번호가 채용이 바뀌어도 겹치지 않는다고 확인되면 접수번호만으로 줄인다.
2. **신입 지원자 표에 두는 것(결정 · 권장)**: 사용자가 말한 "지원구분, 이름, 전체 공통항목". 여러 파일에 반복되는 채용 구분 넷(지원회사명 · 채용년도 · 채용구분 · 채용차수), 이름, 지원부문 · 그룹직군 · 지원직군과 유형이다. 값은 기본사항 파일에서 읽는다. 다른 파일에 같은 항목이 있어도 읽지 않는다 **(권장)**. 파일마다 값이 다를 때 어느 것을 믿을지 정하지 않아도 되게 하려는 것이다.
3. **저장하지 않는 것(권장)**:
   - 주민번호 · 생년월일: 접수번호로 잇는다. 읽지도 저장하지도 않는다.
   - 블라인드: 국적, 병역 8개, 학교지역 · 학교지역코드(`../20261201/` 3.4의 4번과 같다).
   - 개인 연락 · 민감 정보: 주소 · 연락처 · 이메일, 보훈 · 장애 · 저소득층.
   - 면접 · 질문에 쓰지 않는 것: 정보제공동의회사, 적성검사 응시 정보(응시지역 · 응시언어 · 영어사유 · 도움여부 · 요청사항).
   - 겹치는 것: 기본사항의 학교 · 학점 요약(학력사항의 지원학력 줄과 같다고 본다). 단 **전공 · 교양 · 전체 학점 12개는 학력사항에 없으므로 기본사항 표에 둔다**.
   - 표마다 무엇을 뺐는지는 3절에 적었다.
4. **유형(결정 · 권장)**: 기본사항의 값으로 서버가 유형(공채 · 인턴 · 장학생)을 정해 신입 지원자 표 `applicant_type` 에 넣는다 **(결정)**. 어느 항목의 어떤 값이 어느 유형인지는 아직 모른다(채용구분인지도 확실하지 않다). 판정 규칙은 코드 관리의 코드 그룹 하나에 둔다 **(권장)**:
   - 그룹 코드 `NEW_GRAD_APPLICANT_TYPE_RULE`, 이름 "신입 유형 판정" **(임시)**.
   - 코드 하나 = 규칙 하나. 추가 내용 1 = 기본사항 항목 이름(예 "채용구분"), 추가 내용 2 = 그 값, 추가 내용 3 = 유형 코드(`OPEN` · `INTERN` · `SCHOLARSHIP`). 순서가 앞인 규칙부터 맞춰 보고 처음 맞는 것을 쓴다.
   - 어느 규칙에도 맞지 않는 줄이 있으면 파일 전체를 거절한다(400 `APPLICANT_TYPE_INVALID`). 규칙이 하나도 없으면 기본사항을 올릴 수 없다(400 `APPLICANT_TYPE_RULE_EMPTY` **(임시)**).
5. **외래 키**: 모든 표 → 채용 시즌, 올린 기록. 2 ~ 9번 표에서 1번 표로는 외래 키를 걸지 않는다 **(권장)**. 기본사항에 없는 접수번호의 줄도 받아 두고 화면에 "기본사항에 없는 접수번호 N명"으로 알리기 위해서다(`../20261201/` 3.4의 5번과 같다).
6. **형식**: 날짜 → `TIMESTAMP`, 긴 글 → `CLOB`, 년월 → `VARCHAR2(7 CHAR)`('YYYY-MM'), 여부 → `VARCHAR2(1 CHAR)` `Y` · `N`. `../20261201/` 에 있던 칸은 그 형식 그대로다. **새로 생긴 칸의 길이 · 자리는 임시다**(값을 받아 보고 맞춘다).
7. **칸 이름**: 영어 단어를 줄이지 않는다(`../20261201/db-rules.md` 0절). 원본 항목 이름은 3절 표의 "원본 항목" 열에 적는다. 2026-12-02의 "원본 항목 이름을 적지 않는다"(`../20261201/db-rules.md` 0절 13번)는 항목 목록을 받았으므로 이 구상에서는 쓰지 않는다 **(권장)**.
8. **모든 표의 끝 다섯 칸(결정, 2026-12-04 사용자 지시)**: 삭제 유무(`is_deleted`), 등록아이디(`created_by`), 등록일(`created_at`), 수정아이디(`updated_by`), 수정일(`updated_at`). 사용자가 말한 순서대로 둔다.
   - 삭제 유무는 `Y` · `N`, 넣을 때 `N`(기본값). **줄을 지우지 않고 `Y` 로 표시한다.** 화면 · 질문 만들기 · 사전 리포트는 `N` 인 줄만 읽는다.
   - 등록아이디 · 등록일은 그 줄을 처음 넣은 올리기의 사람 · 때다. 다시 올려도 바꾸지 않는다.
   - 수정아이디 · 수정일은 처음에는 NULL이다. 다시 올려 값이 바뀌거나, 지운 것으로 표시하거나, 지웠던 줄이 다시 들어올 때 그 올리기의 사람 · 때로 고친다. 값이 그대로면 고치지 않는다 **(권장)**.
   - `upload_id` 는 그 줄을 마지막으로 넣거나 고친 올리기다.
   - 기본 키가 (채용 시즌, 접수번호[, 순번])이므로 지운 줄과 같은 키의 줄은 새로 넣지 못한다. 그래서 다시 올릴 때는 지우고 넣지 않고 **같은 키의 줄을 고쳐 쓴다**(2.1).

### 2.1 올리기(권장)

1. 파일 하나 = 정보 하나. 채용 시즌 하나에 올린다. 마감한 시즌에는 올릴 수 없다(409 `SEASON_CLOSED`).
2. **기본사항을 먼저 올린다.** 그 시즌에 신입 지원자 줄이 하나도 없으면 다른 파일은 받지 않는다(409 `APPLICANT_BASIC_FIRST` **(임시)** "기본사항을 먼저 올려 주세요."). 다른 일곱 파일에는 유형이 없다고 보고, 접수번호로 신입 지원자 표에서 유형을 찾기 때문이다.
3. **기본사항을 올리면**: 줄마다 유형을 정하고(2절 4번), 파일에 든 유형의 지원자만 바꾼다.
   - 신입 지원자 표 · 기본사항 표: 접수번호가 같은 줄은 값을 고쳐 쓰고 삭제 유무를 `N` 으로 둔다. 새 접수번호는 줄을 만든다. 파일에 든 유형인데 파일에 없는 접수번호의 줄은 삭제 유무를 `Y` 로 바꾼다(그 지원자의 면접 · 질문 처리는 `../20261201/` 3.24의 "지울 때"와 같다).
4. **나머지 일곱 파일을 올리면**: 파일의 접수번호를 신입 지원자 표에서 찾아 유형을 알아내고, 그 유형들의 지원자 줄을 그 표에서 바꾼다. 같은 키(접수번호 · 순번)의 줄은 고쳐 쓰고 삭제 유무를 `N` 으로, 새 키는 줄을 만들고, 파일에 없는 키의 줄은 삭제 유무를 `Y` 로 바꾼다. 신입 지원자 표에 없는 접수번호의 줄도 같은 방식으로 받아 둔다.
   - 순번이 줄 순서인 표(입력과목 · 어학및자격사항)는 같은 순번이 같은 내용이라는 보장이 없다. 그래도 같은 순번의 줄을 고쳐 쓴다(내용이 바뀌면 수정일이 바뀐다).
5. 면접일이 지난 지원자의 줄은 바꾸지 않는다(삭제 유무도 바꾸지 않는다)(`../20261201/` 3.4 올리기 규칙 3과 같다).
6. 공통 지원자 표(`applicant`)와 면접 표(`interview`)는 기본사항을 올릴 때 함께 맞춘다.

### 2.2 공통 지원자 표와의 관계(권장, 확인 전)

`../20261201/` 의 공통 지원자 표(`applicant`, 3.24)는 신입 · 경력 공통의 번호표로 면접 · 질문 · 리포트가 가리킨다. 그 표에도 유형(`applicant_type_id`)이 있어, 신입 지원자 표의 유형과 같은 값이 두 곳에 있다. 권장은 공통 지원자 표의 유형을 신입 지원자 표에서 따라 고치는 것(기본사항을 올릴 때 함께)이다. 공통 지원자 표에서 유형 칸을 빼는 것은 경력과 질문 만들기까지 바뀌므로 경력을 정할 때 함께 본다.

## 3. 표별 칸

<!-- 표별 칸: tools/db/build-newgrad-20261204.js 가 만든다. 손으로 고치지 않는다 -->

### 3.1 `new_grad_recruitment` — 채용 시즌

신입 채용 한 번(예 2026년 하반기 신입 채용). 관리자가 신입 > 채용 시즌에서 만든다. 신입 표 9개가 `recruitment_id` 로 가리킨다. 마감 · 지우기 · 다시 만들기 예약 규칙은 `../20261201/db-design.md` 3.2a와 같다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 ID. `NGR` + 만든 연월 6자리(YYYYMM) + 시퀀스 번호 4자리(앞을 0으로 채움). 예 `NGR2026120000`. 만들 때 매기고 바꾸지 않는다 | - |
| `recruitment_name` | VARCHAR2(60 CHAR) | N | 채용 시즌 이름(예 "2026년 하반기 신입 채용"). 지우지 않은 시즌끼리 겹치지 않는다 | - |
| `recruitment_year` | NUMBER(4) | N | 연도(2000 ~ 2100) | - |
| `recruitment_half` | VARCHAR2(2 CHAR) | N | 반기 `H1`(상반기) · `H2`(하반기) | - |
| `status` | VARCHAR2(20 CHAR) | N | 상태 `OPEN`(진행 중) · `CLOSED`(마감). 만들 때 `OPEN` | - |
| `closed_at` | TIMESTAMP | Y | 마감한 때. 자동 마감은 마지막 면접일의 다음 날 00:00. 진행 중이면 NULL | - |
| `closed_by` | VARCHAR2(30 CHAR) | Y | 마감한 관리자의 사번. 자동 마감 · 진행 중이면 NULL | - |
| `deleted_date` | VARCHAR2(8 CHAR) | Y | 삭제일 'YYYYMMDD'. 삭제 유무가 `N` 이면 NULL | - |
| `deleted_by` | VARCHAR2(30 CHAR) | Y | 지운 관리자의 사번. 삭제 유무가 `N` 이면 NULL | - |
| `regeneration_scheduled_at` | TIMESTAMP | Y | 예약한 "확인 필요 모두 다시 만들기"를 시작할 때. 예약이 없으면 NULL | - |
| `regeneration_requested_at` | TIMESTAMP | Y | 그 예약을 한 때 | - |
| `regeneration_requested_by` | VARCHAR2(30 CHAR) | Y | 그 예약을 한 관리자의 사번 | - |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 지금 시즌, `Y` = 지운 시즌. 만들 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 만든 관리자의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 만든 때 | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(마감 · 다시 열기 · 지우기 · 이 시즌의 올리기 · 조 고치기 · 다시 만들기). 자동 마감이면 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때 | - |

- 제약: 기본 키 (`recruitment_id`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (REGEXP_LIKE(recruitment_id, '^NGR[0-9]{10}$'))`, `CHECK (recruitment_year BETWEEN 2000 AND 2100)`, `CHECK (recruitment_half IN ('H1', 'H2'))`, `CHECK (status IN ('OPEN', 'CLOSED'))`, `CHECK ((status = 'OPEN' AND closed_at IS NULL AND closed_by IS NULL) OR (status = 'CLOSED' AND closed_at IS NOT NULL))`, `CHECK ((is_deleted = 'N' AND deleted_date IS NULL AND deleted_by IS NULL) OR (is_deleted = 'Y' AND REGEXP_LIKE(deleted_date, '^[0-9]{8}$') AND deleted_by IS NOT NULL))`, `CHECK ((regeneration_scheduled_at IS NULL AND regeneration_requested_at IS NULL AND regeneration_requested_by IS NULL) OR (regeneration_scheduled_at IS NOT NULL AND regeneration_requested_at IS NOT NULL AND regeneration_requested_by IS NOT NULL))`.
- **ID 매기기(결정, 2026-12-04 사용자 지시 "순번 대신 시퀀스, 빈자리는 0으로 채움")**: `'NGR' || TO_CHAR(SYSDATE, 'YYYYMM') || LPAD(new_grad_recruitment_sequence.NEXTVAL, 4, '0')`. 예 `NGR2026120000`.
  - 시퀀스 `new_grad_recruitment_sequence`: 0부터 1씩, 9999까지 **(임시)**. 0부터인 것은 예시 값(`…0000`)에 맞춘 것이다.
  - 시퀀스는 달이 바뀌어도 0으로 돌아가지 않는다(결정, 2026-12-04 사용자 "이어지게 두어도 상관없어"). 예: 12월에 `NGR2026120000` · `NGR2026120001` 을 만들고 1월에 만들면 `NGR2027010002` 다. 번호가 빠지는 일(만들기 실패 · DB 재시작)도 있다. 번호는 겹치지 않게 하는 데만 쓰고 뜻을 두지 않는다.
  - 9999를 넘으면 시퀀스가 멈춰 시즌을 만들 수 없다. 한 해 몇 개뿐이라 닿지 않는다고 본다 **(임시)**.
- **지우지 않은 시즌끼리 이름이 겹치지 않는다**: 함수 유니크 인덱스 `new_grad_recruitment_recruitment_name_unique` `(CASE WHEN is_deleted = 'N' THEN recruitment_name END)`.
- 찾기용 인덱스: (`status`, `closed_at`)(자동 마감 작업, 마감 30일 뒤 숨김).

### 3.2 `new_grad_applicant` — 신입 지원자

원본 파일: 기본사항(지원자 줄을 만든다). 채용 시즌마다 지원자당 1줄. 여러 파일에 함께 나오는 공통 항목과 유형을 둔다. 목록 · 질문 · 면접 화면은 이 표를 읽는다. **기본사항을 올릴 때만 줄을 만들고 고친다.**

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `name` | VARCHAR2(50 CHAR) | N | 이름 | 이름 |
| `applicant_type` | VARCHAR2(20 CHAR) | N | 유형 코드 `OPEN`(공채) · `INTERN`(인턴) · `SCHOLARSHIP`(장학생). 기본사항의 값으로 서버가 정한다(규칙 4) | (판정) |
| `company_name` | VARCHAR2(100 CHAR) | Y | 지원회사명 | 지원회사명 |
| `recruitment_year` | NUMBER(4) | Y | 채용년도 | 채용년도 |
| `recruitment_category` | VARCHAR2(50 CHAR) | Y | 채용구분 | 채용구분 |
| `recruitment_round` | VARCHAR2(20 CHAR) | Y | 채용차수 | 채용차수 |
| `apply_division` | VARCHAR2(50 CHAR) | Y | 지원부문 | 지원부문 |
| `job_group` | VARCHAR2(50 CHAR) | Y | 그룹직군 | 그룹직군 |
| `job_category` | VARCHAR2(50 CHAR) | Y | 지원직군 | 지원직군 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (applicant_type IN ('OPEN', 'INTERN', 'SCHOLARSHIP'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`.

### 3.3 `new_grad_applicant_basic` — 기본사항

원본 파일: 기본사항(90개). 채용 시즌마다 지원자당 1줄. 기본사항 파일에서 신입 지원자 표에 두지 않은 나머지 가운데 저장하는 것.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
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
| `required_language` | VARCHAR2(100 CHAR) | Y | 필수어학 | 필수어학 |
| `required_language_test_at` | TIMESTAMP | Y | 필수어학 응시일자 | 응시일자 |
| `required_language_grade` | VARCHAR2(30 CHAR) | Y | 필수어학 등급 | 등급 |
| `required_language_test_location` | VARCHAR2(100 CHAR) | Y | 필수어학 응시장소 | 응시장소 |
| `required_language_certificate_number` | VARCHAR2(50 CHAR) | Y | 필수어학 자격번호 | 자격번호 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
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
  - 입학년월 · 졸업년월 · 졸업여부 · 학교명 · 전공명 · 단과대학 · 만점학점 · 취득학점 · 환산학점 · 학업과정중특기사항 · 석사이상세부전공 · 석사이상논문명 · 지도교수: 저장하지 않는다(학력사항의 지원학력 줄과 같은 값으로 본다. 다르면 다시 정한다)
  - 학교지역: 저장하지 않는다(블라인드)
  - 우편번호 · 주소 · 주소상세 · 연락처 · 휴대폰 · 이메일1 · 이메일2: 저장하지 않는다(개인 연락 · 민감 정보)
  - 병역사항 · 비대상면제구분 · 면제세부사유 · 군별 · 전역구분 · 전역계급 · 입대일 · 전역일: 저장하지 않는다(블라인드)

### 3.4 `new_grad_applicant_education` — 학력사항

원본 파일: 학력사항(27개). 지원자당 여러 줄. 순번은 파일의 "순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "순서") | 순서 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `education_level` | VARCHAR2(30 CHAR) | Y | 학력 | 학력 |
| `admission_year_month` | VARCHAR2(7 CHAR) | Y | 입학년월 'YYYY-MM' | 입학년월 |
| `graduation_year_month` | VARCHAR2(7 CHAR) | Y | 졸업년월 'YYYY-MM' | 졸업년월 |
| `graduation_status` | VARCHAR2(20 CHAR) | Y | 졸업여부 | 졸업여부 |
| `school_code` | VARCHAR2(20 CHAR) | Y | 학교코드 | 학교코드 |
| `school_name` | VARCHAR2(100 CHAR) | Y | 학교명 | 학교명 |
| `is_apply_education` | VARCHAR2(1 CHAR) | Y | 지원학력여부 `Y` · `N` | 지원학력여부 |
| `major_field` | VARCHAR2(50 CHAR) | Y | 전공계열 | 전공계열 |
| `major_name` | VARCHAR2(100 CHAR) | Y | 전공명 | 전공명 |
| `college_name` | VARCHAR2(100 CHAR) | Y | 단과대학 | 단과대학 |
| `grade_point_maximum` | NUMBER(3,2) | Y | 만점학점 | 만점학점 |
| `grade_point_earned` | NUMBER(3,2) | Y | 취득학점 | 취득학점 |
| `grade_point_converted` | NUMBER(5,2) | Y | 환산학점 | 환산학점 |
| `academic_note` | CLOB | Y | 학업과정중특기사항 | 학업과정중특기사항 |
| `graduate_detail_major` | VARCHAR2(100 CHAR) | Y | 석사이상세부전공 | 석사이상세부전공 |
| `graduate_thesis_title` | VARCHAR2(300 CHAR) | Y | 석사이상논문명 | 석사이상논문명 |
| `advisor` | VARCHAR2(50 CHAR) | Y | 지도교수 | 지도교수 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (is_apply_education IS NULL OR is_apply_education IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다
  - 학교지역코드 · 학교지역: 저장하지 않는다(블라인드)

### 3.5 `new_grad_applicant_course` — 입력과목

원본 파일: 입력과목(21개). 지원자당 여러 줄. 파일에 순서 항목이 없어 올릴 때 파일의 줄 순서대로 순번을 매긴다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(올릴 때 파일의 줄 순서대로 매김) | - |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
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
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 회사 · 회사코드 · 채용년도 · 채용구분 · 채용차수 · 공고번호 · 지원부문: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 성명: 신입 지원자 표에 한 번만 둔다

### 3.6 `new_grad_applicant_certificate` — 어학및자격사항

원본 파일: 어학및자격사항(18개). 지원자당 여러 줄. 파일에 순서 항목이 없어 올릴 때 파일의 줄 순서대로 순번을 매긴다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(올릴 때 파일의 줄 순서대로 매김) | - |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `category` | VARCHAR2(20 CHAR) | Y | GBN(어학 · 자격증 구분으로 본다. 확인 필요) | GBN |
| `certificate_name` | VARCHAR2(100 CHAR) | Y | 자격종류 | 자격종류 |
| `certificate_grade` | VARCHAR2(30 CHAR) | Y | 자격등급 | 자격등급 |
| `score` | NUMBER(6,1) | Y | 자격취득점수 | 자격취득점수 |
| `maximum_score` | NUMBER(6,1) | Y | 자격만점 | 자격만점 |
| `acquired_at` | TIMESTAMP | Y | 취득일자 | 취득일자 |
| `certificate_number` | VARCHAR2(50 CHAR) | Y | 취득번호 | 취득번호 |
| `test_location` | VARCHAR2(100 CHAR) | Y | 응시장소 | 응시장소 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 3.7 `new_grad_applicant_award` — 수상경력

원본 파일: 수상경력(14개). 지원자당 여러 줄. 순번은 파일의 "입력순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "입력순서") | 입력순서 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `award_type` | VARCHAR2(20 CHAR) | Y | 구분 | 구분 |
| `award_year_month` | VARCHAR2(7 CHAR) | Y | 수상년월 'YYYY-MM' | 수상년월 |
| `award_name` | VARCHAR2(200 CHAR) | Y | 수상명 | 수상명 |
| `award_organization` | VARCHAR2(100 CHAR) | Y | 수상단체 | 수상단체 |
| `award_detail` | CLOB | Y | 수상상세설명 | 수상상세설명 |
| `season_id` | VARCHAR2(50 CHAR) | Y | SEASONID(뜻 확인 필요) | SEASONID |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 3.8 `new_grad_applicant_activity` — 대내외활동

원본 파일: 대내외활동(19개). 지원자당 여러 줄. 순번은 파일의 "입력순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "입력순서") | 입력순서 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `category_code` | VARCHAR2(20 CHAR) | Y | GBNCD(구분의 코드로 본다. 확인 필요) | GBNCD |
| `category` | VARCHAR2(20 CHAR) | Y | 구분 | 구분 |
| `activity_type` | VARCHAR2(30 CHAR) | Y | 활동구분 | 활동구분 |
| `start_year_month` | VARCHAR2(7 CHAR) | Y | 시작년월 'YYYY-MM' | 시작년월 |
| `end_year_month` | VARCHAR2(7 CHAR) | Y | 종료년월 'YYYY-MM' | 종료년월 |
| `activity_name` | VARCHAR2(200 CHAR) | Y | 활동명 | 활동명 |
| `activity_detail` | CLOB | Y | 활동상세설명 | 활동상세설명 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수 · 지원학력 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 생년월일: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 3.9 `new_grad_applicant_career` — 경력사항

원본 파일: 경력사항(21개). 지원자당 여러 줄. 순번은 파일의 "경력입력순서"다.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `sequence_number` | NUMBER(10) | N | 순번(파일의 "경력입력순서") | 경력입력순서 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `company_name` | VARCHAR2(100 CHAR) | Y | 근무처 | 근무처 |
| `is_employed` | VARCHAR2(1 CHAR) | Y | 재직여부 `Y` · `N` | 재직여부 |
| `join_year_month` | VARCHAR2(7 CHAR) | Y | 입사년월 'YYYY-MM' | 입사년월 |
| `leave_year_month` | VARCHAR2(7 CHAR) | Y | 퇴직년월 'YYYY-MM'. 재직 중이면 NULL | 퇴직년월 |
| `department` | VARCHAR2(100 CHAR) | Y | 부서명 | 부서명 |
| `position` | VARCHAR2(50 CHAR) | Y | 직위 | 직위 |
| `job_duty` | VARCHAR2(100 CHAR) | Y | 직무 | 직무 |
| `location` | VARCHAR2(100 CHAR) | Y | 소재지 | 소재지 |
| `is_intern` | VARCHAR2(1 CHAR) | Y | 인턴여부 `Y` · `N` | 인턴여부 |
| `career_detail` | CLOB | Y | 경력상세설명 | 경력상세설명 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`, `sequence_number`), `CHECK (is_deleted IN ('Y', 'N'))`, `CHECK (is_employed IS NULL OR is_employed IN ('Y', 'N'))`, `CHECK (is_intern IS NULL OR is_intern IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수 · 지원부문 · 그룹직군 · 지원직군: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

### 3.10 `new_grad_applicant_essay` — 에세이

원본 파일: 에세이(16개). 채용 시즌마다 지원자당 1줄.

| 칸 | 형식 | NULL | 뜻 | 원본 항목 |
|---|---|---|---|---|
| `recruitment_id` | VARCHAR2(20 CHAR) | N | 채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1) | - |
| `applicant_number` | VARCHAR2(20 CHAR) | N | 접수번호 | 접수번호 |
| `upload_id` | NUMBER(19) | N | 이 줄을 마지막으로 넣거나 고친 올리기 → `new_grad_applicant_upload.id`(`../20261201/db-design.md` 3.3) | - |
| `rw` | VARCHAR2(50 CHAR) | Y | RW(뜻 확인 필요) | RW |
| `essay_topic_1` | VARCHAR2(500 CHAR) | Y | 에세이주제1 | 에세이주제1 |
| `essay_1` | CLOB | Y | 에세이1 | 에세이1 |
| `essay_topic_2` | VARCHAR2(500 CHAR) | Y | 에세이주제2 | 에세이주제2 |
| `essay_2` | CLOB | Y | 에세이2 | 에세이2 |
| `essay_topic_3` | VARCHAR2(500 CHAR) | Y | 에세이주제3 | 에세이주제3 |
| `essay_3` | CLOB | Y | 에세이3 | 에세이3 |
| `essay_topic_4` | VARCHAR2(500 CHAR) | Y | 에세이주제4 | 에세이주제4 |
| `essay_4` | CLOB | Y | 에세이4 | 에세이4 |
| `is_deleted` | VARCHAR2(1 CHAR) | N | 삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄(다시 올린 파일에 없어 지운 것으로 표시함). 넣을 때 `N`(기본값) | - |
| `created_by` | VARCHAR2(30 CHAR) | N | 등록아이디. 이 줄을 처음 넣은 관리자(올린 사람)의 사번 | - |
| `created_at` | TIMESTAMP | N | 등록일. 이 줄을 처음 넣은 때(올린 때) | - |
| `updated_by` | VARCHAR2(30 CHAR) | Y | 수정아이디. 마지막으로 고친 관리자의 사번(다시 올려 값이 바뀌거나 지운 것으로 표시한 사람). 처음에는 NULL | - |
| `updated_at` | TIMESTAMP | Y | 수정일. 마지막으로 고친 때. 처음에는 NULL | - |

- 제약: 기본 키 (`recruitment_id`, `applicant_number`), `CHECK (is_deleted IN ('Y', 'N'))`.
- 외래 키: `recruitment_id` → `new_grad_recruitment.recruitment_id`, `upload_id` → `new_grad_applicant_upload.id`. 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).
- 저장하지 않는 원본 항목:
  - 지원회사명 · 채용년도 · 채용구분 · 채용차수: 신입 지원자 표에 한 번만 둔다
  - 접수번호: 키 칸
  - 주민번호: 저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)
  - 이름: 신입 지원자 표에 한 번만 둔다

<!-- 표별 칸 끝 -->

## 4. 정할 것

1. ~~키를 (채용 시즌, 접수번호)로 할지~~ **정함**(2026-12-04 권장안대로, 2절 1번).
2. 유형 판정에 쓸 기본사항 항목과 값(2절 4번). 판정 규칙을 코드 그룹에 둘지.
3. 기본사항을 먼저 올리게 할지(2.1의 2번).
4. 저장하지 않는 항목(2절 3번, 3절의 표마다 목록)이 맞는지. 특히 진행단계 · 합불상태 · 희망직군 · 희망지역 · 필수어학은 저장하는 쪽으로 두었다.
5. 뜻을 모르는 항목: 지원부문_1 · 그룹직군_1, SEASONID, RW, GBN, GBNCD. 지금은 글자 그대로 저장한다.
6. 채용 구분 넷(지원회사명 · 채용년도 · 채용구분 · 채용차수)으로 올린 파일이 고른 채용 시즌의 것인지 검사할지. 지금은 저장만 한다.
7. 공통 지원자 표의 유형과의 관계(2.2).
8. 새로 생긴 칸의 길이 · 자리(2절 6번).

## 5. `../20261201/` 설계와 다른 점

- 기본사항 한 표(3.5)를 신입 지원자 · 기본사항 두 표로 나눴다.
- 유형을 파일의 "유형" 값이 아니라 기본사항의 값으로 판정해 넣는다. 다른 일곱 파일의 유형 값은 쓰지 않는다(`../20261201/db-rules.md` 13절 35번이 바뀐다).
- 기본사항을 먼저 올려야 다른 파일을 받는다(전에는 순서와 상관없이 받았다).
- 새로 저장하는 항목: 채용 구분 넷, 진행단계 · 합불상태, 지원부문_1 · 그룹직군_1, 희망직군 · 희망지역, 지원공고번호, 전공 · 교양 · 전체 학점 12개, 필수어학 5개, 학교코드, SEASONID, GBNCD, RW, 경력사항의 재직여부 · 입사년월 · 퇴직년월.
- 원본 항목 이름을 문서에 적는다.
- 채용 시즌의 키를 `id` NUMBER(19)에서 `recruitment_id` VARCHAR2(20 CHAR)(`NGR2026120000` 모양)로 바꿨다. `../20261201/` 에서 채용 시즌을 가리키는 다른 표(올린 기록 3.3, 공통 지원자 3.24의 `new_grad_recruitment_id`, 신입 일정 3.31 ~ 3.34)도 같은 형식으로 바꿔야 한다. 그 표들은 이 구상에서 다시 정할 때 함께 고친다.
- 모든 표에 삭제 유무 · 수정아이디 · 수정일을 두고, 다시 올릴 때 줄을 지우지 않고 고쳐 쓰거나 지운 것으로 표시한다(전에는 지우고 다시 넣었고, 12/03에 삭제 유무 칸을 뺐다).

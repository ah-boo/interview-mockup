# DSInterview 엔티티 정의와 ERD

> 작성: 2026-12-01
>
> 사용자가 정한 엔티티(표)와 그 연결을 영역별로 적는다. 칸과 형식은 상세 설계 때 정한다.

## 1. 권한

### 1.1 엔티티

| # | 엔티티 | 이름 | 무엇을 저장하나 | 연결 |
|---|---|---|---|---|
| 1 | 권한 | `permission` | 권한 정보. 예: 관리자, 면접위원 | - |
| 2 | 권한 연결 | `permission_assignment` | 권한을 개인 또는 부서에 연결한 것. 한 줄은 개인과 부서 가운데 하나만 가리킨다 | 권한, 사내 유저, 사내 부서 |
| - | 사내 유저 | `USER` (이미 있는 표) | 사원 정보. 새로 만들지 않고 연결만 한다 | 사내 부서 |
| - | 사내 부서 | `DEPARTMENT` (이미 있는 표) | 부서 정보. 새로 만들지 않고 연결만 한다 | - |

### 1.2 ERD

| 앞 | 뒤 | 관계 |
|---|---|---|
| 권한 | 권한 연결 | 1 : N |
| 사내 유저 | 권한 연결 | 1 : N (개인에게 줄 때) |
| 사내 부서 | 권한 연결 | 1 : N (부서에 줄 때) |
| 사내 부서 | 사내 유저 | 1 : N |

```
권한
 └ 권한 연결 ─┬ 사내 유저 (개인)
             └ 사내 부서 (부서)
```

```mermaid
erDiagram
    permission ||--o{ permission_assignment : "1 : N"
    USER |o--o{ permission_assignment : "개인 1 : N"
    DEPARTMENT |o--o{ permission_assignment : "부서 1 : N"
    DEPARTMENT ||--o{ USER : "1 : N"
```

## 2. 에이전트 설정

### 2.1 엔티티

| # | 엔티티 | 이름 | 무엇을 저장하나 | 연결 |
|---|---|---|---|---|
| 1 | 유형 | `applicant_type` | 구분별 유형 정보. 예: 신입 - 공채, 경력 - 신입박사 | - |
| 2 | 면접 종류 | `interview_kind` | 유형마다 있는 면접 종류. 면접 종류 하나가 에이전트 하나다 | 유형 |
| 3 | 질문 준비 | `question_generation_setting` | 질문 생성에 필요한 값. 최대 질문 수, 질문마다 예상 꼬리 질문 수, 기본 페르소나 등 | 면접 종류, 페르소나(3절) |
| 4 | 질문 유형 | `question_type` | 질문 유형 | 질문 준비 |
| 5 | 꼬리 질문 추천 | `follow_up_setting` | 꼬리 질문 추천 설정 | 면접 종류 |
| 6 | 리포트 작성 | `report_setting` | 리포트 작성 설정 | 면접 종류 |
| 7 | 리포트 항목 | `report_item` | 리포트 항목 | 리포트 작성 |

### 2.2 ERD

| 앞 | 뒤 | 관계 |
|---|---|---|
| 유형 | 면접 종류 | 1 : N |
| 면접 종류 | 질문 준비 | 1 : 1 |
| 질문 준비 | 질문 유형 | 1 : N |
| 페르소나(3절) | 질문 준비 | 1 : N (질문 준비가 기본 페르소나로 페르소나 하나를 가리킨다) |
| 면접 종류 | 꼬리 질문 추천 | 1 : 1 |
| 면접 종류 | 리포트 작성 | 1 : 1 |
| 리포트 작성 | 리포트 항목 | 1 : N |

```
유형
 └ 면접 종류 (= 에이전트)
    ├ 질문 준비 ◀── 페르소나 (기본 페르소나, 3절)
    │  └ 질문 유형
    ├ 꼬리 질문 추천
    └ 리포트 작성
       └ 리포트 항목
```

```mermaid
erDiagram
    applicant_type ||--o{ interview_kind : "유형 1 : N 면접 종류"
    interview_kind ||--|| question_generation_setting : "1 : 1"
    question_generation_setting ||--o{ question_type : "1 : N"
    persona |o--o{ question_generation_setting : "기본 페르소나 1 : N"
    interview_kind ||--|| follow_up_setting : "1 : 1"
    interview_kind ||--|| report_setting : "1 : 1"
    report_setting ||--o{ report_item : "1 : N"
```

## 3. 페르소나

### 3.1 엔티티

| # | 엔티티 | 이름 | 무엇을 저장하나 | 연결 |
|---|---|---|---|---|
| 1 | 페르소나 | `persona` | 페르소나 정보. 모든 면접 종류가 같이 쓴다 | - |

### 3.2 ERD

페르소나는 표 하나만 가진다. 다른 영역의 표가 페르소나를 가리킨다.

| 앞 | 뒤 | 관계 |
|---|---|---|
| 페르소나 | 질문 준비(2절) | 1 : N (기본 페르소나) |

```
페르소나
 └ 질문 준비 (기본 페르소나로 가리킴)
```

```mermaid
erDiagram
    persona |o--o{ question_generation_setting : "기본 페르소나 1 : N"
```

# DSInterview 개발 인계 문서 (목업 → 실제 시스템)

- 기준: 브랜치 `feature-change-3`, 커밋 `e423fe7` (2026-11-27)의 목업과 문서
- **2026-11-30 알림**: 이 문서는 2026-11-27의 목업을 기준으로 쓴 것이다. 그 뒤 개발팀이 이 목업을 받아 고친 화면(`interview-frontend-v2`)을 목업에 다시 가져와, 화면과 API가 일부 달라졌다(API 87개, 화면 코드 파일 106개). 달라진 것은 `docs/dev-reference-v2.md` 23절에 있고, API의 기준은 개발팀 공통 문서 저장소 `interview-docs-v2` 의 `03-api-contract.md` 다.
- **2026-12-09 알림**: 면접위원의 질문 다시 만들기가 **질문마다 페르소나를 적용**하는 방식으로 바뀌었다(커밋 `84aaf03`). 질문 전부를 한 페르소나로 새로 만드는 "페르소나 적용하기"와 다시 만드는 이유(2026-12-04)는 없다. 고른 질문 · 예상 꼬리 질문만 그때 고른 페르소나(또는 페르소나 없이)로 다시 만들고, 페르소나는 질문 줄마다 남는다. 화면과 API는 `docs/dev-reference-v2.md` 22절 3 · 5 · 7, DB는 `db-review-20261204` 브랜치의 `docs/20261204/new-grad-generation-db.md` 3.3 · `experienced-db.md` 3.16 · `persona-db.md` 에 있다. 이 문서에서는 아래의 흐름 · 만들 것 · 데이터 · 면접위원 API 경로 · 페르소나 오류 코드만 그에 맞춰 고쳤다(다른 곳은 2026-11-27 기준 그대로다).
- **2026-12-09 알림(2)**: 관리자의 지원자 팝업에서 **사전 리포트 다시 만들기와 질문 다시 만들기를 나눴다.** 사전 리포트만 다시 만드는 API가 생겼고(`…/pre-interview-report/regenerate`. 신입 · 경력), 팝업의 "전체 다시 만들기"는 **없앴다**(정상인 질문은 체크 칸으로 골라 다시 만들고, 모두 바꾸려면 "전체 선택" 뒤 "고른 질문 다시 만들기"). 질문이 없거나 확인이 필요한(개수 부족 · 대체 질문) 면접 종류에만 "질문 만들기" · "질문 다시 만들기"(`{ interviewType }`)가 남고, 이 길은 질문만 만든다. 줄의 "다시 만들기" · 한꺼번에 다시 만들기 · 다시 추출 뒤의 자동 생성 · 밤 작업은 전처럼 사전 리포트와 질문을 함께 만든다. 상세 명세 18절 9, 10절의 2026-12-09 줄.
- 읽는 사람: 실제 시스템을 만드는 개발자, 그리고 그 개발자가 쓰는 AI 코딩 도구
- 이 문서의 역할: **시작 문서**다. 무엇을 받았고, 무엇부터 읽고, 어떤 순서로 만들고, 어디서 자주 틀리는지를 적는다. 화면 · API · 데이터의 상세는 `docs/dev-reference-v2.md`(상세 명세)에 있고, 이 문서는 그 절 번호를 가리킨다.
- 낱말: 이 서비스는 **지원자** · **면접위원**이라고 쓴다("면접자" · "면접관" · "후보자"는 쓰지 않는다). 화면 글자, 코드 주석, 문서, 커밋 메시지 모두 같다. 전체 표는 7절.

## 목차

1. 한눈에
2. 받은 자료와 읽는 순서
3. 시스템 구성과 화면
4. 목업에서 그대로 쓰는 것과 새로 만들 것
5. 꼭 지켜야 하는 업무 규칙
6. 데이터와 API
7. 낱말
8. 만드는 순서
9. AI 코딩 도구로 만들 때
10. 만들기 전에 정해야 하는 것
11. 부록 A. API 목록 / B. 오류 코드 / C. 열거형 / D. 면접 방의 실시간 메시지

## 1. 한눈에

DSInterview는 면접을 돕는 서비스다. 면접 전에 지원자마다 사전 리포트와 면접 질문을 AI로 만들어 두고, 경력 면접에서는 면접 중에 대화를 받아 적으며 꼬리 질문을 추천하고, 면접이 끝나면 AI 리포트를 만들어 면접위원에게 메일로 보낸다. **평가(점수 · 합격 여부)는 이 시스템에서 하지 않는다.**

| 무엇 | 내용 |
|---|---|
| 쓰는 사람 | 관리자(채용 담당. `ADMIN`), 면접위원(`INTERVIEWER`). 한 사람은 역할을 하나만 가진다. 면접 일정에도 든 관리자는 역할이 관리자이고, 위쪽 줄의 화면 전환 버튼으로 면접위원 화면을 열어 자기가 들어가는 면접만 본다(2026-12-09. `dev-reference-v2.md` 3절) |
| 관리자 메뉴 | 신입, 경력, 에이전트 관리, 페르소나, 시스템 관리 |
| 면접위원 메뉴 | 신입, 경력 |
| 화면 주소 | 13개(3절의 표) |
| API | 87개(부록 A). 이 가운데 대부분이 개발팀 API 명세에 아직 없는 **제안**이다 |
| 화면 코드 | Vue 3 프로젝트 `frontend/`(파일 95개). 실제 화면 코드로 그대로 옮기도록 만들었다 |

만들 때 가장 중요한 세 가지:

1. **목업은 화면과 동작의 기준이고, 가짜 서버는 API 모양의 기준이다.** 가짜 서버가 속에서 하는 일(타이머로 끝난 척하기, 정해 둔 견본 글, 시연 대본)은 구현의 기준이 아니다. 어느 부분이 흉내인지는 상세 명세 9절과 화면별 절의 "목업과 실제의 차이"에 모두 적혀 있다.
2. **API 명세에 없는 값은 먼저 명세에 넣고 만든다.** 순서는 API 명세 → 가짜 서버(`mocks/server.js`)와 백엔드를 같은 모양으로 → 화면이다.
3. **정해지지 않은 것은 임의로 정하지 않는다.** 상세 명세 12절에 목록이 있고, 그 가운데 먼저 정해야 만들 수 있는 것을 이 문서 10절에 뽑았다. 임시로 정해야 하면 설정값으로 빼고 "임의로 정한 것"에 적는다.

글이 서로 어긋날 때 따르는 순서: 상세 명세 10절 "결정 기록"(날짜가 늦은 것이 먼저) → 상세 명세의 화면별 절 → 이 문서 → 목업의 동작. 회의록(`docs/meeting-20261125-4th.md`)은 배경이다. 회의 뒤에 기획 담당자가 바꾼 것이 있어(에이전트 1대N, 면접위원 권한 등) 상세 명세가 더 새롭다. 어긋나는 곳을 찾으면 고치기 전에 기획 담당자에게 묻는다.

## 2. 받은 자료와 읽는 순서

| 순서 | 자료 | 무엇 | 어떻게 쓰나 |
|---|---|---|---|
| 1 | `docs/dev-handoff.md` | 이 문서 | 처음에 한 번 끝까지 읽는다 |
| 2 | `dsinterview-mockup-v2.html` | 파일 하나로 여는 목업 | 더블클릭해 브라우저로 연다. 로그인 화면의 견본 계정으로 관리자 · 면접위원 화면을 눌러 본다 |
| 3 | `docs/dev-reference-v2.md` | 상세 명세(약 2,700줄) | **통째로 읽지 않는다.** 만들 화면의 절만 찾아 읽는다(아래 "상세 명세에서 찾는 법") |
| 4 | `frontend/` | 목업 원본(Vue 3 프로젝트) | 화면 코드는 옮겨 쓰고, `src/mocks/` 는 API 모양과 검증 규칙을 확인하는 데 쓴다 |
| 5 | `docs/schema-newgrad-applicant.sql` `docs/schema-experienced-applicant.sql` | 고객이 준 지원자 DB 구조(신입 테이블 8개, 경력 7개) | 지원자 정보의 칸 이름과 타입. 설명은 상세 명세 16 · 17절 |
| 6 | `docs/meeting-20261125-4th.md` | 4차 미팅 회의록 | 결정 D1 ~ D12의 배경 |
| 7 | `CLAUDE.md` | 목업을 만들 때 쓴 작업 규칙 | 2장(낱말)과 4장 · 0장 11번(화면 모양 통일)을 화면 작업의 규칙으로 쓴다. 나머지는 목업 작업용이다 |

목업 원본을 띄우는 법(`frontend/` 안에서. Node 24, npm 11):

```bash
npm install
npm run dev        # 가짜 서버로 띄운다 → http://localhost:5173
npm run dev:api    # 실제 백엔드에 붙여 띄운다(.env.development 의 VITE_API_BASE_URL)
npm run check      # 규칙 검사(eslint) + 목업 파일 다시 만들기
```

견본 계정(목업 전용. 로그인 화면에 단추로 있다): 관리자 김서연 `E1001`, 면접위원 박준호 `E1002` · 이하린 `E1003`, 권한이 회수된 면접위원 배성훈 `E1009`. 면접위원으로 처음 로그인하면 견본 일정이 저절로 채워진다(실제에는 없는 동작이다).

### 상세 명세에서 찾는 법

상세 명세는 절 제목이 `## 18. 신입 (…)` 처럼 번호로 시작한다. 필요한 절만 잘라 읽는다(예: `## 18.` 부터 `## 19.` 앞까지).

| 알고 싶은 것 | 절 |
|---|---|
| 화면 전체 목록과 원본 파일 | 1 |
| 폴더 구조, 공통 부품, 화면 코드 규칙, 개발 저장소로 옮길 때 할 일 | 2 |
| 공통 틀(메뉴, 위쪽 줄) · 로그인 | 3 · 4 |
| API 전체 요약과 명세에 없는 제안 값 | 8 |
| **목업이 흉내만 내는 것과 실제에서 할 일** | 9 (+ 화면별 절의 같은 이름 항목) |
| 기획 담당자가 정한 것(날짜순) | 10 |
| 목업을 만들며 임의로 정한 것(바꿔도 되는 것) | 11 |
| **아직 정해지지 않은 것** | 12 |
| 에이전트 관리(유형 → 면접 종류, 질문 유형, 꼬리 질문, 리포트 설정)와 DB 구성 제안 | 15 |
| 지원자 DB 구조 설명 | 16(신입) · 17(경력) |
| 신입(파일 올리기, 지원자 · 질문, 면접 일정), 질문 확인 · 다시 만들기, 지난 지원자의 잠금 | 18 |
| 경력(가져오기, 첨부파일 추출, 면접 일정, 면접 평가, 리포트 · 메일 작업) | 19 |
| 페르소나 | 20 |
| 시스템 관리(사용자와 권한, AI 모델, 시스템 상태, 질문 은행) | 21 |
| 면접위원 화면(신입 조 면접, 경력 사전 리포트 · 면접 방 · 면접 후) | 22 |

5 · 6 · 7절은 지운 화면의 메모다. 만들지 않는다.

## 3. 시스템 구성과 화면

### 구성

개발 쪽 문서 저장소(`interview-docs`)를 2026-11-24에 본 기준으로, 실제 코드는 저장소 세 개다. **만들기 전에 지금 상태를 확인한다.**

| 부분 | 기술(2026-11-24에 본 것) | 맡는 일 |
|---|---|---|
| 화면 `interview-frontend` | Vue 3.4 · JavaScript · Vite 4 · Tailwind 3 · pinia · vue-router | 이 목업의 `frontend/` 가 같은 도구 · 폴더 · 규칙으로 만들어져 있다 |
| 백엔드 | Java 8 · Spring Boot 2.7.5 · JPA · Oracle · Redis | REST API(`/api/v1`), 저장, 권한 검사, 작업(job) |
| Agent | Python 3.12 · FastAPI · LangGraph | AI 작업(사전 리포트, 질문, 꼬리 질문, 리포트), 면접 방의 실시간 연결(WebSocket), 받아 적기 |
| 바깥 | 채용 시스템(경력 지원자 · 일정), 인사 정보(사번 조회), 사내 로그인(AD), 메일, 음성 인식 · LLM | 연동 방식이 정해지지 않은 것이 있다(10절) |

### 화면

| 주소 | 화면 | 쓰는 사람 | 상세 명세 |
|---|---|---|---|
| `/login` | 로그인 | 모두 | 4절 |
| `/new-grad` `?tab=schedule` | 신입: 지원자 · 질문 / 면접 일정(목록 · 카드 · 현황판) | 관리자 | 18절 |
| `/experienced` `?tab=schedule` `?tab=report` | 경력: 지원자 · 질문 / 면접 일정 / 면접 평가 | 관리자 | 19절 |
| `/agent` `?track=&type=` | 에이전트 관리: 구분 탭 → 유형 → 면접 종류 카드 | 관리자 | 15절 |
| `/agent/:id` `?tab=follow-up` `?tab=report` | 에이전트 상세: 질문 준비 / 꼬리 질문 추천 / 리포트 작성 | 관리자 | 15절 |
| `/personas` | 페르소나 | 관리자 | 20절 |
| `/admin` `?tab=models` `?tab=system` `?tab=bank` | 시스템 관리: 사용자와 권한 / AI 모델 / 시스템 상태 / 질문 은행 | 관리자 | 21절 |
| `/interviewer/new-grad` | 면접위원 > 신입: 내가 맡은 조 | 면접위원 | 22절 2 |
| `/interviewer/new-grad/groups/:code` | 신입 조 면접(사전 리포트 + 질문, 질문 창) | 면접위원 | 22절 3 |
| `/interviewer/experienced` | 면접위원 > 경력: 내가 맡은 면접 | 면접위원 | 22절 4 |
| `/interviews/:id` | 경력 사전 리포트(면접 전) | 면접위원 | 22절 5 |
| `/interviews/:id/room` | 경력 면접 방(면접 중) | 면접위원 | 22절 10 |
| `/interviews/:id/review` | 경력 면접 후(AI 리포트, 메일 상태) | 면접위원 | 22절 6 |

탭과 보기 방식은 주소의 `?tab=` · `?view=` 에 남긴다. 관리자 주소는 라우트에 `meta.admin`, 면접위원 주소는 `meta.interviewer` 가 붙어 있다. 면접위원은 관리자 주소를 열지 못하고, 관리자는 면접위원 주소도 연다(2026-12-09 화면 전환. 면접위원용 `/me/…` 경로는 역할이 아니라 "그 일정에 든 사람인가"로 거른다). 화면의 막기는 편의일 뿐이고 **권한 검사는 서버가 한다.**

### 두 가지 큰 흐름

**신입** (지원자 약 2,000명. 조 단위, 상태 관리 없음)

1. 관리자가 지원자 정보 엑셀 8종을 올린다 → 지원자 목록이 생긴다.
2. 관리자가 면접 일정 엑셀 2종(지원자 일정, 면접위원)을 올린다 → 조(평가위원조)가 생기고, 조에 든 면접위원에게 권한이 저절로 생긴다.
3. 밤에 도는 작업이 지원자 × 사용 중인 면접 종류마다 사전 리포트와 질문을 만든다.
4. 관리자가 질문 생성 결과를 확인하고, 실패한 것은 다시 만든다. 면접일부터는 잠긴다.
5. 면접위원이 자기 조를 열어 지원자를 넘기며 사전 리포트와 질문을 본다. 자기 화면의 질문만 다시 만들 수 있다(질문이나 예상 꼬리 질문을 고르고, 그때마다 페르소나를 정한다. 질문마다 적용된 페르소나가 배지로 보인다).
6. 신입 면접은 녹음 · 실시간 추천 · AI 리포트가 없다. 신입에는 면접 방 화면이 없고, 신입 에이전트의 면접 AI 사용 여부는 처음 값이 N이다. 관리자가 Y로 바꿨을 때 무엇이 생기는지는 정해지지 않았다(만들기 전에 묻는다).

**경력** (면접 한 건 단위)

1. 관리자가 채용 시스템에서 지원자 정보와 면접 일정을 가져온다 → 면접위원에게 권한이 저절로 생긴다.
2. 첨부파일(이력서 등)에서 글자를 추출한다 → 사전 리포트 → 질문 순서로 만든다.
3. 면접위원이 면접 전에 사전 리포트와 질문을 보고, 필요하면 자기 질문을 다시 만든다.
4. 면접일에 면접 방을 시작한다. 한 사람의 마이크로 대화를 받아 적고, 질문을 알아보고, 꼬리 질문을 추천한다.
5. 면접을 끝내면 AI 리포트 작업이 돌고, 끝나면 면접위원마다 메일을 보낸다. 실패하면 정한 횟수만큼 다시 시도한다.
6. 관리자는 면접 평가 탭에서 리포트와 메일 발송 상태를 본다.

## 4. 목업에서 그대로 쓰는 것과 새로 만들 것

### 그대로 옮겨 쓰는 것

`frontend/src` 의 화면 코드는 개발팀 화면 저장소와 같은 구조로 만들었다. 옮기는 방법은 상세 명세 2절 "전환할 때 할 일"의 표를 따른다. 요약하면:

- `features/**`, 목업이 새로 만든 `components/*` 는 폴더째 옮긴다.
- `AppShell.vue`, `router/index.js`, `api/index.js`, `lib/labels.js`, `stores/auth.js`, `Modal.vue` 는 개발팀 파일에 바뀐 줄만 합친다.
- `mocks/**` 는 가짜 서버다. 실제 서버에 붙으면 쓰지 않는다. 다만 **백엔드가 준비되기 전까지 화면 개발과 시연에 계속 쓰므로, API를 바꾸면 가짜 서버도 같은 모양으로 고친다.**
- 실제 서버로 바꾸는 스위치는 `VITE_API_MODE`(`mock` | `api`)와 `VITE_API_BASE_URL` 이다. 화면 코드는 고치지 않는다.

화면에서 서버가 생기면 바꿔야 하는 곳(목업이 화면에서 대신 하던 일):

| 곳 | 지금 | 바꿀 것 |
|---|---|---|
| 사용자와 권한 목록 | 한 번에 다 받아 화면에서 20명씩 나누고 검색 · 탭도 화면에서 거른다 | 서버가 쪽 단위로 준다(`?q=&tab=&page=&size=`) |
| 엑셀 내려받기(신입 면접 일정 · 면접 질문) | 화면이 줄을 받아 `lib/xlsx-lite.js` 로 파일을 만든다 | 서버가 파일을 만들고 화면은 받아 저장한다 |
| 대상 조건의 지원자 정보 목록 | `features/agent/applicant-sources.js` 에 DB 구조를 옮겨 두었다 | 서버가 구분에 맞는 목록을 준다 |
| 로그인 | 사번만 넣는 개발용 로그인, 견본 계정 단추 | 사내 로그인. 개발용 계정 목록은 없앤다 |

### 새로 만들어야 하는 것

목업에는 화면과 API 모양만 있다. 아래는 모두 실제로 만들어야 한다. 항목마다 상세 명세의 "목업과 실제의 차이"를 먼저 읽는다.

| 묶음 | 만들 것 | 상세 명세 |
|---|---|---|
| 로그인 · 권한 | 사내 로그인 연동, 토큰, 모든 API의 서버 쪽 권한 검사(관리자 전용 403, 내 면접이 아니면 404) | 4절, 8절, 9절 |
| 면접위원 권한 | 일정이 들어올 때 사용자를 만들고 권한 · 만료일을 저장한다. 날마다 만료된 권한을 거두는 예약 작업. 인사 정보로 이름 · 부서를 맞춘다 | 21절 2 |
| 신입 파일 올리기 | 엑셀 8종 + 일정 2종을 읽고 검증해 저장한다. 지원자 파일 8종은 다시 올릴 때 면접일이 지난 지원자를 그대로 둔다. 일정 파일 2종은 지금 통째로 바뀌고, 지난 조를 남길지는 미정이다(12절). 목업은 파일 내용을 읽지 않는다(이름과 종류만 본다) | 18절 2 · 3 · 4 · 10 |
| 신입 면접 일정 | 조의 면접위원 · 지원자 고치기를 저장하고 고친 기록을 남긴다 | 18절 4 |
| 경력 가져오기 | 채용 시스템에서 지원자 정보(테이블 7개)와 면접 일정을 받는다. **받는 방식이 정해지지 않았다**(10절) | 19절 2 · 3 |
| 첨부파일 글자 추출 | 원본 파일을 받아 워드 · PPT · PDF는 텍스트 추출, 이미지와 스캔한 PDF는 OCR. 상태(정상 · 글자 적음 · 실패 · 추출 중), 다시 추출 | 19절 11 |
| 사전 리포트 | AI가 지원자 정보로 만든다. 저장하고 만든 때를 남긴다. 관리자가 지원자 팝업에서 **사전 리포트만** 다시 만들 수 있다(질문은 그대로. 면접일부터 잠김. 2026-12-09) | 18절 9, 22절 |
| 면접 질문 만들기 | 지원자 × 사용 중인 면접 종류마다, 에이전트의 질문 유형 · 대상 조건 · 생성 설정으로 만든다. 결과 상태를 남긴다. 정해진 때에 도는 작업 + 관리자의 다시 만들기 | 15절 5 · 6, 18절 9 |
| 면접위원의 질문 다시 만들기 | 면접위원마다 따로 저장한다. **고른 질문 · 예상 꼬리 질문만** 다시 만들고(질문 전부를 한꺼번에 바꾸는 요청은 없다), 그때 고른 페르소나(없으면 페르소나 없이)를 AI에 준다. 페르소나는 **질문 줄마다** 남기고 화면은 질문마다 배지로 보인다. 고르지 않은 질문은 그대로 옮긴다. "처음 질문으로" 되돌리기(모두) | 22절 3 · 5 |
| 꼬리 질문 테스트 | 에이전트 설정 화면에서 샘플 답변으로 실제 꼬리 질문을 만들어 본다 | 15절 7 |
| 면접 방의 실시간 | WebSocket, 받아 적기, 말한 사람 구분, 물은 질문 알아보기, 꼬리 질문 추천, 말로 물으면 채택. 마이크는 한 단말만, 끊기면 다른 면접위원이 이어 받기 | 22절 10, 부록 D |
| AI 리포트 · 메일 | 면접이 끝나면 리포트를 만들고 면접위원마다 메일을 보낸다. 작업 상태와 다시 시도 | 19절 4 ~ 6 |
| 시스템 상태 · AI 모델 | 서비스 연결 상태 · 기다리는 시간 · 대기열을 모은다. 작업별 모델 바꾸기는 백엔드와 Agent 사이의 통로가 필요하다 | 21절 3 · 4 |
| 저장 전반 | 에이전트 설정, 페르소나, 질문 은행, 만든 질문, 물었음 표시, 내 메모. 누가 언제 고쳤는지 | 화면별 절의 "데이터" |

## 5. 꼭 지켜야 하는 업무 규칙

요약이다. 만들 때는 괄호 안의 절을 읽는다. 숫자 가운데 "임의"라고 적은 것은 설정값으로 뺀다.

**범위**

1. 평가 기능을 넣지 않는다. 점수 · 등급 · 합격 여부를 화면에도 AI 리포트에도 쓰지 않는다(회의 D6, 15절 8).
2. 신입은 "질문 완료" · "면접 완료" 같은 진행 상태를 관리하지 않는다(회의 D5). 질문 생성 **결과**(정상 · 실패 등)는 진행 상태가 아니라서 보여 준다(18절 9).
3. 추출된 첨부파일의 글을 사람이 고치는 기능은 두지 않는다(19절 11).

**에이전트** (15절)

4. 구분(신입 · 경력) → 유형(일곱 가지) → 면접 종류(여러 개)다. **면접 종류 하나가 에이전트 하나**이고, 질문 유형 · 꼬리 질문 설정 · 리포트 설정을 따로 가진다.
5. 스위치는 둘이다. "사용 여부"(이 면접 종류의 질문을 만드는가)와 "면접 AI 사용 여부"(면접 중 녹음 · 실시간 꼬리 질문 · AI 리포트를 쓰는가). 면접 AI가 N이면 꼬리 질문 추천 · 리포트 작성 탭이 없다.
6. 유형마다 면접 종류가 하나는 있어야 한다(`AGENT_LAST`). 만든 질문 · 면접 일정 · 질문 은행의 질문이 있는 면접 종류는 지울 수 없고(`AGENT_IN_USE`), 경력의 면접 종류 코드도 바꿀 수 없다(신입의 코드는 시스템이 붙인다). 같은 유형 안에서 이름 · 코드가 겹치면 안 된다.
7. 설정을 바꿔도 **이미 만든 질문은 그대로**다. 다시 만들 때 새 설정이 쓰인다.
8. 만든 질문과 리포트에는 면접 종류의 id 를 저장한다(이름을 바꿔도 이어진다).

**질문과 잠금** (18절 9 · 10)

9. 질문은 지원자 × 사용 중인 면접 종류마다 만든다. 결과는 정상 · 개수 부족 · 대체 질문 · 실패 · 만들기 전 · 만드는 중 · 만들지 않음 일곱 가지다.
10. AI가 질문을 못 만들면 질문 유형에 적어 둔 **대체 질문**을 넣는다.
11. 관리자는 **면접일부터**(당일 포함) 그 면접 종류의 질문을 다시 만들 수 없다(`QUESTION_LOCKED`). 경력은 면접 종류마다 그 면접 일정의 날짜로 보고, 면접 방을 시작한 면접도 잠긴다. 지원자의 마지막 면접일이 지나면 일정이 없는 면접 종류의 질문도 잠긴다. 일정이 아예 없는 지원자는 잠기지 않는다.
12. **면접일이 지난 지원자**(면접일 다음 날부터)의 정보는 고치지 않는다. 지원자 정보를 다시 올리거나 다시 가져오면 오류 없이 그 지원자의 줄을 그대로 두고, 남긴 수를 응답의 `kept` 로 알려 준다. 첨부파일 다시 추출은 409 `APPLICANT_CLOSED` 로 막는다. 면접일이 지난 조도 고칠 수 없다(`SCHEDULE_LOCKED`). 신입 **면접 일정 파일**을 다시 올릴 때 지난 조를 남길지는 정해지지 않았다(지금은 파일 전체가 새 내용으로 바뀐다. 상세 명세 12절).
13. 경력을 다시 가져와도 **시작했거나 끝낸 면접**과 그 기록(물었음, 메모, 리포트)은 그대로 둔다.

**면접위원** (21절 2, 22절)

14. 면접위원은 손으로 추가하지 않는다. 신입 면접위원 파일을 올리거나 경력 일정을 가져오면 저절로 추가된다. 관리자만 손으로 추가한다.
15. 면접위원 권한의 만료일은 **그 사람이 맡은 마지막 면접일 + 3일**이고, 만료일 당일까지 쓸 수 있다. 지나면 회수되어 로그인할 수 없다(`GRANT_EXPIRED`). 맡은 면접이 없으면 권한이 없다(`GRANT_NONE`). 만료 3일 전부터 "곧 만료"로 보인다.
16. 관리자가 한 명은 있어야 한다. 자기 역할은 스스로 바꿀 수 없다.
17. 면접위원이 다시 만든 질문은 **그 면접위원에게만** 보인다. 같은 조 · 같은 면접의 다른 면접위원은 처음 질문을 본다.
18. 경력 면접위원은 면접 방이 시작되면 질문을 다시 만들 수 없다(`REGEN_LOCKED`). 신입은 면접일이 지난 조에서 다시 만들 수 없다(`GROUP_CLOSED`).

**경력 면접 방** (22절 10)

19. 면접일에만 시작할 수 있다(`INTERVIEW_NOT_TODAY`). 면접 AI를 쓰지 않는 면접은 실시간 연결이 없다(`LIVE_DISABLED`).
20. 마이크는 한 단말만 쓴다. 나중에 들어온 면접위원은 듣기 전용이다. 마이크를 맡은 단말이 끊기면 듣기 전용 단말에 알리고, 그 가운데 한 사람이 이어 받는다.
21. 추천한 꼬리 질문은 모두가 같이 본다. 눌러서 채택하면 누른 사람의 질문 목록에 들어가고, 말로 물어 채택된 것은 마이크를 맡은 면접위원의 목록에 들어간다. "물었음" 표시와 메모는 면접위원마다 따로다.
22. 누구든 면접을 끝낼 수 있고, 끝나면 방의 모두에게 바로 알린다.

**리포트와 메일** (19절 4 ~ 6)

23. 처리 순서는 가져오기 → 추출 → 사전 리포트 → 질문 → (면접) → AI 리포트 → 메일이다.
24. AI 리포트는 에이전트의 리포트 설정을 따른다: 리포트 항목마다, 고른 내용(잘 드러난 부분 · 미흡했던 부분 · 근거가 된 답변 인용 · 확인되지 않은 부분)을 적는다. 받아 적은 대화와 함께 면접위원 모두의 질문 목록과 물었음 표시를 AI에 준다.
25. 리포트를 만들지 않는 경우 셋: 면접 AI 사용 여부가 N, 사용 여부가 N, 맞는 에이전트가 없음.

## 6. 데이터와 API

### 받은 DB 구조

- 신입 지원자: 테이블 8개, 접수번호로 잇는다(`docs/schema-newgrad-applicant.sql`, 상세 명세 16절).
- 경력 지원자: `exp_` 테이블 7개, 지원자ID로 잇는다(`docs/schema-experienced-applicant.sql`, 상세 명세 17절). "첨부문서"는 테이블 이름으로만 쓰고 화면에는 "첨부파일"이라고 쓴다.

### 새로 저장해야 하는 것

받은 구조에는 지원자 정보만 있다. 아래는 가짜 서버가 메모리에 들고 있는 묶음이고, 실제로는 테이블이 필요하다. 테이블 이름과 칸은 정해지지 않았다(에이전트 쪽만 상세 명세 15절 9에 제안이 있다).

| 묶음 | 담는 것 | 상세 명세 |
|---|---|---|
| 사용자 · 권한 | 사번, 이름, 부서, 역할, 면접위원 권한(신입 · 경력의 마지막 면접일, 만료일) | 21절 |
| 유형 · 면접 종류 · 설정 | 유형, 면접 종류(= 에이전트), 질문 생성 설정, 질문 유형과 대상 조건, 꼬리 질문 설정, 리포트 설정과 리포트 항목 | 15절 9 |
| 페르소나 | 이름, 설명, 면접 스타일(AI 지시문), 질문 길이, 꼬리 질문 가이드, 지침, 이름 배지 색, 사용 여부. 기본 제공 구분은 없다(어느 것이든 지울 수 있고, 면접위원이 지금 쓰는 질문에 적용한 것만 못 지운다) | 20절 |
| 질문 은행 | 질문, 분야, 에이전트 | 21절 5 |
| 신입 올린 파일 | 파일 종류별 올린 기록(행 수, 올린 사람 · 때) | 18절 |
| 신입 면접 일정 | 조(조 코드, 면접일), 조의 면접위원, 조의 지원자와 순번, 고친 기록 | 18절 4 · 5 |
| 경력 가져온 기록 | 가져온 때 · 사람 · 건수 | 19절 |
| 경력 면접 일정 | 면접(지원자, 면접 종류 코드, 시각, 장소, 면접위원) | 19절 3 · 7 |
| 첨부파일 추출 결과 | 상태, 방법, 원본 형식, 실패 까닭, 추출한 때, 다시 추출한 횟수 · 사람 | 19절 11 |
| 사전 리포트 | 지원자마다. 만든 때 | 18절 9 |
| 만든 질문 | 지원자 × 면접 종류. 질문, 질문 유형, 우선순위, 참고한 지원자 정보, 예상 꼬리 질문, 대체 질문 여부, 생성 결과와 때 | 18절 9 |
| 면접위원이 다시 만든 질문 | 면접위원 × 조 · 지원자 × 면접 종류(신입) 또는 면접위원 × 면접(경력)마다 내 묶음. 질문 줄마다 그때 고른 페르소나(없으면 빈 값)와 그 줄을 실제로 만든 묶음(다시 만든 줄인지 가리는 데 쓴다). 다시 만드는 이유는 없다 | 22절 3 · 5 |
| 면접 방 | 방 상태(만듦 · 진행 · 끝), 시작 · 끝난 때, 끝낸 사람, 마이크를 맡은 사람 | 22절 10 |
| 받아 적은 대화 | 순서, 말한 사람, 글, 때 | 22절 10 |
| 추천한 꼬리 질문 | 어느 질문에 대한 것인지, 출처(미리 만든 것 · 답변에서 만든 것), 채택한 사람 | 22절 10 |
| 물었음 · 내 메모 | 면접위원마다 따로 | 22절 10 |
| AI 리포트 · 메일 작업 | 면접마다 리포트 작업 하나, 면접위원마다 메일 작업 하나. 상태, 시도 횟수, 오류, 다음 시도 때 | 19절 6 |
| AI 모델 배정 | 작업별로 쓰는 모델, 바꾼 기록 | 21절 3 |

### API 공통 규칙

- 기준 주소 `/api/v1`. 로그인 뒤 `Authorization: Bearer <accessToken>`. 401이면 `/auth/refresh` 로 한 번 갱신하고, 안 되면 로그인 화면으로 보낸다(`api/http.js`).
- 오류 응답은 `{ code, message, details }` 이고 HTTP 상태를 함께 쓴다. 화면은 `message` 를 그대로 알림에 보여 주므로 **`message` 는 사용자가 읽는 한국어 문장**이어야 한다. 코드와 문장은 부록 B의 것을 그대로 쓴다.
- 목록은 `{ items }` 로 준다. 쪽 단위 목록(신입 · 경력 지원자, 경력 면접 평가)은 `page`(0부터) · `size`(기본 20, 최대 200)를 받아 `{ items, page, size, total }` 로 준다. 화면별 응답의 정확한 모양은 화면별 절의 API 표와 `mocks/server.js` 의 그 경로를 본다.
- 열거형 값은 영어 대문자 코드로 주고받고, 화면 글자는 `lib/labels.js` 가 바꾼다(부록 C). 면접 종류만은 관리자가 이름을 바꿀 수 있어 응답에 이름(`interviewTypeName`)을 함께 준다.
- 날짜와 시각: 날짜만 있는 값은 `YYYY-MM-DD`, 시각은 ISO 형식이다. "오늘" · "면접일이 지났는가"는 **서버의 한국 시간 기준**으로 판단한다(화면은 `lib/format.js` 의 함수만 쓴다).
- 파일 올리기는 `multipart/form-data` 이고 요청 한 번에 파일 하나다. 신입 지원자 파일은 `table`(어느 정보인지) + `file`, 신입 면접 일정 파일은 `kind`(지원자 일정인지 면접위원인지) + `file` 이다.

### 명세 상태

개발팀 API 명세(`interview-frontend/docs/contract/api-contract.md`)와 견주면:

| 묶음 | 명세 |
|---|---|
| 로그인(`/auth/…`), `/me`, `/system/status`, 페르소나, 면접 방(`/rooms/…`, `/interviews/:id/room` · `questions`, `/follow-ups/:id/use`, `/questions/:id`), 질문 은행 | 있음. 다만 값 일부는 제안이다(8절의 "명세에 아직 없는 제안 값") |
| 에이전트(`/agents…`), 신입(`/new-grad/…`), 경력(`/experienced/…`), 면접위원 화면(`/me/…`), 사용자와 권한(`/admin/users…`), 내 메모 | **제안**. 명세에 없다 |
| AI 모델(`/admin/models…`) | 화면 시안. 명세에 없다 |
| `/recruitments`, `/interviews`(목록) | 명세에 있지만 지금 부르는 화면이 없다. 만들지 않아도 된다(12절) |

제안인 API는 만들기 전에 개발팀의 API 변경 절차로 명세에 넣는다. 그때 경로와 값 이름을 바꾸게 되면 `api/index.js` → `mocks/server.js` → 화면을 함께 고친다.

## 7. 낱말

화면 글자 · 문서 · 코드 주석 · 답변 모두 왼쪽 낱말만 쓴다. 전체 표와 뜻은 `CLAUDE.md` 2장에 있다.

| 쓰는 말 | 쓰지 않는 말 |
|---|---|
| 지원자 | 면접자, 후보자 |
| 면접위원 | 면접관 |
| 관리자 | 채용담당관, 시스템 관리자 |
| 구분(신입 · 경력) → 유형(공채 · 인턴 · 장학생 / 신입박사 · 기업경력 · 기업경력+박사 · 기업경력+석사) → 면접 종류(인성 면접 · 직무 면접 …) | 채용 유형, 상세 유형, 면접 유형 |
| 에이전트(면접 종류 하나의 AI 설정) | - |
| 질문 유형 | 질문 기준 |
| 리포트 항목, 리포트, 사전 리포트, AI 리포트 | 평가 항목, 보고서 |
| 꼬리 질문(예상 꼬리 질문 / 실시간 꼬리 질문) | 후속 질문 |
| 대체 질문 | 기본 질문 |
| 첨부파일, 추출 / 다시 추출 | 첨부문서(화면 글자로), 변환, 파싱, 재추출 |
| 사용 여부, 면접 AI 사용 여부(값은 Y · N) | 상태, 녹음 사용 |
| 조(신입의 평가위원조) | - |

화면 글자는 짧은 평서문으로, 단추는 동작 이름으로 쓴다("저장", "추가", "지우기", "다시 만들기"). 빈 값은 "-" 대신 무엇이 없는지 적는다("면접위원 없음").

## 8. 만드는 순서

기획 쪽에서 권하는 순서다(임의). 앞 단계가 뒤 단계의 재료가 되도록 놓았다. 단계마다 "가짜 서버로 돌던 화면이 실제 서버에서도 같게 돈다"가 끝나는 기준이다.

| 단계 | 만들 것 | 먼저 필요한 것 | 끝나는 기준 |
|---|---|---|---|
| 0. 준비 | 저장소 확인, 목업 띄워 보기, 규칙 파일 넣기(9절), 제안 API를 명세에 넣기, 10절의 선행 결정 받기 | - | 팀이 명세에 합의했다 |
| 1. 뼈대 | 로그인(개발용 로그인으로 시작, 사내 로그인은 연동 정보가 오면), 공통 틀, 사용자와 권한(관리자 추가 · 역할 바꾸기), 시스템 상태 | - | 두 역할로 로그인해 자기 메뉴만 보인다. 관리자 전용 API가 면접위원에게 403을 준다 |
| 2. 설정 | 에이전트 관리(유형 · 면접 종류 · 질문 유형 · 꼬리 질문 · 리포트 설정), 페르소나, 질문 은행 | 1 | 설정을 저장하고 다시 열면 그대로다. 삭제 · 중복 규칙이 부록 B의 오류로 막힌다 |
| 3. 신입 데이터 | 엑셀 8종 올리기, 지원자 목록 · 팝업, 면접 일정 2종 올리기, 조 고치기, 보기 셋, 면접위원 권한 저절로 주기 | 1, 실제 엑셀 양식 | 견본 파일을 올리면 목업과 같은 목록 · 숫자가 나온다 |
| 4. 질문 만들기 | 사전 리포트, 질문 생성 작업, 결과 상태, 관리자의 다시 만들기, 잠금, 질문 엑셀 내려받기 | 2, 3, Agent | 지원자 × 면접 종류마다 결과가 남고, 면접일부터 잠긴다 |
| 5. 면접위원 · 신입 | 내 조 목록, 조 면접, 질문 창, 질문 다시 만들기 · 처음 질문으로 | 4 | 두 면접위원이 같은 지원자를 각자 다시 만들어도 서로 섞이지 않는다 |
| 6. 경력 데이터 | 가져오기, 첨부파일 추출 · 다시 추출, 지원자 목록 · 팝업, 면접 일정, 권한 저절로 주기 | 1, 2, 채용 시스템 연동 방식 | 다시 가져와도 지난 지원자와 진행한 면접이 그대로다 |
| 7. 면접위원 · 경력 | 내 면접 목록, 사전 리포트, 질문 다시 만들기, 면접 방(실시간), 내 메모 · 물었음 | 4, 6, Agent의 실시간 | 두 단말이 한 방에 들어가 마이크 한 대 · 듣기 전용 · 이어 받기가 된다 |
| 8. 리포트 · 메일 | AI 리포트 작업, 메일 작업, 다시 시도, 면접 평가 탭, 면접 후 화면 | 7, 메일 연동 | 면접을 끝내면 리포트가 만들어지고 면접위원마다 메일 상태가 보인다 |
| 9. 운영 | 권한 회수 예약 작업, AI 모델 바꾸기, 고친 기록 · 내려받은 기록, 보관 기간 | 전부 | 만료일이 지난 면접위원이 로그인하지 못한다 |

1 · 2단계는 개발용 로그인과 견본 인사 정보로 바로 시작할 수 있다. 사내 로그인 · 인사 정보 조회 · 권한 구조 · 면접 종류 코드가 정해지면 그 부분만 바꾼다. 3 · 6단계는 고객이 주는 자료(엑셀 양식, 연동 방식)가 있어야 끝난다.

## 9. AI 코딩 도구로 만들 때

AI 코딩 도구(Claude Code, OpenCode 등)에게 일을 시켜 만드는 것을 전제로 한 규칙이다. 사람이 직접 짤 때도 같다.

### 원칙

1. **한 번에 한 조각.** 화면 하나 또는 API 묶음 하나를 한 작업으로 한다. "경력 메뉴 전체"처럼 크게 시키지 않는다.
2. **읽을 것을 정해 준다.** 상세 명세는 길어서 통째로 넣으면 앞부분을 흘린다. 작업마다 읽을 절 번호를 지시문에 적는다(2절의 표). 이 문서의 5절(업무 규칙)과 7절(낱말)은 늘 함께 준다.
3. **목업을 정답으로 삼는다.** 화면은 새로 디자인하지 않는다. 같은 화면을 가짜 서버(`npm run dev`)와 실제 서버(`npm run dev:api`)로 나란히 띄워 같은지 본다.
4. **API는 모양부터.** 응답 모양 · 오류 코드 · 검증 순서는 `mocks/server.js` 의 그 경로를 읽고 그대로 맞춘다. 속의 계산(견본을 고르는 방식, 타이머)은 따라 하지 않는다.
5. **모르면 멈추고 묻게 한다.** 상세 명세 12절에 있는 것, 명세끼리 어긋나는 것은 지어내지 말고 질문 목록으로 돌려 달라고 한다.
6. **끝났다는 말을 믿지 않고 확인한다.** 아래 "끝났다고 보는 기준"을 작업마다 돌린다.

### 작업 한 건의 순서

1. 만들 조각을 고른다(8절의 단계 안에서 화면 하나 또는 API 묶음 하나).
2. 상세 명세에서 그 절과 "목업과 실제의 차이" 줄을 읽게 한다. 목업에서 그 화면을 직접 눌러 본다.
3. 그 조각의 API가 명세에 있는지 본다. 없으면 명세부터 고친다.
4. 백엔드: 테이블 → API → 검증과 오류 코드 → 테스트. Agent 가 필요한 조각은 Agent 의 입력 · 출력부터 정한다.
5. 화면: `api/index.js` 의 함수가 실제 서버로 가도 같은 모양을 받는지 본다. 화면 코드를 고쳐야 하면 `api/index.js` → `mocks/server.js` → 화면 순서로 고친다.
6. 가짜 서버와 실제 서버로 같은 순서를 눌러 견준다(정상, 빈 목록, 검증 실패, 권한 없음, 잠금).
7. 바뀐 것을 문서에 적는다: API 명세, 상세 명세의 그 절, 새로 임의로 정한 것.

### 지시문 틀

```text
[작업] <화면 또는 API 묶음 이름> 을 실제 서버로 만든다.

[먼저 읽을 것]
- docs/dev-handoff.md 의 5절(업무 규칙), 7절(낱말), 부록 B(오류 코드)
- docs/dev-reference-v2.md 의 <N>절 <소제목>, 그리고 9절에서 이 화면과 관련된 줄
- frontend/src/mocks/server.js 에서 <경로> 를 처리하는 부분 (응답 모양 · 검증 순서 · 오류 코드만 본다)
- frontend/src/features/<기능>/<파일>.vue (이 API를 부르는 화면)

[만들 것]
- <경로와 방식 목록>
- 저장할 테이블: <있으면 적고, 없으면 "제안해서 먼저 보여 줄 것">

[지킬 것]
- 응답 모양과 오류 코드 · 문장은 가짜 서버와 같게 한다. 다르게 해야 하면 이유를 먼저 말한다.
- 가짜 서버의 타이머 · 견본 글 · 번호로 정한 실패는 흉내다. 따라 만들지 않는다.
- 권한 검사는 서버에서 한다. 관리자 전용은 403 FORBIDDEN, 내 면접 · 내 조가 아니면 404.
- docs/dev-reference-v2.md 12절(정해지지 않은 것)에 걸리면 정하지 말고 질문으로 돌려준다.
- 낱말은 지원자 · 면접위원. 평가 · 점수 · 합격 여부는 넣지 않는다.

[끝나는 기준]
- 테스트: 정상, 검증 실패, 권한 없음, 잠금(해당하면)
- 화면을 실제 서버로 띄워 목업과 같은 순서로 눌렀을 때 같은 결과
- 바뀐 API 명세와 문서
```

### 저장소에 넣어 둘 규칙

AI 코딩 도구가 작업마다 읽는 규칙 파일(`AGENTS.md` 나 `CLAUDE.md`)에 아래를 넣어 둔다. 화면 저장소에는 상세 명세 2절 "지키는 규칙" 여덟 줄도 함께 넣는다(개발팀 `AGENTS.md` 에 이미 있으면 겹치는 것은 뺀다).

```text
# DSInterview 공통 규칙

- 낱말: 지원자, 면접위원, 관리자, 구분 > 유형 > 면접 종류, 에이전트, 질문 유형, 리포트 항목, 리포트,
  꼬리 질문, 대체 질문, 첨부파일, 추출. "면접자 · 면접관 · 후보자 · 평가 항목 · 보고서 · 재추출"은 쓰지 않는다.
- 평가(점수 · 등급 · 합격 여부) 기능은 만들지 않는다. AI 리포트에도 쓰지 않는다.
- 화면은 목업(frontend/, dsinterview-mockup-v2.html)과 같게 만든다. 새로 디자인하지 않는다.
- 명세는 docs/dev-reference-v2.md 다. 통째로 읽지 말고 작업에 해당하는 절만 읽는다.
  정해지지 않은 것(12절)은 정하지 말고 묻는다.
- frontend/src/mocks 는 가짜 서버다. 응답 모양 · 오류 코드 · 검증 규칙만 따른다. 타이머와 견본 데이터는 따르지 않는다.
- API를 더하거나 바꾸면 API 명세 → src/api/index.js → src/mocks/server.js → 화면을 함께 고친다.
- 오류는 { code, message } 로 주고 message 는 사용자가 읽는 한국어 문장이다. 코드는 docs/dev-handoff.md 부록 B.
- 권한 검사는 서버가 한다. 화면의 메뉴 막기는 편의일 뿐이다.
- "오늘"과 잠금 판단은 서버의 한국 시간으로 한다. 화면에서 날짜 글자를 잘라 계산하지 않는다.
- 숫자로 된 정책(권한 +3일, 다시 시도 3번 · 10분, 자동 생성 시각 등)은 코드에 박지 않고 설정으로 둔다.
- 화면: 열거형은 lib/labels.js 로 한국어 · 색을 얻는다. 색은 토큰만 쓴다. 기능 폴더끼리 서로 import 하지 않는다.
  같은 뜻의 값은 공통 부품(StatusBadge, TrackBadge, YnBadge, NameChips …)으로만 그린다.
- 끝내기 전에 화면 저장소는 npm run check, 백엔드 · Agent 는 테스트를 통과시킨다.
- 임의로 정한 것은 숨기지 말고 문서의 "임의로 정한 것"에 적는다.
```

### AI가 자주 틀리는 곳

| 틀리는 모양 | 바른 것 |
|---|---|
| 가짜 서버의 흉내를 그대로 구현한다(4초 뒤 성공, 지원자 번호로 실패를 정함, 시연 대본, 면접 시간으로 상태를 정함) | 실제 작업과 실제 결과로 만든다. 상세 명세 9절이 줄마다 "실제에서 할 일"을 적어 두었다 |
| 평가 칸이나 점수를 다시 넣는다(개발팀 예전 코드와 명세에 평가가 남아 있다) | 넣지 않는다. 면접 뒤에는 AI 리포트와 메일 상태만 있다 |
| "면접관" · "후보자" · "평가 항목"으로 쓴다 | 7절의 낱말 |
| 에이전트를 유형마다 둘(인성 · 직무)로 고정한다 | 유형 하나에 면접 종류가 여러 개다. 관리자가 추가 · 삭제 · 이름 변경을 한다 |
| 면접위원이 다시 만든 질문을 그 면접의 공용 질문으로 덮어쓴다 | 면접위원마다 따로 저장한다. 처음 질문은 그대로 남는다 |
| 에이전트 설정을 바꾸면 이미 만든 질문도 바뀌게 한다 | 만든 질문은 저장된 그대로다 |
| 다시 올리기 · 다시 가져오기에서 전부 지우고 새로 넣는다 | 면접일이 지난 지원자, 시작했거나 끝낸 면접은 그대로 둔다. 신입 면접 일정 파일만은 미정이다(12절) |
| 면접위원을 사용자 화면에서 추가하게 만든다 | 일정으로만 들어온다 |
| 화면에서 날짜를 `toISOString().slice(0,10)` 로 만든다 | 자정 ~ 오전 9시에 하루가 어긋난다. `lib/format.js` 의 함수, 서버는 한국 시간 |
| 상태 배지나 색을 화면마다 새로 그린다, 색을 `#hex` 로 쓴다 | 공통 부품과 토큰 |
| 정해지지 않은 것을 그럴듯하게 정해 버린다(채용 시스템 API의 값 이름, 사업부 권한 등) | 묻는다. 임시로 두면 설정으로 빼고 적는다 |
| 지운 화면(지원자 관리 목록, 오늘, 자리 화면)을 다시 만든다 | 상세 명세 5 · 6 · 7절은 지운 화면의 메모다 |

### 끝났다고 보는 기준

- [ ] 상세 명세의 그 절에 적힌 동작이 모두 된다(단추가 꺼지는 조건, 빈 화면 안내, 알림 글 포함).
- [ ] 그 화면의 "목업과 실제의 차이"에 적힌 "실제에서 할 일"을 했거나, 미룬 것을 적었다.
- [ ] 오류가 부록 B의 코드와 문장으로 나온다.
- [ ] 관리자 전용 API를 면접위원 토큰으로 부르면 403, 남의 면접 · 남의 조는 404다.
- [ ] 잠금(면접일, 지난 지원자, 시작한 면접)이 **서버에서** 막힌다.
- [ ] 같은 화면을 가짜 서버와 실제 서버로 눌러 결과가 같다. 브라우저 콘솔 오류가 없다.
- [ ] `npm run check` 와 백엔드 · Agent 테스트가 통과한다.
- [ ] API 명세와 문서를 고쳤다.

## 10. 만들기 전에 정해야 하는 것

상세 명세 12절에 전체가 있다. 여기에는 **정해지지 않으면 그 부분을 만들 수 없는 것**만 뽑았다. 기획 담당자를 거쳐 고객에게 확인한다.

| 정할 것 | 막히는 단계 | 지금 목업의 가정 |
|---|---|---|
| 경력 지원자 정보와 면접 일정을 받는 방식(뷰 테이블인지 API인지, 인증, 주기, 실패했을 때) | 6 | 관리자가 단추를 눌러 한 번에 가져온다 |
| 채용 시스템이 주는 면접 종류 코드의 이름과 값, 유형(`career_type`) 값이 코드인지 글자인지 | 2, 6 | 면접 종류 코드는 `PERSONALITY` · `JOB`, 유형은 코드 |
| 경력 일정의 모양(시각이 있는지, 장소, 면접위원을 사번으로 주는지, 지원자 한 명에 면접 몇 건인지) | 6 | 면접 한 건에 시각 · 장소 · 면접위원이 함께 온다 |
| 신입 엑셀 10종의 실제 양식(열 이름, 시트) | 3 | 지원자 8종은 받은 DB 구조의 테이블마다 파일 하나(첫 행이 열 이름). 일정 2종은 4차 미팅에서 본 고객 파일의 한글 열(접수번호, 평가위원조, 평가조, 면접일자 등). 목업은 파일 내용을 읽지 않는다 |
| 신입의 조가 인성 면접인지 직무 면접인지 가르는 값 | 5 | 가르지 않고 그 유형의 면접 종류를 탭으로 모두 보여 준다 |
| 사내 로그인(AD) 연동 방식, 인사 정보 조회 방식 | 1, 3, 6 | 사번만 넣는 개발용 로그인, 견본 인사 정보 |
| 권한 구조(고객이 주는 권한 레이어, 경력의 사업부 단위 보기 · 총괄) | 1, 6 | 역할 둘. 관리자는 모든 지원부서를 본다 |
| 질문을 만드는 때(밤에 한 번인지, 가져오면 바로인지)와 주기 | 4 | 날마다 02:00 에 만든 것으로 보인다 |
| 면접 중 소리를 받는 방식(대면은 노트북 마이크. 화상 면접은 Knox 미팅의 소리를 어떻게 받는지), 녹음 · 개인정보 동의를 받는 곳 | 7 | 노트북 마이크 한 대. 동의 화면 없음 |
| 메일(보내는 주소, 내용이 리포트 전체인지 링크인지, 면접위원 밖의 받는 사람) | 8 | 면접위원마다 한 통 |
| 사내 브라우저에서 "항상 위 창"(Document Picture-in-Picture. 크롬 · 엣지 116 이상, 보안 연결)을 쓸 수 있는지 | 5, 7 | 되면 항상 위 창, 안 되면 일반 팝업 |
| 지원자 정보 · 녹음 · 대화 기록의 보관 기간과 지우는 때, 내려받은 기록을 남길지 | 9 | 없음 |
| 끝난 면접의 상태를 `DONE` 하나로 줄일지(명세의 `EVALUATING` "평가 대기") | 7, 8 | 둘 다 화면에 "완료"로 보인다 |

**임시로 정한 숫자**(바꿀 수 있게 설정으로 둔다. 상세 명세 11절):

| 무엇 | 지금 값 |
|---|---|
| 면접위원 권한 만료 | 마지막 면접일 + 3일(기획 담당자 결정). "곧 만료"는 3일 전부터(임의) |
| AI 리포트 · 메일의 다시 시도 | 3번, 10분 간격(임의) |
| 질문 자동 생성 시각 | 02:00(임의) |
| 질문 생성 설정의 범위 | 최대 질문 수 1 ~ 10, 예상 꼬리 질문 수 0 ~ 4. 처음 값 5개 · 2개 |
| 실시간 꼬리 질문 | 한 번에 1 ~ 3개(에이전트 설정). 질문 하나에 자동 추천 2번까지(고정. 어디서 정할지 미정) |
| 내 메모 | 4,000자 |
| 목록 한 쪽 | 지원자 50명, 사용자 20명 |
| 화면이 다시 읽는 주기 | 시스템 상태 10초, 면접위원 경력 목록 1분, 리포트 · 메일 진행 중 3 ~ 5초, 면접 방 상태 5초 |

## 11. 부록

코드에서 뽑은 표다(2026-11-27, 커밋 `e423fe7`). 값의 뜻과 응답 모양은 상세 명세의 화면별 절에 있다.

### 부록 A. API 목록

`frontend/src/api/index.js` 의 함수다. 화면은 이 함수만 부른다.

| 묶음 | 함수 | 방식 | 경로 |
|---|---|---|---|
| 로그인 | `authApi.devLogin` | POST | `/auth/dev-login` |
| 로그인 | `authApi.logout` | POST | `/auth/logout` |
| 로그인 | `authApi.me` | GET | `/me` |
| 채용 시즌(지금 부르는 화면 없음) | `recruitmentApi.list` | GET | `/recruitments` |
| 면접의 질문 · 내 메모 | `interviewApi.list` | GET | `/interviews` |
| 면접의 질문 · 내 메모 | `interviewApi.questions` | GET | `/interviews/:id/questions` |
| 면접의 질문 · 내 메모 | `interviewApi.addQuestion` | POST | `/interviews/:id/questions` |
| 면접의 질문 · 내 메모 | `interviewApi.patchQuestion` | PATCH | `/questions/:questionId` |
| 면접의 질문 · 내 메모 | `interviewApi.myMemo` | GET | `/interviews/:id/my-memo` |
| 면접의 질문 · 내 메모 | `interviewApi.saveMyMemo` | PUT | `/interviews/:id/my-memo` |
| 면접 방 | `roomApi.open` | POST | `/interviews/:interviewId/room` |
| 면접 방 | `roomApi.get` | GET | `/rooms/:id` |
| 면접 방 | `roomApi.start` | POST | `/rooms/:id/start` |
| 면접 방 | `roomApi.end` | POST | `/rooms/:id/end` |
| 면접 방 | `roomApi.ticket` | POST | `/rooms/:id/ticket` |
| 면접 방 | `roomApi.utterances` | GET | `/rooms/:id/utterances` |
| 면접 방 | `roomApi.followUps` | GET | `/rooms/:id/follow-ups` |
| 면접 방 | `roomApi.useFollowUp` | POST | `/follow-ups/:followUpId/use` |
| 에이전트 관리 | `agentApi.list` | GET | `/agents` |
| 에이전트 관리 | `agentApi.get` | GET | `/agents/:id` |
| 에이전트 관리 | `agentApi.create` | POST | `/agents` |
| 에이전트 관리 | `agentApi.update` | PATCH | `/agents/:id` |
| 에이전트 관리 | `agentApi.remove` | DELETE | `/agents/:id` |
| 에이전트 관리 | `agentApi.questionTypes` | GET | `/agents/:id/question-types` |
| 에이전트 관리 | `agentApi.addQuestionType` | POST | `/agents/:id/question-types` |
| 에이전트 관리 | `agentApi.saveQuestionType` | PUT | `/agents/:id/question-types/:questionTypeId` |
| 에이전트 관리 | `agentApi.removeQuestionType` | DELETE | `/agents/:id/question-types/:questionTypeId` |
| 에이전트 관리 | `agentApi.orderQuestionTypes` | POST | `/agents/:id/question-types/order` |
| 에이전트 관리 | `agentApi.saveQuestionBan` | PUT | `/agents/:id/question-ban` |
| 에이전트 관리 | `agentApi.saveQuestionSetting` | PUT | `/agents/:id/question-setting` |
| 에이전트 관리 | `agentApi.followUp` | GET | `/agents/:id/follow-up` |
| 에이전트 관리 | `agentApi.followUpDefault` | GET | `/agents/:id/follow-up/default` |
| 에이전트 관리 | `agentApi.saveFollowUp` | PUT | `/agents/:id/follow-up` |
| 에이전트 관리 | `agentApi.testFollowUp` | POST | `/agents/:id/follow-up/test` |
| 에이전트 관리 | `agentApi.report` | GET | `/agents/:id/report` |
| 에이전트 관리 | `agentApi.reportDefault` | GET | `/agents/:id/report/default` |
| 에이전트 관리 | `agentApi.saveReport` | PUT | `/agents/:id/report` |
| 경력(관리자) | `experiencedApi.applicantSync` | GET | `/experienced/applicant-sync` |
| 경력(관리자) | `experiencedApi.runApplicantSync` | POST | `/experienced/applicant-sync` |
| 경력(관리자) | `experiencedApi.applicants` | GET | `/experienced/applicants` |
| 경력(관리자) | `experiencedApi.applicant` | GET | `/experienced/applicants/:applicantId` |
| 경력(관리자) | `experiencedApi.regenerateQuestions` | POST | `/experienced/applicants/:applicantId/questions/regenerate` |
| 경력(관리자) | `experiencedApi.regenerateBrief` | POST | `/experienced/applicants/:applicantId/pre-interview-report/regenerate` |
| 경력(관리자) | `experiencedApi.regenerateCheckQuestions` | POST | `/experienced/questions/regenerate-check` |
| 경력(관리자) | `experiencedApi.reextractAttachments` | POST | `/experienced/applicants/:applicantId/attachments/re-extract` |
| 경력(관리자) | `experiencedApi.reextractCheckAttachments` | POST | `/experienced/attachments/re-extract-check` |
| 경력(관리자) | `experiencedApi.schedule` | GET | `/experienced/schedule` |
| 경력(관리자) | `experiencedApi.reports` | GET | `/experienced/reports` |
| 경력(관리자) | `experiencedApi.report` | GET | `/experienced/reports/:interviewId` |
| 신입(관리자) | `newGradApi.applicantFiles` | GET | `/new-grad/applicant-files` |
| 신입(관리자) | `newGradApi.uploadApplicantFile` | POST(파일) | `/new-grad/applicant-files` |
| 신입(관리자) | `newGradApi.applicants` | GET | `/new-grad/applicants` |
| 신입(관리자) | `newGradApi.applicant` | GET | `/new-grad/applicants/:applicantNo` |
| 신입(관리자) | `newGradApi.regenerateQuestions` | POST | `/new-grad/applicants/:applicantNo/questions/regenerate` |
| 신입(관리자) | `newGradApi.regenerateBrief` | POST | `/new-grad/applicants/:applicantNo/pre-interview-report/regenerate` |
| 신입(관리자) | `newGradApi.regenerateCheckQuestions` | POST | `/new-grad/questions/regenerate-check` |
| 신입(관리자) | `newGradApi.questionExport` | GET | `/new-grad/questions/export` |
| 신입(관리자) | `newGradApi.scheduleFiles` | GET | `/new-grad/schedule-files` |
| 신입(관리자) | `newGradApi.uploadScheduleFile` | POST(파일) | `/new-grad/schedule-files` |
| 신입(관리자) | `newGradApi.schedule` | GET | `/new-grad/schedule` |
| 신입(관리자) | `newGradApi.scheduleMembers` | GET | `/new-grad/schedule/members` |
| 신입(관리자) | `newGradApi.scheduleApplicants` | GET | `/new-grad/schedule/applicants` |
| 신입(관리자) | `newGradApi.saveScheduleGroup` | PUT | `/new-grad/schedule/groups/:groupCode` |
| 신입(관리자) | `newGradApi.scheduleExport` | GET | `/new-grad/schedule/export` |
| 페르소나 | `personaApi.list` | GET | `/personas` |
| 페르소나 | `personaApi.create` | POST | `/admin/personas` |
| 페르소나 | `personaApi.update` | PATCH | `/admin/personas/:id` |
| 페르소나 | `personaApi.remove` | DELETE | `/admin/personas/:id` |
| 사용자와 권한 | `adminApi.users` | GET | `/admin/users` |
| 사용자와 권한 | `adminApi.lookupUser` | GET | `/admin/users/lookup` |
| 사용자와 권한 | `adminApi.addUser` | POST | `/admin/users` |
| 사용자와 권한 | `adminApi.setRole` | PATCH | `/admin/users/:id` |
| AI 모델 | `modelApi.get` | GET | `/admin/models` |
| AI 모델 | `modelApi.assign` | PUT | `/admin/models/tasks/:taskKey` |
| 질문 은행 | `miscApi.questionBank` | GET | `/question-bank` |
| 질문 은행 | `miscApi.addBankQuestion` | POST | `/question-bank` |
| 질문 은행 | `miscApi.removeBankQuestion` | DELETE | `/question-bank/:id` |
| 면접위원 화면 | `myApi.newGradGroups` | GET | `/me/new-grad/groups` |
| 면접위원 화면 | `myApi.newGradGroup` | GET | `/me/new-grad/seasons/:season/groups/:kind/:code` |
| 면접위원 화면 | `myApi.newGradGroupApplicant` | GET | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo` |
| 면접위원 화면 | `myApi.regenerateNewGradQuestions` | POST | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo/questions/regenerate` |
| 면접위원 화면 | `myApi.resetNewGradQuestions` | POST | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo/questions/reset` |
| 면접위원 화면 | `myApi.experiencedInterviews` | GET | `/me/experienced/interviews` |
| 면접위원 화면 | `myApi.experiencedInterview` | GET | `/me/experienced/interviews/:id` |
| 면접위원 화면 | `myApi.regenerateExperiencedQuestions` | POST | `/me/experienced/interviews/:id/questions/regenerate` |
| 면접위원 화면 | `myApi.resetExperiencedQuestions` | POST | `/me/experienced/interviews/:id/questions/reset` |
| 시스템 상태 | `systemApi.status` | GET | `/system/status` |

모두 87개다(2026-12-09에 사전 리포트만 다시 만들기 둘을 더함).

### 부록 B. 오류 코드

`frontend/src/mocks/server.js` 가 돌려주는 오류다. 같은 코드가 상황에 따라 다른 문장으로 나오는 것도 있어, 문장은 그 경로의 코드를 함께 본다. `${…}` 는 값이 들어가는 자리다. `MOCK_ROUTE_MISSING` 은 가짜 서버 전용이다.

| 상태 | 코드 | 문장(처음 나오는 것) |
|---|---|---|
| 400 | `APPLICANT_NOT_FOUND` | 찾을 수 없는 지원자가 있습니다. |
| 400 | `BANK_AGENT` | 에이전트를 골라 주세요. |
| 400 | `BANK_AGENT_OFF` | 면접 AI를 쓰는 에이전트만 고를 수 있습니다. |
| 400 | `BANK_TEXT` | 질문을 적어 주세요. |
| 400 | `COPY_TRACK_MISMATCH` | 신입과 경력은 참고하는 지원자 정보가 달라 서로 복사할 수 없습니다. |
| 400 | `INTERVIEW_TYPE_INVALID` | 면접 종류를 골라 주세요. |
| 400 | `MEMBER_NOT_FOUND` | 찾을 수 없는 면접위원이 있습니다. |
| 400 | `MODEL_NOT_AVAILABLE` | 이 작업에 쓸 수 없는 모델입니다. |
| 400 | `NOT_EXCEL` | 엑셀 파일(.xlsx)만 올릴 수 있습니다. |
| 400 | `PERSONA_NAME_REQUIRED` | 페르소나 이름을 적어 주세요. |
| 400 | `PERSONA_NOT_AVAILABLE` | 쓸 수 없는 페르소나입니다. |
| 400 | `QUESTION_REQUIRED` | 다시 만들 질문을 골라 주세요. |
| 400 | `ROLE_INVALID` | 면접위원은 면접 일정이 들어오면 저절로 추가됩니다. 여기서는 관리자만 추가합니다. |
| 400 | `VALIDATION` | 같은 면접위원이 두 번 들어 있습니다. |
| 401 | `UNAUTHORIZED` | 로그인 정보가 없습니다. 다시 로그인해 주세요. |
| 403 | `FORBIDDEN` | 관리자만 할 수 있습니다. |
| 403 | `GRANT_EXPIRED` | 면접위원 권한이 ${…}에 끝났습니다. 관리자에게 문의해 주세요. |
| 403 | `GRANT_NONE` | 맡은 면접이 없어 면접위원 권한이 없습니다. 면접 일정에 들어가면 권한이 생깁니다. |
| 404 | `AGENT_NOT_FOUND` | 에이전트를 찾을 수 없습니다. |
| 404 | `APPLICANT_NOT_FOUND` | 지원자를 찾을 수 없습니다. |
| 404 | `ATTACHMENT_NOT_FOUND` | 첨부파일을 찾을 수 없습니다. |
| 404 | `EXP_REPORT_NOT_FOUND` | 끝난 면접을 찾을 수 없습니다. |
| 404 | `FOLLOW_UP_NOT_FOUND` | 꼬리 질문을 찾을 수 없습니다. |
| 404 | `GROUP_APPLICANT_NOT_FOUND` | 이 조의 지원자가 아닙니다. |
| 404 | `GROUP_NOT_FOUND` | 조를 찾을 수 없습니다. |
| 404 | `HR_NOT_FOUND` | 인사 정보에서 찾을 수 없는 사번입니다. |
| 404 | `MOCK_ROUTE_MISSING` | 모의 API에 없는 경로입니다: ${…} ${…} |
| 404 | `MODEL_TASK_NOT_FOUND` | 작업을 찾을 수 없습니다. |
| 404 | `MY_INTERVIEW_NOT_FOUND` | 내가 면접위원인 면접이 아닙니다. |
| 404 | `PERSONA_NOT_FOUND` | 페르소나를 찾을 수 없습니다. |
| 404 | `QUESTION_NOT_FOUND` | 질문을 찾을 수 없습니다. |
| 404 | `QUESTION_TYPE_NOT_FOUND` | 질문 유형을 찾을 수 없습니다. |
| 404 | `ROOM_NOT_FOUND` | 면접 방을 찾을 수 없습니다. |
| 404 | `SCHEDULE_DAY_NOT_FOUND` | 그 날 면접을 보는 지원자가 없습니다. |
| 404 | `USER_NOT_FOUND` | 사용자를 찾을 수 없습니다. |
| 409 | `AGENT_CODE_DUPLICATE` | 같은 유형에 같은 코드의 면접 종류가 있습니다. |
| 409 | `AGENT_IN_USE` | 이 면접 종류로 만든 질문이나 면접 일정이 있어 코드를 바꿀 수 없습니다. |
| 409 | `AGENT_LAST` | 유형마다 면접 종류가 하나는 있어야 합니다. |
| 409 | `AGENT_NAME_DUPLICATE` | 같은 유형에 같은 이름의 면접 종류가 있습니다. |
| 409 | `APPLICANT_CLOSED` | 면접일이 지난 지원자의 정보는 고칠 수 없습니다. |
| 409 | `BRIEF_LOCKED` | 면접일부터는 사전 리포트를 다시 만들 수 없습니다. |
| 409 | `BRIEF_RUNNING` | 이미 사전 리포트를 만드는 중입니다. |
| 409 | `EXTRACT_NOTHING` | 다시 추출할 첨부파일이 없습니다. |
| 409 | `EXTRACT_RUNNING` | 이미 추출하는 중입니다. |
| 409 | `GROUP_CLOSED` | 면접일이 지난 조에서는 질문을 다시 만들 수 없습니다. |
| 409 | `INTERVIEW_NOT_TODAY` | 면접일에만 면접을 시작할 수 있습니다. |
| 409 | `LAST_ADMIN` | 관리자가 한 명은 있어야 합니다. |
| 409 | `LIVE_DISABLED` | 면접 AI를 쓰지 않는 에이전트는 실시간 꼬리 질문이 없어 테스트할 수 없습니다. |
| 409 | `MODEL_DOWN` | 멈춰 있는 모델로는 바꿀 수 없습니다. |
| 409 | `PERSONA_IN_USE` | 면접위원이 이 페르소나로 만든 질문이 있어 삭제할 수 없습니다. 더 쓰지 않으려면 사용을 꺼 주세요. |
| 409 | `PERSONA_NAME_TAKEN` | 같은 이름의 페르소나가 이미 있습니다. |
| 409 | `QUESTION_EXPORT_EMPTY` | 받을 수 있는 질문이 없습니다. 정상적으로 만들어진 질문만 받을 수 있습니다. |
| 409 | `QUESTION_LOCKED` | 면접일부터는 질문을 다시 만들 수 없습니다. |
| 409 | `QUESTION_NOTHING` | 다시 만들 질문이 없습니다. |
| 409 | `QUESTION_NO_AGENT` | 이 면접 종류는 없거나 사용하지 않아 질문을 다시 만들 수 없습니다. |
| 409 | `QUESTION_RUNNING` | 이미 질문을 만드는 중입니다. |
| 409 | `QUESTION_TYPE_EXISTS` | 같은 이름의 질문 유형이 이미 있습니다. |
| 409 | `REGEN_LOCKED` | 면접이 시작된 뒤에는 질문을 다시 만들 수 없습니다. |
| 409 | `REGEN_NO_AGENT` | 질문을 만들 에이전트가 없습니다. |
| 409 | `REPORT_ITEM_EXISTS` | 같은 이름의 리포트 항목이 있습니다. |
| 409 | `ROOM_ENDED` | 이미 끝난 면접입니다. |
| 409 | `ROOM_NOT_STARTED` | 시작하지 않은 면접은 종료할 수 없습니다. |
| 409 | `SCHEDULE_LOCKED` | 면접일이 지난 조는 고칠 수 없습니다. |
| 409 | `SELF_ROLE` | 내 역할은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요. |
| 409 | `USER_EXISTS` | 이미 등록된 사용자입니다. |

화면 쪽에서 만드는 오류: 서버에 닿지 못하면 `NETWORK` "서버에 연결할 수 없습니다. 네트워크를 확인해 주세요."

### 부록 C. 열거형

`frontend/src/lib/labels.js` 의 표다. 색은 그 파일에 있다.

| 표 | 값 = 화면 글자 |
|---|---|
| `TRACK` | `NEW_GRAD` 신입 · `EXPERIENCED` 경력 |
| `APPLICANT_TYPE` | `OPEN` 공채 · `INTERN` 인턴 · `SCHOLARSHIP` 장학생 · `PHD` 신입박사 · `CAREER` 기업경력 · `CAREER_PHD` 기업경력+박사 · `CAREER_MASTER` 기업경력+석사 |
| `INTERVIEW_TYPE` | `PERSONALITY` 인성 면접 · `JOB` 직무 면접 |
| `QUESTION_RESULT` | `OK` 정상 · `SHORT` 개수 부족 · `FALLBACK` 대체 질문 · `FAILED` 실패 · `NONE` 만들기 전 · `RUNNING` 만드는 중 · `SKIPPED` 만들지 않음 |
| `EXTRACT_RESULT` | `OK` 정상 · `LOW` 글자 적음 · `FAILED` 실패 · `RUNNING` 추출 중 |
| `EXTRACT_METHOD` | `TEXT` 텍스트 추출 · `OCR` OCR |
| `FILE_KIND` | `WORD` 워드 · `PPT` PPT · `PDF` PDF · `IMAGE` 이미지 · `OTHER` 기타 |
| `INTERVIEW_STATUS` | `WAITING` 일정 전 · `SCHEDULED` 예정 · `IN_PROGRESS` 진행 중 · `EVALUATING` 완료 · `DONE` 완료 · `CANCELED` 취소 |
| `REPORT_JOB` | `SKIPPED` 만들지 않음 · `PENDING` 대기 · `RUNNING` 만드는 중 · `RETRY` 다시 시도 예정 · `SUCCEEDED` 만들어짐 · `FAILED` 실패 |
| `MAIL_JOB` | `SKIPPED` 보내지 않음 · `PENDING` 대기 · `RUNNING` 보내는 중 · `RETRY` 다시 시도 예정 · `SUCCEEDED` 발송됨 · `FAILED` 실패 |
| `REPORT_STATE` | `SKIPPED` 리포트 없음 · `DONE` 완료 · `RUNNING` 진행 중 · `CHECK` 확인 필요 |
| `REGEN_REASON` | `NOT_FIT` 지원자의 이력과 맞지 않음 · `TOO_GENERAL` 질문이 너무 일반적임 · `ALREADY_KNOWN` 서류로 이미 확인한 내용 · `GO_DEEPER` 더 깊이 묻고 싶음 · `TONE` 말투를 바꾸고 싶음 |
| `SPEAKER` | `INTERVIEWER` 면접위원 · `CANDIDATE` 지원자 · `UNKNOWN` 미확인 |
| `FOLLOW_UP_ORIGIN` | `PREPARED` 미리 만든 질문 · `ANSWER` 답변에서 만듦 |
| `SYSTEM_STATUS` | `OK` 정상 · `DEGRADED` 지연 · `DOWN` 멈춤 |
| `GRANT_STATE` | `ACTIVE` 사용 중 · `SOON` 곧 만료 · `REVOKED` 회수됨 · `NONE` 맡은 면접 없음 |
| `GRANT_SOURCE` | `NEW_GRAD` 신입 일정 · `EXPERIENCED` 경력 일정 |
| `MODEL_KIND` | `LLM` LLM · `STT` 음성 인식 |
| `MODEL_TASK_GROUP` | `REALTIME` 면접 중(빠른 응답이 필요한 작업) · `QUALITY` 면접 전 · 후(품질이 중요한 작업) · `STT` 음성 인식 |
| `REPORT_SKIP` | `LIVE_OFF` 이 면접의 에이전트는 면접 AI 사용 여부가 N이라 녹음을 하지 않습니다. · `AGENT_OFF` 이 면접의 에이전트는 사용 여부가 N입니다. · `NO_AGENT` 이 지원자의 유형과 면접 종류에 맞는 에이전트가 없습니다. |
| `CONDITION_MODE` | `AND` 모두 만족 · `OR` 하나라도 만족 |
| `ROLE` | `ADMIN` 관리자 · `INTERVIEWER` 면접위원 |

- `INTERVIEW_TYPE` 은 처음 이름이다. 면접 종류는 관리자가 더하고 이름을 바꾸므로 화면은 응답의 `interviewTypeName` 을 먼저 쓴다.
- 질문의 출처 `source`: 명세의 `JD` · `RESUME` · `BANK` · `FOLLOW_UP` · `MANUAL` 에 제안 값 `QUESTION_TYPE`(에이전트의 질문 유형으로 만든 질문)을 더했다.
- 방 상태: `CREATED`(만듦) · `LIVE`(진행) · `ENDED`(끝).

### 부록 D. 면접 방의 실시간 메시지

개발팀 API 명세 3장(Agent WebSocket)이 기준이다. 아래는 목업의 가짜 소켓(`frontend/src/mocks/socket.js`)이 주고받는 것이고, 상세 명세 22절 10에 뜻이 있다.

- 연결: 화면이 `POST /rooms/:id/ticket { audio }` 로 입장권과 주소(`{ ticket, agentWsUrl, expiresIn }`)를 받고, 연결되면 `{ type: "auth", ticket }` 을 보낸다. `audio: true` 는 이 단말이 마이크를 보낸다는 뜻이다.
- 화면 → 서버: `auth`(실제 연결에서만), `role`(말한 사람을 손으로 정함), `question.asked`, `question.added`(채택한 꼬리 질문을 Agent 가 말로도 알아듣게 알림), `utterance.fix`, `followup.request`, 그리고 마이크 소리(16kHz PCM 바이너리). `ping` · `pong` 은 가짜 소켓에 처리만 있고 지금 화면은 보내지 않는다.
- 서버 → 화면: `ready`, `status`, `pong`, `transcript.partial`, `transcript.final`, `transcript.updated`, `question.matched`, `followup.suggested`, `followup.matched`, `error`.
- 마이크 단말이 이미 있는데 마이크를 청하면: 실제 Agent 는 닫힘 코드 4409 로 닫고, 화면이 `audio: false` 입장권을 새로 받아 듣기 전용으로 다시 붙는다. 가짜 소켓은 `error`(`AUDIO_ALREADY_CONNECTED`)만 알리고 그 연결을 듣기 전용으로 둔다.
- **제안**: `status` 메시지에 `audioConnected`(지금 마이크를 맡은 단말이 있는가)를 넣는다. 듣기 전용 단말이 이 값으로 "이어 받기" 띠를 띄운다. 끊긴 것으로 보는 시간은 Agent 쪽에서 정한다.

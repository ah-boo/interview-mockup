# DSInterview 개발 참고 문서 (새 목업)

- 목업 원본(Vue 3 프로젝트): `frontend/`
- 목업 파일(원본을 묶은 결과, 더블클릭으로 열림): `dsinterview-mockup-v2.html`
- 기준: 4차 미팅 회의록 `docs/meeting-20261125-4th.md` (2026-11-25)
- 신입 지원자 DB 구조: `docs/schema-newgrad-applicant.sql` (2026-11-26 사용자가 줌. 16절)
- 경력 지원자 DB 구조: `docs/schema-experienced-applicant.sql` (2026-11-26 사용자가 줌. 17절)
- 맞추는 대상: 개발팀 화면 저장소 `github.com/lala9663/interview-frontend` (2026-11-26에 본 커밋 `04c195c`)
- 마지막 갱신: 2026-12-14
- **2026-11-30 개발팀 v2 화면을 가져옴**: 개발팀이 2026-11-27의 이 목업을 받아 고친 화면 저장소 `github.com/lala9663/interview-frontend-v2`(커밋 `8544e6a`)의 `src` 와 `tailwind.config.js` 를 그대로 가져왔다. 바뀐 것은 23절에 있고, 화면별 절(4 · 15 · 18 ~ 22절)과 어긋나면 **23절이 먼저다**. 함께 보는 개발팀 저장소: `interview-docs-v2`(공통 문서. API 문서 `03-api-contract.md`, 달라진 곳 `23-mockup-diff-2026-11-30.md`), `interview-backend-v2`, `interview-agent-v2`
- 실제 시스템을 만드는 개발자에게 넘기는 시작 문서: `docs/dev-handoff.md` (읽는 순서, 만드는 순서, AI 코딩 도구로 만들 때의 규칙, API · 오류 코드 · 열거형 목록)
- 이 문서에는 새 목업에 지금 들어 있는 것만 적는다. 예전 목업(`interview-mockup-2026-w53.html`)과 예전 문서(`docs/dev-reference.md`)는 참고용이고, 거기에만 있는 화면은 이 문서에 없다.

## 목차

1. 화면 목록
2. 프로젝트 구조와 Vue 3 전환
3. 공통 틀
4. 로그인
5. 관리자 메인: 지원자 관리
6. 면접위원 메인: 오늘
7. 아직 없는 화면
8. 데이터와 API (모의)
9. 목업과 실제의 차이
10. 결정 기록
11. 임의로 정한 것
12. 정해지지 않은 것
13. 기존에서 가져온 것 · 가져오지 않은 것
14. 변경 기록
15. 에이전트 관리
16. 신입 지원자 DB 구조
17. 경력 지원자 DB 구조
18. 신입
19. 경력
20. 페르소나
21. 시스템 관리
22. 면접위원 화면
23. 개발팀 v2 화면에서 가져온 것 (2026-11-30)

## 1. 화면 목록

판정은 다섯이다. **그대로**(개발팀 원본이나 기존 목업의 화면을 그대로 가져옴), **고쳐서**(회의 결정에 맞게 고쳐 가져옴), **새로**(원본에 없어 새로 씀), **아직**(가져올지 정하지 않음. 지금은 이 판정의 화면이 없다. 그런 화면은 주소와 메뉴에 두지 않는다), **뺌**(메뉴와 주소에서 뺐고 화면 파일도 지움).

| 화면 | 주소 (라우트 이름) | 쓰는 사람 | 판정 | 원본 파일 | 절 |
|---|---|---|---|---|---|
| 로그인 | `/login` (`login`) | 모두 | 그대로 (역할 이름만 "면접위원") | `features/auth/LoginPage.vue` | 4 |
| 공통 틀 | 로그인 뒤 모든 화면 | 모두 | 고쳐서 (관리자 메뉴 다섯 개) | `components/AppShell.vue` | 3 |
| 신입 > 채용 시즌 목록 | `/new-grad` (`newgrad`) | 관리자 | 새로 (2026-12-03 사용자 결정. 채용 시즌(채용 마스터) 아래에 지원자 · 면접 일정 · 면접위원 매칭을 둔다. 목록 모양은 지원자 목록과 같다. 등록 팝업 · 마감 · 지우기) | `features/newgrad/SeasonListPage.vue` `SeasonCreateDialog.vue` | 18 |
| 신입 > 지원자 · 질문 | `/new-grad/seasons/:id` (`newgrad-season`) | 관리자 | 고쳐서 (2026-12-03부터 채용 시즌 하나의 화면. 머리에 시즌 이름 · 상태 · 마감 · 지우기(다시 열기는 2026-12-05에 없앴다). 기존 "지원자 등록" 탭을 본보기로. 파일 8개를 올리고 목록만. 질문 엑셀 내려받기는 새로) | `features/newgrad/NewGradPage.vue` `NewGradHead.vue` `ApplicantsTab.vue` `QuestionExportDialog.vue` | 18 |
| 신입 > 면접 일정 | `/new-grad/seasons/:id?tab=schedule` | 관리자 | 고쳐서 (메일함 형태: 날짜 띠 → 조 목록 → 고른 조. `idea` 브랜치 배치판 A안의 형태만 가져옴. 조의 면접위원 · 지원자 고치기, 카드 · 현황판 보기, 조가 없는 지원자, 엑셀 내려받기는 새로 넣음. 달력 보기는 2026-12-03 이전 달력의 모양으로 새로 씀. 같은 날 면접 종류 고르기에 "전체"를 더함) | `features/newgrad/ScheduleTab.vue` `GroupEditor.vue` `ScheduleCards.vue` `ScheduleCardsFolded.vue` `ScheduleBoard.vue` `ScheduleCalendar.vue` `ScheduleExportDialog.vue` `ScheduleUploadDialog.vue` `schedule-kind.js` | 18 |
| 엑셀 올리기 팝업 | (주소 없음) | 관리자 | 고쳐서 (개발팀 `UploadDialog.vue` 를 본보기로. 파일마다 어느 정보인지 정함. 2026-12-03부터 지원자 파일에만 쓴다) | `features/newgrad/ExcelUploadDialog.vue` | 18 |
| 일정 파일 올리기 팝업 | (주소 없음) | 관리자 | 새로 (네 칸 판: 면접 종류(인성 · 직무) × 파일(지원자 일정 · 면접위원). 2026-12-03 사용자 결정. 지원자 파일의 올리기 팝업 모양을 따름) | `features/newgrad/ScheduleUploadDialog.vue` | 18 |
| 경력 > 지원자 · 질문 | `/experienced` (`experienced`) | 관리자 | 새로 (신입의 지원자 · 질문 탭과 같은 구성. 엑셀 대신 API로 가져오기. 첨부파일의 글자 추출 확인 · 다시 추출을 넣음) | `features/experienced/ExperiencedPage.vue` `ExperiencedHead.vue` `ApplicantsTab.vue` `AttachmentStatusCard.vue` | 19 |
| 경력 > 면접 일정 | `/experienced?tab=schedule` | 관리자 | 고쳐서 (기존 "일정 관리" 탭의 경력 쪽을 본보기로 새로 씀. 보기만, 질문 열 없음) | `features/experienced/ScheduleTab.vue` | 19 |
| 경력 > AI 리포트 | `/experienced?tab=report` | 관리자 | 고쳐서 (기존 "면접 평가" 탭의 구성만. 2026-12-05 탭 이름을 "AI 리포트"로. 평가 대신 AI 리포트 · 메일 발송 작업의 상태) | `features/experienced/ReportTab.vue` | 19 |
| AI 리포트 상세 팝업 | (주소 없음) | 관리자 | 새로 (리포트 내용 + 면접위원별 메일 발송) | `features/experienced/ReportDialog.vue` | 19 |
| 에이전트 관리(한 화면) = 구분 · 유형 · 면접 종류 · 하위 탭 | `/agent?track=&type=&id=&sub=` (`agent`) | 관리자 | 고쳐서 (2026-12-14 참고 목업 v4: 목록 · 상세를 한 화면으로. 15절 0) | `features/agent/AgentPage.vue` `AgentKindBar.vue` `SaveBar.vue` | 15 |
| 면접 종류 추가 팝업 | (주소 없음) | 관리자 | 새로 (이름 · 면접 종류 코드(경력) · 다른 면접 종류에서 복사) | `features/agent/AgentKindDialog.vue` | 15 |
| 에이전트 관리 > 질문 유형 · 생성 설정 | `/agent?…&sub=types` · `sub=setting` | 관리자 | 고쳐서 (2026-12-14: 예전 "질문 준비"를 둘로. 왼쪽 순위 묶음 목록 + 오른쪽에서 바로 고치기) | `features/agent/AgentQuestionTab.vue` `QuestionTypeForm.vue` `AgentSettingTab.vue` | 15 |
| ~~질문 유형 만들기 · 수정 팝업(4단계)~~ | - | - | 2026-12-14에 지움(오른쪽 칸 `QuestionTypeForm.vue` 로 바꿈. `QuestionTypeDialog.vue` 파일을 지웠다) | - | 15 |
| 질문 유형 추가 창(새로 만들기 · 가져오기) | (주소 없음) | 관리자 | 새로 (2026-12-02 참고 목업의 기능) | `features/agent/QuestionTypeAddDialog.vue` | 15 |
| 에이전트 관리 > 꼬리 질문 추천 | `/agent?…&sub=follow-up` | 관리자 | 고쳐서 | `features/agent/AgentFollowUpTab.vue` `CopySettingsCard.vue` | 15 |
| 에이전트 관리 > 리포트 작성 | `/agent?…&sub=report` | 관리자 | 고쳐서 ("평가 항목" → "리포트 항목", 평가에 쓰인다는 설명을 뺌) | `features/agent/AgentReportTab.vue` `CopySettingsCard.vue` | 15 |
| 에이전트 등록 | (없음. 예전 `/agent/types/new`) | - | 가져오지 않음 (등록하지 않는다) | - | 15 |
| 페르소나 | `/personas` (`personas`) | 관리자 | 고쳐서 (2026-12-02 참고 목업의 기능으로 다시 짬. 모양은 우리 것) | `features/personas/PersonaPage.vue` · `PersonaDialog.vue` · `PersonaCompare.vue` | 20 |
| 시스템 관리 > 사용자와 권한 | `/admin` (`admin`) | 관리자 | 고쳐서 (기존 목업에만 있던 화면을 새로 씀. "앞으로 맡은 면접"을 뺌) | `features/admin/AdminPage.vue` `AdminHead.vue` `UsersTab.vue` | 21 |
| 시스템 관리 > AI 모델 | `/admin?tab=models` | 관리자 | 고쳐서 (AI 참고 평가 작업을 뺌, 용어) | `features/admin/ModelsTab.vue` | 21 |
| 시스템 관리 > 시스템 상태 | `/admin?tab=system` | 관리자 | 고쳐서 (AI 참고 평가 줄을 뺌, 용어) | `features/admin/SystemStatusTab.vue` | 21 |
| 시스템 관리 > 질문 은행 | `/admin?tab=bank` | 관리자 | 고쳐서 (에이전트에서 고름, 표 모양) | `features/admin/QuestionBankTab.vue` | 21 |
| 시스템 관리 > 코드 관리 | `/admin?tab=codes` (`&group=그룹 코드`) | 관리자 | 새로 (2026-12-03. 개발팀 원본 · 기존 목업에 없다) | `features/admin/CodesTab.vue` | 21 |
| 면접위원 > 신입 | `/interviewer/new-grad` (`iv-newgrad`) | 면접위원 | 고쳐서 (기존 "오늘" 화면의 구성. 면접 한 건이 아니라 조 단위. 2026-12-03 면접일 단위로, 같은 날 조 탭에서 고른 조의 지원자만 보이게 · 관리자 목록과 같은 카드 · 표 모양으로 · 지원자 찾기 뺌) | `features/interviewer/NewGradPage.vue` | 22 |
| 면접위원 > 경력 | `/interviewer/experienced` (`iv-experienced`) | 면접위원 | 고쳐서 (기존 "오늘" 화면에서 경력만, 평가 대신 AI 리포트) | `features/interviewer/ExperiencedPage.vue` | 22 |
| 면접위원 > 신입 > 조 준비 | `/interviewer/new-grad/groups/:season/:kind/:code` (`group-prep`) | 면접위원 | 새로 (2026-12-03 조 면접에서 준비할 때의 일을 나눔: 사전 리포트 · 질문 읽기 · 고른 질문 다시 만들기(고를 때마다 페르소나를 정하고, 질문마다 적용된 페르소나를 배지로 보인다. 2026-12-09). 구성은 조 면접과 같고 기존 조 면접 화면의 모양) | `features/interviewer/GroupPrepPage.vue`, `useNewGradGroup.js` | 22 |
| 면접위원 > 신입 > 조 면접 | `/interviewer/new-grad/groups/:season/:kind/:code/room` (`group-room`. 2026-12-03 주소 끝에 /room. `season` = 채용 시즌 번호(2026-12-03), `kind` = 면접 종류 `PERSONALITY` · `JOB`) | 면접위원 | 고쳐서 (기존 "질문 화면"을 본보기로 새로 씀. 조의 지원자를 넘기며 사전 리포트와 질문을 봄) | `features/interviewer/GroupRoomPage.vue` `RegenerateDialog.vue` | 22 |
| 면접위원 > 경력 > 사전 리포트 | `/interviews/:id` (`prep`) | 면접위원 | 고쳐서 (기존 "면접 준비 = 사전 리포트". 페르소나 카드 대신 신입 조 준비와 같은 "고른 질문 다시 만들기"(질문마다 페르소나. 2026-12-09). 면접위원마다 따로) | `features/interviewer/PrepPage.vue` `InterviewHead.vue` `RegenerateDialog.vue` `RegenBand.vue`, `components/BriefCard.vue` `PreparedQuestionList.vue` `PersonaBadge.vue` | 22 |
| 면접위원 > 경력 > 면접 후 | `/interviews/:id/review` (`review`) | 면접위원 | 고쳐서 (기존 "면접 후"를 본보기로. 2026-12-03 다시 짬: 반으로 나눠 왼쪽 면접 분석 리포트 · 대화 기록 탭, 오른쪽 리포트 항목마다 평가 입력 · 글로벌인재포털 바로가기. 메일 칸은 뺌) | `features/interviewer/ReviewPage.vue` | 22 |
| 면접위원 > 경력 > 면접 방 | `/interviews/:id/room` (`room`) | 면접위원 | 고쳐서 (개발팀 원본의 면접 방에 기존 목업의 질문 창 · 추천 규칙을 얹음. 평가 대신 메모만, 실시간 기능은 에이전트 설정을 따름) | `features/room/RoomPage.vue` `QuestionTreePane.vue` `TranscriptPane.vue` `components/BriefCard.vue` `use-room.js` `room-state.js` `room-socket.js` `use-microphone.js` | 22 |
| 지원자 관리 = 채용 시즌 목록 | (지금 없음. 예전 `/candidate-manage`) | 관리자 | **뺌** (2026-11-26 메뉴에서 뺌. 2026-11-27 화면 파일도 지움) | (지움. 예전 `features/seasons/SeasonListPage.vue`) | 5 |
| 오늘 | (지금 없음. 예전 `/`) | 면접위원 | **뺌** (2026-11-26 메뉴에서 뺌. 2026-11-27 화면 파일도 지움. 면접위원 > 신입 · 경력 화면이 그 모양을 이어받았다) | (지움. 예전 `features/today/TodayPage.vue`) | 6 |
| 아직 없는 화면(자리 화면) | (지금 쓰는 주소 없음) | - | **뺌** (2026-11-27 화면 파일을 지움. 쓰는 주소가 없었다) | (지움. 예전 `features/notyet/NotYetPage.vue`) | 7 |

**지금 상태(2026-11-26)**: 사용자가 "우선 모든 메뉴는 다 삭제해"라고 해서 왼쪽 메뉴의 "오늘"과 "지원자 관리"를 지우고 두 화면을 주소에서 뺐다. 이어서 "우선 관리자 메뉴만 추가해줘 — 신입 경력 에이전트관리 페르소나 시스템관리"라고 해서 **관리자 메뉴 다섯 개**를 넣었다. 다섯 메뉴 모두 화면이 있다: 신입(18절), 경력(19절. 탭 셋 모두), 에이전트 관리(15절), 페르소나(20절), 시스템 관리(21절). 페르소나와 시스템 관리는 2026-11-27 기존 목업의 내용을 가져와 만들었다. 같은 날 **면접위원 메뉴 둘**(신입, 경력)과 각 메뉴의 첫 화면을 넣었다(22절). 신입의 조 면접, 경력의 사전 리포트 · 면접 방 · 면접 후 화면도 같은 날 만들었다. 5 · 6 · 7절은 지운 화면(지원자 관리 목록, 오늘, 자리 화면)의 메모다.

로그인 뒤 처음 화면: 관리자는 첫 메뉴 "신입"(`/new-grad`, 채용 시즌 목록), 면접위원도 자기 첫 메뉴 "신입"(`/interviewer/new-grad`). 주소 없이(`/`) 열면 자기 역할의 처음 화면이 나온다.

## 2. 프로젝트 구조와 Vue 3 전환

새 목업은 개발팀 화면 저장소(`interview-frontend`)와 **같은 도구 · 같은 폴더 구조 · 같은 규칙**으로 만든 Vue 3 프로젝트다. 전환할 때 화면 파일을 개발 저장소로 옮기고 가짜 서버만 떼면 되도록 하려는 것이다. (2026-11-26 사용자 결정)

### 도구 (개발팀과 같은 버전)

JavaScript(타입스크립트 아님), Vue 3.4.38 `<script setup>`, Vite 4.5.5, vue-router 4.4.5, pinia 2.2.4, Tailwind CSS 3.4.14, lucide-vue-next 0.453.0(아이콘), pretendard 1.3.9(글꼴), eslint 8. Node 24, npm 11. 바깥 주소(CDN)는 쓰지 않는다.

### 명령 (`frontend/` 안에서)

| 하는 일 | 명령 |
|---|---|
| 처음 한 번 설치 | `npm install` |
| 개발 서버(가짜 데이터) | `npm run dev` → http://localhost:5173 |
| 목업 파일 만들기 | `npm run build:mockup` → 저장소 맨 위 `dsinterview-mockup-v2.html` |
| 규칙 검사 + 목업 파일 만들기 | `npm run check` |

### 폴더

```text
frontend/
  src/
    api/http.js        서버 요청 한 곳(토큰, 401 처리, 가짜 서버로 바꾸기). 개발팀 파일 그대로
    api/index.js       API 함수 모음. 경로 문자열은 여기에만. 가져온 화면이 쓰는 것만
    mocks/server.js    가짜 서버(경로 표). 개발팀과 같은 구조, 가져온 화면이 쓰는 경로만
    mocks/data.js      견본 데이터(사용자, 채용, 면접, 에이전트 14개, 꼬리 질문 · 리포트의 기본값, 시스템 상태, 인사 정보, 페르소나, AI 모델, 질문 은행)
    mocks/question-types.js  에이전트별 질문 유형 견본 103개
    mocks/applicant-sources.js  대상 조건에서 고르는 지원자 정보 · 항목(신입 · 경력 DB 구조), 값 종류, 시스템 계산. GET /agents/:id/applicant-sources 로 준다(2026-12-04 화면에서 옮김)
    mocks/newgrad.js   신입 지원자 견본(테이블 8개)과 면접 일정 견본(면접 종류마다 파일 2개, 모두 4개)
    mocks/experienced.js  경력 지원자 견본(테이블 7개, 60명) + 면접 일정 견본(113건) + AI 리포트의 견본 글
    mocks/codes.js     코드 관리의 견본(코드 그룹 31개, 코드 120개. DB 설계 codes.md 1 · 2절 그대로)
    mocks/socket.js    면접 방의 가짜 실시간 연결(받아 적기 · 질문 찾기 · 꼬리 질문 추천을 대본대로 흉내). 개발팀 파일을 고침
    stores/auth.js     로그인(+ 역할의 처음 화면 home)
    stores/ui.js       테마, 알림
    stores/codes.js    화면이 읽는 코드(이름 · 순서 · 배지 색). 로그인한 뒤 GET /codes 로 받아 둔다(2026-12-06)
    lib/labels.js      열거형 → 한국어 · 색. 코드 그룹에 있는 값은 코드 표를 먼저 읽고, 못 받았을 때만 이 파일의 이름 · 색(2026-12-06)
    lib/format.js      시각 표기. 개발팀 파일 그대로
    lib/poll.js        주기적으로 다시 읽기. 개발팀 파일 그대로
    lib/floatWindow.js 다른 화면 위에 늘 떠 있는 작은 창 띄우기(항상 위 창. 안 되면 일반 팝업). 신입 조 면접과 경력 면접 방의 질문 창이 쓴다
    lib/question-check.js  지원자 · 질문 탭의 질문 확인(요약, 걸러 보기, 다시 만들기, 지원자 팝업, 만드는 중이면 다시 읽기). 신입 · 경력 탭이 같이 쓴다. 경력은 첨부파일 추출 확인(요약, 다시 추출, 추출 중이면 다시 읽기)도 여기서 한다
    lib/xlsx-lite.js   표 하나를 엑셀 파일(.xlsx)로 만들어 내려받게 한다(목업 전용. 새 의존성 없이 직접 만든다). 신입 면접 일정과 신입 면접 질문의 엑셀 내려받기가 쓴다. 열 너비와 첫 행 고정을 줄 수 있다
    components/        여러 화면이 같이 쓰는 부품(모양은 아래 "모양을 통일하는 부품" 표)
      개발팀 것: AppShell(공통 틀) Modal(팝업) EmptyState(빈 화면) StatusBadge(상태 배지) ToggleSwitch(스위치) Toasts(알림) SystemStatusChip · SystemStatusPanel(시스템 상태)
      목업이 만든 것: SearchBox · FilterTabs(목록 도구 줄) NameChips(이름 배지) TrackBadge(구분) YnBadge(Y · N) CardHead(카드 머리) NumberStepper(− 숫자 +) Pager(쪽 넘기기) StatStrip(숫자 줄)
        BriefCard(사전 리포트 카드) PreparedQuestionList(만든 질문 목록) QuestionResultBadges(목록의 질문 생성 결과 배지) QuestionStatusCard(오른쪽 카드 "면접 질문") ApplicantQuestionDialog(지원자 팝업)
        AttachmentBadge(목록의 첨부파일 추출 배지) AttachmentList(팝업의 첨부파일 목록) AiReportView(AI 리포트 본문)
    features/<기능>/   화면. 한 기능의 파일은 그 폴더 안에만
      auth(로그인) newgrad(신입) experienced(경력) agent(에이전트 관리) personas(페르소나) admin(시스템 관리) interviewer(면접위원 화면) room(경력 면접 방)
      (agent/applicant-sources.js 는 2026-12-04 mocks/applicant-sources.js 로 옮김: 대상 조건의 지원자 정보 · 항목 목록은 서버가 준다)
      agent/rule-text.js          대상 조건 글 읽기 · 검사(「지원자 정보.항목」, 시스템 계산, 모호한 표현, 목록의 상태)
    router/index.js    주소 표
    styles/main.css    색 토큰과 공용 클래스(.btn .card .badge .input …). 개발팀 파일 그대로
  public/audio/pcm16-worklet.js  마이크 소리를 16kHz PCM 으로 바꾸는 처리(면접 방. 개발팀 파일 그대로. 목업 파일에는 들어가지 않는다)
  tailwind.config.js, postcss.config.js, .eslintrc.cjs, jsconfig.json, index.html   개발팀 파일 그대로
  vite.config.js       개발팀 파일에서 주차별 목업 부분만 뺌
```

### 모양을 통일하는 부품

같은 뜻의 값은 화면마다 따로 그리지 않고 아래 부품으로만 그린다(2026-11-26 사용자 지적 "통일성이 없다"를 받아 정함).

| 무엇 | 부품 | 모양 |
|---|---|---|
| 구분(신입 · 경력) | `components/TrackBadge.vue` | 색 점 + 글자. 신입 파란 점, 경력 초록 점 |
| Y · N 값(사용 여부 등) | `components/YnBadge.vue` | 색 점 + 글자, 폭 36px 고정. Y 초록 점, N 회색 점 · 흐린 글자 |
| 열거형 상태(면접 상태 등) | `components/StatusBadge.vue` | 색 점 + 글자. 이름 · 색은 코드 표(코드 관리)를 먼저 쓰고, 못 받았거나 코드 그룹에 없는 값은 `lib/labels.js` 의 표 |
| 여러 개인 이름 | `components/NameChips.vue` | 회색 배지 n개 + "+n" |
| 목록의 검색 칸 · 탭 | `components/SearchBox.vue`, `FilterTabs.vue` | 카드 맨 위 도구 줄 |
| 빈 화면 안내 | `components/EmptyState.vue` | 아이콘 타일 + 제목 + 도움말 |
| 팝업 | `components/Modal.vue` | 보통 512px, `wide` 768px, 더 넓게는 `max-width="1080px"`(목업이 보탠 속성) |
| 카드 머리 | `components/CardHead.vue` | 파란 아이콘 + 제목, 오른쪽에 배지나 작은 단추 |
| 켜고 끄는 스위치 | `components/ToggleSwitch.vue` | 개발팀 파일 그대로 |
| 둘 가운데 하나 고르기(두 칸 버튼) | `components/SegmentedButtons.vue` | 2026-12-09 새로 만듦. 높이 32px 회색 띠 안에 칸마다 높이 26px 버튼. 고른 칸은 흰 면 + 테두리 + 파란 굵은 글자(왼쪽 메뉴에서 고른 메뉴와 같은 모양), 다른 칸은 회색 글자. 값은 부모가 든다(`v-model`, `options: [{ value, label, title }]`). 이미 고른 칸을 누르면 아무 일도 없다. 머리줄의 화면 전환(3절)에 쓴다 |
| − 숫자 + | `components/NumberStepper.vue` | 작은 수를 고를 때 |
| 쪽 넘기기 | `components/Pager.vue` | 서버가 쪽 단위로 주는 목록 아래. "1–50 / 2,000명"과 앞 · 다음 쪽 |
| 숫자 줄 | `components/StatStrip.vue` | 카드로 나누지 않고 세로선으로 나눈 한 줄. 칸마다 작은 이름(흐린 글자) + 큰 숫자와 단위. 숫자에 색을 줄 수 있다(빨강 · 초록). 기존 목업의 숫자 줄과 같은 모양 |
| AI 리포트의 본문 | `components/AiReportView.vue` | 작업 상태에 따른 안내(만드는 중 · 다시 시도 예정 · 실패)와 내용(한 줄 요약, 전체 의견, 각주에 참고한 면접위원 · 질문 수, 리포트 항목별 정리). 관리자의 면접 평가 상세 팝업과 면접위원의 면접 후 화면이 같이 쓴다 |
| 사전 리포트 카드 | `components/BriefCard.vue` | 지원자 줄(`person`: full 첫 글자 타일 + 이름 + 유형 배지 + 한 줄 / none 없음. 위쪽에 이름이 이미 있는 화면은 줄여서 중복을 없앤다. 2026-11-27), 한 줄 요약, 핵심, 확인할 점(왼쪽 주황 세로선. 2026-12-03 디자인 점검 전에는 주황 상자), 이력, 제외한 항목. 면접위원의 조 면접 · 경력 사전 리포트와 관리자의 지원자 팝업이 같이 쓴다 |
| 사전 리포트 카드 | `components/BriefCard.vue` | 관리자의 지원자 팝업과 면접위원 화면이 같이 쓴다. 슬롯 `side`(카드 머리 오른쪽. 없으면 `side` 글) · `notice`(머리 바로 아래의 줄)를 2026-12-09에 더했다 — 관리자 팝업만 "사전 리포트 다시 만들기" 단추와 묻는 줄을 넣는다 |
| 만들어 둔 질문의 목록 | `components/PreparedQuestionList.vue` | 번호, 질문 문장, 질문 유형 배지 · 우선순위 · 참고한 지원자 정보, 대체 질문 배지, 예상 꼬리 질문. 보기만 한다(관리자의 지원자 팝업과 면접위원의 경력 사전 리포트에서는 `selectable` 로 질문 · 꼬리 질문마다 체크 칸을 둔다. 2026-12-03). 면접위원이 페르소나를 골라 다시 만든 질문에는 그 페르소나의 배지(`PersonaBadge`)를 **질문 유형 배지 앞**에, 다시 만든 예상 꼬리 질문에는 **"예상 꼬리 n" 글자 뒤**에 붙인다(질문과 함께 새로 나온 꼬리 질문에는 그 질문의 페르소나, 따로 다시 만든 꼬리 질문에는 그때 고른 페르소나. 2026-12-09 "시안 ①"). 페르소나 없이 다시 만든 것에는 파란 "다시 만듦"(질문은 줄 끝, 꼬리 질문은 문장 뒤)이 붙는다(2026-12-09) |
| 페르소나 배지 | `components/PersonaBadge.vue` | 2026-12-09 새로 만듦. 페르소나의 이름을 그 페르소나의 배지 색(코드 그룹 `BADGE_COLOR`. `badgeToneOf`)으로 그린다. 값 `persona: { name, tone }`. 마우스를 올리면 "(이름) 페르소나로 다시 만든 질문입니다". 면접위원의 질문 목록(신입 조 준비 · 조 면접, 경력 사전 리포트 · 면접 방)과 "고른 질문 다시 만들기" 팝업의 카드가 쓴다. 페르소나 관리 화면의 큰 배지(글자 크기가 다르다)는 그 화면이 따로 그린다 |
| 질문 생성 결과(목록의 칸) | `components/QuestionResultBadges.vue` | 면접 종류마다 배지 하나("인성 면접 5개", "직무 면접 실패". 면접 종류의 이름을 그대로 쓰고 길면 말줄임. 자물쇠는 마지막 배지와 묶는다). 색은 `lib/labels.js` 의 `QUESTION_RESULT`. 잠겼으면 자물쇠 |
| 질문 생성 요약 카드 | `components/QuestionStatusCard.vue` | 지원자 · 질문 탭의 오른쪽 카드 "면접 질문"(상태 한 줄, 설명, 결과마다 건수, 자동 생성 시각, 각주) |
| 첨부파일 추출 배지 | `components/AttachmentBadge.vue` | 경력 지원자 목록의 "첨부파일" 칸. 지원자 한 명의 추출 결과를 점이 있는 배지 하나로("3개" 초록 / "확인 1" 주황 · 빨강 / "추출 중" 파랑). 색은 `EXTRACT_RESULT` |
| 첨부파일 목록 | `components/AttachmentList.vue` | 지원자 팝업의 "첨부파일". 파일마다 문서 종류 · 결과 배지 · 파일 이름 · "형식 · 추출 방법 · 크기 · 글자 수", 까닭 한 줄, "다시 추출". 누르면 추출된 글이 펼쳐진다 |
| 지원자 팝업 | `components/ApplicantQuestionDialog.vue` | 왼쪽 사전 리포트("사전 리포트 다시 만들기") + 오른쪽 면접 질문(면접 종류 탭, 생성 결과, 고른 질문 다시 만들기, 질문이 없거나 확인이 필요할 때의 "질문 만들기" · "질문 다시 만들기"). "전체 다시 만들기"는 2026-12-09에 없앴다. 서버를 부르지 않고 부모가 준 값을 그린다 |

- 목록 표의 열 폭: 짧은 값의 열은 폭을 정해 왼쪽부터 붙이고, 내용이 길어질 수 있는 열 하나(예: 질문 유형)가 남는 폭을 쓴다. 모든 열을 같은 폭으로 벌리지 않는다.
- 값이 없을 때: "-" 대신 무엇이 없는지 흐린 글자로 적는다(예: "질문 유형 없음").
- 등록 · 수정 · 상세 화면: 왼쪽 넓은 카드에 입력, 오른쪽 380px 카드에 관련 정보(`grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]`). 입력 칸은 위에 라벨(`label mb-1 block`), 아래에 도움말(`mt-1 text-[0.82rem] leading-snug text-faint`).
- 왼쪽 메뉴의 아이콘은 기존 목업에 있던 메뉴면 그 아이콘을 쓴다.
- 회색 점 배지: 배지의 색 이름 `neutral` 은 점이 없다. 한 표에 점 있는 배지와 섞이는 "대기" 같은 값은 색 이름을 `idle` 로 둔다(공용 스타일에 없는 이름이라 회색 점이 나온다. `lib/labels.js` 의 `REPORT_JOB` · `MAIL_JOB`).
- 오른쪽 380px 카드와 나란히 놓는 목록 가운데 열이 넓은 것(신입 · 경력의 지원자 목록, 경력의 면접 일정 · AI 리포트, 페르소나, 시스템 관리의 AI 모델 · 시스템 상태)은 화면 폭 1400px부터 나란히 놓고, 그보다 좁으면 카드를 아래로 내린다(`min-[1400px]:grid-cols-[minmax(0,1fr)_380px]`).

### 지키는 규칙 (개발팀 `AGENTS.md` 에서 가져옴)

1. 화면은 `api/index.js` 의 함수만 부른다. `http.js` 를 직접 부르지 않는다.
2. API를 더하면 세 곳을 같이 고친다: `api/index.js` → `mocks/server.js`(같은 경로 · 같은 모양) → 화면.
3. 열거형을 화면에 그대로 쓰지 않는다. `lib/labels.js` 의 표로 한국어와 색을 얻는다. 코드 그룹에 있는 값의 표는 `code('그룹 코드', 표)` 로 묶여 있어 `labelOf` · `toneOf` · `StatusBadge` 가 코드 표의 이름 · 배지 색을 먼저 쓴다. 고르는 칸 · 탭은 `codeOptions`(코드 표의 순서, 사용 중인 코드만), 모든 값을 늘어놓는 곳은 `codeOrder`(코드 표의 순서)를 쓴다. 값 하나를 길게 풀어 쓰는 안내 글은 코드 이름이 아니라 화면 글자다(2026-12-06 사용자 결정, DB 설계 `codes.md` 0.1절).
4. 색은 토큰으로만 쓴다(`bg-surface text-ink border-line text-brand …`). `#hex`, `bg-blue-500` 같은 직접 색을 쓰지 않는다. 예외는 진한 바탕 위의 흰 글자 `text-white` 하나다(알림 · 빨간 "면접 종료" 단추처럼 `bg-bad` · `bg-ok` · `bg-brand` 위. 개발팀 원본도 같다).
   - 모의 데이터로 돌고 있는지(`isMock`)도 화면은 `api/index.js` 에서 가져온다(`api/http.js` 를 직접 가져오지 않는다. 2026-11-27).
   - 날짜는 `lib/format.js` 의 함수로만 만든다: `todayYmd()`(오늘 "2026-11-27"), `ymd(시각)`, `mdOf("2026-11-27")`("11.27 (금)"), `md` · `hm` · `mdhm`. 화면마다 따로 계산하지 않는다(ISO 글자를 잘라 쓰면 자정~오전 9시에 하루 어긋난다).
5. 기능 사이의 import는 `components/`, `lib/`, `api/`, `stores/` 를 거친다. `features/a` 가 `features/b` 의 파일을 가져오지 않는다.
6. 화면을 더하는 순서: `features/<기능>/<Name>Page.vue` → `router/index.js` 에 한 줄 → 메뉴에 보여야 하면 `AppShell.vue` 의 `allNav` 에 한 줄.
7. 관리자 전용 화면은 라우트에 `meta: { admin: true }`. (목업이 보탠 것: 면접위원 전용은 `meta: { interviewer: true }`.)
8. 끝내기 전에 `npm run check` 를 통과시킨다.

### 전환할 때 할 일

| 파일 | 개발 저장소로 옮길 때 |
|---|---|
| `features/**` | 폴더째 옮긴다 |
| `components/SearchBox.vue` `FilterTabs.vue` `NameChips.vue` `TrackBadge.vue` `YnBadge.vue` `CardHead.vue` `NumberStepper.vue` `Pager.vue` `StatStrip.vue` `BriefCard.vue` `PreparedQuestionList.vue` `QuestionResultBadges.vue` `QuestionStatusCard.vue` `ApplicantQuestionDialog.vue` `AttachmentBadge.vue` `AttachmentList.vue` `AiReportView.vue` `PersonaBadge.vue` | 새 부품. 옮긴다 |
| `components/Modal.vue` | 개발팀 파일에 `maxWidth` 속성 한 줄을 합친다 |
| `components/AppShell.vue`, `router/index.js`, `api/index.js`, `lib/labels.js`, `stores/auth.js` | 개발팀 파일에 바뀐 줄만 합친다(메뉴, 라우트, API 함수, 표, `home`) |
| `stores/ui.js` | 개발팀 것을 쓴다(목업은 테마와 알림만 남긴 줄인 판) |
| `mocks/**` | 가짜 서버다. 실제 서버에 붙으면 쓰지 않는다. 개발팀도 같은 구조의 가짜 서버를 쓰므로 필요한 경로만 옮긴다 |
| (지움) `features/notyet/` · `features/today/` · `features/seasons/` | 2026-11-27 사용자 지시로 지웠다. 옮길 것이 없다 |
| API 명세에 없는 값(8절) | 개발팀의 API 변경 절차로 명세에 먼저 넣는다 |

## 3. 공통 틀 (`components/AppShell.vue`)

로그인 화면을 뺀 모든 화면이 같은 틀 안에 나온다.

- **왼쪽 메뉴**(폭 76px 세로 띠)
  - 맨 위 "DS" 로고. 누르면 지금 보는 화면의 처음으로 간다(관리자 화면이면 `/new-grad`, 면접위원 화면이면 `/interviewer/new-grad`. 관리자가 면접위원 화면을 보고 있을 때도 면접위원 화면의 처음이다).
  - 메뉴 항목: 아이콘 + 이름. 지금 보는 화면의 항목은 흰 바탕 · 파란 글자.
  - **관리자 메뉴**(위에서부터, `AppShell.vue` 의 `allNav`):

    | 순서 | 이름 | 아이콘(lucide) | 주소 |
    |---|---|---|---|
    | 1 | 신입 | GraduationCap | `/new-grad` |
    | 2 | 경력 | Briefcase | `/experienced` |
    | 3 | 에이전트 관리 | Bot | `/agent` |
    | 4 | 페르소나 | Drama | `/personas` |
    | 5 | 시스템 관리 | LayoutGrid | `/admin` |

  - **면접위원 메뉴**(2026-11-27): 신입, 경력. 관리자의 신입 · 경력과 이름 · 아이콘이 같고 화면이 다르다(내가 들어가는 면접만 보인다. 22절). 조 면접 화면에서는 신입이, 사전 리포트 · 면접 방 · 면접 후 화면에서는 경력이 켜져 보인다.
  - 메뉴는 지금 보는 화면에 따라 나온다: `admin: true` 인 항목은 관리자 화면에서, `interviewer: true` 인 항목은 면접위원 화면에서. 면접위원은 늘 면접위원 화면이고, 관리자는 아래 "화면 전환 버튼"으로 둘을 오간다(2026-12-09).
  - 맨 아래 단추 둘: 어두운 화면 / 밝은 화면 바꾸기(브라우저에 기억), 로그아웃(누르면 로그인 화면으로).
- **위쪽 줄**(높이 56px)
  - 왼쪽: "DSInterview".
  - 오른쪽: **시스템 상태 단추**, "모의 데이터" 배지, 로그인한 사람(이름 첫 글자 동그라미, 이름, "부서 · 역할"). 역할 글자는 "관리자" / "면접위원". 면접위원은 뒤에 권한 만료일 "· 12.11 (금)까지"가 붙고, 마우스를 올리면 "면접위원 권한은 맡은 마지막 면접일 3일 뒤인 12.11 (금)까지입니다. 그다음 날 0시에 회수됩니다."(로그인할 때 받은 값. 21절 2)
  - **시스템 상태 단추**(`SystemStatusChip.vue`, 개발팀 기능 그대로): 서비스 가운데 가장 나쁜 상태 하나를 보여 준다. 모두 정상이면 "AI 정상", 아니면 "(서비스 이름) 지연|멈춤 · 사전 리포트 약 n초"(서비스 이름 LLM · DB 는 관리자에게만 보이고, 면접위원에게는 "AI 지연|멈춤"으로 적는다. 2026-11-27). 30초마다 다시 읽는다. 누르면 팝업 "시스템 상태": 서비스 연결 상태(백엔드, DB, Agent, 음성 인식, LLM의 정상 / 지연 / 멈춤과 설명), "지금 요청하면 기다리는 시간"(평소 값과 나란히, 평소의 1.5배를 넘으면 주황), 안내 글 "AI가 늦거나 멈춰도 면접은 계속할 수 있습니다. …", "닫기".
  - "모의 데이터" 배지는 가짜 서버로 돌 때만 나온다(마우스를 올리면 "백엔드 없이 모의 데이터로 동작 중").
  - **화면 전환 버튼**(2026-12-09 사용자 결정. `SegmentedButtons.vue`): 로그인한 사람의 이름 **오른쪽**(위쪽 줄의 맨 끝)에 두 칸 버튼 "관리자 | 면접위원". **관리자에게만 보인다**(면접위원에게는 없다). 지금 보는 화면 쪽이 눌린 모양이다.
    - "면접위원"을 누르면 면접위원 화면의 처음(`/interviewer/new-grad`)으로, "관리자"를 누르면 관리자 화면의 처음(`/new-grad`)으로 간다. 이미 눌린 칸을 누르면 아무 일도 없다. 마우스를 올리면 "관리자 화면을 봅니다" / "내가 면접위원으로 들어가는 면접을 봅니다".
    - 면접위원 화면으로 바꾸면 왼쪽 메뉴가 면접위원 메뉴(신입 · 경력)로 바뀌고, 화면은 면접위원이 보는 것과 같다(22절). **자기가 면접위원으로 들어가는 면접만** 보인다(서버가 로그인한 사람의 사번으로 거른다). 일정에 들지 않은 관리자는 빈 안내 "맡은 신입 면접이 없습니다" / "맡은 경력 면접이 없습니다"를 본다.
    - 지금 어느 화면인지는 **주소**가 정한다: 면접위원 화면의 주소(`meta.interviewer`)면 면접위원 화면, 아니면 관리자 화면. 따로 저장하는 값이 없어 새로 고쳐도 보던 화면 그대로이고, 관리자가 면접위원 화면의 주소를 직접 열어도 버튼이 "면접위원" 쪽으로 눌려 보인다.
    - 저장하지 않은 변경이 있는 화면에서 누르면 그 화면의 나가기 확인(`UnsavedDialog`)이 먼저 뜬다(주소 이동이라 다른 메뉴를 누를 때와 같다).
    - 이름 아래의 역할 글자는 바뀌지 않는다(면접위원 화면을 보고 있어도 "People팀 · 관리자"). 시스템 상태 단추의 서비스 이름, AI 리포트의 모델 이름처럼 관리자에게만 보이는 값도 그대로 보인다(역할은 관리자다).
    - 면접 방(`/interviews/:id/room`)은 틀이 없는 화면이라 버튼이 없다. 방에서 나오면 면접위원 화면으로 돌아온다.
    - 버튼을 보일지는 로그인할 때 받은 역할(`user.role === 'ADMIN'`, `stores/auth.js` 의 `isAdmin`)로 정한다. **관리자 권한이 없는 사람에게는 보이지 않는다**(2026-12-09 사용자 확인 "관리자 권한이 없는 사람은 지금 만든 게 보이면 안 됨"). 로그인해 있는 동안 관리자 권한이 빠진 사람은 다시 로그인할 때까지 버튼이 보이지만(바꾼 역할은 다음 로그인부터 적용된다. 21절 2), 관리자 기능은 서버가 403 `FORBIDDEN` 으로 막는다.
    - 화면 읽기 프로그램용 값: 버튼 묶음 `role="group"` · `aria-label="화면 전환"`, 칸마다 `aria-pressed`(눌린 칸이 `true`).
    - 로그인하지 않은 채 면접위원 화면의 주소를 열었다가 관리자로 로그인하면 `?next=` 의 그 주소로 돌아가 면접위원 화면이 열린다(전에는 관리자의 처음 화면으로 보냈다).
- **본문**: 가운데 정렬, 최대 폭 1280px, 안쪽 여백 20px. 본문만 세로로 스크롤된다.
- **권한에 따른 이동**(`router/index.js`)
  - 로그인하지 않고 주소를 열면 로그인 화면으로 간다. 열려던 주소는 `?next=` 에 남겨 로그인 뒤 그 주소로 돌아간다.
  - 로그인한 채 로그인 화면을 열면 처음 화면으로 간다.
  - 면접위원이 관리자 화면의 주소(`meta.admin`)를 열면 처음 화면으로 간다: `/agent` 를 열면 `/interviewer/new-grad` 로. **관리자는 면접위원 화면의 주소(`meta.interviewer`)도 연다**(2026-12-09. 그 전에는 관리자가 `/interviewer/new-grad` 를 열면 `/new-grad` 로 보냈다). 자기가 들지 않은 조 · 면접의 주소를 열면 면접위원과 똑같이 서버가 404를 준다(22절). 주소 없이(`/`) 열거나 없는 주소를 열면 자기 역할의 처음 화면이 나온다(로그인하지 않았으면 로그인 화면). 이때 주소 칸의 글자는 바뀌지 않는다.
  - 없는 주소는 `/` 로 보낸다(그 주소에 붙어 있던 `?값` · `#값` 은 버린다). 예전 주소(`/candidate-manage`)도 지금은 없는 주소다.
  - **주소창을 바로잡는다**(2026-11-27 사용자 결정): 없는 주소나 자기 역할이 아닌 주소로 와서 처음 화면으로 보낼 때, 그 처음 화면이 이미 열려 있던 화면이면 라우터가 "같은 화면"이라며 이동을 멈춰 주소창에 잘못된 주소가 남는다. 그때 주소창을 지금 화면의 주소로 바꾼다(`router.afterEach` 에서 이동 실패의 종류가 `duplicated` 이면 `history.replaceState`). 뒤로 가기 기록은 늘어나지 않는다. 로그아웃한 채로 오면 로그인 화면으로 간다.
- 처음 화면은 `stores/auth.js` 의 `home` 이 정한다(관리자 `newgrad`, 면접위원 `iv-newgrad`). 메뉴가 없던 동안 쓰던 빈 첫 화면(`features/home/HomePage.vue`)은 면접위원 메뉴가 생겨 지웠다(2026-11-27).
- **알림(토스트)**(`components/Toasts.vue`, `stores/ui.js`): 화면 아래 가운데에 뜨고 3.8초 뒤 사라진다. 보통은 검은 바탕, 성공은 초록, 실패는 빨강. 서버 요청이 실패하면 서버가 준 글을 빨간 알림으로 보여 주고, 글이 없으면 "요청을 처리하지 못했습니다."
- **브라우저에 남기는 것**: 로그인한 사용자(`iv.user`)와 토큰(`iv.tokens`)은 `sessionStorage`(탭을 닫으면 사라진다), 화면 밝기(`iv.theme`)는 `localStorage`. 지원자 개인정보는 `localStorage` 나 주소에 넣지 않는다.
- **로그인 시간이 지났을 때**: 서버가 401을 주면 토큰을 한 번 새로 받아 다시 요청하고, 그래도 401이면 로그인 정보를 지우고 `/login?expired=1` 로 보낸다(`api/http.js`, `stores/auth.js`). 가짜 서버로 돌 때는 일어나지 않는다.
- **주소 형식**: 목업 파일은 서버 없이 여는 파일이라 주소의 `#` 뒤로 화면을 가른다(`…/dsinterview-mockup-v2.html#/new-grad`). 개발 서버와 실제 배포는 `#` 없이 쓴다(`VITE_ROUTER`).
- 개발팀 원본에서 가져오지 않은 것: 위쪽 줄의 신입 공채 / 경력 채용 탭과 채용 고르기, 주차별 목업의 "달라진 것" 단추.

## 4. 로그인 (`/login`, `features/auth/LoginPage.vue`)

> **2026-11-30**: 개발팀 v2 화면을 가져와 이 절의 일부가 바뀌었다. 바뀐 것은 23절에 있고, 어긋나면 23절이 먼저다.

개발팀 원본 그대로다. 사내에서는 AD 계정(SSO)으로 로그인하고, 이 화면의 계정 고르기는 개발 · 시연용이다.

- 가운데 카드 하나(폭 400px). 위에 "DS" 로고, "DSInterview", 설명 "면접 전 준비부터 리포트까지 한곳에서"(개발팀 원본의 "보고서"를 2026-11-27 용어에 맞춰 고쳤다). 개발용 계정의 설명은 "관리자 · People팀", "면접위원 · SW개발1그룹", "면접위원 · HW설계팀"(사용자 목록의 부서와 같게).
- **개발용 계정** 목록: 줄마다 이름, "역할 · 부서", 오른쪽에 사번. 누르면 그 줄이 파란 테두리로 바뀌고 아래 사번 칸에 사번이 들어간다.

| 이름 | 설명 | 사번 |
|---|---|---|
| 김서연 | 관리자 · People팀 | E1001 (처음 골라져 있음) |
| 박준호 | 면접위원 · SW개발1그룹 | E1002 |
| 이하린 | 면접위원 · HW설계팀 | E1003 |

- **사번** 입력 칸: 직접 적어도 된다(견본 사용자 E1001~E1008, 면접 일정에 든 면접위원의 사번, 관리자 부서에 든 사람의 사번도 된다). **쓸 수 있는 권한이 없으면 막히고** 아래에 빨간 글 "면접위원 권한이 없습니다. 면접 일정에 들어가면 권한이 생깁니다."가 나온다(2026-12-04 DB 대조 점검: 등록되지 않은 사번 · 권한이 끝난 사람 · 맡은 면접이 없는 사람 모두 같은 글. 전에는 셋을 나눴고, 회수된 견본 "배성훈 E1009"가 있었다). 비어 있으면 로그인하지 않는다.
- **"로그인"** 단추(또는 Enter): 로그인하는 동안은 "로그인하는 중…"으로 바뀌고 다시 누를 수 없다. 성공하면 `?next=` 주소가 있으면 그곳으로, 없으면 처음 화면으로 간다. 실패하면 서버가 준 오류 글을 단추 위에 빨간 글로 보여 준다(없는 사번: "등록되지 않은 사번입니다.").
- 주소에 `?expired` 가 있으면 카드 위에 "로그인 시간이 지났습니다. 다시 로그인해 주세요."
- 카드 아래 한 줄: "사내에서는 AD 계정(SSO)으로 로그인합니다".

## 5. 관리자 메인: 지원자 관리 (`/candidate-manage`, `features/seasons/SeasonListPage.vue`)

**지금은 없는 화면이다.** 2026-11-26 메뉴에서 뺐고(사용자 지시), 주소에 이어져 있지 않던 화면 파일 `features/seasons/SeasonListPage.vue` 는 2026-11-27 사용자 지시로 지웠다("쓰지않는 파일은 지워줘").

- 관리자의 처음 화면은 신입(`/new-grad`)이다. 채용 시즌 단위로 묶어 보는 화면은 없다.
- 이 화면이 쓰던 API 함수 `recruitmentApi.list` 와 가짜 서버의 `/recruitments` 는 남아 있다(명세에 있는 경로다). 지금은 부르는 화면이 없다.
- 다시 필요하면 git 기록(2026-11-27 이전 커밋)에서 화면 파일과 이 절의 예전 글을 되살린다.

## 6. 면접위원 메인: 오늘 (`/`, `features/today/TodayPage.vue`)

**지금은 없는 화면이다.** 2026-11-26 메뉴에서 뺐고(사용자 지시), 화면 파일 `features/today/TodayPage.vue` 는 2026-11-27 사용자 지시로 지웠다.

- 면접위원의 처음 화면은 신입(`/interviewer/new-grad`)이고, "오늘" 화면의 구성(제목 줄의 숫자, 맨 위 "다음 면접" 카드, 오늘 일정, 다가오는 면접, 지난 면접)은 면접위원 > 신입 · 경력 화면이 이어받았다(22절).
- 이 화면이 쓰던 API 함수 `interviewApi.list` 와 가짜 서버의 `/interviews` 는 남아 있다(명세에 있는 경로다). 지금은 부르는 화면이 없다.
- 다시 필요하면 git 기록에서 되살린다.

## 7. 아직 없는 화면 (`features/notyet/NotYetPage.vue`)

**지금은 없는 화면이다.** 메뉴만 있고 화면을 아직 만들지 않은 주소에 두던 목업 전용 안내(`features/notyet/NotYetPage.vue`)였다. 쓰는 주소가 없어 2026-11-27 사용자 지시로 지웠다.

- 주소에 이어지지 않은 메뉴를 다시 둘 일이 생기면 그때 안내 화면을 새로 만든다(실제 서비스로 옮길 것은 아니다).

## 8. 데이터와 API (모의)

가져온 화면이 쓰는 것만 적는다. 경로와 값 이름은 개발팀 API 명세(`interview-frontend/docs/contract/api-contract.md`)를 따른다.

| 방식 | 경로 | 쓰는 곳 | 명세 | 설명 |
|---|---|---|---|---|
| POST | `/auth/dev-login` | 로그인 | 있음 | 보내는 값 `employeeNo`. 돌려주는 값 `accessToken`, `refreshToken`, `expiresIn`, `user`(`role` 은 실제 역할: 개인이나 부서로 관리자 권한이 있으면 `ADMIN`). **쓸 수 있는 권한이 없으면 403 `GRANT_NONE` "면접위원 권한이 없습니다. 면접 일정에 들어가면 권한이 생깁니다." 하나로 막는다**(제안. 2026-12-04 DB 대조 점검: 없는 사번 401 `UNAUTHORIZED` 와 `GRANT_EXPIRED` 를 없앴다). `user.grant` 에 권한 기간을 함께 준다(21절 2) |
| POST | `/auth/logout` | 로그아웃 | 있음 | |
| GET | `/me` | (지금 부르는 화면 없음) | 있음 | 로그인한 사람(`authApi.me`). 개발팀 파일에서 그대로 온 함수다(12절) |
| GET | `/recruitments` | (지금 부르는 화면 없음) | 있음 + **제안** | 채용 시즌 목록 `{ items }`. 지운 지원자 관리 목록(5절)이 불렀다. 가짜 서버는 줄마다 제안 값 `summary`, `createdAt`, `createdBy` 를 붙여 준다(12절) |
| GET | `/interviews?mine=true&page=&size=` | (지금 부르는 화면 없음) | 있음 | 내가 면접위원인 면접. 지운 "오늘" 화면(6절)이 불렀다(12절) |
| (여러 개) | `/agents…` | 에이전트 관리 | **제안** | 15절의 API 표. 모두 관리자가 아니면 403 `FORBIDDEN` "관리자만 할 수 있습니다." |
| (여러 개) | `/new-grad/seasons…` | 신입 | **제안** | 채용 시즌과 그 아래의 신입 경로(2026-12-03). 18절 11의 API 표와 18절 6의 API 표(시즌 아래에 붙는다. 질문 확인은 18절 9). 모두 관리자가 아니면 403. 개발팀 명세의 `/recruitments`(채용, `track` 이 있다)와는 따로 두었다(12절) |
| (여러 개) | `/experienced/…` | 경력 | **제안** | 19절의 API 표(질문 확인은 18절 9, 첨부파일 추출은 19절 11). 모두 관리자가 아니면 403 |
| GET, PUT | `/me/new-grad/groups`, `/me/new-grad/seasons/:season/groups/:kind/:code`, `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:no`, POST `…/applicants/:no/questions/regenerate` · `…/questions/reset`, `/me/experienced/interviews`, `/me/experienced/interviews/:id`, POST `/me/experienced/interviews/:id/questions/regenerate` · `…/questions/reset` | 면접위원 화면 | **제안** | 22절의 API 표. 서버가 로그인한 사람의 사번으로 거른다 |
| GET | `/system/status` | 위쪽 줄, 시스템 관리 > 시스템 상태 | 있음 | `{ checkedAt, services[{ key, name, detail, status, note }], waits[{ key, label, seconds, usual }], queue[{ key, label, waiting, running }], dailySessions[{ date, count }] }`. `queue` 와 `dailySessions` 는 시스템 상태 탭만 쓴다 |
| (여러 개) | `/interviews/:id/room`, `/rooms/:id…`, `/follow-ups/:id/use`, `/interviews/:id/questions`(GET 만. POST 는 2026-12-04에 뺐다), `/questions/:id` | 면접위원 > 경력 > 면접 방 | 있음(2.5 · 2.7 · 3장) + **제안**(값 일부) | 22절 10의 API 표. 내가 면접위원인 면접이 아니면 404 |
| GET, PUT | `/interviews/:id/my-memo` | 면접 방의 내 메모, 면접 후의 내 메모 | **제안** | 22절 10의 API 표. 개발팀 원본은 메모를 내 평가(`my-evaluation`)에 함께 저장했는데 평가 기능을 뺐다 |
| (여러 개) | `/personas`, `/admin/personas…` | 페르소나 | 있음(2.12) + **제안** | 20절의 API 표. 칸을 참고 목업에 맞춰 바꿨다(아래 제안 값) |
| (여러 개) | `/admin/users…` | 시스템 관리 > 사용자와 권한 | **제안** | 21절의 API 표. 관리자가 아니면 403 |
| (여러 개) | `/admin/models…` | 시스템 관리 > AI 모델 | 화면 시안(명세에 아직 없음) | 21절의 API 표. 관리자가 아니면 403 |
| (여러 개) | `/question-bank…` | 시스템 관리 > 질문 은행 | 있음 + **제안**(`agentId`) | 21절의 API 표 |
| (여러 개) | `/admin/code-groups…` | 시스템 관리 > 코드 관리 | **제안** | 21절 9의 API 표. 관리자가 아니면 403 |
| GET | `/codes` | 모든 화면(로그인한 뒤 한 번, 코드 관리에서 저장한 뒤) | **제안** | 화면이 읽는 코드 전체 `{ items[{ groupCode, codes[{ code, name, tone, sortOrder, enabled, extras(STATUS_COLOR 그룹만) }] }] }`. 로그인한 사람이면 누구나(면접위원도). 21절 9 |

- **ID는 글자다(2026-12-05, DB 설계 `db-review-20261204` 브랜치 `docs/20261204/sequences.md` 에 맞춤)**: 머리글자 3자리 + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움) = 19자리, DB는 `VARCHAR2(20 CHAR)`. 예 `AGT2026112600000001`. 가짜 서버는 `mocks/ids.js` 의 `newId(머리글자, 날짜)` 로 매긴다.

  | 값 | 머리글자 | 시퀀스 | 쓰는 곳 |
  |---|---|---|---|
  | 에이전트 `id`(`/agents/:id`, 질문 은행의 `agentId`, 가져오기의 `agentId`) | `AGT` | 공용 | 15절 |
  | 질문 유형 `id`(`/agents/:id/question-types/:qid`, 가져오기의 `id`) | `QTP` | 공용 | 15절 6 |
  | 리포트 항목 `id`(리포트 작성 저장, 경력 평가의 `itemId`) | `RPI` | 공용 | 15절 8 · 22절 |
  | 페르소나 `id`(`/admin/personas/:id`, 질문 다시 만들기의 `personaId`) | `PSN` | 공용 | 20절 |
  | 신입 채용 시즌 `id`(`/new-grad/seasons/:id`, `/me/new-grad/seasons/:season/…`, 조 줄의 `seasonId`) | `NGR` | 신입용 | 18절 11 |

  - 화면은 ID를 **숫자로 바꾸지 않고 글자 그대로** 주고받는다(주소의 ID도 글자). 예전에 숫자로 바꾸던 곳(`QuestionTypeAddDialog.vue` 의 가져오기 `.map(Number)`, `NewGradPage.vue` 의 `Number(props.id)`, 속성 형식 `Number`)을 고쳤다. 가짜 서버도 `Number(id)` 대신 글자로 비교한다. 채용 시즌 주소는 `NGR` + 숫자 16자리만 받는다.
  - 목록의 순서를 ID로 정하던 곳(채용 시즌 목록 · 면접위원의 조 목록 · 기본 시즌)은 글자 비교(`localeCompare`)로 바꿨다. ID에 만든 날짜가 앞에 있어 만든 순서와 같다.
  - 아직 숫자 `id` 인 것: 사용자, 명세의 채용 · 면접(`/recruitments`, `/interviews`), 경력 면접 · 면접 방, 질문 은행의 질문. DB 설계(20261204)에 아직 표가 없다(9절 "글자 ID로 바꾸지 않은 것").
- 사용자 `user`: `{ id, employeeNo, name, department, role, jobCodes }`. 역할 `role`: `ADMIN`(관리자), `INTERVIEWER`(면접위원).
- 채용 시즌(= 채용): `{ id, title, track(NEW_GRAD|EXPERIENCED), startDate, endDate }` 까지가 명세에 있는 값이다.
- **명세에 아직 없는 제안 값**(목업이 보탠 것. 전환 전에 개발팀의 API 변경 절차로 정한다)
  - **사전 리포트만 다시 만들기**(2026-12-09 사용자 결정. 18절 9): POST `/new-grad/applicants/:applicantNo/pre-interview-report/regenerate` · POST `/experienced/applicants/:applicantId/pre-interview-report/regenerate`(보내는 값 없음. 답은 지원자 팝업과 같은 모양). 오류 409 `BRIEF_LOCKED` · `BRIEF_RUNNING` · `APPLICANT_CLOSED`. 지원자 팝업 응답의 `briefInfo.running` · `briefInfo.locked` · `briefInfo.lockedDate`, 면접 종류마다 `briefChanged`(사전 리포트를 따로 다시 만든 때보다 먼저 만든 질문이 하나라도 있는가). 경로의 `pre-interview-report` 는 DB 설계의 표 이름(`pre_interview_report`)에서 임의로 땄다.
  - 에이전트(`/agents…`) 전체: 값과 경로는 15절. 에이전트 = 면접 종류 하나(1대N). 목록 카드용 `maxQuestions`(최대 질문 수) · `maxFollowUps`(예상 꼬리 질문 수) · `followUpCount`(실시간 꼬리 질문을 한 번에 추천하는 수) · `reportItemCount`(리포트 항목 수), 면접 종류의 `name` · `order` · `everUsed` · `use` · `last`, 추가 `POST /agents` · 삭제 `DELETE /agents/:id`. **DB 구성 제안은 15절 9).**
  - 면접 종류의 이름 `interviewTypeName`: 질문 생성 결과 · 지원자 팝업 · 조 면접 · 경력 면접 일정 · 경력 AI 리포트 · 면접위원 화면의 응답에 `interviewType`(코드)과 함께 붙는다. 화면은 이 이름을 쓴다(없으면 `lib/labels.js` 의 처음 이름). 경력 면접 일정 · 면접 하나에는 `kindMissing`(일정의 면접 종류 코드와 맞는 면접 종류가 없다)도 붙는다.
  - 경력 첨부파일의 추출 결과(19절 11): 받은 DB 구조의 `exp_attachment` 에는 문서유형 · 파일명 · 파일크기 · 내용(`content`)만 있다. 추출 상태 `status`(OK · LOW · FAILED · RUNNING), 추출 방법 `method`(TEXT · OCR), 원본 형식 `kind`(WORD · PPT · PDF · IMAGE · OTHER), 실패 까닭 `reason`, 추출한 때 `extractedAt`, 다시 추출한 횟수 `round` · 사람 `reextractedBy` 는 목업이 보탠 값이다. 질문 결과의 `missingAttachments` · `changedAttachments`, 지원자 팝업의 `briefInfo`(사전 리포트를 질문과 함께 다시 만든 기록. 18절 9)도 같다.
  - 페르소나(20절 3 · 4. 2026-12-02): 새 값 `interviewStyle`(면접 스타일), `questionLength`(`SHORT` · `MEDIUM` · `LONG`), `followUpGuide`(꼬리 질문 가이드), 오류 코드 `PERSONA_DESCRIPTION_REQUIRED` · `PERSONA_STYLE_REQUIRED`. 명세의 `questionType` · `followUpType` · `fit` 은 쓰지 않는다. `tone` 은 배지 색 코드(`BADGE_COLOR`)로 관리자가 고른다(2026-12-04): 경로 `GET /admin/personas/badge-colors`, 오류 코드 `BADGE_COLOR_INVALID`.
  - 질문 유형(15절 6 · 9 · 10. 2026-12-02): 대상 조건을 글 한 덩이로 — `target`(`RULE` 조건에 해당하는 지원자 · `ALL` 모든 지원자), `rule`(「지원자 정보.항목」을 넣은 글), `unsure`(`SKIP` · `ASK`), `testedRule`(마지막으로 테스트한 때의 글). 예전 `conditionMode` · `conditions` 는 없앴다. 새 경로 `POST /agents/:id/question-types/test`(대상 조건 테스트), `GET …/question-types/importable` · `POST …/question-types/import`(다른 면접 종류에서 가져오기), 오류 `APPLICANT_NOT_FOUND` · `NO_APPLICANTS`.
  - 유형 `applicantType` 의 새 값 `CAREER_PHD`(기업경력+박사). 명세의 ApplicantType 에는 OPEN, INTERN, SCHOLARSHIP, PHD, CAREER, CAREER_MASTER 여섯이 있다.
  - 코드 관리(21절 9. 2026-12-03): 경로 `/admin/code-groups…` 와 값 전부(`groupCode`, `codes[{ code, name, description, extras[3], tone, sortOrder, enabled }]`), 오류 코드 `CODE_GROUP_NOT_FOUND` · `CODE_NOT_FOUND` · `CODE_GROUP_CODE_REQUIRED` · `CODE_GROUP_CODE_INVALID` · `CODE_GROUP_CODE_TAKEN` · `CODE_GROUP_NAME_REQUIRED` · `CODE_GROUP_NAME_TAKEN` · `CODE_REQUIRED` · `CODE_INVALID` · `CODE_TAKEN` · `CODE_NAME_REQUIRED` · `CODE_NAME_TAKEN` · `CODE_ORDER_INVALID` · `CODE_TONE_INVALID` · `CODE_TONE_NOT_ALLOWED`(2026-12-06). 화면이 읽는 `GET /codes` 와 그룹의 `programUsed`(2026-12-06). 명세에 공통 코드가 없다.
  - 신입 조면접의 물었음 표시(22절 3 · 6. 2026-12-05): 경로 `GET /me/new-grad/seasons/:season/groups/:kind/:code/asked` · `PUT …/applicants/:applicantNo/asked` 와 값 `{ interviewType, questionId, followUp, asked }` · `{ items: { 접수번호: [열쇠] } }`.
  - 신입 지원자 목록(18절 2. 2026-12-03): 보내는 값 `applyDivision`(지원부문으로 거르기)과 응답의 `applyDivisions[]`(지원부문 셀렉트 박스에 넣을 값).
  - 채용 시즌(18절 11. 2026-12-03): 경로 `/new-grad/seasons…` 와 값 전부(`season`), 오류 코드 `SEASON_NOT_FOUND` · `SEASON_NAME_REQUIRED` · `SEASON_NAME_TOO_LONG` · `SEASON_YEAR_INVALID` · `SEASON_HALF_INVALID` · `SEASON_TYPE_INVALID`(2026-12-14) · `SEASON_NAME_TAKEN` · `SEASON_CLOSED` · `SEASON_ALREADY_CLOSED` · `SEASON_NOT_OPEN`, 값 `status` 의 `READY`(준비 중. 2026-12-05) · `autoClosed` · `listUntil` · `applicantType`(시즌의 유형 하나. 2026-12-14. 등록 때 보내고 시즌에 붙어 온다)(다시 열기 `/reopen` · `SEASON_ALREADY_OPEN` · `SEASON_REOPEN_ENDED` · `reopenable` · `closedBy` 는 2026-12-05에 없앴다). 면접위원의 조 경로에 시즌 번호가 들어가고, `/me/new-grad/groups` 의 줄에 `seasonId` · `seasonName` 이 붙는다. 명세의 채용(`/recruitments`)과 합칠지는 12절.
  - 신입 지원자 목록 줄의 지원자 상태(18절 2. 2026-12-14): `briefState`(`READY` 있음 · `RUNNING` 만드는 중 · `NONE` 만들기 전), `scheduleState`(`ALL` 있음 · `PARTIAL` 일부 없음 · `NONE` 없음), `schedules[{ interviewType, name, date }]`. 화면의 글과 색은 `lib/labels.js` 의 `BRIEF_STATE` · `APPLICANT_QUESTION_STATE` · `SCHEDULE_STATE`(코드 그룹이 아닌 화면 값)
  - 신입 질문 탭의 면접 종류 탭(18절 2. 2026-12-14): 목록 요청의 `interviewType`(주면 `questionState=CHECK` 와 `questionSummary` 가 그 면접 종류만), 목록 응답의 `interviewKinds[{ interviewType, name, check, running }]`, 한꺼번에 다시 만들기 요청의 `interviewType`, 예약(`regenerate-plan`)의 `interviewType`
  - 확인할 점(18절 2 "지원자 상세". 2026-12-14): 질문마다 `checkPoint: { title, detail } | null`(질문 유형으로 만든 질문만. 대체 질문 · 질문 유형 없이 만든 질문은 null). 실제로는 확인할 점을 따로 저장하고 질문이 그 확인할 점을 가리키는 쪽을 권한다(확인할 점 표: 지원자 · 면접 종류 · 질문 유형 · 제목 · 설명 · 순서, 질문 표에 확인할 점 번호). 신입 지원자 한 명 읽기(`GET /new-grad/applicants/{no}`) 응답에 `briefState` · `scheduleState` · `schedules[{ interviewType, name, date, half, groupCode }]` 를 보탰다
  - 질문 유형의 새 값(15절 0. 2026-12-14 참고 목업 v4): `purpose`(확인하려는 것, 200자) · `rank`(순위. 1부터, 같은 순위 묶음은 같은 수) · `group`(묶음 이름, 50자) · `onlyFill`(모자랄 때만). 순서 저장 `POST /agents/:id/question-types/order` 에 `ranks{ 질문 유형 id: 순위 }` 를 보탰다(순서대로 1부터 줄지 않고 1씩만 늘어야 한다. 없으면 한 줄에 한 순위). 새로 만들거나 가져온 것은 맨 아래 새 순위
  - ~~신규 채용(18절 2. 2026-12-03): 경로 `GET` · `POST /new-grad/new-recruitment` 와 값 전부, 오류 코드 `NO_APPLICANTS`.~~ 같은 날 채용 시즌으로 바뀌어 주석 처리했다.
  - 지원자 파일 올리기(18절 2): 2026-12-14부터 지원자의 유형은 시즌이 정한다. 2026-12-03에 더한 응답의 `applicantTypes[]` · `keptOtherRows` 와 오류 코드 `APPLICANT_TYPE_REQUIRED` · `APPLICANT_TYPE_INVALID` 는 없앴다(일정 파일의 `applicantTypes[]` · `keptOtherRows` 도). `applicantType` 을 보내지 않는 것과 `APPLICANT_TYPE_MISMATCH` 를 없앤 것은 그대로다.
  - 면접 방(22절 10): 질문의 `source` 새 값 `QUESTION_TYPE`(에이전트의 질문 유형으로 만든 질문. 명세의 QuestionSource 에는 JD, RESUME, BANK, FOLLOW_UP, MANUAL 이 있다), 질문의 `expected`(질문을 만들 때 미리 붙인 예상 꼬리 질문인가) · `fallback`(대체 질문인가) · `priority`(그 질문 유형의 우선순위. 질문 줄의 "우선순위 n". 2026-12-03), 추천한 꼬리 질문의 `origin`(`PREPARED` 미리 만든 질문 · `ANSWER` 답변에서 만듦)과 `questionId`, 방의 `endedBy`(끝낸 사람 이름), 면접의 `followUp { pick, max }`, 내 메모 `/interviews/:id/my-memo`, 면접 시작의 409 `INTERVIEW_NOT_TODAY`.
  - 권한(21절 2 · 7. 2026-12-04 DB 대조 점검): 관리자 부서 `/admin/departments…` 와 값(`departmentCode`, 부서 줄 `{ kind, code, name, memberCount }`), 사용자 줄의 `kind` · `adminVia` · `hasGrant`, 역할 바꾸기 답의 `listed`, 오류 코드 `DEPARTMENT_NOT_FOUND` · `DEPARTMENT_EXISTS` · `ALREADY_ADMIN` · `DEPT_ADMIN`. `grant.state` 의 `REVOKED` · `NONE` 과 로그인의 `GRANT_EXPIRED` 는 없앴다.
  - 리포트 항목의 `id`(15절 10)와 경력 면접 후 평가의 `itemId` · `past`(22절 6 · 7. 2026-12-04 DB 대조 점검).
  - 채용 시즌의 `createdAt`, `createdBy`(등록한 사람 이름), `summary`(면접 · 지원자 수 · 질문 상태의 요약): 지운 지원자 관리 목록(5절)을 위해 보탠 값이다. 가짜 서버의 견본에는 남아 있지만 지금 쓰는 화면이 없다. 다시 쓰게 되면 그 화면과 함께 정한다.
- 면접(목록의 한 줄): `{ id, candidate{ id, name, applicantNo, jobTitle }, track, type(JOB|PERSONALITY), seq, mode(OFFLINE|ONLINE), status, scheduledAt, durationMinutes, liveEnabled, interviewers[{ id, name, matchedBy }], briefingStatus, reportStatus, reportBasis }`. 명세에 있는 값이다.
- 면접 상태 `status`: `SCHEDULED`(예정), `IN_PROGRESS`(진행 중), `EVALUATING` · `DONE`(둘 다 화면에는 "완료". 9절), 그 밖에 `WAITING`, `CANCELED`.
- 가짜 서버에 없는 경로를 부르면 404 `MOCK_ROUTE_MISSING` 이 난다.

## 9. 목업과 실제의 차이

| 항목 | 목업 | 실제에서 할 일 |
|---|---|---|
| 로그인 | 사번만으로 들어가는 개발용 로그인 | 사내 AD 계정(SSO). 개발용 계정 목록은 없앤다 |
| 신입 일정 파일 네 칸(2026-12-03) | 파일을 읽지 않고, 넣은 칸(면접 종류 × 파일)에 맞는 견본 줄을 넣는다. 직무 면접 견본은 같은 날 지원자를 섞고 면접위원을 30명 밀어 조를 따로 짰다. 파일 이름에 유형 이름이 하나만 있으면 그 유형만 든 파일로 본다 | 파일을 읽어 넣은 칸의 면접 종류로 줄마다 `interview_kind_code` 를 붙여 저장한다. 그 면접 종류의 줄 가운데 파일에 든 유형의 줄만 바꾼다(DB 설계 3.33). 면접 줄 · 면접 × 면접위원 · 권한을 그 면접 종류로 맞춘다 |
| 경력 면접 후의 대화 기록(22절 6) | 받아 적은 말을 쓰지 않는다. 준비된 질문으로 견본 대화를 만든다(인사 두 줄, 앞의 질문부터 묻고 마지막 한두 개는 묻지 않음, 홀수 번째 질문에 꼬리 질문 하나, 지원자 답은 정해 둔 글 다섯 개를 돌려 씀). 면접 방에서 실제로 받아 적은 말과 이어지지 않는다 | 면접 방에서 받아 적은 말(STT)을 AI가 면접위원 · 지원자로 나누고, 물었음 표시와 채택한 꼬리 질문으로 사전 질문마다 묶는다. 묶음은 리포트를 만들 때 함께 저장한다 |
| 데이터 | `mocks/` 의 견본 데이터. 새로 고치면 처음으로 돌아간다 | 서버와 DB |
| 질문 준비의 저장(2026-12-03, 15절 5) | 제목 줄의 "저장"을 누르면 바꾼 구역의 경로(순서, 스위치를 바꾼 질문 유형마다 고치기, 질문 생성 설정, 공통 금지 질문)를 차례로 부른다. 중간에 실패하면 앞의 것은 저장된 채로 남는다 | 질문 준비 전체를 한 번에 받는 경로(예: `PUT /agents/:id/question-prep` 에 `{ order[id], enabled{ id: Y·N }, setting{ maxQuestions, maxFollowUps }, ban }`)를 두고 한 묶음(트랜잭션)으로 저장한다 |
| 경력 첨부파일의 글자 추출 | **원본 파일도, 추출도 없다.** 견본은 "제대로 뽑혔을 때의 글"을 `content` 에 넣어 두고, 가짜 서버가 지원자ID로 몇 파일을 글자 적음 · 실패로 정한다. "다시 추출"은 3초 뒤에 정상으로 바뀐다(암호가 걸린 견본 한 파일만 실패로 남는다). 글자 적음의 글은 앞의 두 줄을 군데군데 □ 로 바꾼 것이다 | 채용 시스템이 주는 원본 파일을 받아 저장하고, 워드 · PPT · PDF는 텍스트 추출, 이미지와 스캔한 PDF는 OCR로 글자를 뽑아 `content` 에 넣는다. 그 밖의 형식도 되는 데까지 지원한다. 추출 상태 · 방법 · 까닭 · 때를 함께 남긴다. 순서는 가져오기 → 추출 → 사전 리포트 → 질문이다(19절 11) |
| 사전 리포트를 다시 만드는 것 | 사전 리포트의 글은 지원자 정보에서 그때그때 계산한다. 다시 만들면 "다시 만든 때"만 적고(글은 바뀌지 않는다), 경력은 이력의 첨부문서 줄에 그때의 추출 결과를 담는다(다시 만들기 전에는 예전 추출 결과로 보인다). 팝업의 "사전 리포트 다시 만들기"는 3초 기다린 뒤 끝난다(`db.briefJobs`). 가짜 서버는 질문 작업마다 사전 리포트를 함께 만드는지(`withBrief`)를 적어 둔다 | 사전 리포트만 다시 만드는 작업이 따로 있다(팝업의 "사전 리포트 다시 만들기". 2026-12-09). 줄의 "다시 만들기" · 한꺼번에 다시 만들기 · 다시 추출 뒤의 자동 생성 · 밤 작업은 사전 리포트를 먼저 다시 만들고 이어서 질문을 만든다. 팝업의 "고른 질문 다시 만들기" · "질문 만들기" · "질문 다시 만들기"는 저장해 둔 사전 리포트를 그대로 읽어 질문만 만든다. 사전 리포트를 저장해 두고 만든 때 · 만든 사람을 남긴다 |
| 면접일이 지난 지원자를 그대로 두는 것 | 다시 가져오거나 다시 올릴 때 지난 지원자의 줄을 앞의 것으로 남긴다. 다만 견본이 늘 같은 내용이라 남긴 것과 새로 받은 것의 차이는 화면에서 보이지 않고, 알림의 수로만 알 수 있다 | 서버가 지원자마다 마지막 면접일을 보고, 지난 지원자의 줄은 바꾸지도 지우지도 않는다. 날짜의 기준(서버의 오늘)을 정한다 |
| 채용 시즌(18절 11) | 가짜 서버는 시즌마다 신입 데이터(지원자 여덟 정보 · 일정 네 칸 · 조 정보 · 질문 기록)를 따로 담아 두고, 요청이 온 시즌의 것을 꺼내 쓴다(`activateSeason`). 주소가 `/new-grad/seasons/{번호}/…` 이면 그 시즌, 시즌이 없는 요청(에이전트의 질문 유형 테스트 · 질문 은행 등)은 **가장 최근에 만든 진행 중 시즌**을 쓴다. 지우기는 시즌에 표시만 하고 데이터는 그대로 둔다. **자동 마감은 요청이 올 때마다 본다**(`autoCloseSeasons`). 새로 고치면 견본 세 시즌으로 돌아간다 | 매일 0시의 자동 작업으로 자동 마감한다. 목록에서 빠지는 것은 읽을 때 날짜로 거른다 | 신입 표마다 시즌 번호(`recruitment_id`)로 거른다. 시즌 없이 신입 지원자를 읽는 곳(질문 유형 테스트 등)이 어느 시즌을 쓸지 정한다(12절) |
| ~~신규 채용(18절 2)~~ 주석 처리 | 가짜 서버는 지운 지원자의 기본사항 줄에 삭제 유무 Y · 삭제일을 적어 따로 모아 두고(`db.ngDeletedApplicants`), 여덟 정보의 올린 표시와 그 지원자의 질문 기록을 떼어 내고, 면접 일정(올린 파일 둘과 조의 면접일)도 줄마다 삭제 유무 Y · 삭제일을 적어 따로 모아 둔 뒤(`db.ngDeletedSchedule`) 비운다. 모아 둔 줄을 보이는 화면은 없다. 새로 고치면 처음으로 돌아간다. 견본 파일은 늘 같은 접수번호라, 다시 올리면 지운 지원자와 같은 번호가 새 지원자로 들어온다 | 신입 기본사항과 면접 일정 표 셋에 칸 둘을 더하고 모든 읽기에 `is_deleted = 'N'` 을 건다(`db-design.md` 3.4 · 3.5 · 3.32 ~ 3.34). 일정 표 셋은 기본 키가 번호 칸 `id` 로 바뀌고, 조 코드 · 접수번호는 지워지지 않은 줄끼리만 겹치지 않게 한다(함수 유니크 인덱스). 지우기는 한 트랜잭션으로. 같은 접수번호가 다시 올라올 때의 처리(임시), 누가 지웠는지의 기록, 지운 줄의 보관 기간은 개발 전에 정한다(`db-rules.md` 13절 30 ~ 34번) |
| 지원자의 유형(18절 2 · 11. 2026-12-14) | 지원자 파일을 올리면 가짜 서버가 견본 지원자 450명을 모두 **시즌의 유형**으로 넣는다(견본 사람마다 만들어 둔 유형은 버린다). 파일 이름 · 내용은 보지 않는다 | 서버가 기본사항의 줄마다 유형 칸에 시즌의 유형을 적는다. 파일에 유형으로 보이는 칸이 있어도 읽지 않는다(어느 칸이 유형인지, 다른 유형의 파일인지 확인할 수 없다. 2026-12-14 담당자 확인). 다른 일곱 파일 · 일정 파일은 접수번호로 기본사항에 이어지므로 유형이 따로 필요 없다 |
| 면접 상태 `EVALUATING` | 개발팀 명세에 "평가 대기" 상태가 있어 견본에도 두었고, 화면에서만 "완료"로 보여 준다 | 평가를 받지 않으므로 끝난 면접의 상태를 `DONE` 하나로 줄일지 정한다(명세 변경) |
| 에이전트 | 견본 14개가 들어 있다. 질문 유형 · 금지 질문 · 꼬리 질문 지침 · 두 스위치를 바꾸면 브라우저 안에서만 바뀌고 새로 고치면 처음으로 돌아간다 | 서버가 구분 · 유형 · 면접 종류의 조합으로 에이전트를 가지고 있고 바꾼 값을 저장한다 |
| 저장하지 않고 화면을 떠날 때 | 묻지 않고 바꾼 값을 버린다 | 바꾼 값이 있으면 떠나기 전에 묻는 것을 검토한다 |
| 질문 유형 견본 | 103개가 목업 코드에 들어 있다. 채용 담당자가 검토하지 않은 초안이다 | 운영 전에 채용 담당자가 검토해 처음 데이터로 넣거나, 빈 상태로 시작한다 |
| 꼬리 질문 테스트 | 정해 둔 글 세 개를 개수만큼 돌려준다 | AI가 샘플 답변과 저장 전 지침으로 실제 꼬리 질문을 만든다 |
| 대상 조건의 지원자 정보 · 항목 | 가짜 서버가 신입 · 경력 지원자 DB 구조(16 · 17절)를 목록으로 들고 있다가(`mocks/applicant-sources.js`) `GET /agents/:id/applicant-sources` 로 준다(2026-12-04 DB 대조 점검 C-8. 전에는 화면 코드가 목록을 가졌다). 항목의 값 종류(날짜 · 숫자 · 코드 · 글)는 이름으로 짐작한다 | 서버가 구분에 맞는 목록과 칸의 형식으로 정한 값 종류를 준다. 대상 조건 테스트와 질문 생성은 서버가 글에서 항목을 직접 읽는다 |
| 질문 유형의 대상 조건 | 글로 저장한다. 질문을 만들 때는 해당 여부를 판단하지 않고, 지원자마다 몇 개를 건너뛰어 흉내 낸다(모든 지원자 질문 유형은 늘 고른다) | AI가 대상 조건 글과 지원자 정보를 보고 지원자마다 판단하고, 근거 값을 질문에 함께 남긴다 |
| 대상 조건 테스트(15절 6 ③) | 그 유형의 지원자에서 6명을 돌려 가며 뽑는다. 근거는 글에 넣은 항목의 실제 값이다. 항목 바로 뒤의 "N 이상 · 이하 · 미만 · 초과"(또는 >= 등)만 실제로 비교하고, 그 밖에는 번호로 해당 · 해당 없음을 정한다. 값이 모두 비면 판단 불가, 모호한 표현이 있으면 넓게 해당. 시스템 계산 값은 번호로 지어낸 값이다. 지원자 정보를 아직 올리거나 가져오지 않았으면 견본 지원자로 한다 | AI가 실제로 판단한다. 시스템 계산 값은 서버가 지원자 정보로 계산한다. 테스트할 지원자를 어느 채용(회차)에서 뽑을지 고른다(참고 목업에는 채용 고르기가 있다. 우리 목업에는 채용 회차를 고르는 곳이 없어 유형의 지원자 전체에서 뽑는다) |
| 지원자 정보 항목의 값 종류 · 시스템 계산 | 값 종류(날짜 · 숫자 · 코드 · 글)는 항목 이름으로 짐작한다. 시스템 계산 항목 셋은 화면 코드에 적어 두었다(`rule-text.js`) | 서버가 항목마다 값 종류와 설명, 쓸 수 있는 계산 항목을 준다 |
| 권한 | 화면이 역할을 보고 메뉴와 주소를 막는다 | 실제 권한 검사는 서버가 한다 |
| 페르소나 | 견본 다섯 개. 더하고 고치고 끄는 것은 브라우저 안에서만 바뀐다. 면접위원이 질문을 다시 만들며 페르소나를 고르면(신입 조 면접 · 경력 사전 리포트) 질문 끝이나 앞에 정해 둔 문장을 덧붙여 표현을 바꾼다(기술 심층형 · 압박 검증형 · 경험 행동형 · 편안한 대화형만. 표준 구조화형과 직접 만든 페르소나는 그대로) | 서버가 저장한다. 기본 질문 세트를 먼저 만들고 페르소나별로는 바뀐 부분만 AI가 만든다(4차 미팅의 검토 방식). 만들기에 실패하면 기본 질문을 쓴다 |
| 사용자와 권한 | 사번으로 찾기는 견본 네 명(E1010 ~ E1013)만 찾는다. 바꾼 역할과 더한 사용자는 새로 고치면 처음으로 돌아간다 | 인사 시스템을 사번으로 조회한다. 권한 구조(사업부 단위, 면접 일정에 따른 면접위원 권한)는 고객이 주는 권한 레이어를 받은 뒤 정한다(12절) |
| 면접위원 권한 | 사용자와 권한 화면 · 로그인 때마다 지금 일정으로 만료일을 다시 계산하고, **만료일이 지난 권한은 그때 지운다**(목록에서 빠진다). 면접위원이 처음 로그인하면 견본 일정(신입 일정 파일 · 경력 일정)을 채우므로, 그 전(관리자로 처음 들어왔을 때)에는 권한이 있는 면접위원이 없어 목록에 관리자만 보인다. 관리자 부서에 든 사람은 인사 정보 견본의 부서 이름으로 가린다 | 신입 면접위원 파일을 올릴 때 · 경력 일정을 가져올 때 권한 줄을 만들고 만료일을 저장한다. **매일 0시에 만료일이 지난 권한 줄을 지운다**(예약 작업. 2026-12-04 DB 대조 점검). 권한 확인은 시각으로도 보므로 작업이 늦어도 만료된 줄은 쓰이지 않는다. 부서 권한은 사내 부서 표의 부서 코드로 잇는다(하위 부서는 포함하지 않는다). 인사 정보로 이름 · 부서를 맞춘다 |
| 새로 고친 뒤의 로그인 | 목업은 새로 고치면 데이터가 처음으로 돌아간다. 로그인한 사람은 브라우저에 남은 사번으로 되찾고(일정으로 들어온 면접위원은 견본 일정을 다시 채운 뒤), 못 찾으면 401 로 로그인 화면에 보낸다(화면에서 추가한 관리자 등). 예전에는 첫 사용자(관리자)로 떨어졌다 | 토큰으로 사용자를 찾는다 |
| 이미 만든 질문 | 질문을 저장하지 않고 볼 때마다 에이전트 설정에서 계산한다. 그래서 잠긴 질문(면접일부터)만 처음 읽을 때의 것으로 굳혀 두고, 질문 유형 · 생성 설정을 바꾸기 전에 그 에이전트의 잠긴 질문을 먼저 굳힌다. 잠기지 않은 질문은 설정을 바꾸면 바로 바뀐다 | 만든 질문을 저장한다. 설정을 바꿔도 이미 만든 질문은 다시 만들기 전까지 그대로다 |
| 사용자와 권한의 쪽 넘기기 | 목록을 한 번에 다 받아 화면에서 20명씩 나누고, 검색 · 탭도 화면에서 거른다 | 사용자가 많으므로 다른 목록처럼 서버가 쪽 단위로 준다(`?q=&tab=&page=&size=`). 숫자 줄의 수는 응답에 따로 준다 |
| AI 모델 | 모델 목록 · 상태 · 걸리는 시간은 견본이다. 바꾸면 견본 값만 바뀐다 | Agent 의 설정(`config/providers.yaml`)을 바꾸는 일이라 백엔드와 Agent 사이에 통로가 필요하다. 명세에도 아직 없다 |
| 시스템 상태 | 연결 상태, 기다리는 시간, 대기열, 일별 면접 세션이 모두 견본 숫자다. 10초마다 다시 읽지만 값은 같다 | 서버가 각 서비스와 AI 작업 기록에서 모은다 |
| 질문 은행 | 목록 · 추가 · 지우기만 있다. 면접 중에 이 질문을 알아보는 부분은 없다 | 면접 방이 면접위원의 말을 질문 은행과 맞춰 본다. 면접 뒤 "은행에 담기"는 그 화면을 만들 때 넣는다 |
| 코드 관리 | 화면은 로그인한 뒤 한 번, 그리고 코드 관리에서 저장한 뒤 `GET /codes` 로 코드를 다시 받아 이름 · 순서 · 배지 색을 쓴다(2026-12-06). 가짜 서버는 메모리에 두므로 **새로 고치면(F5) 고친 코드가 처음 견본으로 돌아간다.** 다른 관리자 · 면접위원의 화면은 따로 없어 "다음 로그인 때 보인다"는 확인하지 않았다. 더한 그룹은 쓰는 화면이 없다. 화면이 다루는 값의 범위(예: 신입 탭은 유형 셋)는 화면 코드에 고정이라, 프로그램이 보는 그룹에 더한 코드는 고르는 칸에 나오지 않는다 | 코드를 DB의 표 둘(`common_code_group` · `common_code`)에 두고 `GET /codes` 로 준다. 서버도 같은 표에서 이름을 읽는다(목업 서버의 `halfName` 처럼 서버가 이름을 붙이는 곳). 읽는 때는 목업과 같다(로그인 때 한 번, 코드 관리에서 저장한 뒤). 다른 사람이 고친 것은 다음 로그인 때 보인다 |
| 배지 색(20절, 2026-12-04) | (페르소나 이름 배지. 상태 배지의 점 색은 2026-12-06부터 코드 표를 따른다) 이름 배지는 `lib/labels.js` 의 `BADGE_COLOR` 표에 있는 열 가지만 칠한다. 코드 관리에서 더한 색은 회색 점으로 보이고, 고친 RGB도 반영되지 않는다. 페르소나 팝업의 고를 수 있는 색(사용 중인 코드 · 순서)은 코드 관리를 따른다 | 화면이 서버에서 배지 색 코드를 읽어 추가 내용 1 · 2의 RGB로 점을 칠한다(밝은 화면 · 어두운 화면). 클래스(추가 내용 3)가 없는 색도 칠할 수 있다 |
| 신입 조면접의 물었음 표시(22절 3, 2026-12-05) | 가짜 서버의 메모리에 둔다. **새로 고치면(F5) 표시가 모두 사라진다**(전에는 브라우저 창에 두어 새로 고쳐도 남았다). 조 준비와 조 면접을 오가는 것은 남는다 | DB 표 `new_grad_question_asked_mark` 에 면접위원마다 줄로 둔다(질문 줄 ID · 사번). 표시를 풀면 줄을 지운다. 꼬리 질문 ↔ 위 질문은 한 트랜잭션 |
| 신입 면접위원 일정의 이름 · 부서(18절 6, 2026-12-05) | 일정 파일의 이름 · 부서명을 그대로 보인다(견본 면접위원은 사용자 목록에 없다) | 사번 · 녹스아이디만 저장하고 이름 · 부서 · 메일은 사내 USERS 표에서 읽는다(저장하지 않는다. DB 설계 system-db.md 1절). 목업에는 사내 유저 표가 없어 파일의 값을 그 대신으로 둔다 |
| 경력 처음 질문으로 · 다시 만들기의 물었음 표시(22절 5, 2026-12-05) | 가짜 서버가 면접 방의 표시에서 다시 만든 질문의 것을 지운다. 면접이 예정일 때만 되는 일이라 화면으로는 확인하지 않았다 | 새 묶음이 바탕 묶음에서 그대로 옮겨 적은 질문(`copied_from_question_id`)의 표시만 새 질문 줄로 옮긴다 |
| 코드 관리의 처음 값 | 견본은 화면에 박혀 있던 값을 그대로 옮긴 것이다. "질문 은행의 분야 · 분류" 두 그룹은 견본일 뿐 질문 은행 화면은 아직 직접 적는 칸이다. 추가 내용의 견본 글(첨부파일 형식의 확장자 · 뽑는 방법)도 지어낸 것이고 프로그램이 읽지 않는다 | 처음 넣을 그룹과 코드를 정해 설치 · 배포할 때 넣는다. 프로그램이 값을 보고 동작하는 그룹의 코드 값은 그 값을 저장하는 칸의 허용 값과 맞춘다. 추가 내용을 프로그램이 읽게 할 그룹은 형식 검사를 둔다 |
| 코드 관리에서 프로그램이 쓰는 값을 고칠 때 | 면접 상태 · 질문 생성 결과처럼 프로그램이 값을 보고 동작하는 그룹에도 코드를 더하고 사용을 끌 수 있다. 목업은 막지 않고, 그 그룹을 고르면 "이 그룹은 프로그램이 값을 보고 동작합니다. 새로 더한 코드는 개발이 반영된 뒤에 쓰입니다."를 보인다(2026-12-06). 이름 · 순서 · 배지 색을 고치면 다른 화면에 바로 보이고, 더한 코드는 화면이 다루는 값이 아니라 나오지 않는다 | 그런 그룹에 더한 코드는 프로그램과 DB의 허용 값 제약을 함께 고쳐야 쓰인다. 사용을 꺼도 프로그램은 그 값을 계속 쓴다. 화면은 알리기만 한다(2026-12-06 결정). 그룹마다 "프로그램이 봄"은 서버 코드가 안다(`programUsed`) |
| 면접위원에게 보이는 면접 | **면접위원으로 바로 로그인해도 볼 것이 있도록, 일정이 하나도 없으면 견본을 저절로 넣는다**(신입 일정 파일 두 개, 경력 지원자 정보와 면접 일정). 견본 면접위원 셋(박준호, 이하린, 최민재)에게만 면접이 있다 | 관리자가 일정 파일을 올리고(신입) 지원자 정보를 가져와야(경력) 면접위원에게 보인다. 저절로 넣는 것은 없다 |
| 화면 사이의 데이터 | 관리자 화면과 면접위원 화면이 같은 저장소를 읽는다: 신입은 올린 일정 파일 둘, 경력은 가져온 면접 일정과 작업 상태, 질문은 에이전트의 질문 유형, 페르소나는 페르소나 목록. 그래서 관리자가 고치면 면접위원 화면에 바로 반영된다(같은 접속 안에서. 새로 고치면 모두 처음으로 돌아간다) | 서버의 같은 데이터를 본다. 면접위원 화면이 언제 다시 읽는지(지금 경력 목록은 1분마다)를 정한다 |
| 조 면접의 사전 리포트 | 올라온 지원자 정보(테이블 8개)의 값을 정해 둔 글틀에 넣어 만든다. AI가 만들지 않는다 | AI가 지원자 정보로 만든다(누가 언제 만드는지는 신입의 질문 만들기와 함께 정한다) |
| 조 면접의 질문 | 그 에이전트의 질문 유형에 적힌 질문 예시를 그대로 보여 준다(첫 줄이 질문, 다음 두 줄이 예상 꼬리 질문). 지원자마다 다르게 보이도록 질문 유형 몇 개를 건너뛴다. 대상 조건이 맞는지는 보지 않는다 | AI가 지원자 정보와 질문 유형으로 지원자마다 질문을 만든다(4차 미팅: 신입은 밤에 한꺼번에) |
| 질문 다시 만들기(신입 조 준비 · 경력 사전 리포트) | 1.2초 기다린 뒤 고른 질문은 미리 적어 둔 일반 질문 문장 가운데서, 꼬리 질문은 일반 꼬리 질문 가운데서 골라 바꾼다(관리자 화면의 흉내와 같다). 고른 페르소나의 표현은 **질문 문장과 꼬리 질문 문장 모두**에 입힌다(2026-12-09 "시안 ①". 질문에는 문장을 앞뒤에 붙이고, 꼬리 질문은 페르소나마다 적어 둔 견본 다섯 문장 가운데서 고른다 — 가짜 서버의 `PERSONA_REWRITE` · `PERSONA_FOLLOWUPS`. 견본 페르소나 가운데 넷. 전통형과 직접 만든 페르소나는 일반 문장 그대로다). 같은 페르소나로 여러 질문을 다시 만들면 꼬리 질문 문장이 질문끼리 겹칠 수 있다(견본이 다섯 문장뿐이다). 다시 만든 기록(질문 · 꼬리 질문마다 다시 만든 횟수와 그때 고른 페르소나)은 브라우저 안에만 있다 | 고르지 않은 질문과 겹치지 않게, 그 질문의 질문 유형으로 다시 만든다. AI가 그 지원자의 정보 · 질문 유형 · **그 질문에 고른 페르소나**를 받아 질문과 꼬리 질문을 다시 만든다(꼬리 질문만 골랐으면 꼬리 질문만). 면접위원마다 따로 저장하고, **페르소나는 질문 줄마다 저장한다**(2026-12-09. DB 설계 `docs/20261204/new-grad-generation-db.md` 3.3 · `experienced-db.md` 3.16 의 질문 줄 칸 `persona_id` · `generated_question_set_id`. 묶음의 `persona_id` 는 없앴다 — 22절 3 "DB에 두는 모양"). 다시 만든 횟수의 제한, 걸리는 시간 동안의 표시, 실패했을 때의 처리를 정한다 |
| 질문 유형 없는 질문 · 모자란 질문 채우기(2026-12-04, 15절) | 견본 문장 10개(`NO_TYPE_QUESTIONS`)와 다른 묶음의 견본 문장(`ALT_MAIN`)을 돌려 쓴다. 지원자 정보를 읽지 않는다 | AI가 지원자 정보만 보고 질문을 만든다. 질문의 질문 유형 칸은 NULL. 모자라면 우선순위가 높은 유형으로 다시 불러 더 만든다 |
| 꼬리 질문 채택 방식(2026-12-04, 22절 10) | `method`(CLICK · SPOKEN)를 받아 검사하고 남기기만 한다. 화면에 내지 않는다 | DB 의 채택 방식 칸에 꼭 저장한다. 말로 물어 저절로 채택한 것(SPOKEN)은 등록자를 비운다 |
| 일정 파일을 다시 올릴 때 지난 조 그대로(2026-12-04, 18절 10) | 견본이 늘 같은 줄이라 남긴 것과 새 것이 같아 보인다. 결과 줄의 조 수(`keptGroups`)로만 확인한다 | 올린 기록에 남긴 조 수(`kept_group_count`)를 저장한다 |
| 권한을 받은 곳의 값(2026-12-04 DB 대조 점검 C-10) | `NEW_GRAD` · `EXPERIENCED`(관리자는 받은 곳 없이 개인 · 부서) | `NEW_GRAD_SCHEDULE`(신입 일정) · `EXPERIENCED_SCHEDULE`(경력 일정) · `MANUAL`(화면에서 직접 줌) |
| 신입 면접 종류 코드(C-10) | 새로 더한 면접 종류는 `KIND_` + 에이전트 ID의 날짜 · 번호 16자리(21자. 예: 에이전트 `AGT2026120500000161` → `KIND_2026120500000161`. 2026-12-05 DB 설계에 맞춤) | 같다(DB 설계 `agent-db.md` 2절 3번, 2026-12-05 결정) |
| 글자 ID의 번호(2026-12-05) | 페이지를 열 때마다 시퀀스 번호를 1부터 다시 센다(`mocks/ids.js`). 견본의 날짜는 그 견본을 만든 날(에이전트 · 페르소나 · 질문 유형 · 리포트 항목 2026-11-26, 채용 시즌 2026-03-02 · 09-01 · 09-15), 새로 만든 것은 오늘 | DB 시퀀스 넷(`common_sequence` · `new_grad_sequence` · `question_sequence` · `experienced_sequence`)이 이어서 센다. 번호가 띄엄띄엄일 수 있다 |
| 글자 ID로 바꾸지 않은 것(2026-12-05) | 질문 묶음 · 면접 질문은 가짜 서버가 그때그때 만들어 `에이전트ID-질문유형ID` 같은 글자로 가리킨다. 사전 리포트는 따로 ID가 없다. 사용자 · 질문 은행 · 명세의 채용(`/recruitments`) · 면접(`/interviews`)은 숫자 `id` 그대로다(경력 면접 키 `EIV` · 면접 방 `ERM` · 경력 면접 질문 `EQI` 는 2026-12-05에 글자 ID로 바꿨다. 19절 12) | 질문 묶음 `NGQ…` · 면접 질문 `NGI…` · 사전 리포트 `NGP…`(신입). 나머지는 DB 설계가 정해지면 그 모양으로 |
| 사용자를 가리키는 값(C-10) | 숫자 `id`(`PATCH /admin/users/:id`, 로그인 토큰) | 사번 |
| 등록자 · 고친 사람(C-10) | 사람 이름 또는 "면접 일정" 같은 글자 | 사번. 시스템이 한 일(일정으로 저절로 추가 · 자동 생성)은 NULL |
| 빈 글(C-10) | `''`(빈 문자열) | NULL(`null`) |
| 새로 만든 채용 시즌의 고친 일시 · 고친 사람(C-10) | 만들 때 만든 일시 · 사람으로 채운다 | 고친 적이 없으면 NULL |
| 면접 시작 · 종료(조 면접) | 화면 안의 표시일 뿐이다. 저장하지 않고, 같은 조의 다른 면접위원에게 보이지 않으며, 면접일 전에도 시작할 수 있다(면접일이 지난 조만 막는다). 질문 창은 실제로 뜬다(크롬 · 엣지는 항상 위 창) | 신입은 상태를 관리하지 않기로 했으므로(4차 미팅) 저장하지 않는 것이 맞는지 확인한다. 사내 브라우저에서 항상 위 창(Document Picture-in-Picture)을 쓸 수 있는지 확인한다(크롬 · 엣지 116 이상, 보안 연결에서만 된다) |
| "물었음" 표시 | 질문과 예상 꼬리 질문의 표시가 화면을 열어 둔 동안만 남는다. 새로 고치거나 다시 로그인하면 사라지고, 같은 조의 다른 면접위원에게 보이지 않는다 | 저장할지, 같은 조의 면접위원끼리 나눌지 정한다(신입은 상태를 관리하지 않기로 했다). 어느 질문과 꼬리 질문을 실제로 물었는지를 질문 품질을 고치는 데 쓸지도 정한다 |
| 경력의 사전 리포트 · 준비된 질문 | 신입 조 면접과 같은 방식의 견본이다: 사전 리포트는 가져온 지원자 정보(테이블 7개)의 값을 글틀에 넣고, 질문은 그 에이전트의 질문 유형에 적힌 질문 예시를 보여 준다 | AI가 지원자 정보와 질문 유형으로 만든다 |
| 면접위원이 다시 만든 질문(신입 조 면접 · 경력 사전 리포트) | 브라우저 안에만 둔다(새로 고치면 사라진다). 견본은 다시 만든 **횟수만** 보고 질문 유형을 골라, 같은 지원자를 두 면접위원이 한 번씩 다시 만들면 질문의 뼈대가 같고 고른 페르소나의 말투만 다르다(같은 페르소나면 글자까지 같다). 경력은 면접이 "예정"일 때만 다시 만들 수 있다(상태는 면접 시간으로 정한다) | **면접위원마다 따로 저장하고 따로 만든다**(2026-11-27 사용자 결정. 22절 3). AI가 면접위원마다 그 사람이 고른 페르소나 · 이유로 새로 만들므로 사람마다 다른 질문이 나온다. 경력이 막히는 때는 면접 방을 시작한 때다 |
| 질문 창의 세로 길이 | 화면 높이의 80%를 요청한다. 실제로 뜨는 크기는 브라우저가 정한다(상한을 넘으면 줄이고, 사용자가 바꾼 크기를 기억하면 그 크기로 띄운다). 자동 확인 도구로는 창의 실제 크기를 잴 수 없어 사람의 브라우저에서 확인해야 한다 | 사내 브라우저에서 항상 위 창이 뜨는지, 얼마나 길게 뜨는지 확인한다. 더 길어야 하면 항상 위를 포기하고 일반 창으로 띄우는 방법이 있다 |
| 면접 방의 받아 적기 · 질문 찾기 · 꼬리 질문 추천 | 마이크를 쓰지 않는다(권한도 묻지 않는다). 소리 막대만 움직이고, 정해 둔 **시연 대본**을 틀어 받아 적기 · 다듬기 · 말한 사람 구분 · 질문 찾기 · 추천을 흉내 낸다. 대본의 질문은 그 면접의 준비된 질문이고, 지원자의 답은 어느 질문에도 쓸 수 있는 글 다섯 개에 그 지원자의 회사 · 직무(또는 연구 기관 · 연구 주제)를 넣어 돌려 쓴다. 그래서 **답이 질문과 꼭 맞지 않는다**. 추천하는 "답변에서 만듦" 꼬리 질문도 답마다 정해 둔 글이다 | 마이크 소리를 Agent 에 보내고(WebSocket, API 명세 3장) Agent 가 받아 적고 추천한다. Knox 회의의 소리를 받는 방식은 미정이다(4차 미팅 Q1) |
| 면접 방의 "말로 물으면 채택" | 대본의 한 장면에서만 일어난다(두 번째 질문의 답 뒤에, 가장 최근에 추천한 것 가운데 마지막 것을 면접위원이 말로 묻는다) | Agent 가 면접위원의 말과 추천한 꼬리 질문을 견주어 알린다(`followup.matched`) |
| 다른 면접위원의 면접 종료 | 5초마다 방 상태를 물어 알아챈다. 목업은 브라우저 하나에서 도니 실제로 다른 사람이 끝내는 일은 없고, 면접 시간으로 끝난 것으로 바뀔 때만 일어난다 | 서버가 방에 연결된 모두에게 바로 알린다 |
| 면접의 시작과 끝 | 면접 방에서 "면접 시작" · "면접 종료"를 누른 면접은 그 시각을 쓴다. 아무도 누르지 않은 면접은 견본이므로 면접 시간으로 정한다(시작 시각이 되면 진행 중, 끝 시각이 지나면 완료) | 면접 방의 시작 · 종료만으로 정한다. 면접일이 지나도록 시작하지 않은 면접(미진행)을 어떻게 보일지 정한다 |
| 시연 면접 | 언제 열어도 면접 방을 시작해 볼 수 있게, 지원자 정보를 가져온 때의 30 ~ 40분 뒤에 시작하는 오늘의 직무 면접 한 건(박상우, A동 304호, 면접위원 박준호 · 이하린 · 최민재)을 견본에 넣는다 | 없음 |
| 면접 방의 내 메모와 "물었음" | 가짜 서버의 메모리에 둔다(새로 고치면 사라진다). 물었음 · 채택한 꼬리 질문은 면접위원마다 따로 둔다. "말로 물어 자동으로 채택됨" 표시는 방을 나갔다 들어오면 사라진다 | 서버에 면접위원마다 저장한다 |
| 메인 면접위원(마이크를 맡은 단말) | 마이크는 한 사람만 쓴다. 진행 중인 방에 늦게 들어온 사람은 마이크를 청하지 않고(입장권 `audio: false`) 듣기 전용으로 붙는다. 가짜 소켓은 주소의 `?audio=1|0` 으로 마이크를 청하는지 알고, 마이크 단말이 이미 있는데 청하면 `AUDIO_ALREADY_CONNECTED` 를 알린다. 마이크 단말이 나가면(화면을 떠나 연결을 닫으면) 가짜 소켓이 `room.audioBy` 를 비우고, 듣기 전용 소켓은 1초마다 `status.audioConnected` 를 보내 이어 받기 띠를 띄운다. 이어 받으면 새로 마이크 단말이 되어 대본이 그 단말에서 이어진다. 한 브라우저에서는 한 사람씩만 들어가 볼 수 있어 "두 사람이 동시에" 는 로그아웃 · 로그인으로 흉내 낸다 | Agent 가 두 번째 마이크 단말을 4409 로 닫는다(이미 만들어 둔 처리). **Agent 가 마이크 단말의 연결이 끊긴 것을 듣기 전용 단말에 알려야 한다**(제안: `status` 이벤트의 `audioConnected`). 끊긴 것으로 볼 시간(몇 초)과, 메인이 다시 들어왔을 때 이미 다른 사람이 이어 받았으면 듣기 전용으로 붙는 것도 Agent 쪽에서 정한다. 받아 적은 대화로 찾은 질문 · 말로 물은 꼬리 질문은 **메인 면접위원의 질문 목록에서만** 찾고, 그 사람의 목록에만 표시한다 |
| AI 리포트가 참고하는 질문 | 견본 리포트 글은 그대로이고, 각주의 수(면접위원 수, 서로 다른 질문 수)와 전체 의견의 질문 수만 모든 면접위원의 질문으로 센다 | 받아 적은 대화에 더해 **면접위원 모두의 질문 목록**(처음 질문 또는 다시 만든 질문 + 채택한 꼬리 질문)과 **각자의 물었음 표시**를 AI에 함께 준다 |
| 면접 종류 추가 · 삭제 · 이름(에이전트 관리) | 가짜 서버의 메모리에만 남는다(새로 고치면 처음 견본으로). "쓰인 곳"은 견본으로 센다: 그 면접 종류로 만든 질문이 있는 지원자 수(사용 여부를 켠 적이 없으면 질문이 없다), 경력은 그 코드의 면접 일정 수(2026-12-04 DB 대조 점검 B-4. 전에는 켠 적이 있으면 그 유형의 지원자 모두를 셌다). 신입 면접 종류의 코드는 `KIND(번호)`로 붙는다 | 면접 종류는 DB에 저장하고(15절 9의 제안), 쓰인 곳은 만든 질문 · 면접 일정 · 리포트에서 면접 종류 id 로 센다. 삭제는 기록이 남지 않게 지우거나, 지운 표시만 남길지 정한다 |
| 쓰다가 끈 면접 종류의 질문 | 질문을 화면에서 그때그때 셈하므로, 끈 뒤에 들어온 지원자에게도 "이미 만든 질문"이 보인다 | 끈 때까지 실제로 만든 질문만 남고, 그 뒤에 들어온 지원자에게는 만들지 않는다 |
| 경력 일정의 면접 종류 코드 | 견본 일정은 모두 PERSONALITY · JOB 이라 "맞는 면접 종류가 없음"(확인 필요)이 나오지 않는다 | 채용 시스템 API의 면접 종류 코드로 잇는다(코드 이름과 값은 API를 받은 뒤 맞춘다. 12절) |
| 질문 한 개당 자동 추천 횟수 | 2번으로 고정이다(`followUp.max`) | 어디서 정할지 정한다(12절) |
| 면접 질문 만들기 | 자동 생성 작업이 실제로 돌지 않는다. 지원자가 올라오거나 가져와지면 이미 만들어진 것으로 보이고(만든 때는 오늘 02:00), 지원자 번호로 정해 둔 몇 명에게 실패 · 대체 질문 · 개수 부족 · 만들기 전을 넣는다 | 정해진 때에 도는 작업이 지원자 × 면접 종류마다 질문을 만들고 결과를 남긴다. 작업이 도는 때와 주기를 정한다 |
| 질문 다시 만들기 | 4초(여러 명이면 한 명에 0.35초씩 더) 뒤에 늘 정상으로 끝난다. 질문은 질문 유형을 고르는 자리를 옮긴 다른 묶음이다 | 작업을 걸고 끝나면 결과를 남긴다. 다시 실패할 수 있다 |
| 고른 질문 다시 만들기(18절 9) | 3초 뒤에 늘 끝난다. 새 질문은 정해 둔 견본 문장 8개, 새 꼬리 질문은 일반 꼬리 질문 견본에서 골라 넣는다(질문 유형과 상관없다). 묶음을 새로 만들지 않고 메모리의 표시만 바꾼다 | 새 묶음을 넣고 고르지 않은 줄을 옮겨 적은 뒤 고른 줄만 AI가 같은 질문 유형으로 만든다. 남긴 질문과 겹치지 않게 만들어야 한다. 실패하면 바탕 묶음을 그대로 쓴다(`db-design.md` 3.26의 6번) |
| 질문 수 · 예상 꼬리 질문 수 | 에이전트의 질문 생성 설정(15절 5)을 따른다. 견본은 질문 유형 하나에 질문 하나를 만들고, 예상 꼬리 질문은 질문 유형의 예시에 있는 것을 먼저 쓰고 모자라면 정해 둔 일반 질문 여덟 가운데서 채운다(질문의 순서만큼 돌려 써서 여러 질문에 같은 문장이 되풀이되지 않게 한다). 자동 생성으로 만든 견본 질문은 처음 값(5개 · 2개)으로 만들어져 있고, 다시 만들 때 그때의 설정이 쓰인다 | AI가 설정의 최대 수까지 만든다. 설정을 바꾼 뒤 이미 만든 질문을 어떻게 할지(지금은 그대로 둔다)와 다음 자동 생성 때 다시 만드는지를 정한다 |
| 신입 면접 일정을 화면에서 고치기 | 단추를 누를 때마다 조 하나를 통째로 저장한다(가짜 서버의 메모리). 올린 두 파일의 줄을 고쳐 두므로 내려받으면 고친 내용이 나온다. 되돌리기가 없다(뺀 사람은 다시 넣는다). 같은 조를 두 사람이 함께 고치는 경우는 다루지 않는다(나중에 저장한 것이 남는다) | 서버에 저장하고 누가 언제 무엇을 고쳤는지 남긴다. 되돌리기와 함께 고칠 때의 처리를 정한다 |
| 신입 면접 일정 · 면접 질문의 엑셀 내려받기 | 서버에서 줄을 받아 화면에서 엑셀 파일로 만든다(`lib/xlsx-lite.js`. 시트 하나, 글자와 숫자만, 열 너비 · 첫 행 고정). 면접 질문 전체(견본 4,330줄)는 약 4.6MB다 | 서버가 엑셀 파일을 만들어 주고 화면은 받은 파일을 저장한다(`http.blob`). 신입 2,000명 × 질문 10개 = 약 2만 줄이므로 서버에서 만들고 압축한다. 지원자 정보가 든 파일이므로 누가 언제 받았는지 남길지 정한다(12절) |
| 조에 넣을 면접위원 찾기 | 일정 파일에 든 사람 61명(면접위원 60명 + 관리자 김서연) + 인사 정보 견본 4명 + 등록된 사용자에서 찾는다 | 인사 정보 시스템에서 찾는다 || 페르소나가 바꾼 질문 | 미리보기 · 나란히 비교 · 다시 만든 질문의 표현은 직접 써 둔 예시이거나 정해진 문장을 앞뒤에 붙인 것이다(20절 3 · 5) | AI가 면접 스타일 · 질문 길이 · 꼬리 질문 가이드 · 지침을 받아 바꾸고, 질문 유형의 의도 · 금지 질문을 다시 검사한다 |
| 2026-12-05 경력 새 지원자 · 숨김 견본 | 목업의 채용 시스템 뷰는 처음 56명, 두 번째 불러오기부터 60명이다(새 지원자 넷이 늦게 들어온 것처럼). 숨김은 EX-2026-0029 하나를 30일보다 전 면접으로 둔 견본이다. 실제는 뷰가 주는 대로다 |
| 2026-12-05 첨부파일 받기 | 목업은 원본 파일을 받지 않는다. 새로 받은 지원자의 파일은 4초 동안 "받기 전", 3초 동안 "추출 중"으로 보인 뒤 결과가 된다. 실제는 불러오기가 끝난 뒤 원본 파일 키로 API를 불러 하나씩 받는다 |
| 2026-12-05 경력 질문 ID | 목업은 질문 ID(EQI)를 처음 볼 때 만들어 안의 열쇠("면접 키.q순번" 등)와 짝지어 둔다. 실제는 질문 묶음을 만들 때 질문 표에 저장한다 |
| 2026-12-09 화면 전환의 견본 | 견본 관리자 김서연(E1001)을 견본 일정에 넣어 두었다(신입 오늘 인성 B3 조 · 넷째 면접일 직무 D1 조, 경력 직무 면접의 1 · 4번째 칸). 관리자가 면접위원 화면을 처음 열면 면접위원이 로그인할 때처럼 견본 일정 · 지원자 파일이 채워진다(`seedForInterviewer`). 그래서 **관리자 화면으로 돌아오면 "준비 중"이던 신입 채용 시즌이 "진행 중"(지원자 450명 · 조 180개 · 61명)으로 바뀌어 있고 경력 지원자도 가져온 상태다.** 관리자가 먼저 자기 파일을 올렸으면 견본을 채우지 않으므로 면접위원 화면이 비어 보인다. 실제는 올린 일정 · 가져온 일정에 그 관리자의 사번이 있을 때만 보인다 |
- 신입 지원자 탭의 "사전 리포트" 칸(2026-12-14, 18절 2): 가짜 서버는 사전 리포트를 따로 두지 않아(지원자 팝업은 지원자 정보로 그때 그린다), 모든 면접 종류의 질문이 만들기 전이면 "만들기 전"으로 센다. 실제로는 사전 리포트 표에 그 지원자의 것이 있는지, 만드는 작업이 도는지로 정한다.
- 확인할 점(2026-12-14, 18절 2 "지원자 상세"): 목업은 확인할 점을 AI가 쓰지 않고 질문 유형의 질문 생성 기준 첫 문장(제목)과 대상 설명 · 참고한 지원자 정보(설명)로 짓는다. 그래서 같은 질문 유형이면 지원자가 달라도 글이 같다. 실제로는 AI가 지원자의 글을 읽고 지원자마다 쓴다(예: "에세이 4개 문항 가운데 3개에서 공모전을 강조했습니다"). 사전 리포트의 `checks`(면접위원 화면의 사전 리포트 카드에 보이는 확인할 점)는 그대로 두었다.
- 에이전트 관리(2026-12-14, 15절 0): 같은 순위 묶음 안에서 "지원서와 관련이 큰 것부터" 고르는 것을 목업은 지원자마다 차례를 돌려 흉내 낸다.

## 10. 결정 기록

| 날짜 | 결정 |
|---|---|
| 2026-11-25 | 용어: 면접자 → 지원자, 면접관 → 면접위원. "매우 중요" |
| 2026-11-25 | 4차 미팅: 시스템 안의 평가 기능은 신입 · 경력 모두 뺀다(평가는 고객 시스템에서) |
| 2026-11-26 | 목업과 문서를 새 파일로 다시 만든다. 기존 것은 참고용이고 필요한 것만 가져온다. 브랜치 `feature-change-3`(`feature-change-2` 에서 만듦) |
| 2026-11-26 | 메인 화면을 먼저 가져온다. 로그인 화면은 그대로 쓴다 |
| 2026-11-26 | 모든 메뉴를 지운다("우선 모든 메뉴는 다 삭제해"). 메뉴 구조를 정한 뒤 하나씩 넣는다 |
| 2026-11-26 | 관리자 메뉴만 먼저 넣는다: 신입, 경력, 에이전트 관리, 페르소나, 시스템 관리("우선 관리자 메뉴만 추가해줘") |
| 2026-11-26 | 에이전트 관리: 기존 목록을 참고하되 **등록 단추를 없앤다**. 목록의 열은 구분 · 유형 · 면접 종류 · 질문 유형 · 면접 AI 사용 여부 · 사용 여부. 내용은 14줄 — 신입(공채, 인턴, 장학생) · 경력(신입박사, 기업경력, 기업경력+박사, 기업경력+석사) × (인성 면접, 직무 면접), 질문 유형은 비어 있고 면접 AI 사용 여부 N, 사용 여부 Y(면접 AI 사용 여부는 같은 날 신입 N · 경력 Y로 고침) |
| 2026-11-26 | 에이전트의 처음 값: 면접 AI 사용 여부는 신입 모두 N · 경력 모두 Y, 사용 여부는 모두 Y |
| 2026-11-26 | 구분 · 유형 · 면접 종류는 화면에서는 글자지만 각각 고유키를 가진다. 에이전트는 그 세 키의 조합이다("응 맞아") |
| 2026-11-26 | 이 기준에 맞춰 예전 목업의 에이전트 관리를 가져온다 |
| 2026-11-26 | 신입 지원자 DB는 테이블 8개로 구성된다(기본사항, 학력사항, 입력과목, 어학및자격사항, 수상경력, 대내외활동, 경력사항, 에세이). 모두 접수번호로 이어진다. 원문 `docs/schema-newgrad-applicant.sql`, 풀이 16절 |
| 2026-11-26 | 신입 지원자 DB의 기본사항에 유형 칸을 더한다. 신입 에이전트의 질문 유형을 전문가가 쓴 것처럼, 에이전트마다 6개 이상 만든다 |
| 2026-11-26 | 경력 지원자 DB는 테이블 7개로 구성된다(지원자 기본, 학력, 근무경력, 연구경력, 어학자격, 면담/지원활동, 첨부문서). 모두 지원자ID로 이어지고 이름이 `exp_` 로 시작한다. 적용한다("이거는 경력 디비니깐 적용해줘"). 원문 `docs/schema-experienced-applicant.sql`, 풀이 17절 |
| 2026-11-26 | 에이전트 > 리포트 작성 탭의 "평가 항목"을 "리포트 항목"으로 바꿔 가져온다("평가항목을 리포트 항목으로 변경하자") |
| 2026-11-26 | 경력 지원자 DB의 경력유형(`career_type`)이 에이전트의 유형(신입박사 · 기업경력 · 기업경력+박사 · 기업경력+석사)을 나타내는 칸이다("응 맞아", 이어서 "경력DB는 니가 말한게 맞아"로 다시 확인) |
| 2026-11-26 | 경력 에이전트의 질문 유형도 전문가가 쓴 것처럼 만든다("적용하면 경력도 전문가답게 질문 유형을 만들어줘") |
| 2026-11-26 | 신입 화면은 탭이 둘이다. "지원자/질문" 탭에서는 신입 지원자의 엑셀 8개를 올리면 각각의 DB에 들어가고 목록에 지원자 정보가 보인다. "면접 일정" 탭에서는 엑셀 2개(지원자, 면접위원)를 올린다. 참고 목업을 참고해 만든다 |
| 2026-11-26 | 신입 견본 데이터를 200명까지 만든다("샘플데이터를 200개까지 만들자") |
| 2026-11-26 | 사용자가 올린 다른 목업(`dsinterview_mockup.html`)은 내용과 아이디어만 가져온다. UI/UX는 우리 새 목업을 기준으로 한다("Ui/UX는 우리꺼를 기준으로 하고, 내용과 아이디어만 가져올꺼야") |
| 2026-11-26 | 경력 화면은 탭 셋으로 구성한다: 지원자/질문, 면접 일정, 면접 평가. 경력은 API 호출로 지원자 정보와 면접 정보를 가져온다("경력은 api 호출을 이용에 면접자 정보랑 면접정보를 가져올꺼야") |
| 2026-11-26 | 경력의 면접 평가 탭에는 AI 리포트 보기만 담는다. 평가 입력은 넣지 않는다("면접평가는 ai리포트보기만 담자"). 4차 미팅의 평가 제외 결정과 같다 |
| 2026-11-26 | 신입 견본 지원자를 450명으로 늘린다(면접일 10일 × 하루 9조 × 조마다 5명. "450명 그냥 만들자") |
| 2026-11-26 | 신입 면접 일정 견본은 면접일을 10일로 늘리고, 날마다 조를 9개로 만든다("우선 면접일정의 면접일은 10일로 늘리고 각 일수마다 조를 9개로 만들자") |
| 2026-11-26 | 신입 면접 일정에서 고른 조의 내용은 면접위원을 위에, 지원자를 아래에 둔다("면접 위원이 위로 지원자가 아래로 올 수 있도록") |
| 2026-11-26 | 신입 면접 일정은 전에 이야기한 메일 형식으로 바꾼다. 우선 메일 형식의 형태만 넣는다("신입의 면접일정은 우리가 전에 말했던 메일형식으로", "우선 메일 형식형태만 넣어줘") |
| 2026-11-26 | 나중에 목업을 Vue 3로 전환해야 하므로 지금부터 그것을 고려해서 만든다. 새 목업을 실제 Vue 3 프로젝트로 다시 시작한다("Vue3로 다시 시작하자"). 개발팀 화면은 `github.com/lala9663/interview-frontend` |
| 2026-11-27 | 질문 유형을 만드는 부분은 수정 전 방식으로 되돌린다("문제 유형 만드는 부분은 수정 전 방식으로 돌리자"). 2026-11-26에 넣었던 두 가지(대상 조건을 말로 적고 AI 해석을 보여 주기, 팝업을 3단계로 나누기)를 뺀다. 올린 목업(`dsinterview_mockup.html`)에서 가져와 쓰는 것은 지금 없다 |
| 2026-11-27 | 페르소나와 시스템 관리는 기존 목업(`interview-mockup-2026-w53.html`)의 내용을 가져와서 만든다("페르소나와 시스템관리는 interview-mockup-2026-w53의 내용을 가져와서 만들어줘") |
| 2026-11-27 | 경력은 지원자 API를 부를 때 면접 일정이 함께 온다. 받은 일정을 면접 일정 탭에 보여 준다. 기존 목업에서 만든 부분을 참고해 새로 만든다("경력은 지원자 API 호출 시 면접 일정이 함께 전송 받는 걸로 알고 있어") |
| 2026-11-27 | 경력의 면접 평가는 면접이 끝난 뒤 AI 리포트가 만들어졌는지, 면접위원 각각에게 메일이 발송되었는지 보여 주는 화면이다. 목록에서는 간단히, 상세에서는 리포트와 메일 전송 여부를 자세히 보여 준다 |
| 2026-11-27 | 리포트 만들기와 메일 보내기는 job(서버의 자동 작업)으로 만들고, 실패하면 다시 만든다. 메일도 같다("리포트와 메일 보내기는 job으로 만들어서, 실패시 다시 생성하도록 만들꺼야, 메일도 동일하고"). 그래서 화면에 다시 만들기 · 다시 보내기 단추를 두지 않는다 |
| 2026-11-27 | 면접위원의 직급(상무, 이사 등)은 넣지 않는다. 들어간 곳은 지운다("면접위원의 직급(상무, 이사)이 들어간 부분이 있다면 삭제해줘") |
| 2026-11-27 | 경력 면접 일정의 장소 이름은 건물 · 호실 꼴로 적는다("장소 이름을 건물 호실 이런 느낌으로") |
| 2026-11-27 | 면접위원 화면을 만든다. 면접위원 메뉴도 신입과 경력으로 나눠 둘로 두고, 기존 목업을 참고해 만든다("면접자 메뉴도 신입이랑 경력으로 분류해서 관리해야 할 것 같아. 메뉴를 두개로 나누고 기존에 만든 목업을 참고해서 만들어"). "면접자 화면"은 면접위원이 쓰는 화면으로 이해했다 |
| 2026-11-27 | 면접위원의 안쪽 화면은 신입부터 만든다("신입부터 만들자") |
| 2026-11-27 | 면접위원의 경력 상세 화면을 만든다("이번에는 경력 상세를 만들어줘"). 경력 면접 하나를 눌렀을 때 열리는 화면으로 이해했다 |
| 2026-11-27 | 커밋하기 전에 면접 화면들의 데이터가 서로 맞는지 확인하고, 기능에서 어색한 것을 정리한다("면접화면들의 데이터들이 일치하는지 확인하고 혹시 기능 구현에 어색한게 있음 정리해줘") |
| 2026-11-27 | 신입 면접 상세 화면(조 면접)에서 "사전 리포트 접기" 단추를 지운다 |
| 2026-11-27 | 면접위원별로, 만들어진 질문에 페르소나를 적용해 다시 만들 수 있게 한다("면접관 별로 생성 된 질문에 대해 페르소나를 적용하여 다시 생성할 수 있게"). 페르소나는 면접위원마다 따로다 |
| 2026-11-27 | 다시 만들 때는 간단하게 이유를 고르거나 쓸 수 있게 해서, 다시 만들 때 참고하게 한다 |
| 2026-11-27 | 조 면접에서 메인 질문을 고른 뒤에 꼬리 질문도 고를 수 있게 한다("메인 질문 선택 후에 꼬리 질문도 선택 할수 있게") |
| 2026-11-27 | 조 면접에 면접 시작 단추를 만들고, 면접이 시작되면 항상 위 팝업이 뜨게 한다("면접 시작 버튼을 만들어서 면접이 시작 되면 항상 위 팝업이 생성 될 수 있도록") |
| 2026-11-27 | 팝업(질문 창) 안에서도 사전 리포트를 함께 본다. 탭 방식으로 한다("팝업 안에서도 사전 리포트를 함께 봤으면 좋겠어. 탭 방식을 이용하면 될꺼 같아") |
| 2026-11-27 | 팝업(질문 창)에는 "남은 것만" 단추를 두지 않는다("팝업에는 남은것만 버튼 지우자") |
| 2026-11-27 | 팝업(질문 창)은 처음부터 가장 긴 세로 길이로 띄운다. 브라우저가 항상 위 창의 세로 길이를 화면의 80%까지만 늘리게 막기 때문이다("팝업을 늘리는데 화면의 80퍼센트까지 밖에 세로길이가 안늘어나" → 세 방법 가운데 "1번으로 수정해줘") |
| 2026-11-27 | 신입 조 면접의 팝업(질문 창)에서 다음 사람으로 넘어가면 사전 리포트가 먼저 나온다. 면접위원이 리포트를 먼저 확인하고 질문을 확인하게 한다("팝업에서 다음 사람으로 넘어가면 먼저 리포트가 나오도록 수정하자") |
| 2026-11-27 | 경력: 채용 시스템의 API는 첨부파일을 **원본(워드 · PPT · 이미지)** 으로 넘겨준다. 우리 시스템이 OCR이나 텍스트 추출로 내용을 뽑아 질문 생성과 요약(사전 리포트)에 쓴다. 목업에 **추출이 제대로 됐는지 확인하는 부분**과 **잘못 추출되면 다시 추출하는 부분**을 넣는다 |
| 2026-11-27 | 첨부파일 추출의 화면은 제안한 대로 한다: 목록의 "첨부파일" 칸, 추출 결과 넷(정상 · 글자 적음 · 실패 · 추출 중), 지원자 팝업의 "첨부파일"(파일마다 추출된 글 보기와 "다시 추출"), 한꺼번에 다시 추출, 오른쪽 카드 "첨부파일 추출" |
| 2026-11-27 | (2026-12-05에 바뀜: 아래 "다시 추출 뒤 자동으로 다시 만든다") 다시 추출해도 질문과 사전 리포트는 **자동으로 다시 만들지 않는다.** "첨부파일의 추출 내용이 바뀌었습니다. 질문을 다시 만들까요?"라고 안내만 한다(이미 확인한 질문이 모르는 사이에 바뀌지 않게) |
| 2026-11-27 | 추출에 실패한 지원자의 질문은 **첨부파일 없이 나머지 정보로 만들고**, 질문 결과에 "첨부파일 없이 만듦"이라고 표시한다 |
| 2026-11-27 | 첨부파일의 **원본 파일을 보거나 내려받는 기능은 두지 않는다**("원본파일보기는 필요없고"). 신입은 엑셀로 올리므로 첨부파일 추출의 대상이 아니다 |
| 2026-11-27 | **질문을 다시 만들 때 사전 리포트도 함께 만든다**("질문 재 생성할때 사전리포트도 함께 생성해야하고"). 신입 · 경력 공통. → **2026-12-09에 팝업의 "전체 다시 만들기"는 질문만 만드는 것으로 바뀜**(사전 리포트는 따로 다시 만든다. 아래 2026-12-09 줄) |
| 2026-11-27 | 경력의 처리 순서: **지원자 정보를 가져오고 → 파일(첨부파일)의 글자를 추출하고 → 사전 리포트를 만들고 → 질문을 만든다.** 추출은 지원자 정보를 가져올 때 한다 |
| 2026-11-27 | "글자 적음"의 기준 글자 수는 우선 지금 값(빈칸을 뺀 50자 미만)으로 둔다. 추출된 글을 **사람이 고치는 기능은 두지 않는다**("사람이 고치는건 피하자") |
| 2026-11-27 | 첨부파일은 여러 형식으로 넘어오므로 **되는 데까지 지원한다. 이미지 · PDF · PPT · 워드는 꼭 되어야 한다** |
| 2026-11-27 | **면접일이 지난 지원자의 정보는 고칠 수 없게 한다.** 어디까지를 막을지는 계획을 세워 정한다(12절) |
| 2026-11-27 | 경력 지원자 · 질문 탭에서 지원부서 고르기(셀렉트 박스)를 지운다("지원자 부서 샐랙트 박스 지워줘") |
| 2026-11-27 | 면접일이 지난 지원자의 잠금을 계획대로 한다("계획대로 진행해줘"): 기준은 **면접일 다음 날부터**(면접이 여럿이면 마지막 면접일), 첨부파일 다시 추출을 막고 확인 필요에서 뺀다, 지원자 정보 다시 가져오기(경력)와 엑셀 다시 올리기(신입)는 지난 지원자의 정보를 그대로 둔다, 질문 다시 만들기는 지금대로 면접 당일부터 잠근다, 목록 줄에 자물쇠 · 팝업에 한 줄을 보인다. 보는 것은 그대로 된다(18절 10) |
| 2026-11-27 | 에이전트 관리의 질문 준비 탭에서 **그 에이전트로 최대 몇 개의 질문과 몇 개의 꼬리 질문을 만들지** 고르고, **기본 페르소나**도 정할 수 있게 한다. 지원자 한 명당 질문은 최대 10개, 꼬리 질문은 4개까지 정할 수 있다 |
| 2026-11-27 | 전체 점검에서 찾은 것 가운데 1 ~ 8번을 제안대로 고친다(로그인 화면의 "보고서" → "리포트", 신입 · 경력의 단추 · 숫자 이름 맞추기, 되풀이되는 예상 꼬리 질문 견본, AI 리포트 견본의 질문 수, 보기 스위치의 아이콘, 로그인 계정 설명의 부서, 문서의 낡은 숫자) |
| 2026-11-27 | **면접일이 지난 조는 면접위원 화면에서도 막는다**("5번은 면접일이 지나면 막아야하고"): 조 면접에서 "면접 시작"과 "질문 다시 만들기"를 할 수 없다 |
| 2026-11-27 | **쓰이지 않는 화면 파일은 지운다**("쓰지않는 파일은 지워줘"): 예전 "오늘" 화면, 채용 시즌 목록, 자리 화면 |
| 2026-11-27 | 없는 주소로 들어오면 처음 화면으로 보내면서 **주소창의 주소도 처음 화면 주소로 바로잡는다**(전체 점검 9번. "9번 권장으로 수정해줘"). "없는 주소입니다" 안내 화면은 두지 않는다 |
| 2026-11-27 | 신입 > 지원자 · 질문 탭에 **면접 질문 엑셀 내려받기**를 넣는다("질문이 정상적으로 생성된 것이 있다면 면접 질문들에 대한 엑셀 다운로드가 가능하도록"). 정한 것 넷은 설계안의 권장대로("네가지 모두 내가 생각한 방향과 권장안이 일치해"): ① **정상으로 만들어진 것만** 받는다(지원자 × 면접 종류 단위. 대체 질문 · 개수 부족 · 실패 · 만들기 전은 뺀다) ② **한 줄 = 질문 하나** ③ 범위는 **전체 / 면접일 하루** ④ **사전 리포트는 넣지 않는다**. 신입만이다(18절 2) |
| 2026-11-27 | **신입 조 면접에서 다시 만든 질문은 면접위원마다 따로 보이게 개발한다**("나중에 개발 될 때 신입은 면접관 마다 따로 보는게 맞으니깐 그렇게 개발하라고 기록하고 목업은 수정하지말자"). 목업도 이미 면접위원마다 따로다(같은 조 셋으로 확인). 다만 견본이 다시 만든 횟수만 보고 질문을 골라 두 사람의 질문 뼈대가 같게 나오는 것은 **고치지 않는다**(9절 · 22절 3) |
| 2026-11-27 | **경력 사전 리포트(면접 전)의 "내 페르소나" 카드를 빼고, 신입 조 면접과 같은 "질문 다시 만들기"를 넣는다**. 다시 만들 때 페르소나를 고른다("내 페르소나 부분을 빼고 신입과 동일하게 질문다시만들기 버튼을 넣어서 재 생성시 페르소나를 적용할 수 있도록"). 이유도 신입처럼 받는다(22절 5) |
| 2026-11-27 | 경력 면접 방: ① **"물었음"은 면접위원마다 따로**, 내 화면에는 **내 질문만** 표시한다 ② **받아 적은 대화로 저절로 표시하는 것은 마이크를 켠 메인 면접위원만** ③ **면접 후 AI 리포트는 모든 면접위원의 질문을 참고**해 만든다("물었음 체크는 개별로 가져가는 것으로 하고 개별로 내 질문만 표시", "음성 기록으로 실시간 체크하는건 메인(마이크 켜진) 면접관만", "면접 후 리포트에서 모든 면접관의 질문을 참고해서"). 이어서 정한 것은 제안대로("귄장안대로 고쳐줘"): 꼬리 질문 추천은 모두가 같이 보고, 누른 채택은 누른 사람의 목록에만, 말로 물어 채택되는 것은 메인의 목록에만 / 메인이 아닌 면접위원이 말로 물은 질문도 메인의 목록에 같은 질문이 있으면 메인 쪽에 표시된다(면접위원끼리는 누가 말했는지 가리지 않는다) / 면접 후 화면에 다른 면접위원의 질문은 보여 주지 않고 리포트 각주에 한 줄만 적는다(22절 10) |
| 2026-11-27 | **에이전트 관리를 1대N 구조로 바꾼다**: 신입 · 경력으로 나누고, 유형 하나 아래에 면접 종류 여러 개가 매달리며, 면접 종류마다 질문 유형 · 꼬리 질문 · 리포트 설정이 붙는다. 면접 종류 하나 = 지금의 에이전트 하나. 상세의 세 탭은 그대로(15절) |
| 2026-11-27 | **유형마다 면접 종류를 추가 · 삭제**할 수 있게 하고, 추가할 때 **다른 면접의 설정을 복사**해 쓸 수 있게 하고, **면접 종류의 이름을 원하는 대로 고칠 수 있게** 한다("유형별로 면접종류를 추가 및 삭제가 가능하도록 하자 / 면접 종류를 추가할때는 다른 면접을 복사해서 가져와 쓸수 있도록 / 면접 종류의 이름도 내가 원하는 명으로 수정할 수 있게") |
| 2026-11-27 | "면접 종류 추가"는 기존 화면과 같게 **제목 줄의 단추**로 둔다("에이전트 관리 면접 종류 추가는 기존이랑 동일하게 버튼으로 만들자") |
| 2026-11-27 | 에이전트 상세에서 **면접 AI 사용 여부를 끄면 꼬리 질문 추천 · 리포트 작성 탭을 숨긴다**("상세에서 면접 ai 사용 여부를 끄면 꼬리 질문 추천이라 리포트 작성이 히든 처리되도록"). 설정은 지우지 않는다 |
| 2026-11-27 | 탭 숨김에 맞춰 에이전트 관리 목록도 정리한다("히든 처리 기능에 맞춰서 목록도 좀더 깔끔하게 정리해줘"): 카드의 줄을 상세의 탭과 같게(면접 AI가 N이면 질문 준비 한 줄) |
| 2026-11-27 | 경력 면접 방(면접 중)의 왼쪽은 **지원서 요약 대신 사전 리포트**를 보여 준다. 메모 입력은 그대로("경력의 면접 중에 지원서 요약 대신 사전리포트 내용이 들어가는게 맞는거 같은데 메모 입력은 그대로 두고") |
| 2026-11-27 | 면접위원 화면의 사전 리포트에서 **위쪽에 이미 있는 이름을 다시 보여 주지 않는다**("위에 이름이 있는데 리포트에 또 이름이 나오는건 뭐가 중복으로 보여주는거 같은데"). 다만 **신입은 그대로 둔다**("신입은 있어야겠다 위에 이름이 탭이라서"). 그래서 경력 화면만 바꿨다 |
| 2026-11-27 | **질문은 신입 · 경력 모두 지원자의 구분 · 유형에 등록된 면접 종류마다 모두 만든다**(1개면 1개, 3개면 3개). **사용 여부가 Y인 것만** 만든다("우선은 신입/경력 모두 구분/유형에 맞춰 등록된 면접 종류 마다 질문들을 모두 생성", "사용여부가 y인것만 생성") |
| 2026-11-27 | 경력 면접 일정은 **채용 시스템이 면접 종류 코드를 준다고 가정**하고 그 코드로 면접 종류와 잇는다("api를 받아봐야 알겠지만 면접종류코드가 존재한다 가정하고 일정을 매핑하자"). 면접위원 화면에는 그 면접 종류의 질문만 보인다 |
| 2026-11-27 | 위의 정할 것 여섯을 제안대로("권장안으로 수정해줘"): ① 일정의 코드와 맞는 면접 종류가 없으면 면접위원 화면에 질문 없이 안내, 관리자 경력 면접 일정에 "확인 필요" ② 면접 종류 코드는 경력만 관리자가 적고(필수, 같은 유형 안에서 겹치지 않음) 신입은 시스템이 붙인다 ③ 쓰던 면접 종류를 N으로 바꾸면 이미 만든 질문은 그대로 보이고 새로 만들거나 다시 만드는 것만 막는다 ④ 복사는 같은 구분 안에서만 ⑤ 질문 · 일정 · 리포트가 연결돼 있으면 삭제 대신 사용 여부 N, 유형마다 최소 1개 ⑥ 화면 용어는 "유형" · "면접 종류" 그대로, 배지에는 이름을 그대로(길면 말줄임), 신입 카드에도 꼬리 질문 · 리포트 줄을 둔다 |
| 2026-11-27 | 위의 꼬리 질문은 질문을 만들 때 미리 붙이는 **예상 꼬리 질문**의 수다(면접 중의 실시간 꼬리 질문은 꼬리 질문 추천 탭에 그대로 둔다). 기본 페르소나는 **면접위원이 따로 고르지 않으면 쓰이는 것**이고, 면접위원이 고르면 그 사람 화면에서만 바뀐다(제안대로) |
| 2026-11-27 | 경력 면접의 면접 방(면접 진행 화면)은 기존에 있던 기능을 모두 가져와 만든다. 견본 데이터만 새 목업의 기준에 맞춘다("경력 면접 상세 화면은 기존에 있던 기능 면접 진행화면을 모두 가져와서 만들어줘. 단 샘플 데이터만 우리기준에 맞춰 수정해주고") |
| 2026-11-27 | 관리자의 지원자 · 질문 목록에서 지원자마다 면접 질문이 정상적으로 만들어졌는지 확인한다. 정상적으로 만들어지지 않은 지원자는 질문을 다시 만들 수 있다. 지원자를 누르면 사전 리포트와 만들어진 면접 질문을 팝업으로 본다("지원자 및 질문의 목록에서는 지원자의 면접 질문들이 정상적으로 생성되었는지 확인해야 하고 정상적으로 생성되지 않은 사람은 다시 질문을 생성할 수 있는 기능을 만들어줘 … 각각의 지원자를 클릭하면 지원자의 리포트 및 생성면접질문을 팝업으로") |
| 2026-11-27 | 위 기능은 신입 · 경력 둘 다 같은 형식으로 한다 |
| 2026-11-27 | 질문은 정해진 때에 작업(잡)을 돌려 만든다. 그래서 "전체 질문 만들기" 단추는 두지 않는다. 문제가 생긴 대상을 모두 다시 만드는 기능은 둔다("특정 시점에 잡을 돌려서 질문을 생성하기 때문에 전체 질문 만들기 버튼은 필요 없어 다만 문제발생 대상 모두 다시 만들기 기능은 필요") |
| 2026-11-27 | 정상적으로 만들어진 지원자도 질문이 마음에 들지 않으면 다시 만들 수 있다 |
| 2026-11-27 | 질문 잠금은 기존 규칙을 쓴다: 면접일이 오늘이거나 지난 면접의 질문은 다시 만들 수 없다 |
| 2026-11-27 | 지원자 팝업에서 사전 리포트의 비율을 키운다("지원자 상세 화면에서 사전 리포트 비율이 작아 조정해줘"). 사전 리포트 : 면접 질문 = 4 : 6으로 한다("4대 6으로 가자") |
| 2026-11-27 | 신입의 면접 일정에서 면접위원과 지원자를 자유롭게 고칠 수 있어야 한다. 면접 당일에도 급하게 고치는 경우가 있어 당일에도 고칠 수 있어야 한다. 면접일이 지난 조는 고치면 안 된다("신입의 면접일정에서는 면접위원 및 지원자를 자유롭게 수정할 수 있게 해줘야해 … 면접 일이 지난 조는 수정하면 안되고") |
| 2026-11-27 | 신입의 면접 일정은 전체 또는 일별로 엑셀로 내려받을 수 있어야 한다. 양식은 올리는 양식과 같다 |
| 2026-11-27 | 면접위원에 위원장 · 위원 구분은 없다. 화면에서 뺀다("위원장 위원 구분은 없다 제거해") |
| 2026-11-27 | 오전 · 오후는 조가 나뉘는 것이 아니라 조 안의 지원자가 나뉘는 것이다. DB에는 지원자마다 오전 · 오후가 들어오지만 화면에는 표시하지 않는다("조가 오전 오후로 나누어져 있는게 아냐 조안에 지원자들이 오전/오후로 나누어진거지 … 일단 화면에서는 표시하지마") |
| 2026-11-27 | 신입 면접 일정의 목록(메일함) 보기에서 "고치기" 단추로 들어가 고치는 것은 불편하다. 바로 고치게 한다("메일 형식에서 고치기 버튼을 통해 들어가서 수정하는 부분은 불편해 바로 수정을 하게 바꾸고") |
| 2026-11-27 | 카드 형식과 대시보드(현황판) 형식의 보기도 넣는다. 그 두 보기에서는 고치는 기능이 필요 없다("카드 형식, 대시보드 형식도 적용하는데 거기서는 수정은 필요 없게") |
| 2026-11-27 | 면접조가 배정되지 않은 지원자는 따로 표시한다 |
| 2026-11-27 | **경력 면접 방의 마이크는 한 사람만 쓴다.** 나중에 들어온 사람은 마이크를 쓸 수 없고(듣기 전용), 마이크를 쓰던 사람의 접속이 끊기면 다른 사람이 이어 받을 수 있다("면접중 마이크 사용은 한사람만 사용할 수 있고, 나중에 들어온 사람은 마이크 사용을 할수 없어, 만약 마이크 사용 하는 사람이 접속이 끊기면 다른 사람이 이어 받을 수 있어") |
| 2026-11-27 | 신입 조 면접에서 질문을 다시 만들어도 **다른 면접위원에게 알리지 않는다**. 면접위원마다 자기 화면을 보기 때문이다("면접관들 개인으로 화면을 보기 때문에 다른 사람에게 알릴 필요는 없어") |
| 2026-11-27 | 정밀 검토 지적을 고친다: 면접 종류를 지우는 단추 · 팝업의 글을 "지우기"로 맞춘다, 면접 종류 이름 · "보고서" 같은 낱말을 고친다, 쓰지 않는 코드를 지운다. 질문 은행 · 설정 가져오기는 면접 AI 사용 여부가 Y인 에이전트만 고른다. 정해 둔 예외(진한 바탕 위의 흰 글자)는 그대로 둔다 |
| 2026-11-27 | 경력 면접 일정 탭에 들어오면 **오늘 날짜가 기본으로 골라져 있다**. 지원부서 고르기(셀렉트 박스)는 지운다("경력 채용에서 면접 일정에서 들어오면은 오늘 날짜가 디폴트로 체크되게 해줘. 그리고 지원부서 전체 셀렉트 박스 지워줘") |
| 2026-11-27 | **면접위원 권한은 신입 · 경력 면접위원을 추가할 때(면접 일정에 들어올 때) 저절로 준다.** 만료일은 그 사람이 담당하는 마지막 면접일 + 3일이고, 만료일이 되면 회수한다("면접위원의 권한은 신입 또는 경력 면접위원을 추가할때 자동으로 추가할꺼야 / 이때 권한 추가 할때 만료일은 내가 담당하는 마지막 면접일의 +3일이고 / 만료일이 되면 권한이 회수 되도록 개발할꺼야"). 권장안대로: 만료일 하루까지 쓰고 다음 날 0시에 회수, "사용자 추가"는 관리자만 추가(면접위원은 일정으로만 생긴다)("권장대로 수정해줘") |
| 2026-11-27 | 사용자와 권한 목록에 쪽 넘기기를 넣는다("권한에 페이징 처리좀 너무 길다") |
| 2026-11-27 | 신입 조 면접의 **"면접 시작" 단추 이름을 "면접 진행"으로** 바꾼다("면접 시작 보다는 면접 진행이라고 버튼명을 바꾸자"). 경력 면접 방의 "면접 시작"은 그대로다 |
| 2026-11-27 | 신입 조 면접: **"조 면접 마치기"를 "면접 진행" 옆에 늘 둔다.** 마지막 지원자에서도 **"다음 지원자"를 그대로 두고, 누르면 첫 번째 지원자로** 간다("면접 진행 옆에 조면접 마치기 버튼을 만들고 지원자 끝까지 오면 다음 지원자 버튼이 조면접 마치기 버튼으로 바뀌는데 다음 지원자 버튼은 유지하고 누르면 처음 사람으로 가게하자"). 권장안대로 질문 창도 같게 하고 창의 "조 면접 마치기"는 뺀다("바꿔") |
| 2026-11-27 | 마지막 전체 점검에서 찾은 것(데이터가 꼬이는 곳 11, 규칙에 어긋나는 곳 8, 구조 4)을 **권장안대로 모두 고친다**("권장안대로 모두") |
| 2026-11-30 | (최종 기획서 작업 중 결정) **AI 리포트는 고객 측 평가 시스템의 평가를 지원하는 자료**다. 점수 · 합격 여부는 쓰지 않는다. 신입 면접 기간은 약 2주(4차 미팅), 조 · 면접의 면접위원 수에는 제한을 두지 않는다(범위로 적지 않는다). `docs/plan-final.md` |
| 2026-11-30 | **면접위원 정보는 DB에서 조회**한다(사번 · 이름 · 부서 · 메일 계정). **로그인은 사내 SSO로 확정**, 연동 방식도 확정. **AI 리포트 메일은 면접위원 정보의 메일 계정으로** 보낸다 |
| 2026-11-30 | **경력 면접은 대면이 없고 모두 화상**이다. **Knox 미팅 화상 연동을 우선해 개발**한다. 목업의 면접 방은 아직 노트북 마이크(대면) 기준이며 이번 결정을 넣지 않았다 |
| 2026-11-30 | 개발 쪽 v2 저장소(PoC)는 이 목업을 기준으로 만든 것이다. 최종 기획서의 구성 · 수치 · 일정은 PoC를 참고하되, PoC와 다른 곳(평가 점수, OCR 없음, 브라우저 마이크만, 메일 본문, 면접위원의 일정 변경)은 사용자 결정을 따른다. 맞출 목록은 `docs/plan-final.md` 의 "PoC와 맞출 것" |
| 2026-12-02 | **페르소나 메뉴는 참고 목업(사용자가 올린 `dsinterview_mockup.html` 12/2판)의 기능을 그대로 가져오고 디자인만 우리 것으로 한다**("참고 목업의 기능을 그대로 우리쪽으로 가져와 적용하고 싶고, 디자인만 우리 쪽 디자인을 가져가도록 수정하자"). 이번에는 **메뉴만** 바꾸고 면접위원 화면의 "질문마다 페르소나 고르기"는 가져오지 않는다("메뉴만 먼저"). 기능 수정은 `main` 에서 딴 `feature-20261202` 브랜치에 한다("메인을 기준으로 신규 브랜치는 기능 수정 오늘 날짜로") |
| 2026-12-02 | 페르소나의 "같은 질문을 페르소나별로 바꾸면"은 화면 아래 카드 대신 **단추를 누르면 뜨는 팝업(테스트 화면)**으로 한다("버튼을 누르면 팝업으로 테스트 화면이 나오는게 좋겠어") |
| 2026-12-02 | **질문 유형은 참고 목업(12/2판)의 기능을 그대로 가져온다**("질문 유형 가져오기" → "11/27에 되돌린 두 가지를 이번에는 참고 목업대로 가져올까요?"에 "권장대로"). 대상 조건을 글 한 덩이로 적고 「지원자 정보.항목」을 넣는 방식, 4단계 팝업(무엇을 · 누구에게 · 테스트 · 마무리), 모호한 표현 검사, 실제 지원자로 테스트, 목록의 상태 배지 · 끌어서 순서 · 줄의 스위치 · 삭제, 다른 면접 종류에서 가져오기. **2026-11-27의 되돌림 결정을 이것으로 바꾼다.** 모양은 우리 것, 낱말은 2장 |
| 2026-12-03 | **DB 설계를 새 목업에 맞춘다**("신규목업을 기준으로 디비설계를 수정하자"). 질문 유형의 대상 조건을 DB에 글 한 칸으로 둔다(2026-12-01 "대상 조건은 개발에서 뺀다"를 바꿈). 페르소나 칸은 2026-12-02 목업을 따른다. 상세는 `docs/20261201/db-design.md` 3.18 · 3.22절 |
| 2026-12-03 | 참고 목업의 **질문 유형별 판단 결과**(지원자마다 질문 유형별 해당 · 해당 없음 · 판단 불가와 근거)를 DB 표로 함께 설계한다("1번으로"). 표 `question_type_judgment`(`db-design.md` 3.30절). 목업 화면은 아직 없다 |
| 2026-12-03 | 판단 결과에서 AI 값과 원본 값이 다른 것은 **"값 불일치"**라고 부른다(참고 목업의 "확인 필요"를 바꿈. "바꾸자"). "확인 필요"는 질문 생성 결과를 묶어 부르는 말로만 쓴다. CLAUDE.md 2장 용어표에 "판단 결과" · "값 불일치"를 더함 |
| 2026-12-03 | **시스템 관리에 "코드 관리" 탭을 더한다**("시스템관리 화면에 코드 관리 탭을 하나 추가할꺼야"). 시스템에서 공통으로 쓰는 것 가운데 하드코딩된 것을 코드로 꺼내 관리한다. **표는 둘**: 마스터와 서브("마스터 테이블 과 서브테이블이 존재해"). 2026-12-02의 "공통 코드 표를 두지 않는다"(DB 규칙 0절 10번)를 바꾼다. 21절 9, `db-design.md` 3.59 · 3.60 |
| 2026-12-03 | **코드(서브)는 번호가 아니라 그룹 코드(`group_code`)로 코드 그룹(마스터)에 잇는다**("common_code의 common_code_group_id를 group_code로 맞추는게 좋지 않을까? 사용자나 연결하기 쉽게"). 코드 그룹에 번호 칸을 두지 않는다 |
| 2026-12-03 | **코드에 추가 내용을 넣는 칸 셋을 둔다**("common_code 추가 내용을 넣을 수 있는 장소도 3개 더 추가 하자"). **코드 그룹에는 그 칸의 이름을 두지 않는다**("common_code_group는 추가 내용 없어도 된다. 서브만 만들어줘"). 화면에는 늘 "추가 내용 1 · 2 · 3"으로 보인다 |
| 2026-12-03 | 코드 관리의 규칙 여섯을 권장안대로 정한다(설계와 예시 화면을 보고 "넣어줘"): ① 그룹은 추가 가능 · 고정 두 가지 ② 고정 그룹은 DB의 허용 값 제약을 그대로 두고 코드 표는 이름 · 순서 · 색만 맡는다 ③ 코드 그룹은 화면에서 더하지 않는다 ④ 코드를 더할 때 이름만 적고 코드 값은 서버가 붙인다 ⑤ 코드는 지우지 않고 사용을 끈다 ⑥ 배지 색은 화면에서 보기만 한다. 낱말은 **"코드 그룹"**(마스터) · **"코드"**(서브) · **"추가 내용"**. CLAUDE.md 2장 용어표에 넣었다 |
| 2026-12-03 | **관리자가 코드 그룹을 더하고, 어느 그룹에나 코드를 더할 수 있게 한다**("관리자가 코드 관리를 할려고 해당 페이지를 만들었는데 이건 아닌거 같다 / 그룹을 추가할 수 있게하고 / 그룹별 코드도 추가 할 수 있게 하자"). 바로 위 줄의 ① "추가 가능 · 고정" 구분과 ③ "코드 그룹은 화면에서 더하지 않는다"를 바꿨다. 그룹 탭(전체 · 추가 가능 · 고정)과 배지, 오류 코드 `CODE_GROUP_FIXED`, DB 칸 `is_code_addable` 을 없앴고, 사용 끄기도 어느 그룹에서나 한다. ④ ⑤ ⑥은 그대로다 |
| 2026-12-03 | **코드 값도 관리자가 직접 적는다. "그룹 추가"는 제목 줄에 그대로 두고 "코드 추가"는 그룹 이름이 보이는 상자에 둔다**("코드 추가 버튼이랑 그룹추가 버튼이 같이 있으니깐 이상해 그룹 추가 버튼은 현위치 / 코드 추가 버튼은 그룹명 표시된 박스에 추가하자 / 그리고 코드도 직접 입력할 수 있도록"). 권장안 ④ "코드를 더할 때 이름만 적고 코드 값은 서버가 붙인다"를 바꿨다. 그룹 코드를 관리자가 적는 것도 그대로 간다 |
| 2026-12-03 | **코드 표의 "화면 모양" 열을 뺀다**("코드 표시하는 부분에 화면 모양 항목은 오버다 / 삭제해"). 권장안 ⑥ "배지 색은 화면에서 보기만 한다"가 "코드 관리 화면에는 배지 색이 보이지 않는다"로 바뀌었다. 배지 색 값(`tone`, DB `badge_tone`)은 다른 화면이 배지를 그릴 때 쓰므로 그대로 둔다 |
| 2026-12-03 | **신입 지원자 목록의 검색 줄을 바꾼다**("우선 검색창을 변경할꺼야 / 유형 셀렉트 박스 - 지원부문 셀렉트 박스 - 지원자명 텍스트 입력 그리고 확인 필요만"). 유형은 탭에서 셀렉트 박스로, 지원부문 거르기를 새로 넣고, 순서는 유형 → 지원부문 → 지원자명 → 확인 필요만. 18절 2 |
| 2026-12-03 | **신입 지원자 목록에 "신규 채용" 단추를 둔다**("지원자 정보들이 들어 있을때 신규 채용 버튼 생성 / 클릭시 안내 팝업 표시 후 확인 버튼을 누르면 현재 화면에서 보이는 지원자 정보를 모두 삭제 / 실제 지워지는건 아니고 지원자 테이블에 삭제 유무 및 삭제일 컬럼을 추가하고 삭제시 삭제유무는 Y로 삭제일은 YYYYmmDd 식으로 저장 / 지원자 목록은 삭제 유무가 N인거만"). 안내 창의 글과 모양은 맡김("니가 좀더 그럴싸하게 만들어줘"). DB 설계도 함께 고친다("수정사항에 맞춰 디비설계도 함께 변경해줘"). 18절 2, `db-design.md` 3.4 · 3.5 |
| 2026-12-03 | **지원자 파일을 올릴 때 올릴 범위를 고르지 않는다**("지원자 파일 올리기 할때 올릴 범위 선택은 필요 없어 / 올리는 파일에 유형값 키가 존재하기 때문에 그거에 맞춰 올리면 됨"). 서버가 파일의 유형 값을 읽어 파일에 든 유형의 줄만 바꾼다. 18절 2, `db-design.md` 3.3 · 3.4 |
| 2026-12-03 | **신규 채용을 하면 면접 일정도 모두 지운다**("신규 채용을 하면 면접 위원 조 정보도 다 삭제할꺼야"). 조 · 조의 지원자 · 조의 면접위원. 18절 2, `db-design.md` 3.4 · 3.32 ~ 3.34 |
| 2026-12-03 | **신규 채용으로 지우는 면접 일정도 실제로 지우지 않고 삭제 표시로 남긴다**("표시일로 남기자". "실제로 지울지, 지원자처럼 표시로 남길지"를 물은 데 대한 답). 일정 표 셋(평가위원조 · 지원자 일정 · 면접위원 일정)에 삭제 유무 · 삭제일을 둔다. 화면은 그대로다(일정이 빈다). 18절 2, `db-design.md` 3.4 · 3.32 ~ 3.34 |
| 2026-12-03 | **면접 일정 파일 올리기에서도 올릴 범위를 고르지 않는다**("신입의 면접일정 파일 올리기 화면에서도 올릴 범위를 삭제해줘"). 일정 파일에는 유형 칸이 없어 서버가 접수번호로 지원자 목록에서 유형을 읽고, 파일에 든 유형의 줄만 바꾼다. 18절 4, `db-design.md` 3.31 · 3.33 |
| 2026-12-03 | **지원자 팝업에서 고른 질문만 다시 만든다**("전체 다시 만들기는 유지하고 각각의 질문(꼬리질문포함)에 체크박스를 넣고 선택한 질문들만 재 생성할 수 있는 기능을 만들자"). 설계안 · 예시 화면 · DB 변경안을 보인 뒤 "이 설계서대로 수정해줘". 신입 · 경력 공통. 18절 9, `db-design.md` 3.26의 6번 · 3.28 · 3.29 |
| 2026-12-03 | **신입 면접 일정 파일을 면접 종류마다 따로, 최대 4개로 올린다**("파일을 올리는 건 최대 4개까지 … 인성 지원자 일정 인성 면접위원 직무 지원자 일정 직무 면접위원 4개로 구분", 시안을 보고 "1번으로 수정하자"). 면접 종류는 **인성 면접 · 직무 면접 둘로 고정**한다. **같은 조 이름이라도 인성 · 직무로 구분된다**("같은 조 이름의 구분값이 인성 직무로 구분하여 올라와"), 그 구분값은 **파일 안의 열이 아니라 파일을 넣은 칸이 정한다**("1번이 맞아"). 표시는 면접 종류(줄) × 파일(열)의 네 칸 판으로 한다(권장안). |
| 2026-12-03 | **한 면접위원이 여러 조에 들어가도 된다**(현업 요청 "면접관은 조에 중복으로 들어가도 상관이 없다"). 그래서 **겹친 면접위원의 경고를 모두 없앤다**("경고 모두 없애자"): 확인 배지 "겹친 면접위원 n명", 카드의 주황 이름과 안내, 현황판 "확인할 것"의 까닭, 조 고치기의 "같은 날 … 조에도 들어 있습니다". 한 조 안에 같은 사람이 두 번 드는 것은 지금처럼 막는다. |
| 2026-12-03 | **신입 면접 일정의 "현재 · 이전 · 방 배치 · 이전 · 달력" 고르기를 지우고, 보기에 "달력"을 현황판 옆에 더한다**("현재 이전방배치 이전달력 탭은 삭제 할꺼고 현황판 옆에 달력 탭을 만들고 달력내용을 넣어줘"). 비교용 이전 화면 둘은 지우고, 이전 달력의 모양을 지금 일정(고른 면접 종류의 조)으로 다시 쓴다. |
| 2026-12-03 | **신입 면접 일정의 면접 종류 고르기를 "전체 · 인성 면접 · 직무 면접"으로 나눈다**("면접 종류도 전체, 인성, 직무로 나눠서 전체로 볼 수 있게도 하자"). 전체는 두 면접 종류의 조를 함께 보고, 목록 · 카드 · 현황판 · 달력 · 조가 없는 지원자 · 엑셀 내려받기가 모두 두 면접 종류의 것이 된다. 조는 여전히 면접 종류마다 따로다. |
| 2026-12-03 | **면접위원 > 신입 화면을 면접일 단위로 바꾼다**("내 면접일 부분은 해당 날짜에 속한 조가 모두 보이도록", "위에 박스에서는 조를 선택할 수 있게", "지원자 순번대로의 경우 각각의 조마다 항목이 나오고 선택된 조가 펼쳐지도록", "지원자를 검색하면 바로 찾을 수 있게"). 한 면접위원이 같은 날 여러 조에 들 수 있어서다. 그림 시안으로 확인받고 만들었다. 앞서 낸 두 안(그날의 조를 카드로 나란히 · 하루를 한 번에 이어 보기)은 사용자가 폐기했다. |
| 2026-12-03 | **신입은 채용 시즌(채용 마스터) 아래에 지원자 · 면접위원을 매칭한다**("삭제 관리를 위해 채용 마스터를 만들고 하위에 지원자 면접위원을 매칭하는 방식", "신입을 누르면 시즌별 채용을 보여주는 목록이 존재하고 목록을 누르면 우리가 원래 사용하는 화면으로 이동"). 권장안 다섯 가지를 그대로 정했다("권장안으로 개발해줘 디비 설계도 함께 수정하고"): 진행 중인 시즌을 여러 개 둔다 / 마감한 시즌은 보기만 하고 다시 열 수 있다 / 경력은 바꾸지 않는다 / 지우기는 삭제 표시로 남기고 그 아래도 함께 안 보이게 된다 / 면접위원은 진행 중인 시즌의 조만 보고 권한도 시즌마다 계산한다. 18절 11, `db-design.md` |
| 2026-12-03 | **"신규 채용"은 주석 처리한다**("지난번에 만든 신규채용이라는 기능은 주석 처리해줘(나중에 필요하면 삭제할께)"). 단추 · 안내 창 · 가짜 서버의 경로 · API 함수를 지우지 않고 주석으로 남겼다. DB 설계에서는 신규 채용의 삭제 유무 · 삭제일 칸을 빼고 채용 시즌으로 바꿨다. 18절 2 · 11 |
| 2026-12-03 | **채용 시즌은 마지막 면접일 다음 날 자동으로 마감하고, 마감 후 30일이 지나면 목록에서 빼낸다**("마지막 면접일 기준 다음날 마감으로 상태값이 변하고 마감 후 30일이 지나면 목록에서 보이지 않도록 설계를 해줘"). 18절 11, `db-design.md` |
| 2026-12-03 | **경력 면접 후 화면에서 메일 칸을 뺀다**("메일 관련 화면은 삭제하자"). 22절 6 |
| 2026-12-03 | **경력 면접 후에 평가를 입력한다. 4차 미팅의 "평가 기능 제외"를 바꾼다**("다음 회의에서 평가를 입력하고 싶다고 말을 바꿨고 글로벌채용평가 항목이랑 동일하게 입력하게 해달라고 하였어"). 화면을 반으로 나눠 왼쪽은 면접 분석 리포트 · 대화 기록 탭, 오른쪽은 항목별 결과를 글로 적는 평가. 22절 6 |
| 2026-12-03 | **평가 항목은 에이전트의 리포트 항목이다**("리포트 항목에 평가항목을 넣으면 될꺼야"). 관리자가 리포트 항목을 글로벌인재포털의 평가 항목과 같게 적는다. 15절 8, 22절 6 |
| 2026-12-03 | **대화 기록의 말한 사람은 면접위원 · 지원자로만 적는다**("우리 화자 분리 안된다 그냥 면접관으로 기록하자", "stt로 전달 받은 데이터를 최대한 llm으로 면접위원과 지원자로 분류할꺼야"). 면접위원 이름은 쓰지 않는다. 22절 6 |
| 2026-12-03 | **"글로벌인재포털 바로가기"는 새 창으로 연다. 주소는 나중에 받는다**("나중에 링크 넣어줄테니 그냥 새창만 띄워"). 22절 6 |
| 2026-12-03 | **"글로벌채용"을 "글로벌인재포털"로 부른다**("글로벌채용을 글로벌인재포털로 바꾸자"). 화면 글은 "글로벌인재포털 바로가기", "글로벌인재포털의 평가 항목". 22절 6 |
| 2026-12-03 | **경력 지원자 목록의 유형도 셀렉트 박스로 바꾼다**("경력 채용 부분에서 유형도 셀렉트 방식으로 바꾸자"). 탭이던 유형을 셀렉트 박스로 바꿨다. 고를 수 있는 값과 서버가 거르는 방식(`applicantType`)은 그대로다. 19절 2 |
| 2026-12-03 | **에이전트 질문 준비의 기본 페르소나를 뺀다**("기본페르소나 지정 부분을 삭제해주고"). 질문 생성 설정은 최대 질문 수 · 예상 꼬리 질문 수 둘만 남는다. 2026-11-27에 넣은 것을 바꿨다. 15 · 20 · 22절 |
| 2026-12-03 | **질문 유형의 순서와 사용 여부는 저장 단추로 저장한다**("순번이나 내용이 변경되었을때 자동 저장이 아닌 저장 버튼을 통해 저장하도록 바꾸자"). ▲▼ · 끌기 · 사용 스위치는 화면에서만 바뀌고 "저장"을 눌러야 저장된다. 15절 5 |
| 2026-12-03 | **질문 준비의 저장 단추를 하나로 모은다**("질문 준비의 전체에 대한 저장을 관리하는 버튼으로 수정하자"). 질문 유형의 순서 · 사용 여부, 질문 생성 설정, 공통 금지 질문을 제목 줄의 "저장" 하나로 함께 저장한다. 구역마다 있던 저장 단추는 없앴다. 15절 5 |
| 2026-12-03 | **면접위원 신입 화면은 조 탭에서 고른 조만 보인다**("면접위원 신입화면이 불편하다는 말이 있어서 수정해야해 / 탭을 선택하면 선택한 조만 보이도록", "우리 양식에 맞춰 더 깔끔하게"). 조별로 접고 펼치던 목록과 위 박스의 조 고르기를 없애고, 관리자 목록과 같은 카드 · 표 모양으로 바꿨다. 22절 2 |
| 2026-12-03 | **면접위원 신입 화면의 지원자 찾기를 뺀다**("지원자 검색기능도빼"). 조 탭으로 고른 조의 지원자만 본다. 22절 2 |
| 2026-12-03 | **신입 조 화면을 준비와 면접으로 나눈다**("신입 조 상세 화면의 경우 준비 화면과 면접 화면의 분리가 있었으면 좋겠다는 이야기", 제안을 보고 "목업을 고치자"). 조 준비(사전 리포트 · 질문 읽기, 질문 다시 만들기)와 조 면접(물었음 표시, 질문 창)으로. 22절 3 |
| 2026-12-03 | **조 준비와 조 면접의 화면 구성을 같게 한다**("사전준비랑 면접방이랑 화면 구성은 동일하게 해줘"). 다른 것은 제목 줄의 단추와 질문 칸(조 준비: 다시 만들기 · 읽기만 / 조 면접: 물었음 표시 · 질문 창)뿐이다. 22절 3 |
| 2026-12-03 | **조 준비 · 조 면접은 기존 조 면접 화면의 모양을 유지한다**("기존이랑 디자인이 달라졌어 / 기존 디자인은 유지해야지"). 나눌 때 바꾼 왼쪽 메뉴 없는 위쪽 줄을 되돌려, 왼쪽 메뉴 · 맨 위 "← …" · 제목 줄(면접 종류 배지 · "(조) 조 준비/면접" · 면접일 · 면접위원, 오른쪽 단추)로 둔다. 22절 3 |
| 2026-12-03 | **조 준비에서 질문을 골라 그것만 다시 만든다**("사전 준비화면에서 채용 질문 생성 화면처럼 각각의 질문을 선택해서 질문을 재 생성하게 하자"). 관리자의 지원자 팝업과 같이 질문 · 예상 꼬리 질문마다 체크 칸과 "고른 질문 다시 만들기", 기존 단추는 "전체 다시 만들기". 22절 3 |
| 2026-12-03 | **조 준비의 고른 질문 다시 만들기는 페르소나 없이, 전체 다시 만들기는 "페르소나 적용하기"로 질문을 만든다**("고른 질문 다시 만들기는 페르소나 없이 다시 만들게 해주는데 다시 만든건 면접위원별로 따로 봐야하는거야 그리고 전체 다시 만들기는 페르소나 적용하기로 질문을 생성하는것으로 하자"). 다시 만든 질문은 면접위원마다 따로(2026-11-27 결정 그대로). 22절 3 |
| 2026-12-03 | **디자인 점검(skill `frontend-dsinterview-ui`)에서 찾은 12가지를 모두 고친다**("전부 고쳐"): 면접위원 신입의 "조 준비" 단추, 조 준비 · 조 면접의 단계 표시, 에이전트 머리(경로 빼기 · 바로 저장 안내 · 탭 하나면 탭 줄 숨김), 확인할 점과 면접 방 경고를 왼쪽 세로선으로, 빈 화면의 주 단추 하나, 면접위원 신입 첫 화면의 반복 줄이기, 신입 면접 일정의 밑줄 탭, 경력 지원자 표 칸 폭, 페르소나 줄 정렬, 장식 화살표 빼기. 2 · 15 · 18 · 19 · 20 · 22절 |
| 2026-12-03 | **"페르소나 적용하기" 팝업에서 다시 만드는 이유 · 직접 쓰기를 뺀다**("페르소나 적용하지 해당 부분 삭제하자", 화면 캡처로 지목). 페르소나만 고른다. 경력 사전 리포트의 "질문 다시 만들기"는 그대로. 22절 3 |
| 2026-12-03 | **조 준비의 고른 질문 다시 만들기는 지금 적용한 페르소나로 만든다**("페르소나가 적용되어 있음 페르소나가 적용된 채로 질문이 만들어지기 때문에.. 이런 문구는 바꾸는게 좋겠어"). 적용하지 않았으면 페르소나 없이. 묻는 줄 · 알림에 페르소나 이름을 적는다. 같은 날의 "고른 질문은 페르소나 없이"를 바꾼다. 22절 3 |
| 2026-12-03 | **조 준비 · 조 면접의 단계 표시("1 조 준비 › 2 조 면접")를 뺀다**("이거는 없애는게 좋게", 화면 캡처로 지목). 같은 날 디자인 점검으로 넣은 것을 되돌린다. 두 화면 사이는 제목 줄의 "조 면접 입장" · "← 조 준비"로 오간다. 22절 |
| 2026-12-03 | **조 면접의 "조 면접 마치기"는 신입 면접 목록으로 간다**("조 면접 마치기 하면 목록으로 가게"). 맨 위 "← 조 준비"는 그대로 조 준비로 간다. 22절 3 |
| 2026-12-03 | **면접위원 신입 첫 화면에는 "조 준비"만 둔다**("여기도 조 준비만 내버려두자"). "조 면접 입장"을 빼고, 조 면접은 조 준비의 "조 면접 입장"으로만 들어간다. 22절 2 · 3 |
| 2026-12-03 | **조 면접의 물었음 표시를 누르는 곳과 표시된 상태가 바로 보이게 한다**("내가 질문했다를 체크하는 것과 체크가 되었다는 것을 직관적으로 보이도록 수정하자"). 줄마다 "물었음 표시" 단추, 물은 줄은 초록 바탕 · 초록 단추 "물었음". 22절 3 |
| 2026-12-03 | **물었음 표시는 우리 모양으로만**("우리 디자인 구성에 비해 과한데"). 초록 줄 바탕 · 채운 단추 · 줄마다 늘 보이는 "물었음 표시" 단추를 빼고, 초록 체크 번호와 상태 배지 "물었음", 마우스를 올렸을 때의 흐린 안내만 둔다. 22절 3 |
| 2026-12-03 | **조 면접의 물었음은 질문 앞 체크박스로 한다**("질문앞에 체크박스 식으로 넣을까?" → 권장안 "네, 배지 · 흐린 안내는 빼고" → "수정해줘"). 조 준비와 같은 체크박스 → 번호 → 질문 순서. 22절 3 |
| 2026-12-03 | **질문 창 고르기 단추 앞의 글자 "질문 창 시안"만 뺀다**("질문 창 시안은 삭제해줘" → "질문창 시안이라는 글자만 지우라는 거였어. 뒤의 버튼 및 기능은 남겨두고"). "항상 위 창" / "일반 창" 단추와 기능은 그대로. 같은 부품이라 신입 조 면접과 경력 면접 방 모두. 처음에 단추와 기능까지 지웠다가 되돌렸다. 22 · 23절 |
| 2026-12-03 | **조 준비에도 질문 창 고르기(항상 위 창 / 일반 창)를 두고, "조 면접 입장"을 누르면 고른 방식으로 질문 창을 띄운다**("여기에도 동일한 기능을 넣어주고 조면접 입장을 누르면 체크한 방식으로 팝업을 띄여줘"). 22절 3 |
| 2026-12-03 | **경력 면접 전(사전 리포트)도 신입 조 준비와 같은 질문 다시 만들기로 한다**("경력도 신입과 동일하게 질문 재생성하기 기능을 만들자"): "질문 다시 만들기" → "페르소나 적용하기"(페르소나만, 이유 · 직접 쓰기 없음), 고른 질문 · 꼬리 질문만 지금 적용한 페르소나로 다시 만들기. 면접 방에도 그 질문이 나온다. 22절 5 |
| 2026-12-03 | **경력 면접 방의 질문 줄을 신입 조 면접과 같은 모양으로 한다**("여기도 디자인 맞출까?" → "바꿔줘"): 체크박스 → 번호 → 질문(굵게), 질문 유형 배지 · 우선순위 · 참고한 지원자 정보, 물은 질문도 흐리게 하지 않음. 물었음 체크 색은 두 화면 모두 초록. 지금 질문 표시 · 추천 가지 · 남은 것만 · 꼬리 질문 지금 만들기 · 말로 물으면 저절로 체크는 그대로. 22절 3 · 10 |
| 2026-12-04 | **DB 대조 점검의 목업 수정 목록 "상" 다섯 가지를 목업에 넣는다**(DB 설계 세션이 보낸 docs/20261201/handoff-mockup-from-db-20261204.md, 사용자 "응 권장안대로 상부터 시작해줘"): ① 만료되거나 거둔 권한은 줄을 지운다("회수됨" · "맡은 면접 없음" 없앰, 권한이 없으면 로그인 403 `GRANT_NONE` 하나) ② "면접위원으로 바꾸기" = 관리자 줄을 지운다 ③ 관리자 권한을 부서에도 준다(목록에 부서 한 줄, 빼기 = 부서 줄 지우기, `LAST_ADMIN` 에 부서로 받은 사람도 셈) ④ 대상 조건 항목과 견본에서 블라인드 칸(국적 · 병역 · 학교지역)을 뺀다 ⑤ 경력 면접 후 평가를 리포트 항목 id 로 잇는다. 같은 자리에서 남은 물음 둘도 권장안대로 정했다: 글 길이는 화면 길이를 따르고 DB 길이는 그대로, 꼬리 질문 추천 스위치의 새 이름은 "페르소나 지침 반영"(둘 다 목업에는 아직 넣지 않았다). 21절 2 · 15절 10 · 16 · 17 · 22절 6 |
| 2026-12-04 | **DB 대조 점검의 목업 수정 목록 "중" 다섯 가지를 목업에 넣는다**(사용자 "진행해"): ① "페르소나 적용하기"에서 다시 만드는 이유 · 직접 쓰기를 코드 · 서버 · 코드 그룹(`REGEN_REASON`)에서도 뺀다(DB 에서 질문 묶음의 이유 · 메모 칸이 빠졌다) ② 질문은 정한 수를 채운다 — 모자라면 우선순위가 높은 유형부터 더 만들고, 질문 유형이 없으면 지원자 정보만 보고 만들고, 그래도 적으면 개수 부족 ③ 신입 일정 파일을 다시 올려도 면접일이 지난 조는 그대로 둔다(남긴 조 수를 올린 기록에) ④ 꼬리 질문을 채택할 때 채택 방식(눌러서 · 말로)을 보낸다 ⑤ 면접위원이 쓴 페르소나는 지울 수 없고(끄기만), 꺼도 이미 만든 질문은 그대로 둔다. 15 · 18 · 20 · 21 · 22절 |
| 2026-12-04 | **DB 대조 점검의 목업 수정 목록 "하"를 권장안대로 넣는다**(사용자 "권장안대로"): ① 면접위원이 질문을 글로 직접 더하는 길(`POST /interviews/:id/questions`)을 뺀다 ② 대상 조건의 지원자 정보 · 항목 목록은 서버가 준다 ③ 글 길이를 서버에서도 검사한다(화면 길이를 따르고 DB 는 그대로. 화면에 제한이 없던 칸은 DB 칸 길이) ④ 신입 · 경력 권한은 받은 곳마다 따로 둔다 ⑤ 꼬리 질문 추천 스위치 이름 "페르소나 지침 반영" ⑥ 면접 종류를 "쓰는 중"으로 보는 기준은 질문 묶음 · 면접 일정이 있는가. **값 · 키 모양을 DB에 맞추는 것(C-10)은 목업을 고치지 않고 9절에 차이로만 적는다**. 9 · 15 · 20 · 21 · 22절 |
| 2026-12-04 | **이름 배지의 색을 코드로 관리하고 관리자가 고른다**(사용자 지시 "배지색을 코드값으로 관리하고 선택하는 화면을 만들자". DB 설계 세션이 설계하고 목업 세션에 넘김): 코드 그룹 "배지 색"(`BADGE_COLOR`, 열 가지), 페르소나 추가 · 수정 팝업에 "배지 색"(필수), 새로 만들 때는 다음 차례 색을 미리 고른다, 사용을 끈 색은 새로 고를 수 없고 지금 색 그대로면 꺼져 있어도 저장된다(DB 설계 세션의 바로잡기). 빨강 · 주황 · 분홍은 넣지 않는다. 20 · 21절 |
| 2026-12-05 | **DB 설계와 대조한 목업 수정 1 ~ 4**(사용자 결정. DB 설계 세션이 넘김): ① 신입 채용 시즌의 처음 상태는 준비 중(지원자 파일을 처음 올리면 진행 중), 다시 열기는 없앤다, 마감한 사람 칸 없이 수정아이디로 보인다 ② 신입 일정의 부문 · 직군 · 전공계열은 저장하지 않고 기본사항과 이어 읽는다. 면접위원 일정은 사번 · 녹스아이디만 저장하고 평가위원번호 · 구분 · 회사명 등은 내려받는 엑셀에서도 뺀다. 조 안의 면접위원은 사번 순(경력도) ③ 처음 질문으로 돌아가면 그 면접위원 묶음의 물었음 표시를 지우고, 새 묶음은 그대로 옮겨 적은 질문의 표시만 옮긴다 ④ 신입 조면접의 물었음 표시는 서버(DB)에 둔다 ⑤ 경력 면접일이 지난 지원자의 잠금은 그대로. 18 · 22절 |
| 2026-12-05 | DB 설계 세션의 목록 6 ~ 17을 목업에 넣는다(사용자 "이어서 진행"): 신입 올린 기록 표시 빼기 · 조마다 수정일 검사, 경력 새 지원자만 받기(NEW · EXISTS) · 유형을 학력 · 근무경력으로 서버가 정하기(유형 없음 NULL) · 글자 ID(EIV · ERM · EQI) · 최종 면접 30일 뒤 숨기기, 다시 추출 뒤 사전 리포트 · 기본 질문을 저절로 다시 만들기(덮어쓰기), 첨부파일 상태에 받기 전 · 받기 실패, 경력 탭 이름 "AI 리포트", 코드 관리를 설계의 28개 그룹으로 · 코드 30자, 권한을 받은 곳 값, 질문 은행 분야를 코드에서 고르기, 면접 방 시작 · 끝낸 사람 사번 · 메모 길이 제한 없앰. 각 결정의 근거는 db-review 브랜치 `docs/20261204/` 의 설계 문서(사용자 결정) |
| 2026-12-06 | **화면이 코드 표에서 이름 · 순서 · 배지 색을 읽는다**(DB 설계 세션이 넘긴 사용자 결정 "권장대로 하자", `codes.md` 0.1절 규칙 6 ~ 9): 코드 값은 프로그램에 고정하고, 배지 · 목록 칸 · 고르는 칸 · 탭의 짧은 이름 · 순서 · 배지 색은 코드 표에서 읽는다. 값 하나를 길게 풀어 쓰는 안내 글은 화면 글자로 둔다. 로그인한 뒤 한 번 받고 코드 관리에서 저장하면 다시 받는다. 읽지 못하면 화면에 적어 둔 이름 · 색, 그것도 없으면 코드 값. 사용을 끈 코드는 고르는 칸 · 탭에서만 빠진다. "프로그램이 봄" 그룹을 고르면 안내 한 줄을 보인다 |
| 2026-12-06 | **상태 배지 색을 코드로 관리한다**(같은 경로, 사용자 "권장쪽으로 수정하자", `codes.md` 2.29): 새 그룹 `STATUS_COLOR`(파랑 · 초록 · 주황 · 빨강 · 분홍(깜빡임) · 흐린 회색. 추가 내용 1 · 2 = RGB, 3 = 화면 클래스). 코드의 배지 색 칸에 이 그룹의 코드를 적고, 없으면 점 없음. 코드 추가 · 고치기 팝업에서 고른다. 페르소나 이름 배지 색(`BADGE_COLOR`)은 따로 둔다 |
| 2026-12-06 | **코드 그룹 둘을 더한다**(같은 경로, 사용자 "두 그룹 권장대로 하자", `codes.md` 2.30 · 2.31): 꼬리 질문 추천 출처 `FOLLOW_UP_ORIGIN`(면접 방 질문 목록의 배지), 말한 사람을 알아낸 방법 `SPEAKER_METHOD`(받아 적은 말의 설명 글). 견본은 31그룹 · 120코드 |
| 2026-12-09 | **관리자가 관리자 화면과 면접위원 화면을 오가는 전환 버튼을 둔다**(사용자 "채용담당자의 경우 면접관 화면과 채용자 화면을 자유롭게 이동할 수 있게 버튼 또는 토글 형식의 전환 버튼이 있게 수정"). 모양은 시안 셋(두 칸 버튼 · 스위치 · 버튼 하나) 가운데 **두 칸 버튼**, 자리는 처음 말한 "DSInterview 옆" 대신 시안을 다시 보고 **이름 오른쪽**으로 정했다("A-2로 가자"). 3절 |
| 2026-12-09 | **면접위원 화면에서는 관리자도 자기가 면접위원으로 들어가는 면접만 본다**(사용자 "자기가 면접위원으로 들어가는 면접관만 보이도록 하자"). 모든 면접을 열어 보는 것은 하지 않는다. 3 · 22절 |
| 2026-12-09 | **페르소나를 질문 묶음이 아니라 질문마다 적용한다**(사용자 "현재 구조는 페르소나를 질문 묶음에 적용하도록 설계되었는데, 질문별로 페르소나를 적용 시킬 수 있게 수정할꺼야 / 페르소나 적용하기 버튼은 삭제하고 / 질문 개별 선택 후 다시 만들기 버튼을 하면 페르소나 선택 팝업이 뜨고 선택 후 질문을 재 생성할꺼야 / 그리고 질문별로 적용된 페르소나를 표시해 주도록"). 신입 조 준비와 경력 사전 리포트에 같이 넣는다. 2026-12-03의 "전체는 페르소나 적용하기로, 고른 질문은 지금 적용한 페르소나로"를 대신한다 | 22절 3 · 5 |
| 2026-12-09 | **페르소나 선택 팝업의 첫 칸에 "페르소나 없이"를 둔다**(초안에 임의로 넣은 것을 사용자가 확인 "페르소나 없이는 잘 넣었어"). 말투를 바꾸지 않고 고른 질문만 새로 만든다 | 22절 3 |
| 2026-12-09 | **질문의 페르소나 배지는 질문 유형 배지 앞에 둔다**(처음 초안의 "질문 유형 · 참고한 지원자 정보 뒤"를 사용자가 "질문별 페르소나 라벨 위치가 맘에 들지 않는다"고 해 시안 셋 — ① 줄 오른쪽 끝 ② 문장 위 ③ 질문 유형 앞 — 을 보였고 "3번이 제일 괜찮은거 같아"). 꼬리 질문의 배지는 "예상 꼬리 n" 글자 뒤 | 22절 3 |
| 2026-12-09 | **DB 설계를 질문마다 페르소나에 맞춘다**(사용자 "디비설계 세션에서 변경된 내용에 맞춰 디비수정을 하자", DB 설계 세션에서 "권장안대로 수정해줘"): ① 질문 묶음의 `persona_id` 를 없애고 **질문 줄에 `persona_id`** 를 둔다(신입 · 경력 같음) ② 질문 줄에 **`generated_question_set_id`**(그 줄을 AI가 실제로 만든 묶음)를 두어, 여러 번 다시 만들어도 "내가 다시 만든 줄"과 그 페르소나가 남게 한다 ③ 면접위원 묶음은 늘 고른 질문만(`SELECTED`)이다 ④ **쓰는 페르소나를 못 지우게 하는 검사는 지금 쓰는 묶음(과 만드는 중인 묶음)의 질문 줄만 본다** — 목업과 같이 "처음 질문으로" 돌아가면 지울 수 있다(2026-12-04의 "지난 묶음 포함"을 바꿈) | 22절 3, 20절, DB 설계 `docs/20261204/` |
| 2026-12-09 | **질문과 함께 새로 나온 예상 꼬리 질문에도 페르소나를 보인다**(사용자 "주 질문 선택을 하고 질문 재생성을 하면 꼬리질문도 함께 재생성이 되잖아. 그때 페르소나를 적용해서 재생성을하면 주 질문 꼬리 질문 모두 페르소나가 적용되어야 하는거 아냐?", 시안 둘 가운데 "시안 ①로"): 꼬리 질문마다 "예상 꼬리 n" 뒤에 그 질문의 페르소나 배지를 붙이고, 꼬리 질문 문장도 그 페르소나의 말투로 만든다. 따로 다시 만든 꼬리 질문은 전처럼 그때 고른 페르소나의 배지다(질문과 다를 수 있다) | 22절 3 · 5 · 7, 2절 |
| 2026-12-09 | **관리자의 지원자 팝업에서 사전 리포트 다시 만들기와 질문 다시 만들기를 나눈다**(사용자 "사전 리포트 와 질문 다시 만들기를 나누는게 좋지 않을까?" → 시안 가운데 "1안으로 만들고. 질문 다시 만들기는 체크박스가 있으니 그 기능을 유지하면 될꺼 같아."). 사전 리포트 카드의 머리에 **"사전 리포트 다시 만들기"**를 따로 두고, 질문 쪽의 "전체 다시 만들기"는 **질문만** 다시 만든다. 체크 칸으로 고르는 "고른 질문 다시 만들기"는 그대로 둔다. (같은 날 뒤에 "전체 다시 만들기" 단추 자체를 없앴다 — 아래 줄.) **2026-11-27의 "질문을 다시 만들 때 사전 리포트도 함께 만든다"는 팝업에서 면접 종류 하나를 골라 만드는 길에는 더 쓰지 않는다**(줄의 "다시 만들기" · 한꺼번에 다시 만들기 · 다시 추출 뒤의 자동 생성 · 밤 작업은 전처럼 함께 만든다). 신입 · 경력 공통. 18절 9 |
| 2026-12-09 | **지원자 팝업의 "전체 다시 만들기"를 없앤다**(‘전체 다시 만들기 단추는 그대로 둘까요?’라는 물음에 사용자 "없애기"). 정상인 면접 종류의 질문은 체크 칸으로 골라 다시 만들고, 모두 바꾸려면 "전체 선택" 뒤 "고른 질문 다시 만들기"를 쓴다. **2026-12-03의 "전체 다시 만들기는 유지하고 …"를 바꿨다.** 질문이 없는 면접 종류의 "질문 만들기"는 그대로 두고, 개수 부족 · 대체 질문인 면접 종류에는 "질문 다시 만들기"를 남겼다(같은 날 사용자가 확인함 — 아래 줄). 신입 · 경력 공통. 18절 9 |
| 2026-12-09 | **개수 부족이거나 질문이 만들어지지 않은(대체 질문 표시) 면접 종류에는 "질문 다시 만들기"가 있어야 하고, 사전 리포트와 따로 동작한다**(사용자 "개수 부족이나. 질문이 안 만들어진 경우(대체 질문 표시)의 경우는 질문 다시 만들기 기능이 있어야해. 대시 질문 다시 만들기는 사전리포트랑 따로 동작하게."). "전체 다시 만들기"를 없애며 임의로 남겨 둔 단추를 사용자가 확인한 것이다. 이 단추는 질문만 만들고 사전 리포트는 그대로 둔다. 질문이 하나도 없을 때(실패 · 만들기 전)의 "질문 만들기"도 같은 길이다. 18절 9의 3번 |
| 2026-12-09 | **목록 줄의 "다시 만들기"와 제목 줄의 "질문 n명 다시 만들기"는 지금대로 사전 리포트와 질문을 함께 만든다**(‘목록 줄의 다시 만들기도 질문만 만들게 바꿀까요?’라는 물음에 사용자 "지금대로 두기"). 사전 리포트와 따로 동작하는 것은 지원자 팝업 안의 길뿐이다. 18절 9 |
| 2026-12-09 | **채용 시즌의 "마감" · "지우기"를 상태 배지에서 떼어 맨 윗줄 오른쪽의 단추로 옮긴다**(사용자 "마감이나 지우기 버튼이.. 누가 봐도 버튼이라기 보단 상태를 나타내는 거 같지 않아?" → 시안 셋 가운데 "시안 ②로"). 테두리 있는 작은 단추, 이름은 "시즌 마감" · "시즌 지우기". 18절 11 |
| 2026-12-09 | **경력 리포트 항목의 견본을 바꾼다**(사용자 "항목에 대한 샘플 데이터를 수정하자"). 인성 면접: 직무 및 경력에 대한 이해 · 성격/문화적 적합성/열정/소통 · 지식/경험/창의성 · 종합의견. 직무 면접: 보유 역량 및 업무 경험 및 성과 · 보유기술/자격증/외국어 · 조직적응 · 종합의견. 이름은 받은 그대로 적었다. 신입 에이전트의 견본은 바꾸지 않는다(사용자 "경력만 두기"). 15절 8, 22절 6 |
| 2026-12-14 | **신입 채용 시즌을 등록할 때 유형을 하나 고르고, 그 시즌 지원자 모두의 유형으로 쓴다**(참고 목업 v4를 보고 "채용 시즌 등록 팝업에 유형을 등록 할 수 있게 수정하자 / 신입 유형을 가져와서 쓰면 될꺼야" → "중복선택이 불가하게 만들어야해" → 담당자 확인 "올리는 파일이 다른 유형의 파일인지 확인할 수가 없어" → 권장안 "1번으로 진행해줘"). 모양은 상반기 · 하반기와 같은 묶음 단추(시안 Ⓐ). 따라서 바꾼 것: 이름에 유형을 넣어 채움 · 파일은 거르거나 거절하지 않고 올리기 창 맨 위에 시즌의 유형을 알림 · 다시 올리면 그 정보(일정은 그 칸) 전체가 바뀜(2026-12-03의 "파일에 든 유형의 줄만 바꾸기"를 없앰) · 견본 시즌마다 유형 하나 · 목록과 시즌 머리에 시즌의 유형 · 지원자 목록의 유형 고르기와 유형 칸을 뺌 · 코드 그룹 "신입 유형 판정"을 지움. 같은 반기에 공채 · 인턴 · 장학생을 따로 뽑으면 시즌을 유형마다 만든다 |
| 2026-12-14 | **채용 시즌 목록의 상태 거르기를 탭에서 셀렉트 박스로 바꾼다**(사용자 "목록의 검색 상태값을 셀렉트 박스로 바꾸자"). 다른 목록과 같이 검색 칸 앞, 첫 값 "상태 전체" |
| 2026-12-14 | **신입 채용 시즌 화면의 탭을 지원자 · 질문 · 면접 일정 셋으로 나눈다**(사용자 "채용 시즌 상세 페이지를 지원자, 질문, 면접 일정 3개의 탭으로 나누는게 사용자 입장에서는 깔끔할꺼 같아" → 권장안 "1번으로 진행해줘"). 지원자 탭: 파일 올리기 · 올라온 정보 · "지원자 파일" 카드. 질문 탭: 질문 결과 · 다시 만들기 · 질문 엑셀 내려받기 · "면접 질문" 카드. 지원자 팝업은 두 탭이 같다. 질문 탭 안을 면접 종류 탭으로 다시 나누지는 않는다(목록의 질문 칸이 면접 종류를 함께 보인다) |
| 2026-12-14 | **신입 지원자 탭의 "지원자 파일" 카드를 지운다**(사용자 "지원자 파일 설명 박스는 그냥 지우자"). 파일 경고는 목록 위의 경고 줄에 남긴다 |
| 2026-12-14 | **신입 지원자 탭에 지원자 상태 세 칸을 두고 "올라온 정보"를 뺀다**(사용자 "지원자 목록은 지원자의 상태를 보여주도록 수정하자 / 올라온 정보는 삭제하고 / 리포트 생성 유무, 질문 생성 유무, 면접 일정 유무" → 시안 Ⓐ + "Y/N보다는 생성/미생성 같은 텍스트로 · 텍스트는 니가 추천해서"). 글은 권장안: 사전 리포트 있음 · 만드는 중 · 만들기 전, 질문 정상 · 확인 필요 · 만드는 중 · 만들기 전, 면접 일정 있음 · 일부 없음 · 없음 |
| 2026-12-14 | **신입 질문 탭을 면접 종류 탭(인성 면접 · 직무 면접)으로 나눈다**(사용자 "질문탭은 인성과 직무 면접이 따로 보이도록 수정하자" → 시안 Ⓐ "A시안으로 가자"). 면접 일정 탭과 같은 밑줄 탭, "전체"는 없다. 숫자 · 거르기 · 다시 만들기 · 오른쪽 카드가 고른 면접 종류의 것이다 |
| 2026-12-14 | **신입 지원자 상세를 새로 두고, 확인할 점을 질문마다 하나씩 붙인다**(사용자 "신입 지원자 상세보기 부분을 이제 수정하자 / 참고 목업을 참고해서" → 시안 Ⓑ → "확인할점은 질문유형을 근거로 만들어지면서 질문은 확인할점을 근거로 만들어지도록 할꺼야 / 보통은 확인할점 하나당 질문이 하나" → 규칙 넷(권장안) → 짝 모양 시안 ① "1번으로 진행해줘"). 지원자 탭에서 누르면 지원자 상세, 질문 탭에서 누르면 지금의 지원자 팝업 |
| 2026-12-14 | **지원자 상세의 두 칸을 칸마다 따로 내리고, 지원자 정보에서 "지원자" · "유형"을 뺀다**(사용자 "지원자 상세를 한 줄로 보이는건 어떨까??" → 한 줄 시안 · 권장 "두 칸" → "두칸으로 두는게 걱정인것중 하나가 내용 들이 너무 길어지면 화면표시가 너무 이상할까봐" → 긴 내용 시안(칸마다 따로 내리기) → "1번으로 바꾸고 / 지원자정보에서 지원자 유형 항목은 빼자"). 한 줄은 쓰지 않는다 |
| 2026-12-14 | **에이전트 관리를 참고 목업 v4처럼 고침**(사용자("참고 목업이랑 에이전트 관리 부분에서 비교해보자" → 다른 곳 일곱 가지 → "전체를 다 가져와서 수정해줘")): ① 목록 · 상세를 한 화면으로(구분 · 유형 칩 · 면접 종류 탭 · 하위 탭) ② 질문 유형을 왼쪽 목록에서 골라 오른쪽에서 바로 고침(4단계 팝업 없앰) ③ 확인하려는 것 ④ 같은 순위 묶음(위와 묶기 · 떼기, 묶음 이름) ⑤ 모자랄 때만 ⑥ 모든 질문 유형에 공통 적용(고치지 않는 규칙) ⑦ 직무 지식 목록 탭(신입 직무 면접. 같은 날 뺐다, 아래 줄). 질문 준비 탭은 질문 유형 · 생성 설정 둘로, 저장은 탭마다 아래 저장 줄 |
| 2026-12-14 | **직무 지식 목록 탭을 뺌**(사용자 지시 "직무 지식 목록 탭은 빼자"): 그 목록으로 질문을 만드는 체크 칸 · 견본 질문 유형 "직무 필수 지식 검증형" · 목록 API와 견본도 함께 뺐다(탭 없이 남기면 관리자가 볼 수 없는 목록으로 질문을 만든다) |
| 2026-12-14 | **에이전트 관리의 저장 방식을 맞춤**(사용자 지시("목업이 뭔가 안 맞는게 있는거 같아" → 안 맞는 곳 다섯 가지 가운데 "1번 부터": 저장 방식이 섞인 것)): 면접 종류 줄은 누르면 바로 저장, 탭 안은 탭마다 아래 저장 줄로만. 생성 설정은 저장을 따로, 질문 유형 지우기 · 가져오기도 저장 줄로, 면접 종류 이름 · 코드 고치기는 창으로 |

## 11. 임의로 정한 것

사용자가 정하지 않아 작업하면서 정한 것이다. 바뀔 수 있다.

- 프로젝트 폴더 이름 `frontend/`, 파일 이름 `dsinterview-mockup-v2.html`, `docs/dev-reference-v2.md`.
- 개발팀 저장소의 도구 · 버전 · 폴더 구조 · 규칙을 그대로 따른다. 테스트 도구(vitest)는 아직 넣지 않았다(테스트할 순수 함수가 생기면 넣는다).
- **채용 시즌을 API 명세의 채용(Recruitment)과 같은 것으로 봤다.** 기존 목업은 따로 된 `/recruit-seasons` 를 썼다. 새 목업은 `/recruitments` 하나를 쓰고 필요한 값(`summary` 등)을 명세에 보태자고 제안한다. 이름 칸도 `name` 이 아니라 명세의 `title`, 구분도 "신입"/"경력" 글자가 아니라 명세의 `track` 을 쓴다.
- 로그인 화면의 계정 설명과 위쪽 줄의 역할 글자 "면접관"을 "면접위원"으로 바꿨다(용어 결정을 따름).
- 면접위원 화면 표시 `meta.interviewer`(개발팀에는 `meta.admin` 만 있다). 처음에는 면접위원 화면(22절)을 관리자가 열지 못하게 보탰고, 2026-12-09부터는 관리자도 연다(화면 전환). 지금은 왼쪽 메뉴와 전환 버튼이 "면접위원 화면인가"를 아는 데 쓴다.
- 화면 파일을 지울 때(2026-11-27. 10절) 그 화면이 쓰던 API 함수 · 가짜 서버 경로 · 견본 데이터(`/recruitments`, `/interviews`)는 지우지 않고 남겼다. 명세에 있는 경로라서다(12절).
- 관리자 메뉴의 표기와 순서: 사용자가 적은 순서 그대로, "에이전트관리" · "시스템관리"는 기존 이름대로 띄어 "에이전트 관리" · "시스템 관리"로 적었다. 주소(`/new-grad` `/experienced` `/agent` `/personas` `/admin`)와 신입 · 경력의 아이콘은 임의(에이전트 관리 · 페르소나 · 시스템 관리의 아이콘은 기존 목업과 같다). `/agent` `/personas` 는 기존 목업의 주소, `/admin` 은 개발팀 "관리"의 주소를 따랐다.
- 관리자가 로그인하면 첫 메뉴 "신입"으로 간다.
- 구분 배지의 색을 신입 파랑 · 경력 초록 한 가지로 통일했다(개발팀 표와 같다). 기존 목업의 채용 시즌 목록은 신입 회색 · 경력 파랑이었다.
- 에이전트 관리의 표기(15절): Y · N 을 배지로 보여 주는 것, 질문 유형이 없을 때의 글 "질문 유형 없음". "인성면접" · "직무면접"은 기존 표기대로 띄어 "인성 면접" · "직무 면접", "사용여부"는 "사용 여부"로 적었다. (목록의 모양은 아래 "에이전트 관리 1대N")
- 에이전트 상세를 가져올 때 정한 것(15절): 제목을 "유형 · 면접 종류" + 구분 배지로, 설명 · "정보 고치기" 팝업을 뺌(이름 고치기와 경력의 면접 종류 코드는 2026-11-27 1대N 때 머리에 넣었다. 아래 "에이전트 관리 1대N"), 사용 여부를 머리의 스위치로 바로 바꿈, 사용 여부가 N일 때의 안내 글, 알림 글, 탭 이름 값(`prep` · `follow-up` · `report`), 주소 `/agent/:id`(id 는 에이전트 번호).
- 가져오지 않은 것: 추천 페르소나와 "쓰는 면접" 줄(정해지지 않았다. 12절), 꼬리 질문 추천의 "질문 하나당 실시간 꼬리 질문 수" 칸(면접을 등록하는 화면이 없다. 질문 하나에 자동으로 추천하는 횟수는 2번 고정이다. 12절), 질문 준비의 각주(지원자 한 명당 질문 수는 면접마다 정한다는 글. 질문 수는 2026-11-27부터 질문 생성 설정에서 정한다. 15절 5).
- 리포트 작성 탭을 가져올 때 정한 것(15절 8): 리포트 항목을 AI 리포트에만 쓴다고 본 것, 탭 위 설명의 글, 인성 면접의 기본 리포트 항목(신입: 협업과 소통 · 태도와 책임감 · 가치관, 경력: 협업과 소통 · 이직 동기 · 조직 적응. 기존 목업의 견본 에이전트 값에서 가져옴. 경력의 견본은 2026-12-09에 사용자가 알려 준 항목으로 바뀌었다 — 15절 8의 표)과 그 기준 글, 데이터 이름 `description`(기존 `desc`).
- 데이터 이름을 화면 용어에 맞췄다: 대상 조건 `conditions[{ source, fields, condition }]`(기존 `sources[{ table, cols, cond }]`), 결합 방식 `conditionMode`(기존 `mode`), 사용 `enabled`(기존 `on`), 페르소나의 말투 반영 `usePersonaTone`(기존 `persona`).
- 꼬리 질문 테스트가 돌려주는 글 세 개.
- 신입 화면을 만들며 정한 것(18절)
  - 탭 이름 "지원자 · 질문"(사용자 말은 "지원자/질문"), 제목 아래 설명 글, 단추 이름 "지원자 파일 올리기" · "일정 파일 올리기".
  - 신입 메뉴 바로 아래에 탭을 두었다. 채용 시즌 목록을 거치지 않는다.
  - 처음에는 올린 파일이 없는 빈 상태로 시작한다.
  - 올리기 팝업: 파일 여러 개를 한 번에 고르고 파일 이름으로 어느 정보인지 알아맞히는 방식, 알아맞히는 낱말, 한 정보에 파일 하나, 여덟 개를 다 올리지 않아도 되게 한 것, "견본 파일 넣기"(목업 전용).
  - 다시 올리면 그 정보 전체를 바꾼다고 본 것.
  - 지원자 목록의 열(지원자, 유형, 지원 직군, 전공계열, 올라온 정보)과 한 쪽 50명, 검색 · 유형을 서버가 거르게 한 것(유형은 2026-12-03부터 탭이 아니라 셀렉트 박스다. 18절 2).
  - 면접 일정의 확인 배지 넷과 그 순서, 화면에 "평가조"를 "순번"으로 적은 것.
- 경력(19절)
  - 화면 글자는 사용자가 말한 "면접자 정보"를 용어 표대로 "지원자 정보"로 적었다. 탭 이름 "면접 평가"는 사용자가 말한 그대로 두었다(내용은 AI 리포트 보기).
  - 가져오는 방식: 화면의 "지원자 정보 가져오기" 단추로 가져온다. 자동으로 주기마다 가져오는 것은 넣지 않았다. 가져오면 테이블 7개를 한 번에 통째로 바꾼다.
  - API의 상대를 고객 채용 시스템으로 보고 화면에 "채용 시스템"이라고 적은 것. 경로 `/experienced/applicant-sync` 와 응답 모양.
  - 목록의 열(지원자 / 유형 · 지원부서 / 학력 · 대표 경력 / 가져온 정보), 지원부서 거르기(권한이 아니라 보기 편하게 거르는 것. 지원자 · 질문 탭의 고르기는 2026-11-27 사용자 지시로 지웠고 면접 일정 탭에만 남아 있다), 오른쪽 카드 "가져온 지원자 정보"의 구성.
  - 지원자ID의 모양 `EX-2026-0001`, 견본 60명의 내용(이름, 유형 비율 6 : 3 : 2 : 1, 지원부서 8곳, 전공 · 직무 8가지, 회사 이름 8곳, 근무 · 연구 · 어학 · 활동 · 첨부의 줄 수), 셋에 한 명을 잦은 이직으로 둔 것.
  - 견본 지원자 450명의 내용(이름을 만드는 방식, 유형 비율 7 : 2 : 1, 지원부문, 전공, 학점, 수상, 활동, 에세이 글 등)과 면접 일정 견본에서 사용자가 정한 것(면접일 10일, 하루 9조, 지원자 450명) 밖의 것: 시간 칸(조 안에서 순번 1~3은 오전, 4번부터 오후. 처음에는 1~5조 오전 · 6~9조 오후로 조마다 두었다가 2026-11-27에 지원자마다의 값으로 고쳤다), 조마다 면접위원 3명, 면접위원 60명.
  - 면접 일정 메일함 형태의 세부: 숫자 줄의 다섯 칸, 올린 파일을 카드 맨 위 한 줄로 줄인 것(예전의 오른쪽 "일정 파일" 카드를 없앰), 날짜 띠의 "A조" 글자와 "확인 n" 배지, 조 목록을 "확인 필요 · 준비됨"으로 묶은 것, 날을 누르면 먼저 볼 조를 골라 주고 검색어를 지우는 것, 고른 조에 보여 주는 칸(지원자: 순번 · 이름 · 접수번호 · 직군 · 전공계열 · 부문 / 면접위원: 이름 · 사번 · 부서명 · 직급명 · 녹스아이디 · 구분), 고른 날과 조를 주소에 남기지 않는 것.
- 경력 지원자 DB 구조를 받고 정한 것(17절): 경력 에이전트의 팝업에 경력 목록을 보여 줌, 고를 수 없게 뺀 칸(지원자ID · 순번 · ID, 이름 · 성별, 지원부서코드 · 채용담당자코드 · 데이터기준일, 파일명 · 파일크기, 경력유형), 경력용 예시 글. (경력유형 `career_type` 이 유형이라는 것은 같은 날 사용자가 확인했다. 10절)
- 유형 칸의 이름 `applicant_type`, 위치(이름 다음), 넣는 값(유형의 고유키), 대상 조건의 항목에서는 고를 수 없게 한 것.
- 신입 질문 유형 44개의 내용 전부(이름, 설명, 질문 생성 기준, 대상 조건, 질문 예시, 대체 질문, 금지 질문, 우선순위, 에이전트별 개수 8 · 8 · 7 · 7 · 7 · 7). 대상 조건의 조건 글은 사람이 읽는 글이다(예: "환산학점 >= 4.0 (4.5 만점 기준)", "활동구분이 봉사"). 채용 담당자가 검토해 고칠 초안으로 썼다.
- 경력 질문 유형 59개의 내용 전부와 에이전트별 개수(7 · 7 · 8 · 8 · 7 · 8 · 7 · 7). 조건의 기준값(재직 24개월 미만이 2건 이상, 공백 6개월 이상, 근무경력 12개월 미만 등)도 임의다.
- 신입 지원자 DB 구조를 받고 정한 것(16절): 질문 유형 팝업의 지원자 정보 · 항목 목록을 이 구조로 바꿈, 항목의 화면 이름은 칸의 한글 이름에서 괄호 설명을 뺀 것, 입력과목의 "취득학점" · "취득학점_1"은 뜻대로 "이수학점" · "성적"으로 적음, 고를 수 없게 뺀 칸(접수번호 · 순서 · ID, 이름 · 생년월일). 지원자 화면과 견본 지원자 데이터는 아직 만들지 않았다.
- 에이전트의 값 이름: 구분 `track`, 유형 `applicantType`, 면접 종류 `interviewType`, 면접 AI 사용 여부 `liveEnabled`, 사용 여부 `enabled`. 앞의 넷은 개발팀 명세에 있는 이름을 따랐다(`liveEnabled` 는 명세에서 면접의 "실시간 기능 사용"이다).
- 유형의 값: 공채 `OPEN`, 인턴 `INTERN`, 장학생 `SCHOLARSHIP`, 신입박사 `PHD`, 기업경력 `CAREER`, 기업경력+석사 `CAREER_MASTER` 는 명세의 값에 이었고, 기업경력+박사는 새 값 `CAREER_PHD` 를 붙였다. 개발팀 화면의 이름은 다르다(인턴 전환, 박사, 일반 경력, 경력 석사).
- 견본 데이터: 사용자 8명은 개발팀 견본 그대로, 지원자 11명 · 면접 11건은 기존 목업 화면에 보이던 이름과 시각을 옮겼다(직무 일부와 접수번호는 지어냄). 지원자 · 면접 견본은 `/interviews` 의 것이라 지금 부르는 화면이 없다.
- 페르소나(20절)
  - 추천을 뺀 것(개발팀 원본의 추천 스위치와 추천 순서 카드, 기존 목업의 "추천하는 에이전트" 열과 "에이전트별 추천 페르소나" 카드). 새 목업의 에이전트에는 추천 페르소나가 없고, 한 면접에 여러 페르소나를 쓰는 안이 정해지지 않았다.
  - (2026-12-02 다시 짜면서 "어울리는 때" 줄, "페르소나마다 지키는 것" 카드, 질문 방식 · 꼬리 질문 방식 칸은 없어졌다. 카드 머리의 "사용 n / m개"는 남았다.)
  - 낱말: 단추 "페르소나 더하기" → "페르소나 추가", 팝업 제목 · 단추 "추가 / 수정 / 저장", "평가 항목" → "리포트 항목".
  - 제목 아래 설명에서 면접을 등록할 때 고르고 면접 전에 바꾼다는 문장을 뺀 것(면접 등록 화면이 없고, 면접위원은 질문을 다시 만들 때 페르소나를 고른다). 알림 글, 지우기 확인 글, 목록 아래 글.
- 시스템 관리(21절)
  - 탭을 주소의 `?tab=` 으로 나눈 것(기존 목업과 개발팀 원본은 탭마다 주소가 따로다). 신입 · 경력 화면과 같은 틀에 맞췄다. 제목 아래 설명 글.
  - 사용자와 권한: "앞으로 맡은 면접" 열과 그 경고를 뺀 것(새 목업에는 사용자와 면접을 잇는 데이터가 없다), 역할 설명 글 두 개, 역할 배지 색(관리자 파랑, 면접위원 초록. 한 표에서 둘 다 점이 있게), 목록 아래 글, 인사 정보 견본 네 명.
  - AI 모델 · 시스템 상태: "AI 참고 평가"를 뺀 것(평가 기능 제외), "면접 보고서" → "AI 리포트", "꼬리질문 제안" → "꼬리 질문 추천", 사전 리포트 작업의 설명 "이력서와 JD를 읽고" → "지원자 정보를 읽고". 위쪽 줄 상태 단추가 같은 견본을 보므로 그 팝업의 글자도 함께 "리포트"로 바뀌었다. 모델을 바꿀 때의 확인 팝업 제목 "모델 바꾸기".
  - 시스템 상태의 서비스 다섯 칸을 세 칸씩 그릴 때 남는 칸을 빈 칸으로 채운 것(공통 부품 `SystemStatusPanel`).
  - 질문 은행: 줄 목록을 표로 바꾼 것(분야 · 분류 / 에이전트 / 질문), 에이전트 탭의 이름을 "구분 · 유형 · 면접 종류"로 적은 것, 지우기 전에 확인 팝업을 띄우는 것, 추가 팝업의 처음 값(분야 SW, 에이전트는 보고 있는 탭의 에이전트 → 없으면 사용 중인 첫 직무 면접 에이전트), 추가한 뒤 검색과 탭을 푸는 것, 견본 여덟 개의 에이전트(신입 · 공채 · 직무 6, 신입 · 공채 · 인성 1, 경력 · 기업경력 · 직무 1).
- 경력의 면접 일정 · 면접 평가(19절 3 ~ 6)
  - 면접 일정의 값: 받은 경력 DB 구조(17절)에 면접 일정이 없어 `exp_interview`(면접 id, 지원자ID, 면접 종류, 면접일, 시작 · 끝 시각, 장소, 면접위원[사번, 이름, 부서, 녹스 아이디])를 제안 값으로 만든 것. 지원자 한 명의 면접을 직무 면접 + 인성 면접 두 건으로 본 것, 면접 한 건을 60분으로 둔 것, 장소 이름을 건물 · 호실("A동 301호")로 적은 것(건물 · 호실 꼴은 2026-11-27 사용자 지시, 이름은 임의).
  - 면접 일정 탭: 따로 된 가져오기 단추를 두지 않은 것, 숫자 줄의 세 칸, 면접일 탭을 도구 줄 아래 한 줄로 둔 것, 열 여섯 개, 끝난 면접을 흐리게 한 것, 상태(예정 · 진행 중 · 완료)를 면접 시간으로 정한 것, 오른쪽 카드 둘과 그 글, 줄을 눌러도 열리는 것이 없는 것.
  - 면접 일정 탭의 오늘 날짜 기본 선택(2026-11-27 사용자 지시)에서 임의로 정한 것: 오늘 면접이 없으면 "전체"로 여는 것, 오늘 탭 글자 뒤에 "오늘"을 붙인 것(요청에 없던 것), 오늘은 단말의 날짜로 정하는 것.
  - 면접위원 권한(2026-11-27 사용자 결정. 21절 2)에서 임의로 정한 것: ~~신입 · 경력을 둘 다 맡으면 둘을 합쳐 가장 늦은 면접일로 만료일을 하나만 두는 것~~(2026-12-04 DB 대조 점검 C-11로 받은 곳마다 따로 둔다. 화면에는 늦은 쪽 만료일 하나를 보인다), 일정을 다시 올리거나 가져오면 그 일정에 든 사람의 그 곳 만료일만 다시 계산하고 일정에서 빠진 사람은 앞서 받은 만료일을 그대로 두는 것, 관리자는 기한이 없는 것(면접위원에서 관리자로 바꾸면 기한이 없어지고, 관리자에서 면접위원으로 바꾸면 일정으로 다시 정한다), "곧 만료"를 만료일까지 3일 안(마지막 면접일이 오늘이거나 지남)으로 정한 것, 상태 이름(사용 중 · 곧 만료 · 회수됨 · 맡은 면접 없음), 숫자 줄 · 탭 · 권한 기간 칸의 글, 일정 화면의 한 줄 글, 머리의 만료일, 로그인을 막는 글, 회수된 견본 사용자(배성훈 E1009).
  - 사용자와 권한의 쪽 넘기기: 한 쪽 20명(다른 목록은 50건이지만 "너무 길다"는 지적이라 줄였다), 화면에서 나누는 것.
  - 신입 조 면접의 "조 면접 마치기"를 면접일이 지난 조 · 면접 진행 중에도 보이게 한 것, 질문 창에서 "조 면접 마치기"를 뺀 것(권장안), "이전 지원자"는 첫 사람에서 꺼진 채로 둔 것(마지막 → 처음처럼 돌지 않는다), 풍선말 글.
  - 2026-11-27 마지막 전체 점검에서 권장안으로 정한 것(사용자가 "권장안대로 모두"라고 함. 다르게 하려면 말한다):
    - 용어: "페르소나 없음 (기본 질문)" → "(말투를 바꾸지 않음)", "시스템 담당자에게" → "관리자에게", "이 기준으로" → "이 질문 유형으로", 에이전트 목록의 "면접 AI" → "면접 AI 사용 여부", 신입 일정의 숫자 줄 · 안내 · 오류 글의 "평가위원조" → "조"(엑셀의 열 이름을 가리키는 곳은 그대로), 조 면접의 "표시와 평가는 저장하지 않습니다" → "표시는 저장하지 않습니다".
    - 면접위원에게 개발 값을 보이지 않는 것: 면접 방 연결 상태의 모델 이름(풍선말)을 뺌, AI 리포트의 모델 이름은 관리자에게만, 맞는 면접 종류가 없을 때의 면접 종류 코드를 뺌, 위쪽 상태 단추는 면접위원에게 서비스 이름 대신 "AI 지연 / AI 멈춤".
    - 신입 조 면접: "면접 중" 배지 · "면접 종료" · 종료 알림을 빼고, 질문 창이 떠 있는 동안 "면접 진행" 자리를 "질문 창 닫기"로.
    - 지운 화면(채용 시즌 · 오늘)이 쓰던 견본 데이터와 경로는 지우지 않고 남긴 것(명세에 있는 경로다). 그 안의 옛 규칙("신입은 면접 AI를 쓰지 않는다")만 지금 규칙(에이전트가 정한다)으로 고쳤다.
    - 이 문서의 절 번호는 다시 매기지 않은 것(5 · 6 · 7절은 지운 화면의 메모로 남아 있고, 화면별 절 15~22는 변경 기록 뒤에 있다). 번호를 바꾸면 가리키는 곳이 많이 바뀌어 12절에 물음으로 남겼다.
    - 그 밖: 조에 넣을 수 있는 사람을 일정 파일 + 인사 정보로 좁힌 것, 관리자로 바꿀 때 막지 않고 경고만 하는 것, 질문 은행 견본을 경력 에이전트로 옮긴 것(신입박사 직무 2 · 기업경력 인성 1 · 기업경력 직무 5), 신입 일정의 "확인 필요"가 면접일이 지난 조를 세지 않는 것, 마이크 띠의 새 글, 시간으로 끝난 면접의 알림 글 "면접 시간이 끝나 면접이 종료됐습니다. 면접 후 화면으로 넘어갑니다."
  - 면접 평가 탭: 한 줄을 지원자가 아니라 끝난 면접 한 건으로 둔 것, 숫자 줄의 다섯 칸, 상태 셋(완료 · 진행 중 · 확인 필요)과 그 뜻(정한 횟수를 모두 실패한 작업이 있을 때만 "확인 필요". 다시 시도를 기다리는 것은 "진행 중"), 탭 넷, 열과 그 글자, 오른쪽 카드 "면접이 끝나면 자동으로 하는 일"과 그 글, 최근에 끝난 면접을 위에 둔 것.
  - 상세를 별도 화면이 아니라 넓은 팝업(1080px)으로 둔 것, 팝업의 구성(머리, 흐름 세 칸, 왼쪽 AI 리포트, 오른쪽 메일 발송)과 글자, 팝업 제목 "면접 평가".
  - 자동 작업의 규칙: 상태 다섯(대기 · 하는 중 · 다시 시도 예정 · 끝남 · 실패)과 화면 낱말("만드는 중" · "만들어짐" · "보내는 중" · "발송됨" · "다시 시도 예정"), **한 작업을 세 번까지 시도하고 실패한 뒤 10분 뒤에 다시 하는 것**, 메일은 리포트가 만들어진 뒤에 시작하는 것, 면접위원마다 메일 작업이 하나인 것, 메일을 받는 주소를 녹스 아이디로 본 것.
  - AI 리포트의 내용: 한 줄 요약, 전체 의견, 리포트 항목별 정리(잘 드러남 · 미흡 · 확인 안 됨 · 근거)만 넣은 것. 기존 목업의 주요 문답, 역량별 분석, 이력 확인, 다음 차수에서 확인할 점, 리스크는 넣지 않았다. 견본 글과 실패 이유 글("AI 응답 시간이 넘었습니다.", "받는 사람의 메일 주소를 찾을 수 없습니다.", "메일 서버가 응답하지 않았습니다.").
  - 견본: 평일 여드레(오늘 기준 3일 전 ~ 4일 뒤)에 하루 7명 · 14건씩(+ 오늘의 시연 면접 한 건), 일정이 없는 지원자 3명, 면접위원 이름 30명, 실패 · 다시 시도 견본 다섯 건과 그 시간(눈으로 볼 수 있게 수십 초로 줄임).
- 면접위원 화면(22절)
  - 사용자가 말한 화면(10절)을 면접위원이 로그인해서 쓰는 화면으로 본 것. 안쪽 화면은 하나씩 정해서 만들었다.
  - 주소(`/interviewer/new-grad`, `/interviewer/experienced`, `/interviewer/new-grad/groups/:code`)와 라우트 이름. 경력의 안쪽 세 주소는 개발팀 원본과 같게 두었다. 면접위원의 처음 화면을 "신입"으로 둔 것.
  - 신입 화면: 기존 "오늘"의 "다음 면접" 자리에 조를 두고, "오늘 일정" 자리에 그 조의 지원자를 둔 것. 오른쪽 "내 면접일"에서 조를 고르게 한 것. 숫자 셋(면접일, 맡은 조, 지원자). 처음 고르는 조(오늘이나 가장 가까운 앞날). 단추 이름 "조 면접 입장"(처음 이름 "조 면접 시작") · "질문 보기". 글자들. ("내 구분" 배지는 2026-11-27에 뺐다: 위원장 · 위원 구분은 없다)
  - 경력 화면: 숫자 셋(오늘 면접, 남은 면접, 끝난 면접), "다음 면접"을 고르는 순서(진행 중 → 가장 이른 예정), 줄 끝 글자("준비하기" · "면접 방" · "리포트 보기")와 가는 곳, 지난 면접에 AI 리포트 배지를 붙인 것, 다가오는 6건 · 지난 4건만 먼저 보이는 것(기존과 같다), 1분마다 다시 읽는 것.
  - 견본: 로그인할 수 있는 면접위원 셋을 경력 직무 면접에 넣은 것(박준호는 하루의 2 · 4 · 6번째, 이하린은 1 · 3 · 5번째, 최민재는 2 · 5 · 7번째 칸). 면접위원으로 바로 들어와도 보이도록 견본을 저절로 넣는 것.
- 면접위원 > 신입 > 조 면접(22절 3)
  - 화면 구성 전부: 위쪽 지원자 고르기를 고르는 칸(셀렉트 박스)이 아니라 이름 단추 다섯 개로 둔 것(4차 미팅은 "셀렉트 박스를 두는 방식 등을 검토"라고만 했다. 한 조가 5명 안팎이라 한 번에 보이고 한 번에 누를 수 있게 했다), "이전 지원자" · "다음 지원자"(2026-11-27부터 마지막 사람에서 누르면 첫 번째 지원자로. "조 면접 마치기"는 본문 제목 줄에만 둔다), 왼쪽 사전 리포트 + 오른쪽 질문. (처음에 넣었던 "사전 리포트 접기 / 펴기"는 2026-11-27 사용자 지시로 지웠다.)
  - ~~그 지원자의 유형에 등록된 면접 종류의 질문을 탭으로 모두 보여 주는 것~~ → 2026-12-03 사용자 결정으로 **그 조의 면접 종류의 질문만** 보여 준다(조가 면접 종류마다 따로다. 10절).
  - "물었음"을 저장하지 않고 화면에만 두는 것, 물은 질문을 흐리게 하는 것, "남은 것만", 지원자 단추에 붙는 초록 체크(그 지원자에게 물은 질문이 하나라도 있을 때).
  - 진행 시간, 내 메모를 넣지 않은 것. "조 면접 마치기"는 알림 없이 목록으로 돌아간다(저장하는 것이 없다). (면접 시작 · 종료와 질문 창은 처음에 넣지 않았다가 2026-11-27 사용자 지시로 넣었다.)
  - 사전 리포트의 구성(한 줄 요약, 핵심 셋, 확인할 점 셋까지, 이력)과 글틀, 확인할 점을 고르는 규칙(학업 특이사항, 학점 3.5 미만 · 4.3 이상, 현장 경험 없음, 책임지는 자리), 제외한 항목으로 적은 넷(생년월일, 국적, 병역, 학교지역).
  - 질문: 지원자 한 명에게 5개, 질문 유형의 질문 예시 첫 줄을 질문으로 · 다음 두 줄을 예상 꼬리 질문으로 쓰는 것, 예시가 없으면 대체 질문을 넣고 "대체 질문" 배지를 붙이는 것, 줄마다 보여 주는 것(질문 유형, 우선순위, 참고한 지원자 정보).
  - 보고 있는 지원자를 주소의 `?applicant=` 에 남기는 것, 내 조가 아닌 조의 주소를 열면 알림을 띄우고 목록으로 돌려보내는 것.
- 면접위원 > 경력 > 사전 리포트 · 면접 후(22절 5 · 6)
  - 사용자의 "경력 상세"를 사전 리포트(면접 전)와 면접 후(AI 리포트) 두 화면으로 만든 것. 면접 방(면접 중)은 이어서 따로 만들었다(아래 "경력 면접 방").
  - 세 화면 공통 머리와 단계 탭("1 면접 전 · 사전 리포트 · 질문", "2 면접 중 · 면접 방", "3 면접 후 · AI 리포트").
  - 경력 사전 리포트의 질문 다시 만들기(2026-11-27 "내 페르소나" 카드를 대신함. 22절 5): 신입 조 면접과 같은 팝업 · 띠 · "처음 질문으로"를 쓴 것, 단추를 "준비된 질문" 카드 머리 오른쪽에 둔 것, 다시 만들 수 있는 때를 면접이 "예정"일 때로 한 것(진행 중 · 완료면 단추가 없고 자물쇠 글), 다시 만든 질문이 면접 방에도 나오게 한 것. (단추를 카드 머리에 둔 것과 면접 방 제목 줄의 "내 페르소나 (이름)"은 2026-12-09 질문마다 페르소나로 바뀌며 없어졌다.)
  - 사전 리포트의 구성과 글틀(신입 조 면접과 같은 부품), 확인할 점을 고르는 규칙(2년에 못 미치는 회사 2곳 이상, 근무경력 없음, 재직 중, 해외 근무), 제외한 항목으로 적은 셋(성별, 국적, 병역).
  - 준비된 질문 5개, 질문을 누를 수 없게 둔 것(물었음 표시는 면접 방의 일이다), 리포트 다시 만들기 · 지원서 팝업을 넣지 않은 것(질문 다시 만들기는 2026-11-27 사용자 결정으로 넣었다).
  - 면접 후: 오른쪽에 "메일" 카드를 둔 것(내게 보내는 메일 한 통의 상태와 때), 끝나지 않은 면접에서 보이는 안내와 "사전 리포트 보기", 대화 기록 · 물은 질문 · 질문 피드백을 넣지 않은 것.
  - 리포트 본문을 관리자 팝업과 같은 부품(`AiReportView`)으로 그리게 한 것, 사전 리포트 카드를 신입 조 면접과 같은 부품(`BriefCard`)으로 그리게 한 것.
- 면접 화면 점검에서 정한 것(2026-11-27)
  - **리포트를 만들지 않는 면접**: 그 면접의 에이전트가 면접 AI 사용 여부 N이거나, 사용 여부 N이거나, 맞는 에이전트가 없으면 AI 리포트를 만들지 않고 메일도 보내지 않는 것으로 봤다(에이전트 화면의 안내 "꺼져 있으면 AI 리포트를 만들지 않습니다"와 맞춤). 화면 낱말 "만들지 않음" · "보내지 않음" · "리포트 없음", 이 면접을 숫자 줄의 "AI 리포트" · "메일 발송 완료" · "진행 중" · "확인 필요" 어디에도 세지 않는 것. (면접 AI가 N이면 리포트 작성 탭을 숨기기로 한 2026-11-27 결정과 맞다. 10절)
  - 끝난 면접의 사전 리포트에서 "면접 방 입장" 대신 "면접 후 보기"를 보여 주는 것.
  - 견본 면접위원 셋을 신입 조에 들어가는 날(지난 평일의 A1 조, 나흘 뒤의 F9 조)의 경력 면접에서 뺀 것(처음에는 다음 평일 하루였다. 2026-11-27에 신입 견본의 면접일을 옮기면서 바뀜). 근무경력이 없는 지원자의 리포트 글("이직 동기" · "조직 적응")을 따로 둔 것.
- 조 면접의 질문 다시 만들기(22절 3)
  - 다시 만드는 범위: 보고 있는 지원자의, 고른 면접 종류의 질문 전부(질문 하나씩이 아니라). 팝업 하나로 끝내게 했다.
  - 이유의 보기 다섯("지원자의 이력과 맞지 않음", "질문이 너무 일반적임", "서류로 이미 확인한 내용", "더 깊이 묻고 싶음", "말투를 바꾸고 싶음"), 여러 개를 고를 수 있게 한 것, 직접 쓰기 200자, **이유를 넣지 않아도 다시 만들 수 있게 한 것**(입력 부담을 줄였다).
  - ~~페르소나의 맨 앞 보기 "페르소나 없이"~~(2026-12-03 뺌), 팝업의 처음 값(앞서 적용한 페르소나, 없거나 쓸 수 없으면 고르지 않음).
  - 다시 만든 뒤 위쪽 띠에 고른 페르소나 · 이유 · 때 · 몇 번째인지를 보여 주는 것, **"처음 질문으로"** 단추(요청에 없던 것. 되돌릴 길이 있어야 해서 넣었다), 다시 만들면 그 지원자 · 그 면접 종류의 "물었음" 표시를 지우는 것.
  - 단추 이름 "질문 다시 만들기" · "다시 만들기", 알림 글, 팝업의 글.
- 조 면접의 꼬리 질문 고르기(22절 3)
  - 꼬리 질문을 체크하면 위 질문도 함께 체크되게 한 것(2026-12-03. 전에는 질문을 먼저 눌러야 꼬리 질문이 켜졌다). 질문의 표시를 풀면 그 질문의 꼬리 질문 표시도 함께 푸는 것. 체크박스의 색을 조 준비와 같은 파랑으로 한 것.
  - 질문을 누르면 질문 글만 흐려지고 그 아래 꼬리 질문은 또렷하게 남기는 것(이제 고를 차례라는 뜻). 고른 꼬리 질문의 모양(옅은 초록 바탕, 체크, "물었음").
  - 위쪽 숫자를 "물은 것 2 / 5 · 꼬리 질문 2"로 적은 것, "남은 것만"은 질문만 보고 거르는 것(꼬리 질문이 남아 있어도 질문을 물었으면 빠진다).
- 조 면접의 면접 시작과 질문 창(22절 3)
  - 창에 넣은 것: 창의 머리(지금 지원자, "이전 지원자" · "다음 지원자"(2026-11-27부터 마지막 사람에서 누르면 첫 번째 지원자로. "조 면접 마치기"는 본문 제목 줄에만 둔다), "항상 위" / "일반 창" 배지), 탭 둘, 질문과 예상 꼬리 질문 카드(면접 종류 탭, 물은 것, 질문 · 꼬리 질문 누르기). "질문 다시 만들기"는 본문에 남긴 것. "남은 것만"을 켠 채로 창을 띄우면 풀고 띄우는 것(창에는 그 단추가 없어 풀 길이 없다).
  - 창의 탭: 탭 이름 "질문" · "사전 리포트", 처음 탭은 "질문"(창을 띄울 때마다. 되돌렸다가 다시 띄워도 질문부터), 탭을 머리 바로 아래 한 줄로 반씩 나눠 둔 것. (탭으로 하는 것, 다른 지원자로 넘어가면 사전 리포트부터 보이는 것은 사용자 결정) 넘어갈 때 "다음 지원자"뿐 아니라 "이전 지원자"와 본문에서 고른 것에도 똑같이 사전 리포트부터 보이는 것, 넘어가면 창의 스크롤을 맨 위로 올리는 것.
  - 창의 가로 440(기존 목업의 질문 창과 같다), 제목 "(조) 조 면접 질문". 세로는 처음부터 가장 길게 띄운다(사용자 결정). 그 길이를 "화면 전체 높이 × 0.8, 가장 작게는 480"으로 셈한 것과 일반 팝업 창에도 같은 길이를 쓴 것은 임의다.
  - 질문 창이 떠 있는 동안 "면접 진행" 자리를 "질문 창 닫기"로 바꾸는 것(2026-11-27 전체 점검으로 "면접 중" 배지 · "면접 종료"를 뺌), 떠 있는 동안 본문의 질문 자리에 점선 안내와 "이 화면으로 되돌리기"를 두는 것.
  - **시작 · 종료를 저장하지 않는 것**, 면접일 전에도 시작할 수 있게 둔 것(기존 목업은 면접일에만 시작할 수 있었다. 신입은 상태를 관리하지 않아 막지 않았다. 면접일이 지난 조는 2026-11-27 사용자 결정으로 막는다), 진행 시간을 넣지 않은 것.
  - 면접일이 지난 조의 기준을 관리자 쪽 잠금과 같이 **면접일 다음 날부터**로 둔 것(18절 10), 지난 조에서 "처음 질문으로"도 함께 막은 것, 지난 조에서도 화면을 열어 사전 리포트와 질문을 보고 지원자를 넘기고 질문을 눌러 표시하는 것은 그대로 둔 것(표시는 저장하지 않는다).
  - 없는 주소에 붙어 있던 `?값` · `#값` 을 버리고 처음 화면으로 보내는 것, 자기 역할이 아닌 주소로 왔을 때도 같은 방법으로 주소창을 바로잡는 것.
  - "면접 종료"와 "조 면접 마치기"의 차이: 종료는 이 화면에 남고, 마치기는 목록으로 돌아간다. 둘 다 창을 닫는다. 화면을 떠나도 창이 닫힌다.
  - 신입 목록의 단추 이름을 "조 면접 시작"에서 **"조 면접 입장"**으로 바꾼 것(들어가는 것과 시작하는 것을 가르려고. 경력의 "면접 방 입장"과 같은 말).
  - 항상 위 창을 쓸 수 없는 브라우저에서는 일반 팝업 창으로 띄우는 것, 그것도 막히면 알림을 띄우는 것(면접은 시작된 것으로 두고 "질문 창 띄우기"로 다시 시도한다).
- 경력 면접 방(22절 10. 사용자는 "기존 기능을 모두 가져오고 견본 데이터만 맞춘다"고 했다. 아래는 그 과정에서 내가 정한 것이다)
  - **가져오지 않은 것**(회의 결정과 어긋나거나 기존 목업에서 이미 쓰지 않던 것): 평가와 이어지는 부분(메모가 내 평가로 이어지는 것, 종료 안내의 "AI 참고 평가"), 예전 세 칸 배치, 시연용 설명 띠(멈춤 · 배속), "질문 직접 추가" 칸(기존 목업에서 숨겨 둔 것), 대면 / 화상 구분과 "N차 면접 이름"(가져온 일정에 값이 없다), 강점 · 이전 차수 확인점(새 사전 리포트에 없다).
  - **요청에 없이 함께 넣은 것**: 질문 창 안의 탭 둘("질문" / "사전 리포트". 신입 조 면접의 질문 창과 같게), 질문 창에서 "남은 것만"을 뺀 것(조 면접의 질문 창에 대한 사용자 지시를 같이 적용), 면접 후 화면의 "내 메모" 카드(면접 방에서 적은 메모를 다시 볼 곳이 없어서).
  - 실시간 기능(녹음 · 받아 적기 · 실시간 꼬리 질문 추천)을 쓰는지를 그 면접의 에이전트로 정한 것: 사용 여부와 면접 AI 사용 여부가 모두 Y일 때만 쓴다. 기존 목업은 에이전트의 "면접 중 AI 사용" 스위치였고 개발팀 원본은 신입 · 경력으로 나눴다.
  - 한 번에 추천하는 수는 에이전트의 꼬리 질문 추천 탭의 값(`count`)을 쓰고, **질문 하나에 자동으로 추천하는 횟수는 2번으로 고정**한 것(기존 목업은 면접 관리에서 면접마다 정했는데 새 목업에는 정하는 곳이 없다).
  - 경력 면접 방의 면접위원별 물었음(2026-11-27 사용자 결정. 22절 10)에서 임의로 정한 것: 진행 중인 방에서 **처음 마이크로 연결한 사람을 메인**으로 보는 것(늦게 들어오면 듣기 전용), 듣기 전용 화면의 안내 글, "지금 질문" 표시는 메인이 말한 질문을 모두의 화면에 같은 자리로 보여 주는 것(같은 질문 유형이면 같은 질문으로 본다), 리포트 각주의 글("받아 적은 대화와 면접위원 n명의 질문(서로 다른 질문 n개)과 물었음 표시를 참고해 만들었습니다.")과 서로 다른 질문을 세는 방법(같은 질문 유형에서 나온 것은 하나, 채택한 꼬리 질문은 글이 같으면 하나).
  - 경력 면접 방의 마이크 이어 받기(2026-11-27 사용자 결정. 22절 10)에서 임의로 정한 것: 이어 받기를 저절로 하지 않고 듣기 전용 면접위원이 단추를 눌러 하는 것(먼저 누른 사람이 맡는다), 띠의 글 "지금 마이크를 맡은 면접위원이 없습니다. 대화를 받아 적으려면 한 사람이 마이크를 이어 받아 주세요."와 단추 이름 "이 노트북의 마이크로 이어 받기", 이어 받은 뒤의 알림 글, 목업에서 1초마다 마이크 단말이 있는지 보는 것, 이어 받기 전에 놓친 말은 받아 적지 않는 것.
  - 메모를 저장하는 API `/interviews/:id/my-memo` 와 메모의 길이 4,000자, 안내 글 "나만 볼 수 있고, 면접 후 화면에서 다시 볼 수 있습니다."
  - 면접의 상태를 정하는 순서(면접 방의 시작 · 종료가 먼저, 없으면 면접 시간), 면접 방에서 끝낸 면접은 끝낸 그때 리포트 작업을 시작하는 것.
  - **시연 면접**(오늘, 가져온 때의 30 ~ 40분 뒤, A동 304호, 지원자 박상우 EX-2026-0015, 면접위원 박준호 · 이하린 · 최민재)을 견본에 넣은 것과, 그 시간과 겹치는 오늘의 면접에는 견본 면접위원을 넣지 않는 것. 그래서 일정이 없는 지원자가 4명에서 3명이 됐다.
  - 시연 대본의 글 전부(지원자의 답 다섯 개와 말로 묻는 장면의 답, 답마다 붙는 "답변에서 만듦" 꼬리 질문과 근거, 마무리 두 줄), 네 번째 질문을 세 번째보다 먼저 묻는 순서, 말하는 속도.
  - 추천의 근거 글 "질문을 만들 때 미리 붙인 예상 꼬리 질문" · "요청으로 만듦", 출처 배지의 색(미리 만든 질문 회색 점, 답변에서 만듦 파란 점).
  - 면접 방을 화면 전체로 쓰고(왼쪽 메뉴 없음) 사전 리포트 · 면접 후의 공통 머리와 단계 탭을 두지 않은 것(개발팀 원본과 같다). 왼쪽 위 화살표로 사전 리포트로 나간다.
  - 사전 리포트의 지원자 줄을 화면마다 다르게 한 것(2026-11-27): 경력 면접 전 · 면접 방 · 질문 창은 없앰, 신입 조 면접과 그 질문 창 · 관리자 지원자 팝업은 그대로(신입은 위쪽이 지원자를 고르는 탭이고, 팝업은 제목에 이름이 없어서. 신입은 처음에 이름만 빼 보았다가 사용자 결정으로 되돌림). `line` 모양은 지금 쓰는 곳이 없다.
  - 면접 방 왼쪽 칸의 나누기(2026-11-27): 사전 리포트가 칸 높이의 60%까지 쓰고 넘치면 그 안에서 스크롤, 아래 40%는 내 메모. 사전 리포트는 카드 테두리 없이(`BriefCard` 의 `flat`) 칸 안에 바로 그린다.
  - 화면 파일을 `features/room/` 에 둔 것(개발팀 원본과 같은 폴더). 왼쪽 칸의 사전 리포트는 면접 전 화면과 같은 공통 부품(`components/BriefCard.vue`)이다(2026-11-27 사용자 요청으로 예전의 탭 셋 "지원자 요약" `ApplicantBrief.vue` 를 바꾸고 그 파일은 지웠다).
- 경력 첨부파일의 글자 추출(19절 11)
  - 이름: 화면에서는 "첨부파일"이라고 쓴다(사용자가 쓴 말). DB의 테이블 이름 "첨부문서"는 화면에 쓰지 않는다(2026-11-27 정밀 검토로 오른쪽 카드 "가져온 지원자 정보" · 사전 리포트의 이력 줄 · 참고할 지원자 정보 · 질문 유형 설명도 "첨부파일"로 바꿨다. 예전 글: 오른쪽 카드 "가져온 지원자 정보"와 사전 리포트의 이력 줄에 그대로 두었다.
  - 추출 결과의 이름과 색: 정상(초록) · 글자 적음(주황) · 실패(빨강) · 추출 중(파랑). "글자 적음"의 기준을 빈칸을 뺀 글자 50자 미만으로 둔 것(사용자가 우선 이 값으로 두기로 함). 글자 적음 · 실패를 묶어 "확인 필요"라고 부르는 것.
  - 추출 방법: 워드 · PPT · PDF는 "텍스트 추출", 이미지와 스캔한 PDF는 "OCR". 그 밖의 형식은 목업에서 "지원하지 않는 파일 형식"으로 실패하게 둔 것(견본에는 없다. 실제로는 되는 데까지 지원한다 — 사용자 결정).
  - 목록의 "첨부파일" 칸에 배지 하나만 두는 것("3개" / "확인 1" / "추출 중"), 칸을 넣느라 다른 칸의 폭을 줄인 것(지원자 150 → 128, 유형 · 지원부서 170 → 148, 학력 · 대표 경력 190 → 160, 가져온 정보 96 → 88).
  - 숫자 줄의 이름을 "확인 필요" → "질문 확인 필요"로 바꾸고 "첨부파일 확인 필요"를 더한 것, 제목 줄 단추를 "질문 n명 다시 만들기" · "첨부파일 n명 다시 추출"로 한 것. 신입 탭도 2026-11-27 전체 점검 뒤에 같은 이름("질문 n명 다시 만들기", "질문 확인 필요", "질문 만드는 중")으로 맞췄다 — 맞추는 방향을 경력 쪽 이름으로 잡은 것은 임의다.
  - "확인 필요만"이 질문이나 첨부파일 가운데 하나라도 확인이 필요한 지원자를 보이는 것(둘 다가 아니라 하나라도).
  - 팝업에서 "면접 질문 / 첨부파일"을 오른쪽 카드의 제목 자리 스위치로 바꿔 보는 것, 질문은 괜찮고 첨부파일에만 확인할 것이 있으면 첨부파일부터 여는 것, 확인이 필요한 파일을 먼저 펼치는 것.
  - 파일 하나의 "다시 추출"은 정상인 파일에도 누를 수 있게 한 것(눈으로 읽어 보니 깨진 경우), 다시 추출할 때 묻지 않는 것(지워지는 것이 없다).
  - 암호가 걸린 파일은 다시 추출해도 실패로 남고 "채용 시스템에서 암호를 푼 파일로 바꾼 뒤 지원자 정보를 다시 가져와 주세요"라고 안내하는 것.
  - 면접일이 지난 지원자의 첨부파일도 확인 필요로 세고 다시 추출할 수 있게 둔 것(질문은 면접일부터 잠긴다).
  - 첨부파일을 하나도 쓰지 못하고 만든 질문의 "참고한 지원자 정보"에서 "첨부파일"을 빼는 것, 사전 리포트의 이력 줄에 "(추출 실패)"를 붙이는 것.
  - 견본: 파일 형식의 비율, 문제를 넣은 지원자(글자 적음 3명 · 시간 초과 2명 · 암호 1명), 다시 추출에 걸리는 시간 3초, 추출된 글의 내용.
  - 사전 리포트를 함께 다시 만드는 범위: 관리자가 질문을 다시 만드는 세 곳(팝업의 "질문 다시 만들기", 줄의 "다시 만들기", 제목 줄의 한꺼번에 다시 만들기) 모두로 본 것. 인성 · 직무 가운데 하나만 다시 만들어도 사전 리포트를 다시 만드는 것(사전 리포트는 지원자마다 하나다). 면접위원이 조 면접에서 자기 화면에만 질문을 다시 만드는 것(22절 3)에는 넣지 않은 것(사전 리포트는 면접위원들이 같이 본다).
  - 다시 만든 때를 사전 리포트 카드의 머리 오른쪽에 "11.27 (금) 13:09 다시 만듦"으로 적는 것. 처음 만든 사전 리포트에는 때를 적지 않는 것.
  - PDF의 추출 방법: 글자가 들어 있는 PDF는 텍스트 추출, 스캔한 PDF는 OCR로 본 것. 견본에서 PDF 이력서 여덟에 한 명을 스캔한 PDF로 둔 것.
- 에이전트의 질문 생성 설정(15절 5)
  - 카드의 이름 "질문 생성 설정"과 자리(질문 준비 탭 오른쪽 열의 맨 위), 세 값을 "저장" 하나로 함께 저장하는 것, "되돌리기" 단추, 지금 설정을 한 문장으로 보여 주는 것.
  - 처음 값(질문 5개 · 예상 꼬리 질문 2개 · 페르소나 없음)과 아래쪽 범위(질문은 1개부터, 꼬리 질문은 0개부터. 0이면 만들지 않는다). 위쪽 범위(10 · 4)는 사용자 결정이다.
  - 저장한 뒤에 만드는 질문부터 쓰고 이미 만든 질문은 바꾸지 않는 것(다시 만들 때 새 값이 쓰인다). 기본 페르소나는 표현만 바꾸는 것이라 저장하면 따로 고르지 않은 면접위원의 화면에 바로 쓰이는 것(기본 페르소나는 2026-12-03에 뺐다).
  - ~~질문 수는 "최대"로 보아, 조건을 만족하는 질문 유형이 모자라 덜 만들어진 것은 "개수 부족"(확인 필요)으로 세지 않고 정상으로 두며 까닭만 적는 것. AI가 덜 만든 것만 "개수 부족"이다(18절 9의 규칙을 고쳤다).~~ 2026-12-04 DB 대조 점검(A-4)으로 바꿈: 모자라면 우선순위가 높은 유형부터 더 만들어 채우고, 그래도 적으면 개수 부족(15절 질문 준비).
  - 사용 중인 질문 유형이 최대 질문 수보다 적으면 카드에 주황 글로 알리는 것(질문 유형 하나에 질문 하나를 만든다고 본 것).
  - 면접위원이 "기본 질문"을 직접 고르면 에이전트의 기본 페르소나를 쓰지 않는 것(고르지 않은 것과 구별한다), 신입 조 면접 · 경력 면접 전 화면의 처음 질문에 기본 페르소나의 말투를 입히고 "질문 다시 만들기" 팝업의 처음 고른 값으로 쓰는 것(2026-12-03에 기본 페르소나를 빼며 없어졌다).
  - 정해 둔 기본 페르소나가 꺼지거나 지워지면 "페르소나 없음"으로 쓰고 카드에 알리는 것(2026-12-03에 기본 페르소나를 빼며 없어졌다). 에이전트 목록에는 이 설정을 보이지 않는 것.
- 면접일이 지난 지원자의 잠금(18절 10)
  - 자물쇠를 이름 옆에 두는 것(질문 칸의 자물쇠는 질문이 면접 당일부터 잠긴 것을 뜻해 따로 둔다), 팝업의 글을 넘기는 줄의 오른쪽에 두는 것.
  - 잠긴 지원자에게 잘못 추출된 첨부파일이 남아 있을 때 목록의 배지를 회색 "n개"로 보이고(확인으로 세지 않는다) 도움말에 까닭을 적는 것, 팝업에서는 추출 결과를 그대로 보이고 "다시 추출" 자리에 "잠김"을 두는 것, 오른쪽 카드에 "면접일이 지나 잠긴 지원자 n명 · 그 가운데 잘못 추출된 채 남은 지원자 n명"을 한 줄로 두는 것.
  - 다시 가져오기 · 다시 올리기의 알림 글("면접일이 지난 n명은 그대로 두었습니다." / "n행 올림 · 면접일이 지난 n명은 그대로 둠"), 새로 받은 것에 없는 지난 지원자도 지우지 않는 것, 그대로 둔 지원자의 면접 방 기록 · 다시 추출한 기록을 함께 남기는 것.
  - 신입의 일정이 없는 지원자와 경력의 일정이 없는 지원자는 잠기지 않는 것. 신입의 면접 일정 파일을 다시 올리는 것에는 이 규칙을 넣지 않은 것(12절).
  - 견본: 면접일이 지난 지원자 한 명(EX-2026-0009)의 경력기술서를 추출 실패로 둔 것.
- 면접 질문 확인 · 다시 만들기 · 지원자 팝업(18절 9)
  - 생성 결과의 종류와 이름을 기존 목업 그대로 쓴 것(정상 · 개수 부족 · 대체 질문 · 실패 · 만들기 전)과 그 넷을 묶어 "확인 필요"라고 부르는 것. 만드는 중 · 만들지 않음(에이전트의 사용 여부가 N)을 보탠 것.
  - 목록의 "질문" 칸을 면접 종류마다 배지 하나로 그린 것("인성 면접 5개", "직무 면접 3/5", "직무 면접 실패". 면접 종류의 이름을 그대로 쓴다), 까닭은 배지와 단추의 풍선말 · 팝업에만 둔 것(칸이 좁다).
  - **정상인 지원자의 다시 만들기는 팝업 안에만 둔 것**(질문을 읽어 본 뒤에 누르게). 목록의 줄에는 확인이 필요한 지원자에게만 "다시 만들기"가 있다.
  - 팝업에서 다시 만들 때 지워지는 질문이 있으면 한 번 더 묻는 것(팝업 위에 팝업을 띄우지 않고 그 자리의 주황 띠로). 줄의 단추와 "확인 필요 n명 다시 만들기"는 묻지 않는다(기존 목업과 같다).
  - 팝업의 구성: 탭으로 나누지 않고 왼쪽 사전 리포트 + 오른쪽 면접 질문을 나란히 둔 것(면접위원의 사전 리포트 화면과 같은 모양), 폭 1240px(두 칸의 비율 4 : 6은 사용자 결정), 지원자를 바꾸면 확인이 필요한 면접 종류부터 보이는 것, 이전 · 다음은 보고 있는 쪽(50명) 안에서만 넘기는 것.
  - 넣지 않은 것: 질문 하나만 다시 만들기, 다시 만들 때 페르소나 고르기, 지원서 · 일정 탭(기존 목업의 팝업에 있던 것. 요청은 사전 리포트와 질문이다).
  - 숫자 줄(지원자 · 질문 정상 · 질문 확인 필요 · 질문 만드는 중)과 "확인 필요만" 단추, 오른쪽 카드 "면접 질문"의 글과 건수를 세는 단위(지원자 × 면접 종류).
  - 목록의 "올라온 정보" · "가져온 정보" 칸을 "6 / 7가지 · 1가지 없음"으로 줄인 것(질문 칸을 넣을 자리를 내려고. 줄 수는 풍선말에 있다)과 다른 열의 폭을 줄인 것.
  - 자동 생성의 때(날마다 02:00)와 화면의 "지난 자동 생성 · 다음", 다시 만드는 데 걸리는 시간(4초), 만드는 중이면 1.5초마다 다시 읽는 것, 끝났을 때의 알림.
  - 견본에 문제를 넣는 규칙(신입 38명, 경력 6명쯤)과 까닭 글, 잠긴 질문에는 문제를 넣지 않는 것, 지난 면접의 질문은 면접일 이틀 전에 만든 것으로 보이게 한 것.
  - 잠금을 면접 종류마다 따로 보는 것(경력: 그 면접 종류의 면접일이 오늘이거나 지났거나 면접 방에서 시작했다. 신입: 일정 파일의 면접일이 오늘이거나 지났다. 일정이 없으면 잠기지 않는다).
  - 면접위원 화면의 질문을 같은 생성 결과에서 읽게 바꾼 것(실패 · 만들기 전 · 만드는 중이면 면접위원에게 질문이 비어 보이고 까닭이 나온다).
  - 사전 리포트 카드와 질문 목록을 `components/` 로 옮겨 관리자 팝업과 면접위원 화면이 같은 부품을 쓰게 한 것.
- 신입 면접 일정의 조 고치기 · 엑셀 내려받기(18절 4)
  - 고치는 방법: 끌어다 놓지 않고 단추로 고치는 것. **단추를 누를 때마다 바로 저장하는 것**(저장 · 취소 · 한 번 더 묻기가 없다. 처음에는 "고치기"로 열어 "저장"을 눌러야 바뀌게 했다가 사용자 지적으로 바꿨다. 바로 고친다는 것은 사용자 결정이고, 누를 때마다 저장하는 방식과 알림 글은 임의다).
  - 보기 셋의 이름("목록" · "카드" · "현황판". 2026-12-03에 "달력"을 더해 넷)과 자리(파일 줄의 오른쪽 끝), 고른 보기를 주소의 `?view=` 에 남기는 것, 카드 · 현황판에서 조를 누르면 목록 보기에서 그 조를 여는 것("고치지는 않는다"는 사용자 결정이고, 눌러서 목록으로 가는 것은 임의다).
  - 카드에 넣은 것(조 이름, 확인 배지, 면접위원 이름 배지, 지원자의 순번 · 이름 · 직군)과 한 줄에 세 장씩 놓는 것.
  - 현황판의 구성: 숫자 넷(오늘의 조, 오늘 지원자, 남은 면접일, 확인할 것), 면접일 × 조 번호의 표와 칸의 색, "확인할 것"에 지나지 않은 날의 조만 넣는 것, 아래 두 칸(확인할 것 / 조가 없는 지원자 6명까지).
  - 조가 없는 지원자를 보이는 곳: 맨 위 숫자 줄, 날짜 띠 끝의 "조 없음 n명" 단추와 그 화면(표와 "넣을 조" 고르기), 조의 "지원자 넣기" 칸 아래(5명까지), 현황판의 아래 칸. "조가 없는 지원자"의 뜻을 지원자 목록(기본사항)에는 있는데 어느 조에도 없는 지원자로 본 것.
  - ~~같은 날 두 조 이상에 든 면접위원이 있으면 그 조를 "확인 필요"로 세는 것~~ → 없앴다(2026-12-03 현업 요청: 한 면접위원이 여러 조에 들어가도 된다).
  - 고칠 수 있는 것을 면접위원(넣기 · 빼기 · 구분 바꾸기)과 지원자(넣기 · 빼기 · 순번 바꾸기 · 다른 조에서 옮겨 오기)로 한 것. **조의 면접일 · 시간 바꾸기, 조 만들기 · 지우기는 넣지 않았다**(요청이 면접위원과 지원자다).
  - 면접위원이 없는 조도 저장할 수 있게 한 것(목록에 "면접위원 없음"으로 나온다). 면접위원 파일의 "구분" 칸을 화면에 내지 않고, 읽은 값을 그대로 두었다가 내려받을 때 돌려주기만 하는 것(화면에서 넣은 사람은 빈칸). 견본의 구분 칸은 빈칸이다. (위원장 · 위원 구분이 없다는 것은 사용자 결정)
  - ~~같은 날 다른 조에 들어 있는 면접위원을 넣을 때 주황 글로 알리는 것~~ → 알리지 않는다(2026-12-03 현업 요청: 한 면접위원이 여러 조에 들어가도 된다). 막지도 않는다(그대로).
  - 지원자는 한 조에만 들어가므로 다른 조의 지원자를 넣으면 그 조에서 빠지고(옮겨 오기) 그 조의 순번을 다시 매기는 것, 뺀 지원자는 "조가 없는 지원자"로 세는 것.
  - 지난 조의 지원자는 다른 조로 옮길 수 없게 한 것(지난 조를 바꾸는 일이 되므로).
  - "지난 조"를 면접일이 오늘보다 앞인 조로 본 것(시각은 보지 않는다. 오늘의 조는 그날 내내 고칠 수 있다).
  - 일정 파일을 다시 올리면 화면에서 고친 내용이 새 파일의 내용으로 바뀌는 것과 그 안내 글, 파일 줄의 "화면에서 고침 n번 · 때 · 사람".
  - 처음 열 때 지난 날이 아닌 첫 면접일(오늘이나 가장 가까운 앞날)을 고르는 것, 지난 면접일의 날짜 단추에 자물쇠를 붙인 것.
  - 내려받기 팝업의 구성(범위: 전체 / 하루만, 받을 파일: 지원자 일정 · 면접위원), 파일 이름("면접일정_지원자_전체.xlsx", "면접일정_면접위원_20261130.xlsx"), 받는 파일 안에서 번호를 1부터 다시 매기는 것, 직급명 칸을 빈칸으로 두는 것.
  - **견본의 면접일을 옮긴 것**: 열흘이 모두 다음 평일부터였는데, 첫날(A)을 지난 평일, 둘째 날(B)을 오늘로 옮겼다. 지난 조(고칠 수 없음)와 오늘의 조(고칠 수 있음)를 볼 수 있게 하려는 것이다. 그래서 면접위원의 신입 화면에 "지난 면접일"의 조가 생겼고, 신입 지원자 가운데 A · B 조 90명의 질문이 잠긴다(18절 9).
- 신입 면접 질문의 엑셀 내려받기(18절 2. 2026-11-27)
  - 단추 이름 "질문 엑셀 내려받기"와 자리(제목 줄, "질문 n명 다시 만들기"와 "지원자 파일 올리기" 사이), 지원자가 없으면 단추를 숨기고 정상인 지원자 × 면접 종류가 하나도 없으면 끄는 것.
  - 팝업에 면접 종류와 "예상 꼬리 질문 함께 받기"를 고르는 칸을 둔 것(처음 값은 모두 켬), 고를 때마다 받을 양("지원자 n명 · 질문 n개")과 빠지는 양("질문 확인 필요 n명 …")을 서버에서 다시 세는 것.
  - 열과 순서: 번호, 면접일, 조, 순번, 접수번호, 지원자, 유형, 지원 직군, 면접 종류, 질문 순서, 질문 유형, 질문, 예상 꼬리 질문 1~n, 참고한 지원자 정보, 만든 때. 일정 파일의 시간(오전 · 오후)과 지원부문은 넣지 않았다.
  - 예상 꼬리 질문 열의 수를 파일에 든 가장 많은 개수로 한 것(설정의 최대가 4개라 많아야 4열), 꼬리 질문을 끄면 그 열을 아예 빼는 것.
  - 줄 순서(면접일 → 조 → 순번 → 면접 종류(인성 먼저) → 질문 순서, 일정이 없는 지원자는 맨 뒤에 접수번호 순), 열 너비(질문 60자 · 꼬리 질문 40자 등), 첫 행 고정, 시트 이름 "면접 질문".
  - 파일 이름 "면접질문_신입_전체_20261127.xlsx" / "면접질문_신입_1126_20261127.xlsx"(앞 날짜는 면접일 월일, 끝 날짜는 받은 날).
  - 면접일이 지나 잠긴 질문도 정상이면 넣는 것(면접에 쓴 질문의 기록이므로). 질문은 페르소나로 바꾼 표현이 아니라 만든 그대로의 문장이다.
- 에이전트 관리 1대N(15절. 2026-11-27)
  - 목록의 모양: 탭 줄(신입 | 경력)의 밑줄을 탭 너비만큼(신입 · 시스템 관리 화면과 같게), 왼쪽 유형 카드 280px, 면접 종류 카드 2열, 카드의 질문 유형 배지 2개까지, 사용 여부 N 카드를 흐리게.
  - 주소의 `?track=` · `?type=`: 없거나 틀리면 신입과 첫 유형으로 보고 주소를 그 값으로 바꾼다.
  - 추가 팝업의 처음 값(복사 · 같은 유형의 첫 면접 종류 · 복사할 것 셋 모두 켬 · 면접 AI는 원본 값), 추가하면 그 설정 화면으로 가는 것.
  - 면접 종류 이름 20자 · 면접 종류 코드(영문 대문자 · 숫자 · _ · -, 30자, 적으면 대문자로 바꾼다), 이름을 머리의 제목 자리에서 바로 고치는 것(연필 → 입력칸 · 저장 · 취소, Enter 저장 · Esc 취소).
  - 경력의 면접 종류 코드를 "쓰인 곳이 없을 때만" 고칠 수 있게 한 것(이미 이어진 일정 · 질문이 끊기지 않게), 신입은 코드를 화면에 내지 않는 것(시스템이 `KIND(번호)`로 붙인다).
  - 삭제 단추를 머리 오른쪽 위에 둔 것과 확인 팝업의 글, 지운 번호를 다시 쓰지 않는 것.
  - 쓰다가 끈 면접 종류(`everUsed`)의 배지를 흐리게 하고 풍선말 "사용하지 않는 면접 종류입니다. 이미 만든 질문만 남아 있습니다."를 붙인 것.
  - 지원자 목록의 질문 배지가 길어져, 두 개가 한 줄에 들어가게 열 너비를 줄인 것(신입: 지원자 150→140px, 지원 직군 170→160px, 전공계열 110→100px / 경력: 유형 · 지원부서 148→140px, 학력 · 대표 경력 160→136px, 첨부파일 88→76px).
  - 질문 엑셀 내려받기의 면접 종류 고르기: 신입 유형들에 등록된 면접 종류를 코드마다 하나로, 유형마다 이름이 다르면 " / "로 이은 이름.
  - 관리자가 더한 면접 종류의 견본 리포트 글은 직무 면접의 글을 쓰는 것.
  - 면접 AI가 N일 때(탭 숨김): 숨겨도 설정을 남기는 것, 숨긴 탭의 주소로 오면 질문 준비로 바꾸는 것, 목록 카드의 줄을 상세의 탭과 같게 한 것(면접 AI N이면 "질문 준비" 한 줄, 그 줄 아래 "질문 유형 n개 · 질문 최대 n개 · 예상 꼬리 질문 n개", 면접 AI 배지를 카드 머리로 옮김, 줄 이름을 탭 이름으로), 끄고 켤 때의 알림 글, 질문 생성 설정 도움말의 끝 문장.
- 페르소나를 참고 목업의 기능으로 다시 짤 때(2026-12-02, 20절): 칸과 값 이름의 짝(설명 → `description`, 지침 → 있던 `guard`, 새 값 `interviewStyle` · `questionLength` · `followUpGuide`), 색을 자동으로 붙이는 순서(파랑 · 초록 · 회색. 2026-12-02 모양 점검에서 빨강 · 주황을 뺌), 사용 스위치를 목록에도 둔 것, 편집을 목록 안이 아니라 팝업으로 한 것과 필수 칸이 비면 저장 단추를 끄는 것, 오른쪽 안내 2번 줄을 "질문을 다시 만들 때 고르면"으로 바꾼 것, 미리보기 규칙에서 우리 칸에 없는 꼬리 질문 방식 · 말투를 뺀 것, 삭제 확인의 둘째 줄, 참고 목업에 없는 서버 규칙 둘(기본 페르소나 삭제 금지, 마지막 하나 유지)을 없앤 것, 견본에서 시작하기 칩의 풍선말(면접 방법), 낱말 "견본에서 시작하기" · "AI".
- 페르소나 테스트 팝업(2026-12-02, 20절 2): 단추 이름 "테스트"와 자리(제목 줄, "페르소나 추가" 왼쪽), 플라스크 아이콘, 팝업 폭 1280px, 사용 중인 페르소나가 없으면 단추를 끄는 것, 직접 만든 페르소나 카드의 흐린 안내 한 줄.
- 질문 유형을 참고 목업 기능으로 바꿀 때(2026-12-02, 15절 5 · 6):
  - 값 이름 `target`(RULE · ALL) · `rule` · `unsure`(SKIP · ASK) · `testedRule`, 테스트 · 가져오기 경로와 오류 코드 `APPLICANT_NOT_FOUND` · `NO_APPLICANTS`, 응답 모양.
  - 견본 103개의 대상 조건 글: 예전에 고른 지원자 정보 · 항목 · 조건 글을 기계적으로 바꿨다(조건 글에 나온 항목 이름의 첫 자리를 「…」로, 나오지 않은 항목은 "(함께 볼 항목: …)" 또는 "(볼 항목: …)", 조건이 여럿이면 " 그리고 " / " 또는 "). 견본은 모두 테스트를 마친 것(`testedRule` = `rule`), 판단이 애매하면 "질문 만들지 않음"으로 두었다. 그래서 장학생 · 직무 면접의 "연구 성과 검증" 하나가 "기준 확인 필요"로 보인다(수상인데 숫자가 없다).
  - 시스템 계산 항목 셋의 이름과 구분별 쓸 수 있는 것(신입에는 총 경력이 없다), 항목의 값 종류를 이름으로 짐작하는 규칙, 「」 안에 화면 이름을 쓰는 것(저장 키가 아니라).
  - 테스트에서 뽑는 사람 수 6명, "다시 뽑기"가 다섯 자리씩 건너뛰는 것, 경고 기준 75% 이상 · 0%(참고 목업 그대로), 번호를 끝자리로도 찾는 것.
  - 가져오기의 대상을 "같은 구분의 다른 면접 종류(다른 유형 포함)"로 본 것(참고 목업의 "같은 테이블이 연결된 다른 면접 유형"을 우리 구조로 옮김), 같은 이름이면 " (가져옴)"을 겹칠 때까지 붙이는 것.
  - 목록 줄의 배지 순서(사용 안 함 → 금지 질문 있음 → 상태), 상태 배지는 하나만(모든 지원자 → 수정 필요 → 기준 확인 필요 → 테스트 안 함 순으로 먼저 맞는 것), "테스트 안 함" · "해당 없음" · "사용 안 함"을 회색 점 배지로 둔 것(한 줄에서 점 있는 배지와 섞지 않으려고), 끌기 손잡이와 줄 끝의 스위치 · 휴지통 자리.
  - 고칠 때도 단계 팝업을 쓰고 ①에서 연다. 고칠 때는 "다음"이 칸을 검사하지 않는다(저장할 때 검사한다).
- 모양 점검(2026-12-02, 사용자 지시 "7개 고쳐줘"): 질문 유형 팝업의 높이를 단계마다 같게(화면 높이의 88%) 둔 것, ① · ④에 오른쪽 "질문 유형 요약"을 둔 것과 그 내용, 필수 칸의 `*` · 빨간 글 대신 단추를 꺼 두고 까닭을 마우스 글과 요약에 적는 것, ③의 "테스트 실행"을 보통 단추로(처음에는 테두리만 진하게) 한 것, 페르소나 테스트의 답변 배지를 회색으로, 견본 페르소나 다섯의 색(파랑 · 초록 · 회색 · 파랑 · 초록), 페르소나 목록의 글 폭 제한을 없앤 것.
- 코드 관리(2026-12-03, 21절 9):
  - 화면의 배치: 왼쪽 360px 코드 그룹 목록 + 오른쪽 코드 표(등록 · 수정 화면의 "왼쪽 넓게 + 오른쪽 380px"과 반대다. 고르는 쪽이 좁고 보는 쪽이 넓어야 해서), 숫자 줄의 세 칸(셋째는 "사용을 끈 코드"), 검색이 그룹 이름 · 그룹 코드 · 코드 이름을 함께 보는 것, 고른 그룹을 주소 `&group=` 에 남기는 것, 탭 아이콘(나무 목록).
  - 표의 열: 순서(위 · 아래 단추) · 이름(+ 코드 값) · 설명 · 추가 내용 · 사용. "화면 모양" 열을 뺀 뒤에도 배지 색 값(`tone`, DB `badge_tone`)을 데이터와 DB에 남겨 둔 것(다른 화면이 배지를 그릴 때 써서). 추가 내용을 따로 열로 두지 않고 설명 아래에 값이 있는 칸만 "추가 내용 N 값"으로 적는 것. 순서를 끌어 옮기기 대신 위 · 아래 단추로 바꾸는 것.
  - 견본: 그룹 18개(2026-12-04 다시 만드는 이유를 뺌. 같은 날 배지 색을 더해 19개)와 그 이름 · 설명, 코드별 설명 글, 추가 내용의 견본 글(첨부파일 형식의 "확장자" · "글자를 뽑는 방법").
  - 코드 값의 모양(2026-12-03 직접 적게 바뀜): 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄, 50자까지(숫자로 시작해도 되게 했다. "01" 같은 값을 쓸 수 있게). 적는 대로 대문자 · 밑줄로 바꿔 주는 것. 새 코드는 맨 아래 · 사용 Y · 배지 색 없음. 오류 코드 셋(`CODE_REQUIRED` · `CODE_INVALID` · `CODE_TAKEN`)의 이름과 글.
  - DB: 칸 이름(`group_code`, `group_name`, `code`, `code_name`, `extra_value_1` ~ `3`, `badge_tone`, `sort_order`, `is_enabled`)과 길이(이름 100자, 설명 · 추가 내용 1,000자, 그룹 코드 50자). 코드 값은 50자(서버가 값을 붙이던 때에는 60자로 늘렸는데, 직접 적게 바뀌며 처음 설계의 50자로 되돌렸다). **코드 그룹에 고친 일시 · 고친 사람을 두지 않은 것**(보여 드린 설계는 "등록 · 수정 일시와 사람"이었다. 화면에서 고치지 않는 표에는 두지 않는다는 DB 규칙 0절 9번을 따랐다. 그룹을 화면에서 더하게 된 뒤에도 더하기만 하고 고치지는 않아 그대로 뒀다).
  - 그룹 추가(2026-12-03): **그룹 코드를 관리자가 적게 한 것**(개발자가 이 값으로 그룹을 가리키므로 뜻이 보이는 이름이어야 해서. 같은 날 사용자가 코드 값도 직접 적게 했다), 그룹 코드의 모양(영문 대문자로 시작, 영문 대문자 · 숫자 · 밑줄, 50자)과 적는 대로 대문자 · 밑줄로 바꿔 주는 것, 팝업의 칸 순서(그룹 이름 → 그룹 코드 → 설명)와 설명을 비워도 되게 한 것, 새 그룹이 맨 아래에 들어가는 것, 추가한 뒤 새 그룹을 고르고 검색어를 지우는 것, 코드가 없는 그룹의 빈 화면, 단추 "그룹 추가"의 폴더 + 아이콘, 오류 코드 다섯(`CODE_GROUP_CODE_REQUIRED` 등)의 이름과 글.
  - 단추의 모양(2026-12-03 자리를 옮기며): "그룹 추가"를 주요 단추(파란 바탕)로 바꾼 것(제목 줄에 혼자 남아 다른 탭의 주요 단추와 같게), "코드 추가"를 카드 머리의 작은 보통 단추로 둔 것, 코드가 없는 그룹의 빈 화면에서 단추를 뺀 것(바로 위 머리에 같은 단추가 있어서), 코드 추가 팝업의 칸 순서(이름 → 코드 값 → 설명 → 추가 내용), 팝업 맨 아래의 안내 글("목록의 맨 아래에 들어가고, 순서는 추가한 뒤 바꿀 수 있습니다.")을 뺀 것(칸이 하나 늘어 1366×768에서 팝업 안이 세로로 넘겨져서).
  - "추가 가능 · 고정" 구분을 없애며: 프로그램이 값을 보고 동작하는 그룹에도 화면에서 아무 경고를 두지 않은 것, 숫자 줄의 셋째 칸을 "사용을 끈 코드"로 바꾼 것, DB의 허용 값 제약(`CHECK`)은 그대로 둔 것(임시).
  - 코드 값을 저장하는 칸에서 코드 표로 외래 키를 걸지 않는 것, 추가 내용에 프로그램이 읽는 값을 넣는 그룹의 형식 검사를 그룹마다 개발할 때 정하기로 한 것(DB 문서에 (임시)로 적었다).
  - 유형 · 면접 종류 · 페르소나(딸린 설정이 있는 목록)와 숫자 설정(권한 만료일 + 3일 등)을 코드로 옮기지 않은 것.
- 신입 지원자 목록의 검색 줄(2026-12-03, 18절 2): **지원부문을 기본사항의 `apply_division`(지원부문)으로 본 것**(목록의 "지원 직군" 열 아래 흐린 글자의 앞부분), 고를 값을 서버가 지원자 전체에서 모아 목록 응답에 함께 주는 것(따로 경로를 두지 않음)과 가나다순, 셀렉트 박스의 첫 값 이름 "유형 전체" · "지원부문 전체"와 폭(124px · 176px), **지원자명 칸이 접수번호로도 찾게 둔 것**(빈 칸 안내 "지원자명 또는 접수번호". 있던 기능이라 빼지 않았다), 고르는 즉시 거르는 것(조회 단추 없음), 고른 지원부문이 없어지면 전체로 되돌리는 것. 경력 지원자 목록도 같은 날 유형을 셀렉트 박스로 바꿨다(아래 줄).
- 경력 지원자 목록의 유형 셀렉트 박스(2026-12-03, 19절 2): 폭 150px(가장 긴 값 "기업경력+박사"가 들어가게), 첫 값 이름 "유형 전체", 검색 칸 앞에 둔 것(신입 목록과 같은 순서), 지원부서로 거르는 셀렉트는 더하지 않은 것(2026-11-27에 지운 그대로).
- 질문 준비의 저장 단추(2026-12-03, 15절 5): "내용"을 줄의 **사용 스위치**로 본 것(질문 유형의 글은 수정 팝업의 "저장"으로 이미 저장한다), **삭제는 바로 지우게 둔 것**(되돌릴 수 없는 일이라 한 번 묻는 창이 있다), "되돌리기"를 둔 것, 알림 글. 같은 날 저장 단추를 탭 전체 하나로 모으며(아래 줄) 카드 머리의 저장 단추는 없앴다.
- 질문 준비의 전체 저장(2026-12-03, 15절 5): 단추를 꼬리 질문 추천 · 리포트 작성 탭과 같은 제목 줄 오른쪽에 "되돌리기" · "저장"(주 단추)으로 둔 것, 그 때문에 "질문 유형 추가"를 보조 단추로 내린 것, 구역마다 "저장 안 됨" 배지를 남긴 것, 바꾼 구역만 저장하는 것, "되돌리기"가 묻지 않는 것, 알림 "(에이전트)의 질문 준비를 저장했습니다. 이제부터 만드는 질문에 적용됩니다."
- 면접위원 신입 화면의 새 모양(2026-12-03, 22절 2): "우리 양식"을 관리자 목록 화면(카드 · 도구 줄 · 표 · 줄 끝 화살표, 오른쪽 380px 카드와 CardHead)으로 본 것, 조 탭을 카드 도구 줄에 둔 것, "조 면접 입장"을 카드 안 조 정보 줄로 옮기고 단추에 조 이름을 적은 것, 줄 끝의 "질문 보기 →" 글을 화살표로 바꾼 것, 표의 열 폭(64 · 200px).
- 신입 조 준비 · 조 면접(2026-12-03, 22절 3): 조 준비를 예전 주소에 두고 조 면접에 `/room` 을 붙인 것(경력 `/interviews/:id` · `/interviews/:id/room` 과 같게), 화면 이름 "(조) 조 준비", 조 준비의 맨 위 "← 신입 면접" · 조 면접의 맨 위 "← 조 준비", 첫 화면의 지원자 줄은 조 준비로 · "면접 입장"은 조 면접으로 가게 한 것, "조 면접 마치기"가 조 준비로 돌아가게 한 것, "면접 진행"을 "질문 창 띄우기"로 바꾼 것, 조 준비에서 다시 만들면 조 면접의 물었음 표시를 지우는 것. 조 면접 마치기 뒤 목록은 마친 조를 다시 고르지 않고 처음 열 때처럼(다음 면접일 · 첫 조) 연다. 조 준비의 "조 면접 입장"에서 팝업이 막혀도 조 면접 화면으로는 가게 한 것, 넘긴 창을 조 면접 화면이 3초 안에 받아 가지 않으면 닫는 것. 경력 면접 방의 질문 줄을 조 면접에 맞추면서 면접 방에 맞게 남긴 것: 질문 글 크기(지금 질문 1.2rem · 나머지 1.08rem, 조 면접은 1.05rem), 가지의 세로선을 질문 글의 시작에 맞춘 것, 면접 방의 질문에 제안 값 `priority` 를 보탠 것(8절).
- 조 준비의 고른 질문 다시 만들기 · 페르소나 적용하기(2026-12-03, 22절 3. **2026-12-09 질문마다 페르소나로 바뀌어 한 줄로 묻는 것 · 머리 단추 "페르소나 적용하기" · 띠의 페르소나 · 400 `PERSONA_REQUIRED` 는 없어졌다. 지금 것은 아래 "질문마다 페르소나를 적용하는 다시 만들기"**. 남은 것은 "다른 지원자로 넘어가면 고른 것을 푸는 것"뿐이다): 고른 질문은 팝업 없이 한 줄로 한 번 묻는 것(관리자 팝업과 같은 모양), **고른 질문에는 이유도 받지 않는 것**, 고른 질문을 다시 만들어도 띠의 페르소나 · 이유는 앞의 "페르소나 적용하기"의 것을 두는 것, 머리 단추의 이름을 "페르소나 적용하기"로 하고 반짝이 아이콘을 쓴 것, 처음에 앞서 적용한 페르소나를 골라 두는 것, 서버가 페르소나 없는 전체 다시 만들기를 400 `PERSONA_REQUIRED` 로 막는 것, "다시 만듦" 배지를 조 준비에만 두는 것, 다른 지원자로 넘어가면 고른 것을 푸는 것, 띠에 " · 고른 질문 n개 · 꼬리 질문 n개"를 붙인 것. 경력 사전 리포트의 "질문 다시 만들기"는 바꾸지 않았다(신입 조 준비만 요청받음).
- 기본 페르소나를 뺄 때(2026-12-03, 15절 5): 화면만이 아니라 모의 서버의 값(`personaId` · `personaOff` · `defaultPersona`)과 면접위원 화면의 "기본 페르소나 ‘…’의 말투입니다" 글, 면접 방 제목 줄의 "기본 페르소나 (이름)", 페르소나 삭제 창의 기본 페르소나 안내까지 함께 뺀 것. DB 설계의 `question_generation_setting.default_persona_id` 도 뺐다.
- 고른 질문 다시 만들기(2026-12-03, 18절 9): **질문을 고르면 그 꼬리 질문도 저절로 고르고 끌 수 없게 한 것**(질문이 바뀌면 꼬리 질문이 맞지 않는다), **사전 리포트를 다시 만들지 않는 것**, 단추 이름 "고른 질문 다시 만들기"와 기존 "질문 다시 만들기"를 "전체 다시 만들기"로 바꾼 것, 고르는 줄의 글("전체 선택" · "다시 만들 질문이나 꼬리 질문을 고르세요" · "질문 n개 · 꼬리 질문 n개 골랐습니다" · "고르기 해제"), 한 번 더 묻는 글과 모두 골랐을 때의 안내, 결과 줄의 "n개 다시 만듦(이름)"과 "다시 만듦" 배지를 마지막으로 고른 것에만 붙이는 것, 끝났을 때의 알림 글, 고른 것만으로는 모자란 질문을 채우지 않는 것, 대체 질문을 다시 만들어 대체 질문이 남지 않으면 결과를 정상으로 보는 것, 서버에 고른 줄의 id 목록(`questionIds`)을 보내는 방식과 409 `QUESTION_CHANGED`, **DB를 새 묶음 + 옮겨 적기로 한 것**(묶음 안의 줄을 바꿔 쓰지 않는다)과 칸 이름 `regeneration_scope` · `base_question_set_id` · `copied_from_question_id`, 판단 결과를 옮겨 적는 것.
- 채용 시즌(2026-12-03, 18절 11):
  - **견본 두 시즌**: 지난 상반기(마감. 면접일을 26주 앞으로 옮긴 견본)와 이번 하반기(진행 중. 예전 견본 전부).
  - **시즌의 칸**: 이름(60자까지, 지우지 않은 시즌끼리 겹치지 않음) · 연도 · 상반기/하반기 · 상태. 등록 팝업에서 이름을 "2026년 하반기 신입 채용"으로 채워 두는 것, 연도를 올해 앞뒤 1년으로 둔 것, 처음 반기를 오늘의 달로 정한 것.
  - **면접이 남은 시즌도 마감 · 지우기를 막지 않고 알리기만 한 것**(마감은 주황, 지우기는 빨간 경고).
  - **마감하면 예약해 둔 "모두 다시 만들기"를 없애는 것**, 다시 열 때 마감 일시 · 사람을 비우는 것, 지운 시즌을 되살리는 화면을 두지 않은 것.
  - **목록의 "수정"이 그 시즌의 데이터를 고친 때도 따르게 한 것**(시즌만 고친 때가 아니라).
  - 목록의 열(면접 기간 · 지원자 · 조 · 면접위원 · 상태 · 수정)과 순서(최근에 만든 것이 위), 마감 · 다시 열기 · 지우기를 시즌 화면의 제목 옆에 둔 것(목록에는 두지 않음. **자리와 모양은 2026-12-09 사용자 결정 "시안 ②"로 바뀜**: 맨 윗줄 오른쪽의 테두리 있는 단추. 이때 임의로 정한 것은 이름 "시즌 마감" · "시즌 지우기"와, "시즌 지우기"를 빨간 단추로 하지 않은 것 — 확인 팝업에서 빨간 단추로 한 번 더 묻는다).
  - 면접위원 화면에서 **조가 두 시즌 이상에 걸칠 때만** 시즌 이름을 보이는 것(22절 2).
  - 시즌이 없는 요청이 가장 최근에 만든 진행 중 시즌을 쓰는 것(9절 표).
  - (경력 면접 후. 22절 6) 오른쪽 제목 "평가 입력", 보유역량 FIT 를 결과 칸 하나로 보고 업무 경험/성과 · 전문지식을 기준 글에 적은 것, 견본 리포트 항목(경력 직무 면접 Job Description · 보유역량 FIT. 경력 인성 면접은 예전 견본 그대로. **2026-12-09에 사용자가 알려 준 인성 넷 · 직무 넷으로 바뀜** — 이때 임의로 정한 것: 항목마다의 기준 글(15절 8의 표), AI 리포트의 항목별 견본 글, "종합의견"도 다른 항목과 같은 모양(잘 드러남 · 미흡 · 근거)으로 둔 것), 결과 1,000자, 면접이 끝난 뒤에는 언제든 고칠 수 있는 것, 평가는 면접위원마다 따로인 것, 이름이 바뀐 리포트 항목의 결과는 보이지 않는 것, 내 메모를 평가 칸 아래에 접어 둔 것, 왼쪽 탭을 주소에 남기지 않는 것, 단계 탭 3의 설명 "AI 리포트 · 평가", 대화 기록의 묶는 방법(맞지 않는 대화 → 물은 질문 → 묻지 않은 질문)과 맨 위 숫자 줄.
  - 자동 마감 · 목록에서 빠지기(같은 날 결정의 풀이): **마지막 면접일을 인성 · 직무 조를 합쳐 가장 늦은 면접일로 본 것**, 일정이 없는 시즌은 자동으로 마감하지 않는 것, 자동 마감한 사람을 비워(null) 두는 것, **마지막 면접일이 지난 시즌은 다시 열 수 없게 한 것**(단추를 숨기고 서버도 막음), "30일이 지나면"을 "마감한 날 + 30일까지 보이고 다음 날부터 빠짐"으로 센 것, 손으로 마감한 시즌에도 30일을 쓰는 것, **목록에서 빠진 시즌도 지우지 않고 주소로는 열리게 한 것**, 그 이름을 새 시즌에 다시 쓸 수 없게 한 것(따로 알림), 목록의 상태 아래 "12.25까지 보임"과 수정 칸의 "자동 마감", 견본 시즌 "2026년 하반기 신입 추가 채용"을 더한 것.
- ~~신규 채용~~(같은 날 주석 처리) 신규 채용(2026-12-03, 18절 2): **"현재 화면에서 보이는 지원자"를 신입 지원자 전체로 본 것**(걸러 놓았거나 한 쪽만 보고 있어도 전부. 사용자에게 이렇게 이해했다고 말하고 진행했다), 단추의 자리("지원자 파일 올리기"의 왼쪽)와 아이콘 · 보통 단추 모양, **안내 창의 내용 전부**(유형별 인원, "함께 보이지 않게 되는 것" 세 줄, 면접이 남은 지원자 경고, 각주, 단추 이름 "n명 지우고 시작". 사용자가 말한 글은 "지원자의 정보가 삭제됩니다"뿐이다), 지운 뒤의 알림 글과 거르기를 처음으로 되돌리는 것, 안내 창의 값을 읽는 API를 따로 둔 것, **칸 이름 `is_deleted` · `deleted_date` 와 칸을 신입 기본사항 표 하나에만 둔 것**(나머지 일곱 표 · 공통 지원자 · 면접 · 질문은 기본사항을 거쳐 거른다), 면접일이 지난 조 · 일정에만 있던 접수번호까지 지우는 것, **면접 일정을 표시로 남기려고 일정 표 셋의 기본 키를 번호 칸 `id` 로 바꾸고, 조 코드 · 접수번호 · (조, 순번) · (조, 사번)이 겹치지 않는 것을 지워지지 않은 줄끼리만 지키게 한 것**(새 채용이 같은 조 코드를 다시 쓰기 때문이다. 사용자는 "표시일로 남기자"라고만 했다), 일정의 삭제일을 지원자와 같은 날짜로 적는 것, 지워진 일정끼리는 조 코드와 삭제일로 잇는 것, 일정 파일을 다시 올리거나 조를 고칠 때의 지우기는 앞과 같이 실제로 지우는 것, 지워진 지원자와 같은 접수번호가 다시 올라오면 그 접수번호의 지워진 지원자 일정 줄도 실제로 지우는 것, 지워진 일정을 보는 화면을 두지 않은 것, 면접위원이 받은 권한을 그대로 두는 것, 예약해 둔 "모두 다시 만들기"를 취소하는 것, "지원자 파일" 카드를 올리기 전 모습으로 되돌리는 것, 기본사항에 없는 접수번호의 줄을 함께 실제로 지우는 것, 지운 지원자와 같은 접수번호가 다시 올라오면 새 지원자로 보는 것, 되살리기를 두지 않은 것, 경력에는 두지 않은 것.
- 지원자 파일의 올릴 범위를 뺀 것(2026-12-03, 18절 2): **"그거에 맞춰 올리면 됨"을 "파일에 든 유형의 줄만 바꾸고 파일에 없는 유형의 줄은 그대로 둔다"로 푼 것**, 유형이 빈 줄이 있으면 파일을 거절하는 것(`APPLICANT_TYPE_REQUIRED`. 앞에는 범위 "전체"일 때 빈 값을 받아 공채로 보았다), 기본사항에 없는 접수번호의 앞 줄을 그대로 두는 것, 나머지 일곱 파일의 유형 값을 저장하지 않는 것, 올린 기록 표에서 범위 칸(`applicant_type_scope`)을 뺀 것, 다시 올릴 때의 경고 글과 창의 안내 한 줄, 목업에서 파일 이름으로 유형을 알아맞히는 것.
- 일정 파일의 올릴 범위를 뺀 것(2026-12-03, 18절 4): **범위 없이 바꿀 줄을 "파일에 든 지원자의 유형의 줄"로 정한 것**(일정 파일에는 유형 칸이 없어 지원자 일정은 접수번호로, 면접위원은 그 조에 든 지원자로 유형을 읽는다. "파일 전체로 바꾼다"로 하면 유형마다 따로 오는 파일(2026-11-29 사용자 지시)을 올릴 때 다른 유형의 일정이 지워진다), 기본사항에 없는 접수번호와 조의 유형을 모를 때의 처리, "고른 유형과 다른 지원자" 거절(`APPLICANT_TYPE_MISMATCH`)을 없앤 것, **범위 "전체"로 다시 올리기 전에 묻던 창("전체로 올릴까요?")과 유형별 지원자 수를 세던 `type-counts.js` 를 없앤 것**, 창의 안내 두 줄, 일정 올린 기록 표에서 범위 칸(`applicant_type_scope`)을 뺀 것.
- 달력 보기(2026-12-03, 18절 4): **칸의 큰 숫자를 그날의 지원자 수로, 아래를 조 수로 둔 것**(이전 달력은 면접 건수였다), 진하기 세 단계(가장 많은 날의 2/3 · 1/3 기준, 이전 달력과 같다), 처음 고르는 날(목록 보기에서 보던 날 → 오늘이나 가장 가까운 앞날), 위쪽 숫자 넷(오늘 지원자 · 이번 주 지원자 · 그달 면접일 · 그달 지원자), 상태 막대와 "일정이 안 잡힌 면접"을 뺀 것, 아래에 "조가 없는 지원자"를 둔 것.
- 일정 파일 네 칸(2026-12-03, 18절 4 · 22절 3):
- 디자인 점검의 고친 모양(2026-12-03): 첫 화면 단추 이름 "조 준비"와 문서 아이콘, "조 면접 입장"에서 조 이름을 뺀 것, 에이전트 돌아가기 글을 "에이전트 관리"로 한 것, 안내 글 "두 스위치는 누르면 바로 저장됩니다", 확인할 점의 글자를 주황이 아니라 본문 색으로 한 것, 경력 표의 새 폭(200 · 220px), 면접위원 경력 줄 끝 글의 화살표를 다른 목록의 줄 끝과 같은 꺾쇠(›)로 바꾼 것, 지원자 팝업 · AI 리포트의 주황 · 빨강 상자도 같은 규칙으로 왼쪽 세로선으로 바꾼 것.
- DB 대조 점검 "상"(2026-12-04 DB 대조 점검)에서 임의로 정한 것: 부서 견본 여섯과 코드(D1001 ~ D5001), 부서 찾기를 글로 찾아 고르는 방식(8개까지), 관리자 부서 줄의 모양(건물 아이콘 + "부서"), 부서로만 관리자 권한을 받은 사람은 사람 줄로 내지 않되 면접 일정에도 들었으면 사람 줄로도 내는 것, 내가 든 관리자 부서는 내가 빼지 못하게 한 것(`SELF_ROLE`), 관리자 부서 빼기를 확인 팝업 없이 그 부서 팝업의 빨간 "빼기"로 한 것(다시 추가할 수 있어서), 오류 코드 이름(`DEPARTMENT_NOT_FOUND` · `DEPARTMENT_EXISTS` · `ALREADY_ADMIN` · `DEPT_ADMIN`), 관리자 권한을 빼는 팝업의 경고 글과 알림 글, 경력 견본(`mocks/experienced.js`)에서도 국적 · 병역구분 · 병역기간을 뺀 것, 지운 리포트 항목의 지난 평가를 결과 칸 아래 회색 상자로 보이는 것, 리포트 항목을 기본값으로 되돌리거나 다른 에이전트에서 가져오면 모두 새 항목(새 id)으로 보는 것.
  - **파일 이름으로 칸을 맞추는 낱말**: 면접 종류 "인성" · "직무", 파일 "지원자" / "면접위원" · "평가위원" · "면접관" · "위원"(둘 다 있어야 맞춘다. 위원 낱말이 있으면 면접위원 파일로 본다).
  - **면접 종류 코드를 에이전트의 면접 종류 코드(`PERSONALITY` · `JOB`)와 같게 둔 것**. 유형에 그 면접 종류가 없으면 면접 줄과 잇지 않고 알리기만 한다(DB 설계 3.33, 임시).
  - 일정 탭에서 ~~처음에 보이는 면접 종류는 인성 면접~~ → **처음에 보이는 것은 "전체"**(2026-12-03, 전체를 맨 앞에 둔 것과 함께 임의), 고른 것은 주소의 `?kind=PERSONALITY` · `?kind=JOB` 에 남긴다(전체는 주소에 남기지 않는다). 면접 종류를 바꿔도 같은 날이 있으면 그대로 고른다(조는 면접 종류가 달라지면 다시 고른다).
  - 면접 종류 "전체"(2026-12-03, 18절 4): 조 이름 앞에 면접 종류를 짧게("인성" · "직무") 흐린 글자로 붙인 것, 현황판의 줄을 "인성 1 … 인성 9, 직무 1 … 직무 9"로 나눈 것(인성 줄이 먼저), 지원자 수를 접수번호로 한 번만 센 것(그날 · 그달 · 위쪽 숫자 줄. 하나만 볼 때도 같은 방식), 조가 없는 지원자를 **조가 하나라도 있는 면접 종류마다** 따지는 것(직무 파일을 아직 안 올렸으면 직무는 따지지 않는다), 조 없음 표의 "조가 없는 면접" 열, 조 고치기 알림 글의 조 이름 앞에 면접 종류를 늘 붙인 것("직무 면접 B1 조에서 …"), 엑셀 내려받기 제목의 "인성 · 직무".
  - 면접위원 > 신입(2026-12-03, 22절 2): 찾기의 범위를 처음에 **그날의 조**로 한 것(다른 날은 날을 고른 뒤 찾는다), (조별로 접고 펴던 것은 같은 날 조 탭으로 바꾸며 없앴고, 찾기도 같은 날 사용자 지시로 뺐다), 지원자 수를 접수번호로 한 번만 센 것. **견본**: 로그인하는 면접위원 박준호를 오늘 인성 B2 · 인성 B5 조에도 넣어(원래 든 직무 B8 조와 함께) 오늘 조가 셋이 되게 한 것(`mocks/newgrad.js` 의 `KNOWN_TODAY`).
  - **엑셀 내려받기는 고른 면접 종류의 두 파일만** 받는다(파일 이름 `면접일정_인성_지원자_전체.xlsx` 처럼 면접 종류를 넣음).
  - **"면접위원 권한 n명"은 인성 · 직무를 합쳐** 사번마다 한 번 센다. 숫자 줄의 "면접위원 n명"은 고른 면접 종류만 센다.
  - 견본: 지원자는 같은 날 두 면접을 보고, 직무 면접은 그날의 지원자를 섞어 조를 따로 짰다. 면접위원은 30명 밀어서 넣었다(같은 조 이름이라도 사람이 다르게).
  - PoC 일정을 옮길 때 면접 종류가 없으므로 인성 · 직무 두 벌로 넣는다(`poc-migration-guide.md`).
- DB 대조 점검 "중"(2026-12-04):
  - 질문 유형 없이 만든 질문을 화면에 **"질문 유형 없음"**으로 보이고 우선순위를 내지 않으며, 참고한 정보를 "지원자 정보" 하나로 둔 것. 이때 결과를 정상으로 두고 까닭 글을 붙인 것.
  - 모자란 질문을 채울 때 유형을 우선순위 순서로 돌아가며 하나씩 더 만든 것(같은 유형을 몰아서 만들지 않는다). AI가 응답하지 못해 대체 질문을 넣을 때는 채우지 않은 것.
  - 실패의 까닭 글 "AI가 질문을 만들지 못했고 넣을 대체 질문도 없습니다.", 개수 부족의 까닭 글 "질문 n개 가운데 m개만 만들었습니다."
  - 일정 파일 결과 줄의 글 "· 면접일이 지난 조 n개는 그대로 둠", 지난 조의 앞 줄이 없을 때(처음 올림)는 새 파일의 줄을 쓰는 것, 지난 조의 조 고친 내용도 지우지 않는 것.
  - 꼬리 질문 채택 방식을 보내지 않으면 `CLICK` 으로 보는 것, 숫자 키로 채택한 것도 `CLICK` 으로 둔 것.
  - 페르소나 삭제가 막혔을 때 묻는 창을 닫고 알림으로 까닭을 보이는 것, 묻는 창에 막힐 수 있다는 글을 미리 둔 것. 면접위원이 만든 질문(전체 · 고른 질문)에 그 페르소나가 한 번이라도 쓰였으면 막는 것.
- DB 대조 점검 "하"(2026-12-04):
  - 지원자 정보 · 항목 목록을 에이전트마다 부르는 경로(`GET /agents/:id/applicant-sources`)로 둔 것(구분마다 같은 목록이다), 질문 준비 탭이 질문 유형 목록과 함께 읽는 것, 목록을 받기 전에는 목록의 상태 배지를 붙이지 않는 것.
  - 화면에 제한이 없던 칸의 길이를 DB 칸 길이로 둔 것(질문 유형 이름 100 · 설명 500 · 대상 조건 · 질문 예시 · 금지 질문 1,000 · 대체 질문 500, 리포트 항목 이름 100 · 기준 500), 오류 코드 `TEXT_TOO_LONG` 과 글 "(칸 이름)은 n자까지 적을 수 있습니다.", 긴 글(CLOB) 칸은 막지 않은 것.
  - 가져오기의 이름 겹침을 " (가져옴 2)", " (가져옴 3)" …으로 가린 것.
  - 화면의 권한 한 줄에 받은 곳의 줄을 묶어 늦은 쪽 만료일을 보이는 것.
  - 채택할 추천이 서버에 없을 때의 글 "추천된 꼬리 질문을 찾을 수 없습니다. 화면을 새로 읽어 주세요."
- 배지 색(2026-12-04):
  - 색 이름 · RGB 열 가지(DB 설계 세션이 고른 임시 값 그대로), 회색을 이름 배지에서 회색 점으로 그리는 것(코드 이름은 "회색"으로 줄이고 DB 문서의 "회색(점 없음)"과 다르다).
  - 팝업의 칸 자리(기본 정보의 설명 아래), 색 단추 모양(점 + 이름의 배지 단추, 고른 것은 파란 테두리), 아래 "목록과 면접위원 화면에 이렇게 보입니다." 미리보기 배지, 꺼진 지금 색을 맨 뒤에 "· 사용 안 함"으로 붙이는 모양과 안내 글 "지금 색(…)은 코드 관리에서 사용을 껐습니다. 그대로 두면 이 색으로 남고, 다른 색으로 바꾸면 다시 고를 수 없습니다.", 색 목록을 읽지 못했을 때 "배지 색을 불러오지 못했습니다" · "다시 읽기", 읽는 동안 "색을 불러오는 중…".
  - 경로 `GET /admin/personas/badge-colors`(관리자만)와 답 `{ items[{ code, name }], next }`, 오류 `BADGE_COLOR_INVALID` "쓸 수 없는 배지 색입니다."(DB 설계의 임시 이름 그대로).
  - 질문 생성 결과 `RETRY` 의 화면 이름 "다시 시도 기다림"(DB 문서 그대로)과 주황 점, 숫자 카드에서 `RUNNING` 다음에 두는 것.
- DB 설계와 대조한 목업 수정 1 ~ 4(2026-12-05):
  - 준비 중 배지를 회색 점(`idle`)으로, 채용 시즌 목록 탭에 "준비 중"을 더한 것. 준비 중에서도 손으로 마감할 수 있게 한 것, 자동 마감 · 면접위원 화면 · 권한 계산은 준비 중도 진행 중과 같이 "마감하지 않은 시즌"으로 본 것.
  - 지원자 파일은 어느 정보의 파일이든 처음 한 번 올리면 진행 중이 되는 것. 올린 뒤 시즌 머리를 다시 읽는 것.
  - 견본: 지금 시즌("2026년 하반기 신입 공채 채용". 2026-12-14 전 이름 "2026년 하반기 신입 채용")은 준비 중으로 시작하고, 면접위원으로 들어가 견본 지원자를 채우면 진행 중이 되는 것.
  - 마감 확인 창의 글 "마감한 뒤에는 되돌릴 수 없습니다.", 마감한 시즌의 단추 도움말 "마감한 채용 시즌이라 올릴 수 없습니다".
  - 면접위원 일정 엑셀의 열(번호 · 평가위원조 · 사번 · 이름 · 부서명 · 녹스아이디)과 순서. 지원자 일정 엑셀의 열은 그대로 두고 부문 · 직군 · 전공계열을 기본사항에서 채운 것.
  - 물었음 표시의 경로 · 값 모양, 서버가 막으면(질문이 바뀜 409 `QUESTION_CHANGED`) 알림 뒤 서버의 표시로 되돌리는 것. 질문을 다시 만들면 다시 만든 질문(그 꼬리 질문까지)과 따로 다시 만든 꼬리 질문의 표시만 지우는 것.
  - 경력 면접 방의 물었음 표시도 꼬리 질문 ↔ 위 질문 규칙을 서버가 하게 한 것.
- 2026-12-05 DB 설계 맞춤에서 임의로 정한 것: "유형 없음" · "유형이 없어 만들지 않음" · 유형 없음 안내 글, 새로 받은 사람의 이름 배지(넷까지), 숨긴 지원자 수를 각주에 적은 것(설계는 "보이지 않는다"만 정했다. 수는 목업이 보이려고 낸 제안 값 `hiddenCount`), 받기 실패 안내 글, 첨부파일 패널 위의 자동 다시 만들기 안내 글, 질문 은행 분야 · 분류의 도움말, 409 `SCHEDULE_CHANGED` 의 글은 설계 그대로, 조의 수정일 = 화면에서 고친 때와 그 면접 종류의 파일을 올린 때 가운데 늦은 쪽(실제는 조 표의 `updated_at`).
- 화면이 코드를 읽게 하며 임의로 정한 것(2026-12-06, 21절 9):
  - 배지 색 칸은 상태 배지 색(`STATUS_COLOR`) 그룹 자기 코드와 페르소나 이름 배지 색(`BADGE_COLOR`)의 코드에서는 보이지 않는다(서버도 400 `CODE_TONE_NOT_ALLOWED`). 고르는 칸의 맨 앞은 "점 없음", 꺼진 색은 지금 값일 때만 "(사용 안 함)"을 붙여 남긴다. 옆에 그 이름의 배지 미리보기.
  - "프로그램이 봄" 안내의 모양: 그룹 카드 머리의 설명 아래와 코드 추가 팝업에 왼쪽 주황 세로선 + 보통 글자. 글은 설계의 (임시) 글 그대로.
  - 화면 클래스가 없는 상태 배지 색은 화면이 `tone-c-<코드>` 클래스를 만들어(밝은 화면 추가 내용 1, 어두운 화면 2) 점만 칠한다.
  - 질문 유형의 테스트 결과(`RULE_TEST`)는 판단 결과 그룹(`JUDGMENT_RESULT`)의 이름 · 색을 쓴다(값이 같다).
  - 채용 시즌 반기 고르기는 H1 · H2 둘로 고정(DB `CHECK`). 그룹에 더한 반기는 나오지 않는다.
  - 페르소나 목록의 질문 길이 칸은 코드 이름 그대로("자세히 (배경 설명 포함)") 보이게 칸을 90px에서 190px로 넓혔다(전의 짧은 이름 "짧게 · 보통 · 자세히"는 뺐다).
  - 경력 AI 리포트 목록의 "만들지 않음" 아래 까닭은 코드 그룹 `REPORT_SKIP_REASON` 의 이름(예: "면접 AI 사용 안 함". 전에는 "면접 AI 사용 여부 N"). 백엔드 값 `MAIL_OFF` 는 코드가 아니라 "메일 기능 없음" 그대로.
  - 숫자 카드(질문 생성 결과 · 첨부파일 상태)의 줄 순서도 코드 표의 순서를 따른다(첨부파일은 받기 전 · 받기 실패 · 추출 중 · 정상 · 글자 적음 · 실패 순 가운데 0개가 아닌 것).
  - 로그아웃하면 받아 둔 코드를 지운다.
- 2026-12-09 화면 전환(3절)에서 사용자가 정한 것(두 칸 버튼, 이름 오른쪽, 자기 면접만) 밖의 것:
  - 버튼의 글자 "관리자" · "면접위원", 풍선말, 크기(높이 32px · 칸 26px · 글자 0.84rem), 눌린 칸의 모양을 왼쪽 메뉴에서 고른 메뉴와 같게 한 것, 새 부품 `SegmentedButtons.vue` 로 만든 것.
  - **일정에 들지 않은 관리자에게도 버튼을 보이는 것**(누르면 빈 안내가 나온다). 일정에 든 관리자에게만 보일 수도 있다.
  - 바꾸면 늘 그 화면의 처음(신입)으로 가는 것(바꾸기 전에 보던 곳을 기억하지 않는다).
  - 지금 화면을 주소로 정하고 따로 저장하지 않는 것. 다시 로그인하면 늘 관리자 화면에서 시작한다.
  - 면접위원 화면을 보는 동안에도 역할 글자 "관리자", 시스템 상태의 서비스 이름, AI 리포트의 모델 이름을 그대로 보이는 것.
  - 관리자가 면접위원 화면에서 한 일(면접 시작 · 종료, 질문 다시 만들기, 메모)을 면접위원이 한 것과 똑같이 그 사람의 사번으로 남기는 것.
  - 견본: 김서연(E1001)을 넣은 조와 면접(신입 인성 B3 조의 둘째 자리 · 직무 D1 조의 둘째 자리, 경력 직무 면접의 셋째 자리 1 · 4번째 칸), 녹스아이디 `seoyeon.kim`, 시연 면접에는 넣지 않은 것. 원래 그 자리에 있던 견본 면접위원은 그 조 · 면접에서 빠진다.
- 질문마다 페르소나를 적용하는 다시 만들기(2026-12-09, 22절 3 · 5):
  - 팝업을 **아무것도 고르지 않은 채로** 여는 것(앞서 쓴 페르소나를 미리 골라 두지 않는다), 고르지 않으면 "다시 만들기"가 꺼지는 것, 도움말 세 가지 글.
  - **한 번에 페르소나 하나**만 고르게 한 것(질문마다 다른 페르소나를 쓰려면 나눠서 다시 만든다).
  - 질문을 모두 한꺼번에 바꾸는 단추를 따로 두지 않은 것("전체 선택" 뒤 같은 단추).
  - ~~질문을 다시 만들면 그 꼬리 질문은 질문의 배지 하나로 나타내는 것~~ → **2026-12-09 사용자 결정 "시안 ①"로 바뀜**: 질문과 함께 새로 나온 꼬리 질문에도 같은 배지를 붙인다(10절). 이때 임의로 정한 것: 페르소나 없이 다시 만든 질문의 꼬리 질문에도 "다시 만듦"을 붙이는 것, 띠의 "꼬리 질문 n개"는 전처럼 따로 다시 만든 꼬리 질문만 세는 것(권장안으로 알렸다), 페르소나마다의 꼬리 질문 견본 다섯 문장(각 페르소나의 꼬리 질문 가이드에 맞춰 적었다).
  - 배지가 **다시 만든 것 모두에 남는** 것(전에는 "다시 만듦"이 마지막에 고른 것에만 붙었다). 페르소나 없이 다시 만든 것은 "다시 만듦" 배지로 나타내고 자리는 전과 같다(질문은 줄 끝, 꼬리 질문은 문장 뒤).
  - 띠의 글 "질문 n개 · 꼬리 질문 n개 · 마지막 (때)": 지금 다시 만든 질문 수와 따로 다시 만든 꼬리 질문 수(질문에 딸려 바뀐 꼬리 질문은 세지 않는다). "n번째"는 뺐다(서버 값 `round` 는 남긴다).
  - 에이전트 한 줄의 글을 "… 미리 만든 질문입니다. 내가 다시 만든 질문은 내 화면에만 보이고, …"로 바꾼 것(일부만 다시 만들므로 "다시 만든 질문입니다"가 맞지 않는다).
  - 조 면접 화면과 경력 면접 방에는 **페르소나 배지만** 보이고 "다시 만듦"은 보이지 않는 것. 경력 면접 방 제목 줄의 "내 페르소나 (이름)"을 뺀 것(페르소나가 하나가 아니다).
  - 새 부품 `PersonaBadge.vue`, 풍선말 "(이름) 페르소나로 다시 만든 질문입니다".
  - API: 요청을 `{ questionIds[], personaId }` 하나로 줄인 것, 새 오류 400 `QUESTION_REQUIRED`, 없앤 오류 400 `PERSONA_REQUIRED`, 답의 `persona` · `followPersonas[]` · `regen { at, round, mains, follows }`, 없앤 값 `myPersona` · `regen.personaId` · `personaName` · `personaTone` · `picked`.
  - "처음 질문으로"는 전처럼 **모두** 되돌리는 것(질문 하나만 되돌리는 기능은 넣지 않았다).
- 사전 리포트와 질문 다시 만들기를 나눈 것(2026-12-09, 18절 9)에서 임의로 정한 것:
  - ~~"전체 다시 만들기"를 그대로 둔 것~~ → **2026-12-09 사용자 결정 "없애기"로 없앰**(10절). 없애면서 임의로 정한 것:
    - ~~개수 부족 · 대체 질문인 면접 종류에는 "질문 다시 만들기"를 남긴 것~~ → **2026-12-09 사용자가 확인함**("… 질문 다시 만들기 기능이 있어야해 … 사전리포트랑 따로 동작하게". 10절). 남은 임의: 파란 주요 단추인 것, 묻는 글, 이름. 체크 칸은 있는 질문을 바꿀 뿐 모자란 질문을 채우지 못한다. 누르면 전처럼 "(면접 종류) 질문 n개를 지우고 새로 만듭니다. 사전 리포트는 그대로 둡니다. 되돌릴 수 없습니다."로 한 번 더 묻는다. 정상이 되면 단추가 사라진다. 이름은 2026-12-03 전의 이름을 다시 썼다.
    - 질문이 없는 면접 종류(실패 · 만들기 전)의 "질문 만들기"는 그대로 둔 것.
    - 질문을 모두 골랐을 때 묻는 글을 "질문 n개를 모두 새로 만듭니다. 사전 리포트는 그대로 둡니다. 되돌릴 수 없습니다."로 바꾼 것(일부만 골랐을 때는 전과 같다).
    - 안내 글을 "… 마음에 들지 않는 질문을 골라 다시 만들 수 있습니다. 모두 바꾸려면 전체 선택을 누르세요. 사전 리포트는 그대로 둡니다."로 바꾼 것.
    - "사전 리포트를 다시 만들기 전에 만든 질문"을 **질문마다** 보는 것으로 바꾼 것(전체 선택으로 모두 다시 만들면 사라진다. 일부만 다시 만들면 남는다). 글도 "… 만든 질문이 있습니다. 새 사전 리포트로 만들려면 전체 선택 뒤 고른 질문 다시 만들기를 눌러 주세요."로 바꿨다.
    - 서버의 요청(`{ interviewType }` 만 준 다시 만들기)은 그대로 두고 화면만 정상인 면접 종류에 보내지 않는 것.
  - ~~함께 만드는 길과 따로 만드는 길의 나눔~~ → **2026-12-09 사용자가 확인함**("지금대로 두기". 10절). 처음 적은 글: 팝업에서 면접 종류 하나를 골라 만드는 것("질문 만들기" · "질문 다시 만들기". 2026-12-09 전의 "전체 다시 만들기")만 질문만 만들고, 줄의 "다시 만들기" · 제목 줄의 한꺼번에 다시 만들기 · 다시 추출 뒤의 자동 생성 · 밤 작업은 전처럼 사전 리포트와 질문을 함께 만드는 것(잘못 만들어진 것을 고치는 길이라 사전 리포트부터 새로 만드는 편이 맞다고 봤다). 팝업에서 질문이 없을 때의 "질문 만들기"도 질문만 만든다.
  - 사전 리포트를 다시 만들어도 **질문을 저절로 바꾸지 않고 알리기만** 하는 것. 알리는 글(지금 글은 위의 "없애면서 임의로 정한 것")과 주황 글자색, 자리(결과 줄 바로 아래). 관리자가 **따로** 다시 만든 사전 리포트만 알리고, 줄의 "다시 만들기"처럼 질문과 함께 새로 나온 사전 리포트는 알리지 않는 것.
  - **사전 리포트 다시 만들기의 잠금**: 면접 종류 가운데 하나라도 면접일이 됐으면(질문이 잠겼으면) 사전 리포트도 다시 만들 수 없게 한 것(면접위원이 이미 보고 있는 사전 리포트가 바뀌지 않게). 면접일이 지난 지원자도 같다. 단추 자리의 "잠김"과 풍선말.
  - 단추 이름 "사전 리포트 다시 만들기", 묻는 줄의 글 "사전 리포트를 새로 만듭니다. 질문은 그대로 둡니다. 되돌릴 수 없습니다."와 단추 "취소" · "다시 만들기", 만드는 동안 머리의 "다시 만드는 중입니다"와 뼈대 모양, 알림 "사전 리포트를 다시 만들었습니다. 질문은 그대로입니다."
  - 질문만 다시 만든 뒤의 알림을 "질문을 다시 만들었습니다. …"로 줄인 것(함께 만든 길은 전처럼 "질문과 사전 리포트를 …").
  - "고른 질문 다시 만들기"의 묻는 줄에서 "질문을 모두 골랐습니다. 사전 리포트까지 새로 만들려면 전체 다시 만들기를 쓰세요."를 뺀 것(전체 다시 만들기가 더는 사전 리포트를 만들지 않는다).
  - 오른쪽 카드 "면접 질문"의 설명 끝을 "지원자를 누르면 사전 리포트와 만들어진 질문을 보고, 사전 리포트와 질문을 따로 다시 만들 수 있습니다."로 바꾼 것.
  - API 경로 `…/pre-interview-report/regenerate`, 오류 코드 `BRIEF_LOCKED` · `BRIEF_RUNNING`, 응답의 `briefInfo.running` · `locked` · `lockedDate` · `interviews[].briefChanged`(8절 제안 값). 사전 리포트를 만드는 동안 질문 다시 만들기를 막지 않은 것(목업은 서로 기다리지 않는다. 실제에서 순서를 지켜야 하는지는 12절).
- 신입 채용 시즌의 유형(2026-12-14, 18절 11):
  - 등록 팝업에서 처음 골라 둔 유형은 첫 유형(공채)이다. 채워 두는 이름은 "(연도)년 (반기) 신입 (유형) 채용"(예 "2027년 상반기 신입 인턴 채용").
  - 유형 도움말 "에이전트 관리의 신입 유형 가운데 하나를 고릅니다. 이 시즌에 올리는 지원자는 모두 이 유형으로 보고, 이 유형의 에이전트로 질문을 만듭니다."와 올리기 창의 알림 글, 시즌 머리의 설명 줄 "(유형) 지원자 정보를 올려 목록을 만들고, 면접 일정을 올립니다".
  - **등록한 뒤에는 유형을 바꾸지 않는다**(바꾸는 화면 · API가 없다). 잘못 골랐으면 시즌을 지우고 다시 만든다.
  - 견본 시즌의 유형과 이름: 상반기 · 하반기는 공채("2026년 상반기 신입 공채 채용" · "2026년 하반기 신입 공채 채용"), 하반기 추가 채용은 인턴으로 정하고 이름을 "2026년 하반기 신입 인턴 채용"으로 바꿨다(그전 이름 "2026년 하반기 신입 추가 채용").
  - 서버는 사용을 끈 유형으로 등록하는 것을 막는다고 보았다(목업은 신입 유형인지만 본다).
- 채용 시즌 목록의 상태 셀렉트 박스(2026-12-14, 18절 11): 폭 124px(신입 지원자 목록의 예전 유형 셀렉트 박스와 같은 폭), 검색 칸 앞에 둔 것, 첫 값 이름 "상태 전체".
- 신입 채용 시즌의 세 탭(2026-12-14, 18절 2):
  - 질문 탭의 주소 값 `questions`, 아이콘(체크 목록), 탭 이름 "지원자" · "질문".
  - "면접 질문" 카드를 맨 위 띠로 올리지 않고 오른쪽 380px 카드로 둔 것(권장안에는 "맨 위"라고 적었다. 열이 줄어 1366 화면에서도 첫 화면 오른쪽에 보이므로 다른 화면과 같은 배치를 골랐다). 두 카드를 1024px 이상에서 목록 옆에 둔다.
  - 지원자 탭에서 숫자 줄을 뺀 것(지원자 수는 도구 줄 오른쪽 "n명"과 카드에 있다), 질문 탭에서 파일 경고를 뺀 것.
  - 질문 탭의 빈 화면 글과 "지원자 탭으로" 단추, 두 탭의 표 아래 글.
  - 시스템 관리 > 시스템 상태의 안내 글을 "신입 > 채용 시즌 > 질문 탭에서 다시 만들어 주세요"로 바꾼 것.
- "지원자 파일" 카드를 지운 뒤(2026-12-14, 18절 2): 목록 위의 파일 경고 줄을 그대로 둔 것, 지원자 탭의 목록이 폭을 다 쓰게 한 것.
- 지원자 상태 세 칸(2026-12-14, 18절 2): 세 칸의 글과 색(권장안으로 사용자가 맡김), 칸 이름 "사전 리포트"(사용자 말은 "리포트"), 질문 칸을 면접 종류를 합쳐 한 값으로 보이고 모두 만들기 전일 때만 "만들기 전"으로 둔 것, 면접 일정 칸의 "일부 없음", 칸 폭(112px), 도움말 글, 표 아래 글, 값 이름(`briefState` · `scheduleState` · `schedules`).
- 질문 탭의 면접 종류 탭(2026-12-14, 18절 2): "전체" 탭을 두지 않고 첫 면접 종류부터 연 것, 탭 옆의 글("확인 필요 n명" · "만드는 중 n명" · "모두 정상"), 오른쪽 끝 안내 글, 줄의 "다시 만들기"를 그 면접 종류의 질문만(사전 리포트는 그대로) 만들게 바꾼 것, 제목 줄의 한꺼번에 다시 만들기는 사전 리포트를 함께 만드는 그대로 둔 것, 지원자 팝업을 고른 면접 종류부터 여는 것, 주소 값 `kind`.
- 지원자 상세(2026-12-14, 18절 2): 팝업 제목 "지원자 상세", 두 칸을 같은 폭(1 : 1)으로 둔 것, 왼쪽을 "지원자 정보" · "사전 리포트" 두 카드로 나눈 것, 기본 정보 칸의 고르기와 순서(2026-12-14에 "지원자" · "유형"을 빼 네 칸), 면접 일정 글의 모양("12.11 (금) 오후 · A2조"), 머리에 상태 세 배지를 다시 둔 것, 오른쪽 탭 옆 글("질문 n" · "확인 필요"), "확인할 점 하나에 질문 하나" 글, 각주 글, 예상 꼬리 질문을 두지 않은 것, 질문 유형 없이 만든 질문을 "확인할 점 없음"으로 둔 것, 값 이름 `checkPoint` · `half` · `groupCode`, 목업의 확인할 점 글을 질문 유형에서 짓는 방법(9절).
- 지원자 상세의 칸마다 내리기(2026-12-14, 18절 2): 두 칸의 높이 `calc(88vh - 256px)`(팝업의 위아래 줄을 뺀 값), 따로 내리는 너비 기준(1024px 이상), 오른쪽에서 위에 남기는 것(면접 종류 탭 · 결과 줄), 넘기거나 탭을 바꿀 때 맨 위로 돌아가는 것.
- 에이전트 관리 한 화면(2026-12-14, 15절 0): 실제 지원자로 테스트 · 「지원자 정보.항목」 넣기 · 검사 · 판단이 애매하면을 오른쪽 칸에 남긴 것(참고 목업에는 없다), "면접 종류 추가"를 보통 단추로 둔 것(주 단추는 저장 줄의 "저장"), 면접 종류 줄의 배치와 글, 묶음 이름을 묶음 안 첫 이름으로 보이는 것, 떼면 묶음 바로 아래 새 순위로 두는 것, 끌어 놓기 · 줄의 ▲▼를 없앤 것, 저장 줄의 글, 질문 유형 ↔ 생성 설정은 묻지 않고 옮기는 것, 견본의 묶음 · 모자랄 때만을 두 곳에만 넣은 것, 확인하려는 것을 질문 생성 기준 첫 문장에서 지은 것, 공통 적용 규칙 셋의 글, 값 이름(`purpose` · `rank` · `group` · `onlyFill` · `ranks`).
- 에이전트 관리 저장 방식(2026-12-14, 15절 0 "저장 규칙"): 면접 종류 줄을 바로 저장 쪽으로 둔 것(면접 종류 자체의 값이라), 지우기를 저장 때 한 창에서 묻는 것, 지울 것 안내를 탭 맨 위에 두는 것, 이름 · 코드를 한 창에서 함께 고치는 것, 줄 끝 글 "이 줄은 누르면 바로 저장됩니다", 가져온 것의 묶음 이름을 비우는 것, 예전 가져오기 API를 뺀 것.

## 12. 정해지지 않은 것

- ~~신입의 조가 인성 면접인지 직무 면접인지~~ → **정함**(2026-12-03 사용자 결정): 일정 파일을 면접 종류마다 따로 올리고, 면접 종류는 파일을 넣은 칸이 정한다(10절).
- 신입 조 면접 화면(22절 3)에서 더 정할 것: 사내 브라우저에서 항상 위 창을 쓸 수 있는지. 면접 시작 · 종료를 저장하거나 같은 조의 면접위원끼리 나눌지, 면접일에만 시작하게 막을지. 지원자를 고르는 칸을 셀렉트 박스로 할지 지금처럼 이름 단추로 할지. "물었음"과 메모를 저장하거나 같은 조의 면접위원끼리 나눌지.
- 조 면접의 질문 다시 만들기(22절 3): 질문 하나씩도 다시 만들 수 있어야 하는지(지금은 그 지원자의 질문 전부). 이유의 보기를 누가 정하고 고칠 수 있는지(지금 고정 다섯 개). 다시 만드는 횟수에 제한을 둘지. 다시 만든 질문과 이유를 관리자가 볼 수 있어야 하는지(질문 품질을 고치는 데 쓸 수 있다). (경력 사전 리포트도 2026-11-27 같은 방식으로 맞췄다. 22절 5)
- 조 면접의 질문 창(22절 3): 창을 처음 띄울 때(첫 지원자)도 사전 리포트부터 보일지. 지금은 처음 띄울 때는 질문부터, 다른 지원자로 넘어갈 때만 사전 리포트부터다. (2026-11-27 물음)
- 경력의 **면접 방**(면접 중. 22절 10): 기존 목업의 기능을 그대로 가져와 만들었다(2026-11-27). 4차 미팅이 검토하기로 한 "공용 화면 하나 + 면접위원 개인 화면"은 지금 화면에서 "이 노트북의 마이크를 사용"을 켠 한 대가 공용(메인 PC) 구실을 하고 나머지는 듣기 전용으로 들어오는 것으로 갈음했다. 정해야 할 것: 공용 화면과 개인 화면에 보여 줄 것을 따로 나눌지, 실시간 꼬리 질문을 누가 채택하는지(2026-11-27 정함: 추천은 모두가 같이 보고, 채택은 누른 사람의 목록에, 말로 물은 것은 메인의 목록에), 녹음 · 동의 절차(면접 전 사전 동의)를 화면 어디에 둘지, Knox 회의의 소리를 받는 방식(4차 미팅 Q1), 질문 하나에 자동으로 추천하는 횟수를 어디서 정할지(지금 2번 고정), 면접 후 화면에 대화 기록 · 물은 질문 탭을 넣을지(기존 목업에는 있었고 이번에는 넣지 않았다), 면접일이 지나도록 시작하지 않은 면접을 어떻게 보일지.
- **면접위원마다 다시 만든 질문**(22절 3 · 5): 면접위원마다 따로 보는 것은 정해졌다(2026-11-27 사용자 결정. 신입 · 경력). 처음 질문은 페르소나 없이 보인다(에이전트의 기본 페르소나는 2026-12-03에 뺐다. 15절 5). 남은 것: 한 조 · 한 면접에서 면접위원마다 다른 질문을 보게 되는데 누가 어느 질문을 물을지 (경력 면접 방의 "물었음"은 2026-11-27 면접위원마다 따로로 정했다. 22절 10), 신입은 언제부터 다시 만들 수 없는지(지금 면접일 다음 날부터. 경력은 면접 방을 시작하면).
- 면접위원이 신입과 경력 가운데 한쪽만 맡을 때 메뉴를 둘 다 보여 줄지(지금은 늘 둘 다 보이고, 없는 쪽은 "맡은 … 면접이 없습니다"가 나온다). 처음 화면을 면접이 있는 쪽으로 보낼지.
- 면접위원의 권한: 2026-11-27에 정했다(면접 일정으로 저절로 주고 마지막 면접일 + 3일에 회수. 21절 2). 남은 것: 일정에서 빠진 사람의 권한을 바로 거둘지(지금은 앞서 받은 만료일까지 둔다). ~~회수된 사람의 기록을 얼마나 남길지, 같은 사람을 다음 채용에서 다시 넣으면 이어 쓸지~~ → 2026-12-04 DB 대조 점검로 정해졌다: 권한 줄은 지우고 메모 · 다시 만든 질문 · 물었음 표시는 남긴다, 다시 넣으면 권한 줄을 새로 넣는다.
- 이 문서의 절 번호를 다시 매길지: 지운 화면의 절(5 · 6 · 7)을 없애고, 화면별 절(15~22)을 "프로젝트 구조" 뒤로 옮기면 정해 둔 순서(화면 목록 → 구조 → 화면별 절 → 데이터와 API → …)와 맞는다. 번호가 바뀌면 코드 주석과 이 문서 안의 "n절" 표시를 모두 고쳐야 해서 2026-11-27 전체 점검에서는 그대로 두었다.
- 경력 면접위원이 지난 면접의 AI 리포트를 이 시스템에서도 보는지, 메일로만 받는지. 지금은 면접 후 화면에서도 볼 수 있게 만들었다(22절 6).
- 신입 > 면접 일정 탭: 인성 · 직무 면접을 어디서 가르는지(일정 파일에 그 칸이 없다), (화면에서 조의 면접위원 · 지원자를 고치는 것은 2026-11-27에 넣었다. 18절 4) 조의 면접일 · 시간을 화면에서 바꾸거나 조를 만들고 지울 수 있게 할지, 같은 조를 두 사람이 함께 고칠 때 어떻게 할지, 고친 기록을 어디까지 남길지, 같은 날 두 조에 든 면접위원을 막을지(지금은 알리기만 한다), 예전 물음: 화면에서 조 배정을 고칠 수 있게 할지(그때는 메일함 형태만 있다. `idea` 브랜치 배치판의 끌어다 놓기 · 다른 날로 · 다음 문제로는 넣지 않았다), 면접위원이 같은 날 두 조에 든 것을 확인할지.
- 경력(19절): 지원자 정보와 면접 정보를 받는 방식(4차 미팅에서는 뷰 테이블로 받을 수 있는지를 확인하기로 했다. API로 받는다면 누가 만든 어떤 API인지, 인증 키, 부를 수 있는 횟수), 자동으로 가져올지와 그 주기, 가져오다 실패했을 때의 처리(일부만 들어왔을 때), 채용 시스템에서 지워진 지원자를 우리 쪽에서 어떻게 할지, 지원자 정보의 보관 기간과 자동 삭제.
- 경력의 면접 일정(19절 3): 지원자 API가 일정을 어떤 값으로 주는지(면접 종류를 가르는 값, 시각이 있는지 날짜만 있는지, 장소 · 방 코드, 면접위원을 사번으로 주는지). 지원자 한 명의 면접이 몇 건인지(지금은 직무 + 인성 두 건으로 가정). 4차 미팅의 "지원자↔방, 방↔면접위원을 따로 관리"가 경력에도 해당하는지(지금은 면접 한 건에 장소와 면접위원이 함께 온다고 봤다). 일정이 바뀌었을 때 이미 만든 리포트 · 보낸 메일은 어떻게 하는지.
- 경력의 면접 평가(19절 4 ~ 6): 면접이 끝났다는 것을 무엇으로 아는지(지금은 면접 시간이 지나면 끝난 것으로 본다. 실제로는 면접 방을 닫은 때일 수 있다). 다시 시도하는 횟수와 간격(지금 3번 · 10분). 모두 실패해 "확인 필요"로 남은 건을 누가 어떻게 처리하는지(시스템 담당자에게 알림을 보낼지, 화면에 다시 돌리는 단추를 둘지 — 지금은 단추가 없다). 메일의 내용(리포트 전체인지 링크인지), 보내는 주소(녹스 메일인지), 면접위원이 아닌 사람(채용 담당자)에게도 보내는지.
- 신입에도 같은 화면(AI 리포트 · 메일 발송 확인)이 필요한지. 지금은 경력에만 있다.
- 경력의 권한(4차 미팅: 사업부 단위로 관리, 본인 사업부 지원자만 보고 총괄은 전체를 본다): 지금은 관리자 한 가지 역할이 모든 지원부서를 본다. 사업부를 어느 값으로 가를지(지원부서코드인지 그 윗단위인지), 관리자와 사업부의 연결을 어디서 정할지.
- (2026-12-05 정함: "AI 리포트"로 바꿈) 탭 이름 "면접 평가": 내용은 AI 리포트 보기인데 이름에 "평가"가 있다. 이름을 그대로 둘지.
- ~~신입을 여러 회차(채용 시즌)로 나눠 관리할지.~~ → 2026-12-03 나눈다(18절 11).
- 채용 시즌(2026-12-03, 18절 11): 개발팀 명세의 채용(`/recruitments`, `{ id, title, track, startDate, endDate }`)에 합칠지(목업은 신입 화면의 경로 `/new-grad/seasons` 로 따로 두었다), 경력에도 시즌을 둘지(이번에는 바꾸지 않았다), 지운 시즌을 되살릴 수 있게 할지, 시즌 없이 신입 지원자를 읽는 곳(질문 유형 테스트 · 질문 은행)이 어느 시즌을 쓸지, 목록에서 빠진 시즌(마감 후 30일 지남)을 다시 볼 화면이 필요한지, 30일을 관리자가 바꿀 수 있게 할지(코드 관리 등).
- 경력 면접 후의 평가(2026-12-03, 22절 6): ~~경력 인성 면접의 글로벌인재포털 평가 항목~~(2026-12-09에 받음. 10절), AI 리포트에서 "종합의견" 항목을 다른 항목처럼 잘 드러남 · 미흡 · 근거로 나눠 쓸지 한 덩어리 글로 쓸지(AI 리포트에는 이미 "전체 의견"이 따로 있다), 글로벌인재포털의 주소(지원자마다 그 평가 화면으로 바로 가는 주소가 있는지), 적은 평가를 우리 시스템에만 둘지 글로벌인재포털으로 보낼지(보내려면 글로벌인재포털 API가 필요하다), 평가를 언제까지 고칠 수 있게 할지, 항목 아래에 세부 항목(예: 보유역량 FIT > 업무 경험/성과 · 전문지식)을 칸으로 나눠야 하는지, 관리자 쪽(경력 > 면접 평가 탭 · 상세 팝업)의 메일 발송 화면도 뺄지, 면접위원의 경력 목록 각주("만들어지면 메일로도 받습니다")를 고칠지.
- 새로 쓴 낱말의 이름: 평가위원조 · 순번(고객 파일의 "평가조") · 지원자 파일 · 일정 파일 · 올라온 정보.
- 에이전트의 추천 페르소나를 둘지(4차 미팅의 다중 페르소나와 함께 정한다), "쓰는 면접"을 어떻게 보여 줄지.
- 페르소나를 면접에 붙이는 방식(20절): 4차 미팅은 한 면접에 여러 페르소나를 쓰고 면접위원이 각자 로그인해 고르는 안을 검토하기로 했다. 지금은 면접위원이 신입 조 면접 · 경력 면접 전 화면에서 질문을 다시 만들 때 각자 페르소나를 고르고(22절 3 · 5), 고르지 않으면 페르소나 없이 보인다(에이전트의 기본 페르소나는 2026-12-03에 뺐다). 추천을 둘지, 페르소나마다 질문 표현을 어떻게 만들지(기본 질문 세트 + 페르소나별 바뀐 부분)가 정해지지 않았다.
- 사용자와 권한(21절): 4차 미팅은 권한 레이어를 고객이 따로 주기로 했고, 면접위원 권한은 면접 일정에 따라 주고 끝나면 거두며, 경력은 사업부 단위로 가른다고 했다. 지금 화면은 역할 둘(면접위원, 관리자)이다. 면접위원은 면접 일정으로 저절로 들어오고(2026-11-27 결정), 관리자는 손으로 추가한다. 권한 레이어를 받으면 관리자 쪽을 다시 만든다.
- 질문 은행(21절): 4차 미팅은 "좋은 질문 체크는 필수가 아니며 기능만 유지"라고 했다. 분야(SW · AI · HW)를 글자로 받을지 고르게 할지, 경력처럼 에이전트가 많은 쪽에서 에이전트 하나에만 묶는 것이 맞는지.
- 낱말: 페르소나 팝업의 "질문 방식" · "꼬리 질문 방식", AI 모델의 "AI 리포트" · "사전 리포트". (로그인 화면의 "보고서"는 2026-11-27 "리포트"로 고쳤다.)
- 질문 유형 견본 103개의 내용 검토: 채용 담당자가 보고 빼거나 고칠 것, 유형별로 더 넣을 것.
- 대상 조건을 글로 두는 것은 2026-12-02에 정했다(참고 목업 방식, AI가 판단). 남은 것: 「」 안을 화면 이름으로 둘지 저장 키(테이블 · 칸 이름)로 바꿔 저장할지(항목 이름이 바뀌면 글이 끊긴다), AI가 판단한 결과와 근거를 어디에 남길지.
- ~~대상 조건에서 고를 수 없게 할 칸(국적, 학교명, 학교지역, 병역 같은 칸을 질문을 만드는 조건으로 써도 되는지)~~ → 2026-12-04 DB 대조 점검(C-2)로 국적 · 병역 · 학교지역은 뺐다(DB가 저장하지도 AI에 주지도 않는다. 16절 2 · 17절 2). 학교명은 그대로 고를 수 있다.
- 구분 · 유형 · 면접 종류의 고유키 값을 누가 정하는지(고객 채용 시스템의 코드가 있는지). (2026-11-26 물음, 답 없음)
- 유형 이름(신입박사, 기업경력 …)과 개발팀 명세의 ApplicantType 을 어떻게 맞출지. "신입박사"가 구분 "경력"에 드는 것이 맞는지는 사용자가 준 표 그대로 두었다.
- 새 목업의 원본을 개발팀 저장소와 어떻게 주고받을지(지금은 이 저장소의 `frontend/` 에만 있다).
- 면접 질문 확인(18절 9): 자동 생성 작업이 도는 때와 주기(지금 날마다 02:00으로 보인다), 다시 만들 때 이유나 페르소나를 받을지, 질문 하나만 다시 만들 수 있게 할지, 관리자가 다시 만든 것을 면접위원에게 알릴지, 면접위원이 자기 화면에서 다시 만든 질문(신입 조 면접)을 관리자가 볼 수 있게 할지, 4차 미팅의 "신입은 질문 완료 등 상태 관리 제외"와의 관계(이번 것은 진행 단계가 아니라 만들기 결과라서 넣었고, 사용자가 신입 · 경력 둘 다 넣으라고 했다).
- 에이전트의 질문 생성 설정(15절 5. 2026-11-27 넣음)에서 남은 것: 설정을 바꾼 뒤 이미 만든 질문을 다음 자동 생성 때 새 값으로 다시 만들지(지금은 그대로 두고, 화면에서 다시 만들 때만 새 값이 쓰인다), 질문 유형 하나에서 질문을 둘 이상 만들 수 있는지(지금은 하나라서 사용 중인 질문 유형 수가 실제 상한이다), ~~기본 페르소나를 관리자가 질문을 만들 때부터 문장에 입혀 저장할지~~(2026-12-03 기본 페르소나를 빼서 물을 것이 없어졌다)(그 전에는 면접위원 화면에서 표현만 입힌다).
- 지금 부르는 화면이 없는 API 함수를 남겨 둘지 지울지: 지운 화면이 쓰던 `recruitmentApi.list`(`/recruitments`. 채용 시즌을 명세의 채용(Recruitment)으로 본 것과 제안 값 `summary` · `createdAt` · `createdBy` 포함) · `interviewApi.list`(`/interviews`)와 가짜 서버의 그 경로 · 견본 데이터, 개발팀 파일에서 그대로 온 `authApi.me`(`/me`). 모두 명세에 있는 경로라 남겨 두었다(2026-11-27).
- 경력 첨부파일의 글자 추출(19절 11): 꼭 되어야 하는 네 형식(이미지 · PDF · PPT · 워드) 밖에 어떤 형식이 실제로 넘어오는지(한글 파일 등)와 그 형식을 어디까지 지원할지, 추출에 걸리는 시간이 길 때 가져오기 화면을 붙잡을지 뒤에서 돌릴지. (2026-11-27. 사전 리포트를 다시 만드는 때, 추출하는 때, 글자 적음의 기준, 사람이 고치는 기능은 같은 날 정해져 10절로 옮김)
- 면접일이 지난 지원자의 잠금(18절 10. 2026-11-27 계획대로 넣음)에서 남은 것: ~~신입의 면접 일정 파일을 다시 올릴 때 지난 조의 지원자 · 면접위원도 그대로 둘지~~(2026-12-04 DB 대조 점검 C-3으로 그대로 둔다), 잠긴 지원자의 정보를 꼭 고쳐야 할 때 푸는 길이 필요한지(지금은 없다), 다시 가져올 때 채용 시스템에서 지워진 지난 지원자를 언제까지 남길지(보관 기간).
- 경력의 질문이 만들어지는 때: 처리 순서(가져오기 → 추출 → 사전 리포트 → 질문)는 정해졌다. "지원자 정보 가져오기"를 누르면 질문까지 바로 이어서 만들어지는지, 질문은 정해진 때의 자동 작업 때만 만들어지는지. 지금 목업은 질문을 "지난 자동 생성 02:00"에 만든 것으로 보여 준다. (2026-11-27)
- 신입 면접 일정의 보기(카드 · 현황판. 2026-11-27에 넣음. 18절 4): 카드와 현황판에서 조를 눌렀을 때 목록 보기로 가는 것이 맞는지(지금은 간다), 현황판을 신입의 처음 화면으로 할지, 경력의 면접 일정에도 같은 보기를 둘지, 누를 때마다 저장하는 방식에 되돌리기나 고친 기록 보기가 필요한지.
- 신입 면접 질문의 엑셀 내려받기(18절 2. 2026-11-27 넣음)에서 남은 것: 지원자 정보가 든 파일이므로 누가 언제 받았는지 남길지, 받을 수 있는 사람을 관리자로만 둘지, 경력 지원자 · 질문 탭에도 같은 기능을 둘지.
- 에이전트 관리 1대N(15절. 2026-11-27)에서 남은 것: 경력 `career_type` 에 실제로 들어오는 값이 코드인지 글자인지(코드가 아니면 유형 테이블에 "채용 시스템 값" 칸을 둔다), 채용 시스템 API가 주는 **면접 종류 코드의 이름과 값**(지금은 PERSONALITY · JOB 이라고 가정), 유형 자체를 관리자가 더하거나 지울 수 있어야 하는지(지금은 정해진 일곱 유형), 면접 종류를 지울 때 기록을 남길지(지운 표시만 남길지), 신입 일정 파일에 면접 종류 칸이 생기면 조 면접에서 그 면접 종류만 보여 줄지.
- 개발팀 v2 화면에서 함께 들어온 **비교용 · 임시 화면**(23절 4. 2026-11-30): ~~신입 > 면접 일정의 "이전 · 방 배치" · "이전 · 달력" 화면~~(2026-12-03 사용자 지시로 지움. 달력은 "달력" 보기로 옮김)과 카드 보기 2안을 남길지, 질문 창을 "항상 위 창"과 "일반 창" 가운데 어느 쪽으로 할지(고르는 단추는 가짜 데이터 화면에서만 보인다), 면접일이 지난 조에서 "면접 진행"을 막을지(지금은 임시로 눌린다. `GroupRoomPage.vue` 의 `PAST_OPEN`), 조 면접의 "물었음"을 서버에 기록할지(지금은 브라우저 창에만 남는다).
- 신입 면접 일정의 현황판(23절 3): 개발팀 화면은 글자를 0.76rem 아래로 줄이지 않아 칸이 넓고, 날짜가 많으면 표 안에서 가로로 넘긴다(1440 화면에서 10일 가운데 8일이 보인다). 2026-11-27에 글자를 줄여 한 화면에 넣었던 것과 다르다. 어느 쪽으로 할지.
- 쓰는 곳이 없어진 부품 `components/StatStrip.vue`(숫자 줄): 개발팀 화면이 숫자 줄을 화면마다 직접 그리게 바꿔 가져오는 곳이 없다. 개발팀 저장소에 파일이 남아 있어 그대로 두었다. 지울지.
- 페르소나(2026-12-02, 20절 6): 참고 목업의 면접위원 화면 기능(면접 준비 화면에서 질문마다 페르소나 고르기, 모든 질문에 한 번에 적용, 질문 유형과 안 맞는 페르소나 막기)을 가져올지 — 지금은 2026-11-27 결정대로 "질문 다시 만들기" 팝업에서 고른다. 미리보기를 실제로 AI가 만들어 보여 줄지. 견본을 참고 목업의 다섯으로 바꾸면서 빠진 4차 미팅의 고객 예시(압박 검증형, 편안한 대화형)를 되살릴지.
- 질문 유형(2026-12-02, 15절 6): 시스템 계산 값을 서버가 언제 · 무엇으로 계산하는지(군 복무 기간을 공백에서 빼는지, 경력의 재직 중인 회사는 오늘까지로 보는지), 테스트할 지원자를 어느 채용(회차)에서 뽑을지(우리에게는 채용 회차를 고르는 곳이 없다), 테스트 결과를 남길지(지금은 마지막으로 테스트한 글만 남긴다), 쓸 수 없는 항목 · 모호한 표현이 있어도 저장을 허락할지(지금은 한 번 묻고 허락한다), 가져오기에서 다른 유형의 질문 유형까지 보여 줄지.
- 판단 결과(2026-12-03): DB 표만 두었고 목업 화면(관리자 · 지원자 질문 상세의 "질문 유형별 판단 결과")은 아직 없다. 넣을지와 자리는 정하지 않았다. DB 쪽에서 (임시)로 둔 것(대상 조건의 화면 이름과 실제 칸의 짝은 서버 코드에, 시스템 계산 값은 저장하지 않음, 꼬리 질문 추천의 "페르소나의 말투 반영"을 "페르소나 반영"으로 뜻을 바꿈, 쓰고 있는 페르소나를 지울 때의 오류 코드, 면접 종류를 복사할 때 테스트 기록을 지울지)은 `docs/20261201/db-rules.md` 13절에 있다. 꼬리 질문 추천 탭의 스위치 이름은 그 결정에 따라 고친다.
- 코드 관리(2026-12-03, 21절 9): ~~다른 화면을 코드에 잇기~~(**정함 2026-12-06**: 화면이 코드 표의 이름 · 순서 · 배지 색을 읽는다. 10절). **처음 넣을 그룹과 코드**(견본 19개 가운데 무엇을 실제로 넣을지, 빠진 것은 없는지). **질문 은행의 분야 · 분류를 코드에서 고르게 할지**(지금은 직접 적는 칸). 조 면접의 "다시 만드는 이유"를 이 코드에서 읽게 할지와 그 추가 내용(AI에게 주는 지시)을 실제로 프롬프트에 쓸지. **숫자 설정**(권한 만료일 + 3일, 다시 시도 횟수 등)을 어디에서 관리할지. **프로그램이 값을 보고 동작하는 그룹**(면접 상태, 질문 생성 결과 등)에 코드를 더하거나 사용을 끌 때 화면에서 알릴지 · 막을지(**2026-12-06 알리기만 하기로 정함**. 전에는 아무것도 하지 않는다. 더한 코드는 프로그램을 고치기 전에는 쓰이지 않고, 사용을 꺼도 프로그램은 그 값을 계속 쓴다). **코드 그룹의 이름 · 설명 고치기, 그룹 지우기 · 순서 바꾸기**(지금은 더하기만 한다. 이름을 잘못 적으면 고칠 길이 없다). 관리자가 더한 그룹을 어느 화면이 읽어 쓰게 할지.
- 신입 지원자 목록의 검색 줄(2026-12-03, 18절 2): 경력 지원자 목록 · 면접 일정 탭의 도구 줄도 같은 모양(셀렉트 박스)으로 바꿀지. 지원자명 칸에서 접수번호 찾기를 뺄지.
- 고른 질문 다시 만들기(2026-12-03, 18절 9): ~~다시 만드는 이유를 고르게 할지~~(2026-12-04 DB 대조 점검으로 이유를 모두 뺐다), 면접위원 화면에서도 질문을 골라 다시 만들게 할지, 다시 만들기 전 질문을 보여 주거나 되돌릴지(지금은 기록으로만 남는다).
- 질문마다 페르소나(2026-12-09, 22절 3): 질문 하나만 처음 질문으로 되돌리는 기능이 필요한지("처음 질문으로"는 지금 모두 되돌린다). DB 설계에 반영하는 일은 2026-12-09에 끝났다(10절, 22절 3 "DB에 두는 모양"). 같은 날 "시안 ①"(함께 나온 꼬리 질문에도 배지)로 바뀐 화면 표시 규칙도 DB 설계 문서에 들어갔다(설계 파일은 `db-review-20261204` 워크트리에서 아직 커밋 전).
- 사전 리포트와 질문 다시 만들기를 나눈 것(2026-12-09, 18절 9): ~~팝업의 "전체 다시 만들기"를 없앨지~~ → **없앰**(2026-12-09 사용자 결정. 10절). ~~개수 부족 · 대체 질문인 면접 종류에 남긴 "질문 다시 만들기"가 맞는지~~ → **있어야 한다**(2026-12-09 사용자 결정. 사전 리포트와 따로 동작). ~~목록 줄의 "다시 만들기"와 "질문 n명 다시 만들기"도 질문만 만들게 할지~~ → **지금대로 함께 만든다**(2026-12-09 사용자 결정). 사전 리포트를 다시 만드는 동안 그 지원자의 질문 다시 만들기를 막아야 하는지(실제 서버에서는 새 사전 리포트가 끝난 뒤에 질문을 만들어야 새 내용을 읽는다). 사전 리포트를 다시 만들 때 예전 사전 리포트를 남겨 둘지(지금은 덮어쓴다고 알린다). DB 설계에 반영하는 일(사전 리포트만 만드는 작업의 기록)은 DB 설계 세션에 알렸다.
- ~~신규 채용(2026-12-03, 18절 2)~~: 채용 시즌으로 바뀌어 주석 처리해 아래는 지금 묻지 않는다. 지워진 면접 일정이 어느 채용의 것인지 가르는 방법(조 코드와 삭제일로 잇는데, 같은 날 신규 채용을 두 번 하면 삭제일이 같다), 지운 지원자와 같은 접수번호가 다시 올라올 때의 처리, 누가 언제 지웠는지의 기록과 되살리기, 지운 지원자와 일정의 줄을 언제까지 둘지(개인정보 보관 기간), 경력에도 둘지(`db-rules.md` 13절 30 ~ 34번).
- ~~지원자 파일 · 일정 파일의 올릴 범위(2026-12-03, 18절 2 · 4)~~ → 2026-12-14에 지원자의 유형을 시즌이 정하게 되어(10절) 아래는 묻지 않는다: 기본사항이 아닌 일곱 파일에도 유형 값이 있는지(있다고 보았다), 일정 파일에서 유형을 정할 수 없는 줄의 처리(`db-rules.md` 13절 35 · 36번).

## 13. 기존에서 가져온 것 · 가져오지 않은 것

**개발팀 저장소(`interview-frontend`, 커밋 `04c195c`)에서 가져온 것**

| 무엇 | 바꾼 것 |
|---|---|
| 설정: `tailwind.config.js` `postcss.config.js` `.eslintrc.cjs` `jsconfig.json` `index.html` `.npmrc` `.env.mock` `.env.development` `.env.production` | 없음 |
| `package.json` | 이름, 주차별 목업 · 테스트 명령을 빼고 `build:mockup` 을 넣음. 도구 버전은 같다 |
| `vite.config.js` | 주차별 목업 부분을 빼고 결과 파일 이름 · 위치를 바꿈 |
| `src/main.js` `App.vue` `styles/main.css` `api/http.js` `lib/format.js` `lib/poll.js` | 없음 |
| `components/EmptyState` `StatusBadge` `Toasts` `SystemStatusChip` `ToggleSwitch` | 없음 |
| `components/SystemStatusPanel.vue` | 세 칸으로 그릴 때 남는 칸을 빈 칸으로 채움 |
| `features/admin/PersonaPage.vue` | 20절(`features/personas/PersonaPage.vue` 로 옮김) |
| `features/admin/AdminTabs.vue` `ModelPage.vue` `SystemStatusPage.vue`, `features/bank/QuestionBankPage.vue` | 21절(`features/admin/AdminHead.vue` `ModelsTab.vue` `SystemStatusTab.vue` `QuestionBankTab.vue`) |
| `components/Modal.vue` | `maxWidth` 속성을 보탬 |
| `components/AppShell.vue` | 메뉴 목록, 역할 이름, 신입/경력 탭과 "달라진 것" 단추 뺌 |
| `features/auth/LoginPage.vue` | 계정 설명 "면접위원", 로그인 뒤 역할의 처음 화면으로, "달라진 것" 단추 뺌 |
| (지움) `features/today/TodayPage.vue` | 6절. 가져와 고친 뒤 2026-11-26 메뉴에서 뺐고 2026-11-27 파일을 지웠다 |
| `stores/auth.js` | `home` 보탬 |
| `stores/ui.js` | 테마와 알림만 남김 |
| `lib/labels.js` | 쓰는 표만 남기고(쓰지 않는 `INTERVIEW_MODE` · `JOB_STATUS` · `isEnded` · `short` 값은 2026-11-27에 지움) `EVALUATING` 을 "완료"로, `ROLE`(+ 배지 색) · 자동 작업의 상태 표 `REPORT_JOB` · `MAIL_JOB` · `REPORT_STATE`(19절 6), ~~질문을 다시 만드는 이유 `REGEN_REASON`(22절 3)~~(2026-12-04 뺌) 보탬 |
| `api/index.js`, `mocks/server.js`, `mocks/data.js` | 같은 구조로, 가져온 화면이 쓰는 것만 |
| `features/room/RoomPage.vue` `QuestionTreePane.vue` `TranscriptPane.vue` `CandidateBrief.vue`(→ `ApplicantBrief.vue`. 2026-11-27 사전 리포트 카드로 바꾸고 지움) | 22절 10. 11/18 회의를 반영한 배치만 가져옴. 평가 · 대면/화상 · 시연용 설명 띠 · 질문 직접 추가를 뺌, 용어 |
| `features/room/use-room.js` `room-state.js` | 추천한 꼬리 질문의 출처, 미리 만든 예상 꼬리 질문을 채택하면 숨겨 둔 질문을 보이게 하는 것, 같은 답에 온 두 추천을 함께 두는 것 |
| `features/room/room-socket.js` | 고쳐서 (가짜 소켓에 주소를 넘겨 마이크를 청하는지 알린다. 2026-11-27) |
| `features/room/use-microphone.js`, `public/audio/pcm16-worklet.js` | 그대로 |
| `mocks/socket.js` | 대본을 그 면접의 질문과 지원자 견본으로 만듦, 추천 규칙을 기존 목업대로, 멈춤 · 배속 뺌 |
| `lib/labels.js` 의 `SPEAKER` · `SPEAKER_METHOD` | "면접관" → "면접위원". 추천의 출처 표 `FOLLOW_UP_ORIGIN` 을 보탬 |

**기존 목업(`interview-mockup-2026-w53.html`) · 기존 문서에서 가져온 것**

| 무엇 | 어떻게 |
|---|---|
| 채용 시즌 목록의 모양과 글자 | 압축된 코드를 읽어 `.vue` 파일로 새로 씀(5절. 2026-11-27 화면 파일을 지움). 기존 문서 A2 2) |
| 오늘 화면의 "지난 면접", 신입 · 경력 합치기, "N건 모두 보기" | 개발팀 원본에 얹음(6절. 2026-11-27 화면 파일을 지움. 구성은 면접위원 > 신입 · 경력 화면이 이어받았다). 기존 문서 A3 4) |
| 목록 도구 줄의 검색 칸 · 탭 · 이름 배지 | 부품으로 만듦(`SearchBox` `FilterTabs` `NameChips`) |
| 견본 이름과 시각 | 화면에 보이던 값을 옮김 |
| 페르소나 메뉴(시스템 관리와 따로 된 메뉴, 화면 구성, 견본 다섯 개, 팝업의 칸) | 개발팀 원본 파일에 기존 목업의 구성을 얹음(20절). 기존 문서 A5 |
| 시스템 관리의 탭 넷(사용자와 권한, AI 모델, 시스템 상태, 질문 은행)과 머리 | 개발팀 원본 파일에 기존 목업의 구성을 얹음(21절). 기존 문서 A4 |
| 사용자와 권한 화면(숫자 줄, 목록, 역할 바꾸기 팝업, 사번으로 찾아 추가하는 팝업, 규칙, 인사 정보 견본 네 명) | 개발팀 원본에 없어 압축된 코드와 캡처를 보고 `.vue` 파일로 새로 씀(21절 2). 기존 문서 A4 2) |
| 질문 은행의 "질문마다 에이전트 하나" | 개발팀 원본에 얹음(21절 5). 기존 문서 A4 5) |
| 예전 목업의 면접위원 "오늘" 화면의 구성(제목 줄의 숫자, 맨 위 "다음 면접" 카드, 오늘 일정, 다가오는 면접, 지난 면접, "N건 모두 보기") | 개발팀 원본을 고친 `features/today/TodayPage.vue`(2026-11-27 지움)를 본보기로 신입용 · 경력용 두 화면으로 나눠 씀(22절). 기존 문서 A3 4) |
| 면접 방의 "질문 화면"(녹음을 쓰지 않는 면접) 구성: 왼쪽 지원자 요약, 가운데 질문과 예상 꼬리 질문(가지), 질문을 누르면 "물었음", "물은 수 / 전체", "남은 것만". 사전 리포트의 "핵심" · "확인할 점" · "이력" · "제외한 항목" | 구성을 보고 조 단위 화면으로 새로 씀(22절 3). 기존 문서 A3 5) · 6) |
| 면접 방의 "면접 시작"과 "질문 창(항상 위 창)": 시작하면 질문과 꼬리 질문만 작은 창(기존 목업은 440 × 720. 새 목업은 가로 440, 세로는 화면 높이의 80%)으로 띄움, 크롬 · 엣지는 항상 위 창 · 그 밖은 일반 팝업, 떠 있는 동안 본문의 점선 안내와 "이 화면으로 되돌리기", "질문 창 띄우기 / 되돌리기", 팝업이 막혔을 때의 알림 | 방식과 글을 가져와 조 면접 화면에 맞춰 새로 씀(22절 3, `lib/floatWindow.js`). 기존 문서 A3 6) |
| 면접 준비 = 사전 리포트 화면의 구성(세 화면 공통 머리와 단계 표시, 면접 페르소나 카드(2026-11-27 사용자 결정으로 빼고 "질문 다시 만들기"로 바꿈. 22절 5), 사전 리포트, 준비된 질문과 예상 꼬리 질문), 페르소나에 맞춰 질문 표현을 바꾸는 규칙(개발팀 `mocks/data.js` 의 `PERSONA_REWRITE`) | 개발팀 원본 `features/interview/PrepPage.vue` 의 구성을 보고 새로 씀(22절 5). 기존 문서 A3 1) · 5) |
| 질문 생성 탭의 생성 결과(정상 · 개수 부족 · 대체 질문 · 실패 · 만들기 전)와 "확인 필요", 줄의 "다시 만들기", "확인 필요 n명 다시 만들기", 질문 잠금(면접일부터), 지워지는 질문이 있을 때만 묻는 것. 예전 목업의 지원자 팝업의 질문 탭(면접 고르기, 결과 안내, 질문 목록)과 이전 / 다음 | 구성과 규칙을 가져와 지원자 · 질문 탭에 맞춰 `.vue` 로 새로 씀(18절 9). "전체 질문 만들기", 질문 하나만 다시 만들기, 페르소나 고르기, 생성 현황 줄(면접마다 한 칸), 지원서 · 일정 · 평가 탭은 가져오지 않음. 기존 문서 A2 7) · 10) |
| 면접 방(녹음을 쓰는 면접)에서 기존 목업이 개발팀 원본에 더한 것: 면접일에만 시작, 꼬리 질문 추천 규칙(한 번에 n개 · 질문 하나에 자동으로 m번 · 출처 배지 "미리 만든 질문" / "답변에서 만듦" · 앞서 추천한 것은 숫자 없이 남음 · "꼬리 질문 지금 만들기"는 m과 상관없음), 아래 안내 글, 질문 창에 들어가는 것(머리 · 경고 줄 · 질문 칸 · 알림), 늦게 들어왔을 때의 안내 줄, 다른 면접위원이 종료했을 때 넘어가기 | 개발팀 원본 파일에 얹음(22절 10). 기존 문서 A3 6) |
| 예전 목업의 면접 후 화면의 리포트 탭(한 줄 제목, 전체 의견, 항목별 정리, 근거 인용) | 관리자 팝업과 같은 부품으로 그림(22절 6). 기존 문서 A3 7) |
| 일정 관리 탭의 경력 쪽 구성(숫자 줄, 검색 + 면접일 탭, 날짜마다 머리 줄을 둔 표, 오른쪽 "채용 시스템에서 가져온 일정" · "일정이 없는 …" 카드, "보기만 한다"는 안내) | 캡처와 기존 문서를 보고 `.vue` 파일로 새로 씀(19절 3). 기존 문서 A2 8) |
| 면접 평가 탭의 구성(숫자 줄, 검색 + 상태 탭, 왼쪽 목록, 오른쪽 설명 카드, 줄을 누르면 팝업), 지원자 팝업의 머리(첫 글자 타일 + 이름 + 배지), 면접 후 화면의 리포트 가운데 한 줄 제목 · 전체 의견 · 항목별 정리 · 근거 인용 | 구성만 가져와 내용을 AI 리포트 · 메일 발송으로 바꿈(19절 4 · 5). 기존 문서 A2 9) · 10), A3 7) |
| 에이전트 목록 · 상세의 머리 · 질문 준비 탭 · 질문 유형 팝업 · 꼬리 질문 추천 탭 · 리포트 작성 탭 · 설정 가져오기 카드 | 압축된 코드를 읽어 `.vue` 파일로 새로 씀(15절). 기존 문서 A1 2) · 4) · 5) · 6) · 7) · 8) |
| 대상 조건의 지원자 정보 여덟 가지 | 이름과 개수는 기존과 같다. 항목은 기존 목록을 버리고 신입 지원자 DB 구조(16절)의 칸으로 바꿈 |
| 지원자 등록 탭의 구성(왼쪽 목록 + 오른쪽 업로드 카드), 신입 견본 지원자 12명의 이름 · 접수번호 · 직군 | 기존 목업을 보고 `.vue` 파일로 새로 씀(18절). 기존 문서 A2 6) · 8) |
| 엑셀 올리기 팝업의 모양(끌어다 놓는 자리, 파일 목록, 결과) | 개발팀 `components/UploadDialog.vue` 를 보고 새로 씀. 파일마다 정보를 고르는 부분은 새로 넣음 |
| 면접 일정의 "달력" 보기(2026-12-03) | 비교용 "이전 · 달력"(개발팀 `features/admin/CalendarPage.vue` 를 고친 것)의 모양(선이 이어진 월 달력, 몰린 날일수록 진한 칸, 오른쪽에 고른 날의 방(조)을 한 줄씩, 누르면 순번대로)을 가져와 지금 일정으로 새로 씀. 상태 막대 · 일정이 안 잡힌 면접 · 임의로 붙인 방과 시각은 가져오지 않음 |

**`idea` 브랜치에서 가져온 것**(사용자가 고른 것만)

| 무엇 | 어떻게 |
|---|---|
| 면접위원 매칭 탭 배치판 A안의 형태: 숫자 줄, 날짜 띠, 왼쪽 조 목록, 오른쪽 고른 조 | 캡처를 보고 `.vue` 파일로 새로 씀(18절 4). 형태만 가져오고 고치는 기능은 가져오지 않음(2026-11-27에 넣은 조 고치기는 단추로 고치는 것으로 새로 만들었다). 원래 글: 형태만 가져오고 고치는 기능은 가져오지 않음 |

**가져오지 않은 것**

- 개발팀 원본: 지원자 목록 · 상세, 면접 전 · 후(면접 중인 면접 방은 가져왔다. 다만 예전 세 칸 배치 `QuestionPane.vue` · `AssistPane.vue`, 시연용 설명 띠 `DemoGuide.vue` · `mocks/demo.js`, 단위 테스트 `room-state.test.js` 는 가져오지 않았다), 진행 현황, 관리(운영 현황, 등록 · 매칭, AI 품질, 면접위원 편차, 일정 달력), 면접에서 페르소나 고르기(`PersonaPicker.vue`, `PUT /interviews/:id/persona`)와 페르소나의 추천, 질문 은행의 "은행에 담기"(`POST /question-bank/from-question/:id`), AI 모델 · 시스템 상태의 "AI 참고 평가", 주차별 목업 장치(`lib/features.js`, `mocks/changelog.js`, `DemoChangelog`), 테스트.
- 기존 목업: 채용 시즌 목록 · 등록, 채용 시즌 상세의 머리(단계 숫자 줄) · 면접 관리 · 질문 생성 · 면접 평가 탭, 지원자 등록 탭의 질문 · 면접 · 평가 열과 "면접별 진행" 카드, 일정 관리 탭의 시간 · 장소 · 질문 열과 경고, 지원자 팝업. 페르소나 가운데 "추천하는 에이전트" 열과 "에이전트별 추천 페르소나" 카드. 면접위원 화면 가운데 신입 · 경력을 합친 "오늘", 평가 대기 · "평가를 기다리는 면접" · "평가 제출함", 사전 리포트 상태 배지, 대면 / 화상 표시, "질문 바뀜" 배지. 사전 리포트 가운데 추천 페르소나와 "다른 페르소나" 확인 창, 리포트 다시 만들기, 질문 다시 만들기 · 전체 다시 만들기 · "기본 질문으로 되돌리기", 지원서 팝업. 면접 후 가운데 "내 평가"(점수 · 등급 · 제출), 질문 피드백, 대화 기록 · 물은 질문 탭, AI 참고 평가, 리포트 다시 만들기. 질문 화면 가운데 진행 시간, 내 메모, 면접일에만 시작하게 막는 것, 시작 전 안내 카드, 늦게 들어왔을 때의 "질문 창을 띄울까요?" 안내. 일정 관리 탭 가운데 "일정 다시 가져오기" 단추, 질문 상태 열, "3일 안에 질문이 준비되지 않은 면접" 경고, 줄을 누르면 뜨는 지원자 팝업. 면접 평가 탭 가운데 종합 등급 · 평가 완료/대기, 면접위원이 적은 평가와 AI 참고 평가, 리포트의 주요 문답 · 역량별 분석 · 이력 확인 · 다음 차수에서 확인할 점 · 리스크 · 다시 만들기. 시스템 관리 가운데 사용자와 권한의 "앞으로 맡은 면접" 열과 그 경고, AI 모델 · 시스템 상태의 위쪽 막대 경력 / 신입 탭, 숨겨 둔 탭 여섯(운영 현황, AI 품질, 등록, 일정 달력, 면접위원 편차, 면접 페르소나), 확인용 표시(`data-user-row` 등). 에이전트 관리 가운데 에이전트 등록 화면, "정보 고치기" 팝업, 추천 페르소나, "쓰는 면접", 평가 항목이 평가 양식 · AI 참고 평가에 쓰인다는 부분, 견본 에이전트 4개와 그 질문 유형.
- 기존 문서의 지난 기록(B부) 전부.
- `idea` 브랜치의 제안 가운데 위에 적지 않은 것: 배치판의 고치는 기능(끌어다 놓기, 다른 날로, 조 고르기, 다음 문제로, 배정 안 됨 묶음), 달력 · 관제 보기, 조별 · 지원자별 · 면접위원별 탭, 엑셀 붙여넣기, 조 진행 화면, 다중 페르소나 등.
**참고 목업(사용자가 올린 `dsinterview_mockup.html` 12/2판)에서 가져온 것 (2026-12-02)**

- 페르소나 메뉴의 기능 전부(20절): 쓰이는 규칙 다섯 줄, 목록, 견본 다섯과 글, 편집 칸(설명 · 면접 스타일 · 질문 길이 · 꼬리 질문 가이드 · 지침 · 사용), 형용사 안내, 견본에서 시작하기, 미리보기, 나란히 비교, 어느 페르소나든 삭제, 색 자동, 다시 만든 질문의 견본 문장 규칙. 모양은 우리 부품과 배치로 다시 그렸다.

- 질문 유형의 기능 전부(15절 5 · 6): 대상 조건을 글로 적고 「지원자 정보.항목」을 커서 자리에 넣기, 항목 목록(검색, 값 종류, 지원자당 1개 · 여러 건), 시스템 계산 항목, 쓸 수 없는 항목 · 모호한 표현 검사와 고르면 문장을 붙이는 단추, 날짜 계산 안내, 판단이 애매하면, 실제 지원자로 테스트(다시 뽑기 · 번호로 넣기 · 비율 경고 · 근거), 4단계 팝업(새로 만들 때 차례로, 고칠 때 바로 옮기고 어디서든 저장), 저장 전 확인, 목록의 상태 배지(모든 지원자 · 수정 필요 · 기준 확인 필요 · 테스트 안 함) · 끌어서 순서 · 스위치 · 삭제, 질문 유형 추가 창(새로 만들기 · 다른 면접 종류에서 가져오기).

**참고 목업에서 가져오지 않은 것**

**참고 목업 v4(2026-12-14, 에이전트 관리)에서 가져온 것**: 한 화면 구조(구분 · 유형 칩 · 면접 종류 탭 · 하위 탭), 오른쪽 칸에서 바로 고치기, 확인하려는 것, 같은 순위 묶음(위와 묶기 · 떼기 · 묶음 이름 · 묶음 ▲▼), 모자랄 때만, 모든 질문 유형에 공통 적용 상자, 질문을 만드는 규칙 창, 생성 설정 탭, 아래 저장 줄. **가져오지 않은 것**: 첫 질문 추천(적합도 상위 3개), 페르소나별 질문을 함께 만드는 규칙, 참고 목업의 견본 질문 유형, 직무 지식 목록 탭과 그 목록으로 질문을 만드는 질문 유형(한 번 넣었다가 같은 날 사용자 지시 "직무 지식 목록 탭은 빼자"로 뺐다)(15절 0).

- 질문 유형 쪽: 채용 유형 목록(첫 화면) · 채용 유형 등록 · 삭제(우리는 에이전트 목록이 있다), 테스트할 채용 고르기(우리에게 채용 회차가 없다. 2026-12-03부터 신입에는 채용 시즌이 있다. 12절), "항목 설명은 데이터 연결에서 관리"(DB 이름을 화면에 내지 않는다. CLAUDE.md 5장), 해당하는 예 · 해당하지 않는 예(참고 목업 화면에 칸이 없다), 다른 채용 유형으로 복사, 오른쪽 "질문 생성 설정은 채용 관리에서" 카드(우리는 이 탭에서 정한다), 낱말 "유형명" · "기본 질문" · "이력서 항목" · "수험번호" · "LLM".
- 면접위원 화면의 질문마다 페르소나 고르기 · 모두 적용 · 안 맞는 조합 막기(12절), 페르소나 지도, 채용 단위 고정, 채용 유형별 기본 페르소나, 목록 안에서 펼쳐 고치는 모양, 낱말 "면접관 유형" · "평가 항목" · "LLM".

**새로 쓴 것 (2026-12-03)**

- 시스템 관리 > 코드 관리(`features/admin/CodesTab.vue`, `mocks/codes.js`): 개발팀 원본 · 기존 목업 · 참고 목업 어디에도 없는 화면이라 가져온 것이 없다. 모양만 시스템 관리의 다른 탭(사용자와 권한 · 질문 은행)을 따랐다. 견본의 이름과 색은 `lib/labels.js` 의 표에서 읽는다.


## 14. 변경 기록

| 날짜 | 내용 |
|---|---|
| 2026-11-26 | 새 목업과 새 문서를 만듦(처음에는 기존 목업 파일을 복사해 고치는 방식). 로그인, 공통 틀, 관리자 메인(지원자 관리 목록), 면접위원 메인(오늘, 평가 부분 뺌), "아직 없는 화면" |
| 2026-11-26 | Vue 3 전환을 고려해 새 목업을 실제 Vue 3 프로젝트(`frontend/`)로 다시 만듦. 개발팀 `interview-frontend` 와 같은 도구 · 구조 · 규칙. 같은 화면 넷을 원본(.vue)으로 옮기고 목업 파일을 원본에서 묶어 냄. 채용 시즌을 채용(Recruitment)으로 맞춤. 문서에 2절(프로젝트 구조와 전환)을 넣음 |
| 2026-11-26 | 커밋 전 검토: 3절에 알림, 브라우저에 남기는 것, 로그인 시간이 지났을 때, 주소 형식을 보탬 |
| 2026-11-26 | 모든 메뉴를 지움: 왼쪽 메뉴의 "오늘" · "지원자 관리"를 빼고 두 화면을 주소에서 뺌. 로그인 뒤에는 빈 첫 화면(`/`). 원본 파일은 남김. 1 · 3 · 5 · 6 · 7 · 10 · 11 · 12절 |
| 2026-11-26 | 관리자 메뉴 다섯 개를 넣음(신입, 경력, 에이전트 관리, 페르소나, 시스템 관리). 화면은 자리 화면. 관리자의 처음 화면은 "신입". 자리 화면이 메뉴 이름을 제목으로 보여 주게 고침. 1 · 3 · 7 · 10 · 11 · 12절 |
| 2026-11-26 | 에이전트 관리 목록을 만듦(15절): 등록 단추 없음, 열 여섯 개, 견본 14줄, 검색과 구분 탭. API 제안 `GET /agents`, 유형의 새 값 `CAREER_PHD`. 1 · 7 · 8 · 9 · 10 · 11 · 12절 |
| 2026-11-26 | 모양 통일(사용자 지적 "UI가 안 예쁘고 통일성이 없다"): 구분 배지 `TrackBadge`, Y · N 배지 `YnBadge` 를 만들어 모든 화면에 씀, 에이전트 목록의 열 폭을 정하고 빈 값을 "질문 유형 없음"으로, 페르소나 · 시스템 관리 메뉴 아이콘을 기존 목업과 같게. 2절에 "모양을 통일하는 부품"을 넣음. 3 · 11 · 15절 |
| 2026-11-26 | 에이전트 상세를 가져옴(15절): 머리(두 스위치), 질문 준비 탭, 질문 유형 추가 · 수정 · 지우기 팝업, 꼬리 질문 추천 탭(테스트, 설정 가져오기). 리포트 작성은 탭만. 목록의 줄을 상세로 잇고 화살표 열과 아래 글을 넣음. API 제안 `/agents/:id…` 13개. 부품 `CardHead` `ToggleSwitch` `NumberStepper`, `Modal` 의 `maxWidth`. 1 · 2 · 8 · 9 · 10 · 11 · 12 · 13절 |
| 2026-11-26 | 에이전트 견본의 면접 AI 사용 여부를 신입 N · 경력 Y로 바꿈(사용 여부는 모두 Y 그대로). 10 · 15절 |
| 2026-11-26 | 신입 지원자 DB 구조를 받음: 원문을 `docs/schema-newgrad-applicant.sql` 에 두고 16절에 풀이를 씀. 질문 유형 팝업의 지원자 정보 · 항목 고르기를 이 구조로 바꿈(키로 저장, 한글 이름으로 표시). 9 · 10 · 11 · 12 · 13 · 15절 |
| 2026-11-26 | 기본사항에 유형 칸(`applicant_type`)을 더함. 신입 에이전트 6개에 질문 유형 견본 44개를 넣음(`mocks/question-types.js`). 목록의 질문 유형 열에 이름이 나온다. 10 · 11 · 12 · 15 · 16절 |
| 2026-11-26 | 경력 지원자 DB 구조를 받아 적용함: 원문을 `docs/schema-experienced-applicant.sql` 에 두고 17절에 풀이를 씀. 질문 유형 팝업의 지원자 정보 · 항목과 예시 글이 에이전트의 구분(신입 · 경력)에 따라 달라짐. 9 · 10 · 11 · 12 · 15절 |
| 2026-11-26 | 경력 에이전트 8개에 질문 유형 견본 59개를 넣음(모두 103개). 10 · 11 · 12 · 15 · 17절 |
| 2026-11-26 | 경력유형 칸이 유형이라는 것을 사용자가 확인함. 10 · 11 · 12 · 17절의 "해석" 표기를 고침 |
| 2026-11-26 | 리포트 작성 탭을 가져옴: "평가 항목"을 "리포트 항목"으로 바꾸고 AI 리포트에만 쓰는 것으로 정리. 리포트 항목 · 작성 기준 · 예시 · 설정 가져오기. API 제안 `/agents/:id/report` 3개. 1 · 10 · 11 · 12 · 13 · 15절 |
| 2026-11-26 | 커밋 전 검토: 2절 폴더 설명에 새 파일을 보탬, 15절에 상세의 공통 동작(읽는 동안의 표시, 저장하지 않고 떠날 때, 실패했을 때)을 보탬, 9절에 저장하지 않고 떠날 때와 질문 유형 견본의 차이를 보탬 |
| 2026-11-26 | 신입 화면을 만듦(18절): 탭 둘. 지원자 · 질문 탭에서 엑셀 파일 8개를 올리면 테이블 8개에 들어가고 지원자 목록이 나온다. 면접 일정 탭에서 엑셀 파일 2개를 올리면 평가위원조마다 지원자와 면접위원이 묶여 나온다. 올리기 팝업, `Pager`. API 제안 `/new-grad/…` 6개. 1 · 2 · 7 · 8 · 10 · 11 · 12 · 13절 |
| 2026-11-26 | 신입 견본을 200명으로 늘림: 지원자 200명(8개 테이블 모두), 면접 일정 이틀 × 20조 × 5명, 면접위원 60명. 지원자 목록이 네 쪽으로 나온다. 면접 일정 표를 면접일 머리 줄 + 한 줄짜리 조로 고침. 10 · 11 · 18절 |
| 2026-11-26 | 신입 > 면접 일정 탭을 메일함 형태로 바꿈(형태만): 숫자 줄, 날짜 띠, 왼쪽 조 목록(확인 필요 · 준비됨), 오른쪽 고른 조의 지원자 · 면접위원. 예전의 조별 표와 오른쪽 "일정 파일" 카드는 없앰. 부품 `StatStrip` 보탬. API와 데이터는 그대로. 1 · 2 · 10 · 11 · 12 · 13 · 18절 |
| 2026-11-26 | 신입 면접 일정 견본을 면접일 10일 × 하루 9조(모두 90조)로 바꿈. 지원자 200명은 그대로(하루 20명, 조마다 2~3명), 면접위원 파일 270행. 화면은 그대로. 10 · 11 · 18절 |
| 2026-11-26 | 신입 > 면접 일정: 고른 조에서 면접위원을 위로, 지원자를 아래로 옮김. 10 · 18절 |
| 2026-11-26 | 신입 견본 지원자를 450명으로 늘림(8개 테이블 모두). 면접 일정은 10일 × 9조 × 조마다 5명이 됨. 지원자 목록은 아홉 쪽. 10 · 11 · 18절 |
| 2026-11-26 | 질문 유형 팝업의 대상 조건을 바꿈: 말로 적고 "AI 해석"을 누르면 AI가 해석한 기준(해석 문장, 판단 방식, 참고할 지원자 정보)이 나온다. 전에 직접 고르던 지원자 정보 · 항목 · 조건은 "고치기" 안으로 옮김. 데이터에 `rule` · `interpretation`, API에 해석 요청, 견본 103개에 대상 조건과 해석을 보탬. 2 · 9 · 10 · 11 · 13 · 15절 |
| 2026-11-26 | 질문 유형 팝업을 3단계로 나눔(무엇을 물을까 → 누구에게 물을까 → 마무리): 단계 줄, "이전" · "다음", 저장할 수 없을 때 "n단계로". 입력 칸과 데이터 · API는 그대로. 10 · 11 · 13 · 15절 |
| 2026-11-26 | 경력 화면을 만듦(19절): 탭 셋(지원자 · 질문, 면접 일정, 면접 평가)의 틀과 지원자 · 질문 탭. "지원자 정보 가져오기"로 경력 지원자 DB의 테이블 7개를 채우고 지원자 목록을 본다. 견본 60명. 면접 일정 · 면접 평가 탭은 아직 안내만 있다. 1 · 2 · 7 · 8 · 10 · 11 · 12 · 19절 |
| 2026-11-26 | 전체 점검: 화면이 부르는 요청과 가짜 서버 경로, 주소, 문서의 화면 · 파일 이름을 대조하고 모든 화면을 1024 · 1366 · 1440px과 어두운 화면으로 열어 봄. 신입 · 경력의 지원자 목록이 1024~1400px에서 찌그러지는 것을 고침(1400px보다 좁으면 오른쪽 카드를 아래로). 18 · 19절 |
| 2026-11-27 | 질문 유형 추가 · 수정 팝업을 2026-11-26의 두 변경(대상 조건을 말로 적고 AI 해석, 3단계) 전으로 되돌림: 한 화면에서 지원자 정보 · 항목 · 조건을 직접 고른다. 데이터의 `rule` · `interpretation`, 해석 요청 API, `mocks/interpret.js`, `lib/labels.js` 의 판단 방식 표를 뺌. 질문 준비 탭 목록의 셋째 줄도 전과 같다. 2 · 9 · 10 · 11 · 13 · 15절 |
| 2026-11-27 | 페르소나(20절)와 시스템 관리(21절)를 기존 목업에서 가져와 만듦. 페르소나: 목록 · 사용 스위치 · 추가 · 수정 · 지우기(추천은 뺌). 시스템 관리: 탭 넷(사용자와 권한, AI 모델, 시스템 상태, 질문 은행). 견본(페르소나 5, 인사 정보 4, 모델 4 · 작업 5, 질문 은행 8), API 13개, 역할 배지 색. 자리 화면이 나오는 곳이 없어짐. 시스템 상태 견본의 "보고서"를 "리포트"로. 1 · 2 · 7 · 8 · 9 · 10 · 11 · 12 · 13절 |
| 2026-11-27 | 경력의 면접 일정 탭과 면접 평가 탭을 만듦(19절 3 ~ 6). 면접 일정: 지원자 정보를 가져올 때 함께 들어온 일정을 날짜별로 봄(보기만). 면접 평가: 끝난 면접마다 AI 리포트와 메일 발송 작업의 상태, 줄을 누르면 상세 팝업(리포트 내용 + 면접위원별 메일). 리포트 · 메일은 자동 작업이고 실패하면 다시 시도한다. 견본 면접 일정 112건, API 3개, 작업 상태 표 3개(`lib/labels.js`). 자리 안내 `NotYetTab.vue` 는 지움. 1 · 2 · 10 · 11 · 12 · 13 · 19절 |
| 2026-11-27 | 면접위원의 직급을 지움: 신입 면접 일정의 면접위원 줄에서 직급명을 빼고(견본 · 응답의 `rank` 도 뺌), 경력 면접 일정 견본의 면접위원 이름에서 "상무" · "전무"를 뺌. 10 · 18 · 19절 |
| 2026-11-27 | 경력 면접 일정 견본의 장소 이름을 건물 · 호실로 바꿈("직무 C1" · "임원 C1" → "A동 301호" · "B동 501호"). 장소 열 폭 110px. 10 · 11 · 19절 |
| 2026-11-27 | 커밋 전 검토: 2절에 회색 점 배지와 1400px 배치 기준을 보태고, 13절의 `lib/labels.js` 줄에 새 표를 적음 |
| 2026-11-27 | 면접위원 메뉴 둘(신입, 경력)과 각 메뉴의 첫 화면을 만듦(22절). 신입: 내가 들어가는 평가위원조와 그 조의 지원자. 경력: 내 면접(다음 면접, 오늘 일정, 다가오는 면접, 지난 면접 + AI 리포트 배지). API 2개, 견본 면접위원 셋을 경력 직무 면접에 넣음, 면접위원으로 바로 들어와도 견본이 보이게 함. 빈 첫 화면을 지우고 `/` 는 역할의 처음 화면으로. 자리 화면이 네 곳에 다시 쓰이고 단추가 "돌아가기"로 바뀜. 1 · 2 · 3 · 7 · 8 · 9 · 10 · 11 · 12 · 13 · 19절 |
| 2026-11-27 | 면접위원 > 신입의 조 면접 화면을 만듦(22절 3). 조의 지원자를 순번대로 넘기며 사전 리포트(접었다 펼 수 있음)와 미리 만든 질문 · 예상 꼬리 질문을 본다. 질문을 누르면 "물었음"(저장하지 않음), 인성 · 직무 탭, "다음 지원자", "조 면접 마치기". API 2개. 면접위원으로 바로 들어와도 사전 리포트가 보이게 지원자 정보 견본도 넣음. 자리 화면은 경력의 세 곳만 남음. 1 · 3 · 7 · 8 · 9 · 10 · 11 · 12 · 13 · 22절 |
| 2026-11-27 | 면접위원 > 경력의 사전 리포트와 면접 후 화면을 만듦(22절 5 · 6). 사전 리포트: 공통 머리와 단계 탭, 지원자의 사전 리포트, 내 페르소나(면접위원마다 따로), 준비된 질문과 예상 꼬리 질문. 면접 후: AI 리포트 본문과 내게 온 메일의 상태. API 2개. 공통 부품 `AiReportView`(관리자 팝업도 이것으로 바꿈) · `BriefCard`(조 면접도 이것으로 바꿈). 자리 화면은 면접 방 한 곳만 남음. 1 · 2 · 3 · 7 · 8 · 9 · 10 · 11 · 12 · 13 · 19 · 20 · 22절 |
| 2026-11-27 | 면접 화면 점검: 관리자와 면접위원 화면을 한 접속에서 오가며 값이 같은지 대조하고 다음을 고침. (1) 견본에서 박준호 · 이하린 · 최민재가 같은 날 신입 조와 경력 면접에 함께 들어 있던 것 (2) 에이전트의 면접 AI 사용 여부가 N인데 면접 평가 · 면접 후에 리포트가 만들어진 것으로 나오던 것 → "만들지 않음" (3) "위원" 배지 색이 관리자 화면과 달랐던 것 (4) 끝난 면접의 사전 리포트에 "면접 방 입장"이 나오던 것 (5) 근무경력이 없는 지원자의 리포트에 회사를 옮긴 이야기가 나오던 것 (6) 조 면접 · 사전 리포트의 아래 글이 에이전트 설정과 상관없이 같던 것. 9 · 10 · 11 · 12 · 19 · 22절 |
| 2026-11-27 | 조 면접 화면: "사전 리포트 접기" 단추를 지움. **질문 다시 만들기**를 넣음 — 팝업에서 페르소나를 고르고 이유를 고르거나 적으면 그 지원자의 질문이 내 화면에서만 다시 만들어진다. 위쪽 띠에 페르소나 · 이유 · 때를 보여 주고 "처음 질문으로" 되돌릴 수 있다. API 2개, 이유 표 `REGEN_REASON`. 1 · 8 · 9 · 10 · 11 · 12 · 13 · 20 · 22절 |
| 2026-11-27 | 조 면접 화면: 질문을 누른 뒤 그 아래 예상 꼬리 질문도 하나씩 눌러 "물었음"으로 표시할 수 있게 함. 위쪽 숫자에 "꼬리 질문 n"을 보탬. 9 · 10 · 11 · 22절 |
| 2026-11-27 | 조 면접 화면에 **"면접 시작"**을 넣음. 누르면 질문과 예상 꼬리 질문이 다른 화면 위에 늘 떠 있는 작은 창(항상 위 창, 440 × 720)으로 뜨고, 창 안에서 질문 · 꼬리 질문을 고르고 지원자를 넘길 수 있다. "질문 창 되돌리기 / 띄우기", "면접 종료". 도우미 `lib/floatWindow.js`. 신입 목록의 "조 면접 시작"을 "조 면접 입장"으로 바꿈. 2 · 9 · 10 · 11 · 12 · 13 · 22절 |
| 2026-11-27 | 조 면접의 질문 창에 탭 둘(질문 / 사전 리포트)을 넣음. 사전 리포트 탭은 본문 왼쪽의 사전 리포트와 같은 부품 · 같은 내용이다. 지원자를 넘겨도 보던 탭이 남는다. 10 · 11 · 12 · 22절 |
| 2026-11-27 | 조 면접의 질문 창에서 "남은 것만" 단추를 뺌(본문에는 그대로 있다). 켜 둔 채로 창을 띄우면 풀고 띄운다. 10 · 11 · 22절 |
| 2026-11-27 | 조 면접의 질문 창을 처음부터 가장 긴 세로 길이(화면 높이의 80%)로 띄움. 가로는 440 그대로. `lib/floatWindow.js` 의 `maxFloatHeight()`. 9 · 10 · 11 · 13 · 22절 |
| 2026-11-27 | 면접위원 > 경력의 **면접 방**을 만듦(22절 10). 개발팀 원본의 면접 방에 기존 목업의 기능(면접일에만 시작, 꼬리 질문 추천 규칙, 질문 창, 늦게 들어왔을 때의 안내, 다른 면접위원의 종료)을 얹음. 평가 대신 내 메모만 저장, 실시간 기능은 에이전트 설정을 따름. 시연 대본을 그 면접의 질문과 지원자 견본으로 만듦. 견본에 오늘의 시연 면접 한 건을 더함(면접 일정 113건, 일정이 없는 지원자 3명). 면접의 상태가 면접 방의 시작 · 종료를 먼저 따름. 면접 후 화면에 내 메모 카드. 자리 화면을 쓰는 주소가 없어짐. 1 · 2 · 7 · 8 · 9 · 10 · 11 · 12 · 13 · 19 · 22절 |
| 2026-11-27 | 관리자의 신입 · 경력 **지원자 · 질문 탭에 면접 질문 확인**을 넣음(18절 9): 목록의 "질문" 칸(면접 종류마다 생성 결과), 숫자 줄, "확인 필요만", 줄의 "다시 만들기", "확인 필요 n명 다시 만들기", 오른쪽 카드 "면접 질문", 지원자 팝업(사전 리포트 + 면접 질문, 정상이어도 다시 만들기, 면접일부터 잠김). 면접위원 화면의 질문도 같은 생성 결과에서 읽음. 사전 리포트 카드와 질문 목록을 공통 부품으로 옮김. "올라온 정보" · "가져온 정보" 칸을 줄임. 1 · 2 · 8 · 9 · 10 · 11 · 12 · 13 · 18 · 19 · 22절 |
| 2026-11-27 | 지원자 팝업의 사전 리포트를 넓힘: 사전 리포트 380px 고정 → 사전 리포트 : 면접 질문 = 4 : 6(474px : 711px), 팝업 폭 1120px → 1240px. 10 · 11 · 18절 |
| 2026-11-27 | 신입 > 면접 일정에 **조 고치기**와 **엑셀 내려받기**를 넣음(18절 4). 조의 면접위원(넣기 · 빼기 · 구분)과 지원자(넣기 · 빼기 · 순번 · 다른 조에서 옮겨 오기)를 고친다. 면접 당일의 조는 고칠 수 있고 면접일이 지난 조는 고칠 수 없다. 전체 또는 하루를 올리는 양식과 같은 엑셀(지원자 일정 · 면접위원 두 파일)로 받는다. 견본의 면접일을 지난 평일 하루 + 오늘 + 앞으로 여드레로 옮김(경력 견본에서 견본 면접위원을 빼는 날도 함께 바뀜). 1 · 2 · 9 · 10 · 11 · 12 · 18 · 19 · 22절 |
| 2026-11-27 | 위원장 · 위원 구분을 뺌: 신입 면접 일정의 구분 배지, 조 고치기의 구분 고르기(위원장은 한 명 규칙 포함), 면접위원의 신입 화면의 "내 구분" 배지, 응답의 `category` · `myCategory`, 오류 `CHAIR_REQUIRED`. 파일의 구분 칸은 읽은 값을 그대로 돌려주기만 한다. 견본의 구분 칸은 빈칸. 10 · 11 · 18 · 22절 |
| 2026-11-27 | 화면에서 오전 · 오후를 뺌: 신입 면접 일정의 조 목록 · 조 머리, 면접위원의 신입 화면(맨 위 카드, 내 면접일), 조 면접 화면의 머리, 응답의 `half`. 견본의 시간 칸을 조마다가 아니라 지원자마다의 값으로 고침(조 안에서 순번 1~3 오전, 4번부터 오후). 저장과 엑셀에는 그대로 남는다. 10 · 11 · 18 · 22절 |
| 2026-11-27 | 신입 면접 일정: (1) 목록 보기에서 **"고치기" 없이 바로 고친다**(누를 때마다 저장. 저장 · 취소 없음). (2) **보기 셋**: 목록 / 카드(고른 날의 조를 카드로) / 현황판(면접일 × 조 번호의 표, 확인할 것, 조가 없는 지원자). 카드 · 현황판은 보기만 하고, 조를 누르면 목록 보기에서 열린다. 보기는 주소의 `?view=` 에 남는다. (3) **조가 없는 지원자**를 따로 보인다: 숫자 줄, 날짜 띠 끝의 "조 없음", 그 화면에서 조에 넣기, 조의 "지원자 넣기" 칸. (4) 같은 날 두 조에 든 면접위원이 있으면 확인 필요 "겹친 면접위원 n명". 1 · 9 · 10 · 11 · 12 · 18절 |
| 2026-11-27 | 조 면접의 질문 창: 다른 지원자로 넘어가면 **사전 리포트 탭이 먼저** 나온다(앞에서는 보던 탭이 남았다). 창을 처음 띄울 때는 그대로 질문부터. 10 · 11 · 12 · 22절 |
| 2026-11-27 | 경력 지원자 · 질문 탭에 **첨부파일의 글자 추출 확인 · 다시 추출**을 넣음(19절 11): 목록의 "첨부파일" 칸, 숫자 줄 "첨부파일 확인 필요", "첨부파일 n명 다시 추출", 오른쪽 카드 "첨부파일 추출", 지원자 팝업의 "면접 질문 / 첨부파일" 스위치(파일마다 추출된 글과 "다시 추출"). 실패한 첨부파일 없이 만든 질문에는 "첨부파일 없이 만듦", 다시 추출한 뒤에는 "질문을 다시 만들까요?" 안내. 견본의 첨부문서를 워드 · PPT · 이미지 137개로 바꿈. API 제안 2개. 1 · 2 · 8 · 9 · 10 · 11 · 12 · 17 · 18 · 19 · 22절 |
| 2026-11-27 | **질문을 다시 만들면 사전 리포트도 함께 다시 만든다**(신입 · 경력 공통. 팝업의 확인 글 · 안내 글 · 알림, 사전 리포트 카드 머리의 "다시 만듦", 값 `briefInfo`). 경력의 처리 순서(가져오기 → 추출 → 사전 리포트 → 질문)를 적고 "첨부파일 추출" 카드의 설명을 고침. 첨부파일 형식에 **PDF**를 넣음(스캔한 PDF는 OCR. 견본의 형식을 워드 · PDF · PPT · 이미지로 바꿈. 텍스트 추출 103개 · OCR 34개). 정해진 것을 12절에서 10절로 옮기고, 면접일이 지난 지원자 잠금은 12절에 계획 대상으로 남김. 8 · 9 · 10 · 11 · 12 · 17 · 18 · 19절 |
| 2026-11-27 | 경력 지원자 · 질문 탭의 도구 줄에서 **지원부서 고르기를 지움**. 검색 · 유형 탭 · "확인 필요만"만 남는다. 면접 일정 탭의 지원부서 고르기와 API의 `deptCode` 는 그대로다. 10 · 19절 |
| 2026-11-27 | **면접일이 지난 지원자의 잠금**(18절 10. 신입 · 경력): 면접일 다음 날부터 그 지원자의 정보를 고칠 수 없다. 목록의 이름 옆 자물쇠, 팝업의 "면접일(…)이 지나 고칠 수 없습니다", 첨부파일의 "다시 추출" 대신 "잠김", 확인 필요 · 한꺼번에 다시 추출에서 빼기, 경력의 다시 가져오기와 신입의 엑셀 다시 올리기에서 지난 지원자의 줄을 그대로 두기(알림에 그 수). 값 `closed` · `lastInterviewDate` · `kept`, 오류 409 `APPLICANT_CLOSED`. 견본에 잠긴 지원자의 실패한 첨부파일 하나를 더함(실패 4개). 9 · 10 · 11 · 12 · 18 · 19절 |
| 2026-11-27 | 에이전트 > 질문 준비 탭에 **"질문 생성 설정" 카드**를 넣음(15절 5): 최대 질문 수(1~10), 질문마다 예상 꼬리 질문 수(0~4), 기본 페르소나. 저장한 뒤에 만드는 질문부터 쓰인다. 기본 페르소나는 면접위원이 따로 고르지 않았을 때 쓰인다(경력 사전 리포트 · 면접 방, 신입 조 면접). 질문 수를 "최대"로 보아 조건이 모자라 덜 만들어진 것은 개수 부족으로 세지 않는다. API 제안 `PUT /agents/:id/question-setting`. 9 · 10 · 11 · 12 · 15 · 18 · 22절 |
| 2026-11-27 | **전체 점검**(화면 40개를 눌러 보고 규칙 · 문서 · 용어를 대조)에서 찾은 것을 고침: 로그인 화면 "보고서" → "리포트"와 계정 설명의 부서, 신입 지원자 · 질문 탭의 이름을 경력과 같게("질문 n명 다시 만들기", "질문 확인 필요"), 예상 꼬리 질문 견본이 되풀이되지 않게, AI 리포트 견본의 질문 수를 실제 질문 수로, 신입 면접 일정 보기 스위치의 현황판 아이콘. **면접일이 지난 조**는 면접위원의 조 면접에서 "면접 시작" · "질문 다시 만들기" · "처음 질문으로"를 막음(409 `GROUP_CLOSED`). **쓰이지 않는 화면 파일 셋을 지움**(`features/today` · `seasons` · `notyet`). 1 · 2 · 4 · 5 · 6 · 7 · 9 · 10 · 11 · 12 · 18 · 19 · 22절 |
| 2026-11-27 | 없는 주소 · 자기 역할이 아닌 주소로 왔을 때 **주소창을 처음 화면의 주소로 바로잡음**(전체 점검 9번). 없는 주소의 `?값` · `#값` 은 버린다. `router/index.js`. 3 · 10 · 11 · 12절 |
| 2026-11-27 | 신입 > 지원자 · 질문 탭에 **면접 질문 엑셀 내려받기**를 넣음. 정상으로 만들어진 질문만, 한 줄에 질문 하나, 범위는 전체 / 면접일 하루, 면접 종류 · 예상 꼬리 질문을 고른다. `QuestionExportDialog.vue`, `GET /new-grad/questions/export`, `lib/xlsx-lite.js`(열 너비 · 첫 행 고정). 1 · 2 · 9 · 10 · 11 · 12 · 18절 |
| 2026-11-27 | 신입 조 면접에서 다시 만든 질문이 면접위원마다 따로인 것을 같은 조 셋으로 확인하고, **개발할 때도 그렇게 만든다**고 적음(목업은 그대로). 9 · 10 · 12절, 22절 3 · 8 |
| 2026-11-27 | 경력 사전 리포트의 **"내 페르소나" 카드를 빼고 "질문 다시 만들기"**를 넣음(신입 조 면접과 같은 팝업 · 띠 · "처음 질문으로". 면접위원마다 따로, 면접이 예정일 때만, 면접 방에도 나온다). `PrepPage.vue`, `RegenerateDialog.vue`(다른 면접위원을 가리키는 말을 받는다), `POST /me/experienced/interviews/:id/questions/regenerate` · `…/reset`(`PUT …/persona` 를 지움). 1 · 8 · 9 · 10 · 11 · 12 · 15 · 22절 |
| 2026-11-27 | 경력 면접 방: **물었음 · 채택한 꼬리 질문을 면접위원마다 따로** 두고 내 질문만 보이게 함, **받아 적은 대화로 저절로 표시하는 것은 마이크를 맡은 메인 면접위원만**(늦게 들어온 사람은 듣기 전용), **AI 리포트가 모든 면접위원의 질문을 참고**하고 각주에 그 수를 적음. `mocks/server.js`(방의 asked · adopted · revealed 를 사번마다, `audioBy`, `expReportBasis`), `mocks/socket.js`, `use-room.js`, `QuestionTreePane.vue`, `RoomPage.vue`, `AiReportView.vue`. 2 · 9 · 10 · 11 · 12 · 19 · 22절 |
| 2026-11-27 | **에이전트 관리를 1대N으로**: 신입 | 경력 탭 → 유형 → 면접 종류 카드(질문 유형 · 꼬리 질문 · 리포트 줄), 면접 종류 **추가(다른 면접 종류에서 복사) · 삭제 · 이름 고치기 · 코드(경력)**, 질문은 유형의 **사용 중인 면접 종류마다**(조 면접 · 지원자 팝업의 탭, 목록 배지, 질문 엑셀 내려받기도 면접 종류 수만큼), 경력 일정은 면접 종류 코드로 잇고 맞는 것이 없으면 "확인 필요". `AgentListPage.vue` · `AgentKindDialog.vue`(새 파일) · `AgentHead.vue`, `mocks/server.js`(`kindsFor` · `agentBrief` · `expKindOf` · `POST/DELETE /agents`), `mocks/data.js`, 면접 종류 이름을 쓰는 화면 13곳(`kindName`). 1 · 2 · 8 · 9 · 10 · 11 · 12 · 15 · 18 · 22절 |
| 2026-11-27 | 에이전트 관리의 "면접 종류 추가"를 카드 끝의 점선 칸에서 **제목 줄 오른쪽 위의 주요 단추**로 바꿈(다른 화면과 같게). 15절 3 · 11절 |
| 2026-11-27 | 에이전트 상세: **면접 AI 사용 여부가 N이면 꼬리 질문 추천 · 리포트 작성 탭을 숨김**(설정은 남김, 숨긴 탭 주소는 질문 준비로). 목록 카드의 꼬리 질문 · 리포트 줄도 맞춤. `AgentDetailPage.vue` · `AgentHead.vue` · `AgentListPage.vue` · `AgentPrepTab.vue`. 10 · 11 · 15절 |
| 2026-11-27 | 에이전트 관리 목록의 카드를 정리: **카드의 줄 = 상세의 탭**(질문 준비 · 꼬리 질문 추천 · 리포트 작성, 면접 AI N이면 질문 준비만), 면접 AI · 사용 여부 배지를 머리로, 질문 준비 줄에 "질문 유형 n개 · 질문 최대 n개 · 예상 꼬리 질문 n개". 응답에 `maxQuestions` · `followUpCount` 를 더함. `AgentListPage.vue` · `mocks/server.js`. 8 · 10 · 11 · 15절 |
| 2026-11-27 | 경력 면접 방의 왼쪽 위 "지원자 요약"을 **사전 리포트**(면접 전 화면과 같은 `BriefCard`)로 바꿈. 칸의 60%는 사전 리포트(스크롤), 40%는 내 메모. 질문 창의 탭도 "사전 리포트". 쓰지 않게 된 `features/room/ApplicantBrief.vue` 를 지움. `RoomPage.vue` · `BriefCard.vue`(`flat`). 1 · 10 · 11 · 13 · 14 · 22절 |
| 2026-11-27 | 사전 리포트의 **이름 중복을 없앰**: `BriefCard` 에 `person`(full · line · none). 경력 면접 전 · 면접 방 · 질문 창은 none, 신입 조 면접 · 그 질문 창 · 관리자 지원자 팝업은 full 그대로(신입은 "위에 이름이 탭이라서" 있어야 한다는 사용자 결정). 2 · 10 · 11 · 18 · 22절 |
| 2026-11-27 | **정밀 검토 수정**: 경력 면접 방의 **마이크를 한 사람만** 쓰게 하고(늦게 들어오면 듣기 전용) **마이크를 맡은 사람이 끊기면 이어 받기** 띠 · 단추를 넣음(22절 10), 면접 방의 맞는 면접 종류 없음 안내, 면접 방 제목 줄의 "내 페르소나" / "기본 페르소나", "조 면접 마치기"의 알림을 뺌, 면접 종류 "지우기"로 글 맞춤 · 질문 은행의 질문도 쓰인 곳으로 셈(15절 4), 리포트 항목의 "저장 안 됨", 설정 가져오기 · 질문 은행은 면접 AI가 Y인 에이전트만, 일부 파일만 올렸을 때의 알림(18절 2 · 3), 일정의 배지 · "면접위원" · "면접일 하루" · 확인 필요 색(18절 4), 질문 팝업의 빈 글, 화면의 "첨부문서"를 "첨부파일"로(19절), 다시 만든 질문 띠를 부품 `RegenBand.vue` 로 합침, 쓰지 않는 코드 지움(꼬리 질문 추천 · 리포트 작성 탭의 꺼짐 화면, `BriefCard` 의 line, 줄의 다시 추출, `QuestionStatusCard` 의 unit, 경력 탭의 tab, 쓰지 않는 표 · `fetchAll`), 낡은 주석 고침, 문서의 지난 화면 · 낡은 글 정리 |
| 2026-11-27 | 경력 면접 일정 탭: 들어오면 **오늘 날짜 탭이 골라져 있게** 함(오늘 면접이 없으면 전체. 오늘 탭에는 "오늘"을 붙임), 도구 줄의 **지원부서 고르기를 지움**(API의 `deptCode` · 응답의 `departments` 도 뺌). 19절 |
| 2026-11-27 | **면접위원 권한**: 신입 면접위원 파일 · 경력 면접 일정에 든 면접위원을 사용자로 저절로 추가하고 권한을 줌(만료일 = 마지막 면접일 + 3일, 그다음 날 0시에 회수). 사용자와 권한 화면에 "권한 기간" 칸 · 상태 배지(사용 중 · 곧 만료 · 회수됨 · 맡은 면접 없음) · 숫자 줄 · "회수됨" 탭 · 권한을 받은 곳을 넣고, "사용자 추가"를 "관리자 추가"로 바꿈. 회수된 면접위원은 로그인을 막음(견본 배성훈 E1009), 면접위원의 머리에 만료일, 신입 · 경력 일정 화면에 권한 한 줄. 21절 2 |
| 2026-11-27 | 사용자와 권한 목록에 **쪽 넘기기**(한 쪽 20명, 공통 부품 `Pager`). 21절 2 |
| 2026-11-27 | 신입 조 면접의 "면접 시작" 단추를 **"면접 진행"**으로 바꿈(풍선말 "누르면 …"). 22절 3 |
| 2026-11-27 | 신입 조 면접: 제목 줄에 **"조 면접 마치기"**(늘 보임), 마지막 지원자에서도 **"다음 지원자" → 첫 번째 지원자**(본문 · 질문 창). 질문 창의 "조 면접 마치기"를 뺌. 22절 3 |
| 2026-11-27 | **마지막 전체 점검 수정**. 데이터: 경력을 다시 가져와도 시작 · 종료한 면접을 그대로 둠(19절 11), 일정에 든 면접위원은 사용자 화면을 열지 않아도 로그인됨 · 새로 고친 뒤 사번으로 되찾음 · 회수된 사람의 막힌 로그인이 견본을 채우지 않음(21절 2, 9절), 경력에서 면접일이 지난 지원자는 일정이 없는 면접 종류의 질문도 잠금(18절 9), 사용 여부를 꺼도 면접위원이 다시 만든 질문은 그대로(경력을 신입과 같게), 잠긴 질문을 굳혀 질문 유형을 고쳐도 바뀌지 않게 함(9절), 조에 넣을 수 있는 사람을 일정 파일 + 인사 정보로(18절 5), 관리자로 바꿀 때 경고(21절 2), 질문 은행은 면접 AI를 쓰는 에이전트만(견본을 경력 에이전트로 옮김. 400 `BANK_AGENT_OFF`. 21절 5), 경력 면접 일정의 면접일 수를 검색과 상관없이(`dayCount`), 신입 일정의 "확인 필요"에서 지난 조 제외, 안내 글 셋, "마지막 저장" 날짜(자정~오전 9시 어긋남). 규칙: 화면이 `api/index.js` 만 가져오게(`isMock`), 화면마다 따로 적던 이름을 `labels.js` 의 표로(`MODEL_KIND` · `MODEL_TASK_GROUP` · `REPORT_SKIP` · `CONDITION_MODE`, `SPEAKER` 의 색), 빈 값 "-" · 손으로 그린 배지 · 리포트 예시 · 지우기 단추 색을 통일, 면접위원 화면의 개발 값(모델 이름 · 면접 종류 코드)을 뺌, 단추 이름("사전 리포트 보기", "지원자 정보 가져오러 가기"), 신입 조 면접의 "질문 창 닫기"("면접 중" · "면접 종료"를 뺌. 22절 3), 현황판의 잘린 글. 구조: 날짜 도우미를 `lib/format.js` 로(`todayYmd` · `ymd` · `mdOf` · `withRo`), 쓰지 않는 코드(`StatusBadge` 의 dot, `ago`, `agentUse` 의 reports, 지원부서 고르기의 남은 값)와 낡은 주석을 지움 |
| 2026-11-27 | **개발 인계 문서 `docs/dev-handoff.md` 를 새로 씀**(목업과 이 문서는 바뀌지 않음). 받은 자료와 읽는 순서, 시스템 구성과 화면 13개, 그대로 옮기는 것 · 새로 만들 것, 업무 규칙 요약 25가지, 새로 저장할 데이터 묶음, API 공통 규칙과 명세 상태, 만드는 순서(임의), AI 코딩 도구로 만들 때의 규칙 · 지시문 틀 · 자주 틀리는 곳, 먼저 정해야 하는 것, 부록(API 85개 · 오류 코드 63개 · 열거형 · 실시간 메시지. 코드에서 뽑음) |
| 2026-11-30 | (목업은 바뀌지 않음) 최종 기획서 작업에서 정한 결정 넷을 10절에 적음: AI 리포트 = 평가 지원, 면접위원 DB · 사내 SSO · 리포트 메일 계정, 경력은 모두 화상(Knox 미팅 우선, 목업 미반영), PoC와 맞출 것 |
| 2026-11-30 | **개발팀 v2 화면을 가져옴**(사용자 지시 "v2 저장소를 기준으로 목업을 수정하자, 디자인 수정된 것을 UI/UX 기준으로 가져오자"). `interview-frontend-v2`(커밋 `8544e6a`)의 `src` 전체와 `tailwind.config.js` 를 그대로 옮겼다. 우리 목업은 개발팀이 받은 때(`0c78752`)와 같았으므로 잃은 것은 없다. 고친 파일 58개, 새 파일 11개. 내용은 23절. 작업 브랜치 `design-20261130` |
| 2026-12-02 | **페르소나 메뉴를 참고 목업의 기능으로 다시 짬**(브랜치 `feature-20261202`, 메뉴만). 견본 다섯 교체, 편집 칸 교체(면접 스타일 · 질문 길이 · 꼬리 질문 가이드 · 지침), 견본에서 시작하기, 형용사 안내, 미리보기, "같은 질문을 페르소나별로 바꾸면" 카드, 오른쪽 "페르소나는 이렇게 쓰입니다", 어느 페르소나든 삭제, 색 자동. 새 파일 `PersonaDialog.vue` · `PersonaCompare.vue` · `persona-examples.js`, `lib/labels.js` 에 `QUESTION_LENGTH`. 가짜 서버의 다시 만든 질문 견본 문장도 새 견본에 맞춤. 20절 전체, 1 · 8 · 9 · 10 · 11 · 12 · 13절, 22절의 견본 문장 |
| 2026-12-02 | 페르소나: 화면 아래의 "같은 질문을 페르소나별로 바꾸면" 카드를 제목 줄 **"테스트"** 단추로 여는 팝업으로 옮김(`PersonaCompare.vue`). 직접 만든 페르소나 카드에 "규칙으로 흉내 낸 결과" 한 줄. 20절 1 · 2, 10 · 11절 |
| 2026-12-02 | **질문 유형을 참고 목업의 기능으로 다시 짬**(사용자 결정 "권장대로", 11/27 되돌림을 바꿈). 대상 조건을 글 + 「지원자 정보.항목」으로(`rule-text.js` 새로), 4단계 팝업(`QuestionTypeDialog.vue` 다시 씀), 질문 유형 추가 창(`QuestionTypeAddDialog.vue` 새로), 목록에 상태 배지 · 끌어서 순서 · 스위치 · 삭제. 가짜 서버: 값 `target` · `rule` · `unsure` · `testedRule`, 테스트 · 가져오기 경로, 견본 103개를 글로 바꿈. `lib/labels.js` 의 `CONDITION_MODE` 를 지우고 `QUESTION_TARGET` · `RULE_UNSURE` · `RULE_STATUS` · `RULE_TEST` 를 보탬. 지난번 문서 고치기에서 10 · 11 · 12 · 14절 끝의 새 줄이 앞 줄에 붙었던 것을 바로잡음. 1 · 2 · 8 · 9 · 10 · 11 · 12 · 13 · 15 · 16 · 17절 |
| 2026-12-02 | 모양 점검 뒤 고침(사용자 지시 "7개 고쳐줘"): 창 안의 테두리 상자를 선으로 나눈 구역으로(질문 유형 추가 창, 페르소나 테스트의 칸, 지원자 정보 항목 목록), 질문 유형 팝업의 높이를 단계마다 같게 하고 ① · ④에 오른쪽 "질문 유형 요약", 필수 칸의 `*` · 빨간 글을 없애고 채우기 전에는 단추를 꺼 둠, ②의 머리 크기를 구역 머리 · 칸 라벨 둘로 맞춤, ③의 파란 단추를 하나로("테스트 실행"은 보통 단추), 페르소나 이름 배지 색에서 빨강 · 주황을 빼고 답변 배지를 회색으로, 페르소나 목록의 글 폭 제한(68자)을 없앰. 11 · 15 · 20절 |
| 2026-12-03 | DB 설계 문서(`docs/20261201/`)를 새 목업에 맞춤: 질문 유형에 질문 대상 · 대상 조건 글 · 판단이 애매하면 · 테스트한 글, 페르소나 칸 교체(면접 스타일 · 질문 길이 · 꼬리 질문 가이드), 새 표 판단 결과(`question_type_judgment`, 표 49개), 생성 스크립트 다시 만듦. 목업 화면은 바꾸지 않음. 10 · 12절, CLAUDE.md 2장 |
| 2026-12-03 | **시스템 관리에 다섯째 탭 "코드 관리"를 더함**(사용자 지시. 브랜치 `feature-20261202`). 새 파일 `features/admin/CodesTab.vue` · `mocks/codes.js`, 고친 파일 `AdminHead.vue` · `AdminPage.vue` · `api/index.js`(`codeApi`) · `mocks/server.js`(경로 넷). 왼쪽 코드 그룹(마스터) · 오른쪽 코드(서브), 코드 추가 · 고치기 · 순서 바꾸기 · 사용 끄기, 코드마다 추가 내용 세 칸. DB 설계에 표 둘(`common_code_group` · `common_code`. 표 51개)을 더하고 규칙 0절 10번을 바꿈. 1 · 2 · 8 ~ 13 · 21절(9 새로), `docs/20261201/` 의 세 문서와 생성 스크립트, CLAUDE.md 2장 |
| 2026-12-03 | **코드 관리: 관리자가 코드 그룹을 더하고 어느 그룹에나 코드를 더하게 함**(사용자 지시. "추가 가능 · 고정" 구분을 없앰). `CodesTab.vue`(그룹 추가 단추와 팝업, 그룹 탭 · 배지 뺌, 사용 열과 사용 여부 스위치를 모든 그룹에, 코드가 없는 그룹의 빈 화면, 숫자 줄 셋째 칸), `mocks/codes.js`(`addable` 뺌), `mocks/server.js`(`POST /admin/code-groups` 더함, `CODE_GROUP_FIXED` 뺌), `api/index.js`(`codeApi.addGroup`). DB 설계에서 `common_code_group.is_code_addable` 을 뺌(표 51개, 칸 551개). 8 ~ 12 · 21절(9 다시 씀), `docs/20261201/` 의 세 문서와 생성 스크립트, CLAUDE.md 2장 |
| 2026-12-03 | **코드 관리: 코드 값을 직접 적게 하고 "코드 추가" 단추를 그룹 상자로 옮김**(사용자 지시). `CodesTab.vue`(제목 줄에는 "그룹 추가"만, 오른쪽 카드 머리에 "코드 추가", 코드 추가 팝업에 "코드 값" 칸과 검사), `mocks/server.js`(코드 추가가 `code` 를 받고 `CODE_REQUIRED` · `CODE_INVALID` · `CODE_TAKEN` 으로 막음. 서버가 값을 붙이지 않음), `api/index.js`. DB 설계에서 `common_code.code` 를 60자에서 50자로. 8 · 10 ~ 12 · 21절(9), `docs/20261201/` 의 세 문서와 생성 스크립트 |
| 2026-12-03 | **코드 관리: 코드 표의 "화면 모양" 열을 뺌**(사용자 지시). `CodesTab.vue` 만 고침(이름 열은 늘 250px). 데이터 · API · DB 칸은 그대로. 10 · 11 · 21절(9), DB 문서의 배지 색 규칙에 한 줄 |
| 2026-12-03 | **신입 지원자 목록의 검색 줄을 바꿈**(사용자 지시): 유형 셀렉트 박스 → 지원부문 셀렉트 박스 → 지원자명 입력 → 확인 필요만. `newgrad/ApplicantsTab.vue`(유형 탭을 셀렉트 박스로, 지원부문 셀렉트 박스 더함), `mocks/server.js`(`GET /new-grad/applicants` 가 `applyDivision` 으로 거르고 `applyDivisions` 를 줌), `api/index.js`. 8 · 10 ~ 12 · 18절(2) |
| 2026-12-03 | **신입 지원자 목록에 "신규 채용"을 더함**(사용자 지시): 지원자가 있으면 단추가 보이고, 안내 창에서 확인하면 지원자 전체를 지운다(실제로는 삭제 유무 Y · 삭제일 YYYYMMDD). 새 파일 `newgrad/NewRecruitmentDialog.vue`, `newgrad/ApplicantsTab.vue`, `mocks/server.js`(`GET` · `POST /new-grad/new-recruitment`, `db.ngDeletedApplicants`), `api/index.js`. DB 설계: `new_grad_applicant` 에 `is_deleted` · `deleted_date`(`db-design.md` 3.4 · 3.5 · 3.24 · 3.33, `db-rules.md` 0 · 4 · 7 · 13절, `db-entity-erd.md`, `db-schema-oracle.sql`, `tools/db/build-oracle-ddl.js`. 표 51개, 칸 553개). 8 ~ 12 · 18절(2) |
| 2026-12-03 | **지원자 파일 올리기에서 "올릴 범위"를 빼고, 신규 채용 때 면접 일정도 지우게 함**(사용자 지시). `newgrad/ExcelUploadDialog.vue`(`byFileType`: 범위 줄 없음, 다시 올릴 때의 경고 글), `newgrad/ApplicantsTab.vue`(범위 · 유형별 인원을 넘기지 않음, 각주), `newgrad/NewRecruitmentDialog.vue`("함께 지워지는 것"의 면접 일정 줄), `mocks/server.js`(`POST /new-grad/applicant-files` 가 파일의 유형으로 바꿀 줄을 정함 · `APPLICANT_TYPE_REQUIRED` · `APPLICANT_TYPE_MISMATCH` 없앰, 신규 채용이 일정을 비움), `api/index.js`. DB 설계: `new_grad_applicant_upload.applicant_type_scope` 를 뺌, 신규 채용 규칙 8(표 51개, 칸 552개). 8 ~ 12 · 18 · 23절 |
| 2026-12-03 | **신규 채용으로 지우는 면접 일정을 삭제 표시로 남기게 함**(사용자 결정 "표시일로 남기자"). 화면은 안내 창의 각주 한 줄만 바뀐다. `mocks/server.js`(지운 일정을 `db.ngDeletedSchedule` 에 삭제 유무 · 삭제일과 함께 모아 둠), `newgrad/NewRecruitmentDialog.vue`(각주), `api/index.js`(주석). DB 설계: 일정 표 셋(`new_grad_interviewer_group` · `new_grad_applicant_schedule` · `new_grad_interviewer_schedule`)에 `id` · `is_deleted` · `deleted_date` 를 더하고 기본 키를 `id` 로, 겹침 검사를 지워지지 않은 줄끼리만 하는 함수 유니크 인덱스로 바꿈(표 51개, 칸 561개). 9 ~ 12 · 18절 |
| 2026-12-03 | **면접 일정 파일 올리기에서도 "올릴 범위"를 뺌**(사용자 지시). 서버가 파일에 든 지원자의 유형의 줄만 바꾼다. `newgrad/ExcelUploadDialog.vue`(범위 줄 · "전체로 올릴까요?" 창 · 범위 값을 모두 걷어 냄. 두 탭 모두 `byFileType`), `newgrad/ScheduleTab.vue`(범위 · 유형별 수를 넘기지 않음, 안내 글), `api/index.js`(`uploadScheduleFile(kind, file)`), `mocks/server.js`(파일 이름으로 유형을 맞힘, `APPLICANT_TYPE_MISMATCH` 없앰). **지운 파일**: `newgrad/type-counts.js`(쓰는 곳이 없어짐). DB 설계: `new_grad_schedule_upload.applicant_type_scope` 를 뺌(표 51개, 칸 563개). 10 ~ 12 · 18 · 23절 |
| 2026-12-03 | **지원자 팝업에 "고른 질문 다시 만들기"를 더함**(사용자 지시. 신입 · 경력 공통). 질문 · 예상 꼬리 질문마다 체크 칸, 목록 위의 고르는 줄(위에 붙어 있음), 한 번 더 묻기, 고른 것만 "다시 만드는 중", 끝나면 "다시 만듦" 배지와 결과 줄의 "n개 다시 만듦". 기존 단추는 "전체 다시 만들기"로 이름을 바꿈. `components/PreparedQuestionList.vue`(`selectable` · `v-model`), `components/ApplicantQuestionDialog.vue`, `lib/question-check.js`(`regeneratePicked`, 끝날 때 알림), `api/index.js`(`regenerateQuestions` 에 `questionIds`), `mocks/server.js`(`regeneratePicked` · `applyPartial`), `newgrad/ApplicantsTab.vue` · `experienced/ApplicantsTab.vue`. DB 설계: `interview_question_set` 에 `regeneration_scope` · `base_question_set_id`, `interview_question` 에 `copied_from_question_id`(표 51개, 칸 564개). 2 · 9 ~ 12 · 18 · 19절 |
| 2026-12-03 | **신입 면접 일정을 면접 종류(인성 · 직무)마다 따로 올리고 보게 함**(사용자 결정). 일정 파일 네 칸 팝업(새 파일 `newgrad/ScheduleUploadDialog.vue`), 일정 탭 맨 위 "면접 종류" 고르기(`?kind=`), 파일 줄 · 빈 화면 · 엑셀 내려받기가 고른 면접 종류의 것이 됨(`newgrad/ScheduleTab.vue` · `ScheduleExportDialog.vue` · `GroupEditor.vue`). 면접위원 화면: 조 목록 · 맨 위 카드에 면접 종류, 조 면접 주소 `/interviewer/new-grad/groups/:kind/:code`, 그 조의 면접 종류 질문만(`interviewer/NewGradPage.vue` · `GroupRoomPage.vue`, `router/index.js`). `api/index.js`(일정 API 일곱과 면접위원 조 API 다섯에 면접 종류), `mocks/server.js`(일정을 "면접 종류:파일"로 저장, 조를 면접 종류마다), `mocks/newgrad.js`(`SCHEDULE_KINDS`, 견본 일정 두 벌). 질문 잠금 · 질문 엑셀의 조 · 순번도 그 면접 종류의 일정으로. DB 설계: 일정 표 넷에 `interview_kind_code`, 조는 (면접 종류, 조 코드)로(`db-design.md` 3.31 ~ 3.35, `db-rules.md` 7 · 13절, `db-entity-erd.md`, `db-vs-poc.md`, `poc-migration-guide.md`, 표 51개, 칸 567개). 1 · 2 · 10 ~ 12 · 18 · 22절 |
| 2026-12-03 | **겹친 면접위원의 경고를 모두 없앰**(현업 요청, 사용자 결정). `newgrad/ScheduleTab.vue`(확인 기준에서 뺌), `GroupEditor.vue`(조의 면접위원 줄 · 찾기 결과의 주황 글), `ScheduleCards.vue` · `ScheduleCardsFolded.vue`(주황 이름 · 안내 줄), `ScheduleBoard.vue`(확인할 것의 까닭, 풀이 글), `mocks/server.js` · `api/index.js`(면접위원 찾기의 `sameDay` 없앰). DB 설계 3.34의 글. 10 · 11 · 14 · 18절 |
| 2026-12-03 | **면접 일정에 "달력" 보기를 더하고, 비교용 "현재 · 이전" 고르기를 지움**(사용자 지시). 새 파일 `newgrad/ScheduleCalendar.vue`, `newgrad/ScheduleTab.vue`(보기 넷 `?view=calendar`, `?plan=` 없앰), `newgrad/NewGradHead.vue`(고르기 단추 없앰). **지운 파일**: `newgrad/legacy/LegacyRoomPlan.vue` · `LegacyCalendar.vue` · `legacy-store.js`(쓰는 곳이 없어짐). API · DB는 그대로. 10 ~ 14 · 18 · 23절 |
| 2026-12-03 | **면접 일정의 면접 종류에 "전체"를 더함**(사용자 요청). 새 파일 `newgrad/schedule-kind.js`(조의 열쇠 `groupKey` = 면접 종류:평가위원조, 짧은 이름, 지원자 수 세기). `ScheduleTab.vue`(고르기 셋, 처음은 전체, 조를 열쇠로 고름, 조 없음의 "조가 없는 면접" 열 · 넣을 조를 그 면접 종류로 거름), `ScheduleCards.vue` · `ScheduleCardsFolded.vue` · `ScheduleCalendar.vue` · `ScheduleBoard.vue`(`showKind`: 조 이름 앞에 면접 종류, 현황판은 면접 종류 + 조 번호의 줄), `GroupEditor.vue`(알림 글에 면접 종류), `ScheduleExportDialog.vue`(네 파일). `mocks/server.js` · `api/index.js`: `GET /new-grad/schedule` · `/export` 가 `interviewType=ALL` 을 받는다, `unassigned[].missingKinds`, 지원자 수는 접수번호로 한 번만. DB는 그대로. 11 · 14 · 18절 |
| 2026-12-03 | **면접위원 > 신입 화면을 면접일 단위로 바꿈**(사용자 지시). `interviewer/NewGradPage.vue`: 내 면접일은 날짜마다 한 줄에 그날의 조를 모두, 위 박스에서 그날의 조를 고르고 입장, 아래는 조마다 접고 펴는 항목 + 지원자 찾기. `mocks/newgrad.js`: 박준호를 오늘 인성 B2 · B5 조에도 넣음(견본). API · DB · 조 면접 화면은 그대로. 10 · 11 · 14 · 22절 |
| 2026-12-03 | **신입을 채용 시즌 아래로 옮기고 "신규 채용"을 주석 처리함**(사용자 결정 · 지시). 새 파일 `newgrad/SeasonListPage.vue`(목록) · `SeasonCreateDialog.vue`(등록). `newgrad/NewGradPage.vue`(시즌 하나: 시즌 읽기, 마감 · 다시 열기 · 지우기 확인 창, `provide('ngSeason')`), `NewGradHead.vue`(← 목록, 시즌 이름 · 상태 · 단추, 마감 안내 줄), `ApplicantsTab.vue` · `ScheduleTab.vue`(마감한 시즌에서 올리기 · 고치기 · 다시 만들기를 끔, 신규 채용 주석), `router/index.js`(`/new-grad/seasons/:id`, 조 면접 주소에 `:season`), `AppShell.vue`, `lib/labels.js`(`SEASON_STATUS`), `api/index.js`(`seasonApi`, `setNewGradSeason`, 신입 경로를 시즌 아래로, 면접위원 조 경로에 시즌), `mocks/server.js`(시즌마다 데이터를 담는 장치, 견본 두 시즌, 시즌 경로, 마감 시즌 막기, 면접위원 조 · 권한을 진행 중인 시즌으로), `interviewer/NewGradPage.vue` · `GroupRoomPage.vue`(시즌 번호). DB 설계(`docs/20261201/`)도 채용 시즌 표로 고침. 1 · 8 · 9 · 10 · 11 · 12 · 13 · 18 · 22 · 23절 |
| 2026-12-03 | **채용 시즌의 자동 마감과 30일 뒤 목록에서 빠지기를 넣음**(사용자 결정). `mocks/server.js`(`autoCloseSeasons` · `listed` · `listUntil`, 견본 셋째 시즌, 다시 열기 막기 `SEASON_REOPEN_ENDED`, 빠진 시즌 이름의 알림), `newgrad/SeasonListPage.vue`(상태 아래 "…까지 보임", "자동 마감", 각주), `NewGradHead.vue`(마감 줄, 다시 열기 숨기기), `NewGradPage.vue`(마감 확인 창의 마지막 줄). DB 설계도 고침. 8 · 9 · 10 · 11 · 12 · 18절 |
| 2026-12-03 | **경력 면접 후 화면을 다시 짬**(사용자 결정): 메일 칸을 빼고, 반으로 나눠 왼쪽 탭(면접 분석 리포트 · 대화 기록), 오른쪽 평가 입력(리포트 항목마다 결과 글) · 글로벌인재포털 바로가기(새 창). `interviewer/ReviewPage.vue`, `InterviewHead.vue`(단계 3 설명), 새 파일 `lib/links.js`, `agent/AgentReportTab.vue`(안내 글), `api/index.js`(`saveExperiencedEvaluation`), `mocks/server.js`(`transcript` · `myEvaluation`, `PUT …/evaluation`, `myMail` 뺌), `mocks/data.js`(경력 직무 면접의 견본 리포트 항목), `mocks/experienced.js`(그 항목의 리포트 글). 9 · 10 · 11 · 12 · 15 · 22절 |
| 2026-12-03 | **"글로벌채용"을 "글로벌인재포털"로 바꿈**(사용자 지시). 경력 면접 후의 바로가기 단추 · 안내 글 · 빈 화면 글, 리포트 작성 탭의 안내 글, 주소 상수 이름(`lib/links.js` 의 `GLOBAL_TALENT_PORTAL_URL`), 코드 주석. 사용자의 말을 옮긴 따옴표 안은 그대로 둠. 10 · 12 · 15 · 22절 |
| 2026-12-03 | 커밋 전 검토: 18절 11에 DB 설계의 절(3.2a)과 목업 코드 관리에 아직 없는 코드 그룹 둘을 적음. DB 문서(`docs/20261201/`)는 채용 시즌 · 자동 마감 · 30일 숨김을 넣고 신규 채용의 삭제 표시 칸을 뺀 것(표 52개 · 칸 584개)을 확인함 |
| 2026-12-03 | **경력 지원자 목록의 유형을 셀렉트 박스로 바꿈**(사용자 지시): `experienced/ApplicantsTab.vue` 에서 `FilterTabs` 를 빼고 `select.input`(150px, "유형 전체")을 검색 칸 앞에 둠. API · 모의 서버는 그대로. 10 · 11 · 19절(2) |
| 2026-12-03 | **에이전트 질문 준비에서 기본 페르소나를 빼고, 질문 유형의 순서 · 사용 스위치를 저장 단추로 저장하게 바꿈**(사용자 지시): `agent/AgentPrepTab.vue`(기본 페르소나 고르기 · 페르소나 목록 읽기 삭제, 순서 · 스위치를 저장 전 값으로 두고 머리에 "저장 안 됨" · "되돌리기" · "저장", 저장하지 않은 것 묻기에 더함), `mocks/server.js`(질문 생성 설정의 `personaId` · `personaOff`, 응답의 `defaultPersona`, `agentPersona()` 삭제), `api/index.js` 주석, 면접위원 `PrepPage.vue` · `GroupRoomPage.vue` · `room/RoomPage.vue` · `components/ApplicantQuestionDialog.vue` · `personas/PersonaDialog.vue` 의 기본 페르소나 글. DB 설계 문서(`docs/20261201/`)에서 `default_persona_id` 를 뺌. 8 · 10 ~ 12 · 15 · 18 · 20 · 22절 |
| 2026-12-03 | **질문 준비의 저장을 탭 전체 하나로 모음**(사용자 지시): `agent/AgentPrepTab.vue` — 제목 줄에 "질문 유형 추가"(보조) · "되돌리기" · "저장"(주), 구역마다의 저장 · 되돌리기 단추 삭제(배지 "저장 안 됨"은 남김), 저장은 바꾼 구역만 차례로. 9 ~ 11 · 15절 |
| 2026-12-03 | 커밋 전 검토: 경력 유형 셀렉트(19절 2), 기본 페르소나 삭제(8 · 15 · 18 · 20 · 22절, DB 설계 `docs/20261201/` 칸 583개), 질문 준비의 전체 저장(9 ~ 11 · 15절)이 문서에 들어갔는지 대조함. 에이전트 머리의 두 스위치(면접 AI 사용 여부 · 사용 여부)는 지금처럼 누르는 즉시 저장한다(15절 4. 이번 지시의 범위 밖) |
| 2026-12-03 | **면접위원 신입 화면을 조 탭으로 다시 짬**(사용자 지시): `interviewer/NewGradPage.vue` — 위 박스의 조 고르기 · 조별 펼치기 목록 삭제, 카드 도구 줄에 조 탭(`FilterTabs`) · 지원자 찾기 · 인원, 조 정보 줄에 "(조) 면접 입장", 지원자 표, 오른쪽 "내 면접일"을 380px 카드(`CardHead`)로. 10 · 11 · 22절(2) |
| 2026-12-03 | **면접위원 신입 화면에서 지원자 찾기를 뺌**(사용자 지시): `interviewer/NewGradPage.vue` 의 찾기 칸 · 찾은 글자 표시 · "다른 조에서 n명 보기" 삭제. 10 · 11 · 22절(2) |
| 2026-12-03 | **신입 조 화면을 조 준비와 조 면접으로 나눔**(사용자 지시): 새 `interviewer/GroupPrepPage.vue`(조 준비) · `useNewGradGroup.js`(두 화면이 같이 쓰는 읽기), `GroupRoomPage.vue` 를 면접 전용으로(다시 만들기 · 처음 질문으로 삭제, "질문 창 띄우기", 마치면 조 준비로), `router/index.js`(`group-prep`, `group-room` 은 `/room`), `AppShell.vue`(메뉴 표시), `NewGradPage.vue`(지원자 줄 → 조 준비). 같은 날 사용자 지시("사전준비랑 면접방이랑 화면 구성은 동일하게")로 조 준비를 조 면접과 같은 구성(지원자 탭 · 사전 리포트 | 질문 두 칸)으로 바꿈. 같은 날 사용자 지시("기존 디자인은 유지")로 두 화면 모두 왼쪽 메뉴 없는 위쪽 줄(`meta.bare`)을 빼고 기존 조 면접 화면의 제목 줄로 되돌림. 1 · 10 · 11 · 22절(1 · 3) |
| 2026-12-03 | **조 준비에 "고른 질문 다시 만들기"를 더함**(사용자 지시): `GroupPrepPage.vue`(고르는 줄 · 체크 칸 · "다시 만듦" 배지, 머리 단추를 "전체 다시 만들기"로), `RegenerateDialog.vue`(`pickedLabel`), `RegenBand.vue`(`regen.picked`), `api/index.js`(`regenerateNewGradQuestions` 에 `questionIds`), `mocks/server.js`(`applyMyPicks`, 내 질문 기록에 `fullRound` · `picks`). 10 · 11 · 22절 3 |
| 2026-12-03 | 커밋 전 검토: 조 준비 · 조 면접을 기존 모양으로 되돌린 것(1 · 10 · 11 · 22절 1 · 3, `meta.bare` 삭제)과 조 준비의 고른 질문 다시 만들기(10 · 11 · 22절 3, 22절 API 표의 `questionIds` · `QUESTION_CHANGED` · `regen.picked`)를 대조함. 9절 "질문 다시 만들기"를 조 준비로 고치고 고른 질문의 흉내를 보탬, 1절 조 준비 줄에 "전체 · 고른 질문만"을 보탬 |
| 2026-12-03 | **조 준비: 고른 질문은 페르소나 없이, 전체는 "페르소나 적용하기"로**(사용자 지시): `GroupPrepPage.vue`(한 번 더 묻는 줄, 머리 단추 "페르소나 적용하기"), `RegenerateDialog.vue`(`pickedLabel` 을 빼고 `personaRequired`), `mocks/server.js`(전체는 페르소나 필수 400 `PERSONA_REQUIRED`, 고른 질문은 페르소나를 입히지 않음). 9 · 10 · 11 · 22절 3 |
| 2026-12-03 | 커밋 전 검토: 고른 질문 페르소나 없이 · 페르소나 적용하기를 1 · 9 · 10 · 11 · 22절 3(화면 글 · 꺼지는 조건 · 알림 · 한 번 더 묻는 줄)과 22절 API 표(`PERSONA_REQUIRED`, 고른 질문은 페르소나 · 이유를 보지 않음)에 대조함. 면접위원마다 따로 보는 것은 22절 3 "개발할 때"(2026-11-27 결정)에 이미 있음 |
| 2026-12-03 | 커밋 전 검토: 면접위원 신입 첫 화면(조 탭 · 찾기 삭제, 22절 2)과 조 준비 · 조 면접 나누기(1 · 22절 1 · 3, 주소 `group-prep` · `group-room`)가 문서에 들어갔는지 대조함. 지난 조에서 질문 창을 여는 임시 설정(`PAST_OPEN`)의 단추 이름을 "질문 창 띄우기"로 고쳐 적음 |
| 2026-12-03 | **디자인 점검 12가지를 고침**(사용자 지시 "전부 고쳐"): 새 `interviewer/GroupSteps.vue`(단계 표시), `interviewer/NewGradPage.vue`(조 준비 단추, 제목 위 날짜 · 숫자 줄 삭제), `GroupPrepPage.vue` · `GroupRoomPage.vue`(단계 표시), `agent/AgentHead.vue`(경로 삭제, 바로 저장 안내, 탭 하나면 구분선), `components/BriefCard.vue` · `AiReportView.vue` · `ApplicantQuestionDialog.vue` · `room/RoomPage.vue`(색 면 → 왼쪽 세로선), `newgrad/ApplicantsTab.vue` · `newgrad/ScheduleTab.vue` · `experienced/ApplicantsTab.vue`(빈 화면 단추를 흰 단추로), `newgrad/ScheduleTab.vue`(면접 종류 · 보기를 밑줄 탭으로), `experienced/ApplicantsTab.vue`(칸 폭), `personas/PersonaPage.vue`(줄 정렬), `experienced/ReportTab.vue` · `interviewer/ExperiencedPage.vue`(화살표). 2 · 10 · 11 · 15 · 18 · 19 · 20 · 22절 |
| 2026-12-03 | **페르소나 적용하기의 이유 · 직접 쓰기 칸 삭제**(사용자 지시): `interviewer/RegenerateDialog.vue`(`personaRequired` 이면 두 칸을 그리지 않고 빈 값을 보냄). 10 · 11 · 22절 3 |
| 2026-12-03 | **고른 질문 다시 만들기를 적용한 페르소나로**(사용자 지시): `interviewer/GroupPrepPage.vue`(`appliedPersona`, 묻는 줄 · 단추 풍선말 · 알림 글), `mocks/server.js`(고른 질문에도 페르소나 문장을 입힘). 1 · 9 · 10 · 22절 3 |
| 2026-12-03 | **조 화면의 단계 표시 삭제**(사용자 지시): `GroupPrepPage.vue` · `GroupRoomPage.vue` 에서 빼고 `interviewer/GroupSteps.vue` 를 지움(쓰는 곳 없음). 10 · 11 · 22절 |
| 2026-12-03 | **조 면접 마치기 → 신입 면접 목록**(사용자 지시): `interviewer/GroupRoomPage.vue`(`finish` 는 목록으로, 새 `back` 은 조 준비로, 단추 풍선말). 10 · 11 · 22절 3 |
| 2026-12-03 | **신입 첫 화면의 "조 면접 입장" 삭제**(사용자 지시): `interviewer/NewGradPage.vue`(단추 · `openRoom` · 아이콘 가져오기 삭제, 카드 아래 글). 10 · 22절 2 · 3 |
| 2026-12-03 | **조 면접의 물었음 표시 모양**(사용자 지시): `interviewer/GroupRoomPage.vue`(줄 오른쪽 "물었음 표시" / "✓ 물었음" 단추, 물은 줄 초록 바탕, 글 흐림 없앰, 꼬리 질문을 누르면 위 질문도 물었음, "물은 것" 숫자 초록, 아래 글). 질문 창에도 같은 모양으로 나온다. 10 · 11 · 22절 3 |
| 2026-12-03 | **물었음 표시를 줄임**(사용자 지적): `interviewer/GroupRoomPage.vue`(색 면 · 채운 단추 삭제, 배지 `badge tone-ok`, 줄에 마우스를 올리면 옅은 회색과 흐린 글 "누르면 물었음"). 10 · 11 · 22절 3 |
| 2026-12-03 | **물었음 체크박스**(사용자 지시): `interviewer/GroupRoomPage.vue`(질문 · 꼬리 질문 앞 체크박스, 줄을 라벨로, 배지 · 체크 번호 · 흐린 안내 삭제, 아래 글). 10 · 11 · 22절 3 |
| 2026-12-03 | **질문 창 시안의 글자만 삭제**(사용자 지시): `components/FloatModePick.vue`(앞의 "질문 창 시안" 글자 삭제). 한때 부품 · 일반 창 기능까지 지웠다가 지시에 따라 그대로 되돌렸다. 10 · 22 · 23절 |
| 2026-12-03 | **조 준비의 질문 창 고르기와 입장 시 질문 창 띄우기**(사용자 지시): `interviewer/GroupPrepPage.vue`(`FloatModePick`, `enter` 가 창을 띄워 넘김), `interviewer/GroupRoomPage.vue`(`attachFloat`, 열릴 때 넘겨받은 창을 씀), `lib/floatWindow.js`(`handFloat` · `takeFloat`). 10 · 11 · 22절 3 |
| 2026-12-03 | **경력 면접 전의 질문 다시 만들기를 신입과 같게**(사용자 지시): `interviewer/PrepPage.vue`(페르소나 적용하기 · 고르는 줄 · 한 번 더 묻는 줄 · `PreparedQuestionList` 고르기), `mocks/server.js`(`expQuestionsFor` 가 고른 질문을 입힘, 다시 만들기가 `questionIds` 를 받음), `api/index.js`(주석). 10 · 22절 · API 표 |
| 2026-12-03 | **경력 면접 방의 질문 줄을 조 면접 모양으로**(사용자 지시): `room/QuestionTreePane.vue`(체크박스 · 번호 동그라미 · 질문 유형 배지 · 우선순위, 흐림 없앰, 가지의 꼬리 질문도 체크박스), `interviewer/GroupRoomPage.vue`(체크 색 초록), `mocks/server.js`(면접 방 질문에 `priority`). 8 · 10 · 11 · 22절 3 · 10 |
| 2026-12-04 | 커밋 전 검토: 디자인 점검 12가지, 조 준비 · 조 면접(단계 표시 삭제, 조 면접 마치기 → 목록, 신입 첫 화면의 조 면접 입장 삭제, 물었음 체크박스 · 초록, 조 준비의 질문 창 고르기와 입장 시 질문 창 띄우기), 질문 창 시안 글자 삭제, 페르소나 적용하기의 이유 · 직접 쓰기 삭제, 경력 면접 전의 고른 질문 다시 만들기, 경력 면접 방의 질문 줄이 8 · 10 · 11 · 14 · 22절(화면 글 · 꺼지는 조건 · 알림 · 팝업이 막혔을 때 · 읽기만일 때)과 API 표(`questionIds`, `PERSONA_REQUIRED`, `QUESTION_CHANGED`, `regen.picked`, 면접 방 질문의 `priority`)에 들어갔는지 대조함. 지운 `interviewer/GroupSteps.vue` 는 커밋된 적이 없어 저장소에서 지울 것은 없다. |
| 2026-12-04 | **DB 대조 점검 "상" 다섯 가지**(사용자 지시 "권장안대로 상부터"): `admin/UsersTab.vue`(회수됨 탭 · 숫자 · 흐린 줄 삭제, 관리자 부서 줄 · 팝업, 관리자 추가의 사람 / 부서, 역할 바꾸기 글 · 경고 · 알림), `auth/LoginPage.vue`(배성훈 E1009 견본 삭제), `lib/labels.js`(`GRANT_STATE` 의 `REVOKED` · `NONE` 삭제), `api/index.js`(`departments` · `removeDepartment`, 주석), `mocks/server.js`(E1009 삭제, 만료된 권한 지우기, `roleOf` · `adminVia` · `adminCount`, 로그인 `GRANT_NONE` 하나, 부서 경로, 리포트 항목 id, 평가를 id 로), `mocks/data.js`(`departments`), `agent/applicant-sources.js` · `agent/rule-text.js` · `mocks/newgrad.js` · `mocks/experienced.js`(블라인드 칸 삭제), `interviewer/ReviewPage.vue`(평가를 id 로, 지운 리포트 항목), `agent/AgentReportTab.vue`(주석). 4 · 8 · 9 · 10 · 11 · 12 · 15 · 16 · 17 · 18 · 21 · 22절 |
| 2026-12-04 | **DB 대조 점검 "중" 다섯 가지**(사용자 지시 "진행해"): `interviewer/RegenerateDialog.vue`(이유 · 직접 쓰기 · `personaRequired` 삭제, `{ personaId }` 만 보냄), `interviewer/RegenBand.vue`(이유 줄 삭제), `GroupPrepPage.vue` · `PrepPage.vue`(`persona-required` 삭제), `lib/labels.js` · `mocks/codes.js`(`REGEN_REASON` 삭제), `mocks/server.js`(다시 만들기의 이유 · 메모 삭제, 질문을 채우는 순서와 "질문 유형 없음" · 개수 부족, 일정 파일의 지난 조 그대로 `keptGroups`(처음 올릴 때 지난 조의 면접위원 줄이 빠지던 것도 고침), 꼬리 질문 채택 `method`, 페르소나 삭제 409 `PERSONA_IN_USE` · 꺼도 질문 그대로), `components/PreparedQuestionList.vue` · `GroupPrepPage.vue` · `GroupRoomPage.vue`(우선순위가 없으면 숨김), `newgrad/ScheduleUploadDialog.vue`(지난 조 수), `api/index.js` · `room/use-room.js`(채택 방식), `personas/PersonaDialog.vue`(삭제가 막힐 때). 9 · 10 · 11 · 12 · 15 · 18 · 20 · 21 · 22절 |
| 2026-12-04 | 커밋 전 검토: DB 대조 점검 상 · 중을 4(로그인 GRANT_NONE) · 8 · 9(채택 방식 · 질문 유형 없는 질문 · 지난 조 그대로) · 10 · 11 · 12 · 15(질문을 채우는 순서) · 18(결과의 까닭 글 · 개수 부족 · 일정 파일의 지난 조 · keptGroups) · 20(삭제 409 · 끈 뒤의 질문 · 묻는 창 글) · 21(부서 관리자 · 코드 그룹 18개) · 22절(페르소나 적용하기 팝업 · 띠 · regenerate API · follow-ups method)과 대조함. DB 설계 세션이 고치는 중인 docs/20261201 · tools/db 는 이 커밋에 넣지 않음 |
| 2026-12-04 | **DB 대조 점검 "하"**(사용자 지시 "권장안대로"): `room/use-room.js`(채택 실패 시 글로 더하던 길 삭제), `api/index.js`(`addQuestion` 삭제, `applicantSources` 더함), `features/agent/applicant-sources.js` → `mocks/applicant-sources.js`(옮김. 값 종류 · 시스템 계산 · `parseRule` 을 서버 쪽에 둠), `agent/rule-text.js`(목록을 인자로 받음), `AgentPrepTab.vue` · `QuestionTypeDialog.vue`(목록을 서버에서 받음, 테스트에 `tokens` 를 보내지 않음, 글 칸 `maxlength`), `AgentFollowUpTab.vue`(스위치 이름 "페르소나 지침 반영", 금지 질문 1,000자), `AgentReportTab.vue`(항목 이름 100 · 기준 500자), `mocks/question-types.js`(목록 경로), `mocks/server.js`(`POST /interviews/:id/questions` 삭제, `GET /agents/:id/applicant-sources`, 테스트가 글에서 항목을 읽음, `TEXT_MAX` · `TEXT_TOO_LONG`, " (가져옴 n)", 권한을 받은 곳마다 `u.grants`, `agentUse` 를 질문 묶음 기준으로, 쓰지 않는 값 경고 정리). 9 · 10 · 11 · 15 · 16 · 20 · 21 · 22절 |
| 2026-12-04 | 커밋 전 검토: DB 대조 점검 하를 2절(폴더 구조: applicant-sources 옮김) · 8 · 9(목록을 서버가 줌, 값 · 키 모양 6줄) · 10 · 11 · 15절(applicant-sources API, 테스트 API 의 tokens 삭제, 글 길이 · TEXT_TOO_LONG, 가져옴 n, 페르소나 지침 반영, 쓰는 중 기준) · 16 · 20(페르소나 길이) · 21절 2(받은 곳마다 권한) · 22절 10(POST 질문 더하기 삭제, 채택 실패 시 알림)과 대조함. DB 설계 세션이 고치는 중인 docs/20261201 · tools/db 는 넣지 않음 |
| 2026-12-04 | **배지 색 고르기**(DB 설계 세션이 넘긴 사용자 요청): `styles/main.css`(색 토큰 · `.tone-teal` ~ `.tone-slate`), `tailwind.config.js`(safelist), `lib/labels.js`(`BADGE_COLOR` · `badgeToneOf`, `QUESTION_RESULT.RETRY`), `mocks/codes.js`(그룹 `BADGE_COLOR`, `RETRY` 설명), `mocks/data.js`(견본 다섯의 색을 코드로), `mocks/server.js`(`badgeColors` · `GET /admin/personas/badge-colors` · 저장 때 색 검사 · `nextPersonaTone` 은 미리 고를 색만 · 다시 만든 띠의 `personaTone` 은 페르소나가 없으면 null), `api/index.js`(`personaApi.badgeColors`), `personas/PersonaDialog.vue`(배지 색 칸), `PersonaPage.vue` · `PersonaCompare.vue` · `interviewer/RegenBand.vue` · `RegenerateDialog.vue`(코드 → 점 색), `components/QuestionStatusCard.vue`(`RETRY`). 2 · 8 · 9 · 10 · 11 · 18 · 20 · 21절 |
| 2026-12-04 | 커밋 전 검토: 배지 색 고르기를 2(견본 수) · 8(제안 경로 · 오류 코드) · 9(색을 labels 표로만 칠함) · 10 · 11 · 18(RETRY) · 20(팝업의 배지 색 칸 · 저장 단추가 켜지는 조건 · 필수 안내 글 · 읽기 실패 · 끈 색 · API · 견본 색) · 21절(배지 색 그룹 · tone 값)과 대조함. 빠진 것 없음. DB 설계 세션이 고치는 중인 docs/20261201 은 이 커밋에 넣지 않음 |
| 2026-12-05 | **DB 설계와 대조한 목업 수정 1 ~ 4**(DB 설계 세션이 넘긴 사용자 결정): `lib/labels.js`(`SEASON_STATUS.READY`), `mocks/server.js`(준비 중 · 처음 올리면 진행 중 · 다시 열기 경로 삭제 · `closedBy` 삭제, 일정의 부문 · 직군 · 전공계열을 기본사항에서 읽음, 면접위원 줄은 사번 · 녹스아이디 · 이름 · 부서만, 사번 순, 일정 엑셀의 면접위원 열, `ngAsked` · 물었음 경로 둘 · `ngDropAsked` · `expDropAsked`, 경력 물었음의 꼬리 ↔ 위 질문), `mocks/newgrad.js`(일정 줄 · `SCHEDULE_COLUMNS`), `api/index.js`(`seasonApi.reopen` 삭제, `newGradAsked` · `markNewGradAsked`), `newgrad/NewGradHead.vue` · `NewGradPage.vue`(다시 열기 삭제), `SeasonListPage.vue`(준비 중 탭), `ApplicantsTab.vue`(올린 뒤 시즌을 다시 읽음, 마감 안내 글), `ScheduleTab.vue`(마감 안내 글), `interviewer/GroupRoomPage.vue`(물었음 표시를 서버에), `GroupPrepPage.vue` · `useNewGradGroup.js`(브라우저 창의 표시 지우기 삭제). 8 · 9 · 10 · 11 · 18 · 22절 |
| 2026-12-05 | **ID를 글자로 바꿈**(사용자 지시 "목업 코드는 DB 구조에 맞춰 수정하자", DB 설계 `db-review-20261204` 의 `sequences.md`): 에이전트 `AGT` · 질문 유형 `QTP` · 리포트 항목 `RPI` · 페르소나 `PSN` · 신입 채용 시즌 `NGR` + 날짜 8자리 + 번호 8자리. 새 파일 `mocks/ids.js`(`newId`). 숫자로 바꾸던 곳을 고침: `QuestionTypeAddDialog.vue` 의 가져오기(`.map(Number)` 때문에 글자 ID면 404), `NewGradPage.vue` 의 `Number(props.id)`, `CopySettingsCard.vue` · `QuestionTypeDialog.vue` · `RegenerateDialog.vue` 의 속성 형식, 가짜 서버의 `Number(id)` 비교, 질문 유형 순서 바꾸기(`POST …/question-types/order` 의 `ids.map(Number)` 때문에 400. 같은 날 바로잡음)와 ID 크기 정렬. 페르소나 문장 바꾸기 표를 견본 순서로 가리킴. 신입 새 면접 종류 코드 `KIND_` + 에이전트 ID의 날짜 · 번호 16자리(DB 설계 세션이 넘긴 요청, `agent-db.md` 2절 3번. 처음에는 끝 8자리였다). 8 · 9 · 15 · 18절 |
| 2026-12-05 | DB 설계 맞춤 6 ~ 17(10절 같은 날): 신입 파일 줄의 줄 수 · 파일 이름 · 화면에서 고친 횟수를 빼고 조마다 수정일로 동시 수정을 막음(18절 4), 경력 새 지원자만 받기 · 유형 판정 · 글자 ID · 30일 숨김 · 첨부파일 상태 여섯 · 다시 추출 뒤 자동으로 다시 만들기 · 탭 이름 "AI 리포트"(19절 2 · 8 · 11 · 12), 코드 관리 28개 그룹 · 30자 · 권한을 받은 곳 값 · 질문 은행 분야 고르기(21절 2 · 5 · 9), 물었음 표시에 면접 키(22절 10) |
| 2026-12-06 | 커밋 전 검토: 1 ~ 17을 다시 대조함. 지금 명세에 남아 있던 옛 탭 이름 "면접 평가"를 "AI 리포트"로 고침(2 · 8절). 나머지(동시 수정 409 `SCHEDULE_CHANGED`, `EXTRACT_RUNNING`, `BANK_FIELD` · `BANK_CATEGORY`, `GET /question-bank/fields`, 받기 전 · 받기 실패, 자동 다시 만들기 `ATTACHMENT_CHANGED`, 유형 없음 거르기, 30일 뒤 숨김, `EIV` · `ERM` · `EQI`, `PATCH /questions/:id` 의 `interviewId`)는 이미 18 · 19 · 21 · 22 · 9절에 있음 |
| 2026-12-06 | **화면이 코드 표에서 이름 · 순서 · 배지 색을 읽음**(DB 설계 세션이 넘긴 사용자 결정 1 ~ 3, `codes.md` 0.1절 · 2.29 ~ 2.31): 새 파일 `stores/codes.js`(GET /codes 로 받아 두기, 상태 배지 색의 RGB 클래스 만들기), `lib/labels.js`(표를 코드 그룹에 묶는 `code()`, `labelOf` · `toneOf` 가 코드 표 먼저, `codeOptions` · `codeOrder`, `RECRUITMENT_HALF` · `REPORT_SKIP_REASON` 새 표, `SPEAKER_METHOD` 를 표 모양으로 · `NONE` 뺌, `short` 뺌), `App.vue`(로그인하면 받고 로그아웃하면 지움), `StatusBadge.vue`, `mocks/codes.js`(31그룹 · 120코드 · 배지 색 코드 · `programUsed`), `mocks/server.js`(`GET /codes`, 배지 색 검사 `CODE_TONE_INVALID` · `CODE_TONE_NOT_ALLOWED`, 그룹 추가에 `programUsed: N`), `api/index.js`(`codeApi.all`), `admin/CodesTab.vue`(배지 색 고르기 · 미리보기, "프로그램이 봄" 안내, 저장하면 코드를 다시 받음), 직접 적어 둔 이름 · 순서를 코드 표로: `SeasonListPage`(상태 탭 · 반기 이름) · `SeasonCreateDialog`(반기) · `newgrad/ApplicantsTab` · `experienced/ApplicantsTab`(유형 고르기) · `newgrad/ScheduleTab`(면접 종류 탭) · `PersonaDialog`(질문 길이) · `PersonaPage`(질문 길이 칸 190px) · `ReportTab`(만들지 않은 까닭) · `ReviewPage` · `TranscriptPane`(말한 사람 · 알아낸 방법) · `QuestionStatusCard` · `AttachmentStatusCard`(줄 순서) · `QuestionTypeDialog`(질문 대상 · 애매할 때 단추 순서). 2 · 8 · 9 · 10 · 11 · 12 · 18 · 20 · 21절 |
| 2026-12-06 | 커밋 전 검토: 코드화 수정을 다시 대조함. 2 · 8 · 9 · 10 · 11 · 12 · 18 · 20 · 21절에 빠진 것이 없음을 확인(코드 읽는 때, 읽기 실패 때의 이름, 배지 색 칸이 숨는 그룹, 오류 `CODE_TONE_INVALID` · `CODE_TONE_NOT_ALLOWED`, 안내 글, 질문 길이 칸 190px). DB 설계 세션이 설계와 모두 맞다고 확인함("프로그램이 봄" 27개) |
| 2026-12-09 | **화면 전환 버튼**: 관리자의 이름 오른쪽에 두 칸 버튼 "관리자 · 면접위원"(새 부품 `components/SegmentedButtons.vue`). 관리자가 면접위원 화면의 주소를 열 수 있게 함(`router/index.js` 의 이동 규칙에서 "관리자는 면접위원 화면에서 돌려보낸다"를 뺌), 왼쪽 메뉴 · DS 로고가 지금 보는 화면을 따름(`AppShell.vue`). 면접위원 화면에서는 관리자도 자기가 들어가는 면접만 본다(서버는 그대로 사번으로 거른다). 견본 관리자 김서연을 견본 일정에 넣음(`mocks/newgrad.js` · `mocks/experienced.js`. 신입 일정에 든 사람 60 → 61명). 2 · 3 · 9 · 10 · 11 · 18 · 19 · 21 · 22절 |
| 2026-12-09 | 커밋 전 검토: 화면 전환 수정을 다시 대조함. 3절에 빠져 있던 것을 보탬(버튼을 보이는 기준 `isAdmin` 과 관리자 권한이 없는 사람에게 보이지 않는 것 — 사용자 확인, 로그인 중 권한이 빠진 사람, 화면 읽기 프로그램용 값, 로그인 뒤 `?next=` 로 면접위원 화면에 돌아가는 것). 19절 9의 직무 면접 자리 설명을 김서연이 든 것과 맞춤. `docs/dev-handoff.md` 의 역할 · 주소 설명에 화면 전환을 한 줄씩 보탬. 새 API · 오류 코드 · 데이터 항목은 없다(서버 경로는 그대로이고 `/me/…` 가 관리자에게도 답한다. 22절 1) |
| 2026-12-09 | **질문마다 페르소나를 적용하는 다시 만들기**(사용자 지시): `interviewer/RegenerateDialog.vue`("고른 질문 다시 만들기" 팝업으로 바꿈. 첫 칸 "페르소나 없이", 처음에는 고르지 않음), `interviewer/RegenBand.vue`(묶음의 페르소나 배지 · "n번째"를 빼고 "질문 n개 · 꼬리 질문 n개 · 마지막 (때)"), `interviewer/GroupPrepPage.vue` · `PrepPage.vue`(머리의 "페르소나 적용하기"와 한 번 더 묻는 줄 삭제, "고른 질문 다시 만들기"가 팝업을 띄움, 알림 글, 에이전트 한 줄의 글), 새 부품 `components/PersonaBadge.vue`, `components/PreparedQuestionList.vue` · `interviewer/GroupRoomPage.vue` · `room/QuestionTreePane.vue`(질문 유형 배지 앞 · "예상 꼬리 n" 뒤의 페르소나 배지), `room/RoomPage.vue`(제목 줄의 "내 페르소나" 삭제), `mocks/server.js`(기록을 `{ at, round, done: { 질문 · 꼬리 질문: { count, personaId } } }` 로, `myRegenInput` · `addMyPicks` · `personaBrief` · `myRegenBrief`, 400 `QUESTION_REQUIRED`, `PERSONA_REQUIRED` 삭제, 답의 `persona` · `followPersonas`, `myPersona` 삭제, 쓰는 페르소나 삭제 검사), `api/index.js`(설명). 1 · 2 · 9 · 10 · 11 · 12 · 20 · 22절을 고침. 묶은 목업으로 눌러 봄(신입: 질문 1 + 3번의 꼬리 1 → 행동 탐색형, 질문 2 → 기술 심층형, 4번의 꼬리 2 → 페르소나 없이, 다른 지원자에 갔다 옴, 조 면접의 배지, 처음 질문으로 / 경력: 상황 가정형 · 페르소나 없이, 면접 방의 배지. 콘솔 오류 0). 눌러 보지 못한 것: 쓰는 페르소나 삭제 409, 서버의 400 `QUESTION_REQUIRED` · `PERSONA_NOT_AVAILABLE`, 경력 면접 방의 예상 꼬리 질문 배지(면접을 시작해야 보인다), 어두운 화면 |
| 2026-12-09 | 커밋 전 검토: 질문마다 페르소나 수정을 다시 대조함. 2절의 새 부품 목록에 `PersonaBadge.vue` 를 보탬. 22절 7의 API 표에 빠져 있던 것을 보탬(같은 id 가 겹칠 때, 질문과 그 꼬리 질문을 함께 보낼 때, 한 요청에 페르소나 하나, 서버는 페르소나 ID만 적는 것, `regen.round` 의 뜻). 22절 3의 팝업에 카드 배지의 풍선말 없음 · 사용 중인 페르소나가 없을 때를 보탬. 11절의 예전 글 두 곳(2026-11-27 경력 사전 리포트, 2026-12-03 조 준비)에 지금은 없어진 것을 표시함. `docs/dev-handoff.md` 의 오류 코드 표에 400 `QUESTION_REQUIRED` 를 보탬 |
| 2026-12-09 | **문서 최신화(질문마다 페르소나)**: DB 설계가 고쳐진 것(질문 줄의 `persona_id` · `generated_question_set_id`, 묶음의 `persona_id` 삭제, 면접위원 묶음은 늘 `SELECTED`, 삭제 검사는 지금 쓰는 묶음만)을 9 · 10 · 12 · 20 · 22절 3("DB에 두는 모양")에 맞춤. 12절의 "DB 설계에 반영하는 일"은 끝나 빼고 "질문 하나만 되돌리기"만 남김. `docs/dev-handoff.md`(맨 위 알림, 4절 흐름 · 만들 것, 6절 데이터, 부록의 면접위원 API 경로 넷 · 페르소나 오류 코드), `docs/wbs-new-build.md` · `docs/sprint-plan-new-build.md` · `tools/wbs/wbs_new_data.py` 의 7.4.2 작업 이름("페르소나 · 이유" → "고른 질문마다 페르소나")을 고침. 목업 화면과 가짜 서버는 바꾸지 않았다 |
| 2026-12-09 | 커밋 전 검토: 문서 최신화를 DB 설계 파일(`db-review-20261204` 워크트리, 아직 커밋 전)과 다시 대조함. "처음 질문으로"가 내 묶음을 `is_current` = N 으로 돌리는 것(설계 2.2의 6번), 삭제 검사 문장, 인계 문서의 경로 넷(`api/index.js`) · `PERSONA_IN_USE` 글(가짜 서버)이 맞는지 확인. 22절 3에 `regen.round` 의 계산을 보탬. WBS 엑셀은 `tools/wbs/build_wbs_new.py` 로 다시 만들었고 표의 다른 줄은 바뀌지 않았다. 확인하지 못한 것: DB 설계의 변경 스크립트(`alter-20261209-question-persona.sql`)는 읽지 않았다 |
| 2026-12-09 | **질문과 함께 새로 나온 예상 꼬리 질문에도 페르소나 배지 · 말투**(사용자 결정 "시안 ①"). `mocks/server.js`(`applyMyPicks`: 다시 만든 질문의 꼬리 질문 모두에 `followRegenerated` = 참 · `followPersonas` = 질문의 페르소나, 새 표 `PERSONA_FOLLOWUPS` 로 꼬리 질문 문장을 페르소나 말투로 — 따로 다시 만든 꼬리 질문도), `PreparedQuestionList.vue` · `api/index.js`(설명만. 화면 코드는 그대로다). 2 · 9 · 10 · 11 · 12 · 22절 3 · 5 · 7을 고침. 묶은 목업으로 눌러 봄(신입 조 준비: 질문 1 행동 탐색형 → 꼬리 둘에 같은 배지와 그 말투 문장, 3번의 꼬리 1만 기술 심층형, 질문 4 페르소나 없이 → 질문과 꼬리 둘에 "다시 만듦", 1번의 꼬리 2만 상황 가정형 → 그 꼬리만 다른 배지, 띠 "질문 2개 · 꼬리 질문 2개", 조 면접 화면의 배지 / 경력 사전 리포트: 질문 2 컬처핏형 → 꼬리 둘에 같은 배지, 면접 방 질문의 배지), 콘솔 오류 0. 눌러 보지 못한 것: 경력 면접 방의 예상 꼬리 질문 배지(면접을 시작해야 보인다), 어두운 화면 |
| 2026-12-09 | 커밋 전 검토: "시안 ①" 수정을 다시 대조함. 가짜 서버의 바뀐 곳(`PERSONA_FOLLOWUPS`, `applyMyPicks` 의 `followRegenerated` · `followPersonas` 채우기, 따로 다시 만든 꼬리 질문의 문장)이 2 · 9 · 22절 3 · 5 · 7에 들어 있는지, 띠의 수(`myRegenBrief` 는 그대로)가 문서와 같은지 확인. DB 설계 문서의 표시 글이 같은 규칙으로 고쳐진 것을 읽어 확인하고 12절 · 22절 3의 "알렸다 · 확인하지 않았다"를 고침. 화면 코드(`.vue` 의 틀)는 바뀌지 않았다 |
| 2026-12-09 | **지원자 팝업에서 사전 리포트 다시 만들기와 질문 다시 만들기를 나눔**(사용자 결정 "1안으로 만들고"). `components/ApplicantQuestionDialog.vue`(사전 리포트 카드 머리의 "사전 리포트 다시 만들기" · 묻는 줄 · "다시 만드는 중입니다" · "잠김", 새 이벤트 `regenerate-brief`, 질문 쪽의 "사전 리포트를 다시 만들기 전에 만든 질문입니다. …" 한 줄, "전체 다시 만들기"의 확인 글 · 안내 글을 "사전 리포트는 그대로"로, "질문을 모두 골랐습니다. …" 삭제), `components/BriefCard.vue`(슬롯 `side` · `notice`), `components/QuestionStatusCard.vue`(설명 글), `lib/question-check.js`(`regenerateBrief`, 알림 "사전 리포트를 다시 만들었습니다. 질문은 그대로입니다." · 질문만 만든 뒤의 "질문을 다시 만들었습니다. …"), `api/index.js`(`experiencedApi.regenerateBrief` · `newGradApi.regenerateBrief`), `mocks/server.js`(`db.briefJobs` · `regenerateBrief` · `briefRunning` · `withBriefState`, 질문 작업의 `withBrief`, 새 경로 둘, 오류 `BRIEF_LOCKED` · `BRIEF_RUNNING`), 두 `ApplicantsTab.vue`. 문서: 2 · 8 · 9 · 10 · 11 · 12 · 18절 9 · 10 · 19절의 API 표. 눌러 본 것: 경력(단추 → 묻는 줄 → 만드는 중 → 끝난 뒤의 때 · 알림 · 질문 쪽 한 줄, 전체 다시 만들기 뒤 한 줄이 사라지고 사전 리포트의 때는 그대로, 잠긴 지원자의 "잠김", 줄의 "다시 만들기" 뒤 사전 리포트의 때가 바뀌고 한 줄은 없음), 신입(견본 파일을 올린 시즌에서 단추 → 끝). 콘솔 오류 0. 눌러 보지 않은 것: 어두운 화면, 사전 리포트를 만드는 동안 질문을 다시 만드는 것 |
| 2026-12-09 | **지원자 팝업의 "전체 다시 만들기"를 없앰**(사용자 결정 "없애기"). `components/ApplicantQuestionDialog.vue`(통째로 만드는 단추를 질문이 없거나 확인이 필요할 때만 보이게 — `wholeRegen`, 이름 "질문 만들기" / "질문 다시 만들기", 안내 글 · 사전 리포트 한 줄 · 모두 골랐을 때의 묻는 글), `mocks/server.js`(고른 질문을 다시 만든 때를 질문마다 적는 `partialRegen.doneAt`, `briefChanged` 를 질문마다), `lib/question-check.js`(주석). 문서: 2 · 8 · 9 · 10 · 11 · 12 · 18절 9. 눌러 본 것: 경력 정상 지원자(단추가 "고른 질문 다시 만들기"뿐, 사전 리포트를 다시 만든 뒤 한 줄 → 질문 하나만 다시 만들면 남음 → 전체 선택으로 모두 다시 만들면 사라짐, 모두 골랐을 때의 묻는 글), 경력 실패("질문 만들기" → 묻지 않고 만듦), 신입 개수 부족("질문 다시 만들기" → 묻는 띠 → 5개로 정상, 단추 사라짐) · 대체 질문(단추 보임). 콘솔 오류 0 |
| 2026-12-09 | 개수 부족 · 대체 질문의 "질문 다시 만들기"를 임의로 정한 것에서 결정으로 옮김(사용자 확인. 화면은 바꾸지 않음. 10 · 11 · 12절). 12절에 목록 줄의 "다시 만들기" · 한꺼번에 다시 만들기도 질문만 만들게 할지를 보탬 |
| 2026-12-09 | 목록 줄의 "다시 만들기" · "질문 n명 다시 만들기"는 지금대로 사전 리포트와 질문을 함께 만드는 것으로 정함(사용자 "지금대로 두기". 화면은 바꾸지 않음. 10 · 11 · 12절) |
| 2026-12-09 | 커밋 전 검토: 사전 리포트 · 질문 다시 만들기를 나눈 것과 "전체 다시 만들기"를 없앤 것을 다시 대조함. 18절 9에 "사전 리포트 다시 만들기" 단추가 꺼지는 조건을 보탬. 개발 인계 문서: API 수를 85 → 87개로, 부록 B에 `BRIEF_LOCKED` · `BRIEF_RUNNING` 을 보탬. WBS · 스프린트 계획은 작업 이름(7.1.4 "… 다시 만들기 · 면접일 잠금")이 이 범위를 이미 묶고 있어 고치지 않음(사전 리포트만 다시 만드는 API 하나가 그 작업에 더해진다). DB 설계는 DB 설계 세션에 두 번 알렸고 그쪽 반영은 확인하지 않음 |
| 2026-12-09 | **채용 시즌 머리의 "마감" · "지우기"를 맨 윗줄 오른쪽의 "시즌 마감" · "시즌 지우기" 단추로 옮김**(사용자 결정 "시안 ②로"). `features/newgrad/NewGradHead.vue`. 문서: 10 · 11 · 18절의 머리와 11. 눌러 본 것: 두 탭에서 같은 자리, "시즌 지우기" · "시즌 마감" 확인 팝업, 마감한 뒤 "시즌 지우기"만 남음, 1366 폭에서 가로 넘침 없음. 콘솔 오류 0. 눌러 보지 않은 것: 어두운 화면, 좁은 폭 |
| 2026-12-09 | 커밋 전 검토: 채용 시즌 단추를 옮긴 것을 다시 대조함. 18절의 머리 설명과 11(자리 · 모양 · 이름 · 도움말 · 마감한 시즌에 남는 단추 · 확인 팝업은 그대로), 10 · 11절에 들어가 있어 더 보탤 것이 없음. 개발 인계 문서 · WBS에는 이 단추의 자리를 적은 곳이 없어 고치지 않음 |
| 2026-12-09 | **경력 리포트 항목의 견본을 바꿈**(사용자 지시). `mocks/data.js`(`reportDefault` 의 경력 인성 넷 · 직무 넷), `mocks/experienced.js`(AI 리포트의 항목별 견본 글 `REPORT_ITEM_TEXT`: 새 이름 일곱을 넣고 Job Description · 보유역량 FIT · 이직 동기 · 조직 적응을 뺌). 화면 파일은 고치지 않음. 문서: 10 · 11 · 12 · 15절 8의 기본값 표 · 19절의 견본 글 · 22절 6. 눌러 본 것: 경력 신입박사 인성 · 직무와 기업경력+석사 인성의 리포트 작성 탭, 경력 > AI 리포트 팝업(인성 · 직무). 콘솔 오류 0. 눌러 보지 않은 것: 면접위원의 면접 후 화면(같은 항목을 읽는다) |
| 2026-12-09 | 커밋 전 검토: 경력 리포트 항목 견본을 바꾼 것을 다시 대조함. 바뀐 파일은 견본 데이터 둘뿐이고 화면 · API · 검증 규칙은 그대로다. 10절에 신입의 견본은 바꾸지 않는다는 결정(사용자 "경력만 두기")을 적고 11절의 임의 목록에서 뺌. 11절의 예전 기본값 설명(리포트 작성 탭을 가져올 때 정한 것)에 경력 견본이 바뀌었다는 말을 붙임. 개발 인계 문서 · WBS에는 견본 항목 이름을 적은 곳이 없어 고치지 않음. 면접위원의 면접 후 화면은 여전히 눌러 보지 않음 |
| 2026-12-14 | **신입 채용 시즌에 유형 하나**(사용자 결정. 10절). `SeasonCreateDialog.vue`(유형 묶음 단추 · 이름 채우기 · `applicantType` 보냄), `SeasonListPage.vue`(이름 아래 줄의 유형), `NewGradHead.vue`(설명 줄 앞의 유형), `ApplicantsTab.vue`(유형 셀렉트 박스 · 유형 열을 뺌, 올리기 창에 `lead`, 카드 각주), `ExcelUploadDialog.vue`(`byFileType` · `keptOther` 를 빼고 맨 위 알림 `lead`), `ScheduleUploadDialog.vue` · `ScheduleTab.vue`(안내 글), `mocks/server.js`(시즌의 `applicantType` · `SEASON_TYPE_INVALID`, 기본사항에 시즌의 유형을 적음, 유형마다 바꾸기 · 유형 거절 · `applicantTypes` · `keptOtherRows` 를 없앰, 견본 시즌의 유형 · 이름), `mocks/codes.js`(코드 그룹 "신입 유형 판정"을 지움), `api/index.js`. 8 · 9 · 11 · 12 · 18절 2 · 3 · 4 · 6 · 7 · 11 · 21절 |
| 2026-12-14 | 커밋 전 검토: 신입 채용 시즌의 유형을 다시 대조함. 18절 2에 지원자 목록이 거른 결과가 없을 때의 안내 글을 보탬. 화면의 알림 글 · 단추가 꺼지는 조건(유형이 없으면 "등록" 꺼짐) · 오류 코드(`SEASON_TYPE_INVALID`) · 응답에서 뺀 값(`applicantTypes` · `keptOtherRows`) · 견본 시즌 이름은 8 · 9 · 11 · 18절에 있다. 작업 규칙(CLAUDE.md 0장)에 새 브랜치 `feature-20261214` 를 적음 |
| 2026-12-14 | **채용 시즌 목록의 상태 탭을 셀렉트 박스로 바꿈**(사용자 지시). `newgrad/SeasonListPage.vue`(`FilterTabs` 를 빼고 `select.input`). 10 · 11 · 18절 11 |
| 2026-12-14 | **신입 채용 시즌 화면을 탭 셋으로 나눔**(사용자 결정). `newgrad/NewGradPage.vue`(탭 `questions` 를 더하고 `ApplicantsTab` 에 `view` 를 넘김), `NewGradHead.vue`(탭 줄 셋), `ApplicantsTab.vue`(`view` 로 단추 · 숫자 줄 · 파일 경고 · 도구 줄 · 표 열 · 표 아래 글 · 오른쪽 카드 · 빈 화면을 나눔, 오른쪽 카드를 1024px 이상에서 옆에), `admin/SystemStatusTab.vue`(안내 글). 10 · 11 · 18절 1 · 2 · 11 · 21절 |
| 2026-12-14 | 커밋 전 검토(두 번째): 채용 시즌 목록의 상태 셀렉트 박스와 시즌 화면의 세 탭을 다시 대조함. 18절 2의 표에 마감한 시즌의 단추와 질문 탭의 빈 화면 글(마감한 시즌)을, 표 아래에 탭을 옮길 때 다시 읽는 것과 "확인 필요만"이 꺼지는 조건을 보탬. 화면에서는 마감한 시즌의 질문 탭 빈 화면 글을 고침 |
| 2026-12-14 | **신입 지원자 탭의 "지원자 파일" 카드를 지움**(사용자 지시). `newgrad/ApplicantsTab.vue`(카드와 그 아이콘 · `CardHead` 가져오기를 지우고, 지원자 탭은 목록이 폭을 다 씀). 10 · 11 · 18절 2 |
| 2026-12-14 | **신입 지원자 탭에 지원자 상태 세 칸**(사용자 결정). `lib/labels.js`(`BRIEF_STATE` · `APPLICANT_QUESTION_STATE` · `SCHEDULE_STATE`), `mocks/server.js`(`ngApplicantState`: 목록 줄에 `briefState` · `scheduleState` · `schedules`), `api/index.js`(주석), `newgrad/ApplicantsTab.vue`("올라온 정보"를 빼고 세 칸 · 도움말 · 표 아래 글). 8 · 9 · 10 · 11 · 18절 2 |
| 2026-12-14 | 커밋 전 검토(세 번째): "지원자 파일" 카드를 지운 것과 지원자 상태 세 칸을 다시 대조함. 18절 1의 구조 그림, 18절 2의 예전 표 아래 글 · 18절 3의 카드 각주에 바뀌었다는 표시를 보탬. 화면 · API 주석 · 견본은 그대로 |
| 2026-12-14 | **신입 질문 탭에 면접 종류 탭**(사용자 결정). `mocks/server.js`(목록의 `interviewType` · `interviewKinds`(`ngInterviewKinds`), `questionSummary` · `regenerateCheckQuestions` 의 면접 종류 하나, 예약의 `interviewType`), `api/index.js`(`regenerateCheckQuestions(startAt, interviewType)` · 주석), `lib/question-check.js`(`regenerateRow(a, interviewType, kindLabel)`), `components/QuestionResultBadges.vue`(`bare`), `components/ApplicantQuestionDialog.vue`(`firstType`), `newgrad/RegenerateAllDialog.vue`(`kindLabel`), `newgrad/ApplicantsTab.vue`(면접 종류 탭과 고른 면접 종류로 좁힌 숫자 · 거르기 · 목록 · 단추 · 카드). 8 · 10 · 11 · 18절 2 |
| 2026-12-14 | 커밋 전 검토(네 번째): 면접 종류 탭을 다시 대조함. 18절 2의 표(제목 줄 단추)와 18절 9의 "다시 만드는 세 가지" · "사전 리포트를 함께 다시 만드는 길"에 신입 줄의 "다시 만들기"가 질문만 만든다는 것을 보탬. 화면 · API 주석은 그대로 |
| 2026-12-14 | **신입 지원자 상세**(사용자 결정). `newgrad/ApplicantDetailDialog.vue`(새로), `newgrad/ApplicantsTab.vue`(지원자 탭은 지원자 상세, 질문 탭은 지원자 팝업. "질문 탭에서 보기"), `components/BriefCard.vue`(`noChecks`), `mocks/server.js`(`sampleCheckPoint`: 질문마다 `checkPoint`, `ngScheduleOf`: 지원자 한 명 읽기에 상태 세 칸과 `schedules`). 8 · 9 · 10 · 11 · 18절 2 |
| 2026-12-14 | 커밋 전 검토(다섯 번째): 지원자 상세와 확인할 점을 다시 대조함. 18절 1의 구조 그림에 지원자 상세를, 18절 2 표의 "표 아래 글"에 바뀐 글을, 18절 9의 지원자 팝업에 "신입은 질문 탭에서만"을 보탬. 화면에서는 지원자 탭 표 아래 글과 `ApplicantsTab.vue` 맨 위 주석을 지원자 상세에 맞춤 |
| 2026-12-14 | **지원자 상세: 칸마다 따로 내리기 · "지원자" · "유형" 칸 빼기**(사용자 결정). `newgrad/ApplicantDetailDialog.vue`(두 칸 높이 고정 · 칸마다 내리기 · 맨 위로 돌아가기, 기본 정보 네 칸). 10 · 11 · 18절 2 |
| 2026-12-14 | 커밋 전 검토(여섯 번째): 칸마다 내리기와 네 칸을 다시 대조함. 11절의 "기본 정보 여섯 칸"을 네 칸으로 고치고, 화면 파일 맨 위 주석의 기본 정보 칸 목록을 고침. 화면 · 견본은 그대로 |
| 2026-12-14 | **에이전트 관리를 한 화면으로**(사용자 결정 "전체를 다 가져와서 수정해줘"). 새 `agent/AgentPage.vue` `AgentKindBar.vue` `AgentQuestionTab.vue` `QuestionTypeForm.vue` `SaveBar.vue`, 지움 `AgentListPage.vue` `AgentDetailPage.vue` `AgentHead.vue` `AgentPrepTab.vue` `QuestionTypeDialog.vue`, `AgentFollowUpTab.vue` · `AgentReportTab.vue`(머리 대신 저장 줄), `router/index.js`(예전 상세 주소 돌리기), `lib/unsaved.js`(`allow`), `api/index.js`(`orderQuestionTypes` 의 ranks), `mocks/question-types.js`(새 값 · 묶음 견본), `mocks/server.js`(새 값 저장 · 순위 · 질문 만들기 규칙 · 확인할 점 제목), `admin/UsersTab.vue`(권한 설명 글). 1 · 8 · 9 · 10 · 11 · 12 · 13 · 15절 0 |
| 2026-12-14 | **직무 지식 목록 탭을 뺌**(사용자 지시 "직무 지식 목록 탭은 빼자"). 지움 `agent/AgentKnowledgeTab.vue` `mocks/job-knowledge.js`, `AgentPage.vue`(탭 · 주소 맞추기에 주소 변화도 보게 함), `AgentQuestionTab.vue` · `QuestionTypeForm.vue`(지식 목록 배지 · 체크 칸), `mocks/question-types.js`(지식 질문 유형 견본), `mocks/server.js`(지식 목록 API · 지식 질문 만들기), `api/index.js`(`jobKnowledge`). 1 · 8 · 9 · 10 · 11 · 12 · 13 · 15절 0 |
| 2026-12-14 | 커밋 전 검토(일곱 번째): 에이전트 관리 한 화면과 직무 지식 목록 빼기를 문서와 대조. 15절 3) ~ 6)(예전 목록 · 머리 · 질문 준비 · 4단계 팝업) 머리에 "0)이 먼저, 파일 지움" 안내를 달고, 7) 꼬리 질문 추천의 되돌리기 · 저장이 아래 저장 줄로 옮겨진 것과 금지 질문 도움말의 탭 이름을 고침 |
| 2026-12-14 | **에이전트 관리의 저장 방식을 맞춤**(사용자 지시 "1번 부터"). 새 `agent/AgentSettingTab.vue`(생성 설정, 저장 따로), `AgentQuestionTab.vue`(질문 유형만. 지우기 · 가져오기를 저장 줄로, 저장 전 확인 창 하나, 순서 견주기), `QuestionTypeAddDialog.vue`(고른 것을 넘김), `AgentKindBar.vue`("면접 종류 고치기" 창), `AgentPage.vue`(두 탭), `lib/unsaved.js`(개발팀 원본으로 되돌림), `api/index.js` · `mocks/server.js`(가져오기 API 뺌, 가져올 질문 유형에 모든 칸). 8 · 10 · 11 · 14절, 15절 0 |
| 2026-12-14 | 커밋 전 검토(여덟 번째): 저장 방식 맞추기를 문서와 대조. 1절 화면 목록의 질문 유형 · 생성 설정 줄에 `AgentSettingTab.vue` 를 더함. 안 맞는 곳 2번(고르는 줄이 다섯 겹)은 시안 셋을 보였고 사용자가 "일단 내버려 두자"라고 해 고치지 않았다 |

## 15. 에이전트 관리 (`/agent`, `features/agent/`)

> **2026-11-30**: 개발팀 v2 화면을 가져와 이 절의 일부가 바뀌었다. 바뀐 것은 23절에 있고, 어긋나면 23절이 먼저다.

관리자의 세 번째 메뉴다. 기존 목업의 에이전트 관리를 본보기로 `.vue` 파일로 새로 썼다(개발팀 원본에는 없는 화면). 2026-11-27 **1대N 구조**로 바꿨다: 신입 · 경력 → 유형 → 면접 종류 여러 개. 면접 종류 하나가 에이전트 하나다.

### 0) 2026-12-14 한 화면으로 바꿈 (참고 목업 v4. 아래 3) ~ 6)보다 먼저다)

2026-12-14 사용자 결정("참고 목업이랑 에이전트 관리 부분에서 비교해보자" → 다른 곳 일곱 가지 → "전체를 다 가져와서 수정해줘"). 참고 목업 v4의 에이전트 관리와 견줘 다른 곳 일곱 가지를 모두 가져왔다. 아래 3) 목록 · 4) 상세의 머리 · 5) 질문 준비 탭 · 6) 4단계 팝업은 예전 모양이다. 동작 규칙(1대N, 면접 AI N이면 꼬리 질문 · 리포트 탭 숨김, 지우기 조건, 이름 · 코드 고치기, 가져오기, 대상 조건 글 · 검사 · 테스트)은 그대로이고 화면 배치와 저장 방식이 바뀌었다.

- **① 한 화면**(`AgentPage.vue`): 목록(예전 `AgentListPage.vue`) → 상세(예전 `AgentDetailPage.vue`)를 합쳤다. 위에서 차례로 고른다.
  - 제목 줄: "에이전트 관리" + 한 줄 설명, 오른쪽 "면접 종류 추가"(보통 단추. 고른 유형에 더한다. 팝업은 그대로 `AgentKindDialog.vue`. 더하면 그 면접 종류를 고른다).
  - 고르는 줄: 구분 바꾸기 단추(신입 · 경력) | "유형" + 유형 칩(고른 칩은 파란 테두리 · 옅은 면).
  - 카드 맨 위: 면접 종류 탭(이름 + "사용"(초록) · "사용 안 함"(회색) 배지).
  - 면접 종류 줄(`AgentKindBar.vue`, 예전 `AgentHead.vue` 에서 옮김): "면접 종류 이름" + 이름(경력은 "코드" + 코드) + 연필 | 사용 여부 스위치 · 면접 AI 사용 여부 스위치(마우스를 올리면 뜻) · "이 줄은 누르면 바로 저장됩니다" · 오른쪽 끝 "면접 종류 지우기". 연필은 **"면접 종류 고치기" 창**을 연다: 면접 종류 이름(20자) · (경력) 면접 종류 코드(30자, 대문자. 이 면접 종류로 만든 질문이나 면접 일정이 있으면 꺼 두고 주황 글로 까닭) · 취소 · 저장(바뀐 것이 있을 때만 켜짐. 이름과 코드를 한 번에 `PATCH /agents/:id`). 예전에는 줄 안에서 바로 고쳐, 줄 안에 파란 "저장"이 하나 더 생겼다. 사용 여부 N이면 아래에 주황 세로선 안내.
  - 하위 탭: 질문 유형 · 생성 설정 · 꼬리 질문 추천 · 리포트 작성(면접 AI 사용 여부 Y일 때만). 면접 AI 사용을 끌 때 꼬리 질문 · 리포트 탭을 보고 있으면 먼저 질문 유형 탭으로 옮긴다(고치던 값이 있으면 묻고, "버리기"를 누르면 탭만 옮긴다. 스위치는 다시 눌러야 꺼진다).
  - 주소: `/agent?track=&type=&id=&sub=`(sub: types · setting · follow-up · report). 틀리거나 없으면 신입 · 첫 유형 · 첫 면접 종류 · 질문 유형으로 맞춘다. 예전 상세 주소 `/agent/:id?tab=` 는 같은 면접 종류를 고른 이 화면으로 돌린다(`router/index.js`). 다른 면접 종류를 고르면 하위 탭은 그대로(꼬리 질문 · 리포트였으면 질문 유형).
  - 저장 줄(`SaveBar.vue`): 탭마다 화면 아래에 붙어 있다(sticky). 왼쪽에 "바뀐 것이 없습니다" / "저장하지 않은 변경: 새 질문 유형 n개 · 고친 질문 유형 n개 · 지울 질문 유형 n개 · 순서 · 순위 묶음"(주황. 생성 설정 탭은 "질문 수 · 공통 금지 질문") / 저장할 수 없는 까닭(빨강, 예: "‘새 질문 유형’의 질문 유형 이름을 채워 주세요", "‘…’ 이름이 두 번 있습니다"). 오른쪽 "되돌리기" · "저장". 꼬리 질문 추천 · 리포트 작성 탭도 머리의 단추 대신 이 줄을 쓴다.
  - **저장 규칙**(2026-12-14 사용자 지시("목업이 뭔가 안 맞는게 있는거 같아" → 안 맞는 곳 다섯 가지 가운데 "1번 부터": 저장 방식이 섞인 것)): 면접 종류 줄의 것(두 스위치 · 이름 · 코드 · 면접 종류 지우기)은 면접 종류 자체의 값이라 누르면 바로 저장한다(이름 · 코드는 창의 "저장"). 그 아래 탭 안의 값은 탭마다 아래 저장 줄의 "저장"으로만 저장한다. 탭마다 저장이 따로라, 저장하지 않은 값이 있으면 다른 면접 종류 · 유형 · 구분 · 하위 탭(질문 유형 ↔ 생성 설정 포함)으로 가기 전에 묻는다. 예전에는 질문 유형 · 생성 설정이 저장을 함께 써서 생성 설정 탭의 "저장"이 보이지 않는 질문 유형까지 저장했고, 질문 유형 지우기 · 가져오기는 누르면 바로 저장됐다. `lib/unsaved.js` 는 개발팀 원본과 같다(한때 더했던 `allow` 를 뺐다).
- **② 질문 유형 탭**(`AgentQuestionTab.vue` 왼쪽 420px + `QuestionTypeForm.vue` 오른쪽): 왼쪽 목록에서 고르면 오른쪽에서 바로 고친다(예전 4단계 팝업 `QuestionTypeDialog.vue` 는 지웠다).
  - 왼쪽 머리: "질문 유형 우선순위" · "사용 n / m개" · (i) → "질문을 만드는 규칙" 창(8줄: 우선순위대로 · 같은 순위 묶음 안에서는 관련이 큰 것부터 나눠서 · 최대 질문 수 · 해당 안 하면 건너뜀 · 모자랄 때만 · 대체 질문 · 모자라면 더 만들기 · 확인하려는 것 → 확인할 점 → 질문). 아래 한 줄 "위 순위부터 질문을 만듭니다. 같은 묶음 안의 질문 유형은 우선순위가 같고, 묶음 안의 순서는 뜻이 없습니다."
  - 순위 묶음 상자: 머리에 검은 "n순위" · (둘 이상이면) "같은 순위 k개"(파랑) · 묶음 이름(묶음 안 질문 유형의 묶음 이름 가운데 첫 것) · ▲▼(묶음을 위 · 아래로. 이웃 묶음과 자리를 바꾼다). 줄: 이름 · 배지(새로 추가 · 고침 · 모자랄 때만 · 금지 질문 있음 · 대상 조건 상태) · 설명 한 줄 · 오른쪽 "위와 묶기"(묶음의 첫 줄, 1순위 묶음 빼고: 그 묶음 전체를 바로 위 묶음과 같은 순위로) 또는 "떼기"(묶음의 둘째 줄부터: 떼어 그 묶음 바로 아래의 새 순위로) · 사용 스위치. 순위는 늘 1부터 빈틈없이 다시 매긴다. 끌어 놓기와 줄마다의 ▲▼ · 삭제 단추는 없앴다(지우기는 오른쪽 칸).
  - 목록 아래: "질문 유형 추가"(점선 단추 → 새로 만들기 · 다른 면접 종류에서 가져오기 창. 새로 만들기는 맨 아래 새 순위에 빈 줄을 더하고 고른다. 가져오기는 고른 것을 맨 아래 새 순위에 하나씩 더하고 첫 것을 고른다(같은 이름이 있으면 " (가져옴)" · " (가져옴 2)" …, 테스트 기록과 묶음 이름은 비운다). 둘 다 저장 전까지 "새로 추가"이고, 저장할 때 `POST /agents/:id/question-types` 로 만든다) · "모든 질문 유형에 공통 적용"(회색 상자, 고치지 않는 시스템 규칙 셋: 같은 경험이나 영역에 질문이 몰리지 않게 / 특이사항이 없는 지원자도 주요 활동과 경험으로 / 블라인드 정보는 질문과 근거에 넣지 않음. 각주 "이 면접 종류에서 따로 막을 질문은 생성 설정 탭의 공통 금지 질문에").
  - 오른쪽 칸 머리: "n순위" · 이름 · (새것이면 "새로 추가") · "지우기"(목록에서 빼고 저장할 때 지운다. 저장 전 새것은 그냥 뺀다). 지울 것이 있으면 탭 맨 위에 주황 세로선 "저장하면 지웁니다: {이름들}. 되돌리려면 아래 ‘되돌리기’를 누르세요."
  - 오른쪽 칸 본문(위에서 아래로): 질문 유형 이름 | 묶음 이름(선택) · 설명 (누구에게) · 질문 생성 기준 (무엇을 보고 어떻게 묻나) · **확인하려는 것**(도움말: AI가 이 글을 보고 지원자마다 확인할 점을 쓰고, 확인할 점 하나에 질문 하나를 만든다. 18절 2 "지원자 상세") · 대상(모든 지원자 / 조건에 해당하는 지원자 칩) → 조건이면 대상 조건 글 · 넣은 항목 배지 · "지원자 정보 항목 넣기"(펼치면 검색 + 항목 목록. 누르면 커서 자리에 「지원자 정보.항목」) · 검사(쓸 수 없는 항목 빨간 세로선, 모호한 표현 주황 세로선 + 문장 붙이기 단추, 날짜 안내) · 판단이 애매하면(질문 만들지 않음 · 질문 만들기) · 회색 상자 "실제 지원자로 테스트"(테스트함 · 테스트 안 함, 다시 뽑기 · 테스트 실행, 결과 표, 번호로 지원자 넣기) · 질문 예시(첫 줄은 질문, 다음 줄부터는 예상 꼬리 질문) · 대체 질문 | 금지 질문(선택) · 체크 칸 "위 순위로 질문 수를 채우지 못할 때만 사용"(모자랄 때만) · 마지막 저장.
  - 저장: 아래 저장 줄의 "저장" 하나로 지울 질문 유형 → 고친 질문 유형 → 새 질문 유형 → 순서와 순위(새것 · 지운 것이 있거나 순서 · 묶음을 바꿨을 때)를 차례로 저장한다. 지울 것이 있거나 고친 질문 유형에 쓸 수 없는 항목 · 모호한 표현이 있으면 한 번에 묻는다(창 "저장하기 전에 확인해 주세요": 지울 것 "질문 유형 n개를 {에이전트}에서 지웁니다: {이름들}. 이미 만든 질문은 그대로 남습니다. 지운 것은 되돌릴 수 없습니다." · 쓸 수 없는 항목 · 모호한 표현 문단, 단추 돌아가서 수정 · "지우고 저장"(빨강, 지울 것이 있을 때) 또는 "그대로 저장"). 순서 · 순위 묶음은 숫자가 아니라 차례와 묶음 모양으로 견준다(위 순위를 지워 숫자만 당겨진 것은 바뀐 것으로 치지 않는다). 중간에 실패하면 알림을 띄우고 고치던 값을 남긴 채 다시 읽는다. 알림: "{에이전트}의 질문 유형을 저장했습니다.( n개를 지웠고, 이미 만든 질문은 그대로 남습니다.) 이제부터 만드는 질문에 적용됩니다."
- **③ 확인하려는 것**(`purpose`), **④ 같은 순위 묶음**(`rank` · `group`), **⑤ 모자랄 때만**(`onlyFill`): 질문 유형의 새 값(8절). 견본은 확인하려는 것을 질문 생성 기준의 첫 문장에서 짓고, 공채 인성(2 · 3번째를 "경험 심층형"으로 묶음, 마지막을 모자랄 때만) · 기업경력 인성(3 ~ 5번째를 묶음, 마지막을 모자랄 때만)에만 묶음 · 모자랄 때만을 넣었다.
  - 질문을 만드는 규칙(목업 `sampleQuestions`): 순위대로, 같은 순위 묶음 안에서는 지원자마다 고르는 차례를 돌린다(실제로는 지원서와 관련이 큰 것부터) → 모자랄 때만 유형은 1단계에서 빼고, 모자라면 순위대로 하나씩 먼저 쓴다 → 그래도 모자라면 우선순위가 높은 유형부터 더 만든다.
  - 확인할 점(18절 2): 확인하려는 것이 있으면 "{확인하려는 것} 확인"을 제목으로 쓴다(없으면 질문 생성 기준의 첫 문장).
- **⑥ 생성 설정 탭**(`AgentSettingTab.vue`. 저장 줄이 따로다. 알림 "{에이전트}의 생성 설정을 저장했습니다. 이제부터 만드는 질문에 적용됩니다."): 지금 저장된 설정 한 줄(파란 세로선) · 지원자 한 명에게 만드는 최대 질문 수 | 질문마다 예상 꼬리 질문 수(± 단추) · 공통 금지 질문(선택) · 마지막 저장. 예전 질문 준비 탭의 오른쪽 열이다. 질문을 만드는 규칙은 질문 유형 탭의 (i) 창으로 옮겼다.
- **⑦ 직무 지식 목록 탭은 뺐다**(2026-12-14 사용자 지시 "직무 지식 목록 탭은 빼자"): 참고 목업의 직무 지식 목록(직군마다 "알아야 할 지식" 항목 · 기대 수준 · 질문 예시 · 추천 꼬리 질문)을 한 번 넣었다가 같은 날 뺐다. 그 목록을 쓰는 것도 함께 뺐다: 질문 유형의 체크 칸 "직무 지식 목록에서 질문 만들기"(`knowledge`), 신입 직무 면접의 견본 "직무 필수 지식 검증형", 제안 API `GET /agents/:id/job-knowledge`, 견본 `mocks/job-knowledge.js`. 탭이 없으면 관리자가 볼 수 없는 목록으로 질문을 만들게 되기 때문이다. 예전 주소의 `sub=knowledge` 는 질문 유형으로 맞춘다.
- 가져오지 않은 것: 참고 목업의 공통 적용 규칙 가운데 "첫 질문 추천은 적합도 상위 3개"(평가는 4차 미팅에서 뺐다), 질문 규칙의 "페르소나별 질문도 함께 만들어 둔다"(우리는 면접위원이 페르소나로 다시 만든다), 참고 목업의 견본 질문 유형(이력서 내용 불일치 · 자기소개서 연계형 …). 견본은 우리 것에 새 값만 붙였다.
- 지운 파일: `AgentListPage.vue` `AgentDetailPage.vue` `AgentHead.vue` `AgentPrepTab.vue` `QuestionTypeDialog.vue`.

### 1) 에이전트와 고유키

- **에이전트 = 면접 종류 하나**: 구분 · 유형 아래에 매달린 면접 종류마다 하나씩 있는 AI 설정이다(질문 유형 · 질문 생성 설정 · 꼬리 질문 추천 · 리포트 작성). **유형 하나에 면접 종류 여러 개**(1대N. 2026-11-27 사용자 결정). 견본은 유형마다 인성 면접 · 직무 면접 둘로 시작하고, 관리자가 **추가 · 삭제 · 이름 고치기**를 한다.
- 구분 · 유형은 정해진 키다(`lib/labels.js`). 면접 종류는 **코드**(`interviewType`)와 **이름**(`name`)을 가진다. 저장과 연결은 코드(같은 유형 안에서 겹치지 않음)와 `id` 로 하고, 이름은 고쳐도 연결이 끊기지 않는다.

| 종류 | 값 이름 | 값 |
|---|---|---|
| 구분 | `track` | `NEW_GRAD` 신입, `EXPERIENCED` 경력 |
| 유형 | `applicantType` | `OPEN` 공채, `INTERN` 인턴, `SCHOLARSHIP` 장학생, `PHD` 신입박사, `CAREER` 기업경력, `CAREER_PHD` 기업경력+박사(새 값), `CAREER_MASTER` 기업경력+석사 |
| 면접 종류 코드 | `interviewType` | 견본 `PERSONALITY` · `JOB`. 경력은 관리자가 적는다(채용 시스템이 면접 일정에 주는 면접 종류 코드와 같게). 신입은 시스템이 붙인다(`KIND_` + 에이전트 ID의 날짜 · 번호 16자리, 21자. 예 `KIND_2026120500000161`. 화면에는 내지 않는다. 신입 일정 파일에 면접 종류 칸이 없다) |
| 면접 종류 이름 | `name` | 견본 "인성 면접" · "직무 면접". 관리자가 고친다(20자, 같은 유형 안에서 겹치지 않음) |

- 유형이 속한 구분: 신입 — 공채 · 인턴 · 장학생, 경력 — 신입박사 · 기업경력 · 기업경력+박사 · 기업경력+석사. 유형은 관리자가 더하지 않는다(12절).
- 에이전트의 이름은 "신입 · 공채 · 인성 면접"처럼 이어 쓴다(`agentLabel()`. 면접 종류 부분은 `name`). 팝업 제목, 알림, 복사할 면접 종류 고르기에 쓴다.
- **질문을 만드는 면접 종류**(2026-11-27 사용자 결정): 신입 · 경력 모두 지원자의 구분 · 유형에 등록된 면접 종류 가운데 **사용 여부가 Y인 것마다** 만든다(1개면 1벌, 3개면 3벌). 사용 여부를 켰다가 끈 면접 종류(`everUsed`)는 새로 만들거나 다시 만들지 않고, 이미 만든 질문은 그대로 보인다(지원자 목록의 배지는 흐리게).
- **경력 면접 일정과 잇기**: 일정의 (지원자의 유형, 면접 종류 코드)로 면접 종류 한 줄을 찾는다. 면접위원의 면접 전 화면과 면접 방에는 그 면접 종류의 질문만 보인다. 맞는 것이 없거나 한 번도 쓰지 않은 면접 종류면(`kindMissing`) 면접위원 화면에 질문 없이 "맞는 면접 종류가 없습니다 / 이 면접의 면접 종류(코드 X)와 맞는 면접 종류가 없습니다. 관리자에게 알려 주세요.", 관리자 경력 > 면접 일정 탭의 그 줄에 빨간 배지 "확인 필요"와 오른쪽 카드의 빨간 안내가 나온다.
- 신입은 일정과 잇지 않는다. 조 면접 · 지원자 팝업에 그 지원자의 유형에 등록된 면접 종류마다 탭이 나온다.
- 키 값은 개발팀 명세의 값에 임의로 이은 것이다. 실제 키가 정해지면 바꾼다(12절).

### 2) 구조와 주소

```text
에이전트 관리 (/agent?track=NEW_GRAD|EXPERIENCED&type=OPEN…) = 구분 탭 → 유형 → 면접 종류 카드
 ├ 면접 종류 추가 팝업(AgentKindDialog)
 └ 면접 종류(에이전트) 상세 (/agent/:id?tab=follow-up|report)
     ├ 질문 준비 (처음 탭, tab 없음) → 질문 유형 추가 · 수정 팝업
     ├ 꼬리 질문 추천 (?tab=follow-up)
     └ 리포트 작성 (?tab=report)
```

- 관리자만 쓴다. 면접위원이 주소를 열면 자기 처음 화면으로 간다. API도 관리자가 아니면 403이다.
- **구분과 유형은 주소에 남긴다**(`?track=` · `?type=`). 없거나 틀린 값이면 신입과 그 구분의 첫 유형으로 보고 주소를 그 값으로 바꾼다. 상세의 "← (유형)"은 이 주소로 돌아온다.
- 상세의 탭은 주소에 남아 뒤로 가기로 돌아갈 수 있다. 없는 탭 값은 질문 준비로 본다.
- 없는 에이전트 번호로 들어오면 빨간 알림 "에이전트를 찾을 수 없습니다."와 함께 목록으로 돌아간다.
- 왼쪽 메뉴는 목록과 상세 모두에서 "에이전트 관리"가 켜진다.
- 파일: `AgentListPage.vue`(목록), `AgentKindDialog.vue`(면접 종류 추가 팝업), `AgentDetailPage.vue`(에이전트를 읽어 탭에 넘김), `AgentHead.vue`(머리), `AgentPrepTab.vue`, `QuestionTypeDialog.vue`, `AgentFollowUpTab.vue`, `CopySettingsCard.vue`, `AgentReportTab.vue`, `applicant-sources.js`.

### 3) 에이전트 목록 (`/agent`)

> **2026-12-14**: 이 화면은 0) "한 화면으로 바꿈"으로 바뀌었고 파일도 지웠다. 아래는 예전 모양이다. 동작 규칙은 0)에 적은 대로 그대로 쓴다.

- 제목 "에이전트 관리", 설명 "유형마다 면접 종류가 있고, 면접 종류마다 질문 유형 · 꼬리 질문 · 리포트를 정합니다." **오른쪽 위에 주요 단추 "+ 면접 종류 추가"**(파란 단추. 다른 화면의 "사용자 추가" · "질문 유형 추가"와 같은 자리 · 모양. 2026-11-27 사용자 결정). 지금 고른 유형에 더한다(풍선말 "(유형) 유형에 면접 종류를 더합니다"). 누르면 아래 팝업.
- 제목 아래 **탭 줄 신입 | 경력**(`tab` / `tab-on`, 아이콘 GraduationCap · Briefcase, 크기 15. 밑줄은 탭 너비만큼). 예전의 검색 칸 · 전체/신입/경력 · 표는 없앴다.
- 본문은 왼쪽 280px + 오른쪽(`grid lg:grid-cols-[280px_minmax(0,1fr)]`).
- **왼쪽 카드 "유형"**(Layers 아이콘, 오른쪽 "n개"): 줄마다 유형 이름(굵게)과 "면접 종류 n개". 사용 중인데 질문 유형이 없는 면접 종류가 있으면 주황 " · 질문 유형 없음 n". 고른 줄은 옅은 파란 바탕에 왼쪽 3px 파란 줄. 누르면 주소의 `type` 이 바뀐다.
- **오른쪽**: "(유형)의 면접 종류 n개" 아래에 카드 2열(좁으면 1열). 순서는 면접 종류의 `order`(더한 순서).
  - 카드 머리: Bot 아이콘 + 면접 종류 이름 + ›(누르면 상세. 길면 말줄임), 오른쪽에 "면접 AI 사용 여부" Y/N 배지와 "사용 여부" Y/N 배지(`YnBadge`). 사용 여부 N인 카드는 흐리게.
  - **카드의 줄 = 상세의 탭**(2026-11-27 사용자 요청: 면접 AI가 N이면 탭을 숨기는 것에 맞춰 목록도 정리). 면접 AI가 N이면 "질문 준비" 한 줄만, Y면 세 줄이다. 줄을 누르면 그 탭으로 간다.
    - **질문 준비**(ListChecks): 질문 유형 이름 배지 2개 + "+n"(`NameChips`). 없으면 주황 "질문 유형 없음". 그 아래 흐린 한 줄 "질문 유형 n개 · 질문 최대 n개 · 예상 꼬리 질문 n개"(질문 생성 설정의 `maxQuestions` · `maxFollowUps`).
    - **꼬리 질문 추천**(MessagesSquare, 면접 AI Y만): "실시간 추천 · 한 번에 n개"(꼬리 질문 추천 탭의 `count` → `followUpCount`). 누르면 `?tab=follow-up`.
    - **리포트 작성**(FileText, 면접 AI Y만): "리포트 항목 n개"(`reportItemCount`). 누르면 `?tab=report`.
  - 각주: "면접 종류 이름을 누르면 설정 화면으로, 줄을 누르면 그 탭으로 바로 갑니다. 면접 AI가 N이면 꼬리 질문 추천 · 리포트 작성이 없고 질문 준비만 있습니다. 지원자의 질문은 그 유형에서 사용 여부가 Y인 면접 종류마다 만듭니다."
- 에이전트가 하나도 없으면 "에이전트가 없습니다 / 유형과 면접 종류가 정해지면 여기에 보입니다."

**면접 종류 추가 팝업**(`AgentKindDialog.vue`, 넓은 팝업, 제목 "(유형)에 면접 종류 추가")
- 맨 위: "(구분) · (유형) 유형에 면접 종류를 더합니다. 이 유형의 지원자는 사용 여부가 Y인 면접 종류마다 질문을 받습니다."
- **면접 종류 이름**(필수, 예시 "예: 임원 면접", 20자): 도움말 "화면과 리포트에 보이는 이름입니다. 나중에 고칠 수 있습니다. (20자까지)". 같은 유형에 같은 이름이 있으면 빨간 "같은 유형에 같은 이름의 면접 종류가 있습니다."
- **면접 종류 코드**(경력만, 필수, 예시 "예: EXECUTIVE", 적으면 대문자): 도움말 "채용 시스템이 면접 일정에 주는 면접 종류 코드와 같게 적습니다. 이 코드로 면접 일정과 이어집니다." 형식이 틀리면 "영문 대문자 · 숫자 · _ · - 로 30자까지 적어 주세요.", 겹치면 "같은 유형에 같은 코드의 면접 종류가 있습니다."
- **시작 방법**(하나만)
  - **다른 면접 종류에서 복사**(처음 값): 고르는 칸("공채 · 직무 면접"처럼. 같은 구분의 면접 종류만, 이 유형의 것이 먼저, 사용 안 함이면 뒤에 "(사용 안 함)"). 아래 복사할 것 셋(처음에는 모두 켬): "질문 유형 · 질문 생성 설정"(옆에 "질문 유형 n개 · 공통 금지 질문 포함"), "꼬리 질문 추천"("지침 · 개수 · 금지 질문"), "리포트 작성"("리포트 항목 n개"). 하나도 고르지 않으면 빨간 "복사할 것을 하나 이상 골라 주세요."
  - **빈 설정으로 시작**: "질문 유형 없이, 꼬리 질문 · 리포트는 기본값으로 시작합니다"
  - 각주 "같은 구분(신입)의 면접 종류만 복사할 수 있습니다. 신입과 경력은 참고하는 지원자 정보가 달라 질문 유형의 대상 조건이 맞지 않습니다."
- **면접 AI 사용 여부** 스위치: 복사면 원본의 값, 빈 설정이면 꺼짐에서 시작.
- 회색 상자: "처음에는 사용 여부 N으로 만듭니다. 설정을 확인한 뒤 사용 여부를 켜면 그때부터 이 유형의 지원자에게 이 면접 종류의 질문을 만듭니다."
- 단추 "취소" / **"추가"**(이름 · 코드(경력)가 맞고 복사할 것이 있을 때만 켜짐. 누르는 동안 "더하는 중…"). 끝나면 그 면접 종류의 설정 화면으로 가고 알림 "‘(이름)’ 면접 종류를 더했습니다. 설정을 확인한 뒤 사용 여부를 켜면 질문을 만들기 시작합니다."

### 4) 에이전트 상세의 머리 (세 탭 공통, `AgentHead.vue`)

> **2026-12-14**: 이 화면은 0) "한 화면으로 바꿈"으로 바뀌었고 파일도 지웠다. 아래는 예전 모양이다. 동작 규칙은 0)에 적은 대로 그대로 쓴다.

- 맨 위 줄: **"← 에이전트 관리"**(흐린 굵은 글자. 누르면 `/agent?track=…&type=…` 로, 그 유형이 골라져 있다. 2026-12-03 디자인 점검으로 옆의 경로 "에이전트 관리 › (구분) › (유형)"를 빼고 다른 화면처럼 돌아가기 하나만 둔다). 오른쪽 끝에 **"면접 종류 지우기"**(빨간 글자의 작은 단추, 휴지통 아이콘).
- 두 스위치 줄 끝에 흐린 작은 글 **"두 스위치는 누르면 바로 저장됩니다"**(2026-12-03 디자인 점검. 아래 탭의 내용은 오른쪽 위 "저장"을 눌러야 저장되므로 구분해 적는다).
- 탭 줄: 면접 AI 사용 여부가 N이라 "질문 준비" 탭 하나만 남으면 **탭 줄을 그리지 않고 가는 구분선만** 둔다(2026-12-03 디자인 점검).
- 제목 줄: 제목 "(유형) · (면접 종류 이름)"(예: "공채 · 인성 면접"), **연필 단추**(풍선말 "면접 종류 이름 고치기"), 구분 배지.
  - 연필을 누르면 제목 자리가 "(유형) ·" + 입력칸(20자) + "저장" · "취소"로 바뀐다. Enter 저장, Esc 취소. 알림 "면접 종류 이름을 ‘(새 이름)’(으)로 바꿨습니다. 이미 만든 질문과 리포트에도 새 이름으로 보입니다." 같은 유형에 같은 이름이면 409 `AGENT_NAME_DUPLICATE`.
- 그 아래 한 줄에 스위치 둘(**누르는 즉시 저장**, `PATCH /agents/:id`. 저장하는 동안은 모두 꺼진다)과, 경력이면 **면접 종류 코드**.

| 칸 | 켜짐일 때 글 | 꺼짐일 때 글(주황) | 알림 |
|---|---|---|---|
| 면접 AI 사용 여부 (`liveEnabled`) | 녹음 · 실시간 꼬리 질문 · AI 리포트 | 끔 · 미리 만든 질문과 예상 꼬리 질문으로 면접 | 아래 글 |
| 사용 여부 (`enabled`) | 이 면접 종류의 질문을 만듭니다 | 질문을 만들지 않습니다 | "사용 여부를 Y로 바꿨습니다. 이 유형의 지원자에게 이 면접 종류의 질문을 만듭니다." / "사용 여부를 N으로 바꿨습니다." |
| 면접 종류 코드(경력만) | 코드(예: JOB)와 "고치기" | | "면접 종류 코드를 (코드)(으)로 바꿨습니다." |

  - 면접 AI 사용 여부 하나가 그 면접 종류를 쓰는 면접의 녹음, 실시간 꼬리 질문, AI 리포트를 모두 정한다.
  - **면접 AI 사용 여부가 N이면 꼬리 질문 추천 · 리포트 작성 탭을 숨긴다**(2026-11-27 사용자 결정). 탭 줄에는 질문 준비만 남는다. 끌 때 그 두 탭 가운데 하나를 보고 있었으면 질문 준비로 넘어간다. 그 탭의 주소(`?tab=follow-up` · `?tab=report`)로 들어와도 질문 준비를 보여 주고 주소에서 `tab` 을 뺀다. 숨겨도 **설정은 지우지 않고 그대로 남는다**. 다시 켜면 두 탭이 돌아온다. 알림: 끌 때 "면접 AI 사용을 껐습니다. 꼬리 질문 추천 · 리포트 작성 탭을 숨겼습니다(설정은 그대로 남습니다).", 켤 때 "면접 AI 사용을 켰습니다. 꼬리 질문 추천 · 리포트 작성 탭이 다시 보입니다."
  - 질문 생성 설정의 "질문마다 예상 꼬리 질문 수" 도움말 끝 문장: 면접 AI가 Y면 "면접 중에 추천하는 실시간 꼬리 질문은 ‘꼬리 질문 추천’ 탭에서 정합니다.", N이면 "이 면접 종류는 면접 AI를 쓰지 않아, 면접 중에는 이 예상 꼬리 질문을 씁니다."
  - 면접 종류 코드의 "고치기"는 **쓰인 곳이 없을 때만** 켜진다(풍선말 "이 면접 종류로 만든 질문이나 면접 일정이 있어 코드를 바꿀 수 없습니다."). 누르면 그 자리가 입력칸 + "저장" · "취소". 신입은 코드를 화면에 내지 않는다.
- 탭 줄: 질문 준비 · 꼬리 질문 추천 · 리포트 작성(아이콘 크기 15. 면접 AI가 N이면 질문 준비만). 제목 줄 오른쪽: 그 탭의 주요 단추(질문 준비 "질문 유형 추가", 꼬리 질문 추천 · 리포트 작성 "되돌리기"와 "저장").
- 사용 여부가 N이면 머리 아래 주황 안내: 켠 적이 있으면 "사용 여부가 N인 면접 종류입니다. 새로 질문을 만들지 않고, 이미 만든 질문은 그대로 보입니다. 다시 켜면 이 유형의 지원자에게 질문을 만듭니다.", 켠 적이 없으면(새로 더한 것) "아직 쓰지 않는 면접 종류입니다(사용 여부 N). 설정을 확인한 뒤 사용 여부를 켜면 이 유형의 지원자에게 이 면접 종류의 질문을 만들기 시작합니다."
- **면접 종류 지우기**: 누르면 확인 팝업 "면접 종류를 지울까요? / ‘(유형) · (이름)’ 면접 종류와 그 설정(질문 유형 n개, 꼬리 질문 추천, 리포트 작성)을 지웁니다. 되돌릴 수 없습니다." — "취소" / 빨간 "지우기"(누르는 동안 "지우는 중…"). 지우면 알림 "‘(이름)’ 면접 종류를 지웠습니다."와 함께 그 유형의 목록으로 돌아간다.
  - **지울 수 없을 때는 단추가 꺼지고 풍선말로 까닭을 보여 준다**: 이 면접 종류로 만든 질문 · 면접 일정 · 질문 은행의 질문이 있으면(쓰는 중의 기준은 질문 묶음이나 면접 일정이 있는가다. 사용 여부를 켠 적이 있는지는 보지 않는다 — 2026-12-04 DB 대조 점검 B-4, DB 3.16 규칙 1-3. 새 면접 종류의 처음 사용 여부는 N) "이 면접 종류로 만든 질문(n명) · 면접 일정(n건) · 질문 은행의 질문(n개)이 있어 지울 수 없습니다. 대신 사용 여부를 N으로 바꿔 주세요."(0인 것은 빼고 적는다), 유형의 마지막 면접 종류면 "유형마다 면접 종류가 하나는 있어야 해서 지울 수 없습니다." 서버도 409 `AGENT_IN_USE` · `AGENT_LAST` 로 막는다.
- 상세의 세 탭에 공통인 동작
  - 읽는 동안: 머리의 제목 자리에 "…"가 나오고 탭 본문에는 회색 줄 3개가 나온다. 탭 단추는 에이전트를 읽은 뒤에 눌린다.
  - 탭을 옮기면 그 탭의 값을 서버에서 다시 읽는다. **저장하지 않고 탭을 옮기거나 목록으로 가면 바꾼 값이 사라지고, 묻지 않는다.** 꼬리 질문 추천 탭의 카드 머리에 "저장 안 됨" 배지가 있을 뿐이다(리포트 작성 탭에는 배지가 없고 "저장" 단추가 켜져 있는 것으로 안다).
  - 서버 요청이 실패하면 빨간 알림으로 서버가 준 글을 보여 주고 화면의 값은 그대로 둔다.
- 기존 머리에서 뺀 것: 코드 배지, 상태 배지, 설명, "정보 고치기" 팝업(이름 · 설명 · 추천 페르소나 · 사용 스위치), 추천 페르소나, "쓰는 면접" 줄.

### 5) 질문 준비 탭 (`AgentPrepTab.vue`)

> **2026-12-14**: 이 화면은 0) "한 화면으로 바꿈"으로 바뀌었고 파일도 지웠다. 아래는 예전 모양이다. 동작 규칙은 0)에 적은 대로 그대로 쓴다.

- 제목 줄 오른쪽(2026-12-03 사용자 지시 "질문 준비의 전체에 대한 저장을 관리하는 버튼으로 수정하자". 꼬리 질문 추천 · 리포트 작성 탭과 같은 자리): 보조 단추 **"질문 유형 추가"**(+ 아이콘) → **"되돌리기"** → 주 단추 **"저장"**.
  - "질문 유형 추가"는 **질문 유형 추가 창**(6)을 연다(새로 만들기 / 다른 면접 종류에서 가져오기).
  - "저장" · "되돌리기"는 이 탭의 **세 구역 전체**(질문 유형의 순서 · 사용 여부, 질문 생성 설정, 공통 금지 질문)를 맡는다. 구역마다 따로 있던 저장 단추는 없앴다. 하나라도 바꾸면 켜지고, 바꾼 것이 없으면 꺼져 있다. 바꾼 구역의 머리에는 주황 배지 **"저장 안 됨"**이 붙는다.
  - "되돌리기": 세 구역을 저장된 값으로 돌린다(묻지 않는다).
  - "저장": **바꾼 구역만** 차례로 저장한다 — 순서가 바뀌었으면 `POST /agents/:id/question-types/order`, 사용 스위치를 바꾼 질문 유형마다 `PUT /agents/:id/question-types/:qid`(`enabled` 만 바꾼 전체 값), 질문 생성 설정이 바뀌었으면 `PUT /agents/:id/question-setting`, 공통 금지 질문이 바뀌었으면 `PUT /agents/:id/question-ban`. 그 뒤 질문 준비를 다시 읽는다. 알림 "(에이전트)의 질문 준비를 저장했습니다. 이제부터 만드는 질문에 적용됩니다." 저장 중에는 "저장하는 중…"이고 세 단추와 ▲▼ · 스위치 · 숫자 · 금지 질문 입력이 꺼진다. 중간에 실패하면 알림을 띄우고, 저장하지 못한 것은 고치던 그대로 남긴 채 다시 읽는다(앞에서 저장된 구역은 "저장 안 됨"이 사라진다). 실제 서버는 한 번에 받는 경로를 두는 것이 낫다(9절).
  - 저장하지 않은 것이 있으면 탭을 바꾸거나 나가려 할 때 `UnsavedDialog` 로 먼저 묻는다(아래 질문 유형 목록의 설명과 같다).
- 탭 위 한 줄: "위에 있을수록 먼저 질문을 만듭니다. 끌거나 ▲▼로 순서를 바꾸고, 질문 유형을 누르면 수정 팝업이 열립니다. 이 화면에서 바꾼 것은 오른쪽 위 ‘저장’을 눌러야 저장됩니다."
- 왼쪽 카드 **"질문 유형 우선순위"**. 머리 오른쪽에 "사용 m / n개"(질문 유형이 없으면 나오지 않음), 순서나 스위치를 바꿨으면 주황 배지 **"저장 안 됨"**. 줄마다 왼쪽부터:
  - 끌기 손잡이(⠿), 순번 원, 질문 유형 이름과 배지들 — "사용 안 함"(회색 점) · "금지 질문 있음"(주황) · **상태 배지 하나**(아래 표), 설명(한 줄 말줄임), 셋째 줄 "대상 조건: (글 그대로, 「」 포함)"(한 줄 말줄임, 전체는 마우스를 올리면) 또는 "대상: 모든 지원자 (대상 조건 없음)".
  - 오른쪽: ▲ ▼, **사용 스위치**, **휴지통**. 사용 안 함인 줄은 글을 흐리게(스위치와 단추는 또렷하게).
  - **끌어 놓기 · ▲▼ · 사용 스위치는 화면의 값만 바꾼다. 제목 줄의 "저장"을 눌러야 저장된다**(2026-12-03 사용자 지시. 그 전에는 바꾸는 즉시 저장했다). 끄는 동안 끌고 있는 줄은 흐리게, 놓을 자리는 회색 면. 맨 위의 ▲, 맨 아래의 ▼는 꺼진다. 스위치를 저장된 값으로 되돌리면 바꾼 것에서 빠진다(순서도 저장된 순서와 같아지면 "저장 안 됨"이 사라진다).
  - 저장하지 않은 순서 · 스위치가 있으면 탭을 바꾸거나 나가려 할 때 `UnsavedDialog` 로 먼저 묻는다(질문 생성 설정 · 공통 금지 질문과 함께. 문구 "저장하지 않은 질문 유형의 순서 · 사용 여부, 질문 생성 설정이나 공통 금지 질문이 있습니다. 버리면 고치던 내용이 사라집니다."). 질문 유형을 고치거나 더하거나 가져오거나 지운 뒤 목록을 다시 읽을 때도 저장하지 않은 순서 · 스위치는 남긴다(지워진 질문 유형은 빼고, 새로 생긴 것은 맨 아래에 붙인다).
  - 휴지통: 한 번 묻고 바로 지운다(되돌릴 수 없어 저장 단추를 기다리지 않는다). `ConfirmDialog` "질문 유형 삭제" — "‘(이름)’ 질문 유형을 (에이전트 이름)에서 삭제합니다. 삭제한 뒤에는 되돌릴 수 없습니다." 단추 "취소" / 빨간 "삭제". 알림 "‘(이름)’ 질문 유형을 삭제했습니다."
  - 줄의 나머지를 누르면(또는 줄에서 Enter) 질문 유형 수정 팝업(6).
  - 없으면 "아직 질문 유형이 없습니다 / 질문 유형 추가를 눌러 이 에이전트의 첫 질문 유형을 만들어 주세요."
  - 아래 글: "스위치를 켠 질문 유형으로만 질문을 만듭니다. 지원자마다 대상 조건에 해당하는 질문 유형을 위에서부터 골라 질문을 만들고, 해당하지 않는 질문 유형은 건너뜁니다. 순서와 스위치는 오른쪽 위 ‘저장’을 눌러야 저장되고, 저장한 뒤에 만드는 질문부터 적용됩니다. 삭제는 한 번 묻고 바로 지웁니다."

| 상태 배지 (화면이 대상 조건 글을 검사해 정한다. `ruleStatus()`, 먼저 맞는 것 하나) | 언제 |
|---|---|
| 모든 지원자 (파랑) | 질문 대상이 모든 지원자 |
| 수정 필요 (빨강) | 대상 조건에 이 구분에서 쓸 수 없는 「지원자 정보.항목」이 있다 |
| 기준 확인 필요 (주황) | 기준이 모호한 표현이 있다(6의 표) |
| 테스트 안 함 (회색 점) | 지금 대상 조건 글로 테스트하지 않았다(`testedRule` ≠ `rule`). 가져온 질문 유형도 여기에 든다 |
| (없음) | 조건이 있고 위에 걸리는 것이 없다 |
- 오른쪽 카드 **"질문 생성 설정"**(오른쪽 열의 맨 위. 2026-11-27 사용자 결정): 이 에이전트로 질문을 만들 때의 개수를 정한다. 기본 페르소나는 2026-12-03 사용자 지시("기본페르소나 지정 부분을 삭제해주고")로 뺐다.
  - 맨 위 한 줄: 지금 **저장돼 있는** 설정을 한 문장으로 — "지원자 한 명에게 질문 최대 5개, 질문마다 예상 꼬리 질문 최대 2개"(꼬리 질문이 0이면 "…, 예상 꼬리 질문은 만들지 않음").
  - **최대 질문 수**: − 숫자 + (`NumberStepper.vue`)와 "개". **1~10**, 처음 값 5. 도움말 "지원자 한 명에게 면접 한 번에 만드는 질문의 최대 개수입니다. (1~10)". 사용 중인 질문 유형이 이 수보다 적으면 주황 글 "사용 중인 질문 유형이 8개라 질문이 8개까지만 만들어집니다."
  - **질문마다 예상 꼬리 질문 수**: − 숫자 + 와 "개". **0~4**, 처음 값 2. 도움말 "질문을 만들 때 미리 붙이는 꼬리 질문의 최대 개수입니다. 0이면 만들지 않습니다. (0~4) 면접 중에 추천하는 실시간 꼬리 질문은 ‘꼬리 질문 추천’ 탭에서 정합니다."
  - 머리 오른쪽: 바꿨으면 주황 배지 "저장 안 됨". 아래 줄: "마지막 저장 (날짜) · (사람)"(저장한 적이 없으면 "처음 값 그대로입니다."). 저장 · 되돌리기는 제목 줄의 것을 쓴다(2026-12-03에 카드의 단추를 없앴다).
  - 각주: "저장한 뒤에 만드는 질문부터 적용됩니다. 이미 만든 질문은 바뀌지 않고, 다시 만들 때 새 값이 쓰입니다."
  - **규칙**
    - 질문 수와 예상 꼬리 질문 수는 **질문을 만드는 때의 값**이 그 질문에 쓰인다. 설정을 바꿔도 이미 만든 질문은 그대로이고, 관리자가 질문을 다시 만들면(18절 9) 새 값으로 만들어진다. 면접위원이 조 면접에서 자기 화면에만 다시 만드는 질문(22절 3)도 그때의 값을 쓴다.
    - 질문은 정한 수(최대 질문 수)를 채운다(2026-12-04 DB 대조 점검 A-4, db-rules.md 6절 24번. 전에는 유형이 모자라면 덜 만들고 정상으로 봤다): ① 대상 조건에 해당하는 질문 유형(모든 지원자 포함)을 우선순위대로 하나씩 만든다 ② 모자라면 우선순위가 높은 유형부터 질문을 더 만든다(같은 유형의 두 번째 질문) ③ 사용 중이거나 해당하는 질문 유형이 없으면 질문 유형 없이 지원자 정보만 보고 만든다 — 질문의 질문 유형 칸이 비고, 화면에는 질문 유형 이름 자리에 "질문 유형 없음", 우선순위는 나오지 않고, 참고한 정보는 "지원자 정보". 결과는 정상이고 까닭 "사용 중이거나 해당하는 질문 유형이 없어 지원자 정보만 보고 만들었습니다." ④ 그래도 정한 수보다 적으면 "개수 부족"(18절 9). AI가 응답하지 못해 대체 질문을 넣을 때는 ②③을 하지 않는다.
    - 페르소나는 에이전트에 정하지 않는다(2026-12-03에 기본 페르소나를 뺐다). 면접위원 화면(신입 조 면접 22절 3, 경력 사전 리포트 22절 5, 경력 면접 방 22절 10)에는 처음 질문이 페르소나 없이 보이고, 면접위원이 "질문 다시 만들기"에서 고른 페르소나만 그 사람 화면에 입혀진다. "질문 다시 만들기" 팝업의 페르소나는 처음에 "페르소나 없이"가 골라져 있다(앞서 다시 만들었으면 그때 고른 것).
- 오른쪽 카드 **"공통 금지 질문"**: "이 에이전트의 모든 질문 유형에 적용됩니다. 질문 유형마다 따로 둘 금지 질문은 그 질문 유형의 수정 팝업에 적습니다.", 여러 줄 입력(예시 글 "예: 출신 지역, 가족 관계, 혼인 여부를 묻는 질문은 하지 않는다"), 아래 "마지막 저장 (날짜) · (사람)"(저장한 적이 없으면 "(선택) 비워 둬도 됩니다."). 바꿨으면 머리 오른쪽에 주황 배지 "저장 안 됨". 저장 · 되돌리기는 제목 줄의 것을 쓴다(2026-12-03에 카드의 단추를 없앴다).
- 오른쪽 카드 **"질문을 만드는 규칙"**: 1. 지원자마다 대상 조건에 해당하는 질문 유형(모든 지원자에게 묻는 것 포함)을 우선순위대로 고릅니다. 2. 질문 생성 설정의 최대 질문 수까지 질문을 만들고, 질문마다 정해 둔 수까지 예상 꼬리 질문을 붙입니다. 3. 우선순위가 높아도 대상 조건에 해당하지 않으면 건너뛰고 다음 순위로 넘어갑니다. 판단이 애매할 때는 질문 유형마다 정한 대로(질문 만들지 않음 · 질문 만들기) 합니다. 4. AI가 질문을 만들지 못하면 그 질문 유형의 대체 질문을 대신 넣습니다.
- 질문 유형을 더하거나 고치거나 지우거나 순서를 바꾸면 목록 카드의 "질문 준비" 줄(질문 유형 배지와 개수)에 반영된다.

### 6) 질문 유형 만들기 · 수정 팝업 (`QuestionTypeDialog.vue`, `QuestionTypeAddDialog.vue`, `rule-text.js`)

> **2026-12-14**: 이 화면은 0) "한 화면으로 바꿈"으로 바뀌었고 파일도 지웠다. 아래는 예전 모양이다. 동작 규칙은 0)에 적은 대로 그대로 쓴다.

> **2026-12-02**: 사용자 결정("질문 유형 가져오기" → "권장대로")으로 참고 목업(사용자가 올린 `dsinterview_mockup.html` 12/2판)의 질문 유형 기능을 그대로 가져오고 모양만 우리 것으로 그렸다. 2026-11-27에 되돌렸던 두 가지(대상 조건을 글로 적기, 단계 팝업)를 이번 결정으로 다시 넣었다(10절). 예전의 "지원자 정보 · 항목 · 조건을 고르는 상자"와 "모두 만족 / 하나라도 만족"은 없앴다.

**질문 유형 추가 창** (`QuestionTypeAddDialog.vue`, 질문 준비 탭의 "질문 유형 추가")

- 팝업(최대 860px). 제목 "질문 유형 추가 · (에이전트 이름)".
- 창 안에 카드를 두지 않는다. 구역 머리(굵은 제목 + 아래 선) "새로 만들기" 아래에 위아래 선으로 나눈 한 줄 **"새 질문 유형 만들기"**(오른쪽 › ) — "질문 유형 이름, 질문 생성 기준, 대상 조건을 직접 적습니다." 누르면 이 창이 닫히고 아래의 4단계 팝업이 새로 만들기로 열린다.
- **"다른 면접 종류에서 가져오기"**(오른쪽 흐린 글 "같은 구분(신입)의 다른 면접 종류에서 만든 질문 유형입니다"): 같은 구분의 다른 면접 종류(다른 유형 포함, 자기 자신 제외)마다 머리 줄 "(유형) · (면접 종류) · n개", 그 아래 질문 유형마다 고르기 칸, 이름(굵게), 같은 이름이 지금 목록에 있으면 회색 배지 "같은 이름이 있음", 설명, "대상 조건: (글을 풀어 쓴 것)" 또는 "대상: 모든 지원자"(한 줄 말줄임, 전체는 마우스를 올리면). 풀어 쓰기: 「학력사항.환산학점」 → 학력사항의 ‘환산학점’.
  - 목록은 최대 420px, 넘치면 안에서 스크롤. 읽는 동안 회색 뼈대, 못 읽으면 "가져올 질문 유형을 불러오지 못했습니다" + "다시 읽기". 목록은 위아래 선으로만 나누고(상자 없음), 머리 줄은 스크롤해도 위에 붙어 있다. 가져올 것이 없으면 가운데 흐린 글 "가져올 수 있는 질문 유형이 없습니다. 같은 구분의 다른 면접 종류에 질문 유형이 있으면 여기에 나옵니다."
  - 각주 "가져오면 맨 아래 순위에 복사됩니다. 원래 질문 유형은 그대로 남고, 가져온 뒤에는 서로 따로 고칩니다. 같은 이름이 있으면 이름 뒤에 ‘(가져옴)’이 붙습니다."
- 아래 단추 "취소", **"추가 n개"**(고른 것이 없으면 "추가"로 꺼져 있다. 누르는 동안 "가져오는 중…"). 알림 "질문 유형 n개를 가져왔습니다. 우선순위 맨 아래에 들어갔습니다."
- 가져온 것은 **복사본**이다: 새 id, 같은 이름이 있으면 " (가져옴)"을 붙인다(그래도 겹치면 " (가져옴 2)", " (가져옴 3)" …. 앞서 붙은 " (가져옴)"은 떼고 붙이므로 겹쳐 붙지 않고, 100자를 넘으면 앞 이름을 줄인다. 2026-12-04 DB 대조 점검 C-9), **테스트 기록(`testedRule`)은 지운다** → 목록에 "테스트 안 함". 나머지 칸(대상 조건 글 · 판단이 애매하면 · 질문 예시 · 대체 질문 · 금지 질문 · 사용)은 그대로.

**4단계 팝업** (`QuestionTypeDialog.vue`)

- 넓은 팝업(최대 1080px). **높이는 단계마다 같다**(화면 높이의 88%. 단계를 옮겨도 창이 위아래로 움직이지 않고, 넘치면 안에서 스크롤). 단계마다 내용은 구역 머리(굵은 제목 + 아래 선)로 나누고, ① · ④ · ②(모든 지원자)는 오른쪽 340px에 "질문 유형 요약", ②(조건)는 오른쪽 340px에 "지원자 정보 항목"을 둔다(왼쪽 선으로 나눔. 1024px보다 좁으면 아래로 내려간다). 제목 "질문 유형 만들기 · (에이전트 이름)" / "질문 유형 수정 · (에이전트 이름)".
- 맨 위 **단계 줄**: ① 무엇을 물을까 — ② 누구에게 물을까 — ③ 실제 지원자로 테스트 — ④ 마무리. 지금 단계는 검은 원 + 굵은 글.
  - **새로 만들 때**: 보기만 한다(누를 수 없다). 지나온 단계는 원 안에 ✓. "다음"을 눌러야 넘어가고, 넘어갈 때 칸을 검사한다.
  - **고칠 때**: 단계를 누르면 바로 옮긴다. 어느 단계에서든 "저장"할 수 있다. 단계 설명 끝에 "위의 단계를 눌러 바로 옮길 수 있고, 어느 단계에서든 저장할 수 있습니다."
  - 질문 대상이 "모든 지원자"이면 ③은 흐리게 "(건너뜀)"이고 누를 수 없다(이전 · 다음도 ③을 건너뛴다).
- 단계 줄 아래 한 줄 설명(단계마다):
  1. "이 질문 유형으로 무엇을 확인하려는지 적습니다."
  2. "이 질문을 누구에게 할지 AI에게 설명합니다. 이 기준으로 모든 지원자의 질문을 먼저 만들고, 면접위원이 나중에 페르소나로 질문을 바꿔도 이 기준은 그대로입니다. 지원자 정보 항목을 넣어 구체적으로 적을수록 판단이 정확해집니다."
  3. "실제 지원자로 대상 조건이 뜻대로 동작하는지 확인합니다. 건너뛸 수도 있습니다."
  4. "꼭 채우지 않아도 되는 설정입니다. 비워 두고 저장해도 됩니다."

**① 무엇을 물을까**

| 항목 | 필수 | 입력 | 도움말 |
|---|---|---|---|
| 질문 유형 이름 | 필수 | 한 줄, 100자(예: 고학점 / 경력: 잦은 이직) | 질문 준비 목록에 이 이름으로 나옵니다. |
| 설명 | 필수 | 한 줄, 500자(예: 학점이 높은 사람) | 어떤 지원자에게 쓰는 질문 유형인지 한 줄로 적습니다. |
| 질문 생성 기준 | 필수 | 여러 줄 | AI가 질문을 만들 때 따르는 기준입니다. 무엇을 확인할지 구체적으로 적습니다. |

- 구역 머리 "질문 유형 정보". 필수 칸에 `*` 표시나 빨간 오류 글을 두지 않는다. 대신 셋을 다 채우기 전에는 "다음"(고칠 때는 "저장")이 꺼져 있고, 마우스를 올리면 "질문 유형 이름, 설명, 질문 생성 기준을 채워 주세요."가 보이며, 오른쪽 요약 맨 아래에도 같은 글 + "다 채우면 다음으로 넘어가고 추가할 수 있습니다."(고칠 때 "… 저장할 수 있습니다.")가 나온다(다른 화면의 "채우기 전에는 단추를 꺼 둔다"와 같은 방식).

**② 누구에게 물을까**

- 구역 머리 "질문 대상"과 그 오른쪽 작은 단추 둘: **"조건에 해당하는 지원자"**(처음 값, `target: RULE`) / **"모든 지원자"**(`ALL`). 켜진 쪽은 테두리 + 눌린 면.
- **모든 지원자**: 회색 상자 "대상 조건 없이 모든 지원자에게 이 질문 유형의 질문을 만듭니다. 지원 동기처럼 누구에게나 묻는 질문에 씁니다. 실제 지원자로 테스트하는 단계는 건너뜁니다." 저장하면 `rule` · `testedRule` 은 빈 값이 된다.
- **조건에 해당하는 지원자**: 왼쪽 넓은 칸 + 오른쪽 340px 목록.
  - **대상 조건**(칸 라벨. 오른쪽 흐린 글 "AI에게 이 글이 그대로 전달됩니다"): 여러 줄 글, 1,000자. 예시 글 신입 "예: 「학력사항.환산학점」이 4.3 이상인 지원자", 경력 "예: 「근무경력.입사일」부터 「근무경력.퇴사일」까지 24개월 미만인 경력이 2건 이상인 지원자". 비어 있으면 "다음" · "저장"이 꺼지고(마우스를 올리면 "대상 조건을 적어 주세요.") ③의 "테스트 실행"도 꺼진다.
  - **「지원자 정보.항목」**: 글 안에 지원자 정보 항목을 이 모양으로 넣는다. 「」 안은 **화면 이름**이다(지원자 정보 이름 + 점 + 항목 이름). 저장도 이 글 그대로 하고 AI에게도 이 글이 그대로 간다. 읽는 규칙: 정규식 `/「([^」.]+)\.([^」]+)」/g`.
  - 글 아래 **"판단에 쓸 항목 n개"** + 넣은 항목마다 배지 "(지원자 정보) › (항목)"(같은 것은 한 번). 쓸 수 없는 항목은 빨간 배지(마우스를 올리면 까닭). 하나도 없으면 흐린 글 "오른쪽 목록에서 항목을 누르면 커서 자리에 「지원자 정보.항목」이 들어갑니다."
  - 그 아래 **검사 결과**(경고는 색 면 대신 왼쪽 세로선):
    - 빨간 세로선 — 쓸 수 없는 항목: "「X.Y」 이 구분의 지원자 정보에 없는 이름입니다" / "「X.Y」 ‘X’에 없는 항목입니다" / "「시스템 계산.Y」 이 구분에서 쓸 수 없는 계산 항목입니다"(신입에서 총 경력 등).
    - 주황 세로선 — 기준이 모호한 표현(아래 표). 고를 말이 있으면 그 아래 작은 단추들. 누르면 글 끝에 문장을 붙인다(끝의 마침표 · 빈칸을 정리하고 ". " 뒤에 붙인다).
    - 회색 세로선 — 안내: 항목을 하나도 넣지 않았으면 "지원자 정보 항목을 넣지 않았습니다. 오른쪽에서 항목을 누르면 글에 들어가고, AI가 그 값을 먼저 봅니다." 학력 · 경력 · 근무 항목을 넣고 "공백 · 빈 기간 · 속하지 않는"을 썼는데 시스템 계산 항목이 없으면 "여러 줄의 날짜를 이어 계산하는 일은 AI가 자주 틀립니다. 「시스템 계산.최대 공백 기간(개월)」처럼 서버가 미리 계산한 값을 쓰면 정확해집니다."

| 모호한 표현 (`ambig()`, 참고 목업 그대로) | 조건 | 묻는 글 | 단추 → 붙이는 문장 |
|---|---|---|---|
| 공백 개월 수 | "공백 · 속하지 않는 기간 · 빈 기간"이 있고 "숫자+개월/년"이 없음 | 공백을 몇 개월 이상으로 볼지 정해지지 않았습니다. | 3개월 이상 / 6개월 이상 / 12개월 이상 → "공백은 N개월 이상으로 본다." |
| 군 복무 | 위와 같은 글에 "군"이 없음 | 군 복무 기간을 공백으로 볼지 정해지지 않았습니다. | 공백으로 보지 않음 → "군 복무 기간은 공백으로 보지 않는다." / 공백으로 봄 → "군 복무 기간도 공백으로 본다." |
| 툴 일치 | (공백이 없을 때) "툴 · 도구"가 있고 "하나 · 개 이상 · 모두 · 전부 · 절반"이 없음 | 툴이 몇 개 겹쳐야 일치로 볼지 정해지지 않았습니다. | 하나 이상 겹치면 / 절반 이상 겹치면 / 모두 같으면 → "툴이 … 일치로 본다." |
| 학점 | "학점 · 평점"이 있고 숫자가 없음 | 학점 기준 값이 정해지지 않았습니다. | 4.0 이상 / 4.3 이상 → "학점은 N 이상을 기준으로 한다." |
| 수상 | "수상"이 있고 숫자가 없음 | 수상이 몇 건 이상이어야 하는지 정해지지 않았습니다. | 2건 이상 / 3건 이상 → "수상은 N건 이상을 기준으로 한다." |
| 흐린 말 | 글(「」 안 제외)에 숫자가 하나도 없고 "긴 · 짧은 · 짧게 · 오랜 · 오래 · 많은 · 많이 · 적은 · 다양한 · 높은 · 낮은 · 잦은 · 자주 · 충분한 · 우수한 · 뛰어난 · 적절한 · 풍부한 · 열정"이 있음(같은 말은 한 번, "긴"은 앞에 다른 물음이 있으면 뺀다) | ‘(말)’의 기준이 정해지지 않았습니다. 숫자나 구체적인 조건으로 고쳐 적어 주세요. | (단추 없음) |

- 「…(개월)」 바로 뒤에 숫자를 쓴 것(예: 「시스템 계산.최대 공백 기간(개월)」이 6 이상)은 개월 수를 정한 것으로 본다.

  - **오른쪽 "지원자 정보 항목"**(머리 오른쪽 "누르면 커서 자리에 들어갑니다"): 검색 칸 "항목 검색"(지원자 정보 이름이나 항목 이름에 들어 있으면 남긴다. 없으면 "‘…’에 맞는 항목이 없습니다."), 그 아래 목록(최대 340px, 안에서 스크롤. 위아래 선으로만 나누고 상자는 두지 않는다. 지원자 정보 머리 줄은 스크롤해도 위에 붙어 있다).
    - 지원자 정보마다 머리 줄(이름 + 오른쪽 "지원자당 1개" / "여러 건" / "서버가 미리 계산"), 항목마다 한 줄: 값 종류 배지(날짜 · 숫자 · 코드 · 글 · 계산값), 항목 이름(글에 이미 넣은 것은 굵게 + 오른쪽 초록 ✓, 아니면 +), 시스템 계산은 아래에 설명.
    - 항목을 누르면 대상 조건 칸의 **마지막 커서 자리**에 「지원자 정보.항목」을 넣고(고른 글이 있으면 바꾼다) 커서를 그 뒤로 옮긴다. 커서를 둔 적이 없으면 글 끝에 한 칸 띄어 붙인다.
    - 지원자 정보와 항목은 에이전트의 구분에 따라 다르다: 신입은 16절의 테이블 8개, 경력은 17절의 테이블 7개(목록은 서버가 준다 — 아래 API 표의 `GET /agents/:id/applicant-sources`. 2026-12-04 DB 대조 점검 C-8). 맨 아래 **시스템 계산**(아래 표).
    - 값 종류는 목업이 항목 이름으로 짐작한 것이다(`fieldType()`: 년월 · 일자 · 일로 끝남 → 날짜, 학점 · 점수 · 만점 · 학년 · 년도 → 숫자, 여부 · 구분 · 유형 · 등급 · 국적 · 계열 · 병역 · 학기 · 성적 … → 코드, 나머지 글). 실제로는 서버가 준다(11절).

| 시스템 계산 (서버가 미리 계산해 넣는 값) | 신입 | 경력 | 설명 |
|---|---|---|---|
| 총 경력(개월) | - | 있음 | 근무경력의 재직 기간을 모두 더한 값 |
| 최대 공백 기간(개월) | 있음 | 있음 | 학업 · 군 복무 · 경력(재직) 사이의 가장 긴 빈 기간 |
| 졸업 후 경과(개월) | 있음 | 있음 | 최종 졸업 연월(일)부터 지원일까지의 개월 수 |

  - 대상 조건 칸 아래 칸 라벨 **"판단이 애매하면"**(도움말 "지원자 정보가 비어 있거나 기준에 걸칠 때 AI가 어떻게 할지 정합니다."): 작은 단추 **"질문 만들지 않음"**(처음 값, `unsure: SKIP`) / **"질문 만들기"**(`ASK`).

**③ 실제 지원자로 테스트** (모든 지원자이면 없음)

- 구역 머리 "테스트"와 그 오른쪽 작은 단추 둘 **"다시 뽑기"**(결과가 있을 때만 켜짐. 다른 6명) · **"테스트 실행"**(대상 조건이 비었으면 꺼짐. 누르는 동안 "판단하는 중…"). 둘 다 보통 단추이고, 아직 테스트하지 않았으면 "테스트 실행"의 테두리만 진하다. 창의 파란 주요 단추는 아래의 "다음"(또는 "저장") 하나뿐이다.
- 회색 상자 "대상 조건"(지금 글. 비었으면 "대상 조건이 비어 있습니다. 이전 단계에서 적어 주세요.").
- 한 줄 "(유형) 지원자 가운데 6명을 골라 대상 조건에 해당하는지 판단합니다." 같은 줄 오른쪽에 아래의 번호 칸.
- **번호로 지원자 넣기**: 칸 "접수번호로 지원자 넣기 (예: 0003)"(경력은 "지원자ID로 …(예: 0012)") + "넣기"(결과가 있고 칸이 비지 않았을 때만 켜짐. Enter도 된다). 번호 전체나 끝자리로 찾아 결과 맨 위에 넣고 알림 "(이름) 지원자를 넣었습니다." 없으면 빨간 알림 "이 유형의 지원자 가운데 번호가 ‘0003’인 사람이 없습니다." 넣은 사람은 다시 뽑아도 맨 위에 남는다.
- 결과: **"예시 지원자 n명 중 m명 해당 (p%)"**(p가 75 이상이거나 0이면 주황, 아니면 초록), 오른쪽 "판단 불가 k명 · 이 유형의 지원자 N명".
  - p ≥ 75: 주황 세로선 "대부분의 지원자가 해당합니다. 대상 조건이 너무 넓지 않은지 확인해 주세요. 기준이 되는 숫자나 구체적인 조건을 넣으면 좁혀집니다."
  - p = 0: 주황 세로선 "해당하는 지원자가 없습니다. 대상 조건이 너무 좁거나 이 유형의 지원자 정보에 맞는 값이 없을 수 있습니다."
  - 표: 지원자(이름 + 번호) · 결과 배지(해당 초록 / 해당 없음 회색 / 판단 불가 주황, 모두 점 있는 배지) · 근거(글에 넣은 항목의 실제 값. 예 "환산학점 4.48 · 졸업여부 졸업예정").
  - 각주 "실제로 질문을 만들 때는 이 유형의 모든 지원자를 판단하고, 근거를 질문에 함께 씁니다."
- 결과가 없을 때: 지금 글로 테스트를 마쳤으면(`testedRule` = `rule`) "지금 대상 조건은 테스트를 마쳤습니다. 다시 확인하려면 ‘테스트 실행’을 누르세요.", 아니면 "테스트를 실행하면 해당하는 지원자의 비율과 이유를 보여 줍니다. 대상 조건이 너무 넓거나 좁지 않은지 여기서 확인합니다. 건너뛰면 목록에 ‘테스트 안 함’으로 표시됩니다."
- 테스트를 실행하면 그때의 대상 조건 글을 `testedRule` 로 기억한다(저장할 때 함께 저장). **대상 조건을 고치면 결과는 지워지고**, 글이 `testedRule` 과 달라지면 목록에 "테스트 안 함".
- 새로 만들 때 ③의 다음 단추는 테스트를 마쳤으면 "다음", 아니면 **"건너뛰고 다음"**.

**④ 마무리**

| 항목 | 필수 | 입력 | 도움말 |
|---|---|---|---|
| 질문 예시 | 선택 | 여러 줄, 1,000자 | AI가 질문의 모양을 참고합니다. 한 줄에 하나씩 적습니다. |
| 대체 질문 | 선택 | 여러 줄, 500자 | AI가 질문을 만들지 못했을 때 대신 넣는 질문입니다. |
| 금지 질문 | 선택 | 여러 줄, 1,000자 | 이 질문 유형으로 질문을 만들 때 하지 말아야 할 질문입니다. 공통 금지 질문과 함께 적용됩니다. |
| 이 질문 유형 사용 | - | 스위치(처음 켬) | 끄면 질문을 만들 때 이 질문 유형을 건너뜁니다. 목록의 스위치로도 켜고 끕니다. |

- 구역 머리 "질문 예시와 금지 질문". 칸 라벨 뒤에 흐린 "(선택)". 사용 스위치는 위 선으로 나눈 맨 아래 줄.

**오른쪽 "질문 유형 요약"** (① · ④, ②에서 모든 지원자일 때)

- 상태 한 줄: 초록 ✓ "사용 중" / 회색 "사용 안 함"(④의 스위치를 따른다).
- 이름(굵게. 비었으면 흐린 "이름을 아직 적지 않았습니다"), 설명(비었으면 "설명 없음").
- 작은 머리 "대상 조건"(모든 지원자이면 "질문 대상") + 상태 배지(질문 준비 목록의 배지와 같은 규칙: 기준 확인 필요 · 수정 필요 · 테스트 안 함 등). 그 아래 대상 조건 글(파란 왼쪽 세로선. 비었으면 흐린 "아직 적지 않았습니다(②에서 적습니다)") 또는 "모든 지원자", 그리고 "판단이 애매하면: (질문 만들지 않음 / 질문 만들기)".
- "우선순위: n번째 (추가하면 맨 아래)"(고칠 때는 괄호 없음).
- 맨 아래 흐린 글: 채우지 않은 칸이 있으면 위 ① · ②의 안내 글, 다 채웠고 고치는 중이면 "마지막 저장 (날짜) · (사람)".

**아래 단추**

- 새로 만들 때: 왼쪽 "n / 4 단계", 오른쪽 "취소", (②부터) "이전", (①~③) 파란 **"다음"**(③은 위 규칙. ①은 필수 셋, ②는 대상 조건을 채우기 전에는 꺼짐), ④에서 파란 **"추가"**.
- 고칠 때: 왼쪽 빨간 "삭제", 오른쪽 "취소", (②부터) "이전", (①~③) "다음", 파란 **"저장"**(늘 보임).
- 고칠 때는 단계를 자유롭게 옮기므로 "다음"이 꺼지지 않는다. 대신 필수 셋과(조건에 해당하는 지원자이면) 대상 조건을 다 채우기 전에는 "저장"이 꺼져 있다(마우스를 올리면 채울 것). 꺼진 단추의 까닭은 마우스를 올린 글과 오른쪽 요약의 흐린 글로 알린다(빨간 오류 글은 두지 않는다).
- 그다음 **한 번 묻기**(`ConfirmDialog`):
  - 쓸 수 없는 항목이 있으면 "수정이 필요한 부분이 있습니다" — "이 구분에서 쓸 수 없는 지원자 정보 항목이 대상 조건에 들어 있습니다(「…」). / 이대로 저장하면 AI가 그 값을 찾지 못하고, 목록에 ‘수정 필요’로 표시됩니다." 단추 "돌아가서 수정"(②로) / 빨간 "그대로 저장".
  - (그게 없고) 모호한 표현이 있으면 "기준이 모호한 표현이 있습니다" — "기준이 정해지지 않은 표현이 n개 있습니다. AI가 지원자마다 다르게 판단할 수 있습니다. / 이대로 저장하면 목록에 ‘기준 확인 필요’로 표시됩니다. 이대로 저장할까요?" 단추 "돌아가서 수정"(②로) / 파란 "그대로 저장".
- 추가하면 우선순위 맨 아래, 알림 "질문 유형을 추가했습니다. 우선순위 맨 아래에 들어갔습니다." 저장하면 "질문 유형을 저장했습니다." 끝나면 팝업이 닫히고 목록을 다시 읽는다. 서버가 막으면(같은 이름 등) 빨간 알림, 팝업은 열린 채로.
- 삭제: `ConfirmDialog` "질문 유형 삭제" — "‘(이름)’ 질문 유형을 (에이전트 이름)에서 삭제합니다. 삭제한 뒤에는 되돌릴 수 없습니다." 단추 "취소" / 빨간 "삭제". 알림 "‘(이름)’ 질문 유형을 삭제했습니다."
- 고친 값이 있을 때 닫으려 하면(취소, X, Esc, 바깥 누르기) `UnsavedDialog` "적던(고칠 때는 고치던) 질문 유형을 저장하지 않았습니다. 버리면 내용이 사라집니다." 저장 · 삭제로 닫힐 때는 묻지 않는다.

### 7) 꼬리 질문 추천 탭 (`AgentFollowUpTab.vue`)

- 탭 위 한 줄: "면접 중 지원자의 답변을 듣고 AI가 실시간으로 꼬리 질문을 만들 때 따르는 지침입니다." "되돌리기"(저장한 값으로 되돌림. 바꿨을 때만 켜짐), **"저장"**(바꿨고 지침이 있을 때만 켜짐. 누르는 동안 "저장하는 중…"). 2026-12-14부터 두 단추는 화면 아래 저장 줄(`SaveBar.vue`, 15절 0)에 있다. 저장할 수 없으면 줄 왼쪽에 "AI에게 주는 지침을 적어 주세요". 리포트 작성 탭도 같다("리포트 항목과 작성 기준을 채워 주세요").
- 왼쪽 카드 "꼬리 질문 지침"(바꾸고 저장하지 않았으면 머리 오른쪽에 주황 "저장 안 됨"):
  - 맨 위 회색 상태 상자: "면접 AI 사용 여부가 켜져 있습니다. 아래 지침으로 답변마다 꼬리 질문을 추천합니다. 켜고 끄기는 위쪽 이름 아래에서 합니다." (면접 AI 사용 여부가 N이면 이 탭이 숨겨진다. 4))
  - AI에게 주는 지침(필수, 여러 줄): "AI가 답변을 듣고 꼬리 질문을 만들 때 따르는 지침입니다."
  - 한 번에 추천할 꼬리 질문 수: − 숫자 + (1~3, 처음 2) — `NumberStepper.vue`. "면접위원 화면에 한 번에 보여 줄 개수입니다. (1~3)"
  - 스위치 **"페르소나 지침 반영"**(처음 켬. 2026-12-04 사용자 결정으로 "면접에 고른 페르소나의 말투 반영"에서 바꿈. 말투만이 아니라 페르소나의 면접 스타일 · 꼬리 질문 가이드 · 지침을 반영한다 — DB 3.19): "질문을 만들 때 고른 페르소나의 말투와 방식을 꼬리 질문에도 따릅니다."
  - 금지 질문 (면접 중)(선택): "면접 중 실시간 꼬리 질문에만 적용됩니다. 미리 만드는 질문의 금지 질문은 생성 설정 탭(공통)과 질문 유형에서 정합니다."(2026-12-14 탭 이름에 맞춰 고침)
- 오른쪽 카드 **"테스트"**: "저장하기 전에 샘플 답변으로 지금 지침의 결과를 확인합니다." 샘플 답변 입력, "꼬리 질문 만들어 보기"(답변을 적었을 때만 켜짐). 저장하지 않은 지금 값으로 "한 번에 추천할 꼬리 질문 수"만큼 만들어 아래 회색 상자에 번호를 달아 보여 준다. 각주 "추천 개수는 ‘한 번에 추천할 꼬리 질문 수’를 따릅니다."
- 오른쪽 카드 **"설정 가져오기"**(`CopySettingsCard.vue`): "다른 에이전트에서 복사"(에이전트 고르기 — 이 에이전트를 빼고, 같은 구분에서 면접 AI 사용 여부가 Y인 면접 종류가 "구분 · 유형 · 면접 종류"로 나온다 + "가져오기". 알림 "(에이전트 이름)의 설정을 가져왔습니다. 저장을 눌러야 반영됩니다."), "기본값 불러오기"(알림 "기본값을 불러왔습니다. 저장을 눌러야 반영됩니다."). 둘 다 화면의 값만 바꾼다. 각주 "가져오거나 불러온 값은 저장을 눌러야 반영됩니다. 마지막 저장 (날짜) · (사람)"(저장한 적이 없으면 뒤 문장이 없다).
- 저장하면 그 화면에 머문다. 알림 "(에이전트 이름)의 꼬리 질문 지침을 저장했습니다." 서버는 개수를 1~3으로 맞추고, 지침이 비면 400 `VALIDATION`.
- 기본값: 지침 "답변에서 구체적이지 않은 부분을 찾아 사실과 본인의 역할을 확인하는 질문을 만든다.", 2개, 페르소나 지침 반영 켬, 금지 질문은 경력만 "전 직장의 영업 비밀에 해당하는 내용은 묻지 않는다."
- 기존 탭에서 뺀 것: "질문 하나당 실시간 꼬리 질문 수" 칸(면접마다 정하는 값이라는 안내). 지금은 질문 하나에 자동으로 추천하는 횟수를 2번으로 고정했고, 정하는 곳은 정해지지 않았다(12절).

### 8) 리포트 작성 탭 (`AgentReportTab.vue`)

면접이 끝난 뒤 AI가 리포트를 쓸 때 따르는 기준이다. 기존 목업의 탭과 모양이 같다.

- **리포트 항목**: AI 리포트를 나눠 정리하는 기준이다(예: 직무 역량, 문제 해결, 협업과 소통). 기존 목업의 "평가 항목"을 이름을 바꿔 가져왔다(2026-11-26 사용자 결정 "평가 항목을 리포트 항목으로 변경하자"). 4차 미팅에서 시스템 안의 평가 기능을 뺐으므로, 리포트 항목은 **AI 리포트에만 쓴다.** 기존에는 면접위원의 평가 양식과 AI 참고 평가에도 함께 쓰였다.
- 탭 위 한 줄: "리포트 항목은 AI 리포트를 나눠 정리하는 기준이고, 경력 면접위원이 면접 후에 평가를 적는 항목입니다. 글로벌인재포털의 평가 항목과 같게 적어 주세요.(2026-12-03 문구를 바꿈. 22절 6) 리포트에는 점수를 넣지 않고, 리포트 항목마다 잘 드러난 부분과 미흡했던 부분을 정리합니다." 오른쪽 위 "되돌리기"(바꿨을 때만 켜짐), **"저장"**(바꿨고 아래 검사를 통과할 때만 켜짐. 누르는 동안 "저장하는 중…").
- 면접 AI 사용 여부가 N이면 이 탭이 숨겨진다(4)). 설정은 그대로 남는다.
- 왼쪽 카드 **"리포트 항목"**(머리 오른쪽 "n개", 바꾸고 저장하지 않았으면 그 앞에 주황 "저장 안 됨"): 줄마다 순번 원, 이름 칸(폭 240px, 예시 글 "리포트 항목 이름"), 기준 칸(남는 폭, 예시 글 "기준 (예: 직무 지식과 경험을 구체적 사례로 설명하는가)"), 휴지통(하나 남으면 꺼짐). 아래 "+ 리포트 항목 추가"(빈 줄이 맨 아래에 생긴다). 순서가 리포트에 나오는 순서다.
- 왼쪽 카드 **"리포트 작성 기준"**:
  - "리포트 항목마다 정리할 내용" 체크 넷(하나 이상 골라야 함. 도움말 "하나 이상 골라야 합니다."):

    | 값 | 이름 | 설명 | 처음 |
    |---|---|---|---|
    | `good` | 잘 드러난 부분 | 리포트 항목에서 잘 드러난 점을 씁니다. | 켬 |
    | `bad` | 미흡했던 부분 | 부족했거나 드러나지 않은 점을 씁니다. | 켬 |
    | `quote` | 근거가 된 답변 인용 | 그렇게 본 근거가 된 지원자의 답변을 인용합니다. | 켬 |
    | `unknown` | 확인되지 않은 부분 | 면접에서 확인하지 못한 점을 따로 적습니다. | 끔 |

  - 리포트 작성 지침(필수, 여러 줄): "AI가 면접이 끝난 뒤 리포트를 쓸 때 따르는 지침입니다. 점수, 등급, 합격 여부는 쓰지 않습니다."
- 오른쪽 카드 **"리포트 예시"**: 첫 번째 리포트 항목의 이름(비어 있으면 "리포트 항목")과 기준, 그 아래 켠 내용만 — 초록 "잘 드러남" / 주황 "미흡" / 회색 "확인 안 됨"(색 글자. 실제 AI 리포트 `AiReportView` 와 같은 글 · 모양)과 한 문장씩, 근거 인용(왼쪽 세로선). 각주 "지금 설정으로 만들어질 리포트의 모습을 첫 번째 리포트 항목으로 보여 줍니다. 점수와 등급은 쓰지 않습니다." 이름 · 기준 · 체크를 바꾸면 바로 따라 바뀐다. 예시 문장은 정해 둔 글이다.
- 오른쪽 카드 **"설정 가져오기"**: 꼬리 질문 추천 탭과 같다(다른 에이전트에서 복사, 기본값 불러오기. 화면의 값만 바꾼다).
- 저장하면 그 화면에 머문다. 알림 "(에이전트 이름)의 리포트 기준을 저장했습니다."
- 저장이 켜지는 조건(화면)과 서버 검사: 리포트 항목이 하나 이상이고 이름이 모두 차 있음(400 `VALIDATION` "리포트 항목의 이름을 채워 주세요."), 같은 이름이 없음(409 `REPORT_ITEM_EXISTS` "같은 이름의 리포트 항목이 있습니다." 화면은 미리 막지 않고 서버가 알린다), 정리할 내용을 하나 이상 고름(400 "리포트 항목마다 정리할 내용을 하나 이상 골라 주세요."), 지침이 있음(400 "리포트 작성 지침을 적어 주세요.").
- 기본값(저장한 적이 없는 에이전트의 처음 값이기도 하다): 정리할 내용은 위 표의 처음 값, 지침 "점수나 등급은 매기지 않는다. 리포트 항목마다 잘 드러난 부분과 미흡했던 부분을 서술하고 근거가 된 답변을 인용한다. 합격 여부 판단은 쓰지 않는다.", 리포트 항목은 아래와 같다.

  | 에이전트 | 리포트 항목 (기준) |
  |---|---|
  | 신입 · 직무 면접 | 직무 역량(직무 지식과 경험을 구체적 사례로 설명하는가), 문제 해결(문제의 원인을 파악하고 해결한 과정이 논리적인가), 협업과 소통(함께 일하는 상황에서 본인의 역할과 행동이 드러나는가). 신입 에이전트는 면접 AI 사용 여부가 N이라 리포트 작성 탭이 보이지 않는다(켰을 때의 기본값) |
  | 신입 · 인성 면접 | 협업과 소통(갈등 상황에서 본인의 역할과 행동이 드러나는가), 태도와 책임감(맡은 일을 끝까지 해내고 결과에 책임지는 모습이 보이는가), 가치관(중요하게 여기는 원칙이 실제 선택과 행동으로 이어졌는가) |
  | 경력 · 인성 면접 (2026-12-09 사용자가 알려 준 항목) | 직무 및 경력에 대한 이해(지원한 직무를 정확히 알고 자신의 경력과 이어서 설명하는가), 성격/문화적 적합성/열정/소통(성격과 일하는 방식이 조직과 맞고, 일에 대한 열정과 소통하는 방식이 드러나는가), 지식/경험/창의성(가진 지식과 경험을 새로운 문제에 자기 방식으로 적용한 사례가 있는가), 종합의견(인성 면접 전체를 종합한 의견) |
  | 경력 · 직무 면접 (2026-12-09 사용자가 알려 준 항목) | 보유 역량 및 업무 경험 및 성과(보유한 역량과 업무 경험, 성과를 구체적인 사례와 결과로 설명하는가), 보유기술/자격증/외국어(직무에 필요한 기술 · 자격증 · 외국어를 실제로 쓴 수준이 확인되는가), 조직적응(새 조직의 방식에 맞추고 구성원과 함께 일한 경험이 있는가), 종합의견(직무 면접 전체를 종합한 의견) |

- 기존 탭에서 바꾼 것: "평가 항목" → "리포트 항목"(화면 글자 전부), 탭 위 설명에서 평가 양식 · AI 참고 평가 이야기를 뺌, 머리의 개수 배지를 다른 카드와 같은 흐린 글자 "n개"로, "확인되지 않음" 배지에 회색 점(다른 배지와 같은 모양).

### 9) 데이터

```text
agent(= 면접 종류): { id, track, applicantType, interviewType(면접 종류 코드), name(이름), order(유형 안의 순서), liveEnabled(면접 AI 사용 여부), enabled(사용 여부), everUsed(사용 여부를 켠 적이 있는가),
                questionTypes: [ { id, name, enabled } ],        // 응답에만 붙는 값. 우선순위 순
                maxQuestions(최대 질문 수. 제안), maxFollowUps(예상 꼬리 질문 수. 제안), followUpCount(실시간 꼬리 질문을 한 번에 추천하는 수. 제안), reportItemCount(리포트 항목 수. 제안),
                use: { applicants, interviews, reports, any }(쓰인 곳), last(유형의 마지막 면접 종류인가) }
questionPrep: { ban(공통 금지 질문), banAt, banBy,
                setting: { maxQuestions(최대 질문 수 1~10), maxFollowUps(질문마다 예상 꼬리 질문 수 0~4), savedAt, savedBy },   // personaId · personaOff(기본 페르소나)는 2026-12-03에 뺐다
                limits: { maxQuestions: { min, max }, maxFollowUps: { min, max } },   // 화면이 범위를 여기서 읽는다
                items: [ { id, name, description, criteria(질문 생성 기준),
                           target: "RULE"|"ALL",          // 조건에 해당하는 지원자 / 모든 지원자 (2026-12-02)
                           rule(대상 조건 글. 「지원자 정보.항목」을 넣는다. ALL 이면 ""),
                           unsure: "SKIP"|"ASK",          // 판단이 애매하면 질문 만들지 않음 / 질문 만들기
                           testedRule(마지막으로 테스트한 때의 rule. 다르면 "테스트 안 함". ALL 이면 ""),
                           examples(질문 예시), fallback(대체 질문), ban(금지 질문), enabled,
                           updatedAt, updatedBy } ] }                // items 순서 = 우선순위
followUp:     { prompt(지침), count(1~3), usePersonaTone, ban(금지 질문 · 면접 중), updatedAt, updatedBy }
report:       { items: [ { name(리포트 항목 이름), description(기준) } ],     // 순서 = 리포트에 나오는 순서
                include: { good, bad, quote, unknown }, prompt(리포트 작성 지침), updatedAt, updatedBy }
```

- 질문 유형은 에이전트마다 따로 가진다(다른 에이전트와 나눠 쓰지 않는다). 질문 유형의 `id` 는 서버가 붙인다.
- 저장한 적이 없는 에이전트의 꼬리 질문 지침과 리포트 작성 기준은 기본값이고 `updatedAt` 이 없다.

**DB 구성 제안**(2026-11-27. 목업 데이터는 지금 구조 그대로이고, 실제 DB는 아래처럼 나누기를 제안한다)

| 테이블 | 칸 | 관계 · 규칙 |
|---|---|---|
| 유형 `recruit_type` | id, track, code(OPEN …), 이름, 순서, 사용 여부, (채용 시스템 값) | (track, code)는 겹치지 않는다. 경력 `career_type` 이 코드가 아니면 "채용 시스템 값" 칸으로 잇는다(12절) |
| 면접 종류 `interview_kind` | id, recruit_type_id, 면접 종류 코드, 이름, 면접 AI 사용 여부, 사용 여부, 쓴 적 있음, 순서 | 유형 1 : N. (recruit_type_id, 코드)와 (recruit_type_id, 이름)은 겹치지 않는다. **지금의 에이전트가 이것이다** |
| `question_setting` | interview_kind_id, 최대 질문 수, 예상 꼬리 질문 수, 공통 금지 질문, 고친 때 · 사람 | 면접 종류 1 : 1 |
| `question_type` | id, interview_kind_id, 이름, 설명, 질문 생성 기준, 질문 대상(RULE · ALL), 대상 조건 글, 판단이 애매하면(SKIP · ASK), 테스트한 글, 질문 예시, 대체 질문, 금지 질문, 우선순위, 사용 여부 | 면접 종류 1 : N. (2026-12-02) 대상 조건이 글 한 칸이 되어 예전의 `question_type_condition` 표는 없다 |
| `follow_up_setting` | interview_kind_id, 지침, 개수, 페르소나 말투, 금지 질문, 고친 때 · 사람 | 면접 종류 1 : 1 |
| `report_setting` | interview_kind_id, 넣을 것, 지침, 고친 때 · 사람 | 면접 종류 1 : 1 |
| `report_item` | id, report_setting_id, 이름, 설명, 순서 | 리포트 설정 1 : N |

- **찾는 순서**: 지원자의 구분 + 유형 코드(신입 `applicant_type`, 경력 `career_type`) → 유형 → (질문을 만들 때) 그 유형의 사용 중인 면접 종류 모두 / (경력 면접 일정) 일정의 면접 종류 코드 → 면접 종류 한 줄. 연결은 코드로, 테이블끼리는 id 로 잇는다.
- 만든 질문과 리포트에는 **면접 종류 id** 를 저장한다(이름을 바꿔도 끊기지 않는다).
- 설정을 바꿔도 이미 만든 질문은 그대로 두고, 다시 만들 때 새 값을 쓴다(지금 목업과 같다).
- 면접 종류를 추가할 때 복사하면 질문 유형(대상 조건 글 포함) · 질문 생성 설정 · 꼬리 질문 설정 · 리포트 설정(항목 포함)을 새 id 로 복사한다. 같은 구분 안에서만 복사한다.

### 10) API (모의, 모두 명세에 없는 제안)

개발팀 명세에는 면접의 평가 항목(`GET /interviews/{id}/criteria`)과 내 평가 · AI 참고 평가가 있다. 평가 기능을 빼기로 했으므로 새 목업은 그 API를 쓰지 않는다. 리포트 항목은 에이전트에 붙은 새 값이다.

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/agents` | 목록 `{ items }` |
| GET | `/agents/:id` | 에이전트 하나 |
| POST | `/agents` | 면접 종류 추가. 보내는 값 `{ track, applicantType, name, code(경력만, 필수), liveEnabled, copyFrom: { agentId, parts["QUESTION"\|"FOLLOW_UP"\|"REPORT"] } \| null }`. 답은 더한 면접 종류(사용 여부 N). 이름 빈칸 · 20자 넘음 · 코드 형식 400 `VALIDATION`, 같은 유형에 같은 이름 409 `AGENT_NAME_DUPLICATE`, 같은 코드 409 `AGENT_CODE_DUPLICATE`, 다른 구분에서 복사 400 `COPY_TRACK_MISMATCH`("신입과 경력은 참고하는 지원자 정보가 달라 서로 복사할 수 없습니다.") |
| PATCH | `/agents/:id` | 머리의 스위치 · 이름 · 코드. 보내는 값 `liveEnabled` · `enabled` · `name` · `code`(경력만) 가운데 준 것만 바꾼다. 사용 여부를 켜면 `everUsed` 가 true 가 된다. 쓰인 곳이 있는데 코드를 바꾸면 409 `AGENT_IN_USE`, 신입의 코드를 바꾸면 400 `VALIDATION` |
| DELETE | `/agents/:id` | 면접 종류 지우기(설정도 함께). 유형의 마지막이면 409 `AGENT_LAST`("유형마다 면접 종류가 하나는 있어야 합니다."), 쓰인 곳(만든 질문 · 면접 일정 · 질문 은행의 질문)이 있으면 409 `AGENT_IN_USE`("이 면접 종류로 만든 질문(n명) · 면접 일정(n건) · 질문 은행의 질문(n개)이 있어 지울 수 없습니다. 대신 사용 여부를 N으로 바꿔 주세요." 0인 것은 빼고 적는다) |
| GET | `/agents/:id/question-types` | 공통 금지 질문과 질문 유형(우선순위 순) |
| PUT | `/agents/:id/question-ban` | 공통 금지 질문 저장. 보내는 값 `ban` |
| PUT | `/agents/:id/question-setting` | 질문 생성 설정 저장. 보내는 값 `{ maxQuestions, maxFollowUps }`(기본 페르소나 `personaId` 는 2026-12-03에 뺐다). 답은 질문 준비 전체(`questionPrep`). 범위를 벗어나면 400 `VALIDATION` "질문은 1~10개, 예상 꼬리 질문은 0~4개 사이에서 정해 주세요." |
| POST | `/agents/:id/question-types` | 질문 유형 추가(맨 아래). 보내는 값 `{ name, description, criteria, target, rule, unsure, testedRule, examples, fallback, ban, enabled }` |
| PUT | `/agents/:id/question-types/:questionTypeId` | 질문 유형 수정(보내는 값 같음). 줄의 사용 스위치도 이것으로 `enabled` 만 바꿔 보낸다 |
| DELETE | `/agents/:id/question-types/:questionTypeId` | 질문 유형 삭제 |
| POST | `/agents/:id/question-types/order` | 우선순위 저장. 보내는 값 `ids`(전체 순서) |
| GET | `/agents/:id/applicant-sources` | 대상 조건에서 고를 수 있는 지원자 정보와 항목(제안. 2026-12-04 DB 대조 점검 C-8). 답 `{ items[{ key(테이블 키. 시스템 계산은 calc), name(화면 이름), rows(one 지원자당 1개 · many 여러 건 · calc), fields[{ key(칸 키. 시스템 계산은 이름), name, type(date · num · code · text · calc), hint }] }] }`. 에이전트의 구분에 따라 다르고 마지막 묶음이 시스템 계산이다. 질문 준비 탭이 질문 유형 목록과 함께 읽어 목록의 상태 배지와 질문 유형 팝업에 쓴다 |
| POST | `/agents/:id/question-types/test` | 대상 조건 테스트(2026-12-02). 보내는 값 `{ rule, asks(모호한 표현 수), seed, extra[번호] }`. **판단에 쓸 항목은 서버가 `rule` 에서 직접 읽는다**(2026-12-04 DB 대조 점검 C-8. 전에는 화면이 푼 `tokens` 를 받았다). 답 `{ rows[{ id, name, result(HIT · MISS · UNKNOWN), reason }], total(유형의 지원자 수), testedRule }`. 대상 조건 빈칸 400 `VALIDATION`, 유형의 지원자가 없음 409 `NO_APPLICANTS`("이 유형의 지원자가 아직 없어 테스트할 수 없습니다."), 없는 번호 404 `APPLICANT_NOT_FOUND`("이 유형의 지원자 가운데 번호가 ‘…’인 사람이 없습니다.") |
| GET | `/agents/:id/question-types/importable` | 가져올 수 있는 질문 유형(같은 구분의 다른 면접 종류). `{ groups[{ agentId, label("유형 · 면접 종류"), items[{ id, name, description, criteria, purpose, target, rule, unsure, examples, fallback, ban, enabled, onlyFill }] }] }`. 2026-12-14부터 화면이 고른 것을 "새로 추가"로 붙였다가 저장할 때 만들므로 고칠 칸을 모두 내려 준다 |
| ~~POST~~ | ~~`/agents/:id/question-types/import`~~ | 2026-12-14에 뺐다(가져오기도 저장 줄로 저장. 위 줄). 예전 동작: 가져오기. 보내는 값 `{ items[{ agentId, id }] }`. 맨 아래에 복사(같은 이름이면 " (가져옴)", `testedRule` 은 빈 값). 답은 질문 준비 전체 + `added`(가져온 수). 고른 것이 없음 400 `VALIDATION`("가져올 질문 유형을 골라 주세요."), 없는 것 · 다른 구분 404 `QUESTION_TYPE_NOT_FOUND`("가져올 질문 유형을 찾을 수 없습니다.") |
| GET | `/agents/:id/follow-up` | 꼬리 질문 지침 |
| GET | `/agents/:id/follow-up/default` | 기본값 |
| PUT | `/agents/:id/follow-up` | 저장 |
| POST | `/agents/:id/follow-up/test` | 테스트. 보내는 값 `answer`, `setting`(저장 전 값). `{ items: [꼬리 질문 글] }` |
| GET | `/agents/:id/report` | 리포트 작성 기준. 리포트 항목마다 `id` 가 있다(2026-12-04 DB 대조 점검 B-1 · C-7. 경력 면접 후의 평가가 이 id 로 잇는다) |
| GET | `/agents/:id/report/default` | 기본값(그 에이전트의 구분 · 면접 종류에 맞는 리포트 항목) |
| PUT | `/agents/:id/report` | 저장. 리포트 항목은 `id` 를 주고받는다: 이 에이전트에 있던 `id` 면 그 항목을 고치고(이름을 바꿔도 평가가 남는다), 없거나 모르는 `id` 면 새로 만든다(새로 더한 항목 · 기본값 · 다른 에이전트에서 가져온 항목). 빠진 항목은 지운다 |

오류: 관리자가 아님 403 `FORBIDDEN`, 없는 에이전트 404 `AGENT_NOT_FOUND`("에이전트를 찾을 수 없습니다."), 질문 유형 필수 빈칸 400 `VALIDATION`("질문 유형 이름, 설명, 질문 생성 기준을 채워 주세요."), 조건에 해당하는 지원자인데 대상 조건 빈칸 400 `VALIDATION`("대상 조건을 적어 주세요." 쓸 수 없는 항목 · 모호한 표현은 서버가 막지 않는다), 같은 에이전트 안에서 같은 질문 유형 이름 409 `QUESTION_TYPE_EXISTS`("같은 이름의 질문 유형이 이미 있습니다."), 없는 질문 유형 404 `QUESTION_TYPE_NOT_FOUND`, 순서에 빠지거나 남는 id 400 `VALIDATION`("질문 유형 순서를 다시 확인해 주세요."), 지침 빈칸 400 `VALIDATION`("AI에게 주는 지침을 적어 주세요."), 면접 AI를 쓰지 않는데 테스트 409 `LIVE_DISABLED`, 샘플 답변 빈칸 400 `VALIDATION`, 리포트 항목 이름 빈칸 · 정리할 내용 없음 · 리포트 지침 빈칸 400 `VALIDATION`, 같은 이름의 리포트 항목 409 `REPORT_ITEM_EXISTS`.

글 길이(2026-12-04 DB 대조 점검 C-9. 화면 칸의 `maxlength` 와 서버 검사가 같다. 넘으면 400 `TEXT_TOO_LONG` "(칸 이름)은 n자까지 적을 수 있습니다."): 질문 유형 이름 100 · 설명 500 · 대상 조건 1,000 · 질문 예시 1,000 · 대체 질문 500 · 금지 질문 1,000, 공통 금지 질문 1,000, 꼬리 질문 추천의 금지 질문 1,000, 리포트 항목 이름 100 · 기준 500, 면접 종류 이름 20(전과 같다). 화면에 제한이 없던 칸은 DB 칸 길이를 그대로 쓴다. 질문 생성 기준 · 꼬리 질문 지침 · 리포트 작성 지침은 DB 가 긴 글(CLOB)이라 막지 않는다.

### 11) 견본

- 에이전트(면접 종류) 14개로 시작: 일곱 유형 × 두 면접 종류(인성 면접 · 직무 면접, 코드 PERSONALITY · JOB, 모두 사용 여부 Y · 켠 적 있음). 공통 금지 질문 없음, 꼬리 질문 지침과 리포트 작성 기준은 기본값(8의 표). 관리자가 더한 면접 종류는 가짜 서버의 메모리에만 남는다.
- **질문 유형: 에이전트 14개에 모두 103개**(신입 6개에 44개, 경력 8개에 59개. 2026-11-26 사용자 요청 "전문가스럽게 많이, 6개 이상씩", 이어서 "경력도 전문가답게"). 견본은 `frontend/src/mocks/question-types.js` 에 있고 에이전트마다 따로 가진다(같은 이름이라도 에이전트가 다르면 다른 질문 유형이다). 모두 사용 중이다.

| 에이전트 | 질문 유형(우선순위 순) |
|---|---|
| 공채 · 인성 면접 (8) | 협업과 갈등 조정, 리더 역할과 책임, 실패와 회복, 가치관과 직업관, 지원 동기와 직무 이해, 원칙과 책임감, 스트레스 대처와 자기 관리, 공동체 의식 |
| 공채 · 직무 면접 (8) | 전공 기초 역량, 프로젝트 수행 역량, 학업 성취, 전공과 직무의 차이, 수상 실적 검증, 자격과 도구 활용, 연구 주제의 깊이, 성적이 낮은 과목의 보완 |
| 인턴 · 인성 면접 (7) | 피드백 수용, 협업과 갈등 조정, 끈기와 마무리, 지원 동기와 직무 이해, 성장 의지와 진로 계획, 스트레스 대처와 자기 관리, 원칙과 책임감 |
| 인턴 · 직무 면접 (7) | 실무 과제 경험, 전공 기초 역량, 새 기술의 습득 속도, 프로젝트 수행 역량, 문제 정의와 접근, 지원 직무의 이해, 자격과 도구 활용 |
| 장학생 · 인성 면접 (7) | 입사 동기와 장기 계획, 연구 윤리와 정직성, 연구실 협업, 스트레스 대처와 자기 관리, 실패와 회복, 가치관과 직업관, 성장 의지와 진로 계획 |
| 장학생 · 직무 면접 (7) | 연구 주제의 깊이, 전공 심화 역량, 연구 성과 검증, 연구 과제 기여, 세부 전공과 사업의 접점, 학업 성취, 문제 정의와 접근 |
| 신입박사 · 인성 면접 (7) | 학계에서 산업으로, 공동 연구와 기여 구분, 연구 윤리와 정직성, 후배 지도와 지식 전달, 지원 동기와 기대, 사전 면담 내용의 확인, 실패한 과제와 책임 |
| 신입박사 · 직무 면접 (7) | 박사 연구의 깊이, 연구 방법의 선택과 검증, 연구의 사업 적용, 논문 · 특허 성과의 검증, 연구기관 과제 수행, 연구 성과의 전달, 문제의 원인 분석과 해결 |
| 기업경력 · 인성 면접 (8) | 이직 사유와 판단 기준, 지원 동기와 기대, 이해관계 조정, 구성원 관리와 육성, 새 조직에서 일하는 방식, 보안 의식과 직업윤리, 짧은 재직 기간, 경력 사이의 공백 |
| 기업경력 · 직무 면접 (8) | 대표 경력의 전문성, 성과에서 본인의 기여, 기술적 의사결정, 문제의 원인 분석과 해결, 과제를 이끈 경험, 분야를 옮기는 지원, 외국어로 하는 업무, 사전 면담 내용의 확인 |
| 기업경력+박사 · 인성 면접 (7) | 이직 사유와 판단 기준, 이해관계 조정, 구성원 관리와 육성, 후배 지도와 지식 전달, 지원 동기와 기대, 보안 의식과 직업윤리, 연구 윤리와 정직성 |
| 기업경력+박사 · 직무 면접 (8) | 대표 경력의 전문성, 박사 연구의 깊이, 연구의 사업 적용, 기술적 의사결정, 성과에서 본인의 기여, 논문 · 특허 성과의 검증, 과제를 이끈 경험, 문제의 원인 분석과 해결 |
| 기업경력+석사 · 인성 면접 (7) | 이직 사유와 판단 기준, 학위와 일의 병행, 지원 동기와 기대, 이해관계 조정, 새 조직에서 일하는 방식, 구성원 관리와 육성, 보안 의식과 직업윤리 |
| 기업경력+석사 · 직무 면접 (7) | 대표 경력의 전문성, 석사 연구와 실무의 연결, 기술적 의사결정, 성과에서 본인의 기여, 문제의 원인 분석과 해결, 분야를 옮기는 지원, 과제를 이끈 경험 |

- 질문 유형마다 이름, 설명, 질문 생성 기준, 대상 조건(신입은 신입 지원자 DB, 경력은 경력 지원자 DB의 항목. 16 · 17절. 2026-12-02부터 「지원자 정보.항목」을 넣은 글. 견본 파일에는 처음 고른 지원자 정보 · 항목 · 조건이 남아 있고 읽을 때 글로 바꾼다(11절). 예: "「학력사항.지원학력여부」가 Y이고 「학력사항.환산학점」 >= 4.0 (4.5 만점 기준) (함께 볼 항목: 「학력사항.만점학점」)"), 질문 예시 2~3개, 대체 질문이 채워져 있고, 선을 넘기 쉬운 것에는 금지 질문이 있다. 쓴 원칙:
  - 질문 생성 기준은 무엇을 확인하는지와 어떻게 묻는지를 함께 적는다. 경험을 묻는 질문은 상황 → 과제 → 행동 → 결과 순서로, 팀이 한 일과 본인이 한 일을 나눠 듣게 한다.
  - 질문 예시는 지원자가 적은 내용에서 출발하는 첫 질문과 사실을 좁혀 가는 다음 질문을 함께 둔다.
  - 대체 질문은 지원자 정보가 없어도 물을 수 있는 일반 질문이다.
  - 금지 질문은 차별 · 사생활 · 평판 비교로 넘어가기 쉬운 선을 적는다(예: 학교 서열 비교, 휴학 사유 캐묻기, 지도교수 평판, 가정 형편).
  - 경력에서 더 조심한 것: 전 직장의 영업 비밀 · 미공개 기술 · 내부 수치 · 특정인 평가를 캐묻지 않게 금지 질문을 넣었다(경력 질문 유형 스물아홉 가지 가운데 열여섯에 금지 질문이 있다). 성과는 팀이 낸 숫자가 아니라 본인이 내린 결정과 근거로 확인하게 했다. 공백 · 짧은 재직은 사유를 단정하거나 캐묻지 않게 했다.
  - 경력 유형마다 먼저 보는 것: 신입박사는 연구의 깊이와 산업으로 옮길 준비(기업 경력이 없거나 짧다고 보고 학력 · 연구경력을 주로 본다), 기업경력은 이직의 일관성과 대표 경력에서 내린 판단, 기업경력+박사는 연구와 사업을 잇는 힘, 기업경력+석사는 학위에서 배운 것이 실무 성과로 이어졌는지.
  - 유형마다 먼저 보는 것이 다르다: 공채는 고르게, 인턴은 짧은 기간에 배우고 적응하는 힘(피드백 수용, 실무 과제 경험, 새 기술의 습득 속도), 장학생은 연구의 깊이와 졸업 뒤까지의 계획(입사 동기와 장기 계획, 연구 주제의 깊이).
- **면접 AI 사용 여부: 신입 여섯 개는 N, 경력 여덟 개는 Y. 사용 여부: 모두 Y.** (2026-11-26 사용자 결정. 처음 준 목록에서는 모두 N · Y였고 같은 날 고쳤다)
- 기존 목업의 견본 에이전트 4개와 그 질문 유형(고학점, 전공 불일치 …)은 가져오지 않았다.

## 16. 신입 지원자 DB 구조

2026-11-26 사용자가 준 구조다. 원문(MySQL `CREATE TABLE`)은 `docs/schema-newgrad-applicant.sql` 에 그대로 있다. 같은 날 사용자 요청으로 기본사항에 유형 칸 하나를 더했다(그 파일에도 넣었다). 여기에는 풀이와 목업에서 쓰는 곳을 적는다.

### 1) 한눈에

- 테이블 8개. **모든 테이블이 접수번호(`applicant_no`)로 이어진다.** 접수번호가 지원자의 고유키다.
- 년월 칸은 `YYYY-MM` 글자, 여부 칸은 `Y` / `N`.
- 신입 지원자용이다. 경력 지원자의 구조는 정해지지 않았다(12절).

| 번호 | 테이블(키) | 한글 이름 | 지원자 한 명에 | 줄의 고유키 |
|---|---|---|---|---|
| 1 | `applicant` | 기본사항 | 한 줄 | `applicant_no` |
| 2 | `applicant_education` | 학력사항 | 여러 줄 | `applicant_no` + `seq`(순서) |
| 3 | `applicant_course` | 입력과목(수강과목) | 여러 줄 | `course_id`(원본에 순서가 없어 목업용으로 붙인 번호) |
| 4 | `applicant_certificate` | 어학및자격사항 | 여러 줄 | `cert_id`(목업용으로 붙인 번호) |
| 5 | `applicant_award` | 수상경력 | 여러 줄 | `applicant_no` + `seq`(입력순서) |
| 6 | `applicant_activity` | 대내외활동 | 여러 줄 | `applicant_no` + `seq`(입력순서) |
| 7 | `applicant_career` | 경력사항 | 여러 줄 | `applicant_no` + `seq`(경력입력순서) |
| 8 | `applicant_essay` | 에세이 | 한 줄 | `applicant_no` |

예: 접수번호 `N26-0101` 인 지원자는 기본사항 1줄, 학력사항 2줄(학사 · 석사), 입력과목 40줄, 어학및자격사항 3줄, 수상경력 2줄, 대내외활동 4줄, 경력사항 1줄(인턴), 에세이 1줄을 가진다. 전부 `applicant_no = 'N26-0101'` 로 찾는다.

### 2) 칸

"고르기"는 질문 유형의 대상 조건(15절 6)의 항목 목록에 나와 「지원자 정보.항목」으로 넣을 수 있는지다.

**1. 기본사항 `applicant`**

| 칸(키) | 한글 이름 | 형 | 고르기 |
|---|---|---|---|
| `applicant_no` | 접수번호 | 글자 20, 필수 | 뺌(연결용 키) |
| `birth_date` | 생년월일 | 날짜 | 뺌(사람을 가리는 값) |
| `name` | 이름 | 글자 50, 필수 | 뺌(사람을 가리는 값) |
| `applicant_type` | **유형** (공채/인턴/장학생) | 글자 20 | 뺌(에이전트가 이미 유형마다 따로 있다) |
| `apply_division` | 지원부문 | 글자 50 | O |
| `job_group` | 그룹직군 | 글자 50 | O |
| `job_category` | 지원직군 | 글자 50 | O |
| `major_field` | 전공계열 | 글자 50 | O |
| `nationality` | 국적 | 글자 50 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `hobby_skill` | 취미및특기 | 글자 200 | O |
| `respected_person` | 존경인물 | 글자 100 | O |
| `respected_reason` | 존경이유 | 긴 글 | O |
| `test_type` | 검사유형 | 글자 50 | O |
| `final_education` | 최종학력 | 글자 50 | O |
| `apply_education` | 지원학력 | 글자 50 | O |
| `military_status` | 병역사항 (군필/미필/면제/비대상) | 글자 20 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `exemption_type` | 비대상면제구분 | 글자 20 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `exemption_reason` | 면제세부사유 | 글자 200 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `military_branch` | 군별 | 글자 20 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `discharge_type` | 전역구분 | 글자 20 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `discharge_rank` | 전역계급 | 글자 20 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `enlist_date` | 입대일 | 날짜 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `discharge_date` | 전역일 | 날짜 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `main_activities` | 주요활동사항 | 긴 글 | O |

**2. 학력사항 `applicant_education`** (`applicant_no`, `seq` 는 뺌)

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `edu_level` | 학력 | 글자 30 |
| `admission_ym` | 입학년월 | `YYYY-MM` |
| `graduation_ym` | 졸업년월 | `YYYY-MM` |
| `graduation_status` | 졸업여부 (졸업/졸업예정/재학/중퇴) | 글자 20 |
| `school_name` | 학교명 | 글자 100 |
| `is_apply_education` | 지원학력여부 | `Y` / `N` |
| `major_field` | 전공계열 | 글자 50 |
| `major_name` | 전공명 | 글자 100 |
| `college_name` | 단과대학 | 글자 100 |
| `school_region` | 학교지역(블라인드 칸이라 고를 수 없다. 2026-12-04 DB 대조 점검 C-2) | 글자 50 |
| `gpa_max` | 만점학점 | 소수(3,2) |
| `gpa_earned` | 취득학점 | 소수(3,2) |
| `gpa_converted` | 환산학점 | 소수(5,2) |
| `academic_note` | 학업과정중특이사항 | 긴 글 |
| `grad_detail_major` | 석사이상세부전공 | 글자 100 |
| `grad_thesis_title` | 석사이상논문명 | 글자 300 |
| `advisor` | 지도교수 | 글자 50 |

**3. 입력과목 `applicant_course`** (`course_id`, `applicant_no` 는 뺌)

| 칸(키) | 한글 이름 | 형 | 화면 이름 |
|---|---|---|---|
| `grade_year` | 학년 | 작은 수 | 학년 |
| `course_year` | 수강년도 | 수 | 수강년도 |
| `semester` | 학기 | 글자 10 | 학기 |
| `course_type` | 구분 (전공필수/전공선택 등) | 글자 20 | 구분 |
| `course_name` | 전공과목명 | 글자 100 | 전공과목명 |
| `credit` | 취득학점 (이수학점, 예: 3) | 소수(3,1) | **이수학점** |
| `grade` | 취득학점_1 (성적, 예: A+) | 글자 5 | **성적** |
| `remark` | 비고 | 글자 200 | 비고 |
| `school_name` | 학교 | 글자 100 | 학교 |
| `major_field` | 전공계열 | 글자 50 | 전공계열 |
| `major_name` | 전공 | 글자 100 | 전공 |

- 원본의 칸 이름은 "취득학점"과 "취득학점_1"로 둘 다 취득학점이다. 화면에서는 뜻대로 "이수학점" · "성적"으로 적었다(11절).

**4. 어학및자격사항 `applicant_certificate`** (`cert_id`, `applicant_no` 는 뺌)

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `category` | 구분값 (어학/자격증) | 글자 20 |
| `cert_name` | 자격종류 | 글자 100 |
| `cert_grade` | 자격등급 | 글자 30 |
| `score` | 자격취득점수 | 소수(6,1) |
| `max_score` | 자격만점 | 소수(6,1) |
| `acquired_date` | 취득일자 | 날짜 |
| `cert_number` | 취득번호 | 글자 50 |
| `test_location` | 응시장소 | 글자 100 |

**5. 수상경력 `applicant_award`** (`applicant_no`, `seq` 는 뺌)

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `award_type` | 구분 (교내/교외) | 글자 20 |
| `award_ym` | 수상년월 | `YYYY-MM` |
| `award_name` | 수상명 | 글자 200 |
| `award_org` | 수상단체 | 글자 100 |
| `award_detail` | 수상상세설명 | 긴 글 |

**6. 대내외활동 `applicant_activity`** (`applicant_no`, `seq` 는 뺌)

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `category` | 구분 (교내/교외) | 글자 20 |
| `activity_type` | 활동구분 (동아리/봉사/공모전 등) | 글자 30 |
| `start_ym` | 시작년월 | `YYYY-MM` |
| `end_ym` | 종료년월 | `YYYY-MM` |
| `activity_name` | 활동명 | 글자 200 |
| `activity_detail` | 활동상세설명 | 긴 글 |

**7. 경력사항 `applicant_career`** (`applicant_no`, `seq` 는 뺌)

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `company_name` | 근무처 | 글자 100 |
| `department` | 부서명 | 글자 100 |
| `position` | 직위 | 글자 50 |
| `job_duty` | 직무 | 글자 100 |
| `location` | 소재지 | 글자 100 |
| `is_intern` | 인턴여부 | `Y` / `N` |
| `career_detail` | 경력상세설명 | 긴 글 |

**8. 에세이 `applicant_essay`** (`applicant_no` 는 뺌)

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `essay_topic1` ~ `essay_topic4` | 에세이주제1 ~ 4 | 글자 500 |
| `essay1` ~ `essay4` | 에세이1 ~ 4 | 긴 글 |

### 3) 목업에서 쓰는 곳

- **질문 유형의 대상 조건**(15절 6): "지원자 정보"에 위 테이블 8개가, "항목"에 그 테이블의 칸이 나온다. 키로 저장하고 한글 이름으로 보여 준다. 목록은 가짜 서버의 `frontend/src/mocks/applicant-sources.js` 에 있고 `GET /agents/:id/applicant-sources` 로 화면에 준다(2026-12-04).
- 지원자 화면(신입 메뉴)과 견본 지원자 데이터는 아직 이 구조로 만들지 않았다. 신입 메뉴를 만들 때 쓴다.

### 4) 4차 미팅의 엑셀 파일과 맞춰 본 것

4차 미팅에서 설명한 지원자 파일의 칸(번호, 이름, 접수번호, 부문, 직군, 전공계열, 평가위원조, 평가조, 면접일자, 시간)과 이어지는 곳:

| 엑셀 칸 | 이 DB의 칸 |
|---|---|
| 접수번호 | `applicant.applicant_no` |
| 이름 | `applicant.name` |
| 부문 | `applicant.apply_division` (지원부문) |
| 직군 | `applicant.job_category` (지원직군) |
| 전공계열 | `applicant.major_field` |
| 평가위원조, 평가조, 면접일자, 시간 | 이 DB에 없다(면접 배치 정보. 따로 받는다) |

### 5) 이 구조에 없어서 정해야 하는 것

- 유형(공채 · 인턴 · 장학생): 받은 구조에는 없었고, 2026-11-26 사용자 요청으로 기본사항에 `applicant_type` 칸을 더했다. 유형의 고유키(`OPEN` / `INTERN` / `SCHOLARSHIP`)를 넣는다. 지원자의 구분(신입) · 이 칸의 유형 · 면접의 면접 종류로 에이전트를 찾는다.
- 구분(신입 · 경력): 이 구조가 신입용이므로 신입으로 본다.
- 면접 종류(인성 · 직무), 평가위원조, 면접일: 지원자 DB가 아니라 면접 배치 쪽 정보다.

## 17. 경력 지원자 DB 구조

2026-11-26 사용자가 준 구조다. 원문(MySQL `CREATE TABLE`)은 `docs/schema-experienced-applicant.sql` 에 그대로 있다. 여기에는 풀이와 목업에서 쓰는 곳을 적는다.

### 1) 한눈에

- 테이블 7개. **모든 테이블이 지원자ID(`applicant_id`)로 이어진다.** 지원자ID가 경력 지원자의 고유키다.
- 신입 테이블과 가리려고 테이블 이름이 모두 `exp_` 로 시작한다.
- 일자 칸은 날짜(`DATE`), 여부 칸은 `Y` / `N`.

| 번호 | 테이블(키) | 한글 이름 | 지원자 한 명에 | 줄의 고유키 |
|---|---|---|---|---|
| 1 | `exp_applicant` | 지원자 기본 | 한 줄 | `applicant_id` |
| 2 | `exp_education` | 학력 | 여러 줄 | `applicant_id` + `seq`(순번) |
| 3 | `exp_work_career` | 근무경력 | 여러 줄 | `applicant_id` + `seq` |
| 4 | `exp_research_career` | 연구경력 | 여러 줄 | `applicant_id` + `seq` |
| 5 | `exp_language_cert` | 어학자격 | 여러 줄 | `cert_id`(원본에 순번이 없어 목업용으로 붙인 번호) |
| 6 | `exp_activity` | 면담/지원활동 | 여러 줄 | `applicant_id` + `seq` |
| 7 | `exp_attachment` | 첨부문서 | 여러 줄 | `applicant_id` + `seq` |

예: 지원자ID `E26-0102` 인 지원자는 지원자 기본 1줄, 학력 2줄(학사 · 석사), 근무경력 3줄(그 가운데 대표경력 1줄), 연구경력 1줄, 어학자격 2줄, 면담/지원활동 2줄, 첨부문서 2줄(이력서 · 경력기술서)을 가진다. 전부 `applicant_id = 'E26-0102'` 로 찾는다.

### 2) 칸

"고르기"는 질문 유형의 대상 조건(15절 6)의 항목 목록에 나와 「지원자 정보.항목」으로 넣을 수 있는지다. 연결용 키(`applicant_id`, `seq`, `cert_id`)는 모든 테이블에서 뺐다.

**1. 지원자 기본 `exp_applicant`**

| 칸(키) | 한글 이름 | 형 | 고르기 |
|---|---|---|---|
| `applicant_id` | 지원자ID | 글자 20, 필수 | 뺌(연결용 키) |
| `name` | 이름 | 글자 50, 필수 | 뺌(사람을 가리는 값) |
| `gender` | 성별 | 글자 10 | 뺌(사람을 가리는 값) |
| `nationality` | 국적 | 글자 50 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `military_status` | 병역구분 (군필/미필/면제/비대상) | 글자 20 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `military_period` | 병역기간 (예: 2015-03 ~ 2016-12) | 글자 50 | 뺌(블라인드 칸. 2026-12-04 DB 대조 점검 C-2) |
| `sourcing_channel` | 발굴경로 (헤드헌터/추천/직접지원 등) | 글자 50 | O |
| `apply_dept_code` | 지원부서코드 | 글자 20 | 뺌(관리용 값. 이름은 아래 칸) |
| `apply_dept_name` | 지원부서명 | 글자 100 | O |
| `recruiter_code` | 채용담당자코드 | 글자 20 | 뺌(관리용 값) |
| `career_type` | 경력유형 | 글자 30 | 뺌(유형이다. 아래 4) |
| `data_base_date` | 데이터기준일 | 날짜 | 뺌(관리용 값) |

**2. 학력 `exp_education`**

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `edu_level` | 구분 (학사/석사/박사 등) | 글자 30 |
| `is_final_education` | 최종학력 | `Y` / `N` |
| `is_integrated_phd` | 석박사통합 | `Y` / `N` |
| `school_name` | 학교명 | 글자 100 |
| `school_location` | 소재지 | 글자 100 |
| `major_field` | 전공계열 | 글자 50 |
| `major_name` | 전공 | 글자 100 |
| `admission_date` | 입학일 | 날짜 |
| `graduation_date` | 졸업일 | 날짜 |
| `graduation_status` | 졸업여부 (졸업/수료/재학/중퇴) | 글자 20 |
| `advisor` | 지도교수 | 글자 50 |
| `lab_name` | 연구실 | 글자 100 |

**3. 근무경력 `exp_work_career`**

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `company_name` | 기업명 | 글자 100 |
| `is_employed` | 재직여부 | `Y` / `N` |
| `join_date` | 입사일 | 날짜 |
| `leave_date` | 퇴사일 (재직 중이면 비어 있음) | 날짜 |
| `is_main_career` | 대표경력 | `Y` / `N` |
| `job_title` | 직책 | 글자 50 |
| `job_duty` | 직무 | 글자 100 |
| `work_country` | 근무국가 | 글자 50 |
| `responsibilities` | 담당업무 | 긴 글 |

**4. 연구경력 `exp_research_career`**

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `research_org` | 연구기관 | 글자 100 |
| `start_date` | 시작일 | 날짜 |
| `end_date` | 종료일 | 날짜 |
| `research_title` | 연구제목 | 글자 300 |
| `research_detail` | 연구내용 | 긴 글 |

**5. 어학자격 `exp_language_cert`**

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `category` | 구분 (어학/자격증) | 글자 20 |
| `cert_name` | 종류 (TOEIC, OPIc 등) | 글자 100 |
| `language` | 언어 | 글자 30 |
| `grade_score` | 등급점수 (등급 · 점수가 섞여 있다. 예: 900 / IH) | 글자 30 |

**6. 면담/지원활동 `exp_activity`**

| 칸(키) | 한글 이름 | 형 |
|---|---|---|
| `activity_type` | 활동구분 (면담/지원활동 등) | 글자 30 |
| `activity_name` | 활동명 | 글자 200 |
| `start_date` | 활동기간_시작 | 날짜 |
| `end_date` | 활동기간_종료 | 날짜 |
| `activity_detail` | 활동내용 | 긴 글 |

**7. 첨부문서 `exp_attachment`**

| 칸(키) | 한글 이름 | 형 | 고르기 |
|---|---|---|---|
| `doc_type` | 문서유형 (이력서/경력기술서/포트폴리오 등) | 글자 30 | O |
| `file_name` | 파일명 | 글자 255 | 뺌(파일 관리 값) |
| `file_size` | 파일크기 (byte) | 큰 수 | 뺌(파일 관리 값) |
| `content` | 내용 | 아주 긴 글 | O |

### 3) 목업에서 쓰는 곳

- **질문 유형의 대상 조건**(15절 6): 에이전트의 구분이 경력이면 "지원자 정보"에 위 테이블 7개가, "항목"에 그 테이블의 칸이 나온다. 구분이 신입이면 16절의 8개가 나온다(`sourcesFor(track)`). 팝업의 예시 글도 구분에 따라 바뀐다(경력: "예: 잦은 이직", "예: 입사일부터 퇴사일까지 24개월 미만인 경력이 2건 이상").
- 경력 지원자 화면(경력 메뉴)과 견본 지원자 데이터는 아직 이 구조로 만들지 않았다. 경력 메뉴를 만들 때 쓴다.
- 경력 에이전트 8개의 질문 유형 견본 59개가 이 구조의 칸을 대상 조건으로 쓴다(15절 11).

### 4) 신입 구조와 다른 점 · 정해야 하는 것

| | 신입(16절) | 경력 |
|---|---|---|
| 지원자의 고유키 | 접수번호 `applicant_no` | 지원자ID `applicant_id` |
| 테이블 | 8개(`applicant…`) | 7개(`exp_…`) |
| 날짜 | 년월은 `YYYY-MM` 글자 | 모두 날짜 |
| 있는 것 | 입력과목, 수상경력, 대내외활동, 에세이, 학점 | 근무경력, 연구경력, 면담/지원활동, 첨부문서(이력서 · 경력기술서의 내용) |
| 없는 것 | 근무경력의 재직 기간, 첨부문서 | 수강 과목, 학점, 수상, 에세이 |
| 유형이 들어 있는 칸 | `applicant_type`(2026-11-26 더함) | `career_type`(경력유형. 2026-11-26 확인) |

- **경력유형 `career_type` 이 유형이다**(2026-11-26 사용자 확인). 에이전트의 유형(신입박사 · 기업경력 · 기업경력+박사 · 기업경력+석사)이 이 칸에 들어 있다. 지원자의 구분(경력) · 이 칸의 유형 · 면접의 면접 종류로 에이전트를 찾는다. 이 칸에 실제로 들어오는 값(글자인지 코드인지)은 정해지지 않았다.
- 성별이 들어 있다. 대상 조건에서는 고를 수 없게 뺐고, 면접위원 화면에 보여 줄지는 지원자 화면을 만들 때 정한다.
- 첨부문서의 내용(`content`)은 이력서 · 경력기술서의 본문이다. 사전 리포트와 질문을 만들 때 가장 많이 쓰일 자료다. 채용 시스템은 원본 파일(워드 · PPT · PDF · 이미지 등)을 주고, 이 칸은 **우리 시스템이 글자를 뽑아 채운다**(2026-11-27 사용자 말. 19절 11). 추출 상태 · 방법 · 까닭 같은 값은 이 구조에 없어 제안 값이다(8절).

## 18. 신입 (`/new-grad`, `features/newgrad/`)

> **2026-11-30**: 개발팀 v2 화면을 가져와 이 절의 일부가 바뀌었다. 바뀐 것은 23절에 있고, 어긋나면 23절이 먼저다.

관리자의 첫 번째 메뉴이고, 관리자가 로그인하면 처음 보는 화면이다. 채용 시즌 화면의 탭은 셋이다(2026-12-14 사용자 결정: 지원자 · 질문 · 면접 일정. 그전에는 "지원자 · 질문"과 "면접 일정" 둘. 2026-11-26). 기존 목업의 채용 시즌 상세 가운데 "지원자 등록" 탭과 "일정 관리" 탭을 본보기로 `.vue` 파일로 새로 썼다.

### 1) 구조와 주소

```text
신입 (/new-grad)                        채용 시즌 목록(2026-12-03. 이 절 11)
 └ 채용 시즌 (/new-grad/seasons/:id)
    ├ 지원자 (처음 탭, tab 없음)           지원자 엑셀 파일 8개를 올림 → 지원자 목록(지원자 상태: 사전 리포트 · 질문 · 면접 일정)
    │   └ 지원자를 누르면 지원자 상세(ApplicantDetailDialog.vue. 2026-12-14. 이 절 2 "지원자 상세")
    ├ 질문 (?tab=questions)                지원자마다 면접 질문이 제대로 만들어졌는지 → 필요한 지원자만 다시 만듦 · 질문 엑셀 내려받기
    └ 면접 일정 (?tab=schedule)           면접 종류(인성 · 직무)마다 엑셀 파일 2개, 모두 4개를 올림 → 면접 종류 고르기 → 날짜 띠 · 조 목록 · 고른 조(메일함 형태)
```

- 관리자만 쓴다. 면접위원이 주소를 열면 자기 처음 화면으로 간다. API도 관리자가 아니면 403이다.
- 머리(세 탭 공통, `NewGradHead.vue`): 맨 윗줄 왼쪽 "← 채용 시즌 목록"과 **오른쪽 끝의 시즌 단추 "시즌 마감" · "시즌 지우기"**(2026-12-09. 이 절 11), 제목은 시즌 이름(그 옆에 상태 배지만), 설명 "신입 지원자 정보를 올려 목록을 만들고, 면접 일정을 올립니다", 그 아래 탭 줄(지원자 — 사람 아이콘, 질문 — 체크 목록 아이콘, 면접 일정 — 달력 아이콘, 아이콘 크기 15. 2026-12-14), 오른쪽에 그 탭의 주요 단추.
- 탭은 주소에 남아 뒤로 가기로 돌아갈 수 있다. 없는 탭 값은 지원자 탭으로 본다. 탭을 옮기면 그 탭의 값을 서버에서 다시 읽는다.
- 처음에는 올린 파일이 없다. 세 탭 모두 빈 화면에서 시작한다.
- **채용 시즌마다 지원자 · 면접 일정이 따로다**(2026-12-03 사용자 결정. 이 절 11). 아래 2) ~ 10)은 시즌 하나 안의 일이다. 마감한 시즌은 보기만 한다.
- 파일: `SeasonListPage.vue`(채용 시즌 목록. 2026-12-03), `SeasonCreateDialog.vue`(채용 시즌 등록. 2026-12-03), `NewGradPage.vue`(시즌 하나: 시즌 읽기 · 탭 고르기 · 마감 · 지우기 확인 창), `NewGradHead.vue`, `ApplicantsTab.vue`, `NewRecruitmentDialog.vue`(신규 채용 안내 창. **주석 처리해 쓰지 않는다**. 이 절 2), `ScheduleTab.vue`, `ScheduleUploadDialog.vue`(일정 파일 네 칸 올리기. 2026-12-03), `ScheduleCalendar.vue`(달력 보기. 2026-12-03), `schedule-kind.js`(조의 열쇠 · 면접 종류의 짧은 이름. 2026-12-03), `GroupEditor.vue`(면접 일정의 목록 보기에서 조를 바로 고치는 부분), `ScheduleCards.vue`(카드 보기), `ScheduleBoard.vue`(현황판 보기), `ScheduleExportDialog.vue`(면접 일정의 엑셀 내려받기 팝업), `QuestionExportDialog.vue`(지원자 · 질문 탭의 질문 엑셀 내려받기 팝업), `ExcelUploadDialog.vue`(두 탭이 같이 쓰는 올리기 팝업).

### 2) 지원자 탭 · 질문 탭 (`ApplicantsTab.vue`)

> **2026-12-14 사용자 결정**("채용 시즌 상세 페이지를 지원자, 질문, 면접 일정 3개의 탭으로 나누는게 사용자 입장에서는 깔끔할꺼 같아" → 권장안 "1번으로 진행"): 그전의 "지원자 · 질문" 탭을 **지원자 탭**과 **질문 탭**으로 나눴다. 한 파일(`ApplicantsTab.vue`)이 `view`('applicants' · 'questions')로 나눠 그린다. 목록 읽기(같은 API) · 쪽 넘기기 · 지원자 팝업(이 절 9)은 두 탭이 같고, 보이는 것만 아래처럼 다르다. 이 아래의 글은 나누기 전에 쓴 것이라 "이 탭"은 두 탭을 합친 것을 말한다.
>
> | | 지원자 탭(처음 탭) | 질문 탭(`?tab=questions`) |
> |---|---|---|
> | 제목 줄 오른쪽 단추 | "지원자 파일 올리기"(지원자가 없으면 파란 주요 단추) | "{면접 종류} 질문 n명 다시 만들기"(고른 면접 종류에 확인이 필요한 지원자가 있을 때. 아래 "질문 탭의 면접 종류 탭") · "질문 엑셀 내려받기"(지원자가 있을 때) |
> | 위쪽 | 파일 경고(주황 세로선) | "모두 다시 만들기" 예약 줄, 숫자 줄(질문 확인 필요 크게 · 지원자 · 질문 정상 · 질문 만드는 중) |
> | 도구 줄 | 지원부문 · 지원자명 검색 · "n명" | 지원부문 · 지원자명 검색 · **"확인 필요만 n"** · "n명" |
> | 표 열 | 지원자 · 지원 직군 · 전공계열 · **사전 리포트 · 질문 · 면접 일정**(2026-12-14. 아래 "지원자 상태 세 칸") · 화살표 | 지원자 · 지원 직군 · 질문(결과 배지 · 확인이 필요하면 "다시 만들기"와 까닭) · 화살표 |
> | 확인이 필요한 줄 | 표시하지 않는다 | 첫 칸 왼쪽 빨간 세로선 |
> | 표 아래 글 | "기본사항 파일에 있는 지원자가 목록에 나옵니다. ‘사전 리포트’ · ‘질문’은 밤 자동 생성이 만든 것이고, ‘질문’과 ‘면접 일정’은 면접 종류를 모두 합쳐 보입니다(마우스를 올리면 면접 종류마다 보입니다). 지원자를 누르면 지원자 상세(지원자 정보 · 사전 리포트 · 확인할 점과 질문)가 보입니다."(2026-12-14 바꿈. 아래 "지원자 상세") | "‘질문’은 면접 종류마다 만들어진 질문의 수입니다. 확인이 필요한 지원자는 왼쪽에 빨간 선이 있고, 그 줄에서 바로 다시 만들 수 있습니다. 지원자를 누르면 사전 리포트와 질문이 보입니다." |
> | 오른쪽 380px 카드 | 없다(2026-12-14 사용자 지시 "지원자 파일 설명 박스는 그냥 지우자"로 "지원자 파일" 카드를 지웠다. 목록이 폭을 다 쓴다) | "면접 질문"(`QuestionStatusCard`. 지원자가 없어도 보인다: "아직 지원자가 없습니다") |
> | 지원자가 없을 때 | "등록된 지원자가 없습니다" + "지원자 파일 올리기" | "아직 지원자가 없습니다 / 지원자 파일을 올리면 밤 자동 생성이 질문을 만듭니다."(마감한 시즌이면 "마감한 채용 시즌이라 지원자 파일을 올릴 수 없습니다.") + "지원자 탭으로"(누르면 지원자 탭) |
> | 마감한 시즌 | "지원자 파일 올리기"가 꺼진다(도움말 "마감한 채용 시즌이라 올릴 수 없습니다") | "질문 n명 다시 만들기"와 줄의 "다시 만들기"가 없다. "질문 엑셀 내려받기"는 그대로 쓴다 |
>
> - **질문 탭의 면접 종류 탭**(2026-12-14 사용자 결정: "질문탭은 인성과 직무 면접이 따로 보이도록 수정하자" → 시안 Ⓐ "A시안으로 가자"). 위 표의 질문 탭 칸은 아래처럼 고른 면접 종류 하나의 것이다.
>   - 자리: 머리(탭 줄) 바로 아래, 면접 일정 탭과 같은 밑줄 탭(`tab` / `tab-on`, 아래 선 `border-b border-line`). 탭은 그 시즌 유형의 면접 종류(에이전트 관리의 순서, 이름도 에이전트의 면접 종류 이름). "전체" 탭은 없다. 탭 이름 옆에 작은 글: 확인 필요가 있으면 빨강 "확인 필요 n명", 없고 만드는 중이 있으면 파랑 "만드는 중 n명", 그 밖에 흐리게 "모두 정상"(지원자가 없으면 비움). n은 지원자 전체에서 센다(거르기와 상관없다). 오른쪽 끝 흐린 글 "면접 종류마다 질문을 따로 만듭니다. 고른 면접 종류의 질문만 보입니다."
>   - 주소: `?tab=questions&kind=PERSONALITY`. `kind` 가 없거나 모르는 값이면 첫 면접 종류. 탭을 바꾸면 주소를 바꾸고(뒤로 가기 기록은 남기지 않는다) 첫 쪽부터 다시 읽는다. 지원부문 · 검색 · "확인 필요만"은 그대로 둔다.
>   - 고른 면접 종류의 것만: 숫자 줄("인성 면접 질문 확인 필요 n명", "지원자", "인성 면접 질문 정상", "인성 면접 질문 만드는 중"), "확인 필요만"(그 면접 종류가 확인 필요인 지원자. 옆의 수도 그것), 목록의 칸 머리 "인성 면접 질문"과 결과 배지(면접 종류 이름 없이 "5개" · "실패" · "3/5". `QuestionResultBadges` 의 `bare`), 빨간 세로선 · 까닭 · 줄의 "다시 만들기", 표 아래 글, 오른쪽 "면접 질문" 카드의 상태 · 건수(건 = 명).
>   - 줄의 "다시 만들기": **그 면접 종류의 질문만** 다시 만든다(`regenerateQuestions(no, interviewType)`. 2026-12-09 규칙대로 사전 리포트는 그대로). 알림 "권세린 지원자의 직무 면접 질문을 다시 만들기 시작했습니다. 사전 리포트는 그대로입니다." 도움말 "{까닭} 눌러서 직무 면접 질문을 다시 만듭니다(사전 리포트는 그대로)". 그전에는 확인이 필요한 면접 종류 모두와 사전 리포트를 함께 만들었다.
>   - 제목 줄의 "직무 면접 질문 n명 다시 만들기": 그 면접 종류가 확인 필요인 지원자의 그 면접 종류만(사전 리포트는 전처럼 함께). 창 제목도 "직무 면접 질문 n명 다시 만들기", 글 "직무 면접 질문이 정상적으로 만들어지지 않은 지원자 n명의 …". 시각을 정해 예약하면 예약에 면접 종류를 적고, 예약 줄이 "확인이 필요한 지원자의 직무 면접 질문을 …"이라고 적는다(예약은 시즌에 하나라서 어느 탭에서나 보인다).
>   - 지원자 팝업은 고른 면접 종류의 탭부터 연다(`ApplicantQuestionDialog` 의 `firstType`). 두 면접 종류를 모두 보는 것은 그대로다.
>   - "질문 엑셀 내려받기"는 그대로다(창에서 면접 종류를 고른다).
> - **지원자 상태 세 칸**(2026-12-14 사용자 결정: "지원자 목록은 지원자의 상태를 보여주도록 … 올라온 정보는 삭제하고 리포트 생성 유무, 질문 생성 유무, 면접 일정 유무" → 시안 Ⓐ(세 칸) + "Y/N보다는 생성/미생성 같은 텍스트로 · 텍스트는 니가 추천해서"). 지원자 탭의 "올라온 정보" 칸을 뺐다. 세 칸 모두 점 있는 글 배지(`badge tone-*`)이고 칸 폭은 112px · 112px · 나머지. 마우스를 올리면 도움말이 보인다.
>
>   | 칸 | 글(색) | 언제 | 도움말 |
>   |---|---|---|---|
>   | 사전 리포트(`briefState`) | 있음(초록) · 만드는 중(파랑) · 만들기 전(회색) | 만드는 중: 사전 리포트를 다시 만드는 작업이 도는 중. 만들기 전: 모든 면접 종류의 질문이 만들기 전(밤 자동 생성이 아직 이 지원자를 만들지 않았다). 그 밖에 있음 | "사전 리포트가 있습니다" · "사전 리포트를 다시 만드는 중입니다" · "밤 자동 생성이 아직 만들지 않았습니다" |
>   | 질문(`questionState`) | 정상(초록) · 확인 필요(빨강) · 만드는 중(파랑) · 만들기 전(회색) | 모든 면접 종류가 만들기 전이면 만들기 전, 그 밖에는 `questionState`(하나라도 만드는 중이면 만드는 중, 확인이 필요한 것이 있으면 확인 필요, 모두 정상이면 정상) | 면접 종류마다 "인성 정상 · 직무 실패" |
>   | 면접 일정(`scheduleState`) | 있음(초록) · 일부 없음(주황) · 없음(회색) | 일정 파일 칸이 있는 면접 종류(인성 · 직무) 가운데 지원자 일정 파일에 이 지원자의 줄이 있는 것이 모두 · 일부 · 하나도 없음 | 면접 종류마다 "인성 12.15 (화) · 직무 일정 없음" |
>
>   - 목업은 사전 리포트를 질문과 함께 만든다고 보고 "만들기 전"을 질문으로 센다(9절). 실제로는 사전 리포트 표에 이 지원자의 것이 있는지로 정한다.
>   - 거르기(예: 일정 없음만)는 두지 않았다.
> - **"지원자 파일" 카드를 지운 뒤**(2026-12-14): 파일마다 올린 때 · 올린 사람, "n / 8개"는 화면에 없다. 빠진 파일 · 기본사항 없음 · 기본사항에 없는 접수번호는 목록 위의 경고 줄(주황 세로선)에 그대로 적는다(파일을 하나도 올리지 않았으면 경고 줄도 없고, 빈 화면이 "지원자 파일 올리기를 눌러 엑셀 파일 8개를 올려 주세요."라고 알린다). 파일마다 올린 때 · 올린 사람은 이제 이미 올린 정보의 파일을 다시 고를 때만 올리기 팝업의 바뀌는 것 안내("· 기본사항: 12.14 (월) 10:10 · 김서연 올림")에 보인다(`existing`). API(`GET …/applicant-files`)는 그대로 준다.
> - **지원자 상세**(2026-12-14 사용자 결정: "신입 지원자 상세보기 부분을 이제 수정하자 / 참고 목업을 참고해서" → 시안 Ⓑ(두 칸) → "확인할점은 질문유형을 근거로 만들어지면서 질문은 확인할점을 근거로 만들어지도록 할꺼야" → 짝 모양 ① "1번으로 진행해줘"). 지원자 탭에서 줄을 누르면 `newgrad/ApplicantDetailDialog.vue` 가 뜬다(질문 탭에서 누르면 지금처럼 `ApplicantQuestionDialog.vue`). 팝업 제목 "지원자 상세", 폭 1240px, 이전 / 다음 지원자로 넘긴다(지원자 팝업과 같다).
>   - **머리**: 첫 글자 타일 + 이름 + 유형 배지, 아래 한 줄(접수번호 · 직군 · 부문). 오른쪽에 지원자 탭의 상태 세 칸과 같은 배지(사전 리포트 · 질문 · 면접 일정).
>   - **칸마다 따로 내리기**(2026-12-14 사용자 결정: 두 칸은 "내용이 길어지면 화면 표시가 이상할까" → 긴 내용으로 그린 시안 → "1번으로 바꾸고"). 넓은 화면(1024px 이상)에서는 두 칸의 높이를 팝업에 맞추고(`calc(88vh - 256px)`) 칸마다 따로 내린다. 팝업 몸통은 내려가지 않는다. 그래서 한쪽이 먼저 끝나 빈칸이 생기지 않고, 왼쪽 이력을 내려도 오른쪽 확인할 점은 그대로 보인다. 오른쪽은 면접 종류 탭 · 결과 줄을 위에 두고 아래 목록만 내린다. 지원자를 넘기면 두 칸 모두, 면접 종류 탭을 바꾸면 오른쪽 목록이 맨 위로 돌아간다. 좁은 화면에서는 지금처럼 위아래로 쌓고 팝업 몸통이 내려간다.
>   - **왼쪽 칸**(위 · 아래 두 카드)
>     - "지원자 정보": 두 열의 칸(지원부문 · 지원직군 · 전공계열 · 최종학력. 처음 둔 "지원자" · "유형"은 머리와 겹쳐 2026-12-14 사용자 결정 "지원자 유형 항목은 빼자"로 뺐다)과 맨 아래 한 줄 "면접 일정"(면접 종류마다 "인성 면접 12.11 (금) 오후 · A2조". 일정이 없으면 흐린 글 "인성 면접 일정 없음"). 날짜 · 오전/오후 · 조는 일정 파일의 지원자 줄(면접일자 · 시간 · 평가위원조).
>     - "사전 리포트": `BriefCard`(한 줄 요약 · 핵심 · 이력 · 제외한 항목). **확인할 점은 그리지 않는다**(`noChecks`. 확인할 점은 질문마다 오른쪽에 붙는다). 카드 머리의 "사전 리포트 다시 만들기"는 지원자 팝업과 같다(누르면 머리 아래 주황 세로선 줄에서 "사전 리포트를 새로 만듭니다. 확인할 점과 질문은 그대로 둡니다. 되돌릴 수 없습니다." + 취소 · 다시 만들기. 면접일부터 "잠김", 만드는 동안 "다시 만드는 중입니다").
>   - **오른쪽 칸 "확인할 점과 질문"**(읽기만): 면접 종류 탭(탭 옆에 "질문 n", 확인이 필요하면 빨간 "확인 필요"). 탭 아래 한 줄: 생성 결과 배지(`QUESTION_RESULT`) · "확인할 점 하나에 질문 하나" · 오른쪽 "질문 탭에서 보기 ›"(팝업을 닫고 `?tab=questions&kind={면접 종류}` 로 간다).
>     - 질문마다 번호 동그라미 + **확인할 점**(굵은 제목 · 만든 질문 유형 이름 배지 · 설명 한두 줄, 왼쪽 주황 세로선) + 그 아래 회색 상자에 "질문"과 질문 글. 예상 꼬리 질문은 여기 두지 않는다(질문 탭의 팝업에서 본다).
>     - 확인할 점이 없는 질문: 대체 질문은 "확인할 점 없음" + 주황 "대체 질문" 배지, 질문 유형 없이 만든 질문은 "확인할 점 없음" + "질문 유형 없음" 배지.
>     - 질문이 없으면(실패 · 만들기 전 · 만드는 중 · 만들지 않음) 회색 상자에 생성 결과의 까닭 글. 맨 아래 각주: "확인할 점은 에이전트의 질문 유형으로 만들고, 질문은 확인할 점 하나에 하나씩 만듭니다. 확인할 점이 모자라면 대체 질문을 넣습니다. 여기서는 읽기만 합니다. 다시 만드는 것은 질문 탭에서 합니다."
>   - **확인할 점의 규칙**(2026-12-14 사용자 결정, 권장안을 받음): ① 질문 유형(개수) → 확인할 점 → 질문, 하나에 하나. ② 확인할 점은 사전 리포트와 따로이고 질문을 만들 때 면접 종류마다 만든다. "사전 리포트 다시 만들기"는 확인할 점을 바꾸지 않는다. ③ 면접 종류의 질문을 통째로 다시 만들면 확인할 점도 새로 만든다. "고른 질문만 다시 만들기"는 확인할 점을 두고 질문 글만 바꾼다. ④ 배지는 근거 종류(참고 목업의 "자기소개서 연계형 · 이력 확인형")가 아니라 질문 유형 이름이다.
>   - 가져온 것(참고 목업 v4의 사전 리포트 창): 기본 정보 칸, 면접 종류 탭으로 나눈 확인할 점(번호 · 제목 · 설명), 읽기 전용 질문과 질문 쪽으로 가는 단추. 가져오지 않은 것: 확인할 점의 노란 면(경고는 왼쪽 세로선 규칙), 근거 종류 태그, 질문 상세의 적합도 지수 · 예상 답변 유형 · 평가 가이드(평가는 4차 미팅에서 뺐다) · 페르소나 칩.
> - **배치**(질문 탭): 열이 줄어서 화면 폭이 **1024px 이상**이면 왼쪽 목록 + 오른쪽 380px 카드를 나란히 둔다(그전에는 1400px 미만이면 카드를 목록 아래로 내려 1366 화면의 첫 화면에 없었다). 1024px보다 좁으면 카드를 목록 아래로 내린다.
> - 지원자 파일을 올린 뒤에는 지원자 탭에 그대로 있다. 질문 탭은 그 탭을 열 때 다시 읽는다(탭을 옮길 때마다 목록 · 파일 · 질문 요약 · 밤 자동 생성 상태를 서버에서 다시 읽는다. 거르기 값과 쪽은 탭마다 처음으로 돌아간다).
> - "확인 필요만"은 확인이 필요한 지원자가 없으면 꺼진다(켜 둔 채 0명이 되면 끌 수만 있다). 켜고 0명이면 "확인이 필요한 지원자가 없습니다 / 모든 지원자의 질문이 정상적으로 만들어졌습니다."

지원자 파일을 올리고, 올라온 지원자를 목록으로 본다. 목록에서 지원자마다 **면접 질문이 제대로 만들어졌는지** 보고 필요한 지원자만 다시 만든다(이 절 9). 질문은 이 화면에서 만들지 않고 정해진 때에 도는 자동 작업이 만든다.

- 오른쪽 위 **"지원자 파일 올리기"**(지원자가 한 명도 없으면 파란 주요 단추). 그 왼쪽에 **"질문 엑셀 내려받기"**(지원자가 있을 때만. 아래 "질문 엑셀 내려받기"). 확인이 필요한 지원자가 있으면 맨 왼쪽에 **"질문 n명 다시 만들기"**(이 절 9. 경력 탭과 같은 이름이다).
- 제목 아래 **숫자 줄**(지원자가 있을 때): 지원자 · 질문 정상 · 질문 확인 필요(1명 이상이면 빨강) · 질문 만드는 중(있을 때만, 파랑).
- 왼쪽 카드 **지원자 목록**
  - 도구 줄(2026-12-03 사용자 지시로 순서와 모양을 바꿈. 왼쪽부터): ~~유형 셀렉트 박스~~(2026-12-14에 뺐다. 시즌마다 유형이 하나라 고를 것이 없다. 유형은 시즌 머리의 설명 줄에 보인다) → **지원부문 셀렉트 박스**(176px. "지원부문 전체"와 지원자 전체에 있는 지원부문을 가나다순으로. 서버가 목록 응답의 `applyDivisions` 로 준다. 새로 생긴 거르기다) → **지원자명 입력 칸**(빈 칸 안내 "지원자명 또는 접수번호". 대소문자 무시, 들어 있으면 맞음. 접수번호로도 찾는다) → **"확인 필요만 n"** 단추(이 절 9) → 오른쪽 끝에 걸러진 인원 "n명". 셋은 함께 걸린다(모두 맞는 지원자만). **서버가 거른다**(지원자가 수천 명일 수 있다). 하나라도 바꾸면 바로 첫 쪽부터 다시 읽는다(조회 단추는 없다). 파일을 다시 올려 고른 지원부문이 목록에서 없어지면 "지원부문 전체"로 되돌린다. 셀렉트 박스는 다른 화면과 같은 `select.input` 이다.
  - 표 열:

| 열 | 값 | 내용 |
|---|---|---|
| 지원자 | `name`, `applicantNo` | 이름(굵게), 아래 접수번호. 폭 140px |
| 지원 직군 | `jobCategory`, `applyDivision`, `jobGroup` | 지원직군, 아래 "지원부문 · 그룹직군". 150px를 넘으면 말줄임(전체는 마우스를 올리면). 폭 160px |
| 전공계열 | `majorField`, `finalEducation` | 전공계열, 아래 최종학력. 폭 100px |
| ~~올라온 정보~~(2026-12-14에 뺐다. 위 "지원자 상태 세 칸". `counts` 는 API에 그대로 남는다) | `counts` | "6 / 7가지"(나머지 일곱 정보 가운데 그 지원자의 줄이 있는 것의 수), 아래 흐리게 "1가지 없음" / "모두 있음". 마우스를 올리면 "학력 1 · 과목 6 · … (없음: 경력)". 폭 96px |
| 질문 | `questions`, `questionState` | 면접 종류마다 생성 결과 배지("인성 면접 5개" "직무 면접 실패"), 잠겼으면 자물쇠. 확인이 필요하면 아래에 "다시 만들기". 남는 폭(이 절 9) |
| (화살표) | | 줄을 누르면 지원자 팝업이 뜬다는 표시. 폭 36px |

  - 한 쪽에 50명. 표 아래 "1–50 / 450명"과, 두 쪽 이상이면 앞 쪽 · 다음 쪽 단추와 "1 / 9" — `Pager.vue`. 첫 쪽에서는 앞 쪽이, 마지막 쪽에서는 다음 쪽이 꺼진다.
  - ~~표 아래 글~~(2026-12-14에 바꿨다. 위 표의 "표 아래 글"): "기본사항 파일에 있는 지원자가 목록에 나옵니다. ‘올라온 정보’는 나머지 일곱 파일 가운데 그 지원자의 줄이 있는 파일의 수입니다(마우스를 올리면 줄 수가 보입니다). ‘질문’은 면접 종류마다 만들어진 질문의 수이고, 지원자를 누르면 사전 리포트와 질문이 보입니다."
  - 빈 화면: 지원자가 없으면 "등록된 지원자가 없습니다 / 지원자 파일 올리기를 눌러 엑셀 파일 8개를 올려 주세요."와 "지원자 파일 올리기" 단추(다른 파일은 올렸는데 기본사항이 없으면 도움말이 "기본사항 파일을 올려야 지원자가 목록에 나옵니다."). 유형 · 지원부문 · 지원자명에 맞는 사람이 없으면 "찾는 지원자가 없습니다 / 유형과 지원부문, 지원자명을 다시 확인해 주세요."
  - 거른 결과가 없으면 "찾는 지원자가 없습니다 / 지원부문과 지원자명을 다시 확인해 주세요."(2026-12-14. 유형 고르기를 빼서 "유형과 지원부문, 지원자명을 …"에서 바꿨다). "확인 필요만"으로 거른 결과가 없으면 "확인이 필요한 지원자가 없습니다".
  - **줄을 누르면(Enter 로도) 지원자 팝업**이 뜬다: 사전 리포트와 만들어진 면접 질문(이 절 9).
- ~~배치~~(2026-12-14에 1024px로 바꿨다. 위 표 아래): 화면 폭이 1400px 이상이면 왼쪽 목록 + 오른쪽 380px 카드로 나란히 놓고, 그보다 좁으면 오른쪽 카드를 목록 아래로 내린다(목록의 열이 넓어 좁은 칸에서는 표가 찌그러진다. 다른 화면은 1024px부터 나란히 놓는다). 접수번호 · 지원자ID는 줄바꿈하지 않는다.
- 오른쪽 카드 **"면접 질문"**(지원자가 있을 때. 이 절 9), 그 아래 ~~**"지원자 파일"**~~(2026-12-14에 지웠다. 위 표)(머리 오른쪽 "n / 8개")
  - 상태 한 줄: 초록 "파일 8개를 모두 올렸습니다" / 주황 "파일 n개를 아직 올리지 않았습니다" / 회색 "아직 올린 파일이 없습니다".
  - 설명: "신입 지원자 정보는 엑셀 파일 8개로 받습니다. 파일 하나가 정보 하나입니다. 지원자는 접수번호로 찾습니다."
  - 기록 상자: 정보 8개가 한 줄씩(기본사항, 학력사항, 입력과목, 어학및자격사항, 수상경력, 대내외활동, 경력사항, 에세이). 올렸으면 "11.26 (목) 16:19 · 김서연"(올린 때 · 올린 사람. 2026-12-05부터 줄 수 · 파일 이름은 보이지 않는다. 올린 기록 표가 없어 실제는 그 표의 마지막 줄의 등록일 · 등록아이디), 안 올렸으면 흐린 "올리지 않음".
  - 주황 안내(해당할 때): "기본사항 파일이 없어 지원자가 목록에 나오지 않습니다. 기본사항을 올려 주세요." / "기본사항에 없는 접수번호의 줄이 n개 있습니다. 그 줄은 어느 지원자에게도 붙지 않습니다."
  - 각주: "같은 정보의 파일을 다시 올리면 그 정보 전체가 새 파일의 내용으로 바뀝니다. 다른 정보는 그대로입니다."
- 올리고 팝업을 닫으면 알림 "지원자 파일을 올렸습니다. 목록을 새로 읽었습니다."와 함께 목록과 카드를 다시 읽는다. 올리지 못한 파일이 있으면 알림이 "지원자 파일 n개를 올렸고 n개는 올리지 못했습니다. 팝업에서 다시 올릴 수 있습니다. 목록을 새로 읽었습니다."(초록이 아닌 기본 색)로 바뀐다.

**신규 채용(주석 처리)**: 2026-12-03 오전에 "신규 채용"(지금 지원자와 면접 일정을 모두 지우고 새 채용을 받는 단추와 안내 창)을 넣었다가, 같은 날 채용 시즌(이 절 11)으로 바꾸면서 **주석 처리했다**(사용자 지시 "나중에 필요하면 삭제할께"). 화면의 단추 · 안내 창(`ApplicantsTab.vue` 의 주석, `NewRecruitmentDialog.vue` 는 남아 있지만 아무 데서도 부르지 않는다), `api/index.js` 의 `newRecruitmentInfo` · `startNewRecruitment`, 가짜 서버의 `/new-grad/new-recruitment` 두 경로가 주석으로 남아 있다. 새 채용은 채용 시즌을 하나 더 등록해서 시작하고, 지난 채용은 마감하거나 지운다. 지난 명세(안내 창의 글, 삭제 유무 · 삭제일)는 커밋 `cb5014d` 의 이 문서 18절 2에 있다.

**질문 엑셀 내려받기**(2026-11-27 사용자 결정. `QuestionExportDialog.vue`. 제목 "질문 엑셀 내려받기". 모양은 면접 일정의 엑셀 내려받기 팝업과 같다)

- **단추**: 제목 줄의 "질문 엑셀 내려받기"(내려받기 아이콘). 지원자가 없으면 숨긴다. 정상으로 만들어진 지원자 × 면접 종류가 하나도 없으면 꺼지고, 마우스를 올리면 "정상적으로 만들어진 질문이 없습니다"(켜져 있으면 "정상적으로 만들어진 면접 질문을 엑셀 파일로 받습니다"). 기준은 `questionSummary.byStatus.OK`.
- **받는 것**: 지원자 × 면접 종류마다 생성 결과가 **정상(OK)인 것의 질문만** 받는다. 대체 질문 · 개수 부족 · 실패 · 만들기 전 · 만드는 중 · 만들지 않음(에이전트의 사용 여부 N)은 그 면접 종류만 뺀다(인성은 정상, 직무는 대체 질문이면 인성 질문만 들어간다). 면접일이 지나 잠긴 질문도 정상이면 들어간다. 사전 리포트는 넣지 않는다.
- **팝업**
  - **범위**: "전체"(옆에 "면접 일정이 없는 지원자도 들어갑니다") / "면접일 하루" + 면접일 고르기("11.26 (목) · 지원자 45명". 처음 값은 첫 면접일. 날을 고르면 "면접일 하루"가 켜진다). 면접 일정을 올리지 않았으면 "면접일 하루"가 꺼지고 "면접 일정을 올리면 고를 수 있습니다".
  - **면접 종류**: 서버가 준 `kinds` 마다 체크 하나(견본은 "인성 면접" · "직무 면접"). 신입 유형들에 등록된 면접 종류를 코드마다 하나로 묶고, 유형마다 이름이 다르면 " / "로 이은 이름을 보인다. 처음에는 서버가 준 `types`(모두)가 골라져 있다. 하나도 고르지 않으면 빨간 "면접 종류를 하나 이상 골라 주세요."가 나오고 내려받기 단추가 꺼진다.
  - **함께 받을 것**: "예상 꼬리 질문"(처음에는 켬. 옆에 "질문 옆 열에 하나씩 들어갑니다").
  - **받을 양 상자**(고를 때마다 서버에서 다시 센다. `countOnly=Y`): "지원자 446명 · 질문 4,330개를 받습니다", 빠지는 것이 있으면 "질문 확인 필요 30명, 질문 만드는 중 n명, 질문을 만들지 않는 n명의 해당 면접 종류는 빠집니다"(지원자마다 하나로 센다: 확인 필요 → 만드는 중 → 그 밖의 순으로 먼저 맞는 것), "파일 이름: 면접질문_신입_전체_20261127.xlsx". 받을 질문이 없으면 빨간 "받을 수 있는 질문이 없습니다"이고 내려받기 단추가 꺼진다.
  - 각주: "정상으로 만들어진 질문만 받습니다. 대체 질문 · 개수 부족 · 실패 · 만들기 전 · 만드는 중인 면접 종류는 빠집니다. 한 줄에 질문 하나이고, 면접일 → 조 → 순번 → 면접 종류 → 질문 순서로 놓입니다."
  - 단추 "취소" / **"내려받기"**(만드는 동안 "만드는 중…"). 받으면 팝업이 닫히고 알림 "엑셀 파일을 내려받았습니다: 면접질문_신입_1126_20261127.xlsx (지원자 45명 · 질문 450개)".
- **파일**: 시트 하나("면접 질문"), 첫 행이 열 이름이고 고정되어 있다. **한 줄에 질문 하나**.

| 열 | 값 |
|---|---|
| 번호 | 파일 안에서 1부터 |
| 면접일 · 조 · 순번 | 면접 일정의 면접일(YYYY-MM-DD) · 평가위원조 · 평가조. 일정이 없으면 빈칸 |
| 접수번호 · 지원자 · 유형 · 지원 직군 | 기본사항의 값(유형은 공채 / 인턴 / 장학생) |
| 면접 종류 | 그 지원자의 유형에서 그 면접 종류의 이름(견본: 인성 면접 / 직무 면접) |
| 질문 순서 · 질문 유형 · 질문 | 그 면접 종류 안의 순서, 질문을 만든 질문 유형 이름, 질문 문장(페르소나로 바꾸지 않은 만든 그대로의 문장) |
| 예상 꼬리 질문 1 ~ n | 하나씩 한 칸. 열의 수는 파일에 든 가장 많은 개수(많아야 4). 꼬리 질문을 끄고 받으면 이 열이 없다 |
| 참고한 지원자 정보 | "학력사항, 에세이"처럼 쉼표로 |
| 만든 때 | 그 면접 종류의 질문을 만든 때(YYYY-MM-DD HH:mm) |

- 줄 순서: 면접일 → 조 → 순번 → 면접 종류(인성 먼저) → 질문 순서. 면접 일정이 없는 지원자는 맨 뒤에 접수번호 순.
- 파일 이름: "면접질문_신입_전체_받은날.xlsx", 하루면 "면접질문_신입_1126_받은날.xlsx"(면접일의 월일).
- 견본: 전체 446명 · 4,330줄(정상인 지원자 × 면접 종류 866건. 오른쪽 카드의 "정상 866건"과 같다), 하루 45명 · 450줄.

**파일과 저장소**: 파일 8개는 신입 지원자 DB 구조(16절)의 테이블 8개와 하나씩 짝이다. 파일을 올리면 그 테이블의 줄이 새 파일의 내용으로 **통째로** 바뀐다(면접일이 지난 지원자의 줄은 그대로. 이 절 10). 지원자 목록은 기본사항(`applicant`)의 줄이고, 다른 일곱 테이블은 접수번호가 같은 줄을 세어 "올라온 정보"로 보여 준다.

**지원자의 유형은 채용 시즌이 정한다**(2026-12-14 사용자 결정. 담당자 확인 "올리는 파일이 다른 유형의 파일인지 확인할 수가 없어". 10절)

- 시즌을 등록할 때 유형을 하나 고른다(이 절 11). 그 시즌에 올린 지원자는 **모두 그 유형**이다. 서버는 기본사항의 줄마다 유형 칸에 시즌의 유형을 적고, 파일의 유형 값은 읽지 않는다. 질문 · 사전 리포트는 그 유형의 에이전트로 만든다.
- 다른 유형의 파일인지 확인할 수 없으므로 **거르거나 거절하지 않는다.** 대신 올리기 창 맨 위에 파란 왼쪽 세로선과 (i) 아이콘으로 한 줄을 둔다: "이 채용 시즌은 (유형) 시즌입니다. 올린 지원자는 모두 (유형)으로 보고, (유형) 에이전트로 질문을 만듭니다."("으로 · 로"는 유형 이름의 받침에 맞춘다: 인턴으로 · 장학생으로 · 공채로).
- 그래서 2026-12-03에 넣은 다음을 없앴다: 파일에 든 유형의 줄만 바꾸기 · 유형이 비었거나 모르는 값이면 거절(400 `APPLICANT_TYPE_REQUIRED` · `APPLICANT_TYPE_INVALID`) · 창 안내 "파일의 유형 값(공채 · 인턴 · 장학생)을 읽어 그 유형 지원자의 줄만 바꿉니다. …" · 결과 줄 "n행 바꿈 · 전체 n행"과 "파일에 없는 유형의 n줄은 그대로 두었습니다." · 응답의 `applicantTypes` · `keptOtherRows` · 창의 `byFileType`. 코드 그룹 "신입 유형 판정"(`NEW_GRAD_APPLICANT_TYPE_RULE`)도 지웠다(21절).
- 지원자 파일 올리기 창에는 **"올릴 범위" 줄이 없다**(2026-12-03부터 그대로. 같은 날 일정 파일 올리기 창에서도 뺐다. 18절 4).
- **이미 올린 정보를 다시 올릴 때의 경고**(주황 왼쪽 세로선, 알림 줄 아래): "이미 올린 정보 n개가 새 파일의 내용으로 통째로 바뀝니다. 새 파일에 없는 줄은 없어집니다." + 정보마다 "· 기본사항: 12.14 (월) 09:56 · 김서연 올림" + 체크 "새 파일이 전체 내용을 담고 있는 것을 확인했습니다". 체크해야 올리기 단추가 켜진다.
- 결과 줄: "**450**행 올림". 면접일이 지난 지원자를 그대로 둔 표시("면접일이 지난 9명은 그대로 둠")는 앞과 같다.
- ~~오른쪽 "지원자 파일" 카드의 각주~~(2026-12-14에 카드를 지웠다. 다시 올리면 바뀐다는 것은 올리기 팝업이 알린다): "같은 정보의 파일을 다시 올리면 그 정보 전체가 새 파일의 내용으로 바뀝니다(면접일이 지난 지원자는 그대로). 다른 정보는 그대로입니다."
- 견본 파일 넣기(목업 전용)는 정보마다 견본("2026_신입_기본사항.xlsx" …)을 넣는다. 가짜 서버는 견본 지원자 450명을 시즌의 유형으로 넣는다.


### 3) 올리기 팝업 (`ExcelUploadDialog.vue`, 두 탭 공통)

> 2026-12-03부터 면접 일정 탭은 이 팝업 대신 **일정 파일 올리기 팝업**(`ScheduleUploadDialog.vue`, 4)의 "면접 종류")을 쓴다. 아래에서 일정 파일에 관한 글은 지원자 파일에만 해당하는 부분을 빼고는 지난 모습이다.

파일 여러 개를 한 번에 고르고, 파일마다 **어느 정보의 파일인지**를 정해 올린다. 개발팀 `UploadDialog.vue` 의 모양(끌어다 놓는 자리 → 파일 목록 → 결과)을 따랐다. 팝업 폭 768px.

- **1단계 · 파일 고르기**
  - 끌어다 놓는 자리(점선 상자, 눌러서 고를 수도 있다. `.xlsx` · `.xls`, 여러 개): "엑셀 파일을 끌어다 놓거나 눌러서 고르세요"(파일이 있으면 "파일을 더 끌어다 놓거나 눌러서 더하세요"), 그 아래 한 줄(지원자: "파일 8개를 한 번에 고를 수 있습니다 · 파일 하나가 정보 하나 · 첫 행은 열 이름" / 일정: "파일 2개를 한 번에 고를 수 있습니다 · 지원자 일정 파일과 면접위원 파일 · 첫 행은 열 이름").
  - 파일 목록: 줄마다 파일 이름, **정보 고르기**(처음 값은 파일 이름으로 알아맞힌 것. 못 맞히면 빨간 테두리의 "어느 정보인지 고르기"), × 빼기. 이름과 크기가 같은 파일은 두 번 넣지 않는다.
  - 파일 이름으로 알아맞히기(띄어쓰기 · 대소문자 무시, 이름에 낱말이 들어 있으면): 기본사항 "기본", 학력사항 "학력", 입력과목 "과목", 어학및자격사항 "어학" · "자격", 수상경력 "수상", 대내외활동 "활동", 경력사항 "경력", 에세이 "에세이" / 지원자 일정 "지원자", 면접위원 "면접위원" · "평가위원" · "면접관" · "위원". 위에서부터 먼저 맞는 것으로 잡는다.
  - 빨간 안내(왼쪽 세로선): "엑셀 파일(.xlsx)만 올릴 수 있습니다. 뺀 파일: …", "어느 정보인지 알 수 없는 파일이 n개 있습니다. 파일 오른쪽에서 골라 주세요.", "한 정보에는 파일을 하나만 올립니다. 겹친 정보: …". 회색 한 줄 "이번에 올리지 않는 정보: …"(막지 않는다).
  - 안내 글: 탭마다 세 줄(아래) + "파일 이름으로 어느 정보인지 알아맞힙니다. 다르게 잡혔으면 파일 오른쪽에서 고칩니다."
    - 지원자: "모든 파일은 접수번호로 이어집니다. 기본사항에 있는 지원자가 목록에 나옵니다." / "여덟 개를 한 번에 올리지 않아도 됩니다. 빠진 정보는 나중에 그 파일만 올리면 됩니다." / "같은 정보의 파일을 다시 올리면 그 정보 전체가 새 파일의 내용으로 바뀝니다."
    - 일정: "두 파일은 평가위원조로 이어집니다. 평가위원조가 같은 지원자와 면접위원이 한 조가 됩니다." / "지원자 일정 파일의 접수번호로 지원자 목록의 지원자를 찾습니다." / "올릴 범위는 고르지 않습니다. 파일에 든 유형(공채 · 인턴 · 장학생)의 줄만 새 파일의 내용으로 바뀌고, 파일에 없는 유형의 줄은 그대로 둡니다. 화면에서 고친 내용도 새 파일의 내용으로 바뀝니다." / "일정 파일에는 유형 칸이 없어 지원자 목록에서 유형을 읽습니다. 지원자 일정은 접수번호로, 면접위원은 그 조에 든 지원자의 유형으로 정합니다. 그래서 지원자 파일(기본사항)을 먼저 올리고, 면접위원 파일은 지원자 일정 파일 다음에 올립니다(한 번에 넣으면 이 순서로 올립니다)."(2026-12-03)
    - 두 탭 모두 **"올릴 범위" 줄이 없다**(2026-12-03). 2026-12-14부터 다시 올릴 때의 경고 · 체크 글과 결과 줄("**450**행 올림")은 18절 2의 글이다(유형마다 바꾸던 "n행 바꿈 · 전체 n행"은 없앴다).
    - 맨 위 알림 줄(`lead`. 2026-12-14): 넘겨받은 글이 있으면 파일 고르기 단계의 맨 위에 파란 왼쪽 세로선 · (i) 아이콘으로 보인다. 지원자 파일은 시즌의 유형을 알린다(18절 2).
  - 아래 단추: 왼쪽 "견본 파일 넣기"(목업 전용. 가짜 서버로 돌 때만 나온다. 정보마다 "2026_신입_(정보 이름).xlsx"를 하나씩 넣는다), 오른쪽 "취소", **"n개 파일 올리기"**(파일이 하나 이상이고, 모든 파일의 정보가 정해졌고, 겹친 정보가 없을 때 켜짐. 파일이 없으면 "올리기").
- **2단계 · 올리는 중과 결과**
  - 정보의 순서대로(지원자는 기본사항부터) **파일 하나씩** 올린다. 한 파일이 실패해도 나머지는 계속 올린다.
  - 위 한 줄: 파란 "올리는 중입니다. 창을 닫지 마세요." → 초록 "모든 파일을 올렸습니다." 또는 "올리지 못한 파일이 n개 있습니다. 고친 뒤 그 파일만 다시 올리세요."
  - 파일마다 한 줄: 상태 아이콘, 정보 이름, 파일 이름, 오른쪽에 "기다리는 중" / "올리는 중…" / "n행 올림" / 빨간 "올리지 못함"(그 아래 서버가 준 이유). 지원자 파일을 다시 올렸고 면접일이 지난 지원자가 있으면 "450행 올림 · 면접일이 지난 45명은 그대로 둠"(이 절 10). 일정 파일(지원자 일정 · 면접위원)을 다시 올렸고 면접일이 지난 조가 있으면 "450행 올림 · 면접일이 지난 조 9개는 그대로 둠"(응답의 `keptGroups`. 2026-12-04).
  - 올리는 동안에는 닫히지 않는다(×, Esc, 바깥 누르기, 단추 모두).
  - 아래 단추: "다른 파일 올리기"(1단계로 돌아가고 고른 파일을 비운다), **"닫기"**.
- 하나라도 올라갔으면 닫을 때 뒤 화면이 다시 읽힌다.

### 4) 면접 일정 탭 (`ScheduleTab.vue`)

> **면접 종류(2026-12-03 사용자 결정 "1번으로 수정하자")**: 일정 파일을 **면접 종류마다 두 개(지원자 일정 · 면접위원), 모두 네 개** 올린다. 면접 종류는 **인성 면접(`PERSONALITY`) · 직무 면접(`JOB`) 둘로 고정**이다. 인성 면접과 직무 면접은 조를 따로 짜서, **같은 조 이름이라도 인성 A1과 직무 A1은 다른 조**다. 면접 종류는 **파일 안의 열이 아니라 파일을 넣은 칸이 정한다**. 아래 글의 "두 파일"은 고른 면접 종류의 두 파일이다.
>
> - **면접 종류 고르기**(머리 바로 아래 한 줄): **밑줄 탭** 셋(2026-12-03 디자인 점검으로 채운 단추 묶음에서 바꿈. 앞의 "면접 종류" 글자는 뺐다) **"전체 조 180개"**(2026-12-03 사용자 요청. 두 면접 종류의 조 수를 더한다) · "인성 면접 조 90개" · "직무 면접 조 90개"(조가 없으면 "일정 없음"), 조 수는 흐린 글자. 오른쪽 끝 흐린 글자 "인성 면접과 직무 면접은 조를 따로 짭니다. 같은 조 이름이라도 다른 조입니다."(전체를 고르면 " 전체에서는 조 이름 앞에 면접 종류를 붙입니다."가 이어진다). 탭 줄 아래에 가는 선. 처음에는 전체다. 고른 것은 주소의 `?kind=PERSONALITY` · `?kind=JOB` 에 남긴다(없으면 전체). 바꾸면 그 면접 종류의 일정을 다시 읽는다. 같은 날 · 같은 조 이름이 있으면 그대로 고르고, 없으면 처음 고르는 날을 다시 고른다. "조 없음"을 보고 있었으면 날짜 보기로 돌아간다.
> - 아래의 **숫자 줄 · 올린 파일 한 줄 · 날짜 띠 · 조 목록 · 고른 조 · 카드 · 현황판 · 달력 · 조가 없는 지원자 · 엑셀 내려받기**는 모두 고른 면접 종류의 것이다(전체면 두 면접 종류의 것). 조를 고치거나(지원자 · 면접위원 찾기도) 조가 없는 지원자를 넣는 것도 그 면접 종류 안에서다. 다른 면접 종류의 조에 든 지원자는 옮겨 오지 않는다.
> - **전체를 골랐을 때**(2026-12-03): 서버에 `interviewType=ALL` 로 읽는다. 조는 인성 → 직무 순서로 함께 오고, 화면은 조를 **면접 종류:평가위원조의 열쇠**(`PERSONALITY:B1`)로 가린다(인성 B1과 직무 B1이 같은 날 함께 있다).
>   - 조 이름 앞에 흐린 작은 글자로 "인성" · "직무"를 붙인다: 목록의 조 줄("인성 B1"), 고른 조의 머리("인성 면접 B1 조"), 카드 두 안("인성 B1 조"), 달력 오른쪽의 조 줄, 현황판의 "확인할 것". 마우스를 올린 글과 "목록에서 열기"의 글도 "인성 B1 조"다. 검색은 "인성 B1"으로도 찾는다.
>   - 날짜 띠 · 조 목록: 그날의 인성 조 다음에 직무 조가 온다. "확인 필요 n조" · "준비됨 n조"는 두 면접 종류를 합친 수다.
>   - 현황판: 줄을 면접 종류 + 조 번호로 나눈다("인성 1" … "인성 9", "직무 1" … "직무 9". 왼쪽 열 68px). 칸에는 지금처럼 조 이름(A1)만 적는다. 머리의 "지원자 n명"과 "오늘 지원자"는 접수번호로 한 번만 센다.
>   - 달력: 칸의 지원자 수 · 오른쪽 "지원자 n명" · 위쪽 숫자는 접수번호로 한 번만 센다(한 지원자가 인성 조와 직무 조에 함께 들어도 1명). "조 n"은 두 면접 종류를 합친 수다.
>   - 숫자 줄: 조는 합친 수, 지원자 · 면접위원은 접수번호 · 사번마다 한 번. 올린 파일 한 줄은 네 파일을 모두 적고, 파일 하나만 올린 면접 종류마다 "인성 면접 파일 1개를 아직 올리지 않았습니다".
>   - 조 고치기: 고른 조의 면접 종류(`group.interviewType`)로 고친다. 지원자 · 면접위원 찾기와 "조가 없는 지원자" 다섯 줄도 그 면접 종류의 것이다.
>   - 조가 없는 지원자: 아래 6-2. 엑셀 내려받기: 아래 8.
> - 올린 파일 한 줄: "인성 면접 지원자 일정 파일 12.06 (일) 04:48 · 김서연", "인성 면접 면접위원 파일 …"처럼(2026-12-05부터 줄 수 대신 올린 때 · 올린 사람) 면접 종류를 앞에 붙인다. "면접위원 권한 n명(인성 · 직무 합쳐) · 각자 마지막 면접일 + 3일까지"(n = 두 면접 종류를 합쳐 사번마다 한 번, `grantedInterviewers`). 고른 면접 종류에서 파일 하나만 올렸으면 "인성 면접 파일 1개를 아직 올리지 않았습니다".
> - "일정 파일 올리기" 단추는 네 칸 가운데 하나도 올리지 않았을 때 파란 주요 단추다.
> - 빈 화면(고른 면접 종류에 조가 없을 때): "등록된 인성 면접 일정이 없습니다 / 일정 파일 올리기에서 인성 면접 줄에 지원자 일정 파일과 면접위원 파일을 올려 주세요." + "일정 파일 올리기". 전체면 "등록된 면접 일정이 없습니다 / 일정 파일 올리기에서 인성 면접 · 직무 면접 줄에 …".
> - 카드 아래 각주 앞에 "인성 면접의 두 파일에서 평가위원조가 같은 줄을 한 조로 묶었습니다. 인성 면접과 직무 면접은 조가 따로입니다."
> - 엑셀 내려받기: 제목 "엑셀 내려받기 · 인성 면접", 받을 파일 "인성 면접 지원자 일정 파일" · "인성 면접 면접위원 파일", 파일 이름 `면접일정_인성_지원자_전체.xlsx` · `면접일정_직무_면접위원_20261203.xlsx` 처럼 면접 종류를 넣는다. 하루치 경고는 "다시 올리면 그 면접 종류의 일정이 그 파일로 바뀌어 다른 날의 일정이 없어집니다."
> - **일정 파일 올리기 팝업**(`ScheduleUploadDialog.vue`, 넓은 팝업, 제목 "일정 파일 올리기")
>   - 맨 위 점선 상자: "파일을 한꺼번에 끌어다 놓거나 눌러서 고르세요 / 최대 4개 · 파일 이름에 "인성" · "직무"와 "지원자" · "면접위원"이 있으면 칸을 알아서 맞춥니다". 여러 파일을 놓을 수 있고 `.xlsx` · `.xls` 만 받는다(다른 파일은 빼고 빨간 줄 "엑셀 파일(.xlsx · .xls)만 올릴 수 있습니다. 뺀 파일: …").
>   - **네 칸 판**: 열 머리 "지원자 일정"(사람 아이콘, 흐린 글자 "접수번호 · 평가위원조 · 평가조 · 면접일자") · "면접위원"(체크한 사람 아이콘, "평가위원조 · 사번 · 녹스아이디"), 줄 머리 배지 "인성 면접" · "직무 면접". 칸 하나에 파일 하나.
>     - 빈 칸: 점선 단추 "+ 파일 고르기 · 올리지 않음"(누르면 그 칸의 파일 하나를 고른다).
>     - 이미 올린 칸: 초록 체크, "올린 파일", "올림 · 12.03 (목) 12:20 · 김서연", 단추 "바꾸기". 새 파일을 고르면 "지금 올린 파일을 바꿉니다"(2026-12-05부터 파일 이름 · 줄 수를 내지 않는다).
>     - 새로 고른 칸: 파란 테두리 · 옅은 파랑 바탕, 파일 이름, "새로 올립니다"(이미 올린 칸이면 주황 "지금 파일(450행)을 바꿉니다"), × 빼기.
>   - **칸 맞추기**: 파일 이름에 면접 종류 낱말("인성" · "직무")과 파일 낱말("지원자" / "면접위원" · "평가위원" · "면접관" · "위원")이 둘 다 있으면 그 칸에 넣는다(빈칸은 무시). 맞추지 못했거나 그 칸이 이미 찼으면 아래에 빨간 세로선으로 "어느 칸인지 알 수 없는 파일이 n개 있습니다. 칸을 골라 주세요."와 줄마다 파일 이름 · "칸 고르기"(네 칸. 찬 칸은 "(이미 있음)"으로 꺼짐) · × 를 보여 준다. 칸을 고르면 그 칸으로 옮긴다.
>   - 파일이 4개를 넘으면 빨간 줄 "파일은 4개까지 올릴 수 있습니다. 칸마다 파일 하나입니다. 남는 파일을 빼 주세요."
>   - 이미 올린 칸을 바꾸면 주황 세로선의 체크 칸 "(인성 면접 지원자 일정) 파일을 새 파일로 바꿉니다. 그 칸의 일정 전체가 바뀌고(면접일이 지난 조는 그대로), 화면에서 고친 내용도 새 파일의 내용이 됩니다. 확인했습니다."
>   - 안내 세 줄: 넣은 줄이 면접 종류를 정한다 · 같은 조 이름이라도 다른 조 / 한 면접 종류의 두 파일은 평가위원조로 이어지고, 네 칸을 다 채우지 않아도 되며 면접 종류마다 지원자 일정 → 면접위원 순서로 올린다 / 다시 올리면 그 칸의 일정 전체가 새 파일의 내용으로 바뀌고 면접일이 지난 조는 그대로 둔다(2026-12-14. 그전에는 파일에 든 유형의 줄만 바꿨다).
>   - 아래 단추: (목업만) "견본 파일 넣기"(빈 칸마다 `2026_신입_인성_지원자 일정.xlsx` 처럼), "취소", **"n개 파일 올리기"**(고른 파일이 없거나, 칸을 못 정한 파일이 있거나, 바꾸는 칸이 있는데 확인을 안 했으면 꺼짐).
>   - 올리는 동안: "올리는 중입니다. 창을 닫지 마세요." 줄마다 "인성 면접 · 지원자 일정", 파일 이름, 상태(기다리는 중 / 돌아가는 아이콘 / "450행 올림" / 빨간 오류 글). 순서는 인성 면접 지원자 일정 → 인성 면접 면접위원 → 직무 면접 지원자 일정 → 직무 면접 면접위원(고른 것만). 끝나면 "모든 파일을 올렸습니다." 또는 "파일 n개를 올리지 못했습니다. 창을 닫고 그 칸만 다시 올려 주세요." + "닫기". 닫으면 일정을 다시 읽고 알림(아래 "올리고 팝업을 닫으면").

엑셀 파일 2개를 올리고, 두 파일을 **평가위원조**로 이어 **메일함 형태**로 보여 준다: 맨 위 날짜 띠에서 면접일을 고르고, 왼쪽 조 목록에서 조를 고르면, 오른쪽에 그 조의 면접위원과 지원자가 나온다. (2026-11-26 사용자 결정 "면접 일정은 전에 말했던 메일 형식으로", "우선 메일 형식 형태만")

올린 일정을 조 단위로 본다. **보기는 넷**이다(2026-11-27 사용자 결정으로 셋, 2026-12-03 사용자 지시로 **달력**을 현황판 옆에 더함): **목록**(메일함 형태. 여기서 조의 면접위원과 지원자를 바로 고친다) · **카드** · **현황판** · **달력**(셋은 보기만 한다). 머리의 "현재 · 이전 · 방 배치 · 이전 · 달력" 고르기(비교용)는 2026-12-03에 지웠다. 조가 없는 지원자는 따로 보인다. 전체 또는 하루를 엑셀로 내려받는다. `idea` 브랜치 배치판 A안에 있던 끌어다 놓기, "다른 날로", "조 고르기", "다음 문제로", 배정 안 됨 묶음, 리스트 · 달력 · 관제 보기 바꾸기는 넣지 않았다. 고치기는 단추로 한다.

- 받는 파일(2026-11-25 사용자 설명. 칸 이름은 고객 파일 그대로)

| 파일 | 칸 |
|---|---|
| 지원자 일정 | 번호, 이름, 접수번호, 부문, 직군, 전공계열(**저장하지 않는다**. 화면 · 내려받는 엑셀은 지원자 기본사항과 접수번호로 이어 읽고, 기본사항에 없는 지원자는 비어 보인다. 2026-12-05 사용자 결정), 평가위원조, 평가조, 면접일자, 시간(오전/오후. **조가 아니라 지원자마다의 값이다** — 한 조 안에 오전인 지원자와 오후인 지원자가 함께 있다. 저장하고 엑셀로 돌려주기만 하고 **화면에는 내지 않는다**. 2026-11-27 사용자 결정) |
| 면접위원 | 번호, 평가위원조, 평가위원번호, 평가위원아이디, 구분, 사번, 이름, 생년월일, 회사명, 부서명, 직급명, 최종로그아웃, 마감여부, 녹스아이디. **저장하는 것은 평가위원조 · 사번 · 녹스아이디뿐이다**(2026-12-05 사용자 결정). 이름 · 부서는 사내 유저 표에서 읽는다(목업은 파일의 값을 그 대신으로 둔다). 평가위원번호 · 평가위원아이디 · 구분 · 생년월일 · 회사명 · 직급명 · 최종로그아웃 · 마감여부는 저장하지 않고 내려받는 엑셀에도 넣지 않는다. 조 안의 면접위원은 **사번 순**이다(평가위원번호를 저장하지 않으므로) |

  - 평가조 = 그 평가위원조 안에서 지원자의 순번(면접 순서)이다. 화면에는 "순번"으로 보여 준다.
  - 평가위원조의 글자는 면접일마다 다르다(첫날 A1~A20, 다음 날 B1~B20 …). 면접위원 파일에는 날짜가 없고, 조의 면접일은 그 조 지원자의 면접일자에서 온다.
- 오른쪽 위 **"엑셀 내려받기"**(일정이 없으면 꺼짐)와 **"일정 파일 올리기"**(올린 파일이 없으면 파란 주요 단추).
- **숫자 줄**(조가 있을 때만, `StatStrip.vue`): "면접일 n일", "조 n개", "지원자 n명", "면접위원 n명"(사번으로 겹치지 않게 센다), "확인 필요 n개 조"(준비됨이 아닌 조의 수. 면접일이 지난 조는 세지 않는다 — 현황판의 "확인할 것"과 같은 기준. 1 이상이면 빨강), **"조가 없는 지원자 n명"**(1명 이상이면 주황).
- 그 아래 **카드 하나**에 위에서부터 아래 다섯이 들어간다.
  1. **올린 파일 한 줄**: "지원자 일정 파일 11.26 (목) 16:37 · 김서연", "면접위원 파일 …"(올린 때 · 올린 사람. 2026-12-05부터 줄 수 · 파일 이름 · 화면에서 고친 횟수를 내지 않는다). 올리지 않은 파일은 흐린 글자 "올리지 않음". 면접위원이 있으면 **"면접위원 권한 n명 · 각자 마지막 면접일 + 3일까지"**(마우스를 올리면 "면접위원 파일에 든 사람은 저절로 면접위원으로 추가되고 권한을 받습니다. 만료일은 각자 마지막 면접일 + 3일이고, 그다음 날 0시에 회수됩니다". n = 일정에 든 면접위원 수 `summary.interviewers`. 21절 2). 해당할 때 주황 안내가 같은 줄에 붙는다: "파일 1개를 아직 올리지 않았습니다", "지원자 목록에 없는 접수번호 n명".
  2. **날짜 띠**: 면접일마다 단추 하나. "11.27 (금) · A조" + 그날 확인할 조가 있으면 주황 배지 "확인 n", 없으면 초록 점. 고른 날은 파란 테두리 · 파란 글자. 면접일을 모르는 조(지원자가 없는 조)는 맨 뒤 "면접일 없음" 단추로 묶는다. 단추가 많으면 다음 줄로 넘어간다.
     - "A조"의 글자는 그날 평가위원조 이름에서 끝의 숫자를 뗀 것이다. 한 날에 글자가 둘 이상이면 "A · B조".
     - 날을 누르면 그날에서 먼저 볼 조가 골라진다: 확인할 조가 있으면 그 첫 조, 없으면 첫 조. 검색어는 지워진다.
  3. **왼쪽 조 목록**(폭 290px)
     - 검색 칸("조, 지원자, 면접위원"): 고른 날의 조 가운데 조 이름 · 지원자 이름 · 접수번호 · 면접위원 이름에 맞는 조만 남긴다. 화면에서 거른다. 검색해도 오른쪽에 고른 조는 그대로다.
     - 묶음 둘: "확인 필요 n조"(먼저), "준비됨 n조". 해당하는 조가 없는 묶음은 나오지 않는다. 묶음 안의 순서는 평가위원조(A2 다음에 A10이 오도록 숫자로 견줌).
     - 조 한 줄: 색 점(준비됨 초록, 지원자 없음 · 목록에 없는 지원자 주황, 면접위원 없음 빨강) + 조 이름(굵게) + 흐린 글자 "지원자 5 · 면접위원 3"(오전 · 오후는 보여 주지 않는다). 고른 조는 회색 바탕.
     - 맞는 조가 없으면 "찾는 조가 없습니다."
  4. **오른쪽 고른 조**(면접위원이 위, 지원자가 아래. 2026-11-26 사용자 결정)
     - 머리: "A1 조"(굵게) + 확인 배지(아래 표) + "11.27 (금)".
     - **면접위원 n명**: 한 사람에 한 줄 — 이름 첫 글자(동그라미) + 이름(굵게) + 사번(흐리게), 아래 줄 "부서명 · Knox 녹스아이디"(직급은 보여 주지 않는다). **위원장 · 위원 구분은 보여 주지 않는다**(2026-11-27 사용자 결정 "위원장 위원 구분은 없다". 파일의 구분 칸은 읽어 두기만 한다). 면접위원이 없는 조면 "이 조에 면접위원이 없습니다."(고칠 수 있는 조는 6.의 칸에 "이 조에 면접위원이 없습니다. 아래에서 찾아 넣어 주세요.")
     - **지원자 n명**(순번대로): 한 사람에 한 줄 — 순번(동그라미) + 이름(굵게) + 접수번호(흐리게), 아래 줄 "직군 · 전공계열 · 부문". 접수번호가 지원자 목록(기본사항)에 없으면 줄 끝에 주황 배지 "지원자 목록에 없음". 지원자가 없는 조면 "이 조에 지원자가 없습니다."(고칠 수 있는 조는 6.의 칸에 "이 조에 지원자가 없습니다. 아래에서 찾아 넣어 주세요.")
  5. **각주**: "두 파일에서 평가위원조가 같은 줄을 한 조로 묶었습니다. 평가위원조의 글자는 면접일마다 다릅니다(첫날 A, 다음 날 B …). ‘목록’ 보기에서 조를 고르면 면접위원과 지원자를 바로 고칠 수 있고, 누를 때마다 저장됩니다. 면접 당일의 조도 고칠 수 있고, 면접일이 지난 조는 고칠 수 없습니다. ‘카드’와 ‘현황판’은 보기만 합니다. 일정 파일을 다시 올리면 화면에서 고친 내용이 새 파일의 내용으로 바뀌니, 먼저 엑셀로 내려받아 두세요."
  6. **조를 바로 고치기**(목록 보기의 오른쪽 칸. 2026-11-27 사용자 결정. `GroupEditor.vue`)
     - **"고치기"로 들어가는 단계가 없다.** 고칠 수 있는 조를 고르면 오른쪽 칸에 빼기 · 순번 · 넣기 단추가 바로 보이고, **누를 때마다 바로 저장한다**(저장 · 취소 · 한 번 더 묻기가 없다). 머리 오른쪽에 흐린 글 "누르면 바로 저장됩니다". 저장하는 동안 그 칸이 살짝 흐려지고 단추가 꺼진다.
     - **고칠 수 있는 조**: 면접일이 오늘이거나 앞날인 조, 면접일이 없는 조. **면접일이 지난 조는 고칠 수 없다**(날짜만 본다. 오늘의 조는 그날 내내 고칠 수 있다). 지난 조는 보기만 나오고(단추와 넣기 칸이 없다) 머리 오른쪽에 자물쇠 + "면접일이 지나 고칠 수 없습니다", 날짜 띠의 그 날 단추 앞에도 자물쇠가 붙는다. 서버도 막는다(409 `SCHEDULE_LOCKED` "면접일이 지난 조는 고칠 수 없습니다.").
     - **면접위원**: 줄마다 "빼기". 위원장 · 위원 구분은 없다(2026-11-27 사용자 결정). 한 면접위원이 여러 조에 들어가도 되므로 같은 날 다른 조에 들었다는 표시는 없다(2026-12-03 현업 요청: 한 면접위원이 여러 조에 들어가도 된다).
       - "면접위원 넣기": 이름이나 사번을 치면(0.25초 뒤) 아래에 8명까지 나온다 — 이름 · 사번 · 부서, "넣기". 이미 이 조에 있으면 "이 조에 있음". 다른 조에 들어 있는 사람도 아무 표시 없이 넣을 수 있다(2026-12-03 현업 요청). 없으면 "찾는 사람이 없습니다. 이름이나 사번을 다시 확인해 주세요." 도움말 "일정 파일에 있는 면접위원과 인사 정보에서 찾습니다. 넣으면 바로 저장되고 맨 아래에 들어갑니다."
     - **지원자**(순번대로): 줄마다 순번 올리기 · 내리기(화살표. 맨 위 · 맨 아래에서는 꺼짐)와 "빼기".
       - "지원자 넣기": 이름이나 접수번호를 치면 8명까지 — 이름 · 접수번호 · 직군, 아래에 지금 있는 곳("지금 C1 조 1번 · 넣으면 그 조에서 빠집니다" / "들어 있는 조가 없습니다" / "지금 이 조 n번"). 단추는 다른 조에 있으면 **"옮겨 오기"**, 조가 없으면 "넣기". **면접일이 지난 조에 있는 지원자**는 주황 글 "면접일이 지난 A1 조에 있어 옮길 수 없습니다"이고 단추가 꺼진다.
       - 찾는 말이 비어 있고 **조가 없는 지원자**가 있으면 그 칸 아래에 주황 "조가 없는 지원자 n명"과 5명까지의 줄(이름 · 접수번호 · 직군 · "넣기")이 바로 보인다. 5명이 넘으면 "그 밖의 n명은 날짜 띠의 ‘조 없음’에서 볼 수 있습니다."
       - 도움말 "넣으면 바로 저장되고 맨 아래 순번에 들어갑니다. 화살표로 순번을 바꿉니다. 뺀 지원자는 조가 없는 지원자가 됩니다."
     - **알림**(누를 때마다): "B1 조에서 정지우 면접위원을 뺐습니다." / "B1 조에 한지민 면접위원을 넣었습니다." / "조선호 지원자의 순번을 1번으로 바꿨습니다." / "B1 조에서 임하린 지원자를 뺐습니다. 조가 없는 지원자가 됩니다." / "B1 조에 임하린 지원자를 넣었습니다." / "한하은 지원자를 C1 조에서 B1 조로 옮겼습니다."
     - 저장은 조 하나를 통째로 보낸다(면접위원의 사번들, 지원자의 접수번호를 순번대로). 다른 조에서 옮겨 온 지원자는 그 조에서 빠지고 그 조의 순번이 1부터 다시 매겨진다.
     - 고친 내용은 올린 두 파일의 줄에 들어간다(내려받으면 고친 내용이 나온다). 화면에서 고친 횟수는 남기지 않는다(2026-12-05). **동시에 고치기**: 조마다 수정일(`updatedAt`)이 있고, 고칠 때 화면이 읽은 그 조의 수정일을 보낸다. 다른 조에서 지원자를 데려오면 그 조의 수정일도 보낸다(`sourceUpdatedAt`). 하나라도 지금과 다르면 409 `SCHEDULE_CHANGED` "다른 사람이 먼저 고쳤습니다. 다시 읽어 주세요."를 띄우고 다시 읽는다. 저장하면 이 조와 데려온 조의 수정일이 함께 바뀐다(DB new-grad-schedule-db.md 2.2 · 2.3). **일정 파일을 다시 올리면 새 파일의 내용으로 바뀐다**(올리기 팝업의 안내에도 적혀 있다).
     - 면접위원의 신입 화면(22절 2 · 3)은 고친 뒤의 조를 보여 준다(넣은 면접위원에게 그 조가 보이고, 뺀 면접위원에게는 보이지 않는다).
  6-1. **보기 바꾸기**(2026-11-27 사용자 결정): 파일 줄의 오른쪽 아래 끝에 **밑줄 탭** "목록 / 카드 / 현황판 / 달력"(아이콘 + 글자. 2026-12-03 디자인 점검으로 채운 단추 묶음에서 바꿈. 고른 것은 밑줄). 고른 보기는 주소의 `?view=` 에 남는다(`cards` · `board`. 목록이면 없다).
     - **카드**(`ScheduleCards.vue`. 보기만): 날짜 띠는 그대로 있고, 고른 날의 조가 카드로 한 줄에 세 장씩 나온다. 카드: 머리(조 이름, 확인 배지, 지난 조면 자물쇠, 오른쪽 "목록에서 열기 →"), 면접위원 n명(이름을 쉼표로 잇는다. 마우스를 올리면 사번 · 부서), 지원자 n명(순번 · 이름 · 직군). 확인이 필요한 카드는 테두리가 주황(면접위원 없음은 빨강). 빼기 · 넣기 단추가 없다. "목록에서 열기"를 누르면 목록 보기에서 그 조가 열린다.
     - **현황판**(`ScheduleBoard.vue`. 보기만): 날짜 띠 없이 면접 기간 전체를 본다.
       - 숫자 줄: 오늘의 조 n개 · 오늘 지원자 n명 · 남은 면접일 n일(오늘 포함) · 확인할 것 n건(있으면 빨강, 없으면 초록).
       - 표: 가로는 면접일(머리에 날짜와 "B조 · 지원자 43명". 오늘의 열은 옅은 파랑 + 배지 "오늘", 지난 날은 흐리게 + 자물쇠), 세로는 조 번호(1 ~ 9). 칸: 색 점 + 조 이름 + "지원자 5 · 위원 3". 확인이 필요한 칸은 옅은 주황, 면접위원이 없는 칸은 옅은 빨강. 마우스를 올리면 면접위원 이름들. **칸을 누르면 목록 보기에서 그 조가 열린다.**
       - 표 아래 풀이 한 줄(점 색의 뜻, 자물쇠, "칸을 누르면 목록 보기에서 그 조가 열립니다. 이 보기에서는 고치지 않습니다.").
       - 아래 두 칸: **"확인할 것 n건"**(지나지 않은 날의 조 가운데 준비되지 않은 것을 날짜 순으로 — 날짜, 조, 까닭("면접위원 없음", "지원자 없음", "목록에 없는 지원자 n명"), "열기". 누르면 목록 보기에서 그 조. 없으면 "앞으로 남은 면접일에 확인할 것이 없습니다."), **"조가 없는 지원자 n명"**(6명까지 이름 · 접수번호 · "직군 · 부문", 넘으면 "그 밖의 n명". 오른쪽 "모두 보기" → 목록 보기의 "조 없음". 없으면 "모든 지원자가 조에 들어 있습니다.").
     - **달력**(`ScheduleCalendar.vue`. 보기만. 2026-12-03 사용자 지시. 주소 `?view=calendar`): 날짜 띠 없이 월 달력으로 본다(현황판처럼 날짜 띠 자리를 달력이 쓴다). 고른 면접 종류의 조만 센다.
       - 위쪽 작은 숫자 줄: "오늘 지원자 n명" · "이번 주 지원자 n명"(일 ~ 토) · "(달)월 면접일 n일" · "(달)월 지원자 n명"(보고 있는 달).
       - 왼쪽 달력: 머리 "<"(이전 달) · 달력 아이콘 + "2026년 12월" · ">"(다음 달) · "오늘"(오늘이 든 달로 가서 오늘을 고른다). 요일 줄(일요일 빨강), 6주 42칸(앞뒤 달의 날은 흐리게).
         - 칸: 왼쪽 위 날짜(오늘은 파란 동그라미, 지난 날은 흐린 글자), 오른쪽 위 **그날의 지원자 수**("45명". 지난 날은 회색, 앞날은 진한 파랑), 아래 "조 9"와 확인할 조가 있으면 주황 "확인 n"(지난 날은 세지 않는다). 면접이 있는 칸은 지원자가 많을수록 진한 파랑(세 단계, 그달에서 가장 많은 날의 2/3 · 1/3 기준). 고른 칸은 파란 테두리. 마우스를 올리면 "지원자 45명 · 조 9개 · 확인할 조 n개".
         - 아래 풀이 한 줄: 고른 날 표시, 진하기의 뜻, "큰 숫자는 지원자 수, 아래는 조 수입니다", "날짜를 누르면 오른쪽에 그날의 조가 나옵니다."
       - 오른쪽(360px) 고른 날: 머리 "12월 4일 (금)"(오늘이면 파란 "오늘", 지난 날이면 자물쇠), 아래 "조 9개 · 지원자 45명"(확인할 조가 있으면 주황 "확인할 조 n개"). 조마다 한 줄: 조 이름(굵게) · 면접위원 이름들(없으면 흐린 "면접위원이 아직 없습니다") · 확인 까닭(지나지 않은 날만. 주황 / 빨강 글과 왼쪽 세로선) · "5명" · 펼침 화살표. 누르면 지원자가 순번대로(순번 · 이름 · 직군) 펼쳐지고 아래 **"목록에서 열기 →"**(목록 보기에서 그 날 · 그 조를 연다). 다른 날을 고르면 접힌다. 면접이 없는 날은 "이날은 면접이 없습니다. 달력에서 색이 있는 날을 눌러 보세요." 목록 아래 "조를 누르면 그 조의 지원자가 순번대로 나옵니다. 이 보기에서는 고치지 않습니다."
       - 조가 없는 지원자가 있으면 오른쪽 아래 주황 세로선 상자 "조가 없는 지원자 n명 · 지원자 목록에는 있는데 어느 조에도 없습니다" + "모두 보기"(목록 보기의 "조 없음"으로).
       - 처음 고르는 날: 목록 보기에서 보던 날, 없으면 오늘이나 가장 가까운 앞날, 없으면 마지막 면접일. 그 날이 든 달을 연다. 면접 종류를 바꿔 그 날의 일정이 없어지면 다시 고른다.
  6-2. **조가 없는 지원자**(2026-11-27 사용자 결정: 따로 표시한다): 지원자 목록(기본사항)에는 있는데 어느 조에도 들어 있지 않은 지원자다. **면접 종류 "전체"에서는 면접 종류마다 따진다**(2026-12-03): 조가 하나라도 있는 면접 종류 가운데 그 지원자가 조에 없는 면접 종류가 있으면 조가 없는 지원자다(서버가 `missingKinds` 로 준다). 표에 **"조가 없는 면접"** 열(150px, 주황 굵은 글 "직무 면접" 또는 "인성 면접 · 직무 면접")을 더하고, 머리 설명은 "면접 종류마다 봅니다. 지원자 목록에는 있는데 인성 면접이나 직무 면접의 조에 들어 있지 않습니다. 줄 끝에서 그 면접 종류의 조를 고르면 맨 아래 순번에 들어갑니다." "넣을 조"에는 그 면접 종류의 조만("직무 B2 조 · 지원자 5명") 나온다. 넣으면 "오시우 지원자를 직무 면접 B2 조에 넣었습니다(6번)." 두 면접 종류 모두 조가 없던 사람은 하나를 넣어도 남는다.
     - 보이는 곳: 맨 위 숫자 줄 "조가 없는 지원자 n명", 날짜 띠 끝의 단추 **"조 없음 n명"**(있을 때만. 주황), 조의 "지원자 넣기" 칸 아래, 현황판의 아래 칸.
     - "조 없음"을 누르면(목록 · 카드 보기) 조 대신 표가 나온다: 머리 "조가 없는 지원자 n명 · 지원자 목록에는 있는데 어느 조에도 들어 있지 않습니다. 줄 끝에서 조를 고르면 그 조의 맨 아래 순번에 들어갑니다.", 열은 지원자(이름 · 접수번호) / 지원 직군 / 전공계열 · 부문 / **넣을 조**("조 고르기". 면접일이 지나지 않은 조를 면접일별로 묶어 "B1 조 · 지원자 5명"처럼 보여 준다).
     - 조를 고르면 바로 그 조의 맨 아래 순번에 넣고 알림 "임하린 지원자를 인성 면접 D4 조에 넣었습니다(6번)."(넣을 조와 "조가 없는 지원자"는 고른 면접 종류의 것이다. 2026-12-03) 그 줄은 표에서 사라진다. 모두 넣으면 "조 없음" 단추가 없어지고 날짜 보기로 돌아간다.
  7. **처음 고르는 날**: 지난 날이 아닌 첫 면접일(오늘이나 가장 가까운 앞날). 모두 지났으면 마지막 날.
  8. **엑셀 내려받기**(2026-11-27 사용자 결정. `ScheduleExportDialog.vue`. 제목 "엑셀 내려받기")
     - **범위**: "전체"(오른쪽에 "면접일 10일 · 조 90개") / "하루만" + 면접일 고르기("11.30 (월) · 조 9개". 처음 값은 지금 보고 있는 면접일). 날을 고르면 "하루만"이 켜진다.
     - 제목은 "엑셀 내려받기 · 인성 면접"처럼 고른 면접 종류를 붙인다. **면접 종류 "전체"면 제목 "엑셀 내려받기 · 인성 · 직무", 받을 파일은 넷**(인성 면접 지원자 일정 · 인성 면접 면접위원 · 직무 면접 지원자 일정 · 직무 면접 면접위원. 2026-12-03)이고 범위의 조 수 · 날마다의 조 수도 두 면접 종류를 합친 수다. 파일은 면접 종류:파일 종류로 가리고, 서버에 `interviewType=ALL` 로 읽는다.
     - **받을 파일**: "지원자 일정 파일", "면접위원 파일"(둘 다 켜져 있다. 올린 적이 없는 파일은 꺼져 있고 "올린 적이 없어 받을 내용이 없습니다"). 도움말 "올리는 양식과 같은 열로 받습니다. 화면에서 고친 내용이 들어 있습니다. 고쳐서 다시 올릴 수 있습니다."
     - 단추 "취소" / **"내려받기"**(파일을 하나도 고르지 않으면 꺼짐. 만드는 동안 "만드는 중…"). 누르면 고른 파일이 하나씩 내려받아지고 알림 "엑셀 파일 2개를 내려받았습니다: 면접일정_지원자_전체.xlsx, 면접일정_면접위원_전체.xlsx".
     - **양식은 올리는 양식과 같다**: 시트 하나, 첫 행이 열 이름. 지원자 일정 파일은 "번호, 이름, 접수번호, 부문, 직군, 전공계열, 평가위원조, 평가조, 면접일자, 시간", 면접위원 파일은 "번호, 평가위원조, 사번, 이름, 부서명, 녹스아이디"(2026-12-05: 저장하지 않는 칸은 넣지 않는다. 조마다 사번 순). 지원자 일정 파일의 부문 · 직군 · 전공계열은 지원자 기본사항에서 채운다(없으면 빈칸). 번호는 받는 파일 안에서 1부터 다시 매긴다. 고객 양식과 열이 달라 받은 파일을 그대로 다시 올리면 면접위원 파일의 칸이 모자란다(12절).
     - 파일 이름: "면접일정_지원자_전체.xlsx" · "면접일정_면접위원_전체.xlsx", 하루만이면 "면접일정_지원자_20261130.xlsx"처럼 끝에 날짜. 하루만 받으면 그날 조의 줄만 들어 있다(면접위원 파일은 그날 조의 면접위원).
- **확인** 배지(위에서부터 먼저 맞는 것 하나). 조 목록의 점, 날짜 띠의 "확인 n", 숫자 줄의 "확인 필요"가 모두 이 표를 쓴다.

| 배지 | 조건 | 색 |
|---|---|---|
| 지원자 없음 | 면접위원 파일에만 있는 조 | 주황 |
| 면접위원 없음 | 지원자 일정 파일에만 있는 조 | 빨강 |
| 목록에 없는 지원자 n명 | 그 조 지원자 가운데 접수번호가 지원자 목록(기본사항)에 없는 사람이 n명 | 주황 |
| 준비됨 | 위에 해당하지 않음 | 초록 |

- "겹친 면접위원 n명" 배지는 없앴다(2026-12-03 현업 요청: 한 면접위원이 여러 조에 들어가도 된다). 현황판 아래의 풀이도 "확인 필요(지원자 없음, 목록에 없는 지원자)"다.

- 빈 화면: 올린 것이 없으면 카드에 올린 파일 한 줄("올리지 않음" 둘)과 "등록된 면접 일정이 없습니다 / 일정 파일 올리기를 눌러 지원자 일정 파일과 면접위원 파일을 올려 주세요."와 단추만 나온다. 숫자 줄 · 날짜 띠 · 조 목록은 나오지 않는다.
- 올리고 팝업을 닫으면 알림 "일정 파일을 올렸습니다. 목록을 새로 읽었습니다."(올리지 못한 파일이 있으면 "일정 파일 n개를 올렸고 n개는 올리지 못했습니다. 팝업에서 다시 올릴 수 있습니다. 목록을 새로 읽었습니다.") 다시 읽은 뒤에도 고른 날과 조가 그대로 있으면 그대로 두고, 없어졌으면 첫날 · 먼저 볼 조를 다시 고른다.
- 고른 날과 조는 주소에 남기지 않는다(새로 열면 첫날 · 먼저 볼 조).
- 좁은 화면(1024px 미만): 조 목록이 위, 고른 조가 아래로 쌓인다.
- 두 탭은 올리는 순서를 막지 않는다. 지원자 파일보다 일정 파일을 먼저 올리면 모든 조가 "목록에 없는 지원자 n명"이 되고, 기본사항을 올리면 풀린다.

### 5) 데이터

```text
applicantFile:  { table(테이블 키), name(정보 이름), upload: { fileName, rows(행 수), uploadedAt, uploadedBy } | null }
applicant(목록의 한 줄): { applicantNo, name, applicantType, applyDivision, jobGroup, jobCategory, majorField, finalEducation,
                           counts: { education, course, certificate, award, activity, career, essay } }
scheduleFile:   { interviewType: "PERSONALITY" | "JOB", interviewTypeName("인성 면접" | "직무 면접"), kind: "APPLICANT" | "INTERVIEWER", name, upload: 위와 같음 | null }   // 4개(면접 종류 × 파일)
scheduleGroup:  { interviewType, interviewTypeName, groupCode(평가위원조. 면접 종류 + 조 코드로 가린다), date(면접일 YYYY-MM-DD | null),   // 시간(오전 · 오후)은 지원자마다의 값이라 조에 붙이지 않고, 응답에도 내지 않는다
                  applicants:   [ { order(순번 = 평가조), applicantNo, name, applyDivision, jobCategory, majorField(이 셋은 기본사항에서 읽는다. 없으면 빈 글), known(지원자 목록에 있는가) } ],
                  interviewers: [ { employeeNo(사번), name, department, knoxId } ] }   // 사번 순. memberNo · company 는 2026-12-05에 뺐다(저장하지 않는다)
```

- 저장소의 칸 이름은 DB 구조(16절)대로 `applicant_no` 처럼 쓰고, API가 주고받는 값은 `applicantNo` 처럼 쓴다(개발팀 API의 방식).
- 면접위원 파일은 평가위원조 · 사번 · 녹스아이디만 저장한다. 나머지 칸은 올릴 때 읽지 않는다(2026-12-05. 그 전에는 생년월일 · 최종로그아웃 · 마감여부 · 평가위원아이디를 저장만 했다).

### 6) API (모의, 모두 명세에 없는 제안)

**2026-12-03부터 아래 경로는 모두 채용 시즌 아래에 붙는다**(이 절 11): 화면은 `/new-grad/seasons/{시즌 번호}/applicants` 처럼 부른다. 아래 표는 시즌 부분을 빼고 적는다. 마감한 시즌에는 GET만 된다(409 `SEASON_CLOSED`). 지운 시즌은 404 `SEASON_NOT_FOUND`.

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/new-grad/applicant-files` | 지원자 파일 8개의 올린 상태 `{ items, applicantCount, orphanRows }`. `orphanRows` = 기본사항에 없는 접수번호의 줄 수(일곱 테이블을 합쳐서) |
| POST | `/new-grad/applicant-files` | 파일 하나 올리기(multipart: `table`, `file`. **`applicantType` 은 보내지 않는다**. 2026-12-03). 서버가 그 정보 전체를 새 파일의 내용으로 바꾸고, 기본사항이면 줄마다 유형 칸에 시즌의 유형을 적는다(2026-12-14). 다만 면접일이 지난 지원자의 줄은 앞의 것을 그대로 둔다(이 절 10). `{ table, name, fileName, rows, uploadedAt, uploadedBy, kept(그대로 둔 지원자 수) }`. `applicantTypes` · `keptOtherRows` 와 400 `APPLICANT_TYPE_INVALID` · `APPLICANT_TYPE_REQUIRED` 는 2026-12-14에 없앴다 |
| GET | `/new-grad/applicants?q=&applicantType=&applyDivision=&page=&size=` | 지원자 목록(쪽 단위. 한 쪽 200명까지. 화면은 2026-12-14부터 `applicantType` 을 보내지 않는다. 시즌에 유형이 하나뿐이다). `{ items, page, size, total, applyDivisions[] }`. `applyDivision`(2026-12-03): 지원부문이 그 값과 같은 지원자만. `applyDivisions`(2026-12-03): 지원부문 셀렉트 박스에 넣을 값. 거르기 전의 지원자 전체에서 모아 가나다순으로 준다(빈 값은 뺀다) |
| ~~GET · POST~~ | ~~`/new-grad/new-recruitment`~~ | 신규 채용(2026-12-03). 같은 날 채용 시즌으로 바뀌어 가짜 서버 · `api/index.js` 에서 주석 처리했다(이 절 2) |
| GET | `/new-grad/schedule-files` | 일정 파일 4개(면접 종류 × 파일)의 올린 상태 `{ items[scheduleFile] }`. 인성 지원자 일정 → 인성 면접위원 → 직무 지원자 일정 → 직무 면접위원 순 |
| POST | `/new-grad/schedule-files` | 파일 하나 올리기(multipart: `interviewType`(`PERSONALITY` · `JOB`. 파일을 넣은 칸의 면접 종류. 2026-12-03), `kind`, `file`. 그 면접 종류의 줄만 바꾸고 다른 면접 종류는 건드리지 않는다. 면접 종류가 없거나 모르는 값이면 400 `INTERVIEW_TYPE_INVALID`("면접 종류(인성 면접 · 직무 면접)를 골라 주세요."). 답에 `interviewType` · `interviewTypeName` 이 붙는다. **`applicantType` 은 보내지 않는다**. 2026-12-03). 서버가 그 칸의 줄 전체를 새 파일의 내용으로 바꾼다(2026-12-14. 그전에는 파일에 든 지원자의 유형의 줄만 바꿨고, 답의 `applicantTypes[]` · `keptOtherRows` 도 그때 없앴다). 답에 `keptGroups`(면접일이 지나 그대로 둔 조 수. 이 절 10. 2026-12-04). "고른 유형과 다른 지원자"의 거절(`APPLICANT_TYPE_MISMATCH`)은 없앴다 |
| GET | `/new-grad/schedule?interviewType=` | 고른 면접 종류(없으면 `PERSONALITY`. **`ALL` 이면 두 면접 종류를 인성 → 직무 순서로 함께**, 2026-12-03)의 평가위원조 목록과 요약 `{ interviewType, kinds[{ interviewType, name, groups(조 수) }](면접 종류 고르기의 숫자), grantedInterviewers(두 면접 종류를 합쳐 권한을 받은 면접위원 수), items[조마다 interviewType · interviewTypeName · groupCode …], unassigned[조가 없는 지원자: { applicantNo, name, applyDivision, jobCategory, majorField, missingKinds[{ interviewType, name }](그 사람이 조가 없는 면접 종류. ALL 이면 조가 있는 면접 종류마다 따진다) }], summary: { days, groups, applicants(접수번호마다 한 번), interviewers, unknownApplicants(접수번호마다 한 번), unknownApplicants, unassignedApplicants(지원자 목록에는 있는데 조가 없는 지원자 수), lockedGroups } }`. 조마다 `locked`(면접일이 지나 고칠 수 없는가)가 붙는다. 조마다 `updatedAt` · `updatedBy`(조의 수정일 · 고친 사람. 화면에서 고친 때와 그 면접 종류의 파일을 올린 때 가운데 늦은 쪽)가 붙는다. 2026-12-05에 `version` 을 뺐다. `schedule-files` · `applicant-files` 의 파일마다 `upload: { uploadedAt, uploadedBy }` 만 준다(파일 이름 · 줄 수는 올린 그때의 답에만) |
| GET | `/new-grad/schedule/members?q=&interviewType=&groupCode=` | 조에 넣을 면접위원 찾기(이름 · 사번, 8명까지). 찾는 곳은 올린 면접위원 파일 + 인사 정보(목업은 인사 정보 견본 네 명과 처음부터 있는 면접위원 일곱 명). 관리자 · 경력 일정에만 있는 사람은 나오지 않는다(2026-11-27. "권한이 회수된 사람"은 2026-12-04 DB 대조 점검로 뺐다: 권한 줄을 지우므로 회수된 사람은 인사 정보의 다른 사람과 같고, 조에 넣으면 권한을 새로 받는다). `{ items[{ employeeNo, name, department, company, knoxId }] }`. `sameDay`(같은 날 다른 조)는 없앴다(2026-12-03 현업 요청) |
| GET | `/new-grad/schedule/applicants?q=&interviewType=&groupCode=` | 조에 넣을 지원자 찾기(이름 · 접수번호, 8명까지). 지금 조 · 순번은 그 면접 종류의 것이다. `{ items[{ applicantNo, name, applyDivision, jobCategory, majorField, groupCode(지금 조. 없으면 null), order, locked(그 조의 면접일이 지났는가) }] }` |
| PUT | `/new-grad/schedule/groups/:interviewType/:groupCode` | 조 고치기(조는 면접 종류 + 조 코드로 가린다. 2026-12-03). 지원자는 같은 면접 종류의 조 사이에서만 옮긴다. 보내는 값 `{ updatedAt(그 조의 수정일), sourceUpdatedAt({ 조: 수정일 }. 지원자를 데려오는 조), interviewers: [{ employeeNo }], applicants: [접수번호](순번대로) }`. 답은 고친 조. 수정일이 다르면 409 `SCHEDULE_CHANGED` "다른 사람이 먼저 고쳤습니다. 다시 읽어 주세요."(2026-12-05). 지난 조 409 `SCHEDULE_LOCKED`, 지난 조의 지원자를 데려옴 409 `SCHEDULE_LOCKED`("면접일이 지난 조의 지원자는 옮길 수 없습니다."), 같은 사람이 두 번 400 `VALIDATION`, 모르는 사람 400 `MEMBER_NOT_FOUND` · `APPLICANT_NOT_FOUND`, 없는 조 404 `GROUP_NOT_FOUND` |
| GET | `/new-grad/schedule/export?interviewType=&date=` | 엑셀 내려받기의 내용. 그 면접 종류의 두 파일(`ALL` 이면 인성 → 직무의 네 파일. 2026-12-03). `date`(YYYY-MM-DD)가 없으면 전체. `{ date, files[{ interviewType, kind, name, fileName, columns[열 이름], rows[줄마다 값] }] }`. 그 날의 일정이 없으면 404 `SCHEDULE_DAY_NOT_FOUND`. 실제로는 엑셀 파일을 돌려준다 |
| GET | `/new-grad/questions/export?date=&interviewTypes=&followUps=&countOnly=` | 면접 질문 엑셀 내려받기(이 절 2). `date`(YYYY-MM-DD) 없으면 전체, `interviewTypes` 면접 종류 코드를 쉼표로(예: "PERSONALITY,JOB". 빼면 모든 면접 종류, 모르는 코드는 버린다), `followUps` "Y" · "N"(예상 꼬리 질문 열), `countOnly` "Y" 면 줄 없이 수만. `{ date, days[{ date, applicants }](면접 일정이 있는 날), kinds[{ code, name }](고를 수 있는 면접 종류. 코드마다 하나, 유형마다 이름이 다르면 " / "로 이음), types(고른 코드. 빼고 부르면 모두), applicants, questions, excluded: { check, running, other }(빠지는 지원자 수), fileName, sheetName, columns, rows, widths }`(`countOnly` 면 `sheetName` · `columns` · `rows` · `widths` 를 뺀 나머지). 면접 종류를 안 고름 400 `VALIDATION`("면접 종류를 하나 이상 골라 주세요."), 그 날 면접을 보는 지원자가 없음 404 `SCHEDULE_DAY_NOT_FOUND`, 받을 질문이 없음 409 `QUESTION_EXPORT_EMPTY`("받을 수 있는 질문이 없습니다. 정상적으로 만들어진 질문만 받을 수 있습니다."). 실제로는 엑셀 파일을 돌려준다 |

오류: 관리자가 아님 403 `FORBIDDEN`, 엑셀이 아님 400 `NOT_EXCEL`("엑셀 파일(.xlsx)만 올릴 수 있습니다."), 정보를 안 고름 400 `VALIDATION`("어느 정보의 파일인지 골라 주세요." / "지원자 일정 파일인지 면접위원 파일인지 골라 주세요.").

개발팀 명세에는 채용에 엑셀 한 파일을 올리는 API(`POST /recruitments/{id}/uploads`, 행마다 성공 · 실패)가 있다. 신입은 파일이 8개(테이블마다)라 따로 제안했다. 전환할 때 하나로 합칠지 정한다.

### 7) 견본

견본은 `frontend/src/mocks/newgrad.js` 가 만든다. 언제 열어도 같은 사람이 나온다. (2026-11-26 사용자 결정: 처음 200명, 이어서 면접일 10일 × 하루 9조에 맞춰 450명)

- **지원자 450명**: 접수번호 `NG-2026-0001` ~ `NG-2026-0450`. 앞의 12명은 기존 목업의 신입 견본에서 가져온 사람(한도윤, 서지안 …)이고, 나머지 438명은 성 20개 · 이름 30개 · 직군 10개 · 지원부문 5개 · 학교 6개를 섞어 만든다. 이름은 겹치지 않는다.
  - 유형: 견본 사람마다 공채 314 · 인턴 90 · 장학생 46으로 만들어 두지만, 시즌에 올리면 모두 그 시즌의 유형이 된다(2026-12-14. 18절 2). 최종학력: 학사 315 · 석사 135(장학생은 모두 석사). 학점은 3.20 ~ 4.49.
  - 파일을 올리면 들어가는 행 수: 기본사항 450, 학력사항 585(석사는 2줄), 입력과목 1,800(한 사람에 4과목), 어학및자격사항 675, 수상경력 376, 대내외활동 675, 경력사항 210, 에세이 450.
- **면접 일정**: 면접일 10일(평일로 열흘. **첫날 A는 지난 평일, 둘째 날 B는 오늘, 나머지는 앞으로 여드레** — 2026-11-27에 옮김. 그 전에는 다음 평일부터 열흘이었다. 지난 조와 오늘의 조를 볼 수 있게 하려는 것), 하루에 평가위원조 9개(첫날 A1~A9, 다음 날 B1~B9 … 열흘째 J1~J9). 모두 90조. (2026-11-26 사용자 결정 "면접일은 10일로, 각 일수마다 조를 9개로")
  - 지원자 450명을 하루 45명씩 나눈다. 조마다 5명이다. 시간 칸은 지원자마다의 값이다: 조 안에서 순번 1~3은 오전, 4번부터는 오후(엑셀로 내려받으면 보인다). 화면에서 조를 옮겨도 그 지원자의 값은 그대로이고, 화면에서 처음 넣은 지원자는 빈칸이다.
  - 조마다 면접위원 3명. 구분 칸은 빈칸이다(위원장 · 위원 구분은 없다). 지원자 일정 파일 450행, 면접위원 파일 270행.
  - 면접위원 60명 + 관리자 1명(일정에 든 사람은 61명): 앞의 7명은 처음부터 사용자로 있는 견본(E1002~E1008), 나머지는 만든 사람(E2007~E2059). **관리자 김서연(E1001)도 오늘(B) 인성 B3 조와 넷째 면접일(D) 직무 D1 조의 둘째 자리에 든다**(2026-12-09. 관리자가 면접위원 화면으로 바꿨을 때 볼 조. 3절). 일정에 들면 모두 그 사번으로 로그인할 수 있다(21절 2). 하루에 한 사람은 한 조에만 들고, 날이 바뀌면 조가 달라진다. 한 사람은 열흘 가운데 3~6일 들어 있다.
  - 날짜는 여는 날을 기준으로 만들어진다.

### 8) 목업과 실제의 차이

| 항목 | 목업 | 실제에서 할 일 |
|---|---|---|
| 엑셀 읽기 | **파일의 내용을 읽지 않는다.** 이름이 엑셀인지만 보고, 고른 정보의 견본 행을 넣는다. 어떤 파일을 올려도 같은 견본 450명이 들어간다 | 서버가 엑셀을 읽어 테이블에 넣는다. 행마다 성공 · 실패(행 번호, 열, 값, 이유)를 돌려준다. 결과 화면에 실패한 행을 보여 준다 |
| 어느 정보의 파일인지 | 파일 이름의 낱말로 알아맞힌다 | 서버가 첫 행의 열 이름으로 확인한다. 고른 정보와 열 이름이 맞지 않으면 올리지 않는다 |
| 다시 올리기 | 그 테이블을 통째로 바꾼다 | 통째로 바꿀지, 접수번호가 같은 줄만 바꿀지 정한다. 이미 만든 질문 · 일정과의 연결을 지킨다 |
| 블라인드 | 생년월일 등도 견본에 들어 있다. 화면에는 내지 않는다. 국적 · 병역 8칸 · 학교지역은 견본과 대상 조건 항목에서 뺐다(2026-12-04 DB 대조 점검 C-2) | 저장하지 않을 칸과 면접위원에게 보이지 않을 칸을 정한다 |
| 올린 내용 | 새로 고치면 사라진다 | DB에 남는다 |
| 한 쪽의 크기 | 50명씩 읽는다. 견본 450명이 아홉 쪽으로 나온다 | 신입 2,000명 기준으로 확인한다(검색 · 쪽 넘기기의 속도, 면접 일정은 하루 20조 × 약 10일 = 200조를 한 번에 읽는다) |
| 면접 종류 | 일정 파일에 인성 · 직무를 가리는 칸이 없어 조에 면접 종류가 없다 | 어디서 가리는지 정한다(12절) |
| 면접 일정 고치기 · 내려받기 | 9절 표의 "신입 면접 일정을 화면에서 고치기" · "엑셀 내려받기" · "조에 넣을 면접위원 찾기" 줄 | 9절 표 |
| 면접 질문 엑셀 내려받기 | 9절 표의 "엑셀 내려받기" 줄 | 9절 표 |
| 채용 시즌(이 절 11) | 9절 표의 "채용 시즌" 줄 | 9절 표 |
### 9) 면접 질문 확인 · 다시 만들기 · 지원자 팝업 (신입 · 경력 공통)

신입과 경력의 지원자 · 질문 탭이 같은 부품 · 같은 규칙을 쓴다(2026-11-27 사용자 결정). 부품은 `components/QuestionResultBadges.vue` · `QuestionStatusCard.vue` · `ApplicantQuestionDialog.vue` · `PreparedQuestionList.vue` · `BriefCard.vue`, 움직임은 `lib/question-check.js` 에 있다.

- **질문을 만드는 때**: 질문은 화면에서 누르는 일이 아니다. 정해진 때에 도는 **자동 작업**이 지원자 × 면접 종류마다 한꺼번에 만든다. 면접 종류는 그 지원자의 구분 · 유형에 등록된, 사용 여부가 Y인 것이다(15절 1. 견본은 인성 면접 · 직무 면접). 그래서 "전체 질문 만들기" 단추가 없다. 화면에서는 결과를 보고 필요한 지원자만 다시 만든다.
- **생성 결과**(지원자 한 명 × 면접 종류 하나. `lib/labels.js` 의 `QUESTION_RESULT`)

| 결과 | 값 | 뜻 | 목록의 배지 |
|---|---|---|---|
| 정상 | `OK` | 그 에이전트의 최대 질문 수(15절 5)만큼, 또는 조건을 만족하는 질문 유형의 수만큼 만들어졌다 | 초록 점 "인성 면접 5개" |
| 개수 부족 | `SHORT` | 그 에이전트의 최대 질문 수(15절 5)보다 적게 만들었다. 질문 유형이 모자라면 우선순위가 높은 유형부터 더 만들어 채우고(15절 질문 준비), 그래도 적은 것이 개수 부족이다(2026-12-04 DB 대조 점검 A-4. 전에는 유형이 모자라 덜 만든 것을 정상으로 봤다) | 주황 점 "직무 면접 3/5" |
| 대체 질문 | `FALLBACK` | AI가 만들지 못해 질문 유형의 대체 질문을 넣었다(예상 꼬리 질문 없음) | 주황 점 "직무 면접 대체 질문" |
| 실패 | `FAILED` | 하나도 만들지 못했다 | 빨간 점 "인성 면접 실패" |
| 만들기 전 | `NONE` | 지난 자동 생성 뒤에 들어온 지원자 | 회색 점 "인성 면접 만들기 전" |
| 만드는 중 | `RUNNING` | 다시 만들기를 눌러 만들고 있다 | 파란 점 "직무 면접 만드는 중" |
| 다시 시도 기다림 | `RETRY` | 만들지 못해 다시 시도할 차례를 기다린다(2026-12-04 DB 설계에서 생겼다. 목업의 가짜 서버는 이 값을 만들지 않는다. 이름 · 색만 `lib/labels.js` 에 있다) | 주황 점 "직무 면접 다시 시도 기다림" |
| 만들지 않음 | `SKIPPED` | 그 면접 종류의 사용 여부가 N이다(켠 적이 없다) | 회색 점 "직무 면접 만들지 않음" |

  - **확인 필요** = 개수 부족 · 대체 질문 · 실패 · 만들기 전 가운데 하나이고 잠기지 않은 것. 지원자 한 명의 상태(`questionState`)는 만드는 중인 것이 있으면 `RUNNING`, 확인이 필요한 것이 있으면 `CHECK`, 아니면 `OK` 다.
  - 까닭(`reason`): "AI 응답 형식이 맞지 않아 질문을 만들지 못했습니다.", "AI 응답 시간이 초과되어 대체 질문을 넣었습니다.", "AI가 질문 5개 가운데 3개만 만들었습니다.", "질문 8개 가운데 6개만 만들었습니다."(목업의 개수 부족), "사용 중이거나 해당하는 질문 유형이 없어 지원자 정보만 보고 만들었습니다."(정상일 때의 까닭), "AI가 질문을 만들지 못했고 넣을 대체 질문도 없습니다."(실패. 2026-12-04 전의 "조건을 만족하는 질문 유형이 없습니다." · "사용 중인 질문 유형이 없습니다."는 없앴다), "맞는 면접 종류가 없습니다(면접 종류 코드 X).", "지난 자동 생성 뒤에 들어온 지원자입니다. 다음 자동 생성 때 만들어집니다.", "면접 종류의 사용 여부가 N이라 질문을 만들지 않습니다."
- **질문 잠금**: 면접일이 오늘이거나 지났으면 그 면접 종류의 질문을 다시 만들 수 없다(면접에 쓴 질문을 기록으로 그대로 둔다). 경력은 그 면접 종류의 면접 일정으로 보고, 면접 방에서 시작한 면접도 잠긴다. 경력에서 그 지원자의 마지막 면접일이 지났으면, 일정이 없는 면접 종류(나중에 더한 면접 종류 등)의 질문도 잠긴다(2026-11-27 전체 점검. 다시 추출 · 다시 가져오기와 같은 기준). 잠긴 질문은 그 뒤에 에이전트의 질문 유형 · 생성 설정을 고치거나 지워도 바뀌지 않는다. 면접위원이 다시 만든 질문은 그 면접 종류의 사용 여부를 N으로 바꿔도 그대로 보인다(신입 · 경력 같다). 신입은 일정 파일의 면접일로 본다(두 면접 종류가 같은 날이다). 일정이 없는 지원자는 잠기지 않는다. 잠긴 질문은 정상이 아니어도 확인 필요에 넣지 않는다. 서버도 막는다(409 `QUESTION_LOCKED` "면접일부터는 질문을 다시 만들 수 없습니다.").
- **목록의 "질문" 칸**(`QuestionResultBadges.vue`): 면접 종류마다 배지 하나(위 표). 배지의 글은 면접 종류의 이름(`interviewTypeName`. 길면 말줄임) + 결과(정상은 "n개", 개수 부족은 "n/m", 그 밖은 결과 이름)다. 쓰다가 끈 면접 종류(`kindOff`)의 배지는 흐리다. 배지에 마우스를 올리면 "직무 면접: 실패 · (까닭)"(잠겼으면 " · 면접일부터는 질문을 다시 만들 수 없습니다(잠김).", 끈 면접 종류면 " · 사용하지 않는 면접 종류입니다. 이미 만든 질문만 남아 있습니다."가 붙는다). 잠긴 면접 종류가 있으면 마지막 배지 뒤에 자물쇠. 확인이 필요한 지원자는 배지 아래에 작은 단추 **"다시 만들기"**(풍선말에 까닭).
- **숫자 줄**: 지원자 n명 · 질문 정상 n명 · 질문 확인 필요 n명(1명 이상이면 빨강) · 질문 만드는 중 n명(있을 때만 파랑). 경력은 첨부파일의 두 칸이 더 있다(19절 2). 걸러 보기와 상관없이 전체를 센다.
- **"확인 필요만 n"**(도구 줄의 단추. 켜면 파란 테두리): 확인이 필요한 지원자만 남긴다(서버가 거른다. `questionState=CHECK`). 확인이 필요한 지원자가 없으면 꺼져 있다. 켠 채로 모두 정상이 되면 "확인이 필요한 지원자가 없습니다 / 모든 지원자의 질문이 정상적으로 만들어졌습니다."
- **다시 만드는 세 가지**
  1. 줄의 **"다시 만들기"**: 그 지원자의 확인이 필요한 면접 종류를 모두 다시 만든다(경력. 신입은 2026-12-14부터 질문 탭에서 고른 면접 종류의 질문만 만들고 사전 리포트는 그대로다. 18절 2 "질문 탭의 면접 종류 탭"). 묻지 않는다. 팝업은 열리지 않는다. 알림 "(이름) 지원자의 질문과 사전 리포트를 다시 만들기 시작했습니다."
  2. 제목 줄의 **"질문 n명 다시 만들기"**(n = 질문에 확인이 필요한 지원자 수. 신입 · 경력이 같은 이름을 쓴다): 확인이 필요한 지원자 모두(걸러 보기와 상관없이). 묻지 않는다. 알림 "확인이 필요한 지원자 n명의 질문 m건과 사전 리포트를 다시 만들기 시작했습니다." 확인이 필요한 지원자가 없으면 단추가 없다.
  3. 팝업의 **"질문 만들기"** · **"질문 다시 만들기"**(보고 있는 면접 종류 하나를 통째로 만든다. **질문이 없거나 확인이 필요할 때만 보인다**): 질문이 없으면(실패 · 만들기 전) "질문 만들기"이고 묻지 않는다. 질문은 있지만 확인이 필요하면(개수 부족 · 대체 질문) 파란 주요 단추 "질문 다시 만들기"이고, 누르면 그 자리에 주황 띠 "(면접 종류) 질문 n개를 지우고 새로 만듭니다. 사전 리포트는 그대로 둡니다. 되돌릴 수 없습니다." + "취소" / "지우고 다시 만들기"로 한 번 더 묻는다. **질문만 만들고 사전 리포트는 그대로 둔다.** **정상인 면접 종류에는 이 단추가 없다 — "전체 다시 만들기"를 2026-12-09 사용자 결정 "없애기"로 없앴다**(2026-12-03 ~ 12-09에는 정상이어도 누를 수 있는 "전체 다시 만들기"가 있었고, 12-09 전에는 사전 리포트도 함께 다시 만들었다). 정상인 질문을 모두 바꾸려면 "전체 선택" 뒤 "고른 질문 다시 만들기"를 쓴다.
  4. 팝업의 **"고른 질문 다시 만들기"**(2026-12-03 사용자 지시): 보고 있는 면접 종류에서 **고른 질문 · 예상 꼬리 질문만** 새로 만든다. 고르지 않은 질문과 **사전 리포트는 그대로**다. 아래 "고른 질문 다시 만들기".
  5. 팝업의 **"사전 리포트 다시 만들기"**(2026-12-09 사용자 결정 "1안"): 사전 리포트만 새로 만든다. 질문은 그대로다. 아래 "사전 리포트 다시 만들기".
  - 누르면 그 면접 종류가 "만드는 중"이 되고, 끝나면 결과가 저절로 바뀐다(만드는 중인 것이 있는 동안 1.5초마다 목록과 팝업을 다시 읽는다). 모두 끝나면 알림 "질문과 사전 리포트를 다시 만들었습니다. 확인이 필요한 지원자가 n명 남았습니다." / "질문과 사전 리포트를 다시 만들었습니다. 모든 지원자의 질문이 정상입니다."(줄의 "다시 만들기" · 한꺼번에 다시 만들기). 팝업의 "질문 만들기" · "질문 다시 만들기"로 질문만 만들었으면 "질문을 다시 만들었습니다. …"로 나온다(화면은 마지막으로 건 다시 만들기가 어느 쪽인지를 기억한다).
  - 요청하는 동안에는 다시 만들기 단추들이 꺼진다. 잠긴 면접 종류, 만들지 않는 면접 종류, 이미 만드는 중인 면접 종류는 서버가 409로 막는다.
- **오른쪽 카드 "면접 질문"**(머리 오른쪽 "n명"): 상태 한 줄(빨강 "확인이 필요한 지원자가 n명 있습니다" / 초록 "모든 지원자의 질문이 정상입니다" / 파랑 "n명의 질문을 다시 만드는 중입니다" / 회색 "아직 지원자가 없습니다"), 설명 "면접 질문은 정해진 때에 시스템이 한꺼번에 만듭니다. 이 화면에서는 지원자마다 질문이 제대로 만들어졌는지 보고, 필요한 지원자만 다시 만듭니다. 질문을 다시 만들면 사전 리포트도 함께 다시 만듭니다. 지원자를 누르면 사전 리포트와 만들어진 질문을 볼 수 있습니다.", 기록 상자(결과마다 건수. 0건인 결과는 정상만 남기고 뺀다), "지난 자동 생성 11.27 (금) 02:00 · 다음 11.28 (토) 02:00", 각주 "건수는 지원자 한 명 × 면접 종류 하나를 1건으로 셉니다(면접 종류는 유형마다 에이전트 관리에서 정합니다). 개수 부족 · 대체 질문 · 실패 · 만들기 전을 묶어 ‘확인 필요’라고 부릅니다. 면접일부터는 질문이 잠겨 다시 만들 수 없습니다."
- **지원자 팝업**(`ApplicantQuestionDialog.vue`. 신입은 질문 탭에서만 뜬다. 신입 지원자 탭은 2026-12-14부터 지원자 상세(18절 2). 제목 "지원자", 폭 1240px. Esc 나 바깥을 누르면 닫힌다). 경력은 오른쪽 카드의 제목 자리에 "면접 질문 / 첨부파일" 스위치가 있고, 질문 결과 줄에 첨부파일에 대한 표시와 안내가 더 나온다(19절 11). 신입에는 없다. 면접일이 지난 지원자면 넘기는 줄의 오른쪽에 자물쇠와 "면접일(…)이 지나 고칠 수 없습니다"가 나온다(이 절 10).
  - **사전 리포트 다시 만들기(2026-12-09 사용자 결정 "1안으로 만들고". 신입 · 경력 공통)**: 사전 리포트와 질문을 **따로** 다시 만든다.
    - 사전 리포트 카드의 머리 오른쪽에 단추 **"사전 리포트 다시 만들기"**(돌아가는 화살표 아이콘, 작은 단추. 풍선말 "사전 리포트만 새로 만듭니다. 질문은 그대로 둡니다"). 다시 만든 적이 있으면 단추 왼쪽에 흐린 글 "12.09 (수) 19:31 다시 만듦"(풍선말에 만든 사람). 다른 요청을 보내는 동안(`busy`)에는 단추가 꺼진다. 질문을 만드는 중이어도 누를 수 있다(목업은 서로 기다리지 않는다. 12절).
    - 누르면 단추가 사라지고 카드 머리 바로 아래에 왼쪽 주황 세로선의 줄 "사전 리포트를 새로 만듭니다. 질문은 그대로 둡니다. 되돌릴 수 없습니다." + "취소" / **"다시 만들기"**(질문 쪽의 묻는 줄과 같은 모양). 다른 지원자로 넘기면 닫힌다.
    - "다시 만들기"를 누르면 머리 오른쪽이 "다시 만드는 중입니다"(도는 아이콘)로 바뀌고 카드 본문은 이름 줄과 회색 뼈대 세 줄만 보인다. 끝나면(목업 3초) 새 사전 리포트와 "다시 만듦" 때가 나오고 알림 "사전 리포트를 다시 만들었습니다. 질문은 그대로입니다." 만드는 동안에도 1.5초마다 다시 읽는다.
    - **질문은 저절로 바뀌지 않는다.** 대신 사전 리포트를 따로 다시 만든 때보다 먼저 만든 질문이 하나라도 있는 면접 종류에는 결과 줄 바로 아래에 주황 글자의 한 줄 "사전 리포트를 다시 만들기 전에 만든 질문이 있습니다. 새 사전 리포트로 만들려면 전체 선택 뒤 고른 질문 다시 만들기를 눌러 주세요."(잠겼으면 앞 문장만). **질문마다 본다**: 고른 질문을 다시 만들면 그 질문은 그때 만든 것이 되고, 전체 선택으로 모두 다시 만들거나 "질문 다시 만들기"로 통째로 만들면 한 줄이 사라진다. 일부만 다시 만들면 남는다. 값은 면접 종류마다 `briefChanged`(실제 서버는 질문 줄을 만든 때와 사전 리포트를 따로 다시 만든 때를 견준다).
    - **잠금**: 면접 종류 가운데 하나라도 면접일이 됐거나(질문 잠금과 같은 기준) 면접일이 지난 지원자(이 절 10)면 단추 자리에 자물쇠 "잠김"(풍선말 "면접일(12.04 (금))부터는 사전 리포트를 다시 만들 수 없습니다" / "면접일이 지나 다시 만들 수 없습니다").
    - 면접위원 화면의 사전 리포트 카드에는 이 단추가 없다(같은 부품 `BriefCard.vue` 의 슬롯 `side` · `notice` 를 관리자 팝업만 채운다).
  - **사전 리포트를 함께 다시 만드는 길**(2026-11-27 사용자 결정에서 남은 것): 줄의 "다시 만들기"(경력만. 신입은 2026-12-14부터 질문만), 제목 줄의 한꺼번에 다시 만들기, 다시 추출 뒤의 자동 생성(19절 11), 밤 작업. ~~팝업의 "질문 다시 만들기"~~(2026-12-09에 질문만 만드는 것으로 바뀜). 다시 만든 뒤 사전 리포트 카드의 머리 오른쪽에 "11.27 (금) 13:09 다시 만듦"이 나온다(처음 만든 그대로면 아무것도 없다). (2026-12-09 전의 팝업 확인 글 "… 사전 리포트도 함께 다시 만듭니다. …"와 질문 목록 위의 "… 다시 만들면 사전 리포트도 함께 다시 만듭니다."는 위처럼 바뀌었다.) 알림은 "(이름) 지원자의 질문과 사전 리포트를 다시 만들기 시작했습니다." · "확인이 필요한 지원자 n명의 질문 n건과 사전 리포트를 다시 만들기 시작했습니다." · "질문과 사전 리포트를 다시 만들었습니다. …". 오른쪽 카드 "면접 질문"의 설명 끝은 "지원자를 누르면 사전 리포트와 만들어진 질문을 보고, 사전 리포트와 질문을 따로 다시 만들 수 있습니다."이다(2026-12-09 전에는 "질문을 다시 만들면 사전 리포트도 함께 다시 만듭니다. …").
  - 값: 지원자 팝업의 응답에 `briefInfo: { regeneratedAt(마지막으로 다시 만든 때. 따로 다시 만든 것과 질문과 함께 다시 만든 것 가운데 늦은 쪽. 없으면 null), regeneratedBy, changedAttachments[](사전 리포트를 만든 뒤에 다시 추출된 문서유형. 경력), stale(그런 문서가 있는가), running(지금 다시 만드는 중인가), locked(다시 만들 수 없는가 — 면접일이 된 면접 종류가 있다), lockedDate(그 면접일) }` 가 붙는다(`running` · `locked` · `lockedDate` 는 2026-12-09). 면접 종류마다 `briefChanged`(관리자가 사전 리포트를 따로 다시 만든 뒤에 이 면접 종류의 질문을 전체 다시 만들지 않았다)가 붙는다. 사전 리포트는 지원자마다 하나다.
  - 맨 위: "이전 지원자" · "6 / 60"(걸러진 목록에서 몇 번째인가) · "다음 지원자". 보고 있는 쪽(50명) 안에서 넘긴다. 쪽의 처음과 끝에서는 그쪽 단추가 꺼진다.
  - 왼쪽 **사전 리포트**와 오른쪽 **면접 질문**의 폭은 **4 : 6**이다(1240px 팝업에서 474px : 711px. 2026-11-27 사용자 결정 "4대 6으로 가자". 처음에는 사전 리포트가 380px 고정이었고 "비율이 작아"라는 지적을 받았다). 화면이 1024px보다 좁으면 위아래로 쌓인다.
  - 왼쪽 **사전 리포트**: 첫 글자 타일 + 이름 + 유형 배지, 아래 "번호 · 직군 · 부문"(경력은 "지원자ID · 지원부서". 팝업 제목이 "지원자"뿐이라 이름을 여기에 둔다), 한 줄 요약, 핵심, 확인할 점, 이력, 제외한 항목. 면접위원이 보는 사전 리포트와 같은 부품 · 같은 내용이다(22절 3 · 5).
  - 오른쪽 **면접 질문**
    - 머리: 제목 + 면접 종류 탭(그 지원자의 유형에 등록된 면접 종류마다 하나. 이름은 `interviewTypeName`. 견본은 인성 면접 / 직무 면접. 확인이 필요하면 탭 이름 뒤에 빨간 "확인 필요"). 지원자를 바꾸면 확인이 필요한 면접 종류부터 보인다.
    - 결과 한 줄: 결과 배지, 까닭(실패는 빨강), "질문 5개 · 11.27 (금) 02:00에 만듦"(다시 만들었으면 "… 10:32에 다시 만듦(김서연)". 고른 질문을 다시 만들었으면 뒤에 " · 10:39에 2개 다시 만듦(김서연)". 같은 날이면 시각만), 오른쪽에 **"질문 만들기"**(질문이 없을 때) · **"질문 다시 만들기"**(개수 부족 · 대체 질문일 때. 둘 다 파란 주요 단추. 정상이면 단추가 없다 — 2026-12-09) 또는 자물쇠 "잠김". 만드는 중이면 "질문을 만드는 중입니다. 끝나면 저절로 바뀝니다.", 고른 질문을 만드는 중이면 "고른 질문을 다시 만드는 중입니다. 끝나면 저절로 바뀝니다."이고 단추가 없다.
    - 잠겼으면 "면접일(11.24 (화))부터는 질문을 다시 만들 수 없습니다. 면접에 쓴 질문을 기록으로 그대로 둡니다.", 아니고 질문이 있으면 "(에이전트 이름) 에이전트의 질문 유형으로 만든 질문입니다. 마음에 들지 않는 질문을 골라 다시 만들 수 있습니다. 모두 바꾸려면 전체 선택을 누르세요. 사전 리포트는 그대로 둡니다."(2026-12-09)
    - 질문 목록(`PreparedQuestionList.vue`. 면접위원의 사전 리포트와 같은 모양): 번호, 문장, 질문 유형 배지 · "우선순위 n" · "참고한 지원자 정보: …", 대체 질문이면 주황 배지, 아래 "예상 꼬리 1 · 2". 다시 만들 수 있으면 질문 앞과 꼬리 질문 앞에 체크 칸이 있다(아래).
    - **고른 질문 다시 만들기**(2026-12-03 사용자 지시 "전체 다시 만들기는 유지하고 각각의 질문(꼬리질문포함)에 체크박스를 넣고 선택한 질문들만 재 생성")
      - 체크 칸이 나오는 때: 다시 만들 수 있고(에이전트를 쓰고, 잠기지 않음), 만드는 중이 아니고, 질문이 있을 때. 잠겼거나 질문이 없으면(실패 · 만들기 전) 체크 칸이 없다.
      - **질문을 고르면 그 꼬리 질문은 저절로 체크되고 끌 수 없다**(풍선말 "질문을 다시 만들면 꼬리 질문도 함께 다시 만듭니다"). 질문의 체크를 끄면 꼬리 질문도 꺼진다. 꼬리 질문만 고를 수도 있다(위 질문은 그대로). 고른 질문의 줄은 옅은 파랑 바탕이다.
      - **고르는 줄**(목록 바로 위. 팝업을 아래로 내려도 위에 붙어 있다): 왼쪽 "전체 선택"(질문을 모두 고르거나 모두 끈다. 일부만 골랐으면 반쯤 찬 표시), 고른 것이 없으면 흐린 글 "다시 만들 질문이나 꼬리 질문을 고르세요", 있으면 파란 글 "질문 1개 · 꼬리 질문 3개 골랐습니다"(질문과 함께 다시 만드는 꼬리 질문도 센다) + "고르기 해제", 오른쪽 **"고른 질문 다시 만들기"**(고른 것이 없거나 요청 중이면 꺼짐. 고르면 파란 주요 단추).
      - 누르면 고르는 줄 자리에 왼쪽 주황 세로선의 줄 "고른 질문 1개 · 꼬리 질문 3개를 새로 만듭니다. 고르지 않은 질문과 사전 리포트는 그대로 둡니다." + "취소" / **"다시 만들기"**. **질문을 모두 골랐으면 글이 "질문 5개를 모두 새로 만듭니다. 사전 리포트는 그대로 둡니다. 되돌릴 수 없습니다."로 바뀐다**(2026-12-09. "전체 다시 만들기"를 없애 이 길이 모두 바꾸는 길이 됐다. 그전에는 "… 사전 리포트까지 새로 만들려면 전체 다시 만들기를 쓰세요."가 붙었다). "질문 다시 만들기"를 누르면 이 줄은 닫힌다.
      - 만드는 동안: 고른 질문 자리에 "이 질문과 꼬리 질문을 다시 만드는 중입니다", 고른 꼬리 질문 자리에 "예상 꼬리 n을 다시 만드는 중입니다"(돌아가는 아이콘). 고르지 않은 질문은 그대로 보이고, 체크 칸 · 단추는 꺼진다. 1.5초마다 다시 읽는다.
      - 끝나면 알림(초록) "고른 질문을 다시 만들었습니다. 고르지 않은 질문과 사전 리포트는 그대로입니다." 새로 만든 질문과 꼬리 질문 옆에 파란 배지 **"다시 만듦"**(마지막으로 고른 것만. 질문을 다시 만들었으면 그 꼬리 질문에는 따로 붙이지 않는다). 고른 것은 비워진다. 면접 종류 탭을 바꾸거나 다른 지원자로 넘기면 고른 것이 비워진다.
      - 고른 질문은 같은 질문 유형으로 새로 만든다(번호 · 질문 유형 · 우선순위 · 참고한 지원자 정보는 그대로). 대체 질문을 골라 다시 만들어 대체 질문이 남지 않으면 결과가 정상으로 바뀐다. 고른 것만으로는 모자란 질문(개수 부족)을 채우지 않는다.
      - 저장(실제): 새 질문 묶음을 넣고 고르지 않은 줄은 옮겨 적는다. 사전 리포트 · 판단 결과는 바탕 묶음의 것을 쓴다. 칸과 규칙은 `docs/20261201/db-design.md` 3.26의 6번 · 3.28 · 3.29.
      - 면접위원 화면의 질문 목록에는 체크 칸이 없다(같은 부품을 보기만으로 쓴다).
    - 질문이 없을 때: 맞는 에이전트 없음 "맞는 에이전트가 없습니다 / 이 지원자의 유형과 면접 종류에 맞는 에이전트를 찾지 못했습니다.", 만들지 않음 "이 에이전트는 사용하지 않습니다 / 에이전트의 사용 여부가 N이라 질문을 만들지 않습니다.", 만들기 전 "아직 이 지원자의 질문을 만들지 않았습니다 / 다음 자동 생성 때 만들어집니다. 지금 만들려면 ‘질문 만들기’를 눌러 주세요.", 실패 "질문을 만들지 못했습니다 / (까닭) ‘질문 만들기’를 눌러 다시 만들어 주세요.", 만드는 중은 회색 줄 4개.
  - 아래: "닫기".
- **면접위원 화면과의 관계**: 면접위원의 조 면접, 경력 사전 리포트 · 면접 방은 같은 생성 결과의 질문을 보여 준다(22절 8). 면접위원이 자기 화면에서 다시 만든 질문(신입 조 면접)은 그 면접위원에게만 보이고 이 화면의 결과를 바꾸지 않는다.

**API**(모의. 모두 명세에 없는 제안, 관리자가 아니면 403. 경력은 `/new-grad` 자리에 `/experienced`, 접수번호 자리에 지원자ID)

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/new-grad/applicants?…&questionState=CHECK` | 지원자 목록. 줄마다 `questions[]` · `questionState` 가 붙고, 응답에 `questionSummary` 가 붙는다. `questionState=CHECK` 면 확인이 필요한 지원자만 |
| GET | `/new-grad/applicants/:applicantNo` | 지원자 팝업의 값(아래 `detail`). 없으면 404 `APPLICANT_NOT_FOUND` |
| POST | `/new-grad/applicants/:applicantNo/questions/regenerate` | 그 지원자의 질문을 다시 만든다. 보내는 값 `{ interviewType }` 을 주면 그 면접 종류(**질문만 만들고 사전 리포트는 그대로 둔다 — 2026-12-09**. 서버는 정상이어도 받지만, 화면은 "전체 다시 만들기"를 없앤 뒤로 질문이 없거나 확인이 필요한 면접 종류에만 보낸다), 안 주면 확인이 필요한 면접 종류 모두(사전 리포트도 함께 다시 만든다). **`{ interviewType, questionIds[] }` 를 주면 그 면접 종류에서 고른 질문 · 예상 꼬리 질문만**(2026-12-03. 질문의 id. 목업의 꼬리 질문은 "질문 id#f순번"이고 실제는 꼬리 질문 줄의 id. 질문을 고르면 그 꼬리 질문도 함께. 사전 리포트는 그대로). 화면의 질문과 맞지 않는 id 가 있으면 409 `QUESTION_CHANGED` "질문이 바뀌었습니다. 화면을 새로 읽어 주세요." 답은 `detail`. 잠김 409 `QUESTION_LOCKED`, 에이전트가 없거나 쓰지 않음 409 `QUESTION_NO_AGENT`, 이미 만드는 중 409 `QUESTION_RUNNING`, 다시 만들 것이 없음 409 `QUESTION_NOTHING` |
| POST | `/new-grad/applicants/:applicantNo/pre-interview-report/regenerate` | **사전 리포트만** 다시 만든다(2026-12-09. 제안 값). 보내는 값 없음. 질문은 그대로 둔다. 답은 `detail`(`briefInfo.running` 이 참). 면접일이 된 면접 종류가 있으면 409 `BRIEF_LOCKED` "면접일부터는 사전 리포트를 다시 만들 수 없습니다.", 이미 만드는 중(따로 만드는 중이거나 사전 리포트를 함께 만드는 질문 작업이 도는 중)이면 409 `BRIEF_RUNNING` "이미 사전 리포트를 만드는 중입니다.", 면접일이 지난 지원자면 409 `APPLICANT_CLOSED`. 관리자만 |
| POST | `/new-grad/questions/regenerate-check` | 확인이 필요한 지원자 모두의 질문을 다시 만든다. 답 `{ applicants(명), sets(건) }`. 없으면 409 `QUESTION_NOTHING` |

```text
questions[](목록의 줄): { interviewType, interviewTypeName(면접 종류 이름), kindOff(쓰다가 끈 면접 종류인가), status(위 표의 값), count(만들어진 질문 수), target(정한 수), reason, locked, interviewDate(YYYY-MM-DD | null), generatedAt, round(다시 만든 횟수), check(확인이 필요한가),
                       missingAttachments[] · changedAttachments[](경력의 첨부파일. 19절 11. 신입은 빈 배열) }
questionSummary: { total, ok, check, running(모두 지원자 수), byStatus{ OK, SHORT, FALLBACK, FAILED, NONE, RUNNING, SKIPPED }(건: 지원자 × 면접 종류), locked(잠긴 것이 있는 지원자 수), lastBatchAt, nextBatchAt }
detail: { applicant(목록의 줄과 같은 값), brief(사전 리포트. 22절 7의 brief) | null, questionState,
          interviews: [ { interviewType, interviewTypeName, agent{ id, track, applicantType, interviewType, name, enabled, liveEnabled } | null, status, reason, target, maxFollowUps, locked, interviewDate, kindOff,
                          generatedAt, round, regeneratedBy(다시 만든 사람), check,   // defaultPersona(기본 페르소나)는 2026-12-03에 뺐다
                          missingAttachments[], changedAttachments[], questions[](22절 7의 question),
                          partialRunning(고른 질문을 만드는 중인가), partialAt · partialMains · partialFollows · partialBy(마지막으로 고른 질문을 다시 만든 때 · 질문 수 · 따로 고른 꼬리 질문 수 · 사람) } ] }
  질문 한 줄에 더 붙는 것(2026-12-03): regenerated(마지막으로 고른 질문인가), followRegenerated[](꼬리 질문마다), running · followRunning[](만드는 중인가)
```

**견본**

- 문제를 넣는 규칙(i = 번호의 끝 네 자리 − 1. 잠긴 면접 종류와 다시 만든 것에는 넣지 않는다)
  - 신입: i를 97로 나눈 나머지가 30이면 두 면접 종류 모두 만들기 전, 37로 나눈 나머지가 5면 인성 실패, 41로 나눈 나머지가 9면 직무 대체 질문, 53으로 나눈 나머지가 17이면 인성 개수 부족(3/5). 450명 가운데 38명이 확인 필요다(일정 파일을 올리기 전 기준).
  - 경력: i가 50이면 두 면접 종류 모두 만들기 전, 13으로 나눈 나머지가 4면 직무 실패, 17로 나눈 나머지가 8이면 인성 대체 질문, 23으로 나눈 나머지가 11이면 직무 개수 부족. 면접일이 지난 것은 빠지므로 60명 가운데 6명쯤이 확인 필요다(여는 날에 따라 다르다).
- 만든 때: 오늘 02:00(지금이 그 전이면 어제 02:00). 면접일이 있는 것은 면접일 이틀 전 02:00보다 늦지 않게 한다. 다시 만든 것은 끝난 그때.
- 질문: 그 에이전트의 사용 중인 질문 유형을 우선순위대로 5개까지(22절 8과 같은 방식). 다시 만들면 질문 유형을 고르는 자리를 옮겨(번호 + 다시 만든 횟수 × 2 + 1) 다른 묶음이 나온다. 대체 질문은 질문 유형마다 적어 둔 대체 질문이다.

**목업과 실제의 차이**: 9절 표의 "면접 질문 만들기" · "질문 다시 만들기" · "질문의 질문 수" 줄. 그 밖에 다시 만들기 작업과 결과는 가짜 서버의 메모리에만 있어 새로 고치면 처음으로 돌아간다.

### 10) 면접일이 지난 지원자의 잠금 (신입 · 경력 공통)

2026-11-27 사용자 결정: 면접일이 지난 지원자의 정보는 고칠 수 없다. 보는 것은 그대로 된다.

- **기준**: 그 지원자의 면접일 **다음 날부터** 잠긴다(면접 당일은 급한 수정을 할 수 있어야 한다). 면접이 여럿이면(경력의 인성 · 직무) **마지막 면접일**을 본다. 신입은 일정 파일의 면접일, 경력은 가져온 면접 일정의 면접일이다. 일정이 없는 지원자는 잠기지 않는다.
- 값: 목록의 줄과 팝업의 `applicant` 에 `closed`(잠겼는가) · `lastInterviewDate`(마지막 면접일. 없으면 null)가 붙는다.

| 무엇을 | 잠긴 지원자에게는 |
|---|---|
| 첨부파일 다시 추출(경력. 19절 11) | 할 수 없다. 팝업의 파일마다 "다시 추출" 자리에 자물쇠 "잠김". 제목 줄의 "첨부파일 n명 다시 추출"의 대상과 "첨부파일 확인 필요"의 수에서 빠진다. 서버는 409 `APPLICANT_CLOSED` "면접일이 지난 지원자의 정보는 고칠 수 없습니다." |
| 사전 리포트 다시 만들기(이 절 9. 2026-12-09) | 할 수 없다. 사전 리포트 카드의 머리에 단추 대신 자물쇠 "잠김". 서버는 409 `APPLICANT_CLOSED`. (면접일 당일부터는 질문 잠금과 같은 기준으로 이미 잠긴다: 409 `BRIEF_LOCKED`) |
| 지원자 정보 다시 가져오기(경력. 19절 2) | 그 지원자의 줄(테이블 7개와 면접 일정)을 바꾸지 않고 그대로 둔다. 새로 받은 것에 없어도 지우지 않는다. 그 지원자의 면접 방 기록과 다시 추출한 기록도 남긴다. 알림 끝에 "면접일이 지난 21명은 그대로 두었습니다."(`lastSync.kept`) |
| 지원자 파일 다시 올리기(신입. 이 절 3) | 그 지원자의 줄을 바꾸지 않고 그대로 둔다. 결과 줄에 "450행 올림 · 면접일이 지난 45명은 그대로 둠"(응답의 `kept`. 그 정보에 줄이 있는 지난 지원자의 수) |
| 질문 다시 만들기(이 절 9) | 이보다 먼저, **면접 당일부터** 잠긴다(면접에 쓴 질문을 기록으로 남긴다). 바뀌지 않았다 |
| 신입 면접 일정의 조 고치기(이 절 4) | 면접일이 지난 조는 고칠 수 없다(면접일 다음 날부터. 바뀌지 않았다) |
| 신입 면접 일정 파일 다시 올리기(이 절 4) | 면접일이 지난 조의 줄(지원자 일정 · 면접위원 모두)을 앞의 것으로 그대로 두고, 새 파일의 그 조 줄과 그 조에 든 지원자의 줄은 버린다. 그 조의 앞 줄이 없으면(이 파일을 처음 올림) 새 파일의 줄을 쓴다. 지난 조의 조 고친 내용도 지우지 않는다. 결과 줄 "… · 면접일이 지난 조 n개는 그대로 둠"(응답의 `keptGroups`. 2026-12-04 DB 대조 점검 C-3, DB 3.31 `kept_group_count`) |

- **화면 표시**
  - 목록(신입 · 경력의 지원자 · 질문 탭): 이름 옆에 작은 자물쇠. 줄의 도움말 "면접일(11.24 (화))이 지나 고칠 수 없습니다. 눌러서 …"(경력) / 자물쇠의 이름 "면접일(11.26 (목))이 지나 고칠 수 없습니다"(신입). 질문 칸의 자물쇠(질문이 면접 당일부터 잠김)와는 다른 것이라, 면접 당일의 지원자는 질문 칸에만 자물쇠가 있다.
  - 팝업: 넘기는 줄(이전 지원자 · 다음 지원자)의 오른쪽에 자물쇠와 "면접일(11.24 (화))이 지나 고칠 수 없습니다". 질문에는 이미 "잠김"이 나온다.
  - 경력의 첨부파일: 잠긴 지원자에게 잘못 추출된 파일이 남아 있으면 목록의 배지는 회색 "2개"(파일 수)이고 도움말에 "… · 면접일이 지나 다시 추출할 수 없습니다(잠김)."이 붙는다. 팝업에서는 결과(실패 등)와 까닭을 그대로 보인다. 오른쪽 카드 "첨부파일 추출"에 "면접일이 지나 잠긴 지원자 21명 · 그 가운데 잘못 추출된 채 남은 지원자 3명" 한 줄이 나온다.
  - 경력의 오른쪽 카드 "가져온 지원자 정보"의 각주: "다시 가져오면 채용 시스템의 지금 내용으로 바뀝니다. 면접일이 지난 지원자(이름 옆 자물쇠)의 정보는 바뀌지 않습니다. 이 화면에서는 지원자 정보를 고치지 않습니다."
- 가짜 서버: `applicantClosed(track, id)` 가 판정하고 `keepClosedRows(새 줄, 앞의 줄, 번호 칸, 잠긴 번호들)` 가 줄을 남긴다(`mocks/server.js`).

### 11) 채용 시즌 (`SeasonListPage.vue`, `SeasonCreateDialog.vue`, `NewGradPage.vue`, `NewGradHead.vue`)

2026-12-03 사용자 결정: "삭제 관리를 위해 채용 마스터를 만들고 하위에 지원자 면접위원을 매칭하는 방식", "신입을 누르면 시즌별 채용을 보여주는 목록이 존재하고 목록을 누르면 우리가 원래 사용하는 화면으로 이동". 이어서 권장안 다섯 가지를 그대로 정했다("권장안으로 개발해줘"): ① 진행 중인 시즌을 여러 개 둘 수 있다 ② 마감한 시즌은 보기만 하고 "다시 열기"로 되돌린다 ③ 경력은 바꾸지 않는다 ④ 지우기는 삭제 표시로 남기고 그 아래 지원자 · 일정 · 질문도 함께 안 보이게 된다 ⑤ 면접위원은 진행 중인 시즌의 조만 보고, 권한도 시즌마다 계산한다. 같은 때에 "신규 채용"은 주석 처리했다(이 절 2. "나중에 필요하면 삭제할께"). 이어서 같은 날 "마지막 면접일 기준 다음날 마감으로 상태값이 변하고 마감 후 30일이 지나면 목록에서 보이지 않도록"(아래 "자동 마감과 목록에서 빠지기").

DB는 채용 시즌 표(`new_grad_recruitment`, 사용자가 말한 "채용 마스터")를 두고, 신입 지원자 여덟 표 · 올린 기록 · 면접 일정 표 · 공통 지원자 표가 그 번호를 가진다(`docs/20261201/db-design.md` 3.2a. 자동 마감 · 다시 열기 · 30일 숨김의 규칙도 같은 절). DB 설계의 코드 그룹 `RECRUITMENT_HALF`(상반기 · 하반기) · `RECRUITMENT_STATUS`(진행 중 · 마감)는 목업의 코드 관리 견본(21절 9)에 아직 넣지 않았다. 화면은 `lib/labels.js` 의 `SEASON_STATUS` 로 그린다.

**주소**

```text
신입 (/new-grad, newgrad)                             채용 시즌 목록
 └ 채용 시즌 (/new-grad/seasons/:id, newgrad-season)   그 시즌의 지원자 (처음 탭) / 질문 (?tab=questions) / 면접 일정 (?tab=schedule)
```

- 왼쪽 메뉴 "신입"은 두 주소 모두에서 켜져 있다(`AppShell.vue` 의 `match`).
- 없는 번호이거나 지운 시즌의 주소를 열면 카드 하나에 "채용 시즌을 찾을 수 없습니다" / "지워졌거나 주소가 잘못되었습니다. 채용 시즌 목록에서 다시 골라 주세요."와 파란 "채용 시즌 목록" 단추(404 `SEASON_NOT_FOUND`. 알림은 띄우지 않는다). 그 밖의 읽기 실패는 `LoadFailed`("채용 시즌을 불러오지 못했습니다" + 다시 읽기)와 알림.

**채용 시즌 목록** (`SeasonListPage.vue`. 모양은 지원자 목록과 같다)

- 제목 "신입", 설명 "채용 시즌마다 지원자 정보와 면접 일정을 올립니다. 시즌을 누르면 그 시즌의 지원자와 면접 일정이 나옵니다". 오른쪽 위 파란 **"채용 시즌 등록"**(+ 아이콘).
- 카드 맨 위 도구 줄(왼쪽부터): **상태 셀렉트 박스**(124px. "상태 전체" · 준비 중 · 진행 중 · 마감. 2026-12-14 사용자 지시로 탭에서 바꿨다. 다른 목록의 셀렉트 박스와 같은 `select.input` 이고 검색 칸 앞에 둔다) · 찾기 칸(자리 글 "채용 시즌 이름". 이름에 든 글자로 거른다, 대소문자 무시) · 오른쪽 "n개"(거른 뒤의 수). 둘은 함께 걸리고, 거르기는 화면에서 한다.
- 표의 열(마지막은 화살표 열)

| 열 | 폭 | 내용 | 값이 없을 때 |
|---|---|---|---|
| 채용 시즌 | 남는 폭 | 이름(굵게, 420px에서 말줄임, 전체는 `title`), 아래 흐린 글자 "2026년 하반기 · 공채"(연도 · 반기 · 시즌의 유형. 2026-12-14. 그전에는 지원자가 있는 유형을 모두 적었다) | - |
| 면접 기간 | 210px | 일정의 첫 면접일 ~ 마지막 면접일 "06.03 (수) ~ 06.16 (화)"(인성 · 직무를 합쳐서) | 흐린 "면접 일정 없음" |
| 지원자 | 100px | "450명"(기본사항의 지원자 수) | 흐린 "지원자 없음" |
| 조 · 면접위원 | 150px | "조 180개 · 61명"(인성 조와 직무 조를 합친 수 · 사번마다 한 번 센 면접위원) | 흐린 "조 없음" |
| 상태 | 96px | `StatusBadge`(`SEASON_STATUS`): 준비 중(회색 점. 2026-12-05) · 진행 중(파랑, 점) · 마감(회색). 마감이면 아래 흐린 작은 글자 "12.25까지 보임"(목록에 보이는 마지막 날. 도움말 "마감 후 30일이 지나면 이 목록에서 빠집니다") | - |
| 수정 | 150px | 수정 일시(월.일 (요일) 시:분)와 아래 흐린 수정한 사람 | 자동 마감이 마지막 수정이면 사람 자리에 "자동 마감"(일시는 마감 일시 00:00) |

- 순서: 최근에 만든 시즌이 위(서버가 번호의 거꾸로 준다). 지운 시즌과 **마감 후 30일이 지난 시즌은 나오지 않는다**(서버가 빼고 준다. "상태 전체" · "마감" 모두).
- 상태 셀렉트 박스의 값: "상태 전체"(처음 값) · 준비 중 · 진행 중 · 마감(2026-12-05 준비 중을 더함). 이름 · 순서는 코드 그룹 `RECRUITMENT_STATUS`, 사용을 끈 상태는 빠진다(지금 고른 값이면 남긴다. 2026-12-06). 목록 둘째 줄의 반기 이름은 코드 그룹 `RECRUITMENT_HALF`, 유형 이름은 코드 그룹 `APPLICANT_TYPE` 의 이름이다.
- **"수정"은 시즌 자체를 고친 때(마감)와 그 시즌의 데이터를 고친 때(지원자 파일 · 일정 파일 올리기, 조 고치기, 질문 다시 만들기)를 모두 따른다.** 면접위원이 조 면접에서 질문을 다시 만든 것은 따르지 않는다.
- 줄을 누르거나 Enter를 누르면 그 시즌 화면(지원자 탭)으로 간다. 줄의 도움말 "눌러서 이 채용 시즌의 지원자와 면접 일정 보기".
- 빈 화면: 찾은 것이 없으면 "찾는 채용 시즌이 없습니다" / "검색어나 상태를 바꿔 보세요.", 시즌이 하나도 없으면 "등록된 채용 시즌이 없습니다" / "채용 시즌을 등록한 뒤 그 시즌의 지원자 파일과 면접 일정 파일을 올립니다." + 파란 "채용 시즌 등록". 읽지 못하면 `LoadFailed`.
- 각주(시즌이 있을 때): "진행 중인 시즌을 여러 개 둘 수 있습니다. 시즌은 마지막 면접일 다음 날 자동으로 마감되고, 마감한 시즌은 보기만 할 수 있습니다. 마감 후 30일이 지난 시즌과 지운 시즌은 이 목록에 나오지 않습니다."

**채용 시즌 등록** (`SeasonCreateDialog.vue`, 팝업 제목 "채용 시즌 등록")

- **연도**(셀렉트 박스: 올해 -1 · 올해 · 올해 +1, 처음은 올해) · **상반기 · 하반기**(둘 가운데 하나. 처음은 오늘이 1 ~ 6월이면 상반기, 7 ~ 12월이면 하반기). 반기의 이름 · 순서는 코드 그룹 `RECRUITMENT_HALF`(값은 H1 · H2 고정, 2026-12-06).
- **유형**(2026-12-14 사용자 결정. 반기 아래 줄): 신입 유형 가운데 **하나만** 고른다(같이 고를 수 없다). 모양은 상반기 · 하반기와 같은 묶음 단추(`role="radiogroup"`). 값은 `OPEN` · `INTERN` · `SCHOLARSHIP` 고정, 이름 · 순서 · 사용 여부는 코드 그룹 `APPLICANT_TYPE`(사용을 끈 유형은 나오지 않는다). 처음은 첫 유형(공채). 도움말 "에이전트 관리의 신입 유형 가운데 하나를 고릅니다. 이 시즌에 올리는 지원자는 모두 이 유형으로 보고, 이 유형의 에이전트로 질문을 만듭니다." 등록한 뒤에는 바꾸지 않는다(11절).
- **채용 시즌 이름**: 연도 · 반기 · 유형을 고르면 "2027년 상반기 신입 인턴 채용"처럼 채워 둔다(2026-12-14부터 유형이 들어간다. 같은 반기에 유형마다 시즌을 만들기 때문이다). 직접 고치면 그 뒤로는 연도 · 반기 · 유형을 바꿔도 덮어쓰지 않는다. 앞뒤 빈칸은 뺀다. 도움말 "연도 · 반기 · 유형을 고르면 이름을 채워 둡니다. 고쳐 써도 됩니다(60자까지)."
- 확인(빨간 글자가 도움말 자리에 나온다): 유형이 없으면(사용 중인 신입 유형이 하나도 없을 때) "등록"이 꺼진다 / 비었으면 "채용 시즌 이름을 적어 주세요." / 60자를 넘으면 "60자까지 적을 수 있습니다." / 지우지 않은 시즌과 이름이 같으면 "이미 있는 채용 시즌 이름입니다."(이것은 이름을 고치지 않았어도 바로 보인다. 채워 둔 이름이 이미 있을 때). 확인에 걸리면 "등록"이 꺼진다.
- 각주 "등록하면 그 시즌 화면으로 가서 지원자 파일과 면접 일정 파일을 올립니다. 진행 중인 시즌을 여러 개 둘 수 있습니다."
- 단추 "취소" / 파란 "등록"(보내는 동안 "등록하는 중…", 두 단추가 잠긴다). 이름 칸에서 Enter도 등록이다.
- 등록하면 팝업이 닫히고 알림(초록) "“(이름)”을 등록했습니다. 지원자 파일을 올려 주세요."와 함께 **새 시즌 화면으로 바로 간다.** 새 시즌은 **준비 중**이고 지원자 · 일정이 없다(두 탭 모두 빈 화면에서 시작). **지원자 파일을 처음 올리면 진행 중이 된다**(어느 정보의 파일이든 처음 한 번. 올린 뒤 화면은 시즌 머리를 다시 읽어 배지를 바꾼다. 2026-12-05 사용자 결정).
- 서버 확인: 이름이 없음 400 `SEASON_NAME_REQUIRED`, 60자 넘음 400 `SEASON_NAME_TOO_LONG`, 연도가 2000 ~ 2100 밖 400 `SEASON_YEAR_INVALID`, 반기가 `H1` · `H2` 가 아님 400 `SEASON_HALF_INVALID`, 유형이 없거나 신입 유형이 아님 400 `SEASON_TYPE_INVALID`("유형을 골라 주세요." 2026-12-14), 이름이 겹침 409 `SEASON_NAME_TAKEN`("“(이름)”은 이미 있는 채용 시즌 이름입니다. 다른 이름을 적어 주세요." / 목록에서 빠진 시즌의 이름이면 "“(이름)”은 목록에서 빠진 지난 채용 시즌(마감 후 30일이 지남)의 이름입니다. 다른 이름을 적어 주세요."). 이름은 지우지 않은 시즌끼리 겹치지 않아야 하므로 목록에서 빠진 시즌의 이름도 쓸 수 없다. 실패하면 팝업은 그대로 두고 알림을 띄운다.

**시즌 화면의 머리** (`NewGradHead.vue`. 두 탭 공통)

- 맨 위 "← 채용 시즌 목록"(목록으로).
- 제목은 **시즌 이름**. 그 옆에는 상태 배지만 둔다. **시즌 단추는 맨 윗줄("← 채용 시즌 목록" 줄)의 오른쪽 끝에 테두리 있는 작은 단추(`btn btn-sm`)로 둔다(2026-12-09 사용자 결정 "시안 ②로". 그전에는 상태 배지 바로 옆의 테두리 없는 회색 글자 단추 "마감" · "지우기"였고, 상태 표시처럼 보인다는 지적을 받았다)**: 마감하지 않았으면(준비 중 · 진행 중) **"시즌 마감"**(자물쇠 아이콘. 도움말 "이 채용 시즌을 마감합니다. 마감하면 보기만 할 수 있습니다"), 그리고 늘 **"시즌 지우기"**(휴지통 아이콘). 마감한 시즌에는 "시즌 지우기"만 남는다. 두 탭에서 같은 자리다. 확인 팝업의 제목과 단추("마감" · "지우기")는 그대로다. **"다시 열기"는 없다**(2026-12-05 사용자 결정. 마감은 되돌리지 않는다). 설명 줄은 시즌의 유형으로 시작한다: "**인턴** 지원자 정보를 올려 목록을 만들고, 면접 일정을 올립니다"(유형 이름은 진한 글자. 2026-12-14. 시즌에 유형이 없으면 "신입 지원자 정보를 …"). 탭 줄은 지원자 · 질문 · 면접 일정 셋이다(2026-12-14. 그전에는 "지원자 · 질문"과 "면접 일정"). 탭을 옮겨도 시즌 주소는 그대로다.
- 마감한 시즌이면 탭 줄 아래에 왼쪽 세로선 한 줄. 세 부분을 잇는다.
  - 마감: 손으로 마감했으면 "마감한 채용 시즌입니다(12.03 (목) 14:28 · 김서연). 보기만 할 수 있습니다.", 자동 마감이면 "마감한 채용 시즌입니다(11.25 (수) 마지막 면접일 다음 날 자동 마감). 보기만 할 수 있습니다." 사람은 **수정아이디**(`updatedBy`)다(마감한 사람 칸은 따로 두지 않는다. 마감한 뒤에는 고칠 수 없어 마지막 수정이 곧 마감이다. 2026-12-05).
  - "채용 시즌 목록에는 12.25 (금)까지 보이고, 그 뒤에는 빠집니다."
- 시즌을 읽은 뒤에 탭을 그린다(읽는 동안은 회색 막대 넷). 시즌 · 마감 여부 · 확인 창 열기를 `provide('ngSeason')` 로 탭에 준다.

**마감 · 지우기** (확인 창 `ConfirmDialog`. `NewGradPage.vue`)

- **마감**: 제목 "채용 시즌을 마감할까요?", 단추 "마감".
  - 본문: "(이름)을 마감하면 보기만 할 수 있습니다. 지원자 파일 · 일정 파일 올리기, 조 고치기, 질문 다시 만들기가 막히고, 면접위원 화면에서도 이 시즌의 조가 빠집니다." / (면접일이 오늘이거나 뒤인 지원자가 있으면 주황 왼쪽 세로선) "아직 면접이 남은 지원자가 n명 있습니다(마지막 면접일 12.15 (화))." / "마감한 뒤에는 되돌릴 수 없습니다. 마감하지 않아도 마지막 면접일(12.15 (화)) 다음 날 자동으로 마감됩니다. 마감 후 30일이 지나면 채용 시즌 목록에서 빠집니다."(가운데 문장은 면접 일정이 있을 때만)
  - 마감하면 알림 "“(이름)”을 마감했습니다. 이제 보기만 할 수 있습니다." 예약해 둔 "모두 다시 만들기"(이 절 9)는 없어진다. 면접위원 권한을 다시 계산한다(아래 "면접위원 쪽").
- ~~**다시 열기**~~: 2026-12-05 사용자 결정으로 없앴다(경로 `/reopen`, 오류 `SEASON_ALREADY_OPEN` · `SEASON_REOPEN_ENDED`, 값 `reopenable` 도 함께).
- **지우기**: 제목 "채용 시즌을 지울까요?", 빨간 단추 "지우기". 준비 중 · 진행 중 · 마감 어느 쪽이든 지울 수 있다.
  - 본문: "(이름)과 그 아래의 지원자 n명, 면접 일정(조 n개 · 면접위원 n명), 질문과 사전 리포트를 함께 지웁니다. 지운 시즌은 목록과 면접위원 화면 어디에도 나오지 않고, 이 화면에서 되돌릴 수 없습니다." / (면접이 남은 지원자가 있으면 빨간 왼쪽 세로선) "아직 면접이 남은 지원자가 n명 있습니다(마지막 면접일 …). 지우면 면접위원도 이 조를 볼 수 없습니다." / 흐린 각주 "기록은 실제로 지우지 않고 삭제 표시로 남깁니다. 면접위원이 이미 받은 권한은 만료일까지 그대로입니다."
  - 지우면 알림 "“(이름)”을 지웠습니다. 그 아래 지원자 · 면접 일정 · 질문도 함께 지웠습니다."와 함께 목록으로 간다.
- 세 창 모두 보내는 동안 단추가 잠긴다. 실패하면 알림. 다른 관리자가 먼저 마감했으면(409 `SEASON_ALREADY_CLOSED` "이미 마감한 채용 시즌입니다. 화면을 새로 읽어 주세요.") 알림 뒤에 시즌을 다시 읽는다.

**자동 마감과 목록에서 빠지기**(2026-12-03 사용자 결정)

- **자동 마감**: 그 시즌의 **마지막 면접일**(인성 · 직무 조를 합쳐 가장 늦은 면접일) **다음 날 0시**에 진행 중(준비 중이어도) → 마감으로 바뀐다. 실제로는 매일 0시의 자동 작업이 한다. 마감 일시 = 마지막 면접일 다음 날 0시, 수정아이디 = 없음(`updatedBy` null = 자동 마감). 면접 일정이 없는 시즌은 자동으로 마감되지 않는다. 마감하면 손으로 마감할 때와 같이 예약해 둔 "모두 다시 만들기"가 없어지고 면접위원 권한을 다시 계산한다.
- 관리자가 마지막 면접일 전에 손으로 마감할 수도 있다(그대로). 마감은 되돌리지 않는다.
- **목록에서 빠지기**: 마감한 시즌은 **마감한 날 + 30일까지** 목록에 보이고 그다음 날부터 빠진다(예: 11.25 마감 → 12.25까지 보임, 12.26부터 빠짐). 손으로 마감한 시즌도 같다. 마감한 날은 마감 일시의 날짜다.
- 목록에서 빠진 시즌은 **지운 것이 아니다**: 데이터는 그대로이고, 주소(`/new-grad/seasons/:id`)로 열면 보기만 할 수 있다. 다시 볼 화면(지난 시즌 목록)은 없다(12절).

**마감한 시즌에서 꺼지는 것** (보는 것은 모두 된다. 질문 엑셀 · 일정 엑셀 내려받기도 된다)

| 탭 | 꺼지는 것 |
|---|---|
| 지원자 · 질문(2026-12-14부터 지원자 탭 · 질문 탭으로 나뉨. 막히는 것은 같다) | "지원자 파일 올리기"(제목 줄 · 빈 화면 모두. 제목 줄 단추의 도움말 "마감한 채용 시즌이라 올릴 수 없습니다"), "질문 n명 다시 만들기"(단추가 없다), 줄의 "다시 만들기"(없다). 빈 화면의 안내는 "마감한 채용 시즌이라 지원자 파일을 올릴 수 없습니다." 지원자 팝업의 질문은 면접 종류마다 잠김(`locked`)으로 와서 다시 만들기 · 고른 질문 다시 만들기가 없다 |
| 면접 일정 | "일정 파일 올리기"(제목 줄 · 빈 화면), 조 고치기(고른 조 머리에 자물쇠 "마감한 채용 시즌이라 고칠 수 없습니다", 조를 고치는 부분 `GroupEditor` 가 나오지 않는다), 조가 없는 지원자를 조에 넣는 셀렉트 박스 |

- 서버도 막는다: 마감한 시즌의 주소로 GET이 아닌 요청이 오면(시즌의 지우기는 빼고) 409 `SEASON_CLOSED` "마감한 채용 시즌입니다. 보기만 할 수 있습니다." 저녁 자동 생성 · 예약한 다시 만들기도 마감한 시즌에는 돌지 않는다.

**API** (모두 명세에 없는 제안. 관리자가 아니면 403)

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/new-grad/seasons` | 지우지 않았고 목록에서 빠지지 않은(마감 후 30일 안) 시즌 `{ items[season] }`. 최근에 만든 것부터 |
| POST | `/new-grad/seasons` | 등록. 보내는 값 `{ name(60자까지), year, half(H1 · H2), applicantType(OPEN · INTERN · SCHOLARSHIP 가운데 하나. 2026-12-14) }`. 답은 `season`. 오류는 위 "채용 시즌 등록" |
| GET | `/new-grad/seasons/:id` | 시즌 하나 `season`. 지웠거나 없으면 404 `SEASON_NOT_FOUND` "채용 시즌을 찾을 수 없습니다. 지워졌을 수 있습니다. 목록을 새로 읽어 주세요." |
| POST | `/new-grad/seasons/:id/close` | 마감(준비 중 · 진행 중에서). 답은 `season`. 이미 마감이면 409 `SEASON_ALREADY_CLOSED`. 되돌리는 경로는 없다(2026-12-05) |
| DELETE | `/new-grad/seasons/:id` | 지우기(삭제 표시). 답 `{ id }` |
| (여러 개) | `/new-grad/seasons/:id/…` | 이 절 6)의 모든 경로가 이 아래에 붙는다(예 `/new-grad/seasons/NGR2026090100000002/applicants`. 시즌 ID는 글자 `NGR…`, 2026-12-05). 화면은 `api/index.js` 의 `setNewGradSeason(시즌 ID)` 로 시즌을 알려 두고 `newGradApi` 를 그대로 부른다 |

```text
season: { id, name, year, half(H1|H2), halfName(상반기|하반기), applicantType(OPEN|INTERN|SCHOLARSHIP. 시즌 지원자 모두의 유형. 2026-12-14), status(READY 준비 중|OPEN 진행 중|CLOSED 마감),
          closedAt, autoClosed(자동 마감인가 = 마감했고 updatedBy 가 null), listUntil(목록에 보이는 마지막 날 YYYY-MM-DD. 마감이 아니면 null),
          createdAt, createdBy, updatedAt, updatedBy(마감한 시즌이면 마감한 사람. 자동 마감이면 null),   // closedBy · reopenable 은 2026-12-05에 뺐다
          applicants(지원자 수),   // applicantTypes[지원자가 있는 유형] 은 2026-12-14에 뺐다(시즌의 applicantType 하나로)
          groups(조 수. 인성 + 직무), interviewers(조에 든 면접위원 수. 사번마다 한 번),
          firstDate, lastDate(YYYY-MM-DD | null), upcomingApplicants(면접일이 오늘이거나 뒤인 지원자 수) }
```

**면접위원 쪽** (22절)

- 면접위원의 신입 화면은 **마감하지 않은 시즌**(준비 중 · 진행 중)의 조를 모두 모아 보인다(여러 시즌에 조가 있으면 함께, 날짜순). 마감하거나 지운 시즌의 조는 바로 빠진다.
- 조의 열쇠는 "시즌:면접 종류:조"다. 조 면접 주소는 `/interviewer/new-grad/groups/:season/:kind/:code`.
- 면접위원 권한(21절 2)은 마감하지 않은 시즌의 일정으로 계산한다. 마감 · 지우기 때 다시 계산한다. 이미 받은 권한은 거두지 않고 앞서 정해진 만료일에 거둔다.

**견본** (`mocks/server.js` 의 `ensureSeasons`)

- 2026년 상반기 신입 공채 채용(`NGR2026030200000001`. 유형 공채): 지원자 450명과 일정 네 칸. 면접일은 지금 견본의 면접일에서 26주(182일) 앞으로 옮긴 날이다(요일이 같다). 마지막 면접일 다음 날 **자동 마감**했고, 마감 후 30일이 지나 **목록에 나오지 않는다**(주소 `#/new-grad/seasons/1` 로는 열린다).
- 2026년 하반기 신입 인턴 채용(`NGR2026091500000003`. 2026-12-03 더함. 유형 인턴. 2026-12-14 전 이름 "2026년 하반기 신입 추가 채용"): 같은 견본을 3주(21일) 앞으로 옮겼다. 자동 마감했고 아직 30일이 안 되어 목록에 "마감"으로 보인다. 질문은 모두 만들어진 상태로 보인다.
- 2026년 하반기 신입 공채 채용(`NGR2026090100000002`. 유형 공채): **진행 중**(마지막 면접일이 앞으로라 자동 마감되지 않는다). 예전에 신입 메뉴 하나에 있던 견본(지원자 · 일정)이 모두 이 시즌의 것이다. 면접위원 화면의 조도 이 시즌의 것이다.
- 등록자 · 수정자는 처음 관리자(김서연)다.

## 19. 경력 (`/experienced`, `features/experienced/`)

> **2026-11-30**: 개발팀 v2 화면을 가져와 이 절의 일부가 바뀌었다. 바뀐 것은 23절에 있고, 어긋나면 23절이 먼저다.

경력 지원자 정보를 채용 시스템에서 **API로 가져와** 보는 화면이다. 면접 일정도 그때 함께 들어온다. 면접이 끝나면 AI 리포트와 메일 발송이 어떻게 됐는지 여기서 본다. 관리자만 쓴다. 신입 화면(18절)과 같은 틀이고, 다른 점은 엑셀을 올리지 않는다는 것이다. (2026-11-26 · 27 사용자 결정)

### 1) 구조와 주소

```text
경력 (/experienced)
 ├ 지원자 · 질문 (탭 없음 = 처음)        API로 지원자 정보를 가져옴 → 지원자 목록
 ├ 면접 일정 (?tab=schedule)            지원자 정보와 함께 들어온 면접 일정을 날짜별로 본다(보기만)
 └ 면접 평가 (?tab=report)              끝난 면접마다 AI 리포트 · 메일 발송 작업의 상태 → 줄을 누르면 상세 팝업
```

- 머리(세 탭 공통, `ExperiencedHead.vue`): 제목 "경력", 설명 "채용 시스템에서 경력 지원자 정보와 면접 일정을 가져오고, 면접이 끝나면 AI 리포트와 메일 발송을 확인합니다", 그 아래 탭 줄(지원자 · 질문 — 사람 아이콘, 면접 일정 — 달력 아이콘, 면접 평가 — 문서 아이콘), 오른쪽 위에 그 탭의 주요 단추. 신입의 머리와 같은 모양이다.
- 탭은 주소의 `?tab=` 에 남긴다. 모르는 값이면 지원자 · 질문 탭이다.
- **면접 평가 탭에는 평가 입력이 없다.** 끝난 면접마다 AI 리포트가 만들어졌는지, 면접위원에게 메일이 갔는지만 본다(4차 미팅: 시스템 안의 평가 기능은 신입 · 경력 모두 제외, AI 요약 리포트는 유지 · 면접이 끝나면 메일 발송). 점수 · 등급 · 합격 여부를 넣는 곳이 없다.
- 면접위원이 이 주소를 열면 자기 처음 화면(`/`)으로 간다(`meta.admin`).
- 파일: `ExperiencedPage.vue`(탭 고르기), `ExperiencedHead.vue`, `ApplicantsTab.vue`, `ScheduleTab.vue`, `ReportTab.vue`, `ReportDialog.vue`.

### 2) 지원자 · 질문 탭 (`ApplicantsTab.vue`)

채용 시스템에서 지원자 정보를 가져오고, 가져온 지원자를 목록으로 본다. 목록에서 지원자마다 **면접 질문이 제대로 만들어졌는지** 보고 필요한 지원자만 다시 만든다. 이 부분은 신입 탭과 같은 부품 · 같은 규칙이다(18절 9). 경력은 여기에 **첨부파일의 글자가 제대로 추출됐는지** 보고 다시 추출하는 것이 더 있다(이 절 11).

- 오른쪽 위 **"지원자 정보 가져오기"**(돌아가는 화살표 아이콘. 가져온 지원자가 없으면 파란 주요 단추). 누르면 "가져오는 중…"으로 바뀌고 꺼진다(아이콘이 돈다). 끝나면 알림 "지원자 정보를 가져왔습니다. 지원자 60명 (새 지원자 60명), 면접 일정 113건." — 새 지원자가 없으면 괄호가 빠진다. 실패하면 빨간 알림을 띄우고 앞의 내용은 그대로 둔다.
  - 가져오면 경력 지원자 DB의 **테이블 7개**(17절)와 **면접 일정**이 한 번에 채워진다. 정보마다 따로 가져오지 않는다. 면접 일정은 받은 DB 구조에 없는 제안 값이다(이 절 7).
  - 가져올 때 면접마다 리포트 · 메일 작업의 견본도 다시 정한다(이 절 6).
  - 가져온 뒤 목록은 첫 쪽부터 다시 읽는다.
- "지원자 정보 가져오기" 왼쪽에, 질문에 확인이 필요한 지원자가 있으면 **"질문 n명 다시 만들기"**(신입 탭과 같은 단추. 18절 9), 첨부파일에 확인이 필요한 지원자가 있으면 **"첨부파일 n명 다시 추출"**(이 절 11). 제목 아래 **숫자 줄**: 지원자 · 질문 정상 · **질문 확인 필요** · **첨부파일 확인 필요**(1명 이상이면 빨강) · 질문 만드는 중 · 첨부파일 추출 중(뒤의 둘은 있을 때만. 파랑).
- 다시 가져올 때 **면접일이 지난 지원자의 정보는 그대로 둔다**(18절 10). 그런 지원자가 있으면 알림 끝에 "면접일이 지난 21명은 그대로 두었습니다."가 붙는다.
- 왼쪽 카드 **지원자 목록**
  - 도구 줄(왼쪽부터): **유형 셀렉트 박스**(150px. "유형 전체" · 신입박사 · 기업경력 · 기업경력+박사 · 기업경력+석사. 2026-12-03 사용자 지시로 탭에서 바꿨고, 신입 지원자 목록처럼 검색 칸 앞에 둔다. 고르는 즉시 서버가 걸러 첫 쪽부터 다시 읽는다. 다른 화면과 같은 `select.input`), 검색("이름 또는 지원자ID". 서버가 거른다), **"확인 필요만 n"** 단추(경력은 질문이나 첨부파일 가운데 하나라도 확인이 필요한 지원자. n은 그 사람 수), 오른쪽에 "n명"(검색 · 유형 · 확인 필요만에 맞는 사람 수). **지원부서로 거르는 고르기는 없다**(2026-11-27 사용자 지시로 지움. 지원부서는 목록의 "유형 · 지원부서" 칸에서 본다. 면접 일정 탭의 지원부서 고르기는 그대로다). 도구 줄은 1440px에서 한 줄에 들어간다.
  - 표 열:

| 열 | 내용 |
|---|---|
| 지원자 | 이름(굵게. 면접일이 지난 지원자는 옆에 작은 자물쇠 — 18절 10), 아래 지원자ID(흐리게). 폭 128px |
| 유형 · 지원부서 | 유형(신입박사 …), 아래 지원부서명(흐리게, 184px를 넘으면 말줄임). 폭 200px(2026-12-03 디자인 점검으로 넓힘) |
| 학력 · 대표 경력 | 최종 학력 "(구분) · (전공)"(석박사통합이면 "박사(석박사통합) · 전공"), 아래 대표 경력 "(기업명) · (직무)"와 재직 중이면 " (재직 중)"(흐리게). 학력이 없으면 흐린 "학력 없음", 근무경력이 없으면 흐린 "근무경력 없음". 두 줄 모두 204px를 넘으면 말줄임. 폭 220px(2026-12-03 디자인 점검으로 넓힘) |
| 가져온 정보 | "5 / 6가지"(나머지 여섯 정보 가운데 그 지원자의 줄이 있는 것의 수), 아래 흐리게 "1가지 없음" / "모두 있음". 마우스를 올리면 "학력 1 · 근무 2 · … (없음: 연구)". 폭 88px |
| 첨부파일 | 추출 결과 배지 하나(`AttachmentBadge.vue`): 모두 정상이면 초록 "3개"(파일 수), 확인이 필요한 파일이 있으면 "확인 1"(그 수. 실패가 섞여 있으면 빨강, 글자 적음뿐이면 주황), 추출 중이면 파랑 "추출 중". 첨부파일이 없으면 흐린 "첨부 없음". 마우스를 올리면 "첨부파일 3개: 정상 2 · 글자 적음 1 · (까닭)". 폭 88px(이 절 11) |
| 질문 | 면접 종류마다 생성 결과 배지, 잠겼으면 자물쇠. 확인이 필요하면 아래에 "다시 만들기". 남는 폭(18절 9) |
| (화살표) | 줄을 누르면 지원자 팝업이 뜬다는 표시. 폭 36px |

  - 최종 학력 = 학력 가운데 최종학력이 Y인 줄(없으면 마지막 줄). 대표 경력 = 근무경력 가운데 대표경력이 Y인 줄(없으면 마지막 줄).
  - 한 쪽에 50명. 표 아래 "1–50 / 60명"과 쪽 넘기기(`Pager.vue`).
  - 표 아래 글: "‘지원자 기본’에 있는 지원자가 목록에 나옵니다. ‘가져온 정보’는 나머지 여섯 정보 가운데 그 지원자의 줄이 있는 정보의 수입니다(마우스를 올리면 줄 수가 보입니다). 대표 경력은 근무경력 가운데 대표경력으로 표시된 줄입니다. ‘첨부파일’은 글자를 추출한 첨부파일의 수이고, 잘못 추출된 파일이 있으면 ‘확인 n’으로 나옵니다. ‘질문’은 면접 종류마다 만들어진 질문의 수이고, 지원자를 누르면 사전 리포트와 질문, 첨부파일에서 추출된 글이 보입니다."
  - 빈 화면: 가져온 적이 없으면 "가져온 지원자가 없습니다 / 지원자 정보 가져오기를 눌러 채용 시스템에서 경력 지원자 정보를 가져와 주세요."와 단추. 검색 · 유형에 맞는 사람이 없으면 "찾는 지원자가 없습니다 / 이름이나 지원자ID, 유형을 다시 확인해 주세요." "확인 필요만"만 켰는데 없으면 "확인이 필요한 지원자가 없습니다 / 모든 지원자의 질문이 정상적으로 만들어졌고, 첨부파일의 글자도 모두 추출됐습니다."
  - **줄을 누르면(Enter 로도) 지원자 팝업**이 뜬다(18절 9). 줄의 도움말 "눌러서 사전 리포트와 면접 질문, 첨부파일 보기".
- 배치:화면 폭이 1400px 이상이면 왼쪽 목록 + 오른쪽 380px 카드로 나란히 놓고, 그보다 좁으면 오른쪽 카드를 목록 아래로 내린다(목록의 열이 넓어 좁은 칸에서는 표가 찌그러진다. 다른 화면은 1024px부터 나란히 놓는다). 접수번호 · 지원자ID는 줄바꿈하지 않는다.
- 오른쪽 카드 **"면접 질문"**(지원자가 있을 때. 18절 9), 그 아래 **"첨부파일 추출"**(지원자가 있을 때. 이 절 11), 그 아래 **"가져온 지원자 정보"**(머리 오른쪽 "8가지")
  - 상태 한 줄: 초록 "지원자 n명의 정보를 가져왔습니다" / 회색 "아직 가져온 적이 없습니다" / 가져오는 동안 "채용 시스템에서 가져오는 중입니다…"
  - 설명: "경력 지원자 정보는 엑셀로 올리지 않고 채용 시스템에서 가져옵니다. 면접 일정도 함께 들어옵니다. 지원자는 지원자ID로 찾습니다."
  - 기록 상자: 정보 여덟 줄(지원자 기본, 학력, 근무경력, 연구경력, 어학자격, 면담/지원활동, 첨부파일, 면접 일정) — 오른쪽에 "n건"(가져오기 전에는 흐린 "가져오지 않음").
  - "마지막으로 가져온 때 11.26 (목) 18:40 · 김서연"(가져온 적이 있을 때).
  - 각주: "다시 가져오면 채용 시스템의 지금 내용으로 바뀝니다. 면접일이 지난 지원자(이름 옆 자물쇠)의 정보는 바뀌지 않습니다. 이 화면에서는 지원자 정보를 고치지 않습니다."
- 유형은 우리 칸 `applicant_type` 이고 값은 유형의 고유키다(`PHD` 신입박사, `CAREER` 기업경력, `CAREER_PHD` 기업경력+박사, `CAREER_MASTER` 기업경력+석사. 15절 1). **2026-12-05부터 채용 시스템의 경력유형(`career_type`)을 받지 않고, 서버가 처음 받을 때 학력 · 근무경력으로 정한다**(DB experienced-db.md 2절 3번, `server.js` `expTypeFrom`):
  - 근무경력 있음: 박사 졸업 있음 → 기업경력+박사, 석사 졸업 있음 → 기업경력+석사, 둘 다 없음 → 기업경력. 근무경력 없음: 박사 졸업 있음 → 신입박사, 없음 → **유형 없음**(NULL).
  - 학위는 그 구분의 줄이 있고 졸업여부가 "졸업"이어야 인정한다(수료 · 재학 · 중퇴는 아님). 석박사통합은 박사로 본다. 근무경력은 줄이 하나라도 있으면 있음(연구경력은 아님).
  - 유형 없음: 목록의 유형 칸에 흐린 "유형 없음", 질문 칸에 흐린 "유형이 없어 만들지 않음". 유형 고르기에 "유형 없음"(`applicantType=NONE`). 오른쪽 "가져온 지원자 정보" 카드에 주황 세로선 "유형을 정할 수 없는 지원자 n명이 있습니다. 학력 · 근무경력이 어느 유형에도 맞지 않아 질문을 만들지 않고, 면접 일정도 에이전트에 맞추지 않습니다." 다른 탭 · 팝업의 유형 글자도 "유형 없음".
  - 견본: EX-2026-0019(박사 수료 · 석사 졸업 · 근무경력 → 기업경력+석사), EX-2026-0023(박사 수료 · 근무경력 없음 → 유형 없음).
- 성별, 채용담당자코드, 데이터기준일은 가져오지만 목록에 내지 않는다. 병역 · 국적은 블라인드 칸이라 저장하지 않는다(2026-12-04 DB 대조 점검 C-2. 전에는 가져와 두었다).

### 3) 면접 일정 탭 (`ScheduleTab.vue`)

지원자 정보를 가져올 때 채용 시스템에서 함께 들어온 면접 일정을 날짜별로 본다. **보기만 한다.** 이 탭에는 가져오기 단추가 없다(가져오기는 지원자 · 질문 탭에서 한 번에 한다).

- 숫자 줄(가져온 뒤에만): **면접 일정**(건), **면접일**(일. 일정이 있는 날의 수), **일정이 없는 지원자**(명. 1명 이상이면 주황).
- 왼쪽 카드
  - 도구 줄: 검색 "이름 또는 지원자ID"(서버가 거른다), 오른쪽 "n건"(지금 보이는 일정 수). 지원부서 고르기는 2026-11-27 사용자 지시로 지웠다.
  - 그 아래 한 줄: **면접일 탭** — 전체 + 날짜들("11.24 (화)", 오늘이면 "11.27 (금) 오늘"). **들어오면 오늘 날짜 탭이 골라져 있다**(오늘 면접이 없으면 전체. 오늘은 단말의 날짜. 2026-11-27 사용자 지시). 검색에 맞는 일정이 있는 날만 나온다. 날이 많아 넘치면 옆으로 민다. 고른 날이 거른 뒤에 없어지면 전체로 돌아간다.
  - 표: 날짜마다 회색 머리 줄 "11월 24일 (화) 14건", 그 아래 그날의 일정(시작 시각 → 장소 순).

| 열 | 내용 |
|---|---|
| 시간 | "09:00 ~ 10:00". 폭 120px |
| 지원자 | 이름(굵게), 아래 지원자ID(흐리게). 폭 150px |
| 면접 | 면접 종류(직무 면접 / 인성 면접), 아래 유형(흐리게). 폭 130px |
| 장소 | 건물 · 호실 "A동 301호". 폭 110px |
| 면접위원 | 이름 배지(셋까지, 넘으면 "+n"). 남는 폭 |
| 상태 | 배지: 예정(파랑) / 진행 중(빨강) / 완료(초록). 폭 90px |

  - 끝난 면접의 줄은 흐리게 보인다. 줄을 눌러도 열리는 것이 없다.
  - 표 아래 글: "면접 일정은 채용 시스템에 등록된 그대로 보여 줍니다. 이 화면에서는 고칠 수 없습니다. 끝난 면접은 흐리게 보이고, AI 리포트와 메일 발송은 면접 평가 탭에서 봅니다."
  - 빈 화면: 가져온 적이 없으면 "가져온 면접 일정이 없습니다 / 지원자 · 질문 탭에서 지원자 정보를 가져오면 면접 일정이 함께 들어옵니다."와 단추 **"지원자 정보 가져오러 가기"**(지원자 · 질문 탭으로 간다). 거른 결과가 없으면 "찾는 면접 일정이 없습니다 / 이름이나 지원자ID, 면접일을 다시 확인해 주세요." 가져왔는데 일정이 하나도 없으면 "채용 시스템에 등록된 면접 일정이 없습니다 / 채용 시스템에 일정을 등록한 뒤 지원자 정보를 다시 가져와 주세요."
- 오른쪽 카드 **"채용 시스템에서 가져온 일정"**(머리 오른쪽 "n건"): 상태 한 줄(초록 "지원자 n명의 면접 일정을 가져왔습니다" / 회색 "아직 가져온 적이 없습니다"), 설명 "경력은 지원자 정보를 가져올 때 채용 시스템에 등록된 면접 일정(면접일, 시간, 장소, 면접위원)도 함께 가져옵니다. 일정을 바꾸려면 채용 시스템에서 고친 뒤 지원자 · 질문 탭에서 다시 가져옵니다.", 기록 상자(직무 면접 n건, 인성 면접 n건), 방패 아이콘과 "면접위원 n명에게 권한을 주었습니다. 만료일은 각자 마지막 면접일 + 3일입니다."(n = 일정에 든 면접위원 수 `interviewerCount`. 21절 2), "마지막으로 가져온 때 … · (사람)", 각주 "면접의 상태(예정 · 진행 중 · 완료)는 면접 시간으로 정합니다."
- 오른쪽 카드 **"일정이 없는 지원자"**(있을 때만. 머리 오른쪽 주황 "n명"): 지원자마다 이름 · 지원자ID, 아래 "유형 · 지원부서". 각주 "채용 시스템에 면접 일정이 아직 등록되지 않은 지원자입니다. 등록한 뒤 지원자 정보를 다시 가져와 주세요."
- 면접의 상태: 면접 방에서 "면접 종료"를 눌렀으면 완료(`DONE`), "면접 시작"을 눌렀으면 진행 중(`IN_PROGRESS`). 아무도 누르지 않은 면접은 면접 시간으로 정한다 — 끝 시각이 지났으면 완료, 시작 시각이 지났으면 진행 중, 아니면 예정(`SCHEDULED`). 서버가 지금 시각으로 정해서 준다(22절 10의 "면접의 상태").
- 배치는 지원자 · 질문 탭과 같다(1400px보다 좁으면 오른쪽 카드가 아래로).

### 4) AI 리포트 탭 (`ReportTab.vue`. 2026-12-05 전 이름 "면접 평가")

면접이 끝난 건마다 **AI 리포트가 만들어졌는지, 면접위원에게 메일이 갔는지** 본다. 보기만 하고, 다시 만들기 · 다시 보내기 단추는 없다(이 절 6).

- 목록에 나오는 것: **끝난 면접**(상태가 완료인 면접). 한 줄이 면접 한 건이다. 지원자 한 명이 직무 · 인성 두 건을 봤으면 두 줄이 나온다. 가장 최근에 끝난 면접이 위다.
- 숫자 줄(가져온 지원자가 있을 때): **끝난 면접**(건), **AI 리포트**(만들어진 건. 모두면 초록), **메일 발송 완료**(면접위원 모두에게 간 건. 모두면 초록), **진행 중**(건), **확인 필요**(건. 1건 이상이면 빨강).
- 왼쪽 카드
  - 도구 줄: 검색 "이름 또는 지원자ID", 상태 탭(전체 / 확인 필요 / 진행 중 / 완료), 오른쪽 "n건". 서버가 거른다.
  - 표 열:

| 열 | 내용 |
|---|---|
| 지원자 | 이름(굵게), 아래 지원자ID(흐리게). 폭 150px |
| 면접 | "면접 종류 · 유형", 아래 면접 시작 "11.26 (목) 16:30"(흐리게). 폭 190px |
| AI 리포트 | 배지: 대기(회색) / 만드는 중(파랑) / 다시 시도 예정(주황) / 만들어짐(초록) / 실패(빨강). 옆에 작은 글 — 다시 시도 예정이면 "06:08에 다시 시도", 두 번째부터 만드는 중이면 "2번째 시도", 실패면 "3번 모두 실패". 폭 230px |
| 메일 발송 | (2026-12-03 디자인 점검으로 열 제목과 값 앞의 화살표를 뺐다) "3 / 3명 발송". 모두 실패한 메일이 있으면 빨간 "실패 n", 다시 시도 중인 메일이 있으면 주황 "다시 시도 n". 리포트가 아직 없고 보낸 메일도 없으면 흐린 "리포트를 기다리는 중". 남는 폭 |
| 상태 | 배지: 완료(초록) / 진행 중(파랑) / 확인 필요(빨강). 폭 110px |
| (화살표) | 줄을 누르면 상세 팝업 |

  - 상태의 뜻: **확인 필요** = 정한 횟수를 모두 실패한 작업이 하나라도 있다(리포트든 메일이든). **완료** = 리포트가 만들어졌고 면접위원 모두에게 메일이 갔다. **진행 중** = 그 밖(만드는 중, 보내는 중, 다시 시도를 기다리는 중). **리포트 없음** = 리포트를 만들지 않는 면접(이 절 6). 이 줄은 AI 리포트 칸에 회색 "만들지 않음"과 이유("면접 AI 사용 여부 N" / "에이전트 사용 여부 N" / "맞는 에이전트 없음"), 메일 발송 칸에 "보내지 않음"이 나온다. 상태 탭 넷 가운데 "전체"에만 나오고, 숫자 줄에서는 "끝난 면접"에만 들어간다.
  - 한 쪽에 50건, 표 아래 쪽 넘기기. 표 아래 글 "끝난 면접이 한 줄씩 나옵니다(가장 최근에 끝난 면접이 위). 줄을 누르면 리포트 내용과 면접위원별 메일 발송을 볼 수 있습니다."
  - 진행 중인 것이 있으면 **5초마다 목록을 다시 읽는다.** 그래서 화면을 열어 두면 다시 시도 예정 → 만드는 중 → 만들어짐으로 저절로 바뀐다.
  - 빈 화면: 거른 결과가 없으면 "찾는 면접이 없습니다 / 이름이나 지원자ID, 상태를 다시 확인해 주세요." 가져온 지원자가 없으면 "가져온 지원자가 없습니다 / 지원자 · 질문 탭에서 지원자 정보를 가져오면 면접 일정이 함께 들어오고, 면접이 끝나면 여기에 나옵니다." 끝난 면접이 없으면 "끝난 면접이 없습니다 / 면접이 끝나면 AI 리포트를 만들고 면접위원에게 메일로 보냅니다. 그 진행이 여기에 나옵니다."
- 오른쪽 카드 **"면접이 끝나면 자동으로 하는 일"**
  - 상태 한 줄: 빨강 "확인이 필요한 면접이 n건 있습니다" / (없으면) 파랑 "n건을 처리하고 있습니다" / (없으면) 초록 "끝난 면접 n건의 리포트와 메일이 모두 끝났습니다" / 회색 "아직 끝난 면접이 없습니다".
  - 설명 "면접이 끝나면 시스템이 AI 리포트를 만들고, 만들어지면 그 면접의 면접위원에게 메일로 보냅니다. 이 화면에서 따로 누를 것은 없습니다."
  - 기록 상자(순서 셋): 1 면접 종료 "면접 시간이 지나면 끝난 면접이 됩니다." / 2 AI 리포트 만들기 "그 면접의 에이전트가 정한 리포트 항목으로 만듭니다." / 3 면접위원에게 메일 보내기 "면접위원마다 한 통씩 보냅니다."
  - 각주 "만들기나 보내기에 실패하면 시스템이 자동으로 다시 시도합니다. 세 번 모두 실패하면 ‘확인 필요’로 남습니다. 점수나 합격 여부는 이 시스템에 입력하지 않습니다."

### 5) AI 리포트 상세 팝업 (`ReportDialog.vue`)

목록의 줄을 누르면 뜬다. 넓은 팝업(최대 1080px), 제목 "AI 리포트"(2026-12-05 전 "면접 평가"). Esc와 바깥을 누르면 닫히고, 아래 단추는 **"닫기"** 하나다. 진행 중인 면접이면 **3초마다 다시 읽어** 저절로 바뀐다.

- **머리**: 첫 글자 타일, 이름, 구분 배지(경력), "유형 · 면접 종류", 아래 "지원부서 · 지원자ID". 오른쪽에 상태 배지(완료 / 진행 중 / 확인 필요).
- **흐름 세 칸**: "1 · 면접 종료"(끝난 때, 아래 "시작 ~ 끝 · 장소") / "2 · AI 리포트"(상태 배지와 만든 때, 아래 "시도 n번" 또는 "아직 시작하지 않음") / "3 · 메일 발송"("n / m명 발송", 실패가 있으면 빨간 "실패 n", 아래 "리포트가 만들어지면 보냅니다").
- **왼쪽 "AI 리포트"**(머리 오른쪽 상태 배지)
  - 본문은 공통 부품 `components/AiReportView.vue` 가 그린다(면접위원의 면접 후 화면과 같은 모양. 22절 6).
  - 상태에 따른 안내: 대기 "아직 만들기 시작하지 않았습니다." / 만드는 중 "리포트를 만드는 중입니다 (n번째 시도). 끝나면 이 화면이 저절로 바뀝니다." / 다시 시도 예정 — 주황 상자 "n번 시도했지만 리포트를 만들지 못했습니다: (이유) hh:mm에 다시 시도합니다(n / 3번째)." / 실패 — 빨간 상자 "3번 시도했지만 리포트를 만들지 못했습니다: (이유) 더 시도하지 않습니다. 관리자에게 알려 주세요."
  - 만들어진 뒤의 내용:
    - 흐린 한 줄 "11.24 (화) 16:30에 만듦 · (모델 이름)"(모델 이름은 관리자에게만 보인다. 면접위원의 면접 후 화면에는 나오지 않는다. 두 번째 시도에 만들어졌으면 " · 2번째 시도에 만들어짐"). 모델 이름은 시스템 관리 > AI 모델에서 "AI 리포트" 작업에 정한 모델이다.
    - **한 줄 요약**(굵게), **전체 의견**(두세 문장).
    - **리포트 항목별 정리**: 위에 "리포트 기준 · (에이전트 이름)의 리포트 작성 · 리포트 항목 n개". 항목마다 이름과 기준(흐리게), 그 아래 줄들 — 초록 "잘 드러남", 주황 "미흡", 회색 "확인 안 됨", "근거 · “인용”". **어느 줄이 나오는지는 그 에이전트의 리포트 작성 탭의 "리포트에 넣을 것"을 따른다**(15절 8. 기본값은 잘 드러남 · 미흡 · 근거).
    - 각주 "받아 적은 대화와 면접위원 3명의 질문(서로 다른 질문 5개)과 물었음 표시를 참고해 만들었습니다. AI가 만든 참고 자료입니다. 점수나 등급은 매기지 않고, 합격 여부는 면접위원이 판단합니다." 앞 문장은 리포트가 **모든 면접위원의 질문**을 참고한다는 표시다(2026-11-27 사용자 결정. 22절 10). 수는 `content.basis` 에서 온다.
- **오른쪽 "메일 발송"**(머리 오른쪽 "n / m명")
  - 설명 "AI 리포트가 만들어지면 이 면접의 면접위원에게 한 통씩 보냅니다."
  - 기록 상자에 면접위원마다: 이름, 오른쪽 상태 배지(대기 / 보내는 중 / 다시 시도 예정 / 발송됨 / 실패), 아래 "부서 · 녹스 아이디", 그 아래 한 줄 — 발송됨 "11.24 (화) 16:30 발송"(두 번째 시도였으면 " · 2번째 시도") / 보내는 중 "보내는 중입니다 (n번째 시도)." / 다시 시도 예정 주황 "n번 시도했지만 메일을 보내지 못했습니다: (이유) hh:mm에 다시 시도합니다(n / 3번째)." / 실패 빨강 "3번 시도했지만 메일을 보내지 못했습니다: (이유) 더 시도하지 않습니다." / 대기 "리포트를 기다리는 중입니다."
  - 각주 "실패 → 자동으로 다시 시도 → 3번 모두 실패하면 ‘확인 필요’".
- 끝나지 않은 면접의 id 로 부르면 404 가 나고, 팝업은 빨간 알림을 띄운 뒤 닫힌다.

### 6) 자동 작업(job): AI 리포트 만들기 · 메일 보내기

리포트 만들기와 메일 보내기는 화면에서 누르는 일이 아니라 **서버가 알아서 돌리는 작업(job)**이다. 실패하면 서버가 다시 시도한다(2026-11-27 사용자 결정). 화면은 그 상태를 보여 주기만 한다.

- 작업의 단위: 면접 한 건에 **리포트 작업 하나**, 그 면접의 면접위원마다 **메일 작업 하나씩**.
- 순서: 면접이 끝나면 리포트 작업이 시작한다. 리포트가 만들어지면 메일 작업들이 시작한다. 리포트가 만들어지지 않으면 메일은 "대기"로 남는다.
- 작업의 상태(`lib/labels.js` 의 `REPORT_JOB` · `MAIL_JOB`):

| 값 | 뜻 | 리포트의 화면 낱말 | 메일의 화면 낱말 | 색 |
|---|---|---|---|---|
| `PENDING` | 아직 시작하지 않음 | 대기 | 대기 | 회색 |
| `RUNNING` | 하는 중(다시 시도 포함) | 만드는 중 | 보내는 중 | 파랑 |
| `RETRY` | 실패해서 다시 시도를 기다림 | 다시 시도 예정 | 다시 시도 예정 | 주황 |
| `SUCCEEDED` | 끝남 | 만들어짐 | 발송됨 | 초록 |
| `FAILED` | 정한 횟수를 모두 실패. 더 시도하지 않음 | 실패 | 실패 | 빨강 |
| `SKIPPED` | 만들지 않는 면접(작업이 없다) | 만들지 않음 | 보내지 않음 | 회색 |

- 작업이 주는 값: `{ status, attempts(지금까지 시도한 횟수), maxAttempts(3), doneAt(끝난 때), error(마지막 실패 이유), nextRetryAt(다시 시도할 때) }`.
- **다시 시도: 세 번까지, 실패한 뒤 10분 뒤에**(임의로 정한 값. 12절). 세 번 모두 실패하면 `FAILED` 로 남고 그 면접은 "확인 필요"가 된다.
- 면접 한 건의 상태(`REPORT_STATE`): `DONE`(완료) · `RUNNING`(진행 중) · `CHECK`(확인 필요) · `SKIPPED`(리포트 없음). 뜻은 이 절 4.
- **리포트를 만들지 않는 면접**: 그 면접의 에이전트(구분 경력 + 지원자의 유형 + 면접 종류)가 (1) 없거나 `NO_AGENT` (2) 사용 여부가 N이거나 `AGENT_OFF` (3) 면접 AI 사용 여부가 N이면 `LIVE_OFF`, 리포트 작업과 메일 작업이 생기지 않는다. 작업의 `status` 는 `SKIPPED`, 이유는 `skipReason` 에 온다. 녹음이 없으면 리포트를 만들 수 없다고 봤다(에이전트 화면의 안내와 같다. 15절 4 · 8). 관리자가 에이전트의 스위치를 다시 켜면 그 면접의 작업 상태가 다시 보인다(목업은 지금 설정으로 바로 계산한다. 실제로는 면접이 끝난 때의 설정을 따른다).
  - 상세 팝업과 면접 후 화면의 리포트 자리: 회색 상자 "이 면접은 AI 리포트를 만들지 않습니다. (이유)" — "이 면접의 에이전트는 면접 AI 사용 여부가 N이라 녹음을 하지 않습니다." / "이 면접의 에이전트는 사용 여부가 N입니다." / "이 지원자의 유형과 면접 종류에 맞는 에이전트가 없습니다."
  - 상세 팝업의 흐름 세 칸: 2 "만들지 않음 · 만들지 않는 면접", 3 "보내지 않음 · 리포트가 없어 보낼 것이 없습니다". 메일 발송 목록의 면접위원마다 "보내지 않음 · 리포트를 만들지 않는 면접이라 보내지 않습니다."
  - 오른쪽 카드의 상태 한 줄: 끝난 면접이 모두 만들지 않는 면접이면 회색 "끝난 면접 n건은 리포트를 만들지 않는 면접입니다".

### 7) 데이터

```text
applicantSync: { items: [ { table(테이블 키), name(정보 이름), rows(건수) } ],          // 8개: 17절의 7개 + 면접 일정(exp_interview)
                 lastSync: { at, by(누른 사람), applicants(지원자 수), added(새 지원자 수), interviews(면접 일정 수), kept(면접일이 지나 그대로 둔 지원자 수) } | null,
                 applicantCount, departments: [ { code(지원부서코드), name(지원부서명) } ] }   // 가나다순
applicant(목록의 한 줄): { applicantId, name, applicantType(경력유형), applyDeptCode, applyDeptName, closed(면접일이 지나 잠겼는가. 18절 10), lastInterviewDate,
                           finalEducation: { level(구분), majorName, integratedPhd } | null,
                           mainCareer: { companyName, jobDuty, employed(재직 중) } | null,
                           counts: { education, work, research, certificate, activity, attachment },
                           attachments: { total, ok, low, failed, running, check(확인이 필요한 파일 수. 잠긴 지원자는 0), state(NONE 첨부파일 없음 | RUNNING | CHECK | OK), reason(잘못 추출된 첫 파일의 까닭), locked(면접일이 지나 다시 추출할 수 없다), issues(잘못 추출된 파일 수. 잠겨도 센다) } }
attachment(팝업의 첨부파일 하나): { seq(순번), docType(문서유형), fileName, fileSize(byte), kind(WORD | PPT | PDF | IMAGE | OTHER. 파일 이름의 확장자로 정한다),
                                    method(TEXT 텍스트 추출 | OCR. 이미지와 스캔한 PDF면 OCR), status(OK 정상 | LOW 글자 적음 | FAILED 실패 | RUNNING 추출 중), reason(글자 적음 · 실패의 까닭),
                                    text(추출된 글. 실패 · 추출 중이면 빈 글), chars(빈칸을 뺀 글자 수), check(확인이 필요한가. 잠긴 지원자는 false), issue(글자 적음 · 실패인가), locked(면접일이 지나 다시 추출할 수 없다), round(다시 추출한 횟수), reextractedBy(다시 추출한 사람), extractedAt }
attachmentSummary(목록 응답): { total(파일 수), byStatus: { OK, LOW, FAILED, RUNNING }, byMethod: { TEXT, OCR }, check(확인이 필요한 지원자 수), running(추출 중인 지원자 수), noFile(첨부파일이 없는 지원자 수), locked(면접일이 지나 잠긴 지원자 수), lockedIssues(그 가운데 잘못 추출된 파일이 남은 지원자 수), lastExtractAt }
```

- 저장소의 칸 이름은 DB 구조(17절)대로 `applicant_id` 처럼 쓰고, API가 주고받는 값은 `applicantId` 처럼 쓴다.

**면접 일정(제안 값)** — 받은 경력 DB 구조(17절)에는 면접 일정이 없다. 지원자 API가 일정을 함께 준다고 보고 아래 모양으로 만들었다. 실제 값은 API 규격을 받은 뒤 맞춘다(12절).

```text
exp_interview(저장소의 한 줄): { interview_id, applicant_id, interview_type(JOB|PERSONALITY), interview_date(YYYY-MM-DD),
                                start_time(HH:MM), end_time(HH:MM), room_name, interviewers: [ { employee_no, name, dept_name, knox_id } ] }

schedule(면접 일정 탭): { items: [ interview ], days: [ { date, count } ],        // days: 검색에 맞는 일정이 있는 날
                          total(전체 일정 수), byType: [ { interviewType, count } ],
                          unscheduled: [ applicantRef ], applicantCount, lastSync, interviewerCount }
interview: { interviewId, applicant: applicantRef, interviewType, date, startTime, endTime, scheduledAt, endedAt, room,
             interviewers: [ { employeeNo, name, department, knoxId } ], status(SCHEDULED|IN_PROGRESS|DONE) }
applicantRef: { applicantId, name, applicantType, applyDeptCode, applyDeptName }

reports(면접 평가 목록): { items: [ reportRow ], page, size, total,
                           counts: { ended, reportDone, mailDone, running, check, skipped }, applicantCount }
reportRow: { interviewId, applicant: applicantRef, interviewType, scheduledAt, endedAt, room,
             report: job, mail: { total, sent, failed, retrying }, state(DONE|RUNNING|CHECK) }
job: { status(PENDING|RUNNING|RETRY|SUCCEEDED|FAILED|SKIPPED), attempts, maxAttempts, doneAt, error, nextRetryAt, skipReason(LIVE_OFF|AGENT_OFF|NO_AGENT|"") }

report(상세): interview 의 값 + { state, mail, agent: { id, track, applicantType, interviewType } | null,
              report: job + { model, content: { headline, overall, items: [ { name, description, good, weak, quote, unknown } ] } | null },
              mails: [ { employeeNo, name, department, knoxId } + job ] }
```

- `content` 는 리포트가 만들어진 뒤에만 있다. `items` 는 그 면접의 에이전트(구분 경력 + 지원자의 유형 + 면접 종류)의 리포트 항목 순서대로이고, `good` · `weak` · `quote` · `unknown` 은 그 에이전트가 리포트에 넣기로 한 것만 값이 있다(아니면 null).
- 점수 · 등급에 해당하는 값은 없다.

### 8) API (모의, 모두 명세에 없는 제안)

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/experienced/applicant-sync` | 가져온 지원자 정보의 상태(위 `applicantSync`) |
| POST | `/experienced/applicant-sync` | 지금 가져온다. **새 지원자만 받는다**(2026-12-05): 우리 쪽에 없는 지원자만 테이블 7개와 첨부파일 목록에 넣고, 이미 있는 지원자는 건너뛴다(채용 시스템에서 나중에 고친 내용은 들어오지 않는다). 뷰에 오지 않은 지원자도 지우지 않는다. 면접 일정은 가져올 때마다 새로 받는다(면접일이 지난 지원자의 일정 · 면접 방은 그대로). 면접 키 `EIV…` 는 채용 면접 시스템의 면접ID(`schedule_number`, 기록용)마다 처음 받을 때 만든다. 답의 `lastSync`: `{ at, by, applicants, added(새로 받음), skipped(이미 있어 건너뜀), untyped(유형 없음), interviews, results[{ applicantId, name, result(NEW · EXISTS), applicantType }] }`, 그리고 `untypedCount` · `hiddenCount`. 보내는 값 없음 |
| GET | `/experienced/applicants?q=&applicantType=&deptCode=&needsCheck=&page=&size=` | 지원자 목록(쪽 단위). `{ items, page, size, total }` 줄마다 `questions[]` · `questionState`(18절 9) · `attachments`(첨부파일 요약), 응답에 `questionSummary` · `attachmentSummary` · `checkCount`(질문이나 첨부파일에 확인이 필요한 지원자 수)가 붙는다. `needsCheck=Y` 면 그런 지원자만 준다(화면의 "확인 필요만"). `questionState=CHECK` 로 질문만 거를 수도 있다. `deptCode`(지원부서코드)로도 거를 수 있지만 지원자 · 질문 탭의 화면은 보내지 않는다(지원부서 고르기를 지웠다) |
| GET | `/experienced/applicants/:applicantId` | 지원자 팝업의 값(사전 리포트와 면접 종류마다 만들어진 질문). 모양과 오류는 18절 9. 경력은 여기에 `attachments[]`(이 절 7의 attachment) · `attachmentState` 가 붙고, 면접 종류마다 `missingAttachments[]` · `changedAttachments[]`(문서유형 이름들. 이 절 11)가 붙는다 |
| POST | `/experienced/applicants/:applicantId/questions/regenerate` | 그 지원자의 질문을 다시 만든다. 보내는 값 `{ interviewType }`(질문만. 사전 리포트는 그대로 — 2026-12-09. `questionIds[]` 를 더 주면 고른 질문만. 2026-12-03. 없으면 확인이 필요한 면접 종류 모두이고 사전 리포트도 함께 다시 만든다). 18절 9 |
| POST | `/experienced/applicants/:applicantId/pre-interview-report/regenerate` | **사전 리포트만** 다시 만든다(2026-12-09. 제안 값). 신입의 같은 경로와 같다(18절 9) |
| POST | `/experienced/questions/regenerate-check` | 확인이 필요한 지원자 모두의 질문을 다시 만든다. 답 `{ applicants, sets }`. 18절 9 |
| POST | `/experienced/applicants/:applicantId/attachments/re-extract` | 그 지원자의 첨부파일을 다시 추출한다. 보내는 값 `{ seq }`(그 파일 하나. 정상이어도 된다. 없으면 확인이 필요한 파일 모두). 답은 지원자 팝업과 같은 모양. 없는 파일이면 404 `ATTACHMENT_NOT_FOUND`, 면접일이 지난 지원자면 409 `APPLICANT_CLOSED` "면접일이 지난 지원자의 정보는 고칠 수 없습니다."(18절 10), 이미 추출 중이면 409 `EXTRACT_RUNNING` "이미 추출하는 중입니다.", 다시 추출할 파일이 없으면 409 `EXTRACT_NOTHING` "다시 추출할 첨부파일이 없습니다." |
| POST | `/experienced/attachments/re-extract-check` | 확인이 필요한 첨부파일 모두를 다시 추출한다(면접일이 지난 지원자의 파일은 뺀다). 답 `{ applicants, files }`. 없으면 409 `EXTRACT_NOTHING` |
| GET | `/experienced/schedule?q=&date=` | 가져온 면접 일정(위 `schedule`). 날짜 → 시작 시각 → 장소 순 |
| GET | `/experienced/reports?q=&state=&page=&size=` | 끝난 면접마다 AI 리포트 · 메일 작업의 상태(위 `reports`). 최근에 끝난 면접이 먼저. `state` 는 `CHECK` · `RUNNING` · `DONE` |
| GET | `/experienced/reports/:interviewId` | 끝난 면접 한 건의 리포트 내용과 면접위원별 메일 발송(위 `report`). 없거나 끝나지 않은 면접이면 404 `EXP_REPORT_NOT_FOUND` "끝난 면접을 찾을 수 없습니다." |

오류: 관리자가 아님 403 `FORBIDDEN`. 리포트 만들기 · 메일 보내기를 시키는 API는 없다(서버의 자동 작업이다. 이 절 6).

이 표는 **화면이 우리 서버를 부르는 API**다. 우리 서버가 고객 채용 시스템을 부르는 쪽(주소, 인증, 값 이름)은 정해지지 않았다(12절).

### 9) 견본

`frontend/src/mocks/experienced.js` 가 만든다. 언제 열어도 같은 사람이 나온다.

- **지원자 60명**: 지원자ID `EX-2026-0001` ~ `EX-2026-0060`. 이름은 겹치지 않는다. 유형: 기업경력 30 · 신입박사 15 · 기업경력+석사 10 · 기업경력+박사 5. 지원부서 8곳에 7~8명씩.
- 가져오면 들어가는 건수: 지원자 기본 60, 학력 100, 근무경력 130, 연구경력 50, 어학자격 75, 면담/지원활동 30, 첨부문서 137.
  - 학력: 기업경력은 학사 1줄, 기업경력+석사는 학사 · 석사, 박사는 학사 · 석사 · 박사(넷에 한 명은 석박사통합이라 학사 · 박사 2줄).
  - 근무경력: 신입박사는 없음. 그 밖에는 2~4줄이고 마지막 줄이 재직 중 · 대표경력이다. 셋에 한 명은 앞의 회사들을 10~18개월씩 다녔다(잦은 이직 질문 유형이 걸리도록).
  - 연구경력: 박사 2줄, 기업경력+석사 1줄. 첨부문서: 이력서(모두. 워드 · PDF · 스캔한 이미지 jpg가 2 : 1 : 1), 경력기술서(근무경력이 있는 사람. PPT · PDF · 워드가 셋에 하나씩), 연구실적(박사. PPT · PDF 반반), 포트폴리오(다섯에 한 명. 이미지 png). 파일 이름은 "(지원자ID)_(문서유형).(확장자)". PDF 이력서 여덟에 한 명은 스캔한 PDF다(OCR). 추출 방법으로는 텍스트 추출 103개 · OCR 34개다.
  - 첨부파일 추출의 견본 문제(가짜 서버가 지원자ID로 정한다. 7명 · 7개. 그 가운데 EX-2026-0009 · 0028 · 0043 세 명은 면접일이 지나 잠겨 있어 "확인 필요"는 4명이다): **글자 적음** 3개(EX-2026-0008 · 0028 · 0048의 스캔한 이력서), **실패 — 시간 초과** 2개(EX-2026-0013 · 0043의 PPT 경력기술서), **실패 — 암호** 1개(EX-2026-0034의 PDF 이력서. 다시 추출해도 실패로 남는다), **실패 — 시간 초과(잠긴 지원자)** 1개(EX-2026-0009의 워드 경력기술서. 면접일이 지나 다시 추출할 수 없다). 나머지 130개는 정상이다. 면접일이 지난 지원자는 21명이다(지난 사흘에 면접을 본 사람).
- **면접 일정 113건**: 지원자 56명 × 직무 면접 · 인성 면접 112건 + **시연 면접 1건**. 열다섯 명에 한 명은 일정이 없는데(EX-2026-0015 · 0030 · 0045 · 0060), 그 가운데 EX-2026-0015(박상우)에게 시연 면접을 넣어 일정이 없는 지원자는 3명이다.
  - 시연 면접(목업 전용): 직무 면접 `IV-0015-J`, 면접일은 오늘, 시작은 지원자 정보를 가져온 때의 30 ~ 40분 뒤(10분 단위로 올림. 22:50 을 넘기지 않는다), 60분, 장소 "A동 304호", 면접위원 박준호 · 이하린 · 최민재. 면접은 면접일에만 시작할 수 있어서, 언제 열어도 면접 방을 시작해 볼 면접이 하나는 있게 하려는 것이다. 그 시간과 겹치는 오늘의 다른 면접에는 견본 면접위원을 넣지 않는다.
  - 날짜는 **가져오는 날을 기준으로** 만든다: 평일 여드레(3일 전 ~ 4일 뒤, 주말은 건너뜀)에 하루 7명 · 14건씩. 그래서 언제 열어도 끝난 면접(지난 사흘 42건 + 오늘 지난 것)과 남은 면접이 함께 보인다.
  - 시간: 09:00, 10:00, 11:00, 13:30, 14:30, 15:30, 16:30에 시작해 60분. 한 지원자의 두 면접은 같은 날 두 칸 떨어져 있다. 같은 시간 · 같은 장소에 두 면접이 겹치지 않는다.
  - **관리자 김서연(E1001)도 직무 면접에 면접위원으로 든다**(2026-12-09): 셋째 자리, 하루 일곱 칸 가운데 1 · 4번째 칸(09:00 · 13:30). 견본 면접위원 셋과 같이 신입 조에 드는 날과 시연 면접과 겹치는 시간은 빠진다. 시연 면접의 면접위원은 그대로 셋이다. 관리자가 면접위원 화면으로 바꿨을 때 볼 면접이다(3절).
  - 장소: 건물 · 호실로 적는다. 직무 면접 "A동 301호" ~ "A동 303호", 인성 면접 "B동 501호" · "B동 502호". 면접위원: 면접마다 3명. 직무 면접은 지원부서마다 정해진 세 사람(24명)이고, 그 가운데 두 자리에는 로그인할 수 있는 견본 면접위원(박준호 E1002, 이하린 E1003, 최민재 E1004)이 정해진 시간 칸마다 대신 들어가고(22절 8), 셋째 자리에는 관리자 김서연(E1001)이 1 · 4번째 칸에 대신 들어간다(2026-12-09. 위의 줄), 인성 면접은 정해진 여섯 사람 가운데 셋. 면접위원의 이름에 직급을 붙이지 않는다.
- **리포트 · 메일 작업의 견본**: 가져온 때에 이미 끝난 면접은 리포트와 메일이 모두 끝난 것으로 둔다. 그 가운데 다섯 건만 다르다(끝난 순서로 4 · 8 · 11 · 16 · 21번째).
  - 리포트를 한 번 실패하고 **다시 시도를 기다리는** 건(이유 "AI 응답 시간이 넘었습니다."). 가져온 뒤 35초쯤에 다시 만들기 시작해 55초쯤에 끝나고, 이어서 메일이 나간다.
  - 리포트를 한 번 실패한 뒤 **두 번째 시도에 만들어진** 건(지난 일).
  - 메일 한 통이 **세 번 모두 실패한** 건(이유 "받는 사람의 메일 주소를 찾을 수 없습니다."). "확인 필요"로 남는다.
  - 메일 한 통을 한 번 실패하고 **다시 시도를 기다리는** 건(이유 "메일 서버가 응답하지 않았습니다."). 가져온 뒤 44초쯤에 다시 보내 50초쯤에 끝난다.
  - 리포트를 **지금 만드는 중**인 건. 가져온 뒤 25초쯤에 끝난다.
  - 그래서 가져온 직후에는 진행 중 3건 · 확인 필요 1건이고, 1분쯤 지나면 진행 중 0건 · 확인 필요 1건이 된다.
  - 가져온 뒤에 끝나는 면접은 끝난 때부터 40초 동안 리포트를 만들고, 2초 뒤 메일을 5초 동안 보낸다.
- **AI 리포트의 견본 글**: 한 줄 요약은 면접 종류마다 세 가지를 돌려 쓰고, 항목별 글은 리포트 항목 이름마다 정해 두었다(2026-12-09부터 경력의 견본 항목 일곱: 보유 역량 및 업무 경험 및 성과 · 보유기술/자격증/외국어 · 조직적응 · 직무 및 경력에 대한 이해 · 성격/문화적 적합성/열정/소통 · 지식/경험/창의성 · 종합의견. 그리고 직무 역량 · 문제 해결 · 협업과 소통). "종합의견"은 인성 · 직무가 같은 글을 쓴다. 에이전트에서 이름을 바꾸거나 더한 항목에는 "‘(이름)’과(와) 관련해 …" 꼴의 글이 나온다.

### 10) 목업과 실제의 차이

| 항목 | 목업 | 실제에서 할 일 |
|---|---|---|
| 가져오기 | **채용 시스템을 부르지 않는다.** 1.4초 기다린 뒤 견본 60명을 테이블 7개에 넣는다. 몇 번을 눌러도 같은 60명이다 | 서버가 채용 시스템에서 받아 테이블에 넣는다. 받는 방식(뷰 테이블인지 API인지)부터 정한다(12절) |
| 다시 가져오기 | 테이블 7개를 통째로 바꾼다 | 통째로 바꿀지, 바뀐 것만 고칠지 정한다. 이미 만든 질문 · 일정 · 리포트와의 연결을 지킨다 |
| 걸리는 시간 · 실패 | 늘 성공한다 | 오래 걸리면 화면을 붙잡지 않고 뒤에서 돌리고 상태를 보여 준다. 일부만 들어온 경우의 안내를 정한다 |
| 권한 | 관리자면 모든 지원부서를 본다. 화면에 지원부서 고르기는 없다(지원자 · 질문 탭, 면접 일정 탭 모두 2026-11-27에 지움) | 4차 미팅대로 사업부 단위로 가른다(본인 사업부만, 총괄은 전체). 서버가 거른다 |
| 블라인드 | 성별 등도 견본에 들어 있다. 화면에는 내지 않는다. 국적 · 병역구분 · 병역기간은 견본과 대상 조건 항목에서 뺐다(2026-12-04 DB 대조 점검 C-2) | 저장하지 않을 칸과 면접위원에게 보이지 않을 칸을 정한다 |
| 가져온 내용 | 새로 고치면 사라진다 | DB에 남는다. 보관 기간과 자동 삭제를 정한다 |
| 첨부파일 | 원본 파일이 없다. 추출된 글의 견본만 있고, 추출 결과는 지원자ID로 정해 둔다. 다시 추출은 3초 뒤에 결과만 바꾼다(이 절 11) | 원본 파일을 받아 저장하고 글자를 뽑는다(워드 · PPT · PDF는 텍스트 추출, 이미지와 스캔한 PDF는 OCR. 그 밖의 형식도 되는 데까지). 다시 가져오면 새 파일로 다시 추출한다 |
| 면접 일정 | 받은 DB 구조에 없는 값을 견본으로 만들었다. 날짜는 가져오는 날 기준이다 | 지원자 API가 주는 일정의 값을 받아 맞춘다. 방과 면접위원을 따로 받는지도 확인한다(12절) |
| 면접이 끝났다는 것 | 면접 방에서 "면접 종료"를 누른 때. 아무도 누르지 않은 견본 면접은 끝 시각이 지나면 끝난 것으로 본다 | 면접 방의 종료만을 기준으로 한다 |
| 리포트 · 메일 작업 | **작업이 실제로 돌지 않는다.** 작업마다 "언제 시작해 몇 번 실패하는지"를 정해 두고 지금 시각으로 상태를 계산한다. 다시 시도 간격은 견본 몇 건만 수십 초로 줄였다(기본 10분) | 서버의 작업 큐가 리포트를 만들고 메일을 보낸다. 실패하면 정한 횟수 · 간격으로 다시 시도하고, 모두 실패하면 남긴다. 작업 기록(시도, 이유, 때)을 저장한다 |
| AI 리포트의 내용 | 정해 둔 견본 글이다. 대화 내용을 보지 않는다 | AI가 면접 대화와 그 에이전트의 리포트 작성 기준으로 만든다 |
| 메일 | 보내지 않는다. 받는 주소 대신 녹스 아이디를 보여 준다 | 녹스 메일로 보낸다. 내용(리포트 전체 / 링크)과 받는 사람을 정한다(12절) |
| 화면을 다시 읽는 주기 | 목록 5초, 팝업 3초(진행 중인 것이 있을 때만) | 작업이 분 단위이므로 주기를 늘리거나 서버가 알려 주는 방식으로 바꾼다 |

### 11) 첨부파일의 글자 추출 확인 · 다시 추출

2026-11-27 사용자 요청. 채용 시스템의 API는 지원자의 첨부파일(이력서 · 경력기술서 · 연구실적 · 포트폴리오)을 **원본 파일(워드 · PPT · PDF · 이미지 등)** 로 넘겨준다. 우리 시스템이 글자를 뽑아야 질문 생성과 사전 리포트에 쓸 수 있다. 워드 · PPT · PDF는 글자를 그대로 뽑고(**텍스트 추출**), 이미지와 스캔한 PDF는 그림 속 글자를 읽어 낸다(**OCR**). 관리자는 추출이 제대로 됐는지 보고, 잘못됐으면 다시 추출한다. 신입은 엑셀로 올리므로 이 기능이 없다.

- 파일: `components/AttachmentBadge.vue`(목록의 칸), `components/AttachmentList.vue`(팝업의 첨부파일), `features/experienced/AttachmentStatusCard.vue`(오른쪽 카드), 움직임은 `lib/question-check.js`, 이름과 색은 `lib/labels.js` 의 `EXTRACT_RESULT` · `EXTRACT_METHOD` · `FILE_KIND`.
- **순서**(2026-11-27 사용자 결정): 지원자 정보를 가져온다 → 첨부파일의 글자를 추출한다 → 사전 리포트를 만든다 → 질문을 만든다. 추출은 **지원자 정보를 가져올 때** 한다. 화면에서 따로 "추출"을 누르지 않는다. 화면에서는 결과를 보고 필요한 파일만 다시 추출한다.
- **파일 형식**(사용자 결정): 여러 형식으로 넘어오므로 되는 데까지 지원한다. **이미지 · PDF · PPT · 워드는 꼭 되어야 한다.** 목업은 이 네 형식만 알고, 그 밖의 형식은 실패 "지원하지 않는 파일 형식"으로 보인다.
- 추출된 글을 사람이 고치는 기능은 없다(사용자 결정). 잘못 뽑혔으면 다시 추출한다.

**추출 결과** (파일 하나마다)

| 결과 | 뜻 | 색 |
|---|---|---|
| 정상 | 글자를 뽑았다 | 초록 |
| 글자 적음 | 뽑긴 했는데 내용이 거의 없다(빈칸을 뺀 글자가 50자 미만). 까닭 "이미지에서 글자를 거의 읽지 못했습니다. 해상도가 낮거나 기울어진 스캔일 수 있습니다." 또는 "뽑힌 글자가 너무 적습니다. 내용이 그림으로만 되어 있을 수 있습니다." | 주황 |
| 실패 | 글자를 뽑지 못했다. 까닭 "추출 시간이 초과되어 글자를 뽑지 못했습니다." / "암호가 걸려 있어 열 수 없습니다. 채용 시스템에서 암호를 푼 파일로 바꾼 뒤 지원자 정보를 다시 가져와 주세요." / "지원하지 않는 파일 형식입니다. 워드 · PPT · PDF · 이미지는 추출할 수 있습니다." | 빨강 |
| 추출 중 | 다시 추출하는 중이다 | 파랑 |

- **면접일이 지난 지원자**의 첨부파일은 다시 추출할 수 없고 확인 필요로 세지 않는다(18절 10).
- **확인 필요** = 글자 적음 · 실패. 지원자 한 명의 상태는 추출 중인 파일이 있으면 "추출 중", 확인이 필요한 파일이 있으면 "확인 필요", 아니면 정상이다. 첨부파일이 하나도 없는 지원자는 어느 쪽에도 세지 않는다.
- 원본 형식은 파일 이름의 확장자로 정한다: docx · doc = 워드, pptx · ppt = PPT, pdf = PDF, jpg · jpeg · png = 이미지, 그 밖 = 기타(목업에서는 실패 "지원하지 않는 파일 형식"). 추출 방법은 이미지와 스캔한 PDF가 OCR, 나머지가 텍스트 추출이다(PDF가 스캔한 것인지는 실제로는 파일을 열어 글자가 들어 있는지로 가린다).
- 원본 파일을 보거나 내려받는 기능은 없다(사용자 결정).

**목록(이 절 2)**

- "첨부파일" 칸의 배지, 숫자 줄의 "첨부파일 확인 필요 n명" · "첨부파일 추출 중 n명", "확인 필요만"(질문이나 첨부파일).
- 제목 줄 **"첨부파일 n명 다시 추출"**(n = 첨부파일에 확인이 필요한 지원자 수. 0이면 단추가 없다): 그 지원자들의 확인이 필요한 파일을 모두 다시 추출한다. 알림 "확인이 필요한 지원자 4명의 첨부파일 4개를 다시 추출하기 시작했습니다." 끝나면 "첨부파일을 다시 추출했습니다. 확인이 필요한 지원자가 1명 남았습니다." / "첨부파일을 다시 추출했습니다. 모든 첨부파일이 정상입니다."
- 추출 중인 것이 있으면 1.5초마다 목록과 팝업을 다시 읽는다(질문 만드는 중과 같은 방식).
- 목록의 줄에는 "다시 추출" 단추를 두지 않는다. 한 사람만 다시 추출하려면 팝업에서 한다.

**오른쪽 카드 "첨부파일 추출"**(머리 오른쪽 "137개" = 파일 수. "면접 질문" 카드와 같은 모양)

- 상태 한 줄: 파랑 "n명의 첨부파일을 다시 추출하는 중입니다" / 빨강 "확인이 필요한 지원자가 n명 있습니다" / 초록 "모든 첨부파일의 글자를 추출했습니다" / 회색 "아직 첨부파일이 없습니다".
- 설명: "첨부파일은 원본(워드 · PPT · PDF · 이미지)으로 들어옵니다. 지원자 정보를 가져오면 시스템이 첨부파일의 글자를 뽑고, 그 글로 사전 리포트와 질문을 차례로 만듭니다. 지원자를 누르면 뽑힌 글을 읽어 보고, 잘못 뽑혔으면 다시 추출할 수 있습니다."
- 기록 상자: 결과마다 파일 수 "정상 130개 / 글자 적음 3개 / 실패 4개 / 추출 중 n개"(0개인 결과는 정상만 남기고 뺀다. 잠긴 지원자의 파일도 센다).
- 한 줄 "텍스트 추출 103개 · OCR 34개 · 추출 11.27 (금) 12:40"(추출한 때 = 지원자 정보를 가져온 때).
- 잠긴 지원자가 있으면 한 줄 "면접일이 지나 잠긴 지원자 21명 · 그 가운데 잘못 추출된 채 남은 지원자 3명".
- 각주: "워드 · PPT · PDF는 글자를 그대로 뽑고(텍스트 추출), 이미지와 스캔한 PDF는 그림 속 글자를 읽어 냅니다(OCR). 글자 적음 · 실패를 묶어 ‘확인 필요’라고 부릅니다. 다시 추출해도 질문과 사전 리포트는 저절로 바뀌지 않고, 질문을 다시 만들 때 사전 리포트도 함께 다시 만듭니다. 면접일이 지난 지원자의 첨부파일은 다시 추출할 수 없고 ‘확인 필요’에 세지 않습니다."

**지원자 팝업의 "첨부파일"**(18절 9의 팝업. 경력만)

- 오른쪽 카드의 제목 자리에 스위치 **"면접 질문" / "첨부파일 3"**(파일 수. 확인이 필요한 파일이 있으면 빨간 글자 "확인 필요 1"). 고른 쪽이 흰 바탕이다(신입 면접 일정의 보기 스위치와 같은 모양).
- 지원자를 열 때: 질문은 괜찮고 첨부파일에만 확인할 것이 있으면 "첨부파일"부터, 그 밖에는 "면접 질문"부터 보인다.
- "첨부파일"을 고르면 스위치 오른쪽에 흐린 글 "파일을 누르면 추출된 글이 보입니다", 아래에 파일 목록(`AttachmentList.vue`):
  - 파일 한 줄: 형식 아이콘(워드 · PPT · PDF · 이미지), **문서유형**(굵게) + 결과 배지, 파일 이름(흐리게), "워드 · 텍스트 추출 · 269KB · 149자"(형식 · 추출 방법 · 크기 · 빈칸을 뺀 글자 수. 다시 추출했으면 뒤에 "11.27 (금) 12:42에 다시 추출(김서연)"), 글자 적음 · 실패면 까닭 한 줄(주황 / 빨강), 오른쪽에 펼침 화살표와 **"다시 추출"**(확인이 필요한 파일은 파란 주요 단추).
  - 줄을 누르면 그 아래에 **"추출된 글 · n자"** 와 뽑힌 글이 그대로 나온다(줄바꿈 그대로, 높이 280px를 넘으면 그 안에서 스크롤). 한 번에 한 파일만 펼친다. 처음에는 확인이 필요한 파일(없으면 첫 파일)이 펼쳐져 있다. 실패한 파일은 "추출된 글이 없습니다."
  - **"다시 추출"**: 그 파일 하나를 다시 추출한다. 정상인 파일에도 누를 수 있다(읽어 보니 깨진 경우). 묻지 않고 바로 시작한다. 추출 중에는 배지가 "추출 중", 단추가 "추출 중…"(꺼짐)으로 바뀌고 3초쯤 뒤 결과가 저절로 바뀐다. 알림은 목록과 같다.
  - 첨부파일이 없는 지원자: "첨부파일이 없습니다 / 채용 시스템에서 넘어온 첨부파일이 없는 지원자입니다."
- 사전 리포트(왼쪽)의 이력 "첨부파일" 줄: 문서유형을 나열하고, 추출에 실패한 문서에는 "(추출 실패)"를 붙인다(예: "이력서, 경력기술서(추출 실패), 포트폴리오"). 이 줄은 **사전 리포트를 만든 때의 추출 결과**다. 다시 추출해도 그대로이고, 질문을 다시 만들어 사전 리포트가 함께 다시 만들어지면 그때 바뀐다.

**질문과의 관계** (사용자 결정)

- **추출에 실패한 첨부파일이 있어도 질문은 만든다.** 그 파일 없이 나머지 정보로 만들고, 팝업의 질문 결과 줄에 주황 배지 **"첨부파일 없이 만듦"** 과 한 줄 "추출에 실패한 첨부파일(경력기술서) 없이 나머지 정보로 만든 질문입니다. 첨부파일에서 다시 추출한 뒤 질문을 다시 만들 수 있습니다."를 보인다. 질문의 생성 결과(정상 등)는 바꾸지 않고, 질문의 "확인 필요"에도 넣지 않는다(첨부파일 칸이 따로 알린다). 첨부파일을 하나도 쓰지 못했으면 질문마다의 "참고한 지원자 정보"에서 "첨부문서"를 뺀다.
  - 값: 면접 종류마다 `missingAttachments[]` — 질문을 만든 때에 추출에 실패해 있었고 지금도 쓸 수 없는 문서유형.
- **다시 추출해도 질문과 사전 리포트는 저절로 바뀌지 않는다.** 이미 확인한 질문이 모르는 사이에 바뀌지 않게 하려는 것이다. 대신 안내하고, **질문을 다시 만들 때 사전 리포트도 함께 다시 만든다**(18절 9).
  - 값: 면접 종류마다 `changedAttachments[]` — 질문을 만든 뒤에 다시 추출되어 지금은 쓸 수 있는 문서유형. 그 면접 종류의 질문을 다시 만들면 비워진다.
  - (2026-12-05에 뺌. 다시 추출이 끝나면 서버가 사전 리포트와 기본 질문을 저절로 다시 만든다: 까닭 `ATTACHMENT_CHANGED`, 면접일이 지났거나 에이전트가 없거나 꺼진 면접 종류는 빼고. 첨부파일 패널 위에 흐린 글 "다시 추출이 끝나면 사전 리포트와 질문을 저절로 다시 만듭니다. 면접일이 지난 면접 종류는 다시 만들지 않습니다." 오른쪽 "첨부파일 추출" 카드의 각주도 같게 고쳤다. 아래는 전의 동작) "면접 질문"의 결과 줄 아래 파란 줄 "첨부파일(경력기술서)의 추출 내용이 바뀌었습니다. 이 질문과 사전 리포트는 그 전에 만든 것입니다. 질문과 사전 리포트를 다시 만들까요?"(사전 리포트를 이미 다시 만들었으면 — 다른 면접 종류의 질문을 먼저 다시 만든 경우 — "이 질문은 그 전에 만든 것입니다. 질문을 다시 만들까요?") + **"질문 다시 만들기"**(누르면 18절 9의 다시 만들기와 같다 — 지워지는 질문이 있으므로 한 번 더 묻는다). 인성 · 직무는 따로 다시 만든다.
  - "첨부파일"의 목록 위 파란 줄 "첨부파일의 추출 내용이 바뀌었습니다. 질문과 사전 리포트는 저절로 바뀌지 않습니다. 질문을 다시 만들면 사전 리포트도 함께 다시 만듭니다." + **"면접 질문 보기"**(그 면접 종류의 질문으로 바꿔 보여 준다).
  - 면접일부터 잠긴 질문에는 두 줄 모두 나오지 않는다(다시 만들 수 없다).
- 지원자 정보를 다시 가져오면 새 원본 파일이 들어오므로 다시 추출한 기록은 비워지고 처음 추출 결과로 돌아간다(면접일이 지나 그대로 둔 지원자의 것은 남는다).
- **지원자 정보를 다시 가져와도 시작했거나 끝낸 면접은 그대로 둔다**(2026-11-27 전체 점검): 면접 방의 받아 적은 대화 · 물었음 · 채택한 꼬리 질문 · 끝난 때와, 그 면접의 리포트 · 메일 작업이 남는다. 예전에는 면접일이 지난 지원자의 방만 남겨, 오늘 진행한 면접이 "예정"으로 돌아갔다.

### 12) 2026-12-05 DB 설계에 맞춘 것 (경력 설계 experienced-db.md)

- **새 지원자만 받음 · 결과 기록**: 위 8)의 `POST /experienced/applicant-sync`. 알림 "지원자 정보를 가져왔습니다. 새로 받음 n명 · 이미 있어 건너뜀 n명, 면접 일정 n건."(유형 없음이 있으면 " 유형을 정할 수 없는 지원자 n명이 있습니다."). 오른쪽 "가져온 지원자 정보" 카드의 기록 상자: "마지막으로 가져온 때 … · 사람", "새로 받음 **n명** · 이미 있어 건너뜀 n명", 새로 받은 사람의 이름 배지(넷까지 + 나머지 수). 각주 "다시 가져오면 새 지원자만 받습니다. 이미 있는 지원자는 다시 받지 않아 채용 시스템에서 나중에 고친 내용은 들어오지 않습니다. 면접 일정은 가져올 때마다 새로 받습니다. 유형은 학력 · 근무경력으로 정합니다. 최종 면접일 + 30일이 지난 지원자는 모든 화면에서 보이지 않습니다(지금 n명)."
- **유형**: 위 2)의 판정. 유형이 없는 지원자의 면접 일정은 에이전트에 맞추지 않는다(`NO_TYPE`. 목업은 맞는 에이전트가 없는 것으로 보인다).
- **최종 면접 30일 뒤 숨기기**: 최종 면접일(유형이 있는 지원자의 면접 일정 가운데 가장 늦은 면접일) + 30일 < 오늘이면 관리자 · 면접위원의 모든 화면(목록 · 검색 · 면접 일정 · 리포트 · 면접위원의 면접)에서 뺀다. 저장하지 않고 읽을 때 센다(`server.js` `expHiddenIds`, 날 수 `EXP_HIDE_DAYS = 30`). 줄은 지우지 않는다. 일정이 없는 지원자 · 유형 없음은 숨지 않는다.
- **글자 ID**: 면접 키 `EIV` · 면접 방 `ERM`(경력용 시퀀스), 면접 질문 `EQI`(질문용 시퀀스). 각각 + 만든 날짜 8자리 + 번호 8자리(`mocks/ids.js`). 질문 ID로는 면접을 알 수 없으므로 물었음 표시 `PATCH /questions/:id` 는 보내는 값에 면접 키 `interviewId` 를 함께 받는다(없으면 400 `VALIDATION`).
- **첨부파일 상태 여섯**: 받기 전 `WAITING` · 받기 실패 `DOWNLOAD_FAILED` · 추출 중 `RUNNING` · 정상 `OK` · 글자 적음 `LOW` · 실패 `FAILED`(코드 그룹 `ATTACHMENT_STATUS`, `lib/labels.js` `EXTRACT_RESULT`). 새로 받은 지원자의 파일은 받기 전 → 추출 중 → 결과로 간다. 받기 실패는 확인 필요로 세고(목록 배지에서는 실패에 든다) 빨간 글 "채용 시스템에서 원본 파일을 받지 못했습니다. 다시 추출하면 파일부터 다시 받습니다."를 보인다. 받기 전 · 추출 중에는 "다시 추출"이 꺼진다(서버도 409 `EXTRACT_RUNNING` "이미 받거나 추출하는 중입니다."). 견본: EX-2026-0042 의 연구실적(받기 실패).
- **다시 추출 뒤 자동으로 다시 만든다**: 위 11). 목업은 추출이 끝나는 때에 맞춰 끝나도록 질문 작업을 미리 건다.
- **면접 방**: 시작 · 끝낸 사람은 사번으로 저장하고 화면에는 이름으로 준다. 내 메모는 길이를 자르지 않는다(DB 칸이 CLOB).

## 20. 페르소나 (`/personas`, `features/personas/`)

> **2026-12-02**: 사용자 지시 "참고 목업의 기능을 그대로 가져와 적용하고, 디자인만 우리 쪽 디자인으로"로 이 절을 다시 썼다. 기능 · 칸 · 동작 · 견본 글은 참고 목업(사용자가 올린 `dsinterview_mockup.html` 12/2판, 손으로 쓴 HTML 한 파일)의 페르소나 메뉴 그대로이고, 모양은 우리 부품과 배치다. 이번에는 **메뉴만** 바꿨다(사용자 결정 "메뉴만 먼저"). 면접위원 화면에서 페르소나를 고르는 방식은 그대로다(22절, 12절).

면접위원이 질문을 다시 만들 때 고르는 페르소나를 만들고, 켜고 끄고, 고치고, 삭제한다. 페르소나는 **이미 만든 질문을 지원자에게 어떻게 물을지 바꾸는 규칙**이다. 질문을 만드는 기준(질문 유형)에는 영향을 주지 않는다.

### 1) 구조와 주소

- 왼쪽 메뉴 "페르소나"(가면 아이콘, 에이전트 관리 아래 · 시스템 관리 위). 주소 `/personas`. 관리자만 들어온다. 면접위원이 주소를 치면 자기 처음 화면으로 간다.
- 시스템 관리의 탭이 아니라 따로 된 메뉴다. 탭 줄이 없다.
- 파일: `PersonaPage.vue`(화면), `PersonaDialog.vue`(추가 · 수정 팝업), `PersonaCompare.vue`(페르소나 테스트 팝업), `persona-examples.js`(견본 틀 · 예시 질문 · 규칙).
- 제목 줄: 왼쪽 "페르소나"와 설명 "면접위원이 질문을 다시 만들 때 고르는 페르소나를 만들고 관리합니다. 꺼 둔 페르소나는 고를 수 없습니다", 오른쪽 위 **"테스트"**(플라스크 아이콘. 사용 중인 페르소나가 없으면 꺼지고 풍선말 "사용 중인 페르소나가 없습니다", 있으면 "같은 질문을 사용 중인 페르소나별로 바꿔 봅니다")와 **"페르소나 추가"**.
- 배치: 왼쪽 목록 카드 + 오른쪽 360px 구역. 화면 폭이 1400px보다 좁으면 오른쪽 구역이 목록 아래로 내려간다.

### 2) 화면

- **왼쪽 카드 "페르소나 목록"**(머리 오른쪽 "사용 n / m개")
  - 표 열: **페르소나**(남는 폭) · **질문 길이**(90px) · **사용**(64px, 스위치) · 단추(56px). 줄 안의 칸은 모두 위에 맞춘다(2026-12-03 디자인 점검).
  - 페르소나 칸: 이름 배지(고른 배지 색의 점. 회색도 회색 점이 있다), 꺼 두었으면 옆에 흐린 "사용 안 함", 아래에 설명, 그 아래 흐린 글자 "면접 스타일: …"(칸 폭에 맞춰 한 줄로 자르고 전체는 마우스를 올리면 보인다. 표는 열 폭을 고정해 페르소나 칸이 남는 폭을 다 쓴다. 2026-12-02 모양 점검으로 글 폭 제한 68자를 없앴다).
  - 질문 길이 칸(190px): 코드 그룹 `QUESTION_LENGTH` 의 이름 그대로 "짧게 (한 문장)" · "보통" · "자세히 (배경 설명 포함)"(2026-12-06. 전에는 짧은 이름을 따로 두었다). 팝업의 고르기도 코드 표의 순서 · 사용 여부를 따른다(지금 값은 꺼져 있어도 남긴다).
  - 사용 스위치: 누르면 바로 저장하고 알림 "‘(이름)’ 사용을 켰습니다." / "‘(이름)’ 사용을 껐습니다." 꺼 둔 줄은 글만 흐리게 보인다. 바꾸는 동안 그 줄의 스위치가 꺼진다. (참고 목업은 사용을 편집 칸의 체크로만 바꾼다. 우리는 목록의 스위치와 팝업의 스위치 둘 다 둔다.)
  - 단추: 연필(풍선말 "편집") 하나. 누르면 수정 팝업이 열린다. 삭제는 수정 팝업에서 한다(참고 목업과 같다).
  - 카드 아래 글: "편집을 누르면 칸을 고치고 미리보기로 바뀐 질문을 확인할 수 있습니다. 삭제는 편집 창에서 합니다."
  - 빈 화면: "페르소나가 없습니다 / 첫 페르소나를 만들어 보세요. 페르소나 추가에서 견본을 골라 시작할 수 있습니다." 읽지 못했으면 "페르소나 목록을 불러오지 못했습니다"와 "다시 읽기".
- **오른쪽 구역 "페르소나는 이렇게 쓰입니다"**: "페르소나는 면접 전에 만든 질문을 바꿀 때 쓰는 규칙입니다." 아래 번호 붙은 다섯 줄(참고 목업의 다섯 줄. 2번만 우리 면접위원 화면의 흐름으로 바꿈)
  1. 질문은 먼저 질문 유형 기준(대상 조건, 질문 생성 기준)으로 모든 지원자에게 페르소나 없이 만듭니다. 페르소나는 이 기준에 영향을 주지 않습니다.
  2. 면접위원이 질문을 다시 만들 때 페르소나를 고르면, 질문을 묻는 방식(질문 형식, 꼬리 질문)만 그 페르소나대로 바뀝니다. 고르지 않으면 원래 질문을 그대로 씁니다. (참고 목업: "면접 준비 화면에서 질문마다 고르면")
  3. 말투는 모든 페르소나에서 정중한 존댓말로 같습니다.
  4. 원래 질문은 그대로 남아 되돌릴 수 있습니다. 바꾸면 질문 유형의 의도가 달라지는 질문은 바꾸지 않습니다.
  5. 리포트 항목은 모든 페르소나에서 같고, 바꾼 질문도 금지 질문 검사를 다시 거칩니다. (참고 목업: "평가 항목")
- **페르소나 테스트 팝업**(제목 줄 "테스트"로 연다. 2026-12-02 사용자 지시로 화면 아래 카드에서 팝업으로 옮겼다. 넓은 팝업 1280px. 제목 "페르소나 테스트 · 같은 질문을 페르소나별로 바꾸면")
  - 맨 위: 설명 "원래 질문 하나를 사용 중인 페르소나로 바꿨을 때 묻는 방식과 꼬리 질문이 어떻게 달라지는지 나란히 보여 줍니다.", 오른쪽에 "질문 유형" 고르기(고학점 · 전공 불일치 · 대외 활동 리더 경험. 열 때마다 고학점).
  - 회색 상자: 왼쪽 "질문 유형"(이름, 질문 생성 기준), "원래 질문 · 모든 페르소나가 이 질문에서 출발합니다"(문장) / 오른쪽 "지원자 답변 (모든 페르소나에 같음)"(문장)과 회색 배지(답변이 모호할 때 · 성과가 과해 보일 때 · 답변이 충분할 때. 경고가 아니므로 주황을 쓰지 않는다).
  - **사용 중인** 페르소나마다 칸 하나(창 안에 카드를 두지 않으므로 테두리 상자 대신 칸마다 왼쪽 선으로 나눈다): 이름 배지, 설명, "바꾼 질문", "답변 뒤 꼬리 질문"(왼쪽 세로선). 견본이 아닌 페르소나(직접 만든 것)는 칸 맨 아래 흐린 글 "견본이 아니어서 질문 길이 규칙으로 흉내 낸 결과입니다." 칸은 220px 이상으로 한 줄에 들어가는 만큼 놓는다(1366 화면에서 5개). 사용 중인 페르소나가 없으면 "사용 중인 페르소나가 없어 테스트할 것이 없습니다."
  - 각주: "질문은 질문 유형 기준으로 먼저 만들고, 면접위원이 질문을 다시 만들 때 페르소나를 고르면 그 질문을 묻는 방식만 바뀝니다. 예시 질문은 직접 작성한 것이고, 실제 서비스에서는 AI가 바꾼 질문이 질문 유형의 의도와 맞는지 한 번 더 검사합니다."
  - 단추 "닫기"(X, Esc, 바깥 누르기도 닫는다). 보기만 하는 창이라 묻지 않고 닫힌다.
- **추가 · 수정 팝업**(넓은 팝업 1080px. 제목 "페르소나 추가" / "페르소나 수정 · (이름)". 맨 위 "이미 만든 질문을 지원자에게 어떻게 물을지 정합니다. 질문 유형의 의도는 바꾸지 않습니다.")
  - 왼쪽은 입력, 오른쪽은 세로선으로 나눈 미리보기(질문 유형 팝업과 같은 구성). 참고 목업은 목록 안에서 펼쳐 고치지만 우리는 팝업으로 그린다.
  - **견본에서 시작하기**(새로 만들 때만, 맨 위 파란 세로선): 단추 다섯(전통형 · 행동 탐색형 · 상황 가정형 · 기술 심층형 · 컬처핏형. 마우스를 올리면 그 견본의 면접 방법, 예: "구조화 면접 (같은 질문 · 같은 순서 · 같은 기준)"). 누르면 **면접 스타일 · 꼬리 질문 가이드 · 지침 가운데 비어 있는 칸만** 그 견본 글로 채우고, **질문 길이는 늘 견본 값으로** 바꾼다. 이름 · 설명은 채우지 않는다. 알림 "‘(견본)’ 견본으로 빈 칸을 채웠습니다. 상황에 맞게 고쳐 주세요." 도움말 "고르면 그 견본의 면접 스타일, 꼬리 질문 가이드, 지침이 채워집니다. 비어 있는 칸만 채우고, 질문 길이는 견본 값으로 바뀝니다."

| 묶음 | 항목 | 필수 | 입력 | 예시 글 · 도움말 |
|---|---|---|---|---|
| 기본 정보 | 페르소나명 | 필수 | 한 줄, 20자 | 예: 협업 검증형 |
| 기본 정보 | 설명 | 필수 | 한 줄, 120자 | 예: 팀 안에서 갈등을 어떻게 다뤘는지 구체적으로 확인합니다 / "면접위원이 페르소나를 고를 때 보는 문장입니다." |
| 기본 정보 | 배지 색 | 필수 | 색 단추 가운데 하나(아래 "배지 색 칸") | 아래에 "목록과 면접위원 화면에 이렇게 보입니다." + 이름 배지(이름이 비면 "페르소나명") |
| 질문을 바꾸는 방식 | 면접 스타일 | 필수 | 세 줄 | 예: 협업 경험을 묻고, 본인이 한 일과 팀이 한 일을 구분해 다시 묻는다 / "AI에게 그대로 전달합니다. "~를 묻고, ~하면 ~를 다시 묻는다"처럼 행동으로 적으면 AI가 일관되게 따릅니다." |
| 질문을 바꾸는 방식 | 질문 길이 | - | 고르기: 짧게 (한 문장) / 보통 / 자세히 (배경 설명 포함). 처음 "보통" | |
| 꼬리 질문 가이드 | (칸 하나) | 선택 | 네 줄, 여러 줄 | 세 줄 예시(답변이 모호하면 … / 성과가 과해 보이면 … / 답변이 충분하면 …) / "지원자 답변을 듣고 꼬리 질문을 어떻게 이어 갈지 적습니다. "답변이 모호하면 ~", "성과가 과해 보이면 ~"처럼 경우를 나눠 적으면 AI가 더 정확히 따릅니다." |
| 지침과 범위 | 이 페르소나만의 지침 | 선택 | 두 줄 | 예: 팀원 개인을 평가하게 하는 질문은 하지 않는다 |
| 지침과 범위 | 이 페르소나 사용 | - | 스위치(처음 켬) | "끄면 면접위원이 질문을 다시 만들 때 고를 수 없습니다." |

  - **배지 색 칸**(2026-12-04): 코드 관리 "배지 색"에서 사용 중인 색을 순서대로 단추로 나란히 놓는다(단추마다 색 점 + 이름. 고른 단추는 파란 테두리, `role="radio"`). 팝업을 열 때 `GET /admin/personas/badge-colors` 로 읽는다. 읽는 동안 "색을 불러오는 중…", 읽지 못하면 "배지 색을 불러오지 못했습니다"와 "다시 읽기"(그동안 저장 단추는 꺼진다).
    - 새로 만들 때는 답의 `next`(사용 중인 색 가운데 지우지 않은 페르소나 수 번째. 끝나면 처음부터)를 미리 고른다. 미리 고른 것은 고친 것으로 치지 않는다(바로 닫아도 묻지 않는다). 견본 다섯이 있으면 여섯째 색 "보라".
    - 고칠 때 지금 색의 사용을 코드 관리에서 껐으면 그 색을 맨 뒤에 "(이름) · 사용 안 함"으로 붙여 고른 채 보이고, 아래에 "지금 색(이름)은 코드 관리에서 사용을 껐습니다. 그대로 두면 이 색으로 남고, 다른 색으로 바꾸면 다시 고를 수 없습니다." 그대로 저장할 수 있다.
    - 같은 색을 여러 페르소나가 써도 된다.
  - **면접 스타일 안내**: 적은 글에 "묻 · 확인 · 요구 · 파고 · 이어" 가운데 하나도 없으면 도움말 대신 주황 글(왼쪽 세로선) "형용사만으로는 AI가 제각각 해석합니다. "~를 묻고, ~하면 ~를 다시 묻는다"처럼 행동으로 적어 주세요."가 나온다. 저장은 막지 않는다(참고 목업과 같은 검사).
  - **미리보기**(오른쪽, 내려도 위에 붙어 있음): 머리 "미리보기"와 질문 유형 고르기(테스트 팝업과 같은 셋). 지금 "사용 중" / "사용 안 함", "질문 유형 기준으로 만든 원래 질문", "이 페르소나로 바꾼 질문"(파란 세로선), "지원자 답변 (예시)"(회색 상자), "꼬리 질문 · 꼬리 질문 가이드 적용"(파란 세로선). 아래 각주: 견본과 이름이 같으면 "직접 작성한 예시 질문입니다.", 아니면 "규칙으로 흉내 낸 목업 결과입니다." 뒤에 "실제로는 면접위원이 이 페르소나를 고르면 AI가 원래 질문의 의도는 그대로 두고 묻는 방식만 바꿉니다." 필수 칸이 비었으면 "페르소나명, 설명, 배지 색, 면접 스타일을 채우면 추가(저장)할 수 있습니다."
  - 입력하는 대로 미리보기가 바뀐다: 이름을 견본 이름으로 바꾸면 그 견본의 예시가, 질문 길이를 바꾸면 규칙 결과가 바뀐다(3) 규칙).
  - 단추: (수정일 때만) 왼쪽 빨간 글 **"페르소나 삭제"**, 오른쪽 "취소", **"페르소나 추가" / "저장"**(필수 넷이 모두 차야 켜진다. 누르는 동안 "저장하는 중…"). 참고 목업은 저장을 누른 뒤 빈 칸 아래 빨간 글을 보이지만, 우리 다른 팝업처럼 단추를 끄고 미리보기 아래에 무엇을 채우면 되는지 적는다.
  - 알림 "페르소나를 추가했습니다." / "페르소나를 저장했습니다." 끝나면 팝업이 닫히고 목록을 다시 읽는다. 서버가 막으면(같은 이름 등) 빨간 알림을 띄우고 팝업은 그대로 둔다. 추가한 페르소나는 목록 맨 아래에 들어간다.
  - 고친 값이 있을 때 닫으려 하면(취소, X, Esc, 바깥 누르기) "저장하지 않은 변경이 있습니다 / 저장하지 않고 닫으면 고치던 내용이 사라집니다."(계속 편집 / 버리기).
- **삭제 확인 창** "페르소나를 삭제할까요?": "‘(이름)’ 페르소나를 삭제합니다. 삭제한 뒤에는 되돌릴 수 없습니다." 단추 "취소", 빨간 "삭제". 알림 "‘(이름)’ 페르소나를 삭제했습니다." **어느 페르소나든 지울 수 있다**(견본도. 참고 목업과 같다).

### 3) 데이터와 규칙

페르소나 `{ id, name, tone, description, interviewStyle, questionLength, followUpGuide, guard, enabled }`

- `description`: 설명(면접위원이 고를 때 보는 문장. 질문 다시 만들기 팝업의 페르소나 카드에 나온다).
- `interviewStyle`: 면접 스타일(AI에게 주는 지시문). **제안 값**(8절).
- `questionLength`: 질문 길이 `SHORT`(짧게) · `MEDIUM`(보통) · `LONG`(자세히). `lib/labels.js` 의 `QUESTION_LENGTH`. 그 밖의 값이 오면 `MEDIUM` 으로 저장한다. **제안 값**.
- `followUpGuide`: 꼬리 질문 가이드(여러 줄 글). **제안 값**.
- `guard`: 이 페르소나만의 지침(명세에 있는 값을 이 뜻으로 쓴다. 예전 화면 낱말 "지키는 것").
- `tone`: 이름 배지의 색. **코드 그룹 "배지 색"(`BADGE_COLOR`, 21절 9)의 코드**(`NAVY` · `GREEN` · `GRAY` · `TEAL` · `SKY` · `VIOLET` · `PLUM` · `OLIVE` · `BROWN` · `SLATE`)이고 관리자가 팝업에서 고른다(2026-12-04 사용자 지시. 그 전에는 서버가 `brand` → `ok` → `neutral` 을 돌려 붙였다). DB `badge_tone`. 화면은 `lib/labels.js` 의 `badgeToneOf(코드)` 로 점 색(`.tone-*`)을 얻는다. 질문 다시 만들기 팝업 · 다시 만든 띠 · 테스트 팝업의 배지도 이 색이다. 다시 만든 띠의 `personaTone` 은 페르소나 없이 만들었으면 null 이고 점 없는 배지 "페르소나 없이"로 보인다.
- `enabled`: 사용.
- 명세의 `questionType` · `followUpType` · `fit` · `recommended` 는 쓰지 않는다. 예전의 `custom`(직접 만든 것) 구분도 없앴다.
- **미리보기 · 비교의 규칙**(`persona-examples.js` 의 `personaSample`): 페르소나 이름이 견본 다섯 가운데 하나와 같으면 그 견본의 **직접 작성한 예시**(질문 유형마다 바꾼 질문 · 꼬리 질문)를 쓴다. 아니면 질문 길이로 흉내 낸다 — 자세히: 앞에 "천천히 자세히 들려주세요. ", 짧게: 끝에 " 결론부터 한두 문장으로 말해 주세요.", 보통: 원래 질문 그대로. 꼬리 질문은 원래 꼬리 질문. (참고 목업의 규칙에서 우리 칸에 없는 것(꼬리 질문 방식 · 말투)을 뺀 것이다.)
- 견본 틀(견본에서 시작하기)과 예시 질문은 화면 쪽 `persona-examples.js` 에 있고, 처음 목록(견본 다섯)은 `mocks/data.js` 에 있다. 글은 같다.

### 4) API (모의. 명세 2.12 + 제안 값)

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/personas` | 목록 `{ items }`. 꺼 둔 것도 함께 준다 |
| GET | `/admin/personas/badge-colors` | 팝업의 배지 색 칸(제안 경로, 2026-12-04). `{ items[{ code, name }], next }`. `items` 는 코드 관리 "배지 색"에서 사용 중인 코드(순서대로), `next` 는 새로 만들 때 미리 골라 둘 색(사용 중인 색이 없으면 null) |
| POST | `/admin/personas` | 추가. 보내는 값 `name, description, tone, interviewStyle, questionLength, followUpGuide, guard, enabled`. `tone`(배지 색 코드)은 필수. `enabled` 를 `false` 로 보내지 않으면 켜져 들어간다 |
| PATCH | `/admin/personas/:id` | 고치기. `{ enabled }` 만 보내면 사용만 바꾸고(색을 보지 않는다), `name` 이 있으면 글 항목과 `tone` 을 모두 바꾼다(필수 검사를 다시 한다. `tone` 을 빼면 지금 색) |
| DELETE | `/admin/personas/:id` | 삭제. 면접위원이 이 페르소나로 다시 만든 질문 · 꼬리 질문이 하나라도 있으면(2026-12-09부터 질문마다 본다. 그 면접위원이 "처음 질문으로" 돌아가면 풀린다. 실제는 지금 쓰는 묶음과 만드는 중인 묶음의 질문 줄 `persona_id` 를 본다 — DB 설계 `persona-db.md` 규칙 3) 409 `PERSONA_IN_USE` "면접위원이 이 페르소나로 만든 질문이 있어 삭제할 수 없습니다. 더 쓰지 않으려면 사용을 꺼 주세요."(2026-12-04 DB 대조 점검 C-5, DB 3.22 규칙 2). 끄기는 언제나 된다 |

- 네 경로(배지 색, POST, PATCH, DELETE)는 관리자가 아니면 403 `FORBIDDEN`.
- 배지 색: 새로 고른 색이 없는 코드이거나 코드 관리에서 사용을 끈 코드면 400 `BADGE_COLOR_INVALID` "쓸 수 없는 배지 색입니다."(임시 이름). PATCH 에서 지금 색과 같은 값이면 그 색이 꺼져 있어도 검사하지 않고 저장한다(2026-12-04 DB 설계 세션의 바로잡기).
- 규칙: 이름이 비면 400 `PERSONA_NAME_REQUIRED` "페르소나명을 적어 주세요.", 설명이 비면 400 `PERSONA_DESCRIPTION_REQUIRED` "설명을 적어 주세요.", 이름이 20자 · 설명이 120자를 넘으면 400 `TEXT_TOO_LONG` "페르소나명은 20자까지 적을 수 있습니다." / "설명은 120자까지 적을 수 있습니다."(화면 칸과 같은 길이. DB 칸은 100 · 1,000자 그대로. 2026-12-04 DB 대조 점검 C-9), 면접 스타일이 비면 400 `PERSONA_STYLE_REQUIRED` "면접 스타일을 적어 주세요.", 같은 이름이 있으면 409 `PERSONA_NAME_TAKEN` "같은 이름의 페르소나가 이미 있습니다.", 없는 id 는 404 `PERSONA_NOT_FOUND` "페르소나를 찾을 수 없습니다."
- 없앤 규칙(2026-12-02, 참고 목업에 없다): 기본 페르소나는 지울 수 없다(`PERSONA_BUILT_IN`), 마지막 남은 사용 중 페르소나는 끄거나 지울 수 없다(`PERSONA_LAST_ONE`). 모두 끄거나 지우면 질문 다시 만들기 팝업에는 "페르소나 없이"만 남는다.
- 가져오지 않은 경로: 면접에서 페르소나 고르기 `PUT /interviews/:id/persona`(`PERSONA_LOCKED`, `PERSONA_NOT_AVAILABLE`).

### 5) 견본 (참고 목업의 다섯 그대로)

| id | 이름 | 색 | 질문 길이 | 설명 | 면접 스타일 | 지침 |
|---|---|---|---|---|---|---|
| 1 | 전통형 | 남색 `NAVY` | 보통 | 이력서 순서대로 학력, 경력, 자격을 차례로 확인합니다. | 질문 유형이 정한 질문을 표준 문장 그대로 묻고, 답변에서 기간 · 수치 · 역할 중 빠진 사실만 짧게 다시 묻는다. | 모든 지원자에게 같은 표현으로 묻는다. |
| 2 | 행동 탐색형 | 초록 `GREEN` | 자세히 | "~했던 경험을 말해 주세요"로 실제 사례를 끝까지 파고듭니다. | 질문 주제를 실제로 있었던 사례로 바꿔 묻고, 상황 · 과제 · 행동 · 결과 중 빠진 단계를 다시 묻는다. | 가정이 아니라 실제로 있었던 일만 묻는다. |
| 3 | 상황 가정형 | 회색 `GRAY` | 보통 | 질문 주제를 입사 후 겪을 만한 상황으로 바꿔 어떻게 할지 묻습니다. | 질문 주제를 입사 후 생길 법한 가정 상황으로 바꿔 묻고, 조건을 바꿔도 판단 기준이 유지되는지 확인한다. | 정답이 정해진 상황은 만들지 않는다. |
| 4 | 기술 심층형 | 남색 `NAVY` | 보통 | 질문 주제는 그대로 두고, 답변의 근거와 판단 기준을 한 단계씩 더 파고듭니다. | 답변의 근거를 구체적인 사례, 수치, 판단 기준으로 한 단계씩 더 파고들고, 다른 선택지와 비교한 이유를 묻는다. | 질문 유형의 주제를 벗어나 기술 지식 시험으로 바꾸지 않는다. |
| 5 | 컬처핏형 | 초록 `GREEN` | 보통 | 일하는 방식과 가치관이 조직과 맞는지 대화하듯 확인합니다. | 질문 주제에서 지원자가 중요하게 본 가치와 동기를 묻고, 그 가치가 일하는 방식으로 어떻게 이어지는지 다시 묻는다. | 종교, 가족 관계, 사생활은 묻지 않는다. 특정 성향을 정답으로 보지 않는다. |

- 꼬리 질문 가이드는 견본마다 세 줄이다(참고 목업이 "답변이 모호하면 / 성과가 과해 보이면 / 답변이 충분하면" 뒤에 경우별 글을 이어 붙인 것 그대로. 예: 전통형 "답변이 모호하면 기간, 수치, 역할 중 빠진 것을 하나만 묻는다."). 전체 글은 `mocks/data.js`.
- 모두 사용이 켜져 있다. 참고 목업의 출처 표기: 면접관 유형 6가지(hcareers, 2024) 가운데 Panel 을 뺀 다섯.
- 예시 질문(미리보기 · 비교)은 질문 유형 셋(고학점 · 전공 불일치 · 대외 활동 리더 경험) × 견본 다섯이다. 원래 질문 · 꼬리 질문 · 지원자 답변 · 답변의 경우와 함께 `persona-examples.js` 에 있다.
- 면접위원 화면에서 다시 만든 질문에 붙는 견본 문장(가짜 서버 `PERSONA_REWRITE`, 참고 목업의 규칙 그대로): 전통형은 문장을 그대로 쓰고, 행동 탐색형은 앞에 "천천히 자세히 들려주세요. " · 끝에 " 그때의 상황, 맡은 일, 본인이 한 행동, 결과 순서로 말해 주세요.", 상황 가정형은 앞에 "가상 상황을 하나 드릴게요. ", 기술 심층형은 끝에 " 그렇게 선택한 이유와 고려한 다른 방법도 함께 말해 주세요.", 컬처핏형은 끝에 " 왜 그렇게 하고 싶었는지도 함께 말해 주세요." 직접 만든 페르소나는 원래 문장을 쓴다.

### 6) 목업과 실제의 차이 · 아직 없는 것

- 미리보기 · 비교의 바꾼 질문은 **직접 써 둔 예시이거나 규칙 흉내**다. 실제로는 면접위원이 고르면 AI가 면접 스타일 · 질문 길이 · 꼬리 질문 가이드 · 지침을 받아 원래 질문을 바꾸고, 질문 유형의 의도와 맞는지 · 금지 질문인지 다시 검사한다. 미리보기도 실제로는 AI가 만들어 보여 줄지 정해야 한다(12절).
- 페르소나를 고르는 곳: 면접위원이 질문을 다시 만들 때 "질문 다시 만들기" 팝업에서 각자 고른다(신입 조 면접 22절 3, 경력 면접 전 22절 5). 사용 중인 페르소나만 나온다. 고르지 않은 면접위원에게는 페르소나 없이 보인다(에이전트의 기본 페르소나는 2026-12-03에 뺐다). 참고 목업처럼 면접 준비 화면에서 질문마다 고르는 방식은 넣지 않았다(12절).
- 이미 고른 페르소나를 관리자가 꺼도 그 페르소나로 만든 질문의 표현과 질문의 페르소나 배지는 그대로다(2026-12-04 DB 대조 점검 C-5. 전에는 "페르소나 없이"로 나오고 표현이 빠졌다). 면접위원이 그 페르소나로 만든 질문이 있으면 지울 수 없다(409 `PERSONA_IN_USE`). 그때는 사용을 끈다.
- 삭제를 누르면 묻는 창에 "면접위원이 이 페르소나로 만든 질문이 있으면 삭제할 수 없습니다. 그때는 사용을 꺼 주세요(이미 만든 질문은 그대로 남습니다)."가 더 나온다. 막히면 묻는 창을 닫고 빨간 알림으로 서버의 까닭을 보인다(편집 팝업은 열린 채).
- "말투는 모두 정중한 존댓말"은 안내 글이다. 목업에는 말투를 바꾸는 칸이 없다.
- 추천이 없다. 에이전트의 추천 페르소나를 둘지와 함께 정한다(12절).
- 더하고 고친 것은 새로 고치면 처음으로 돌아간다.
- 배지 색: 이름 배지는 `lib/labels.js` 의 열 가지만 칠한다. 코드 관리에서 더한 색은 고를 수는 있지만 회색 점으로 보인다(9절). 실제는 추가 내용 1 · 2의 RGB로 칠한다.
- 참고 목업에 있지만 가져오지 않은 것: 페르소나 지도(보는 것 × 질문 시점의 2차원 그림), "채용 단위로 고정" 옵션(둘 다 참고 목업 화면에 나오지 않는 코드), 채용 유형별 기본 페르소나(우리는 에이전트의 기본 페르소나가 같은 일을 한다), 질문 유형과 안 맞는 페르소나를 막는 표(면접위원 화면에서 쓰는 것).

## 21. 시스템 관리 (`/admin`, `features/admin/`)

> **2026-11-30**: 개발팀 v2 화면을 가져와 이 절의 일부가 바뀌었다. 바뀐 것은 23절에 있고, 어긋나면 23절이 먼저다.

2026-11-27 기존 목업의 "시스템 관리"에서 가져왔다. 탭은 다섯이다. 사용자와 권한은 기존 목업에만 있던 화면이라 새로 썼고, AI 모델 · 시스템 상태 · 질문 은행은 개발팀 원본 파일을 가져와 고쳤다. 코드 관리는 2026-12-03 사용자 지시로 새로 더했다(9).

### 1) 구조와 주소

| 순서 | 탭 | 주소 | 제목 줄 오른쪽 | 파일 | 개발팀 원본의 주소 |
|---|---|---|---|---|---|
| 1 | 사용자와 권한 | `/admin` | "관리자 추가" | `UsersTab.vue` | (없음. 기존 목업 `/admin/users`) |
| 2 | AI 모델 | `/admin?tab=models` | - | `ModelsTab.vue` | `/admin/models` |
| 3 | 시스템 상태 | `/admin?tab=system` | - | `SystemStatusTab.vue` | `/admin/system` |
| 4 | 질문 은행 | `/admin?tab=bank` | "질문 추가" | `QuestionBankTab.vue` | `/question-bank` |
| 5 | 코드 관리 | `/admin?tab=codes` | "그룹 추가" | `CodesTab.vue` | (없음. 2026-12-03 새로) |

- 관리자만 들어온다. 면접위원이 주소를 치면 자기 처음 화면으로 간다.
- `AdminPage.vue` 가 `?tab=` 을 보고 탭 파일을 고른다. 모르는 값이면 사용자와 권한이 열린다. 신입 · 경력 화면과 같은 틀이다. 전환할 때는 탭 파일을 개발팀 원본의 주소에 잇는다.
- 머리 `AdminHead.vue`(다섯 탭 공통): 제목 "시스템 관리", 설명 "사용자의 역할, AI 작업에 쓰는 모델, 시스템 상태, 질문 은행, 코드를 관리합니다", 탭 줄(아이콘 15: 방패, 칩, 심박, 책꽂이, 나무 목록), 오른쪽에 그 탭의 주요 단추.
- AI 모델 · 시스템 상태 탭의 배치는 왼쪽 넓은 칸 + 오른쪽 380px이고, 화면 폭이 1400px보다 좁으면 오른쪽이 아래로 내려간다.

### 2) 사용자와 권한 (`UsersTab.vue`)

누가 면접위원이고 누가 관리자인지, 면접위원의 권한이 언제까지인지 본다. 역할은 둘이다: **면접위원**(`INTERVIEWER`), **관리자**(`ADMIN`).

**2026-12-04 DB 대조 점검로 바뀐 것**(docs/20261201/handoff-mockup-from-db-20261204.md 1-1 ~ 1-3. 사용자가 "권장안대로 상부터"):
- **만료되거나 거둔 권한은 줄을 지운다**(2026-12-02 결정 "회수를 시키는 게 맞다"). 그래서 "회수됨" 상태 · 탭 · 숫자와 "맡은 면접 없음"이 없다. 권한이 없는 사람은 목록에 나오지 않는다.
- **화면에서 주는 권한은 관리자뿐이다.** 면접위원 권한은 면접 일정으로만 생긴다. "면접위원으로 바꾸기" = 그 사람의 관리자 줄을 지운다(면접위원 줄은 건드리지 않는다).
- **관리자 권한은 사람이나 부서에 준다.** 부서에 주면 그 부서에 든 사람은 모두 관리자다(하위 부서는 들지 않는다).
- 한 사람이 관리자 줄과 면접위원 줄을 함께 가질 수 있다. 이때 화면은 관리자로 보인다(기한 없음). 그 사람은 관리자로 로그인해 위쪽 줄의 화면 전환 버튼으로 면접위원 화면을 열고 자기 면접을 본다(2026-12-09. 3절). 견본 관리자 김서연이 그렇다(목록에는 "관리자 · 기한 없음"으로 나온다).

**면접위원 권한**(2026-11-27 사용자 결정):
- 면접위원은 관리자가 손으로 넣지 않는다. **신입 면접위원 파일을 올리거나 경력 면접 일정을 가져올 때, 그 일정에 든 사람이 저절로 면접위원으로 추가되고 권한을 받는다**(사용자로 없으면 사번 · 이름 · 부서로 만든다).
- **만료일 = 그 사람이 맡은 마지막 면접일 + 3일**. 신입 · 경력을 둘 다 맡으면 둘을 합쳐 가장 늦은 면접일로 정한다. 예: 마지막 면접 12.01 → 만료일 12.04.
- **만료일 하루까지 쓰고, 그다음 날 0시에 권한 줄을 지운다.** 그 사람은 목록에서 빠지고, 로그인하면 403 `GRANT_NONE` "면접위원 권한이 없습니다. 면접 일정에 들어가면 권한이 생깁니다."로 막힌다(2026-12-04 DB 대조 점검. 전에는 "회수됨"으로 남기고 403 `GRANT_EXPIRED` 로 막았다). 권한을 지워도 그 사람이 남긴 메모 · 다시 만든 질문 · 물었음 표시는 남는다. 다음 채용에서 다시 일정에 들면 권한 줄을 새로 받는다.
- 일정을 다시 올리거나 다시 가져오면 일정에 든 사람의 만료일을 다시 계산한다(면접이 늘면 늘고 빠지면 준다). 일정에서 모두 빠진 사람은 앞서 받은 만료일을 그대로 둔다.
- 관리자는 이 규칙을 받지 않는다(기한 없음).
- 권한은 **일정이 들어올 때** 맞춘다: 로그인할 때도 먼저 일정으로 사용자를 맞추므로, 관리자가 "사용자와 권한" 화면을 연 적이 없어도 일정에 든 면접위원이 로그인할 수 있다(2026-11-27 전체 점검). 사번은 대소문자를 가리지 않는다.
- **맡은 면접이 남은 면접위원을 관리자로 바꾸려 하면** 역할 바꾸기 팝업에 주황 경고 "이 면접위원은 (마지막 면접일)까지 맡은 면접이 있습니다. 관리자로 바꾸면 면접위원 화면을 쓸 수 없어 그 면접을 진행할 수 없습니다. 면접 일정에서 먼저 다른 면접위원으로 바꿔 주세요."가 나온다(막지는 않는다).
- 권한의 상태(`lib/labels.js` 의 `GRANT_STATE`): **사용 중**(초록) / **곧 만료**(주황. 만료일까지 3일 안 = 마지막 면접일이 오늘이거나 지남) 둘이다.

**화면**
- 숫자 줄: 권한이 있는 면접위원(사용 중 + 곧 만료), 3일 안에 만료(있으면 주황), 관리자(명. 사람으로 받은 관리자), 관리자 부서(곳. 있을 때만).
- 카드 도구 줄: 검색 "이름, 사번 또는 부서"(부서 코드도 찾는다. 대소문자 무시, 화면에서 거른다), 탭(전체 / 면접위원 / 관리자. 관리자 탭에 관리자 부서 줄도 나온다), 오른쪽 "n명"(부서 줄도 센다). 줄 순서는 **관리자 부서(이름 순) → 관리자 → 면접위원(이름 순)**.
- **쪽 넘기기**(2026-11-27 사용자 지시 "너무 길다"): 한 쪽 20명. 표 아래 공통 부품 `Pager`("1–20 / 92명", 앞 · 다음 쪽 단추와 "1 / 5"). 검색 · 탭을 바꾸면 첫 쪽으로 돌아간다.
- 표 열: **사용자**(240px) · **부서**(200px) · **역할**(130px. 배지: 관리자 파란 점, 면접위원 초록 점) · **권한 기간**(남는 폭) · 화살표.
  - 사람 줄: 이름(본인이면 작은 "나"), 아래 사번. 사번 뒤에 권한을 받은 곳 "· 신입 면접 일정" / "· 경력 면접 일정" / "· 신입 면접 일정 · 경력 면접 일정"(2026-12-05: 받은 곳 코드를 `MANUAL`(관리자가 줌) · `NEW_GRAD_SCHEDULE` · `EXPERIENCED_SCHEDULE` 로. 코드 그룹 `GRANT_SOURCE`. 관리자가 주는 화면은 아직 없다), 부서로만 관리자 권한을 받은 사람은 "· 부서로 받은 관리자". 권한 기간: 면접위원은 상태 배지와 한 줄 "12.06 (일)까지 · 마지막 면접 12.03 (목)", 관리자는 흐린 "기한 없음"(마우스를 올리면 역할을 정한 날과 사람). 누르면 역할 바꾸기 팝업.
  - **관리자 부서 줄**: 건물 아이콘 + 부서 이름 + 작은 "부서", 아래 "부서 코드 · 이 부서에 든 n명". 부서 칸에 부서 이름, 역할 "관리자", 권한 기간 흐린 "기한 없음"(마우스를 올리면 추가한 날과 사람). 누르면 관리자 부서 팝업.
  - 부서로만 관리자 권한을 받은 사람은 사람 줄로 나오지 않고 부서 한 줄로 보인다. 다만 면접 일정에도 들어 있으면 사람 줄로도 나온다(역할은 관리자, "· 부서로 받은 관리자").
- 카드 아래 글: "면접위원은 신입 일정 파일이나 경력 채용 시스템의 면접 일정에 들어오면 저절로 추가되고 권한을 받습니다. 권한은 맡은 마지막 면접일 3일 뒤까지이고, 그다음 날 0시에 회수되어 목록에서 빠집니다. 일정이 바뀌면 만료일을 다시 계산합니다. 관리자는 사람이나 부서로 주고, 기한이 없습니다. 사용자를 누르면 역할을 바꿀 수 있습니다."
- **권한은 받은 곳(신입 일정 · 경력 일정)마다 따로다**(2026-12-04 DB 대조 점검 C-11, DB 3.2): 신입 일정을 올리면 신입 쪽 만료일만 다시 계산하고 경력 쪽 만료일은 그대로 둔다(경력도 같다). 일정에서 빠진 사람의 그 곳 권한은 지우지 않고 만료일까지 둔다. 만료는 곳마다 따로 지운다. 화면에는 묶어서 한 줄로 보인다: 권한을 받은 곳은 아직 남은 곳만, 만료일과 "마지막 면접"은 늦은 쪽(전에는 신입 일정이 들어오면 경력 쪽 기한까지 하나로 다시 계산했다).
- 빈 화면: "찾는 사용자가 없습니다 / 검색어나 역할을 바꿔 보세요.", "등록된 사용자가 없습니다 / 관리자 추가를 눌러 사번이나 부서로 추가해 주세요. 면접위원은 면접 일정이 들어오면 저절로 추가됩니다."
- **역할 바꾸기 팝업**(= 관리자 권한 주기 · 빼기): 머리(이름, 역할 배지, "부서 · 사번"), "역할" 아래 역할 카드 둘(하나만 고른다. 고른 카드는 파란 테두리)
  - 면접위원: "관리자 권한을 뺍니다. 면접 일정에 들어 있으면 맡은 면접의 지원자와 질문을 보고 면접을 진행합니다."
  - 관리자: "신입, 경력, 에이전트 관리(질문 준비, 꼬리 질문 추천, 리포트 작성), 페르소나, 시스템 관리를 씁니다."
  - 관리자를 면접위원으로 고르고 그 사람이 맡은 면접이 없으면 주황 경고 "이 사람은 맡은 면접이 없습니다. 관리자 권한을 빼면 사용자 목록에서 빠지고, 다음에 면접 일정에 들어가면 다시 나옵니다."
  - 면접위원이면 회색 줄에 권한 배지와 권한 기간 한 줄.
  - 아래 글 "바꾼 역할은 그 사용자가 다음에 로그인할 때부터 적용됩니다. 여기서는 관리자 권한을 주고 뺍니다. 면접위원 권한은 면접 일정으로만 생기고, 권한 기간도 여기서 고칠 수 없습니다. 관리자이면서 면접 일정에 든 사람은 관리자로 보이고 기한이 없습니다."(전 글 "한 사람은 역할을 하나만 가집니다"는 뺐다)
  - 단추 "취소", **"저장"**(지금과 다른 역할을 골랐을 때 켜진다. 누르는 동안 "저장하는 중…"). 알림: 관리자로 "(이름)님을 관리자로 바꿨습니다." / 면접위원으로 "(이름)님의 관리자 권한을 뺐습니다. 면접 일정에 들어 있어 면접위원으로 남습니다." 또는 "(이름)님의 관리자 권한을 뺐습니다. 맡은 면접이 없어 목록에서 빠졌습니다."
  - 본인 줄: 주황 안내 "내 역할은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요."가 나오고 역할 카드와 저장이 꺼진다.
  - **부서로만 관리자 권한을 받은 사람**: 주황 안내 "(부서) 부서로 받은 관리자 권한입니다. 여기서 바꿀 수 없습니다. 빼려면 목록에서 (부서) 부서 줄을 빼 주세요."가 나오고 역할 카드와 저장이 꺼진다.
- **관리자 부서 팝업**(관리자 부서 줄을 누르면): 머리(건물 아이콘, 부서 이름, "관리자" 배지, "부서 코드 · 이 부서에 든 n명 · 추가한 날 추가한 사람 추가"), 글 "이 부서에 든 사람은 모두 관리자입니다. 하위 부서는 들지 않습니다. 빼면 이 부서로 받은 관리자 권한이 없어집니다. 사람으로 받은 관리자 권한과 면접 일정으로 받은 면접위원 권한은 그대로입니다." 단추 "취소", 빨간 **"빼기"**(누르는 동안 "빼는 중…"). 알림 "(부서) 부서의 관리자 권한을 뺐습니다." 내가 든 부서이고 나에게 사람으로 받은 관리자 권한이 없으면 주황 안내 "내가 든 부서입니다. 내 권한은 스스로 바꿀 수 없어 뺄 수 없습니다. 다른 관리자에게 요청해 주세요."가 나오고 "빼기"가 꺼진다.
- **관리자 추가 팝업**(제목 줄 단추 "관리자 추가". 면접위원은 여기서 추가하지 않는다): 맨 위 "추가할 대상" 고르기 **사람 / 부서**(처음 사람).
  - **사람**: 입력은 **사번 하나**(대소문자 무시. 예시 "예: E1010"). **"찾기"**(또는 Enter. 사번이 비면 꺼짐, 찾는 동안 "찾는 중…")로 인사 정보에서 이름 · 부서를 가져온다. 도움말 "사번만 넣으면 이름과 부서는 인사 정보에서 가져옵니다. 면접위원은 여기서 추가하지 않습니다. 면접 일정이 들어오면 저절로 추가됩니다." 못 찾으면 그 자리에 빨간 글 "인사 정보에서 찾을 수 없는 사번입니다.", 이미 관리자면 "이미 관리자입니다.", 목록에 있는 면접위원이면 "이미 목록에 있는 면접위원입니다. 목록에서 눌러 관리자로 바꿔 주세요.", 관리자 부서에 든 사람이면 "부서((부서))로 이미 관리자 권한이 있습니다." 찾으면 그 사람(왼쪽 파란 세로선, 이름, "부서 · 사번")과 흐린 글 "관리자로 추가합니다. 관리자는 기한 없이 신입, 경력, 에이전트 관리, 페르소나, 시스템 관리를 씁니다." 사번을 고치면 찾은 사람이 사라진다. 알림 "(이름)님을 관리자로 추가했습니다."
  - **부서**: 입력 "부서"(예시 "예: People팀") + **"찾기"**(또는 Enter). 도움말 "부서 이름이나 코드로 찾습니다. 그 부서에 든 사람은 모두 관리자가 됩니다. 하위 부서는 들지 않습니다." 찾은 부서가 줄로 나온다(8개까지. 건물 아이콘, 이름, "코드 · n명"). 줄을 누르면 고른다(옅은 파란 바탕 + 오른쪽 "고름"). 이미 관리자 부서면 흐리게 "이미 관리자 부서"이고 고를 수 없다. 없으면 "찾는 부서가 없습니다." 고르면 흐린 글 "(부서) 부서를 관리자로 추가합니다. 목록에는 부서 한 줄로 보입니다." 글을 고치면 찾은 것과 고른 것이 사라진다. 알림 "(부서) 부서를 관리자로 추가했습니다. 이 부서에 든 n명이 관리자 화면을 씁니다."
  - 단추 "취소", **"추가"**(사람을 찾았거나 부서를 골랐을 때 켜진다. 누르는 동안 "추가하는 중…").
- 입력 부담: 이름 · 부서를 받지 않는다. 사번이나 부서 이름만 받고 나머지는 인사 정보 · 부서 표에서 가져와 보여 준다.

### 3) AI 모델 (`ModelsTab.vue`)

- **왼쪽 카드 "작업별 모델"**(머리 오른쪽 "바꾼 모델은 그 뒤에 시작하는 작업부터 쓰입니다")
  - 표 열: 작업(이름 + 설명) · 지금 모델(상태가 정상이 아니면 옆에 "지연" · "멈춤" 배지) · 평소 걸리는 시간 · 바꿀 모델(고르기) · "바꾸기".
  - 묶음 셋: "면접 중(빠른 응답이 필요한 작업)" — 문장 다듬기 · 화자 구분, 꼬리 질문 추천 / "면접 전 · 후(품질이 중요한 작업)" — 사전 리포트와 질문, AI 리포트 / "음성 인식" — 음성 인식.
  - 고르기에는 그 작업과 같은 종류(LLM / 음성 인식)의 모델만 나온다. 하나뿐이면 꺼진다. 멈춘 모델은 "(멈춤)"으로 보이고 고를 수 없다. "바꾸기"는 지금과 다른 모델을 골랐을 때 켜진다.
  - "바꾸기" → 확인 팝업 "모델 바꾸기": "(작업)의 모델을 바꿀까요?", "지금 모델 → 새 모델", "바꾼 뒤에 시작하는 작업부터 새 모델을 씁니다. 진행 중인 면접 방은 다음 발화부터 적용됩니다.", 새 모델이 정상이 아니면 주황 글 "이 모델은 지금 "지연" 상태입니다." 단추 "취소"(고른 값을 되돌린다), "바꾸기". 알림 "(작업)의 모델을 (모델)(으)로 바꿨습니다."
  - 각주 "진행 중인 면접 방은 다음 발화부터 새 모델을 씁니다. 이미 만든 사전 리포트와 AI 리포트는 바뀌지 않으며, 다시 만들면 새 모델로 만듭니다."
- **오른쪽 카드 "쓸 수 있는 모델"**(n개): 이름, 상태 배지(정상 / 지연 / 멈춤), 종류와 설명.
- **오른쪽 카드 "최근에 바꾼 것"**: 작업, "앞 모델 → 새 모델", "시각 · 바꾼 사람". 다섯 개까지. 없으면 "바꾼 기록이 없습니다."
- 견본 모델: Gemma 4, 가우스, DS Assistant(LLM. DS Assistant 는 지연), Whisper large-v3(음성 인식). 작업 다섯의 지금 모델과 평소 시간: 문장 다듬기 · 화자 구분 Gemma 4 · 2초, 꼬리 질문 추천 Gemma 4 · 4초, 사전 리포트와 질문 DS Assistant · 30초, AI 리포트 DS Assistant · 1분 20초, 음성 인식 Whisper large-v3 · 2초.

### 4) 시스템 상태 (`SystemStatusTab.vue`)

- **"지금 상태"**(공통 부품 `SystemStatusPanel`. 위쪽 줄 상태 단추의 팝업과 같은 내용)
  - 서비스 연결 상태(오른쪽 "hh:mm 확인"): 백엔드(면접 기록 저장), DB(Oracle), Agent(면접 방 실시간 처리), 음성 인식(Whisper), LLM(질문 · 꼬리 질문 · 리포트). 칸마다 상태 배지. 정상이 아니면 주황 설명(견본: LLM 지연 "응답이 평소보다 느립니다. 꼬리 질문과 리포트가 늦게 나올 수 있습니다."). 세 칸씩 그리고 남는 칸은 비워 둔다.
  - 지금 요청하면 기다리는 시간: 사전 리포트와 질문 만들기 "약 45초 · 평소 30초", AI 리포트 초안 "약 1분 50초 · 평소 1분 20초". 평소의 1.5배를 넘으면 주황.
- **"일별 면접 세션"**(오른쪽 "최근 7일 · 합계 n건"): 막대 일곱 개. 가장 많은 날을 가득 찬 높이로 삼고, 오늘 막대만 파랗다.
- **오른쪽 "분석 작업 대기열"**: 작업 · 대기 · 실행 중(사전 리포트와 질문, AI 리포트). 대기가 있으면 주황 숫자. 각주 "대기가 쌓이면 ‘지금 요청하면 기다리는 시간’이 늘어납니다. 면접위원에게는 위쪽 줄의 상태 단추로 연결 상태와 기다리는 시간이 보입니다."
- 10초마다 다시 읽는다.

### 5) 질문 은행 (`QuestionBankTab.vue`)

면접에서 자주 쓰는 질문을 모아 둔다. 질문마다 **에이전트**를 하나 정하고, 그 에이전트를 쓰는 면접에서 면접위원이 이 질문을 말하면 알아본다. **에이전트의 질문 유형으로 만드는 질문과는 따로 관리한다.**

- 카드 도구 줄: 검색 "질문 검색"(0.25초 뒤 서버에 묻는다), 에이전트 탭(전체 + 질문이 있는 에이전트의 이름 "신입 · 공채 · 직무 면접" …), 오른쪽 "n개".
- 표 열: **분야 · 분류**(130px. 분야 굵게, 아래 흐린 분류. 없으면 "분야 없음" · "분류 없음") · **에이전트**(240px) · **질문**(남는 폭) · 지우기(휴지통).
- 카드 아래 글: "면접 중에 면접위원이 여기 있는 질문을 말하면 알아봅니다. 에이전트의 질문 유형으로 만드는 질문과는 따로 관리합니다."
- 빈 화면: "찾는 질문이 없습니다 / 검색어나 에이전트를 바꿔 보세요.", "등록된 질문이 없습니다 / 질문 추가를 눌러 자주 쓰는 질문을 넣어 주세요."
- **질문 추가 팝업**: **분야**(고르기. 코드 관리의 "질문 은행 분야" `QUESTION_BANK_FIELD` 의 쓰는 코드, 처음은 "분야 고르기"로 비어 있다. 도움말 "코드 관리의 \"질문 은행 분야\"에서 고릅니다." 2026-12-05부터. 전에는 직접 적었다) · 분류(한 줄, 직접 적는다, 50자까지, 예: CS기초. 도움말 "직접 적습니다. 비워 둬도 됩니다.") · **에이전트**(고르기. 사용 여부와 면접 AI 사용 여부가 모두 Y인 에이전트(면접 중에 AI가 알아보는 질문이라서). 처음 값은 보고 있는 탭의 에이전트, 없으면 사용 중인 첫 직무 면접 에이전트. 도움말 "이 에이전트를 쓰는 면접에서 면접위원이 이 질문을 말하면 알아봅니다.") · 질문(세 줄). 단추 "취소", **"추가"**(분야 · 에이전트 · 질문이 있을 때 켜진다). 서버는 분야가 쓰는 코드가 아니면 400 `BANK_FIELD` "분야를 골라 주세요.", 분류가 50자를 넘으면 400 `BANK_CATEGORY`. 분야 목록은 `GET /question-bank/fields`(명세에 없는 제안) `{ items[{ code, name }] }`, 목록의 줄에는 `jobName`(분야 이름)이 붙는다. 알림 "질문을 추가했습니다." 새 질문은 맨 위에 들어가고, 검색과 탭을 풀어 보여 준다.
- **지우기 확인 팝업** "질문 지우기": "이 질문을 질문 은행에서 지울까요?"와 그 질문. 단추 "취소", "지우기". 알림 "질문을 지웠습니다."
- 견본 여덟 개: 신입 · 공채 · 직무 면접 6(SW 3, AI 2, HW 1), 신입 · 공채 · 인성 면접 1, 경력 · 기업경력 · 직무 면접 1.

### 6) 데이터

- 사용자(목록의 한 줄) `{ kind: 'USER', id, employeeNo, name, department, role, adminVia, hasGrant, roleAt, roleBy, grant, me }`. `role`: 실제 역할(개인이나 부서로 관리자 권한이 있으면 `ADMIN`). `adminVia`: 관리자 권한을 받은 곳 `PERSON` · `DEPARTMENT`(부서로만) · null. `hasGrant`: 면접 일정으로 받은 면접위원 권한이 있는가(관리자 권한을 빼면 면접위원으로 남는가). `roleAt` · `roleBy`: 역할을 정한 때와 사람. `me`: 지금 로그인한 본인. 모두 제안 값이다(2026-12-04 DB 대조 점검에 `kind` · `adminVia` · `hasGrant` 를 더함).
- 관리자 부서(목록의 한 줄) `{ kind: 'DEPARTMENT', id: 'D:부서 코드', code, name, department, role: 'ADMIN', memberCount, roleAt, roleBy, me }`. `memberCount`: 그 부서에 든 사람 수. `me`: 내가 든 부서. 제안 값(2026-12-04 DB 대조 점검 A-8).
- 부서(찾은 결과) `{ code, name, memberCount, admin }`. `admin`: 이미 관리자 부서인가. 목업의 부서 견본은 `mocks/data.js` 의 `departments` 여섯(코드는 임의).
- 인사 정보(사번으로 찾은 결과) `{ employeeNo, name, department }`.
- 모델 `{ id, kind(LLM|STT), name, note, status(OK|DEGRADED|DOWN) }`, 작업 `{ key, group(REALTIME|QUALITY|STT), kind, label, description, modelId, usualSeconds }`, 바꾼 기록 `{ taskKey, taskLabel, fromName, toName, changedAt, changedBy }`.
- 시스템 상태는 8절.
- 질문 은행의 질문 `{ id, jobCode, category, agentId, text }`. `jobCode` 분야, `agentId` 에이전트(제안 값). 새로 넣는 질문에는 서버가 그 에이전트의 면접 종류를 `interviewType`(명세의 값)으로 함께 넣는다.
- 코드 그룹과 코드는 9.

### 7) API (모의)

| 방식 | 경로 | 명세 | 설명 |
|---|---|---|---|
| GET | `/admin/users` | 제안 | 사용자 목록 `{ items }`. 관리자 부서 줄(이름 순) → 관리자 → 면접위원(이름 순). **개인 관리자 줄이나 쓸 수 있는 면접위원 권한이 있는 사람만** 사람 줄로 나온다(2026-12-04 DB 대조 점검). 사람 줄의 `grant`(면접위원만. 관리자는 null): `{ state(ACTIVE · SOON), newGradLast, experiencedLast, lastDate, expiresOn, daysLeft, sources[NEW_GRAD · EXPERIENCED] }`(제안 값. `REVOKED` · `NONE` 은 없앴다) |
| GET | `/admin/departments?q=` | 제안 | 관리자 추가 > 부서 찾기(이름 · 코드, 8개까지) `{ items[부서] }`. 글이 비면 빈 목록(2026-12-04 DB 대조 점검 A-8) |
| DELETE | `/admin/departments/:code` | 제안 | 관리자 부서 빼기 = 그 부서 줄을 지운다. 관리자 부서가 아니면 404 `DEPARTMENT_NOT_FOUND` "관리자 권한이 있는 부서가 아닙니다.", 내가 든 부서이고 나에게 개인 관리자 줄이 없으면 409 `SELF_ROLE` "내 권한은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요.", 빼면 관리자가 없으면 409 `LAST_ADMIN` "관리자가 한 명은 있어야 합니다."(2026-12-04 DB 대조 점검 A-8) |
| GET | `/admin/users/lookup?employeeNo=` | 제안 | 사번으로 사람 찾기(사용자 + 인사 정보). 이미 관리자면 409 `USER_EXISTS` "이미 관리자입니다.", 목록에 있는 면접위원이면 409 `USER_EXISTS` "이미 목록에 있는 면접위원입니다. 목록에서 눌러 관리자로 바꿔 주세요.", 관리자 부서에 든 사람이면 409 `ALREADY_ADMIN` "부서((부서))로 이미 관리자 권한이 있습니다.", 없으면 404 `HR_NOT_FOUND` "인사 정보에서 찾을 수 없는 사번입니다." |
| POST | `/admin/users` | 제안 | 관리자 추가. 보내는 값 `{ employeeNo, role }`(사람. 찾기와 같은 규칙) 또는 `{ departmentCode, role }`(부서. 없는 부서 404 `DEPARTMENT_NOT_FOUND` "부서를 찾을 수 없습니다.", 이미 관리자 부서 409 `DEPARTMENT_EXISTS` "이미 관리자 권한이 있는 부서입니다."). 역할이 `ADMIN` 이 아니면 400 `ROLE_INVALID` "면접위원은 면접 일정이 들어오면 저절로 추가됩니다. 여기서는 관리자만 추가합니다." 답은 사람 줄 또는 관리자 부서 줄 |
| PATCH | `/admin/users/:id` | 제안 | 역할 바꾸기 `{ role }` = 관리자 권한 주기 · 빼기(2026-12-04 DB 대조 점검 A-3). `ADMIN`: 개인 관리자 줄을 넣는다(관리자 부서에 든 사람이면 409 `ALREADY_ADMIN`). `INTERVIEWER`: 개인 관리자 줄을 지운다(면접위원 줄은 그대로. 부서로만 받은 사람이면 409 `DEPT_ADMIN` "부서((부서))로 받은 관리자 권한입니다. 목록에서 그 부서 줄을 빼 주세요."). 답에 `listed`(바꾼 뒤에도 목록에 사람으로 나오는가). 본인이면 409 `SELF_ROLE` "내 역할은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요.", 빼면 관리자가 없으면 409 `LAST_ADMIN` "관리자가 한 명은 있어야 합니다."(부서로 받은 사람도 센다), 없는 id 는 404 `USER_NOT_FOUND` |
| GET | `/admin/models` | 화면 시안 | `{ models, tasks, history }` |
| PUT | `/admin/models/tasks/:key` | 화면 시안 | 작업의 모델 바꾸기 `{ modelId }`. 없는 작업 404 `MODEL_TASK_NOT_FOUND`, 종류가 다른 모델 400 `MODEL_NOT_AVAILABLE` "이 작업에 쓸 수 없는 모델입니다.", 멈춘 모델 409 `MODEL_DOWN` "멈춰 있는 모델로는 바꿀 수 없습니다." |
| GET | `/question-bank?q=&agentId=` | 있음 + 제안 | 질문 목록 `{ items }`. `agentId` 로 거르는 것이 제안 |
| POST | `/question-bank` | 있음 + 제안 | 추가. 보내는 값 `jobCode, category, agentId, text`. 에이전트가 없으면 400 `BANK_AGENT` "에이전트를 골라 주세요.", 사용 여부나 면접 AI 사용 여부가 N인 에이전트면 400 `BANK_AGENT_OFF` "면접 AI를 쓰는 에이전트만 고를 수 있습니다.", 질문이 비면 400 `BANK_TEXT` "질문을 적어 주세요." |
| DELETE | `/question-bank/:id` | 있음 | 지우기 |
| (여러 개) | `/admin/code-groups…` | 제안 | 코드 관리. 9의 API 표 |

- `/admin/…` 경로와 질문 은행의 추가 · 지우기는 관리자가 아니면 403 `FORBIDDEN` "관리자만 할 수 있습니다."
- 로그인(`POST /auth/dev-login`)은 이 사용자 목록에서 사번을 찾는다. 그래서 추가한 관리자와 일정으로 들어온 면접위원이 로그인할 수 있다. 관리자 부서에 든 사람은 사용자로 없어도 인사 정보에서 찾아 들어온다. 쓸 수 있는 권한이 없으면 403 `GRANT_NONE` 으로 막는다(위).

### 8) 목업과 실제의 차이 · 아직 없는 것

9절의 표에 적었다(사용자와 권한, AI 모델, 시스템 상태, 질문 은행, 코드 관리). 그 밖에:

- 사용자를 지우는 기능이 없다(기존 목업에도 없었다).
- 로그인 화면의 계정 고르기 세 명은 고정이다. 역할을 바꿔도 그 화면의 설명 글("관리자 · People팀" 등)은 바뀌지 않는다.

### 9) 코드 관리 (`CodesTab.vue`)

2026-12-03 사용자 지시로 더한 다섯째 탭이다. 화면과 프로그램에 박혀 있던 값(상태 · 구분 · 고르는 목록)을 코드로 꺼내 한곳에서 관리한다. 개발팀 원본 · 기존 목업에 없는 화면이라 새로 썼고, 모양은 사용자와 권한 · 질문 은행 탭을 따랐다.

**낱말과 구조**(2026-12-03 사용자 결정)

- 표는 둘이다. **코드 그룹**(마스터. 값 목록 하나. 예: 질문 생성 결과)과 그 아래의 **코드**(서브. 값 하나. 예: 대체 질문).
- 코드는 번호가 아니라 **그룹 코드**(영문. 예: `QUESTION_RESULT`)로 코드 그룹에 이어진다.
- 코드마다 **추가 내용** 세 칸이 있다. 코드에 더 적어 둘 것을 넣는 자리다. 칸의 이름은 저장하지 않는다. 화면에는 늘 "추가 내용 1 · 2 · 3"으로 보이고, 칸마다 무엇을 적는지는 코드 그룹의 설명에 글로 적는다(예: "추가 내용 1에는 그 형식으로 보는 확장자, 추가 내용 2에는 글자를 뽑는 방법을 적습니다").
- DB 표: `common_code_group` · `common_code`(`docs/20261201/db-design.md` 3.59 · 3.60, 규칙 `db-rules.md` 14절). DB의 표 이름은 화면에 내지 않는다. 그룹 코드와 코드 값은 화면에 흐린 글자로 보인다(개발자와 맞춰 볼 때 쓰는 값이라서).

**규칙**

1. **관리자가 화면에서 코드 그룹을 더한다. 어느 그룹에나 코드를 더하고 사용을 끈다**(2026-12-03 사용자 결정 "관리자가 코드 관리를 하려고 해당 페이지를 만들었는데 이건 아닌 것 같다. 그룹을 추가할 수 있게 하고 그룹별 코드도 추가할 수 있게 하자"). 처음에는 그룹을 "추가 가능 · 고정" 두 가지로 나눠 고정 그룹에서는 코드를 더하지도 사용을 끄지도 못하게 하고 그룹은 화면에서 더하지 않았는데, 같은 날 그 구분을 없앴다.
2. **그룹을 더할 때 그룹 이름 · 그룹 코드 · 설명을 적는다.** 그룹 코드는 관리자가 적고, 더한 뒤에는 바꾸지 않는다(코드가 이 값으로 그룹에 이어진다). 그룹을 고치거나 지우는 화면은 없다(12절).
3. **코드를 더할 때 이름과 코드 값을 적는다**(2026-12-03 사용자 결정 "코드도 직접 입력할 수 있도록". 처음에는 이름만 적고 서버가 `그룹 코드_두 자리 번호`로 붙였다). 코드 값은 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄만 쓰며(50자까지), 그룹 안에서 겹치지 않고, 더한 뒤에는 바꾸지 않는다.
4. **코드는 지우지 않고 사용을 끈다.** 이미 저장된 값의 이름이 계속 보여야 하기 때문이다. 사용을 끄면 새로 고를 수 없다(권장안대로 정함).
5. **배지 색은 코드 추가 · 고치기 팝업에서 고른다**(2026-12-06 사용자 결정 "권장쪽으로 수정하자", `codes.md` 2.29. 그 전에는 화면에 보이지 않고 고치지도 않았다). 고르는 것은 상태 배지 색(`STATUS_COLOR`) 그룹의 사용 중인 코드와 "점 없음"이다. 목록에는 색 열을 두지 않는다("화면 모양" 열은 2026-12-03 사용자 지시로 뺐다). 상태 배지 색 그룹 자기 코드와 페르소나 이름 배지 색(`BADGE_COLOR`)의 코드에는 칸이 없다(색이 추가 내용에 있다).
6. **프로그램이 값을 보고 동작하는 그룹**(면접 상태, 질문 생성 결과 등)도 화면에서 막지 않는다. 다만 그런 그룹에 코드를 더해도 프로그램을 함께 고치기 전에는 그 값이 쓰이지 않고, 사용을 꺼도 프로그램은 그 값을 계속 쓴다. DB의 허용 값 제약(`CHECK`)은 그대로 둔다(임시). 그런 그룹(`programUsed` Y. 31개 가운데 27개)을 고르면 오른쪽 카드 머리와 코드 추가 팝업에 안내 한 줄을 보인다: "이 그룹은 프로그램이 값을 보고 동작합니다. 새로 더한 코드는 개발이 반영된 뒤에 쓰입니다."(2026-12-06, 글은 임시).
7. **다른 화면은 코드 표의 이름 · 순서 · 배지 색을 쓴다**(2026-12-06 사용자 결정 "권장대로 하자", `codes.md` 0.1절). 여기서 저장하면(코드 추가 · 고치기 · 순서 · 그룹 추가) 화면이 쓰는 코드(`GET /codes`)를 다시 받아 다른 화면에 바로 보인다. 다른 사람의 화면에는 다음 로그인(또는 새로 고침) 때 보인다. 사용을 끈 코드는 다른 화면의 고르는 칸 · 탭에서 빠지고, 이미 저장된 줄에서는 이름이 그대로 보인다.

**화면**

- 제목 줄 오른쪽: **"그룹 추가"**(주요 단추, 폴더 + 아이콘. 읽는 중이거나 읽기에 실패했으면 꺼진다). "코드 추가"는 여기에 두지 않고 오른쪽 카드의 머리에 둔다(2026-12-03 사용자 지시 "같이 있으니깐 이상해").
- 숫자 줄: 코드 그룹 n개 · 코드 n개 · 사용을 끈 코드 n개(견본 31 · 120 · 0).
- 읽기에 실패하면 카드 하나에 `LoadFailed` "코드를 불러오지 못했습니다" + 다시 시도.
- 배치: 왼쪽 360px **코드 그룹** 카드 + 오른쪽 남는 폭 **코드** 카드(`grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]`). 기준 화면 1366×768에서 가로로 넘치지 않는다.
- **왼쪽 카드(코드 그룹)**
  - 도구 줄: 검색 "그룹 또는 코드 이름"(그룹 이름 · 그룹 코드 · 그 그룹의 코드 이름을 함께 찾는다. "대체 질문"으로 찾으면 질문 생성 결과가 나온다. 화면에서 거른다), 오른쪽 "n개". 탭은 없다(전체 · 추가 가능 · 고정 탭은 2026-12-03에 뺐다).
  - 목록(카드 안에서 세로로 넘긴다): 줄마다 그룹 이름(굵게), 아래 흐린 글자 "코드 n개 · 그룹 코드", 줄 끝 화살표. 고른 줄은 옅은 파란 바탕과 파란 화살표.
  - 줄을 누르면 그 그룹을 고른다. 고른 그룹은 주소에 남는다(`/admin?tab=codes&group=QUESTION_RESULT`). 주소에 없거나 모르는 값이면 보이는 첫 그룹이 열린다.
  - 빈 화면: "찾는 코드 그룹이 없습니다 / 검색어를 바꿔 보세요.", "등록된 코드 그룹이 없습니다 / 그룹 추가를 눌러 코드 그룹을 넣어 주세요."
- **오른쪽 카드(고른 그룹의 코드)**
  - 머리: 왼쪽에 그룹 이름 + 흐린 그룹 코드, 아래 그룹의 설명(없으면 흐린 "설명 없음"). "프로그램이 봄" 그룹이면 그 아래 왼쪽 주황 세로선 + "이 그룹은 프로그램이 값을 보고 동작합니다. 새로 더한 코드는 개발이 반영된 뒤에 쓰입니다." 오른쪽에 작은 단추 **"코드 추가"**(+ 아이콘. 고른 그룹에 코드를 더하는 팝업을 연다). 배지는 없다.
  - 표 열: **순서**(92px. 위 · 아래 화살표 단추. 첫 줄의 위, 마지막 줄의 아래는 꺼진다) · **이름**(250px. 이름 굵게, 아래 흐린 코드 값. 사용을 끈 코드는 흐리게) · **설명 · 추가 내용**(남는 폭. 설명 두 줄까지, 없으면 흐린 "설명 없음". 그 아래 값이 있는 칸만 "추가 내용 1 값" 한 줄씩, 길면 말줄임하고 전체는 `title`) · **사용**(60px. 모든 그룹에서 보인다. `YnBadge`) · 화살표.
  - 줄을 누르면(또는 줄에서 Enter) **코드 고치기 팝업**이 열린다. 순서 단추는 누르는 즉시 저장한다(알림 없음. 저장하는 동안 단추가 꺼진다).
  - 카드 아래 글: "코드를 누르면 이름과 설명, 배지 색, 추가 내용, 사용 여부를 고칠 수 있습니다. 고친 이름 · 순서는 다른 화면에도 바로 보입니다. 쓰지 않는 코드는 지우지 않고 사용을 끕니다. 사용을 끄면 새로 고를 수 없고, 이미 저장된 값의 이름은 그대로 보입니다." 배지 색 칸이 없는 그룹(상태 배지 색 · 배지 색)에서는 "배지 색, "을 뺀다.
  - 코드가 없는 그룹(막 더한 그룹): 표 대신 빈 화면 "등록된 코드가 없습니다 / 위의 코드 추가를 눌러 이 그룹의 코드를 넣어 주세요." 단추는 머리의 "코드 추가"를 쓴다.
- **코드 그룹 추가 팝업**(`Modal`. 2026-12-03)
  - **그룹 이름**(한 줄, 100자. 빈 칸 안내 "예: 면접 장소". 도움말 "목록에 보이는 이름입니다. 다른 그룹과 겹치지 않아야 합니다." 이미 있는 이름이면 도움말 자리에 빨간 글 "같은 이름의 코드 그룹이 이미 있습니다.")
  - **그룹 코드**(한 줄, 50자. 빈 칸 안내 "예: INTERVIEW_PLACE". 도움말 "이 그룹을 가리키는 값입니다. 영문 대문자 · 숫자 · 밑줄(_)로 적습니다. 추가한 뒤에는 바꾸지 못합니다."). 적는 대로 소문자는 대문자로, 빈칸과 `-` 는 밑줄로 바꿔 준다. 모양이 틀리면(영문 대문자로 시작하지 않거나 다른 글자가 있으면) 빨간 글 "영문 대문자로 시작하고 영문 대문자 · 숫자 · 밑줄(_)만 쓸 수 있습니다.", 이미 있으면 "이미 있는 그룹 코드입니다."
  - **설명**(세 줄, 1,000자. 빈 칸 안내 "이 그룹을 어디에 쓰는지 적습니다". 도움말 "코드의 추가 내용 1 · 2 · 3에 무엇을 적는지도 여기에 적어 둡니다."). 비워도 된다.
  - 아래 글: "목록의 맨 아래에 들어갑니다. 추가한 뒤 코드 추가로 이 그룹의 코드를 넣습니다."
  - 단추 "취소", **"추가"**: 그룹 이름이나 그룹 코드가 비었거나 빨간 글이 있으면 꺼진다. 추가하는 동안 "추가하는 중…".
  - 추가하면 팝업이 닫히고 검색어를 지운 뒤 새 그룹을 고른다(주소 `&group=새 그룹 코드`, 왼쪽 목록을 그 줄까지 내린다). 알림 "(그룹 이름) 그룹을 추가했습니다. 코드를 넣어 주세요." 서버가 막으면 그 글이 알림으로 뜨고 팝업은 그대로 둔다.
- **코드 고치기 팝업**(`Modal`)
  - 머리: 고치기 전 이름(크게), 아래 흐린 "그룹 이름 · 코드 값".
  - **이름**(한 줄, 100자. 도움말 "화면에 보이는 이름입니다. 고치면 이미 저장된 값도 새 이름으로 보입니다.") · **설명**(두 줄, 1,000자. 빈 칸 안내 "이 코드가 어떤 때 쓰이는지 적습니다") · 선 아래 **추가 내용 1 · 2 · 3**(한 줄씩, 칸마다 1,000자. 왼쪽에 라벨, 오른쪽에 입력 칸. 도움말 "코드마다 더 적어 두는 내용입니다. 칸마다 무엇을 적는지는 그룹의 설명을 따릅니다. 쓰지 않는 칸은 비워 둡니다.") · 선 아래 **사용 여부** 스위치(모든 그룹. "끄면 새로 고를 수 없습니다. 이미 저장된 값의 이름은 그대로 보입니다.").
  - **배지 색**(설명 아래. 셀렉트 박스 200px + 옆에 지금 이름의 배지 미리보기. 맨 앞 "점 없음", 그다음 상태 배지 색의 사용 중인 코드 이름(순서대로). 지금 값이 꺼진 색이면 "(이름)(사용 안 함)"으로 남긴다. 도움말 "상태 배지의 점 색입니다. 색은 코드 그룹 "상태 배지 색"에서 고릅니다. 점 없음이면 글자만 보입니다." 상태 배지 색 · 배지 색 그룹에서는 없다. 바꾸면 저장 단추가 켜진다)
  - 아래 글: "코드 값(…)은 바꾸지 않습니다."
  - 단추 "취소", **"저장"**: 바뀐 것이 없거나 이름이 비면 꺼진다. 저장하는 동안 "저장하는 중…". 알림 "(이름) 코드를 저장했습니다." 서버가 막으면(같은 이름 등) 그 글이 알림으로 뜨고 팝업은 그대로 둔다.
- **코드 추가 팝업**(`Modal`. 어느 그룹에서나 열린다)
  - 머리: 왼쪽 파란 세로선 옆에 그룹 이름과 그룹의 설명(추가 내용 칸에 무엇을 적는지가 여기 적혀 있다. 설명이 없으면 그룹 코드). "프로그램이 봄" 그룹이면 그 아래 왼쪽 주황 세로선 + 같은 안내 한 줄. 설명 칸 아래에 고치기 팝업과 같은 **배지 색**(처음 "점 없음", 미리보기는 적은 이름, 비면 "이름").
  - **이름**(한 줄, 100자. 빈 칸 안내는 그 그룹의 첫 코드 이름 "예: …", 코드가 없으면 비운다. 도움말 "화면에서 고를 때 보이는 이름입니다. 이 그룹 안에서 겹치지 않아야 합니다.") · **코드 값**(한 줄, 50자. 빈 칸 안내는 그 그룹의 첫 코드 값 "예: NOT_FIT", 코드가 없으면 비운다. 도움말 "저장되는 값입니다. 영문 대문자 · 숫자 · 밑줄(_)로 적습니다. 추가한 뒤에는 바꾸지 못합니다." 적는 대로 소문자는 대문자로, 빈칸과 `-` 는 밑줄로 바꿔 준다. 모양이 틀리면 도움말 자리에 빨간 글 "영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄(_)만 쓸 수 있습니다.", 그 그룹에 이미 있으면 "같은 코드 값이 이 그룹에 이미 있습니다.") · **설명** · **추가 내용 1 · 2 · 3**(고치기 팝업과 같다).
  - 단추 "취소", **"추가"**: 이름이나 코드 값이 비었거나 코드 값에 빨간 글이 있으면 꺼진다. 추가하는 동안 "추가하는 중…". 알림 "(이름) 코드를 추가했습니다." 목록의 맨 아래에 들어가고, 순서는 추가한 뒤 바꾼다. 팝업은 1366×768에서 안쪽이 넘겨지지 않는다.

**데이터**(모두 명세에 없는 제안 값)

- 코드 그룹 `{ groupCode, name, description, programUsed, sortOrder, codes[] }`. `programUsed`: 프로그램이 값을 보고 동작하는 그룹인가(Y · N. 표의 칸이 아니라 서버 코드가 안다. 화면에서 더한 그룹은 N. 2026-12-06). 2026-12-03에 `addable`(코드를 더할 수 있는 그룹인가)을 뺐다.
- 코드 `{ code, name, description, extras[3], tone, sortOrder, enabled, updatedAt, updatedBy }`. `extras`: 추가 내용 1 · 2 · 3(늘 세 칸. 쓰지 않는 칸은 빈 글. DB에서는 `extra_value_1` ~ `3`, 빈 글은 NULL). `tone`: 배지 색 = 상태 배지 색(`STATUS_COLOR`) 그룹의 코드(예 `RED`) 또는 null(점 없이 글자만). DB `common_code.badge_tone`. 화면은 그 색 코드의 추가 내용 3(화면 클래스)이 있으면 그 클래스, 없으면 추가 내용 1 · 2의 RGB로 점을 칠한다(2026-12-06. 전에는 `brand` · `ok` 같은 화면 색 이름이었다). `enabled`: 사용 여부.
- **2026-12-14: 코드 그룹 "신입 유형 판정"(`NEW_GRAD_APPLICANT_TYPE_RULE`, 코드 없음)을 지웠다**(신입 유형은 채용 시즌을 등록할 때 고른다. 18절 2 · 11). 그래서 아래 31개는 지금 30개다.
- **2026-12-06부터 견본은 DB 설계의 코드 그룹 31개 · 코드 120개다**(db-review 브랜치 `docs/20261204/codes.md` 1절 · 2절의 순서 · 그룹 코드 · 그룹 이름 · 코드 · 이름 · 배지 색 · 추가 내용 그대로. 2026-12-05에는 28개였다): 채용 시즌 반기 · 채용 시즌 상태 · 유형 · 신입 유형 판정(코드 없음) · 신입 면접 종류 · 사전 리포트 상태 · 질문 생성 결과 · 만든 까닭 · 판단 결과 · 질문 길이 · 질문 대상 · 배지 색 · 구분 · 애매할 때 · 첨부파일 상태 · 추출 방법 · 원본 형식 · 첨부파일을 쓴 결과 · 불러오기 결과 · 지원자별 불러오기 결과 · 일정 맞춤 결과 · 면접 방 상태 · 말한 사람 · AI 리포트 상태 · 리포트를 만들지 않은 까닭 · 권한을 받은 곳 · 질문 은행 분야 · 메일 발송 상태 · **상태 배지 색** · **꼬리 질문 추천 출처** · **말한 사람을 알아낸 방법**. 배지 색이 있는 코드는 42개(채용 시즌 상태 · 사전 리포트 상태 · 질문 생성 결과 · 판단 결과 · 구분 · 첨부파일 상태 · 말한 사람 · AI 리포트 상태 · 메일 발송 상태 · 꼬리 질문 추천 출처). "프로그램이 봄"이 N인 그룹은 넷(채용 시즌 반기 · 배지 색 · 질문 은행 분야 · 상태 배지 색).
- **상태 배지 색 `STATUS_COLOR`**(2026-12-06): 파랑 `BLUE`(20 40 160 / 116 148 255 / tone-brand) · 초록 `GREEN`(4 133 96 / 52 199 148 / tone-ok) · 주황 `ORANGE`(180 100 0 / 240 178 50 / tone-warn) · 빨강 `RED`(214 40 40 / 246 110 110 / tone-bad) · 분홍(깜빡임) `PINK`(224 36 74 / 250 108 130 / tone-live) · 흐린 회색 `GRAY`(139 149 161 / 112 117 128 / 클래스 없음). 값은 `styles/main.css` 의 `--brand` · `--ok` · `--warn` · `--bad` · `--live` · `--faint` 그대로. 이 그룹 코드의 배지 색 칸은 비운다.
- **꼬리 질문 추천 출처 `FOLLOW_UP_ORIGIN`**: `PREPARED` 미리 만든 질문(흐린 회색) · `ANSWER` 답변에서 만듦(파랑). **말한 사람을 알아낸 방법 `SPEAKER_METHOD`**: `MANUAL` 사람이 지정 · `QUESTION_MATCH` 질문과 일치 · `RULE` 말투 규칙 · `LLM` AI 문맥 판정 · `CHANNEL` 마이크 분리(색 없음. 값이 없으면 설명 글에 방법을 붙이지 않는다).
- **배지 색 `BADGE_COLOR`**(2026-12-04 사용자 지시 "배지색을 코드값으로 관리하고 선택하는 화면을 만들자"): 페르소나 이름 배지의 색 열 가지. 그룹 설명 "페르소나 이름 배지의 색입니다. 페르소나를 추가 · 수정할 때 고릅니다. 추가 내용 1에는 밝은 화면의 색(RGB), 2에는 어두운 화면의 색(RGB), 3에는 화면 클래스를 적습니다." 코드 설명은 비어 있다. 질문 은행의 두 그룹처럼 사람이 고르기만 하는 값이다(프로그램이 값을 보고 동작하지 않는다).

| 순서 | 코드 | 이름 | 추가 내용 1(밝은 화면) | 추가 내용 2(어두운 화면) | 추가 내용 3(클래스) |
|---|---|---|---|---|---|
| 1 | `NAVY` | 남색 | 20 40 160 | 116 148 255 | tone-brand |
| 2 | `GREEN` | 초록 | 4 133 96 | 52 199 148 | tone-ok |
| 3 | `GRAY` | 회색 | 139 149 161 | 112 117 128 | tone-neutral |
| 4 | `TEAL` | 청록 | 13 128 140 | 45 190 200 | tone-teal |
| 5 | `SKY` | 하늘 | 2 132 199 | 56 189 248 | tone-sky |
| 6 | `VIOLET` | 보라 | 109 40 217 | 167 139 250 | tone-violet |
| 7 | `PLUM` | 자주 | 147 51 160 | 214 120 220 | tone-plum |
| 8 | `OLIVE` | 올리브 | 101 120 20 | 170 190 70 | tone-olive |
| 9 | `BROWN` | 갈색 | 120 80 50 | 196 150 110 | tone-brown |
| 10 | `SLATE` | 청회색 | 71 85 105 | 148 163 184 | tone-slate |

  - 견본(`mocks/codes.js`)에 RGB · 클래스를 직접 적는다(2026-12-06. 전에는 `lib/labels.js` 의 `BADGE_COLOR` 를 읽어 만들었다). 이름 배지의 점 색은 지금도 `lib/labels.js` 의 `BADGE_COLOR`(`tone`)로 칠하고, 이름만 코드 표에서 읽는다. 같은 RGB가 `styles/main.css` 의 색 토큰(`--teal` ~ `--slate`, 밝은 화면 `:root` · 어두운 화면 `.dark`)과 `.tone-teal` ~ `.tone-slate` 에 있다(남색 · 초록 · 회색은 `--brand` · `--ok` · `--faint`). 새 클래스는 `tailwind.config.js` 의 `safelist` 에 더했다(`tone-${값}` 으로 조립해 쓰므로).
  - 빨강 · 주황 · 분홍은 넣지 않는다(오류 · 경고 · 진행 중을 뜻한다. 2026-12-02 모양 점검).
  - 회색(`tone-neutral`)은 다른 배지에서는 점이 없지만, **이름 배지에서는 회색 점을 그린다**(`badgeToneOf` 가 `idle` 로 바꾼다. 이름 배지끼리 점 있는 것과 없는 것을 섞지 않는다. 2026-12-02부터 그랬다).
- **질문 생성 결과 `QUESTION_RESULT`** 에 `RETRY`(다시 시도 기다림, 주황 점. 설명 "만들지 못해 다시 시도할 차례를 기다린다")를 `RUNNING` 과 `SKIPPED` 사이에 더했다(2026-12-04 DB 설계에서 생긴 상태. 코드 8개).
- 추가 내용을 쓰는 견본은 하나다(질문을 다시 만드는 이유의 "AI에게 주는 지시"는 그룹과 함께 2026-12-04에 뺐다). 첨부파일 형식: 추가 내용 1 = 그 형식으로 보는 확장자, 추가 내용 2 = 글자를 뽑는 방법.

**API**(모의, 모두 명세에 없는 제안. `api/index.js` 의 `codeApi`)

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/admin/code-groups` | 코드 그룹과 그 코드를 한 번에 `{ items[코드 그룹] }`. 그룹은 `sortOrder`, 코드는 그룹 안의 `sortOrder` 순. 그룹마다 `programUsed`(Y · N, 2026-12-06) |
| GET | `/codes` | **화면이 읽는 코드 전체**(2026-12-06. `codeApi.all`). 로그인한 사람이면 누구나(관리자가 아니어도). `{ items[{ groupCode, codes[{ code, name, tone, sortOrder, enabled, extras }] }] }`. 사용 중 · 사용 끔을 모두 준다. 설명 · 고친 때는 주지 않고, `extras` 는 상태 배지 색(`STATUS_COLOR`) 그룹만 준다. 화면은 로그인한 뒤 한 번(새로 고침해 로그인이 남아 있어도), 코드 관리에서 저장한 뒤 다시 부른다. 실패하면 알리지 않고 화면에 적어 둔 이름 · 색을 쓴다 |
| POST | `/admin/code-groups` | 코드 그룹 추가(2026-12-03). 보내는 값 `{ groupCode, name, description }`. 맨 아래 순서로 들어가고 코드는 없다(`codes: []`). 검사는 이 순서로 한다: 그룹 코드가 비면 400 `CODE_GROUP_CODE_REQUIRED` "그룹 코드를 적어 주세요.", 모양이 틀리면(`^[A-Z][A-Z0-9_]{0,49}$` 이 아니면) 400 `CODE_GROUP_CODE_INVALID` "그룹 코드는 영문 대문자로 시작하고 영문 대문자 · 숫자 · 밑줄(_)만 쓸 수 있습니다.", 이름이 비면 400 `CODE_GROUP_NAME_REQUIRED` "그룹 이름을 적어 주세요.", 그룹 코드가 이미 있으면 409 `CODE_GROUP_CODE_TAKEN` "이미 있는 그룹 코드입니다.", 이름이 겹치면 409 `CODE_GROUP_NAME_TAKEN` "같은 이름의 코드 그룹이 이미 있습니다." 답은 더한 코드 그룹 |
| POST | `/admin/code-groups/:groupCode/codes` | 코드 추가. 어느 그룹에나 더한다. 보내는 값 `{ code, name, description, extras[3], tone }`(`tone`: 배지 색. 2026-12-06). 코드 값은 관리자가 적은 것을 그대로 쓴다(2026-12-03. 서버가 붙이지 않는다). 맨 아래 순서 · 사용 Y · 보낸 배지 색(없으면 점 없음)으로 들어간다. 배지 색이 상태 배지 색 그룹의 사용 중인 코드가 아니면 400 `CODE_TONE_INVALID` "쓸 수 없는 배지 색입니다.", 상태 배지 색 · 배지 색 그룹에 배지 색을 보내면 400 `CODE_TONE_NOT_ALLOWED` "이 그룹의 코드에는 배지 색을 두지 않습니다."(이름 검사 앞에서 한다). 검사는 이 순서로 한다: 코드 값이 비면 400 `CODE_REQUIRED` "코드 값을 적어 주세요.", 모양이 틀리면(`^[A-Z0-9][A-Z0-9_]{0,49}$` 이 아니면) 400 `CODE_INVALID` "코드 값은 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄(_)만 쓸 수 있습니다.", 그 그룹에 이미 있으면 409 `CODE_TAKEN` "같은 코드 값이 이 그룹에 이미 있습니다.", 이름이 비면 400 `CODE_NAME_REQUIRED` "이름을 적어 주세요.", 그룹 안에서 이름이 겹치면 409 `CODE_NAME_TAKEN` "같은 이름의 코드가 이 그룹에 이미 있습니다." |
| PATCH | `/admin/code-groups/:groupCode/codes/:code` | 코드 고치기. 보내는 값 가운데 있는 것만 고친다 `{ name?, description?, extras?, enabled?, tone? }`. `tone`(2026-12-06)은 지금 값과 다를 때만 추가와 같은 검사를 한다(지금 값이 꺼진 색이어도 그대로 두면 막지 않는다). null 이면 점 없음. 이름은 추가와 같은 검사(자기 자신은 뺀다). 사용 여부는 어느 그룹에서나 고친다. 없는 코드는 404 `CODE_NOT_FOUND` "코드를 찾을 수 없습니다." 고친 때와 사람을 남긴다 |
| PUT | `/admin/code-groups/:groupCode/codes/order` | 순서 바꾸기. 보내는 값 `{ codes[코드 값을 새 순서대로 모두] }`. 서버가 1부터 다시 매긴다. 받은 목록이 그 그룹의 코드와 다르면(빠지거나 모르는 값) 400 `CODE_ORDER_INVALID` "코드 순서가 맞지 않습니다. 다시 읽어 주세요." |

- 바꾸는 경로 넷은 모두 **바뀐(더한) 코드 그룹 하나**를 돌려준다(화면은 그 그룹만 바꿔 끼우거나 목록 끝에 붙인다).
- 없는 그룹은 404 `CODE_GROUP_NOT_FOUND` "코드 그룹을 찾을 수 없습니다." 모두 관리자가 아니면 403 `FORBIDDEN`.
- 오류 코드 `CODE_GROUP_FIXED`(고정 그룹에서 코드를 더하거나 사용을 끌 때)는 2026-12-03에 없앴다.
- 코드 그룹을 고치고 지우는 경로, 그룹의 순서를 바꾸는 경로, 코드를 지우는 경로는 없다(규칙 2 · 4). 배지 색은 코드 추가 · 고치기의 `tone` 으로 고친다(2026-12-06).

**목업과 실제의 차이 · 아직 없는 것**

- 9절의 표에 적었다(코드 관리, 코드 관리의 처음 값). 2026-12-06부터 여기서 고친 이름 · 순서 · 사용 여부 · 배지 색은 다른 화면에 반영된다. 가짜 서버라 새로 고치면 처음 견본으로 돌아간다.
- 관리자가 아닌 사람(면접위원)도 읽는 경로 `GET /codes` 를 두었다(2026-12-06. 위 API 표).
- 관리자가 더한 그룹은 그 값을 쓰는 화면 · 프로그램이 있어야 뜻이 있다. 목업에서는 그룹을 더해도 쓰는 곳이 없다. 실제에서 새 그룹을 어느 화면이 읽게 할지는 개발이 따로 필요하다.
- 프로그램이 값을 보고 동작하는 그룹(면접 상태 등)에 코드를 더하거나 사용을 껐을 때의 처리가 없다(규칙 6). 목업은 막지도 알리지도 않는다.
- 코드의 값을 저장할 때 서버가 "그 그룹에 있고 사용 중인 코드인가"를 검사해야 한다. 목업에는 그 값을 저장하는 화면이 코드에 이어져 있지 않아 검사가 없다.
- 같은 코드를 두 관리자가 함께 고칠 때의 처리(나중 저장이 덮는다)와 바꾼 기록 보기는 없다.

## 22. 면접위원 화면 (`features/interviewer/`)

> **2026-11-30**: 개발팀 v2 화면을 가져와 이 절의 일부가 바뀌었다. 바뀐 것은 23절에 있고, 어긋나면 23절이 먼저다.

면접위원이 로그인해서 쓰는 화면이다. **메뉴는 신입과 경력 둘**이다(2026-11-27 사용자 결정. 4차 미팅도 신입과 경력의 내비게이션을 나누기로 했다). 각 메뉴의 첫 화면, 신입의 조 면접, 경력의 사전 리포트 · 면접 방 · 면접 후 화면이 있다. 면접 방의 파일은 `features/room/` 에 있다(이 절 10).

### 1) 구조와 주소

```text
신입 (/interviewer/new-grad)            내가 들어가는 평가위원조 → 그 조의 지원자
 ├ 조 준비 (/interviewer/new-grad/groups/:season/:kind/:code)      면접 전: 조의 지원자마다 사전 리포트와 질문을 읽고, 질문을 다시 만든다(2026-12-03)
 └ 조 면접 (/interviewer/new-grad/groups/:season/:kind/:code/room) 면접 중: 지원자를 순번대로 넘기며 물은 질문을 표시하고 질문 창을 띄운다
                                          두 화면은 구성이 같고 기존 조 면접 화면의 모양(왼쪽 메뉴 · 제목 줄)이다. 모두 ?applicant=접수번호 로 보고 있는 지원자를 남긴다
경력 (/interviewer/experienced)         내 면접(다음 면접, 오늘 일정, 다가오는 면접, 지난 면접)
 ├ 사전 리포트 (/interviews/:id)         면접 전: 지원자의 사전 리포트, 준비된 질문(고른 질문 다시 만들기 · 질문마다 페르소나 배지)
 ├ 면접 방 (/interviews/:id/room)        면접 중: 사전 리포트, 내 메모, 질문과 꼬리 질문, 대화(이 절 10). 왼쪽 메뉴 없이 화면 전체를 쓴다
 └ 면접 후 (/interviews/:id/review)      면접 후: 면접 분석 리포트 · 대화 기록과 평가 입력(2026-12-03)
```

- 면접위원(`INTERVIEWER`)과, 위쪽 줄의 화면 전환 버튼으로 들어온 **관리자**가 본다(`meta.interviewer`. 2026-12-09 사용자 결정. 그 전에는 관리자가 이 주소를 열면 `/new-grad` 로 보냈다). 관리자도 **자기가 면접위원으로 들어가는 조 · 면접만** 본다: 이 절의 `/me/…` 경로는 역할을 보지 않고 로그인한 사람의 사번으로 거르고, 들지 않은 조 · 면접은 404(`GROUP_NOT_FOUND` · `MY_INTERVIEW_NOT_FOUND`)다. 실제 서버도 이 경로들을 관리자에게 막지 않아야 한다(권한 검사는 "일정에 든 사람인가"로 한다). 화면 제목은 로그인한 사람의 이름을 쓴다("김서연님의 신입 면접").
- 왼쪽 메뉴: 신입(학사모 아이콘), 경력(가방 아이콘). 관리자의 신입 · 경력과 이름 · 아이콘이 같고 주소와 화면이 다르다.
- 로그인 뒤 처음 화면은 신입이다.
- **무엇이 보이는가**: 서버가 로그인한 사람의 사번으로 거른다. 신입은 **진행 중인 채용 시즌**(18절 11)에서 관리자가 올린 면접위원 파일에 내 사번이 있는 조(마감 · 지운 시즌의 조는 나오지 않는다. 2026-12-03), 경력은 가져온 면접 일정(19절)의 면접위원에 내 사번이 있는 면접이다.
- 기존 목업은 "오늘" 한 화면에 신입 · 경력을 합쳐 보여 줬다. 새 목업은 둘로 나눈다. 신입은 조 단위로 진행하고 상태 · 평가가 없으며, 경력은 면접 한 건씩 진행하고 AI 리포트가 있어 화면이 다르다.

### 2) 신입 (`NewGradPage.vue`)

**2026-12-03 사용자 지시로 면접일 단위로 다시 짰다**: 한 면접위원이 같은 날 여러 조에 들 수 있어서(같은 날 현업 요청) "내 면접일"은 날짜마다 그날의 조를 모두 보인다.
**같은 날 다시 고쳤다**("면접위원 신입화면이 불편하다는 말이 있어서 … 탭을 선택하면 선택한 조만 보이도록", "우리 양식에 맞춰 더 깔끔하게"): 위 박스의 조 고르기와 아래의 조별 펼치기 목록(같은 조를 두 곳에서 골랐다)을 없애고, **지원자 카드의 조 탭 하나**로 고른다. 탭에서 고른 조의 지원자만 보인다. 모양은 관리자 목록 화면(4장 7)과 같은 카드 · 도구 줄 · 표로 바꿨다.

- **채용 시즌**(2026-12-03, 18절 11): 진행 중인 시즌의 조를 모두 모아 보인다. 조를 가리는 열쇠는 "시즌 번호:면접 종류:조"다(두 시즌에 같은 조 코드가 있어도 따로). 내 조가 두 시즌 이상에 걸치면 조 탭과 조 정보 줄의 조 이름 앞에 시즌 이름을 붙인다(한 시즌뿐이면 붙이지 않는다). "조 면접 입장"은 주소에 시즌 번호를 넣는다.

- 제목 줄: "(이름)님의 신입 면접"만(2026-12-03 디자인 점검: 같은 값을 여러 번 적지 않는다. 제목 위의 오늘 날짜는 아래 큰 날짜와, 오른쪽 숫자 셋(면접일 · 맡은 조 · 지원자)은 오른쪽 카드 머리 "9일 · 조 11개"와 겹쳐 뺐다).
- **고른 면접일 줄**: 왼쪽 세로선(오늘이면 파랑) 옆에 큰 날짜 "12.03 (목)"(지난 날이면 흐리게), 그 옆 두 줄 — "오늘 면접" / "다음 면접일 · 내일" / "지난 면접일 · 2일 전"(파랑, 지난 날은 흐리게)과 "조 3개 · 지원자 13명"(2026-12-03 디자인 점검으로 뒤의 조 이름 목록을 뺐다. 조 이름은 아래 조 탭에 있다) — 예전: "조 3개 · 지원자 13명 · 인성 B2 조, 인성 B5 조, 직무 B8 조"(사람 수는 접수번호로 한 번만). 단추는 없다.
- **왼쪽 카드(고른 조의 지원자)**. 폭은 남는 만큼, 오른쪽 카드는 380px(`lg:grid-cols-[minmax(0,1fr)_380px]`).
  - 도구 줄: **조 탭**(`FilterTabs`. 그날의 조를 "인성 B2 조" · "인성 B5 조" · "직무 B8 조"로. 순서는 인성 먼저, 조 이름 순. 조가 하나인 날도 탭 하나) → 오른쪽 끝 인원 "5명". **지원자 찾기는 없다**(2026-12-03 사용자 지시 "지원자 검색기능도빼").
  - **탭을 누르면 그 조만 보인다**.
  - 조 정보 줄(옅은 회색 바탕): 굵게 "인성 면접 B2 조", 아래 "(사람 아이콘) 면접위원 한지민, 신수아, 박준호"(길면 말줄임. 위원장 · 위원 배지는 없다, 2026-11-27 사용자 결정), 오른쪽 단추 하나 — **"조 준비"**(흰 단추, 문서 아이콘. 마우스를 올리면 "(조 이름)의 사전 리포트와 질문을 면접 전에 읽어 둡니다") → 그 조의 조 준비(첫 번째 지원자). 그 조에 지원자가 없으면 꺼짐. 조 면접(질문 창 띄우기)은 조 준비의 "조 면접 입장"으로 들어간다. **이 화면에는 "조 면접 입장"이 없다**(2026-12-03 사용자 지시 "여기도 조 준비만 내버려두자". 같은 날 디자인 점검으로 "조 준비" · "조 면접 입장" 두 단추를 두었다가 뺐다).
  - 지원자 표(순번대로): 열 **순번**(동그라미, 64px) · **지원자**(굵은 이름, 아래 흐린 접수번호. 200px) · **지원 직군 · 전공 · 지원부문**(남는 폭, 말줄임, 전체는 마우스를 올리면) · 화살표 열. 줄을 누르면(또는 Enter) 그 조의 조 면접 화면이 그 지원자를 고른 채 열린다(`?applicant=(접수번호)`).
  - 지원자가 없는 조: `EmptyState` "이 조에 지원자가 없습니다 / 관리자가 올린 지원자 일정 파일에 이 조의 지원자가 없습니다."
  - 카드 아래 글: "탭에서 조를 고르면 그 조의 지원자만 순번대로 보입니다. ‘조 준비’나 지원자를 누르면 사전 리포트와 질문을 미리 보고, 그 화면의 ‘조 면접 입장’으로 조 면접을 엽니다. 신입 면접은 조 단위로 진행하고, 평가는 이 시스템에 입력하지 않습니다."
- **오른쪽 카드 "내 면접일"**(`CardHead` 달력 아이콘, 오른쪽 "9일 · 조 11개"): **면접일마다 한 줄**(날짜 순). 왼쪽에 날짜, 아래 "오늘 · 지원자 13명" / "내일 · 지원자 5명"(오늘이면 파랑), 오른쪽에 **그날의 조를 한 줄에 하나씩** 모두("인성 B2 조" … 흐린 작은 면접 종류 + 굵은 조). 고른 날은 왼쪽 파란 세로선과 옅은 파란 바탕이고, 탭에서 고른 조는 파란 글자. **줄을 누르면 그날이 위와 왼쪽 카드에 나오고 그날의 첫 조 탭을 고른다**(주소는 바뀌지 않는다). 지난 면접일은 흐리게. 카드 아래 글 "관리자가 올린 면접 일정 파일에서 내 사번이 들어 있는 조를 면접일마다 묶었습니다. 지난 면접일은 흐리게 보입니다."
- 처음 고르는 날: 오늘이거나 가장 가까운 앞날. 모두 지났으면 마지막 면접일. 그날의 첫 조 탭을 고른다.
- 상태 배지가 없다(4차 미팅: 신입은 "질문 완료" · "면접 완료" 같은 상태를 관리하지 않는다).
- 빈 화면(맡은 조가 없음): "맡은 신입 면접이 없습니다 / 관리자가 신입 면접 일정 파일을 올리면, 내가 평가위원으로 들어 있는 조가 여기에 보입니다."

### 3) 신입 > 조 준비 · 조 면접 (`GroupPrepPage.vue`, `GroupRoomPage.vue`)

**2026-12-03 사용자 지시로 둘로 나눴다**("신입 조 상세 화면의 경우 준비 화면과 면접 화면의 분리가 있었으면 좋겠다는 이야기", 제안을 보고 "목업을 고치자"). 한 화면에 섞여 있던 준비할 때의 일(사전 리포트 읽기, 질문 다시 만들기 · 처음 질문으로)과 면접 중의 일(물었음 표시, 질문 창, 지원자 넘기기)을 나눴다. 경력이 사전 리포트(이 절 5)와 면접 방(이 절 10)으로 나뉜 것과 같은 흐름이다. 두 화면은 조와 지원자를 같은 방법으로 읽는다(`useNewGradGroup.js`. API는 그대로).

- **들어가는 길**: 신입 첫 화면(이 절 2)의 지원자 줄 → **조 준비**(그 지원자를 고른 채), 첫 화면의 **"조 준비"** → 조 준비(첫 번째 지원자). 조 준비의 "조 면접 입장" → **조 면접**(조 면접으로 가는 길은 이것 하나. 2026-12-03 사용자 지시로 첫 화면의 "조 면접 입장"을 뺐다). 조 면접의 "← 조 준비" → 조 준비, "조 면접 마치기" → 첫 화면. (2026-12-03 디자인 점검 전 글: **들어가는 길**: 신입 첫 화면(이 절 2)의 지원자 줄 → **조 준비**(그 지원자를 고른 채). 첫 화면의 "(조) 면접 입장"과 조 준비의 "조 면접 입장" → **조 면접**(첫 화면에서는 첫 번째 지원자부터, 조 준비에서는 보고 있던 지원자부터). 조 면접의 "조 면접 마치기"와 위쪽 ← → 조 준비(보고 있던 지원자를 고른 채).)

#### 조 준비 (`GroupPrepPage.vue`, 주소 `/interviewer/new-grad/groups/:season/:kind/:code`, 라우트 `group-prep`)

면접 전에 읽어 두는 화면이다. **화면 구성은 조 면접과 똑같다**(2026-12-03 사용자 지시 "사전준비랑 면접방이랑 화면 구성은 동일하게 해줘", "기존 디자인은 유지해야지"): 왼쪽 메뉴가 있는 화면 → 맨 위 돌아가기 → 제목 줄 → 조의 지원자 탭 → 지금 지원자와 이전 · 다음 → 사전 리포트(380px) | 질문과 예상 꼬리 질문 두 칸. 아래 조 면접의 설명에서 **다른 것만** 적는다.

- **맨 위 돌아가기**: 흐린 글자 "← 신입 면접"(누르면 신입 첫 화면).
- **제목 줄**: 왼쪽 면접 종류 배지(예: 인성 면접) · 페이지 제목 "(조) 조 준비" · 흐린 글자 "12.03 (목) · 면접위원 한지민, 신수아, 박준호". 오른쪽에 질문 창 고르기 단추 **"항상 위 창" / "일반 창"**(조 면접 화면과 같은 부품 `FloatModePick`, 목업에서만 보인다. 고른 값은 두 화면이 같이 쓰고 이 브라우저에 남는다)과 **"조 면접 입장"**(보통 크기 파란 주 단추, 문 아이콘. 지원자가 없는 조면 꺼짐. 마우스를 올리면 "질문 창을 띄우고 조 면접 화면으로 들어갑니다((이름) 지원자부터)").
  - **"조 면접 입장"을 누르면 고른 방식으로 질문 창이 뜨고 조 면접(보고 있는 지원자부터)으로 간다**(2026-12-03 사용자 지시 "여기에도 동일한 기능을 넣어주고 조면접 입장을 누르면 체크한 방식으로 팝업을 띄여줘"). 브라우저는 누른 그 자리에서 띄운 창만 허락하므로 조 준비가 창을 띄워 조 면접 화면에 넘긴다(`lib/floatWindow.js` 의 `handFloat` → 조 면접 화면이 열리며 `takeFloat`). 조 면접 화면은 "질문 창 띄우기"를 누른 것과 같은 모습(본문 질문 자리에 "질문과 꼬리 질문이 … 창에 떠 있습니다", 단추는 "질문 창 닫기")으로 열린다. 창은 사전 리포트 탭부터 보인다.
  - 팝업이 막혀 창을 띄우지 못하면 알림 "질문 창을 띄우지 못했습니다. 주소창에서 팝업 차단을 풀고 조 면접 화면의 ‘질문 창 띄우기’를 눌러 주세요."(빨강)를 내고 조 면접 화면으로는 간다.
  - 조 준비에는 "질문 창 띄우기" · "조 면접 마치기"는 없다. 면접일이 지난 조는 "조 면접 입장" 왼쪽에 자물쇠와 "면접일이 지나 질문을 다시 만들 수 없습니다".
- **조의 지원자 탭**: 조 면접과 같다. 다만 물은 질문의 초록 체크는 없다(순번만).
- **지금 지원자 줄**: 조 면접과 같다("다음 지원자"는 늘 흰 단추).
- **질문 칸**: 머리 오른쪽이 "물은 것 n / m" 대신 "질문 n개"다(머리에 있던 **"페르소나 적용하기"** 단추는 2026-12-09 사용자 지시 "페르소나 적용하기 버튼은 삭제하고"로 없앴다). 그 아래 에이전트 한 줄, 다시 만들었으면 "내가 다시 만든 질문" 띠와 **"처음 질문으로"**(`RegenBand`. 묻는 창이 먼저 뜬다). 질문 줄과 예상 꼬리 질문의 모양은 조 면접과 같다. 눌러도 "물었음"이 되지 않는다("물었음" 표시는 조 면접에서 한다).
- **고른 질문 다시 만들기 — 질문마다 페르소나**(2026-12-09 사용자 지시 "현재 구조는 페르소나를 질문 묶음에 적용하도록 설계되었는데, 질문별로 페르소나를 적용 시킬 수 있게 수정 … 질문 개별 선택 후 다시 만들기 버튼을 하면 페르소나 선택 팝업이 뜨고 선택 후 질문을 재 생성 … 질문별로 적용된 페르소나를 표시". 질문을 고르는 규칙과 모양은 관리자의 지원자 팝업(18절 9)과 같다):
  - 질문 목록 위에 회색 바탕의 고르는 줄: 왼쪽 "전체 선택" 체크 칸(몇 개만 골랐으면 반쯤 찬 표시), 고른 것이 없으면 흐린 글 "다시 만들 질문이나 꼬리 질문을 고르세요", 고르면 파란 굵은 글 "질문 n개 · 꼬리 질문 n개 골랐습니다"와 "고르기 해제", 오른쪽 **"고른 질문 다시 만들기"**(고른 것이 없으면 꺼짐. 고르면 파란 주 단추. 마우스를 올리면 "고른 질문을 어떤 페르소나로 다시 만들지 고릅니다").
  - 질문마다 번호 왼쪽에, 예상 꼬리 질문마다 화살표 자리에 체크 칸. 고른 질문의 줄은 옅은 파란 바탕. **질문을 고르면 그 꼬리 질문도 저절로 체크되고 끌 수 없다**(마우스를 올리면 "질문을 다시 만들면 꼬리 질문도 함께 다시 만듭니다"). 꼬리 질문만 따로 고를 수도 있다. 꼬리 질문 수는 고른 질문에 딸린 것까지 센다.
  - 고르는 줄과 체크 칸은 면접일이 지난 조와 사용하지 않는 면접 종류에는 없다. 다시 만드는 동안과 내용을 읽는 동안은 꺼진다. 다른 지원자로 넘어가면 고른 것이 풀린다.
  - "고른 질문 다시 만들기"를 누르면 **페르소나를 고르는 팝업**(아래 "고른 질문 다시 만들기 팝업")이 뜬다. 전에 있던 한 번 더 묻는 줄(주황 세로선, "취소" · "다시 만들기")은 이 팝업이 대신한다. **한 번에 페르소나 하나**를 고른다. 질문마다 다른 페르소나를 쓰려면 나눠서 다시 만든다(질문 1을 골라 A 페르소나로 → 질문 2를 골라 B 페르소나로). 질문을 모두 한 페르소나로 바꾸려면 "전체 선택" 뒤 같은 단추를 누른다.
  - 끝나면 팝업이 닫히고 알림 "(이름) 지원자의 고른 질문 n개 · 꼬리 질문 n개를 (페르소나) 페르소나로 다시 만들었습니다."("페르소나 없이"를 골랐으면 "… 꼬리 질문 n개를 페르소나 없이 다시 만들었습니다."). 고른 것이 풀린다. 조 면접의 "물었음" 표시는 다시 만든 질문(그 꼬리 질문까지)과 고른 꼬리 질문의 것만 지운다. 실패하면 빨간 알림을 띄우고 팝업은 그대로 둔다.
  - **질문마다 적용된 페르소나를 배지로 보인다**(자리는 2026-12-09 사용자가 시안 셋 — 줄 오른쪽 끝 · 문장 위 · 질문 유형 앞 — 가운데 "질문 유형 앞"을 골랐다):
    - 페르소나를 골라 다시 만든 **질문**: 문장 아래 줄의 맨 앞, **질문 유형 배지의 왼쪽**에 그 페르소나의 배지(`PersonaBadge`. 페르소나의 배지 색 점 + 이름. 마우스를 올리면 "(이름) 페르소나로 다시 만든 질문입니다"). 그 질문의 꼬리 질문은 함께 다시 만들어지므로 따로 배지를 붙이지 않는다.
    - 꼬리 질문만 골라 다시 만든 **예상 꼬리 질문**: "예상 꼬리 n" 글자 바로 뒤, 문장 앞에 같은 배지.
    - **"페르소나 없이"** 다시 만든 것: 페르소나 배지 대신 파란 배지 **"다시 만듦"**(질문은 그 줄의 끝, 꼬리 질문은 문장 뒤. 전과 같은 자리).
    - 배지는 마지막에 고른 것만이 아니라 **지금 다시 만든 것 모두**에 남는다. 같은 질문을 다른 페르소나로 다시 만들면 마지막 것의 배지로 바뀐다.
    - **질문을 다시 만들면 함께 새로 나온 예상 꼬리 질문에도 같은 배지가 붙는다(2026-12-09 사용자 결정 "시안 ①")**: 페르소나를 골랐으면 꼬리 질문마다 "예상 꼬리 n" 뒤에 그 페르소나 배지, 페르소나 없이면 꼬리 질문 문장 뒤에 "다시 만듦". 꼬리 질문을 따로 다시 만들면 그 꼬리 질문의 배지만 그때 고른 페르소나로 바뀐다(질문의 배지와 달라질 수 있다). 꼬리 질문을 따로 다시 만든 뒤 그 질문을 다시 만들면 꼬리 질문이 새로 나오므로 모두 질문의 페르소나로 돌아간다.
    - 처음 질문(다시 만들지 않은 것)에는 배지가 없다.
  - 사전 리포트는 다시 만들지 않는다(면접위원의 다시 만들기는 사전 리포트를 바꾸지 않는다). 다시 만든 질문은 조 면접 화면에도 그대로 보이고, **페르소나 배지도 같은 자리에 보인다**("다시 만듦" 배지는 조 준비에만).
- 다시 만든 질문은 **면접위원마다 따로**다(아래 "개발할 때"의 2026-11-27 결정과 같다). 조 준비 질문 칸 아래 글: "면접 전에 지원자마다 사전 리포트와 질문을 읽어 두는 화면입니다. 마음에 들지 않는 질문이나 꼬리 질문은 골라 ‘고른 질문 다시 만들기’로 페르소나를 정해 다시 만듭니다. 적용한 페르소나는 질문마다 배지로 보입니다. 다시 만든 질문은 내 화면에만 보이고, 같은 조의 다른 면접위원은 각자 자기 질문을 봅니다. 질문을 ‘물었음’으로 표시하거나 질문 창을 띄우는 것은 ‘조 면접 입장’ 뒤의 조 면접 화면에서 합니다."
- 질문 칸 아래 글: "면접 전에 지원자마다 사전 리포트와 질문을 읽어 두는 화면입니다. 질문을 다시 만들면 내 화면에만 적용됩니다. 질문을 ‘물었음’으로 표시하거나 질문 창을 띄우는 것은 ‘조 면접 입장’ 뒤의 조 면접 화면에서 합니다."
- 지원자가 없는 조: "이 조에 지원자가 없습니다 / 관리자가 올린 지원자 일정 파일에 이 조의 지원자가 없습니다." 내 조가 아닌 조의 주소를 열면 빨간 알림 "내가 들어가는 조가 아닙니다."를 띄우고 신입 목록으로 돌아간다(조 면접도 같다).

#### 조 면접 (`GroupRoomPage.vue`, 주소 `…/:code/room`, 라우트 `group-room`)

면접 중에 쓰는 화면이다. **기존 조 면접 화면의 모양 그대로 왼쪽 메뉴가 있는 화면이다**(2026-12-03 나눌 때 경력 면접 방처럼 화면 전체로 바꿨다가 같은 날 사용자 지시 "기존 디자인은 유지"로 되돌렸다. 조 준비도 같다). "질문 다시 만들기"와 "처음 질문으로"는 없다(조 준비에서 한다).

한 조의 지원자를 순번대로 넘기며 면접한다. 지원자마다 **사전 리포트**와 **미리 만든 질문 · 예상 꼬리 질문**을 본다. 평가를 적는 곳, 녹음, 실시간 꼬리 질문 추천이 없다(4차 미팅: 신입은 평가 없이 다음 지원자로 바로 넘어간다, 상태를 관리하지 않는다. 신입 에이전트는 면접 AI 사용 여부가 N이다).

- **맨 위 돌아가기**: 흐린 글자 "← 조 준비". 질문 창을 닫고 조 준비로 돌아간다(보고 있던 지원자를 고른 채). "조 면접 마치기"는 목록으로 가므로 둘이 다르다.
- **제목 줄**: 왼쪽 면접 종류 배지 · 페이지 제목 "(조) 조 면접" · 흐린 글자 "12.03 (목) · 면접위원 한지민, 신수아, 박준호". 오른쪽에(보통 크기 단추) 질문 창 고르기 단추 "항상 위 창" / "일반 창"(목업에서만. 앞에 붙던 글자 "질문 창 시안"은 2026-12-03 뺐다) · **"질문 창 띄우기"** · **"조 면접 마치기"**(아래). 사전 리포트는 늘 왼쪽 칸에 보인다.
- **조의 지원자 줄**(카드 한 줄)
  - 지원자마다 단추 하나: 순번(동그라미) + 이름. 고른 사람은 파란 테두리. 그 지원자에게 물은 질문이 하나라도 있으면 순번 자리에 초록 체크가 나온다.
  - 오른쪽: "2 / 5", **"이전 지원자"**(첫 사람이면 꺼짐), **"다음 지원자"**(파란 단추). **마지막 사람에서도 "다음 지원자"가 그대로 있고, 누르면 첫 번째 지원자로 돌아간다**(마우스를 올리면 "첫 번째 지원자로 돌아갑니다". 지원자가 한 명이면 꺼짐. 2026-11-27 사용자 지시 — 예전에는 마지막 사람에서 "조 면접 마치기"로 바뀌었다).
  - 보고 있는 지원자는 주소의 `?applicant=(접수번호)` 에 남는다. 없거나 이 조의 사람이 아니면 첫 번째 지원자다.
- **왼쪽 "사전 리포트"**(380px, 머리 오른쪽 "순번 n").
  - 머리: 첫 글자 타일, 이름, 유형 배지(공채 / 인턴 / 장학생), 아래 "접수번호 · 직군 · 부문". 위쪽은 지원자를 고르는 탭이라 이름을 그대로 둔다(2026-11-27 사용자 결정. 경력 화면만 이름 줄을 뺐다).
  - 한 줄 요약(굵게): "(전공) (학력) · (직군) 지원 · 학점 3.2 / 4.5".
  - **핵심**(셋): "주요 활동: …", "수상 n건: …"(없으면 현장 경험, 그것도 없으면 "수상과 현장 경험은 적지 않았습니다"), "지원 동기: (에세이 1)".
  - **확인할 점**(왼쪽 주황 세로선, 본문 색 글자, 셋까지): 학업 중 특이사항이 있으면 "… 그 기간에 한 일을 확인해 주세요.", 학점이 3.5 미만이면 "전공 학점이 낮은 편입니다 …", 4.3 이상이면 "학점이 높습니다 … 취업을 고른 이유를 확인해 주세요.", 현장 경험이 없으면 "… 프로젝트에서 본인이 맡은 부분을 구체적으로 확인해 주세요.", 활동에 회장 · 팀장 · 대표가 있으면 "책임지는 자리를 맡았다고 적었습니다. 직접 내린 결정을 확인해 주세요." 해당하는 것이 없으면 이 묶음이 나오지 않는다.
  - **이력**(기록 상자): 학력, 경력, 대내외활동, 수상, 어학, 자격을 한 줄씩("학사 · 한국대학교 컴퓨터공학 · 2018-03 ~ 2027-02(졸업예정) · 학점 3.2 / 4.5").
  - 각주 "요약과 질문에서 제외한 항목: 생년월일, 국적, 병역, 학교지역".
  - 지원자 정보가 없는 지원자: 회색 상자 "이 지원자의 지원자 정보가 없어 사전 리포트를 만들지 못했습니다. 관리자가 지원자 정보를 올리거나 가져오면 여기에 보입니다."(`BriefCard` 의 글. 경력 면접 전 · 관리자의 지원자 팝업도 같다)
- **오른쪽 "질문과 예상 꼬리 질문"**
  - 도구 줄: 제목, **면접 종류 탭**(2026-12-03부터 조가 면접 종류마다 따로라 **그 조의 면접 종류 하나만** 받는다. 그래서 탭은 면접 종류가 둘 이상일 때만 보이고 지금은 보이지 않는다. 아래는 지난 모습: 그 지원자의 유형에 등록된 면접 종류마다 하나. 이름은 `interviewTypeName`. 견본은 인성 면접 / 직무 면접. 처음에는 첫 면접 종류이고, 고른 면접 종류가 다음 지원자의 유형에 없으면 첫 면접 종류로 돌아간다), 오른쪽 "물은 것 2 / 5", **"남은 것만"**(누르면 묻지 않은 질문만 보인다. 다시 누르면 풀린다. 지원자를 바꾸면 풀린다), **"질문 다시 만들기"**(돌아가는 화살표 아이콘. 맞는 에이전트가 없거나 사용 여부가 N이면 꺼짐).
  - 그 아래 한 줄 "(구분 · 유형 · 면접 종류) 에이전트의 질문 유형으로 미리 만든 질문입니다". 에이전트는 구분 신입 + 그 지원자의 유형 + 고른 면접 종류다. 그래서 인턴 지원자에게는 "신입 · 인턴 · …" 에이전트의 질문이 나온다.
  - 질문 줄(누를 수 있다): 번호(동그라미), 질문 문장(굵게), 아래 질문 유형 배지 · "우선순위 n" · "참고한 지원자 정보: 대내외활동"(그 질문 유형의 대상 조건에 있는 지원자 정보), 대체 질문이면 주황 "대체 질문" 배지. 그 아래에 가지로 "예상 꼬리 1 …", "예상 꼬리 2 …"가 한 줄씩 따로 있다.
  - **물었음은 체크박스로**(2026-12-03 사용자 지시 "내가 질문했다를 체크하는 것과 체크가 되었다는 것을 직관적으로 보이도록" → "우리 디자인 구성에 비해 과한데" → "질문앞에 체크박스 식으로 넣을까?" "수정해줘"): 질문 줄은 **체크박스 → 번호 동그라미(숫자 그대로) → 질문**이다. 조 준비의 질문 줄과 같은 자리 · 같은 모양(파란 체크박스)이다. 줄(라벨) 어디를 눌러도 체크된다.
  - **체크하면 "물었음"**: 체크박스만 체크된 모양이 된다(체크 색은 초록 `accent-[rgb(var(--ok))]`. 경력 면접 방과 같다. 2026-12-03). 배지 · 줄 바탕 색 · 글 흐림은 없다. 도구 줄의 "물은 것 n / m"은 n 만 굵은 초록 글자가 된다. 다시 누르면 풀린다.
  - **예상 꼬리 질문도 눌러 표시한다**(2026-11-27 사용자 결정).
    - 꼬리 질문 줄도 체크박스 → "예상 꼬리 n" → 글이다(왼쪽 회색 선). 늘 체크할 수 있다. 질문을 아직 체크하지 않았으면 꼬리 질문을 체크할 때 **위 질문도 함께 체크**된다(마우스를 올리면 "체크하면 위 질문도 함께 물었음이 됩니다"). 2026-12-03 "직관적으로"에 맞춰 바꿨다. 전에는 질문을 먼저 눌러야 켜졌다.
    - 체크하면 체크박스만 체크된다. 다시 누르면 풀린다. 여러 개를 체크할 수 있다.
    - 질문의 체크를 풀면 그 질문의 꼬리 질문 체크도 모두 풀린다.
  - **물었음 표시는 서버에 둔다**(2026-12-05 사용자 결정. DB 표 `new_grad_question_asked_mark`. 전에는 브라우저 창 `sessionStorage` 에만 두었다). 면접위원마다 따로다. 조를 읽으면 그 조의 내 표시를 `GET …/groups/:kind/:code/asked` 로 받고, 누를 때마다 `PUT …/applicants/:applicantNo/asked` 로 보낸 뒤 서버의 답으로 화면을 맞춘다. 화면은 누른 즉시 바뀌고, 서버가 막으면(409 `QUESTION_CHANGED` "질문이 바뀌었습니다. 화면을 새로 읽어 주세요.") 빨간 알림 뒤 서버의 표시로 되돌린다. 꼬리 질문 ↔ 위 질문 규칙(위 두 줄)도 서버가 한 번에 한다. 이름 탭의 작은 표시(그 지원자에게 물은 질문이 있는가)도 이 표시로 정한다.
  - 조 준비에서 질문을 다시 만들면 **다시 만든 질문 · 꼬리 질문의 표시만** 없어지고 그대로 둔 질문의 표시는 남는다. **"처음 질문으로"는 그 지원자의 내 표시를 모두 지운다**(2026-12-05 사용자 결정. 서버가 한다).
    - 도구 줄의 숫자: 고른 꼬리 질문이 있으면 "물은 것 2 / 5 · 꼬리 질문 2"처럼 뒤에 붙는다.
    - "남은 것만"은 질문만 본다. 질문을 물었으면 꼬리 질문이 남아 있어도 그 줄이 빠진다.
  - 빈 화면: 맞는 에이전트가 없음 "맞는 에이전트가 없습니다 / 이 지원자의 유형과 면접 종류에 맞는 에이전트를 찾지 못했습니다.", 사용 여부가 N "이 에이전트는 사용하지 않습니다 / 에이전트의 사용 여부가 N이라 질문을 만들지 않았습니다.", 질문이 없음 "미리 만든 질문이 없습니다 / (까닭. 값 `note`. 없으면 "에이전트에 사용 중인 질문 유형이 없어 질문을 만들지 못했습니다.")", 남은 것만에서 다 물음 "남은 질문이 없습니다 / 준비한 질문을 모두 물었습니다."
  - 아래 글 "물은 질문은 앞의 체크박스를 체크합니다(줄을 눌러도 됩니다. 다시 누르면 풀립니다). 예상 꼬리 질문을 체크하면 위 질문도 함께 체크됩니다. (에이전트의 면접 AI 사용 여부에 따라) 이 에이전트는 면접 AI 사용 여부가 N이라 녹음과 실시간 꼬리 질문 추천을 쓰지 않습니다. / 이 에이전트는 면접 AI 사용 여부가 Y이지만, 조 면접 화면에는 녹음과 실시간 꼬리 질문 추천이 없습니다. 표시는 저장하지 않습니다."
- 내 조가 아닌 조의 주소를 열면 빨간 알림 "내가 들어가는 조가 아닙니다."를 띄우고 신입 목록으로 돌아간다. 같은 화면에서 주소의 조만 바뀌어도 처음부터 다시 읽는다.
- 관리자가 에이전트의 질문 유형을 고치면(15절) 다음에 여는 지원자부터 그 질문이 나온다.
- **면접 시작과 질문 창**(2026-11-27 사용자 결정. `lib/floatWindow.js`): 면접 중에는 다른 화면(Knox 등)을 함께 보므로, 질문을 다른 화면 위에 늘 떠 있는 작은 창으로 띄운다.
  - 제목 줄 오른쪽에 **"질문 창 띄우기"**(파란 단추, 창 아이콘. 2026-12-03 이 화면이 면접 전용이 되며 "면접 진행"에서 이름을 바꿨다 — 경력 면접 방과 같은 이름. 지원자가 없는 조면 꺼짐. 마우스를 올리면 "누르면 질문과 꼬리 질문이 다른 화면 위에 늘 떠 있는 작은 창으로 뜹니다").
  - 그 옆에 **"조 면접 마치기"**(흰 단추, 깃발 아이콘. 2026-11-27 사용자 지시로 마지막 지원자에서만 나오던 것을 제목 줄로 옮겨 늘 보이게 함. "면접 진행"을 누른 뒤에도, 면접일이 지난 조에서도 보인다. 마우스를 올리면 "질문 창을 닫고 신입 면접 목록으로 갑니다"): 누르면 질문 창을 닫고 알림 없이 **신입 면접 목록**(면접위원 > 신입 첫 화면, `/interviewer/new-grad`)으로 간다(2026-12-03 사용자 지시 "조 면접 마치기 하면 목록으로 가게". 같은 날 잠깐 조 준비로 돌아가게 했던 것을 되돌림). 목록은 처음 열 때처럼 다음 면접일 · 첫 조를 고른 채 열린다. 저장하는 것은 없다.
  - 누르면 **질문 창**이 뜬다: 가로 440, 세로는 **화면 높이의 80%**, 제목 "(조) 조 면접 질문". 크롬 · 엣지는 **항상 위 창**(Document Picture-in-Picture. 다른 창을 눌러도 위에 남는다), 그 기능이 없는 브라우저는 일반 팝업 창이다.
    - 세로를 처음부터 가장 길게 띄우는 까닭(2026-11-27 사용자 결정): 브라우저는 항상 위 창이 화면을 다 가리지 못하게 창의 크기를 화면의 80%까지만 허락한다. 사용자가 창을 끌어 늘려도 그보다 길어지지 않고, 웹 페이지가 이 제한을 풀 수 없다. 그래서 늘릴 필요가 없게 처음부터 그 길이로 띄운다.
    - 셈: `maxFloatHeight()` = 화면 전체 높이(`screen.height`) × 0.8을 내림한 값, 가장 작게는 480. 작업 표시줄을 뺀 높이(`availHeight`)가 아니라 전체 높이를 쓴다(엣지에서 재 보니 1536 × 864 화면에서 창 바깥 높이가 691 = 864 × 0.8, 제목 줄을 뺀 안쪽이 658이었다). 요청한 값이 브라우저의 상한보다 조금 커도 브라우저가 상한으로 줄여 띄운다.
    - 크롬 · 엣지는 사용자가 항상 위 창의 크기나 자리를 바꾸면 그것을 기억했다가 다음에 그대로 띄울 수 있다. 그때는 요청한 크기보다 기억한 크기가 먼저다(브라우저의 동작이라 화면이 바꿀 수 없다).
    - 일반 팝업 창에도 같은 길이를 요청한다. 일반 팝업 창은 이 제한이 없어 사용자가 더 늘릴 수 있다.
  - **창에 들어가는 것**
    - 머리: 순번(동그라미), 지원자 이름, 아래 "(조) 조 · 2 / 5 · (직군)", 오른쪽 배지 "항상 위"(파란 점) / "일반 창". 그 아래 **"이전 지원자"** · **"다음 지원자"**(마지막 사람에서 누르면 첫 번째 지원자로. 창에는 "조 면접 마치기"가 없다 — 본문 제목 줄에서 한다). 창에서 넘기면 본문의 지원자와 사전 리포트도 함께 바뀐다(본문에서 넘겨도 창이 바뀐다).
    - **탭 둘: "질문" / "사전 리포트"**(머리 바로 아래, 반씩 나눈 한 줄. 2026-11-27 사용자 결정). 창을 띄우면 "질문" 탭이 먼저 보인다. **다른 지원자로 넘어가면 "사전 리포트" 탭이 먼저 나온다**(2026-11-27 사용자 결정: 면접위원이 리포트를 먼저 보고 질문을 본다). 창의 "다음 지원자" · "이전 지원자"로 넘겨도, 본문의 지원자 줄에서 골라도 같다. 질문 탭을 보던 중이었어도 사전 리포트로 바뀌고, 창의 스크롤은 맨 위로 간다. 질문은 "질문" 탭을 눌러 본다. 앞 지원자에게 남긴 "물었음" 표시는 그대로다.
    - "질문" 탭: "질문과 예상 꼬리 질문" 카드 — 면접 종류 탭, "물은 것 n / m · 꼬리 질문 n", 다시 만든 질문의 띠, 질문과 꼬리 질문(창에서 눌러 "물었음"으로 표시한다), 아래 안내 글.
    - "사전 리포트" 탭: 본문 왼쪽의 사전 리포트와 같은 부품(`BriefCard`) · 같은 내용 — 이름과 유형, 한 줄 요약, 핵심, 확인할 점, 이력, 제외한 항목. 탭을 오가도 질문의 "물었음" 표시는 그대로다.
    - 창에 없는 것: **"남은 것만" 단추**(2026-11-27 사용자 지시. 창에서는 늘 질문이 모두 보인다. 본문에서 켜 둔 채로 창을 띄우면 풀린다), 알림(알림은 본문 화면에 뜬다). "질문 다시 만들기"는 조 면접 화면 어디에도 없다(조 준비에서 한다).
  - **떠 있는 동안 본문**: 질문 카드 자리에 점선 상자 — 아이콘, "질문과 꼬리 질문이 항상 위 창에 떠 있습니다"(일반 팝업이면 "… 별도 창에 …"), "다른 화면을 봐도 가려지지 않습니다. 그 창에서 지원자를 넘기고 사전 리포트도 탭으로 볼 수 있습니다. 창을 닫으면 질문이 여기로 돌아옵니다."(일반 팝업이면 앞 문장이 "이 브라우저는 항상 위 창을 지원하지 않아 일반 창으로 띄웠습니다(크롬, 엣지 권장)."), 단추 **"이 화면으로 되돌리기"**. 사전 리포트와 지원자 줄은 그대로 있다.
  - **질문 창이 떠 있는 동안**에는 "질문 창 띄우기" 자리가 **"질문 창 닫기"**(창을 닫고 질문을 본문에 그린다)로 바뀐다. 닫으면 다시 "질문 창 띄우기"가 나온다. "면접 중" 배지와 "면접 종료" 단추, 종료 알림은 없다(2026-11-27 전체 점검: 신입은 면접의 시작 · 종료를 기록하지 않으므로 단추 이름을 하는 일에 맞췄다. 예전에는 시작한 뒤 "면접 중" 배지 · "질문 창 되돌리기 / 띄우기" · "면접 종료"가 나왔다).
  - 창에서 사전 리포트 탭을 보던 채로 창을 닫거나 되돌려도 본문에는 질문 카드가 그대로 나온다(본문에는 사전 리포트가 왼쪽에 늘 있다).
  - 사용자가 창의 닫기(×)를 누르면 질문이 본문으로 돌아온다. "질문 창 띄우기"로 다시 띄울 수 있다. 팝업이 막혀 띄우지 못하면 알림 "질문 창을 띄우지 못했습니다. 주소창에서 팝업 차단을 풀고 ‘질문 창 띄우기’를 다시 눌러 주세요."
  - **"조 면접 마치기"**(제목 줄. 늘 보인다)는 창을 닫고 신입 면접 목록으로 간다. "← 조 준비"도 창을 닫고 조 준비로 간다. 다른 화면으로 가도 창이 닫힌다.
  - 창을 띄우지 못하면(팝업 차단) 빨간 알림 "질문 창을 띄우지 못했습니다. 주소창에서 팝업 차단을 풀고 ‘질문 창 띄우기’를 눌러 주세요." 면접은 시작된 것으로 남고 질문은 본문에 보인다.
  - **시작 · 종료는 저장하지 않는다.** 이 화면 안의 표시일 뿐이고, 면접일 전에도 시작할 수 있다(신입은 "면접 완료" 같은 상태를 관리하지 않는다. 4차 미팅).
  - **면접일이 지난 조는 볼 수만 있다**(2026-11-27 사용자 결정. 면접일 다음 날부터 — 18절 10과 같은 기준): 제목 줄 오른쪽에 자물쇠와 "면접일이 지난 조입니다"(질문 창을 막으면 "면접일이 지나 볼 수만 있습니다")가 나온다. 조 준비에서는 고른 질문 다시 만들기(고르는 줄 · 체크 칸) · **"처음 질문으로"** 가 없다(페르소나 배지는 그대로 보인다). 사전 리포트와 질문을 보고, 지원자를 넘기고, 질문을 눌러 표시하는 것은 그대로 된다. 서버도 다시 만들기 · 처음 질문으로를 409 `GROUP_CLOSED` "면접일이 지난 조에서는 질문을 다시 만들 수 없습니다."로 막는다. 물었음 표시는 종료해도 남는다(화면을 열어 둔 동안).
  - 만드는 법: 창을 띄운 뒤 지금 화면의 스타일을 그 창에 옮기고, 질문 카드를 그 창 안으로 옮겨 그린다(Vue 의 `<Teleport>`). 같은 화면의 상태를 그대로 쓰므로 창과 본문이 늘 같다. 브라우저가 스스로 뜨는 창을 막으므로 반드시 단추를 누른 그 자리에서 띄운다.
- **고른 질문 다시 만들기 팝업**(신입 조 준비 · 경력 사전 리포트가 함께 쓴다. `RegenerateDialog.vue`, 다시 만든 뒤의 띠는 `RegenBand.vue`. 2026-11-27 "질문 다시 만들기" → 2026-12-03 "페르소나 적용하기"(질문을 모두) → **2026-12-09 고른 질문에 페르소나를 정하는 팝업**): 면접위원이 그 지원자의 고른 질문을 **자기 화면에서만** 다시 만든다. 같은 조의 다른 면접위원에게는 처음 질문이 그대로 보인다.
  - 범위: 보고 있는 지원자의, 그 조의 면접 종류 질문 가운데 **고른 질문 · 예상 꼬리 질문만**. 고르지 않은 질문, 다른 지원자와 다른 면접 종류의 질문은 바뀌지 않는다.
  - 팝업(넓은 팝업, 제목 "고른 질문 다시 만들기"): 맨 위 "**(이름)** 지원자의 고른 **질문 n개 · 꼬리 질문 n개**를 아래에서 고른 페르소나의 말투와 접근 방식으로 새로 만듭니다. 고르지 않은 질문은 그대로 둡니다. 내 화면에만 적용되고, 같은 조의 다른 면접위원에게는 처음 질문이 그대로 보입니다."(경력은 "같은 면접의". 개수는 고르는 줄의 "골랐습니다"와 같은 셈)
    - **페르소나**(칸을 꼭 하나 고른다): 카드(이름 배지 + 설명)를 두 칸씩. **첫 칸은 "페르소나 없이"**(회색 배지. 설명 "말투와 접근 방식을 바꾸지 않고, 고른 질문만 새로 만듭니다." 2026-12-09 사용자 확인 "페르소나 없이는 잘 넣었어"), 그 뒤로 사용 중인 페르소나. 고른 카드는 파란 테두리와 "선택됨"(카드의 배지에는 풍선말이 없다). **처음에는 아무것도 고르지 않은 채로 연다**(열 때마다 새로 고른다). 사용 중인 페르소나가 하나도 없으면 "페르소나 없이" 칸만 나온다. 도움말은 고르지 않았으면 주황 글 "페르소나를 하나 골라 주세요. 말투를 바꾸지 않으려면 ‘페르소나 없이’를 고릅니다.", 페르소나를 골랐으면 "고른 페르소나는 다시 만든 질문마다 배지로 표시됩니다.", "페르소나 없이"를 골랐으면 "페르소나 없이 다시 만든 질문에는 ‘다시 만듦’ 배지가 붙습니다."
    - **다시 만드는 이유 · 직접 쓰기는 없다**(2026-12-03 숨김 → 2026-12-04 DB 대조 점검 A-5로 화면 · 서버 · 코드 그룹 `REGEN_REASON` 에서 뺐다).
    - 단추 "취소", **"다시 만들기"**(칸을 고르지 않으면 꺼진다. 만드는 동안 "다시 만드는 중…"으로 바뀌고 팝업의 모든 칸이 꺼지며 닫을 수 없다).
  - 끝나면 팝업이 닫히고 알림 "(이름) 지원자의 고른 질문 n개 · 꼬리 질문 n개를 (페르소나) 페르소나로 다시 만들었습니다."(또는 "… 페르소나 없이 다시 만들었습니다."). 다시 만든 질문 · 꼬리 질문의 "물었음" 표시가 풀린다(서버가 지운다. 2026-12-05). 실패하면 빨간 알림을 띄우고 팝업은 그대로 둔다.
  - **다시 만든 질문의 띠**(질문 목록 위, 왼쪽 파란 세로선): 반짝이 아이콘과 "내가 다시 만든 질문입니다", 흐린 글 "질문 n개 · 꼬리 질문 n개 · 마지막 (다시 만든 때)"(지금 다시 만든 질문 수와 **따로** 다시 만든 꼬리 질문 수. 질문에 딸려 바뀐 꼬리 질문은 세지 않는다. 0인 쪽은 적지 않는다), 오른쪽 **"처음 질문으로"**. **묶음 전체의 페르소나 배지는 2026-12-09에 뺐다**(페르소나는 질문마다 배지로 보인다). " · n번째"와 " · 고른 질문 n개"도 뺐다. 에이전트 한 줄은 "(에이전트) 에이전트의 질문 유형으로 미리 만든 질문입니다. 내가 다시 만든 질문은 내 화면에만 보이고, 같은 조의 다른 면접위원에게는 처음 질문이 보입니다"로 바뀐다(다시 만들지 않았으면 "… 미리 만든 질문입니다").
  - **"처음 질문으로"**: 다시 만든 것을 **모두** 버리고 처음 질문으로 돌아간다(질문 하나만 되돌리는 기능은 없다). 묻는 창: "내가 다시 만든 질문이 모두 없어지고 **되찾을 수 없습니다.** 이 질문에 해 둔 ‘물었음’ 표시도 지워집니다." / "처음 질문은 정해진 때에 시스템이 만든 질문입니다. 다시 만들려면 질문을 골라 ‘고른 질문 다시 만들기’를 새로 눌러야 합니다." 알림 "처음 질문으로 돌아갔습니다." 그 지원자의 내 물었음 표시도 지운다(2026-12-05. 실제는 내 묶음을 지난 줄로 두고(`is_current` = N) 그 묶음 질문의 표시 줄을 지운다).
  - 다시 만든 것은 지원자를 바꿨다 돌아와도, 다시 로그인해도 남아 있다(목업은 새로 고치면 사라진다).
  - 고른 페르소나를 관리자가 꺼도 이미 만든 질문의 표현과 질문의 페르소나 배지는 그대로다(2026-12-04 DB 대조 점검 C-5). 다음에 팝업을 열면 꺼진 페르소나는 보기에 없다. 페르소나의 이름 · 배지 색을 관리자가 고치면 질문의 배지도 따라 바뀐다(질문에는 페르소나 ID만 적는다).
  - **개발할 때(2026-11-27 사용자 결정)**: 다시 만든 질문은 **면접위원마다 따로** 저장하고 따로 만든다(조 · 지원자 · 면접 종류 · 사번마다 하나). 같은 조의 면접위원 셋이 각자 다시 만들면 셋이 서로 다른 질문을 본다. 다시 만들지 않은 면접위원은 처음 질문(관리자 화면의 생성 결과)을 본다. 목업에서 같은 조(G7)의 박준호 · 이하린 · 최민재로 확인했다: 박준호가 다시 만들어도 이하린 · 최민재는 처음 질문 그대로였고, 박준호는 다시 로그인해도 자기가 다시 만든 질문을 봤다.
  - **DB에 두는 모양(2026-12-09 DB 설계가 질문마다 페르소나에 맞춰 고쳐짐. `docs/20261204/new-grad-generation-db.md` 3.2 · 3.3, `experienced-db.md` 3.15 · 3.16, `persona-db.md` 규칙 3 ~ 5. 브랜치 `db-review-20261204`)**:
    - 면접위원이 고른 질문을 다시 만들 때마다 **새 묶음**을 넣는다(면접위원 묶음, 늘 `SELECTED`). 고르지 않은 줄은 바탕 묶음에서 옮겨 적고(`copied_from_question_id`), 고른 줄만 AI가 새로 만든다. 질문 전부를 새로 만드는 면접위원 묶음(예전 "페르소나 적용하기")은 없다.
    - 페르소나는 묶음이 아니라 **질문 줄의 `persona_id`** 에 적는다(NULL = 페르소나 없이. 기본 묶음의 줄은 늘 NULL). 한 요청의 새 줄에는 모두 같은 값이 들어간다. 옮겨 적는 줄은 바탕 줄의 값을 그대로 옮긴다 — 그래서 앞에서 다시 만든 질문의 페르소나가 남는다.
    - 질문 줄의 **`generated_question_set_id`** 는 그 줄을 AI가 실제로 만든 묶음이다(새 줄은 자기 묶음, 옮겨 적은 줄은 바탕 줄의 값 그대로).
    - 화면 값을 만드는 법: 질문의 `regenerated` = 그 줄의 `generated_question_set_id` 가 가리키는 묶음이 면접위원 묶음인가. `persona` = 그 줄의 `persona_id`(이름 · 배지 색은 페르소나 표에서 읽는다). 예상 꼬리 질문의 `followRegenerated[i]` · `followPersonas[i]` 도 같다(2026-12-09 "시안 ①"): 그 꼬리 질문 줄의 `generated_question_set_id` 가 가리키는 묶음이 면접위원 묶음이면 참 · 그 줄의 `persona_id`. 위 질문과 함께 새로 나온 꼬리 질문도 여기에 든다(설계가 그 줄에 같은 `persona_id` 를 적는다). `regen.mains` 는 다시 만든 질문 수, `regen.follows` 는 **따로** 다시 만든 꼬리 질문 수(꼬리 질문 줄의 `generated_question_set_id` 가 위 질문과 다른 것)다. `regen.at` 은 지금 쓰는 내 묶음을 만든 때, `regen.round` 는 내 묶음을 만든 횟수다(둘 다 따로 저장하지 않고 묶음 줄에서 계산한다).
    - 설계와 목업의 기록 방식: 설계는 질문과 함께 새로 나온 꼬리 질문 줄에도 같은 `persona_id` 를 적는다. 목업의 가짜 서버는 질문의 기록 하나만 두고 답을 만들 때 그 꼬리 질문에 같은 페르소나를 붙인다. 2026-12-09 "시안 ①"부터 답(API 값)과 화면이 설계와 같다. DB 설계 문서의 화면 표시 글도 같은 날 이 규칙으로 고쳐졌다(`new-grad-generation-db.md` 2.2 · 3.3, `experienced-db.md` 3.16: "준비된 질문과 예상 꼬리 질문 모두 … 면접위원 묶음이면 배지를 붙인다").
    - "처음 질문으로": 내 묶음을 지난 줄로 돌린다(`is_current` = N). 지난 묶음의 질문 줄은 남지만 페르소나 삭제 검사에는 들지 않는다.
  - 목업 견본의 한계(고치지 않는다): 견본은 다시 만든 횟수만 보고 질문 유형을 고르므로, 두 면접위원이 한 번씩 다시 만들면 질문의 뼈대가 같고 고른 페르소나의 말투만 다르다(이 절 8). 실제 AI는 사람마다 다르게 만든다.

### 4) 경력 (`ExperiencedPage.vue`)

- 제목 줄: 왼쪽 오늘 날짜와 "(이름)님의 경력 면접", 오른쪽 숫자 셋 — **오늘 면접**, **남은 면접**(아직 끝나지 않은 면접), **끝난 면접**(초록).
- 지난 면접 줄 끝의 글자와 배지: 리포트를 만들지 않는 면접(19절 6)이면 배지가 회색 "만들지 않음"이고, 오늘 일정에서는 줄 끝 글자가 "리포트 보기" 대신 "면접 후"다.
- **"다음 면접" 카드**: 진행 중인 면접이 있으면 그것("진행 중", 시각이 빨강), 없으면 가장 이른 예정 면접. 남은 면접이 없으면 카드가 나오지 않는다.
  - 왼쪽: 시작 시각(크게), 아래 "오늘 · 60분"(오늘이 아니면 날짜).
  - 가운데: 구분 배지(경력), 면접 종류 배지, 장소(핀 아이콘 + "A동 301호"), "이름 유형 · 지원부서", "면접위원 박준호, 최민재, …".
  - 오른쪽: "사전 리포트 보기"(→ 이 절 5), **"면접 방 입장"**(파란 큰 단추 → 면접 방. 이 절 10).
- **왼쪽 "오늘 일정"**(오른쪽 "n건"): 줄마다 시각, "이름 · 유형", 아래 "면접 종류 · 장소 · 지원부서", 상태 배지(예정 / 진행 중 / 완료), 줄 끝 글자 — 예정 "준비하기 →"(사전 리포트로), 진행 중 "면접 방 →", 완료 "리포트 보기 →"(면접 후로). 없으면 "오늘 예정된 경력 면접이 없습니다 / 다가오는 면접과 지난 면접은 오른쪽에서 볼 수 있습니다."
- **오른쪽 "다가오는 면접"**(오른쪽 "n건"): 오늘이 아닌 날의 남은 면접. 이름, 아래 "면접 종류 · 장소", 오른쪽 일시. 6건까지 보이고 더 있으면 "n건 모두 보기" / "접기". 누르면 그 면접의 사전 리포트.
- **오른쪽 "지난 면접"**(오른쪽 "n건"): 오늘이 아닌 날에 끝난 면접, 최근 것이 위. 이름, 아래 "면접 종류 · 일시", 오른쪽 **AI 리포트 배지**(만들어짐 / 만드는 중 / 다시 시도 예정 / 실패 / 대기. 19절 6). 4건까지 보이고 더 있으면 "n건 모두 보기". 누르면 그 면접의 면접 후 화면. 아래 글 "배지는 그 면접의 AI 리포트가 만들어졌는지를 보여 줍니다. 만들어지면 메일로도 받습니다."
- 면접의 상태는 면접 방의 시작 · 종료와 면접 시간으로 정해지므로(19절 3) **1분마다 다시 읽는다.**
- 평가가 없다. 기존의 "평가 대기", "평가를 기다리는 면접", "평가 제출함"은 가져오지 않았다.
- 빈 화면(맡은 면접이 없음): "맡은 경력 면접이 없습니다 / 관리자가 채용 시스템에서 지원자 정보와 면접 일정을 가져오면, 내가 면접위원인 면접이 여기에 보입니다."

### 5) 경력 > 사전 리포트 (`PrepPage.vue`, `InterviewHead.vue`, `BriefCard.vue`)

면접 전에 보는 화면이다. 목록의 "사전 리포트" · "준비하기" · 다가오는 면접 줄에서 열린다.

- **머리(사전 리포트 · 면접 방 · 면접 후 공통, `InterviewHead.vue`)**
  - 맨 위 "← 경력 면접"(목록으로).
  - 제목: 지원자 이름, 구분 배지(경력), 면접 종류 배지, 상태 배지(예정 / 진행 중 / 완료).
  - 아래 두 줄: "유형 · 지원부서 · 지원자ID", "11.27 (금) 10:00 ~ 11:00 · A동 301호 · 면접위원 박준호, 최민재, …".
  - 오른쪽: 그 화면의 주요 단추. 사전 리포트에서는 **"면접 방 입장"**(→ 면접 방. 이 절 10). 끝난 면접이면 그 자리에 **"면접 후 보기"**가 나온다.
  - **단계 탭**: "1 면접 전 · 사전 리포트 · 질문" / "2 면접 중 · 면접 방" / "3 면접 후 · AI 리포트". 누르면 그 주소로 간다. 지금 화면의 번호가 검게 칠해진다.
- **왼쪽 "사전 리포트"**(380px. 신입 조 면접 · 관리자의 지원자 팝업과 같은 부품 `components/BriefCard.vue`)
  - 지원자 줄이 없다(위쪽 머리에 이름 · 유형 · 지원부서 · 지원자ID가 모두 있다. 2026-11-27 사용자 지적). 카드는 한 줄 요약부터 시작한다.
  - 한 줄 요약(굵게): "(최종 학력) · (전공) · (대표 경력의 회사) (직무)". 근무경력이 없으면 "… · 근무경력 없음".
  - **핵심**(셋): "근무경력 n곳. 대표 경력은 (회사)의 (직무)(재직 중)"(없으면 "근무경력 없이 학위 과정에서 연구했습니다"), "연구 n건: (연구 제목)"(없으면 "맡은 일: …"), "어학 · 자격: …".
  - **확인할 점**(왼쪽 주황 세로선, 본문 색 글자, 셋까지): 재직 기간이 2년에 못 미치는 회사가 2곳 이상이면 "… 옮긴 이유와 기준을 확인해 주세요.", 근무경력이 없으면 "… 연구에서 본인이 맡은 부분과 현업에 바로 쓸 수 있는 점을 확인해 주세요.", 재직 중이면 "… 입사할 수 있는 때를 확인해 주세요.", 해외 근무가 있으면 "… 그곳에서 맡은 역할을 확인해 주세요."
  - **이력**: 학력, 근무경력, 연구경력, 활동, 첨부파일(문서 종류만. 글자 추출에 실패한 문서에는 "(추출 실패)"를 붙인다. 19절 11)를 한 줄씩. 각주 "요약과 질문에서 제외한 항목: 성별, 국적, 병역".
- **오른쪽 "준비된 질문"**(머리 오른쪽 "n개". 머리의 **"페르소나 적용하기"** 단추는 2026-12-09에 없앴다). "내 페르소나" 카드는 2026-11-27 사용자 결정으로 뺐다. 2026-12-03 사용자 지시("경력도 신입과 동일하게 질문 재생성하기 기능을 만들자")로 신입 조 준비(이 절 3의 조 준비)와 같은 다시 만들기다. **2026-12-09부터 고른 질문 · 꼬리 질문에 페르소나를 정해 다시 만들고, 질문마다 적용된 페르소나를 배지로 보인다**(신입 조 준비와 같은 규칙).
  - **고른 질문 다시 만들기**(신입 조 준비와 같다): 질문 목록 위 회색 고르는 줄 — "전체 선택"(반쯤 찬 표시), 안내 "다시 만들 질문이나 꼬리 질문을 고르세요" / "질문 n개 · 꼬리 질문 n개 골랐습니다"(파란 굵은 글), "고르기 해제", 오른쪽 "고른 질문 다시 만들기"(고르면 파란 단추. 마우스를 올리면 "고른 질문을 어떤 페르소나로 다시 만들지 고릅니다"). 질문 · 예상 꼬리 질문 앞에 체크 칸(관리자 지원자 팝업과 같은 부품 `PreparedQuestionList` 의 `selectable`). 질문을 고르면 그 꼬리 질문은 저절로 체크되고 끌 수 없다. 고르는 줄과 체크 칸은 면접이 예정일 때만 나오고, 에이전트가 없거나 사용 여부가 N이면 없다.
    - 누르면 신입 조 준비와 같은 **페르소나 선택 팝업**(`RegenerateDialog.vue`. 첫 칸 "페르소나 없이", 처음에는 아무것도 고르지 않음, 단추 "다시 만들기")이 뜬다. 맨 위 글만 신입과 다르다: "… **같은 면접의** 다른 면접위원에게는 처음 질문이 그대로 보입니다."
    - 끝나면 팝업이 닫히고 알림 "(이름) 지원자의 고른 질문 n개 · 꼬리 질문 n개를 (페르소나) 페르소나로 다시 만들었습니다."(또는 "… 페르소나 없이 다시 만들었습니다."), 고른 것은 풀린다. 실패하면 빨간 알림, 팝업은 그대로.
    - **질문마다의 배지**는 신입 조 준비와 같다: 페르소나를 골라 다시 만든 질문은 질문 유형 배지 앞에 페르소나 배지, 다시 만든 예상 꼬리 질문(질문과 함께 새로 나온 것 포함)은 "예상 꼬리 n" 뒤에 페르소나 배지, 페르소나 없이 다시 만든 것은 파란 "다시 만듦"(`PreparedQuestionList` 가 그린다. 관리자의 지원자 팝업에는 페르소나가 없어 전처럼 "다시 만듦"만 나온다).
  - **다시 만든 질문의 띠**: 신입과 같다 — "내가 다시 만든 질문입니다", "질문 n개 · 꼬리 질문 n개 · 마지막 (다시 만든 때)", 오른쪽 **"처음 질문으로"**(알림 "처음 질문으로 돌아갔습니다."). 페르소나 배지는 띠에 없다. 그 아래 한 줄이 "(에이전트) 에이전트의 질문 유형으로 미리 만든 질문입니다. 내가 다시 만든 질문은 내 화면에만 보이고, 같은 면접의 다른 면접위원에게는 처음 질문이 보입니다"로 바뀐다.
  - 다시 만든 질문은 **내 화면에만** 적용된다(면접위원마다 따로). 면접 방에도 내가 다시 만든 질문이 나오고, **질문의 페르소나 배지도 같은 자리(질문 유형 배지 앞, 꼬리 질문은 문장 앞)에 보인다**. 면접 방 제목 줄의 "내 페르소나 (이름)"은 2026-12-09에 뺐다(페르소나가 질문마다 다를 수 있다). 다시 로그인해도 남는다(목업은 새로 고치면 사라진다).
  - 진행 중이거나 끝난 면접: 고르는 줄 · 체크 칸 · "처음 질문으로"가 없고(페르소나 배지는 그대로 보인다), 카드 맨 아래에 자물쇠와 "면접이 시작된 뒤에는 질문을 다시 만들 수 없습니다."가 나온다. 서버도 409 `REGEN_LOCKED`로 막는다.
- 준비된 질문의 내용
  - 맨 위 한 줄 "(구분 · 유형 · 면접 종류) 에이전트의 질문 유형으로 미리 만든 질문입니다". 다시 만들었으면 위의 글로 바뀐다.
  - 질문 줄: 번호, 질문 문장, 질문 유형 배지 · "우선순위 n" · "참고한 지원자 정보: 근무경력", 대체 질문이면 주황 배지, 가지로 "예상 꼬리 1 · 2". 누를 수 없다(물었음 표시는 면접 방에서 한다).
  - 아래 글: 에이전트의 면접 AI 사용 여부가 Y면 "가지는 질문을 만들 때 미리 붙인 예상 꼬리 질문입니다. 면접 중에는 답변을 듣고 실시간 꼬리 질문을 따로 추천합니다(면접 방).", N이면 "… 이 면접의 에이전트는 면접 AI 사용 여부가 N이라, 녹음과 실시간 꼬리 질문 추천 없이 이 질문들로 면접합니다. 면접 뒤 AI 리포트도 만들지 않습니다."
  - 빈 화면: 일정의 면접 종류 코드와 맞는 면접 종류가 없으면(`kindMissing`) "맞는 면접 종류가 없습니다 / 이 면접에 맞는 면접 종류가 없습니다. 관리자에게 알려 주세요."(면접 종류 코드는 면접위원에게 보이지 않는다. 관리자의 면접 일정 탭에는 코드가 나온다), 면접 종류의 사용 여부가 N이고 질문이 없으면 "이 면접 종류는 사용하지 않습니다 / 면접 종류의 사용 여부가 N이라 질문을 만들지 않았습니다.", 그 밖에 질문이 없으면 "미리 만든 질문이 없습니다 / (까닭. 값 `questionNote`. 없으면 "에이전트에 사용 중인 질문 유형이 없어 질문을 만들지 못했습니다.")".
- 내가 면접위원이 아닌 면접의 주소를 열면 빨간 알림 "내가 면접위원인 면접이 아닙니다."를 띄우고 경력 목록으로 돌아간다(면접 후 화면도 같다).

### 6) 경력 > 면접 후 (`ReviewPage.vue`)

**2026-12-03 사용자 결정으로 다시 짰다.** 끝난 면접을 돌아보고 **평가를 적는다**. 메일 칸은 뺐다("메일 관련 화면은 삭제하자").

- 4차 미팅의 "시스템 안의 평가 기능 제외"는 다음 회의에서 바뀌었다(사용자: "다음 회의에서 평가를 입력하고 싶다고 말을 바꿨고 글로벌채용평가 항목이랑 동일하게 입력하게 해달라고 하였어"). 평가 항목은 **그 면접 에이전트의 리포트 항목**이다("리포트 항목에 평가항목을 넣으면 될꺼야"). 관리자는 에이전트 > 리포트 작성에서 리포트 항목을 글로벌인재포털의 평가 항목과 같게 적는다(15절 8).
- 머리는 사전 리포트와 같다(단계 탭의 3이 켜진다. 3의 설명은 "AI 리포트 · 평가").
- **끝나지 않은 면접**: 카드 하나 — "아직 끝나지 않은 면접입니다 / 면접이 끝나면 AI 리포트와 대화 기록이 여기에 나오고, 평가를 적을 수 있습니다."와 단추 "사전 리포트 보기".
- **끝난 면접**: 머리 아래를 **반으로 나눈다**(넓은 화면에서 두 칸이 같은 폭. 좁으면 위아래). 가운데 세로선 하나로 나누고 카드 테두리는 없다.

**왼쪽: 탭 둘**(탭 줄 `tab` · `tab-on`, 아이콘 15. 처음은 "면접 분석 리포트". 탭은 주소에 남기지 않는다 — 주소의 `?tab=` 을 바꾸면 저장하지 않은 평가가 있을 때 묻는 창이 뜨기 때문)

- **면접 분석 리포트**(문서 아이콘): AI 리포트. 탭 줄 오른쪽에 리포트 상태 배지. 본문은 공통 부품 `AiReportView`(관리자의 면접 평가 상세와 같다. 19절 5): 상태 안내(만드는 중 / 다시 시도 예정 / 실패), 만든 때 · 모델, 한 줄 요약, 전체 의견, 리포트 항목별 정리(잘 드러남 · 미흡 · 확인 안 됨 · 근거), 각주. 리포트를 만드는 중이면 3초마다 다시 읽는다(적던 평가는 그대로 둔다).
- **대화 기록**(말풍선 아이콘): 받아 적은 말을 **사전 질문(준비된 질문)마다 묶어** 보인다.
  - 맨 위 줄: "사전 질문 5개 가운데 3개를 물음 · 꼬리 질문 2개", 오른쪽 흐린 "10:00 ~ 10:16 · 받아 적은 말 12줄".
  - 그 아래 흐린 한 줄: "말한 사람은 받아 적은 글을 AI가 면접위원과 지원자로 나눈 것입니다. 어느 면접위원이 말했는지는 나누지 않습니다."
  - **말한 사람은 면접위원 · 지원자 둘뿐이다**(2026-12-03 사용자 "우리 화자 분리 안된다 그냥 면접관으로 기록하자", "stt로 전달 받은 데이터를 최대한 llm으로 면접위원과 지원자로 분류"). 면접위원 이름은 쓰지 않는다. 나누지 못한 말은 "미확인"(면접 방의 `SPEAKER` 표와 같다). 줄마다 말한 사람(72px. 지원자는 파랑) · 시각(44px) · 말.
  - "사전 질문과 맞지 않는 대화": 질문 앞의 인사 · 자기소개처럼 어느 사전 질문에도 붙지 않는 말.
  - 물은 사전 질문마다: 초록 체크 배지 "사전 질문 1"과 흐린 "(질문 유형) · 10:03에 물음", 굵은 질문 글, 왼쪽 세로선 안에 그 질문의 말. 그 질문에 붙은 꼬리 질문은 흐린 "꼬리 질문 · 10:06"과 굵은 꼬리 질문 글, 그 아래 지원자의 답.
  - 묻지 않은 사전 질문: 흐린 배지 "사전 질문 4"와 "(질문 유형) · 묻지 않음", 흐린 질문 글. 맨 아래에 모인다.
  - 받아 적은 말이 없으면 "받아 적은 대화가 없습니다 / 면접 방에서 받아 적은 말이 없거나 아직 정리하는 중입니다."

**오른쪽: 평가 입력**

- 머리: 연필 아이콘, 제목 "평가 입력", 면접 종류 배지("직무 면접"), 오른쪽 **"글로벌인재포털 바로가기"**(바깥 링크 아이콘. 도움말 "새 창에서 글로벌인재포털을 엽니다"). 누르면 **새 창**으로 연다(`window.open(주소, '_blank')`). 주소는 아직 없어 `lib/links.js` 의 `GLOBAL_TALENT_PORTAL_URL` 을 비워 두었고, 비어 있으면 빈 창이 열린다(사용자 "나중에 링크 넣어줄테니 그냥 새창만 띄워").
- 안내 "리포트 항목마다 평가 결과를 글로 적습니다. 리포트 항목은 글로벌인재포털의 평가 항목과 같습니다."
- 리포트 항목마다(에이전트에 정한 순서): 굵은 항목 이름, 흐린 기준(리포트 항목의 기준 글), 결과 칸(여러 줄, 처음 4줄 높이, 늘릴 수 있음. 자리 글 "이 항목의 평가 결과를 적어 주세요"), 오른쪽 아래 "0 / 1,000자"(넘으면 빨강). 항목 사이는 가는 선.
  - 견본(2026-12-09 사용자 지시로 바꿈. 15절 8의 표): 경력 인성 면접 **직무 및 경력에 대한 이해 · 성격/문화적 적합성/열정/소통 · 지식/경험/창의성 · 종합의견**, 경력 직무 면접 **보유 역량 및 업무 경험 및 성과 · 보유기술/자격증/외국어 · 조직적응 · 종합의견**. 항목 하나 = 결과 칸 하나다. (2026-12-03 ~ 12-09의 견본은 경력 직무 면접의 Job Description · 보유역량 FIT 둘이었다. 그때 사용자가 든 예 "항목 보유역량 FIT 업무 경험/성과 전문지식 텍스트로 결과 입력"을 항목 하나 = 결과 칸 하나로 보고 업무 경험/성과 · 전문지식은 기준 글에 적었다.)
- 면접 방에서 적은 내 메모가 있으면 맨 아래에 접어 둔다("면접 방에서 적은 내 메모". 보기만).
- 아래 줄: 왼쪽 상태 — 고친 것이 있으면 주황 굵게 "저장하지 않은 내용이 있습니다", 저장했으면 흐린 "12.03 (목) 14:58에 저장함 · 2개 항목 가운데 1개 적음", 한 번도 안 했으면 "아직 저장하지 않았습니다". 오른쪽 파란 **"저장"**(고친 것이 없거나, 1,000자를 넘은 칸이 있거나, 저장하는 중이면 꺼짐. 저장하는 중 "저장하는 중…"). 저장하면 알림 "평가를 저장했습니다."
- 앞뒤 빈칸은 빼고 저장한다. 빈 칸으로 저장하면 그 항목의 결과를 지운다.
- 저장하지 않은 내용이 있을 때 다른 화면으로 가거나 창을 닫으려 하면 `UnsavedDialog`: "저장하지 않은 평가가 있습니다. 버리면 적던 내용이 사라집니다."(계속 편집 / 버리기).
- 평가는 **면접위원마다 따로**다(다른 면접위원의 평가는 보이지 않는다). 면접이 끝난 뒤에는 언제든 고칠 수 있다(임의).
- 리포트 항목이 하나도 없으면(에이전트가 없거나 항목을 지웠을 때) "평가할 리포트 항목이 없습니다 / 관리자가 에이전트 > 리포트 작성에서 리포트 항목(글로벌인재포털의 평가 항목)을 정하면 여기에 나옵니다." 저장 줄은 없다.
- **평가는 리포트 항목 id 로 잇는다**(2026-12-04 DB 대조 점검 B-1 · C-7. 전에는 이름으로 이어, 관리자가 항목 이름을 고치면 적은 평가가 사라졌다). 관리자가 리포트 항목의 이름을 고쳐도 평가는 그대로 보인다. 처음 적을 때 그 항목의 이름 · 순서를 함께 남긴다.
- **관리자가 리포트 항목을 지우면** 그 평가의 항목 id 는 비고(실제 DB는 NULL), 결과 칸들 아래에 "지운 리포트 항목"(굵은 회색 제목) · 흐린 글 "관리자가 리포트 항목에서 지운 항목입니다. 적어 둔 평가는 처음 적은 때의 이름으로 남고, 고칠 수 없습니다." · 항목마다 회색 상자(처음 적은 때의 이름 굵게 + 평가 글)로 보인다. 처음 순서대로 놓는다.
- 결과 칸을 비우고 저장하면 그 항목의 평가 줄을 지운다.

### 7) 데이터와 API (모의, 모두 명세에 없는 제안)

| 방식 | 경로 | 설명 |
|---|---|---|
| GET | `/me/new-grad/groups` | 내가 평가위원인 조 `{ items[{ seasonId, seasonName, interviewType, interviewTypeName, groupCode, date, interviewers, applicants }] }`. **진행 중인 채용 시즌의 조만, 여러 시즌의 것을 모아** 준다(2026-12-03. `seasonId` · `seasonName` 은 그 조의 시즌). 인성 조와 직무 조가 따로 온다. 날짜 → 면접 종류(인성 먼저) → 조 순. 화면은 조를 "면접 종류:조"로 가리고, 목록 줄 오른쪽 조 이름 아래와 맨 위 카드에 면접 종류를 적는다 |
| GET | `/me/new-grad/seasons/:season/groups/:kind/:code` | 조 하나(아래 `group`). 진행 중이 아닌 시즌(마감 · 지움 · 없음)이면 404 `SEASON_NOT_OPEN` "진행 중인 채용 시즌의 조가 아닙니다. 신입 면접 목록으로 돌아가 주세요."(조 아래의 경로 모두). 내가 들어가는 조가 아니면 404 `GROUP_NOT_FOUND` "내가 들어가는 조가 아닙니다." |
| GET | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo` | 그 조의 지원자 한 명의 사전 리포트와 질문(아래 `groupApplicant`). 그 조의 지원자가 아니면 404 `GROUP_APPLICANT_NOT_FOUND` "이 조의 지원자가 아닙니다." |
| POST | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo/questions/regenerate` | 그 지원자의 **고른 질문 · 예상 꼬리 질문**을 나만, **고른 페르소나로** 다시 만든다(2026-12-09 질문마다 페르소나). 보내는 값 `{ interviewType, questionIds[], personaId }`. `questionIds`: 질문의 id, 목업의 꼬리 질문은 "질문 id#f순번"이고 실제는 꼬리 질문 줄의 id(관리자의 `/new-grad/applicants/:applicantNo/questions/regenerate` 와 같은 값. 질문을 고르면 그 꼬리 질문도 함께). **비어 있으면 400 `QUESTION_REQUIRED` "다시 만들 질문을 골라 주세요."** `personaId`: 고른 페르소나. **주지 않거나 null 이면 "페르소나 없이"**다(전에 있던 400 `PERSONA_REQUIRED` 는 없앴다). 없는 · 꺼 둔 페르소나면 400 `PERSONA_NOT_AVAILABLE` "쓸 수 없는 페르소나입니다." 질문을 모두 한꺼번에 바꾸던 `{ interviewType, personaId }`("페르소나 적용하기")는 없앴다 — 모두 바꾸려면 질문 id를 모두 보낸다. 같은 id 가 두 번 오면 한 번으로 보고, 질문과 그 질문의 꼬리 질문이 함께 오면 꼬리 질문은 따로 세지 않는다(질문과 함께 다시 만든다. 앞서 그 꼬리 질문을 따로 다시 만든 기록 · 페르소나는 지운다). 한 요청의 질문에는 모두 같은 페르소나가 적힌다. 서버는 질문 · 꼬리 질문마다 **페르소나 ID만** 적고 이름 · 배지 색은 읽을 때 페르소나 표에서 가져온다. `regen.round` 는 이 요청을 받을 때마다 1씩 늘고(화면은 쓰지 않는다) "처음 질문으로"에서 기록과 함께 없어진다. 이유 `reasons` · 메모 `note` 는 2026-12-04 DB 대조 점검 A-5로 뺐다. 화면의 질문과 맞지 않는 id 가 있으면 409 `QUESTION_CHANGED` "질문이 바뀌었습니다. 화면을 새로 읽어 주세요." 답은 위와 같은 모양이고 질문마다 `regenerated` · `persona`, 꼬리 질문마다 `followRegenerated[]` · `followPersonas[]`, 묶음에 `regen { at, round, mains, follows }` 가 온다(아래 값의 모양). 면접 종류가 없으면 400 `INTERVIEW_TYPE_INVALID`, 쓸 에이전트가 없으면 409 `REGEN_NO_AGENT` "질문을 만들 에이전트가 없습니다.", 면접일이 지난 조면 409 `GROUP_CLOSED` |
| POST | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo/questions/reset` | 다시 만든 것을 버리고 처음 질문으로. 보내는 값 `{ interviewType }`. 답은 위와 같은 모양. 그 지원자의 내 물었음 표시를 지운다(2026-12-05) |
| GET | `/me/new-grad/seasons/:season/groups/:kind/:code/asked` | 그 조의 내 물었음 표시(2026-12-05). `{ items: { 접수번호: ["질문 id", "질문 id#꼬리 순번(0부터)"] } }`. 표시가 없는 지원자는 빠진다 |
| PUT | `/me/new-grad/seasons/:season/groups/:kind/:code/applicants/:applicantNo/asked` | 물었음 표시 하나를 켜고 끈다(2026-12-05). 보내는 값 `{ interviewType, questionId, followUp(꼬리 질문 순번 0부터 \| null), asked }`. 꼬리 질문을 켜면 위 질문도 켜고, 위 질문을 끄면 그 꼬리 질문도 끈다. 답은 위 GET 과 같은 모양. 질문이 화면과 다르면 409 `QUESTION_CHANGED` |
| GET | `/me/experienced/interviews` | 내가 면접위원인 경력 면접 `{ items }`. 시각 순 |
| GET | `/me/experienced/interviews/:id` | 경력 면접 하나(아래 `myInterview`). 내가 면접위원이 아니면 404 `MY_INTERVIEW_NOT_FOUND` "내가 면접위원인 면접이 아닙니다." |
| POST | `/me/experienced/interviews/:id/questions/regenerate` | 그 면접의 **고른 질문 · 꼬리 질문**을 나만, **고른 페르소나로** 다시 만든다(신입 조 준비와 같다. 2026-12-03 · 2026-12-09). 보내는 값 `{ questionIds[], personaId }`(질문은 질문 id, 꼬리 질문은 "질문 id#f순번". `personaId` 를 주지 않거나 null 이면 페르소나 없이). `questionIds` 가 비면 400 `QUESTION_REQUIRED`, 없는 · 꺼 둔 페르소나면 400 `PERSONA_NOT_AVAILABLE`, 화면의 질문과 맞지 않으면 409 `QUESTION_CHANGED` "질문이 바뀌었습니다. 화면을 새로 읽어 주세요." 답은 위와 같은 모양(질문의 `persona` · `followPersonas[]`, `regen { at, round, mains, follows }`). 예정이 아닌 면접이면 409 `REGEN_LOCKED` "면접이 시작된 뒤에는 질문을 다시 만들 수 없습니다.", 쓸 에이전트가 없으면 409 `REGEN_NO_AGENT` |
| PUT | `/me/experienced/interviews/:id/evaluation` | 면접 후의 내 평가 저장(2026-12-03). 보내는 값 `{ items: [{ itemId(리포트 항목 id), result(결과 글) }] }`(2026-12-04 DB 대조 점검: 이름에서 id 로). 지금 리포트 항목에 없는 id 는 버린다. 빈 결과는 그 항목의 평가 줄을 지운다. 답의 `myEvaluation` 은 `{ items[{ itemId, name, description, result }], past[{ name, result }](지운 리포트 항목의 지난 평가), savedAt }`. 답은 면접 하나(`myInterview`). 끝나지 않은 면접 409 `EVAL_NOT_DONE` "면접이 끝난 뒤에 평가를 적을 수 있습니다.", 1,000자 넘음 400 `EVAL_TOO_LONG` "\"(항목)\"의 결과는 1,000자까지 적을 수 있습니다." |
| POST | `/me/experienced/interviews/:id/questions/reset` | 다시 만든 것을 버리고 처음 질문으로. 답은 위와 같은 모양. 예정이 아닌 면접이면 409 `REGEN_LOCKED` "면접이 시작된 뒤에는 질문을 바꿀 수 없습니다." 면접 방의 내 물었음 표시 가운데 준비된 질문 · 예상 꼬리 질문의 것을 지운다(채택한 꼬리 질문의 표시는 그대로. 2026-12-05). 다시 만들기(위)는 다시 만든 질문의 표시만 지운다 |

```text
group(신입): { groupCode(평가위원조), date(YYYY-MM-DD), locked(면접일이 지난 조다. 볼 수만 있다),
               interviewers: [ { employeeNo, name, department } ],
               applicants: [ { order(순번), applicantNo, name, applyDivision(부문), jobCategory(직군), majorField(전공계열) } ] }
groupApplicant(조 면접): { applicant: { order, applicantNo, name, applyDivision, jobCategory, majorField, applicantType(유형. 지원자 정보가 없으면 OPEN), finalEducation },
                           brief: { headline, points[], checks[], history: [ { label, text } ], excluded[] } | null,   // 지원자 정보가 올라오지 않았으면 null
                           interviews: [ { interviewType(면접 종류 코드), interviewTypeName(이름), agent: { id, track, applicantType, interviewType, name, enabled, liveEnabled } | null,
                                           note(질문이 비었을 때의 까닭. 없으면 빈 글),
                                           questions: [ { id, order, text, followUps[](예상 꼬리 질문, 둘까지), typeName(질문 유형), priority(우선순위), basis[](참고한 지원자 정보 이름), fallback(대체 질문인가),
                                                          regenerated(내가 다시 만든 질문인가), persona({ id, name, tone(배지 색 코드) } | null: 다시 만들 때 고른 페르소나. 페르소나 없이 만들었거나 처음 질문이면 null),
                                                          followRegenerated[](꼬리 질문마다: 내가 다시 만든 꼬리 질문인가 — 질문과 함께 새로 나온 것 포함), followPersonas[](꼬리 질문마다: 그 꼬리 질문에 적용된 페르소나 | null. 질문과 함께 나왔으면 질문의 페르소나, 따로 다시 만들었으면 그때 고른 것) } ],   // 뒤의 네 값은 내가 다시 만든 묶음에만 온다(2026-12-09)
                                           regen: { at(마지막으로 다시 만든 때), round(다시 만든 횟수), mains(지금 다시 만든 질문 수), follows(따로 다시 만든 꼬리 질문 수) } | null } ] }   // regen: 내가 다시 만들었을 때만. 페르소나는 질문마다 있다(2026-12-09 personaId · personaName · personaTone · picked 를 뺐다)
interview(경력): 19절 7의 interview 와 같다 + report: job | null      // 끝난 면접에만 AI 리포트 작업의 상태가 붙는다
myInterview(경력 면접 하나): interview 의 값(면접 종류 코드 `interviewType`, 이름 `interviewTypeName`, 맞는 면접 종류가 없는가 `kindMissing` 포함) + { agent: { id, track, applicantType, interviewType, name, enabled, liveEnabled } | null,
              brief(위 groupApplicant 의 brief 와 같은 모양) | null,
              regen: { at, round, mains, follows } | null,   // 내가 다시 만들었을 때만(신입의 regen 과 같다). 묶음의 페르소나 myPersona 는 2026-12-09 뺐다(질문의 persona 를 본다)
              regenLocked(다시 만들 수 없는가: 면접이 진행 중 · 완료),
              questions: [ 위의 question + { baseText(페르소나를 입히기 전 문장), rewritten(표현을 바꿨는가) } ],
              questionNote(질문이 비었을 때의 까닭. 내가 다시 만들었으면 빈 글),
              report: job + { model, content } | null,     // 끝난 면접에만. 19절 7의 report 와 같다
              transcript: { startedAt, endedAt, lineCount, questionCount, askedCount, followUpCount,      // 끝난 면접에만. 대화 기록(2026-12-03)
                            intro: [line], blocks: [{ order, typeName, text, askedAt, lines: [line], followUps: [{ text, at, lines: [line] }] }],
                            unasked: [{ order, typeName, text }] } | null,
              myEvaluation: { items: [{ name, description, result }], savedAt } | null }   // 끝난 면접에만. 내 평가(리포트 항목 순서). myMail 은 2026-12-03에 뺐다
line: { speaker(INTERVIEWER 면접위원 | CANDIDATE 지원자 | UNKNOWN 미확인), text, at }
```

- ~~이유의 키(`REGEN_REASON`)~~: 2026-12-04 DB 대조 점검(A-5)으로 뺐다. `lib/labels.js` 의 표와 코드 관리의 그룹도 없앴다.
- 아홉 경로 모두 로그인한 사람이면 부를 수 있고, 서버가 그 사람의 사번으로 거른다. 다른 사람의 면접은 주지 않는다.
- 개발팀 명세의 `GET /interviews?mine=true` 는 쓰지 않았다. 새 목업의 신입은 조 단위이고 경력 면접은 채용 시스템에서 가져온 일정이라 값의 모양이 다르다. 전환할 때 명세와 맞춘다.

### 8) 견본

- **질문은 관리자 화면의 생성 결과와 같은 것이다**(18절 9): 조 면접과 경력 사전 리포트 · 면접 방의 질문은 그 지원자 × 면접 종류의 생성 결과에서 읽는다. 관리자가 다시 만들면 면접위원에게도 바뀐 질문이 보인다. 실패 · 만들기 전 · 만드는 중이면 질문이 비어 있고 빈 화면의 도움말에 까닭이 나온다("AI 응답 형식이 맞지 않아 질문을 만들지 못했습니다. 관리자가 질문을 다시 만들면 여기에 나옵니다." 등. 값 `note` · `questionNote`).
- **조 면접의 질문**: 그 에이전트의 사용 중인 질문 유형을 우선순위대로 5개까지. 지원자의 접수번호 끝 번호에 따라 몇 개를 건너뛰어(대상 조건에 맞지 않는 것처럼) 사람마다 조금씩 다르다. 질문 문장은 질문 유형의 질문 예시 첫 줄, 예상 꼬리 질문은 그다음 두 줄이다. 예시가 없는 질문 유형은 대체 질문이 들어간다.
- **다시 만든 질문**: 견본은 질문 유형을 고르는 자리를 옮겨(순번 + 다시 만든 횟수 × 2 + 1) 처음과 다른 묶음이 나오게 한다. 고른 페르소나의 문장을 덧붙인다(이 절의 "페르소나의 표현"). 이유는 질문에 반영되지 않고 띠에만 나온다.
- **경력의 준비된 질문**: 조 면접의 질문과 같은 방식이다(그 에이전트의 질문 유형, 5개까지, 지원자ID의 끝 번호에 따라 몇 개를 건너뜀). 다시 만든 질문도 조 면접과 같다(끝 번호 + 7 + 다시 만든 횟수 × 2로 고르는 자리를 옮긴다).
- **견본의 한계**: 다시 만든 질문은 다시 만든 횟수만 보고 고르므로, 같은 지원자를 두 면접위원이 한 번씩 다시 만들면 뼈대가 같고 말투만 다르다. 사용자 결정으로 고치지 않는다(9절의 표. 실제로는 사람마다 다르게 만든다).
- **페르소나의 표현**: 20절 5의 마지막 항목(2026-12-02 참고 목업의 견본 다섯과 규칙으로 바꿈). 전통형과 직접 만든 페르소나는 문장을 그대로 쓴다.
- **신입**: 면접위원 파일의 견본(18절 7) 그대로다. 박준호(E1002)는 다섯 조(첫날 A1, 그리고 F9 · G7 · H4 · I2), 이하린 · 최민재도 같은 조에 든다. 첫날(A)이 지난 평일이라 A1 조는 "지난 면접일"로 보이고, 처음에는 가장 가까운 앞날의 조(F9. 나흘 뒤)가 골라진다. 관리자가 오늘의 조에 넣으면 "오늘"로 보인다(18절 4의 조 고치기).
- **경력**: 직무 면접의 면접위원 자리에 견본 면접위원 셋이 들어간다 — 하루 일곱 칸 가운데 박준호 2 · 4 · 6번째(10:00, 13:30, 15:30), 이하린 1 · 3 · 5번째(09:00, 11:00, 14:30), 최민재 2 · 5 · 7번째(10:00, 14:30, 16:30). **신입 조에 들어가는 이틀은 뺀다**(지난 평일: A1 조, 나흘 뒤: F9 조. 한 사람이 같은 날 신입 조와 경력 면접에 함께 들어가지 않는다). 그래서 셋 모두 여드레 가운데 엿새에 날마다 3건씩 18건이다(최민재는 F9 조에 없지만 같은 날을 뺀다). 여기에 **오늘의 시연 면접 한 건**(셋이 함께 들어간다. 19절 9)이 더해지고, 그 시간과 겹치는 오늘의 면접 한 건에서는 빠진다. 그래서 오늘은 3 ~ 4건이다. 그 밖의 사번으로 로그인하면 경력 면접이 없다.
- 로그인 화면의 견본 계정 가운데 박준호 · 이하린이 면접위원이다. 최민재는 사번 E1004 를 직접 넣어 들어간다.

### 9) 목업과 실제의 차이 · 아직 없는 것

| 항목 | 목업 | 실제에서 할 일 |
|---|---|---|
| 보이는 면접 | 일정이 하나도 없으면 견본을 저절로 넣는다(면접위원으로 바로 들어와도 보이게). 관리자가 먼저 올리거나 가져왔으면 그것을 쓴다 | 관리자가 올리고 가져온 일정만 보인다 |
| 면접 방 | 이 절 10의 "목업과 실제의 차이" | 이 절 10 |
| 경력의 사전 리포트 · 질문 · 다시 만든 질문 | 9절의 표 | 9절의 표 |
| 면접 후의 리포트 · 메일 | 관리자 화면과 같은 견본 작업이다(19절 10) | 19절 10 |
| 조 면접의 사전 리포트 · 질문 · "물었음" | 9절의 표 | 9절의 표 |
| 견본을 저절로 넣는 범위 | 면접 일정 파일 둘에 더해 신입 지원자 정보(테이블 8개)도 넣는다 | 없음 |
| 권한 | 권한이 있는 동안에는 지난 조와 지난 면접이 계속 보인다. 회수는 로그인할 때만 막는다(로그인해 있는 동안 만료일이 지나도 그대로 쓴다) | 만료일 다음 날 0시에 서버가 권한 줄을 지우고, 로그인해 있던 사람도 다음 요청부터 403 으로 막는다(21절 2) |
| 신입의 "오늘" | 견본 면접위원 셋은 오늘의 조(B)에 들어 있지 않다. 관리자가 면접 일정에서 오늘의 조에 넣으면 "오늘"로 보인다 | 면접일에는 그날의 조가 "오늘"로 먼저 보인다 |
| 고른 조 | 주소에 남지 않는다. 새로 고치면 처음 고르는 조로 돌아간다 | 주소에 남길지 정한다 |

### 10) 경력 > 면접 방 (`features/room/`)

면접 중에 쓰는 화면이다(`/interviews/:id/room`). 사전 리포트의 "면접 방 입장", 목록의 "면접 방 입장" · 진행 중인 면접 줄에서 열린다. **기존에 있던 면접 진행 화면의 기능을 모두 가져왔다**(2026-11-27 사용자 결정). 개발팀 원본의 면접 방(11/18 회의를 반영한 배치)에 기존 목업이 더한 기능을 얹었다.

- **두 가지 모양**: 그 면접의 에이전트가 사용 여부 Y · 면접 AI 사용 여부 Y이면 **면접 방**(녹음, 받아 적기, 실시간 꼬리 질문 추천), 하나라도 N이거나 맞는 에이전트가 없으면 **질문 화면**(녹음 없음. 준비된 질문과 예상 꼬리 질문을 보고 물은 것을 눌러 표시). 아래에서 "잠긴 면접"은 질문 화면을 말한다.
- **화면 틀**: 왼쪽 메뉴와 위쪽 줄 없이 화면 전체를 쓴다(`meta.bare`). 세로로 스크롤되지 않고 칸마다 안에서 스크롤된다. 1366 × 768 을 기준으로 잡았다.
- **위쪽 줄**(높이 52px)
  - 왼쪽: 화살표 단추(풍선말 "나가기 (면접은 계속됩니다)" → 사전 리포트), "이름 · 유형 · 지원부서", 아래 "면접 종류 · 장소"("내 페르소나 (이름)"은 2026-12-09 뺐다. 페르소나는 질문마다 배지로 보인다). 좁으면 말줄임.
  - 가운데: 시작 전에는 배지 "시작 전". 진행 중에는 빨간 배지 "진행 중", 지난 시간 "00:53"(시작한 때부터. 예정 시간을 넘기면 빨강), "/ 60분", **말하는 사람 고르기**(자동 / 면접위원 / 지원자. 풍선말 "말하는 사람을 자동으로 구분 (Alt+1)" 등. Alt+1 · 2 · 3 으로도 고른다. 잠긴 면접에는 없다).
  - 오른쪽(진행 중에만): **"질문 창 띄우기" / "질문 창 되돌리기"**, 잠긴 면접이면 자물쇠 배지 "실시간 기록 잠김", 아니면 **"대화 펼치기" / "대화 접기"**, 연결 상태(초록 "연결됨" / 주황 "연결 중". 모델 이름은 면접위원 화면에 내지 않는다), **마이크 단추**(소리 막대 10칸. 누르거나 M 키로 끄고 켠다. 끄면 빨간 바탕. 풍선말 "마이크 끄기 (M)" / "마이크 켜기 (M)"), 마이크를 맡지 않은 단말은 배지 "듣기 전용", 빨간 **"면접 종료"**.
- **경고 줄**(위쪽 줄 아래, 왼쪽 주황 세로선과 주황 글자. 2026-12-03 디자인 점검 전에는 주황 띠. 있을 때만): 마이크 오류("마이크 권한이 꺼져 있습니다. …" 등), "서버와 연결이 끊겼습니다. 다시 연결하는 중입니다. 메모는 계속 쓸 수 있습니다.", "음성 인식이 멈췄습니다. 음성은 계속 받고 있어 면접 뒤에 글로 바뀝니다. 그동안 메모를 써 주세요.", "꼬리 질문 추천과 문장 다듬기가 멈췄습니다. 받아 적기와 준비한 질문은 그대로 쓸 수 있습니다.", "음성 인식이 밀리고 있습니다. 글이 평소보다 늦게 나타납니다.", 그 밖에 Agent 가 보낸 오류 글(8초 동안).
- **왼쪽 칸**(폭 24%, 대화를 펼치면 20%)
  - **사전 리포트**(2026-11-27 사용자 요청: 예전의 "지원자 요약"(요약 · 확인할 점 · 이력 탭) 대신 면접 전 화면과 같은 사전 리포트를 보여 준다. 공통 부품 `BriefCard`, 카드 테두리 없이): 머리 "사전 리포트", (지원자 줄은 없다: 위쪽 줄에 이름 · 유형 · 지원부서가 있다) 한 줄 요약, 핵심, 주황 상자 "확인할 점", 이력 표, "요약과 질문에서 제외한 항목: …". 칸 높이의 **60%**까지 쓰고 넘치면 그 안에서 스크롤한다. 지원자 정보가 없으면 "이 지원자의 지원자 정보가 없어 사전 리포트를 만들지 못했습니다. …".
    - 예전 지원자 요약의 "확인할 점 → 이어진 질문으로 가기"는 없어졌다(견본에는 이어진 질문이 없어 쓰이지 않았다).
  - **내 메모**(칸 아래 40%. 그대로): 제목 오른쪽 "자동 저장" / "저장하는 중…" / "저장됨" / 빨강 "저장 실패". 입력이 1초 멈추면 저장한다. 안내 글 "면접 중 떠오른 것을 적어 두세요. 나만 볼 수 있고, 면접 후 화면에서 다시 볼 수 있습니다." 면접을 끝내는 동안에는 고칠 수 없다. 메모는 면접위원마다 따로다.
- **가운데 칸 "질문과 꼬리 질문"**(`QuestionTreePane.vue`)
  - 머리: 제목 + "물은 수 / 전체"(준비된 질문만 센다), **"남은 것만"**(체크. 물은 질문을 숨긴다. 지금 질문은 남긴다), **"꼬리 질문 지금 만들기"**(잠긴 면접에는 없다).
  - 질문 줄(**2026-12-03 사용자 지시 "여기도 디자인 맞출까?" → "바꿔줘"로 신입 조 면접(이 절 3)의 질문 줄과 같은 모양**): 체크박스(초록) → 번호 동그라미(회색 면) → 문장(굵게), 아래 줄은 질문 유형 배지(회색) · "우선순위 n" · "· 참고한 지원자 정보: 근무경력", 대체 질문이면 주황 배지 "대체 질문". **체크하면 "물었음"**(줄 어디를 눌러도 된다. 다시 누르면 풀린다). 물은 질문도 글을 흐리게 하지 않는다(전에는 번호 자리가 초록 체크로 바뀌고 글이 흐려졌다). 지금 묻고 있는 질문의 줄은 왼쪽 파란 세로선 · 옅은 파란 면 · 더 큰 글자와 배지 "지금 질문"이 붙고 저절로 그 자리로 스크롤된다. 말로 물어 저절로 표시되면 체크박스가 체크된다. 이미 끝난 면접(읽기만)에서는 체크박스가 꺼진다.
  - 가지(질문 아래 세로선 안. 세로선은 질문 글의 시작에 맞춘다): ① 질문 목록에 있는 꼬리 질문(체크박스(초록) + 글. 체크하면 "물었음". 조 면접의 꼬리 질문과 같은 체크박스), ② 아직 채택하지 않은 추천(파란 글. 아래 참고).
  - 질문과 이어지지 못한 추천은 맨 아래 점선 상자 "질문과 이어지지 않은 꼬리 질문"에 모인다.
  - 빈 글: "준비된 질문이 없습니다." / (남은 것만) "준비한 질문을 모두 물었습니다."
  - 아래 글: 잠긴 면접 "물은 질문은 앞의 체크박스를 체크합니다(줄을 눌러도 됩니다). 가지는 면접 전에 만든 예상 꼬리 질문입니다." / 그 밖 "질문은 어느 순서로 물어도 됩니다. 답변이 끝나면 미리 만든 꼬리 질문과 답변에서 만든 꼬리 질문 가운데 맞는 것을 n개까지 그 질문 아래에 추천합니다. 질문 하나에 최대 m번까지 자동으로 추천합니다. 누르거나 숫자 키 1~3, 또는 말로 물으면 채택됩니다."(m이 0이면 가운데 문장이 "이 면접은 자동 추천을 하지 않습니다. 필요하면 ‘꼬리 질문 지금 만들기’를 누릅니다.")
  - "질문 직접 추가" 칸은 없다(기존 목업에서 숨겨 둔 기능).
- **꼬리 질문**
  - **잠긴 면접(질문 화면)**: 질문을 만들 때 미리 붙인 예상 꼬리 질문이 처음부터 가지로 모두 보인다. 추천은 없다.
  - **면접 방**: 예상 꼬리 질문을 처음부터 늘어놓지 않는다. **지원자의 답변이 끝나면** ① 그 질문의 예상 꼬리 질문 가운데 아직 묻지도 추천하지도 않은 것(출처 **"미리 만든 질문"**, 회색 점)과 ② 방금 답변에서 새로 만든 꼬리 질문(출처 **"답변에서 만듦"**, 파란 점)을 **한 번에 n개까지** 그 질문 아래에 추천한다. 같은 질문에 대한 **자동 추천은 m번까지**다.
    - n = 그 에이전트의 꼬리 질문 추천 탭의 "한 번에 추천할 꼬리 질문 수"(`count`, 1 ~ 3. 15절). m = 2(지금 고정. 11 · 12절).
    - 추천 한 줄: 숫자(가장 최근 추천 묶음에만 1 ~ 3. 앞서 추천한 것은 반짝이 아이콘으로 남는다), 파란 문장, 출처 배지, 근거 한 줄("나눈 기준이 답변에 없음" 등. 미리 만든 질문은 "질문을 만들 때 미리 붙인 예상 꼬리 질문").
    - **채택**하는 세 가지: 추천을 누른다 / 숫자 키 1 ~ 3(글을 쓰는 중이 아닐 때. 가장 최근 묶음) / 면접위원이 그 질문을 **말로 묻는다**(가지에 초록 글 "말로 물어 자동으로 채택됨"이 붙고 "물었음"이 된다). 채택하면 그 질문이 **채택한 면접위원의 질문 목록에만** 올라가 가지로 바뀌고(누르면 "물었음". 말로 물어 채택된 것은 메인 면접위원의 목록에), 알림 "질문 목록에 올렸습니다."가 뜬다. 채택한 꼬리 질문 뒤에 나온 추천은 그 아래에 한 단계 들여 붙는다(꼬리의 꼬리).
    - **"꼬리 질문 지금 만들기"**: 지금 질문에 대해 바로 추천한다(m과 상관없다). 누른 뒤 추천이 올 때까지(길어도 4초) 단추가 꺼진다. 같은 답변에 자동 추천이 이미 있었어도 앞의 추천은 남는다.
  - 질문은 어느 순서로 물어도 된다. 받아 적은 말에서 **메인 면접위원(마이크를 맡은 단말)의 질문 목록**에 있는 질문을 찾으면 그 사람의 목록에서 저절로 "물었음"이 되고 대화에 "준비된 질문과 일치"가 붙는다.
  - **"물었음"과 채택한 꼬리 질문은 면접위원마다 따로다**(2026-11-27 사용자 결정). 내 화면에는 **내 질문 목록**(사전 리포트에서 다시 만들었으면 그 질문, 아니면 처음 질문)과 **내가 한 표시**만 보인다. 다른 면접위원의 질문과 표시는 보이지 않는다.
  - **메인 면접위원** = 마이크를 맡은 단말의 면접위원("이 노트북의 마이크를 사용"을 켜고 시작했거나, 진행 중인 방에 처음 마이크로 연결한 사람). 받아 적은 대화로 저절로 붙는 물었음 · 말로 물어 채택은 이 사람의 목록에만 붙는다. 메인이 아닌 면접위원이 말로 물은 질문도, 메인의 목록에 같은 질문이 있으면 메인 쪽에 표시된다(면접위원끼리는 누가 말했는지 가리지 않는다).
  - **듣기 전용**(마이크를 맡지 않은 면접위원): 받아 적은 대화와 꼬리 질문 추천은 같이 본다. 자기 목록의 물었음은 눌러서 표시하고, 추천은 눌러서(숫자 키 포함) 자기 목록에 채택한다. 머리 오른쪽에 배지 "듣기 전용"이 나온다. **진행 중인 방에 늦게 들어온 사람은 마이크를 쓰지 않는다**(마이크는 한 사람만. 2026-11-27 사용자 결정). 시작 전에 들어와 있다가 다른 사람이 먼저 시작해 두 번째로 마이크를 청하게 되면 서버가 거절해 듣기 전용이 되고, 위에 주황 안내 "다른 단말이 마이크를 보내고 있습니다."가 나온다. 배지 "듣기 전용"의 풍선말은 "다른 면접위원의 노트북이 마이크를 맡고 있습니다"(마이크 단말이 없을 때는 "마이크를 맡은 단말이 없습니다"). 아래 글이 "누르거나 숫자 키 1~3로 채택합니다. 이 단말은 마이크를 맡지 않아, 말로 물어 저절로 표시 · 채택되는 것은 마이크를 맡은 면접위원의 목록에만 붙습니다."로 바뀐다.
  - **마이크 이어 받기**(2026-11-27 사용자 결정): 마이크를 맡은 면접위원의 연결이 끊기면(화면을 떠나거나 노트북이 끊김) 듣기 전용 면접위원의 화면 위에 주황 띠 "지금 마이크를 맡은 면접위원이 없습니다. 대화를 받아 적으려면 한 사람이 마이크를 이어 받아 주세요."(마이크 사용을 끄고 시작해 아무도 맡지 않은 때에도 같은 글이 맞도록 2026-11-27 전체 점검에서 고침)와 단추 **"이 노트북의 마이크로 이어 받기"**가 나온다(진행 중이고 잠기지 않은 면접만). 누르면 마이크를 보내는 단말로 다시 연결하고(입장권 `audio: true`), 알림 "마이크를 이어 받았습니다. 이제 이 노트북으로 대화를 받아 적고, 말로 물은 질문은 내 목록에 표시됩니다." 이때부터 이 사람이 메인 면접위원이다(받아 적은 대화로 저절로 붙는 물었음이 이 사람의 목록에 붙는다). 먼저 누른 사람이 맡고, 다른 사람의 띠는 사라진다. 끊긴 사이의 말은 받아 적지 못한다. 다른 면접위원에게 따로 알리지 않는다.
  - 면접 종류 코드와 맞는 면접 종류가 없는 면접(`kindMissing`)이면 질문 칸이 "맞는 면접 종류가 없습니다 / 이 면접에 맞는 면접 종류가 없습니다. 관리자에게 알려 주세요."를 보여 준다(사전 리포트와 같은 글).
  - 질문 칸의 아래 글 끝에 " 질문 목록과 물었음 표시는 나만 봅니다."가 붙는다(질문 창에는 없다).
  - "지금 질문" 표시는 메인이 방금 말한 질문을 모두의 화면에 같은 자리로 보여 준다(같은 질문 유형이면 같은 질문으로 본다).
  - 면접 후 AI 리포트는 **모든 면접위원의 질문 목록과 각자의 물었음 표시**를 받아 적은 대화와 함께 참고한다. 면접 후 화면에 다른 면접위원의 질문을 따로 보여 주지는 않고, 리포트 각주에 "받아 적은 대화와 면접위원 n명의 질문(서로 다른 질문 n개)과 물었음 표시를 참고해 만들었습니다."를 붙인다(19절 5와 같은 부품).
- **방금 들은 말**(가운데 칸 아래 한 줄. 대화를 접어 둔 동안, 잠긴 면접에는 없다): 말하는 중이면 점 셋 + 받아 적는 글(흐리게), 끝났으면 말한 사람 배지 + 다듬은 글. 아직 없으면 "말을 시작하면 여기에 방금 들은 말이 한 줄로 나옵니다". 누르면 대화가 펼쳐진다.
- **오른쪽 칸 "대화"**(펼쳤을 때만. 폭 30%. `TranscriptPane.vue`): 말한 사람 배지(지원자 파란 점 / 면접위원 회색 점 / 미확인 주황 점. **누르면 다른 쪽으로 바꾼다** — 풍선말 "눌러서 지원자(으)로 바꾸기 · AI 문맥 판정"), 시각, 준비된 질문과 맞으면 초록 "준비된 질문과 일치". 지원자의 말은 크게, 면접위원의 말은 작게. 위 "다듬기 전 원문" 체크. 새 글이 오면 아래로 따라가고, 위로 올려 보는 중이면 "최신 대화로" 단추가 뜬다. 빈 글 "말을 시작하면 여기에 글로 나타납니다 / 문장이 끝날 때마다 다듬어서 보여 줍니다. 몇 초 늦게 나타날 수 있습니다."
- **시작 전**(가운데 칸을 흐리게 덮는다)
  - "면접을 시작할 준비가 됐나요?"
  - 면접 방: "시작하면 이 노트북의 마이크로 대화를 받아 적고, 답변이 끝날 때마다 꼬리 질문을 추천합니다. / 녹음 파일은 저장하지 않으며, 대화 내용만 글로 남깁니다."(녹음을 보관하는 설정이면 "녹음은 정해진 기간 동안 보관한 뒤 삭제합니다."), 체크 **"이 노트북의 마이크를 사용"**(켜고 시작한 사람이 메인 면접위원이 된다. 처음 켜짐. 끄면 "다른 면접위원의 노트북이 마이크를 맡습니다. 이 화면에서는 대화와 꼬리 질문만 봅니다."). 마이크는 한 방에 한 단말만 보낸다. 다른 단말이 이미 보내고 있으면 듣기 전용으로 바뀐다.
  - 질문 화면: "이 면접은 녹음과 실시간 꼬리 질문 추천을 쓰지 않습니다. / 준비된 질문을 보면서 진행하고, 물은 질문은 눌러서 표시합니다."
  - 회색 상자: "시작하면 질문과 꼬리 질문이 항상 위 창으로 뜹니다. 다른 화면을 봐도 가려지지 않습니다."(항상 위 창이 없는 브라우저 "시작하면 질문과 꼬리 질문이 별도 창으로 뜹니다. 이 브라우저는 항상 위 창을 지원하지 않습니다(크롬, 엣지 권장).")
  - **"면접 시작"**: **면접일에만 켜진다**(날짜만 본다. 시각은 보지 않는다). 면접일이 아니면 꺼지고 아래 "면접일인 12.01 (화)에만 시작할 수 있습니다. 그 전에는 사전 리포트와 질문만 볼 수 있습니다." 서버도 막는다(409 `INTERVIEW_NOT_TODAY`). 방에 들어오는 것은 언제나 된다.
- **질문 창(항상 위 창)**(`lib/floatWindow.js`. 가로 440, 세로는 화면 높이의 80%. 이 절 3과 같은 도우미)
  - "면접 시작"을 누르면 가운데 칸(질문과 꼬리 질문)을 작은 창으로 옮겨 띄운다. 크롬 · 엣지는 항상 위 창, 그 밖은 일반 팝업 창. 창의 제목 "(이름) 면접 질문".
  - 창에 들어가는 것: 머리("이름 · 지원부서", "면접 종류 · 장소", 지난 시간, 배지 "항상 위" / "일반 창"), 경고 줄, **탭 둘 "질문" / "사전 리포트"**(처음은 질문), 질문과 꼬리 질문 칸 전체(추천, 채택, 숫자 키, "꼬리 질문 지금 만들기"), 창 아래의 알림. **"남은 것만"은 창에 없다**(켜 둔 채로 띄우면 풀고 띄운다). 메모 · 대화 · 면접 종료는 본문에 남는다.
  - "사전 리포트" 탭: 본문 왼쪽과 같은 사전 리포트(`BriefCard`, 카드 모양).
  - 떠 있는 동안 본문의 가운데 칸: 점선 상자 "질문과 꼬리 질문이 항상 위 창에 떠 있습니다 / 다른 화면을 봐도 가려지지 않습니다. 그 창에서 사전 리포트도 탭으로 볼 수 있습니다. 창을 닫으면 질문이 여기로 돌아옵니다." + "이 화면으로 되돌리기". (일반 창이면 "…별도 창에 떠 있습니다 / 이 브라우저는 항상 위 창을 지원하지 않아 일반 창으로 띄웠습니다(크롬, 엣지 권장). …")
  - 위쪽 줄의 단추로 띄우고 되돌린다. 창의 닫기(×)를 눌러도 질문이 본문으로 돌아온다.
  - **진행 중인 방에 늦게 들어오면** 창을 저절로 띄우지 않고(브라우저가 막는다) 위쪽 줄 아래에 파란 안내 줄 "면접이 진행 중입니다. 질문 창을 띄울까요?" + "질문 창 띄우기" / "이 화면에서 보기"를 보여 준다.
  - 팝업이 막히면 알림 "질문 창을 띄우지 못했습니다. 주소창에서 팝업 차단을 풀고 ‘질문 창 띄우기’를 눌러 주세요." 면접은 그대로 시작된다.
- **면접 종료**: "면접 종료" → 확인 팝업 "면접을 종료할까요?" — 면접 방 "종료하면 마이크가 꺼지고, 지금까지의 대화로 **AI 리포트**를 만들어 면접위원에게 메일로 보냅니다. 종료한 뒤에는 이 방에서 다시 받아 적을 수 없습니다." / 질문 화면 "종료하면 면접 후 화면으로 넘어갑니다. 실시간 기록이 없는 면접이라 AI 리포트는 만들지 않습니다." 단추 "계속 진행" / "면접 종료". 종료하면 가운데 칸에 "면접을 마무리하는 중입니다…"가 덮이고, 마이크를 끄고 질문 창을 닫고 메모를 저장한 뒤 **면접 후 화면**으로 간다. 리포트 작업은 끝낸 그때 시작한다(19절 6).
  - **다른 면접위원이 종료하면**: 같은 방의 면접위원에게 알림 "(이름) 면접위원이 면접을 종료했습니다. 면접 후 화면으로 넘어갑니다."(아무도 누르지 않고 면접 시간이 끝나 종료된 면접이면 "면접 시간이 끝나 면접이 종료됐습니다. 면접 후 화면으로 넘어갑니다.")가 뜨고 메모를 저장한 뒤 넘어간다.
  - 끝난 면접의 방 주소를 열면 면접 후 화면으로 보낸다.
- **나갔다 다시 들어오면**: 받아 적은 말, 내 물었음 표시, 추천과 내 채택이 그대로 보인다(서버에서 다시 읽는다). 연결이 끊기면 다시 붙고 놓친 말을 채운다.
- **면접의 상태**(목록 · 머리의 배지, 질문을 다시 만들 수 있는지): 면접 방에서 "면접 시작"을 누르면 진행 중, "면접 종료"를 누르면 완료. 아무도 누르지 않은 면접은 면접 시간으로 정한다(19절 3). 진행 중이거나 끝난 면접은 질문을 다시 만들 수 없다.
- **면접 후 화면에 더한 것**: 오른쪽 메일 카드 아래 **"내 메모"** 카드(머리 오른쪽 "나만 봅니다"). 면접 방에서 적은 메모를 보여 준다. 없으면 "면접 방에서 적은 메모가 없습니다." 보기만 한다.

**데이터와 API**(경로와 이름은 개발팀 API 명세 2.5 · 2.7 · 3장. "제안"은 명세에 없는 값)

| 방식 | 경로 | 설명 |
|---|---|---|
| POST | `/interviews/:id/room` | 방 열기(없으면 만든다). 답 `room` |
| GET | `/rooms/:id` | 방 상태(다른 면접위원의 종료를 알아챌 때) |
| POST | `/rooms/:id/start` | 면접 시작. 면접일이 아니면 409 `INTERVIEW_NOT_TODAY` "면접일에만 면접을 시작할 수 있습니다."(제안), 끝난 방이면 409 `ROOM_ENDED` |
| POST | `/rooms/:id/end` | 면접 종료. 시작하지 않은 방이면 409 `ROOM_NOT_STARTED` |
| POST | `/rooms/:id/ticket` | 실시간 연결의 입장권 `{ ticket, agentWsUrl, expiresIn }`. 보내는 값 `{ audio(이 단말이 마이크를 보내는가) }`. `audio` 가 true 이고 진행 중인 방에 다른 사람이 마이크를 맡고 있지 않으면 그 사람이 메인 면접위원이 된다(`room.audioBy`). 목업의 `agentWsUrl` 은 `mock://rooms/:id?audio=1|0`. 마이크 단말이 연결을 닫으면 `room.audioBy` 를 비운다. 연결된 뒤 Agent 의 `status` 이벤트가 `audioConnected`(마이크 단말이 있는가. 제안 값)를 알려 준다. 잠긴 면접이면 409 `LIVE_DISABLED` "실시간 기능을 쓰지 않는 면접입니다." |
| GET | `/rooms/:id/utterances?afterSeq=` | 받아 적은 말 `{ items[utterance] }` |
| GET | `/rooms/:id/follow-ups` | 추천한 꼬리 질문 `{ items[followUp] }`. 추천은 모두에게 같고, `used` 는 **내가** 채택했는지다 |
| POST | `/follow-ups/:id/use` | 추천을 **내 질문 목록에** 채택한다. 보내는 값 `{ method }`(**제안 값**. `CLICK` 눌러서 · 숫자 키, `SPOKEN` 면접위원이 말로 물어 저절로. 없으면 `CLICK`. 다른 값이면 400 `VALIDATION` "채택 방식(CLICK · SPOKEN)을 보내 주세요." 2026-12-04 DB 대조 점검 C-4. 실제는 DB 의 채택 방식 칸에 꼭 저장하고, `SPOKEN` 은 등록자를 비운다). 답은 내 목록에 올라간 `question` |

- 질문을 글로 직접 더하는 `POST /interviews/:id/questions` 는 **없다**(2026-12-04 DB 대조 점검 C-6, db-rules.md 6절 12번 "직접 써서 더하는 기능은 없다"). 전에는 채택이 실패하면 그 글만으로 질문을 올렸다. 지금은 추천된 꼬리 질문을 채택할 때만 질문이 늘어나고, 채택이 실패하면 빨간 알림으로 서버의 까닭을 보이고 그 추천을 다시 누를 수 있게 둔다. 추천이 서버에 없으면(화면이 오래됨) "추천된 꼬리 질문을 찾을 수 없습니다. 화면을 새로 읽어 주세요." 말로 물어 저절로 채택하다 실패하면 알림 없이 넘어간다(면접위원이 눌러서 올릴 수 있다).
| GET | `/interviews/:id/questions` | **내** 질문 목록 `{ items[question] }`(내 물었음 표시와 내가 채택한 꼬리 질문). 준비된 질문은 내가 다시 만든 질문(없으면 처음 질문 그대로)으로 온다 |
| PATCH | `/questions/:id` | **내** 물었음 표시. 보내는 값 `{ interviewId(면접 키 EIV…. 2026-12-05부터 꼭), asked }`. 질문 ID는 `EQI…`. 다른 면접위원의 표시는 바뀌지 않는다 |
| GET, PUT | `/interviews/:id/my-memo` | 내 메모 `{ memo, savedAt }`(제안). 보내는 값 `{ memo }`. 4,000자까지 |

```text
room: { id, interviewId, status(CREATED 시작 전 | LIVE 진행 중 | ENDED 끝남), startedAt, endedAt, endedBy(끝낸 사람 이름. 제안) }
question: { id, interviewId, source(QUESTION_TYPE 준비된 질문(제안 값) | FOLLOW_UP 꼬리 질문), category(준비된 질문은 질문 유형 이름, 꼬리 질문은 "예상 꼬리 질문" · "꼬리 질문"),
            intent("참고한 지원자 정보: …"), text, orderNo, asked(내가 물었다고 표시했는가), askedAtSeq(언제 물었는가: 받아 적은 말의 번호),
            hidden(면접 방에서 아직 추천하지 않은 예상 꼬리 질문은 true), parentQuestionId(예상 꼬리 질문이면 그 질문의 id),
            expected(예상 꼬리 질문인가. 제안), fallback(대체 질문인가. 제안) }
utterance: { seq, speaker(INTERVIEWER | CANDIDATE | UNKNOWN), speakerMethod(MANUAL | QUESTION_MATCH | RULE | LLM | CHANNEL), rawText, refinedText, startMs, endMs, matchedQuestionId, source }
followUp: { id, clientId(화면이 쓰는 id), basedOnSeq(어느 말을 듣고 추천했는가), text, rationale(근거), origin(PREPARED 미리 만든 질문 | ANSWER 답변에서 만듦. 제안),
            questionId(미리 만든 것이면 그 예상 꼬리 질문의 id), used(내가 채택했는가), createdAt }
report.content.basis: { interviewers(면접위원 수), questions(서로 다른 질문 수), asked(한 사람이라도 물었다고 표시한 질문 수) }   // 리포트가 참고한 모든 면접위원의 질문
myInterview 에 더한 값(이 절 7): durationMinutes, followUp { pick(한 번에 추천하는 수), max(질문 하나에 자동으로 추천하는 횟수) }, myMemo
```

- 실시간 연결(Agent WebSocket, API 명세 3장)에서 화면이 받는 이벤트: `ready`, `status`, `transcript.partial` · `transcript.final` · `transcript.updated`, `question.matched`, `followup.suggested`(묶음의 `items` 에 `origin` · `questionId` 가 붙는 것은 제안), `followup.matched`, `error`. 화면이 보내는 것: `role`, `utterance.fix`, `question.asked`, `question.added`, `followup.request`, 마이크 소리(16kHz PCM, 100ms마다).
- 파일이 하는 일: `RoomPage.vue`(화면, 시작 · 종료, 질문 창, 메모, 단축키), `use-room.js`(방의 데이터와 연결. 끊기면 입장권을 새로 받아 다시 붙는다. 마이크 이어 받기 `takeOverAudio` · `audioFree`), `room-state.js`(이벤트를 화면 상태에 반영하는 순수 함수, 질문과 꼬리 질문을 나무로 묶는 `questionTree`), `room-socket.js`(WebSocket 을 감싼다. 주소가 `mock://` 이면 `mocks/socket.js` 에 주소를 넘긴다), `use-microphone.js`(마이크 → 16kHz PCM).

**견본**

- 시연 면접(19절 9): 박준호 · 이하린 · 최민재 가운데 누구로 들어가도 "다음 면접"에 보인다. 에이전트는 경력 · 기업경력 · 직무 면접(면접 AI 사용 여부 Y)이라 면접 방으로 열린다. 질문 화면을 보려면 관리자로 그 에이전트의 면접 AI 사용 여부를 N으로 바꾼다.
- 시연 대본(`mocks/socket.js` 의 `buildScript`): 면접위원이 준비된 질문을 1 → 2 → 4 → 3 → 5 순서로 묻고(순서를 바꿔 물어도 표시되는 것을 보이려고), 지원자가 답하고, 답이 끝날 때마다 추천이 온다. 두 번째 질문의 답 뒤에는 면접위원이 가장 최근 추천의 마지막 것을 말로 묻는 장면이 있다(자동 채택). 마지막에 마무리 두 줄. 처음부터 끝까지 2분쯤 걸린다. 방을 나갔다 들어와도 이어서 나온다.

**목업과 실제의 차이**: 9절 표의 면접 방 줄(받아 적기와 추천은 대본, 말로 채택은 한 장면, 다른 면접위원의 종료, 면접의 시작과 끝, 시연 면접, 메모와 물었음의 저장, 자동 추천 횟수). 그 밖에 항상 위 창은 PC 크롬 · 엣지(116 이상)에서만 되고, 실제 마이크를 쓰려면 HTTPS 여야 한다.

## 23. 개발팀 v2 화면에서 가져온 것 (2026-11-30)

개발팀은 2026-11-27의 이 목업(화면 코드 95개 파일)을 화면 저장소 `interview-frontend-v2` 에 그대로 넣고(커밋 `0c78752`), 실제 서버에 붙이며 고쳐 왔다. 2026-11-30 사용자 지시로 그 화면을 이 목업에 다시 가져왔다.

- **가져온 것**: `interview-frontend-v2` 커밋 `8544e6a`(2026-11-30)의 `src` 전체(파일 106개)와 `tailwind.config.js`. 고친 파일 58개, 새 파일 11개, 지운 파일 없음.
- **가져오지 않은 것**: `package.json` 의 `check:docs`(개발팀 문서 검사. 개발팀 `docs/` 와 `scripts/` 가 있어야 돈다), 개발팀 문서(`AGENTS.md`, `docs/`, `.opencode/skills/`). 백엔드 · Agent 저장소의 코드는 목업에 들어올 것이 없다.
- **메뉴와 화면 구성은 그대로다.** 주소 13개도 같다.
- 근거 문서: 개발팀 공통 문서 저장소 `interview-docs-v2` 의 `23-mockup-diff-2026-11-30.md`(받은 목업과 지금 화면의 차이), `19-handoff-2026-11-30.md`. API의 기준은 같은 저장소의 `03-api-contract.md` 다(이 문서의 8절과 화면별 API 표는 2026-11-27 기준의 제안이다).
- 화면별 절(4 · 15 · 18 ~ 22절)의 글은 아직 2026-11-27 기준이다. 아래와 어긋나면 이 절이 먼저다.

### 1) 새 파일

| 파일 | 무엇 |
|---|---|
| `components/ConfirmDialog.vue` | 되돌릴 수 없는 일 앞의 확인 창. 본문에 무엇이 몇 건 어떻게 되는지 적고, 단추 이름은 그 일의 이름("빼기", "전체로 올리기")이다. 없어지는 일이면 빨간 단추 |
| `components/UnsavedDialog.vue`, `lib/unsaved.js` | 저장하지 않은 변경이 있으면 나가기 전에 묻는다("계속 편집" / "버리기"). 탭 바꾸기, 다른 화면으로 가기, 창 닫기, 값을 덮는 가져오기 앞에서 |
| `components/LoadFailed.vue` | 목록을 읽지 못했을 때 "불러오지 못했습니다"와 "다시 읽기". "없습니다"로 보이지 않게 한다 |
| `components/FloatModePick.vue` | **시안**. 질문 창을 "항상 위 창"과 "일반 창" 가운데 고르는 단추. 가짜 데이터 화면에서만 보인다. 정해지면 없앤다. 단추 앞의 글자 "질문 창 시안"은 2026-12-03 사용자 지시로 뺐다(단추와 기능은 그대로) |
| `features/newgrad/RegenerateAllDialog.vue` | "질문 n명 다시 만들기" 창: 지금 바로 만들기 / 시각을 정해 만들기(한 시간 단위) |
| `features/newgrad/SeasonListPage.vue`, `SeasonCreateDialog.vue` | **새로**(2026-12-03). 신입의 채용 시즌 목록과 등록 팝업(18절 11) |
| `features/newgrad/NewRecruitmentDialog.vue` | **주석 처리해 쓰지 않음**(2026-12-03 채용 시즌으로 바뀜. 나중에 필요 없으면 지운다). 처음에는 **새로**(2026-12-03). "신규 채용" 안내 창: 지워질 지원자 수(유형별), 함께 보이지 않게 되는 것, 면접이 남은 지원자 경고, "n명 지우고 시작" |
| `features/newgrad/ScheduleCardsFolded.vue` | **시안**. 면접 일정 카드 보기 2안(명단 접기). 1안(명단 펼침)과 고른다. 주소 `?card=2` |
| ~~`features/newgrad/legacy/LegacyRoomPlan.vue` `LegacyCalendar.vue` `legacy-store.js`~~ | **2026-12-03 지움**(사용자 지시. 달력은 "달력" 보기 `ScheduleCalendar.vue` 로 다시 씀). 아래는 지난 설명: **비교용**. 신입 > 면접 일정의 "이전 · 방 배치"(`?plan=rooms`)와 "이전 · 달력"(`?plan=calendar`). 지금 올라와 있는 일정을 예전 화면의 모양으로 바꿔 보여 준다. 저장하지 않는다 |

### 2) 화면별로 달라진 것

**신입 (관리자)**

- 지원자 · 질문: "질문 n명 다시 만들기"가 창을 띄운다. 지금 바로 만들거나 시각을 정해 예약한다. 예약한 것을 보고 취소할 수 있고, 만드는 중에는 진행 표시와 "남은 것 취소"가 나온다.
- 지원자 팝업의 "질문 만들기"는 질문이 없는 면접 종류를 함께 만든다(예전에는 보고 있는 종류 하나만).
- 오늘이 면접일인데 질문이 없는 지원자는 잠그지 않고 "확인 필요"로 두어 바로 만들 수 있다. 질문이 생기면 잠긴다.
- 오른쪽 "면접 질문" 카드의 자동 생성 줄이 세 줄이 됐다: 도는 시간(21:00 ~ 06:00), 지난밤에 마지막으로 만든 때와 건수, 다음 시작과 만들 건수.
- 파일 올리기(지원자 파일 · 일정 파일): "올릴 범위"(전체 / 공채만 / 인턴만 / 장학생만)를 고른다. 유형 하나를 고르면 그 유형의 줄만 바뀐다. 이미 올린 것을 다시 올릴 때 무엇이 통째로 바뀌는지 보여 주고 확인을 받는다. "전체"로 올릴 때는 유형별 지원자 수를 확인한다. **2026-12-03부터 지원자 파일 · 일정 파일 모두 "올릴 범위"가 없다**(파일에 든 유형의 줄만 바꾼다. 18절 2 · 4). "전체로 올릴까요?" 확인 창과 `type-counts.js` 도 없앴다.
- 면접 일정: 탭 옆에 "현재 · 이전 · 방 배치 · 이전 · 달력" 단추(2026-12-03 지움). 카드 보기에 1안 · 2안.
- 조 편집: 다른 사람이 먼저 고쳤으면 알리고 다시 읽는다(409 `SCHEDULE_CHANGED`). 빼기 앞에 확인 창. 다시 읽을 때까지 단추를 잠근다.
- 일정 엑셀 내려받기 창에 "하루치 파일을 다시 올리면 다른 날 일정이 없어진다"는 경고.
- 올리지 않은 파일 · 조가 없는 지원자 경고를 목록 위에도 보인다(오른쪽 카드가 아래로 내려가는 좁은 화면에서도 첫 화면에 보이게).

**경력 (관리자)**

- 면접 일정: 지났는데 열리지 않은 면접에 "지남 · 열리지 않음". 오늘 면접이 없으면 오늘 뒤의 첫 면접일부터 보여 준다.
- 면접 평가: 안내 글을 실제 흐름에 맞췄다. 면접위원이 면접 방에서 면접을 종료해야 끝난 면접이 되고, 메일은 음성을 다시 받아 적어 정리한 리포트로 보낸다. 메일을 보내지 않은 까닭에 "메일 발송 기능이 아직 연결되지 않았습니다"(`MAIL_OFF`)가 생겼다.
- 지원자 · 질문: 모두 다시 만들기 · 다시 추출 앞에 확인 창. "면접 질문" 카드에서 자동 생성 줄을 뺐다(경력은 밤 자동 생성이 없다).

**면접위원**

- 첫 화면(신입 · 경력)을 일정 중심으로 다시 그렸다. 위에 다음 면접(신입은 날짜와 조, 경력은 시각과 지원자)과 입장 단추, 아래 왼쪽에 그 조의 지원자 또는 오늘 일정(시간 줄), 오른쪽에 내 면접일 또는 다가오는 면접 · 지난 면접.
- 경력 첫 화면: 날짜가 지났는데 시작하지 않은 면접은 "다음 면접"에서 빼고 "지난 면접"에 "시작하지 않음"으로 보인다. 다음 면접이 오늘이 아니면 날짜를 크게 보인다.
- 신입 조 면접: 지원자를 이름 탭으로 고르고, 고른 지원자의 이름을 크게 보인다. "남은 것만" 단추를 뺐다. "물었음" 표시가 새로 고쳐도 남는다(브라우저 창에만). 질문을 다시 만들면 처음 질문의 "물었음"을 지운다. "처음 질문으로" 앞에 확인 창.
- 신입 조 면접의 질문 창: 탭 순서가 사전 리포트 → 질문이고, "다음"이 사전 리포트 → 질문 → 다음 지원자로 한 걸음씩 간다.
- 신입 조 면접: 면접일이 지난 조에서도 "질문 창 띄우기"(2026-12-03 전 이름 "면접 진행")가 눌린다(**임시**. `PAST_OPEN` 을 `false` 로 바꾸면 막힌다).
- 경력 면접 방: 면접 시작을 두 번 눌러도 한 번만 된다. 저장 중에 더 친 메모를 이어서 저장하고, 나갈 때 메모를 저장한다. 마이크를 맡은 사람이 나가려 하면 확인을 받는다. 질문 창에 마이크 상태를 보인다(꺼지면 "마이크 꺼짐").
- 신입 조 면접 · 경력 면접 방: 질문 창 시안 단추("항상 위 창" / "일반 창"). 2026-12-03부터 앞의 글자 "질문 창 시안"은 없다.

**에이전트 관리**

- 저장하지 않은 변경이 있으면 나가기 전에 묻는다(세 탭과 질문 유형 팝업).
- "면접 AI가 N" 안내 줄을 뺐다.
- 질문 유형 수가 최대 질문 수보다 적거나 0일 때의 경고와 설명을 실제 동작에 맞췄다.

**시스템 관리**

- AI 모델 탭이 **보기 전용**이 됐다. 역할 넷(`llm.fast` 면접 중의 빠른 작업, `llm.quality` 면접 전 · 후의 작업, `stt.live` 면접 중 받아 적기, `stt.post` 면접 뒤 다시 받아 적기)마다 쓰는 모델과 상태를 보여 준다. 모델 바꾸기와 바꾼 기록은 없어졌다.
- 시스템 상태에 "저녁 자동 생성" 칸: 도는 시간, 아직 만들지 않은 질문 수, 지난밤 만든 것과 실패, 예약. 가짜 모델이 붙어 있으면 안내한다. 대기 수는 주황색이다.

**로그인**

- 글은 그대로다. 들어올 때의 움직임, 단추의 화살표, 안내 글의 아이콘, 세 줄 사이의 선을 뺐다.

**실제 서버에 붙이며 고친 것**(화면 모양은 같다)

- 통신 오류로 토큰 갱신에 실패해도 로그아웃하지 않는다. 로그인 요청의 401을 "로그인 시간이 지났습니다"로 보이지 않는다.
- 검색 목록과 지원자 팝업, 조 면접에서 늦게 온 앞 요청의 답을 버린다.
- 꼬리 질문을 올리지 못하면 다시 누를 수 있게 되돌린다. 부서가 빈 사용자가 있어도 검색이 깨지지 않는다. 주소의 `?tab=` 은 정해 둔 이름만 받는다.
- 사전 리포트의 "제외한 항목"이 비어 있으면 줄을 숨긴다.

### 3) 모양의 규칙 (모든 화면)

개발팀 화면 저장소의 `docs/ui-guide.md` 가 기준이다. 색 · 글꼴은 그대로다. 목업을 고칠 때 아래를 지킨다.

- 기준 화면은 **1366×768**(가장 작은 사내 노트북)이다. 가로 스크롤이 없고 핵심 단추가 첫 화면에 보여야 한다. 1440×900, 1920×1080에서도 본다.
- 글자는 본문 0.93rem 이상, 보조 글도 **0.76rem 아래로 내리지 않는다**.
- 모서리는 작게: 카드 8px(`rounded-lg`), 단추 · 입력 6px(`rounded-md`), 배지 4px(`rounded`). 알약 모양 단추를 쓰지 않는다. 동그라미는 점과 사람 표시에만.
- 그림자는 떠 있는 것(팝업, 알림)에만 쓴다. 카드는 선만 있다.
- 강조 · 경고 · AI가 만든 글은 색 면 대신 **왼쪽 세로선**(`border-l-2 border-warn pl-3.5`)으로 적는다.
- 숫자 줄은 칸마다 카드로 만들지 않고 세로선으로 나눈 한 줄. 구역은 카드보다 가는 선과 여백으로 나눈다.
- 움직임: 단추를 누르면 살짝 줄어든다(`.btn:active`). 팝업은 조금 작은 크기에서 커지며 나오고(`animate-pop`), 알림은 아래에서 올라온다(`animate-toast`). 목록 줄의 올림 색은 전환 없이 바로 바뀐다. 운영체제의 "움직임 줄이기"를 켠 사용자에게는 자리 · 크기가 바뀌는 움직임을 멈춘다.
- 올림(hover) 모양은 마우스가 있는 기기에서만 낸다(`tailwind.config.js` 의 `hoverOnlyWhenSupported`).
- 제목이 두 줄이 될 때 마지막 줄에 한두 글자만 남지 않게 한다(`text-wrap: balance`).
- 읽지 못한 것을 "없습니다"로 보이지 않는다(`LoadFailed`). 되돌릴 수 없는 일은 먼저 묻는다(`ConfirmDialog`. `window.confirm` 은 쓰지 않는다). 저장하지 않은 변경을 지킨다(`UnsavedDialog`). 손볼 것(경고)은 오른쪽 카드에만 두지 않고 목록 위에도 적는다.
- 신입 면접 일정의 현황판은 위 글자 크기 규칙에 따라 칸이 넓어졌고, 날짜가 많으면 표 안에서 가로로 넘긴다(12절).
- 숫자 줄 부품 `components/StatStrip.vue` 는 가져오는 곳이 없어졌다(화면이 직접 그린다. 12절).

### 4) 비교용 · 시안 · 임시로 들어온 것

정해지면 없애거나 하나로 줄일 것들이다(12절).

| 무엇 | 어디 | 지금 |
|---|---|---|
| ~~"이전 · 방 배치", "이전 · 달력"~~ | 신입 > 면접 일정의 탭 옆 단추 | **2026-12-03 지움**. 비교용. 저장하지 않는다. 조 하나를 임원 방과 직무 방으로 나누고 호실 · 면접 시각을 임의로 붙여 보여 준다 |
| 카드 보기 1안 · 2안 | 신입 > 면접 일정 > 카드 | 시안 비교 |
| 질문 창 시안("항상 위 창" / "일반 창") | 신입 조 면접, 경력 면접 방 | 가짜 데이터 화면에서만 보인다. 2026-12-03부터 단추 앞의 글자 "질문 창 시안"은 없다. 항상 위 창은 세로가 화면의 80%쯤으로 막히고, 일반 창은 세로를 꽉 채우지만 다른 화면에 가려진다 |
| 면접일이 지난 조의 "질문 창 띄우기"(전 이름 "면접 진행") | 신입 조 면접 | 임시로 눌린다(`PAST_OPEN = true`) |

### 5) 데이터와 API에서 달라진 것

API 함수는 87개가 됐다(85개에서 셋이 생기고 하나가 없어졌다). 정확한 모양은 개발팀 API 문서(`interview-docs-v2/03-api-contract.md`)가 기준이다.

| 방식 | 경로 | 달라진 것 |
|---|---|---|
| POST | `/new-grad/applicant-files`, `/new-grad/schedule-files` | 보내는 값에 `applicantType`(선택. `OPEN` · `INTERN` · `SCHOLARSHIP`). 주면 그 유형의 줄만 바뀐다. 답에 `applicantType` 과 남긴 다른 유형의 줄 수가 붙는다. 파일의 유형 칸이 알 수 없는 값이면 400 `APPLICANT_TYPE_INVALID`, 고른 유형과 다른 유형의 줄이 있으면 400 `APPLICANT_TYPE_MISMATCH`(어느 행인지 알려 준다). **2026-12-03부터 `/new-grad/applicant-files` 는 `applicantType` 을 받지 않는다**(18절 2. `APPLICANT_TYPE_MISMATCH` 도 없앴다). `/new-grad/schedule-files` 는 그대로다 |
| POST | `/new-grad/questions/regenerate-check` | 보내는 값 `{ startAt }`(선택. "HH:mm"). 주면 그 시각에 시작하도록 예약한다. 답에 `startAt` |
| GET, DELETE | `/new-grad/questions/regenerate-plan` | **새로**. 예약한 "모두 다시 만들기" `{ startAt, requestedAt, requestedBy }`(없으면 모두 null) 보기와 취소 |
| PUT | `/new-grad/schedule/groups/:groupCode` | 보내는 값에 `version`(일정을 읽을 때 받은 값). 그 사이 다른 사람이 고쳤으면 409 `SCHEDULE_CHANGED`. (2026-12-05부터 우리 목업은 `version` 대신 조마다의 `updatedAt` · `sourceUpdatedAt`. 18절 6) |
| GET | `/admin/models` | 응답이 `{ checkedAt, agentStatus, items[{ role, kind, model, impl, fake, status }] }` 로 바뀌었다(보기 전용) |
| PUT | `/admin/models/tasks/:taskKey` | **없어짐**. 오류 `MODEL_NOT_AVAILABLE` · `MODEL_TASK_NOT_FOUND` · `MODEL_DOWN` 도 없어졌다 |
| GET | `/admin/night-batch` | **새로**. 저녁 자동 생성의 상태 `{ enabled, start, end, parallel, inWindow, pending, active, pausedAfterFailure, window{ from, to, succeeded, failed, running } }`. 관리자만 |

- 값 표(`lib/labels.js`): `MODEL_TASK_GROUP` 이 없어지고 `MODEL_ROLE`(역할 넷)이 생겼다. `REPORT_SKIP` 에 `MAIL_OFF`(메일 발송 기능이 아직 연결되지 않았습니다)가 생겼다.
- 견본(`mocks/data.js`): 역할별 모델 견본 `aiModelRoles`. `mocks/newgrad.js` 의 `sampleRows(table, applicantType)` 는 유형 하나만 담은 파일을 흉내 낸다.
- 목업과 실제의 차이: 밤 자동 생성의 숫자(아직 만들지 않은 질문, 지난밤 결과)와 예약한 다시 만들기는 가짜 서버의 견본이다. 실제 서버에는 밤에 스스로 만드는 작업이 들어가 있다(개발팀 `19-handoff-2026-11-30.md`).

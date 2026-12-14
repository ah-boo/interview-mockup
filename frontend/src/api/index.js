// API 명세의 엔드포인트를 기능별로 묶은 함수들. 경로 문자열은 이 파일에만 둔다.
// 엔드포인트를 더할 때: 여기 → src/mocks/server.js(같은 경로) → 화면 순서로 고친다.
// 목업에는 가져온 화면이 쓰는 것만 둔다. 개발팀 interview-frontend 의 api/index.js 와 이름 · 경로를 맞춘다.
import { http } from './http.js'

// 모의 데이터로 돌고 있는가(화면이 http.js 를 직접 가져오지 않게 여기서 내보낸다)
export { isMock } from './http.js'

export const authApi = {
  devLogin: (employeeNo) => http.post('/auth/dev-login', { employeeNo }),
  logout: () => http.post('/auth/logout'),
  me: () => http.get('/me'),
}

// 채용 시즌 = API 명세의 채용(Recruitment). 지금 쓰는 화면은 없다(채용 시즌 목록을 지웠다). 개발팀 원본과 맞추려고 둔다.
export const recruitmentApi = {
  list: (track) => http.get('/recruitments', { track }),
}

export const interviewApi = {
  list: (params) => http.get('/interviews', params),
  // 경력 면접 방의 질문(API 명세의 Question). 준비된 질문 · 예상 꼬리 질문 · 채택한 꼬리 질문이 한 목록이다
  questions: (id) => http.get(`/interviews/${id}/questions`),
  // 질문을 직접 더하는 addQuestion(POST /interviews/:id/questions)은 2026-12-04 DB 대조 점검 C-6으로 뺐다. 꼬리 질문은 roomApi.useFollowUp 으로만 올린다
  patchQuestion: (questionId, body) => http.patch(`/questions/${encodeURIComponent(questionId)}`, body), // { interviewId(면접 키), asked }
  // 면접 방의 내 메모(명세에 없는 제안. 개발팀 원본은 내 평가(my-evaluation)에 함께 저장했다)
  myMemo: (id) => http.get(`/interviews/${id}/my-memo`), // { memo, savedAt }
  saveMyMemo: (id, memo) => http.put(`/interviews/${id}/my-memo`, { memo }),
}

// 면접 방(API 명세 2.7 · 3장). 경로와 이름은 개발팀 원본과 같다
export const roomApi = {
  open: (interviewId) => http.post(`/interviews/${interviewId}/room`), // { id, interviewId, status(CREATED · LIVE · ENDED), startedAt, endedAt, endedBy }
  get: (id) => http.get(`/rooms/${id}`),
  start: (id) => http.post(`/rooms/${id}/start`), // 면접일이 아니면 409 INTERVIEW_NOT_TODAY
  end: (id) => http.post(`/rooms/${id}/end`),
  ticket: (id, audio) => http.post(`/rooms/${id}/ticket`, { audio }), // 면접 AI를 쓰지 않는 면접이면 409 LIVE_DISABLED
  utterances: (id, afterSeq) => http.get(`/rooms/${id}/utterances`, { afterSeq }),
  followUps: (id) => http.get(`/rooms/${id}/follow-ups`),
  // 꼬리 질문 채택. method: CLICK(눌러서 · 숫자 키) | SPOKEN(말로 물어 저절로). 2026-12-04 DB 대조 점검 C-4(DB 의 채택 방식 칸은 꼭 채운다)
  useFollowUp: (followUpId, method = 'CLICK') => http.post(`/follow-ups/${followUpId}/use`, { method }),
}

// 에이전트(구분 · 유형 · 면접 종류마다 하나). API 명세에 아직 없는 제안이다(docs/dev-reference-v2.md 15절).
export const agentApi = {
  // 에이전트 = 면접 종류 하나(구분 · 유형 · 면접 종류). 유형 하나에 면접 종류 여러 개(1대N. 2026-11-27).
  // 줄마다 { id, track, applicantType, interviewType(면접 종류 코드), name(이름), order, liveEnabled, enabled, everUsed, questionTypes[], maxQuestions(최대 질문 수), maxFollowUps(예상 꼬리 질문 수), followUpCount(실시간 꼬리 질문을 한 번에 추천하는 수), reportItemCount(리포트 항목 수), use{ applicants, interviews, reports, any }, last(유형의 마지막 면접 종류인가) }
  list: () => http.get('/agents'),
  get: (id) => http.get(`/agents/${id}`),
  // 면접 종류 추가: { track, applicantType, name, code(경력만. 채용 시스템의 면접 종류 코드), liveEnabled?, copyFrom: { agentId, parts['QUESTION'|'FOLLOW_UP'|'REPORT'] } | null } → 추가한 면접 종류(사용 여부 N)
  create: (body) => http.post('/agents', body),
  update: (id, body) => http.patch(`/agents/${id}`, body), // { liveEnabled?, enabled?, name?, code?(경력만, 쓰인 곳이 없을 때만) }
  remove: (id) => http.del(`/agents/${id}`), // 쓰인 곳이 있으면 409 AGENT_IN_USE, 유형의 마지막이면 409 AGENT_LAST
  // 질문 준비: 공통 금지 질문과 질문 유형(우선순위 순)
  // 질문 유형: { name, description, criteria, target(RULE · ALL), rule(「지원자 정보.항목」을 넣은 대상 조건 글), unsure(SKIP · ASK), testedRule, examples, fallback, ban, enabled }
  //   target · rule · unsure · testedRule 은 명세에 없는 제안 값이다(2026-12-02 참고 목업 방식. 새 문서 8절). 예전 conditionMode · conditions 는 쓰지 않는다
  //   2026-12-14(참고 목업 v4): purpose(확인하려는 것) · rank(순위. 같은 묶음은 같은 수) · group(묶음 이름) · onlyFill(모자랄 때만)도 제안 값이다
  questionTypes: (id) => http.get(`/agents/${id}/question-types`),
  addQuestionType: (id, body) => http.post(`/agents/${id}/question-types`, body),
  saveQuestionType: (id, questionTypeId, body) => http.put(`/agents/${id}/question-types/${questionTypeId}`, body),
  removeQuestionType: (id, questionTypeId) => http.del(`/agents/${id}/question-types/${questionTypeId}`),
  // ranks(2026-12-14 참고 목업 v4의 같은 순위 묶음): { 질문 유형 id: 순위 }. 같은 묶음은 같은 수. 없으면 한 줄에 한 순위
  orderQuestionTypes: (id, ids, ranks) => http.post(`/agents/${id}/question-types/order`, { ids, ranks }),
  // 대상 조건을 실제 지원자로 테스트(제안): { rule, tokens[{ source, field, L, c }], asks, seed, extra[번호] } → { rows[{ id, name, result(HIT · MISS · UNKNOWN), reason }], total, testedRule }
  // 대상 조건에서 고를 수 있는 지원자 정보와 항목(제안. 2026-12-04 DB 대조 점검 C-8): { items[{ key, name, rows, fields[{ key, name, type, hint }] }] }
  applicantSources: (id) => http.get(`/agents/${id}/applicant-sources`),
  testQuestionRule: (id, body) => http.post(`/agents/${id}/question-types/test`, body),
  // 다른 면접 종류에서 가져오기(제안): 같은 구분의 다른 면접 종류에 있는 질문 유형 → { groups[{ agentId, label, items[{ id, name, description, target, rule }] }] }
  importableQuestionTypes: (id) => http.get(`/agents/${id}/question-types/importable`),
  importQuestionTypes: (id, items) => http.post(`/agents/${id}/question-types/import`, { items }), // items[{ agentId, id }] → questionTypes 와 같은 모양 + added
  saveQuestionBan: (id, ban) => http.put(`/agents/${id}/question-ban`, { ban }),
  // 질문 생성 설정: { maxQuestions(1~10), maxFollowUps(0~4. 질문마다 예상 꼬리 질문) }. 기본 페르소나(personaId)는 2026-12-03에 뺐다. 답은 questionTypes 와 같은 모양(setting · limits 가 들어 있다)
  saveQuestionSetting: (id, body) => http.put(`/agents/${id}/question-setting`, body),
  // 꼬리 질문 추천: 면접 중 실시간 꼬리 질문의 지침
  followUp: (id) => http.get(`/agents/${id}/follow-up`),
  followUpDefault: (id) => http.get(`/agents/${id}/follow-up/default`),
  saveFollowUp: (id, body) => http.put(`/agents/${id}/follow-up`, body),
  testFollowUp: (id, body) => http.post(`/agents/${id}/follow-up/test`, body), // { answer, setting }
  // 리포트 작성: 리포트 항목과 작성 기준
  report: (id) => http.get(`/agents/${id}/report`),
  reportDefault: (id) => http.get(`/agents/${id}/report/default`),
  saveReport: (id, body) => http.put(`/agents/${id}/report`, body),
}

// 파일은 요청 한 번에 하나씩 올린다(개발팀의 엑셀 업로드와 같은 방식). 신입의 지원자 파일 · 면접 일정 파일이 쓴다
const fileForm = (fields, file) => {
  const form = new FormData()
  Object.entries(fields).forEach(([k, v]) => form.append(k, v))
  form.append('file', file)
  return form
}
// 경력: 지원자 정보와 면접 정보를 채용 시스템에서 API로 가져온다(모두 명세에 없는 제안)
export const experiencedApi = {
  applicantSync: () => http.get('/experienced/applicant-sync'), // { items[{ table, name, rows }], lastSync, applicantCount, untypedCount, hiddenCount }
  // 지금 가져온다. 끝나면 위와 같은 모양. 새 지원자만 받는다(2026-12-05): lastSync { added(새로 받음), skipped(이미 있어 건너뜀), untyped(유형 없음), interviews, results[{ applicantId, name, result(NEW | EXISTS), applicantType }] }
  runApplicantSync: () => http.post('/experienced/applicant-sync'),
  // { q, applicantType, needsCheck('Y' 면 질문이나 첨부파일에 확인이 필요한 지원자만), page, size } → 줄마다 questions[] · questionState · attachments{ total, ok, low, failed, running, check, state }, 응답에 questionSummary · attachmentSummary · checkCount
  applicants: (params) => http.get('/experienced/applicants', params),
  applicant: (applicantId) => http.get(`/experienced/applicants/${applicantId}`), // 지원자 팝업: { applicant, brief, interviews[면접 종류마다 생성 결과와 질문], questionState, attachments[첨부파일마다 추출 결과와 뽑힌 글], attachmentState }
  // 그 지원자의 질문을 다시 만든다. interviewType 을 주면 그 면접 종류(정상이어도), 안 주면 확인이 필요한 면접 종류 모두. 답은 applicant 와 같은 모양
  // questionIds 를 주면 고른 질문 · 예상 꼬리 질문만 다시 만든다(사전 리포트는 그대로. 2026-12-03 사용자 지시)
  // (2026-12-09 사용자 결정) interviewType 을 준 다시 만들기는 질문만 만든다(사전 리포트는 그대로). 주지 않은 다시 만들기 · 한꺼번에 다시 만들기는 전처럼 사전 리포트도 함께 만든다
  regenerateBrief: (applicantId) => http.post(`/experienced/applicants/${applicantId}/pre-interview-report/regenerate`), // 사전 리포트만 다시 만든다(질문은 그대로). 답은 applicant 와 같은 모양
  regenerateQuestions: (applicantId, interviewType, questionIds) => http.post(`/experienced/applicants/${applicantId}/questions/regenerate`, interviewType ? { interviewType, ...(questionIds?.length ? { questionIds } : {}) } : {}),
  regenerateCheckQuestions: () => http.post('/experienced/questions/regenerate-check'), // 확인이 필요한 지원자 모두 → { applicants, sets }
  // 첨부파일의 글자를 다시 추출한다. seq 를 주면 그 파일(정상이어도), 안 주면 그 지원자의 확인이 필요한 파일 모두. 답은 applicant 와 같은 모양
  reextractAttachments: (applicantId, seq) => http.post(`/experienced/applicants/${applicantId}/attachments/re-extract`, seq ? { seq } : {}),
  reextractCheckAttachments: () => http.post('/experienced/attachments/re-extract-check'), // 확인이 필요한 첨부파일 모두 → { applicants, files }
  schedule: (params) => http.get('/experienced/schedule', params), // { q, date } → 가져온 면접 일정(보기만)
  reports: (params) => http.get('/experienced/reports', params), // { q, state, page, size } → 끝난 면접마다 AI 리포트 · 메일 작업의 상태
  report: (interviewId) => http.get(`/experienced/reports/${interviewId}`), // 리포트 내용과 면접위원별 메일 발송
}

// 신입: 지원자 파일 8개(테이블마다 하나)와 면접 일정 파일 2개(지원자 · 면접위원). API 명세에 아직 없는 제안이다(docs/dev-reference-v2.md 18절).
// 신입 채용 시즌(2026-12-03 사용자 결정): 신입의 지원자 · 면접 일정 · 질문은 모두 채용 시즌 아래에 있다. 주소는 /new-grad/seasons/{시즌 번호}/…
// 시즌 화면(features/newgrad/NewGradPage.vue)이 주소의 시즌 번호를 setNewGradSeason 으로 알려 주면, 아래 newGradApi 는 그 시즌의 주소로 부른다
let ngSeason = null
export const setNewGradSeason = (id) => (ngSeason = id)
const ng = (path) => `/new-grad/seasons/${ngSeason}${path}`
export const seasonApi = {
  list: () => http.get('/new-grad/seasons'), // { items[{ id, name, year, half, halfName, applicantType(시즌의 유형 하나: OPEN · INTERN · SCHOLARSHIP), status(READY 준비 중 · OPEN 진행 중 · CLOSED 마감), applicants, groups, interviewers, firstDate, lastDate, upcomingApplicants, closedAt, autoClosed, listUntil, createdAt, createdBy, updatedAt, updatedBy }] }(최근에 만든 것부터)
  create: (body) => http.post('/new-grad/seasons', body), // { name(60자까지), year, half(H1 · H2), applicantType(신입 유형 하나. 2026-12-14) } → 시즌 하나. 유형이 없거나 신입 유형이 아니면 400 SEASON_TYPE_INVALID.(준비 중. 지원자 파일을 처음 올리면 진행 중). 이름이 겹치면 409 SEASON_NAME_TAKEN
  get: (id) => http.get(`/new-grad/seasons/${id}`), // 시즌 하나(목록의 한 줄과 같은 모양). 지웠으면 404 SEASON_NOT_FOUND
  close: (id) => http.post(`/new-grad/seasons/${id}/close`), // 마감: 그 시즌은 보기만 된다(올리기 · 고치기 · 다시 만들기는 409 SEASON_CLOSED). 면접위원 화면에서 빠진다. 되돌리지 않는다(다시 열기는 2026-12-05에 없앴다)
  remove: (id) => http.del(`/new-grad/seasons/${id}`), // 지우기(삭제 표시. 그 아래 지원자 · 일정 · 질문도 함께) → { id }
}
export const newGradApi = {
  applicantFiles: () => http.get(ng('/applicant-files')),
  // 올릴 범위는 보내지 않는다(2026-12-03 사용자 결정). 2026-12-14부터 지원자의 유형은 시즌의 유형이다(파일의 유형 값은 보지 않는다). 다시 올리면 그 정보 전체가 바뀐다(면접일이 지난 지원자의 줄은 그대로, 답의 kept)
  uploadApplicantFile: (table, file) => http.upload(ng('/applicant-files'), fileForm({ table }, file)),
  applicants: (params) => http.get(ng('/applicants'), params), // { q, applicantType, applyDivision(지원부문. 같은 값만), questionState(CHECK 면 확인이 필요한 지원자만), interviewType(2026-12-14: 주면 "확인 필요만"과 questionSummary 가 그 면접 종류만), page, size } → 줄마다 questions[] · questionState · briefState(READY · RUNNING · NONE) · scheduleState(ALL · PARTIAL · NONE) · schedules[{ interviewType, name, date }](2026-12-14 지원자 상태 세 칸. 제안 값), 응답에 questionSummary · applyDivisions[지원부문 셀렉트 박스에 넣을 값. 지원자 전체에서 모은 것] · interviewKinds[{ interviewType, name, check, running }](질문 탭의 면접 종류 탭. 2026-12-14)
  applicant: (applicantNo) => http.get(ng(`/applicants/${applicantNo}`)), // 지원자 팝업: { applicant, brief, interviews[면접 종류마다 생성 결과와 질문], questionState }
  // 그 지원자의 질문을 다시 만든다. interviewType 을 주면 그 면접 종류(정상이어도), 안 주면 확인이 필요한 면접 종류 모두. 답은 applicant 와 같은 모양
  // questionIds 를 주면 고른 질문 · 예상 꼬리 질문만 다시 만든다(사전 리포트는 그대로. 2026-12-03 사용자 지시)
  // (2026-12-09 사용자 결정) interviewType 을 준 다시 만들기는 질문만 만든다(사전 리포트는 그대로). 주지 않은 다시 만들기 · 한꺼번에 다시 만들기는 전처럼 사전 리포트도 함께 만든다
  regenerateBrief: (applicantNo) => http.post(ng(`/applicants/${applicantNo}/pre-interview-report/regenerate`)), // 사전 리포트만 다시 만든다(질문은 그대로). 답은 applicant 와 같은 모양
  regenerateQuestions: (applicantNo, interviewType, questionIds) => http.post(ng(`/applicants/${applicantNo}/questions/regenerate`), interviewType ? { interviewType, ...(questionIds?.length ? { questionIds } : {}) } : {}),
  // interviewType(2026-12-14. 질문 탭의 면접 종류 탭)을 주면 그 면접 종류가 확인 필요인 것만
  regenerateCheckQuestions: (startAt, interviewType) => http.post(ng('/questions/regenerate-check'), startAt || interviewType ? { ...(startAt ? { startAt } : {}), ...(interviewType ? { interviewType } : {}) } : undefined), // 확인이 필요한 지원자 모두 → { applicants, sets, startAt }. startAt("HH:mm")을 주면 그 시각으로 예약한다
  regeneratePlan: () => http.get(ng('/questions/regenerate-plan')), // 예약한 "모두 다시 만들기" → { startAt, requestedAt, requestedBy, interviewType(면접 종류 하나만 예약했으면. 2026-12-14) }(없으면 모두 null)
  cancelRegeneratePlan: () => http.del(ng('/questions/regenerate-plan')),
  // 면접 질문 엑셀 내려받기(정상으로 만들어진 질문만, 한 줄에 질문 하나). { date(없으면 전체), interviewTypes('PERSONALITY,JOB'), followUps('Y'|'N'), countOnly('Y' 면 줄 없이 수만) }
  // → { date, days[{ date, applicants }], applicants, questions, excluded{ check, running, other }, fileName, sheetName, columns, rows, widths }. 목업은 줄을 받아 화면에서 엑셀 파일로 만든다(실제로는 서버가 파일을 준다)
  questionExport: (params) => http.get(ng('/questions/export'), params),
  // [주석 처리 2026-12-03 사용자 지시: 채용 시즌으로 바꿈. 나중에 필요하면 지운다] 신규 채용(2026-12-03): 지금 있는 신입 지원자를 모두 지우고 새 채용의 지원자를 받는다. 실제로 지우지 않고 삭제 유무(Y) · 삭제일(YYYYMMDD)을 적는다. 목록에는 삭제 유무가 N인 지원자만 나온다
  // newRecruitmentInfo: () => http.get(ng('/new-recruitment')), // 안내 창에 보일 것 → { applicants, byType[{ applicantType, count }], scheduled(조에 들어 있는 지원자 수), upcoming(면접일이 오늘이거나 뒤인 지원자 수), lastInterviewDate, groups(함께 지워질 조의 수), interviewers(조에 든 면접위원 수) }
  // startNewRecruitment: () => http.post(ng('/new-recruitment')), // → { deleted, deletedDate('YYYYMMDD'), groups(지운 조의 수) }. 면접 일정(조 · 조의 지원자 · 조의 면접위원)도 모두 지운다(일정도 실제로 지우지 않고 삭제 유무 · 삭제일을 적는다). 지울 지원자가 없으면 409 NO_APPLICANTS
  // 일정 파일은 칸 넷이다: 면접 종류(인성 PERSONALITY · 직무 JOB) × 파일(지원자 일정 APPLICANT · 면접위원 INTERVIEWER)(2026-12-03 사용자 결정)
  scheduleFiles: () => http.get(ng('/schedule-files')), // { items[{ interviewType, interviewTypeName, kind, name, upload }] }(4개)
  // 면접 종류는 파일을 넣은 칸이 정한다(파일 안의 열이 아니다). 올릴 범위는 보내지 않는다. 다시 올리면 그 칸의 일정 전체가 바뀐다(면접일이 지난 조는 그대로. 2026-12-14부터 유형마다 바꾸기는 없다)
  uploadScheduleFile: (interviewType, kind, file) => http.upload(ng('/schedule-files'), fileForm({ interviewType, kind }, file)),
  // 면접 종류 하나의 조. { interviewType, kinds[{ interviewType, name, groups }], grantedInterviewers(두 면접 종류를 합친 권한 받은 사람), items[조: interviewType, groupCode, date, locked, applicants, interviewers], unassigned[그 면접 종류에서 조가 없는 지원자], summary }
  schedule: (interviewType) => http.get(ng('/schedule'), { interviewType }), // interviewType: PERSONALITY · JOB · ALL(두 면접 종류를 함께. 2026-12-03). unassigned[].missingKinds = 그 지원자가 조가 없는 면접 종류
  // 면접 일정을 화면에서 고치기(면접일이 지난 조는 409 SCHEDULE_LOCKED). 조는 면접 종류 + 평가위원조로 가린다
  scheduleMembers: (q, interviewType, groupCode) => http.get(ng('/schedule/members'), { q, interviewType, groupCode }), // 넣을 면접위원 찾기 → { items[{ employeeNo, name, department, knoxId }] }. 한 면접위원이 여러 조에 들어가도 된다(2026-12-03 현업 요청)
  scheduleApplicants: (q, interviewType, groupCode) => http.get(ng('/schedule/applicants'), { q, interviewType, groupCode }), // 넣을 지원자 찾기 → { items[{ applicantNo, name, jobCategory, …, groupCode(그 면접 종류에서 지금 조 | null), order, locked }] }
  saveScheduleGroup: (interviewType, groupCode, body) => http.put(ng(`/schedule/groups/${interviewType}/${encodeURIComponent(groupCode)}`), body), // { updatedAt(그 조의 수정일), sourceUpdatedAt({ 조: 수정일 }. 지원자를 데려오는 조), interviewers[{ employeeNo }], applicants[접수번호] } → 고친 조. 그 사이에 다른 사람이 고쳤으면 409 SCHEDULE_CHANGED
  // 엑셀 내려받기: 그 면접 종류의 두 파일, 올리는 양식과 같은 열. date 가 없으면 전체. 목업은 줄({ files[{ kind, fileName, columns, rows }] })을 받아 화면에서 엑셀 파일로 만든다(실제로는 서버가 파일을 준다)
  // interviewType 이 ALL 이면 네 파일. files[]마다 interviewType 이 있다
  scheduleExport: (interviewType, date) => http.get(ng('/schedule/export'), date ? { interviewType, date } : { interviewType }),
}

// 페르소나(API 명세 2.12). 고치기 · 더하기 · 지우기는 ADMIN 전용
export const personaApi = {
  list: () => http.get('/personas'),
  // 2026-12-02 참고 목업의 칸으로 바꿈: { name, description, interviewStyle, questionLength(SHORT · MEDIUM · LONG), followUpGuide, guard, enabled }
  // interviewStyle · questionLength · followUpGuide 는 명세에 없는 제안 값이다(새 문서 8절). 색(tone)은 서버가 붙인다. 명세의 questionType · followUpType · fit 은 쓰지 않는다
  badgeColors: () => http.get('/admin/personas/badge-colors'), // { items[{ code, name }](코드 관리 "배지 색"에서 사용 중인 것, 순서대로), next(새로 만들 때 미리 골라 둘 색) }. 2026-12-04
  create: (body) => http.post('/admin/personas', body), // tone(배지 색 코드)은 필수. 없는 코드 · 사용을 끈 코드면 400 BADGE_COLOR_INVALID
  update: (id, body) => http.patch(`/admin/personas/${id}`, body), // { enabled?, name?, description?, … } name 을 보내면 글 칸 전체를 함께 고친다
  remove: (id) => http.del(`/admin/personas/${id}`), // 면접위원이 이 페르소나로 만든 질문이 있으면 409 PERSONA_IN_USE(2026-12-04 DB 대조 점검 C-5). 끄기는 언제나 된다(이미 만든 질문은 그대로)
}

// 시스템 관리 > 사용자와 권한(명세에 없는 제안). ADMIN 전용
export const adminApi = {
  users: () => http.get('/admin/users'),
  lookupUser: (employeeNo) => http.get('/admin/users/lookup', { employeeNo }), // 인사 정보에서 사번으로 찾기
  addUser: (body) => http.post('/admin/users', body), // { employeeNo, role } 또는 { departmentCode, role }(부서에 관리자 권한 주기. 2026-12-04)
  // 역할 바꾸기 = 관리자 권한 주기 · 빼기(면접위원 권한은 일정으로만 생긴다). 답에 listed(바꾼 뒤에도 목록에 나오는가)
  setRole: (id, role) => http.patch(`/admin/users/${id}`, { role }),
  departments: (q) => http.get('/admin/departments', { q }), // 관리자 추가 > 부서 찾기 { items[{ code, name, memberCount, admin }] }
  removeDepartment: (code) => http.del(`/admin/departments/${code}`), // 관리자 부서 빼기(부서 줄을 지운다)
}

// 시스템 관리 > 코드 관리(명세에 없는 제안). ADMIN 전용. 그룹은 번호가 아니라 그룹 코드로 가리킨다(2026-12-03 사용자 결정).
// 관리자가 코드 그룹을 더하고, 어느 그룹에나 코드를 더한다(2026-12-03 사용자 결정. "추가 가능 · 고정" 구분은 없앴다).
// 고치는 함수의 답은 모두 고친(더한) 코드 그룹 하나다:
//   { groupCode, name, description, sortOrder, codes[{ code, name, description, extras[추가 내용 1 · 2 · 3], tone, sortOrder, enabled, updatedAt, updatedBy }] }
export const codeApi = {
  groups: () => http.get('/admin/code-groups'), // { items[코드 그룹 { groupCode, name, description, programUsed(Y·N), codes[{ code, name, description, extras[3], tone(배지 색), sortOrder, enabled }] }] }
  all: () => http.get('/codes'), // 화면이 읽는 코드 전체 { items[{ groupCode, codes[{ code, name, tone, sortOrder, enabled, extras(STATUS_COLOR 만) }] }] }. 로그인한 누구나(2026-12-06)
  addGroup: (body) => http.post('/admin/code-groups', body), // { groupCode(영문 대문자 · 숫자 · 밑줄. 더한 뒤에는 못 바꾼다), name, description } → 더한 코드 그룹(codes 는 빈 목록)
  addCode: (groupCode, body) => http.post(`/admin/code-groups/${groupCode}/codes`, body), // { code(영문 대문자 · 숫자 · 밑줄. 관리자가 적고, 더한 뒤에는 못 바꾼다), name, description, extras[3], tone(배지 색: STATUS_COLOR 의 코드 또는 null) }
  updateCode: (groupCode, code, body) => http.patch(`/admin/code-groups/${groupCode}/codes/${encodeURIComponent(code)}`, body), // { name?, description?, extras?, enabled?, tone? }
  orderCodes: (groupCode, codes) => http.put(`/admin/code-groups/${groupCode}/codes/order`, { codes }), // 코드 값을 새 순서대로
}

// 시스템 관리 > AI 모델(보기 전용. API 명세 13장, 제안). ADMIN 전용
export const modelApi = {
  get: () => http.get('/admin/models'), // { checkedAt, agentStatus, items[{ role, kind, model, impl, fake, status }] }
}

// 시스템 관리 > 질문 은행. agentId 는 명세에 없는 제안 값
export const miscApi = {
  questionBank: (params) => http.get('/question-bank', params), // { q, agentId }
  bankFields: () => http.get('/question-bank/fields'), // 분야로 고를 수 있는 값 { items[{ code, name }] }(코드 그룹 QUESTION_BANK_FIELD)
  addBankQuestion: (body) => http.post('/question-bank', body), // { jobCode(분야 코드. 꼭), category(분류. 50자까지), agentId, text }
  removeBankQuestion: (id) => http.del(`/question-bank/${id}`),
}

// 면접위원 화면: 내가 들어가는 면접(명세에 없는 제안). 서버가 로그인한 사람으로 거른다
export const myApi = {
  // 조는 면접 종류 + 평가위원조로 가린다(2026-12-03). 인성 조와 직무 조가 따로 온다
  // 진행 중인 채용 시즌의 조만 온다(2026-12-03). 조 하나를 부를 때는 그 조의 시즌 번호(seasonId)를 함께 준다
  newGradGroups: () => http.get('/me/new-grad/groups'), // { items[{ seasonId, seasonName, interviewType, interviewTypeName, groupCode, date, interviewers, applicants }] }
  newGradGroup: (season, type, code) => http.get(`/me/new-grad/seasons/${season}/groups/${type}/${encodeURIComponent(code)}`), // 조 하나(조 면접 화면)
  newGradGroupApplicant: (season, type, code, applicantNo) => http.get(`/me/new-grad/seasons/${season}/groups/${type}/${encodeURIComponent(code)}/applicants/${applicantNo}`), // { applicant, brief, interviews[그 조의 면접 종류 하나: { interviewType, agent, questions }] }
  // 조 준비에서 그 지원자의 질문을 나만 다시 만든다. body: { interviewType, questionIds[], personaId }. 답은 위와 같은 모양
  // 고른 질문 · 예상 꼬리 질문("질문 id#f순번")만 고른 페르소나로 다시 만든다(personaId 가 null 이면 페르소나 없이. 2026-12-09 사용자 지시 "질문별로 페르소나를 적용").
  // 질문마다 persona({ id, name, tone } | null) · regenerated, 꼬리 질문마다 followPersonas[] · followRegenerated[] 가 온다(2026-12-09 "시안 ①"부터 질문과 함께 새로 나온 꼬리 질문에도 그 질문의 페르소나가 들어 있다). regen: { at, round, mains, follows }.
  // 고른 것이 없으면 400 QUESTION_REQUIRED, 쓸 수 없는 페르소나 400 PERSONA_NOT_AVAILABLE, 화면의 질문과 맞지 않으면 409 QUESTION_CHANGED
  regenerateNewGradQuestions: (season, type, code, applicantNo, body) => http.post(`/me/new-grad/seasons/${season}/groups/${type}/${encodeURIComponent(code)}/applicants/${applicantNo}/questions/regenerate`, body),
  resetNewGradQuestions: (season, type, code, applicantNo, interviewType) => http.post(`/me/new-grad/seasons/${season}/groups/${type}/${encodeURIComponent(code)}/applicants/${applicantNo}/questions/reset`, { interviewType }), // 처음 질문으로. 내 묶음의 질문에 한 물었음 표시도 지운다
  // 조면접의 내 물었음 표시(2026-12-05부터 서버에 둔다). → { items: { 접수번호: ["질문 id", "질문 id#꼬리 순번"] } }
  newGradAsked: (season, type, code) => http.get(`/me/new-grad/seasons/${season}/groups/${type}/${encodeURIComponent(code)}/asked`),
  // body: { interviewType, questionId, followUp(꼬리 질문 순번 | null), asked }. 꼬리 질문을 켜면 위 질문도, 위 질문을 끄면 꼬리 질문도. 답은 위와 같은 모양
  markNewGradAsked: (season, type, code, applicantNo, body) => http.put(`/me/new-grad/seasons/${season}/groups/${type}/${encodeURIComponent(code)}/applicants/${applicantNo}/asked`, body),
  experiencedInterviews: () => http.get('/me/experienced/interviews'), // { items[면접 + report(끝난 면접의 AI 리포트 작업 상태)] }
  experiencedInterview: (id) => http.get(`/me/experienced/interviews/${id}`), // 면접 하나: { …면접, agent, brief, regen, regenLocked, questions, report, transcript(대화 기록), myEvaluation(내 평가 { items[{ name, description, result }], savedAt }) }. 끝난 면접에만 report · transcript · myEvaluation 이 온다(2026-12-03. myMail 은 뺐다)
  // 면접 후의 내 평가 저장(2026-12-03): { items: [{ name(리포트 항목 이름), result }] } → 면접 하나. 끝나지 않은 면접 409 EVAL_NOT_DONE, 1,000자 넘음 400 EVAL_TOO_LONG
  saveExperiencedEvaluation: (id, items) => http.put(`/me/experienced/interviews/${id}/evaluation`, { items }), // items[{ itemId(리포트 항목 id), result }]. 2026-12-04 이름에서 id 로
  // 경력 면접 전: 그 면접의 질문을 나만 다시 만든다(신입 조 준비와 같다) → 위와 같은 모양
  // body: { questionIds[], personaId }(고른 질문 · 꼬리 질문만 고른 페르소나로. personaId 가 null 이면 페르소나 없이). 신입 조 준비와 같다(2026-12-09 질문별 페르소나)
  regenerateExperiencedQuestions: (id, body) => http.post(`/me/experienced/interviews/${id}/questions/regenerate`, body),
  resetExperiencedQuestions: (id) => http.post(`/me/experienced/interviews/${id}/questions/reset`), // 처음 질문으로. 위와 같은 모양
}

// 시스템 상태(API 명세 2.13)
export const systemApi = {
  status: () => http.get('/system/status'),
  // 저녁 자동 생성의 상태(관리자만). { enabled, start, end, parallel, inWindow, pending, active, pausedAfterFailure, window{ from, to, succeeded, failed, running } }
  nightBatch: () => http.get('/admin/night-batch'),
}

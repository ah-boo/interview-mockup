// 모의 백엔드. src/api/http.js가 VITE_API_MODE=mock일 때 여기를 부른다.
// 경로와 응답 모양은 API 명세와 같게 유지한다. 엔드포인트를 더하면 routes 배열에 한 줄을 더한다.
// 개발팀 interview-frontend 의 mocks/server.js 와 같은 구조다. 목업에는 가져온 화면이 쓰는 경로만 둔다.
// 예외: /recruitments · /interviews · /me 와 그 견본(db.recruitments · candidates · interviews)은 지금 부르는 화면이 없지만 명세에 있는 경로라 남겨 두었다.
import { ApiError } from '@/api/http.js'
import * as D from './data.js'
import { newId } from './ids.js'
// 경력 지원자를 화면에서 숨기는 날 수: 최종 면접일 + 이 날 수가 지난 다음 날 0시부터 숨긴다(2026-12-05 사용자 결정. 실제는 서버 설정 값 · 임시)
const EXP_HIDE_DAYS = 30
// 목업의 채용 시스템 뷰: 처음 불러올 때는 지원자 56명만 있고, 두 번째부터 넷(EX-2026-0057 ~ 0060)이 더 있다. "새 지원자만 받음"을 보이려는 견본이다
const EXP_FIRST_VIEW = 56
import { questionTypeSeeds } from './question-types.js'
import * as NG from './newgrad.js'
import * as EX from './experienced.js'
import { codeGroups } from './codes.js'
import { parseRule, sourceGroups } from './applicant-sources.js'
// 엑셀 내려받기의 칸에 한국어 이름을 넣는다(실제로는 서버가 파일을 만들 때 같은 표를 쓴다)
import { APPLICANT_TYPE, INTERVIEW_TYPE, labelOf } from '@/lib/labels.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const clone = (x) => JSON.parse(JSON.stringify(x))

// ---- 상태 (새로 고침하면 처음으로 돌아간다) ----
const db = {
  me: null,
  // 사용자. roleAt · roleBy: 역할을 정한 날과 정한 사람(시스템 관리 > 사용자와 권한)
  users: [
    ...D.users.map((u) => ({ ...u, roleAt: '2026-11-02T09:00:00', roleBy: '김서연' })),
  ],
  // 관리자 권한을 받은 부서(2026-12-04 DB 대조 점검 A-8). { code, name, at, by }. 그 부서에 든 사람은 모두 관리자다(하위 부서는 포함하지 않는다)
  adminDepts: [],
  personas: clone(D.personas),
  codeGroups: clone(codeGroups), // 코드 관리: 코드 그룹(마스터) → codes[코드(서브)]
  aiModels: { tasks: clone(D.aiModelTasks), history: [] },
  bank: clone(D.questionBank),
  recruitments: clone(D.recruitments),
  candidates: clone(D.candidates),
  interviews: clone(D.interviews),
  agents: clone(D.agents),
  agentPrep: new Map(), // 에이전트 id → { ban, banAt, banBy, items[질문 유형, 우선순위 순] }
  agentFollowUp: new Map(), // 에이전트 id → 꼬리 질문 지침
  agentReport: new Map(), // 에이전트 id → 리포트 작성 기준
  // 신입: 테이블 이름 → { fileName, rows[], uploadedAt, uploadedBy }. 올리기 전에는 없다
  newGradTables: {},
  // 신입 면접 일정: APPLICANT | INTERVIEWER → { fileName, rows[], uploadedAt, uploadedBy }
  // 신입 면접 일정 파일: "면접 종류:파일" → { fileName, rows, uploadedAt, uploadedBy }. 면접 종류는 인성(PERSONALITY) · 직무(JOB),
  // 파일은 지원자 일정(APPLICANT) · 면접위원(INTERVIEWER)이라 칸이 넷이다(2026-12-03 사용자 결정). 줄마다 interview_type 이 붙는다(올린 칸에서 정해진다)
  newGradSchedule: {},
  // 경력: 테이블 이름 → rows[]. 가져오기 전에는 비어 있다
  expTables: {},
  // 경력 지원자 정보를 마지막으로 가져온 기록 { at, by, applicants } | null
  expApplicantSync: null,
  expViewRound: 0, // 목업 뷰를 몇 번 읽었나(EXP_FIRST_VIEW)
  expIvKey: new Map(), // 채용 면접 시스템의 면접ID(schedule_number) → 우리 면접 키(EIV…). 처음 받을 때 만들고 다시 받아도 같은 키를 쓴다
  // 경력 면접 질문 ID(EQI…) ↔ 목업 안의 질문 열쇠("면접 키.q순번" · ".f순번" · ".a사번-순번"). 화면 · Agent 에는 EQI 만 준다(2026-12-05 DB experienced_question)
  expQid: new Map(),
  expQkey: new Map(),
  // 경력: 면접 id → 리포트 · 메일 작업의 견본(언제 시작해 몇 번 실패하는지). 가져올 때 만든다
  expJobs: new Map(),
  expMyQuestions: new Map(), // 경력 면접 전에 면접위원이 다시 만든 질문: "면접ID:사번" → { at, round, done }(신입 ngMyQuestions 와 같은 모양)
  // 신입 조 면접: "조:접수번호:면접 종류:사번" → 그 면접위원이 질문을 다시 만든 기록 { at(마지막으로 만든 때), round(만든 횟수), done }.
  // done: { "질문 id" 또는 "질문 id#f순번": { count(다시 만든 횟수), personaId(그때 고른 페르소나. 페르소나 없이면 null) } }.
  // 2026-12-09 사용자 지시("질문별로 페르소나를 적용"): 페르소나를 묶음에 하나 두던 것(personaId · fullPersonaId · fullRound)을 없애고 질문 · 꼬리 질문마다 적는다. 이유 · 메모는 2026-12-04 뺐다(DB 대조 점검 A-5)
  ngMyQuestions: new Map(),
  // 신입 조면접의 물었음 표시(2026-12-05. DB new_grad_question_asked_mark): "면접 종류:조:사번" → { 접수번호: { "질문 id": true, "질문 id#꼬리 순번": true } }. 면접위원마다 따로다
  ngAsked: new Map(),
  // 경력 면접 방: 면접 키 → { id(ERM…), interviewId, startedAt, endedAt, startedBy · endedBy(사번),  audioBy(마이크를 맡은 면접위원의 사번 = 메인 면접위원),
  //   asked(사번 → 질문 id → { asked, askedAtSeq }), revealed(사번 → 추천해서 보이게 된 예상 꼬리 질문 id), adopted(사번 → [채택한 꼬리 질문]), utterances[], followUps[{ …, usedBy[사번] }] }
  //   물었음 · 채택한 꼬리 질문은 면접위원마다 따로다(2026-11-27 사용자 결정). 받아 적은 대화와 꼬리 질문 추천은 모두가 같이 본다
  // 면접위원이 면접 방을 열 때 만든다. 방이 없는 면접은 면접 시간으로 상태를 정한다(견본)
  expRooms: new Map(),
  // 경력 면접 방의 내 메모: "면접 id:사번" → { memo, savedAt }
  expMemo: new Map(),
  // 면접위원이 면접 후에 적은 평가(2026-12-03). 면접:사번 → { results{ 리포트 항목 id: { name, order, result } }, savedAt }.
  // 2026-12-04 DB 대조 점검(B-1 · C-7): 이름이 아니라 리포트 항목 id 로 잇는다. name · order 는 처음 적은 때의 항목 이름 · 순서(항목을 지운 뒤 지난 평가를 보일 때 쓴다)
  expEval: new Map(),
  // 질문 다시 만들기 작업: "구분:지원자 번호:면접 종류" → { round(몇 번째 다시 만들기), startedAt, runMs, by }. 끝나는 때(startedAt + runMs)가 지나면 다시 만든 질문이 나온다
  questionJobs: new Map(),
  briefJobs: new Map(), // 사전 리포트만 다시 만드는 작업: "구분:지원자" → { startedAt, runMs, by }(2026-12-09)
  frozenQuestions: new Map(), // 잠긴 질문(면접일부터)을 굳힌 것: questionKey → 질문 목록
  // 경력 첨부파일 다시 추출 작업: "지원자ID:순번" → { round, startedAt, runMs, by }. 끝나는 때가 지나면 다시 추출된 것으로 본다. 지원자 정보를 다시 가져오면 비운다
  extractJobs: new Map(),
  // 신입 평가위원조의 면접일: "면접 종류:조" → { date }. 화면에서 조를 고칠 때 적어 둔다(지원자를 모두 빼도 조의 날짜가 남게)
  ngGroupMeta: new Map(),
  ngScheduleRev: 1, // 면접 일정을 바꾼 횟수(목업 안에서만 쓴다). 화면이 보내는 동시 수정 검사는 조마다의 수정일(ngGroupStamp)로 한다(2026-12-05)
  // 조마다 마지막으로 고친 때 · 사람: "면접 종류:조" → { at, by }. 조의 수정일은 이것과 그 면접 종류의 파일을 올린 때 가운데 늦은 쪽이다(DB new_grad_schedule_group.updated_at)
  ngGroupStamp: new Map(),
  ngRegenPlan: null, // 시각을 정해 예약한 "확인 필요 모두 다시 만들기" { startAt, requestedAt, requestedBy }
  // 신입 "신규 채용"(2026-12-03 사용자 지시)으로 지운 지원자의 기본사항 줄. 실제로 지우지 않고 삭제 유무(is_deleted 'Y')와 삭제일(deleted_date 'YYYYMMDD')을 적어 둔다.
  // 목록 · 면접 일정 · 질문 어디에도 나오지 않는다(삭제 유무가 N인 지원자만 보인다)
  ngDeletedApplicants: [],
  // 신규 채용으로 지운 면접 일정(2026-12-03 사용자 결정 "표시일로 남기자"). 지원자처럼 실제로 지우지 않고 조 · 조의 지원자 · 조의 면접위원 줄마다
  // 삭제 유무(is_deleted 'Y')와 삭제일(deleted_date 'YYYYMMDD')을 적어 둔다. 면접 일정 화면 · 면접위원의 조 면접 어디에도 나오지 않는다
  ngDeletedSchedule: { groups: [], applicants: [], interviewers: [] },
  // 고른 질문만 다시 만들기: "구분:번호:면접 종류" → { done{ 고른 값: 횟수 }, pending[], ids[], until, by, mains, follows, seed }
  partialRegen: new Map(),
  // 신입 채용 시즌(2026-12-03 사용자 결정. DB 표 new_grad_recruitment = 채용 마스터). 신입의 지원자 · 면접 일정 · 면접위원 매칭 · 질문은 모두 시즌 아래에 있다.
  // { id, name, year, half(H1 상반기 · H2 하반기), status(READY 준비 중 · OPEN 진행 중 · CLOSED 마감), closedAt, isDeleted, deletedAt, deletedBy, createdAt, createdBy, updatedAt, updatedBy }
  ngSeasons: [],
  // 시즌 번호 → 그 시즌의 신입 데이터(NG_SEASON_KEYS 와 NEW_GRAD 로 시작하는 작업 기록). 지금 쓰는 시즌(ngActive)의 것은 db 의 newGradTables 등에 펼쳐 둔다
  ngSeasonData: new Map(),
  ngActive: null,
}
let seq = 9000
const nextId = () => ++seq

// ---- 면접위원 권한(2026-11-27 사용자 결정) ----
// 면접위원은 신입 일정 파일(면접위원 파일)이나 경력 채용 시스템의 면접 일정에 들어오면 사용자로 저절로 추가되고 권한을 받는다.
// 만료일 = 그 사람이 맡은 면접 가운데 마지막 면접일 + 3일(신입 · 경력을 합쳐 가장 늦은 날). 만료일 하루까지 쓰고 다음 날 0시에 거둔다.
// 일정을 다시 올리거나 다시 가져오면 일정에 든 사람의 만료일을 새로 계산한다. 일정에서 빠진 사람은 앞서 받은 만료일을 그대로 둔다(임의).
// 관리자는 이 규칙을 받지 않는다(기한 없음). 목업은 읽을 때마다 계산한다. 실제로는 일정을 받을 때 저장하고, 매일 0시에 만료된 권한을 거둔다.
const GRANT_DAYS = 3
function todayYmd() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function ymdAdd(ymd, n) {
  const d = new Date(`${ymd}T00:00:00`)
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const ymdDiff = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / 86400000)
/** 지금 일정(신입 · 경력)에 든 면접위원에게 권한을 주고 만료일을 맞춘다. 사용자로 없으면 더한다 */
function syncGrants() {
  const found = new Map() // 사번 → { name, department, NEW_GRAD: 마지막 날, EXPERIENCED: 마지막 날 }
  const put = (no, name, department, track, date) => {
    if (!no || !date) return
    const g = found.get(no) || { name, department }
    if (!g[track] || g[track] < date) g[track] = date
    found.set(no, g)
  }
  // 신입은 진행 중인 채용 시즌의 일정만 본다(마감 · 삭제한 시즌의 일정은 권한을 늘리지 않는다)
  ensureSeasons()
  openSeasons().forEach((s) => withSeason(s.id, () => scheduleGroups().forEach((g) => g.interviewers.forEach((m) => put(m.employeeNo, m.name, m.department, 'NEW_GRAD', g.date)))))
  exRows('exp_interview').forEach((r) => r.interviewers.forEach((v) => put(v.employee_no, v.name, v.dept_name, 'EXPERIENCED', r.interview_date)))
  found.forEach((g, no) => {
    let u = db.users.find((x) => x.employeeNo === no)
    if (!u) {
      u = { id: nextId(), employeeNo: no, name: g.name, department: g.department, role: 'INTERVIEWER', jobCodes: [], roleAt: new Date().toISOString(), roleBy: '면접 일정' }
      db.users.push(u)
    }
    // 받은 곳(신입 일정 · 경력 일정)마다 줄이 따로다(2026-12-04 DB 대조 점검 C-11, DB 3.2). 이 일정에 든 곳의 줄만 바꾸고, 다른 곳의 줄과 기한은 건드리지 않는다.
    // 일정에서 빠진 사람의 그 곳 줄은 지우지 않고 기한까지 둔다(전에는 한 사람에 권한 하나라 신입 일정이 들어오면 경력 기한까지 다시 계산했다)
    u.grants ||= {}
    ;['NEW_GRAD', 'EXPERIENCED'].forEach((src) => {
      // 받은 곳 코드: 신입 면접 일정 NEW_GRAD_SCHEDULE · 경력 면접 일정 EXPERIENCED_SCHEDULE(코드 그룹 GRANT_SOURCE. 관리자가 준 것은 MANUAL. 2026-12-05 DB 설계)
      if (g[src]) u.grants[`${src}_SCHEDULE`] = { lastDate: g[src], expiresOn: ymdAdd(g[src], GRANT_DAYS) }
    })
  })
  // 만료된 권한은 줄을 지운다(2026-12-02 결정 "회수를 시키는 게 맞다". 실제는 매일 0시 작업). 받은 곳마다 따로 지운다. 지난 권한의 기록은 남기지 않는다
  db.users.forEach((u) => {
    if (!u.grants) return
    Object.keys(u.grants).forEach((src) => ymdDiff(todayYmd(), u.grants[src].expiresOn) < 0 && delete u.grants[src])
    if (!Object.keys(u.grants).length) delete u.grants
  })
}
/** 쓸 수 있는 면접위원 권한(역할과 상관없이). 없거나 만료됐으면 null. state: ACTIVE | SOON(만료일까지 3일 안).
 *  만료되거나 거둔 권한은 줄을 지우므로 "회수됨"(REVOKED)과 "맡은 면접 없음"(NONE)은 없다(2026-12-02 · 12-03 결정, DB 3.2 규칙 4 · 11) */
// 화면에는 받은 곳의 줄을 묶어 한 권한으로 보인다: 기한은 가장 늦은 줄의 기한, sources 는 아직 살아 있는 줄의 받은 곳
function activeGrant(u) {
  const rows = Object.entries(u.grants || {}).filter(([, r]) => ymdDiff(todayYmd(), r.expiresOn) >= 0)
  if (!rows.length) return null
  const of = (src) => rows.find(([s]) => s === src)?.[1] || null
  const expiresOn = rows.map(([, r]) => r.expiresOn).sort().pop()
  const left = ymdDiff(todayYmd(), expiresOn)
  return {
    newGradLast: of('NEW_GRAD_SCHEDULE')?.lastDate || null, experiencedLast: of('EXPERIENCED_SCHEDULE')?.lastDate || null,
    newGradExpiresOn: of('NEW_GRAD_SCHEDULE')?.expiresOn || null, experiencedExpiresOn: of('EXPERIENCED_SCHEDULE')?.expiresOn || null,
    lastDate: rows.map(([, r]) => r.lastDate).sort().pop(), expiresOn, sources: rows.map(([s]) => s), daysLeft: left, state: left <= GRANT_DAYS ? 'SOON' : 'ACTIVE',
  }
}
/** 화면에 보이는 면접위원의 권한(관리자는 null: 관리자로 보이고 기한이 없다) */
const grantView = (u) => (roleOf(u) === 'INTERVIEWER' ? activeGrant(u) : null)

// ---- 관리자 권한(2026-12-04 DB 대조 점검 A-3 · A-8, DB 3.2 규칙 7 · 8 · 11) ----
// 관리자 권한은 개인 줄(u.role === 'ADMIN') 또는 부서 줄(db.adminDepts)로 받는다. 화면에서 주는 권한은 관리자뿐이고, 면접위원 권한은 일정으로만 생긴다.
// "면접위원으로 바꾸기" = 그 사람의 개인 관리자 줄을 지운다(u.role = 'INTERVIEWER'). 그래서 u.role 은 "개인 관리자 줄이 있는가"이고, 실제 역할은 roleOf 로 본다.
const deptByName = (name) => db.adminDepts.find((d) => d.name === name)
/** 실제 역할: 개인이나 부서로 관리자 줄이 있으면 관리자(면접 일정에도 들었어도 관리자로 보인다) */
const roleOf = (u) => (u.role === 'ADMIN' || deptByName(u.department) ? 'ADMIN' : 'INTERVIEWER')
/** 관리자 권한을 받은 곳: PERSON(개인) · DEPARTMENT(부서로만) · null */
const adminVia = (u) => (u.role === 'ADMIN' ? 'PERSON' : deptByName(u.department) ? 'DEPARTMENT' : null)
/** 사용자 목록에 사람으로 나오는가: 개인 관리자 줄이나 쓸 수 있는 면접위원 권한이 있는 사람. 부서로만 받은 사람은 부서 한 줄로 보인다 */
const userListed = (u) => u.role === 'ADMIN' || !!activeGrant(u)
/** 사내 사람(사용자 + 인사 정보). 실제는 사내 유저 표 */
function people() {
  const m = new Map()
  ;[...db.users, ...D.hrDirectory].forEach((p) => m.has(p.employeeNo) || m.set(p.employeeNo, p))
  return [...m.values()]
}
const deptMembers = (name) => people().filter((p) => p.department === name).length
/** 지금 관리자인 사람 수. skip.employeeNo: 그 사람의 개인 줄을 뺀다면, skip.code: 그 부서 줄을 뺀다면. 부서로 받은 사람도 센다(LAST_ADMIN) */
function adminCount(skip = {}) {
  return people().filter((p) => {
    const u = db.users.find((x) => x.employeeNo === p.employeeNo)
    return (u?.role === 'ADMIN' && u.employeeNo !== skip.employeeNo) || db.adminDepts.some((d) => d.name === p.department && d.code !== skip.code)
  }).length
}
/** 관리자로 추가할 사람: 사용자나 인사 정보에서 찾는다. 이미 관리자이거나 목록에 있으면 409 */
function adminCandidate(employeeNo) {
  const no = String(employeeNo || '').trim().toUpperCase()
  const u = db.users.find((x) => x.employeeNo === no)
  if (u && userListed(u)) throw new ApiError(409, 'USER_EXISTS', u.role === 'ADMIN' ? '이미 관리자입니다.' : '이미 목록에 있는 면접위원입니다. 목록에서 눌러 관리자로 바꿔 주세요.')
  const p = u || D.hrDirectory.find((x) => x.employeeNo === no)
  if (!p) throw new ApiError(404, 'HR_NOT_FOUND', '인사 정보에서 찾을 수 없는 사번입니다.')
  const d = deptByName(p.department)
  if (d) throw new ApiError(409, 'ALREADY_ADMIN', `부서(${d.name})로 이미 관리자 권한이 있습니다.`)
  return p
}
const deptView = (d) => ({ kind: 'DEPARTMENT', id: `D:${d.code}`, code: d.code, name: d.name, department: d.name, role: 'ADMIN', memberCount: deptMembers(d.name), roleAt: d.at, roleBy: d.by, me: me().department === d.name })

// ---- 코드 관리 ----
function codeGroupOf(groupCode) {
  const g = db.codeGroups.find((x) => x.groupCode === groupCode)
  if (!g) throw new ApiError(404, 'CODE_GROUP_NOT_FOUND', '코드 그룹을 찾을 수 없습니다.')
  return g
}
/** 코드 이름: 비어 있거나 같은 그룹 안에서 겹치면 막는다 */
function codeName(g, raw, selfCode) {
  const name = (raw || '').trim()
  if (!name) throw new ApiError(400, 'CODE_NAME_REQUIRED', '이름을 적어 주세요.')
  if (g.codes.some((c) => c.code !== selfCode && c.name === name)) throw new ApiError(409, 'CODE_NAME_TAKEN', '같은 이름의 코드가 이 그룹에 이미 있습니다.')
  return name
}
/** 그룹 코드의 모양: 영문 대문자로 시작하고 영문 대문자 · 숫자 · 밑줄만, 30자까지(2026-12-05 DB 설계 codes.md 0절 5번. 그전 50자)(DB의 group_code 칸) */
const GROUP_CODE_RE = /^[A-Z][A-Z0-9_]{0,29}$/
/** 코드 값의 모양: 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄만, 30자까지(2026-12-05 DB 설계 codes.md 0절 5번. 그전 50자)(DB의 code 칸) */
const CODE_RE = /^[A-Z0-9][A-Z0-9_]{0,29}$/
/** 추가 내용 세 칸: 늘 세 칸으로 맞춘다(쓰지 않는 칸은 빈 글) */
const codeExtras = (raw) => [0, 1, 2].map((i) => String(raw?.[i] ?? '').trim())
/**
 * 배지 색(common_code.badge_tone): 상태 배지 색(STATUS_COLOR) 그룹의 사용 중인 코드, 또는 없음(null = 점 없이 글자만).
 * 상태 배지 색 그룹 자기 코드와 페르소나 이름 배지 색(BADGE_COLOR)의 코드에는 두지 않는다(2026-12-06 codes.md 2.29 · system-db.md 3.5).
 * 지금 값 그대로면 그 색이 꺼져 있어도 부르지 않는다(PATCH 에서 거른다)
 */
const NO_TONE_GROUPS = ['STATUS_COLOR', 'BADGE_COLOR']
function codeTone(g, raw) {
  const tone = raw ? String(raw).trim() : null
  if (!tone) return null
  if (NO_TONE_GROUPS.includes(g.groupCode)) throw new ApiError(400, 'CODE_TONE_NOT_ALLOWED', '이 그룹의 코드에는 배지 색을 두지 않습니다.')
  const ok = (db.codeGroups.find((x) => x.groupCode === 'STATUS_COLOR')?.codes || []).some((c) => c.code === tone && c.enabled)
  if (!ok) throw new ApiError(400, 'CODE_TONE_INVALID', '쓸 수 없는 배지 색입니다.')
  return tone
}

/** 관리자가 아니면 403(백엔드의 ADMIN 전용 경로와 같게) */
function adminOnly() {
  if (roleOf(me()) !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', '관리자만 할 수 있습니다.')
}

// 지금 로그인한 사람. 화면을 새로 읽으면 db.me가 사라지므로 브라우저에 남은 로그인 정보로 되찾는다.
function me() {
  if (db.me) return db.me
  let saved = null
  try {
    saved = JSON.parse(sessionStorage.getItem('iv.user') || 'null')
  } catch {
    /* 저장소를 못 쓰는 환경 */
  }
  // 로그인 전(로그인 화면의 시스템 상태 확인 등)
  if (!saved?.employeeNo) return db.users[0]
  // 사번으로 찾는다(번호는 새로 고치면 다시 매겨진다). 일정으로 들어온 면접위원은 견본 일정을 다시 채운 뒤에 찾는다
  let u = db.users.find((x) => x.employeeNo === saved.employeeNo)
  if (!u && saved.role === 'INTERVIEWER') {
    seedForInterviewer()
    syncGrants()
    u = db.users.find((x) => x.employeeNo === saved.employeeNo)
  }
  // 새로 고쳐 사라진 사용자(화면에서 추가한 관리자 등)는 다시 로그인하게 한다. 다른 사람(첫 사용자)으로 떨어뜨리지 않는다
  if (!u) throw new ApiError(401, 'UNAUTHORIZED', '로그인 정보가 없습니다. 다시 로그인해 주세요.')
  db.me = u
  return u
}
const cand = (id) => db.candidates.find((c) => c.id === Number(id))

// ---- 페르소나 · 사용자 ----
/** 관리자가 적는 페르소나의 글 항목만 골라 다듬는다(2026-12-02 참고 목업의 칸으로 바꿈. 색은 받지 않는다: 서버가 순서대로 붙인다) */
const personaFields = (b) => ({
  description: (b.description || '').trim(), interviewStyle: (b.interviewStyle || '').trim(),
  questionLength: ['SHORT', 'MEDIUM', 'LONG'].includes(b.questionLength) ? b.questionLength : 'MEDIUM',
  followUpGuide: (b.followUpGuide || '').trim(), guard: (b.guard || '').trim(),
})
/** 필수 칸(페르소나명 · 설명 · 면접 스타일)을 확인한다. 참고 목업의 저장 검사와 같다 */
function personaRequired(name, f) {
  if (!name) throw new ApiError(400, 'PERSONA_NAME_REQUIRED', '페르소나명을 적어 주세요.')
  if (!f.description) throw new ApiError(400, 'PERSONA_DESCRIPTION_REQUIRED', '설명을 적어 주세요.')
  if (!f.interviewStyle) throw new ApiError(400, 'PERSONA_STYLE_REQUIRED', '면접 스타일을 적어 주세요.')
  maxLen(name, TEXT_MAX.personaName, '페르소나명은') // 화면과 같은 길이(2026-12-04 DB 대조 점검 C-9. DB 칸은 100자 그대로)
  maxLen(f.description, TEXT_MAX.personaDescription, '설명은') // 화면과 같은 길이(DB 칸은 1000자 그대로)
}
// 이름 배지의 색(2026-12-04 사용자 지시 "배지색을 코드값으로 관리하고 선택하는 화면을 만들자". DB persona-db.md 2절 7번).
// 고를 수 있는 색 = 코드 관리의 "배지 색"(BADGE_COLOR) 그룹에서 사용 중인 코드(순서대로). 같은 색을 여러 페르소나가 써도 된다
/** 질문 은행의 분야: 코드 그룹 QUESTION_BANK_FIELD 의 쓰는 코드(2026-12-05. 전에는 직접 적었다) */
const bankFields = () => (db.codeGroups.find((g) => g.groupCode === 'QUESTION_BANK_FIELD')?.codes || []).filter((c) => c.enabled).sort((a, b) => a.sortOrder - b.sortOrder)
const badgeColors = () => (db.codeGroups.find((g) => g.groupCode === 'BADGE_COLOR')?.codes || []).filter((c) => c.enabled).sort((a, b) => a.sortOrder - b.sortOrder)
/** 새로 만들 때 미리 골라 둘 색: 고를 수 있는 색 가운데 지우지 않은 페르소나 수 번째(끝나면 처음부터). 서버가 색을 붙이지는 않는다 */
const nextPersonaTone = () => {
  const cs = badgeColors()
  return cs.length ? cs[db.personas.length % cs.length].code : null
}
/** 색은 필수다. 새로 고른 색이 없는 코드 · 사용을 끈 코드면 400. 페르소나의 지금 색 그대로면 꺼져 있어도 부르지 않는다(PATCH 에서 거른다) */
function personaTone(tone) {
  if (!badgeColors().some((c) => c.code === tone)) throw new ApiError(400, 'BADGE_COLOR_INVALID', '쓸 수 없는 배지 색입니다.')
  return tone
}
/** 사용자 목록의 한 줄. me: 지금 로그인한 본인인가 */
// role: 실제 역할(roleOf). adminVia: 관리자 권한을 받은 곳. hasGrant: 면접 일정으로 받은 면접위원 권한이 있는가(관리자 권한을 빼면 면접위원으로 남는가)
const userView = (u) => ({ kind: 'USER', id: u.id, employeeNo: u.employeeNo, name: u.name, department: u.department, role: roleOf(u), adminVia: adminVia(u), hasGrant: !!activeGrant(u), roleAt: u.roleAt, roleBy: u.roleBy, grant: grantView(u), me: u.id === me().id })
const userRef = (id, matchedBy = 'JD') => {
  const u = D.users.find((x) => x.id === id)
  return { id: u.id, name: u.name, matchedBy }
}

function interviewView(it) {
  const c = cand(it.candidateId)
  return {
    id: it.id,
    candidate: { id: c.id, name: c.name, applicantNo: c.applicantNo, jobTitle: c.jobTitle },
    track: c.track, type: it.type, seq: it.seq, mode: it.mode, status: it.status,
    scheduledAt: it.scheduledAt, durationMinutes: it.durationMinutes,
    // 면접 AI를 쓰는지는 구분이 아니라 에이전트가 정한다(예전에는 신입은 쓰지 않는다고 박아 두었다)
    liveEnabled: db.agents.some((a) => a.track === c.track && a.enabled && a.liveEnabled),
    interviewers: it.interviewerIds.map((id) => userRef(id)),
    briefingStatus: it.briefingStatus,
    reportStatus: c.track === 'NEW_GRAD' ? null : it.reportStatus,
    reportBasis: it.reportBasis,
  }
}

// ---- 신입 ----
/** 올린 파일(목업은 내용을 읽지 않는다)에서 이름만 꺼내고 엑셀인지 본다 */
function excelName(form) {
  const file = form?.get?.('file')
  const name = file?.name || ''
  if (!/\.xlsx?$/i.test(name)) throw new ApiError(400, 'NOT_EXCEL', '엑셀 파일(.xlsx)만 올릴 수 있습니다.')
  return name
}
// 올린 기록 표는 없다(2026-12-04 사용자 결정 "빼줘"). 화면에는 누가 언제 올렸는지만 낸다(실제는 그 표의 마지막 줄의 등록아이디 · 등록일).
// 파일 이름 · 줄 수 · 그대로 둔 수(kept · keptGroups)는 올린 그때의 답(uploadResult)에만 준다. 화면에서 고친 횟수는 남기지 않는다
const uploadView = (u) => (u ? { uploadedAt: u.uploadedAt, uploadedBy: u.uploadedBy } : null)
const uploadResult = (u) => ({ ...uploadView(u), fileName: u.fileName, rows: u.rows.length, kept: u.kept || 0, keptGroups: u.keptGroups || 0 })
const ngRows = (table) => db.newGradTables[table]?.rows || []
// 신입의 유형 셋. 채용 시즌마다 하나를 고르고, 그 시즌 지원자 모두의 유형이 된다(2026-12-14)
const NG_TYPES = ['OPEN', 'INTERN', 'SCHOLARSHIP']
/**
 * 기본사항의 새 줄에 시즌의 유형을 적는다(2026-12-14 사용자 결정 "1번으로 진행").
 * 올리는 파일이 어느 유형인지 확인할 수 없어(담당자 확인) 파일의 유형 값은 보지 않는다. 그 시즌에 올린 지원자는 모두 시즌의 유형이다.
 * 그래서 유형이 비었거나 알 수 없는 값이라 파일을 거절하던 것(APPLICANT_TYPE_REQUIRED · APPLICANT_TYPE_INVALID, 2026-12-03)은 없앴다.
 */
const seasonTypedRows = (rows, applicantType) => rows.map((r) => ({ ...r, applicant_type: applicantType }))
/** 견본 지원자 파일(정보 하나)의 줄. 기본사항이면 줄마다 시즌의 유형을 적는다 */
const seasonSampleRows = (table, applicantType) => (table === 'applicant' ? seasonTypedRows(NG.sampleRows(table), applicantType) : NG.sampleRows(table))
/** 기본사항에 없는 접수번호의 행 수(다른 일곱 테이블을 합쳐서) */
function orphanRows() {
  const known = new Set(ngRows('applicant').map((r) => r.applicant_no))
  return NG.APPLICANT_TABLES.filter((t) => t.key !== 'applicant').reduce((n, t) => n + ngRows(t.key).filter((r) => !known.has(r.applicant_no)).length, 0)
}
// ---- 신규 채용(2026-12-03 사용자 지시): 지금 있는 신입 지원자를 모두 지우고 새 채용의 지원자를 받는다 ----
/** 안내 창에 보일 것: 지워질 지원자 수(유형별), 조에 들어 있는 지원자 수, 면접일이 오늘이거나 뒤인 지원자 수와 그 가운데 가장 늦은 면접일, 함께 지워질 조와 면접위원 수 */
// eslint-disable-next-line no-unused-vars -- 주석 처리한 신규 채용 경로에서만 쓴다(2026-12-03)
function newRecruitmentInfo() {
  const rows = ngRows('applicant')
  const today = todayYmd()
  const dates = rows.map((r) => ngInterviewDate(r.applicant_no)).filter(Boolean)
  const upcoming = dates.filter((d) => d >= today).sort()
  const groups = scheduleGroups()
  return {
    applicants: rows.length,
    byType: NG_TYPES.map((t) => ({ applicantType: t, count: rows.filter((r) => (r.applicant_type || 'OPEN') === t).length })),
    scheduled: dates.length,
    upcoming: upcoming.length,
    lastInterviewDate: upcoming.pop() || null,
    // 함께 지워지는 면접 일정: 조의 수와 조에 든 면접위원 수(사번마다 한 번)
    groups: groups.length,
    interviewers: new Set(groups.flatMap((g) => g.interviewers.map((m) => m.employeeNo))).size,
  }
}
/**
 * 지원자를 실제로 지우지 않는다. 기본사항 줄마다 삭제 유무를 Y로, 삭제일을 오늘(YYYYMMDD)로 적고, 화면에서는 삭제 유무가 N인 지원자만 보인다.
 * 목업은 지운 줄을 db.ngDeletedApplicants 로 옮겨 그렇게 보이게 한다. 함께 하는 일:
 *  - 여덟 정보의 올린 표시를 비운다(지원자 파일 카드가 올리기 전 모습으로 돌아간다). 기본사항에 없는 접수번호의 줄도 함께 없어진다.
 *  - 그 지원자의 질문 · 사전 리포트(다시 만든 기록, 굳힌 질문, 면접위원이 다시 만든 것)를 떼어 낸다. 같은 접수번호가 다시 올라와도 앞 채용의 것이 따라오지 않는다.
 *  - 예약해 둔 "모두 다시 만들기"를 없앤다.
 *  - **면접 일정을 모두 지운다**(2026-12-03 사용자 결정 "면접 위원 조 정보도 다 삭제"): 조 · 조의 지원자 · 조의 면접위원.
 *    일정도 지원자처럼 **실제로 지우지 않고 삭제 표시로 남긴다**(같은 날 사용자 결정 "표시일로 남기자"). 줄마다 삭제 유무 Y · 삭제일을 적는다.
 *    목업은 지운 줄을 db.ngDeletedSchedule 로 옮긴다. 화면에서는 삭제 유무가 N인 일정만 보이므로 면접 일정 탭은 빈다.
 *    면접위원이 이미 받은 권한은 건드리지 않는다(만료일까지 그대로. 일정에서 빠진 사람의 만료일을 그대로 두는 규칙과 같다).
 */
// eslint-disable-next-line no-unused-vars -- 주석 처리한 신규 채용 경로에서만 쓴다(2026-12-03)
function startNewRecruitment() {
  const rows = ngRows('applicant')
  if (!rows.length) throw new ApiError(409, 'NO_APPLICANTS', '지울 지원자가 없습니다. 화면을 새로 읽어 주세요.')
  const deletedDate = todayYmd().replaceAll('-', '')
  const nos = new Set(rows.map((r) => r.applicant_no))
  db.ngDeletedApplicants.push(...rows.map((r) => ({ ...r, is_deleted: 'Y', deleted_date: deletedDate })))
  db.newGradTables = {}
  ;[db.questionJobs, db.frozenQuestions].forEach((m) => [...m.keys()].forEach((k) => k.startsWith('NEW_GRAD:') && nos.has(k.split(':')[1]) && m.delete(k)))
  db.ngRegenPlan = null
  const mark = (r) => ({ ...r, is_deleted: 'Y', deleted_date: deletedDate })
  const gone = scheduleGroups()
  const groups = gone.length
  db.ngDeletedSchedule.groups.push(...gone.map((g) => mark({ interview_type: g.interviewType, group_code: g.groupCode, interview_date: g.date })))
  db.ngDeletedSchedule.applicants.push(...schedRows(null, 'APPLICANT').map(mark))
  db.ngDeletedSchedule.interviewers.push(...schedRows(null, 'INTERVIEWER').map(mark))
  db.newGradSchedule = {}
  db.ngGroupMeta = new Map()
  db.ngGroupStamp = new Map()
  db.ngMyQuestions.clear()
  db.ngScheduleRev += 1
  return { deleted: rows.length, deletedDate, groups }
}
const countOf = (table, no) => ngRows(table).filter((r) => r.applicant_no === no).length
function applicantRow(r) {
  return {
    ...closedView('NEW_GRAD', r.applicant_no),
    applicantNo: r.applicant_no, name: r.name, applicantType: r.applicant_type, applyDivision: r.apply_division, jobGroup: r.job_group,
    jobCategory: r.job_category, majorField: r.major_field, finalEducation: r.final_education,
    counts: {
      education: countOf('applicant_education', r.applicant_no), course: countOf('applicant_course', r.applicant_no),
      certificate: countOf('applicant_certificate', r.applicant_no), award: countOf('applicant_award', r.applicant_no),
      activity: countOf('applicant_activity', r.applicant_no), career: countOf('applicant_career', r.applicant_no),
      essay: countOf('applicant_essay', r.applicant_no),
    },
  }
}
// ---- 경력 ----
// 경력 줄. exAll 은 모두, exRows 는 화면에 보이는 지원자의 줄만(최종 면접일 + 30일이 지난 지원자는 모든 화면에서 숨긴다. 2026-12-05 사용자 결정, DB experienced-db.md 2절 4번)
const exAll = (table) => db.expTables[table] || []
let expHiddenCache = { key: null, set: new Set() }
/** 숨기는 지원자: 유형이 있고(면접 일정이 에이전트에 맞춰진 지원자) 최종 면접일 + 30일 < 오늘. DB에 저장하지 않고 읽을 때 센다. 줄은 지우지 않는다 */
function expHiddenIds() {
  const apps = exAll('exp_applicant')
  const ivs = exAll('exp_interview')
  const key = [apps, ivs, todayYmd()]
  if (expHiddenCache.key && expHiddenCache.key.every((x, i) => x === key[i])) return expHiddenCache.set
  const typed = new Set(apps.filter((a) => a.applicant_type).map((a) => a.applicant_id))
  const last = new Map()
  ivs.forEach((r) => typed.has(r.applicant_id) && String(r.interview_date) > String(last.get(r.applicant_id) || '') && last.set(r.applicant_id, r.interview_date))
  const set = new Set([...last].filter(([, d]) => ymdAdd(d, EXP_HIDE_DAYS) < todayYmd()).map(([id]) => id))
  expHiddenCache = { key, set }
  return set
}
const exRows = (table) => {
  const hid = expHiddenIds()
  return hid.size ? exAll(table).filter((r) => !hid.has(r.applicant_id)) : exAll(table)
}
/**
 * 경력 유형을 학력 · 근무경력으로 정한다(2026-12-05 사용자 결정. DB experienced-db.md 2절 3번). 관리자가 고치는 코드 그룹이 아니라 서버 코드에 둔다.
 * 학위는 그 구분의 줄이 있고 졸업여부가 "졸업"이어야 인정한다(수료 · 재학 · 중퇴는 아님). 석박사통합은 박사로 본다. 근무경력은 줄이 하나라도 있으면 있음(연구경력은 아님).
 * 정할 수 없으면 null(유형 없음): 정보는 저장하고 면접 일정은 에이전트에 맞추지 않는다(NO_TYPE)
 */
function expTypeFrom(edu, works) {
  const done = (e) => e.graduation_status === '졸업'
  const phd = edu.some((e) => done(e) && (e.edu_level === '박사' || e.edu_level === '석박사통합' || e.is_integrated_phd === 'Y'))
  const master = edu.some((e) => done(e) && e.edu_level === '석사')
  if (works.length) return phd ? 'CAREER_PHD' : master ? 'CAREER_MASTER' : 'CAREER'
  return phd ? 'PHD' : null
}
/** 경력 면접 질문의 밖으로 주는 ID(EQI). 처음 볼 때 만든다 */
function eqi(key) {
  if (!db.expQid.has(key)) {
    const id = newId('EQI')
    db.expQid.set(key, id)
    db.expQkey.set(id, key)
  }
  return db.expQid.get(key)
}
/** 사번 → 이름(사용자 목록에 없으면 사번 그대로) */
const empName = (no) => (no ? db.users.find((u) => u.employeeNo === no)?.name || no : '')
const qkeyOf = (id) => db.expQkey.get(String(id)) || String(id)
const exOf = (table, id) => exRows(table).filter((r) => r.applicant_id === id)

// ---- 면접일이 지난 지원자(신입 · 경력) ----
// 면접일이 지난 지원자의 정보는 고칠 수 없다(2026-11-27 사용자 결정). "지났다" = 면접일 다음 날부터(당일은 급한 수정을 할 수 있어야 한다).
// 면접이 여럿이면(경력의 인성 · 직무) 마지막 면접일을 본다. 일정이 없는 지원자는 잠기지 않는다.
// 막는 것: 첨부파일 다시 추출, 다시 가져오기 · 엑셀 다시 올리기로 정보가 바뀌는 것. 질문 다시 만들기는 따로 면접 당일부터 잠긴다(questionLock).
function applicantClosed(track, id) {
  const dates = track === 'EXPERIENCED' ? exRows('exp_interview').filter((x) => x.applicant_id === id).map((x) => x.interview_date) : [ngInterviewDate(id)].filter(Boolean)
  const last = dates.sort().pop() || null
  return { closed: !!last && last < todayYmd(), date: last }
}
const closedView = (track, id) => { const c = applicantClosed(track, id); return { closed: c.closed, lastInterviewDate: c.date } }
/**
 * 새로 받은 줄(fresh)로 바꾸되, 면접일이 지난 지원자(closed)의 줄은 앞의 것(old)을 그대로 둔다. 줄의 순서는 새로 받은 순서를 따른다.
 * 돌려주는 값 { rows, kept(그대로 둔 지원자 수) }
 */
function keepClosedRows(fresh, old, idKey, closed) {
  if (!closed.size || !old?.length) return { rows: fresh, kept: 0 }
  const oldBy = new Map()
  old.forEach((r) => { if (closed.has(r[idKey])) oldBy.set(r[idKey], [...(oldBy.get(r[idKey]) || []), r]) })
  const out = []
  const done = new Set()
  fresh.forEach((r) => {
    const id = r[idKey]
    if (!oldBy.has(id)) return out.push(r)
    if (done.has(id)) return
    done.add(id)
    out.push(...oldBy.get(id))
  })
  // 새로 받은 것에는 없는 지난 지원자도 지우지 않는다
  oldBy.forEach((rows, id) => { if (!done.has(id)) out.push(...rows) })
  return { rows: out, kept: oldBy.size }
}
/** 가져온 지원자 정보의 상태: 정보마다 건수, 마지막으로 가져온 기록, 지원부서 목록 */
function expSyncView() {
  return {
    items: EX.EXP_TABLES.map((t) => ({ table: t.key, name: t.name, rows: exRows(t.key).length })),
    lastSync: db.expApplicantSync,
    applicantCount: exRows('exp_applicant').length,
    // 유형을 정할 수 없는 지원자 수(유형 없음). 화면이 알린다
    untypedCount: exRows('exp_applicant').filter((r) => !r.applicant_type).length,
    // 최종 면접일 + 30일이 지나 숨긴 지원자 수(목업이 숨김을 보이려고 주는 값. 명세에 없는 제안)
    hiddenCount: expHiddenIds().size,
  }
}
function expApplicantRow(r) {
  const edu = exOf('exp_education', r.applicant_id)
  const final = edu.find((e) => e.is_final_education === 'Y') || edu[edu.length - 1]
  const works = exOf('exp_work_career', r.applicant_id)
  const main = works.find((w) => w.is_main_career === 'Y') || works[works.length - 1]
  return {
    ...closedView('EXPERIENCED', r.applicant_id),
    applicantId: r.applicant_id, name: r.name, applicantType: r.applicant_type, applyDeptCode: r.apply_dept_code, applyDeptName: r.apply_dept_name,
    finalEducation: final ? { level: final.edu_level, majorName: final.major_name, integratedPhd: final.is_integrated_phd === 'Y' } : null,
    mainCareer: main ? { companyName: main.company_name, jobDuty: main.job_duty, employed: main.is_employed === 'Y' } : null,
    counts: {
      education: edu.length, work: works.length, research: exOf('exp_research_career', r.applicant_id).length,
      certificate: exOf('exp_language_cert', r.applicant_id).length, activity: exOf('exp_activity', r.applicant_id).length,
      attachment: exOf('exp_attachment', r.applicant_id).length,
    },
  }
}

// ---- 경력: 첨부파일의 글자 추출 ----
// 채용 시스템은 첨부파일을 원본(워드 · PPT · PDF · 이미지 등)으로 넘겨준다. 우리 시스템이 글자를 뽑아(워드 · PPT · PDF는 텍스트 추출, 이미지와 스캔한 PDF는 OCR) 질문 생성과 사전 리포트에 쓴다(2026-11-27 사용자 요청).
// 순서(사용자 결정): 지원자 정보 가져오기 → 첨부파일의 글자 추출 → 사전 리포트 만들기 → 질문 만들기. 화면에서는 파일마다 결과를 보고, 잘못 뽑힌 파일만 다시 추출한다.
// 파일 형식(사용자 결정): 이미지 · PDF · PPT · 워드는 꼭 되어야 하고, 그 밖의 형식도 되는 데까지 지원한다. 목업은 네 형식만 알고 나머지는 "지원하지 않는 파일 형식"으로 실패하게 둔다.
// 목업은 지원자 번호로 몇 파일에 문제(글자 적음 · 실패)를 정해 두고, 다시 추출하면 몇 초 뒤에 정상으로 바뀐다. 암호가 걸린 파일은 다시 추출해도 실패로 남는다.
const EXTRACT_RUN_MS = 3000 // 다시 추출하는 데 걸리는 시간(견본)
const EXTRACT_LOW_CHARS = 50 // 뽑힌 글자(빈칸 빼고)가 이보다 적으면 "글자 적음"(임의)
const DOWNLOAD_WAIT_MS = 4000 // 새로 받은 지원자의 첨부파일이 "받기 전"으로 있는 시간(견본). 그다음 추출 중(EXTRACT_RUN_MS) → 결과
const FILE_KINDS = { docx: 'WORD', doc: 'WORD', pptx: 'PPT', ppt: 'PPT', pdf: 'PDF', jpg: 'IMAGE', jpeg: 'IMAGE', png: 'IMAGE' }
// 스캔한 PDF(글자가 그림으로 들어 있다)는 OCR로 읽는다. 견본: 여덟에 한 명의 PDF 이력서
const scannedPdf = (row, kind) => kind === 'PDF' && row.seq === 1 && (Number(String(row.applicant_id).slice(-4)) - 1) % 8 === 5
const extractMethod = (row, kind) => (kind === 'IMAGE' || scannedPdf(row, kind) ? 'OCR' : 'TEXT')
const fileKind = (name) => FILE_KINDS[String(name).split('.').pop().toLowerCase()] || 'OTHER'
// 견본의 문제: i = 지원자ID의 끝 네 자리 - 1. LOCKED(암호) · LOW(스캔한 이력서를 거의 읽지 못함) · TIMEOUT(PPT 경력기술서의 시간 초과) · DOWNLOAD(원본 파일을 API로 받지 못함. 다시 추출하면 파일부터 다시 받는다)
// i === 8(EX-2026-0009)은 면접일이 지난 지원자다. 실패한 첨부파일이 있어도 다시 추출할 수 없는 것을 보이려고 둔다
const extractIssue = (row, kind) => {
  const i = Number(String(row.applicant_id).slice(-4)) - 1
  return kind === 'OTHER' ? 'UNSUPPORTED' : i === 41 && row.seq === 2 ? 'DOWNLOAD' : i === 33 && row.seq === 1 ? 'LOCKED' : kind === 'IMAGE' && row.seq === 1 && i % 20 === 7 ? 'LOW' : (kind === 'PPT' && row.seq === 2 && i % 30 === 12) || (i === 8 && row.seq === 2) ? 'TIMEOUT' : ''
}
const EXTRACT_REASON = {
  LOW: '이미지에서 글자를 거의 읽지 못했습니다. 해상도가 낮거나 기울어진 스캔일 수 있습니다.',
  DOWNLOAD: '채용 시스템에서 원본 파일을 받지 못했습니다. 다시 추출하면 파일부터 다시 받습니다.',
  SHORT: '뽑힌 글자가 너무 적습니다. 내용이 그림으로만 되어 있을 수 있습니다.',
  TIMEOUT: '추출 시간이 초과되어 글자를 뽑지 못했습니다.',
  LOCKED: '암호가 걸려 있어 열 수 없습니다. 채용 시스템에서 암호를 푼 파일로 바꾼 뒤 지원자 정보를 다시 가져와 주세요.',
  UNSUPPORTED: '지원하지 않는 파일 형식입니다. 워드 · PPT · PDF · 이미지는 추출할 수 있습니다.',
}
const extractKey = (id, seq) => `${id}:${seq}`
/** 그 파일의 t 시각의 추출 상태. status: OK(정상) · LOW(글자 적음) · FAILED(실패) · RUNNING(추출 중) */
function extractStateAt(row, t) {
  const kind = fileKind(row.file_name)
  const issue = extractIssue(row, kind)
  const job = db.extractJobs.get(extractKey(row.applicant_id, row.seq)) || null
  const doneAt = job ? job.startedAt + job.runMs : null
  if (job && t >= job.startedAt && t < doneAt) return { kind, job, doneAt, status: 'RUNNING', why: '' }
  // 새로 받은 지원자의 파일: 받기 전 → 추출 중(불러오기가 끝난 뒤 따로 받는다. 2026-12-05 DB 설계)
  if (!job && row.received_at && t < row.received_at + DOWNLOAD_WAIT_MS) return { kind, job, doneAt, status: 'WAITING', why: '' }
  if (!job && row.received_at && t < row.received_at + DOWNLOAD_WAIT_MS + EXTRACT_RUN_MS) return { kind, job, doneAt, status: issue === 'DOWNLOAD' ? 'WAITING' : 'RUNNING', why: '' }
  const redone = !!job && t >= doneAt
  if (!redone && issue === 'DOWNLOAD') return { kind, job, doneAt, redone, status: 'DOWNLOAD_FAILED', why: issue }
  if (issue === 'LOCKED' || issue === 'UNSUPPORTED') return { kind, job, doneAt, redone, status: 'FAILED', why: issue }
  if (!redone && issue === 'TIMEOUT') return { kind, job, doneAt, redone, status: 'FAILED', why: issue }
  if (!redone && issue === 'LOW') return { kind, job, doneAt, redone, status: 'LOW', why: issue }
  return String(row.content || '').replace(/\s/g, '').length < EXTRACT_LOW_CHARS ? { kind, job, doneAt, redone, status: 'LOW', why: 'SHORT' } : { kind, job, doneAt, redone, status: 'OK', why: '' }
}
/** 첨부파일 하나(팝업의 첨부파일 탭). text: 뽑힌 글, chars: 글자 수, check: 확인이 필요한가(글자 적음 · 실패) */
function attachmentView(row, now = Date.now()) {
  const s = extractStateAt(row, now)
  const full = String(row.content || '')
  // 글자 적음의 견본: 앞의 두 줄만, 군데군데 읽지 못한 글자(□)로
  const text = s.status === 'OK' ? full : s.status === 'LOW' ? (s.why === 'SHORT' ? full : full.split('\n').slice(0, 2).join('\n').replace(/[가-힣]/g, (c, k) => (k % 3 === 1 ? '□' : c))) : ''
  return {
    seq: row.seq, docType: row.doc_type, fileName: row.file_name, fileSize: row.file_size, kind: s.kind, method: extractMethod(row, s.kind),
    status: s.status, reason: EXTRACT_REASON[s.why] || '', text, chars: text.replace(/\s/g, '').length, check: s.status === 'LOW' || s.status === 'FAILED' || s.status === 'DOWNLOAD_FAILED',
    round: s.job ? s.job.round : 0, reextractedBy: s.job ? s.job.by : '', extractedAt: s.redone ? iso(s.doneAt) : ['RUNNING', 'WAITING', 'DOWNLOAD_FAILED'].includes(s.status) ? null : db.expApplicantSync?.at || null,
  }
}
/** 그 지원자의 첨부파일들. 면접일이 지난 지원자의 파일은 locked(다시 추출할 수 없다)이고 확인 필요(check)로 세지 않는다 */
const attachmentsOf = (id, now = Date.now()) => {
  const locked = applicantClosed('EXPERIENCED', id).closed
  return exOf('exp_attachment', id).map((r) => { const f = attachmentView(r, now); return { ...f, locked, issue: f.check, check: f.check && !locked } })
}
/**
 * 지원자 한 명의 첨부파일 요약(목록의 "첨부파일" 칸). state: NONE(첨부파일 없음) · RUNNING · CHECK · OK
 * locked: 면접일이 지나 다시 추출할 수 없다. 그때는 잘못 추출된 파일이 있어도 check 는 0이고 state 는 OK 다(issues 에 그 수가 남는다)
 */
function attachmentBrief(files) {
  const n = (k) => files.filter((f) => f.status === k).length
  // 받기 전은 추출 중과 같이(아직 끝나지 않음), 받기 실패는 실패와 같이(확인 필요) 센다
  const b = { total: files.length, ok: n('OK'), low: n('LOW'), failed: n('FAILED') + n('DOWNLOAD_FAILED'), running: n('RUNNING') + n('WAITING') }
  const locked = files.some((f) => f.locked)
  const check = files.filter((f) => f.check).length
  return { ...b, locked, issues: b.low + b.failed, check, state: !b.total ? 'NONE' : b.running ? 'RUNNING' : check ? 'CHECK' : 'OK', reason: files.find((f) => f.issue)?.reason || '' }
}
/** 첨부파일 전체의 요약(오른쪽 카드 "첨부파일 추출") */
function attachmentSummary() {
  const now = Date.now()
  const sum = { total: 0, byStatus: { WAITING: 0, DOWNLOAD_FAILED: 0, RUNNING: 0, OK: 0, LOW: 0, FAILED: 0 }, byMethod: { TEXT: 0, OCR: 0 }, check: 0, running: 0, noFile: 0, locked: 0, lockedIssues: 0, lastExtractAt: db.expApplicantSync?.at || null }
  exRows('exp_applicant').forEach((a) => {
    const files = attachmentsOf(a.applicant_id, now)
    files.forEach((f) => {
      sum.total += 1
      sum.byStatus[f.status] += 1
      sum.byMethod[f.method] += 1
    })
    const b = attachmentBrief(files)
    if (b.state === 'CHECK') sum.check += 1
    if (b.state === 'RUNNING') sum.running += 1
    if (b.state === 'NONE') sum.noFile += 1
    // 면접일이 지나 잠긴 지원자 수와, 그 가운데 잘못 추출된 파일이 남아 있는 지원자 수
    if (b.locked) sum.locked += 1
    if (b.locked && b.issues) sum.lockedIssues += 1
  })
  return sum
}
const startExtractJob = (id, seq, delay = 0) => {
  const key = extractKey(id, seq)
  db.extractJobs.set(key, { round: (db.extractJobs.get(key)?.round || 0) + 1, startedAt: Date.now(), runMs: EXTRACT_RUN_MS + delay, by: me().name })
}
/**
 * 다시 추출이 끝나면 그 지원자의 사전 리포트와 기본 질문 묶음을 저절로 다시 만든다(까닭 ATTACHMENT_CHANGED. 2026-12-05 사용자 결정 "덮어 쓰는 게 맞을 것 같아").
 * 면접일이 지난(잠긴) 면접 종류 · 에이전트가 없거나 꺼진 면접 종류 · 이미 만드는 중인 것은 뺀다. 목업은 추출이 끝나는 때에 맞춰 끝나도록 질문 작업을 미리 건다
 */
function regenAfterExtract(id, delay = 0) {
  const a = exAll('exp_applicant').find((x) => x.applicant_id === id)
  if (!a?.applicant_type) return
  kindsFor('EXPERIENCED', a.applicant_type).map((type) => questionSet('EXPERIENCED', id, a.applicant_type, type))
    .filter((s) => s.agent && !s.locked && !s.kindOff && s.status !== 'SKIPPED' && s.status !== 'RUNNING')
    .forEach((s) => {
      startQuestionJob('EXPERIENCED', id, s.interviewType, EXTRACT_RUN_MS + delay, s.agent.id)
      db.questionJobs.get(questionKey('EXPERIENCED', id, s.interviewType)).cause = 'ATTACHMENT_CHANGED'
    })
}
/** 지원자 한 명의 첨부파일을 다시 추출한다. seq 를 주면 그 파일(정상이어도), 안 주면 확인이 필요한 파일 모두. 돌려주는 값: 다시 추출을 건 파일 수 */
function reextractAttachments(id, seq) {
  if (applicantClosed('EXPERIENCED', id).closed) throw new ApiError(409, 'APPLICANT_CLOSED', '면접일이 지난 지원자의 정보는 고칠 수 없습니다.')
  const files = attachmentsOf(id)
  if (seq) {
    const f = files.find((x) => x.seq === Number(seq))
    if (!f) throw new ApiError(404, 'ATTACHMENT_NOT_FOUND', '첨부파일을 찾을 수 없습니다.')
    if (f.status === 'RUNNING' || f.status === 'WAITING') throw new ApiError(409, 'EXTRACT_RUNNING', '이미 받거나 추출하는 중입니다.')
    startExtractJob(id, f.seq)
    regenAfterExtract(id)
    return 1
  }
  const targets = files.filter((f) => f.check)
  if (!targets.length) throw new ApiError(409, 'EXTRACT_NOTHING', '다시 추출할 첨부파일이 없습니다.')
  targets.forEach((f) => startExtractJob(id, f.seq))
  regenAfterExtract(id)
  return targets.length
}
/** 확인이 필요한 첨부파일 모두를 다시 추출한다. 돌려주는 값 { applicants, files } */
function reextractCheckAttachments() {
  let applicants = 0
  let count = 0
  exRows('exp_applicant').forEach((a) => {
    const targets = attachmentsOf(a.applicant_id).filter((f) => f.check)
    if (!targets.length) return
    targets.forEach((f) => startExtractJob(a.applicant_id, f.seq, Math.min(applicants, 20) * 300))
    regenAfterExtract(a.applicant_id, Math.min(applicants, 20) * 300)
    applicants += 1
    count += targets.length
  })
  if (!applicants) throw new ApiError(409, 'EXTRACT_NOTHING', '다시 추출할 첨부파일이 없습니다.')
  return { applicants, files: count }
}
/**
 * 질문을 만든 때(generatedAt)를 기준으로 첨부파일이 질문에 쓰였는지를 본다(경력만).
 * missing: 그때 추출에 실패해 쓰지 못했고 지금도 쓸 수 없는 문서 → "첨부파일 없이 만듦"
 * changed: 질문을 만든 뒤에 다시 추출되어 지금은 쓸 수 있는 문서 → "첨부파일의 추출 내용이 바뀌었습니다. 질문을 다시 만들까요?"
 */
function attachmentUse(id, generatedAt) {
  if (!generatedAt) return { missing: [], changed: [] }
  const g = new Date(generatedAt).getTime()
  const now = Date.now()
  const missing = []
  const changed = []
  exOf('exp_attachment', id).forEach((row) => {
    const then = extractStateAt(row, g)
    const cur = extractStateAt(row, now)
    if (cur.redone && cur.doneAt > g && cur.status !== 'FAILED') changed.push(row.doc_type)
    else if (then.status === 'FAILED' || (then.status === 'RUNNING' && cur.status === 'FAILED')) missing.push(row.doc_type)
  })
  return { missing, changed }
}

// ---- 경력: 면접 일정, AI 리포트 · 메일 작업(job) ----
// 리포트 만들기와 메일 보내기는 화면에서 누르는 일이 아니라 서버의 자동 작업이다. 실패하면 서버가 다시 시도한다(2026-11-27 사용자 결정).
// 목업은 작업마다 "언제 시작해 몇 번 실패하는지"를 정해 두고, 지금 시각으로 상태를 계산한다. 그래서 화면을 열어 두면 실패 → 다시 시도 → 완료로 넘어간다.
const EXP_JOB_MAX = 3 // 한 작업을 시도하는 횟수(임의). 모두 실패하면 "실패"로 남는다
const EXP_GAP = 10 * 60 * 1000 // 실패한 뒤 다시 시도할 때까지(임의 10분). 견본 몇 건은 눈으로 볼 수 있게 짧게 둔다
const expIvAt = (r, time) => new Date(`${r.interview_date}T${time}:00`).getTime()
/**
 * 면접 방의 지금 상태. CREATED(시작 전) · LIVE(진행 중) · ENDED(끝남)
 * 면접 방에서 "면접 시작" · "면접 종료"를 눌렀으면 그 시각이 먼저다. 아무도 누르지 않은 면접은 견본이므로 면접 시간으로 정한다
 * (시작 시각이 되면 다른 면접위원이 시작한 것으로, 끝 시각이 지나면 끝난 것으로 본다).
 */
function expRoomState(r, now) {
  const room = db.expRooms.get(r.interview_id)
  const startAt = expIvAt(r, r.start_time)
  const endAt = expIvAt(r, r.end_time)
  // 시작 · 끝낸 사람은 사번으로 둔다(2026-12-05 DB 설계 experienced_interview_session). 화면에는 이름으로 준다
  if (room?.endedAt) return { status: 'ENDED', startedAt: room.startedAt ?? startAt, endedAt: room.endedAt, by: empName(room.endedBy) }
  if (room?.startedAt) return { status: 'LIVE', startedAt: room.startedAt, endedAt: null, by: empName(room.startedBy) }
  if (now >= endAt) return { status: 'ENDED', startedAt: startAt, endedAt: endAt, by: '' }
  if (now >= startAt) return { status: 'LIVE', startedAt: startAt, endedAt: null, by: '' }
  return { status: 'CREATED', startedAt: null, endedAt: null, by: '' }
}
const expIvStatus = (r, now) => ({ ENDED: 'DONE', LIVE: 'IN_PROGRESS', CREATED: 'SCHEDULED' })[expRoomState(r, now).status]
const expApplicantRef = (id) => {
  const a = exRows('exp_applicant').find((x) => x.applicant_id === id)
  return { applicantId: id, name: a?.name || '', applicantType: a?.applicant_type || null, applyDeptCode: a?.apply_dept_code || '', applyDeptName: a?.apply_dept_name || '' }
}
/** 면접 일정의 한 줄 */
const expInterviewRow = (r, now) => ({
  interviewId: r.interview_id, applicant: expApplicantRef(r.applicant_id), interviewType: r.interview_type,
  // 면접 일정의 면접 종류 코드로 그 유형의 면접 종류를 찾는다(2026-11-27 사용자 결정: 채용 시스템이 면접 종류 코드를 준다고 가정). 없거나 한 번도 쓰지 않은 것이면 kindMissing
  ...expKindOf(r),
  date: r.interview_date, startTime: r.start_time, endTime: r.end_time, scheduledAt: new Date(expIvAt(r, r.start_time)).toISOString(), endedAt: new Date(expRoomState(r, now).endedAt ?? expIvAt(r, r.end_time)).toISOString(),
  room: r.room_name, interviewers: [...r.interviewers].sort((x, y) => x.employee_no.localeCompare(y.employee_no)).map((v) => ({ employeeNo: v.employee_no, name: v.name, department: v.dept_name, knoxId: v.knox_id })), // 사번 순(2026-12-05 사용자 결정)
  status: expIvStatus(r, now),
})

/**
 * 자동 작업 하나의 지금 상태. spec: { startAt, runMs, gapMs, fails[실패한 시도의 오류 글] }
 * 상태: PENDING(시작 전) · RUNNING(하는 중) · RETRY(실패해서 다시 시도를 기다림) · SUCCEEDED(끝남) · FAILED(정한 횟수를 모두 실패)
 */
function runJob(spec, now) {
  const none = { status: 'PENDING', attempts: 0, doneAt: null, error: '', nextRetryAt: null }
  if (spec.startAt == null || now < spec.startAt) return none
  const fails = spec.fails || []
  for (let i = 0; i < EXP_JOB_MAX; i++) {
    const end = spec.startAt + i * (spec.runMs + spec.gapMs) + spec.runMs
    if (now < end) return { ...none, status: 'RUNNING', attempts: i + 1, error: i ? fails[i - 1] : '' }
    if (i >= fails.length) return { ...none, status: 'SUCCEEDED', attempts: i + 1, doneAt: end }
    if (i === EXP_JOB_MAX - 1) return { ...none, status: 'FAILED', attempts: i + 1, error: fails[i] }
    if (now < end + spec.gapMs) return { ...none, status: 'RETRY', attempts: i + 1, error: fails[i], nextRetryAt: end + spec.gapMs }
  }
  return none
}
const iso = (ms) => (ms ? new Date(ms).toISOString() : null)

/** 가져올 때 면접마다 작업의 견본을 정한다. 가져온 때에 이미 끝난 면접 가운데 몇 건에 실패 · 다시 시도를 넣는다 */
function buildExpJobs(syncAt) {
  const jobs = new Map()
  const rows = exRows('exp_interview')
  rows.forEach((r) => jobs.set(r.interview_id, { report: { startAt: expIvAt(r, r.end_time), runMs: 40000, gapMs: EXP_GAP, fails: [] }, mails: r.interviewers.map(() => ({ startAt: null, runMs: 5000, gapMs: EXP_GAP, fails: [] })) }))
  const ended = rows.filter((r) => expIvStatus(r, syncAt) === 'DONE').sort((a, b) => expIvAt(a, a.end_time) - expIvAt(b, b.end_time))
  const of = (k) => (ended[k] ? jobs.get(ended[k].interview_id) : null)
  // 리포트를 한 번 실패하고 곧 다시 시도한다(35초 뒤 다시 시작 → 20초 뒤 완료)
  if (of(3)) Object.assign(of(3).report, { startAt: syncAt - 25000, runMs: 20000, gapMs: 40000, fails: ['AI 응답 시간이 넘었습니다.'] })
  // 리포트를 한 번 실패한 뒤 다시 만들어 끝났다(지난 일)
  if (of(7)) of(7).report.fails = ['AI 응답 시간이 넘었습니다.']
  // 메일 한 통이 세 번 모두 실패했다(주소가 없어 다시 해도 안 된다) → 확인 필요
  if (of(10)) of(10).mails[1].fails = Array(EXP_JOB_MAX).fill('받는 사람의 메일 주소를 찾을 수 없습니다.')
  // 메일 한 통이 한 번 실패하고 곧 다시 시도한다(44초 뒤 다시 시작 → 6초 뒤 완료)
  if (of(15)) Object.assign(of(15).mails[0], { startAt: syncAt - 12000, runMs: 6000, gapMs: 50000, fails: ['메일 서버가 응답하지 않았습니다.'] })
  // 리포트를 지금 만들고 있다(25초 뒤 완료)
  if (of(20)) Object.assign(of(20).report, { startAt: syncAt - 5000, runMs: 30000 })
  return jobs
}
/** 그 면접의 리포트 · 메일 작업의 지금 상태. 메일은 리포트가 만들어진 2초 뒤에 시작한다 */
function expJobState(r, now) {
  // 리포트를 만들지 않는 면접: 맞는 에이전트가 없거나, 에이전트의 사용 여부가 N이거나, 면접 AI 사용 여부가 N이다(녹음이 없어 리포트를 만들 수 없다).
  // 에이전트 화면의 안내("꺼져 있으면 AI 리포트를 만들지 않습니다")와 같게 맞춘다. 메일도 보내지 않는다
  const a = expAgentOf(r)
  const skipReason = !a ? 'NO_AGENT' : !a.enabled ? 'AGENT_OFF' : !a.liveEnabled ? 'LIVE_OFF' : ''
  if (skipReason) {
    const skipped = { status: 'SKIPPED', attempts: 0, doneAt: null, error: '', nextRetryAt: null, skipReason }
    return { report: skipped, mails: r.interviewers.map(() => skipped), mail: { total: r.interviewers.length, sent: 0, failed: 0, retrying: 0 }, state: 'SKIPPED' }
  }
  const j = db.expJobs.get(r.interview_id)
  // 면접 방에서 끝낸 면접은 끝낸 그때 리포트를 만들기 시작한다
  const closedAt = db.expRooms.get(r.interview_id)?.endedAt
  const report = runJob(closedAt ? { ...j.report, startAt: closedAt } : j.report, now)
  const mails = j.mails.map((m) => runJob({ ...m, startAt: m.startAt ?? (report.status === 'SUCCEEDED' ? report.doneAt + 2000 : null) }, now))
  const sent = mails.filter((m) => m.status === 'SUCCEEDED').length
  const failed = mails.filter((m) => m.status === 'FAILED').length
  // 확인 필요: 정한 횟수를 모두 실패한 작업이 있다 / 완료: 리포트와 메일이 모두 끝났다 / 그 밖은 진행 중(다시 시도를 기다리는 것 포함)
  const state = report.status === 'FAILED' || failed ? 'CHECK' : report.status === 'SUCCEEDED' && sent === mails.length ? 'DONE' : 'RUNNING'
  return { report, mails, mail: { total: mails.length, sent, failed, retrying: mails.filter((m) => m.status === 'RETRY' || (m.status === 'RUNNING' && m.attempts > 1)).length }, state }
}
const jobView = (j) => ({ status: j.status, attempts: j.attempts, maxAttempts: EXP_JOB_MAX, doneAt: iso(j.doneAt), error: j.error, nextRetryAt: iso(j.nextRetryAt), skipReason: j.skipReason || '' })
/** 면접 평가 목록의 한 줄(끝난 면접) */
function expReportRow(r, now) {
  const s = expJobState(r, now)
  const row = expInterviewRow(r, now)
  return { interviewId: row.interviewId, applicant: row.applicant, interviewType: row.interviewType, interviewTypeName: row.interviewTypeName, scheduledAt: row.scheduledAt, endedAt: row.endedAt, room: row.room, report: jobView(s.report), mail: s.mail, state: s.state }
}
/** 그 면접의 에이전트와 AI 리포트(작업 상태 + 만든 모델 + 내용). 내용은 만들어진 뒤에만 있고, 리포트 항목은 그 에이전트의 리포트 작성 기준을 따른다 */
function expReportBody(r, s) {
  const a = expAgentOf(r)
  const setting = a ? reportOf(a) : null
  const model = D.aiModels.find((m) => m.id === db.aiModels.tasks.find((t) => t.key === 'REPORT')?.modelId)
  return {
    agent: agentBrief(a),
    report: {
      ...jobView(s.report), model: model?.name || '',
      // 모든 면접위원의 질문을 참고한다(basis. 2026-11-27 사용자 결정). 전체 의견에 적는 질문 수도 그 수를 쓴다
      content: s.report.status === 'SUCCEEDED' && setting ? (() => { const basis = expReportBasis(r); return { ...EX.expReportSample(r.applicant_id, r.interview_type, setting.items, setting.include, basis.questions || 5), basis } })() : null,
    },
  }
}

// ---- 면접위원 > 경력 면접 상세: 사전 리포트, 준비된 질문(내가 다시 만든 질문 포함) ----
/** 내가 면접위원인 경력 면접. 아니면 404 */
function myExpInterview(id) {
  const no = me().employeeNo
  const r = exRows('exp_interview').find((x) => x.interview_id === id && x.interviewers.some((v) => v.employee_no === no))
  if (!r) throw new ApiError(404, 'MY_INTERVIEW_NOT_FOUND', '내가 면접위원인 면접이 아닙니다.')
  return r
}
const ym = (d) => String(d || '').slice(0, 7)
const monthsBetween = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7))
const BRIEF_RUN_MS = 3000 // 사전 리포트만 다시 만드는 데 걸리는 시간(견본)
/**
 * 사전 리포트를 마지막으로 다시 만든 기록. 없으면 null(처음 만든 그대로).
 * 2026-12-09 사용자 결정 "1안"으로 사전 리포트와 질문 다시 만들기를 나눴다: 팝업의 "사전 리포트 다시 만들기"(db.briefJobs)와,
 * 사전 리포트를 함께 만드는 질문 작업(withBrief: 줄의 "다시 만들기" · 한꺼번에 다시 만들기 · 다시 추출 뒤의 자동 생성) 가운데 가장 늦게 끝난 것을 본다.
 * 팝업에서 면접 종류 하나를 골라 만드는 것("질문 만들기" · "질문 다시 만들기")은 질문만 만들므로 여기에 들지 않는다.
 */
function briefRedo(track, id) {
  const now = Date.now()
  let last = null
  const see = (job) => {
    const doneAt = job.startedAt + job.runMs
    if (doneAt <= now && (!last || doneAt > last.doneAt)) last = { doneAt, by: job.by }
  }
  ;[...db.questionJobs].forEach(([key, job]) => key.startsWith(`${track}:${id}:`) && job.withBrief && see(job))
  const own = db.briefJobs.get(`${track}:${id}`)
  if (own) see(own)
  return last
}
/** 사전 리포트를 다시 만드는 중인가(따로 다시 만드는 작업, 또는 사전 리포트를 함께 만드는 질문 작업) */
function briefRunning(track, id) {
  const now = Date.now()
  const on = (job) => !!job && job.startedAt + job.runMs > now
  return on(db.briefJobs.get(`${track}:${id}`)) || [...db.questionJobs].some(([key, job]) => key.startsWith(`${track}:${id}:`) && job.withBrief && on(job))
}
/** 팝업에 붙이는 사전 리포트의 기록. stale: 사전 리포트를 만든 뒤에 다시 추출된 첨부파일이 있다(경력) */
function briefInfo(track, id) {
  const redo = briefRedo(track, id)
  const at = redo ? redo.doneAt : 0
  const now = Date.now()
  const changed = track === 'EXPERIENCED' ? exOf('exp_attachment', id).filter((row) => { const s = extractStateAt(row, now); return s.redone && s.doneAt > at && s.status !== 'FAILED' }).map((row) => row.doc_type) : []
  return { regeneratedAt: redo ? iso(redo.doneAt) : null, regeneratedBy: redo ? redo.by : '', changedAttachments: changed, stale: changed.length > 0, running: briefRunning(track, id) }
}
/** 경력 지원자 정보(테이블 7개)로 만든 사전 리포트 */
function expBrief(applicantId) {
  // 사전 리포트는 만든 때의 첨부파일 추출 결과를 담는다. 그 뒤에 다시 추출해도 질문을 다시 만들기 전에는 바뀌지 않는다
  const madeAt = briefRedo('EXPERIENCED', applicantId)?.doneAt || 0
  const a = exRows('exp_applicant').find((x) => x.applicant_id === applicantId)
  if (!a) return null
  const edus = exOf('exp_education', applicantId)
  const final = edus.find((e) => e.is_final_education === 'Y') || edus[edus.length - 1]
  const works = exOf('exp_work_career', applicantId)
  const main = works.find((w) => w.is_main_career === 'Y') || works[works.length - 1]
  const research = exOf('exp_research_career', applicantId)
  const certs = exOf('exp_language_cert', applicantId)
  const acts = exOf('exp_activity', applicantId)
  const docs = exOf('exp_attachment', applicantId)
  const short = works.filter((w) => w.leave_date && monthsBetween(w.join_date, w.leave_date) < 24).length
  const checks = []
  if (short >= 2) checks.push(`재직 기간이 2년에 못 미치는 회사가 ${short}곳 있습니다. 옮긴 이유와 기준을 확인해 주세요.`)
  if (!works.length) checks.push('근무경력이 없습니다. 연구에서 본인이 맡은 부분과 현업에 바로 쓸 수 있는 점을 확인해 주세요.')
  if (main?.is_employed === 'Y') checks.push('지금 재직 중입니다. 맡고 있는 일을 어떻게 마무리할지와 입사할 수 있는 때를 확인해 주세요.')
  if (works.some((w) => w.work_country !== '대한민국')) checks.push('해외 근무 경력이 있습니다. 그곳에서 맡은 역할을 확인해 주세요.')
  return {
    headline: `${final ? `${final.edu_level} · ${final.major_name}` : '학력 없음'} · ${main ? `${main.company_name} ${main.job_duty}` : '근무경력 없음'}`,
    points: [
      works.length ? `근무경력 ${works.length}곳. 대표 경력은 ${main.company_name}의 ${main.job_duty}${main.is_employed === 'Y' ? '(재직 중)' : ''}` : '근무경력 없이 학위 과정에서 연구했습니다',
      research.length ? `연구 ${research.length}건: ${research[0].research_title}` : `맡은 일: ${main.responsibilities}`,
      certs.length ? `어학 · 자격: ${certs.map((c) => [c.cert_name, c.grade_score].filter(Boolean).join(' ')).join(', ')}` : '어학 · 자격은 적지 않았습니다',
    ],
    checks: checks.slice(0, 3),
    history: [
      ...edus.map((e) => ({ label: '학력', text: `${e.edu_level}${e.is_integrated_phd === 'Y' ? '(석박사통합)' : ''} · ${e.school_name} ${e.major_name} · ${ym(e.admission_date)} ~ ${ym(e.graduation_date)}${e.lab_name ? ` · ${e.lab_name}` : ''}` })),
      ...works.map((w) => ({ label: '근무경력', text: `${w.company_name} · ${w.job_duty} · ${ym(w.join_date)} ~ ${w.leave_date ? ym(w.leave_date) : '재직 중'} · ${w.responsibilities}` })),
      ...research.map((x) => ({ label: '연구경력', text: `${x.research_org} · ${x.research_title}(${ym(x.start_date)} ~ ${ym(x.end_date)})` })),
      ...acts.map((x) => ({ label: '활동', text: `${x.activity_name} · ${x.activity_detail}` })),
      ...(docs.length ? [{ label: '첨부파일', text: docs.map((d) => `${d.doc_type}${extractStateAt(d, madeAt).status === 'FAILED' ? '(추출 실패)' : ''}`).join(', ') }] : []),
    ],
    excluded: ['성별', '국적', '병역'],
  }
}
// 페르소나에 맞춘 질문 표현(견본). 참고 목업(dsinterview_mockup.html 12/2판)의 규칙(styled)을 그대로 옮겼다(2026-12-02):
// 전통형(견본 첫째)은 질문 문장을 그대로 쓰고, 둘째 ~ 다섯째는 문장을 앞뒤에 붙인다. 직접 만든 페르소나는 원래 문장을 쓴다.
// 페르소나 ID는 글자(PSN…)라 견본의 순서로 가리킨다(2026-12-05)
const PERSONA_REWRITE = {
  [D.personas[1].id]: (t) => `천천히 자세히 들려주세요. ${t} 그때의 상황, 맡은 일, 본인이 한 행동, 결과 순서로 말해 주세요.`,
  [D.personas[2].id]: (t) => `가상 상황을 하나 드릴게요. ${t}`,
  [D.personas[3].id]: (t) => `${t} 그렇게 선택한 이유와 고려한 다른 방법도 함께 말해 주세요.`,
  [D.personas[4].id]: (t) => `${t} 왜 그렇게 하고 싶었는지도 함께 말해 주세요.`,
}
// 페르소나에 맞춘 예상 꼬리 질문(견본. 2026-12-09 사용자 결정 "시안 ①": 질문을 페르소나로 다시 만들면 함께 나오는 꼬리 질문에도 그 페르소나가 적용된다).
// 각 페르소나의 "꼬리 질문 가이드"(mocks/data.js)에 맞춰 적은 문장이다. 전통형과 직접 만든 페르소나는 일반 꼬리 질문을 쓴다.
const PERSONA_FOLLOWUPS = {
  [D.personas[1].id]: ['그때 본인이 직접 한 행동을 순서대로 말해 주세요.', '성과 가운데 본인이 기여한 몫은 어느 정도였나요?', '그 결과에서 배운 점은 무엇인가요?', '다음에 같은 일을 한다면 무엇을 바꾸겠습니까?', '당시 맡은 과제는 정확히 무엇이었나요?'],
  [D.personas[2].id]: ['그 상황에서 가장 먼저 할 일은 무엇인가요?', '시간이 절반으로 줄어든다면 어떻게 하시겠습니까?', '함께 일하는 사람이 반대한다면 어떻게 하시겠습니까?', '쓸 수 있는 자원이 줄어도 같은 판단을 하시겠습니까?', '그 판단의 기준은 무엇인가요?'],
  [D.personas[3].id]: ['그렇게 판단한 근거를 구체적인 사례로 말해 주세요.', '그 수치는 어떻게 측정했나요?', '다른 선택지와 비교해 그것을 고른 이유는 무엇인가요?', '그 선택에서 포기한 것은 무엇이었나요?', '판단이 틀렸다는 것을 어떻게 알아챌 수 있나요?'],
  [D.personas[4].id]: ['그 선택을 한 이유는 무엇이었나요?', '성과보다 과정에서 중요하게 본 것은 무엇인가요?', '우리 조직에서 같은 상황이라면 어떻게 하시겠습니까?', '함께 일할 때 가장 중요하게 여기는 것은 무엇인가요?', '그 가치가 일하는 방식에 어떻게 이어졌나요?'],
}
/** 면접위원 한 사람의 그 면접 기록(메모 · 다시 만든 질문)의 키. 면접위원마다 따로다(4차 미팅: 한 면접에 여러 페르소나) */
const myPersonaKey = (r) => `${r.interview_id}:${me().employeeNo}`
/**
 * 면접위원 한 사람(사번)의 그 면접 질문(2026-11-27 사용자 결정: "내 페르소나"를 빼고 신입처럼 "질문 다시 만들기"로 페르소나를 입힌다).
 * 다시 만들지 않았으면 관리자 화면의 생성 결과 그대로(기본 페르소나는 2026-12-03에 뺐다), 다시 만들었으면 그 사람이 다시 만든 질문(고른 페르소나의 말투)
 */
function expQuestionsFor(r, employeeNo) {
  const a = expAgentOf(r)
  const mineQ = db.expMyQuestions.get(`${r.interview_id}:${employeeNo}`) || null
  const qset = questionSet('EXPERIENCED', r.applicant_id, expApplicantRef(r.applicant_id).applicantType, r.interview_type)
  // 2026-12-03 사용자 지시("경력도 신입과 동일하게 질문 재생성하기 기능"): 신입 조 준비와 같다.
  // 처음 질문이 바탕이고, 내가 고쳐 만든 질문 · 꼬리 질문만 바뀐다. 페르소나는 다시 만든 질문마다 따로다(2026-12-09)
  const seed = Number(String(r.applicant_id).slice(-4))
  const questions = mineQ && a ? applyMyPicks(qset.questions, mineQ.done, seed % 100, prepSetting(a).maxFollowUps) : qset.questions
  return { mineQ, qset, questions }
}
function myExpInterviewView(r) {
  const now = Date.now()
  const row = expInterviewRow(r, now)
  const s = expJobState(r, now)
  const body = expReportBody(r, s)
  const a = expAgentOf(r)
  const { mineQ, qset, questions } = expQuestionsFor(r, me().employeeNo)
  return {
    ...row, agent: body.agent,
    brief: expBrief(r.applicant_id),
    // 내가 다시 만든 기록. 없으면 null. 페르소나는 질문마다 붙는다(questions[].persona · followPersonas[]). 묶음의 페르소나(myPersona)는 2026-12-09 뺐다
    regen: mineQ ? myRegenBrief(mineQ) : null,
    durationMinutes: Math.round((expIvAt(r, r.end_time) - expIvAt(r, r.start_time)) / 60000),
    // 면접 방의 꼬리 질문 추천: pick = 한 번에 추천하는 수(에이전트의 꼬리 질문 추천 설정), max = 질문 하나에 자동으로 추천하는 횟수
    followUp: { pick: a ? followUpOf(a).count : 0, max: EXP_FOLLOWUP_MAX },
    myMemo: db.expMemo.get(myPersonaKey(r))?.memo || '',
    // 면접이 시작되면(진행 중 · 완료) 질문을 다시 만들 수 없다
    regenLocked: row.status !== 'SCHEDULED',
    // 준비된 질문: 다시 만들지 않았으면 관리자 화면(경력 > 지원자 · 질문)의 생성 결과와 같은 것이다. 만들지 못했으면 비어 있고 questionNote 에 까닭이 온다
    questions,
    questionNote: mineQ ? '' : questionNote(qset),
    // 끝난 면접에만: AI 리포트, 대화 기록, 내 평가(2026-12-03 사용자 결정. 면접 후 화면의 메일은 뺐다)
    report: row.status === 'DONE' ? body.report : null,
    transcript: row.status === 'DONE' ? expTranscript(r, questions) : null,
    myEvaluation: row.status === 'DONE' ? myEvaluationView(r, a) : null,
  }
}

/**
 * 면접 후의 내 평가(2026-12-03 사용자 결정: 글로벌인재포털 평가 항목과 같게 입력. 그 항목은 에이전트의 리포트 항목에 넣는다).
 * 항목은 지금의 리포트 항목 순서대로, 결과는 리포트 항목 id 로 붙인다(2026-12-04 DB 대조 점검 B-1 · C-7. 이름을 고쳐도 평가가 남는다).
 * 관리자가 리포트 항목을 지웠으면(실제는 지움 표시만 한다. 항목 id 는 그대로 남는다) 그 평가는 처음 적은 때의 이름으로 past 에 보인다(고칠 수 없다)
 */
const EVAL_MAX = 1000
function myEvaluationView(r, a) {
  const saved = db.expEval.get(myPersonaKey(r)) || { results: {}, savedAt: null }
  const items = a ? reportOf(a).items.filter((it) => txt(it.name)) : []
  const live = new Set(items.map((it) => it.id))
  const past = Object.entries(saved.results).filter(([id]) => !live.has(id)).map(([, v]) => v).sort((x, y) => x.order - y.order).map((v) => ({ name: v.name, result: v.result }))
  return { items: items.map((it) => ({ itemId: it.id, name: it.name, description: it.description || '', result: saved.results[it.id]?.result || '' })), past, savedAt: saved.savedAt }
}

/**
 * 면접 후의 대화 기록(2026-12-03): 받아 적은 말을 준비된 질문마다 묶는다. 말한 사람은 면접위원 · 지원자 둘로만 나눈다(누가 말했는지 이름은 모른다.
 * STT로 받은 글을 AI(LLM)가 면접위원과 지원자로 나눈다. 사용자 "우리 화자 분리 안된다", "최대한 llm으로 면접위원과 지원자로 분류").
 * 목업은 받아 적은 말이 없으므로 준비된 질문으로 견본 대화를 만든다(앞의 질문부터 물었고 마지막 하나 · 둘은 묻지 않음, 짝수 번째 질문에 꼬리 질문 하나)
 */
const EXP_ANSWERS = [
  '지금 팀에서 3년째 맡고 있는 과제입니다. 문제를 정의하는 단계부터 제가 맡았고, 결과는 매달 보고서로 정리했습니다.',
  '처음에는 원인을 하나로 보고 접근했는데, 데이터를 다시 나눠 보니 두 가지가 겹쳐 있었습니다. 그래서 순서를 바꿔 하나씩 확인했습니다.',
  '다른 팀은 일정이 늦어지는 것을 걱정했습니다. 시범으로 한 대만 먼저 바꿔 보고 결과를 같이 보자고 제안해서 합의했습니다.',
  '도입 전후 6개월의 기록을 비교했고, 계획한 정비 시간은 빼고 셌습니다.',
  '제가 직접 한 것은 기준을 정하고 검증 실험을 설계한 부분입니다. 실행은 팀원 둘과 나눠서 했습니다.',
]
function expTranscript(r, questions) {
  const t0 = expIvAt(r, r.start_time)
  let min = 0
  const at = (step) => { min += step; return new Date(t0 + min * 60000).toISOString() }
  const line = (speaker, text, step = 1) => ({ speaker, text, at: at(step) })
  const intro = [line('INTERVIEWER', '안녕하세요. 먼저 간단히 자기소개 부탁드립니다.', 0), line('CANDIDATE', '안녕하세요. 지금 하는 일과 지원한 이유를 짧게 말씀드리겠습니다.', 1)]
  const askN = questions.length <= 2 ? questions.length : questions.length - (questions.length > 4 ? 2 : 1)
  let k = Number(String(r.applicant_id).slice(-2)) || 0
  const blocks = questions.slice(0, askN).map((q, i) => {
    const asked = at(2)
    const lines = [{ speaker: 'INTERVIEWER', text: q.text, at: asked }, line('CANDIDATE', EXP_ANSWERS[k++ % EXP_ANSWERS.length], 1)]
    const fu = i % 2 === 0 && q.followUps?.length ? [{ text: q.followUps[0], at: at(2), lines: [] }] : []
    fu.forEach((f) => { f.lines = [{ speaker: 'INTERVIEWER', text: f.text, at: f.at }, line('CANDIDATE', EXP_ANSWERS[k++ % EXP_ANSWERS.length], 1)] })
    return { order: q.order, typeName: q.typeName || '', text: q.text, askedAt: asked, lines, followUps: fu }
  })
  const unasked = questions.slice(askN).map((q) => ({ order: q.order, typeName: q.typeName || '', text: q.text }))
  const all = [...intro, ...blocks.flatMap((b) => [...b.lines, ...b.followUps.flatMap((f) => f.lines)])]
  return {
    startedAt: new Date(t0).toISOString(), endedAt: all[all.length - 1]?.at || null, lineCount: all.length,
    questionCount: questions.length, askedCount: blocks.length, followUpCount: blocks.reduce((n, b) => n + b.followUps.length, 0),
    intro, blocks, unasked,
  }
}

// ---- 면접위원 > 경력 > 면접 방 ----
const EXP_FOLLOWUP_MAX = 2 // 질문 하나에 실시간 꼬리 질문을 자동으로 추천하는 횟수(임의. 기존 목업은 면접마다 정했는데 새 목업에는 정하는 곳이 아직 없다)
/** 그 면접의 방. 없으면 만든다 */
function expRoomOf(r) {
  if (!db.expRooms.has(r.interview_id)) {
    db.expRooms.set(r.interview_id, { id: newId('ERM'), interviewId: r.interview_id, startedAt: null, endedAt: null, startedBy: '', endedBy: '', audioBy: '', asked: new Map(), revealed: new Map(), adopted: new Map(), utterances: [], followUps: [] })
  }
  return db.expRooms.get(r.interview_id)
}
/** 방 번호로 찾는다(내가 면접위원인 면접의 방만) */
function expRoomById(id) {
  const room = [...db.expRooms.values()].find((x) => x.id === String(id))
  if (!room) throw new ApiError(404, 'ROOM_NOT_FOUND', '면접 방을 찾을 수 없습니다.')
  return { room, r: myExpInterview(room.interviewId) }
}
function roomView(r) {
  const room = expRoomOf(r)
  const s = expRoomState(r, Date.now())
  return { id: room.id, interviewId: r.interview_id, status: s.status, startedAt: iso(s.startedAt), endedAt: iso(s.endedAt), endedBy: s.status === 'ENDED' ? s.by : '' }
}
/**
 * 면접 방의 질문 목록(개발팀 API 명세의 Question 모양). 준비된 질문은 내가 다시 만든 질문이 있으면 그것을 준다.
 * - 준비된 질문: parentQuestionId 없음. source 'QUESTION_TYPE'(제안 값. 에이전트의 질문 유형으로 만든 질문), category = 질문 유형 이름
 * - 예상 꼬리 질문: parentQuestionId = 그 질문. 면접 AI를 쓰는 면접에서는 추천되기 전까지 숨긴다(hidden)
 * - 채택한 실시간 꼬리 질문: source 'FOLLOW_UP', parentQuestionId 없음
 * "물었음"과 채택한 꼬리 질문은 **면접위원마다 따로다**(2026-11-27 사용자 결정). 그 사람의 질문 목록(처음 질문 또는 다시 만든 질문)에 그 사람의 표시만 붙인다.
 * employeeNo 를 주지 않으면 로그인한 사람
 */
const perPerson = (map, employeeNo, make) => {
  if (!map.has(employeeNo)) map.set(employeeNo, make())
  return map.get(employeeNo)
}
function expRoomQuestions(r, employeeNo = me().employeeNo) {
  const room = db.expRooms.get(r.interview_id)
  const live = !!expAgentOf(r)?.liveEnabled
  const asked = room?.asked.get(employeeNo)
  const revealed = room?.revealed.get(employeeNo)
  const st = (id) => asked?.get(id) || { asked: false, askedAtSeq: null }
  const out = []
  // 물었음 표시 · 보이게 된 예상 꼬리 질문은 목업 안의 열쇠로 둔다. 밖으로는 질문 ID(EQI)를 준다(2026-12-05)
  expQuestionsFor(r, employeeNo).questions.forEach((q) => {
    const key = `${r.interview_id}.q${q.id.split('-')[1]}`
    const id = eqi(key)
    out.push({ id, interviewId: r.interview_id, source: 'QUESTION_TYPE', category: q.typeName, priority: q.priority, intent: q.basis.length ? `참고한 지원자 정보: ${q.basis.join(', ')}` : '', text: q.text, orderNo: q.order, fallback: q.fallback, expected: false, hidden: false, parentQuestionId: null, persona: q.persona || null, ...st(key) })
    q.followUps.forEach((text, i) => {
      const fkey = `${key}.f${i + 1}`
      out.push({ id: eqi(fkey), interviewId: r.interview_id, source: 'FOLLOW_UP', category: '예상 꼬리 질문', intent: '', text, orderNo: i + 1, fallback: false, expected: true, hidden: live && !revealed?.has(fkey), parentQuestionId: id, persona: q.followPersonas?.[i] || null, ...st(fkey) })
    })
  })
  ;(room?.adopted.get(employeeNo) || []).forEach((q) => out.push({ ...q, id: eqi(q.id), ...st(q.id) }))
  return out
}
const lastUtteranceSeq = (room) => room.utterances.reduce((m, u) => Math.max(m, u.seq), 0)
/** 그 면접위원(사번)의 질문을 물었음으로 표시한다. atSeq 를 주지 않으면 지금까지 받아 적은 마지막 말(없으면 누른 순서) */
function markExpAsked(room, employeeNo, questionId, asked, atSeq) {
  const mine = perPerson(room.asked, employeeNo, () => new Map())
  if (!asked) return mine.set(questionId, { asked: false, askedAtSeq: null })
  const latest = [...mine.values()].reduce((m, x) => Math.max(m, x.askedAtSeq || 0), 0)
  return mine.set(questionId, { asked: true, askedAtSeq: atSeq ?? (lastUtteranceSeq(room) || latest + 1) })
}
/**
 * 경력의 새 묶음 · 처음 질문으로에서 내 물었음 표시를 정리한다(신입 ngDropAsked 와 같은 규칙). ids: 다시 만든 질문("질문 id" · "질문 id#f순번"). 없으면 준비된 질문 · 예상 꼬리 질문의 표시를 모두.
 * 채택한 꼬리 질문(추천)의 표시는 묶음이 바뀌어도 그대로 둔다(추천은 면접 방에 붙는다. DB experienced-db.md 6a)
 */
function expDropAsked(r, ids) {
  const mine = db.expRooms.get(r.interview_id)?.asked.get(me().employeeNo)
  if (!mine) return
  const qid = (k) => `${r.interview_id}.q${k.split('#f')[0].split('-')[1]}`
  const gone = (id) => {
    if (!ids) return /\.q\d+(\.f\d+)?$/.test(id)
    return ids.some((k) => (k.includes('#f') ? id === `${qid(k)}.f${Number(k.split('#f')[1]) + 1}` : id === qid(k) || id.startsWith(`${qid(k)}.f`)))
  }
  ;[...mine.keys()].forEach((id) => gone(id) && mine.delete(id))
}
/** 채택한 꼬리 질문을 그 면접위원의 질문 목록에 올린다(다른 면접위원의 목록에는 올라가지 않는다) */
function addExpQuestion(r, text, employeeNo = me().employeeNo) {
  const room = expRoomOf(r)
  const list = perPerson(room.adopted, employeeNo, () => [])
  const q = { id: `${r.interview_id}.a${employeeNo}-${list.length + 1}`, interviewId: r.interview_id, source: 'FOLLOW_UP', category: '꼬리 질문', intent: '', text, orderNo: list.length + 1, fallback: false, expected: false, hidden: false, parentQuestionId: null }
  list.push(q)
  return { ...q, asked: false, askedAtSeq: null }
}
/**
 * AI 리포트가 참고하는 질문(2026-11-27 사용자 결정: 면접 후 리포트는 모든 면접위원의 질문을 참고한다).
 * 면접위원마다 그 사람의 질문 목록(처음 질문 또는 다시 만든 질문 + 채택한 꼬리 질문)과 그 사람의 물었음 표시를 모은다.
 * questions: 서로 다른 질문의 수(같은 질문 유형에서 나온 것은 하나로 센다), asked: 한 사람이라도 물었다고 표시한 질문의 수
 */
function expReportBasis(r) {
  const room = db.expRooms.get(r.interview_id)
  const all = new Set()
  const askedAny = new Set()
  r.interviewers.forEach((v) => {
    const mine = room?.asked.get(v.employee_no)
    expQuestionsFor(r, v.employee_no).questions.forEach((q) => {
      const key = `q${q.id.split('-')[1]}`
      all.add(key)
      if (mine?.get(`${r.interview_id}.${key}`)?.asked) askedAny.add(key)
    })
    ;(room?.adopted.get(v.employee_no) || []).forEach((q) => {
      all.add(`a:${q.text}`)
      if (mine?.get(q.id)?.asked) askedAny.add(`a:${q.text}`)
    })
  })
  return { interviewers: r.interviewers.length, questions: all.size, asked: askedAny.size }
}

const expAgentOf = (r) => db.agents.find((a) => a.track === 'EXPERIENCED' && a.applicantType === expApplicantRef(r.applicant_id).applicantType && a.interviewType === r.interview_type)

/** 면접 일정: 두 파일을 평가위원조로 이어 조마다 한 줄로 만든다 */
// ---- 신입 면접 일정의 면접 종류(2026-12-03 사용자 결정): 인성 면접 · 직무 면접 둘로 고정. 면접 종류마다 조를 따로 짠다 ----
// 조는 "면접 종류 + 평가위원조"로 가린다(인성 A1과 직무 A1은 다른 조). 면접 종류는 일정 파일을 넣은 칸이 정한다(파일 안의 열이 아니다)
const NG_KINDS = NG.SCHEDULE_KINDS
const ngKindName = (type) => NG_KINDS.find((k) => k.code === type)?.name || type
const slotKey = (type, kind) => `${type}:${kind}`
/** 일정 파일의 줄. type 이 없으면 두 면접 종류를 모두 */
const schedRows = (type, kind) => (type ? [type] : NG_KINDS.map((k) => k.code)).flatMap((t) => db.newGradSchedule[slotKey(t, kind)]?.rows || [])
/** 화면이 보낸 면접 종류가 맞는지 본다 */
function ngKindOf(type) {
  if (!NG_KINDS.some((k) => k.code === type)) throw new ApiError(400, 'INTERVIEW_TYPE_INVALID', '면접 종류(인성 면접 · 직무 면접)를 골라 주세요.')
  return type
}
/** 조의 수정일: 화면에서 고친 때와 그 면접 종류의 일정 파일을 올린 때 가운데 늦은 쪽 */
function ngGroupStampOf(type, code) {
  const ups = NG.SCHEDULE_FILES.map((t) => db.newGradSchedule[slotKey(type, t.key)]).filter(Boolean).map((u) => ({ at: u.uploadedAt, by: u.uploadedBy }))
  const own = db.ngGroupStamp.get(slotKey(type, code))
  return [...ups, ...(own ? [own] : [])].sort((x, y) => String(y.at).localeCompare(String(x.at)))[0] || { at: null, by: '' }
}
/** 평가위원조 목록. type 을 주면 그 면접 종류의 조만, 없으면 인성 → 직무 순서로 모두 */
function scheduleGroups(type) {
  if (!type) return NG_KINDS.flatMap((k) => scheduleGroups(k.code))
  const apps = schedRows(type, 'APPLICANT')
  const mems = schedRows(type, 'INTERVIEWER')
  // 부문 · 직군 · 전공계열은 일정에 저장하지 않고 기본사항과 이어 읽는다(2026-12-05 사용자 결정). 기본사항에 없는 지원자는 비어 보인다
  const basic = new Map(ngRows('applicant').map((r) => [r.applicant_no, r]))
  // 화면에서 지원자와 면접위원을 모두 뺀 조도 남는다(ngGroupMeta 에 그 조의 날짜가 있다)
  const metaCodes = [...db.ngGroupMeta.keys()].filter((k) => k.startsWith(`${type}:`)).map((k) => k.slice(type.length + 1))
  const codes = [...new Set([...apps.map((r) => r.group_code), ...mems.map((r) => r.group_code), ...metaCodes])]
  return codes.map((code) => {
    const a = apps.filter((r) => r.group_code === code).sort((x, y) => x.order_no - y.order_no)
    const m = mems.filter((r) => r.group_code === code).sort((x, y) => x.employee_no.localeCompare(y.employee_no)) // 사번 순(평가위원번호는 저장하지 않는다)
    const meta = db.ngGroupMeta.get(slotKey(type, code))
    const date = a[0]?.interview_date || meta?.date || null
    const st = ngGroupStampOf(type, code)
    return {
      // 시간(오전 · 오후)은 조가 아니라 지원자마다의 값이라 조에 붙이지 않는다. 화면에 내지 않는다(2026-11-27 사용자 지시)
      interviewType: type, interviewTypeName: ngKindName(type), groupCode: code, date,
      // 면접일이 지난 조는 고칠 수 없다. 오늘의 조는 고칠 수 있다(2026-11-27 사용자 결정)
      locked: !!date && date < todayYmd(),
      applicants: a.map((r) => { const b = basic.get(r.applicant_no); return { order: r.order_no, applicantNo: r.applicant_no, name: r.name, applyDivision: b?.apply_division || '', jobCategory: b?.job_category || '', majorField: b?.major_field || '', known: !!b } }),
      interviewers: m.map((r) => ({ employeeNo: r.employee_no, name: r.name, department: r.department, knoxId: r.knox_id })),
      // 조의 수정일 · 고친 사람. 조를 고칠 때 이 값을 보내 그 사이에 다른 사람이 고쳤는지 본다(2026-12-05. DB new-grad-schedule-db.md 2.2)
      updatedAt: st.at, updatedBy: st.by,
    }
  }).sort((x, y) => String(x.date || '9').localeCompare(String(y.date || '9')) || x.groupCode.localeCompare(y.groupCode, 'ko', { numeric: true }))
}

// ---- 신입 면접 일정을 화면에서 고치기 ----
/** 면접위원으로 넣을 수 있는 사람: 일정 파일의 면접위원(사번마다 한 번) + 인사 정보(견본: 인사 정보 네 명과 처음부터 있는 면접위원 일곱 명). 등록된 사용자 목록은 쓰지 않는다 — 관리자 · 권한이 회수된 사람이 섞이고, 사용자 화면을 열었는지에 따라 결과가 달라진다(2026-11-27 전체 점검) */
function ngMemberPool() {
  const pool = new Map()
  schedRows(null, 'INTERVIEWER').forEach((r) => pool.has(r.employee_no) || pool.set(r.employee_no, { employeeNo: r.employee_no, name: r.name, department: r.department, knoxId: r.knox_id }))
  ;[...D.users.filter((u) => u.role === 'INTERVIEWER'), ...D.hrDirectory].forEach((u) => pool.has(u.employeeNo) || pool.set(u.employeeNo, { employeeNo: u.employeeNo, name: u.name, department: u.department, knoxId: '' }))
  return [...pool.values()]
}
/** 조에 넣을 수 있는 지원자: 지원자 목록(기본사항) + 일정 파일에만 있는 지원자 */
function ngApplicantPool() {
  const pool = new Map()
  ngRows('applicant').forEach((r) => pool.set(r.applicant_no, { applicantNo: r.applicant_no, name: r.name, applyDivision: r.apply_division, jobCategory: r.job_category, majorField: r.major_field }))
  schedRows(null, 'APPLICANT').forEach((r) => pool.has(r.applicant_no) || pool.set(r.applicant_no, { applicantNo: r.applicant_no, name: r.name, applyDivision: '', jobCategory: '', majorField: '' })) // 기본사항에 없는 지원자는 부문 · 직군 · 전공계열이 비어 있다
  return [...pool.values()]
}
/** 지원자 목록에는 있는데 어느 조에도 없는 지원자 */
/**
 * 조가 없는 지원자와, 그 사람이 조가 없는 면접 종류들. type 을 주면 그 면접 종류만 본다.
 * type 이 없으면(전체 보기. 2026-12-03 사용자 요청) 조가 하나라도 있는 면접 종류마다 본다(아직 올리지 않은 면접 종류 때문에 모두가 "조 없음"이 되지 않게)
 */
function ngUnassignedByKind(type) {
  const kinds = type ? [type] : NG_KINDS.map((k) => k.code).filter((k) => scheduleGroups(k).length)
  const inGroup = new Map(kinds.map((k) => [k, new Set(scheduleGroups(k).flatMap((g) => g.applicants.map((a) => a.applicantNo)))]))
  return ngRows('applicant').map((r) => ({ row: r, kinds: kinds.filter((k) => !inGroup.get(k).has(r.applicant_no)) })).filter((x) => x.kinds.length)
}
/**
 * 조 하나의 면접위원과 지원자를 바꾼다. body: { interviewers: [{ employeeNo }], applicants: [접수번호](순번대로) }
 * - 면접일이 지난 조는 고칠 수 없다(오늘의 조는 된다). 지난 조에 있는 지원자를 데려올 수도 없다.
 * - 위원장 · 위원 구분은 없다(2026-11-27 사용자 지시). 파일의 구분 칸은 있던 값을 그대로 두고, 화면에서 넣은 사람은 빈칸이다.
 * - 올린 두 파일의 줄을 고친다(다시 내려받으면 고친 내용이 나온다). 파일을 다시 올리면 새 파일의 내용으로 바뀐다.
 */
function saveNgGroup(type, code, body) {
  const groups = scheduleGroups(type) // 같은 면접 종류의 조 안에서만 지원자를 옮긴다
  const g = groups.find((x) => x.groupCode === code)
  if (!g) throw new ApiError(404, 'GROUP_NOT_FOUND', '조를 찾을 수 없습니다.')
  if (g.locked) throw new ApiError(409, 'SCHEDULE_LOCKED', '면접일이 지난 조는 고칠 수 없습니다.')
  // 화면이 읽은 조의 수정일이 지금과 다르면(그 사이에 다른 사람이 고쳤다) 받지 않는다. 다른 조에서 지원자를 데려오면 그 조의 수정일도 본다(2026-12-05. DB 2.2 · 2.3)
  const changed = () => new ApiError(409, 'SCHEDULE_CHANGED', '다른 사람이 먼저 고쳤습니다. 다시 읽어 주세요.')
  if (body.updatedAt !== undefined && String(body.updatedAt || '') !== String(g.updatedAt || '')) throw changed()
  const members = Array.isArray(body.interviewers) ? body.interviewers : []
  const applicants = Array.isArray(body.applicants) ? body.applicants.map(String) : []
  if (new Set(members.map((m) => m.employeeNo)).size !== members.length) throw new ApiError(400, 'VALIDATION', '같은 면접위원이 두 번 들어 있습니다.')
  if (new Set(applicants).size !== applicants.length) throw new ApiError(400, 'VALIDATION', '같은 지원자가 두 번 들어 있습니다.')
  const memberPool = new Map(ngMemberPool().map((p) => [p.employeeNo, p]))
  const applicantPool = new Map(ngApplicantPool().map((p) => [p.applicantNo, p]))
  if (members.some((m) => !memberPool.has(m.employeeNo))) throw new ApiError(400, 'MEMBER_NOT_FOUND', '찾을 수 없는 면접위원이 있습니다.')
  if (applicants.some((no) => !applicantPool.has(no))) throw new ApiError(400, 'APPLICANT_NOT_FOUND', '찾을 수 없는 지원자가 있습니다.')
  const where = new Map(groups.flatMap((x) => x.applicants.map((a) => [a.applicantNo, x])))
  if (applicants.some((no) => where.get(no) && where.get(no).groupCode !== code && where.get(no).locked)) throw new ApiError(409, 'SCHEDULE_LOCKED', '면접일이 지난 조의 지원자는 옮길 수 없습니다.')
  // 지원자를 데려오는 조: 화면이 보낸 그 조의 수정일(sourceUpdatedAt: { 조: 수정일 })과 지금이 다르면 받지 않는다
  const sources = [...new Set(applicants.map((no) => where.get(no)).filter((x) => x && x.groupCode !== code))]
  const sent = body.sourceUpdatedAt || {}
  if (body.updatedAt !== undefined && sources.some((x) => String(sent[x.groupCode] || '') !== String(x.updatedAt || ''))) throw changed()

  db.ngGroupMeta.set(slotKey(type, code), { date: g.date })
  // 이 조와 지원자를 데려온 조의 수정일 · 고친 사람을 바꾼다
  const now = { at: new Date().toISOString(), by: me().name }
  ;[code, ...sources.map((x) => x.groupCode)].forEach((c) => db.ngGroupStamp.set(slotKey(type, c), now))
  const fileOf = (kind) => db.newGradSchedule[slotKey(type, kind)] || { fileName: '화면에서 만듦', rows: [], uploadedAt: now.at, uploadedBy: now.by }
  // 면접위원 파일: 이 조의 줄을 새로 쓴다
  const mf = fileOf('INTERVIEWER')
  // 사번 · 녹스아이디만 저장한다(이름 · 부서는 사내 유저 표에서 읽는 값. 2026-12-05 사용자 결정). 조 안은 사번 순
  const memberRows = [
    ...mf.rows.filter((r) => r.group_code !== code),
    ...members.map((m) => {
      const p = memberPool.get(m.employeeNo)
      return { no: 0, interview_type: type, group_code: code, employee_no: p.employeeNo, name: p.name, department: p.department, knox_id: p.knoxId || '' }
    }),
  ].sort((x, y) => x.group_code.localeCompare(y.group_code, 'ko', { numeric: true }) || x.employee_no.localeCompare(y.employee_no)).map((r, i) => ({ ...r, no: i + 1 }))
  db.newGradSchedule[slotKey(type, 'INTERVIEWER')] = { ...mf, rows: memberRows }
  // 지원자 일정 파일: 이 조의 줄을 새로 쓰고, 다른 조에서 데려온 지원자는 그 조에서 뺀 뒤 그 조의 순번을 다시 매긴다
  const af = fileOf('APPLICANT')
  const moved = new Set(applicants)
  // 시간(오전 · 오후)은 지원자의 값이다. 조를 옮겨도 그 지원자의 값을 그대로 둔다(화면에서 처음 넣은 지원자는 빈칸)
  const halfOf = new Map(af.rows.map((r) => [r.applicant_no, r.half || '']))
  const rest = af.rows.filter((r) => r.group_code !== code && !moved.has(r.applicant_no)).sort((x, y) => x.group_code.localeCompare(y.group_code, 'ko', { numeric: true }) || x.order_no - y.order_no)
  const reorder = new Map()
  const others = rest.map((r) => {
    const n = (reorder.get(r.group_code) || 0) + 1
    reorder.set(r.group_code, n)
    return { ...r, order_no: n }
  })
  const mine = applicants.map((no, i) => {
    const p = applicantPool.get(no)
    return { no: 0, interview_type: type, name: p.name, applicant_no: no, group_code: code, order_no: i + 1, interview_date: g.date || '', half: halfOf.get(no) || '' }
  })
  const applicantRows = [...others, ...mine].sort((x, y) => String(x.interview_date || '9').localeCompare(String(y.interview_date || '9')) || x.group_code.localeCompare(y.group_code, 'ko', { numeric: true }) || x.order_no - y.order_no).map((r, i) => ({ ...r, no: i + 1 }))
  db.newGradSchedule[slotKey(type, 'APPLICANT')] = { ...af, rows: applicantRows }
}

/** 경력 지원자 정보(테이블 7개 + 면접 일정)를 견본으로 채우고 작업 견본을 다시 정한다. by: 가져온 사람 */
/**
 * 경력 불러오기(2026-12-05 사용자 결정 "새 지원자만 받음". DB experienced-db.md 2절 2번).
 * - 뷰의 지원자ID를 우리 기본사항과 견주어 우리 쪽에 없는 지원자만 일곱 표와 첨부파일 목록에 넣는다. 이미 있는 지원자는 다시 받지 않는다(채용 시스템에서 나중에 고친 내용은 들어오지 않는다).
 * - 뷰에 오지 않은 지원자도 지우지 않는다. 유형은 새로 받을 때 한 번 정한다(expTypeFrom).
 * - 뷰에 있던 지원자마다 결과를 남긴다: NEW(새로 받음) · EXISTS(이미 있어 건너뜀).
 * - 면접 일정은 불러올 때마다 새로 받는다. 면접일이 지난 지원자의 일정 · 면접 방은 그대로 둔다. 면접 키(EIV)는 면접ID마다 처음 받을 때 만든다
 */
function expSync(by) {
  db.expViewRound += 1
  const inView = (id) => db.expViewRound > 1 || Number(String(id).slice(-4)) <= EXP_FIRST_VIEW
  const view = Object.fromEntries(EX.EXP_TABLES.map((t) => [t.key, EX.expSampleRows(t.key).filter((r) => inView(r.applicant_id))]))
  const have = new Set(exAll('exp_applicant').map((r) => r.applicant_id))
  const fresh = new Set(view.exp_applicant.filter((r) => !have.has(r.applicant_id)).map((r) => r.applicant_id))
  const typeOf = new Map([...fresh].map((id) => [id, expTypeFrom(view.exp_education.filter((e) => e.applicant_id === id), view.exp_work_career.filter((w) => w.applicant_id === id))]))
  EX.EXP_TABLES.filter((t) => t.key !== 'exp_interview').forEach((t) => {
    const add = view[t.key].filter((r) => fresh.has(r.applicant_id)).map((r) => (t.key === 'exp_applicant' ? { ...r, applicant_type: typeOf.get(r.applicant_id) } : t.key === 'exp_attachment' && db.expViewRound > 1 ? { ...r, received_at: Date.now() } : r))
    db.expTables[t.key] = [...exAll(t.key), ...add]
  })
  // 면접 일정: 새로 받되 면접일이 지난 지원자의 줄은 그대로 둔다. 우리 쪽에 있는 지원자의 일정만 받는다
  const known = new Set(exAll('exp_applicant').map((r) => r.applicant_id))
  const closed = new Set([...have].filter((id) => applicantClosed('EXPERIENCED', id).closed))
  const closedInterviews = new Set(exAll('exp_interview').filter((r) => closed.has(r.applicant_id)).map((r) => r.interview_id))
  const keyOf = (no) => {
    if (!db.expIvKey.has(no)) db.expIvKey.set(no, newId('EIV'))
    return db.expIvKey.get(no)
  }
  db.expTables.exp_interview = keepClosedRows(view.exp_interview.filter((r) => known.has(r.applicant_id)), exAll('exp_interview'), 'applicant_id', closed).rows.map((r) => (r.interview_id ? r : { interview_id: keyOf(r.schedule_number), ...r }))
  const results = view.exp_applicant.map((r) => ({ applicantId: r.applicant_id, name: r.name, result: fresh.has(r.applicant_id) ? 'NEW' : 'EXISTS', applicantType: fresh.has(r.applicant_id) ? typeOf.get(r.applicant_id) : null }))
  db.expApplicantSync = {
    at: new Date().toISOString(), by, applicants: exRows('exp_applicant').length, added: fresh.size, skipped: results.length - fresh.size,
    untyped: [...typeOf.values()].filter((t) => !t).length, interviews: exRows('exp_interview').length, results,
  }
  const oldJobs = db.expJobs || new Map()
  // 시작했거나 끝낸 면접의 방(받아 적은 대화 · 물었음 · 끝난 때)도 그대로 둔다. 다시 가져왔다고 오늘 한 면접이 "예정"으로 돌아가면 안 된다(2026-11-27 전체 점검)
  const usedRooms = new Set([...db.expRooms].filter(([, room]) => room.startedAt || room.endedAt).map(([interviewId]) => interviewId))
  db.expRooms = new Map([...db.expRooms].filter(([interviewId]) => closedInterviews.has(interviewId) || usedRooms.has(interviewId)))
  // 이미 있는 지원자의 첨부파일은 다시 받지 않으므로 다시 추출한 기록도 그대로 둔다
  // 리포트 · 메일 작업: 전부터 있던 면접은 그대로 두고, 새로 들어온 면접만 새로 만든다
  db.expJobs = buildExpJobs(Date.now())
  oldJobs.forEach((job, interviewId) => db.expJobs.has(interviewId) && db.expJobs.set(interviewId, job))
  syncGrants()
}
/**
 * 목업 전용: 면접위원으로 바로 로그인해도 볼 것이 있도록, 일정이 하나도 없으면 관리자가 올리고 가져온 것처럼 견본을 넣는다.
 * 실제로는 관리자가 일정 파일을 올리고(신입) 지원자 정보를 가져와야(경력) 면접위원에게 보인다.
 */
// ---- 신입 채용 시즌(2026-12-03 사용자 결정) ----
// 목업은 시즌마다 신입 데이터를 따로 들고, 요청이 온 시즌의 것을 db 에 펼쳐서(activateSeason) 지금까지의 신입 코드를 그대로 쓴다.
// 실제로는 모든 신입 표에 시즌 번호(recruitment_id)가 있고 요청의 시즌 번호로 거른다(DB 설계 3.40).
const NG_SEASON_KEYS = ['newGradTables', 'newGradSchedule', 'ngGroupMeta', 'ngGroupStamp', 'ngScheduleRev', 'ngRegenPlan', 'ngMyQuestions', 'ngAsked', 'ngDeletedApplicants', 'ngDeletedSchedule']
const NG_SEASON_MAPS = ['questionJobs', 'frozenQuestions', 'partialRegen'] // 경력과 함께 쓰는 기록. NEW_GRAD: 로 시작하는 것만 시즌을 따라간다
const freshSeasonData = () => ({ newGradTables: {}, newGradSchedule: {}, ngGroupMeta: new Map(), ngGroupStamp: new Map(), ngScheduleRev: 1, ngRegenPlan: null, ngMyQuestions: new Map(), ngAsked: new Map(), ngDeletedApplicants: [], ngDeletedSchedule: { groups: [], applicants: [], interviewers: [] }, maps: {} })
/** 그 시즌의 데이터를 db 에 펼친다(앞의 시즌 것은 따로 넣어 둔다) */
function activateSeason(id) {
  if (id == null || db.ngActive === id) return
  if (db.ngActive != null) {
    const out = { maps: {} }
    NG_SEASON_KEYS.forEach((k) => (out[k] = db[k]))
    NG_SEASON_MAPS.forEach((m) => {
      out.maps[m] = [...db[m].entries()].filter(([k]) => k.startsWith('NEW_GRAD:'))
      out.maps[m].forEach(([k]) => db[m].delete(k))
    })
    db.ngSeasonData.set(db.ngActive, out)
  }
  const s = db.ngSeasonData.get(id) || freshSeasonData()
  NG_SEASON_KEYS.forEach((k) => (db[k] = s[k]))
  NG_SEASON_MAPS.forEach((m) => (s.maps[m] || []).forEach(([k, v]) => db[m].set(k, v)))
  db.ngSeasonData.delete(id)
  db.ngActive = id
}
/** 잠깐 그 시즌으로 바꿔 fn 을 하고 되돌린다 */
function withSeason(id, fn) {
  const before = db.ngActive
  activateSeason(id)
  try {
    return fn()
  } finally {
    activateSeason(before)
  }
}
const liveSeasons = () => db.ngSeasons.filter((s) => !s.isDeleted)
// 마감하지 않은 시즌(준비 중 · 진행 중). 자동 마감 · 기본 시즌 · 면접위원 화면 · 권한 계산이 본다
const openSeasons = () => liveSeasons().filter((s) => s.status !== 'CLOSED')
/** 시즌 주소가 없는 요청(에이전트 화면 등)이 쓰는 시즌: 가장 최근에 만든 진행 중 시즌 */
const defaultSeasonId = () => openSeasons().sort((a, b) => b.id.localeCompare(a.id))[0]?.id ?? null
const HALF = { H1: '상반기', H2: '하반기' }
/** 지난 시즌의 견본 데이터: 지원자 여덟 정보와 일정 네 칸. 면접일은 shift 일 옮긴다(7의 배수라 요일이 같다). 지원자의 유형은 시즌의 유형이다 */
function pastSeasonData(shift, at, admin, applicantType) {
  const past = freshSeasonData()
  NG.APPLICANT_TABLES.forEach((t) => { past.newGradTables[t.key] = { fileName: `${t.name}.xlsx`, rows: seasonSampleRows(t.key, applicantType), uploadedAt: at, uploadedBy: admin } })
  NG_KINDS.forEach((k) => {
    const short = k.name.replace(' 면접', '')
    past.newGradSchedule[slotKey(k.code, 'APPLICANT')] = { fileName: `면접일정_${short}_지원자.xlsx`, rows: NG.scheduleApplicantRows(k.code).map((r) => ({ ...r, interview_date: r.interview_date ? ymdAdd(r.interview_date, shift) : r.interview_date })), uploadedAt: at, uploadedBy: admin }
    past.newGradSchedule[slotKey(k.code, 'INTERVIEWER')] = { fileName: `면접일정_${short}_면접위원.xlsx`, rows: NG.scheduleInterviewerRows(k.code), uploadedAt: at, uploadedBy: admin }
  })
  return past
}
/**
 * 처음 한 번: 견본 시즌 셋(2026-12-03).
 *  1 지난 상반기: 면접일을 26주 앞으로 옮긴 견본. 마지막 면접일 다음 날 자동 마감, 마감 후 30일이 지나 목록에서 빠진다(주소로는 열린다)
 *  2 이번 하반기: 진행 중. 지금 db 에 있는 신입 데이터(면접위원 화면의 조도 이 시즌)
 *  3 하반기 인턴 채용(2026-12-14 전 이름 "하반기 추가 채용"): 면접일을 3주 앞으로 옮긴 견본. 자동 마감했고 아직 30일이 안 되어 목록에 "마감"으로 보인다
 * 1 · 3 은 진행 중으로 넣고 autoCloseSeasons 가 마감한다(마감 일시 = 마지막 면접일 다음 날 0시, 마감한 사람 없음)
 */
function ensureSeasons() {
  if (db.ngSeasons.length) return
  const admin = db.users.find((u) => u.role === 'ADMIN')?.name || ''
  const base = { isDeleted: false, deletedAt: null, deletedBy: null, status: 'OPEN', closedAt: null, createdBy: admin, updatedBy: admin }
  // 시즌 ID는 NGR + 만든 날짜 + 신입용 시퀀스 번호(2026-12-05 DB 설계에 맞춤)
  const [past, cur, extra] = [newId('NGR', '2026-03-02'), newId('NGR', '2026-09-01'), newId('NGR', '2026-09-15')]
  // 시즌마다 유형이 하나다(2026-12-14). 견본: 상반기 · 하반기는 공채, 하반기 추가는 인턴(임의). 이름도 등록 팝업이 채우는 모양으로 바꿨다
  db.ngSeasons.push({ ...base, id: past, name: '2026년 상반기 신입 공채 채용', year: 2026, half: 'H1', applicantType: 'OPEN', createdAt: '2026-03-02T09:00:00', updatedAt: '2026-05-20T10:00:00' })
  // 지금 시즌은 지원자 파일을 올리기 전이라 준비 중이다(2026-12-05). 면접위원 견본을 채우면(seedForInterviewer) 진행 중이 된다
  db.ngSeasons.push({ ...base, id: cur, status: 'READY', name: '2026년 하반기 신입 공채 채용', year: 2026, half: 'H2', applicantType: 'OPEN', createdAt: '2026-09-01T09:00:00', updatedAt: '2026-09-01T09:00:00' })
  db.ngSeasons.push({ ...base, id: extra, name: '2026년 하반기 신입 인턴 채용', year: 2026, half: 'H2', applicantType: 'INTERN', createdAt: '2026-09-15T09:00:00', updatedAt: '2026-10-20T10:00:00' })
  db.ngActive = cur
  db.ngSeasonData.set(past, pastSeasonData(-182, '2026-05-20T10:00:00', admin, 'OPEN'))
  db.ngSeasonData.set(extra, pastSeasonData(-21, '2026-10-20T10:00:00', admin, 'INTERN'))
  autoCloseSeasons()
}
/** 시즌의 마지막 면접일(인성 · 직무 합쳐서). 일정이 없으면 null */
const seasonLastDate = (s) => withSeason(s.id, () => scheduleGroups().map((g) => g.date).filter(Boolean).sort().pop() || null)
/**
 * 자동 마감(2026-12-03 사용자 결정 "마지막 면접일 기준 다음날 마감으로 상태값이 변하고"): 마지막 면접일이 오늘보다 앞인 진행 중 시즌을 마감한다.
 * 마감 일시 = 마지막 면접일 다음 날 0시, 수정아이디 = 없음(null 이면 자동 마감. 마감한 사람 칸은 따로 두지 않는다). 일정이 없는 시즌은 마감하지 않는다. 준비 중인 시즌도 같다.
 * 실제로는 매일 0시의 자동 작업이 한다. 목업은 요청이 올 때마다 본다
 */
function autoCloseSeasons() {
  const today = todayYmd()
  let closed = false
  for (const s of openSeasons()) {
    const last = seasonLastDate(s)
    if (!last || last >= today) continue
    const at = `${ymdAdd(last, 1)}T00:00:00`
    Object.assign(s, { status: 'CLOSED', closedAt: at, updatedAt: at, updatedBy: null })
    withSeason(s.id, () => { db.ngRegenPlan = null }) // 예약해 둔 "모두 다시 만들기"는 없앤다(손으로 마감할 때와 같다)
    closed = true
  }
  if (closed) syncGrants()
}
/**
 * 마감 후 30일이 지나면 채용 시즌 목록에서 빠진다(2026-12-03 사용자 결정). 마감한 날 + 30일까지 보이고 그다음 날부터 빠진다.
 * 지우기(삭제 표시)와 달리 데이터는 그대로이고 주소로는 열린다(보기만). 손으로 마감한 시즌도 같다
 */
const LIST_DAYS_AFTER_CLOSE = 30
const ymdOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const listUntil = (s) => (s.status === 'CLOSED' && s.closedAt ? ymdAdd(ymdOf(s.closedAt), LIST_DAYS_AFTER_CLOSE) : null)
const listed = (s) => !listUntil(s) || todayYmd() <= listUntil(s)
// 마감한 사람은 수정아이디(updatedBy)로 본다(2026-12-05 사용자 결정. 마감한 뒤에는 고칠 수 없어 수정아이디가 곧 마감한 사람이다). 비었으면 자동 마감
const seasonView = (s) => ({ id: s.id, name: s.name, year: s.year, half: s.half, halfName: HALF[s.half] || '', applicantType: s.applicantType, status: s.status, closedAt: s.closedAt, autoClosed: s.status === 'CLOSED' && !s.updatedBy, listUntil: listUntil(s), createdAt: s.createdAt, createdBy: s.createdBy, updatedAt: s.updatedAt, updatedBy: s.updatedBy })
/** 목록 · 시즌 화면 머리에 보일 것: 지원자 수(유형), 조 · 면접위원 수, 면접 기간, 면접이 남은 지원자 수(지울 때 알린다) */
function seasonSummary(s) {
  return withSeason(s.id, () => {
    const rows = ngRows('applicant')
    const groups = scheduleGroups()
    const dates = groups.map((g) => g.date).filter(Boolean).sort()
    const today = todayYmd()
    return {
      ...seasonView(s),
      applicants: rows.length,
      groups: groups.length,
      interviewers: new Set(groups.flatMap((g) => g.interviewers.map((m) => m.employeeNo))).size,
      firstDate: dates[0] || null,
      lastDate: dates[dates.length - 1] || null,
      upcomingApplicants: new Set(groups.filter((g) => g.date && g.date >= today).flatMap((g) => g.applicants.map((a) => a.applicantNo))).size,
    }
  })
}
const seasonOf = (id) => {
  const s = db.ngSeasons.find((x) => x.id === String(id) && !x.isDeleted)
  if (!s) throw new ApiError(404, 'SEASON_NOT_FOUND', '채용 시즌을 찾을 수 없습니다. 지워졌을 수 있습니다. 목록을 새로 읽어 주세요.')
  return s
}
function createSeason(body) {
  const name = txt(body?.name)
  const year = Number(body?.year)
  const half = String(body?.half || '')
  if (!name) throw new ApiError(400, 'SEASON_NAME_REQUIRED', '채용 시즌 이름을 적어 주세요.')
  if (name.length > 60) throw new ApiError(400, 'SEASON_NAME_TOO_LONG', '채용 시즌 이름은 60자까지 적을 수 있습니다.')
  if (!(year >= 2000 && year <= 2100)) throw new ApiError(400, 'SEASON_YEAR_INVALID', '연도를 골라 주세요.')
  if (!HALF[half]) throw new ApiError(400, 'SEASON_HALF_INVALID', '상반기 · 하반기를 골라 주세요.')
  // 유형 하나(2026-12-14 사용자 결정 "중복선택이 불가하게"). 신입 유형이어야 한다. 사용을 끈 유형인지는 실제 서버가 코드 표로 본다(목업은 보지 않는다)
  const applicantType = String(body?.applicantType || '')
  if (!NG_TYPES.includes(applicantType)) throw new ApiError(400, 'SEASON_TYPE_INVALID', '유형을 골라 주세요.')
  const same = liveSeasons().find((s) => s.name === name)
  if (same) throw new ApiError(409, 'SEASON_NAME_TAKEN', listed(same) ? `"${name}"은 이미 있는 채용 시즌 이름입니다. 다른 이름을 적어 주세요.` : `"${name}"은 목록에서 빠진 지난 채용 시즌(마감 후 30일이 지남)의 이름입니다. 다른 이름을 적어 주세요.`)
  const now = new Date().toISOString()
  // 처음 상태는 준비 중(2026-12-05 사용자 결정). 지원자 파일을 처음 올리면 진행 중이 된다
  const s = { id: newId('NGR'), name, year, half, applicantType, status: 'READY', closedAt: null, isDeleted: false, deletedAt: null, deletedBy: null, createdAt: now, createdBy: me().name, updatedAt: now, updatedBy: me().name }
  db.ngSeasons.push(s)
  return s
}
/**
 * 시즌 지우기: 실제로 지우지 않는다. 시즌에만 삭제 유무 Y · 삭제일을 적고, 그 아래의 지원자 · 면접 일정 · 질문 · 사전 리포트 줄은 그대로 둔다.
 * 읽는 곳은 모두 지우지 않은 시즌을 거쳐 읽으므로 함께 안 보이게 된다(목록 · 두 탭 · 면접위원 화면 · 권한 계산). 면접위원이 이미 받은 권한은 만료일까지 그대로 둔다
 */
function deleteSeason(s) {
  const now = new Date().toISOString()
  Object.assign(s, { isDeleted: true, deletedAt: now, deletedBy: me().name, updatedAt: now, updatedBy: me().name })
  syncGrants()
}

function seedForInterviewer() {
  // 견본은 기본 시즌(가장 최근의 진행 중 시즌)에 채운다
  const id = defaultSeasonId()
  if (id != null && db.ngActive !== id) return withSeason(id, seedForInterviewer)
  const admin = db.users.find((u) => u.role === 'ADMIN')?.name || ''
  if (!db.ngDeletedApplicants.length && !Object.keys(db.newGradSchedule).length) {
    const at = new Date().toISOString()
    NG_KINDS.forEach((k) => {
      const short = k.name.replace(' 면접', '')
      db.newGradSchedule[slotKey(k.code, 'APPLICANT')] = { fileName: `면접일정_${short}_지원자.xlsx`, rows: NG.scheduleApplicantRows(k.code), uploadedAt: at, uploadedBy: admin }
      db.newGradSchedule[slotKey(k.code, 'INTERVIEWER')] = { fileName: `면접일정_${short}_면접위원.xlsx`, rows: NG.scheduleInterviewerRows(k.code), uploadedAt: at, uploadedBy: admin }
    })
  }
  if (!db.ngDeletedApplicants.length && !NG.APPLICANT_TABLES.some((t) => db.newGradTables[t.key])) {
    const at = new Date().toISOString()
    const typ = db.ngSeasons.find((x) => x.id === db.ngActive)?.applicantType || 'OPEN'
    NG.APPLICANT_TABLES.forEach((t) => { db.newGradTables[t.key] = { fileName: `${t.name}.xlsx`, rows: seasonSampleRows(t.key, typ), uploadedAt: at, uploadedBy: admin } })
    // 지원자 파일을 올린 것과 같으므로 준비 중이면 진행 중이 된다(2026-12-05)
    const sn = db.ngSeasons.find((x) => x.id === db.ngActive)
    if (sn?.status === 'READY') sn.status = 'OPEN'
  }
  if (!exRows('exp_applicant').length) expSync(admin)
}

// ---- 면접위원 > 신입 조 면접: 지원자의 사전 리포트와 질문(견본) ----
const ngMyQuestionKey = (code, applicantNo, interviewType) => `${code}:${applicantNo}:${interviewType}:${me().employeeNo}`
/** 내 물었음 표시(그 조 전체). 없으면 만든다 */
const ngAskedOf = (type, code) => {
  const k = `${type}:${code}:${me().employeeNo}`
  if (!db.ngAsked.has(k)) db.ngAsked.set(k, {})
  return db.ngAsked.get(k)
}
const ngAskedView = (type, code) => ({ items: Object.fromEntries(Object.entries(ngAskedOf(type, code)).map(([no, m]) => [no, Object.keys(m)]).filter(([, ks]) => ks.length)) })
/**
 * 새 묶음 · 처음 질문으로에서 내 표시를 정리한다. ids 를 주면 그 질문(다시 만든 것)의 표시만 지우고 나머지(그대로 옮겨 적은 질문)는 남긴다. 안 주면 그 지원자의 표시를 모두 지운다.
 * 질문 id 를 주면 그 질문과 꼬리 질문 모두, "질문 id#f순번"을 주면 그 꼬리 질문만
 */
function ngDropAsked(type, code, no, ids) {
  const all = ngAskedOf(type, code)
  if (!ids) return delete all[no]
  const m = all[no] || {}
  ids.forEach((k) => {
    if (k.includes('#f')) delete m[k.replace('#f', '#')]
    else Object.keys(m).forEach((x) => (x === k || x.startsWith(`${k}#`)) && delete m[x])
  })
}
/** 조 면접에서 지원자 한 명의 사전 리포트와 질문. 내가 질문을 다시 만들었으면 그 질문과 기록(regen)을 준다 */
function ngApplicantView(type, code, no) {
  const g = myGroup(type, code)
  const row = g.applicants.find((x) => x.applicantNo === no)
  if (!row) throw new ApiError(404, 'GROUP_APPLICANT_NOT_FOUND', '이 조의 지원자가 아닙니다.')
  const info = ngRows('applicant').find((r) => r.applicant_no === no)
  const applicantType = info?.applicant_type || 'OPEN'
  return {
    applicant: { ...row, applicantType, finalEducation: info?.final_education || '' },
    brief: ngBrief(no),
    // 그 조의 면접 종류의 질문만 준다(2026-12-03: 인성 조에서는 인성 면접, 직무 조에서는 직무 면접). 쓰다가 끈 면접 종류는 이미 만든 질문을 보여 준다
    interviews: kindsFor('NEW_GRAD', applicantType).filter((interviewType) => interviewType === g.interviewType).map((interviewType) => {
      const a = db.agents.find((x) => x.track === 'NEW_GRAD' && x.applicantType === applicantType && x.interviewType === interviewType)
      const agent = agentBrief(a)
      const interviewTypeName = a ? a.name : kindName('NEW_GRAD', applicantType, interviewType)
      if (!a || (!a.enabled && !a.everUsed)) return { interviewType, interviewTypeName, agent, questions: [], regen: null, note: '' }
      const mine = db.ngMyQuestions.get(ngMyQuestionKey(code, no, interviewType))
      // 처음 질문: 관리자 화면(신입 > 지원자 · 질문)의 생성 결과와 같은 것이다
      const qset = questionSet('NEW_GRAD', no, applicantType, interviewType)
      if (!mine) return { interviewType, interviewTypeName, agent, questions: qset.questions, regen: null, note: questionNote(qset) }
      // 다시 만든 질문: 처음 질문이 바탕이고, 내가 고쳐 만든 질문 · 꼬리 질문만 바뀐다. 페르소나는 다시 만든 질문마다 따로다(2026-12-09).
      // 페르소나를 꺼도 이미 만든 질문의 표현 · 배지는 그대로다(2026-12-04 DB 대조 점검 C-5)
      return {
        interviewType, interviewTypeName, agent,
        note: '',
        questions: applyMyPicks(qset.questions, mine.done, Number(no.slice(-2)) || 0, prepSetting(a).maxFollowUps),
        regen: myRegenBrief(mine),
      }
    }),
  }
}
/**
 * 면접위원의 다시 만들기 요청 값. questionIds 가 비면 400 QUESTION_REQUIRED, personaId 가 사용 중인 페르소나가 아니면 400 PERSONA_NOT_AVAILABLE.
 * personaId 를 주지 않거나 null 이면 "페르소나 없이"다(전에 있던 400 PERSONA_REQUIRED 는 2026-12-09 없앴다)
 */
function myRegenInput(body) {
  const ids = Array.isArray(body?.questionIds) ? [...new Set(body.questionIds.map(String))] : []
  if (!ids.length) throw new ApiError(400, 'QUESTION_REQUIRED', '다시 만들 질문을 골라 주세요.')
  const personaId = body?.personaId == null ? null : String(body.personaId)
  if (personaId != null && !db.personas.some((p) => p.id === personaId && p.enabled)) throw new ApiError(400, 'PERSONA_NOT_AVAILABLE', '쓸 수 없는 페르소나입니다.')
  return { ids, personaId }
}
/** 질문 · 꼬리 질문 하나에 붙는 페르소나(이름과 배지 색 코드). 페르소나 없이 다시 만들었으면 null */
function personaBrief(id) {
  const p = id ? db.personas.find((x) => x.id === id) : null
  return p ? { id: p.id, name: p.name, tone: p.tone } : null
}
/** "내가 다시 만든 질문" 띠에 쓰는 기록: 마지막으로 만든 때, 만든 횟수, 지금 다시 만든 질문 수(mains)와 따로 다시 만든 꼬리 질문 수(follows. 질문과 함께 새로 나온 꼬리 질문은 세지 않는다) */
function myRegenBrief(mine) {
  const keys = Object.keys(mine.done)
  return { at: mine.at, round: mine.round, mains: keys.filter((k) => !k.includes('#f')).length, follows: keys.filter((k) => k.includes('#f')).length }
}
/** 다시 만들기 요청 하나를 내 기록에 더한다. ids: 고른 질문("질문 id") · 꼬리 질문("질문 id#f순번"), personaId: 고른 페르소나(없이면 null) */
function addMyPicks(prev, ids, personaId) {
  const mains = ids.filter((k) => !k.includes('#f'))
  const follows = ids.filter((k) => k.includes('#f') && !mains.includes(k.split('#f')[0]))
  const done = { ...(prev?.done || {}) }
  ;[...mains, ...follows].forEach((k) => {
    done[k] = { count: (done[k]?.count || 0) + 1, personaId }
    // 질문을 다시 만들면 그 꼬리 질문도 새로 나오므로 꼬리 질문 따로의 기록은 지운다
    if (!k.includes('#f')) Object.keys(done).forEach((x) => x.startsWith(`${k}#f`) && delete done[x])
  })
  return { at: new Date().toISOString(), round: (prev?.round || 0) + 1, done }
}
/**
 * 면접위원이 조 준비 · 경력 사전 리포트에서 고른 질문 · 예상 꼬리 질문만 다시 만든 것을 입힌다(관리자의 applyPartial 과 같은 흉내. 기다리는 동안은 요청이 끝나지 않는다).
 * done: { 질문 id 또는 "질문 id#f순번": { count, personaId } }. 다시 만든 질문에는 regenerated · persona 를 붙인다(2026-12-09).
 * 꼬리 질문의 followRegenerated · followPersonas 는 **다시 만든 꼬리 질문 모두**에 붙인다(2026-12-09 사용자 결정 "시안 ①"): 질문과 함께 새로 나온 꼬리 질문에는 그 질문의 페르소나를,
 * 따로 다시 만든 꼬리 질문에는 그때 고른 페르소나를 붙인다. 페르소나의 표현은 질문 문장(PERSONA_REWRITE)과 꼬리 질문 문장(PERSONA_FOLLOWUPS) 모두에 입힌다(흉내).
 * 띠의 "꼬리 질문 n개"(regen.follows)는 전처럼 따로 다시 만든 꼬리 질문만 센다(myRegenBrief)
 */
function applyMyPicks(questions, done, seed, maxFollowUps) {
  const L = GENERIC_FOLLOWUPS.length
  const used = new Set(questions.flatMap((q) => q.followUps))
  return questions.map((q, qi) => {
    const out = { ...q, followUps: [...q.followUps], regenerated: false, persona: null }
    const r = done[q.id]
    if (r) {
      const t = ALT_MAIN[(qi + r.count * 3 + seed) % ALT_MAIN.length]
      const rewrite = PERSONA_REWRITE[r.personaId]
      out.text = rewrite ? rewrite(t) : t
      out.fallback = false
      // 함께 새로 나오는 꼬리 질문: 페르소나의 꼬리 질문 견본이 있으면 그 문장을(한 질문 안에서 겹치지 않게), 없으면 일반 꼬리 질문을 쓴다
      const mine = PERSONA_FOLLOWUPS[r.personaId]
      out.followUps = Array.from({ length: Math.max(q.followUps.length, maxFollowUps) }, (_, i) =>
        mine && i < mine.length ? mine[(qi + r.count + i) % mine.length] : GENERIC_FOLLOWUPS[(qi * 2 + i + r.count * 5 + 3) % L])
      out.regenerated = true
      out.persona = personaBrief(r.personaId)
    }
    // 질문과 함께 새로 나온 꼬리 질문에도 그 질문의 페르소나가 붙는다(없이 만들었으면 "다시 만듦")
    out.followRegenerated = out.followUps.map(() => !!r)
    out.followPersonas = out.followUps.map(() => (r ? personaBrief(r.personaId) : null))
    out.followUps.forEach((_, i) => {
      const fr = done[`${q.id}#f${i}`]
      if (!fr) return
      const mine = PERSONA_FOLLOWUPS[fr.personaId]
      if (mine) {
        let at = (qi + i + fr.count * 2 + 1) % mine.length
        for (let n = 0; n < mine.length && out.followUps.includes(mine[at]); n += 1) at = (at + 1) % mine.length
        out.followUps[i] = mine[at]
      } else {
        let at = (qi * 3 + i + fr.count * 4 + 1) % L
        while (used.has(GENERIC_FOLLOWUPS[at]) || out.followUps.includes(GENERIC_FOLLOWUPS[at])) at = (at + 1) % L
        out.followUps[i] = GENERIC_FOLLOWUPS[at]
        used.add(GENERIC_FOLLOWUPS[at])
      }
      out.followRegenerated[i] = true
      out.followPersonas[i] = personaBrief(fr.personaId)
    })
    return out
  })
}
/** 내가 평가위원으로 들어 있는 조. 아니면 404 */
function myGroup(type, code) {
  const no = me().employeeNo
  const g = scheduleGroups(ngKindOf(type)).find((x) => x.groupCode === code && x.interviewers.some((m) => m.employeeNo === no))
  if (!g) throw new ApiError(404, 'GROUP_NOT_FOUND', '내가 들어가는 조가 아닙니다.')
  return {
    interviewType: g.interviewType, interviewTypeName: g.interviewTypeName,
    // locked: 면접일이 지난 조다(면접일 다음 날부터). 볼 수만 있고 면접 시작 · 질문 다시 만들기를 할 수 없다(2026-11-27 사용자 결정)
    groupCode: g.groupCode, date: g.date, locked: !!g.locked,
    interviewers: g.interviewers.map((m) => ({ employeeNo: m.employeeNo, name: m.name, department: m.department })),
    applicants: g.applicants.map((a) => ({ order: a.order, applicantNo: a.applicantNo, name: a.name, applyDivision: a.applyDivision, jobCategory: a.jobCategory, majorField: a.majorField })),
  }
}
/** 지원자 정보(테이블 8개)로 만든 사전 리포트. 지원자 정보가 올라오지 않았으면 null */
function ngBrief(applicantNo) {
  const of = (table) => ngRows(table).filter((r) => r.applicant_no === applicantNo)
  const a = of('applicant')[0]
  if (!a) return null
  const edus = of('applicant_education')
  const last = edus.find((e) => e.is_apply_education === 'Y') || edus[edus.length - 1]
  const careers = of('applicant_career')
  const awards = of('applicant_award')
  const acts = of('applicant_activity')
  const certs = of('applicant_certificate')
  const essay = of('applicant_essay')[0]
  const note = edus.map((e) => e.academic_note).find(Boolean)
  const checks = []
  if (note) checks.push(`학업 중 특이사항이 있습니다: ${note}. 그 기간에 한 일을 확인해 주세요.`)
  if (last && last.gpa_converted < 3.5) checks.push(`전공 학점이 낮은 편입니다(${last.gpa_converted} / ${last.gpa_max}). 전공 과목의 이해를 확인해 주세요.`)
  if (last && last.gpa_converted >= 4.3) checks.push(`학점이 높습니다(${last.gpa_converted} / ${last.gpa_max}). 진학이 아니라 취업을 고른 이유를 확인해 주세요.`)
  if (!careers.length) checks.push('인턴 · 현장 경험이 없습니다. 프로젝트에서 본인이 맡은 부분을 구체적으로 확인해 주세요.')
  if (acts.some((x) => /회장|팀장|대표/.test(x.activity_detail))) checks.push('책임지는 자리를 맡았다고 적었습니다. 직접 내린 결정을 확인해 주세요.')
  const history = [
    ...edus.map((e) => ({ label: '학력', text: `${e.edu_level} · ${e.school_name} ${e.major_name} · ${e.admission_ym} ~ ${e.graduation_ym}(${e.graduation_status}) · 학점 ${e.gpa_converted} / ${e.gpa_max}` })),
    ...careers.map((c) => ({ label: '경력', text: `${c.company_name} ${c.department} ${c.position} · ${c.career_detail}` })),
    ...acts.map((x) => ({ label: '대내외활동', text: `${x.activity_name}(${x.start_ym} ~ ${x.end_ym}) · ${x.activity_detail}` })),
    ...awards.map((w) => ({ label: '수상', text: `${w.award_ym} ${w.award_name} · ${w.award_org}` })),
    ...certs.map((c) => ({ label: c.category === '어학' ? '어학' : '자격', text: [c.cert_name, c.cert_grade, c.score ? `${c.score}점` : ''].filter(Boolean).join(' ') })),
  ]
  return {
    headline: `${last ? `${last.major_name} ${last.edu_level}` : a.final_education} · ${a.job_category} 지원${last ? ` · 학점 ${last.gpa_converted} / ${last.gpa_max}` : ''}`,
    points: [
      `주요 활동: ${a.main_activities}`,
      awards.length ? `수상 ${awards.length}건: ${awards.map((w) => w.award_name).join(', ')}` : careers.length ? `현장 경험: ${careers[0].company_name} ${careers[0].position}` : '수상과 현장 경험은 적지 않았습니다',
      essay ? `지원 동기: ${essay.essay1}` : '에세이가 올라오지 않았습니다',
    ],
    checks: checks.slice(0, 3),
    history,
    excluded: ['생년월일', '국적', '병역', '학교지역'],
  }
}
/** 그 에이전트의 질문 유형으로 만든 질문 견본. 우선순위 순으로 보되, 지원자에 따라 몇 개를 건너뛰어(조건에 맞지 않는 것처럼) 사람마다 조금씩 다르게 한다 */
// 예상 꼬리 질문의 견본이 모자랄 때 채우는 일반 질문(질문 유형의 예시에는 꼬리 질문이 한두 개뿐이다)
// 여러 질문에 같은 문장이 되풀이되지 않게 질문의 순서만큼 돌려서 쓴다(2026-11-27 전체 점검)
const GENERIC_FOLLOWUPS = [
  '그때 본인이 직접 한 일은 무엇이었나요?', '결과를 어떻게 확인했나요?', '다시 한다면 무엇을 다르게 하겠습니까?', '그 경험에서 배운 것을 이후에 어디에 썼나요?',
  '그 판단의 근거는 무엇이었나요?', '주변에서는 어떻게 반응했나요?', '가장 예상과 달랐던 점은 무엇이었나요?', '같은 상황이 지금 온다면 무엇부터 하겠습니까?',
]
/** 대상 조건 글에 넣은 지원자 정보의 이름들(「지원자 정보.항목」의 앞쪽). 모든 지원자이면 없다 */
const ruleSources = (t) => (t.target === 'ALL' ? [] : [...new Set([...String(t.rule || '').matchAll(/「([^」.]+)\.[^」]+」/g)].map((m) => m[1]))])
// 질문 유형 없이 지원자 정보만 보고 만든 질문(견본). 2026-12-04 DB 대조 점검(A-4): 사용 중이거나 해당하는 질문 유형이 없을 때 쓴다
const NO_TYPE_NAME = '질문 유형 없음' // 실제는 질문의 질문 유형 칸이 NULL 이다. 화면은 이 이름으로 보인다(임의)
const NO_TYPE_QUESTIONS = [
  '지원서에 적은 경험 가운데 가장 자신 있는 것을 하나 골라 설명해 주세요.',
  '지금까지 해 온 일 가운데 지원한 직무와 가장 가까운 것은 무엇인가요?',
  '스스로 부족하다고 느낀 점을 채우려고 해 본 일이 있나요?',
  '함께 일한 사람에게 들은 평가 가운데 기억에 남는 것은 무엇인가요?',
  '입사 뒤 처음 1년 동안 이루고 싶은 것은 무엇인가요?',
  '지원서에 다 적지 못한 경험이 있다면 하나 소개해 주세요.',
  '최근에 새로 배운 것 가운데 일에 바로 쓸 수 있는 것은 무엇인가요?',
  '가장 오래 몰두했던 일은 무엇이고, 왜 그만큼 매달렸나요?',
  '스스로 정한 기준 때문에 손해를 본 적이 있나요?',
  '다른 사람의 의견을 듣고 생각을 바꾼 경험을 들려주세요.',
]
/**
 * 견본 질문. 질문 준비 탭의 설명 글("질문을 만드는 규칙")과 같은 순서로 만든다(2026-12-04 DB 대조 점검 A-4, db-rules.md 6절 24번):
 *  1. 대상 조건에 해당하는 질문 유형(모든 지원자 포함)을 우선순위대로 하나씩 만든다(최대 질문 수까지).
 *  2. 모자라면 우선순위가 높은 유형부터 질문을 더 만들어 채운다(같은 유형의 두 번째 질문).
 *  3. 사용 중이거나 해당하는 질문 유형이 없으면 질문 유형 없이 지원자 정보만 보고 만든다.
 *  4. 그래도 목표보다 적으면 결과를 매기는 쪽(questionSetBase)이 개수 부족 · 대체 질문 · 실패로 가른다.
 */
/**
 * 확인할 점(2026-12-14 사용자 결정 "확인할점은 질문유형을 근거로 만들어지면서 질문은 확인할점을 근거로 만들어지도록 할꺼야" → "확인할 점 하나에 질문 하나").
 * 질문 유형으로 만든 질문마다 하나: { title, detail }. 대체 질문 · 질문 유형 없이 만든 질문은 null.
 * 견본은 질문 유형의 질문 생성 기준 첫 문장(무엇을 확인하는가)과 대상 설명 · 참고한 지원자 정보로 짓는다. 실제로는 AI가 지원자의 글을 읽고 지원자마다 쓴다.
 */
function sampleCheckPoint(t, basis, nth = 1) {
  const first = String(t.criteria || '').split(/(?<=다\.)\s/)[0].replace(/한다\.$/, '').replace(/다\.$/, '').trim()
  // 2026-12-14: 질문 유형의 "확인하려는 것"이 있으면 그것으로 짓는다(없으면 질문 생성 기준의 첫 문장)
  const title = t.purpose ? `${t.purpose} 확인` : first || t.name
  const who = t.target === 'ALL' ? '모든 지원자에게 묻는 질문 유형입니다.' : `${t.description || t.name}에 해당합니다${basis.length ? `(참고한 지원자 정보: ${basis.join(', ')})` : ''}.`
  return { title: nth > 1 ? `${title} (${nth}번째)` : title, detail: who }
}
function sampleQuestions(a, seed, onlyFallback = false, setting = PREP_DEFAULT) {
  // 모든 지원자에게 묻는 질문 유형은 늘 고르고, 조건이 있는 것은 지원자마다 해당하는지를 흉내 낸다
  // 2026-12-14(참고 목업 v4): 순위(rank)가 같은 묶음 안에서는 지원자마다 고르는 차례가 다르다(실제로는 지원서와 관련이 큰 것부터). "모자랄 때만"은 1단계에서 빼고 2단계에서 먼저 쓴다
  const ranked = prepOf(a).items.map((t, i) => ({ ...t, priority: t.rank || i + 1, idx: i })).filter((t) => t.enabled).filter((t) => t.target === 'ALL' || (seed + t.idx) % 4 !== 3)
  const rot = (list) => (list.length > 1 ? [...list.slice(seed % list.length), ...list.slice(0, seed % list.length)] : list)
  const byRank = [...new Set(ranked.map((t) => t.priority))].sort((x, y) => x - y).flatMap((r) => rot(ranked.filter((t) => t.priority === r)))
  const fillers = byRank.filter((t) => t.onlyFill)
  const types = byRank.filter((t) => !t.onlyFill)
  const max = setting.maxQuestions
  // 예상 꼬리 질문: 질문 유형의 예시에 있는 것을 먼저 쓰고, 모자라면 일반 질문으로 설정의 개수까지 채운다
  const follows = (i, lines = []) => {
    const at = (i * 3) % GENERIC_FOLLOWUPS.length
    return [...lines, ...GENERIC_FOLLOWUPS.slice(at), ...GENERIC_FOLLOWUPS.slice(0, at)].slice(0, setting.maxFollowUps)
  }
  // 1. 유형마다 하나씩
  const out = types.slice(0, max).map((t, i) => {
    const lines = t.examples.split('\n').map((s) => s.trim()).filter(Boolean)
    const fallback = onlyFallback || !lines.length
    return { id: `${a.id}-${t.id}`, text: fallback ? t.fallback : lines[0], followUps: fallback ? [] : follows(i, lines.slice(1)), typeName: t.name, priority: t.priority, basis: ruleSources(t), fallback, checkPoint: fallback ? null : sampleCheckPoint(t, ruleSources(t)) }
  }).filter((q) => q.text)
  // 1-2. 모자라면 "모자랄 때만" 유형을 순위대로 하나씩 먼저 쓴다
  if (!onlyFallback) fillers.forEach((t) => {
    if (out.length >= max) return
    const lines = t.examples.split('\n').map((s) => s.trim()).filter(Boolean)
    const text = lines[0] || t.fallback
    if (text) out.push({ id: `${a.id}-${t.id}`, text, followUps: follows(out.length, lines.slice(1)), typeName: t.name, priority: t.priority, basis: ruleSources(t), fallback: !lines.length, checkPoint: lines.length ? sampleCheckPoint(t, ruleSources(t)) : null })
  })
  // 2. 모자라면 우선순위가 높은 유형부터 더 만든다(AI가 응답하지 못한 경우(onlyFallback)는 더 만들지 않는다). id 는 "에이전트-유형x순번"(면접 방이 '-' 뒤를 질문 번호로 쓴다)
  if (!onlyFallback) for (let k = 0; types.length && out.length < max; k++) {
    const t = types[k % types.length]
    const n = Math.floor(k / types.length) + 2
    out.push({ id: `${a.id}-${t.id}x${n}`, text: ALT_MAIN[(seed + k) % ALT_MAIN.length], followUps: follows(out.length), typeName: t.name, priority: t.priority, basis: ruleSources(t), fallback: false, checkPoint: sampleCheckPoint(t, ruleSources(t), Math.floor(k / types.length) + 2) })
  }
  // 3. 해당하는 질문 유형이 없으면 지원자 정보만 보고 만든다(질문 유형 칸 NULL)
  if (!types.length && !fillers.length && !onlyFallback) for (let k = 0; k < max; k++) {
    out.push({ id: `${a.id}-n${k + 1}`, text: NO_TYPE_QUESTIONS[(seed + k) % NO_TYPE_QUESTIONS.length], followUps: follows(k), typeName: NO_TYPE_NAME, priority: null, basis: ['지원자 정보'], fallback: false, checkPoint: null })
  }
  return out.map((q, i) => ({ ...q, order: i + 1 }))
}

// ---- 질문 생성 결과(지원자 × 면접 종류). 신입 · 경력이 같이 쓴다 ----
// 질문은 화면에서 누르는 일이 아니라 정해진 때에 도는 자동 작업이 한꺼번에 만든다(2026-11-27 사용자 결정). 화면에서는 결과를 보고, 필요한 지원자만 다시 만든다.
// 목업은 지원자 번호로 몇 명에게 문제(실패 · 대체 질문 · 개수 부족 · 만들기 전)를 정해 두고, 다시 만들면 몇 초 뒤에 정상으로 바뀐다.
const QUESTION_RUN_MS = 4000 // 다시 만드는 데 걸리는 시간(견본)
/** 지난 자동 생성: 오늘 02:00(지금이 그 전이면 어제 02:00). 다음은 그 하루 뒤 */
function lastBatchAt() {
  const d = new Date()
  d.setHours(2, 0, 0, 0)
  if (d.getTime() > Date.now()) d.setDate(d.getDate() - 1)
  return d.getTime()
}
// 견본의 문제: i = 지원자 번호의 끝 네 자리 - 1
const QUESTION_ISSUES = {
  NEW_GRAD: (i, type) => (i % 97 === 30 ? 'NONE' : type === 'PERSONALITY' && i % 37 === 5 ? 'FAILED' : type === 'JOB' && i % 41 === 9 ? 'FALLBACK' : type === 'PERSONALITY' && i % 53 === 17 ? 'SHORT' : ''),
  EXPERIENCED: (i, type) => (i === 50 ? 'NONE' : type === 'JOB' && i % 13 === 4 ? 'FAILED' : type === 'PERSONALITY' && i % 17 === 8 ? 'FALLBACK' : type === 'JOB' && i % 23 === 11 ? 'SHORT' : ''),
}
// 신입 지원자의 면접일(일정 파일의 지원자 줄). 면접 종류마다 따로 둔다. 파일이 바뀌면 다시 만든다
const ngDateCache = new Map() // 면접 종류 → { rows, map(접수번호 → 면접일) }
function ngDateMap(type) {
  const rows = db.newGradSchedule[slotKey(type, 'APPLICANT')]?.rows || null
  let c = ngDateCache.get(type)
  if (!c || c.rows !== rows) ngDateCache.set(type, (c = { rows, map: new Map((rows || []).map((r) => [r.applicant_no, r.interview_date])) }))
  return c.map
}
/** type 을 주면 그 면접 종류의 면접일, 없으면 두 면접 종류 가운데 늦은 날 */
function ngInterviewDate(applicantNo, type) {
  return (type ? [type] : NG_KINDS.map((k) => k.code)).map((t) => ngDateMap(t).get(applicantNo)).filter(Boolean).sort().pop() || null
}
/**
 * 질문 잠금: 면접일이 오늘이거나 지났으면(경력은 면접 방에서 시작했어도) 그 면접 종류의 질문을 다시 만들 수 없다. 면접에 쓴 질문을 기록으로 그대로 둔다.
 * 일정이 없는 지원자는 잠기지 않는다.
 */
function questionLock(track, id, interviewType) {
  const today = todayYmd()
  if (track === 'EXPERIENCED') {
    const r = exRows('exp_interview').find((x) => x.applicant_id === id && x.interview_type === interviewType)
    // 이 면접 종류의 일정이 없어도, 지원자의 마지막 면접일이 지났으면 잠근다(다시 추출 · 가져오기와 같은 기준. 2026-11-27 전체 점검)
    const closed = applicantClosed('EXPERIENCED', id).closed
    if (!r) return { locked: closed, date: null }
    return { locked: closed || r.interview_date <= today || expRoomState(r, Date.now()).status !== 'CREATED', date: r.interview_date }
  }
  // 그 면접 종류의 일정으로 잠근다(인성 면접일과 직무 면접일이 다를 수 있다)
  const date = ngInterviewDate(id, interviewType)
  return { locked: !!date && date <= today, date }
}
const questionKey = (track, id, interviewType) => `${track}:${id}:${interviewType}`
/**
 * 지원자 한 명 × 면접 종류 하나의 질문과 생성 결과.
 * status: OK(정상) · SHORT(개수 부족) · FALLBACK(대체 질문) · FAILED(실패) · NONE(만들기 전) · RUNNING(만드는 중) · SKIPPED(만들지 않음: 에이전트의 사용 여부가 N)
 */
function questionSet(track, id, applicantType, interviewType) {
  const s = questionSetBase(track, id, applicantType, interviewType)
  // 경력: 질문을 만들 때 첨부파일을 쓰지 못했는지, 그 뒤에 첨부파일이 다시 추출됐는지(2026-11-27 사용자 결정: 실패한 첨부파일 없이 만들고 표시한다, 다시 추출해도 질문은 저절로 바꾸지 않는다)
  if (track !== 'EXPERIENCED' || !s.questions.length) return { ...s, missingAttachments: [], changedAttachments: [] }
  const use = attachmentUse(id, s.generatedAt)
  const all = exOf('exp_attachment', id).length
  // 첨부파일을 하나도 쓰지 못했으면 "참고한 지원자 정보"에서 첨부문서를 뺀다
  const questions = use.missing.length && use.missing.length === all ? s.questions.map((q) => ({ ...q, basis: q.basis.filter((b) => b !== '첨부파일') })) : s.questions
  return { ...s, questions, missingAttachments: use.missing, changedAttachments: use.changed }
}
function questionSetBase(track, id, applicantType, interviewType) {
  const a = db.agents.find((x) => x.track === track && x.applicantType === applicantType && x.interviewType === interviewType) || null
  const lock = questionLock(track, id, interviewType)
  const job = db.questionJobs.get(questionKey(track, id, interviewType)) || null
  // 질문을 만든 때의 설정: 다시 만든 것은 그때의 에이전트 설정, 자동 생성으로 만든 견본은 처음 값(질문 5개 · 꼬리 질문 2개)
  const setting = job?.setting || PREP_DEFAULT
  const base = {
    interviewType, interviewTypeName: a ? a.name : kindName(track, applicantType, interviewType), agent: agentBrief(a),
    target: setting.maxQuestions, maxFollowUps: setting.maxFollowUps, locked: lock.locked, interviewDate: lock.date, round: job ? job.round : 0, regeneratedBy: job ? job.by : '', generatedAt: null, reason: '', questions: [],
  }
  if (!a) return { ...base, status: 'FAILED', reason: `맞는 면접 종류가 없습니다(면접 종류 코드 ${interviewType}).` }
  // 사용 여부가 N이면 만들지 않는다. 다만 쓰다가 끈 것은 이미 만든 질문을 그대로 보여 준다(kindOff. 다시 만들 수 없다. 2026-11-27 사용자 결정)
  if (!a.enabled && !a.everUsed) return { ...base, status: 'SKIPPED', reason: '면접 종류의 사용 여부가 N이라 질문을 만들지 않습니다.' }
  if (!a.enabled) base.kindOff = true
  const now = Date.now()
  if (job && now < job.startedAt + job.runMs) return { ...base, status: 'RUNNING' }
  const seed = Number(String(id).slice(-4))
  // 다시 만든 것과 잠긴 것(이미 면접에 쓴 질문)에는 견본의 문제를 넣지 않는다
  const issue = job || lock.locked ? '' : QUESTION_ISSUES[track](seed - 1, interviewType)
  if (issue === 'NONE') return { ...base, status: 'NONE', reason: '지난 자동 생성 뒤에 들어온 지원자입니다. 다음 자동 생성 때 만들어집니다.' }
  if (issue === 'FAILED') return { ...base, status: 'FAILED', reason: 'AI 응답 형식이 맞지 않아 질문을 만들지 못했습니다.' }
  // 다시 만들면 질문 유형을 고르는 자리를 옮겨 다른 묶음이 나오게 한다(견본)
  // 잠긴 질문(면접일부터)은 처음 읽을 때의 것을 굳혀 둔다. 그 뒤에 질문 유형을 고치거나 지워도 바뀌지 않는다(2026-11-27 전체 점검. freezeLocked 가 고치기 전에 굳힌다)
  const key = questionKey(track, id, interviewType)
  let questions = lock.locked && db.frozenQuestions.has(key) ? db.frozenQuestions.get(key) : sampleQuestions(a, seed + (job ? job.round * 2 + 1 : 0), issue === 'FALLBACK', setting)
  if (lock.locked && !db.frozenQuestions.has(key)) db.frozenQuestions.set(key, questions)
  if (issue === 'SHORT') questions = questions.slice(0, Math.max(1, base.target - 2))
  if (!lock.locked) questions = applyPartial(key, questions, base)
  // 만든 때: 다시 만들었으면 그때, 아니면 지난 자동 생성. 면접일이 있으면 면접일 이틀 전의 자동 생성보다 늦지 않게 한다(지난 면접의 질문이 면접 뒤에 만들어진 것으로 보이지 않게)
  const beforeInterview = lock.date ? new Date(`${lock.date}T02:00:00`).getTime() - 2 * 86400000 : Infinity
  const generatedAt = iso(job ? job.startedAt + job.runMs : Math.min(lastBatchAt(), beforeInterview))
  // 하나도 못 만들고 대체 질문도 없으면 실패(질문 유형이 없어도 지원자 정보로 만들므로 "질문 유형이 없어 실패"는 없다. 2026-12-04)
  if (!questions.length) return { ...base, status: 'FAILED', reason: 'AI가 질문을 만들지 못했고 넣을 대체 질문도 없습니다.' }
  if (issue === 'FALLBACK' && questions.some((q) => q.fallback)) return { ...base, status: 'FALLBACK', reason: 'AI 응답 시간이 초과되어 대체 질문을 넣었습니다.', generatedAt, questions }
  if (issue === 'SHORT' && questions.length < base.target) return { ...base, status: 'SHORT', reason: `AI가 질문 ${base.target}개 가운데 ${questions.length}개만 만들었습니다.`, generatedAt, questions }
  // 모자란 질문은 우선순위가 높은 유형부터 더 만들어 채우므로(sampleQuestions) 정한 수를 채우면 정상. 그래도 목표보다 적으면 개수 부족(2026-12-04 DB 대조 점검 A-4.
  // 전에는 조건에 맞는 유형이 모자라면 정상에 까닭 글을 붙였다)
  if (questions.length < base.target) return { ...base, status: 'SHORT', reason: `질문 ${base.target}개 가운데 ${questions.length}개만 만들었습니다.`, generatedAt, questions }
  const noType = questions.some((q) => q.typeName === NO_TYPE_NAME)
  return { ...base, status: 'OK', reason: noType ? '사용 중이거나 해당하는 질문 유형이 없어 지원자 정보만 보고 만들었습니다.' : '', generatedAt, questions }
}
// 고른 질문을 다시 만든 견본 문장. 같은 질문 유형으로 다른 각도의 질문이 나온 것처럼 보인다
const ALT_MAIN = [
  '지금까지 맡은 일 가운데 가장 어려웠던 결정은 무엇이었고, 어떤 근거로 판단했나요?',
  '계획대로 되지 않았던 경험을 하나 들어, 그때 무엇을 바꿨는지 설명해 주세요.',
  '다른 사람과 의견이 달랐을 때 어떻게 합의에 이르렀는지 구체적인 예를 들어 주세요.',
  '지원한 직무에서 가장 먼저 해 보고 싶은 일은 무엇이고, 그 이유는 무엇인가요?',
  '스스로 부족하다고 느낀 점을 채우기 위해 최근에 한 노력을 말씀해 주세요.',
  '결과보다 과정에서 더 많이 배웠던 경험이 있다면 소개해 주세요.',
  '처음 접한 기술이나 지식을 짧은 기간에 익혀야 했던 경험을 말씀해 주세요.',
  '본인의 작업에서 품질을 확인하는 자기만의 방법이 있다면 무엇인가요?',
]
/** 고른 질문만 다시 만든 것을 질문 목록에 입힌다. 고르지 않은 질문은 그대로 둔다. 만드는 동안은 고른 것에 running 을 붙인다 */
function applyPartial(key, questions, base) {
  const p = db.partialRegen.get(key)
  if (!p) return questions
  const running = Date.now() < p.until
  if (!running && p.pending) {
    p.pending.forEach((k) => {
      p.done[k] = (p.done[k] || 0) + 1
      if (!k.includes('#f')) (p.doneAt ||= {})[k] = p.until // 질문을 다시 만든 때(사전 리포트보다 먼저 만든 질문인지 볼 때 쓴다)
      // 질문을 다시 만들면 그 꼬리 질문도 새로 나오므로 꼬리 질문 따로의 표시는 지운다
      if (!k.includes('#f')) Object.keys(p.done).forEach((x) => x.startsWith(`${k}#f`) && delete p.done[x])
    })
    p.pending = null
  }
  if (running) base.partialRunning = true
  else Object.assign(base, { partialAt: iso(p.until), partialMains: p.mains, partialFollows: p.follows, partialBy: p.by })
  const L = GENERIC_FOLLOWUPS.length
  const used = new Set(questions.flatMap((q) => q.followUps))
  return questions.map((q, qi) => {
    const out = { ...q, followUps: [...q.followUps] }
    const r = p.done[q.id]
    if (r) {
      out.text = ALT_MAIN[(qi + r * 3 + p.seed) % ALT_MAIN.length]
      out.fallback = false
      out.followUps = Array.from({ length: Math.max(q.followUps.length, base.maxFollowUps) }, (_, i) => GENERIC_FOLLOWUPS[(qi * 2 + i + r * 5 + 3) % L])
      out.regenerated = p.ids.includes(q.id) // 마지막으로 고른 것만 "다시 만듦"(앞에 다시 만든 것은 옮겨 적은 줄이 된다)
    }
    out.followRegenerated = out.followUps.map(() => false)
    out.followRunning = out.followUps.map(() => false)
    out.followUps.forEach((_, i) => {
      const fr = p.done[`${q.id}#f${i}`]
      if (!fr) return
      let at = (qi * 3 + i + fr * 4 + 1) % L
      while (used.has(GENERIC_FOLLOWUPS[at]) || out.followUps.includes(GENERIC_FOLLOWUPS[at])) at = (at + 1) % L
      out.followUps[i] = GENERIC_FOLLOWUPS[at]
      used.add(GENERIC_FOLLOWUPS[at])
      out.followRegenerated[i] = p.ids.includes(`${q.id}#f${i}`)
    })
    if (running) {
      out.running = p.ids.includes(q.id)
      out.followRunning = out.followUps.map((_, i) => p.ids.includes(`${q.id}#f${i}`))
    }
    return out
  })
}
/** 짧은 모양: 다른 응답(질문 생성 결과 · 리포트 · 면접 방)에 붙인다 */
const agentBrief = (a) => (a ? { id: a.id, track: a.track, applicantType: a.applicantType, interviewType: a.interviewType, name: a.name, enabled: a.enabled, liveEnabled: a.liveEnabled } : null)
/** 면접 종류 코드의 이름(그 구분 · 유형의 면접 종류에서). 없으면 정해 둔 이름 또는 코드 */
const kindName = (track, applicantType, code) => db.agents.find((x) => x.track === track && x.applicantType === applicantType && x.interviewType === code)?.name || labelOf(INTERVIEW_TYPE, code, code)
/**
 * 질문을 만드는 면접 종류의 코드(순서대로): 그 구분 · 유형에 등록된 면접 종류 가운데 사용 여부가 Y인 것(2026-11-27 사용자 결정. 1개면 1개, 3개면 3개).
 * 사용 여부를 켰다가 끈 것도 넣는다(이미 만든 질문을 보여 준다. kindOff)
 */
const kindsFor = (track, applicantType) => db.agents.filter((a) => a.track === track && a.applicantType === applicantType && (a.enabled || a.everUsed)).sort((x, y) => x.order - y.order).map((a) => a.interviewType)
/** 경력 면접 일정의 면접 종류: 이름과, 맞는 면접 종류가 없는가(코드가 없거나 한 번도 쓰지 않은 면접 종류) */
function expKindOf(r) {
  const a = expAgentOf(r)
  return { interviewTypeName: a ? a.name : labelOf(INTERVIEW_TYPE, r.interview_type, r.interview_type), kindMissing: !a || (!a.enabled && !a.everUsed) }
}
/** 확인이 필요한가: 정상이 아니고(개수 부족 · 대체 질문 · 실패 · 만들기 전) 잠기지 않았다 */
const needsCheck = (s) => !s.locked && !s.kindOff && ['SHORT', 'FALLBACK', 'FAILED', 'NONE'].includes(s.status)
/** 목록 한 줄에 붙이는 요약(질문 문장은 뺀다) */
const questionBrief = (s) => ({ interviewType: s.interviewType, interviewTypeName: s.interviewTypeName, kindOff: !!s.kindOff, status: s.status, count: s.questions.length, target: s.target, reason: s.reason, locked: s.locked, interviewDate: s.interviewDate, generatedAt: s.generatedAt, round: s.round, check: needsCheck(s), missingAttachments: s.missingAttachments, changedAttachments: s.changedAttachments })
/** 지원자 한 명의 상태: RUNNING(만드는 중인 것이 있다) · CHECK(확인이 필요한 것이 있다) · OK */
const questionStateOf = (sets) => (sets.some((s) => s.status === 'RUNNING') ? 'RUNNING' : sets.some(needsCheck) ? 'CHECK' : 'OK')
/** 지원자 전체의 요약. people: [{ id, applicantType }] */
// onlyType: 면접 종류 하나만 센다(신입 질문 탭의 면접 종류 탭. 2026-12-14). 없으면 모두
function questionSummary(track, people, onlyType = '') {
  const sum = { total: people.length, ok: 0, check: 0, running: 0, byStatus: { OK: 0, SHORT: 0, FALLBACK: 0, FAILED: 0, NONE: 0, RUNNING: 0, SKIPPED: 0 }, locked: 0, lastBatchAt: iso(lastBatchAt()), nextBatchAt: iso(lastBatchAt() + 86400000) }
  people.forEach((p) => {
    const sets = kindsFor(track, p.applicantType).filter((type) => !onlyType || type === onlyType).map((type) => questionSet(track, p.id, p.applicantType, type))
    sets.forEach((s) => { sum.byStatus[s.status] += 1 })
    if (sets.some((s) => s.locked)) sum.locked += 1
    sum[{ OK: 'ok', CHECK: 'check', RUNNING: 'running' }[questionStateOf(sets)]] += 1
  })
  return sum
}
/** 다시 만들기 작업을 건다. delay: 여러 명을 한꺼번에 걸 때 조금씩 늦게 끝나게 */
// withBrief: 사전 리포트도 함께 다시 만드는가. 팝업에서 면접 종류 하나를 골라 만드는 것만 false 다(2026-12-09 사용자 결정 "1안")
function startQuestionJob(track, id, interviewType, delay = 0, agentId = null, withBrief = true) {
  const key = questionKey(track, id, interviewType)
  // 다시 만들 때의 에이전트 설정(최대 질문 수 · 예상 꼬리 질문 수)을 적어 둔다. 그 뒤에 설정을 바꿔도 이 질문은 바뀌지 않는다
  const a = agentId ? db.agents.find((x) => x.id === agentId) : null
  const s = a ? prepSetting(a) : PREP_DEFAULT
  db.partialRegen.delete(key) // 전체를 다시 만들면 고른 질문의 기록은 새 묶음과 상관없다
  db.questionJobs.set(key, { round: (db.questionJobs.get(key)?.round || 0) + 1, startedAt: Date.now(), runMs: QUESTION_RUN_MS + delay, by: me().name, withBrief, setting: { maxQuestions: s.maxQuestions, maxFollowUps: s.maxFollowUps } })
}
/**
 * 지원자 한 명의 질문을 다시 만든다. interviewType 을 주면 그 면접 종류(정상이어도), 안 주면 확인이 필요한 면접 종류 모두.
 * 잠겼거나 만들지 않는 면접 종류는 409.
 */
/**
 * 고른 질문 · 예상 꼬리 질문만 다시 만든다. ids: 질문 id 또는 "질문 id#f순번". 질문을 고르면 그 꼬리 질문도 함께 다시 만든다.
 * 고르지 않은 질문과 사전 리포트는 그대로 둔다. 잠김 · 만드는 중 · 없는 면접 종류는 전체 다시 만들기와 같은 409, 화면의 질문과 맞지 않으면 409 QUESTION_CHANGED.
 */
function regeneratePicked(track, id, applicantType, interviewType, ids) {
  const s = questionSet(track, id, applicantType, interviewType)
  if (s.locked) throw new ApiError(409, 'QUESTION_LOCKED', '면접일부터는 질문을 다시 만들 수 없습니다.')
  if (s.status === 'SKIPPED' || !s.agent || s.kindOff) throw new ApiError(409, 'QUESTION_NO_AGENT', '이 면접 종류는 없거나 사용하지 않아 질문을 다시 만들 수 없습니다.')
  if (s.status === 'RUNNING' || s.partialRunning) throw new ApiError(409, 'QUESTION_RUNNING', '이미 질문을 만드는 중입니다.')
  const valid = new Set(s.questions.flatMap((q) => [q.id, ...q.followUps.map((_, i) => `${q.id}#f${i}`)]))
  if (!ids.length || ids.some((k) => !valid.has(k))) throw new ApiError(409, 'QUESTION_CHANGED', '질문이 바뀌었습니다. 화면을 새로 읽어 주세요.')
  const mains = ids.filter((k) => !k.includes('#f'))
  const follows = ids.filter((k) => k.includes('#f') && !mains.includes(k.split('#f')[0]))
  const key = questionKey(track, id, interviewType)
  const p = db.partialRegen.get(key) || { done: {}, seed: Number(String(id).slice(-2)) || 0 }
  Object.assign(p, { pending: [...mains, ...follows], ids: [...mains, ...follows], until: Date.now() + 3000, by: me().name, mains: mains.length, follows: follows.length })
  db.partialRegen.set(key, p)
}
function regenerateQuestions(track, id, applicantType, interviewType) {
  const sets = kindsFor(track, applicantType).map((type) => questionSet(track, id, applicantType, type))
  if (interviewType) {
    const s = sets.find((x) => x.interviewType === interviewType)
    if (!s) throw new ApiError(400, 'VALIDATION', '면접 종류를 확인해 주세요.')
    if (s.locked) throw new ApiError(409, 'QUESTION_LOCKED', '면접일부터는 질문을 다시 만들 수 없습니다.')
    if (s.status === 'SKIPPED' || !s.agent || s.kindOff) throw new ApiError(409, 'QUESTION_NO_AGENT', '이 면접 종류는 없거나 사용하지 않아 질문을 다시 만들 수 없습니다.')
    if (s.status === 'RUNNING') throw new ApiError(409, 'QUESTION_RUNNING', '이미 질문을 만드는 중입니다.')
    startQuestionJob(track, id, interviewType, 0, s.agent.id, false) // 질문만. 사전 리포트는 그대로 둔다
    return 1
  }
  const targets = sets.filter((s) => needsCheck(s) && s.agent)
  if (!targets.length) throw new ApiError(409, 'QUESTION_NOTHING', '다시 만들 질문이 없습니다.')
  targets.forEach((s) => startQuestionJob(track, id, s.interviewType, 0, s.agent.id))
  return targets.length
}
/**
 * 사전 리포트만 다시 만든다(2026-12-09 사용자 결정 "1안". 팝업의 "사전 리포트 다시 만들기"). 질문은 그대로 둔다.
 * 면접일이 지난 지원자는 409 APPLICANT_CLOSED, 잠긴(면접일이 된) 면접 종류가 하나라도 있으면 409 BRIEF_LOCKED, 이미 만드는 중이면 409 BRIEF_RUNNING.
 */
function regenerateBrief(track, id, applicantType) {
  if (applicantClosed(track, id).closed) throw new ApiError(409, 'APPLICANT_CLOSED', '면접일이 지난 지원자의 정보는 고칠 수 없습니다.')
  const sets = kindsFor(track, applicantType).map((type) => questionSet(track, id, applicantType, type))
  if (sets.some((s) => s.locked)) throw new ApiError(409, 'BRIEF_LOCKED', '면접일부터는 사전 리포트를 다시 만들 수 없습니다.')
  if (briefRunning(track, id)) throw new ApiError(409, 'BRIEF_RUNNING', '이미 사전 리포트를 만드는 중입니다.')
  db.briefJobs.set(`${track}:${id}`, { startedAt: Date.now(), runMs: BRIEF_RUN_MS, by: me().name })
}
/**
 * 팝업의 면접 종류 한 줄에 붙이는 값. briefChanged: 관리자가 사전 리포트만 따로 다시 만든 때보다 먼저 만든 질문이 하나라도 있다(그 전의 사전 리포트로 만든 질문이다).
 * 질문마다 본다: 고른 질문만 다시 만들었으면 그 질문은 그때 만든 것이다(전체 선택으로 모두 다시 만들면 거짓이 된다. 2026-12-09 "전체 다시 만들기"를 없애며).
 * 사전 리포트를 함께 만드는 질문 작업(줄의 다시 만들기 등)으로 바뀐 사전 리포트는 알리지 않는다(관리자가 사전 리포트를 바꾸려고 한 일이 아니다)
 */
function withBriefState(track, id, sets) {
  const info = briefInfo(track, id)
  const own = db.briefJobs.get(`${track}:${id}`)
  const ownAt = own && own.startedAt + own.runMs <= Date.now() ? iso(own.startedAt + own.runMs) : ''
  const locked = sets.find((s) => s.locked)
  const madeAt = (s, q) => {
    const at = db.partialRegen.get(questionKey(track, id, s.interviewType))?.doneAt?.[q.id]
    return at ? iso(at) : s.generatedAt
  }
  return {
    briefInfo: { ...info, locked: !!locked, lockedDate: locked?.interviewDate || null },
    interviews: sets.map((s) => ({ ...s, check: needsCheck(s), briefChanged: !!ownAt && !!s.generatedAt && s.status !== 'RUNNING' && s.questions.some((q) => madeAt(s, q) < ownAt) })),
  }
}
/** 확인이 필요한 지원자 모두의 질문을 다시 만든다. 돌려주는 값 { applicants, sets } */
function regenerateCheckQuestions(track, people, onlyType = '') {
  let applicants = 0
  let count = 0
  people.forEach((p) => {
    const targets = kindsFor(track, p.applicantType).filter((type) => !onlyType || type === onlyType).map((type) => questionSet(track, p.id, p.applicantType, type)).filter((s) => needsCheck(s) && s.agent)
    if (!targets.length) return
    targets.forEach((s) => startQuestionJob(track, p.id, s.interviewType, Math.min(applicants, 20) * 350, s.agent.id))
    applicants += 1
    count += targets.length
  })
  if (!applicants) throw new ApiError(409, 'QUESTION_NOTHING', '다시 만들 질문이 없습니다.')
  return { applicants, sets: count }
}
const ngPeople = () => ngRows('applicant').map((r) => ({ id: r.applicant_no, applicantType: r.applicant_type || 'OPEN' }))
/**
 * 신입 질문 탭의 면접 종류 탭(2026-12-14 사용자 결정 "질문탭은 인성과 직무 면접이 따로 보이도록" → 시안 Ⓐ).
 * 그 시즌 유형의 면접 종류(에이전트 관리의 순서)마다 이름과, 지원자 전체에서 그 면접 종류가 확인 필요 · 만드는 중인 지원자 수
 */
function ngInterviewKinds(season) {
  const type = season?.applicantType || ngPeople()[0]?.applicantType || 'OPEN'
  const people = ngPeople()
  return kindsFor('NEW_GRAD', type).map((k) => {
    const sets = people.map((p) => questionSet('NEW_GRAD', p.id, p.applicantType, k))
    const ag = db.agents.find((a) => a.track === 'NEW_GRAD' && a.applicantType === type && a.interviewType === k)
    return { interviewType: k, name: ag?.name || ngKindName(k), check: sets.filter((s) => s.status !== 'RUNNING' && needsCheck(s)).length, running: sets.filter((s) => s.status === 'RUNNING').length }
  })
}

// ---- 신입 면접 질문 엑셀 내려받기(2026-11-27 사용자 결정) ----
// 정상(OK)으로 만들어진 지원자 × 면접 종류의 질문만 넣는다. 대체 질문 · 개수 부족 · 실패 · 만들기 전 · 만드는 중 · 만들지 않음은 뺀다(면접 종류 단위).
// 한 줄 = 질문 하나. 범위: 전체 또는 면접일 하루. 사전 리포트는 넣지 않는다. 목업은 줄을 주고 화면이 엑셀 파일로 만든다(실제로는 서버가 파일을 준다).
const localYmdHm = (isoText) => {
  if (!isoText) return ''
  const d = new Date(isoText)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function ngQuestionExport(params) {
  // 고를 수 있는 면접 종류: 신입의 유형들에 등록된 면접 종류(코드마다 하나. 유형마다 이름이 다르면 " / "로 잇는다)
  const kindList = []
  db.agents.filter((a) => a.track === 'NEW_GRAD' && (a.enabled || a.everUsed)).sort((x, y) => x.order - y.order).forEach((a) => {
    const k = kindList.find((x) => x.code === a.interviewType)
    if (!k) kindList.push({ code: a.interviewType, names: [a.name] })
    else if (!k.names.includes(a.name)) k.names.push(a.name)
  })
  const kinds = kindList.map((k) => ({ code: k.code, name: k.names.join(' / ') }))
  const asked = params.interviewTypes === undefined ? kinds.map((k) => k.code) : txt(params.interviewTypes).split(',').map((s) => s.trim())
  const types = asked.filter((t) => kinds.some((k) => k.code === t))
  if (!types.length) throw new ApiError(400, 'VALIDATION', '면접 종류를 하나 이상 골라 주세요.')
  const withFollowUps = params.followUps !== 'N'
  const date = txt(params.date)
  // 면접 일정: "면접 종류:접수번호" → 면접일 · 조 · 순번(면접 종류마다 조가 다르다)
  const groups = scheduleGroups()
  const where = new Map(groups.flatMap((g) => g.applicants.map((a) => [`${g.interviewType}:${a.applicantNo}`, { date: g.date, groupCode: g.groupCode, order: a.order }])))
  const wOf = (no, t) => where.get(`${t}:${no}`) || null
  // 날짜를 고를 때의 면접일: 앞의 면접 종류(인성)의 면접일, 없으면 다음 면접 종류의 면접일
  const firstW = (no) => NG_KINDS.map((k) => wOf(no, k.code)).find(Boolean) || null
  const known = ngRows('applicant')
  const days = [...new Set(known.map((r) => firstW(r.applicant_no)?.date).filter(Boolean))].sort().map((d) => ({ date: d, applicants: known.filter((r) => firstW(r.applicant_no)?.date === d).length }))
  const people = date ? known.filter((r) => firstW(r.applicant_no)?.date === date) : known
  if (date && !people.length) throw new ApiError(404, 'SCHEDULE_DAY_NOT_FOUND', '그 날 면접을 보는 지원자가 없습니다.')
  const excluded = { check: 0, running: 0, other: 0 }
  const picked = [] // [{ r, w, sets[정상인 것] }]
  people.forEach((r) => {
    const sets = kindsFor('NEW_GRAD', r.applicant_type || 'OPEN').filter((t) => types.includes(t)).map((t) => questionSet('NEW_GRAD', r.applicant_no, r.applicant_type || 'OPEN', t))
    const ok = sets.filter((s) => s.status === 'OK' && s.questions.length)
    const bad = sets.filter((s) => !ok.includes(s))
    if (bad.some(needsCheck)) excluded.check += 1
    else if (bad.some((s) => s.status === 'RUNNING')) excluded.running += 1
    else if (bad.length) excluded.other += 1
    if (ok.length) picked.push({ r, w: firstW(r.applicant_no), sets: ok })
  })
  const questions = picked.reduce((n, p) => n + p.sets.reduce((m, s) => m + s.questions.length, 0), 0)
  const tag = date ? date.slice(5).replace('-', '') : '전체'
  const today = todayYmd().replace(/-/g, '')
  const summary = { date: date || null, days, kinds, types, applicants: picked.length, questions, excluded, fileName: `면접질문_신입_${tag}_${today}.xlsx` }
  if (params.countOnly === 'Y') return summary
  if (!questions) throw new ApiError(409, 'QUESTION_EXPORT_EMPTY', '받을 수 있는 질문이 없습니다. 정상적으로 만들어진 질문만 받을 수 있습니다.')
  // 줄 순서: 면접일 → 조 → 순번 → 면접 종류 → 질문 순서. 일정이 없는 지원자는 맨 뒤에 접수번호 순
  picked.sort((x, y) => (x.w && y.w ? String(x.w.date || '9').localeCompare(String(y.w.date || '9')) || x.w.groupCode.localeCompare(y.w.groupCode, 'ko', { numeric: true }) || x.w.order - y.w.order : x.w ? -1 : y.w ? 1 : 0) || x.r.applicant_no.localeCompare(y.r.applicant_no))
  // 예상 꼬리 질문 열은 파일에 든 가장 많은 개수만큼만(설정의 최대가 4개라 많아야 4열)
  const follow = withFollowUps ? Math.max(0, ...picked.flatMap((p) => p.sets.flatMap((s) => s.questions.map((q) => q.followUps.length)))) : 0
  const columns = ['번호', '면접일', '조', '순번', '접수번호', '지원자', '유형', '지원 직군', '면접 종류', '질문 순서', '질문 유형', '질문', ...Array.from({ length: follow }, (_, i) => `예상 꼬리 질문 ${i + 1}`), '참고한 지원자 정보', '만든 때']
  const rows = []
  picked.forEach(({ r, sets }) => sets.forEach((s) => s.questions.forEach((q) => {
    const w = wOf(r.applicant_no, s.interviewType) // 그 면접 종류의 조와 순번
    rows.push([rows.length + 1, w?.date || '', w?.groupCode || '', w ? w.order : '', r.applicant_no, r.name, labelOf(APPLICANT_TYPE, r.applicant_type || 'OPEN'), r.job_category, s.interviewTypeName, q.order, q.typeName, q.text, ...Array.from({ length: follow }, (_, i) => q.followUps[i] || ''), q.basis.join(', '), localYmdHm(s.generatedAt)])
  })))
  // 열 너비(글자 수). 질문 · 꼬리 질문 열은 넓게
  const widths = [6, 11, 7, 6, 12, 9, 7, 16, 10, 8, 18, 60, ...Array(follow).fill(40), 22, 16]
  return { ...summary, sheetName: '면접 질문', columns, rows, widths }
}
const exPeople = () => exRows('exp_applicant').map((r) => ({ id: r.applicant_id, applicantType: r.applicant_type }))
/** 목록 응답에 질문 요약을 붙이고, questionState=CHECK 면 확인이 필요한 지원자만 남긴다 */
function applicantsWithQuestions(track, rows, idOf, typeOf, toRow, params, people) {
  const withSets = rows.map((r) => ({ r, sets: kindsFor(track, typeOf(r)).map((type) => questionSet(track, idOf(r), typeOf(r), type)) }))
  // interviewType(신입 질문 탭의 면접 종류 탭. 2026-12-14): "확인 필요만"은 그 면접 종류가 확인 필요인 지원자, 요약도 그 면접 종류만 센다
  const only = params?.interviewType || ''
  const setsFor = (x) => (only ? x.sets.filter((s) => s.interviewType === only) : x.sets)
  const kept = params?.questionState === 'CHECK' ? withSets.filter((x) => questionStateOf(setsFor(x)) === 'CHECK') : withSets
  const res = paged(kept, params)
  return { ...res, items: res.items.map((x) => ({ ...toRow(x.r), questions: x.sets.map(questionBrief), questionState: questionStateOf(x.sets), ...(track === 'NEW_GRAD' ? ngApplicantState(idOf(x.r), x.sets) : {}) })), questionSummary: questionSummary(track, people, only) }
}
/**
 * 신입 지원자 탭의 지원자 상태 세 칸(2026-12-14 사용자 결정. 명세에 없는 제안 값)
 * - briefState: 사전 리포트. RUNNING(다시 만드는 중) · NONE(모든 면접 종류의 질문이 만들기 전 = 밤 자동 생성이 아직 이 지원자를 만들지 않았다) · READY
 *   (목업은 사전 리포트를 질문과 함께 만든다고 보고 이렇게 센다. 실제로는 사전 리포트 표에 있는지로 정한다)
 * - questionState 는 위의 값(OK · CHECK · RUNNING)이고, 화면이 모든 면접 종류가 만들기 전이면 "만들기 전"으로 보인다
 * - scheduleState: 면접 일정. 일정 파일 칸이 있는 면접 종류(인성 · 직무) 가운데 지원자 일정 파일에 이 지원자의 줄이 있는 것. ALL · PARTIAL · NONE
 * - schedules: [{ interviewType, name, date|null }] 칸의 도움말에 쓴다
 */
/** 지원자 상세의 면접 일정(2026-12-14): 면접 종류마다 { interviewType, name, date, half(오전 · 오후), groupCode } 또는 일정이 없으면 date null */
function ngScheduleOf(no, sets) {
  return sets.map((s) => s.interviewType).filter((t) => NG_KINDS.some((k) => k.code === t)).map((t) => {
    const r = (db.newGradSchedule[slotKey(t, 'APPLICANT')]?.rows || []).find((x) => x.applicant_no === no)
    return { interviewType: t, name: ngKindName(t), date: r?.interview_date || null, half: r?.half || '', groupCode: r?.group_code || '' }
  })
}
function ngApplicantState(no, sets) {
  const kinds = sets.map((s) => s.interviewType).filter((t) => NG_KINDS.some((k) => k.code === t))
  const schedules = kinds.map((t) => ({ interviewType: t, name: ngKindName(t), date: ngDateMap(t).get(no) || null }))
  const have = schedules.filter((x) => x.date).length
  return {
    briefState: briefRunning('NEW_GRAD', no) ? 'RUNNING' : sets.length && sets.every((s) => s.status === 'NONE') ? 'NONE' : 'READY',
    scheduleState: !have ? 'NONE' : have === schedules.length ? 'ALL' : 'PARTIAL',
    schedules,
  }
}
/** 지원자 팝업: 지원자 한 줄 + 사전 리포트 + 면접 종류마다 질문 */
function applicantDetail(track, id) {
  if (track === 'NEW_GRAD') {
    const r = ngRows('applicant').find((x) => x.applicant_no === id)
    if (!r) throw new ApiError(404, 'APPLICANT_NOT_FOUND', '지원자를 찾을 수 없습니다.')
    const sets = kindsFor(track, r.applicant_type || 'OPEN').map((type) => questionSet(track, id, r.applicant_type || 'OPEN', type))
    return { applicant: applicantRow(r), brief: ngBrief(id), ...withBriefState(track, id, sets), questionState: questionStateOf(sets), ...ngApplicantState(id, sets), schedules: ngScheduleOf(id, sets) }
  }
  const r = exRows('exp_applicant').find((x) => x.applicant_id === id)
  if (!r) throw new ApiError(404, 'APPLICANT_NOT_FOUND', '지원자를 찾을 수 없습니다.')
  const sets = kindsFor(track, r.applicant_type).map((type) => questionSet(track, id, r.applicant_type, type))
  const files = attachmentsOf(id)
  return { applicant: expApplicantRow(r), brief: expBrief(id), ...withBriefState(track, id, sets), questionState: questionStateOf(sets), attachments: files, attachmentState: attachmentBrief(files).state }
}
/** 면접위원 화면에서 질문이 비어 있을 때 보여 줄 까닭 */
const questionNote = (s) => (s.questions.length ? '' : s.status === 'RUNNING' ? '관리자가 질문을 다시 만드는 중입니다. 잠시 뒤에 다시 열어 주세요.' : s.status === 'NONE' ? '아직 이 지원자의 질문을 만들지 않았습니다. 다음 자동 생성 때 만들어집니다.' : s.reason ? `${s.reason} 관리자가 질문을 다시 만들면 여기에 나옵니다.` : '')

// ---- 에이전트 ----
const txt = (v) => String(v ?? '').trim()
const agent = (id) => {
  const a = db.agents.find((x) => x.id === String(id))
  if (!a) throw new ApiError(404, 'AGENT_NOT_FOUND', '에이전트를 찾을 수 없습니다.')
  return a
}
// 질문 생성 설정(2026-11-27 사용자 결정): 지원자 한 명에게 만드는 질문의 최대 수(1~10), 질문마다 붙이는 예상 꼬리 질문의 최대 수(0~4).
// 기본 페르소나는 2026-12-03 사용자 지시로 뺐다(질문 준비 탭에서 고르지 않는다).
// 저장한 뒤에 만드는 질문부터 쓴다. 이미 만든 질문은 바뀌지 않고, 다시 만들 때 새 값이 쓰인다.
const PREP_DEFAULT = { maxQuestions: 5, maxFollowUps: 2 }
const PREP_LIMIT = { maxQuestions: { min: 1, max: 10 }, maxFollowUps: { min: 0, max: 4 } }
/** 에이전트의 질문 유형 · 설정을 바꾸기 전에, 그 에이전트로 만든 잠긴 질문을 굳힌다(실제로는 만든 질문을 저장하므로 필요 없다) */
function freezeLocked(a) {
  const ids = a.track === 'NEW_GRAD' ? ngRows('applicant').filter((r) => (r.applicant_type || 'OPEN') === a.applicantType).map((r) => r.applicant_no) : exRows('exp_applicant').filter((r) => r.applicant_type === a.applicantType).map((r) => r.applicant_id)
  ids.forEach((id) => questionSetBase(a.track, id, a.applicantType, a.interviewType))
}
function prepOf(a) {
  // 처음 읽을 때 견본 질문 유형을 넣는다(mocks/question-types.js)
  if (!db.agentPrep.has(a.id)) {
    const items = questionTypeSeeds(a).map((x) => ({ id: newId('QTP', '2026-11-26'), ...x, updatedAt: '2026-11-26T10:00:00', updatedBy: '김서연' }))
    db.agentPrep.set(a.id, { ban: '', banAt: null, banBy: null, items, setting: { ...PREP_DEFAULT, savedAt: null, savedBy: null } })
  }
  const p = db.agentPrep.get(a.id)
  if (p.items.some((x) => !x.rank)) p.items.forEach((x, i) => (x.rank = i + 1))
  return p
}
/** 질문 생성 설정의 지금 값 */
function prepSetting(a) {
  const s = prepOf(a).setting
  return { maxQuestions: s.maxQuestions, maxFollowUps: s.maxFollowUps, savedAt: s.savedAt, savedBy: s.savedBy }
}
/** 질문 준비 탭의 응답: 공통 금지 질문 · 질문 유형 · 질문 생성 설정과 그 범위 */
const prepView = (a) => ({ ...prepOf(a), setting: prepSetting(a), limits: PREP_LIMIT })
function followUpOf(a) {
  if (!db.agentFollowUp.has(a.id)) db.agentFollowUp.set(a.id, { ...D.followUpDefault(a), updatedAt: null, updatedBy: null })
  return db.agentFollowUp.get(a.id)
}
// 리포트 항목 id(2026-12-04 DB 대조 점검 B-1 · C-7). 평가는 이 id 로 잇는다. 항목 이름을 고쳐도 id 는 그대로라 평가가 남는다
// ID는 RPI + 만든 날짜 + 공용 시퀀스 번호(2026-12-05)
const withItemIds = (items, day) => items.map((x) => ({ id: newId('RPI', day), name: x.name, description: x.description || '' }))
function reportOf(a) {
  if (!db.agentReport.has(a.id)) {
    const d = D.reportDefault(a)
    db.agentReport.set(a.id, { ...d, items: withItemIds(d.items, '2026-11-26'), updatedAt: null, updatedBy: null })
  }
  return db.agentReport.get(a.id)
}
/** 목록과 상세에 주는 모양: 붙은 질문 유형의 id · 이름(우선순위 순)을 함께 준다 */
function agentView(a) {
  const p = prepOf(a)
  return {
    ...a, questionTypes: p.items.map((q) => ({ id: q.id, name: q.name, enabled: q.enabled })),
    // 에이전트 관리 목록의 면접 종류 카드에 쓴다(제안 값): 최대 질문 수, 예상 꼬리 질문 수, 실시간 꼬리 질문을 한 번에 추천하는 수, 리포트 항목 수
    maxQuestions: p.setting.maxQuestions, maxFollowUps: p.setting.maxFollowUps, followUpCount: followUpOf(a).count, reportItemCount: reportOf(a).items.length,
    // 지울 수 있는가: 이 면접 종류로 만든 질문 · 면접 일정 · 리포트가 있으면 지울 수 없다(대신 사용 여부 N). 유형의 마지막 면접 종류도 지울 수 없다
    use: agentUse(a), last: db.agents.filter((x) => x.track === a.track && x.applicantType === a.applicantType).length <= 1,
  }
}
/** 이 면접 종류가 쓰인 곳: 질문을 만든 지원자 수(사용 여부를 켠 적이 있으면 그 유형의 지원자), 면접 일정 수(경력), 질문 은행의 질문 수 */
// 쓰는 중: 이 면접 종류로 만든 질문(질문 묶음)이 있는 지원자 · 면접 일정 · 질문 은행의 질문(2026-12-04 DB 대조 점검 B-4, DB 3.16 규칙 1-3.
// 전에는 "사용을 켠 적이 있으면" 그 유형의 지원자 모두를 셌다). 신입 면접 일정은 인성 · 직무 두 면접 종류만 있어 새 면접 종류에는 생기지 않는다
function agentUse(a) {
  const ids = a.enabled || a.everUsed ? (a.track === 'NEW_GRAD' ? ngRows('applicant').filter((r) => (r.applicant_type || 'OPEN') === a.applicantType).map((r) => r.applicant_no) : exRows('exp_applicant').filter((r) => r.applicant_type === a.applicantType).map((r) => r.applicant_id)) : []
  const people = ids.filter((id) => questionSetBase(a.track, id, a.applicantType, a.interviewType).questions.length > 0).length
  const ivs = a.track === 'EXPERIENCED' ? exRows('exp_interview').filter((r) => r.interview_type === a.interviewType && expApplicantRef(r.applicant_id).applicantType === a.applicantType) : []
  const bank = db.bank.filter((x) => x.agentId === a.id).length
  return { applicants: people, interviews: ivs.length, bank, any: people + ivs.length + bank > 0 }
}
/** 쓰인 곳을 한 줄로(0인 것은 뺀다) */
const useText = (u) => [u.applicants && `이 면접 종류로 만든 질문(${u.applicants}명)`, u.interviews && `면접 일정(${u.interviews}건)`, u.bank && `질문 은행의 질문(${u.bank}개)`].filter(Boolean).join(' · ')
const AGENT_NAME_MAX = 20
/** 면접 종류 이름 · 코드 검사. 같은 유형 안에서 겹치지 않는다 */
function checkKind(track, applicantType, body, selfId) {
  const siblings = db.agents.filter((x) => x.track === track && x.applicantType === applicantType && x.id !== selfId)
  if (body.name !== undefined) {
    const name = txt(body.name)
    if (!name) throw new ApiError(400, 'VALIDATION', '면접 종류 이름을 적어 주세요.')
    if (name.length > AGENT_NAME_MAX) throw new ApiError(400, 'VALIDATION', `면접 종류 이름은 ${AGENT_NAME_MAX}자까지 쓸 수 있습니다.`)
    if (siblings.some((x) => x.name === name)) throw new ApiError(409, 'AGENT_NAME_DUPLICATE', '같은 유형에 같은 이름의 면접 종류가 있습니다.')
  }
  if (body.code !== undefined) {
    const code = txt(body.code).toUpperCase()
    if (!/^[A-Z0-9_-]{1,30}$/.test(code)) throw new ApiError(400, 'VALIDATION', '면접 종류 코드는 영문 대문자 · 숫자 · _ · - 로 30자까지 적어 주세요.')
    if (siblings.some((x) => x.interviewType === code)) throw new ApiError(409, 'AGENT_CODE_DUPLICATE', '같은 유형에 같은 코드의 면접 종류가 있습니다.')
  }
}
/** 다른 면접 종류의 설정을 복사한다. parts: QUESTION(질문 유형 · 질문 생성 설정 · 공통 금지 질문) · FOLLOW_UP · REPORT */
function copyKind(to, from, parts) {
  const now = new Date().toISOString()
  const by = me().name
  if (parts.includes('QUESTION')) {
    const p = prepOf(from)
    db.agentPrep.set(to.id, { ban: p.ban, banAt: p.ban ? now : null, banBy: p.ban ? by : null, items: clone(p.items).map((x) => ({ ...x, id: newId('QTP'), updatedAt: now, updatedBy: by })), setting: { ...clone(p.setting), savedAt: now, savedBy: by } })
  }
  if (parts.includes('FOLLOW_UP')) db.agentFollowUp.set(to.id, { ...clone(followUpOf(from)), updatedAt: now, updatedBy: by })
  if (parts.includes('REPORT')) db.agentReport.set(to.id, { ...clone(reportOf(from)), items: withItemIds(reportOf(from).items), updatedAt: now, updatedBy: by }) // 가져온 항목은 새 id
}
const questionType = (p, qid) => {
  const item = p.items.find((x) => x.id === String(qid))
  if (!item) throw new ApiError(404, 'QUESTION_TYPE_NOT_FOUND', '질문 유형을 찾을 수 없습니다.')
  return item
}
// 2026-12-02 대상 조건을 글 한 덩이로(참고 목업 방식): target(RULE 조건에 해당하는 지원자 · ALL 모든 지원자), rule(「지원자 정보.항목」을 넣은 글),
// unsure(판단이 애매하면 SKIP 질문 만들지 않음 · ASK 질문 만들기), testedRule(마지막으로 실제 지원자로 테스트한 때의 rule. 지금 rule 과 다르면 "테스트 안 함").
// 쓸 수 없는 항목이나 모호한 표현이 있어도 서버는 막지 않는다(화면이 저장 전에 묻는다).
// 글 칸의 길이(2026-12-04 DB 대조 점검 C-9). 화면의 maxlength 와 같다. 화면이 DB보다 짧은 칸(페르소나 이름 · 설명, 면접 종류 이름)은 화면 길이로, 화면에 제한이 없던 칸은 DB 칸 길이로.
// 질문 생성 기준 · 꼬리 질문 지침 · 리포트 작성 지침은 DB 가 긴 글(CLOB)이라 막지 않는다
const TEXT_MAX = { typePurpose: 200, typeGroup: 50, typeName: 100, typeDescription: 500, rule: 1000, examples: 1000, fallback: 500, ban: 1000, reportName: 100, reportDescription: 500, personaName: 20, personaDescription: 120 }
/** 글이 길면 400 TEXT_TOO_LONG. subject 는 조사까지 붙인 칸 이름(예: "질문 유형 이름은") */
function maxLen(v, n, subject) {
  if (String(v ?? '').trim().length > n) throw new ApiError(400, 'TEXT_TOO_LONG', `${subject} ${n.toLocaleString()}자까지 적을 수 있습니다.`)
}
function checkQuestionType(b, others) {
  if (!b || !txt(b.name) || !txt(b.description) || !txt(b.criteria)) throw new ApiError(400, 'VALIDATION', '질문 유형 이름, 설명, 질문 생성 기준을 채워 주세요.')
  if (b.target !== 'ALL' && !txt(b.rule)) throw new ApiError(400, 'VALIDATION', '대상 조건을 적어 주세요.')
  maxLen(b.name, TEXT_MAX.typeName, '질문 유형 이름은')
  maxLen(b.description, TEXT_MAX.typeDescription, '설명은')
  maxLen(b.purpose, TEXT_MAX.typePurpose, '확인하려는 것은')
  maxLen(b.group, TEXT_MAX.typeGroup, '묶음 이름은')
  if (b.target !== 'ALL') maxLen(b.rule, TEXT_MAX.rule, '대상 조건은')
  maxLen(b.examples, TEXT_MAX.examples, '질문 예시는')
  maxLen(b.fallback, TEXT_MAX.fallback, '대체 질문은')
  maxLen(b.ban, TEXT_MAX.ban, '금지 질문은')
  if (others.some((x) => x.name === txt(b.name))) throw new ApiError(409, 'QUESTION_TYPE_EXISTS', '같은 이름의 질문 유형이 이미 있습니다.')
}
function cleanQuestionType(b) {
  const all = b.target === 'ALL'
  return {
    name: txt(b.name), description: txt(b.description), criteria: txt(b.criteria),
    target: all ? 'ALL' : 'RULE', rule: all ? '' : txt(b.rule), unsure: b.unsure === 'ASK' ? 'ASK' : 'SKIP', testedRule: all ? '' : txt(b.testedRule),
    examples: txt(b.examples), fallback: txt(b.fallback), ban: txt(b.ban), enabled: b.enabled !== false,
    // 2026-12-14(참고 목업 v4): 확인하려는 것 · 묶음 이름 · 모자랄 때만. 순위(rank)는 순서 저장(order)으로 정한다
    purpose: txt(b.purpose), group: txt(b.group), onlyFill: !!b.onlyFill,
  }
}

// ---- 질문 유형의 대상 조건 테스트(실제 지원자 몇 명으로 판단해 본다. 제안 API) ----
// 실제로는 AI가 대상 조건 글과 지원자 정보를 보고 판단한다. 목업은 이렇게 흉내 낸다:
//  - 그 에이전트의 유형 지원자에서 seed 로 자리를 옮겨 가며 6명을 뽑는다. extra 의 번호(접수번호 · 지원자ID 끝자리)는 맨 앞에 넣는다.
//  - 글에 넣은 항목의 실제 값을 근거로 보여 준다. 항목 바로 뒤에 "N 이상 · 이하 · 미만 · 초과"가 있으면 그 값으로 해당 여부를 정한다.
//  - 값이 모두 비어 있으면 판단 불가. 그 밖에는 번호와 seed 로 해당 · 해당 없음을 정한다. 모호한 표현이 있으면(asks) 넓게 해당으로 본다.
const TEST_SIZE = 6
const hashNum = (str) => [...String(str)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 100003, 7)
// 지원자 정보를 아직 올리거나 가져오지 않았으면 견본 지원자로 테스트한다(목업 전용. 실제로는 올린 지원자만 쓴다)
const testRows = (a, table) => (a.track === 'NEW_GRAD' ? (db.newGradTables[table] ? ngRows(table) : NG.sampleRows(table)) : (db.expTables[table] ? exRows(table) : EX.expSampleRows(table)))
function typeApplicants(a) {
  return a.track === 'NEW_GRAD'
    ? testRows(a, 'applicant').filter((r) => (r.applicant_type || 'OPEN') === a.applicantType).map((r) => ({ id: r.applicant_no, name: r.name }))
    : testRows(a, 'exp_applicant').filter((r) => r.applicant_type === a.applicantType).map((r) => ({ id: r.applicant_id, name: r.name }))
}
/** 지원자 한 명의 항목 값들(여러 줄이면 여러 개). 시스템 계산은 번호로 흉내 낸 값 */
function tokenValues(a, id, t) {
  if (t.source === 'calc') {
    const h = hashNum(id + t.field)
    if (/공백/.test(t.field)) return [String(h % 15)]
    if (/총 경력/.test(t.field)) return [String(12 + (h % 160))]
    return [String(h % 36)]
  }
  const rows = testRows(a, t.source).filter((r) => (a.track === 'NEW_GRAD' ? r.applicant_no : r.applicant_id) === id)
  return rows.map((r) => txt(r[t.field])).filter(Boolean)
}
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** 항목 바로 뒤의 숫자 비교(예: 「…학점」이 4.0 이상, 「…(개월)」 >= 6) */
function compareOf(rule, t) {
  const m = new RegExp(`「${esc(t.L)}\\.${esc(t.c)}」\\s*[이가은는]?\\s*(>=|<=|>|<)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:개월|년|점|건|곳|개)?\\s*(이상|이하|미만|초과)?`).exec(rule)
  if (!m || (!m[1] && !m[3])) return null
  const op = m[1] || { 이상: '>=', 이하: '<=', 미만: '<', 초과: '>' }[m[3]]
  const n = Number(m[2])
  return (v) => ({ '>=': v >= n, '<=': v <= n, '<': v < n, '>': v > n })[op]
}
const short = (v) => (v.length > 24 ? `${v.slice(0, 24)}…` : v)
function judge(a, id, body, salt) {
  // 판단에 쓸 항목은 서버가 대상 조건 글에서 직접 읽는다(2026-12-04 DB 대조 점검 C-8. 전에는 화면이 푼 tokens 를 받았다)
  const tokens = parseRule(body.rule, a.track)
  const vals = tokens.map((t) => ({ t, v: tokenValues(a, id, t) }))
  const shown = vals.filter((x) => x.v.length).slice(0, 2).map((x) => `${x.t.c} ${x.v.slice(0, 3).map(short).join(', ')}${x.v.length > 3 ? ` 외 ${x.v.length - 3}건` : ''}`).join(' · ')
  if (tokens.length && !vals.some((x) => x.v.length)) return { result: 'UNKNOWN', reason: '판단에 필요한 값이 비어 있음' }
  if (Number(body.asks) > 0) return { result: 'HIT', reason: `기준이 분명하지 않아 넓게 해당으로 판단함${shown ? ` · ${shown}` : ''}` }
  const decided = vals.map((x) => ({ x, cmp: compareOf(String(body.rule || ''), x.t) })).filter((d) => d.cmp && d.x.v.some((v) => !Number.isNaN(Number(v))))
  if (decided.length) {
    const ok = decided.every((d) => d.x.v.some((v) => d.cmp(Number(v))))
    return { result: ok ? 'HIT' : 'MISS', reason: shown || '조건에 맞는 값이 없음' }
  }
  const hit = (hashNum(id + salt) % 5) < 2
  if (!tokens.length) return { result: hit ? 'HIT' : 'MISS', reason: hit ? '지원자 정보 전체에서 관련된 내용이 확인됨' : '지원자 정보에서 관련된 내용을 찾지 못함' }
  return { result: hit ? 'HIT' : 'MISS', reason: `${hit ? '조건에 맞는 내용이 확인됨' : '조건에 맞는 내용이 없음'} · ${shown}` }
}
function testRule(a, body) {
  if (!txt(body?.rule)) throw new ApiError(400, 'VALIDATION', '대상 조건을 적어 주세요.')
  const all = typeApplicants(a)
  if (!all.length) throw new ApiError(409, 'NO_APPLICANTS', '이 유형의 지원자가 아직 없어 테스트할 수 없습니다.')
  const seed = Number(body.seed) || 0
  const extra = (Array.isArray(body.extra) ? body.extra : []).map((x) => txt(x)).filter(Boolean).map((key) => {
    const hit = all.find((p) => p.id === key || p.id.endsWith(key))
    if (!hit) throw new ApiError(404, 'APPLICANT_NOT_FOUND', `이 유형의 지원자 가운데 번호가 ‘${key}’인 사람이 없습니다.`)
    return hit
  })
  const start = (seed * 5) % all.length
  const picked = [...all.slice(start), ...all.slice(0, start)].slice(0, TEST_SIZE)
  const people = [...extra, ...picked].filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i)
  const salt = `${seed}:${txt(body.rule).length}`
  return { rows: people.map((p) => ({ id: p.id, name: p.name, ...judge(a, p.id, body, salt) })), total: all.length, testedRule: txt(body.rule) }
}
/** 가져올 수 있는 질문 유형: 같은 구분의 다른 면접 종류(다른 유형 포함)에 있는 것. 같은 구분이면 지원자 정보가 같다 */
function importable(a) {
  return db.agents.filter((x) => x.track === a.track && x.id !== a.id).map((x) => ({
    agentId: x.id, label: [labelOf(APPLICANT_TYPE, x.applicantType), x.name || labelOf(INTERVIEW_TYPE, x.interviewType)].join(' · '),
    items: prepOf(x).items.map((q) => ({ id: q.id, name: q.name, description: q.description, target: q.target, rule: q.rule })),
  })).filter((g) => g.items.length)
}

function paged(all, params) {
  const size = Math.min(200, Number(params?.size) || 20)
  const page = Number(params?.page) || 0
  return { items: all.slice(page * size, (page + 1) * size), page, size, total: all.length }
}

// ---- 라우트 ----
const routes = [
  ['POST', '/auth/dev-login', (_, { body }) => {
    // 일정에 든 면접위원은 사용자 화면을 연 적이 없어도 로그인할 수 있어야 한다: 찾기 전에 일정으로 사용자를 맞춘다
    syncGrants()
    const no = String(body.employeeNo || '').trim().toUpperCase()
    let user = db.users.find((u) => u.employeeNo === no)
    // 부서로 관리자 권한을 받은 사람은 사용자로 없어도 들어온다(인사 정보에서 찾아 사용자로 둔다. 개인 관리자 줄은 없다)
    if (!user) {
      const p = D.hrDirectory.find((x) => x.employeeNo === no)
      if (p && deptByName(p.department)) {
        user = { id: nextId(), ...p, role: 'INTERVIEWER', jobCodes: [], roleAt: new Date().toISOString(), roleBy: '부서 권한' }
        db.users.push(user)
      }
    }
    // 쓸 수 있는 권한이 없으면 403 GRANT_NONE 하나로 막는다(2026-12-02 결정. 전에는 등록되지 않은 사번 401 · 권한이 끝난 사람 403 GRANT_EXPIRED 로 나눴다)
    const none = () => new ApiError(403, 'GRANT_NONE', '면접위원 권한이 없습니다. 면접 일정에 들어가면 권한이 생깁니다.')
    if (!user) throw none()
    if (roleOf(user) === 'INTERVIEWER') {
      // 목업: 면접위원이 처음 로그인하면 견본 일정을 채운다(seedForInterviewer). 그 일정으로 권한을 계산한다
      seedForInterviewer()
      syncGrants()
      if (!activeGrant(user)) throw none()
    }
    db.me = user
    return { accessToken: `mock.${user.id}`, refreshToken: `mock-r.${user.id}`, expiresIn: 1800, user: { ...user, role: roleOf(user), grant: grantView(user) } }
  }],
  ['POST', '/auth/logout', () => {
    db.me = null
    return null
  }],
  ['GET', '/me', () => me()],

  // 채용 시즌 목록. summary 는 명세에 아직 없는 제안 값(docs/dev-reference-v2.md 7절)
  ['GET', '/recruitments', (_, { params }) => ({ items: db.recruitments.filter((r) => !params?.track || r.track === params.track) })],

  ['GET', '/interviews', (_, { params }) => {
    let rows = db.interviews
    if (params?.mine === true || params?.mine === 'true') rows = rows.filter((i) => i.interviewerIds.includes(me().id))
    if (params?.status) rows = rows.filter((i) => i.status === params.status)
    if (params?.recruitmentId) rows = rows.filter((i) => cand(i.candidateId).recruitmentId === Number(params.recruitmentId))
    return paged(rows.map(interviewView), params)
  }],

  // ---- 에이전트(명세에 아직 없는 제안). 모두 관리자만 ----
  ['GET', '/agents', () => {
    adminOnly()
    return { items: db.agents.map(agentView) }
  }],
  ['GET', '/agents/:id', ([id]) => {
    adminOnly()
    return agentView(agent(id))
  }],
  // 면접 종류 추가(2026-11-27 사용자 결정). 다른 면접 종류에서 설정을 복사할 수 있다(같은 구분에서만). 처음에는 사용 여부 N
  ['POST', '/agents', (_, { body }) => {
    adminOnly()
    const track = body?.track
    const applicantType = body?.applicantType
    if (!db.agents.some((x) => x.track === track && x.applicantType === applicantType)) throw new ApiError(400, 'VALIDATION', '구분과 유형을 확인해 주세요.')
    if (track === 'EXPERIENCED' && !txt(body?.code)) throw new ApiError(400, 'VALIDATION', '면접 종류 코드를 적어 주세요.')
    checkKind(track, applicantType, { name: body?.name, ...(track === 'EXPERIENCED' ? { code: body.code } : {}) })
    const from = body?.copyFrom?.agentId ? agent(body.copyFrom.agentId) : null
    if (from && from.track !== track) throw new ApiError(400, 'COPY_TRACK_MISMATCH', '신입과 경력은 참고하는 지원자 정보가 달라 서로 복사할 수 없습니다.')
    // ID는 AGT + 오늘 + 공용 시퀀스 번호. 지운 면접 종류의 것을 다시 쓰지 않는다
    const id = newId('AGT')
    const order = Math.max(0, ...db.agents.filter((x) => x.track === track && x.applicantType === applicantType).map((x) => x.order)) + 1
    // 신입은 일정 파일에 면접 종류 칸이 없어 코드를 시스템이 붙인다: KIND_ + 에이전트 ID의 날짜 · 번호 16자리(21자. DB 설계 agent-db.md 2절 3번, 2026-12-05)
    // 경력은 채용 시스템의 면접 종류 코드를 관리자가 적는다
    const a = { id, track, applicantType, interviewType: track === 'EXPERIENCED' ? txt(body.code).toUpperCase() : `KIND_${id.slice(3)}`, name: txt(body.name), order, liveEnabled: typeof body?.liveEnabled === 'boolean' ? body.liveEnabled : from ? from.liveEnabled : false, enabled: false, everUsed: false }
    db.agents.push(a)
    if (from) copyKind(a, from, Array.isArray(body.copyFrom.parts) ? body.copyFrom.parts : ['QUESTION', 'FOLLOW_UP', 'REPORT'])
    if (!db.agentPrep.has(a.id)) db.agentPrep.set(a.id, { ban: '', banAt: null, banBy: null, items: [], setting: { ...PREP_DEFAULT, savedAt: null, savedBy: null } })
    return agentView(a)
  }],
  ['PATCH', '/agents/:id', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    // 이름(언제든) · 코드(경력만. 쓰인 곳이 없을 때만: 이미 이어진 일정 · 질문이 끊기지 않게)
    if (body?.name !== undefined || body?.code !== undefined) {
      if (body.code !== undefined && a.track !== 'EXPERIENCED') throw new ApiError(400, 'VALIDATION', '신입의 면접 종류 코드는 시스템이 정합니다.')
      if (body.code !== undefined && txt(body.code).toUpperCase() !== a.interviewType && agentUse(a).any) throw new ApiError(409, 'AGENT_IN_USE', '이 면접 종류로 만든 질문이나 면접 일정이 있어 코드를 바꿀 수 없습니다.')
      checkKind(a.track, a.applicantType, body, a.id)
      if (body.name !== undefined) a.name = txt(body.name)
      if (body.code !== undefined) a.interviewType = txt(body.code).toUpperCase()
    }
    if (typeof body?.liveEnabled === 'boolean') a.liveEnabled = body.liveEnabled
    if (typeof body?.enabled === 'boolean') {
      a.enabled = body.enabled
      if (a.enabled) a.everUsed = true
    }
    return agentView(a)
  }],
  // 면접 종류 삭제: 쓰인 곳이 없고 유형의 마지막이 아닐 때만
  ['DELETE', '/agents/:id', ([id]) => {
    adminOnly()
    const a = agent(id)
    if (db.agents.filter((x) => x.track === a.track && x.applicantType === a.applicantType).length <= 1) throw new ApiError(409, 'AGENT_LAST', '유형마다 면접 종류가 하나는 있어야 합니다.')
    const use = agentUse(a)
    if (use.any) throw new ApiError(409, 'AGENT_IN_USE', `${useText(use)}이 있어 지울 수 없습니다. 대신 사용 여부를 N으로 바꿔 주세요.`)
    db.agents.splice(db.agents.indexOf(a), 1)
    ;[db.agentPrep, db.agentFollowUp, db.agentReport].forEach((m) => m.delete(a.id))
    return { ok: true }
  }],
  // 질문 준비
  ['GET', '/agents/:id/question-types', ([id]) => {
    adminOnly()
    return prepView(agent(id))
  }],
  ['PUT', '/agents/:id/question-ban', ([id], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    maxLen(body?.ban, TEXT_MAX.ban, '공통 금지 질문은')
    Object.assign(p, { ban: txt(body?.ban), banAt: new Date().toISOString(), banBy: me().name })
    return prepView(agent(id))
  }],
  // 질문 생성 설정: 최대 질문 수 · 질문마다 예상 꼬리 질문 수(기본 페르소나는 2026-12-03에 뺐다)
  ['PUT', '/agents/:id/question-setting', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    const inRange = (v, lim) => Number.isInteger(v) && v >= lim.min && v <= lim.max
    const maxQuestions = Number(body?.maxQuestions)
    const maxFollowUps = Number(body?.maxFollowUps)
    if (!inRange(maxQuestions, PREP_LIMIT.maxQuestions) || !inRange(maxFollowUps, PREP_LIMIT.maxFollowUps)) throw new ApiError(400, 'VALIDATION', '질문은 1~10개, 예상 꼬리 질문은 0~4개 사이에서 정해 주세요.')
    freezeLocked(a)
    prepOf(a).setting = { maxQuestions, maxFollowUps, savedAt: new Date().toISOString(), savedBy: me().name }
    return prepView(a)
  }],
  ['POST', '/agents/:id/question-types', ([id], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    checkQuestionType(body, p.items)
    freezeLocked(agent(id))
    const item = { id: newId('QTP'), ...cleanQuestionType(body), rank: Math.max(0, ...p.items.map((x) => x.rank || 0)) + 1, updatedAt: new Date().toISOString(), updatedBy: me().name }
    p.items.push(item)
    return item
  }],
  // 대상 조건에서 고를 수 있는 지원자 정보와 항목(제안 API. 2026-12-04 DB 대조 점검 C-8): { items[{ key, name, rows(one · many · calc), fields[{ key, name, type(date · num · code · text · calc), hint }] }] }. 마지막 묶음이 시스템 계산
  ['GET', '/agents/:id/applicant-sources', ([id]) => {
    adminOnly()
    return { items: sourceGroups(agent(id).track) }
  }],
  // 대상 조건 테스트(제안 API): { rule, asks(모호한 표현 수), seed, extra[번호] }(판단에 쓸 항목은 서버가 rule 에서 읽는다) → { rows[{ id, name, result(HIT · MISS · UNKNOWN), reason }], total, testedRule }
  ['POST', '/agents/:id/question-types/test', ([id], { body }) => {
    adminOnly()
    return testRule(agent(id), body)
  }],
  // 다른 면접 종류에서 가져오기(제안 API)
  ['GET', '/agents/:id/question-types/importable', ([id]) => {
    adminOnly()
    return { groups: importable(agent(id)) }
  }],
  // { items[{ agentId, id }] } → 맨 아래 순위에 복사한다. 같은 이름이 있으면 " (가져옴)"을 붙이고, 테스트 기록은 지운다
  ['POST', '/agents/:id/question-types/import', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    const p = prepOf(a)
    const picks = Array.isArray(body?.items) ? body.items : []
    if (!picks.length) throw new ApiError(400, 'VALIDATION', '가져올 질문 유형을 골라 주세요.')
    const groups = importable(a)
    const found = picks.map((x) => {
      const from = db.agents.find((g) => g.id === String(x.agentId) && groups.some((y) => y.agentId === g.id))
      const item = from && prepOf(from).items.find((q) => q.id === String(x.id))
      if (!item) throw new ApiError(404, 'QUESTION_TYPE_NOT_FOUND', '가져올 질문 유형을 찾을 수 없습니다.')
      return item
    })
    freezeLocked(a)
    const now = new Date().toISOString()
    found.forEach((item) => {
      // 같은 이름이 있으면 " (가져옴)", 그래도 있으면 " (가져옴 2)" … 를 붙인다. 앞서 붙은 것은 떼고 붙이며, 이름 길이(100자)를 넘으면 앞 이름을 줄인다(2026-12-04 DB 대조 점검 C-9. 전에는 " (가져옴)"이 끝없이 겹쳤다)
      const base = item.name.replace(/( \(가져옴( \d+)?\))+$/, '')
      let name = base
      for (let n = 1; p.items.some((x) => x.name === name); n++) {
        const tag = n === 1 ? ' (가져옴)' : ` (가져옴 ${n})`
        name = base.slice(0, TEXT_MAX.typeName - tag.length) + tag
      }
      p.items.push({ ...clone(item), id: newId('QTP'), name, testedRule: '', rank: Math.max(0, ...p.items.map((x) => x.rank || 0)) + 1, updatedAt: now, updatedBy: me().name })
    })
    return { ...prepView(a), added: found.length }
  }],
  ['POST', '/agents/:id/question-types/order', ([id], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    const ids = Array.isArray(body?.ids) ? body.ids.map(String) : [] // ID는 글자(QTP…)라 숫자로 바꾸지 않는다(2026-12-05)
    if (ids.length !== p.items.length || p.items.some((x) => !ids.includes(x.id))) throw new ApiError(400, 'VALIDATION', '질문 유형 순서를 다시 확인해 주세요.')
    // ranks(2026-12-14): { 질문 유형 id: 순위 }. 같은 순위 묶음은 같은 수. 순서대로 1부터 줄지 않아야 한다. 없으면 한 줄에 한 순위
    const ranks = body?.ranks && typeof body.ranks === 'object' ? body.ranks : null
    const seq = ids.map((x, i) => (ranks ? Number(ranks[x]) : i + 1))
    if (seq.some((r, i) => !Number.isInteger(r) || r < 1 || (i && r < seq[i - 1]) || (i && r > seq[i - 1] + 1) || (!i && r !== 1))) throw new ApiError(400, 'VALIDATION', '질문 유형의 순위를 다시 확인해 주세요.')
    freezeLocked(agent(id))
    p.items.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id))
    p.items.forEach((x) => (x.rank = seq[ids.indexOf(x.id)]))
    return p
  }],
  ['PUT', '/agents/:id/question-types/:qid', ([id, qid], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    const item = questionType(p, qid)
    checkQuestionType(body, p.items.filter((x) => x !== item))
    freezeLocked(agent(id))
    Object.assign(item, cleanQuestionType(body), { updatedAt: new Date().toISOString(), updatedBy: me().name })
    return item
  }],
  ['DELETE', '/agents/:id/question-types/:qid', ([id, qid]) => {
    adminOnly()
    const p = prepOf(agent(id))
    const item = questionType(p, qid)
    freezeLocked(agent(id))
    p.items = p.items.filter((x) => x !== item)
    return null
  }],
  // 꼬리 질문 추천
  ['GET', '/agents/:id/follow-up', ([id]) => {
    adminOnly()
    return followUpOf(agent(id))
  }],
  ['GET', '/agents/:id/follow-up/default', ([id]) => {
    adminOnly()
    return D.followUpDefault(agent(id))
  }],
  ['PUT', '/agents/:id/follow-up', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    if (!txt(body?.prompt)) throw new ApiError(400, 'VALIDATION', 'AI에게 주는 지침을 적어 주세요.')
    maxLen(body?.ban, TEXT_MAX.ban, '금지 질문은')
    const s = { prompt: txt(body.prompt), count: Math.min(3, Math.max(1, Number(body.count) || 1)), usePersonaTone: body.usePersonaTone !== false, ban: txt(body.ban), updatedAt: new Date().toISOString(), updatedBy: me().name }
    db.agentFollowUp.set(a.id, s)
    return s
  }],
  // 리포트 작성
  ['GET', '/agents/:id/report', ([id]) => {
    adminOnly()
    return reportOf(agent(id))
  }],
  ['GET', '/agents/:id/report/default', ([id]) => {
    adminOnly()
    return D.reportDefault(agent(id))
  }],
  ['PUT', '/agents/:id/report', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    // 리포트 항목은 id 를 주고받는다(2026-12-04): 이 에이전트에 있던 id 면 그 항목을 고치고, 없거나 모르는 id 면 새로 만든다(다른 에이전트에서 가져온 것 · 기본값 포함)
    const had = new Set(reportOf(a).items.map((x) => x.id))
    const used = new Set()
    const keepId = (v) => (had.has(v) && !used.has(v) ? (used.add(v), v) : null)
    const items = Array.isArray(body?.items) ? body.items.map((x) => ({ id: keepId(x?.id), name: txt(x?.name), description: txt(x?.description) })) : []
    if (!items.length || items.some((x) => !x.name)) throw new ApiError(400, 'VALIDATION', '리포트 항목의 이름을 채워 주세요.')
    items.forEach((x) => {
      maxLen(x.name, TEXT_MAX.reportName, '리포트 항목 이름은')
      maxLen(x.description, TEXT_MAX.reportDescription, '리포트 항목의 기준은')
    })
    if (new Set(items.map((x) => x.name)).size !== items.length) throw new ApiError(409, 'REPORT_ITEM_EXISTS', '같은 이름의 리포트 항목이 있습니다.')
    const include = { good: !!body?.include?.good, bad: !!body?.include?.bad, quote: !!body?.include?.quote, unknown: !!body?.include?.unknown }
    if (!Object.values(include).some(Boolean)) throw new ApiError(400, 'VALIDATION', '리포트 항목마다 정리할 내용을 하나 이상 골라 주세요.')
    if (!txt(body?.prompt)) throw new ApiError(400, 'VALIDATION', '리포트 작성 지침을 적어 주세요.')
    items.forEach((x) => x.id || (x.id = newId('RPI')))
    const s = { items, include, prompt: txt(body.prompt), updatedAt: new Date().toISOString(), updatedBy: me().name }
    db.agentReport.set(a.id, s)
    return s
  }],
  ['POST', '/agents/:id/follow-up/test', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    if (!a.liveEnabled) throw new ApiError(409, 'LIVE_DISABLED', '면접 AI를 쓰지 않는 에이전트는 실시간 꼬리 질문이 없어 테스트할 수 없습니다.')
    if (!txt(body?.answer)) throw new ApiError(400, 'VALIDATION', '샘플 답변을 적어 주세요.')
    const count = Math.min(3, Math.max(1, Number(body?.setting?.count) || 1))
    return { items: D.followUpSamples.slice(0, count) }
  }],

  // ---- 신입(명세에 아직 없는 제안). 모두 관리자만 ----
  ['GET', '/new-grad/applicant-files', () => {
    adminOnly()
    return {
      items: NG.APPLICANT_TABLES.map((t) => ({ table: t.key, name: t.name, upload: uploadView(db.newGradTables[t.key]) })),
      applicantCount: ngRows('applicant').length,
      orphanRows: orphanRows(),
    }
  }],
  ['POST', '/new-grad/applicant-files', (_, { form }) => {
    adminOnly()
    const fileName = excelName(form)
    const table = String(form.get('table') || '')
    const meta = NG.APPLICANT_TABLES.find((t) => t.key === table)
    if (!meta) throw new ApiError(400, 'VALIDATION', '어느 정보의 파일인지 골라 주세요.')
    // 같은 정보를 다시 올리면 그 테이블이 새 파일의 내용으로 바뀐다. 다만 면접일이 지난 지원자의 줄은 앞의 것을 그대로 둔다(2026-11-27 사용자 결정)
    const closed = new Set(ngRows('applicant').map((r) => r.applicant_no).filter((no) => applicantClosed('NEW_GRAD', no).closed))
    // 시즌의 유형이 지원자 모두의 유형이다(2026-12-14 사용자 결정). 파일의 유형 값은 보지 않고, 다시 올리면 그 정보 전체가 새 파일의 내용으로 바뀐다.
    // ("파일에 든 유형의 줄만 바꾸기"(2026-12-03)는 시즌에 유형이 하나뿐이라 없앴다.) 면접일이 지난 지원자의 줄은 앞의 것을 그대로 둔다
    const sn = db.ngSeasons.find((x) => x.id === db.ngActive)
    const old = db.newGradTables[table]?.rows || []
    const fresh = seasonSampleRows(table, sn?.applicantType || 'OPEN') // 목업은 파일을 읽지 않는다: 견본 줄을 올린 것으로 본다
    const kept = keepClosedRows(fresh, old, 'applicant_no', closed)
    const rows = kept.rows
    db.newGradTables[table] = { fileName, rows, uploadedAt: new Date().toISOString(), uploadedBy: me().name, kept: kept.kept }
    // 준비 중인 시즌에 지원자 파일을 처음 올리면 진행 중이 된다(2026-12-05 사용자 결정. 어느 정보의 파일이든 처음 한 번)
    if (sn?.status === 'READY') sn.status = 'OPEN'
    return { table, name: meta.name, ...uploadResult(db.newGradTables[table]) }
  }],
  // ---- 신규 채용: 2026-12-03 사용자 지시로 주석 처리했다(채용 시즌으로 바꿈. 나중에 필요하면 지운다) ----
  /*
  // 신규 채용(2026-12-03 사용자 지시). GET: 안내 창에 보일 것 { applicants, byType[{ applicantType, count }], scheduled, upcoming, lastInterviewDate, groups, interviewers }
  ['GET', '/new-grad/new-recruitment', () => {
    adminOnly()
    return newRecruitmentInfo()
  }],
  // POST: 지금 있는 신입 지원자를 모두 삭제로 표시하고(삭제 유무 Y · 삭제일 YYYYMMDD) 면접 일정을 모두 지운다 → { deleted, deletedDate, groups(지운 조의 수) }. 지울 지원자가 없으면 409 NO_APPLICANTS
  ['POST', '/new-grad/new-recruitment', () => {
    adminOnly()
    return startNewRecruitment()
  }],
  */
  // ---- 채용 시즌(2026-12-03 사용자 결정): 목록 · 등록 · 마감 · 지우기(다시 열기는 2026-12-05에 없앴다) ----
  // 목록: 지우지 않은 시즌을 최근에 만든 것부터. 시즌마다 seasonSummary
  ['GET', '/new-grad/seasons', () => {
    adminOnly()
    return { items: liveSeasons().filter(listed).sort((a, b) => b.id.localeCompare(a.id)).map(seasonSummary) } // 마감 후 30일이 지난 시즌은 빠진다
  }],
  // 등록: { name, year, half } → 진행 중인 새 시즌
  ['POST', '/new-grad/seasons', (_, { body }) => {
    adminOnly()
    return seasonSummary(createSeason(body))
  }],
  // 아래는 주소가 /new-grad/seasons/{번호}… 인 요청이다(mockRequest 가 /new-grad/season… 으로 바꿔 부른다. ctx.season = 그 시즌)
  ['GET', '/new-grad/season', (_, { season }) => {
    adminOnly()
    return seasonSummary(season)
  }],
  // 마감: 그 시즌의 올리기 · 고치기 · 질문 다시 만들기를 막는다(보기만). 면접위원 화면에서도 빠진다
  ['POST', '/new-grad/season/close', (_, { season }) => {
    adminOnly()
    if (season.status === 'CLOSED') throw new ApiError(409, 'SEASON_ALREADY_CLOSED', '이미 마감한 채용 시즌입니다. 화면을 새로 읽어 주세요.')
    const now = new Date().toISOString()
    Object.assign(season, { status: 'CLOSED', closedAt: now, updatedAt: now, updatedBy: me().name }) // 준비 중에서도 마감할 수 있다
    db.ngRegenPlan = null // 예약해 둔 "모두 다시 만들기"는 없앤다
    syncGrants()
    return seasonSummary(season)
  }],
  // 다시 열기(POST /new-grad/season/reopen)는 2026-12-05 사용자 결정으로 없앴다. 마감은 되돌리지 않는다
  // 지우기(삭제 표시). 진행 중 · 마감 어느 쪽이든 지울 수 있다 → { id }
  ['DELETE', '/new-grad/season', (_, { season }) => {
    adminOnly()
    deleteSeason(season)
    return { id: season.id }
  }],
  ['GET', '/new-grad/applicants', (_, { params, season }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    let rows = ngRows('applicant')
    // 지원부문 셀렉트 박스에 넣을 값: 거르기 전의 지원자 전체에서 모은다(가나다순)
    const applyDivisions = [...new Set(rows.map((r) => r.apply_division).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'))
    if (params?.applicantType) rows = rows.filter((r) => r.applicant_type === params.applicantType)
    if (params?.applyDivision) rows = rows.filter((r) => r.apply_division === params.applyDivision)
    if (k) rows = rows.filter((r) => r.name.toLowerCase().includes(k) || r.applicant_no.toLowerCase().includes(k))
    return { ...applicantsWithQuestions('NEW_GRAD', rows, (r) => r.applicant_no, (r) => r.applicant_type || 'OPEN', applicantRow, params, ngPeople()), applyDivisions, interviewKinds: ngInterviewKinds(season) }
  }],
  // 지원자 한 명: 사전 리포트와 면접 종류마다 만들어진 질문(팝업)
  ['GET', '/new-grad/applicants/:no', ([no], { season }) => {
    adminOnly()
    const d = applicantDetail('NEW_GRAD', no)
    // 마감한 채용 시즌(2026-12-03)은 보기만 한다: 면접 종류마다 locked 로 주어 화면이 다시 만들기 단추를 그리지 않는다
    if (season?.status === 'CLOSED') d.interviews = d.interviews.map((x) => ({ ...x, locked: true }))
    return d
  }],
  // 그 지원자의 질문을 다시 만든다. { interviewType } 을 주면 그 면접 종류(정상이어도), 안 주면 확인이 필요한 면접 종류 모두.
  // { interviewType, questionIds } 를 주면 그 면접 종류에서 고른 질문 · 예상 꼬리 질문만(2026-12-03 사용자 지시. regeneratePicked)
  // 사전 리포트만 다시 만든다(질문은 그대로. 2026-12-09). 답은 지원자 팝업과 같은 모양
  ['POST', '/new-grad/applicants/:no/pre-interview-report/regenerate', ([no]) => {
    adminOnly()
    const d = applicantDetail('NEW_GRAD', no)
    regenerateBrief('NEW_GRAD', no, d.applicant.applicantType || 'OPEN')
    return applicantDetail('NEW_GRAD', no)
  }],
  ['POST', '/new-grad/applicants/:no/questions/regenerate', ([no], { body }) => {
    adminOnly()
    const d = applicantDetail('NEW_GRAD', no)
    if (body?.questionIds?.length) regeneratePicked('NEW_GRAD', no, d.applicant.applicantType || 'OPEN', body.interviewType, body.questionIds)
    else regenerateQuestions('NEW_GRAD', no, d.applicant.applicantType || 'OPEN', body?.interviewType || '')
    return applicantDetail('NEW_GRAD', no)
  }],
  // 확인이 필요한 지원자 모두의 질문을 다시 만든다
  // body { startAt?: "HH:mm" }: 없으면 지금 모두 만들고, 있으면 그 시각으로 예약한다(오늘 그 시각이 지났으면 내일). 예약은 하나만 둔다
  ['POST', '/new-grad/questions/regenerate-check', (_, { body }) => {
    adminOnly()
    const at = txt(body?.startAt)
    const only = txt(body?.interviewType) // 면접 종류 하나만(2026-12-14). 없으면 모두
    if (!at) {
      const r = regenerateCheckQuestions('NEW_GRAD', ngPeople(), only)
      db.ngRegenPlan = null
      return { ...r, startAt: null }
    }
    if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(at)) throw new ApiError(400, 'VALIDATION', '시작 시각은 21:00 처럼 시:분으로 적어 주세요.')
    // 목업은 예약만 적어 둔다(그 시각이 되어도 스스로 만들지 않는다). 다시 만들 것이 없으면 예약하지 않는다
    let applicants = 0
    let sets = 0
    ngPeople().forEach((p) => {
      const n = kindsFor('NEW_GRAD', p.applicantType).filter((type) => !only || type === only).map((type) => questionSet('NEW_GRAD', p.id, p.applicantType, type)).filter((s) => needsCheck(s) && s.agent).length
      if (n) applicants += 1
      sets += n
    })
    if (!applicants) throw new ApiError(409, 'QUESTION_NOTHING', '다시 만들 질문이 없습니다.')
    const now = new Date()
    const start = new Date(now)
    start.setHours(Number(at.split(':')[0]), Number(at.split(':')[1]), 0, 0)
    if (start <= now) start.setDate(start.getDate() + 1)
    db.ngRegenPlan = { startAt: start.toISOString(), requestedAt: now.toISOString(), requestedBy: me().name, interviewType: only || null }
    return { applicants, sets, startAt: db.ngRegenPlan.startAt }
  }],
  ['GET', '/new-grad/questions/regenerate-plan', () => {
    adminOnly()
    return db.ngRegenPlan ? { ...db.ngRegenPlan, started: new Date(db.ngRegenPlan.startAt) <= new Date() } : { startAt: null, requestedAt: null, requestedBy: null, interviewType: null, started: null }
  }],
  ['DELETE', '/new-grad/questions/regenerate-plan', () => {
    adminOnly()
    db.ngRegenPlan = null
    return null
  }],
  // 면접 질문 엑셀 내려받기(2026-11-27 사용자 요청). 정상(OK)으로 만들어진 질문만, 한 줄에 질문 하나. countOnly=Y 면 줄 없이 수만 준다(창을 열 때)
  ['GET', '/new-grad/questions/export', (_, { params }) => {
    adminOnly()
    return ngQuestionExport(params || {})
  }],
  ['GET', '/new-grad/schedule-files', () => {
    adminOnly()
    // 칸 넷: 면접 종류(인성 · 직무) × 파일(지원자 일정 · 면접위원)
    return { items: NG_KINDS.flatMap((k) => NG.SCHEDULE_FILES.map((t) => ({ interviewType: k.code, interviewTypeName: k.name, kind: t.key, name: t.name, upload: uploadView(db.newGradSchedule[slotKey(k.code, t.key)]) }))) }
  }],
  ['POST', '/new-grad/schedule-files', (_, { form }) => {
    adminOnly()
    const fileName = excelName(form)
    const kind = String(form.get('kind') || '')
    const meta = NG.SCHEDULE_FILES.find((t) => t.key === kind)
    if (!meta) throw new ApiError(400, 'VALIDATION', '지원자 일정 파일인지 면접위원 파일인지 골라 주세요.')
    // 면접 종류는 파일을 넣은 칸이 정한다(2026-12-03 사용자 결정). 파일 안에 면접 종류 열은 없다
    const type = ngKindOf(String(form.get('interviewType') || ''))
    const slot = slotKey(type, kind)
    // 다시 올리면 그 칸의 일정 전체가 새 파일의 내용으로 바뀐다(2026-12-14: 시즌에 유형이 하나뿐이라 "파일에 든 유형의 줄만 바꾸기"(2026-12-03)를 없앴다)
    let fresh = kind === 'APPLICANT' ? NG.scheduleApplicantRows(type) : NG.scheduleInterviewerRows(type)
    // 면접일이 지난 조는 그대로 둔다(2026-12-04 DB 대조 점검 C-3. 지원자 파일이 면접일이 지난 지원자를 남기는 것과 같다).
    // 앞 줄에서 그 조의 줄을 남기고, 새 파일의 그 조 줄과 그 조에 든 지원자의 줄은 버린다. 남긴 조 수는 올린 기록에 적는다(keptGroups)
    // 앞 줄이 없는 조(이 파일을 처음 올린다)는 남길 것이 없으므로 새 파일의 줄을 그대로 쓴다
    const pastCodes = new Set(scheduleGroups(type).filter((g) => g.locked).map((g) => g.groupCode))
    const keptPast = (db.newGradSchedule[slot]?.rows || []).filter((r) => pastCodes.has(r.group_code))
    const keepCodes = new Set(keptPast.map((r) => r.group_code))
    const pastNos = new Set(schedRows(type, 'APPLICANT').filter((r) => keepCodes.has(r.group_code)).map((r) => r.applicant_no))
    fresh = fresh.filter((r) => !keepCodes.has(r.group_code) && !(kind === 'APPLICANT' && pastNos.has(r.applicant_no)))
    const keptGroups = keepCodes.size
    const rows = [...keptPast, ...fresh]
    db.newGradSchedule[slot] = { fileName, rows, uploadedAt: new Date().toISOString(), uploadedBy: me().name, keptGroups }
    // 파일을 다시 올리면 화면에서 고친 내용은 새 파일의 내용으로 바뀐다. 면접일이 지난 조는 그대로 둔다
    if (kind === 'APPLICANT') {
      [...db.ngGroupMeta.keys()].filter((k) => k.startsWith(`${type}:`) && !keepCodes.has(k.slice(type.length + 1))).forEach((k) => db.ngGroupMeta.delete(k))
    }
    db.ngScheduleRev += 1
    return { interviewType: type, interviewTypeName: ngKindName(type), kind, name: meta.name, ...uploadResult(db.newGradSchedule[slot]) }
  }],
  // 경력: 지원자 정보는 채용 시스템에서 API로 가져온다(엑셀을 올리지 않는다)
  ['GET', '/experienced/applicant-sync', () => {
    adminOnly()
    return expSyncView()
  }],
  ['POST', '/experienced/applicant-sync', async () => {
    adminOnly()
    await wait(1400) // 채용 시스템을 부르는 시간 흉내
    expSync(me().name)
    return expSyncView()
  }],
  // 경력 면접 일정: 지원자 정보를 가져올 때 함께 들어온 일정. 보기만 한다
  ['GET', '/experienced/schedule', (_, { params }) => {
    adminOnly()
    const now = Date.now()
    const k = txt(params?.q).toLowerCase()
    const all = exRows('exp_interview').map((r) => expInterviewRow(r, now))
    let rows = all
    if (k) rows = rows.filter((x) => x.applicant.name.toLowerCase().includes(k) || x.applicant.applicantId.toLowerCase().includes(k))
    const days = new Map()
    rows.forEach((x) => days.set(x.date, (days.get(x.date) || 0) + 1))
    if (params?.date) rows = rows.filter((x) => x.date === params.date)
    rows.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.room.localeCompare(b.room, 'ko'))
    const has = new Set(all.map((x) => x.applicant.applicantId))
    return {
      items: rows,
      days: [...days.entries()].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date)),
      total: all.length,
      dayCount: new Set(all.map((x) => x.date)).size, // 전체 면접일 수(숫자 줄. days 는 검색에 맞는 날만)
      // 면접 종류마다 건수(일정에 들어 있는 면접 종류 코드마다. 유형마다 이름이 다르면 ' / '로 잇는다)
      byType: [...new Set(all.map((x) => x.interviewType))].map((t) => { const xs = all.filter((x) => x.interviewType === t); return { interviewType: t, interviewTypeName: [...new Set(xs.map((x) => x.interviewTypeName))].join(' / '), count: xs.length } }),
      // 면접 종류 코드와 맞는 면접 종류가 없는 일정(2026-11-27 사용자 결정: 확인 필요로 표시)
      kindMissing: all.filter((x) => x.kindMissing).length,
      unscheduled: exRows('exp_applicant').filter((a) => !has.has(a.applicant_id)).map((a) => expApplicantRef(a.applicant_id)),
      applicantCount: exRows('exp_applicant').length,
      lastSync: db.expApplicantSync,
      interviewerCount: new Set(all.flatMap((x) => x.interviewers.map((v) => v.employeeNo))).size, // 권한을 준 면접위원 수
    }
  }],
  // 경력 면접 평가: 끝난 면접마다 AI 리포트와 메일 발송 작업의 상태
  ['GET', '/experienced/reports', (_, { params }) => {
    adminOnly()
    const now = Date.now()
    const k = txt(params?.q).toLowerCase()
    const all = exRows('exp_interview').filter((r) => expIvStatus(r, now) === 'DONE').map((r) => expReportRow(r, now)).sort((a, b) => b.endedAt.localeCompare(a.endedAt))
    let rows = all
    if (params?.state) rows = rows.filter((x) => x.state === params.state)
    if (k) rows = rows.filter((x) => x.applicant.name.toLowerCase().includes(k) || x.applicant.applicantId.toLowerCase().includes(k))
    return {
      ...paged(rows, params),
      counts: {
        ended: all.length, reportDone: all.filter((x) => x.report.status === 'SUCCEEDED').length,
        mailDone: all.filter((x) => x.state !== 'SKIPPED' && x.mail.sent === x.mail.total).length, running: all.filter((x) => x.state === 'RUNNING').length, check: all.filter((x) => x.state === 'CHECK').length,
        skipped: all.filter((x) => x.state === 'SKIPPED').length,
      },
      applicantCount: exRows('exp_applicant').length,
    }
  }],
  ['GET', '/experienced/reports/:id', ([id]) => {
    adminOnly()
    const now = Date.now()
    const r = exRows('exp_interview').find((x) => x.interview_id === id)
    if (!r || expIvStatus(r, now) !== 'DONE') throw new ApiError(404, 'EXP_REPORT_NOT_FOUND', '끝난 면접을 찾을 수 없습니다.')
    const s = expJobState(r, now)
    const row = expInterviewRow(r, now)
    return { ...row, state: s.state, mail: s.mail, ...expReportBody(r, s), mails: row.interviewers.map((v, i) => ({ ...v, ...jobView(s.mails[i]) })) }
  }],
  ['GET', '/experienced/applicants', (_, { params }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    let rows = exRows('exp_applicant')
    // applicantType=NONE: 유형을 정할 수 없는 지원자(유형 없음)
    if (params?.applicantType) rows = rows.filter((r) => (params.applicantType === 'NONE' ? !r.applicant_type : r.applicant_type === params.applicantType))
    if (k) rows = rows.filter((r) => r.name.toLowerCase().includes(k) || r.applicant_id.toLowerCase().includes(k))
    const now = Date.now()
    const brief = new Map(exRows('exp_applicant').map((r) => [r.applicant_id, attachmentBrief(attachmentsOf(r.applicant_id, now))]))
    const qCheck = (r) => questionStateOf(kindsFor('EXPERIENCED', r.applicant_type).map((type) => questionSet('EXPERIENCED', r.applicant_id, r.applicant_type, type))) === 'CHECK'
    const anyCheck = (r) => brief.get(r.applicant_id).state === 'CHECK' || qCheck(r)
    // needsCheck=Y: 질문이나 첨부파일에 확인이 필요한 지원자만
    if (params?.needsCheck === 'Y') rows = rows.filter(anyCheck)
    const res = applicantsWithQuestions('EXPERIENCED', rows, (r) => r.applicant_id, (r) => r.applicant_type, (r) => ({ ...expApplicantRow(r), attachments: brief.get(r.applicant_id) }), params, exPeople())
    return { ...res, attachmentSummary: attachmentSummary(), checkCount: exRows('exp_applicant').filter(anyCheck).length }
  }],
  ['GET', '/experienced/applicants/:id', ([id]) => {
    adminOnly()
    return applicantDetail('EXPERIENCED', id)
  }],
  // 사전 리포트만 다시 만든다(질문은 그대로. 2026-12-09). 답은 지원자 팝업과 같은 모양
  ['POST', '/experienced/applicants/:id/pre-interview-report/regenerate', ([id]) => {
    adminOnly()
    const d = applicantDetail('EXPERIENCED', id)
    regenerateBrief('EXPERIENCED', id, d.applicant.applicantType)
    return applicantDetail('EXPERIENCED', id)
  }],
  ['POST', '/experienced/applicants/:id/questions/regenerate', ([id], { body }) => {
    adminOnly()
    const d = applicantDetail('EXPERIENCED', id)
    if (body?.questionIds?.length) regeneratePicked('EXPERIENCED', id, d.applicant.applicantType, body.interviewType, body.questionIds)
    else regenerateQuestions('EXPERIENCED', id, d.applicant.applicantType, body?.interviewType || '')
    return applicantDetail('EXPERIENCED', id)
  }],
  ['POST', '/experienced/questions/regenerate-check', () => {
    adminOnly()
    return regenerateCheckQuestions('EXPERIENCED', exPeople())
  }],
  // 첨부파일 다시 추출. seq 를 주면 그 파일(정상이어도), 안 주면 그 지원자의 확인이 필요한 파일 모두. 답은 지원자 팝업과 같은 모양
  ['POST', '/experienced/applicants/:id/attachments/re-extract', ([id], { body }) => {
    adminOnly()
    applicantDetail('EXPERIENCED', id)
    reextractAttachments(id, body?.seq || 0)
    return applicantDetail('EXPERIENCED', id)
  }],
  ['POST', '/experienced/attachments/re-extract-check', () => {
    adminOnly()
    return reextractCheckAttachments()
  }],
  // interviewType: 볼 면접 종류(인성 PERSONALITY · 직무 JOB · 둘 다 ALL. 없으면 인성). 그 면접 종류의 조만 준다
  // ALL(2026-12-03 사용자 요청 "전체로 볼 수 있게도"): 두 면접 종류의 조를 인성 → 직무 순서로 함께 준다. 조마다 interviewType 이 있다
  ['GET', '/new-grad/schedule', (_, { params }) => {
    adminOnly()
    const all = params?.interviewType === 'ALL'
    const type = all ? null : ngKindOf(params?.interviewType || 'PERSONALITY')
    const items = scheduleGroups(type)
    const noGroup = ngUnassignedByKind(type)
    // 지원자 수는 접수번호로 한 번만 센다(전체 보기에서 한 지원자가 인성 조와 직무 조에 함께 든다)
    const uniq = (list) => new Set(list).size
    return {
      interviewType: all ? 'ALL' : type,
      // 면접 종류마다 조의 수(면접 종류 고르기에 적는다)
      kinds: NG_KINDS.map((k) => ({ interviewType: k.code, name: k.name, groups: scheduleGroups(k.code).length })),
      // 면접위원 권한을 받은 사람: 두 면접 종류를 합쳐 사번마다 한 번
      grantedInterviewers: new Set(scheduleGroups().flatMap((g) => g.interviewers.map((m) => m.employeeNo))).size,
      items,
      // 조가 없는 지원자: 지원자 목록에는 있는데 어느 조에도 들어 있지 않다(2026-11-27 사용자 요청: 따로 보이게)
      // missingKinds: 그 사람이 조가 없는 면접 종류(전체 보기에서는 인성 · 직무 가운데 하나나 둘. 하나만 볼 때는 그 면접 종류)
      unassigned: noGroup.map(({ row: r, kinds }) => ({ applicantNo: r.applicant_no, name: r.name, applyDivision: r.apply_division, jobCategory: r.job_category, majorField: r.major_field, missingKinds: kinds.map((k) => ({ interviewType: k, name: ngKindName(k) })) })),
      summary: {
        days: new Set(items.map((g) => g.date).filter(Boolean)).size, groups: items.length,
        applicants: uniq(items.flatMap((g) => g.applicants.map((a) => a.applicantNo))),
        interviewers: new Set(items.flatMap((g) => g.interviewers.map((m) => m.employeeNo))).size,
        unknownApplicants: uniq(items.flatMap((g) => g.applicants.filter((a) => !a.known).map((a) => a.applicantNo))),
        // 지원자 목록에는 있는데 어느 조에도 없는 지원자(지원자 파일을 올린 뒤에만 센다)
        unassignedApplicants: noGroup.length,
        lockedGroups: items.filter((g) => g.locked).length,
      },
    }
  }],
  // 조에 넣을 면접위원 찾기(이름 · 사번). 일정 파일의 면접위원과 인사 정보에서 찾는다.
  // 한 면접위원이 여러 조에 들어가도 된다(2026-12-03 현업 요청). 그래서 같은 날 다른 조에 있는지(sameDay)는 주지 않는다
  ['GET', '/new-grad/schedule/members', (_, { params }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    if (!k) return { items: [] }
    ngKindOf(params?.interviewType || 'PERSONALITY')
    return { items: ngMemberPool().filter((p) => p.name.toLowerCase().includes(k) || p.employeeNo.toLowerCase().includes(k)).slice(0, 8) }
  }],
  // 조에 넣을 지원자 찾기(이름 · 접수번호). 지금 들어 있는 조와 순번을 함께 준다. 지난 조의 지원자는 옮길 수 없다(locked)
  ['GET', '/new-grad/schedule/applicants', (_, { params }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    if (!k) return { items: [] }
    const groups = scheduleGroups(ngKindOf(params?.interviewType || 'PERSONALITY')) // 그 면접 종류에서 지금 든 조
    const where = new Map(groups.flatMap((g) => g.applicants.map((a) => [a.applicantNo, { groupCode: g.groupCode, order: a.order, locked: g.locked }])))
    return { items: ngApplicantPool().filter((p) => p.name.toLowerCase().includes(k) || p.applicantNo.toLowerCase().includes(k)).slice(0, 8).map((p) => ({ ...p, ...(where.get(p.applicantNo) || { groupCode: null, order: null, locked: false }) })) }
  }],
  // 조 고치기: 그 조의 면접위원(구분 포함)과 지원자(순번대로)를 통째로 바꾼다. 다른 조에 있던 지원자를 넣으면 그 조에서 빠진다
  // 조는 면접 종류 + 평가위원조로 가린다(2026-12-03)
  ['PUT', '/new-grad/schedule/groups/:type/:code', ([type, code], { body }) => {
    adminOnly()
    const t = ngKindOf(type)
    const c = decodeURIComponent(code)
    saveNgGroup(t, c, body || {})
    db.ngScheduleRev += 1
    return scheduleGroups(t).find((g) => g.groupCode === c)
  }],
  // 엑셀 내려받기: 올리는 양식과 같은 열로 준다. date 를 주면 그 면접일의 조만. 목업은 줄을 주고 화면이 엑셀 파일로 만든다
  // interviewType: 받을 면접 종류. 그 면접 종류의 두 파일을 준다. ALL 이면 두 면접 종류의 네 파일(2026-12-03)
  ['GET', '/new-grad/schedule/export', (_, { params }) => {
    adminOnly()
    const types = params?.interviewType === 'ALL' ? NG_KINDS.map((k) => k.code) : [ngKindOf(params?.interviewType || 'PERSONALITY')]
    const date = txt(params?.date)
    const codesOf = new Map(types.map((type) => [type, new Set(scheduleGroups(type).filter((g) => !date || g.date === date).map((g) => g.groupCode))]))
    if (date && !types.some((type) => codesOf.get(type).size)) throw new ApiError(404, 'SCHEDULE_DAY_NOT_FOUND', '그 날의 면접 일정이 없습니다.')
    const tag = date ? date.replace(/-/g, '') : '전체'
    return {
      date: date || null,
      files: types.flatMap((type) => NG.SCHEDULE_FILES.map((t) => {
        const short = ngKindName(type).replace(' 면접', '')
        // 지원자 일정의 부문 · 직군 · 전공계열은 기본사항과 이어 채운다. 면접위원은 조마다 사번 순(2026-12-05 사용자 결정)
        const basic = new Map(ngRows('applicant').map((r) => [r.applicant_no, r]))
        const rows = schedRows(type, t.key).filter((r) => codesOf.get(type).has(r.group_code))
          .sort((x, y) => (t.key === 'INTERVIEWER' ? x.group_code.localeCompare(y.group_code, 'ko', { numeric: true }) || x.employee_no.localeCompare(y.employee_no) : x.no - y.no))
          .map((r) => (t.key === 'APPLICANT' ? { ...r, division: basic.get(r.applicant_no)?.apply_division || '', job_category: basic.get(r.applicant_no)?.job_category || '', major_field: basic.get(r.applicant_no)?.major_field || '' } : r))
        const cols = NG.SCHEDULE_COLUMNS[t.key]
        return { interviewType: type, kind: t.key, name: t.name, fileName: `면접일정_${short}_${t.key === 'APPLICANT' ? '지원자' : '면접위원'}_${tag}.xlsx`, columns: cols.map((c) => c[0]), rows: rows.map((r, i) => cols.map((c) => (c[1] === 'no' ? i + 1 : c[1] ? r[c[1]] ?? '' : ''))) } // 번호는 받는 파일 안에서 1부터 다시 매긴다
      })),
    }
  }],

  // ---- 면접위원 화면: 내가 들어가는 면접(명세에 없는 제안). 로그인한 사람의 사번으로 거른다 ----
  // 신입: 내가 평가위원으로 들어 있는 평가위원조와 그 조의 지원자(순번대로)
  ['GET', '/me/new-grad/groups', () => {
    seedForInterviewer()
    const no = me().employeeNo
    return {
      // 진행 중인 채용 시즌의 조만(2026-12-03). 인성 조와 직무 조가 따로 온다. 날짜 → 시즌 → 면접 종류(인성 먼저) → 조 순서
      items: openSeasons().sort((a, b) => a.id.localeCompare(b.id)).flatMap((s) => withSeason(s.id, () => scheduleGroups().filter((g) => g.interviewers.some((m) => m.employeeNo === no)).map((g) => ({ ...g, seasonId: s.id, seasonName: s.name })))).sort((x, y) => String(x.date || '9').localeCompare(String(y.date || '9'))).map((g) => ({
        seasonId: g.seasonId, seasonName: g.seasonName, interviewType: g.interviewType, interviewTypeName: g.interviewTypeName, groupCode: g.groupCode, date: g.date,
        interviewers: g.interviewers.map((m) => ({ employeeNo: m.employeeNo, name: m.name, department: m.department })),
        applicants: g.applicants.map((a) => ({ order: a.order, applicantNo: a.applicantNo, name: a.name, applyDivision: a.applyDivision, jobCategory: a.jobCategory, majorField: a.majorField })),
      })),
    }
  }],
  // 신입 조 면접: 조 하나(내가 들어가는 조만)
  ['GET', '/me/new-grad/groups/:type/:code', ([type, code]) => {
    seedForInterviewer()
    return myGroup(type, decodeURIComponent(code))
  }],
  // 신입 조 면접: 지원자 한 명의 사전 리포트와 질문. 그 유형의 면접 종류마다 그 에이전트의 질문을 준다
  ['GET', '/me/new-grad/groups/:type/:code/applicants/:no', ([type, code, no]) => {
    seedForInterviewer()
    return ngApplicantView(type, decodeURIComponent(code), no)
  }],
  // 신입 조 면접: 그 지원자의 질문을 나만 다시 만든다(페르소나를 입히고, 이유를 참고해서). 같은 조의 다른 면접위원에게는 처음 질문이 그대로 보인다
  ['POST', '/me/new-grad/groups/:type/:code/applicants/:no/questions/regenerate', async ([type, code, no], { body }) => {
    const g = decodeURIComponent(code)
    const view = ngApplicantView(type, g, no) // 내 조 · 이 조의 지원자인지 확인한다
    if (myGroup(type, g).locked) throw new ApiError(409, 'GROUP_CLOSED', '면접일이 지난 조에서는 질문을 다시 만들 수 없습니다.')
    const it = view.interviews.find((x) => x.interviewType === body.interviewType)
    if (!it) throw new ApiError(400, 'INTERVIEW_TYPE_INVALID', '면접 종류를 골라 주세요.')
    if (!it.agent || !it.agent.enabled) throw new ApiError(409, 'REGEN_NO_AGENT', '질문을 만들 에이전트가 없습니다.')
    // 2026-12-09 사용자 지시("질문 개별 선택 후 다시 만들기 … 페르소나 선택 팝업"): 고른 질문 · 예상 꼬리 질문(questionIds)을 고른 페르소나(personaId. 없이면 null)로 다시 만든다.
    // 질문을 모두 한꺼번에 바꾸는 "페르소나 적용하기"(questionIds 없이 personaId 만)는 없앴다. 모두 바꾸려면 질문을 모두 골라 보낸다
    const { ids, personaId } = myRegenInput(body)
    // 질문을 고르면 그 꼬리 질문도 함께 다시 만든다. 화면의 질문과 맞지 않으면 409
    const valid = new Set(it.questions.flatMap((q) => [q.id, ...q.followUps.map((_, i) => `${q.id}#f${i}`)]))
    if (ids.some((k) => !valid.has(k))) throw new ApiError(409, 'QUESTION_CHANGED', '질문이 바뀌었습니다. 화면을 새로 읽어 주세요.')
    await wait(1200) // AI가 다시 만드는 시간 흉내
    const key = ngMyQuestionKey(g, no, body.interviewType)
    db.ngMyQuestions.set(key, addMyPicks(db.ngMyQuestions.get(key), ids, personaId))
    // 물었음 표시: 다시 만든 것의 표시만 지운다(그대로 둔 질문의 표시는 남는다. 2026-12-05 사용자 결정)
    ngDropAsked(type, g, no, ids)
    return ngApplicantView(type, g, no)
  }],
  // 다시 만든 것을 버리고 처음 질문으로 돌아간다
  ['POST', '/me/new-grad/groups/:type/:code/applicants/:no/questions/reset', ([type, code, no], { body }) => {
    const g = decodeURIComponent(code)
    ngApplicantView(type, g, no)
    if (myGroup(type, g).locked) throw new ApiError(409, 'GROUP_CLOSED', '면접일이 지난 조에서는 질문을 바꿀 수 없습니다.')
    db.ngMyQuestions.delete(ngMyQuestionKey(g, no, body.interviewType))
    ngDropAsked(type, g, no) // 처음 질문으로 돌아가면 내 묶음의 질문에 한 물었음 표시를 지운다(2026-12-05 사용자 결정)
    return ngApplicantView(type, g, no)
  }],
  // 신입 조면접의 내 물었음 표시(명세에 없는 제안. 2026-12-05 DB new_grad_question_asked_mark 에 맞춰 서버에 둔다) → { items: { 접수번호: ["질문 id", "질문 id#꼬리 순번"] } }
  ['GET', '/me/new-grad/groups/:type/:code/asked', ([type, code]) => {
    const g = decodeURIComponent(code)
    myGroup(type, g)
    return ngAskedView(type, g)
  }],
  // 물었음 표시 하나를 켜고 끈다. body: { interviewType, questionId, followUp(꼬리 질문이면 0부터의 순번, 아니면 null), asked }
  // 꼬리 질문을 켜면 위 질문도 켜고, 위 질문을 끄면 그 꼬리 질문도 끈다(한 번에). 답은 그 조의 내 표시 전체
  ['PUT', '/me/new-grad/groups/:type/:code/applicants/:no/asked', ([type, code, no], { body }) => {
    const g = decodeURIComponent(code)
    const view = ngApplicantView(type, g, no)
    const q = view.interviews.find((x) => x.interviewType === body?.interviewType)?.questions.find((x) => x.id === String(body?.questionId))
    const fi = body?.followUp == null ? null : Number(body.followUp)
    if (!q || (fi != null && !(fi >= 0 && fi < q.followUps.length))) throw new ApiError(409, 'QUESTION_CHANGED', '질문이 바뀌었습니다. 화면을 새로 읽어 주세요.')
    const all = ngAskedOf(type, g)
    const m = (all[no] ||= {})
    if (fi == null) {
      if (body.asked) m[q.id] = true
      else Object.keys(m).forEach((x) => (x === q.id || x.startsWith(`${q.id}#`)) && delete m[x])
    } else if (body.asked) {
      m[q.id] = true
      m[`${q.id}#${fi}`] = true
    } else delete m[`${q.id}#${fi}`]
    return ngAskedView(type, g)
  }],
  // 경력: 내가 면접위원인 면접(시각 순). 끝난 면접에는 AI 리포트 작업의 상태가 붙는다
  ['GET', '/me/experienced/interviews', () => {
    seedForInterviewer()
    const no = me().employeeNo
    const now = Date.now()
    return {
      items: exRows('exp_interview').filter((r) => r.interviewers.some((v) => v.employee_no === no)).map((r) => {
        const row = expInterviewRow(r, now)
        return { ...row, report: row.status === 'DONE' ? jobView(expJobState(r, now).report) : null }
      }).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
    }
  }],
  // 경력 면접 하나(내가 면접위원인 면접만): 사전 리포트, 준비된 질문(내가 다시 만든 질문 포함), 끝난 뒤에는 AI 리포트
  ['GET', '/me/experienced/interviews/:id', ([id]) => {
    seedForInterviewer()
    return myExpInterviewView(myExpInterview(id))
  }],
  // 경력 면접 후: 내 평가 저장(2026-12-03). 보내는 값 { items: [{ itemId(리포트 항목 id), result(결과 글. 1,000자까지) }] } → 면접 하나(위와 같은 모양)
  // 2026-12-04 DB 대조 점검(B-1 · C-7): 이름이 아니라 리포트 항목 id 로 잇는다. 처음 적을 때 항목 이름 · 순서를 함께 남기고, 글을 다 지운 항목은 줄을 지운다
  ['PUT', '/me/experienced/interviews/:id/evaluation', ([id], { body }) => {
    const r = myExpInterview(id)
    if (expIvStatus(r, Date.now()) !== 'DONE') throw new ApiError(409, 'EVAL_NOT_DONE', '면접이 끝난 뒤에 평가를 적을 수 있습니다.')
    const now = new Map(myEvaluationView(r, expAgentOf(r)).items.map((it, i) => [it.itemId, { ...it, order: i + 1 }]))
    const key = myPersonaKey(r)
    const results = { ...(db.expEval.get(key)?.results || {}) }
    for (const it of Array.isArray(body?.items) ? body.items : []) {
      const cur = now.get(String(it?.itemId ?? ''))
      if (!cur) continue // 지금 리포트 항목에 없는 id 는 버린다
      const v = String(it.result ?? '').trim()
      if (v.length > EVAL_MAX) throw new ApiError(400, 'EVAL_TOO_LONG', `"${cur.name}"의 결과는 ${EVAL_MAX.toLocaleString()}자까지 적을 수 있습니다.`)
      const prev = results[cur.itemId]
      if (!v) delete results[cur.itemId]
      else results[cur.itemId] = { name: prev?.name || cur.name, order: prev?.order || cur.order, result: v }
    }
    db.expEval.set(key, { results, savedAt: new Date().toISOString() })
    return myExpInterviewView(r)
  }],
  // 경력 면접 전: 그 면접의 질문을 나만 다시 만든다(페르소나를 입히고, 이유를 참고해서. 신입 조 면접과 같다). 같은 면접의 다른 면접위원에게는 처음 질문이 그대로 보인다
  ['POST', '/me/experienced/interviews/:id/questions/regenerate', async ([id], { body }) => {
    const r = myExpInterview(id)
    if (expIvStatus(r, Date.now()) !== 'SCHEDULED') throw new ApiError(409, 'REGEN_LOCKED', '면접이 시작된 뒤에는 질문을 다시 만들 수 없습니다.')
    const a = expAgentOf(r)
    if (!a || !a.enabled) throw new ApiError(409, 'REGEN_NO_AGENT', '질문을 만들 에이전트가 없습니다.')
    // 2026-12-03 사용자 지시("경력도 신입과 동일하게"): 신입 조 준비의 다시 만들기와 같은 규칙이다.
    // 2026-12-09: 고른 질문 · 꼬리 질문(questionIds)을 고른 페르소나(personaId. 없이면 null)로 다시 만든다
    const { ids, personaId } = myRegenInput(body)
    const valid = new Set(expQuestionsFor(r, me().employeeNo).questions.flatMap((q) => [q.id, ...q.followUps.map((_, i) => `${q.id}#f${i}`)]))
    if (ids.some((k) => !valid.has(k))) throw new ApiError(409, 'QUESTION_CHANGED', '질문이 바뀌었습니다. 화면을 새로 읽어 주세요.')
    await wait(1200) // AI가 다시 만드는 시간 흉내
    const key = myPersonaKey(r)
    db.expMyQuestions.set(key, addMyPicks(db.expMyQuestions.get(key), ids, personaId))
    expDropAsked(r, ids) // 다시 만든 질문의 표시만 지운다(2026-12-05 사용자 결정)
    return myExpInterviewView(r)
  }],
  // 다시 만든 것을 버리고 처음 질문으로 돌아간다
  ['POST', '/me/experienced/interviews/:id/questions/reset', ([id]) => {
    const r = myExpInterview(id)
    if (expIvStatus(r, Date.now()) !== 'SCHEDULED') throw new ApiError(409, 'REGEN_LOCKED', '면접이 시작된 뒤에는 질문을 바꿀 수 없습니다.')
    db.expMyQuestions.delete(myPersonaKey(r))
    expDropAsked(r) // 처음 질문으로 돌아가면 내 묶음의 질문에 한 표시를 지운다(2026-12-05 사용자 결정)
    return myExpInterviewView(r)
  }],

  // ---- 경력 면접 방(경로와 이름은 개발팀 API 명세 그대로). 내가 면접위원인 면접만 ----
  // 방 열기: 없으면 만든다
  ['POST', '/interviews/:id/room', ([id]) => roomView(myExpInterview(id))],
  ['GET', '/rooms/:id', ([id]) => roomView(expRoomById(id).r)],
  // 면접 시작: 면접일에만 된다(날짜만 본다)
  ['POST', '/rooms/:id/start', ([id]) => {
    const { room, r } = expRoomById(id)
    const s = expRoomState(r, Date.now())
    if (s.status === 'ENDED') throw new ApiError(409, 'ROOM_ENDED', '이미 끝난 면접입니다.')
    if (r.interview_date !== todayYmd()) throw new ApiError(409, 'INTERVIEW_NOT_TODAY', '면접일에만 면접을 시작할 수 있습니다.')
    if (s.status !== 'LIVE') Object.assign(room, { startedAt: Date.now(), startedBy: me().employeeNo })
    return roomView(r)
  }],
  // 면접 종료: 끝낸 때부터 AI 리포트를 만들기 시작한다(자동 작업)
  ['POST', '/rooms/:id/end', ([id]) => {
    const { room, r } = expRoomById(id)
    const s = expRoomState(r, Date.now())
    if (s.status === 'CREATED') throw new ApiError(409, 'ROOM_NOT_STARTED', '시작하지 않은 면접은 종료할 수 없습니다.')
    if (s.status === 'LIVE') Object.assign(room, { startedAt: s.startedAt, endedAt: Date.now(), endedBy: me().employeeNo })
    return roomView(r)
  }],
  // 실시간 연결의 입장권. 면접 AI를 쓰지 않는 면접은 연결하지 않는다
  ['POST', '/rooms/:id/ticket', ([id], { body }) => {
    const { room, r } = expRoomById(id)
    // 마이크를 맡은 단말의 면접위원 = 메인 면접위원. 받아 적은 대화로 저절로 붙는 물었음 표시는 이 사람의 질문 목록에만 붙는다(2026-11-27 사용자 결정)
    // 진행 중인 방에 다른 사람이 이미 마이크를 맡았으면 바꾸지 않는다(실제 Agent 는 두 번째 마이크 단말을 4409 로 닫는다. 목업은 소켓이 AUDIO_ALREADY_CONNECTED 를 알린다)
    const a = expAgentOf(r)
    if (!a || !a.enabled || !a.liveEnabled) throw new ApiError(409, 'LIVE_DISABLED', '실시간 기능을 쓰지 않는 면접입니다.')
    if (expRoomState(r, Date.now()).status === 'ENDED') throw new ApiError(409, 'ROOM_ENDED', '이미 끝난 면접입니다.')
    if (body?.audio && (!room.audioBy || room.audioBy === me().employeeNo || expRoomState(r, Date.now()).status !== 'LIVE')) room.audioBy = me().employeeNo
    // 목업: 이 단말이 마이크를 보내려 하는지 가짜 소켓에 알린다(실제 Agent 는 입장권으로 안다)
    return { ticket: 'mock-ticket', agentWsUrl: `mock://rooms/${room.id}?audio=${body?.audio ? 1 : 0}`, expiresIn: 300 }
  }],
  ['GET', '/rooms/:id/utterances', ([id], { params }) => ({ items: expRoomById(id).room.utterances.filter((u) => u.seq > Number(params?.afterSeq || 0)) })],
  // 추천은 모두가 같이 본다. used(채택했는가)는 면접위원마다 다르다
  ['GET', '/rooms/:id/follow-ups', ([id]) => ({ items: expRoomById(id).room.followUps.map(({ usedBy, usedMethod: _usedMethod, ...f }) => ({ ...f, used: (usedBy || []).includes(me().employeeNo) })) })],
  // 추천된 꼬리 질문을 채택한다(누른 면접위원의 목록에만): 미리 만든 예상 꼬리 질문이면 그 질문을 보이게 하고, 답변에서 만든 것이면 질문 목록에 새로 올린다
  // 보내는 값 { method: CLICK | SPOKEN }(2026-12-04 DB 대조 점검 C-4). 다른 값이면 400. 실제는 채택 방식을 꼭 저장하고, 말로 물어 저절로 채택한 것은 등록자를 비운다
  ['POST', '/follow-ups/:id/use', ([id], { body }) => {
    const method = body?.method || 'CLICK'
    if (!['CLICK', 'SPOKEN'].includes(method)) throw new ApiError(400, 'VALIDATION', '채택 방식(CLICK · SPOKEN)을 보내 주세요.')
    for (const room of db.expRooms.values()) {
      const fu = room.followUps.find((x) => String(x.id) === String(id))
      if (!fu) continue
      const r = myExpInterview(room.interviewId)
      const no = me().employeeNo
      fu.usedBy = [...new Set([...(fu.usedBy || []), no])]
      fu.usedMethod = { ...(fu.usedMethod || {}), [no]: method } // 면접위원마다 채택 방식(목업은 남기기만 한다)
      if (fu.questionId) {
        perPerson(room.revealed, no, () => new Set()).add(qkeyOf(fu.questionId))
        return expRoomQuestions(r).find((q) => q.id === fu.questionId)
      }
      const q = (room.adopted.get(no) || []).find((x) => x.text === fu.text) || addExpQuestion(r, fu.text)
      return expRoomQuestions(r).find((x) => x.id === eqi(q.id))
    }
    throw new ApiError(404, 'FOLLOW_UP_NOT_FOUND', '꼬리 질문을 찾을 수 없습니다.')
  }],
  ['GET', '/interviews/:id/questions', ([id]) => ({ items: expRoomQuestions(myExpInterview(id)) })],
  // POST /interviews/:id/questions(질문을 글로 직접 더하기)는 2026-12-04 DB 대조 점검 C-6으로 뺐다. 면접위원은 추천된 꼬리 질문을 채택할 때만 질문이 늘어난다
  // 물었음 표시(내 것만). body: { interviewId(면접 키 EIV…), asked }. 질문 ID(EQI)에서 면접을 알 수 없어 면접 키를 함께 받는다(2026-12-05)
  ['PATCH', '/questions/:id', ([id], { body }) => {
    if (!body?.interviewId) throw new ApiError(400, 'VALIDATION', '면접 키가 없습니다.')
    const r = myExpInterview(String(body.interviewId))
    const q = expRoomQuestions(r).find((x) => x.id === id)
    if (!q) throw new ApiError(404, 'QUESTION_NOT_FOUND', '질문을 찾을 수 없습니다.')
    if (typeof body?.asked === 'boolean') {
      const room = expRoomOf(r)
      markExpAsked(room, me().employeeNo, qkeyOf(id), body.asked)
      // 예상 꼬리 질문을 표시하면 위 질문도, 위 질문의 표시를 풀면 그 예상 꼬리 질문도(2026-12-05 DB 설계. 서버가 한 번에 한다)
      if (body.asked && q.parentQuestionId) markExpAsked(room, me().employeeNo, qkeyOf(q.parentQuestionId), true)
      if (!body.asked && !q.parentQuestionId) expRoomQuestions(r).filter((x) => x.parentQuestionId === id && x.asked).forEach((x) => markExpAsked(room, me().employeeNo, qkeyOf(x.id), false))
    }
    return expRoomQuestions(r).find((x) => x.id === id)
  }],
  // 면접 방의 내 메모(명세에 없는 제안. 개발팀 원본은 내 평가에 함께 저장했는데 평가 기능을 뺐다). 나만 본다
  ['GET', '/interviews/:id/my-memo', ([id]) => db.expMemo.get(myPersonaKey(myExpInterview(id))) || { memo: '', savedAt: null }],
  ['PUT', '/interviews/:id/my-memo', ([id], { body }) => {
    const key = myPersonaKey(myExpInterview(id))
    // 메모는 길이를 자르지 않는다(DB 칸이 CLOB. 2026-12-05 DB 설계)
    db.expMemo.set(key, { memo: String(body?.memo ?? ''), savedAt: new Date().toISOString() })
    return db.expMemo.get(key)
  }],

  ['GET', '/system/status', () => D.systemStatus()],
  // 저녁 자동 생성의 상태(관리자만). 목업은 밤에 스스로 만들지 않는다: 시간대와 남은 수만 지금 데이터로 세고, 만든 것 · 실패는 지금의 정상 · 실패 수로 보여 준다
  ['GET', '/admin/night-batch', () => {
    adminOnly()
    const now = new Date()
    const start = new Date(now)
    start.setHours(21, 0, 0, 0)
    if (start > now) start.setDate(start.getDate() - 1)
    const end = new Date(start.getTime() + 9 * 3600 * 1000)
    const inWindow = now < end
    const sets = ngPeople().flatMap((p) => kindsFor('NEW_GRAD', p.applicantType).map((type) => questionSet('NEW_GRAD', p.id, p.applicantType, type)).filter((s) => s.agent))
    const count = (st) => sets.filter((s) => s.status === st).length
    // 마지막으로 만든 때: 그 시간대 안의 02:14(견본. 아직 그 시각이 오지 않았으면 지금), 다음 시작: 시간대 밖이면 다음 21:00
    const lastAt = Math.min(start.getTime() + (5 * 60 + 14) * 60000, now.getTime())
    return {
      nextStart: inWindow ? null : new Date(start.getTime() + 86400000).toISOString(),
      enabled: true, start: '21:00', end: '06:00', parallel: 1, inWindow,
      pending: sets.filter((s) => s.status === 'NONE' && !s.locked).length, active: count('RUNNING'), pausedAfterFailure: false,
      window: { from: start.toISOString(), to: (inWindow ? now : end).toISOString(), succeeded: count('OK'), failed: count('FAILED'), running: count('RUNNING'), lastSucceededAt: count('OK') ? new Date(lastAt).toISOString() : null },
    }
  }],

  // ---- 페르소나(API 명세 2.12). 개발팀 원본에서 뺀 것: 추천(recommended), 면접에서 고르기(PUT /interviews/:id/persona) ----
  ['GET', '/personas', () => ({ items: db.personas })],
  // 페르소나 팝업의 "배지 색" 칸(명세에 없는 제안. 2026-12-04): 고를 수 있는 색과 새로 만들 때 미리 골라 둘 색
  ['GET', '/admin/personas/badge-colors', () => {
    adminOnly()
    return { items: badgeColors().map((c) => ({ code: c.code, name: c.name })), next: nextPersonaTone() }
  }],
  ['POST', '/admin/personas', (_, { body }) => {
    adminOnly()
    const name = (body.name || '').trim()
    const f = personaFields(body)
    personaRequired(name, f)
    if (db.personas.some((x) => x.name === name)) throw new ApiError(409, 'PERSONA_NAME_TAKEN', '같은 이름의 페르소나가 이미 있습니다.')
    const p = { id: newId('PSN'), ...f, name, tone: personaTone(body.tone), enabled: body.enabled !== false }
    db.personas.push(p)
    return p
  }],
  // 2026-12-02: 참고 목업처럼 어느 페르소나든 지울 수 있다(견본도)
  ['DELETE', '/admin/personas/:id', ([id]) => {
    adminOnly()
    const p = db.personas.find((x) => x.id === String(id))
    if (!p) throw new ApiError(404, 'PERSONA_NOT_FOUND', '페르소나를 찾을 수 없습니다.')
    // 면접위원이 이 페르소나로 만든 질문이 있으면 지우지 못한다(2026-12-04 DB 대조 점검 C-5, DB 3.22 규칙 2). 더 쓰지 않으려면 사용을 끈다
    const inUse = [...db.ngMyQuestions.values(), ...db.expMyQuestions.values()].some((m) => Object.values(m.done).some((d) => d.personaId === p.id))
    if (inUse) throw new ApiError(409, 'PERSONA_IN_USE', '면접위원이 이 페르소나로 만든 질문이 있어 삭제할 수 없습니다. 더 쓰지 않으려면 사용을 꺼 주세요.')
    db.personas = db.personas.filter((x) => x.id !== String(id))
    return null
  }],
  ['PATCH', '/admin/personas/:id', ([id], { body }) => {
    adminOnly()
    const p = db.personas.find((x) => x.id === String(id))
    if (!p) throw new ApiError(404, 'PERSONA_NOT_FOUND', '페르소나를 찾을 수 없습니다.')
    if (body.name !== undefined) {
      const name = (body.name || '').trim()
      const f = personaFields({ ...p, ...body })
      personaRequired(name, f)
      if (db.personas.some((x) => x.id !== String(id) && x.name === name)) throw new ApiError(409, 'PERSONA_NAME_TAKEN', '같은 이름의 페르소나가 이미 있습니다.')
      // 팝업에서 고칠 때는 색도 함께 보낸다. 지금 색 그대로면 코드 관리에서 사용을 껐어도 그대로 둔다. 켜고 끄기만 할 때(enabled 만)는 색을 보지 않는다
      const tone = (body.tone ?? p.tone) === p.tone ? p.tone : personaTone(body.tone)
      Object.assign(p, f, { name, tone })
    }
    if (body.enabled !== undefined) p.enabled = !!body.enabled
    return p
  }],

  // ---- 시스템 관리 > 코드 관리(명세에 없는 제안). 관리자가 코드 그룹을 더하고, 어느 그룹에나 코드를 더한다(2026-12-03 사용자 결정). 그룹은 그룹 코드로 가리킨다 ----
  // 화면이 읽는 코드 전체(2026-12-06 codes.md 0.1절 7번. 명세에 없는 제안 값). 로그인한 사람이면 누구나 읽는다(면접위원 화면도 이름을 쓴다).
  // 사용 중 · 사용 끔을 모두 준다(끈 코드도 이미 저장된 줄에서는 이름이 보여야 한다). 설명은 주지 않고, 추가 내용은 상태 배지 색(STATUS_COLOR) 그룹만 준다
  ['GET', '/codes', () => {
    me()
    return {
      items: db.codeGroups.map((g) => ({
        groupCode: g.groupCode,
        codes: g.codes.map((c) => ({ code: c.code, name: c.name, tone: c.tone || null, sortOrder: c.sortOrder, enabled: c.enabled, ...(g.groupCode === 'STATUS_COLOR' && { extras: [...c.extras] }) })),
      })),
    }
  }],
  // 그룹마다 programUsed(Y · N. 프로그램이 값을 보고 동작하는 그룹인가)를 준다. 코드 그룹 표의 칸이 아니라 서버가 안다(2026-12-06 codes.md 0.1절 9번)
  ['GET', '/admin/code-groups', () => {
    adminOnly()
    return { items: clone(db.codeGroups) }
  }],
  // 코드 그룹 더하기: { groupCode, name, description }. 그룹 코드는 관리자가 적고, 더한 뒤에는 바꾸지 못한다. 목록의 맨 아래에 들어간다. 답은 더한 코드 그룹(codes 는 빈 목록)
  ['POST', '/admin/code-groups', (_, { body }) => {
    adminOnly()
    const groupCode = String(body.groupCode || '').trim()
    const name = String(body.name || '').trim()
    if (!groupCode) throw new ApiError(400, 'CODE_GROUP_CODE_REQUIRED', '그룹 코드를 적어 주세요.')
    if (!GROUP_CODE_RE.test(groupCode)) throw new ApiError(400, 'CODE_GROUP_CODE_INVALID', '그룹 코드는 영문 대문자로 시작하고 영문 대문자 · 숫자 · 밑줄(_)만 쓸 수 있습니다.')
    if (!name) throw new ApiError(400, 'CODE_GROUP_NAME_REQUIRED', '그룹 이름을 적어 주세요.')
    if (db.codeGroups.some((g) => g.groupCode === groupCode)) throw new ApiError(409, 'CODE_GROUP_CODE_TAKEN', '이미 있는 그룹 코드입니다.')
    if (db.codeGroups.some((g) => g.name === name)) throw new ApiError(409, 'CODE_GROUP_NAME_TAKEN', '같은 이름의 코드 그룹이 이미 있습니다.')
    const g = { groupCode, name, description: String(body.description || '').trim(), programUsed: 'N', sortOrder: db.codeGroups.length + 1, codes: [] }
    db.codeGroups.push(g)
    return clone(g)
  }],
  // 순서 바꾸기: { codes[코드 값, 새 순서대로] }
  ['PUT', '/admin/code-groups/:groupCode/codes/order', ([groupCode], { body }) => {
    adminOnly()
    const g = codeGroupOf(groupCode)
    const order = body.codes || []
    if (order.length !== g.codes.length || g.codes.some((c) => !order.includes(c.code))) throw new ApiError(400, 'CODE_ORDER_INVALID', '코드 순서가 맞지 않습니다. 다시 읽어 주세요.')
    g.codes.sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code)).forEach((c, i) => (c.sortOrder = i + 1))
    return clone(g)
  }],
  // 코드 더하기: { code, name, description, extras[추가 내용 1 · 2 · 3], tone(배지 색. 상태 배지 색의 코드 또는 null) }. 코드 값은 관리자가 적는다(2026-12-03 사용자 결정. 그 전에는 서버가 붙였다). 어느 그룹에나 더한다
  ['POST', '/admin/code-groups/:groupCode/codes', ([groupCode], { body }) => {
    adminOnly()
    const g = codeGroupOf(groupCode)
    const code = String(body.code || '').trim()
    if (!code) throw new ApiError(400, 'CODE_REQUIRED', '코드 값을 적어 주세요.')
    if (!CODE_RE.test(code)) throw new ApiError(400, 'CODE_INVALID', '코드 값은 영문 대문자나 숫자로 시작하고 영문 대문자 · 숫자 · 밑줄(_)만 쓸 수 있습니다.')
    if (g.codes.some((c) => c.code === code)) throw new ApiError(409, 'CODE_TAKEN', '같은 코드 값이 이 그룹에 이미 있습니다.')
    const name = codeName(g, body.name, null)
    const tone = codeTone(g, body.tone)
    g.codes.push({ code, name, description: (body.description || '').trim(), extras: codeExtras(body.extras), tone, sortOrder: g.codes.length + 1, enabled: true, updatedAt: new Date().toISOString(), updatedBy: me().name })
    return clone(g)
  }],
  // 코드 고치기: { name?, description?, extras?, enabled?, tone? }. 코드 값은 바꾸지 못한다
  ['PATCH', '/admin/code-groups/:groupCode/codes/:code', ([groupCode, code], { body }) => {
    adminOnly()
    const g = codeGroupOf(groupCode)
    const c = g.codes.find((x) => x.code === decodeURIComponent(code))
    if (!c) throw new ApiError(404, 'CODE_NOT_FOUND', '코드를 찾을 수 없습니다.')
    if (body.name !== undefined) c.name = codeName(g, body.name, c.code)
    if (body.description !== undefined) c.description = (body.description || '').trim()
    if (body.extras !== undefined) c.extras = codeExtras(body.extras)
    if (body.tone !== undefined && (body.tone || null) !== (c.tone || null)) c.tone = codeTone(g, body.tone)
    if (body.enabled !== undefined) c.enabled = !!body.enabled
    Object.assign(c, { updatedAt: new Date().toISOString(), updatedBy: me().name })
    return clone(g)
  }],

  // ---- 시스템 관리 > 사용자와 권한(명세에 없는 제안) ----
  ['GET', '/admin/users', () => {
    adminOnly()
    syncGrants()
    // 관리자 부서 먼저(부서 한 줄), 그다음 관리자, 면접위원은 이름 순. 권한이 없는 사람(만료로 줄을 지운 사람 · 부서로만 받은 사람)은 사람으로 나오지 않는다
    const order = (u) => (u.role === 'ADMIN' ? 0 : 1)
    const depts = [...db.adminDepts].sort((a, b) => a.name.localeCompare(b.name, 'ko')).map(deptView)
    const users = db.users.filter(userListed).map(userView).sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name, 'ko'))
    return { items: [...depts, ...users] }
  }],
  // 관리자 추가 > 부서: 부서 이름 · 코드로 찾는다(명세에 없는 제안. 실제는 사내 부서 표)
  ['GET', '/admin/departments', (_, { params }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    if (!k) return { items: [] }
    return { items: D.departments.filter((d) => d.name.toLowerCase().includes(k) || d.code.toLowerCase().includes(k)).slice(0, 8).map((d) => ({ ...d, memberCount: deptMembers(d.name), admin: !!deptByName(d.name) })) }
  }],
  // 관리자 부서 빼기 = 그 부서 줄을 지운다. 개인으로 받은 관리자 줄과 일정으로 받은 면접위원 줄은 그대로다
  ['DELETE', '/admin/departments/:code', ([code]) => {
    adminOnly()
    const d = db.adminDepts.find((x) => x.code === code)
    if (!d) throw new ApiError(404, 'DEPARTMENT_NOT_FOUND', '관리자 권한이 있는 부서가 아닙니다.')
    if (me().department === d.name && me().role !== 'ADMIN') throw new ApiError(409, 'SELF_ROLE', '내 권한은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요.')
    if (!adminCount({ code: d.code })) throw new ApiError(409, 'LAST_ADMIN', '관리자가 한 명은 있어야 합니다.')
    db.adminDepts = db.adminDepts.filter((x) => x !== d)
    return null
  }],
  ['GET', '/admin/users/lookup', (_, { params }) => {
    adminOnly()
    const p = adminCandidate(params?.employeeNo)
    return { employeeNo: p.employeeNo, name: p.name, department: p.department }
  }],
  ['POST', '/admin/users', (_, { body }) => {
    adminOnly()
    if (body.role !== 'ADMIN') throw new ApiError(400, 'ROLE_INVALID', '면접위원은 면접 일정이 들어오면 저절로 추가됩니다. 여기서는 관리자만 추가합니다.')
    // 부서에 주기(2026-12-04 DB 대조 점검 A-8): 부서 줄 하나. 그 부서에 든 사람은 모두 관리자다
    if (body.departmentCode) {
      const d = D.departments.find((x) => x.code === body.departmentCode)
      if (!d) throw new ApiError(404, 'DEPARTMENT_NOT_FOUND', '부서를 찾을 수 없습니다.')
      if (deptByName(d.name)) throw new ApiError(409, 'DEPARTMENT_EXISTS', '이미 관리자 권한이 있는 부서입니다.')
      const row = { code: d.code, name: d.name, at: new Date().toISOString(), by: me().name }
      db.adminDepts.push(row)
      return deptView(row)
    }
    const p = adminCandidate(body.employeeNo)
    const at = { role: 'ADMIN', roleAt: new Date().toISOString(), roleBy: me().name }
    let u = db.users.find((x) => x.employeeNo === p.employeeNo)
    if (u) Object.assign(u, at)
    else db.users.push((u = { id: nextId(), ...p, jobCodes: [], ...at }))
    return userView(u)
  }],
  ['PATCH', '/admin/users/:id', ([id], { body }) => {
    adminOnly()
    const u = db.users.find((x) => x.id === Number(id))
    if (!u) throw new ApiError(404, 'USER_NOT_FOUND', '사용자를 찾을 수 없습니다.')
    if (!['ADMIN', 'INTERVIEWER'].includes(body.role)) throw new ApiError(400, 'ROLE_INVALID', '역할을 골라 주세요.')
    if (u.id === me().id) throw new ApiError(409, 'SELF_ROLE', '내 역할은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요.')
    // 관리자로 바꾸기 = 개인 관리자 줄을 넣는다. 면접위원으로 바꾸기 = 개인 관리자 줄을 지운다(면접위원 줄은 건드리지 않는다. 2026-12-04 DB 대조 점검 A-3)
    const d = deptByName(u.department)
    if (body.role === 'ADMIN' && u.role !== 'ADMIN') {
      if (d) throw new ApiError(409, 'ALREADY_ADMIN', `부서(${d.name})로 이미 관리자 권한이 있습니다.`)
      Object.assign(u, { role: 'ADMIN', roleAt: new Date().toISOString(), roleBy: me().name })
    }
    if (body.role === 'INTERVIEWER') {
      if (u.role !== 'ADMIN' && d) throw new ApiError(409, 'DEPT_ADMIN', `부서(${d.name})로 받은 관리자 권한입니다. 목록에서 그 부서 줄을 빼 주세요.`)
      if (u.role === 'ADMIN') {
        if (!adminCount({ employeeNo: u.employeeNo })) throw new ApiError(409, 'LAST_ADMIN', '관리자가 한 명은 있어야 합니다.')
        Object.assign(u, { role: 'INTERVIEWER', roleAt: new Date().toISOString(), roleBy: me().name })
      }
    }
    // listed: 바꾼 뒤에도 목록에 사람으로 나오는가(관리자 권한을 뺀 사람이 맡은 면접이 없으면 빠진다)
    return { ...userView(u), listed: userListed(u) }
  }],

  // ---- 시스템 관리 > AI 모델(보기 전용. API 명세 13장, 제안) ----
  ['GET', '/admin/models', () => {
    adminOnly()
    return { checkedAt: new Date().toISOString(), agentStatus: 'OK', items: D.aiModelRoles }
  }],

  // ---- 시스템 관리 > 질문 은행. 질문마다 에이전트를 하나 가진다(agentId 는 제안 값) ----
  ['GET', '/question-bank', (_, { params }) => {
    const q = String(params?.q || '').trim()
    const names = new Map((db.codeGroups.find((g) => g.groupCode === 'QUESTION_BANK_FIELD')?.codes || []).map((c) => [c.code, c.name]))
    return { items: db.bank.filter((x) => (!params?.agentId || x.agentId === String(params.agentId)) && (!q || x.text.includes(q))).map((x) => ({ ...x, jobName: names.get(x.jobCode) || x.jobCode })) }
  }],
  // 질문 은행의 분야로 고를 수 있는 값: 코드 그룹 QUESTION_BANK_FIELD 의 쓰는 코드(순서대로). 명세에 없는 제안
  ['GET', '/question-bank/fields', () => ({ items: bankFields().map((c) => ({ code: c.code, name: c.name })) })],
  ['POST', '/question-bank', (_, { body }) => {
    adminOnly()
    const a = db.agents.find((x) => x.id === String(body.agentId))
    if (!a) throw new ApiError(400, 'BANK_AGENT', '에이전트를 골라 주세요.')
    if (!a.enabled || !a.liveEnabled) throw new ApiError(400, 'BANK_AGENT_OFF', '면접 AI를 쓰는 에이전트만 고를 수 있습니다.')
    const text = (body.text || '').trim()
    if (!text) throw new ApiError(400, 'BANK_TEXT', '질문을 적어 주세요.')
    if (!bankFields().some((c) => c.code === body.jobCode)) throw new ApiError(400, 'BANK_FIELD', '분야를 골라 주세요.')
    if (String(body.category || '').trim().length > 50) throw new ApiError(400, 'BANK_CATEGORY', '분류는 50자까지 적을 수 있습니다.')
    // interviewType 은 개발팀 명세의 값이다. 에이전트의 면접 종류를 그대로 넣는다
    const item = { id: nextId(), jobCode: (body.jobCode || '').trim(), category: (body.category || '').trim(), agentId: a.id, interviewType: a.interviewType, text }
    db.bank.unshift(item)
    return item
  }],
  ['DELETE', '/question-bank/:id', ([id]) => {
    adminOnly()
    db.bank = db.bank.filter((x) => x.id !== Number(id))
    return null
  }],
]

// 모의 실시간 연결(mocks/socket.js)이 방의 데이터를 읽고 쓰는 문. 개발팀 원본의 mockStore 와 같은 구실이다
export const mockStore = {
  /** 그 방의 대본을 만드는 데 쓰는 것: 질문(준비된 질문과 그 예상 꼬리 질문), 지원자의 견본 값, 추천 설정 */
  context(roomId) {
    const { room, r } = expRoomById(roomId)
    const view = myExpInterviewView(r)
    const works = exOf('exp_work_career', r.applicant_id)
    const main = works.find((w) => w.is_main_career === 'Y') || works[works.length - 1] || null
    const research = exOf('exp_research_career', r.applicant_id)[0] || null
    return {
      // 대본은 메인 면접위원(마이크를 맡은 사람)의 질문으로 만든다
      room, questions: expRoomQuestions(r, room.audioBy || me().employeeNo), pick: view.followUp.pick, max: view.followUp.max,
      applicant: { name: view.applicant.name, place: main ? main.company_name : research ? research.research_org : '', work: !!main, ...EX.expSampleField(r.applicant_id) },
    }
  },
  lastSeq: (roomId) => lastUtteranceSeq(expRoomById(roomId).room),
  /** 다른 면접위원이 이 방의 마이크를 맡고 있는가(그러면 이 단말은 듣기 전용이다) */
  audioTaken(roomId) {
    const { room } = expRoomById(roomId)
    return !!room.audioBy && room.audioBy !== me().employeeNo
  },
  /** 마이크를 맡은 단말이 있는가 */
  audioOn: (roomId) => !!expRoomById(roomId).room.audioBy,
  /** 마이크를 맡은 단말의 연결이 끊겼다(방을 나갔다): 다른 면접위원이 이어 받을 수 있게 비운다 */
  releaseAudio(roomId) {
    const { room } = expRoomById(roomId)
    if (room.audioBy === me().employeeNo) room.audioBy = ''
  },
  saveUtterance(roomId, u) {
    const list = expRoomById(roomId).room.utterances
    const i = list.findIndex((x) => x.seq === u.seq)
    if (i >= 0) list[i] = { ...list[i], ...u }
    else list.push(u)
  },
  /** items: [{ id(화면이 쓰는 id), text, rationale, origin('PREPARED' 미리 만든 질문 | 'ANSWER' 답변에서 만듦), questionId(미리 만든 예상 꼬리 질문의 id) }] */
  saveFollowUps(roomId, basedOnSeq, items) {
    const list = expRoomById(roomId).room.followUps
    items.forEach((x) => list.push({ id: nextId(), clientId: x.id, basedOnSeq, text: x.text, rationale: x.rationale, origin: x.origin, questionId: x.questionId || null, usedBy: [], createdAt: new Date().toISOString() }))
  },
  /** 받아 적은 대화에서 찾은 질문: 메인 면접위원(마이크를 맡은 사람)의 목록에만 표시한다 */
  markAsked(roomId, questionId, atSeq) {
    const { room } = expRoomById(roomId)
    markExpAsked(room, room.audioBy || me().employeeNo, qkeyOf(questionId), true, atSeq)
  },
}

const compiled = routes.map(([method, pattern, handler]) => ({
  method,
  re: new RegExp(`^${pattern.replace(/:[a-zA-Z]+/g, '([^/]+)')}$`),
  handler,
}))

// 신입의 시즌 주소(2026-12-03): /new-grad/seasons/{번호}/… 와 /me/new-grad/seasons/{번호}/… 는 그 시즌을 펼친 뒤 시즌 없는 주소로 바꿔 부른다.
// 마감한 시즌에는 보기(GET)와 지우기만 된다(409 SEASON_CLOSED). 면접위원은 마감하지 않은 시즌만 볼 수 있다
const SEASON_OWN = ['', '/close'] // 시즌 자체의 주소(/new-grad/season… 으로 부른다)
function seasonRoute(method, path, ctx) {
  const a = path.match(/^\/new-grad\/seasons\/(NGR[0-9]{16})(\/.*)?$/)
  if (a) {
    const s = seasonOf(a[1])
    const rest = a[2] || ''
    const own = SEASON_OWN.includes(rest)
    const to = own ? `/new-grad/season${rest}` : `/new-grad${rest}`
    if (s.status === 'CLOSED' && method !== 'GET' && !(own && method === 'DELETE')) throw new ApiError(409, 'SEASON_CLOSED', '마감한 채용 시즌입니다. 보기만 할 수 있습니다.')
    activateSeason(s.id)
    ctx.season = s
    ctx.seasonEdit = true // 관리자가 시즌의 데이터를 바꾸면 수정일을 맞춘다
    return to
  }
  const b = path.match(/^\/me\/new-grad\/seasons\/(NGR[0-9]{16})(\/.*)$/)
  if (b) {
    const s = db.ngSeasons.find((x) => x.id === b[1] && !x.isDeleted && x.status !== 'CLOSED')
    if (!s) throw new ApiError(404, 'SEASON_NOT_OPEN', '진행 중인 채용 시즌의 조가 아닙니다. 신입 면접 목록으로 돌아가 주세요.')
    activateSeason(s.id)
    ctx.season = s
    return `/me/new-grad${b[2]}`
  }
  activateSeason(defaultSeasonId())
  return path
}

export async function mockRequest(method, path, ctx = {}) {
  await wait(120)
  ensureSeasons()
  autoCloseSeasons() // 실제로는 매일 0시의 자동 작업
  path = seasonRoute(method, path, ctx)
  for (const r of compiled) {
    if (r.method !== method) continue
    const m = path.match(r.re)
    if (!m) continue
    const out = clone((await r.handler(m.slice(1), ctx)) ?? null)
    // 시즌의 데이터를 바꾼 요청이면 시즌의 수정일 · 수정자를 맞춘다(목록의 "수정" 칸)
    if (ctx.seasonEdit && method !== 'GET' && !ctx.season.isDeleted) Object.assign(ctx.season, { updatedAt: new Date().toISOString(), updatedBy: me().name })
    return out
  }
  throw new ApiError(404, 'MOCK_ROUTE_MISSING', `모의 API에 없는 경로입니다: ${method} ${path}`)
}

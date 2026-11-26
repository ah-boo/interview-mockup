// 모의 백엔드. src/api/http.js가 VITE_API_MODE=mock일 때 여기를 부른다.
// 경로와 응답 모양은 API 명세와 같게 유지한다. 엔드포인트를 더하면 routes 배열에 한 줄을 더한다.
// 개발팀 interview-frontend 의 mocks/server.js 와 같은 구조다. 목업에는 가져온 화면이 쓰는 경로만 둔다.
import { ApiError } from '@/api/http.js'
import * as D from './data.js'
import { questionTypeSeeds } from './question-types.js'
import * as NG from './newgrad.js'
import * as EX from './experienced.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const clone = (x) => JSON.parse(JSON.stringify(x))

// ---- 상태 (새로 고침하면 처음으로 돌아간다) ----
const db = {
  me: null,
  // 사용자. roleAt · roleBy: 역할을 정한 날과 정한 사람(시스템 관리 > 사용자와 권한)
  users: D.users.map((u) => ({ ...u, roleAt: '2026-11-02T09:00:00', roleBy: '김서연' })),
  personas: clone(D.personas),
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
  newGradSchedule: {},
  // 경력: 테이블 이름 → rows[]. 가져오기 전에는 비어 있다
  expTables: {},
  // 경력 지원자 정보를 마지막으로 가져온 기록 { at, by, applicants } | null
  expApplicantSync: null,
  // 경력: 면접 id → 리포트 · 메일 작업의 견본(언제 시작해 몇 번 실패하는지). 가져올 때 만든다
  expJobs: new Map(),
}
let seq = 9000
const nextId = () => ++seq

/** 관리자가 아니면 403(백엔드의 ADMIN 전용 경로와 같게) */
function adminOnly() {
  if (me().role !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', '관리자만 할 수 있습니다.')
}

// 지금 로그인한 사람. 화면을 새로 읽으면 db.me가 사라지므로 브라우저에 남은 로그인 정보로 되찾는다.
function me() {
  if (db.me) return db.me
  try {
    const saved = JSON.parse(sessionStorage.getItem('iv.user') || 'null')
    db.me = db.users.find((u) => u.id === saved?.id) || null
  } catch {
    /* 저장소를 못 쓰는 환경 */
  }
  return db.me || db.users[0]
}
const cand = (id) => db.candidates.find((c) => c.id === Number(id))

// ---- 페르소나 · 사용자 ----
const personasOn = () => db.personas.filter((p) => p.enabled)
/** 관리자가 적는 페르소나의 글 항목만 골라 다듬는다 */
const personaFields = (b) => ({
  description: (b.description || '').trim(), questionType: (b.questionType || '').trim(), followUpType: (b.followUpType || '').trim(),
  fit: (b.fit || '').trim(), guard: (b.guard || '').trim(), tone: ['brand', 'ok', 'warn', 'bad', 'neutral'].includes(b.tone) ? b.tone : 'neutral',
})
/** 사용자 목록의 한 줄. me: 지금 로그인한 본인인가 */
const userView = (u) => ({ id: u.id, employeeNo: u.employeeNo, name: u.name, department: u.department, role: u.role, roleAt: u.roleAt, roleBy: u.roleBy, me: u.id === me().id })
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
    // 신입(대면) 면접은 실시간 기능(녹음, 꼬리 질문 추천, 보고서)을 쓰지 않는다
    liveEnabled: c.track !== 'NEW_GRAD',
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
const uploadView = (u) => (u ? { fileName: u.fileName, rows: u.rows.length, uploadedAt: u.uploadedAt, uploadedBy: u.uploadedBy } : null)
const ngRows = (table) => db.newGradTables[table]?.rows || []
/** 기본사항에 없는 접수번호의 행 수(다른 일곱 테이블을 합쳐서) */
function orphanRows() {
  const known = new Set(ngRows('applicant').map((r) => r.applicant_no))
  return NG.APPLICANT_TABLES.filter((t) => t.key !== 'applicant').reduce((n, t) => n + ngRows(t.key).filter((r) => !known.has(r.applicant_no)).length, 0)
}
const countOf = (table, no) => ngRows(table).filter((r) => r.applicant_no === no).length
function applicantRow(r) {
  return {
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
const exRows = (table) => db.expTables[table] || []
const exOf = (table, id) => exRows(table).filter((r) => r.applicant_id === id)
/** 가져온 지원자 정보의 상태: 정보마다 건수, 마지막으로 가져온 기록, 지원부서 목록 */
function expSyncView() {
  const depts = new Map()
  exRows('exp_applicant').forEach((r) => depts.set(r.apply_dept_code, r.apply_dept_name))
  return {
    items: EX.EXP_TABLES.map((t) => ({ table: t.key, name: t.name, rows: exRows(t.key).length })),
    lastSync: db.expApplicantSync,
    applicantCount: exRows('exp_applicant').length,
    departments: [...depts.entries()].map(([code, name]) => ({ code, name })).sort((a, b) => a.name.localeCompare(b.name, 'ko')),
  }
}
function expApplicantRow(r) {
  const edu = exOf('exp_education', r.applicant_id)
  const final = edu.find((e) => e.is_final_education === 'Y') || edu[edu.length - 1]
  const works = exOf('exp_work_career', r.applicant_id)
  const main = works.find((w) => w.is_main_career === 'Y') || works[works.length - 1]
  return {
    applicantId: r.applicant_id, name: r.name, applicantType: r.career_type, applyDeptCode: r.apply_dept_code, applyDeptName: r.apply_dept_name,
    finalEducation: final ? { level: final.edu_level, majorName: final.major_name, integratedPhd: final.is_integrated_phd === 'Y' } : null,
    mainCareer: main ? { companyName: main.company_name, jobDuty: main.job_duty, employed: main.is_employed === 'Y' } : null,
    counts: {
      education: edu.length, work: works.length, research: exOf('exp_research_career', r.applicant_id).length,
      certificate: exOf('exp_language_cert', r.applicant_id).length, activity: exOf('exp_activity', r.applicant_id).length,
      attachment: exOf('exp_attachment', r.applicant_id).length,
    },
  }
}

// ---- 경력: 면접 일정, AI 리포트 · 메일 작업(job) ----
// 리포트 만들기와 메일 보내기는 화면에서 누르는 일이 아니라 서버의 자동 작업이다. 실패하면 서버가 다시 시도한다(2026-11-27 사용자 결정).
// 목업은 작업마다 "언제 시작해 몇 번 실패하는지"를 정해 두고, 지금 시각으로 상태를 계산한다. 그래서 화면을 열어 두면 실패 → 다시 시도 → 완료로 넘어간다.
const EXP_JOB_MAX = 3 // 한 작업을 시도하는 횟수(임의). 모두 실패하면 "실패"로 남는다
const EXP_GAP = 10 * 60 * 1000 // 실패한 뒤 다시 시도할 때까지(임의 10분). 견본 몇 건은 눈으로 볼 수 있게 짧게 둔다
const expIvAt = (r, time) => new Date(`${r.interview_date}T${time}:00`).getTime()
const expIvStatus = (r, now) => (now >= expIvAt(r, r.end_time) ? 'DONE' : now >= expIvAt(r, r.start_time) ? 'IN_PROGRESS' : 'SCHEDULED')
const expApplicantRef = (id) => {
  const a = exRows('exp_applicant').find((x) => x.applicant_id === id)
  return { applicantId: id, name: a?.name || '', applicantType: a?.career_type || null, applyDeptCode: a?.apply_dept_code || '', applyDeptName: a?.apply_dept_name || '' }
}
/** 면접 일정의 한 줄 */
const expInterviewRow = (r, now) => ({
  interviewId: r.interview_id, applicant: expApplicantRef(r.applicant_id), interviewType: r.interview_type,
  date: r.interview_date, startTime: r.start_time, endTime: r.end_time, scheduledAt: new Date(expIvAt(r, r.start_time)).toISOString(), endedAt: new Date(expIvAt(r, r.end_time)).toISOString(),
  room: r.room_name, interviewers: r.interviewers.map((v) => ({ employeeNo: v.employee_no, name: v.name, department: v.dept_name, knoxId: v.knox_id })),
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
  const j = db.expJobs.get(r.interview_id)
  const report = runJob(j.report, now)
  const mails = j.mails.map((m) => runJob({ ...m, startAt: m.startAt ?? (report.status === 'SUCCEEDED' ? report.doneAt + 2000 : null) }, now))
  const sent = mails.filter((m) => m.status === 'SUCCEEDED').length
  const failed = mails.filter((m) => m.status === 'FAILED').length
  // 확인 필요: 정한 횟수를 모두 실패한 작업이 있다 / 완료: 리포트와 메일이 모두 끝났다 / 그 밖은 진행 중(다시 시도를 기다리는 것 포함)
  const state = report.status === 'FAILED' || failed ? 'CHECK' : report.status === 'SUCCEEDED' && sent === mails.length ? 'DONE' : 'RUNNING'
  return { report, mails, mail: { total: mails.length, sent, failed, retrying: mails.filter((m) => m.status === 'RETRY' || (m.status === 'RUNNING' && m.attempts > 1)).length }, state }
}
const jobView = (j) => ({ status: j.status, attempts: j.attempts, maxAttempts: EXP_JOB_MAX, doneAt: iso(j.doneAt), error: j.error, nextRetryAt: iso(j.nextRetryAt) })
/** 면접 평가 목록의 한 줄(끝난 면접) */
function expReportRow(r, now) {
  const s = expJobState(r, now)
  const row = expInterviewRow(r, now)
  return { interviewId: row.interviewId, applicant: row.applicant, interviewType: row.interviewType, scheduledAt: row.scheduledAt, endedAt: row.endedAt, room: row.room, report: jobView(s.report), mail: s.mail, state: s.state }
}
const expAgentOf = (r) => db.agents.find((a) => a.track === 'EXPERIENCED' && a.applicantType === expApplicantRef(r.applicant_id).applicantType && a.interviewType === r.interview_type)

/** 면접 일정: 두 파일을 평가위원조로 이어 조마다 한 줄로 만든다 */
function scheduleGroups() {
  const apps = db.newGradSchedule.APPLICANT?.rows || []
  const mems = db.newGradSchedule.INTERVIEWER?.rows || []
  const known = new Set(ngRows('applicant').map((r) => r.applicant_no))
  const codes = [...new Set([...apps.map((r) => r.group_code), ...mems.map((r) => r.group_code)])]
  return codes.map((code) => {
    const a = apps.filter((r) => r.group_code === code).sort((x, y) => x.order_no - y.order_no)
    const m = mems.filter((r) => r.group_code === code).sort((x, y) => x.member_no - y.member_no)
    return {
      groupCode: code, date: a[0]?.interview_date || null, half: a[0]?.half || null,
      applicants: a.map((r) => ({ order: r.order_no, applicantNo: r.applicant_no, name: r.name, applyDivision: r.division, jobCategory: r.job_category, majorField: r.major_field, known: known.has(r.applicant_no) })),
      interviewers: m.map((r) => ({ memberNo: r.member_no, category: r.category, employeeNo: r.employee_no, name: r.name, company: r.company, department: r.department, knoxId: r.knox_id })),
    }
  }).sort((x, y) => String(x.date || '9').localeCompare(String(y.date || '9')) || x.groupCode.localeCompare(y.groupCode, 'ko', { numeric: true }))
}

// ---- 에이전트 ----
const txt = (v) => String(v ?? '').trim()
const agent = (id) => {
  const a = db.agents.find((x) => x.id === Number(id))
  if (!a) throw new ApiError(404, 'AGENT_NOT_FOUND', '에이전트를 찾을 수 없습니다.')
  return a
}
function prepOf(a) {
  // 처음 읽을 때 견본 질문 유형을 넣는다(신입 에이전트만 있다. mocks/question-types.js)
  if (!db.agentPrep.has(a.id)) {
    const items = questionTypeSeeds(a).map((x) => ({ id: nextId(), ...x, updatedAt: '2026-11-26T10:00:00', updatedBy: '김서연' }))
    db.agentPrep.set(a.id, { ban: '', banAt: null, banBy: null, items })
  }
  return db.agentPrep.get(a.id)
}
function followUpOf(a) {
  if (!db.agentFollowUp.has(a.id)) db.agentFollowUp.set(a.id, { ...D.followUpDefault(a), updatedAt: null, updatedBy: null })
  return db.agentFollowUp.get(a.id)
}
function reportOf(a) {
  if (!db.agentReport.has(a.id)) db.agentReport.set(a.id, { ...D.reportDefault(a), updatedAt: null, updatedBy: null })
  return db.agentReport.get(a.id)
}
/** 목록과 상세에 주는 모양: 붙은 질문 유형의 id · 이름(우선순위 순)을 함께 준다 */
function agentView(a) {
  return { ...a, questionTypes: prepOf(a).items.map((q) => ({ id: q.id, name: q.name, enabled: q.enabled })) }
}
const questionType = (p, qid) => {
  const item = p.items.find((x) => x.id === Number(qid))
  if (!item) throw new ApiError(404, 'QUESTION_TYPE_NOT_FOUND', '질문 유형을 찾을 수 없습니다.')
  return item
}
function checkQuestionType(b, others) {
  if (!b || !txt(b.name) || !txt(b.description) || !txt(b.criteria)) throw new ApiError(400, 'VALIDATION', '질문 유형 이름, 설명, 질문 생성 기준을 채워 주세요.')
  if (!Array.isArray(b.conditions) || !b.conditions.length || b.conditions.some((c) => !c || !c.source || !Array.isArray(c.fields) || !c.fields.length || !txt(c.condition))) {
    throw new ApiError(400, 'VALIDATION', '대상 조건마다 지원자 정보, 항목, 조건을 채워 주세요.')
  }
  if (others.some((x) => x.name === txt(b.name))) throw new ApiError(409, 'QUESTION_TYPE_EXISTS', '같은 이름의 질문 유형이 이미 있습니다.')
}
function cleanQuestionType(b) {
  return {
    name: txt(b.name), description: txt(b.description), criteria: txt(b.criteria),
    conditionMode: b.conditionMode === 'OR' ? 'OR' : 'AND',
    conditions: b.conditions.map((c) => ({ source: c.source, fields: [...c.fields], condition: txt(c.condition) })),
    examples: txt(b.examples), fallback: txt(b.fallback), ban: txt(b.ban), enabled: b.enabled !== false,
  }
}

function paged(all, params) {
  const size = Math.min(200, Number(params?.size) || 20)
  const page = Number(params?.page) || 0
  return { items: all.slice(page * size, (page + 1) * size), page, size, total: all.length }
}

// ---- 라우트 ----
const routes = [
  ['POST', '/auth/dev-login', (_, { body }) => {
    const user = db.users.find((u) => u.employeeNo === body.employeeNo)
    if (!user) throw new ApiError(401, 'UNAUTHORIZED', '등록되지 않은 사번입니다.')
    db.me = user
    return { accessToken: `mock.${user.id}`, refreshToken: `mock-r.${user.id}`, expiresIn: 1800, user }
  }],
  ['POST', '/auth/logout', () => null],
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
  ['PATCH', '/agents/:id', ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    if (typeof body?.liveEnabled === 'boolean') a.liveEnabled = body.liveEnabled
    if (typeof body?.enabled === 'boolean') a.enabled = body.enabled
    return agentView(a)
  }],
  // 질문 준비
  ['GET', '/agents/:id/question-types', ([id]) => {
    adminOnly()
    return prepOf(agent(id))
  }],
  ['PUT', '/agents/:id/question-ban', ([id], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    Object.assign(p, { ban: txt(body?.ban), banAt: new Date().toISOString(), banBy: me().name })
    return p
  }],
  ['POST', '/agents/:id/question-types', ([id], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    checkQuestionType(body, p.items)
    const item = { id: nextId(), ...cleanQuestionType(body), updatedAt: new Date().toISOString(), updatedBy: me().name }
    p.items.push(item)
    return item
  }],
  ['POST', '/agents/:id/question-types/order', ([id], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    const ids = Array.isArray(body?.ids) ? body.ids.map(Number) : []
    if (ids.length !== p.items.length || p.items.some((x) => !ids.includes(x.id))) throw new ApiError(400, 'VALIDATION', '질문 유형 순서를 다시 확인해 주세요.')
    p.items.sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id))
    return p
  }],
  ['PUT', '/agents/:id/question-types/:qid', ([id, qid], { body }) => {
    adminOnly()
    const p = prepOf(agent(id))
    const item = questionType(p, qid)
    checkQuestionType(body, p.items.filter((x) => x !== item))
    Object.assign(item, cleanQuestionType(body), { updatedAt: new Date().toISOString(), updatedBy: me().name })
    return item
  }],
  ['DELETE', '/agents/:id/question-types/:qid', ([id, qid]) => {
    adminOnly()
    const p = prepOf(agent(id))
    const item = questionType(p, qid)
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
    const items = Array.isArray(body?.items) ? body.items.map((x) => ({ name: txt(x?.name), description: txt(x?.description) })) : []
    if (!items.length || items.some((x) => !x.name)) throw new ApiError(400, 'VALIDATION', '리포트 항목의 이름을 채워 주세요.')
    if (new Set(items.map((x) => x.name)).size !== items.length) throw new ApiError(409, 'REPORT_ITEM_EXISTS', '같은 이름의 리포트 항목이 있습니다.')
    const include = { good: !!body?.include?.good, bad: !!body?.include?.bad, quote: !!body?.include?.quote, unknown: !!body?.include?.unknown }
    if (!Object.values(include).some(Boolean)) throw new ApiError(400, 'VALIDATION', '리포트 항목마다 정리할 내용을 하나 이상 골라 주세요.')
    if (!txt(body?.prompt)) throw new ApiError(400, 'VALIDATION', '리포트 작성 지침을 적어 주세요.')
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
    // 같은 정보를 다시 올리면 그 테이블 전체가 새 파일의 내용으로 바뀐다
    db.newGradTables[table] = { fileName, rows: NG.sampleRows(table), uploadedAt: new Date().toISOString(), uploadedBy: me().name }
    return { table, name: meta.name, ...uploadView(db.newGradTables[table]) }
  }],
  ['GET', '/new-grad/applicants', (_, { params }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    let rows = ngRows('applicant')
    if (params?.applicantType) rows = rows.filter((r) => r.applicant_type === params.applicantType)
    if (k) rows = rows.filter((r) => r.name.toLowerCase().includes(k) || r.applicant_no.toLowerCase().includes(k))
    return paged(rows.map(applicantRow), params)
  }],
  ['GET', '/new-grad/schedule-files', () => {
    adminOnly()
    return { items: NG.SCHEDULE_FILES.map((t) => ({ kind: t.key, name: t.name, upload: uploadView(db.newGradSchedule[t.key]) })) }
  }],
  ['POST', '/new-grad/schedule-files', (_, { form }) => {
    adminOnly()
    const fileName = excelName(form)
    const kind = String(form.get('kind') || '')
    const meta = NG.SCHEDULE_FILES.find((t) => t.key === kind)
    if (!meta) throw new ApiError(400, 'VALIDATION', '지원자 일정 파일인지 면접위원 파일인지 골라 주세요.')
    const rows = kind === 'APPLICANT' ? NG.scheduleApplicantRows() : NG.scheduleInterviewerRows()
    db.newGradSchedule[kind] = { fileName, rows, uploadedAt: new Date().toISOString(), uploadedBy: me().name }
    return { kind, name: meta.name, ...uploadView(db.newGradSchedule[kind]) }
  }],
  // 경력: 지원자 정보는 채용 시스템에서 API로 가져온다(엑셀을 올리지 않는다)
  ['GET', '/experienced/applicant-sync', () => {
    adminOnly()
    return expSyncView()
  }],
  ['POST', '/experienced/applicant-sync', async () => {
    adminOnly()
    await wait(1400) // 채용 시스템을 부르는 시간 흉내
    const before = new Set(exRows('exp_applicant').map((r) => r.applicant_id))
    EX.EXP_TABLES.forEach((t) => { db.expTables[t.key] = EX.expSampleRows(t.key) })
    const now = exRows('exp_applicant')
    db.expApplicantSync = { at: new Date().toISOString(), by: me().name, applicants: now.length, added: now.filter((r) => !before.has(r.applicant_id)).length, interviews: exRows('exp_interview').length }
    db.expJobs = buildExpJobs(Date.now())
    return expSyncView()
  }],
  // 경력 면접 일정: 지원자 정보를 가져올 때 함께 들어온 일정. 보기만 한다
  ['GET', '/experienced/schedule', (_, { params }) => {
    adminOnly()
    const now = Date.now()
    const k = txt(params?.q).toLowerCase()
    const all = exRows('exp_interview').map((r) => expInterviewRow(r, now))
    let rows = all
    if (params?.deptCode) rows = rows.filter((x) => x.applicant.applyDeptCode === params.deptCode)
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
      byType: ['JOB', 'PERSONALITY'].map((t) => ({ interviewType: t, count: all.filter((x) => x.interviewType === t).length })),
      unscheduled: exRows('exp_applicant').filter((a) => !has.has(a.applicant_id)).map((a) => expApplicantRef(a.applicant_id)),
      applicantCount: exRows('exp_applicant').length,
      lastSync: db.expApplicantSync,
      departments: expSyncView().departments,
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
        mailDone: all.filter((x) => x.mail.sent === x.mail.total).length, running: all.filter((x) => x.state === 'RUNNING').length, check: all.filter((x) => x.state === 'CHECK').length,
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
    const a = expAgentOf(r)
    const setting = a ? reportOf(a) : null
    const model = D.aiModels.find((m) => m.id === db.aiModels.tasks.find((t) => t.key === 'REPORT')?.modelId)
    return {
      ...row, state: s.state, mail: s.mail,
      agent: a ? { id: a.id, track: a.track, applicantType: a.applicantType, interviewType: a.interviewType } : null,
      report: {
        ...jobView(s.report), model: model?.name || '',
        // 만들어진 뒤에만 내용이 있다. 리포트 항목은 그 에이전트의 리포트 작성 기준을 따른다
        content: s.report.status === 'SUCCEEDED' && setting ? EX.expReportSample(r.applicant_id, r.interview_type, setting.items, setting.include) : null,
      },
      mails: row.interviewers.map((v, i) => ({ ...v, ...jobView(s.mails[i]) })),
    }
  }],
  ['GET', '/experienced/applicants', (_, { params }) => {
    adminOnly()
    const k = txt(params?.q).toLowerCase()
    let rows = exRows('exp_applicant')
    if (params?.applicantType) rows = rows.filter((r) => r.career_type === params.applicantType)
    if (params?.deptCode) rows = rows.filter((r) => r.apply_dept_code === params.deptCode)
    if (k) rows = rows.filter((r) => r.name.toLowerCase().includes(k) || r.applicant_id.toLowerCase().includes(k))
    return paged(rows.map(expApplicantRow), params)
  }],
  ['GET', '/new-grad/schedule', () => {
    adminOnly()
    const items = scheduleGroups()
    return {
      items,
      summary: {
        days: new Set(items.map((g) => g.date).filter(Boolean)).size, groups: items.length,
        applicants: items.reduce((n, g) => n + g.applicants.length, 0),
        interviewers: new Set(items.flatMap((g) => g.interviewers.map((m) => m.employeeNo))).size,
        unknownApplicants: items.reduce((n, g) => n + g.applicants.filter((a) => !a.known).length, 0),
      },
    }
  }],

  ['GET', '/system/status', () => D.systemStatus()],

  // ---- 페르소나(API 명세 2.12). 개발팀 원본에서 뺀 것: 추천(recommended), 면접에서 고르기(PUT /interviews/:id/persona) ----
  ['GET', '/personas', () => ({ items: db.personas })],
  ['POST', '/admin/personas', (_, { body }) => {
    adminOnly()
    const name = (body.name || '').trim()
    if (!name) throw new ApiError(400, 'PERSONA_NAME_REQUIRED', '페르소나 이름을 적어 주세요.')
    if (db.personas.some((x) => x.name === name)) throw new ApiError(409, 'PERSONA_NAME_TAKEN', '같은 이름의 페르소나가 이미 있습니다.')
    const p = { id: nextId(), ...personaFields(body), name, enabled: true, custom: true }
    db.personas.push(p)
    return p
  }],
  ['DELETE', '/admin/personas/:id', ([id]) => {
    adminOnly()
    const p = db.personas.find((x) => x.id === Number(id))
    if (!p) throw new ApiError(404, 'PERSONA_NOT_FOUND', '페르소나를 찾을 수 없습니다.')
    if (!p.custom) throw new ApiError(409, 'PERSONA_BUILT_IN', '기본 페르소나는 지울 수 없습니다. 사용을 꺼 주세요.')
    if (p.enabled && personasOn().length === 1) throw new ApiError(409, 'PERSONA_LAST_ONE', '페르소나는 하나 이상 사용해야 합니다.')
    db.personas = db.personas.filter((x) => x.id !== Number(id))
    return null
  }],
  ['PATCH', '/admin/personas/:id', ([id], { body }) => {
    adminOnly()
    const p = db.personas.find((x) => x.id === Number(id))
    if (!p) throw new ApiError(404, 'PERSONA_NOT_FOUND', '페르소나를 찾을 수 없습니다.')
    if (body.name !== undefined) {
      const name = (body.name || '').trim()
      if (!name) throw new ApiError(400, 'PERSONA_NAME_REQUIRED', '페르소나 이름을 적어 주세요.')
      if (db.personas.some((x) => x.id !== Number(id) && x.name === name)) throw new ApiError(409, 'PERSONA_NAME_TAKEN', '같은 이름의 페르소나가 이미 있습니다.')
      Object.assign(p, personaFields({ ...p, ...body }), { name })
    }
    if (body.enabled === false && p.enabled && personasOn().length === 1) throw new ApiError(409, 'PERSONA_LAST_ONE', '페르소나는 하나 이상 사용해야 합니다.')
    if (body.enabled !== undefined) p.enabled = !!body.enabled
    return p
  }],

  // ---- 시스템 관리 > 사용자와 권한(명세에 없는 제안) ----
  ['GET', '/admin/users', () => {
    adminOnly()
    return { items: db.users.map(userView) }
  }],
  ['GET', '/admin/users/lookup', (_, { params }) => {
    adminOnly()
    const no = String(params?.employeeNo || '').trim().toUpperCase()
    if (db.users.some((u) => u.employeeNo === no)) throw new ApiError(409, 'USER_EXISTS', '이미 등록된 사용자입니다.')
    const p = D.hrDirectory.find((x) => x.employeeNo === no)
    if (!p) throw new ApiError(404, 'HR_NOT_FOUND', '인사 정보에서 찾을 수 없는 사번입니다.')
    return p
  }],
  ['POST', '/admin/users', (_, { body }) => {
    adminOnly()
    const no = String(body.employeeNo || '').trim().toUpperCase()
    if (db.users.some((u) => u.employeeNo === no)) throw new ApiError(409, 'USER_EXISTS', '이미 등록된 사용자입니다.')
    const p = D.hrDirectory.find((x) => x.employeeNo === no)
    if (!p) throw new ApiError(404, 'HR_NOT_FOUND', '인사 정보에서 찾을 수 없는 사번입니다.')
    if (!['ADMIN', 'INTERVIEWER'].includes(body.role)) throw new ApiError(400, 'ROLE_INVALID', '역할을 골라 주세요.')
    const u = { id: nextId(), ...p, role: body.role, jobCodes: [], roleAt: new Date().toISOString(), roleBy: me().name }
    db.users.push(u)
    return userView(u)
  }],
  ['PATCH', '/admin/users/:id', ([id], { body }) => {
    adminOnly()
    const u = db.users.find((x) => x.id === Number(id))
    if (!u) throw new ApiError(404, 'USER_NOT_FOUND', '사용자를 찾을 수 없습니다.')
    if (!['ADMIN', 'INTERVIEWER'].includes(body.role)) throw new ApiError(400, 'ROLE_INVALID', '역할을 골라 주세요.')
    if (u.id === me().id) throw new ApiError(409, 'SELF_ROLE', '내 역할은 스스로 바꿀 수 없습니다. 다른 관리자에게 요청해 주세요.')
    if (u.role === 'ADMIN' && body.role !== 'ADMIN' && db.users.filter((x) => x.role === 'ADMIN').length === 1) throw new ApiError(409, 'LAST_ADMIN', '관리자가 한 명은 있어야 합니다.')
    Object.assign(u, { role: body.role, roleAt: new Date().toISOString(), roleBy: me().name })
    return userView(u)
  }],

  // ---- 시스템 관리 > AI 모델(화면 시안. 명세에 아직 없다) ----
  ['GET', '/admin/models', () => {
    adminOnly()
    return { models: D.aiModels, tasks: db.aiModels.tasks, history: db.aiModels.history }
  }],
  ['PUT', '/admin/models/tasks/:key', ([key], { body }) => {
    adminOnly()
    const task = db.aiModels.tasks.find((t) => t.key === key)
    const to = D.aiModels.find((m) => m.id === body.modelId)
    if (!task) throw new ApiError(404, 'MODEL_TASK_NOT_FOUND', '작업을 찾을 수 없습니다.')
    if (!to || to.kind !== task.kind) throw new ApiError(400, 'MODEL_NOT_AVAILABLE', '이 작업에 쓸 수 없는 모델입니다.')
    if (to.status === 'DOWN') throw new ApiError(409, 'MODEL_DOWN', '멈춰 있는 모델로는 바꿀 수 없습니다.')
    const from = D.aiModels.find((m) => m.id === task.modelId)
    task.modelId = to.id
    db.aiModels.history = [{ taskKey: key, taskLabel: task.label, fromName: from.name, toName: to.name, changedAt: new Date().toISOString(), changedBy: me().name }, ...db.aiModels.history].slice(0, 5)
    return task
  }],

  // ---- 시스템 관리 > 질문 은행. 질문마다 에이전트를 하나 가진다(agentId 는 제안 값) ----
  ['GET', '/question-bank', (_, { params }) => {
    const q = String(params?.q || '').trim()
    return { items: db.bank.filter((x) => (!params?.agentId || x.agentId === Number(params.agentId)) && (!q || x.text.includes(q))) }
  }],
  ['POST', '/question-bank', (_, { body }) => {
    adminOnly()
    const a = db.agents.find((x) => x.id === Number(body.agentId))
    if (!a) throw new ApiError(400, 'BANK_AGENT', '에이전트를 골라 주세요.')
    const text = (body.text || '').trim()
    if (!text) throw new ApiError(400, 'BANK_TEXT', '질문을 적어 주세요.')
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

const compiled = routes.map(([method, pattern, handler]) => ({
  method,
  re: new RegExp(`^${pattern.replace(/:[a-zA-Z]+/g, '([^/]+)')}$`),
  handler,
}))

export async function mockRequest(method, path, ctx = {}) {
  await wait(120)
  for (const r of compiled) {
    if (r.method !== method) continue
    const m = path.match(r.re)
    if (m) return clone((await r.handler(m.slice(1), ctx)) ?? null)
  }
  throw new ApiError(404, 'MOCK_ROUTE_MISSING', `모의 API에 없는 경로입니다: ${method} ${path}`)
}

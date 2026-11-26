// 모의 백엔드. src/api/http.js가 VITE_API_MODE=mock일 때 여기를 부른다.
// 경로와 응답 모양은 API 명세와 같게 유지한다. 엔드포인트를 더하면 routes 배열에 한 줄을 더한다.
// 개발팀 interview-frontend 의 mocks/server.js 와 같은 구조다. 목업에는 가져온 화면이 쓰는 경로만 둔다.
import { ApiError } from '@/api/http.js'
import * as D from './data.js'
import { questionTypeSeeds } from './question-types.js'
import { interpretRule, seedInterpretation } from './interpret.js'
import * as NG from './newgrad.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const clone = (x) => JSON.parse(JSON.stringify(x))

// ---- 상태 (새로 고침하면 처음으로 돌아간다) ----
const db = {
  me: null,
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
    db.me = D.users.find((u) => u.id === saved?.id) || null
  } catch {
    /* 저장소를 못 쓰는 환경 */
  }
  return db.me || D.users[0]
}
const cand = (id) => db.candidates.find((c) => c.id === Number(id))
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
      interviewers: m.map((r) => ({ memberNo: r.member_no, category: r.category, employeeNo: r.employee_no, name: r.name, company: r.company, department: r.department, rank: r.rank, knoxId: r.knox_id })),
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
    const items = questionTypeSeeds(a).map((x) => ({ id: nextId(), ...x, ...seedInterpretation(x), updatedAt: '2026-11-26T10:00:00', updatedBy: '김서연' }))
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
  if (!txt(b.rule)) throw new ApiError(400, 'VALIDATION', '대상 조건을 적어 주세요.')
  // AI가 해석한 기준: 해석 문장과, 참고할 지원자 정보(지원자 정보 · 항목 · 조건)가 하나 이상 있어야 한다
  if (!txt(b.interpretation?.text) || !Array.isArray(b.conditions) || !b.conditions.length || b.conditions.some((c) => !c || !c.source || !Array.isArray(c.fields) || !c.fields.length || !txt(c.condition))) {
    throw new ApiError(400, 'VALIDATION', '대상 조건을 해석해 주세요. 해석한 기준에는 지원자 정보, 항목, 조건이 있어야 합니다.')
  }
  if (others.some((x) => x.name === txt(b.name))) throw new ApiError(409, 'QUESTION_TYPE_EXISTS', '같은 이름의 질문 유형이 이미 있습니다.')
}
function cleanQuestionType(b) {
  return {
    name: txt(b.name), description: txt(b.description), criteria: txt(b.criteria),
    rule: txt(b.rule),
    interpretation: { text: txt(b.interpretation.text), mode: b.interpretation.mode === 'READ' ? 'READ' : 'CALC', edited: !!b.interpretation.edited },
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
    const user = D.users.find((u) => u.employeeNo === body.employeeNo)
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
  // 대상 조건(말로 적은 것)을 해석한다. 저장하지 않고 해석 결과만 돌려준다
  ['POST', '/agents/:id/question-types/interpret', async ([id], { body }) => {
    adminOnly()
    const a = agent(id)
    const rule = txt(body?.rule)
    if (!rule) throw new ApiError(400, 'VALIDATION', '대상 조건을 적어 주세요.')
    await wait(900) // AI가 해석하는 시간 흉내
    // 이 에이전트에 같은 대상 조건으로 저장된 질문 유형이 있으면(직접 고치지 않은 것) 그 해석을 그대로 준다
    const same = prepOf(a).items.find((x) => x.rule === rule && !x.interpretation.edited)
    if (same) return { rule, text: same.interpretation.text, mode: same.interpretation.mode, conditionMode: same.conditionMode, conditions: same.conditions }
    return interpretRule(a.track, rule)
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

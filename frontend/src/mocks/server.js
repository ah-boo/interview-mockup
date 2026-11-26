// 모의 백엔드. src/api/http.js가 VITE_API_MODE=mock일 때 여기를 부른다.
// 경로와 응답 모양은 API 명세와 같게 유지한다. 엔드포인트를 더하면 routes 배열에 한 줄을 더한다.
// 개발팀 interview-frontend 의 mocks/server.js 와 같은 구조다. 목업에는 가져온 화면이 쓰는 경로만 둔다.
import { ApiError } from '@/api/http.js'
import * as D from './data.js'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const clone = (x) => JSON.parse(JSON.stringify(x))

// ---- 상태 (새로 고침하면 처음으로 돌아간다) ----
const db = {
  me: null,
  recruitments: clone(D.recruitments),
  candidates: clone(D.candidates),
  interviews: clone(D.interviews),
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

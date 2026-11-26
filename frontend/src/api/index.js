// API 명세의 엔드포인트를 기능별로 묶은 함수들. 경로 문자열은 이 파일에만 둔다.
// 엔드포인트를 더할 때: 여기 → src/mocks/server.js(같은 경로) → 화면 순서로 고친다.
// 목업에는 가져온 화면이 쓰는 것만 둔다. 개발팀 interview-frontend 의 api/index.js 와 이름 · 경로를 맞춘다.
import { http } from './http.js'

/**
 * 페이지가 있는 목록을 끝까지 읽는다(백엔드의 한 페이지 상한은 200).
 * 예: fetchAll((p) => interviewApi.list({ mine: true, ...p }))
 */
export async function fetchAll(fn, { size = 200, max = 5000 } = {}) {
  const items = []
  for (let page = 0; items.length < max; page += 1) {
    const res = await fn({ page, size })
    items.push(...res.items)
    if (!res.items.length || items.length >= (res.total ?? items.length)) break
  }
  return items
}

export const authApi = {
  devLogin: (employeeNo) => http.post('/auth/dev-login', { employeeNo }),
  logout: () => http.post('/auth/logout'),
  me: () => http.get('/me'),
}

// 채용 시즌 = API 명세의 채용(Recruitment). 목록의 요약 값(summary)은 명세에 아직 없는 제안이다(docs/dev-reference-v2.md 7절).
export const recruitmentApi = {
  list: (track) => http.get('/recruitments', { track }),
}

export const interviewApi = {
  list: (params) => http.get('/interviews', params),
}

// 시스템 상태(API 명세 2.13)
export const systemApi = {
  status: () => http.get('/system/status'),
}

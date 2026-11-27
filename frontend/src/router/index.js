import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useAuth } from '@/stores/auth.js'

// 화면을 더할 때: features/<기능>/<Page>.vue를 만들고 여기에 한 줄, components/AppShell.vue의 allNav에 한 줄.
// meta.admin: 관리자만, meta.interviewer: 면접위원만. 실제 권한 검사는 백엔드가 한다.
// 메뉴만 있고 화면을 아직 만들지 않은 곳은 NotYet(목업 전용 안내)을 component 로 두고 meta.title 에 메뉴 이름을 적는다.
//
// 남아 있는 화면 파일(주소에 이어져 있지 않다. 2026-11-26 메뉴를 지울 때 뺌):
//   오늘:            () => import('@/features/today/TodayPage.vue')
//   채용 시즌 목록:  () => import('@/features/seasons/SeasonListPage.vue')
// 지금은 자리 화면을 쓰는 주소가 없다. 다시 쓸 때 아래 줄을 푼다
// const NotYet = () => import('@/features/notyet/NotYetPage.vue')

const routes = [
  { path: '/login', name: 'login', component: () => import('@/features/auth/LoginPage.vue'), meta: { public: true, bare: true } },

  // 관리자 메뉴(2026-11-26 사용자 요청: 신입, 경력, 에이전트 관리, 페르소나, 시스템 관리). 다섯 메뉴 모두 화면이 있다(페르소나 · 시스템 관리는 2026-11-27 기존 목업에서 가져옴).
  { path: '/new-grad', name: 'newgrad', component: () => import('@/features/newgrad/NewGradPage.vue'), meta: { admin: true } },
  { path: '/experienced', name: 'experienced', component: () => import('@/features/experienced/ExperiencedPage.vue'), meta: { admin: true } },
  { path: '/agent', name: 'agent', component: () => import('@/features/agent/AgentListPage.vue'), meta: { admin: true } },
  { path: '/agent/:id', name: 'agent-detail', component: () => import('@/features/agent/AgentDetailPage.vue'), props: true, meta: { admin: true } },
  { path: '/personas', name: 'personas', component: () => import('@/features/personas/PersonaPage.vue'), meta: { admin: true } },
  // 시스템 관리의 탭(사용자와 권한 · AI 모델 · 시스템 상태 · 질문 은행)은 ?tab= 으로 나눈다
  { path: '/admin', name: 'admin', component: () => import('@/features/admin/AdminPage.vue'), meta: { admin: true } },

  // 면접위원 메뉴(2026-11-27 사용자 결정: 신입 · 경력 둘로 나눈다). 관리자의 신입 · 경력과 주소가 다르다
  { path: '/interviewer/new-grad', name: 'iv-newgrad', component: () => import('@/features/interviewer/NewGradPage.vue'), meta: { interviewer: true } },
  { path: '/interviewer/experienced', name: 'iv-experienced', component: () => import('@/features/interviewer/ExperiencedPage.vue'), meta: { interviewer: true } },
  // 신입 조 면접: 조의 지원자를 순번대로 넘기며 사전 리포트와 질문을 본다. 보고 있는 지원자는 ?applicant= 에 남긴다
  { path: '/interviewer/new-grad/groups/:code', name: 'group-room', component: () => import('@/features/interviewer/GroupRoomPage.vue'), props: true, meta: { interviewer: true } },
  // 경력 면접 하나: 사전 리포트(면접 전) → 면접 방(면접 중) → 면접 후. 주소와 이름은 개발팀 원본과 같다.
  // 면접 방은 왼쪽 메뉴 없이 화면 전체를 쓴다(bare. 개발팀 원본과 같다)
  { path: '/interviews/:id', name: 'prep', component: () => import('@/features/interviewer/PrepPage.vue'), props: true, meta: { interviewer: true } },
  { path: '/interviews/:id/room', name: 'room', component: () => import('@/features/room/RoomPage.vue'), props: true, meta: { interviewer: true, bare: true } },
  { path: '/interviews/:id/review', name: 'review', component: () => import('@/features/interviewer/ReviewPage.vue'), props: true, meta: { interviewer: true } },

  // 주소 없이 열면 자기 역할의 처음 화면으로 간다(관리자: 신입, 면접위원: 신입)
  { path: '/', redirect: () => (useAuth().isLoggedIn ? { name: useAuth().home } : { name: 'login' }) },
  { path: '/:rest(.*)*', redirect: '/' },
]

// 파일로 여는 목업 빌드(VITE_ROUTER=hash)는 서버가 없으므로 주소의 # 뒤로 화면을 구분한다
const history = import.meta.env.VITE_ROUTER === 'hash' ? createWebHashHistory() : createWebHistory()

export const router = createRouter({ history, routes })

router.beforeEach((to) => {
  const auth = useAuth()
  if (!to.meta.public && !auth.isLoggedIn) return { name: 'login', query: to.fullPath !== '/' ? { next: to.fullPath } : {} }
  if (to.name === 'login' && auth.isLoggedIn) return { name: auth.home }
  // 자기 역할의 화면이 아니면 처음 화면으로 보낸다
  if ((to.meta.admin && !auth.isAdmin) || (to.meta.interviewer && auth.isAdmin)) return { name: auth.home }
  return true
})

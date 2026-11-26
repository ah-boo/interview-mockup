import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useAuth } from '@/stores/auth.js'

// 화면을 더할 때: features/<기능>/<Page>.vue를 만들고 여기에 한 줄, components/AppShell.vue의 allNav에 한 줄.
// meta.admin: 관리자만, meta.interviewer: 면접위원만. 실제 권한 검사는 백엔드가 한다.
// 메뉴만 있고 화면을 아직 만들지 않은 곳은 NotYet(목업 전용 안내)을 component 로 두고 meta.title 에 메뉴 이름을 적는다.
//
// 남아 있는 화면 파일(주소에 이어져 있지 않다. 2026-11-26 메뉴를 지울 때 뺌):
//   오늘:            () => import('@/features/today/TodayPage.vue')
//   채용 시즌 목록:  () => import('@/features/seasons/SeasonListPage.vue')
// 지금은 그런 곳이 없다. 다시 생기면 이렇게 둔다: const NotYet = () => import('@/features/notyet/NotYetPage.vue')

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

  // 목업 전용: 메뉴가 없는 역할(지금은 면접위원)의 빈 첫 화면
  { path: '/', name: 'home', component: () => import('@/features/home/HomePage.vue'), meta: { interviewer: true } },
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

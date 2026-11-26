import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useAuth } from '@/stores/auth.js'

// 화면을 더할 때: features/<기능>/<Page>.vue를 만들고 여기에 한 줄, components/AppShell.vue의 allNav에 한 줄.
// meta.admin: 관리자만, meta.interviewer: 면접위원만. 실제 권한 검사는 백엔드가 한다.
// 가져온 화면에서 이어지는 주소 가운데 아직 없는 곳은 features/notyet/NotYetPage.vue(목업 전용 안내)를 component 로 둔다.
//
// 2026-11-26 사용자 요청으로 모든 메뉴를 지웠다. 아래 두 화면은 파일만 남아 있고 주소에 이어져 있지 않다.
//   오늘:        { path: '/', name: 'today', component: () => import('@/features/today/TodayPage.vue'), meta: { interviewer: true } }
//   지원자 관리: { path: '/candidate-manage', name: 'seasons', component: () => import('@/features/seasons/SeasonListPage.vue'), meta: { admin: true } }
const routes = [
  { path: '/login', name: 'login', component: () => import('@/features/auth/LoginPage.vue'), meta: { public: true, bare: true } },
  // 목업 전용: 메뉴가 없는 동안의 빈 첫 화면
  { path: '/', name: 'home', component: () => import('@/features/home/HomePage.vue') },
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

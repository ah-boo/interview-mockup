import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'
import { useAuth } from '@/stores/auth.js'

// 화면을 더할 때: features/<기능>/<Page>.vue를 만들고 여기에 한 줄, components/AppShell.vue의 allNav에 한 줄.
// meta.admin: 관리자만, meta.interviewer: 면접위원만. 실제 권한 검사는 백엔드가 한다.
const NotYet = () => import('@/features/notyet/NotYetPage.vue')

const routes = [
  { path: '/login', name: 'login', component: () => import('@/features/auth/LoginPage.vue'), meta: { public: true, bare: true } },
  { path: '/', name: 'today', component: () => import('@/features/today/TodayPage.vue'), meta: { interviewer: true } },
  { path: '/candidate-manage', name: 'seasons', component: () => import('@/features/seasons/SeasonListPage.vue'), meta: { admin: true } },

  // 아직 가져오지 않은 화면(목업 전용 안내). 가져올 때 component 를 그 화면으로 바꾼다.
  { path: '/interviews/:id', name: 'prep', component: NotYet, meta: { interviewer: true } },
  { path: '/interviews/:id/room', name: 'room', component: NotYet, meta: { interviewer: true } },
  { path: '/interviews/:id/review', name: 'review', component: NotYet, meta: { interviewer: true } },
  { path: '/candidate-manage/new', name: 'season-new', component: NotYet, meta: { admin: true } },
  { path: '/candidate-manage/:id', name: 'season-detail', component: NotYet, meta: { admin: true } },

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

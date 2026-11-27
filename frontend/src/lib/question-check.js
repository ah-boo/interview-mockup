import { computed, ref } from 'vue'
import { useUi } from '@/stores/ui.js'
import { usePolling } from '@/lib/poll.js'

/**
 * 지원자 · 질문 탭의 "질문 확인"에 드는 움직임을 한데 모은 것. 신입 · 경력 탭이 같이 쓴다(서로의 파일을 가져오지 않으려고 lib 에 둔다).
 * - 목록의 요약(정상 · 확인 필요 · 만드는 중), "확인 필요만" 거르기
 * - 줄의 다시 만들기, 확인 필요 모두 다시 만들기
 * - 지원자 팝업 열기 · 넘기기 · 팝업에서 다시 만들기
 * - 만드는 중인 것이 있으면 1.5초마다 다시 읽어 결과가 저절로 바뀌게 한다
 *
 * list: 목록 응답 ref({ items, total, questionSummary }), loadList: 목록을 다시 읽는 함수, idOf: 줄 → 지원자 번호,
 * api: { detail(id), regenerate(id, interviewType?), regenerateCheck() } — 탭이 api/index.js 의 함수를 넘긴다
 */
export function useQuestionCheck({ list, loadList, idOf, api }) {
  const ui = useUi()
  const summary = computed(() => list.value.questionSummary || null)
  const onlyCheck = ref(false) // 확인이 필요한 지원자만 보기
  const busy = ref(false)
  const openId = ref('') // 팝업에 띄운 지원자
  const detail = ref(null)

  const fail = (e) => ui.fail(e)
  async function refresh() {
    await loadList()
    if (openId.value) detail.value = await api.detail(openId.value)
  }

  // 만드는 중이 끝나면 한 번 알린다
  let wasRunning = false
  const detailRunning = () => !!detail.value?.interviews.some((x) => x.status === 'RUNNING')
  usePolling(async () => {
    await refresh()
    const running = (summary.value?.running || 0) > 0 || detailRunning()
    if (wasRunning && !running) ui.toast(summary.value?.check ? `질문을 다시 만들었습니다. 확인이 필요한 지원자가 ${summary.value.check}명 남았습니다.` : '질문을 다시 만들었습니다. 모든 지원자의 질문이 정상입니다.', 'ok')
    wasRunning = running
  }, { interval: 1500, when: () => wasRunning || (summary.value?.running || 0) > 0 || detailRunning() })

  async function run(fn) {
    if (busy.value) return
    busy.value = true
    try {
      await fn()
      wasRunning = true
      await refresh()
    } catch (e) {
      fail(e)
    } finally {
      busy.value = false
    }
  }
  /** 줄의 "다시 만들기": 그 지원자의 확인이 필요한 면접 종류 모두 */
  const regenerateRow = (a) => run(async () => {
    await api.regenerate(idOf(a))
    ui.toast(`${a.name} 지원자의 질문을 다시 만들기 시작했습니다.`)
  })
  /** 팝업의 "질문 다시 만들기": 보고 있는 면접 종류(정상이어도) */
  const regenerateOne = (interviewType) => run(async () => {
    detail.value = await api.regenerate(openId.value, interviewType)
  })
  /** 제목 줄의 "확인 필요 n명 다시 만들기" */
  const regenerateCheck = () => run(async () => {
    const r = await api.regenerateCheck()
    ui.toast(`확인이 필요한 지원자 ${r.applicants}명의 질문 ${r.sets}건을 다시 만들기 시작했습니다.`)
  })

  // ---- 지원자 팝업 ----
  const openIndex = computed(() => list.value.items.findIndex((a) => idOf(a) === openId.value))
  async function open(a) {
    openId.value = idOf(a)
    detail.value = null
    try {
      detail.value = await api.detail(openId.value)
    } catch (e) {
      fail(e)
      openId.value = ''
    }
  }
  const close = () => {
    openId.value = ''
    detail.value = null
  }
  const step = (d) => {
    const next = list.value.items[openIndex.value + d]
    if (next) open(next)
  }

  return { summary, onlyCheck, busy, openId, detail, openIndex, open, close, prev: () => step(-1), next: () => step(1), regenerateRow, regenerateOne, regenerateCheck }
}

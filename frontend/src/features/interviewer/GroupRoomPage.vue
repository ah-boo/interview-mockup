<script setup>
// 면접위원 > 신입 > 조 면접: 한 조의 지원자를 순번대로 넘기며, 지원자의 사전 리포트와 미리 만든 질문을 보고 면접한다.
// 가져온 곳: 기존 목업(interview-mockup-2026-w53.html)의 "질문 화면"(녹음을 쓰지 않는 면접의 면접 방) — 왼쪽 지원자 요약, 가운데 질문과 예상 꼬리 질문,
//            질문을 누르면 "물었음", "남은 것만". 개발팀 원본의 면접 방(features/room)은 면접 한 건 · 녹음 기준이라 모양만 참고해 새로 썼다.
// 바꾼 것(4차 미팅):
//   - 면접 한 건이 아니라 조 단위다. 위쪽에서 조의 지원자를 고르고 "다음 지원자"로 바로 넘어간다. 평가를 적는 곳이 없다.
//   - 신입은 상태를 관리하지 않는다. "물었음" 표시는 이 화면을 열어 둔 동안만 남고 저장하지 않는다. 면접 시작 · 종료도 없다.
//   - 면접 중에는 Knox 화면을 함께 보므로 사전 리포트를 접었다 펼 수 있다.
//   - 신입 일정 파일에 인성 · 직무를 가르는 칸이 없어, 두 면접 종류의 질문을 탭으로 모두 보여 준다(정해지면 하나만 보여 준다).
// 가져오지 않은 것: 내 메모, 질문 창 띄우기(항상 위 창), 면접 시작 · 종료, 진행 시간.
// API는 명세에 없는 제안이다(api/index.js 의 myApi.newGradGroup · newGradGroupApplicant).
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, Check, CornerDownRight, Flag, Info, ListChecks, PanelLeftClose, PanelLeftOpen, Users } from 'lucide-vue-next'
import BriefCard from './BriefCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import FilterTabs from '@/components/FilterTabs.vue'
import TrackBadge from '@/components/TrackBadge.vue'
import { myApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { md } from '@/lib/format.js'
import { APPLICANT_TYPE, INTERVIEW_TYPE, agentLabel, labelOf } from '@/lib/labels.js'

const props = defineProps({ code: { type: String, required: true } })
const route = useRoute()
const router = useRouter()
const ui = useUi()

const group = ref(null)
const detail = ref(null) // 고른 지원자의 { applicant, brief, interviews }
const loadingDetail = ref(false)
const briefOpen = ref(true)
const interviewType = ref('PERSONALITY')
const remainOnly = ref(false)
// 물었음 표시: "접수번호:질문 id" → true. 저장하지 않는다(화면을 열어 둔 동안만)
const asked = reactive({})

const TYPE_TABS = Object.keys(INTERVIEW_TYPE).map((k) => ({ value: k, label: labelOf(INTERVIEW_TYPE, k) }))
const dayLabel = (d) => (d ? md(`${d}T00:00:00`) : '날짜 없음')

const applicants = computed(() => group.value?.applicants || [])
// 보고 있는 지원자는 주소의 ?applicant= 에 남긴다. 없거나 이 조의 사람이 아니면 첫 번째 지원자
const currentNo = computed(() => {
  const q = String(route.query.applicant || '')
  return applicants.value.some((a) => a.applicantNo === q) ? q : applicants.value[0]?.applicantNo || ''
})
const index = computed(() => applicants.value.findIndex((a) => a.applicantNo === currentNo.value))
const current = computed(() => applicants.value[index.value] || null)
const pick = (no) => no !== currentNo.value && router.replace({ name: 'group-room', params: { code: props.code }, query: { applicant: no } })

async function loadDetail() {
  if (!currentNo.value) return
  loadingDetail.value = true
  try {
    detail.value = await myApi.newGradGroupApplicant(props.code, currentNo.value)
  } catch (e) {
    ui.fail(e)
  } finally {
    loadingDetail.value = false
  }
}
async function init() {
  group.value = null
  detail.value = null
  try {
    group.value = await myApi.newGradGroup(props.code)
    await loadDetail()
  } catch (e) {
    // 내가 들어가는 조가 아니면 목록으로 돌아간다
    ui.fail(e)
    router.replace({ name: 'iv-newgrad' })
  }
}
onMounted(init)
// 주소의 조가 바뀌면(같은 화면에서 다른 조로) 처음부터 다시 읽는다
watch(() => props.code, init)
watch(currentNo, (no, old) => {
  if (group.value && no && no !== old) {
    remainOnly.value = false
    loadDetail()
  }
})

const interview = computed(() => detail.value?.interviews.find((x) => x.interviewType === interviewType.value) || null)
const key = (q) => `${currentNo.value}:${q.id}`
const questions = computed(() => interview.value?.questions || [])
const askedCount = computed(() => questions.value.filter((q) => asked[key(q)]).length)
const shown = computed(() => (remainOnly.value ? questions.value.filter((q) => !asked[key(q)]) : questions.value))
const toggle = (q) => (asked[key(q)] = !asked[key(q)])
// 조의 지원자 탭에 붙는 작은 표시: 그 지원자에게 물은 질문이 하나라도 있는가
const touched = (no) => Object.keys(asked).some((k) => k.startsWith(`${no}:`) && asked[k])

const last = computed(() => index.value === applicants.value.length - 1)
const prev = () => index.value > 0 && pick(applicants.value[index.value - 1].applicantNo)
const next = () => !last.value && pick(applicants.value[index.value + 1].applicantNo)
function finish() {
  ui.toast(`${props.code} 조의 면접을 마쳤습니다.`, 'ok')
  router.push({ name: 'iv-newgrad' })
}
</script>

<template>
  <div class="space-y-4">
    <button type="button" class="flex items-center gap-1.5 text-[0.9rem] font-semibold text-sub hover:text-ink" @click="router.push({ name: 'iv-newgrad' })"><ArrowLeft :size="16" />신입 면접</button>

    <div v-if="!group" class="space-y-2"><div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <template v-else>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <h1 class="h-page flex flex-wrap items-center gap-2">{{ group.groupCode }} 조 면접 <TrackBadge track="NEW_GRAD" /></h1>
          <p class="text-[0.9rem] text-sub">{{ dayLabel(group.date) }} · {{ group.half || '시간 없음' }} · 면접위원 {{ group.interviewers.map((x) => x.name).join(', ') }}</p>
        </div>
        <button type="button" class="btn" :aria-pressed="briefOpen" @click="briefOpen = !briefOpen">
          <component :is="briefOpen ? PanelLeftClose : PanelLeftOpen" :size="16" />{{ briefOpen ? '사전 리포트 접기' : '사전 리포트 펴기' }}
        </button>
      </div>

      <section v-if="!applicants.length" class="card">
        <EmptyState title="이 조에 지원자가 없습니다" hint="관리자가 올린 지원자 일정 파일에 이 조의 지원자가 없습니다.">
          <template #icon><Users :size="22" /></template>
        </EmptyState>
      </section>

      <template v-else>
        <!-- 조의 지원자: 순번대로 고른다 -->
        <section class="card flex flex-wrap items-center gap-2 px-3 py-2.5">
          <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5" role="tablist" aria-label="조의 지원자">
            <button v-for="a in applicants" :key="a.applicantNo" type="button" role="tab" :aria-selected="a.applicantNo === currentNo" class="flex h-9 items-center gap-2 rounded-md border px-2.5 text-[0.9rem] transition-colors" :class="a.applicantNo === currentNo ? 'border-brand bg-brand-soft font-semibold text-brand-ink' : 'border-line hover:bg-sunken'" @click="pick(a.applicantNo)">
              <span class="flex h-5 w-5 items-center justify-center rounded-full text-[0.78rem] font-bold tabular-nums" :class="touched(a.applicantNo) ? 'bg-ok-soft text-ok' : 'bg-sunken text-sub'"><Check v-if="touched(a.applicantNo)" :size="12" /><template v-else>{{ a.order }}</template></span>
              {{ a.name }}
            </button>
          </div>
          <span class="text-[0.86rem] tabular-nums text-faint">{{ index + 1 }} / {{ applicants.length }}</span>
          <button type="button" class="btn btn-sm" :disabled="index === 0" @click="prev"><ArrowLeft :size="15" />이전 지원자</button>
          <button v-if="!last" type="button" class="btn btn-primary btn-sm" @click="next">다음 지원자<ArrowRight :size="15" /></button>
          <button v-else type="button" class="btn btn-primary btn-sm" @click="finish"><Flag :size="15" />조 면접 마치기</button>
        </section>

        <div class="grid items-start gap-4" :class="briefOpen ? 'lg:grid-cols-[380px_minmax(0,1fr)]' : ''">
          <!-- 사전 리포트(공통 부품. 경력의 사전 리포트 화면과 같은 모양) -->
          <BriefCard v-if="briefOpen" :name="current.name" :badge="detail?.applicant.applicantNo === currentNo ? labelOf(APPLICANT_TYPE, detail.applicant.applicantType) : ''" :sub="`${current.applicantNo} · ${current.jobCategory} · ${current.applyDivision}`" :side="`순번 ${current.order}`" :brief="detail?.brief || null" :loading="loadingDetail" :ready="!!detail" />

          <!-- 질문과 예상 꼬리 질문 -->
          <section class="card min-w-0">
            <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
              <h2 class="h-sec flex items-center gap-2 px-1"><ListChecks :size="17" class="text-brand" />질문과 예상 꼬리 질문</h2>
              <FilterTabs v-model="interviewType" :options="TYPE_TABS" label="면접 종류" />
              <span class="ml-auto text-[0.88rem] tabular-nums text-faint">물은 것 {{ askedCount }} / {{ questions.length }}</span>
              <button type="button" class="btn btn-sm" :aria-pressed="remainOnly" :class="remainOnly ? 'border-brand text-brand' : ''" :disabled="!questions.length" @click="remainOnly = !remainOnly">남은 것만</button>
            </div>

            <div v-if="loadingDetail || !detail" class="space-y-2 p-4"><div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-md bg-sunken" /></div>
            <template v-else>
              <p v-if="interview?.agent" class="border-b border-line px-4 py-2 text-[0.82rem] text-faint">{{ agentLabel(interview.agent) }} 에이전트의 질문 유형으로 미리 만든 질문입니다</p>
              <EmptyState v-if="!interview?.agent" title="맞는 에이전트가 없습니다" hint="이 지원자의 유형과 면접 종류에 맞는 에이전트를 찾지 못했습니다.">
                <template #icon><ListChecks :size="22" /></template>
              </EmptyState>
              <EmptyState v-else-if="!interview.agent.enabled" title="이 에이전트는 사용하지 않습니다" hint="에이전트의 사용 여부가 N이라 질문을 만들지 않았습니다.">
                <template #icon><ListChecks :size="22" /></template>
              </EmptyState>
              <EmptyState v-else-if="!questions.length" title="미리 만든 질문이 없습니다" hint="에이전트에 사용 중인 질문 유형이 없어 질문을 만들지 못했습니다.">
                <template #icon><ListChecks :size="22" /></template>
              </EmptyState>
              <EmptyState v-else-if="!shown.length" title="남은 질문이 없습니다" hint="준비한 질문을 모두 물었습니다.">
                <template #icon><Check :size="22" /></template>
              </EmptyState>
              <ol v-else>
                <li v-for="q in shown" :key="q.id">
                  <button type="button" class="row-line flex w-full items-start gap-3 px-4 py-3 text-left" :class="asked[key(q)] ? 'opacity-60' : ''" :aria-pressed="!!asked[key(q)]" @click="toggle(q)">
                    <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.86rem] font-bold tabular-nums" :class="asked[key(q)] ? 'bg-ok-soft text-ok' : 'bg-sunken text-sub'"><Check v-if="asked[key(q)]" :size="15" /><template v-else>{{ q.order }}</template></span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-[1rem] font-semibold leading-snug">{{ q.text }}</span>
                      <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.82rem] text-faint">
                        <span class="badge tone-neutral">{{ q.typeName }}</span>
                        <span>우선순위 {{ q.priority }}</span>
                        <span v-if="q.basis.length">· 참고한 지원자 정보: {{ q.basis.join(', ') }}</span>
                        <span v-if="q.fallback" class="badge tone-warn">대체 질문</span>
                      </span>
                      <span v-for="(f, i) in q.followUps" :key="i" class="mt-1.5 flex items-start gap-1.5 text-[0.9rem] leading-snug text-sub"><CornerDownRight :size="15" class="mt-0.5 shrink-0 text-faint" /><span><span class="mr-1.5 text-[0.8rem] font-semibold text-faint">예상 꼬리 {{ i + 1 }}</span>{{ f }}</span></span>
                    </span>
                    <span class="mt-0.5 w-[62px] shrink-0 text-right text-[0.82rem] font-semibold" :class="asked[key(q)] ? 'text-ok' : 'text-faint'">{{ asked[key(q)] ? '물었음' : '' }}</span>
                  </button>
                </li>
              </ol>
              <p class="flex gap-2 border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">
                <Info :size="14" class="mt-0.5 shrink-0" />
                <span>질문을 누르면 ‘물었음’으로 표시합니다(다시 누르면 풀립니다). 가지는 미리 만든 예상 꼬리 질문입니다. {{ interview?.agent?.liveEnabled ? '이 에이전트는 면접 AI 사용 여부가 Y이지만, 조 면접 화면에는 녹음과 실시간 꼬리 질문 추천이 없습니다.' : '이 에이전트는 면접 AI 사용 여부가 N이라 녹음과 실시간 꼬리 질문 추천을 쓰지 않습니다.' }} 표시와 평가는 저장하지 않습니다.</span>
              </p>
            </template>
          </section>
        </div>
      </template>
    </template>
  </div>
</template>

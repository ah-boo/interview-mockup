<script setup>
// 에이전트 관리 = 에이전트 목록. 관리자만 본다.
// 기존 목업(interview-mockup-2026-w53.html)의 에이전트 목록을 본보기로 .vue 로 새로 썼다(개발팀 원본에는 없는 화면).
// 2026-11-26 사용자 결정: 등록 단추를 없앤다. 에이전트는 구분 · 유형 · 면접 종류마다 하나씩 정해져 있다.
// 줄을 누르면 상세(AgentDetailPage)로 간다.
// 열: 구분 · 유형 · 면접 종류 · 질문 유형 · 면접 AI 사용 여부 · 사용 여부.
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Bot, ChevronRight } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'
import SearchBox from '@/components/SearchBox.vue'
import FilterTabs from '@/components/FilterTabs.vue'
import NameChips from '@/components/NameChips.vue'
import TrackBadge from '@/components/TrackBadge.vue'
import YnBadge from '@/components/YnBadge.vue'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { APPLICANT_TYPE, INTERVIEW_TYPE, TRACK, labelOf } from '@/lib/labels.js'

const ui = useUi()
const router = useRouter()
const all = ref([])
const loaded = ref(false)
const q = ref('')
const track = ref('')

const TRACK_TABS = [
  { value: '', label: '전체' },
  { value: 'NEW_GRAD', label: labelOf(TRACK, 'NEW_GRAD') },
  { value: 'EXPERIENCED', label: labelOf(TRACK, 'EXPERIENCED') },
]

onMounted(async () => {
  try {
    all.value = (await agentApi.list()).items
  } catch (e) {
    ui.fail(e)
  } finally {
    loaded.value = true
  }
})

// 검색은 화면에 보이는 글자(구분, 유형, 면접 종류, 질문 유형 이름)로 한다
const textOf = (a) => [labelOf(TRACK, a.track), labelOf(APPLICANT_TYPE, a.applicantType), labelOf(INTERVIEW_TYPE, a.interviewType), ...(a.questionTypes || []).map((t) => t.name)].join(' ').toLowerCase()
const open = (a) => router.push({ name: 'agent-detail', params: { id: a.id } })
const items = computed(() => {
  const k = q.value.trim().toLowerCase()
  return all.value.filter((a) => (!track.value || a.track === track.value) && (!k || textOf(a).includes(k)))
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="h-page">에이전트 관리</h1>
        <p class="text-[0.9rem] text-sub">구분 · 유형 · 면접 종류마다 AI 에이전트가 하나씩 있습니다 · {{ all.length }}개</p>
      </div>
    </div>

    <section class="card">
      <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
        <SearchBox v-model="q" placeholder="유형 또는 면접 종류" />
        <FilterTabs v-model="track" :options="TRACK_TABS" label="구분" />
        <span class="ml-auto pr-1 text-[0.88rem] tabular-nums text-faint">{{ items.length }}개</span>
      </div>

      <table v-if="items.length" class="w-full">
        <thead>
          <tr class="border-b border-line">
            <th class="th w-[96px] whitespace-nowrap">구분</th>
            <th class="th w-[180px] whitespace-nowrap">유형</th>
            <th class="th w-[140px] whitespace-nowrap">면접 종류</th>
            <th class="th whitespace-nowrap">질문 유형</th>
            <th class="th w-[150px] whitespace-nowrap">면접 AI 사용 여부</th>
            <th class="th w-[110px] whitespace-nowrap">사용 여부</th>
            <th class="th w-8" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in items" :key="a.id" class="row-line cursor-pointer" :class="a.enabled ? '' : 'opacity-60'" tabindex="0" title="눌러서 설정 보기" @click="open(a)" @keydown.enter="open(a)">
            <td class="td whitespace-nowrap"><TrackBadge :track="a.track" /></td>
            <td class="td whitespace-nowrap font-semibold">{{ labelOf(APPLICANT_TYPE, a.applicantType) }}</td>
            <td class="td whitespace-nowrap">{{ labelOf(INTERVIEW_TYPE, a.interviewType) }}</td>
            <td class="td">
              <NameChips v-if="a.questionTypes?.length" :names="a.questionTypes.map((t) => t.name)" :max="3" />
              <span v-else class="text-[0.86rem] text-faint">질문 유형 없음</span>
            </td>
            <td class="td whitespace-nowrap"><YnBadge :value="a.liveEnabled" /></td>
            <td class="td whitespace-nowrap"><YnBadge :value="a.enabled" /></td>
            <td class="td text-faint"><ChevronRight :size="17" /></td>
          </tr>
        </tbody>
      </table>
      <p v-if="items.length" class="border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">에이전트를 누르면 질문 준비 · 꼬리 질문 추천 · 리포트 작성을 고칠 수 있습니다.</p>
      <template v-else-if="loaded">
        <EmptyState v-if="all.length" title="찾는 에이전트가 없습니다" hint="검색어나 구분을 바꿔 보세요.">
          <template #icon><Bot :size="22" /></template>
        </EmptyState>
        <EmptyState v-else title="에이전트가 없습니다" hint="구분 · 유형 · 면접 종류가 정해지면 여기에 보입니다.">
          <template #icon><Bot :size="22" /></template>
        </EmptyState>
      </template>
    </section>
  </div>
</template>

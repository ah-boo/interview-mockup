<script setup>
// 지원자 관리 = 채용 시즌 목록. 관리자가 로그인하면 처음 보는 화면이다.
// 기존 목업(interview-mockup-2026-w53.html)의 채용 시즌 목록을 같은 모양으로 옮겼다.
// 채용 시즌은 API 명세의 채용(Recruitment)이다. 줄마다 붙는 요약(summary)은 명세에 아직 없는 제안 값이다.
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronRight, Plus, UserCheck } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'
import SearchBox from '@/components/SearchBox.vue'
import FilterTabs from '@/components/FilterTabs.vue'
import NameChips from '@/components/NameChips.vue'
import { recruitmentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { QUESTION_STATE, TRACK, labelOf, toneOf } from '@/lib/labels.js'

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
    all.value = (await recruitmentApi.list()).items
  } catch (e) {
    ui.fail(e)
  } finally {
    loaded.value = true
  }
})

const items = computed(() => {
  const k = q.value.trim().toLowerCase()
  return all.value.filter((s) => (!track.value || s.track === track.value) && (!k || s.title.toLowerCase().includes(k)))
})

const open = (s) => router.push({ name: 'season-detail', params: { id: s.id } })
// 면접에 연결된 에이전트 이름(겹치면 한 번만)
const agentNames = (s) => [...new Set((s.summary?.interviews || []).map((i) => i.agentName).filter(Boolean))]
const missingAgents = (s) => (s.summary?.interviews || []).filter((i) => !i.agentName).length
const questionLabel = (s) => labelOf(QUESTION_STATE, s.summary?.questionState).replace('{n}', s.summary?.questionCount ?? 0).replace('{m}', s.summary?.interviews?.length ?? 0)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="h-page">지원자 관리</h1>
        <p class="text-[0.9rem] text-sub">채용 시즌을 등록하고, 시즌별로 지원자 정보를 가져와 질문을 만듭니다 · {{ all.length }}개</p>
      </div>
      <button class="btn btn-primary" @click="router.push({ name: 'season-new' })"><Plus :size="16" />채용 시즌 등록</button>
    </div>

    <section class="card">
      <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
        <SearchBox v-model="q" placeholder="채용 시즌 이름" />
        <FilterTabs v-model="track" :options="TRACK_TABS" label="구분" />
        <span class="ml-auto pr-1 text-[0.88rem] tabular-nums text-faint">{{ items.length }}개</span>
      </div>

      <table v-if="items.length" class="w-full">
        <thead>
          <tr class="border-b border-line">
            <th class="th whitespace-nowrap">채용 시즌</th>
            <th class="th whitespace-nowrap">구분</th>
            <th class="th whitespace-nowrap">기간</th>
            <th class="th whitespace-nowrap">면접</th>
            <th class="th whitespace-nowrap">지원자</th>
            <th class="th whitespace-nowrap">질문</th>
            <th class="th whitespace-nowrap">등록</th>
            <th class="th w-8" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in items" :key="s.id" class="row-line cursor-pointer" tabindex="0" title="눌러서 열기" @click="open(s)" @keydown.enter="open(s)">
            <td class="td whitespace-nowrap"><span class="font-semibold">{{ s.title }}</span></td>
            <td class="td whitespace-nowrap"><span class="badge" :class="s.track === 'EXPERIENCED' ? 'tone-brand' : 'tone-neutral'">{{ labelOf(TRACK, s.track) }}</span></td>
            <td class="td whitespace-nowrap text-[0.9rem] tabular-nums text-sub">{{ s.startDate }} ~ {{ s.endDate }}</td>
            <td class="td">
              <span v-if="!s.summary?.interviews?.length" class="text-faint">면접 없음</span>
              <span v-else class="flex flex-wrap items-center gap-1">
                <span class="text-[0.86rem] tabular-nums text-sub">면접 {{ s.summary.interviews.length }}개</span>
                <NameChips :names="agentNames(s)" :max="2" />
                <span v-if="missingAgents(s)" class="badge tone-bad">에이전트 필요 {{ missingAgents(s) }}</span>
              </span>
            </td>
            <td class="td whitespace-nowrap tabular-nums">
              <template v-if="s.summary?.candidateCount">{{ s.summary.candidateCount }}명</template>
              <span v-else class="text-faint">없음</span>
            </td>
            <td class="td whitespace-nowrap"><span class="badge" :class="`tone-${toneOf(QUESTION_STATE, s.summary?.questionState)}`">{{ questionLabel(s) }}</span></td>
            <td class="td whitespace-nowrap text-[0.86rem] text-faint"><span class="tabular-nums">{{ String(s.createdAt || '').slice(0, 10) }}</span><template v-if="s.createdBy"> · {{ s.createdBy }}</template></td>
            <td class="td text-faint"><ChevronRight :size="17" /></td>
          </tr>
        </tbody>
      </table>
      <template v-else-if="loaded">
        <EmptyState v-if="all.length" title="찾는 채용 시즌이 없습니다" hint="검색어나 구분을 바꿔 보세요.">
          <template #icon><UserCheck :size="22" /></template>
        </EmptyState>
        <EmptyState v-else title="등록된 채용 시즌이 없습니다" hint="채용 시즌 등록을 눌러 추가해 주세요.">
          <template #icon><UserCheck :size="22" /></template>
        </EmptyState>
      </template>
    </section>
  </div>
</template>

<script setup>
// 에이전트 상세의 머리(세 탭 공통): 뒤로, 이름(유형 · 면접 종류)과 구분, 두 스위치(면접 AI 사용 여부 · 사용 여부), 탭 줄.
// 기존 목업의 머리를 본보기로 썼다. 바꾼 것(2026-11-26): 에이전트는 구분 · 유형 · 면접 종류의 조합이라 이름 · 코드 · 설명 · "정보 고치기"가 없다.
// 사용 여부는 팝업이 아니라 머리의 스위치로 바로 바꾼다. 추천 페르소나와 "쓰는 면접" 줄은 그 화면들을 가져올 때 넣는다.
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, FileText, ListChecks, MessagesSquare, TriangleAlert } from 'lucide-vue-next'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import TrackBadge from '@/components/TrackBadge.vue'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { APPLICANT_TYPE, INTERVIEW_TYPE, labelOf } from '@/lib/labels.js'

const props = defineProps({ agent: { type: Object, default: null }, tab: { type: String, required: true } })
const emit = defineEmits(['changed'])

const ui = useUi()
const router = useRouter()
const busy = ref('')

const TABS = [
  { key: 'prep', label: '질문 준비', icon: ListChecks },
  { key: 'follow-up', label: '꼬리 질문 추천', icon: MessagesSquare },
  { key: 'report', label: '리포트 작성', icon: FileText },
]
const go = (key) => {
  if (key !== props.tab) router.push({ name: 'agent-detail', params: { id: props.agent.id }, query: key === 'prep' ? {} : { tab: key } })
}

// 스위치는 누르는 즉시 저장한다
async function set(field, value) {
  if (busy.value) return
  busy.value = field
  try {
    await agentApi.update(props.agent.id, { [field]: value })
    ui.toast(field === 'liveEnabled' ? `면접 AI 사용을 ${value ? '켰습니다' : '껐습니다'}.` : `사용 여부를 ${value ? 'Y로' : 'N으로'} 바꿨습니다.`, 'ok')
    emit('changed')
  } catch (e) {
    ui.fail(e)
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <div class="space-y-3">
    <button class="btn btn-ghost btn-sm -ml-2" @click="router.push({ name: 'agent' })"><ArrowLeft :size="16" />에이전트 관리</button>
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="h-page">{{ agent ? `${labelOf(APPLICANT_TYPE, agent.applicantType)} · ${labelOf(INTERVIEW_TYPE, agent.interviewType)}` : '…' }}</h1>
          <TrackBadge v-if="agent" :track="agent.track" />
        </div>
        <div v-if="agent" class="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.9rem]">
          <div class="flex items-center gap-2">
            <ToggleSwitch :model-value="agent.liveEnabled" label="면접 AI 사용 여부" :disabled="!!busy" @update:model-value="set('liveEnabled', $event)" />
            <span class="font-semibold">면접 AI 사용 여부</span>
            <span :class="agent.liveEnabled ? 'text-sub' : 'text-warn'">{{ agent.liveEnabled ? '녹음 · 실시간 꼬리 질문 · AI 리포트' : '끔 · 미리 만든 질문과 예상 꼬리 질문으로 면접' }}</span>
          </div>
          <div class="flex items-center gap-2">
            <ToggleSwitch :model-value="agent.enabled" label="사용 여부" :disabled="!!busy" @update:model-value="set('enabled', $event)" />
            <span class="font-semibold">사용 여부</span>
            <span :class="agent.enabled ? 'text-sub' : 'text-warn'">{{ agent.enabled ? '이 에이전트를 씁니다' : '쓰지 않습니다' }}</span>
          </div>
        </div>
        <nav class="mt-2 flex border-b border-line" aria-label="에이전트 하위 메뉴">
          <button v-for="t in TABS" :key="t.key" type="button" class="tab" :class="{ 'tab-on': tab === t.key }" :aria-current="tab === t.key ? 'page' : undefined" :disabled="!agent" @click="go(t.key)">
            <component :is="t.icon" :size="15" />{{ t.label }}
          </button>
        </nav>
      </div>
      <slot name="actions" />
    </div>
    <div v-if="agent && !agent.enabled" class="flex items-start gap-2 rounded-md border border-warn bg-warn-soft p-3 text-[0.86rem] text-warn">
      <TriangleAlert :size="16" class="mt-0.5 shrink-0" />사용 여부가 N인 에이전트입니다. 설정은 그대로 남아 있고, 사용 여부를 다시 켜면 쓸 수 있습니다.
    </div>
  </div>
</template>

<script setup>
// 지원자 팝업: 지원자 한 명의 사전 리포트와 만들어진 면접 질문을 나란히 본다. 관리자의 신입 · 경력 지원자 · 질문 탭이 같이 쓴다.
// 가져온 곳: 기존 목업의 "면접자 팝업" 가운데 질문 탭(면접 고르기, 생성 결과 안내, 질문 목록, 다시 만들기)과 넘기기(이전 / 다음).
// 모양은 면접위원의 경력 사전 리포트 화면과 같게 했다(왼쪽 사전 리포트 카드 + 오른쪽 질문).
// 사전 리포트와 질문의 폭은 4 : 6 이다(2026-11-27 사용자 결정 "4대 6으로 가자". 처음에는 사전 리포트가 380px 고정이었고 "비율이 작아"라는 지적을 받았다). 팝업의 폭도 1120px 에서 1240px 로 넓혔다.
// 바꾼 것: 지원서 · 일정 · 평가 탭이 없다(요청이 사전 리포트와 질문이다. 평가는 4차 미팅에서 뺐다). 질문 하나만 다시 만들기, 페르소나 고르기가 없다.
// 이 부품은 서버를 부르지 않는다. 읽기와 다시 만들기는 부모(탭)가 하고 결과를 detail 로 내려 준다.
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ListChecks, Lock, RefreshCw } from 'lucide-vue-next'
import Modal from '@/components/Modal.vue'
import BriefCard from '@/components/BriefCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PreparedQuestionList from '@/components/PreparedQuestionList.vue'
import { md, mdhm } from '@/lib/format.js'
import { APPLICANT_TYPE, INTERVIEW_TYPE, QUESTION_RESULT, agentLabel, labelOf } from '@/lib/labels.js'

const props = defineProps({
  // { applicant, brief, interviews[{ interviewType, agent, status, reason, target, locked, interviewDate, generatedAt, round, regeneratedBy, check, questions[] }] } | null(읽는 중)
  detail: { type: Object, default: null },
  sub: { type: String, default: '' }, // 이름 아래 한 줄(번호 · 직군 등. 구분마다 달라 부모가 만든다)
  index: { type: Number, default: 0 }, // 목록에서 몇 번째인가(0부터)
  total: { type: Number, default: 0 },
  canPrev: Boolean,
  canNext: Boolean,
  busy: Boolean, // 다시 만들기를 요청하는 중
})
const emit = defineEmits(['close', 'prev', 'next', 'regenerate'])

const type = ref('PERSONALITY')
const confirming = ref(false)
// 지원자가 바뀌면 확인이 필요한 면접 종류부터 보여 준다
watch(() => props.detail?.applicant, (a, old) => {
  if (!a || (old && (old.applicantNo || old.applicantId) === (a.applicantNo || a.applicantId))) return
  type.value = (props.detail.interviews.find((x) => x.check) || props.detail.interviews[0]).interviewType
  confirming.value = false
}, { immediate: true })
watch(type, () => (confirming.value = false))

const set = computed(() => props.detail?.interviews.find((x) => x.interviewType === type.value) || null)
const running = computed(() => set.value?.status === 'RUNNING')
const canRegen = computed(() => !!set.value?.agent?.enabled && !set.value.locked)
const meta = computed(() => {
  const s = set.value
  if (!s || !s.generatedAt) return ''
  return `질문 ${s.questions.length}개 · ${mdhm(s.generatedAt)}에 ${s.round ? `다시 만듦${s.regeneratedBy ? `(${s.regeneratedBy})` : ''}` : '만듦'}`
})
function regenerate() {
  // 지워지는 질문이 있으면 한 번 더 묻는다
  if (set.value.questions.length && !confirming.value) return (confirming.value = true)
  confirming.value = false
  emit('regenerate', type.value)
}
</script>

<template>
  <Modal title="지원자" max-width="1240px" @close="emit('close')">
    <div class="mb-3 flex items-center gap-2">
      <button type="button" class="btn btn-sm" :disabled="!canPrev" @click="emit('prev')"><ArrowLeft :size="15" />이전 지원자</button>
      <span class="text-[0.86rem] tabular-nums text-faint">{{ index + 1 }} / {{ total }}</span>
      <button type="button" class="btn btn-sm" :disabled="!canNext" @click="emit('next')">다음 지원자<ArrowRight :size="15" /></button>
    </div>

    <div v-if="!detail" class="space-y-2"><div v-for="n in 5" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <div v-else class="grid items-start gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
      <BriefCard :name="detail.applicant.name" :badge="labelOf(APPLICANT_TYPE, detail.applicant.applicantType)" :sub="sub" :brief="detail.brief" ready />

      <section class="card min-w-0">
        <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
          <h2 class="h-sec flex items-center gap-2 px-1"><ListChecks :size="17" class="text-brand" />면접 질문</h2>
          <div class="ml-1 flex items-center border-l border-line pl-2" role="tablist" aria-label="면접 종류">
            <button v-for="x in detail.interviews" :key="x.interviewType" type="button" class="tab h-9" :class="{ 'tab-on': type === x.interviewType }" role="tab" :aria-selected="type === x.interviewType" @click="type = x.interviewType">
              {{ labelOf(INTERVIEW_TYPE, x.interviewType) }}<span v-if="x.check" class="text-[0.78rem] font-semibold text-bad">확인 필요</span>
            </button>
          </div>
        </div>

        <!-- 생성 결과 한 줄 -->
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line px-4 py-2.5 text-[0.88rem]">
          <StatusBadge :map="QUESTION_RESULT" :value="set.status" />
          <span v-if="running" class="flex items-center gap-1.5 text-sub"><RefreshCw :size="14" class="animate-spin text-brand" />질문을 만드는 중입니다. 끝나면 저절로 바뀝니다.</span>
          <template v-else>
            <span v-if="set.reason" class="min-w-0" :class="set.status === 'FAILED' ? 'text-bad' : 'text-sub'">{{ set.reason }}</span>
            <span v-if="meta" class="tabular-nums text-faint">{{ meta }}</span>
          </template>
          <span v-if="set.locked" class="ml-auto flex items-center gap-1 text-[0.84rem] font-semibold text-faint"><Lock :size="13" />잠김</span>
          <button v-else-if="canRegen && !confirming && !running" type="button" class="btn btn-sm ml-auto" :class="{ 'btn-primary': set.check }" :disabled="busy || running" @click="regenerate"><RefreshCw :size="14" />{{ set.questions.length ? '질문 다시 만들기' : '질문 만들기' }}</button>
        </div>
        <!-- 지워지는 질문이 있을 때 한 번 더 묻는다 -->
        <div v-if="confirming" class="flex flex-wrap items-center gap-2 border-b border-line bg-warn-soft px-4 py-2.5 text-[0.88rem] text-warn">
          <span class="min-w-0 flex-1 font-medium">{{ labelOf(INTERVIEW_TYPE, type) }} 질문 {{ set.questions.length }}개를 지우고 새로 만듭니다. 되돌릴 수 없습니다.</span>
          <button type="button" class="btn btn-sm" @click="confirming = false">취소</button>
          <button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="regenerate">지우고 다시 만들기</button>
        </div>
        <p v-if="set.locked" class="border-b border-line px-4 py-2 text-[0.82rem] leading-snug text-faint">면접일({{ set.interviewDate ? md(`${set.interviewDate}T00:00:00`) : '오늘' }})부터는 질문을 다시 만들 수 없습니다. 면접에 쓴 질문을 기록으로 그대로 둡니다.</p>
        <p v-else-if="set.agent && set.questions.length" class="border-b border-line px-4 py-2 text-[0.82rem] text-faint">{{ agentLabel(set.agent) }} 에이전트의 질문 유형으로 만든 질문입니다. 마음에 들지 않으면 다시 만들 수 있습니다.</p>

        <EmptyState v-if="!set.agent" title="맞는 에이전트가 없습니다" hint="이 지원자의 유형과 면접 종류에 맞는 에이전트를 찾지 못했습니다.">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <EmptyState v-else-if="set.status === 'SKIPPED'" title="이 에이전트는 사용하지 않습니다" hint="에이전트의 사용 여부가 N이라 질문을 만들지 않습니다.">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <div v-else-if="running" class="space-y-2 p-4"><div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-md bg-sunken" /></div>
        <EmptyState v-else-if="set.status === 'NONE'" title="아직 이 지원자의 질문을 만들지 않았습니다" hint="다음 자동 생성 때 만들어집니다. 지금 만들려면 ‘질문 만들기’를 눌러 주세요.">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <EmptyState v-else-if="!set.questions.length" title="질문을 만들지 못했습니다" :hint="`${set.reason} ${set.locked ? '' : '‘질문 만들기’를 눌러 다시 만들어 주세요.'}`">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <PreparedQuestionList v-else :questions="set.questions" />
      </section>
    </div>

    <template #footer>
      <button type="button" class="btn" @click="emit('close')">닫기</button>
    </template>
  </Modal>
</template>

<script setup>
// 면접 방 왼쪽 위: 사전 리포트에서 가져온 지원자 요약. 한 번에 한 묶음만 보이게 탭 셋으로 나눈다.
//  - 요약: 한 줄 요약과 핵심
//  - 확인할 점: 무엇을 확인할지. 근거 문장과 이어진 질문이 있으면 함께 보이고, 그 질문을 물었으면 체크가 붙는다
//  - 이력: 지원자 정보에서 뽑은 이력과, 요약 · 질문에서 제외한 항목
//
// 가져온 곳: 개발팀 interview-frontend 의 features/room/CandidateBrief.vue(파일 이름을 용어에 맞춰 ApplicantBrief 로 바꿨다).
// 바꾼 것:
//   - 새 목업의 사전 리포트 모양을 읽는다: brief { headline, points[], checks[글], history[{ label, text }], excluded[] }.
//     강점(strengths), 이전 차수에서 넘어온 확인점(previousRoundChecks)은 새 목업의 사전 리포트에 없어 그리지 않는다.
//   - 확인할 점의 근거 문장 · 질문 연결(checkItems)은 API 명세의 선택 항목이다. 값이 오면 그대로 그리도록 남겨 두었고, 지금 견본에는 글만 있다.
//   - full: 질문 창(항상 위 창)의 탭 안에 그릴 때. 접기 단추와 높이 제한이 없다.
import { computed, ref } from 'vue'
import { Check, ChevronDown, ChevronUp, EyeOff, Quote } from 'lucide-vue-next'

const props = defineProps({ brief: { type: Object, required: true }, questions: { type: Array, default: () => [] }, full: Boolean })
const emit = defineEmits(['jump'])

const open = ref(true)
const tab = ref('summary')

// 준비된 질문(가지가 아닌 것)을 순서대로. 확인할 점의 questionOrder 가 이 순서의 번호다(1부터)
const prepared = computed(() => props.questions.filter((q) => !q.hidden && !q.parentQuestionId && q.source !== 'FOLLOW_UP'))
const checks = computed(() =>
  (props.brief.checkItems?.length ? props.brief.checkItems : (props.brief.checks || []).map((text) => ({ text }))).map((c) => {
    const question = c.questionOrder ? prepared.value.find((q) => q.orderNo === c.questionOrder) || prepared.value[c.questionOrder - 1] || null : null
    return { ...c, question, no: question ? c.questionOrder : null, done: !!question?.asked }
  }),
)
const left = computed(() => checks.value.filter((c) => c.question && !c.done).length)
const tabs = computed(() => [
  { key: 'summary', label: '요약' },
  { key: 'checks', label: '확인할 점', count: checks.value.length },
  { key: 'history', label: '이력' },
])
</script>

<template>
  <section class="shrink-0" :class="full ? 'card' : 'border-b border-line'">
    <!-- 왼쪽 칸이 좁아도 줄이 꺾이지 않게 제목 줄과 탭 줄을 나눈다(개발팀 원본은 한 줄) -->
    <header class="flex h-10 items-center justify-between pl-3.5 pr-2">
      <h2 class="whitespace-nowrap text-[0.93rem] font-bold">지원자 요약</h2>
      <button v-if="!full" type="button" class="btn btn-ghost btn-icon btn-sm" :aria-label="open ? '지원자 요약 접기' : '지원자 요약 펼치기'" :title="open ? '접기' : '펼치기'" :aria-expanded="open" @click="open = !open">
        <ChevronUp v-if="open" :size="16" /><ChevronDown v-else :size="16" />
      </button>
    </header>
    <div v-if="open || full" class="mb-2.5 flex border-b border-line px-1.5" role="tablist" aria-label="지원자 요약">
      <button v-for="t in tabs" :key="t.key" type="button" class="tab h-9 whitespace-nowrap px-2 text-[0.86rem]" :class="{ 'tab-on': tab === t.key }" role="tab" :aria-selected="tab === t.key" @click="tab = t.key">
        {{ t.label }}<span v-if="t.count" class="text-[0.76rem] font-semibold text-faint">{{ t.count }}</span>
      </button>
    </div>

    <div v-if="open || full" class="px-3.5 pb-3" :class="full ? '' : 'max-h-[40vh] overflow-y-auto'">
      <!-- 요약 -->
      <div v-if="tab === 'summary'" class="space-y-2.5">
        <p class="text-[0.95rem] font-semibold leading-snug">{{ brief.headline }}</p>
        <ul class="space-y-1 text-[0.86rem] leading-snug">
          <li v-for="(x, i) in brief.points" :key="i" class="flex gap-2"><span class="mt-[0.5em] h-1 w-1 shrink-0 rounded-full bg-brand" />{{ x }}</li>
        </ul>
        <button v-if="checks.length" type="button" class="text-[0.82rem] font-semibold text-warn hover:underline" @click="tab = 'checks'">
          확인할 점 {{ checks.length }}개<template v-if="left"> · 아직 {{ left }}개 남음</template>
        </button>
      </div>

      <!-- 확인할 점 -->
      <div v-else-if="tab === 'checks'" class="space-y-2">
        <article v-for="(c, i) in checks" :key="i" class="rounded-md border px-2.5 py-2" :class="c.done ? 'border-line' : 'border-warn/40'">
          <p class="flex items-start gap-2 text-[0.9rem] font-semibold leading-snug" :class="c.done ? 'text-sub' : ''">
            <span class="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border text-[0.74rem] font-bold" :class="c.done ? 'border-ok bg-ok text-white' : 'border-warn/60 text-warn'">
              <Check v-if="c.done" :size="12" :stroke-width="3" /><template v-else>?</template>
            </span>
            {{ c.text }}
          </p>
          <p v-if="c.evidence" class="mt-1.5 flex gap-1.5 pl-[26px] text-[0.82rem] leading-snug text-sub">
            <Quote :size="12" class="mt-0.5 shrink-0 text-faint" /><span><span class="font-semibold text-faint">{{ c.evidenceFrom || '지원자 정보' }}</span> · {{ c.evidence }}</span>
          </p>
          <button v-if="c.question" type="button" class="mt-1.5 flex w-full items-start gap-1.5 rounded px-1 py-0.5 pl-[26px] text-left text-[0.82rem] leading-snug text-brand hover:bg-sunken" title="가운데의 그 질문으로 가기" @click="emit('jump', c.question.id)">
            <span class="shrink-0 font-bold">질문 {{ c.no }}</span><span class="min-w-0 truncate">{{ c.question.text }}</span><span v-if="c.done" class="shrink-0 font-semibold text-ok">물었음</span>
          </button>
          <p v-else-if="!c.evidence" class="mt-1 pl-[26px] text-[0.78rem] text-faint">이어진 질문이 없습니다. 직접 물어 확인해 주세요.</p>
        </article>
        <p v-if="!checks.length" class="py-3 text-center text-[0.86rem] text-sub">확인할 점이 없습니다.</p>
      </div>

      <!-- 이력 -->
      <div v-else class="space-y-2.5">
        <ul v-if="brief.history?.length" class="space-y-1.5">
          <li v-for="(h, i) in brief.history" :key="i" class="text-[0.86rem] leading-snug">
            <span class="block text-[0.78rem] font-semibold text-faint">{{ h.label }}</span>{{ h.text }}
          </li>
        </ul>
        <p v-else class="text-[0.86rem] text-sub">이력 정보가 없습니다.</p>
        <p v-if="brief.excluded?.length" class="flex items-start gap-1.5 border-t border-line pt-2 text-[0.78rem] leading-snug text-faint">
          <EyeOff :size="13" class="mt-0.5 shrink-0" />요약과 질문에서 제외한 항목: {{ brief.excluded.join(', ') }}
        </p>
      </div>
    </div>
  </section>
</template>

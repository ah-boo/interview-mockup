<script setup>
// 면접위원 > 경력 > 사전 리포트(면접 전): 지원자의 사전 리포트를 읽고, 내 페르소나를 고르고, 준비된 질문과 예상 꼬리 질문을 본다.
// 가져온 곳: 기존 목업(interview-mockup-2026-w53.html)의 면접 준비 = 사전 리포트 화면(면접 페르소나, 사전 리포트, 준비된 질문). 개발팀 원본 features/interview/PrepPage.vue 의 구성.
// 바꾼 것:
//   - 페르소나는 면접 하나에 하나가 아니라 **면접위원마다 따로** 고른다(4차 미팅: 한 면접에 여러 페르소나, 면접위원 개인 화면에 각자의 페르소나).
//     그래서 내가 골라도 다른 면접위원의 질문은 바뀌지 않고, "다른 면접관에게 질문이 바뀌었다는 안내"도 없다. 추천 페르소나는 없다(에이전트에 추천이 없다).
//   - 질문 다시 만들기 · 리포트 다시 만들기 · "기본 질문으로 되돌리기"를 넣지 않았다. 페르소나를 풀면 기본 질문으로 돌아간다.
//   - 지원서 팝업(이름을 누르면 지원서)이 없다. 사전 리포트의 "이력"에 지원자 정보를 줄여 보여 준다.
// API는 명세에 없는 제안이다(api/index.js 의 myApi.experiencedInterview · setMyPersona).
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { CornerDownRight, Drama, FileText, Info, ListChecks, Lock, Mic } from 'lucide-vue-next'
import InterviewHead from './InterviewHead.vue'
import BriefCard from './BriefCard.vue'
import CardHead from '@/components/CardHead.vue'
import EmptyState from '@/components/EmptyState.vue'
import { myApi, personaApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { APPLICANT_TYPE, agentLabel, labelOf } from '@/lib/labels.js'

const props = defineProps({ id: { type: String, required: true } })
const router = useRouter()
const ui = useUi()
const it = ref(null)
const personas = ref([]) // 사용 중인 페르소나
const busy = ref(false)

async function init() {
  it.value = null
  try {
    const [detail, list] = await Promise.all([myApi.experiencedInterview(props.id), personaApi.list()])
    it.value = detail
    personas.value = list.items.filter((p) => p.enabled)
  } catch (e) {
    // 내가 면접위원인 면접이 아니면 목록으로 돌아간다
    ui.fail(e)
    router.replace({ name: 'iv-experienced' })
  }
}
onMounted(init)
watch(() => props.id, init)

const mine = computed(() => personas.value.find((p) => p.id === it.value?.myPersonaId) || null)
// 고를 수 있는 것: 맨 앞에 "기본 질문"(페르소나 없이), 이어서 사용 중인 페르소나
const options = computed(() => [{ id: null, name: '기본 질문', tone: 'neutral', description: '페르소나 없이, 에이전트가 만든 질문 그대로 봅니다.', note: '' }, ...personas.value.map((p) => ({ ...p, note: `질문 ${p.questionType} · 꼬리 질문 ${p.followUpType}` }))])
async function choose(o) {
  if (busy.value || it.value.personaLocked || o.id === it.value.myPersonaId) return
  busy.value = true
  try {
    it.value = await myApi.setMyPersona(props.id, o.id)
    ui.toast(o.id ? `내 페르소나를 ‘${o.name}’(으)로 골랐습니다. 준비된 질문 ${it.value.questions.length}개의 표현이 내 화면에서 바뀝니다.` : '페르소나를 풀고 기본 질문으로 돌아갔습니다.', 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="space-y-4">
    <div v-if="!it" class="space-y-2"><div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <template v-else>
      <InterviewHead :it="it" step="prep">
        <template #actions>
          <button v-if="it.status === 'DONE'" class="btn btn-primary" @click="router.push({ name: 'review', params: { id: it.interviewId } })"><FileText :size="16" />면접 후 보기</button>
          <button v-else class="btn btn-primary" @click="router.push({ name: 'room', params: { id: it.interviewId } })"><Mic :size="16" />면접 방 입장</button>
        </template>
      </InterviewHead>

      <div class="grid items-start gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <BriefCard :name="it.applicant.name" :badge="labelOf(APPLICANT_TYPE, it.applicant.applicantType)" :sub="`${it.applicant.applicantId} · ${it.applicant.applyDeptName}`" :brief="it.brief" ready />

        <div class="min-w-0 space-y-4">
          <!-- 내 페르소나 -->
          <section class="card">
            <CardHead :icon="Drama" title="내 페르소나"><span class="text-[0.82rem] text-faint">면접위원마다 따로 고릅니다</span></CardHead>
            <div class="space-y-3 p-4">
              <p class="text-[0.86rem] leading-relaxed text-sub">고르면 준비된 질문의 표현이 내 화면에서만 바뀝니다. 같은 면접의 다른 면접위원은 각자 고릅니다.</p>
              <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="내 페르소나">
                <button v-for="o in options" :key="o.id ?? 'none'" type="button" role="radio" :aria-checked="o.id === it.myPersonaId" :disabled="busy || it.personaLocked" class="rounded-md border p-3 text-left transition-colors disabled:cursor-not-allowed" :class="[o.id === it.myPersonaId ? 'border-brand bg-brand-soft' : 'border-line hover:bg-sunken', it.personaLocked && o.id !== it.myPersonaId ? 'opacity-60' : '']" @click="choose(o)">
                  <span class="flex items-center justify-between gap-2"><span class="badge" :class="`tone-${o.tone}`">{{ o.name }}</span><span v-if="o.id === it.myPersonaId" class="text-[0.78rem] font-semibold text-brand">선택됨</span></span>
                  <span class="mt-1.5 block text-[0.84rem] leading-snug text-sub">{{ o.description }}</span>
                  <span v-if="o.note" class="mt-1 block text-[0.8rem] leading-snug text-faint">{{ o.note }}</span>
                </button>
              </div>
              <p v-if="it.personaLocked" class="flex items-center gap-1.5 text-[0.82rem] text-faint"><Lock :size="13" />면접이 시작된 뒤에는 페르소나를 바꿀 수 없습니다.</p>
              <p v-else class="text-[0.78rem] leading-snug text-faint">페르소나는 질문의 표현만 바꿉니다. 금지 질문 검사와 리포트 항목은 모든 페르소나에서 같습니다. 면접을 시작하면 바꿀 수 없습니다.</p>
            </div>
          </section>

          <!-- 준비된 질문 -->
          <section class="card">
            <CardHead :icon="ListChecks" title="준비된 질문"><span class="text-[0.86rem] tabular-nums text-faint">{{ it.questions.length }}개</span></CardHead>
            <p v-if="it.agent" class="border-b border-line px-4 py-2 text-[0.82rem] text-faint">{{ agentLabel(it.agent) }} 에이전트의 질문 유형으로 미리 만든 질문입니다<template v-if="mine"> · ‘{{ mine.name }}’ 페르소나의 표현</template></p>
            <EmptyState v-if="!it.agent" title="맞는 에이전트가 없습니다" hint="이 지원자의 유형과 면접 종류에 맞는 에이전트를 찾지 못했습니다.">
              <template #icon><ListChecks :size="22" /></template>
            </EmptyState>
            <EmptyState v-else-if="!it.agent.enabled" title="이 에이전트는 사용하지 않습니다" hint="에이전트의 사용 여부가 N이라 질문을 만들지 않았습니다.">
              <template #icon><ListChecks :size="22" /></template>
            </EmptyState>
            <EmptyState v-else-if="!it.questions.length" title="미리 만든 질문이 없습니다" hint="에이전트에 사용 중인 질문 유형이 없어 질문을 만들지 못했습니다.">
              <template #icon><ListChecks :size="22" /></template>
            </EmptyState>
            <ol v-else>
              <li v-for="q in it.questions" :key="q.id" class="row-line flex items-start gap-3 px-4 py-3">
                <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.86rem] font-bold tabular-nums text-sub">{{ q.order }}</span>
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
              </li>
            </ol>
            <p v-if="it.questions.length" class="flex gap-2 border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">
              <Info :size="14" class="mt-0.5 shrink-0" />
              <span v-if="it.agent?.liveEnabled">가지는 질문을 만들 때 미리 붙인 예상 꼬리 질문입니다. 면접 중에는 답변을 듣고 실시간 꼬리 질문을 따로 추천합니다(면접 방).</span>
              <span v-else>가지는 질문을 만들 때 미리 붙인 예상 꼬리 질문입니다. 이 면접의 에이전트는 면접 AI 사용 여부가 N이라, 녹음과 실시간 꼬리 질문 추천 없이 이 질문들로 면접합니다. 면접 뒤 AI 리포트도 만들지 않습니다.</span>
            </p>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

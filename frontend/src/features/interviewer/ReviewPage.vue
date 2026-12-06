<script setup>
// 면접위원 > 경력 > 면접 후: 끝난 면접을 돌아보고 평가를 적는다.
// 가져온 곳: 기존 목업(interview-mockup-2026-w53.html)의 면접 후 화면. 개발팀 원본 features/review/ReviewPage.vue 의 구성.
// 2026-12-03 사용자 결정으로 다시 짰다("경력 면접 후 화면을 수정할꺼야"):
//   - 메일 칸(발송 상태 · 실패 사유 · 시각)을 뺐다("메일 관련 화면은 삭제하자"). 서버도 이 화면에 myMail 을 주지 않는다.
//   - 화면을 반으로 나눈다. 왼쪽은 탭 둘: "면접 분석 리포트"(AI 리포트. 본문은 관리자의 면접 평가 상세와 같은 AiReportView)와
//     "대화 기록"(받아 적은 말을 사전 질문마다 묶음. 말한 사람은 면접위원 · 지원자 둘로만. 이름은 모른다 — "우리 화자 분리 안된다").
//   - 오른쪽은 평가 입력. 4차 미팅의 "평가 기능 제외"를 다음 회의에서 바꿨다("평가를 입력하고 싶다", "글로벌채용평가 항목이랑 동일하게").
//     항목은 그 면접 에이전트의 리포트 항목이다("리포트 항목에 평가항목을 넣으면 될꺼야"). 항목마다 결과를 글로 적고 저장한다.
//   - 제목 줄 오른쪽 "글로벌인재포털 바로가기": 새 창으로 연다. 주소는 나중에 받는다(lib/links.js 의 GLOBAL_TALENT_PORTAL_URL. 비어 있으면 빈 창).
//   - 면접 방에서 적은 내 메모는 평가 칸 아래에 접어 둔다(평가를 적을 때 참고. 보기만).
// 왼쪽 탭은 주소에 남기지 않는다(?tab= 을 바꾸면 저장하지 않은 평가가 있을 때 묻는 창이 뜬다). 리포트를 만드는 중이면 3초마다 다시 읽는다(적던 평가는 그대로).
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Check, Clock, ExternalLink, FileText, MessagesSquare, PenLine } from 'lucide-vue-next'
import InterviewHead from './InterviewHead.vue'
import AiReportView from '@/components/AiReportView.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import UnsavedDialog from '@/components/UnsavedDialog.vue'
import { myApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { usePolling } from '@/lib/poll.js'
import { useUnsavedGuard } from '@/lib/unsaved.js'
import { GLOBAL_TALENT_PORTAL_URL } from '@/lib/links.js'
import { hm, mdhm } from '@/lib/format.js'
import { REPORT_JOB, SPEAKER, agentLabel, kindName, labelOf } from '@/lib/labels.js'

const props = defineProps({ id: { type: String, required: true } })
const router = useRouter()
const ui = useUi()
const it = ref(null)
const tab = ref('report') // 'report' 면접 분석 리포트 | 'talk' 대화 기록
const MAX = 1000

// 내 평가: 리포트 항목 id → 결과 글(2026-12-04 이름에서 id 로 바꿈. 항목 이름을 고쳐도 평가가 남는다). saved 는 서버에 저장된 값(고쳤는지 견준다)
const results = ref({})
const saved = ref({})
const busy = ref(false)
const fill = () => {
  const m = Object.fromEntries((it.value?.myEvaluation?.items || []).map((x) => [x.itemId, x.result || '']))
  saved.value = m
  results.value = { ...m }
}
const items = computed(() => it.value?.myEvaluation?.items || [])
const dirty = computed(() => items.value.some((x) => (results.value[x.itemId] || '').trim() !== (saved.value[x.itemId] || '').trim()))
const filled = computed(() => items.value.filter((x) => (saved.value[x.itemId] || '').trim()).length)
const tooLong = computed(() => items.value.some((x) => (results.value[x.itemId] || '').trim().length > MAX))
// 관리자가 리포트 항목에서 지운 항목의 지난 평가(처음 적은 때의 이름. 고칠 수 없다)
const past = computed(() => it.value?.myEvaluation?.past || [])
const guard = useUnsavedGuard(dirty, { reset: () => (results.value = { ...saved.value }) })

const load = async () => (it.value = await myApi.experiencedInterview(props.id))
async function init() {
  it.value = null
  try {
    await load()
    fill()
  } catch (e) {
    ui.fail(e)
    router.replace({ name: 'iv-experienced' })
  }
}
onMounted(init)
watch(() => props.id, init)

const done = computed(() => it.value?.status === 'DONE')
const settled = (j) => !j || j.status === 'SUCCEEDED' || j.status === 'FAILED' || j.status === 'SKIPPED'
usePolling(load, { interval: 3000, when: () => done.value && !settled(it.value.report) })

async function save() {
  if (!dirty.value || busy.value || tooLong.value) return
  busy.value = true
  try {
    it.value = await myApi.saveExperiencedEvaluation(props.id, items.value.map((x) => ({ itemId: x.itemId, result: (results.value[x.itemId] || '').trim() })))
    fill()
    ui.toast('평가를 저장했습니다.', 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    busy.value = false
  }
}
// 글로벌인재포털 바로가기: 새 창. 주소를 받기 전에는 빈 창이 열린다
const openGlobal = () => window.open(GLOBAL_TALENT_PORTAL_URL || 'about:blank', '_blank')

const tr = computed(() => it.value?.transcript)
</script>

<template>
  <div class="space-y-4">
    <div v-if="!it" class="space-y-2"><div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <template v-else>
      <InterviewHead :it="it" step="review" />

      <section v-if="!done" class="card">
        <EmptyState title="아직 끝나지 않은 면접입니다" hint="면접이 끝나면 AI 리포트와 대화 기록이 여기에 나오고, 평가를 적을 수 있습니다.">
          <template #icon><Clock :size="22" /></template>
          <button type="button" class="btn" @click="router.push({ name: 'prep', params: { id: it.interviewId } })">사전 리포트 보기</button>
        </EmptyState>
      </section>

      <!-- 반으로 나눈 두 칸. 단계 탭의 밑줄이 위쪽 선이 된다 -->
      <div v-else class="!mt-0 grid border-b border-line lg:grid-cols-2">
        <!-- 왼쪽: 면접 분석 리포트 | 대화 기록 -->
        <section class="min-w-0 border-b border-line lg:border-b-0 lg:border-r">
          <nav class="flex items-center border-b border-line px-2" aria-label="면접 후 왼쪽 탭">
            <button type="button" class="tab" :class="{ 'tab-on': tab === 'report' }" :aria-current="tab === 'report' ? 'page' : undefined" @click="tab = 'report'"><FileText :size="15" />면접 분석 리포트</button>
            <button type="button" class="tab" :class="{ 'tab-on': tab === 'talk' }" :aria-current="tab === 'talk' ? 'page' : undefined" @click="tab = 'talk'"><MessagesSquare :size="15" />대화 기록</button>
            <span v-if="tab === 'report'" class="ml-auto pr-2"><StatusBadge :map="REPORT_JOB" :value="it.report.status" /></span>
          </nav>

          <div v-if="tab === 'report'" class="p-4"><AiReportView :report="it.report" :agent-name="agentLabel(it.agent)" /></div>

          <div v-else>
            <template v-if="tr && tr.lineCount">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-2.5 text-[0.86rem] text-sub">
                <span>사전 질문 <b class="text-ink">{{ tr.questionCount }}개</b> 가운데 <b class="text-ink">{{ tr.askedCount }}개</b>를 물음 · 꼬리 질문 <b class="text-ink">{{ tr.followUpCount }}개</b></span>
                <span class="ml-auto tabular-nums text-faint">{{ hm(tr.startedAt) }} ~ {{ hm(tr.endedAt) }} · 받아 적은 말 {{ tr.lineCount }}줄</span>
              </div>
              <p class="border-b border-line px-4 py-2 text-[0.8rem] leading-snug text-faint">말한 사람은 받아 적은 글을 AI가 면접위원과 지원자로 나눈 것입니다. 어느 면접위원이 말했는지는 나누지 않습니다.</p>

              <div v-if="tr.intro.length" class="border-b border-line px-4 py-3">
                <p class="text-[0.82rem] text-faint">사전 질문과 맞지 않는 대화</p>
                <div class="mt-1.5 border-l-2 border-line pl-3">
                  <div v-for="(l, i) in tr.intro" :key="i" class="grid grid-cols-[72px_44px_minmax(0,1fr)] gap-2 py-1.5 text-[0.9rem] leading-relaxed">
                    <span class="font-semibold" :class="l.speaker === 'CANDIDATE' ? 'text-brand' : 'text-sub'">{{ labelOf(SPEAKER, l.speaker, labelOf(SPEAKER, 'UNKNOWN')) }}</span><span class="tabular-nums text-faint">{{ hm(l.at) }}</span><span>{{ l.text }}</span>
                  </div>
                </div>
              </div>

              <div v-for="b in tr.blocks" :key="b.order" class="border-b border-line px-4 py-3">
                <div class="flex flex-wrap items-center gap-2 text-[0.82rem]">
                  <span class="inline-flex items-center gap-1 rounded border border-line px-1.5 py-0.5 font-semibold text-ok"><Check :size="13" />사전 질문 {{ b.order }}</span>
                  <span class="text-faint">{{ b.typeName }}<template v-if="b.typeName"> · </template>{{ hm(b.askedAt) }}에 물음</span>
                </div>
                <p class="mt-1.5 font-semibold leading-snug">{{ b.text }}</p>
                <div class="mt-1.5 border-l-2 border-line pl-3">
                  <div v-for="(l, i) in b.lines" :key="i" class="grid grid-cols-[72px_44px_minmax(0,1fr)] gap-2 py-1.5 text-[0.9rem] leading-relaxed">
                    <span class="font-semibold" :class="l.speaker === 'CANDIDATE' ? 'text-brand' : 'text-sub'">{{ labelOf(SPEAKER, l.speaker, labelOf(SPEAKER, 'UNKNOWN')) }}</span><span class="tabular-nums text-faint">{{ hm(l.at) }}</span><span>{{ l.text }}</span>
                  </div>
                </div>
                <div v-for="(f, j) in b.followUps" :key="j" class="mt-2">
                  <p class="text-[0.82rem] text-faint">꼬리 질문 · {{ hm(f.at) }}</p>
                  <p class="text-[0.92rem] font-semibold leading-snug">{{ f.text }}</p>
                  <div class="mt-1 border-l-2 border-line pl-3">
                    <div v-for="(l, i) in f.lines.slice(1)" :key="i" class="grid grid-cols-[72px_44px_minmax(0,1fr)] gap-2 py-1.5 text-[0.9rem] leading-relaxed">
                      <span class="font-semibold" :class="l.speaker === 'CANDIDATE' ? 'text-brand' : 'text-sub'">{{ labelOf(SPEAKER, l.speaker, labelOf(SPEAKER, 'UNKNOWN')) }}</span><span class="tabular-nums text-faint">{{ hm(l.at) }}</span><span>{{ l.text }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div v-for="q in tr.unasked" :key="`u${q.order}`" class="border-b border-line px-4 py-3 last:border-b-0">
                <div class="flex flex-wrap items-center gap-2 text-[0.82rem]">
                  <span class="rounded border border-line px-1.5 py-0.5 font-semibold text-faint">사전 질문 {{ q.order }}</span>
                  <span class="text-faint">{{ q.typeName }}<template v-if="q.typeName"> · </template>묻지 않음</span>
                </div>
                <p class="mt-1.5 leading-snug text-sub">{{ q.text }}</p>
              </div>
            </template>
            <EmptyState v-else title="받아 적은 대화가 없습니다" hint="면접 방에서 받아 적은 말이 없거나 아직 정리하는 중입니다.">
              <template #icon><MessagesSquare :size="22" /></template>
            </EmptyState>
          </div>
        </section>

        <!-- 오른쪽: 평가 입력(리포트 항목 = 글로벌인재포털 평가 항목) -->
        <section class="flex min-w-0 flex-col">
          <div class="flex min-h-[49px] items-center gap-2 border-b border-line px-4">
            <PenLine :size="17" class="text-brand" />
            <h2 class="text-[1rem] font-bold">평가 입력</h2>
            <span class="rounded border border-line px-1.5 py-0.5 text-[0.8rem] font-semibold text-sub">{{ kindName(it.interviewType, it.interviewTypeName) }}</span>
            <button type="button" class="btn btn-sm ml-auto" title="새 창에서 글로벌인재포털을 엽니다" @click="openGlobal">글로벌인재포털 바로가기<ExternalLink :size="15" /></button>
          </div>

          <div v-if="items.length" class="flex-1 space-y-5 p-4">
            <p class="text-[0.84rem] leading-snug text-faint">리포트 항목마다 평가 결과를 글로 적습니다. 리포트 항목은 글로벌인재포털의 평가 항목과 같습니다.</p>
            <section v-for="(x, i) in items" :key="x.itemId" :class="i ? 'border-t border-line pt-4' : ''">
              <label :for="`ev-${i}`" class="block text-[0.95rem] font-bold">{{ x.name }}</label>
              <p v-if="x.description" class="mt-0.5 text-[0.84rem] leading-snug text-faint">{{ x.description }}</p>
              <textarea :id="`ev-${i}`" v-model="results[x.itemId]" class="input mt-2 block min-h-[96px] w-full resize-y leading-[1.6]" rows="4" placeholder="이 항목의 평가 결과를 적어 주세요" />
              <p class="mt-1 text-right text-[0.78rem] tabular-nums" :class="(results[x.itemId] || '').trim().length > MAX ? 'text-bad' : 'text-faint'">{{ (results[x.itemId] || '').trim().length.toLocaleString() }} / {{ MAX.toLocaleString() }}자</p>
            </section>
            <!-- 지운 리포트 항목의 지난 평가(2026-12-04 DB 대조 점검): 처음 적은 때의 이름으로 보이고 고칠 수 없다 -->
            <section v-if="past.length" class="border-t border-line pt-4">
              <p class="text-[0.95rem] font-bold text-sub">지운 리포트 항목</p>
              <p class="mt-0.5 text-[0.84rem] leading-snug text-faint">관리자가 리포트 항목에서 지운 항목입니다. 적어 둔 평가는 처음 적은 때의 이름으로 남고, 고칠 수 없습니다.</p>
              <div v-for="(p, i) in past" :key="i" class="mt-2 rounded-md bg-sunken p-3 text-[0.88rem]">
                <p class="font-semibold">{{ p.name }}</p>
                <p class="mt-1 whitespace-pre-wrap leading-relaxed text-sub">{{ p.result }}</p>
              </div>
            </section>
            <details v-if="it.myMemo" class="rounded-md border border-line px-3 py-2 text-[0.88rem]">
              <summary class="cursor-pointer font-semibold text-sub">면접 방에서 적은 내 메모</summary>
              <p class="mt-2 whitespace-pre-wrap leading-relaxed">{{ it.myMemo }}</p>
            </details>
          </div>
          <EmptyState v-else class="flex-1" title="평가할 리포트 항목이 없습니다" hint="관리자가 에이전트 > 리포트 작성에서 리포트 항목(글로벌인재포털의 평가 항목)을 정하면 여기에 나옵니다.">
            <template #icon><PenLine :size="22" /></template>
          </EmptyState>

          <div v-if="items.length" class="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
            <span class="text-[0.84rem]" :class="dirty ? 'font-semibold text-warn' : 'text-faint'">
              <template v-if="dirty">저장하지 않은 내용이 있습니다</template>
              <template v-else-if="it.myEvaluation.savedAt">{{ mdhm(it.myEvaluation.savedAt) }}에 저장함 · {{ items.length }}개 항목 가운데 {{ filled }}개 적음</template>
              <template v-else>아직 저장하지 않았습니다</template>
            </span>
            <button type="button" class="btn btn-primary ml-auto" :disabled="!dirty || busy || tooLong" @click="save">{{ busy ? '저장하는 중…' : '저장' }}</button>
          </div>
        </section>
      </div>
    </template>
    <UnsavedDialog :guard="guard" message="저장하지 않은 평가가 있습니다. 버리면 적던 내용이 사라집니다." />
  </div>
</template>

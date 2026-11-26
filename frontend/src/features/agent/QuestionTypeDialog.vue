<script setup>
// 질문 유형 추가 · 수정 팝업. 기존 목업의 팝업을 같은 모양으로 옮겼다(면접자 → 지원자).
// editId 가 없으면 추가(우선순위 맨 아래), 있으면 수정 · 지우기.
// 대상 조건(2026-11-26 사용자 결정. 사용자가 올린 다른 목업의 아이디어만 가져옴. 모양은 이 팝업 그대로):
//   관리자는 대상 조건을 말로 적고, "AI 해석"을 누르면 AI가 볼 지원자 정보 · 항목 · 조건 · 판단 방식을 정해 보여 준다.
//   전에 관리자가 직접 고르던 "지원자 정보 · 항목 · 조건" 입력은 "고치기"를 눌렀을 때만 열린다.
// 단계(2026-11-26 사용자 지적 "팝업이 너무 길다"): 입력을 3단계로 나눠 한 번에 한 단계만 보여 준다.
//   무엇을 물을까 → 누구에게 물을까 → 마무리. 단계 줄을 눌러 바로 옮겨 가고, 어느 단계에서든 저장할 수 있다.
//   오른쪽 "질문을 만드는 조건" 카드는 단계를 넘겨도 그대로 보인다.
import { computed, ref } from 'vue'
import { Check, ChevronLeft, ChevronRight, CircleCheckBig, CircleOff, Info, ListChecks, Pencil, Plus, Sparkles, Trash2, TriangleAlert, X } from 'lucide-vue-next'
import Modal from '@/components/Modal.vue'
import CardHead from '@/components/CardHead.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import { fieldName, sourceFields, sourceName, sourcesFor } from './applicant-sources.js'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { JUDGE_MODE, agentLabel } from '@/lib/labels.js'

const props = defineProps({
  agent: { type: Object, required: true },
  items: { type: Array, required: true }, // 지금 질문 유형 목록(우선순위 순)
  editId: { type: Number, default: null },
})
const emit = defineEmits(['close', 'saved'])

const ui = useUi()
// 지원자 정보는 에이전트의 구분에 따라 다르다(신입 · 경력의 DB 구조가 다르다)
const SOURCES = sourcesFor(props.agent.track)
// 예시 글도 구분에 맞춘다
const EX = {
  NEW_GRAD: {
    name: '예: 고학점', description: '예: 학력사항의 환산학점을 기준으로 학점이 높은 사람', criteria: '예: 취업 외 진로 고민 및 취업 선택 배경 확인',
    rule: '예: 학점이 4.3 이상인 지원자',
    condition: '예: 환산학점 >= 4.3', examples: '예: 학업 성과가 좋은데 왜 석사나 박사 학위를 따는 것을 고려하지 않고 취업을 선택했나요?',
    fallback: '예: 성적이 좋은데 석사 학위나 박사 학위를 취득하는 것은 고려해 본 적이 있나요?', ban: '예: 출신 학교의 서열이나 평판을 비교하는 질문은 하지 않는다',
  },
  EXPERIENCED: {
    name: '예: 잦은 이직', description: '예: 근무경력에 재직 기간이 짧은 회사가 여러 곳인 사람', criteria: '예: 이직을 결정한 기준과 다음 회사에서 기대한 것 확인',
    rule: '예: 재직 기간이 2년이 안 되는 회사가 두 곳 이상인 지원자',
    condition: '예: 입사일부터 퇴사일까지 24개월 미만인 경력이 2건 이상', examples: '예: 가장 최근에 회사를 옮길 때 무엇을 기준으로 결정했나요?',
    fallback: '예: 지금까지의 경력에서 회사를 옮긴 이유를 순서대로 말씀해 주세요.', ban: '예: 전 직장의 영업 비밀에 해당하는 내용은 묻지 않는다',
  },
}[props.agent.track]
const busy = ref(false)
const confirmDelete = ref(false)

// 단계. hint 는 그 단계의 카드 맨 위에 나오는 한 줄
const STEPS = [
  { n: 1, label: '무엇을 물을까', hint: '이 질문 유형으로 무엇을 확인하려는지 적습니다.' },
  { n: 2, label: '누구에게 물을까', hint: '이 질문을 어떤 지원자에게 할지 정합니다. 대상 조건을 적으면 AI가 해석한 기준을 보여 줍니다.' },
  { n: 3, label: '마무리', hint: '꼭 채우지 않아도 되는 설정입니다. 비워 두고 저장해도 됩니다.' },
]
const step = ref(1)

const clone = (x) => JSON.parse(JSON.stringify(x))
const emptyCondition = () => ({ source: '', fields: [], condition: '' })
const original = props.editId ? props.items.find((x) => x.id === props.editId) : null
const order = original ? props.items.indexOf(original) + 1 : props.items.length + 1
const form = ref(
  original
    ? clone({
        name: original.name, description: original.description, criteria: original.criteria,
        rule: original.rule || '',
        interpretation: original.interpretation || { text: '', mode: 'CALC', edited: false },
        conditionMode: original.conditionMode || 'AND',
        conditions: original.conditions || [],
        examples: original.examples || '', fallback: original.fallback || '', ban: original.ban || '', enabled: original.enabled !== false,
      })
    : { name: '', description: '', criteria: '', rule: '', interpretation: { text: '', mode: 'CALC', edited: false }, conditionMode: 'AND', conditions: [], examples: '', fallback: '', ban: '', enabled: true },
)

const MODES = [
  { value: 'AND', label: '모두 만족' },
  { value: 'OR', label: '하나라도 만족' },
]
const conditionOk = (c) => !!c.source && c.fields.length > 0 && !!c.condition.trim()
const conditionLine = (c) => `${sourceName(c.source)} › ${c.fields.map((x) => fieldName(c.source, x)).join(', ')}`

// ---- AI가 해석한 기준 ----
// interpretedRule: 지금의 해석을 만들었을 때의 대상 조건. 대상 조건을 고치면 해석이 낡은 것이 된다
const interpretedRule = ref(original?.interpretation?.text ? (original.rule || '').trim() : null)
const interpreting = ref(false)
const notFound = ref(false) // AI가 맞는 지원자 정보를 찾지 못함
const draft = ref(null) // "고치기"로 고치는 동안의 사본 { text, mode, conditionMode, conditions }

const hasInterp = computed(() => !!form.value.interpretation.text.trim() && form.value.conditions.length > 0 && form.value.conditions.every(conditionOk))
const stale = computed(() => hasInterp.value && form.value.rule.trim() !== interpretedRule.value)
const draftOk = computed(() => !!draft.value && !!draft.value.text.trim() && draft.value.conditions.length > 0 && draft.value.conditions.every(conditionOk))
// 단계마다 꼭 채울 것을 다 채웠는가(3단계는 모두 선택이다)
const step1Ok = computed(() => ['name', 'description', 'criteria'].every((k) => form.value[k].trim()))
const step2Ok = computed(() => !!form.value.rule.trim() && hasInterp.value && !stale.value && !draft.value)
const stepOk = (n) => (n === 1 ? step1Ok.value : n === 2 ? step2Ok.value : true)
const ok = computed(() => step1Ok.value && step2Ok.value)
// 저장 단추가 꺼져 있는 까닭 한 줄과, 그것을 채우는 단계
const blocked = computed(() => {
  if (draft.value) return { text: '해석한 기준을 고치는 중입니다. 고치기를 끝내면 저장할 수 있습니다.', step: 2 }
  if (!step1Ok.value) return { text: '질문 유형 이름, 설명, 질문 생성 기준을 적어 주세요.', step: 1 }
  if (!form.value.rule.trim()) return { text: '대상 조건을 적어 주세요.', step: 2 }
  if (!hasInterp.value) return { text: '대상 조건을 해석해 주세요.', step: 2 }
  if (stale.value) return { text: '대상 조건을 고쳤습니다. 다시 해석해 주세요.', step: 2 }
  return null
})

async function interpret() {
  const rule = form.value.rule.trim()
  if (!rule || interpreting.value || draft.value) return
  interpreting.value = true
  notFound.value = false
  try {
    const r = await agentApi.interpretQuestionRule(props.agent.id, rule)
    if (!r.conditions.length) {
      notFound.value = true
      return
    }
    Object.assign(form.value, { conditionMode: r.conditionMode, conditions: r.conditions, interpretation: { text: r.text, mode: r.mode, edited: false } })
    interpretedRule.value = rule
  } catch (e) {
    ui.fail(e)
  } finally {
    interpreting.value = false
  }
}
/** 대상 조건을 고쳤지만 지금 해석을 그대로 쓴다 */
function keepInterpretation() {
  interpretedRule.value = form.value.rule.trim()
}
function startEdit() {
  const f = form.value
  draft.value = clone({ text: f.interpretation.text, mode: f.interpretation.mode, conditionMode: f.conditionMode, conditions: f.conditions.length ? f.conditions : [emptyCondition()] })
}
function finishEdit() {
  if (!draftOk.value) return
  const d = draft.value
  Object.assign(form.value, { conditionMode: d.conditionMode, conditions: d.conditions, interpretation: { text: d.text.trim(), mode: d.mode, edited: true } })
  interpretedRule.value = form.value.rule.trim()
  notFound.value = false
  draft.value = null
}

function setSource(c, key) {
  c.source = key
  c.fields = [] // 지원자 정보를 바꾸면 고른 항목을 지운다
}
function addField(c, event) {
  const v = event.target.value
  if (v && !c.fields.includes(v)) c.fields.push(v)
  event.target.value = ''
}

async function save() {
  if (!ok.value || busy.value) return
  busy.value = true
  try {
    if (props.editId) await agentApi.saveQuestionType(props.agent.id, props.editId, form.value)
    else await agentApi.addQuestionType(props.agent.id, form.value)
    ui.toast(props.editId ? '질문 유형을 저장했습니다.' : '질문 유형을 추가했습니다. 우선순위 맨 아래에 들어갔습니다.', 'ok')
    emit('saved')
  } catch (e) {
    ui.fail(e)
  } finally {
    busy.value = false
  }
}
async function remove() {
  busy.value = true
  try {
    await agentApi.removeQuestionType(props.agent.id, props.editId)
    ui.toast(`‘${original.name}’ 질문 유형을 지웠습니다.`, 'ok')
    confirmDelete.value = false
    emit('saved')
  } catch (e) {
    ui.fail(e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <Modal :title="`${editId ? '질문 유형 수정' : '질문 유형 추가'} · ${agentLabel(agent)}`" max-width="1080px" @close="emit('close')">
    <!-- 단계 줄: 눌러서 바로 옮겨 간다 -->
    <ol class="mb-3 flex items-center gap-1 rounded-md border border-line bg-sunken/60 px-2 py-1.5" aria-label="단계">
      <li v-for="(st, i) in STEPS" :key="st.n" class="flex min-w-0 items-center gap-1" :class="i < STEPS.length - 1 ? 'flex-1' : ''">
        <button
          type="button"
          class="flex items-center gap-2 rounded-md px-2 py-1.5 text-[0.92rem] transition-colors hover:bg-sunken"
          :class="step === st.n ? 'font-semibold' : 'text-sub'"
          :aria-current="step === st.n ? 'step' : undefined"
          @click="step = st.n"
        >
          <span
            class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.8rem] font-semibold tabular-nums"
            :class="step === st.n ? 'bg-brand text-white dark:text-[#0d0f16]' : st.n < 3 && stepOk(st.n) ? 'bg-ok-soft text-ok' : 'border border-line bg-surface text-sub'"
          >
            <Check v-if="step !== st.n && st.n < 3 && stepOk(st.n)" :size="14" /><template v-else>{{ st.n }}</template>
          </span>
          <span class="whitespace-nowrap">{{ st.label }}</span>
        </button>
        <span v-if="i < STEPS.length - 1" class="h-px min-w-[16px] flex-1 bg-line" />
      </li>
    </ol>
    <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section class="card">
        <CardHead :icon="ListChecks" :title="STEPS[step - 1].label">
          <span class="text-[0.86rem] tabular-nums text-faint">{{ step }} / {{ STEPS.length }} 단계</span>
        </CardHead>
        <div class="min-h-[400px] space-y-4 px-4 py-4">
          <p class="text-[0.86rem] leading-relaxed text-sub">{{ STEPS[step - 1].hint }}</p>
          <template v-if="step === 1">
          <div>
            <label class="label mb-1 block" for="qt-name">질문 유형 이름</label>
            <input id="qt-name" v-model="form.name" class="input" autocomplete="off" :placeholder="EX.name" />
            <p class="mt-1 text-[0.82rem] leading-snug text-faint">목록에 이 이름으로 나옵니다.</p>
          </div>
          <div>
            <label class="label mb-1 block" for="qt-desc">설명</label>
            <input id="qt-desc" v-model="form.description" class="input" autocomplete="off" :placeholder="EX.description" />
            <p class="mt-1 text-[0.82rem] leading-snug text-faint">어떤 지원자에게 쓰는 질문 유형인지 한 줄로 적습니다.</p>
          </div>
          <div>
            <label class="label mb-1 block" for="qt-criteria">질문 생성 기준</label>
            <textarea id="qt-criteria" v-model="form.criteria" class="input" rows="4" :placeholder="EX.criteria" />
            <p class="mt-1 text-[0.82rem] leading-snug text-faint">AI가 질문을 만들 때 따르는 기준입니다. 무엇을 확인할지 구체적으로 적습니다.</p>
          </div>
          </template>

          <div v-if="step === 2">
            <label class="label mb-1 block" for="qt-rule">대상 조건</label>
            <textarea id="qt-rule" v-model="form.rule" class="input" rows="2" :placeholder="EX.rule" :disabled="!!draft" />
            <div class="mt-1 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <p class="min-w-[240px] flex-1 text-[0.82rem] leading-snug text-faint">어떤 지원자에게 물을지 평소 쓰는 말로 적습니다. 지원자 정보와 항목은 고르지 않아도 됩니다. AI가 맞는 지원자 정보를 찾습니다.</p>
              <button type="button" class="btn btn-sm shrink-0" :class="{ 'btn-primary': !hasInterp || stale }" :disabled="!form.rule.trim() || interpreting || !!draft" @click="interpret">
                <Sparkles :size="15" />{{ interpreting ? '해석하는 중…' : hasInterp ? '다시 해석' : 'AI 해석' }}
              </button>
            </div>

            <!-- AI가 해석한 기준: 시스템이 대신 정한 것을 보여 주고, 옆에 "고치기" -->
            <div class="mt-3 rounded-md border border-line">
              <div class="flex flex-wrap items-center gap-2 border-b border-line bg-sunken/60 px-3 py-2">
                <span class="text-[0.86rem] font-semibold">AI가 해석한 기준</span>
                <template v-if="hasInterp && !draft">
                  <span class="badge" :class="`tone-${JUDGE_MODE[form.interpretation.mode].tone}`" title="판단 방식">{{ JUDGE_MODE[form.interpretation.mode].label }}</span>
                  <span v-if="form.interpretation.edited" class="badge tone-neutral">직접 고침</span>
                </template>
                <button v-if="!draft" type="button" class="btn btn-sm ml-auto" :disabled="interpreting || !form.rule.trim()" :title="form.rule.trim() ? '' : '대상 조건을 먼저 적어 주세요'" @click="startEdit">
                  <Pencil :size="14" />{{ hasInterp ? '고치기' : '직접 고르기' }}
                </button>
              </div>

              <!-- 고치는 중 -->
              <div v-if="draft" class="space-y-3 p-3">
                <div>
                  <label class="label mb-1 block" for="qt-interp-text">해석 문장</label>
                  <textarea id="qt-interp-text" v-model="draft.text" class="input" rows="3" placeholder="예: 학력사항의 환산학점이 4.3 이상인지 봅니다." />
                  <p class="mt-1 text-[0.82rem] leading-snug text-faint">AI가 대상 조건을 어떻게 이해했는지 풀어 쓴 글입니다. 고치면 이 글이 판단 기준이 됩니다.</p>
                </div>
                <div>
                  <p class="label mb-1">판단 방식</p>
                  <div class="flex flex-wrap items-center gap-2">
                    <button v-for="(m, key) in JUDGE_MODE" :key="key" type="button" class="btn btn-sm" :class="{ 'btn-primary': draft.mode === key }" :aria-pressed="draft.mode === key" @click="draft.mode = key">{{ m.label }}</button>
                  </div>
                  <p class="mt-1 text-[0.82rem] leading-snug text-faint">{{ draft.mode === 'CALC' ? '숫자나 값이 조건에 맞는지 계산합니다(예: 학점, 건수, 기간).' : '적힌 글을 AI가 읽고 조건에 맞는지 판단합니다(예: 에세이, 활동 설명).' }}</p>
                </div>
                <div class="space-y-2">
                  <p class="label">참고할 지원자 정보</p>
                  <div class="flex flex-wrap items-center gap-2">
                    <button v-for="m in MODES" :key="m.value" type="button" class="btn btn-sm" :class="{ 'btn-primary': draft.conditionMode === m.value }" :aria-pressed="draft.conditionMode === m.value" @click="draft.conditionMode = m.value">{{ m.label }}</button>
                    <span class="text-[0.82rem] leading-snug text-sub">{{ draft.conditionMode === 'OR' ? '하나라도 맞으면 질문을 만듭니다.' : '모두 맞는 지원자에게만 질문을 만듭니다.' }}</span>
                  </div>
                  <div v-for="(c, i) in draft.conditions" :key="i" class="space-y-2">
                    <div v-if="i > 0" class="flex items-center gap-2">
                      <span class="h-px flex-1 bg-line" /><span class="badge tone-brand">{{ draft.conditionMode === 'OR' ? '또는' : '그리고' }}</span><span class="h-px flex-1 bg-line" />
                    </div>
                    <div class="rounded-md border border-line p-3">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[0.82rem] font-semibold text-sub">지원자 정보 {{ i + 1 }}</span>
                        <button type="button" class="btn btn-ghost btn-icon btn-sm" title="이 지원자 정보 빼기" :aria-label="`지원자 정보 ${i + 1} 빼기`" :disabled="draft.conditions.length <= 1" @click="draft.conditions.splice(i, 1)"><Trash2 :size="15" /></button>
                      </div>
                      <div class="mt-2 grid gap-3 sm:grid-cols-3">
                        <div>
                          <label class="label mb-1 block">지원자 정보</label>
                          <select class="input" :aria-label="`지원자 정보 ${i + 1}`" :value="c.source" @change="setSource(c, $event.target.value)">
                            <option value="">지원자 정보 고르기</option>
                            <option v-for="s in SOURCES" :key="s.key" :value="s.key">{{ s.name }}</option>
                          </select>
                        </div>
                        <div>
                          <label class="label mb-1 block">항목 (여러 개)</label>
                          <select class="input" :aria-label="`지원자 정보 ${i + 1} 항목`" :disabled="!c.source" value="" @change="addField(c, $event)">
                            <option value="">{{ c.source ? '항목 더하기' : '지원자 정보를 먼저 고르세요' }}</option>
                            <option v-for="f in sourceFields(c.source).filter((x) => !c.fields.includes(x.key))" :key="f.key" :value="f.key">{{ f.name }}</option>
                          </select>
                          <div v-if="c.fields.length" class="mt-2 flex flex-wrap gap-1">
                            <span v-for="f in c.fields" :key="f" class="badge tone-neutral gap-1">
                              {{ fieldName(c.source, f) }}<button type="button" class="text-faint" :aria-label="`${fieldName(c.source, f)} 빼기`" @click="c.fields = c.fields.filter((x) => x !== f)"><X :size="12" /></button>
                            </span>
                          </div>
                        </div>
                        <div>
                          <label class="label mb-1 block">조건</label>
                          <input v-model="c.condition" class="input" autocomplete="off" :aria-label="`지원자 정보 ${i + 1} 조건`" :placeholder="EX.condition" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-sm" @click="draft.conditions.push(emptyCondition())"><Plus :size="15" />지원자 정보 추가</button>
                </div>
                <div class="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3">
                  <span v-if="!draftOk" class="mr-auto text-[0.82rem] text-faint">해석 문장과, 지원자 정보마다 항목 · 조건을 채워 주세요.</span>
                  <button type="button" class="btn btn-sm" @click="draft = null">취소</button>
                  <button type="button" class="btn btn-sm btn-primary" :disabled="!draftOk" @click="finishEdit">고치기 완료</button>
                </div>
              </div>

              <!-- 보여 주기 -->
              <div v-else class="space-y-2 p-3">
                <p v-if="interpreting" class="text-[0.9rem] text-sub">대상 조건을 해석하는 중입니다…</p>
                <template v-else>
                  <p v-if="notFound" class="flex items-start gap-1.5 text-[0.88rem] leading-relaxed text-warn">
                    <TriangleAlert :size="16" class="mt-0.5 shrink-0" />대상 조건에 맞는 지원자 정보를 찾지 못했습니다. 조건을 더 구체적으로 적어 다시 해석하거나, ‘{{ hasInterp ? '고치기' : '직접 고르기' }}’로 지원자 정보를 골라 주세요.
                  </p>
                  <template v-if="hasInterp">
                    <p class="text-[0.93rem] leading-relaxed">{{ form.interpretation.text }}</p>
                    <div class="border-t border-line pt-2">
                      <p class="mb-1 text-[0.8rem] font-semibold text-faint">참고할 지원자 정보<template v-if="form.conditions.length > 1"> · {{ form.conditionMode === 'OR' ? '하나라도 만족' : '모두 만족' }}</template></p>
                      <p v-for="(c, i) in form.conditions" :key="i" class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-0.5 text-[0.88rem] leading-relaxed">
                        <span class="badge tone-neutral">{{ conditionLine(c) }}</span><span class="text-sub">{{ c.condition }}</span>
                      </p>
                    </div>
                    <div v-if="stale" class="flex flex-wrap items-center gap-2 border-t border-line pt-2">
                      <span class="flex flex-1 items-start gap-1.5 text-[0.86rem] leading-snug text-warn"><TriangleAlert :size="15" class="mt-0.5 shrink-0" />대상 조건을 고쳤습니다. 위 해석은 고치기 전의 것입니다.</span>
                      <button type="button" class="btn btn-sm" @click="keepInterpretation">이 해석 그대로 쓰기</button>
                    </div>
                  </template>
                  <p v-else-if="!notFound" class="text-[0.88rem] leading-relaxed text-faint">대상 조건을 적고 ‘AI 해석’을 누르면, AI가 어떤 지원자 정보를 보고 어떻게 판단할지 여기에 보여 줍니다.</p>
                </template>
              </div>
            </div>
          </div>

          <template v-if="step === 3">
          <div>
            <label class="label mb-1 block" for="qt-examples">질문 예시<span class="ml-1 font-normal text-faint">(선택)</span></label>
            <textarea id="qt-examples" v-model="form.examples" class="input" rows="3" :placeholder="EX.examples" />
            <p class="mt-1 text-[0.82rem] leading-snug text-faint">AI가 질문의 모양을 참고합니다. 한 줄에 하나씩 적습니다.</p>
          </div>
          <div>
            <label class="label mb-1 block" for="qt-fallback">대체 질문<span class="ml-1 font-normal text-faint">(선택)</span></label>
            <textarea id="qt-fallback" v-model="form.fallback" class="input" rows="2" :placeholder="EX.fallback" />
            <p class="mt-1 text-[0.82rem] leading-snug text-faint">AI가 질문을 만들지 못했을 때 대신 넣는 질문입니다.</p>
          </div>
          <div>
            <label class="label mb-1 block" for="qt-ban">금지 질문<span class="ml-1 font-normal text-faint">(선택)</span></label>
            <textarea id="qt-ban" v-model="form.ban" class="input" rows="2" :placeholder="EX.ban" />
            <p class="mt-1 text-[0.82rem] leading-snug text-faint">이 질문 유형으로 질문을 만들 때 하지 말아야 할 질문입니다. 공통 금지 질문과 함께 적용됩니다.</p>
          </div>
          <div class="flex items-start justify-between gap-3 border-t border-line pt-4">
            <div>
              <p class="label">이 질문 유형 사용</p>
              <p class="mt-1 text-[0.82rem] leading-snug text-faint">끄면 질문을 만들 때 이 질문 유형을 건너뜁니다.</p>
            </div>
            <ToggleSwitch v-model="form.enabled" label="이 질문 유형 사용" />
          </div>
          </template>
        </div>
      </section>

      <section class="card">
        <CardHead :icon="Info" title="질문을 만드는 조건" />
        <div class="space-y-3 p-4">
          <div class="flex items-center gap-2 text-[0.95rem]">
            <CircleCheckBig v-if="form.enabled" :size="17" class="text-ok" /><CircleOff v-else :size="17" class="text-faint" />{{ form.enabled ? '사용 중' : '사용 안 함' }}
          </div>
          <p class="text-[0.86rem] leading-relaxed text-sub">아래 대상 조건에 해당하는 지원자에게 이 질문 유형으로 질문을 만듭니다.</p>
          <div class="space-y-2 rounded-md bg-sunken p-3 text-[0.88rem]">
            <p class="leading-relaxed" :class="form.rule.trim() ? 'font-semibold' : 'text-faint'">{{ form.rule.trim() || '대상 조건을 아직 적지 않았습니다' }}</p>
            <template v-if="hasInterp">
              <p v-for="(c, i) in form.conditions" :key="i" class="leading-relaxed text-sub">{{ conditionLine(c) }}</p>
              <p class="text-[0.82rem] text-faint">{{ JUDGE_MODE[form.interpretation.mode].label }}<template v-if="form.conditions.length > 1"> · {{ form.conditionMode === 'OR' ? '하나라도 만족' : '모두 만족' }}</template>{{ form.interpretation.edited ? ' · 직접 고침' : '' }}</p>
            </template>
            <p v-else class="text-[0.82rem] text-faint">아직 해석하지 않았습니다</p>
          </div>
          <p class="text-[0.86rem] text-sub">우선순위: {{ order }}번째{{ editId ? '' : ' (추가하면 맨 아래)' }}</p>
          <div v-if="blocked" class="flex items-start gap-1.5 text-[0.84rem] leading-snug text-warn">
            <TriangleAlert :size="15" class="mt-0.5 shrink-0" />
            <span class="flex-1">{{ blocked.text }}</span>
            <button v-if="blocked.step !== step" type="button" class="btn btn-sm shrink-0" @click="step = blocked.step">{{ blocked.step }}단계로</button>
          </div>
          <p v-if="original" class="text-[0.78rem] leading-snug text-faint">마지막 저장 {{ String(original.updatedAt || '').slice(0, 10) }} · {{ original.updatedBy }}</p>
          <p v-else class="text-[0.78rem] leading-snug text-faint">질문 유형 이름, 설명, 질문 생성 기준을 적고 대상 조건을 해석하면 추가할 수 있습니다.</p>
        </div>
      </section>
    </div>

    <template #footer>
      <button v-if="editId" type="button" class="btn btn-ghost mr-auto text-bad" :disabled="busy" @click="confirmDelete = true"><Trash2 :size="15" />지우기</button>
      <button type="button" class="btn" @click="emit('close')">취소</button>
      <button type="button" class="btn" :disabled="step === 1" @click="step -= 1"><ChevronLeft :size="15" />이전</button>
      <button type="button" class="btn" :disabled="step === STEPS.length" @click="step += 1">다음<ChevronRight :size="15" /></button>
      <button type="button" class="btn btn-primary" :disabled="!ok || busy" :title="blocked ? blocked.text : ''" @click="save">{{ busy ? '저장하는 중…' : editId ? '저장' : '추가' }}</button>
    </template>
  </Modal>

  <Modal v-if="confirmDelete" title="질문 유형 지우기" @close="confirmDelete = false">
    <p class="text-[0.95rem]">‘{{ original.name }}’ 질문 유형을 지울까요?</p>
    <p class="mt-2 text-[0.86rem] leading-relaxed text-sub">{{ agentLabel(agent) }}의 질문 유형 목록에서 빠지고 되돌릴 수 없습니다.</p>
    <template #footer>
      <button type="button" class="btn" @click="confirmDelete = false">취소</button>
      <button type="button" class="btn btn-primary" :disabled="busy" @click="remove">지우기</button>
    </template>
  </Modal>
</template>

<script setup>
// 에이전트 상세 > 질문 준비: 질문 유형의 우선순위, 공통 금지 질문, 질문을 만드는 규칙.
// 기존 목업의 질문 준비 탭을 같은 모양으로 옮겼다. 바꾼 것: 면접자 → 지원자, 면접마다 정하는 값의 안내 글은 그 화면을 가져올 때 넣는다.
import { computed, ref, watch } from 'vue'
import { ChevronDown, ChevronRight, ChevronUp, Info, ListChecks, Plus, ShieldCheck } from 'lucide-vue-next'
import AgentHead from './AgentHead.vue'
import QuestionTypeDialog from './QuestionTypeDialog.vue'
import CardHead from '@/components/CardHead.vue'
import EmptyState from '@/components/EmptyState.vue'
import { sourceName } from './applicant-sources.js'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { JUDGE_MODE, agentLabel } from '@/lib/labels.js'

const props = defineProps({ agent: { type: Object, default: null } })
const emit = defineEmits(['changed'])

const ui = useUi()
const data = ref(null) // { ban, banAt, banBy, items }
const ban = ref('')
const busy = ref(false)
const dialog = ref(null) // { id: 질문 유형 id 또는 null(추가) }

async function load() {
  if (!props.agent) return
  try {
    data.value = await agentApi.questionTypes(props.agent.id)
    ban.value = data.value.ban || ''
  } catch (e) {
    ui.fail(e)
  }
}
watch(() => props.agent?.id, load, { immediate: true })

const items = computed(() => data.value?.items || [])
const enabledCount = computed(() => items.value.filter((x) => x.enabled).length)
const banDirty = computed(() => ban.value !== (data.value?.ban || ''))
const sourcesOf = (it) => [...new Set((it.conditions || []).map((c) => sourceName(c.source)))].join(', ')

// ▲▼는 누르는 즉시 저장한다
async function move(i, dir) {
  const list = items.value.slice()
  const j = i + dir
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  data.value.items = list
  try {
    await agentApi.orderQuestionTypes(props.agent.id, list.map((x) => x.id))
    emit('changed')
  } catch (e) {
    ui.fail(e)
    load()
  }
}

async function saveBan() {
  busy.value = true
  try {
    data.value = await agentApi.saveQuestionBan(props.agent.id, ban.value)
    ban.value = data.value.ban
    ui.toast(`${agentLabel(props.agent)}의 공통 금지 질문을 저장했습니다.`, 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    busy.value = false
  }
}

function saved() {
  dialog.value = null
  load()
  emit('changed')
}
</script>

<template>
  <div class="space-y-4">
    <AgentHead :agent="agent" tab="prep" @changed="emit('changed')">
      <template #actions>
        <button class="btn btn-primary" :disabled="!data" @click="dialog = { id: null }"><Plus :size="16" />질문 유형 추가</button>
      </template>
    </AgentHead>

    <div v-if="!data" class="space-y-2"><div v-for="n in 3" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <template v-else>
      <p class="text-[0.86rem] text-sub">위에 있을수록 먼저 질문을 만듭니다. ▲▼로 순서를 바꾸고, 질문 유형을 누르면 수정 팝업이 열립니다.</p>
      <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section class="card">
          <CardHead :icon="ListChecks" title="질문 유형 우선순위">
            <span v-if="items.length" class="text-[0.86rem] tabular-nums text-faint">사용 {{ enabledCount }} / {{ items.length }}개</span>
          </CardHead>
          <ol v-if="items.length">
            <li
              v-for="(it, i) in items"
              :key="it.id"
              class="row-line flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-sunken"
              tabindex="0"
              title="눌러서 수정"
              @click="dialog = { id: it.id }"
              @keydown.enter.self="dialog = { id: it.id }"
            >
              <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.86rem] font-semibold tabular-nums text-sub">{{ i + 1 }}</span>
              <span class="min-w-0 flex-1" :class="{ 'opacity-60': !it.enabled }">
                <span class="flex flex-wrap items-center gap-2">
                  <span class="font-semibold">{{ it.name }}</span>
                  <span v-if="!it.enabled" class="badge tone-neutral">사용 안 함</span>
                  <span v-if="it.ban" class="badge tone-warn">금지 질문 있음</span>
                </span>
                <span class="mt-0.5 block truncate text-[0.84rem] text-sub" :title="it.description">{{ it.description }}</span>
                <span class="mt-0.5 block truncate text-[0.82rem] text-faint" :title="`대상 조건: ${it.rule}`">참고할 지원자 정보: {{ sourcesOf(it) }}<template v-if="it.conditions.length > 1"> · {{ it.conditionMode === 'OR' ? '하나라도 만족' : '모두 만족' }}</template> · {{ JUDGE_MODE[it.interpretation.mode].label }}</span>
              </span>
              <span class="flex shrink-0 items-center gap-1">
                <button type="button" class="btn btn-ghost btn-icon btn-sm" title="위로" :aria-label="`${it.name} 위로`" :disabled="i === 0" @click.stop="move(i, -1)"><ChevronUp :size="16" /></button>
                <button type="button" class="btn btn-ghost btn-icon btn-sm" title="아래로" :aria-label="`${it.name} 아래로`" :disabled="i === items.length - 1" @click.stop="move(i, 1)"><ChevronDown :size="16" /></button>
                <ChevronRight :size="17" class="text-faint" />
              </span>
            </li>
          </ol>
          <EmptyState v-else title="아직 질문 유형이 없습니다" hint="질문 유형 추가를 눌러 이 에이전트의 첫 질문 유형을 만들어 주세요.">
            <template #icon><ListChecks :size="22" /></template>
          </EmptyState>
          <p class="border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">지원자마다 조건을 만족하는 질문 유형을 위에서부터 골라 질문을 만듭니다. 조건을 만족하지 않는 질문 유형은 건너뜁니다. 순서는 바꾸는 즉시 저장됩니다.</p>
        </section>

        <div class="space-y-4">
          <section class="card">
            <CardHead :icon="ShieldCheck" title="공통 금지 질문" />
            <div class="space-y-3 p-4">
              <p class="text-[0.86rem] leading-relaxed text-sub">이 에이전트의 모든 질문 유형에 적용됩니다. 질문 유형마다 따로 둘 금지 질문은 그 질문 유형의 수정 팝업에 적습니다.</p>
              <textarea v-model="ban" class="input" rows="5" aria-label="공통 금지 질문" placeholder="예: 출신 지역, 가족 관계, 혼인 여부를 묻는 질문은 하지 않는다" />
              <div class="flex items-center justify-between gap-2">
                <p class="text-[0.78rem] leading-snug text-faint">{{ data.banAt ? `마지막 저장 ${String(data.banAt).slice(0, 10)} · ${data.banBy}` : '(선택) 비워 둬도 됩니다.' }}</p>
                <button type="button" class="btn btn-sm btn-primary" :disabled="!banDirty || busy" @click="saveBan">{{ busy ? '저장하는 중…' : '저장' }}</button>
              </div>
            </div>
          </section>
          <section class="card">
            <CardHead :icon="Info" title="질문을 만드는 규칙" />
            <div class="space-y-2 p-4 text-[0.86rem] leading-relaxed text-sub">
              <p>1. 지원자마다 조건을 만족하는 질문 유형을 우선순위대로 고릅니다.</p>
              <p>2. 정해 둔 질문 개수만큼 질문을 만들고, 질문마다 예상 꼬리 질문을 붙입니다.</p>
              <p>3. 우선순위가 높아도 조건을 만족하지 않으면 건너뛰고 다음 순위로 넘어갑니다.</p>
              <p>4. AI가 질문을 만들지 못하면 그 질문 유형의 대체 질문을 대신 넣습니다.</p>
            </div>
          </section>
        </div>
      </div>
    </template>

    <QuestionTypeDialog v-if="dialog" :key="String(dialog.id)" :agent="agent" :items="items" :edit-id="dialog.id" @close="dialog = null" @saved="saved" />
  </div>
</template>

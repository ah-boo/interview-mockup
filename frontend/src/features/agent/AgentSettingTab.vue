<script setup>
// 에이전트 관리 > 생성 설정. 최대 질문 수 · 질문마다 예상 꼬리 질문 수 · 공통 금지 질문.
// 2026-12-14 사용자 지시("목업이 뭔가 안 맞는게 있는거 같아" → 저장 방식이 섞인 것부터): 질문 유형 탭과 저장을 함께 쓰던 것을 나눴다.
//   전에는 생성 설정 탭에서 "저장"을 누르면 보이지 않는 질문 유형 탭의 고친 것까지 함께 저장됐다. 이제 이 탭의 저장 줄은 이 탭의 값만 저장하고,
//   저장하지 않은 값이 있으면 다른 탭(질문 유형 포함)으로 가기 전에 묻는다(꼬리 질문 추천 · 리포트 작성 탭과 같다).
import { computed, ref } from 'vue'
import SaveBar from './SaveBar.vue'
import LoadFailed from '@/components/LoadFailed.vue'
import UnsavedDialog from '@/components/UnsavedDialog.vue'
import NumberStepper from '@/components/NumberStepper.vue'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { agentLabel } from '@/lib/labels.js'
import { ymd } from '@/lib/format.js'
import { useUnsavedGuard } from '@/lib/unsaved.js'

const props = defineProps({ agent: { type: Object, required: true } })
const emit = defineEmits(['changed'])
const ui = useUi()

const data = ref(null) // 서버의 { ban, banAt, banBy, setting, limits, … }
const failed = ref(false)
const form = ref({ maxQuestions: 5, maxFollowUps: 2 })
const ban = ref('')

function fill() {
  form.value = { maxQuestions: data.value.setting.maxQuestions, maxFollowUps: data.value.setting.maxFollowUps }
  ban.value = data.value.ban || ''
}
async function load() {
  failed.value = false
  try {
    data.value = await agentApi.questionTypes(props.agent.id)
    fill()
  } catch (e) {
    failed.value = true
    ui.fail(e)
  }
}
load()

const setting = computed(() => data.value?.setting || null)
const limits = computed(() => data.value?.limits || { maxQuestions: { min: 1, max: 10 }, maxFollowUps: { min: 0, max: 4 } })
const settingDirty = computed(() => !!setting.value && (form.value.maxQuestions !== setting.value.maxQuestions || form.value.maxFollowUps !== setting.value.maxFollowUps))
const banDirty = computed(() => !!data.value && ban.value !== (data.value.ban || ''))
const dirty = computed(() => settingDirty.value || banDirty.value)
const note = computed(() => `저장하지 않은 변경: ${[settingDirty.value && '질문 수', banDirty.value && '공통 금지 질문'].filter(Boolean).join(' · ')}`)
const guard = useUnsavedGuard(dirty, { reset: fill })

const saving = ref(false)
async function save() {
  if (!dirty.value || saving.value) return
  saving.value = true
  try {
    if (settingDirty.value) await agentApi.saveQuestionSetting(props.agent.id, { ...form.value })
    if (banDirty.value) await agentApi.saveQuestionBan(props.agent.id, ban.value)
    await load()
    emit('changed')
    ui.toast(`${agentLabel(props.agent)}의 생성 설정을 저장했습니다. 이제부터 만드는 질문에 적용됩니다.`, 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section v-if="failed && !data" class="p-4"><LoadFailed title="생성 설정을 불러오지 못했습니다" @retry="load" /></section>
  <div v-else-if="!data" class="space-y-2 p-4"><div v-for="n in 3" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
  <template v-else>
    <div class="max-w-[760px] space-y-6 p-4">
      <p class="border-l-2 border-brand pl-3.5 text-[0.95rem] font-semibold leading-snug">지금 저장된 설정: 지원자 한 명에게 질문 최대 {{ setting.maxQuestions }}개, {{ setting.maxFollowUps ? `질문마다 예상 꼬리 질문 최대 ${setting.maxFollowUps}개` : '예상 꼬리 질문은 만들지 않음' }}</p>
      <div class="grid gap-6 sm:grid-cols-2">
        <div>
          <p class="label mb-1">지원자 한 명에게 만드는 최대 질문 수</p>
          <div class="flex items-center gap-2"><NumberStepper v-model="form.maxQuestions" :min="limits.maxQuestions.min" :max="limits.maxQuestions.max" :disabled="saving" /><span class="text-[0.9rem] text-sub">개</span></div>
          <p class="mt-1 text-[0.82rem] leading-snug text-faint">면접 한 번에 만드는 질문의 최대 개수 ({{ limits.maxQuestions.min }}~{{ limits.maxQuestions.max }})</p>
        </div>
        <div>
          <p class="label mb-1">질문마다 예상 꼬리 질문 수</p>
          <div class="flex items-center gap-2"><NumberStepper v-model="form.maxFollowUps" :min="limits.maxFollowUps.min" :max="limits.maxFollowUps.max" :disabled="saving" /><span class="text-[0.9rem] text-sub">개</span></div>
          <p class="mt-1 text-[0.82rem] leading-snug text-faint">질문을 만들 때 미리 붙이는 꼬리 질문 수. 0이면 만들지 않습니다 ({{ limits.maxFollowUps.min }}~{{ limits.maxFollowUps.max }}). <template v-if="!agent.liveEnabled">이 면접 종류는 면접 AI를 쓰지 않아, 면접 중에는 이 예상 꼬리 질문을 씁니다.</template></p>
        </div>
      </div>
      <div>
        <label class="label mb-1 block" for="qs-ban">공통 금지 질문<span class="ml-1 font-normal text-faint">(선택) 이 면접 종류의 모든 질문 유형에 적용됩니다</span></label>
        <textarea id="qs-ban" v-model="ban" class="input" rows="5" maxlength="1000" :disabled="saving" placeholder="예: 출신 지역, 가족 관계, 혼인 여부를 묻는 질문은 하지 않는다" />
        <p class="mt-1 text-[0.78rem] leading-snug text-faint">{{ data.banAt ? `마지막 저장 ${ymd(data.banAt)} · ${data.banBy}` : '질문 유형마다 따로 둘 금지 질문은 그 질문 유형에 적습니다.' }}</p>
      </div>
      <p class="text-[0.78rem] leading-snug text-faint">{{ setting.savedAt ? `생성 설정 마지막 저장 ${ymd(setting.savedAt)} · ${setting.savedBy}. ` : '' }}저장한 뒤에 만드는 질문부터 적용됩니다. 이미 만든 질문은 바뀌지 않고, 다시 만들 때 새 값이 쓰입니다.</p>
    </div>
    <SaveBar :dirty="dirty" :busy="saving" :ok="true" :note="note" @reset="fill" @save="save" />
  </template>
  <UnsavedDialog :guard="guard" message="저장하지 않은 생성 설정이 있습니다. 버리면 고치던 내용이 사라집니다." />
</template>

<script setup>
// 면접위원 > 신입 > 조 준비와 경력 > 사전 리포트(면접 전)의 "페르소나 적용하기" 팝업: 페르소나를 하나 골라 그 면접의 질문을 모두 새로 만든다.
// 다시 만든 질문은 그 면접위원의 화면에만 적용된다. 같은 조(경력은 같은 면접)의 다른 면접위원에게는 처음 질문이 그대로 보인다.
// 지난 기록: 2026-11-27 "질문 다시 만들기"(페르소나 + 다시 만드는 이유 · 직접 쓰기) → 2026-12-03 "페르소나 적용하기"(페르소나를 꼭 고르고 이유 · 직접 쓰기 칸은 숨김)
//   → 2026-12-04 DB 대조 점검(A-5)으로 이유 · 직접 쓰기를 코드에서도 뺐다(DB에서 질문 묶음의 이유 · 메모 칸이 빠졌다). 그래서 personaRequired 구분도 없앴다.
// 고른 질문만 다시 만들기는 이 팝업을 쓰지 않는다(화면에서 한 줄로 묻는다).
// 페르소나 카드의 모양은 예전 경력 사전 리포트의 "내 페르소나"(2026-11-27 뺌) 카드와 같다.
import { ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import Modal from '@/components/Modal.vue'
import { badgeToneOf } from '@/lib/labels.js'

const props = defineProps({
  applicantName: { type: String, required: true },
  interviewLabel: { type: String, required: true }, // 면접 종류의 이름(관리자가 정한 이름)
  count: { type: Number, default: 0 }, // 지금 질문 수
  personas: { type: Array, default: () => [] }, // 사용 중인 페르소나
  personaId: { type: String, default: null }, // 앞서 적용한 페르소나(처음 값)
  others: { type: String, default: '같은 조의' }, // 다른 면접위원을 가리키는 말(경력: "같은 면접의")
  busy: Boolean,
})
const emit = defineEmits(['submit', 'close'])

// 앞서 고른 것이 없거나 지금 쓸 수 없으면 아무것도 고르지 않은 채로 연다
const picked = ref(props.personas.some((p) => p.id === props.personaId) ? props.personaId : null)
const submit = () => !props.busy && picked.value != null && emit('submit', { personaId: picked.value })
</script>

<template>
  <Modal title="페르소나 적용하기" wide @close="!busy && emit('close')">
    <div class="space-y-4">
      <p class="text-[0.9rem] leading-relaxed text-sub"><b class="font-semibold text-ink">{{ applicantName }}</b> 지원자의 {{ interviewLabel }} 질문 {{ count }}개를 고른 페르소나의 말투와 접근 방식으로 모두 새로 만듭니다. 내 화면에만 적용되고, {{ others }} 다른 면접위원에게는 처음 질문이 그대로 보입니다.</p>

      <div>
        <p class="label mb-1">페르소나</p>
        <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="페르소나">
          <button v-for="o in personas" :key="o.id" type="button" role="radio" :aria-checked="o.id === picked" :disabled="busy" class="rounded-md border p-3 text-left transition-colors disabled:cursor-not-allowed" :class="o.id === picked ? 'border-brand bg-brand-soft/40' : 'border-line hover:bg-sunken'" @click="picked = o.id">
            <span class="flex items-center justify-between gap-2"><span class="badge" :class="`tone-${badgeToneOf(o.tone)}`">{{ o.name }}</span><span v-if="o.id === picked" class="text-[0.78rem] font-semibold text-brand">선택됨</span></span>
            <span class="mt-1.5 block text-[0.84rem] leading-snug text-sub">{{ o.description }}</span>
          </button>
        </div>
        <p class="mt-1 text-[0.82rem] leading-snug" :class="picked == null ? 'text-warn' : 'text-faint'">{{ picked == null ? '페르소나를 하나 골라 주세요.' : '고른 페르소나의 말투와 접근 방식으로 질문을 모두 새로 만듭니다.' }}</p>
      </div>
    </div>
    <template #footer>
      <button class="btn" :disabled="busy" @click="emit('close')">취소</button>
      <button class="btn btn-primary" :disabled="busy || picked == null" @click="submit"><RefreshCw :size="16" :class="{ 'animate-spin': busy }" />{{ busy ? '질문을 만드는 중…' : '페르소나 적용하기' }}</button>
    </template>
  </Modal>
</template>

<script setup>
// "설정 가져오기" 카드: 다른 에이전트의 설정을 복사하거나 기본값을 불러온다. 둘 다 화면의 값만 바꾸고, 저장은 그 탭의 "저장"이 한다.
// 꼬리 질문 추천 탭이 쓴다(리포트 작성 탭도 가져오면 함께 쓴다).
import { onMounted, ref } from 'vue'
import { Copy, RotateCcw } from 'lucide-vue-next'
import CardHead from '@/components/CardHead.vue'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { agentLabel } from '@/lib/labels.js'

const props = defineProps({ agentId: { type: Number, required: true }, stamp: { type: String, default: '' } })
const emit = defineEmits(['copy', 'default'])

const ui = useUi()
const agents = ref([])
const from = ref('')
onMounted(async () => {
  try {
    agents.value = (await agentApi.list()).items.filter((a) => a.id !== props.agentId)
  } catch (e) {
    ui.fail(e)
  }
})
const run = () => {
  const a = agents.value.find((x) => String(x.id) === from.value)
  if (a) emit('copy', a)
}
</script>

<template>
  <section class="card">
    <CardHead :icon="Copy" title="설정 가져오기" />
    <div class="space-y-3 p-4">
      <div>
        <label class="label mb-1 block" for="copy-from">다른 에이전트에서 복사</label>
        <div class="flex gap-2">
          <select id="copy-from" v-model="from" class="input" aria-label="복사할 에이전트">
            <option value="">에이전트 고르기</option>
            <option v-for="a in agents" :key="a.id" :value="String(a.id)">{{ agentLabel(a) }}</option>
          </select>
          <button type="button" class="btn" :disabled="!from" @click="run">가져오기</button>
        </div>
      </div>
      <button type="button" class="btn btn-sm w-full" @click="emit('default')"><RotateCcw :size="15" />기본값 불러오기</button>
      <p class="text-[0.78rem] leading-snug text-faint">가져오거나 불러온 값은 저장을 눌러야 반영됩니다.{{ stamp ? ` 마지막 저장 ${stamp}` : '' }}</p>
    </div>
  </section>
</template>

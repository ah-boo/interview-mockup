<script setup>
// 에이전트 상세: 머리(AgentHead) + 세 탭. 탭은 주소의 ?tab= 에 남긴다(없으면 질문 준비).
// 탭마다 머리 오른쪽의 주요 단추가 달라서, 머리는 각 탭 파일이 그린다. 이 파일은 에이전트를 읽어 탭에 넘긴다.
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AgentPrepTab from './AgentPrepTab.vue'
import AgentFollowUpTab from './AgentFollowUpTab.vue'
import AgentReportTab from './AgentReportTab.vue'
import { agentApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'

const props = defineProps({ id: { type: String, required: true } })
const ui = useUi()
const route = useRoute()
const router = useRouter()
const agent = ref(null)

const TAB = { prep: AgentPrepTab, 'follow-up': AgentFollowUpTab, report: AgentReportTab }
const tab = computed(() => (TAB[route.query.tab] ? String(route.query.tab) : 'prep'))

async function load() {
  try {
    agent.value = await agentApi.get(props.id)
  } catch (e) {
    ui.fail(e)
    router.replace({ name: 'agent' })
  }
}
watch(() => props.id, load, { immediate: true })
</script>

<template>
  <component :is="TAB[tab]" :key="`${tab}:${id}`" :agent="agent" @changed="load" />
</template>

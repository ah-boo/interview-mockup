<script setup>
// 목업 전용: 메뉴만 있고 화면을 아직 만들지 않은 곳, 또는 가져오지 않은 화면의 자리. 실제 서비스에는 없다.
// 라우트의 meta.title 이 있으면 그 이름을 제목으로 쓴다(메뉴의 자리 화면).
// 화면을 만들면 router/index.js 에서 그 주소의 component 를 바꾸고, 다 만들면 이 파일을 지운다.
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Hammer } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'
import { useAuth } from '@/stores/auth.js'

const auth = useAuth()
const route = useRoute()
const router = useRouter()
const title = computed(() => route.meta.title || '아직 없는 화면')
// 앞 화면이 있으면 그리로 돌아가고, 주소를 쳐서 바로 들어왔으면 처음 화면으로 간다
const back = () => (window.history.state?.back ? router.back() : router.push({ name: auth.home }))
</script>

<template>
  <div class="space-y-4">
    <div>
      <h1 class="h-page">{{ title }}</h1>
      <p class="text-[0.9rem] text-sub">새 목업은 화면을 하나씩 채우는 중입니다.</p>
    </div>
    <section class="card">
      <EmptyState title="이 화면은 아직 만들지 않았습니다" hint="회의 내용과 맞는지 확인한 뒤 가져오거나 새로 만듭니다.">
        <template #icon><Hammer :size="22" /></template>
        <button v-if="route.name !== auth.home" type="button" class="btn" @click="back">돌아가기</button>
      </EmptyState>
    </section>
  </div>
</template>

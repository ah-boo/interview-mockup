<script setup>
// 목업 전용: 아직 가져오지 않은 화면의 자리. 실제 서비스에는 없다.
// 화면을 가져오면 router/index.js 에서 그 주소의 component 를 바꾸고, 다 가져오면 이 파일을 지운다.
import { useRouter } from 'vue-router'
import { CalendarClock } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'
import { useAuth } from '@/stores/auth.js'

const auth = useAuth()
const router = useRouter()
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="h-page">아직 없는 화면</h1>
      <p class="mt-1 text-[0.95rem] text-sub">새 목업은 화면을 하나씩 채우는 중입니다.</p>
    </div>
    <section class="card">
      <EmptyState title="이 화면은 새 목업에 아직 가져오지 않았습니다" hint="회의 내용과 맞는지 확인한 뒤 가져오거나 새로 만듭니다.">
        <template #icon><CalendarClock :size="22" /></template>
        <button type="button" class="btn" @click="router.push({ name: auth.home })">처음 화면으로</button>
      </EmptyState>
    </section>
  </div>
</template>

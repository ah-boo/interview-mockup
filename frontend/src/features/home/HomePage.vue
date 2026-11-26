<script setup>
// 목업 전용: 메뉴를 하나도 넣지 않은 동안 로그인 뒤에 보이는 빈 첫 화면. 실제 서비스에는 없다.
// 메뉴와 화면을 넣으면 stores/auth.js 의 home 을 그 화면으로 바꾸고, 필요 없어지면 이 파일을 지운다.
import { LayoutGrid } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'
</script>

<template>
  <section class="card">
    <EmptyState title="아직 메뉴가 없습니다" hint="메뉴와 화면을 하나씩 정해 넣는 중입니다.">
      <template #icon><LayoutGrid :size="22" /></template>
    </EmptyState>
  </section>
</template>

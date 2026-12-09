<script setup>
// 페르소나 배지: 페르소나의 이름을 그 페르소나의 배지 색으로 보인다(2026-12-09 새로. 질문마다 적용된 페르소나를 보이면서 그리는 곳이 늘어 부품으로 묶었다).
// 쓰는 곳: 면접위원의 질문 목록(신입 조 준비 · 조 면접, 경력 사전 리포트 · 면접 방)과 "고른 질문 다시 만들기" 팝업.
// persona: { name, tone }. tone 은 배지 색 코드(코드 그룹 BADGE_COLOR)다.
import { badgeToneOf } from '@/lib/labels.js'

defineProps({ persona: { type: Object, required: true } })
</script>

<template>
  <span class="badge" :class="`tone-${badgeToneOf(persona.tone)}`" :title="`${persona.name} 페르소나로 다시 만든 질문입니다`">{{ persona.name }}</span>
</template>

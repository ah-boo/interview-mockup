<script setup>
// 지원자 한 명의 질문 생성 결과를 면접 종류마다 배지 하나로 보여 준다(목록의 "질문" 칸). 예: "인성 5개" "직무 실패"
// 신입 · 경력의 지원자 · 질문 탭이 같이 쓴다. 색은 lib/labels.js 의 QUESTION_RESULT 를 따른다(모두 점이 있는 배지).
// items: [{ interviewType, status, count, target, reason, locked }]
import { Lock } from 'lucide-vue-next'
import { INTERVIEW_TYPE, QUESTION_RESULT, labelOf, toneOf } from '@/lib/labels.js'

defineProps({ items: { type: Array, required: true } })

const short = (q) => INTERVIEW_TYPE[q.interviewType]?.short || labelOf(INTERVIEW_TYPE, q.interviewType)
// 배지의 글: 정상은 개수, 개수 부족은 "3/5", 그 밖은 결과 이름
const text = (q) => (q.status === 'OK' ? `${q.count}개` : q.status === 'SHORT' ? `${q.count}/${q.target}` : labelOf(QUESTION_RESULT, q.status))
const tip = (q) => [`${labelOf(INTERVIEW_TYPE, q.interviewType)}: ${labelOf(QUESTION_RESULT, q.status)}${q.count ? ` ${q.count}개` : ''}`, q.reason, q.locked ? '면접일부터는 질문을 다시 만들 수 없습니다(잠김).' : ''].filter(Boolean).join(' · ')
</script>

<template>
  <span class="flex flex-wrap items-center gap-1.5">
    <span v-for="q in items" :key="q.interviewType" class="badge" :class="`tone-${toneOf(QUESTION_RESULT, q.status)}`" :title="tip(q)">{{ short(q) }} {{ text(q) }}</span>
    <Lock v-if="items.some((q) => q.locked)" :size="13" class="shrink-0 text-faint" aria-label="잠김" />
  </span>
</template>

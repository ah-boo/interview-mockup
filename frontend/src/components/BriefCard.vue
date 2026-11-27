<script setup>
// 지원자의 사전 리포트 카드: 머리(첫 글자 타일 + 이름 + 배지), 한 줄 요약, 핵심, 확인할 점, 이력, 제외한 항목.
// 면접위원의 신입 조 면접 화면 · 경력 사전 리포트 화면과 관리자의 지원자 팝업이 같이 쓴다(같은 내용을 같은 모양으로).
// 가져온 곳: 기존 목업 사전 리포트의 "핵심" · "확인할 점" · "이력" · "요약과 질문에서 제외한 항목".
// brief: { headline, points[], checks[], history[{ label, text }], excluded[] } | null(지원자 정보가 없어 만들지 못함)
import { FileText } from 'lucide-vue-next'
import CardHead from '@/components/CardHead.vue'
import { initials } from '@/lib/format.js'

defineProps({
  name: { type: String, required: true },
  badge: { type: String, default: '' }, // 이름 옆 배지(유형)
  sub: { type: String, default: '' }, // 이름 아래 한 줄
  side: { type: String, default: '' }, // 카드 머리 오른쪽 글
  brief: { type: Object, default: null },
  loading: Boolean,
  ready: Boolean, // 서버에서 읽어 왔는가(읽기 전에는 "만들지 못했습니다"를 보이지 않는다)
})
</script>

<template>
  <section class="card">
    <CardHead :icon="FileText" title="사전 리포트"><span v-if="side" class="text-[0.86rem] tabular-nums text-faint">{{ side }}</span></CardHead>
    <div class="space-y-3 p-4">
      <div class="flex items-center gap-3">
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sunken text-[1rem] font-bold text-sub">{{ initials(name) }}</span>
        <div class="min-w-0">
          <p class="flex flex-wrap items-center gap-2 font-semibold">{{ name }}<span v-if="badge" class="badge tone-neutral">{{ badge }}</span></p>
          <p class="truncate text-[0.84rem] tabular-nums text-faint" :title="sub">{{ sub }}</p>
        </div>
      </div>
      <div v-if="loading" class="space-y-2"><div v-for="n in 3" :key="n" class="h-10 animate-pulse rounded-md bg-sunken" /></div>
      <template v-else-if="brief">
        <p class="text-[0.95rem] font-semibold leading-snug">{{ brief.headline }}</p>
        <div>
          <p class="label mb-1">핵심</p>
          <ul class="list-disc space-y-1 pl-5 text-[0.9rem] leading-snug">
            <li v-for="(x, i) in brief.points" :key="i">{{ x }}</li>
          </ul>
        </div>
        <div v-if="brief.checks.length">
          <p class="label mb-1">확인할 점</p>
          <ul class="space-y-1 rounded-md bg-warn-soft p-3 text-[0.88rem] leading-snug text-warn">
            <li v-for="(x, i) in brief.checks" :key="i">{{ x }}</li>
          </ul>
        </div>
        <div>
          <p class="label mb-1">이력</p>
          <ul class="divide-y divide-line rounded-md bg-sunken text-[0.86rem]">
            <li v-for="(h, i) in brief.history" :key="i" class="flex gap-2.5 px-3 py-2 leading-snug">
              <span class="w-[68px] shrink-0 font-semibold text-sub">{{ h.label }}</span><span class="min-w-0">{{ h.text }}</span>
            </li>
          </ul>
        </div>
        <p class="text-[0.78rem] leading-snug text-faint">요약과 질문에서 제외한 항목: {{ brief.excluded.join(', ') }}</p>
      </template>
      <p v-else-if="ready" class="rounded-md bg-sunken p-3 text-[0.88rem] leading-snug text-sub">이 지원자의 지원자 정보가 없어 사전 리포트를 만들지 못했습니다. 관리자가 지원자 정보를 올리거나 가져오면 여기에 보입니다.</p>
    </div>
  </section>
</template>

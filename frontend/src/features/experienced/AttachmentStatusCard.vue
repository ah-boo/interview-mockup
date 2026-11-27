<script setup>
// 경력 > 지원자 · 질문 탭의 오른쪽 카드 "첨부파일 추출": 첨부파일의 글자가 제대로 뽑혔는지의 요약과 설명(2026-11-27 사용자 요청).
// 모양은 "면접 질문" 카드(components/QuestionStatusCard.vue)와 같다: 상태 한 줄, 설명, 결과마다 건수, 마지막 추출 시각, 각주.
// summary: { total(파일 수), byStatus{ OK, LOW, FAILED, RUNNING }, byMethod{ TEXT, OCR }, check(확인이 필요한 지원자 수), running, noFile, lastExtractAt } | null
import { computed } from 'vue'
import { CircleCheckBig, CircleOff, RefreshCw, ScanText, TriangleAlert } from 'lucide-vue-next'
import CardHead from '@/components/CardHead.vue'
import { mdhm } from '@/lib/format.js'
import { EXTRACT_METHOD, EXTRACT_RESULT, labelOf } from '@/lib/labels.js'

const props = defineProps({ summary: { type: Object, default: null } })
// 기록 상자: 결과마다 파일 수. 0개인 결과는 정상만 남기고 뺀다
const rows = computed(() => ['OK', 'LOW', 'FAILED', 'RUNNING'].map((k) => ({ key: k, label: labelOf(EXTRACT_RESULT, k), count: props.summary?.byStatus[k] || 0 })).filter((x) => x.key === 'OK' || x.count))
</script>

<template>
  <section class="card">
    <CardHead :icon="ScanText" title="첨부파일 추출"><span v-if="summary?.total" class="text-[0.86rem] tabular-nums text-faint">{{ summary.total }}개</span></CardHead>
    <div class="space-y-3 p-4">
      <p class="flex items-center gap-2 text-[0.95rem]">
        <template v-if="!summary?.total"><CircleOff :size="17" class="text-faint" />아직 첨부파일이 없습니다</template>
        <template v-else-if="summary.running"><RefreshCw :size="17" class="animate-spin text-brand" />{{ summary.running }}명의 첨부파일을 다시 추출하는 중입니다</template>
        <template v-else-if="summary.check"><TriangleAlert :size="17" class="text-bad" />확인이 필요한 지원자가 {{ summary.check }}명 있습니다</template>
        <template v-else><CircleCheckBig :size="17" class="text-ok" />모든 첨부파일의 글자를 추출했습니다</template>
      </p>
      <p class="text-[0.86rem] leading-relaxed text-sub">첨부파일은 원본(워드 · PPT · 이미지)으로 들어옵니다. 지원자 정보를 가져올 때 시스템이 글자를 뽑아 질문 생성과 사전 리포트에 씁니다. 지원자를 누르면 뽑힌 글을 읽어 보고, 잘못 뽑혔으면 다시 추출할 수 있습니다.</p>
      <ul v-if="summary?.total" class="divide-y divide-line rounded-md bg-sunken text-[0.88rem]">
        <li v-for="x in rows" :key="x.key" class="flex items-center justify-between gap-3 px-3 py-2">
          <span class="font-semibold">{{ x.label }}</span><span class="tabular-nums text-sub">{{ x.count.toLocaleString() }}개</span>
        </li>
      </ul>
      <p v-if="summary?.total" class="text-[0.86rem] tabular-nums text-sub">{{ labelOf(EXTRACT_METHOD, 'TEXT') }} {{ summary.byMethod.TEXT }}개 · {{ labelOf(EXTRACT_METHOD, 'OCR') }} {{ summary.byMethod.OCR }}개<template v-if="summary.lastExtractAt"> · 추출 {{ mdhm(summary.lastExtractAt) }}</template></p>
      <p class="text-[0.78rem] leading-snug text-faint">워드 · PPT는 글자를 그대로 뽑고(텍스트 추출), 이미지는 그림 속 글자를 읽어 냅니다(OCR). 글자 적음 · 실패를 묶어 ‘확인 필요’라고 부릅니다. 다시 추출해도 질문과 사전 리포트는 저절로 바뀌지 않습니다.</p>
    </div>
  </section>
</template>

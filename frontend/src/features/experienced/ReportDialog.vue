<script setup>
// 경력 > 면접 평가의 상세 팝업: 끝난 면접 한 건의 AI 리포트 내용과, 면접위원마다 메일이 갔는지 본다. 보기만 한다.
// 리포트 만들기와 메일 보내기는 서버의 자동 작업(job)이라 실패하면 서버가 다시 시도한다. 그래서 다시 만들기 · 다시 보내기 단추가 없고,
// 몇 번째 시도인지 · 언제 다시 하는지 · 왜 실패했는지를 보여 준다. 처리 중이면 3초마다 다시 읽어 저절로 바뀐다.
// 가져온 곳: 기존 목업의 면접자 팝업 머리(첫 글자 타일 + 이름 + 배지)와 면접 후 화면의 보고서(한 줄 제목, 전체 의견, 항목별 정리, 근거 인용).
// 바꾼 것: 평가 탭(면접관 점수 · 등급, AI 참고 평가)을 빼고 메일 발송 카드를 넣음. "평가 항목" → "리포트 항목", "보고서" → "리포트".
import { computed, onMounted, ref } from 'vue'
import { ArrowRight, FileText, Info, Mail, RefreshCw, TriangleAlert } from 'lucide-vue-next'
import CardHead from '@/components/CardHead.vue'
import Modal from '@/components/Modal.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import TrackBadge from '@/components/TrackBadge.vue'
import { experiencedApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { usePolling } from '@/lib/poll.js'
import { hm, initials, mdhm } from '@/lib/format.js'
import { APPLICANT_TYPE, INTERVIEW_TYPE, MAIL_JOB, REPORT_JOB, REPORT_STATE, agentLabel, labelOf } from '@/lib/labels.js'

const props = defineProps({ interviewId: { type: String, required: true } })
const emit = defineEmits(['close'])

const ui = useUi()
const d = ref(null)
async function load() {
  d.value = await experiencedApi.report(props.interviewId)
}
onMounted(() =>
  load().catch((e) => {
    ui.fail(e)
    emit('close')
  }),
)
usePolling(load, { interval: 3000, when: () => d.value?.state === 'RUNNING' })

const r = computed(() => d.value.report)
const c = computed(() => d.value.report.content)
// 작업 한 건의 설명 글. what: "리포트를 만들지" / "메일을 보내지"
const failText = (j, what) => `${j.attempts}번 시도했지만 ${what} 못했습니다: ${j.error}`
const retryText = (j) => `${hm(j.nextRetryAt)}에 다시 시도합니다(${j.attempts + 1} / ${j.maxAttempts}번째).`
</script>

<template>
  <Modal title="면접 평가" max-width="1080px" @close="emit('close')">
    <div v-if="!d" class="space-y-2"><div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <div v-else class="space-y-4">
      <!-- 머리: 누구의 어느 면접인가 -->
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sunken text-[1rem] font-bold text-sub">{{ initials(d.applicant.name) }}</span>
          <div class="min-w-0">
            <p class="flex flex-wrap items-center gap-2 font-semibold">{{ d.applicant.name }}<TrackBadge track="EXPERIENCED" /><span class="text-[0.9rem] font-medium text-sub">{{ labelOf(APPLICANT_TYPE, d.applicant.applicantType) }} · {{ labelOf(INTERVIEW_TYPE, d.interviewType) }}</span></p>
            <p class="text-[0.86rem] tabular-nums text-faint">{{ d.applicant.applyDeptName }} · {{ d.applicant.applicantId }}</p>
          </div>
        </div>
        <StatusBadge :map="REPORT_STATE" :value="d.state" />
      </div>

      <!-- 흐름 한 줄: 면접 종료 → AI 리포트 → 메일 발송 -->
      <ol class="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-3" aria-label="진행">
        <li class="bg-surface px-3 py-2.5">
          <p class="label">1 · 면접 종료</p>
          <p class="text-[0.93rem] font-semibold tabular-nums">{{ mdhm(d.endedAt) }}</p>
          <p class="text-[0.82rem] text-faint">{{ d.startTime }} ~ {{ d.endTime }} · {{ d.room }}</p>
        </li>
        <li class="bg-surface px-3 py-2.5">
          <p class="label">2 · AI 리포트</p>
          <p class="flex items-center gap-2 text-[0.93rem] font-semibold"><StatusBadge :map="REPORT_JOB" :value="r.status" /><span v-if="r.doneAt" class="font-medium tabular-nums text-sub">{{ mdhm(r.doneAt) }}</span></p>
          <p class="text-[0.82rem] tabular-nums text-faint">{{ r.attempts ? `시도 ${r.attempts}번` : '아직 시작하지 않음' }}</p>
        </li>
        <li class="bg-surface px-3 py-2.5">
          <p class="label">3 · 메일 발송</p>
          <p class="text-[0.93rem] font-semibold tabular-nums">{{ d.mail.sent }} / {{ d.mail.total }}명 발송<span v-if="d.mail.failed" class="ml-2 text-bad">실패 {{ d.mail.failed }}</span></p>
          <p class="text-[0.82rem] text-faint">리포트가 만들어지면 보냅니다</p>
        </li>
      </ol>

      <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <!-- AI 리포트 -->
        <section class="min-w-0 rounded-md border border-line">
          <CardHead :icon="FileText" title="AI 리포트"><StatusBadge :map="REPORT_JOB" :value="r.status" /></CardHead>
          <div class="space-y-3 p-4">
            <p v-if="r.status === 'PENDING'" class="text-[0.9rem] text-sub">아직 만들기 시작하지 않았습니다.</p>
            <p v-else-if="r.status === 'RUNNING'" class="flex items-center gap-2 text-[0.93rem]"><RefreshCw :size="16" class="animate-spin text-brand" />리포트를 만드는 중입니다{{ r.attempts > 1 ? ` (${r.attempts}번째 시도)` : '' }}. 끝나면 이 화면이 저절로 바뀝니다.</p>
            <div v-else-if="r.status === 'RETRY'" class="flex items-start gap-2 rounded-md border border-warn bg-warn-soft p-3 text-[0.88rem] text-warn">
              <TriangleAlert :size="16" class="mt-0.5 shrink-0" />
              <span>{{ failText(r, '리포트를 만들지') }} {{ retryText(r) }}</span>
            </div>
            <div v-else-if="r.status === 'FAILED'" class="flex items-start gap-2 rounded-md border border-bad bg-bad-soft p-3 text-[0.88rem] text-bad">
              <TriangleAlert :size="16" class="mt-0.5 shrink-0" />
              <span>{{ failText(r, '리포트를 만들지') }} 더 시도하지 않습니다. 시스템 담당자에게 알려 주세요.</span>
            </div>

            <template v-if="c">
              <p class="text-[0.82rem] tabular-nums text-faint">{{ mdhm(r.doneAt) }}에 만듦 · {{ r.model }}<template v-if="r.attempts > 1"> · {{ r.attempts }}번째 시도에 만들어짐</template></p>
              <p class="text-[1.02rem] font-bold leading-snug">{{ c.headline }}</p>
              <div>
                <p class="label mb-1">전체 의견</p>
                <p class="text-[0.93rem] leading-relaxed">{{ c.overall }}</p>
              </div>
              <div>
                <p class="label mb-1">리포트 항목별 정리</p>
                <p class="mb-2 text-[0.82rem] text-faint">리포트 기준 · {{ agentLabel(d.agent) }}의 리포트 작성 · 리포트 항목 {{ c.items.length }}개</p>
                <ul class="divide-y divide-line rounded-md border border-line">
                  <li v-for="it in c.items" :key="it.name" class="space-y-1 px-3 py-2.5">
                    <p><b class="font-semibold">{{ it.name }}</b><span v-if="it.description" class="ml-2 text-[0.82rem] text-faint">{{ it.description }}</span></p>
                    <p v-if="it.good" class="flex gap-2 text-[0.9rem] leading-snug"><span class="w-[76px] shrink-0 font-semibold text-ok">잘 드러남</span><span>{{ it.good }}</span></p>
                    <p v-if="it.weak" class="flex gap-2 text-[0.9rem] leading-snug"><span class="w-[76px] shrink-0 font-semibold text-warn">미흡</span><span>{{ it.weak }}</span></p>
                    <p v-if="it.unknown" class="flex gap-2 text-[0.9rem] leading-snug"><span class="w-[76px] shrink-0 font-semibold text-faint">확인 안 됨</span><span>{{ it.unknown }}</span></p>
                    <p v-if="it.quote" class="flex gap-2 text-[0.86rem] leading-snug text-sub"><span class="w-[76px] shrink-0 font-semibold text-faint">근거</span><span>“{{ it.quote }}”</span></p>
                  </li>
                </ul>
              </div>
              <p class="flex gap-2 text-[0.78rem] leading-snug text-faint"><Info :size="14" class="mt-0.5 shrink-0" /><span>AI가 만든 참고 자료입니다. 점수나 등급은 매기지 않고, 합격 여부는 면접위원이 판단합니다.</span></p>
            </template>
          </div>
        </section>

        <!-- 메일 발송 -->
        <section class="rounded-md border border-line">
          <CardHead :icon="Mail" title="메일 발송"><span class="text-[0.86rem] tabular-nums text-faint">{{ d.mail.sent }} / {{ d.mail.total }}명</span></CardHead>
          <div class="space-y-3 p-4">
            <p class="text-[0.86rem] leading-relaxed text-sub">AI 리포트가 만들어지면 이 면접의 면접위원에게 한 통씩 보냅니다.</p>
            <ul class="divide-y divide-line rounded-md bg-sunken text-[0.88rem]">
              <li v-for="m in d.mails" :key="m.employeeNo" class="px-3 py-2.5">
                <p class="flex items-center justify-between gap-2"><b class="font-semibold">{{ m.name }}</b><StatusBadge :map="MAIL_JOB" :value="m.status" /></p>
                <p class="truncate text-[0.82rem] text-faint" :title="m.department">{{ m.department }} · {{ m.knoxId }}</p>
                <p v-if="m.status === 'SUCCEEDED'" class="mt-0.5 text-[0.82rem] tabular-nums text-sub">{{ mdhm(m.doneAt) }} 발송<template v-if="m.attempts > 1"> · {{ m.attempts }}번째 시도</template></p>
                <p v-else-if="m.status === 'RUNNING'" class="mt-0.5 text-[0.82rem] text-sub">보내는 중입니다{{ m.attempts > 1 ? ` (${m.attempts}번째 시도)` : '' }}.</p>
                <p v-else-if="m.status === 'RETRY'" class="mt-0.5 text-[0.82rem] leading-snug text-warn">{{ failText(m, '메일을 보내지') }} {{ retryText(m) }}</p>
                <p v-else-if="m.status === 'FAILED'" class="mt-0.5 text-[0.82rem] leading-snug text-bad">{{ failText(m, '메일을 보내지') }} 더 시도하지 않습니다.</p>
                <p v-else class="mt-0.5 text-[0.82rem] text-faint">리포트를 기다리는 중입니다.</p>
              </li>
            </ul>
            <p class="flex items-center gap-1.5 text-[0.78rem] leading-snug text-faint">실패 <ArrowRight :size="12" /> 자동으로 다시 시도 <ArrowRight :size="12" /> {{ r.maxAttempts }}번 모두 실패하면 ‘확인 필요’</p>
          </div>
        </section>
      </div>
    </div>
    <template #footer>
      <button class="btn" @click="emit('close')">닫기</button>
    </template>
  </Modal>
</template>

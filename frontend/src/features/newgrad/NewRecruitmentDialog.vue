<script setup>
// 신입 > 지원자 · 질문: "신규 채용" 단추를 누르면 뜨는 안내 창(2026-12-03 사용자 지시).
// 지금 목록에 있는 신입 지원자를 모두 지우고 새 채용의 지원자를 받게 목록을 비운다. 실제로 지우지 않고 지원자마다 삭제 유무(Y)와 삭제일(YYYYMMDD)을 적는다.
// 면접 일정(조 · 조의 지원자 · 조의 면접위원)도 함께 모두 지운다(같은 날 사용자 결정 "면접 위원 조 정보도 다 삭제"). 일정도 삭제 유무 · 삭제일을 적어 남긴다("표시일로 남기자").
// 새로 쓴 화면이다(개발팀 원본 · 기존 목업에 없다). 되돌릴 수 없는 일이라 확인 창(ConfirmDialog)으로 묻고, 경고는 왼쪽 세로선으로 적는다(새 문서 23절 3).
// 사용자가 말한 글은 "지원자의 정보가 삭제됩니다"이고, 나머지(유형별 인원, 함께 지워지는 것, 면접이 남은 지원자 경고)는 창을 채우려고 보탰다.
// info: 서버가 센 것(GET /new-grad/new-recruitment). submit: () => Promise. 지우는 일과 알림은 부모가 한다(끝나면 부모가 창을 닫는다).
import { ref } from 'vue'
import { CalendarDays, FileUser, ListChecks } from 'lucide-vue-next'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { md } from '@/lib/format.js'
import { APPLICANT_TYPE, labelOf } from '@/lib/labels.js'

const props = defineProps({
  info: { type: Object, required: true }, // { applicants, byType[{ applicantType, count }], scheduled, upcoming, lastInterviewDate, groups, interviewers }
  submit: { type: Function, required: true },
})
const emit = defineEmits(['close'])

const busy = ref(false)
async function go() {
  if (busy.value) return
  busy.value = true
  try {
    await props.submit()
  } catch {
    // 알림은 부모가 띄운다. 창은 그대로 둔다
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <ConfirmDialog title="신규 채용" :confirm-label="busy ? '지우는 중…' : `${info.applicants}명 지우고 시작`" danger :busy="busy" @confirm="go" @cancel="emit('close')">
    <div class="space-y-3.5">
      <p class="text-ink">지금 목록에 있는 신입 지원자 <b class="font-semibold">{{ info.applicants }}명</b>의 정보가 삭제됩니다. 목록이 비워지고, 새 채용의 지원자 파일을 올릴 수 있습니다.</p>

      <dl class="flex flex-wrap gap-y-1 rounded-md bg-sunken px-3.5 py-2.5" aria-label="지워지는 지원자">
        <div v-for="t in info.byType" :key="t.applicantType" class="flex items-baseline gap-1.5 border-l border-line px-4 first:border-0 first:pl-0">
          <dt class="text-[0.86rem] text-sub">{{ labelOf(APPLICANT_TYPE, t.applicantType) }}</dt>
          <dd class="text-[1.05rem] font-bold tabular-nums text-ink" :class="{ 'text-faint': !t.count }">{{ t.count }}명</dd>
        </div>
      </dl>

      <div>
        <p class="label mb-1.5">함께 지워지는 것</p>
        <ul class="space-y-1.5 text-[0.9rem]">
          <li class="flex gap-2"><FileUser :size="16" class="mt-[3px] shrink-0 text-faint" /><span><span class="text-ink">올린 지원자 정보 여덟 가지</span> · 기본사항, 학력, 과목, 어학 · 자격, 수상, 활동, 경력, 에세이</span></li>
          <li class="flex gap-2"><ListChecks :size="16" class="mt-[3px] shrink-0 text-faint" /><span class="text-ink">사전 리포트와 만들어 둔 면접 질문</span></li>
          <li v-if="info.groups" class="flex gap-2"><CalendarDays :size="16" class="mt-[3px] shrink-0 text-faint" /><span><span class="text-ink">면접 일정 전체</span> · 조 {{ info.groups }}개와 조에 넣어 둔 지원자 {{ info.scheduled }}명 · 면접위원 {{ info.interviewers }}명</span></li>
        </ul>
      </div>

      <p v-if="info.upcoming" class="border-l-2 border-warn pl-3 text-[0.9rem] text-ink" role="alert">
        면접이 아직 끝나지 않은 지원자가 <b class="font-semibold">{{ info.upcoming }}명</b> 있습니다<template v-if="info.lastInterviewDate">(마지막 면접일 {{ md(`${info.lastInterviewDate}T00:00:00`) }})</template>. 지우면 면접위원 화면에서도 바로 보이지 않습니다.
      </p>

      <p class="text-[0.82rem] leading-snug text-faint">지운 지원자와 면접 일정은 화면에서 되살릴 수 없습니다. 지원자와 면접 일정의 기록은 지운 날짜와 함께 남습니다.</p>
    </div>
  </ConfirmDialog>
</template>

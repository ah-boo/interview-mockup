<script setup>
// 신입 지원자 상세: 지원자 탭에서 지원자를 누르면 뜬다(질문 탭에서는 지금처럼 components/ApplicantQuestionDialog.vue).
// 2026-12-14 사용자 결정: 참고 목업(dsinterview-mockup-v4)의 "사전 리포트" 창을 참고해 고친다 → 시안 Ⓑ(두 칸 1240px) + 짝 모양 ①(확인할 점이 위, 그 아래 질문).
//   - 머리: 첫 글자 타일 + 이름 + 유형 배지 + 한 줄, 오른쪽에 지원자 탭의 상태 세 배지(사전 리포트 · 질문 · 면접 일정).
//   - 왼쪽 "지원자 정보 · 사전 리포트": 기본 정보 칸(지원부문 · 지원직군 · 전공계열 · 최종학력 + 면접 일정), 사전 리포트(한 줄 요약 · 핵심 · 이력 · 제외 항목).
//     사전 리포트의 "확인할 점"은 그리지 않는다(확인할 점은 질문마다 붙는다). "사전 리포트 다시 만들기"는 질문 탭 팝업과 같다(한 번 더 묻는다, 잠김, 만드는 중).
//   - 오른쪽 "확인할 점과 질문": 면접 종류 탭. 확인할 점 하나에 질문 하나(2026-12-14 사용자 결정 "확인할점은 질문유형을 근거로 만들어지면서 질문은 확인할점을 근거로").
//     확인할 점(제목 · 만든 질문 유형 배지 · 설명, 왼쪽 주황 세로선) 아래 회색 상자에 질문. 대체 질문 · 질문 유형 없이 만든 질문은 "확인할 점 없음".
//     읽기만 한다. "질문 탭에서 보기"를 누르면 질문 탭의 그 면접 종류로 간다(다시 만들기 · 고르기는 거기서).
// 가져온 것(참고 목업): 기본 정보 칸, 확인할 점의 면접 종류 탭 · 번호 · 제목 · 설명, 읽기 전용 질문과 질문 상세로 가는 단추.
// 가져오지 않은 것: 확인할 점의 노란 면(우리 규칙은 왼쪽 세로선), 근거 종류("자기소개서 연계형" 등. 질문 유형 이름을 단다), 적합도 지수 · 평가 가이드 · 예상 답변 유형(질문 상세에 있던 것).
// 2026-12-14 사용자 결정("1번으로 바꾸고 / 지원자정보에서 지원자 유형 항목은 빼자"):
//   - 두 칸을 칸마다 따로 내린다(넓은 화면, lg 이상). 내용이 길면 한쪽이 먼저 끝나 빈칸이 생기고, 이력을 보는 동안 확인할 점이 사라지기 때문이다.
//     두 칸의 높이는 팝업 높이에 맞춘다(88vh - 위아래 줄). 오른쪽은 면접 종류 탭과 결과 줄을 위에 두고 목록만 내린다. 지원자를 넘기거나 탭을 바꾸면 맨 위로 돌아간다.
//   - 지원자 정보에서 "지원자" · "유형" 칸을 뺐다(머리에 이름 · 접수번호 · 유형 배지가 있다).
// 이 부품은 서버를 부르지 않는다. 읽기와 다시 만들기는 부모(지원자 탭)가 한다.
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ChevronRight, ListChecks, Lock, RefreshCw, UserRound } from 'lucide-vue-next'
import Modal from '@/components/Modal.vue'
import BriefCard from '@/components/BriefCard.vue'
import CardHead from '@/components/CardHead.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { hm, initials, md } from '@/lib/format.js'
import { APPLICANT_QUESTION_STATE, APPLICANT_TYPE, BRIEF_STATE, QUESTION_RESULT, SCHEDULE_STATE, kindName, labelOf, toneOf } from '@/lib/labels.js'

const props = defineProps({
  detail: { type: Object, default: null }, // 지원자 팝업과 같은 모양 + briefState · scheduleState · schedules[{ interviewType, name, date, half, groupCode }]
  index: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  canPrev: Boolean,
  canNext: Boolean,
  busy: Boolean,
  firstType: { type: String, default: '' },
})
const emit = defineEmits(['close', 'prev', 'next', 'regenerate-brief', 'to-questions'])

const a = computed(() => props.detail?.applicant || null)
const sub = computed(() => (a.value ? `${a.value.applicantNo} · ${a.value.jobCategory} · ${a.value.applyDivision}` : ''))
// 질문의 상태: 모든 면접 종류가 만들기 전이면 "만들기 전"(지원자 탭의 칸과 같다)
const qState = computed(() => (props.detail?.interviews.length && props.detail.interviews.every((x) => x.status === 'NONE') ? 'NONE' : props.detail?.questionState))
const states = computed(() => [['사전 리포트', BRIEF_STATE, props.detail?.briefState], ['질문', APPLICANT_QUESTION_STATE, qState.value], ['면접 일정', SCHEDULE_STATE, props.detail?.scheduleState]].filter((x) => x[2]))
const scheduleText = (s) => (s.date ? `${md(`${s.date}T00:00:00`)}${s.half ? ` ${s.half}` : ''}${s.groupCode ? ` · ${s.groupCode}조` : ''}` : '일정 없음')
const basics = computed(() => (a.value ? [
  ['지원부문', a.value.applyDivision], ['지원직군', `${a.value.jobCategory}${a.value.jobGroup ? ` · ${a.value.jobGroup}` : ''}`], ['전공계열', a.value.majorField], ['최종학력', a.value.finalEducation],
] : []))

// 오른쪽: 면접 종류 탭
const type = ref('')
// 칸마다 따로 내리는 두 곳. 지원자를 넘기거나 탭을 바꾸면 맨 위로
const leftEl = ref(null)
const listEl = ref(null)
const toTop = (...els) => nextTick(() => els.forEach((e) => e.value && (e.value.scrollTop = 0)))
watch(type, () => toTop(listEl))
watch(() => props.detail?.applicant, (x, old) => {
  if (!x || (old && old.applicantNo === x.applicantNo)) return
  toTop(leftEl, listEl)
  type.value = (props.detail.interviews.find((i) => i.interviewType === props.firstType) || props.detail.interviews[0])?.interviewType || ''
  confirmingBrief.value = false
}, { immediate: true })
const set = computed(() => props.detail?.interviews.find((x) => x.interviewType === type.value) || null)

// 사전 리포트 다시 만들기(질문 탭 팝업과 같은 규칙)
const briefRunning = computed(() => !!props.detail?.briefInfo?.running)
const briefLocked = computed(() => !!a.value?.closed || !!props.detail?.briefInfo?.locked)
const briefSide = computed(() => {
  const b = props.detail?.briefInfo
  return b?.regeneratedAt ? `${md(b.regeneratedAt)} ${hm(b.regeneratedAt)} 다시 만듦` : ''
})
const confirmingBrief = ref(false)
function regenerateBrief() {
  if (!confirmingBrief.value) return (confirmingBrief.value = true)
  confirmingBrief.value = false
  emit('regenerate-brief')
}
// 질문이 없을 때의 글
const emptyText = computed(() => {
  const s = set.value
  if (!s) return ''
  if (s.status === 'RUNNING') return '질문을 만드는 중입니다. 끝나면 저절로 바뀝니다.'
  return s.reason || '아직 만든 질문이 없습니다.'
})
</script>

<template>
  <Modal title="지원자 상세" max-width="1240px" @close="emit('close')">
    <div class="mb-3 flex items-center gap-2">
      <button type="button" class="btn btn-sm" :disabled="!canPrev" @click="emit('prev')"><ArrowLeft :size="15" />이전 지원자</button>
      <span class="text-[0.86rem] tabular-nums text-faint">{{ index + 1 }} / {{ total }}</span>
      <button type="button" class="btn btn-sm" :disabled="!canNext" @click="emit('next')">다음 지원자<ArrowRight :size="15" /></button>
      <span v-if="a?.closed" class="ml-auto flex items-center gap-1.5 text-[0.86rem] font-semibold text-faint"><Lock :size="14" />면접일({{ md(`${a.lastInterviewDate}T00:00:00`) }})이 지나 고칠 수 없습니다</span>
    </div>

    <div v-if="!detail" class="space-y-2"><div v-for="n in 5" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <div v-else class="space-y-4">
      <!-- 머리: 지원자 상세의 머리(첫 글자 타일 + 이름 + 배지)와 지원자 탭의 상태 세 칸 -->
      <div class="flex flex-wrap items-center gap-3">
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sunken text-[1rem] font-bold text-sub">{{ initials(a.name) }}</span>
        <div class="min-w-0 flex-1">
          <p class="flex flex-wrap items-center gap-2 font-semibold">{{ a.name }}<span class="badge tone-neutral">{{ labelOf(APPLICANT_TYPE, a.applicantType, '유형 없음') }}</span></p>
          <p class="truncate text-[0.84rem] tabular-nums text-faint" :title="sub">{{ sub }}</p>
        </div>
        <span class="flex flex-wrap items-center gap-1.5 text-[0.84rem] text-faint">
          <template v-for="[label, map, v] in states" :key="label">{{ label }}<span class="badge mr-1.5" :class="`tone-${toneOf(map, v)}`">{{ labelOf(map, v) }}</span></template>
        </span>
      </div>

      <!-- 넓은 화면에서는 두 칸의 높이를 팝업에 맞추고 칸마다 따로 내린다 -->
      <div class="grid items-start gap-4 lg:h-[calc(88vh-256px)] lg:grid-cols-2 lg:items-stretch">
        <!-- 왼쪽: 지원자 정보 · 사전 리포트 -->
        <div ref="leftEl" class="flex min-w-0 flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <section class="card shrink-0">
            <CardHead :icon="UserRound" title="지원자 정보" />
            <div class="p-4">
              <dl class="grid grid-cols-2 rounded-md border border-line">
                <div v-for="[k, v] in basics" :key="k" class="min-w-0 px-3 py-2">
                  <dt class="text-[0.8rem] text-faint">{{ k }}</dt>
                  <dd class="truncate font-semibold" :title="v">{{ v }}</dd>
                </div>
                <div class="col-span-2 border-t border-line px-3 py-2">
                  <dt class="text-[0.8rem] text-faint">면접 일정</dt>
                  <dd class="flex flex-wrap gap-x-4 font-semibold tabular-nums">
                    <span v-for="s in detail.schedules || []" :key="s.interviewType" :class="s.date ? '' : 'font-normal text-faint'">{{ s.name }} {{ scheduleText(s) }}</span>
                  </dd>
                </div>
              </dl>
            </div>
          </section>
          <BriefCard class="shrink-0" :name="a.name" person="none" no-checks :brief="detail.brief" :loading="briefRunning" ready>
            <template #side>
              <span class="flex min-w-0 items-center gap-2">
                <span v-if="briefRunning" class="flex items-center gap-1.5 text-[0.86rem] text-sub"><RefreshCw :size="14" class="animate-spin text-brand" />다시 만드는 중입니다</span>
                <template v-else>
                  <span v-if="briefSide" class="truncate text-[0.84rem] tabular-nums text-faint">{{ briefSide }}</span>
                  <span v-if="briefLocked" class="flex shrink-0 items-center gap-1 text-[0.84rem] font-semibold text-faint" title="면접일부터는 사전 리포트를 다시 만들 수 없습니다"><Lock :size="13" />잠김</span>
                  <button v-else-if="!confirmingBrief" type="button" class="btn btn-sm shrink-0" :disabled="busy" title="사전 리포트만 새로 만듭니다. 확인할 점과 질문은 그대로 둡니다" @click="regenerateBrief"><RefreshCw :size="14" />사전 리포트 다시 만들기</button>
                </template>
              </span>
            </template>
            <template v-if="confirmingBrief && !briefRunning" #notice>
              <div class="flex flex-wrap items-center gap-2 border-b border-l-2 border-line border-l-warn px-4 py-2.5 text-[0.88rem] text-warn" role="alert">
                <span class="min-w-0 flex-1 font-medium">사전 리포트를 새로 만듭니다. 확인할 점과 질문은 그대로 둡니다. 되돌릴 수 없습니다.</span>
                <button type="button" class="btn btn-sm" @click="confirmingBrief = false">취소</button>
                <button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="regenerateBrief">다시 만들기</button>
              </div>
            </template>
          </BriefCard>
        </div>

        <!-- 오른쪽: 확인할 점과 질문(읽기만) -->
        <section class="card flex min-w-0 flex-col lg:min-h-0">
          <CardHead :icon="ListChecks" title="확인할 점과 질문" />
          <div class="space-y-3 px-4 pt-4">
            <nav class="flex border-b border-line" role="tablist" aria-label="면접 종류">
              <button v-for="x in detail.interviews" :key="x.interviewType" type="button" role="tab" class="tab" :class="{ 'tab-on': type === x.interviewType }" :aria-selected="type === x.interviewType" @click="type = x.interviewType">
                {{ kindName(x.interviewType, x.interviewTypeName) }}<span class="text-[0.82rem] font-medium tabular-nums" :class="x.check ? 'text-bad' : 'text-faint'">{{ x.check ? '확인 필요' : `질문 ${x.questions.length}` }}</span>
              </button>
            </nav>
            <template v-if="set">
              <div class="flex flex-wrap items-center gap-2">
                <StatusBadge :map="QUESTION_RESULT" :value="set.status" />
                <span v-if="set.questions.length" class="text-[0.84rem] text-faint">확인할 점 하나에 질문 하나</span>
                <button type="button" class="btn btn-sm ml-auto" title="질문 탭에서 이 면접 종류의 질문을 보고 다시 만듭니다" @click="emit('to-questions', set.interviewType)">질문 탭에서 보기<ChevronRight :size="15" /></button>
              </div>
            </template>
          </div>
          <div v-if="set" ref="listEl" class="space-y-3 p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
              <ol v-if="set.questions.length" class="space-y-3">
                <li v-for="(q, i) in set.questions" :key="q.id" class="flex gap-3">
                  <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.82rem] font-bold tabular-nums text-sub">{{ i + 1 }}</span>
                  <div class="min-w-0 flex-1 space-y-1.5">
                    <div v-if="q.checkPoint" class="border-l-2 border-warn pl-3">
                      <p class="flex flex-wrap items-center gap-2 font-semibold leading-snug">{{ q.checkPoint.title }}<span class="badge tone-neutral">{{ q.typeName }}</span></p>
                      <p class="mt-0.5 text-[0.86rem] leading-snug text-sub">{{ q.checkPoint.detail }}</p>
                    </div>
                    <p v-else class="flex flex-wrap items-center gap-2 text-[0.86rem] text-faint">확인할 점 없음<span v-if="q.fallback" class="badge tone-warn">대체 질문</span><span v-else class="badge tone-neutral">{{ q.typeName }}</span></p>
                    <div class="rounded-md bg-sunken px-3 py-2">
                      <p class="text-[0.78rem] text-faint">질문</p>
                      <p class="text-[0.92rem] font-medium leading-snug">{{ q.text }}</p>
                    </div>
                  </div>
                </li>
              </ol>
              <p v-else class="rounded-md bg-sunken p-3 text-[0.88rem] leading-snug text-sub">{{ emptyText }}</p>
              <p class="text-[0.8rem] leading-snug text-faint">확인할 점은 에이전트의 질문 유형으로 만들고, 질문은 확인할 점 하나에 하나씩 만듭니다. 확인할 점이 모자라면 대체 질문을 넣습니다. 여기서는 읽기만 합니다. 다시 만드는 것은 질문 탭에서 합니다.</p>
          </div>
        </section>
      </div>
    </div>

    <template #footer>
      <button type="button" class="btn" @click="emit('close')">닫기</button>
    </template>
  </Modal>
</template>

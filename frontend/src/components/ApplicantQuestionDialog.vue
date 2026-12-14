<script setup>
// 지원자 팝업: 지원자 한 명의 사전 리포트와 만들어진 면접 질문을 나란히 본다. 관리자의 신입 · 경력 지원자 · 질문 탭이 같이 쓴다.
// 가져온 곳: 기존 목업의 "면접자 팝업" 가운데 질문 탭(면접 고르기, 생성 결과 안내, 질문 목록, 다시 만들기)과 넘기기(이전 / 다음).
// 모양은 면접위원의 경력 사전 리포트 화면과 같게 했다(왼쪽 사전 리포트 카드 + 오른쪽 질문).
// 사전 리포트와 질문의 폭은 4 : 6 이다(2026-11-27 사용자 결정 "4대 6으로 가자". 처음에는 사전 리포트가 380px 고정이었고 "비율이 작아"라는 지적을 받았다). 팝업의 폭도 1120px 에서 1240px 로 넓혔다.
// 바꾼 것: 지원서 · 일정 · 평가 탭이 없다(요청이 사전 리포트와 질문이다. 평가는 4차 미팅에서 뺐다). 페르소나 고르기가 없다.
// 질문 다시 만들기(2026-12-09 사용자 결정 "없애기": "전체 다시 만들기" 단추를 없앴다. 2026-12-03의 "전체 다시 만들기는 유지하고 …"를 바꿨다).
//   - 정상인 면접 종류: 체크 칸으로 골라 다시 만든다. 모두 바꾸려면 "전체 선택" 뒤 "고른 질문 다시 만들기".
//   - 질문이 없는 면접 종류(실패 · 만들기 전): "질문 만들기"(묻지 않는다).
//   - 질문은 있지만 확인이 필요한 면접 종류(개수 부족 · 대체 질문): "질문 다시 만들기"(그 면접 종류의 질문을 모두 지우고 새로 만든다. 한 번 더 묻는다).
//     체크 칸은 있는 질문을 바꿀 뿐 모자란 질문을 채우지 못해 이 단추를 남겼다.
//   세 길 모두 질문만 만들고 사전 리포트는 그대로 둔다.
//   - 고른 질문 다시 만들기: 질문 · 예상 꼬리 질문을 골라 그것만 새로 만든다. 질문을 고르면 그 꼬리 질문도 함께다. 고르지 않은 질문과 사전 리포트는 그대로 둔다.
//     고르는 줄은 목록 위에 붙어 있고(sticky), 누르면 한 번 더 묻는다. 만드는 동안(partialRunning) 고른 것에만 "다시 만드는 중"을, 끝나면 "다시 만듦"을 붙인다.
// 경력은 오른쪽 카드에서 "면접 질문" / "첨부파일"을 바꿔 본다(2026-11-27 사용자 요청: 첨부파일의 글자가 제대로 추출됐는지 보고 다시 추출한다. components/AttachmentList.vue).
//   detail.attachments 가 있을 때만 그 스위치가 나온다(신입은 엑셀로 올리므로 첨부파일이 없다).
//   실패한 첨부파일 없이 만든 질문에는 "첨부파일 없이 만듦"을 표시하고, 다시 추출이 끝나면 사전 리포트와 질문을 서버가 저절로 다시 만든다(2026-12-05 사용자 결정. 전의 "질문을 다시 만들까요?" 띠는 뺐다).
// 사전 리포트와 질문은 따로 다시 만든다(2026-12-09 사용자 결정 "사전 리포트 와 질문 다시 만들기를 나누는게 좋지 않을까?" → 시안 가운데 "1안으로 만들고". 2026-11-27의 "함께 다시 만든다"를 바꿨다. 신입 · 경력 공통).
//   - 사전 리포트 카드의 머리 오른쪽 "사전 리포트 다시 만들기": 사전 리포트만 새로 만든다. 누르면 카드 머리 아래에서 한 번 더 묻는다. 질문은 그대로 둔다.
//     면접일이 된(잠긴) 면접 종류가 하나라도 있거나 면접일이 지난 지원자면 단추 대신 "잠김"을 보인다(detail.briefInfo.locked). 만드는 동안(briefInfo.running) 카드는 뼈대만 보인다.
//   - 사전 리포트를 다시 만든 뒤에도 질문은 그 전의 사전 리포트로 만든 것이다. 그 면접 종류에 한 줄로 알린다(interviews[].briefChanged). 질문을 저절로 바꾸지 않는다.
//   - 줄의 "다시 만들기" · 한꺼번에 다시 만들기 · 다시 추출 뒤의 자동 생성은 전처럼 사전 리포트와 질문을 함께 만든다.
//   다시 만든 때는 사전 리포트 카드의 머리 오른쪽에 적는다(detail.briefInfo.regeneratedAt).
// 면접일이 지난 지원자(detail.applicant.closed)는 정보를 고칠 수 없다(2026-11-27 사용자 결정). 넘기는 줄 오른쪽에 자물쇠와 "면접일(…)이 지나 고칠 수 없습니다"를 보이고, 첨부파일의 "다시 추출"이 없다.
//   질문 다시 만들기는 그보다 먼저 면접 당일부터 잠긴다(면접 종류마다의 locked). 다만 면접 당일에 질문이 하나도 없으면 잠기지 않는다(2026-11-30. 서버가 정한다).
// 이 부품은 서버를 부르지 않는다. 읽기와 다시 만들기 · 다시 추출은 부모(탭)가 하고 결과를 detail 로 내려 준다.
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, ListChecks, Lock, Paperclip, RefreshCw } from 'lucide-vue-next'
import Modal from '@/components/Modal.vue'
import BriefCard from '@/components/BriefCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import PreparedQuestionList from '@/components/PreparedQuestionList.vue'
import AttachmentList from '@/components/AttachmentList.vue'
import { hm, md, mdhm } from '@/lib/format.js'
import { APPLICANT_TYPE, QUESTION_RESULT, agentLabel, kindName, labelOf } from '@/lib/labels.js'

const props = defineProps({
  // { applicant, brief, interviews[{ interviewType, agent, status, reason, target, locked, interviewDate, generatedAt, round, regeneratedBy, check, questions[], missingAttachments[], changedAttachments[] }],
  //   attachments?[첨부파일마다 추출 결과와 뽑힌 글. 경력만] } | null(읽는 중)
  detail: { type: Object, default: null },
  sub: { type: String, default: '' }, // 이름 아래 한 줄(번호 · 직군 등. 구분마다 달라 부모가 만든다)
  index: { type: Number, default: 0 }, // 목록에서 몇 번째인가(0부터)
  total: { type: Number, default: 0 },
  canPrev: Boolean,
  canNext: Boolean,
  busy: Boolean, // 다시 만들기를 요청하는 중
  firstType: { type: String, default: '' }, // 처음 보일 면접 종류(신입 질문 탭에서 고른 면접 종류. 2026-12-14). 없으면 확인이 필요한 면접 종류부터
})
const emit = defineEmits(['close', 'prev', 'next', 'regenerate', 'regenerate-picked', 'regenerate-brief', 'reextract'])
// (2026-12-03 사용자 지시) 고른 질문만 다시 만들기: 고른 질문 id 와 "질문 id#f순번"(예상 꼬리 질문)
const picked = ref([])
const confirmingPick = ref(false)

const type = ref('PERSONALITY')
const confirming = ref(false)
// 오른쪽 카드에서 볼 것: 면접 질문 / 첨부파일(경력만)
const panel = ref('questions')
const files = computed(() => props.detail?.attachments || null)
const fileCheck = computed(() => (files.value || []).filter((f) => f.check).length)
// 사전 리포트 카드의 머리 오른쪽: 다시 만든 때와 "사전 리포트 다시 만들기"(2026-12-09)
const briefSide = computed(() => {
  const b = props.detail?.briefInfo
  return b?.regeneratedAt ? `${md(b.regeneratedAt)} ${hm(b.regeneratedAt)} 다시 만듦` : ''
})
const briefRunning = computed(() => !!props.detail?.briefInfo?.running)
const briefLocked = computed(() => !!props.detail?.applicant.closed || !!props.detail?.briefInfo?.locked)
const confirmingBrief = ref(false)
function regenerateBrief() {
  if (!confirmingBrief.value) return (confirmingBrief.value = true)
  confirmingBrief.value = false
  emit('regenerate-brief')
}
// 첨부파일을 다시 추출한 뒤 사전 리포트를 아직 다시 만들지 않았는가(경력)
const ownerId = computed(() => props.detail?.applicant.applicantNo || props.detail?.applicant.applicantId || '')
// 지원자가 바뀌면 확인이 필요한 면접 종류부터 보여 준다
watch(() => props.detail?.applicant, (a, old) => {
  if (!a || (old && (old.applicantNo || old.applicantId) === (a.applicantNo || a.applicantId))) return
  type.value = (props.detail.interviews.find((x) => x.interviewType === props.firstType) || props.detail.interviews.find((x) => x.check) || props.detail.interviews[0]).interviewType
  confirming.value = false
  confirmingBrief.value = false
  picked.value = []
  confirmingPick.value = false
  // 질문은 괜찮고 첨부파일에만 확인할 것이 있으면 첨부파일부터 보여 준다
  panel.value = files.value && fileCheck.value && !props.detail.interviews.some((x) => x.check) ? 'attachments' : 'questions'
}, { immediate: true })
watch(type, () => {
  confirming.value = false
  picked.value = []
  confirmingPick.value = false
})

const set = computed(() => props.detail?.interviews.find((x) => x.interviewType === type.value) || null)
const running = computed(() => set.value?.status === 'RUNNING')
const canRegen = computed(() => !!set.value?.agent?.enabled && !set.value.locked)
// 면접 종류의 질문을 통째로 만드는 단추는 질문이 없거나 확인이 필요할 때만 보인다(2026-12-09 사용자 결정 "없애기". 정상이면 체크 칸으로 고른다)
const wholeRegen = computed(() => !!set.value && (!set.value.questions.length || !!set.value.check))
const meta = computed(() => {
  const s = set.value
  if (!s || !s.generatedAt) return ''
  const head = `질문 ${s.questions.length}개 · ${mdhm(s.generatedAt)}에 ${s.round ? `다시 만듦${s.regeneratedBy ? `(${s.regeneratedBy})` : ''}` : '만듦'}`
  if (!s.partialAt) return head
  // 같은 날이면 시각만 적는다(한 줄에 들어가게). 무엇을 다시 만들었는지는 질문 옆의 "다시 만듦"으로 본다
  const at = s.partialAt.slice(0, 10) === s.generatedAt.slice(0, 10) ? hm(s.partialAt) : mdhm(s.partialAt)
  return `${head} · ${at}에 ${s.partialMains + s.partialFollows}개 다시 만듦(${s.partialBy})`
})
// 고르기: 질문을 다시 만들 수 있고, 만드는 중이 아니고, 질문이 있을 때
const partialRunning = computed(() => !!set.value?.partialRunning)
const pickable = computed(() => canRegen.value && !running.value && !partialRunning.value && !confirming.value && !!set.value?.questions.length)
const pickedMains = computed(() => picked.value.filter((k) => !k.includes('#f')))
const pickedFollows = computed(() => {
  const own = picked.value.filter((k) => k.includes('#f')).length
  const withMain = (set.value?.questions || []).filter((q) => pickedMains.value.includes(q.id)).reduce((n, q) => n + q.followUps.length, 0)
  return own + withMain
})
const allPicked = computed(() => !!set.value?.questions.length && pickedMains.value.length === set.value.questions.length)
const pickedLabel = computed(() => [pickedMains.value.length ? `질문 ${pickedMains.value.length}개` : '', pickedFollows.value ? `꼬리 질문 ${pickedFollows.value}개` : ''].filter(Boolean).join(' · '))
const toggleAll = () => (picked.value = allPicked.value ? [] : set.value.questions.map((q) => q.id))
function regeneratePicked() {
  if (!confirmingPick.value) return (confirmingPick.value = true)
  emit('regenerate-picked', { interviewType: type.value, questionIds: [...picked.value] })
  confirmingPick.value = false
  picked.value = []
}
// 처음 만들 때 같이 만드는 다른 면접 종류: 질문이 하나도 없고 만들 수 있는 것(2026-11-30 사용자 결정 "한 지원자당 직무, 인성을 같이").
// 이미 질문이 있는 면접 종류는 건드리지 않는다(지워지는 질문이 없어 묻지 않고 만든다)
const emptyOthers = computed(() => (props.detail?.interviews || []).filter((x) => x.interviewType !== type.value && x.agent?.enabled && !x.locked && x.status !== 'RUNNING' && x.status !== 'SKIPPED' && !x.questions.length))
const withOthers = computed(() => (set.value && !set.value.questions.length ? emptyOthers.value : []))
const othersLabel = computed(() => withOthers.value.map((x) => kindName(x.interviewType, x.interviewTypeName)).join(' · '))
function regenerate() {
  confirmingPick.value = false
  // 지워지는 질문이 있으면 한 번 더 묻는다
  if (set.value.questions.length && !confirming.value) return (confirming.value = true)
  confirming.value = false
  // 보고 있는 면접 종류를 먼저, 질문이 없는 다른 면접 종류를 그 뒤에 차례로 만든다
  emit('regenerate', withOthers.value.length ? [type.value, ...withOthers.value.map((x) => x.interviewType)] : type.value)
}
</script>

<template>
  <Modal title="지원자" max-width="1240px" @close="emit('close')">
    <div class="mb-3 flex items-center gap-2">
      <button type="button" class="btn btn-sm" :disabled="!canPrev" @click="emit('prev')"><ArrowLeft :size="15" />이전 지원자</button>
      <span class="text-[0.86rem] tabular-nums text-faint">{{ index + 1 }} / {{ total }}</span>
      <button type="button" class="btn btn-sm" :disabled="!canNext" @click="emit('next')">다음 지원자<ArrowRight :size="15" /></button>
      <span v-if="detail?.applicant.closed" class="ml-auto flex items-center gap-1.5 text-[0.86rem] font-semibold text-faint"><Lock :size="14" />면접일({{ md(`${detail.applicant.lastInterviewDate}T00:00:00`) }})이 지나 고칠 수 없습니다</span>
    </div>

    <div v-if="!detail" class="space-y-2"><div v-for="n in 5" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <div v-else class="grid items-start gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
      <BriefCard :name="detail.applicant.name" :badge="labelOf(APPLICANT_TYPE, detail.applicant.applicantType, '유형 없음')" :sub="sub" :brief="detail.brief" :loading="briefRunning" ready>
        <template #side>
          <span class="flex min-w-0 items-center gap-2">
            <span v-if="briefRunning" class="flex items-center gap-1.5 text-[0.86rem] text-sub"><RefreshCw :size="14" class="animate-spin text-brand" />다시 만드는 중입니다</span>
            <template v-else>
              <span v-if="briefSide" class="truncate text-[0.84rem] tabular-nums text-faint" :title="detail.briefInfo.regeneratedBy ? `${briefSide}(${detail.briefInfo.regeneratedBy})` : briefSide">{{ briefSide }}</span>
              <span v-if="briefLocked" class="flex shrink-0 items-center gap-1 text-[0.84rem] font-semibold text-faint" :title="detail.briefInfo?.lockedDate ? `면접일(${md(`${detail.briefInfo.lockedDate}T00:00:00`)})부터는 사전 리포트를 다시 만들 수 없습니다` : '면접일이 지나 다시 만들 수 없습니다'"><Lock :size="13" />잠김</span>
              <button v-else-if="!confirmingBrief" type="button" class="btn btn-sm shrink-0" :disabled="busy" title="사전 리포트만 새로 만듭니다. 질문은 그대로 둡니다" @click="regenerateBrief"><RefreshCw :size="14" />사전 리포트 다시 만들기</button>
            </template>
          </span>
        </template>
        <!-- 사전 리포트를 덮어쓰므로 한 번 더 묻는다(질문 쪽의 묻는 줄과 같은 모양) -->
        <template v-if="confirmingBrief && !briefRunning" #notice>
          <div class="flex flex-wrap items-center gap-2 border-b border-l-2 border-line border-l-warn px-4 py-2.5 text-[0.88rem] text-warn" role="alert">
            <span class="min-w-0 flex-1 font-medium">사전 리포트를 새로 만듭니다. 질문은 그대로 둡니다. 되돌릴 수 없습니다.</span>
            <button type="button" class="btn btn-sm" @click="confirmingBrief = false">취소</button>
            <button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="regenerateBrief">다시 만들기</button>
          </div>
        </template>
      </BriefCard>

      <section class="card min-w-0">
        <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
          <!-- 첨부파일이 있는 구분(경력)에서는 제목 자리에 스위치를 둔다 -->
          <span v-if="files" class="flex items-center gap-0.5 rounded-md bg-sunken p-1" role="radiogroup" aria-label="볼 것">
            <button type="button" role="radio" :aria-checked="panel === 'questions'" class="flex h-7 items-center gap-1.5 rounded px-2.5 text-[0.86rem] font-semibold transition" :class="panel === 'questions' ? 'bg-surface text-ink shadow-card' : 'text-sub hover:text-ink'" @click="panel = 'questions'"><ListChecks :size="14" />면접 질문</button>
            <button type="button" role="radio" :aria-checked="panel === 'attachments'" class="flex h-7 items-center gap-1.5 rounded px-2.5 text-[0.86rem] font-semibold transition" :class="panel === 'attachments' ? 'bg-surface text-ink shadow-card' : 'text-sub hover:text-ink'" @click="panel = 'attachments'">
              <Paperclip :size="14" />첨부파일 <span class="tabular-nums">{{ files.length }}</span><span v-if="fileCheck" class="text-[0.78rem] font-semibold text-bad">확인 필요 {{ fileCheck }}</span>
            </button>
          </span>
          <h2 v-else class="h-sec flex items-center gap-2 px-1"><ListChecks :size="17" class="text-brand" />면접 질문</h2>
          <span v-if="panel === 'attachments'" class="ml-auto pr-1 text-[0.84rem] text-faint">파일을 누르면 추출된 글이 보입니다</span>
          <div v-else class="ml-1 flex items-center border-l border-line pl-2" role="tablist" aria-label="면접 종류">
            <button v-for="x in detail.interviews" :key="x.interviewType" type="button" class="tab h-9" :class="{ 'tab-on': type === x.interviewType }" role="tab" :aria-selected="type === x.interviewType" @click="type = x.interviewType">
              {{ kindName(x.interviewType, x.interviewTypeName) }}<span v-if="x.check" class="text-[0.78rem] font-semibold text-bad">확인 필요</span>
            </button>
          </div>
        </div>

        <!-- 첨부파일: 추출 결과와 뽑힌 글, 다시 추출 -->
        <template v-if="panel === 'attachments'">
          <p class="border-b border-line px-4 py-2 text-[0.82rem] leading-snug text-faint">다시 추출이 끝나면 사전 리포트와 질문을 저절로 다시 만듭니다. 면접일이 지난 면접 종류는 다시 만들지 않습니다.</p>
          <AttachmentList :files="files" :owner="ownerId" :busy="busy" @reextract="emit('reextract', $event)" />
        </template>
        <template v-else>
        <!-- 생성 결과 한 줄 -->
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line px-4 py-2.5 text-[0.88rem]">
          <StatusBadge :map="QUESTION_RESULT" :value="set.status" />
          <span v-if="set.missingAttachments?.length && !running" class="badge tone-warn" :title="`추출에 실패한 첨부파일(${set.missingAttachments.join(', ')}) 없이 나머지 정보로 만든 질문입니다.`">첨부파일 없이 만듦</span>
          <span v-if="running" class="flex items-center gap-1.5 text-sub"><RefreshCw :size="14" class="animate-spin text-brand" />질문을 만드는 중입니다. 끝나면 저절로 바뀝니다.</span>
          <span v-else-if="partialRunning" class="flex items-center gap-1.5 text-sub"><RefreshCw :size="14" class="animate-spin text-brand" />고른 질문을 다시 만드는 중입니다. 끝나면 저절로 바뀝니다.</span>
          <template v-else>
            <span v-if="set.reason" class="min-w-0" :class="set.status === 'FAILED' ? 'text-bad' : 'text-sub'">{{ set.reason }}</span>
            <span v-if="meta" class="tabular-nums text-faint">{{ meta }}</span>
          </template>
          <span v-if="set.locked" class="ml-auto flex items-center gap-1 text-[0.84rem] font-semibold text-faint"><Lock :size="13" />잠김</span>
          <button v-else-if="canRegen && wholeRegen && !confirming && !running && !partialRunning" type="button" class="btn btn-primary btn-sm ml-auto" :disabled="busy || running" :title="othersLabel ? `${kindName(type, set.interviewTypeName)} 질문을 만들고, 질문이 없는 ${othersLabel} 질문도 이어서 만듭니다` : undefined" @click="regenerate"><RefreshCw :size="14" />{{ set.questions.length ? '질문 다시 만들기' : othersLabel ? `질문 만들기 (${kindName(type, set.interviewTypeName)} · ${othersLabel})` : '질문 만들기' }}</button>
        </div>
        <!-- 지워지는 질문이 있을 때 한 번 더 묻는다 -->
        <div v-if="confirming" class="flex flex-wrap items-center gap-2 border-b border-l-2 border-line border-l-warn px-4 py-2.5 text-[0.88rem] text-warn">
          <span class="min-w-0 flex-1 font-medium">{{ kindName(type, set.interviewTypeName) }} 질문 {{ set.questions.length }}개를 지우고 새로 만듭니다. 사전 리포트는 그대로 둡니다. 되돌릴 수 없습니다.</span>
          <button type="button" class="btn btn-sm" @click="confirming = false">취소</button>
          <button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="regenerate">지우고 다시 만들기</button>
        </div>
        <p v-if="set.missingAttachments?.length && !running" class="border-b border-line px-4 py-2 text-[0.82rem] leading-snug text-warn">추출에 실패한 첨부파일({{ set.missingAttachments.join(', ') }}) 없이 나머지 정보로 만든 질문입니다.<template v-if="!set.locked && canRegen"> 첨부파일에서 다시 추출한 뒤 질문을 다시 만들 수 있습니다.</template></p>
        <p v-if="set.briefChanged && !running && !partialRunning" class="border-b border-line px-4 py-2 text-[0.82rem] leading-snug text-warn">사전 리포트를 다시 만들기 전에 만든 질문이 있습니다.<template v-if="!set.locked && canRegen"> 새 사전 리포트로 만들려면 전체 선택 뒤 고른 질문 다시 만들기를 눌러 주세요.</template></p>
        <p v-if="set.locked" class="border-b border-line px-4 py-2 text-[0.82rem] leading-snug text-faint">면접일({{ set.interviewDate ? md(`${set.interviewDate}T00:00:00`) : '오늘' }})부터는 질문을 다시 만들 수 없습니다. 면접에 쓴 질문을 기록으로 그대로 둡니다.</p>
        <p v-else-if="set.agent && set.questions.length" class="border-b border-line px-4 py-2 text-[0.82rem] text-faint">{{ agentLabel(set.agent) }} 에이전트의 질문 유형으로 만든 질문입니다. 마음에 들지 않는 질문을 골라 다시 만들 수 있습니다. 모두 바꾸려면 전체 선택을 누르세요. 사전 리포트는 그대로 둡니다.</p>

        <EmptyState v-if="!set.agent" title="맞는 면접 종류가 없습니다" hint="이 지원자의 유형에 맞는 면접 종류를 찾지 못했습니다.">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <EmptyState v-else-if="set.status === 'SKIPPED'" title="이 면접 종류는 사용하지 않습니다" hint="면접 종류의 사용 여부가 N이라 질문을 만들지 않습니다.">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <div v-else-if="running" class="space-y-2 p-4"><div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-md bg-sunken" /></div>
        <EmptyState v-else-if="set.status === 'NONE'" title="아직 이 지원자의 질문을 만들지 않았습니다" :hint="set.locked ? '면접일이 지나 만들 수 없습니다.' : canRegen ? `지금 만들려면 ‘질문 만들기’를 눌러 주세요.${othersLabel ? ` 질문이 없는 ${othersLabel} 질문도 함께 만듭니다.` : ''} 누르지 않으면 다음 자동 생성 때 만들어집니다.` : '다음 자동 생성 때 만들어집니다.'">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <EmptyState v-else-if="!set.questions.length" title="질문을 만들지 못했습니다" :hint="`${set.reason} ${set.locked ? '' : `‘질문 만들기’를 눌러 다시 만들어 주세요.${othersLabel ? ` 질문이 없는 ${othersLabel} 질문도 함께 만듭니다.` : ''}`}`">
          <template #icon><ListChecks :size="22" /></template>
        </EmptyState>
        <template v-else>
          <!-- 고른 질문만 다시 만들기: 고르는 줄과 한 번 더 묻는 줄 -->
          <div v-if="pickable && !confirmingPick" class="sticky top-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-sunken px-4 py-2 text-[0.86rem]">
            <label class="flex items-center gap-2 font-semibold text-ink"><input type="checkbox" class="h-4 w-4 accent-[rgb(var(--brand))]" :checked="allPicked" :indeterminate.prop="!!picked.length && !allPicked" :disabled="busy" @change="toggleAll" />전체 선택</label>
            <span :class="picked.length ? 'font-semibold text-brand' : 'text-faint'">{{ picked.length ? `${pickedLabel} 골랐습니다` : '다시 만들 질문이나 꼬리 질문을 고르세요' }}</span>
            <button v-if="picked.length" type="button" class="btn btn-ghost btn-sm h-7 px-2" @click="picked = []">고르기 해제</button>
            <button type="button" class="btn btn-sm ml-auto" :class="{ 'btn-primary': picked.length }" :disabled="!picked.length || busy" @click="regeneratePicked"><RefreshCw :size="14" />고른 질문 다시 만들기</button>
          </div>
          <div v-if="confirmingPick" class="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-line border-l-2 border-l-warn bg-surface px-4 py-2.5 text-[0.88rem]" role="alert">
            <span class="min-w-0 flex-1 font-medium text-ink"><template v-if="allPicked">질문 {{ set.questions.length }}개를 모두 새로 만듭니다. 사전 리포트는 그대로 둡니다. 되돌릴 수 없습니다.</template><template v-else>고른 {{ pickedLabel }}를 새로 만듭니다. 고르지 않은 질문과 사전 리포트는 그대로 둡니다.</template></span>
            <button type="button" class="btn btn-sm" @click="confirmingPick = false">취소</button>
            <button type="button" class="btn btn-primary btn-sm" :disabled="busy" @click="regeneratePicked">다시 만들기</button>
          </div>
          <PreparedQuestionList v-model="picked" :questions="set.questions" :selectable="pickable || confirmingPick || partialRunning" :disabled="!pickable" />
        </template>
        </template>
      </section>
    </div>

    <template #footer>
      <button type="button" class="btn" @click="emit('close')">닫기</button>
    </template>
  </Modal>
</template>

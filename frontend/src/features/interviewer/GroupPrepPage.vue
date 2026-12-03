<script setup>
// 면접위원 > 신입 > 조 준비: 면접 전에 조의 지원자를 순번대로 넘기며 사전 리포트와 미리 만든 질문을 읽고, 필요하면 질문을 다시 만든다.
// 2026-12-03 사용자 지시("신입 조 상세 화면의 경우 준비 화면과 면접 화면의 분리가 있었으면 좋겠다는 이야기", 제안을 보고 "목업을 고치자"):
//   한 화면(GroupRoomPage.vue)에 섞여 있던 준비할 때의 일(질문 다시 만들기 · 처음 질문으로)과 면접 중의 일(물었음 표시, 질문 창)을 나눴다.
//   경력이 사전 리포트(PrepPage.vue)와 면접 방(features/room)으로 나뉜 것과 같은 흐름이다. 이 화면이 준비, GroupRoomPage.vue 가 면접이다.
// 같은 날 사용자 지시("사전준비랑 면접방이랑 화면 구성은 동일하게 해줘"): 조 면접 화면과 구성을 똑같이 맞췄다.
//   왼쪽 메뉴 없이 화면 전체(meta.bare) → 위쪽 줄 → 조의 지원자 탭 → 지금 지원자(가장 큰 글자)와 이전 · 다음 → 사전 리포트(380px) | 질문 두 칸.
//   다른 것은 단추와 질문뿐이다: 위쪽 줄 오른쪽이 "조 면접 입장"이고, 질문은 읽기만 하며(누를 수 없다) 질문 칸 머리에 "질문 다시 만들기", 띠에 "처음 질문으로"가 있다.
// 주소: /interviewer/new-grad/groups/:season/:kind/:code (group-prep). 보고 있는 지원자는 ?applicant=접수번호(조 면접과 같다).
// 데이터는 조 면접 화면과 같다(useNewGradGroup.js). API는 명세에 없는 제안이다(myApi.newGradGroup · newGradGroupApplicant · regenerateNewGradQuestions · resetNewGradQuestions).
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, CornerDownRight, DoorOpen, Info, ListChecks, Lock, RefreshCw, Users } from 'lucide-vue-next'
import BriefCard from '@/components/BriefCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import RegenerateDialog from './RegenerateDialog.vue'
import RegenBand from './RegenBand.vue'
import { useNewGradGroup } from './useNewGradGroup.js'
import { myApi, personaApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { agentLabel, kindName } from '@/lib/labels.js'

const props = defineProps({ season: { type: String, required: true }, kind: { type: String, required: true }, code: { type: String, required: true } })
const router = useRouter()
const ui = useUi()
const personas = ref([]) // 사용 중인 페르소나(질문 다시 만들기 팝업에서 고른다)
const { group, detail, loadingDetail, detailError, applicants, currentNo, index, current, last, typeBadge, interview, questions, closed, dayLabel, params, askedStore, pick, prev, next, loadDetail, setDetail } = useNewGradGroup(props, 'group-prep', {
  onGroup: () => personaApi.list().then((r) => (personas.value = r.items.filter((p) => p.enabled))).catch(() => {}),
})

// ---- 질문 다시 만들기(내 화면에만) ----
const regenOpen = ref(false)
const regenBusy = ref(false)
const regen = () => interview.value?.regen || null
const canRegen = () => !!interview.value?.agent?.enabled && !loadingDetail.value && !closed.value
// 질문이 바뀌면 조 면접 화면에 남은 그 지원자의 물었음 표시를 지운다(바뀌기 전 질문의 열쇠로)
function clearAsked(no, ids) {
  try {
    const all = JSON.parse(sessionStorage.getItem(askedStore()) || '{}')
    Object.keys(all).forEach((k) => ids.some((id) => k === `${no}:${id}` || k.startsWith(`${no}:${id}#`)) && delete all[k])
    sessionStorage.setItem(askedStore(), JSON.stringify(all))
  } catch {
    /* 못 지워도 화면은 그대로 쓴다 */
  }
}
async function regenerate(payload) {
  regenBusy.value = true
  const no = currentNo.value
  const ids = questions.value.map((q) => q.id)
  try {
    const d = await myApi.regenerateNewGradQuestions(props.season, props.kind, props.code, no, { interviewType: props.kind, ...payload })
    regenOpen.value = false
    clearAsked(no, ids)
    // 기다리는 동안 다른 지원자로 넘어갔으면 지금 화면을 덮지 않는다(그 지원자로 돌아가면 다시 만든 질문이 보인다)
    if (no !== currentNo.value) return
    setDetail(d)
    ui.toast(`${current.value.name} 지원자의 ${kindName(props.kind, interview.value?.interviewTypeName)} 질문 ${questions.value.length}개를 다시 만들었습니다.`, 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    regenBusy.value = false
  }
}
async function resetQuestions() {
  if (regenBusy.value) return
  regenBusy.value = true
  const no = currentNo.value
  const ids = questions.value.map((q) => q.id)
  try {
    const d = await myApi.resetNewGradQuestions(props.season, props.kind, props.code, no, props.kind)
    clearAsked(no, ids)
    if (no !== currentNo.value) return
    setDetail(d)
    ui.toast('처음 질문으로 돌아갔습니다.', 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    regenBusy.value = false
  }
}

const enter = () => router.push({ name: 'group-room', params: params(), query: currentNo.value ? { applicant: currentNo.value } : {} })
</script>

<template>
  <div class="flex min-h-screen flex-col bg-bg">
    <!-- 위쪽 줄: 조 면접 화면과 같은 자리. 오른쪽 단추만 다르다 -->
    <header class="sticky top-0 z-10 flex h-[52px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3">
      <button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="신입 면접으로" title="신입 면접 목록으로 돌아갑니다" @click="router.push({ name: 'iv-newgrad' })"><ArrowLeft :size="18" /></button>
      <div v-if="group" class="min-w-0 shrink leading-tight">
        <p class="truncate font-bold">{{ group.groupCode }} 조 준비 <span class="font-medium text-sub">· {{ group.interviewTypeName }} · {{ dayLabel(group.date) }}</span></p>
        <p class="truncate text-[0.78rem] text-faint">면접위원 {{ group.interviewers.map((x) => x.name).join(', ') }}</p>
      </div>
      <div v-if="group" class="ml-auto flex shrink-0 items-center gap-2">
        <span v-if="closed" class="flex items-center gap-1.5 text-[0.86rem] font-semibold text-faint"><Lock :size="15" />면접일이 지나 질문을 다시 만들 수 없습니다</span>
        <button type="button" class="btn btn-primary btn-sm" :disabled="!applicants.length" :title="current ? `조 면접 화면으로 들어갑니다(${current.name} 지원자부터)` : ''" @click="enter"><DoorOpen :size="15" />조 면접 입장</button>
      </div>
    </header>

    <main class="mx-auto w-full max-w-[1600px] flex-1 px-5 py-4">
      <div v-if="!group" class="space-y-2"><div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
      <section v-else-if="!applicants.length" class="card">
        <EmptyState title="이 조에 지원자가 없습니다" hint="관리자가 올린 지원자 일정 파일에 이 조의 지원자가 없습니다.">
          <template #icon><Users :size="22" /></template>
        </EmptyState>
      </section>

      <template v-else>
        <!-- 조의 지원자: 순번대로 고른다(밑줄 탭) -->
        <div class="flex flex-wrap border-b border-line" role="tablist" aria-label="조의 지원자">
          <button v-for="a in applicants" :key="a.applicantNo" type="button" role="tab" :aria-selected="a.applicantNo === currentNo" class="tab" :class="{ 'tab-on': a.applicantNo === currentNo }" @click="pick(a.applicantNo)">
            <span class="flex h-5 w-5 items-center justify-center rounded-full text-[0.78rem] font-bold tabular-nums" :class="a.applicantNo === currentNo ? 'bg-ink text-surface' : 'bg-sunken text-sub'">{{ a.order }}</span>
            {{ a.name }}
          </button>
        </div>

        <!-- 지금 지원자: 이 화면에서 가장 큰 글자 -->
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3.5">
          <div class="min-w-0 border-l-2 border-brand pl-4">
            <h2 class="flex flex-wrap items-center gap-2.5 text-[1.7rem] font-bold leading-tight tracking-tight">{{ current.name }}<span v-if="typeBadge" class="badge tone-neutral tracking-normal">{{ typeBadge }}</span></h2>
            <p class="mt-0.5 text-[0.93rem] tabular-nums text-sub">순번 {{ current.order }} · {{ current.applicantNo }} · {{ current.jobCategory }} · {{ current.applyDivision }}</p>
          </div>
          <div class="flex items-center gap-2">
            <span class="mr-1 text-[0.86rem] tabular-nums text-faint">{{ index + 1 }} / {{ applicants.length }}</span>
            <button type="button" class="btn" :disabled="index === 0" @click="prev"><ArrowLeft :size="16" />이전 지원자</button>
            <button type="button" class="btn" :disabled="applicants.length < 2" :title="last ? '첫 번째 지원자로 돌아갑니다' : ''" @click="next">다음 지원자<ArrowRight :size="16" /></button>
          </div>
        </div>

        <!-- 사전 리포트와 질문: 세로선 하나로 나눈 두 칸(조 면접과 같다) -->
        <div class="grid border-y border-line lg:grid-cols-[380px_minmax(0,1fr)]">
          <BriefCard flat class="border-b border-line lg:border-b-0 lg:border-r" :name="current.name" :badge="typeBadge" :sub="`${current.applicantNo} · ${current.jobCategory} · ${current.applyDivision}`" :side="`순번 ${current.order}`" :brief="detail?.brief || null" :loading="loadingDetail" :ready="!!detail" />

          <section class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
              <h2 class="h-sec flex items-center gap-2 px-1"><ListChecks :size="17" class="text-brand" />질문과 예상 꼬리 질문</h2>
              <span class="ml-auto text-[0.88rem] tabular-nums text-faint">질문 {{ questions.length }}개</span>
              <button v-if="!closed" type="button" class="btn btn-sm" :disabled="!canRegen() || regenBusy" title="페르소나와 이유를 골라 이 지원자의 질문을 다시 만듭니다" @click="regenOpen = true"><RefreshCw :size="15" />질문 다시 만들기</button>
            </div>

            <div v-if="detailError" class="flex flex-col items-center gap-2 px-4 py-10 text-center" role="alert">
              <p class="font-semibold">{{ current.name }} 지원자의 질문을 불러오지 못했습니다</p>
              <p class="text-[0.9rem] text-sub">네트워크를 확인한 뒤 다시 읽어 주세요. 다른 지원자의 내용은 보이지 않게 비워 두었습니다.</p>
              <button type="button" class="btn btn-sm mt-1" @click="loadDetail"><RefreshCw :size="14" />다시 읽기</button>
            </div>
            <div v-else-if="loadingDetail || !detail" class="space-y-2 p-4"><div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-md bg-sunken" /></div>
            <template v-else>
              <p v-if="interview?.agent" class="border-b border-line px-4 py-2 text-[0.82rem] text-faint">{{ agentLabel(interview.agent) }} 에이전트의 질문 유형으로 {{ regen() ? '다시 만든 질문입니다. 같은 조의 다른 면접위원에게는 처음 질문이 보입니다' : '미리 만든 질문입니다' }}</p>
              <RegenBand v-if="regen()" :regen="regen()" :can-reset="!closed" :busy="regenBusy" @reset="resetQuestions" />
              <EmptyState v-if="!interview?.agent" title="맞는 면접 종류가 없습니다" hint="이 지원자의 유형에 맞는 면접 종류를 찾지 못했습니다. 관리자에게 알려 주세요.">
                <template #icon><ListChecks :size="22" /></template>
              </EmptyState>
              <EmptyState v-else-if="!interview.agent.enabled && !questions.length" title="이 면접 종류는 사용하지 않습니다" hint="면접 종류의 사용 여부가 N이라 질문을 만들지 않았습니다.">
                <template #icon><ListChecks :size="22" /></template>
              </EmptyState>
              <EmptyState v-else-if="!questions.length" title="미리 만든 질문이 없습니다" :hint="interview.note || '에이전트에 사용 중인 질문 유형이 없어 질문을 만들지 못했습니다.'">
                <template #icon><ListChecks :size="22" /></template>
              </EmptyState>
              <!-- 질문은 읽기만 한다(물었음 표시는 조 면접 화면에서). 모양은 조 면접의 질문 줄과 같다 -->
              <ol v-else>
                <li v-for="q in questions" :key="q.id" class="border-b border-line px-4 py-3 last:border-0">
                  <div class="flex items-start gap-3">
                    <span class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.86rem] font-bold tabular-nums text-sub">{{ q.order }}</span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-[1.05rem] font-semibold leading-snug">{{ q.text }}</span>
                      <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.82rem] text-faint">
                        <span class="badge tone-neutral">{{ q.typeName }}</span>
                        <span>우선순위 {{ q.priority }}</span>
                        <span v-if="q.basis.length">· 참고한 지원자 정보: {{ q.basis.join(', ') }}</span>
                        <span v-if="q.fallback" class="badge tone-warn">대체 질문</span>
                      </span>
                    </span>
                  </div>
                  <ul v-if="q.followUps.length" class="ml-10 mt-2" :aria-label="`${q.order}번 질문의 예상 꼬리 질문`">
                    <li v-for="(fu, i) in q.followUps" :key="i" class="flex items-start gap-1.5 border-l-2 border-line px-2 py-1 text-[0.93rem] leading-snug">
                      <CornerDownRight :size="15" class="mt-0.5 shrink-0 text-faint" />
                      <span class="min-w-0 flex-1"><span class="mr-1.5 text-[0.8rem] font-semibold text-faint">예상 꼬리 {{ i + 1 }}</span>{{ fu }}</span>
                    </li>
                  </ul>
                </li>
              </ol>
              <p class="flex gap-2 border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">
                <Info :size="14" class="mt-0.5 shrink-0" />
                <span>면접 전에 지원자마다 사전 리포트와 질문을 읽어 두는 화면입니다. 질문을 다시 만들면 내 화면에만 적용됩니다. 질문을 ‘물었음’으로 표시하거나 질문 창을 띄우는 것은 ‘조 면접 입장’ 뒤의 조 면접 화면에서 합니다.</span>
              </p>
            </template>
          </section>
        </div>
      </template>
    </main>

    <RegenerateDialog v-if="regenOpen" :applicant-name="current.name" :interview-label="kindName(props.kind, interview?.interviewTypeName)" :count="questions.length" :personas="personas" :persona-id="regen() ? regen().personaId : null" :busy="regenBusy" @submit="regenerate" @close="regenOpen = false" />
  </div>
</template>

<script setup>
// 신입 > 면접 일정: 고른 조의 면접위원과 지원자를 고친다(면접 일정 탭의 오른쪽 칸이 "고치기"를 누르면 이 모양으로 바뀐다).
// 2026-11-27 사용자 요청: 면접위원과 지원자를 자유롭게 고칠 수 있어야 한다. 면접 당일에도 급하게 고칠 수 있어야 한다. 면접일이 지난 조는 고칠 수 없다.
//  - 면접위원: 빼기, 이름이나 사번으로 찾아 넣기. 위원장 · 위원 구분은 없다(2026-11-27 사용자 지시. 처음에는 구분을 고르게 했다가 뺐다).
//  - 지원자: 빼기, 순번 올리기 · 내리기, 이름이나 접수번호로 찾아 넣기. 다른 조에 있던 지원자를 넣으면 그 조에서 빠진다(옮겨 오기).
// 저장을 눌러야 바뀐다. 저장은 조 하나를 통째로 보낸다(newGradApi.saveScheduleGroup).
// 형태는 새로 만들었다(기존 목업 · idea 브랜치의 끌어다 놓기는 가져오지 않았다. 단추로 고친다).
import { computed, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, Plus, TriangleAlert, UserCheck, Users, X } from 'lucide-vue-next'
import SearchBox from '@/components/SearchBox.vue'
import { newGradApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'

const props = defineProps({ group: { type: Object, required: true } })
const emit = defineEmits(['saved', 'cancel', 'dirty'])
const ui = useUi()

// 고치는 동안의 사본
const members = ref(props.group.interviewers.map((m) => ({ ...m, sameDay: [] })))
const applicants = ref(props.group.applicants.map((a) => ({ ...a, from: null })))
const saving = ref(false)

const key = (list, f) => list.map(f).join('|')
const original = `${key(props.group.interviewers, (m) => m.employeeNo)}#${key(props.group.applicants, (a) => a.applicantNo)}`
const dirty = computed(() => `${key(members.value, (m) => m.employeeNo)}#${key(applicants.value, (a) => a.applicantNo)}` !== original)
watch(dirty, (v) => emit('dirty', v))

// ---- 면접위원 ----
const removeMember = (m) => (members.value = members.value.filter((x) => x !== m))
function addMember(p) {
  members.value.push({ memberNo: members.value.length + 1, employeeNo: p.employeeNo, name: p.name, company: p.company, department: p.department, knoxId: p.knoxId, sameDay: p.sameDay || [] })
  mq.value = ''
}
const hasMember = (no) => members.value.some((m) => m.employeeNo === no)

// ---- 지원자 ----
function move(i, d) {
  const list = [...applicants.value]
  const [x] = list.splice(i, 1)
  list.splice(i + d, 0, x)
  applicants.value = list
}
const removeApplicant = (a) => (applicants.value = applicants.value.filter((x) => x !== a))
function addApplicant(p) {
  applicants.value.push({ order: applicants.value.length + 1, applicantNo: p.applicantNo, name: p.name, applyDivision: p.applyDivision, jobCategory: p.jobCategory, majorField: p.majorField, known: true, from: p.groupCode && p.groupCode !== props.group.groupCode ? p.groupCode : null })
  aq.value = ''
}
const hasApplicant = (no) => applicants.value.some((a) => a.applicantNo === no)

// ---- 찾기: 글자를 치면 0.25초 뒤에 서버에 묻는다 ----
const mq = ref('')
const aq = ref('')
const memberHits = ref(null) // null = 찾지 않음
const applicantHits = ref(null)
function search(q, hits, fn) {
  let timer = null
  watch(q, (v) => {
    clearTimeout(timer)
    const k = v.trim()
    if (!k) return (hits.value = null)
    timer = setTimeout(async () => {
      try {
        const r = await fn(k, props.group.groupCode)
        if (q.value.trim() === k) hits.value = r.items
      } catch (e) {
        ui.fail(e)
      }
    }, 250)
  })
}
search(mq, memberHits, newGradApi.scheduleMembers)
search(aq, applicantHits, newGradApi.scheduleApplicants)

async function save() {
  if (saving.value || !dirty.value) return
  saving.value = true
  try {
    const g = await newGradApi.saveScheduleGroup(props.group.groupCode, {
      interviewers: members.value.map((m) => ({ employeeNo: m.employeeNo })),
      applicants: applicants.value.map((a) => a.applicantNo),
    })
    emit('saved', g)
  } catch (e) {
    ui.fail(e)
  } finally {
    saving.value = false
  }
}
defineExpose({ save })
</script>

<template>
  <div>
    <!-- 면접위원 -->
    <div class="border-b border-line px-4 py-3">
      <p class="mb-1 flex items-center gap-2 text-[0.86rem] font-semibold text-sub"><UserCheck :size="15" />면접위원 {{ members.length }}명</p>
      <ul v-if="members.length">
        <li v-for="m in members" :key="m.employeeNo" class="row-line flex items-center gap-3 py-2">
          <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.86rem] font-bold text-sub">{{ m.name.slice(0, 1) }}</span>
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-baseline gap-2"><span class="font-semibold">{{ m.name }}</span><span class="text-[0.84rem] tabular-nums text-faint">{{ m.employeeNo }}</span></span>
            <span class="block truncate text-[0.84rem] text-sub">{{ m.department }}<template v-if="m.knoxId"> · Knox {{ m.knoxId }}</template></span>
            <span v-if="m.sameDay.length" class="flex items-center gap-1 text-[0.82rem] text-warn"><TriangleAlert :size="13" />같은 날 {{ m.sameDay.join(', ') }} 조에도 들어 있습니다</span>
          </span>
          <button type="button" class="btn btn-sm shrink-0" :title="`${m.name} 면접위원을 이 조에서 뺍니다`" @click="removeMember(m)"><X :size="14" />빼기</button>
        </li>
      </ul>
      <p v-else class="py-2 text-[0.9rem] text-faint">이 조에 면접위원이 없습니다. 아래에서 찾아 넣어 주세요.</p>

      <div class="mt-2 rounded-md bg-sunken p-3">
        <p class="label mb-1">면접위원 넣기</p>
        <SearchBox v-model="mq" placeholder="이름 또는 사번" style="width: 100%" />
        <ul v-if="memberHits" class="mt-2 divide-y divide-line rounded-md border border-line bg-surface">
          <li v-for="p in memberHits" :key="p.employeeNo" class="flex items-center gap-3 px-3 py-2">
            <span class="min-w-0 flex-1">
              <span class="flex flex-wrap items-baseline gap-2"><span class="font-semibold">{{ p.name }}</span><span class="text-[0.84rem] tabular-nums text-faint">{{ p.employeeNo }}</span><span class="text-[0.84rem] text-sub">{{ p.department }}</span></span>
              <span v-if="p.sameDay.length" class="flex items-center gap-1 text-[0.82rem] text-warn"><TriangleAlert :size="13" />같은 날 {{ p.sameDay.join(', ') }} 조에 들어 있습니다</span>
            </span>
            <span v-if="hasMember(p.employeeNo)" class="shrink-0 text-[0.84rem] text-faint">이 조에 있음</span>
            <button v-else type="button" class="btn btn-sm shrink-0" @click="addMember(p)"><Plus :size="14" />넣기</button>
          </li>
          <li v-if="!memberHits.length" class="px-3 py-2.5 text-[0.88rem] text-sub">찾는 사람이 없습니다. 이름이나 사번을 다시 확인해 주세요.</li>
        </ul>
        <p class="mt-1 text-[0.82rem] leading-snug text-faint">일정 파일에 있는 면접위원과 인사 정보에서 찾습니다. 넣은 사람은 맨 아래에 들어갑니다.</p>
      </div>
    </div>

    <!-- 지원자 -->
    <div class="px-4 py-3">
      <p class="mb-1 flex items-center gap-2 text-[0.86rem] font-semibold text-sub"><Users :size="15" />지원자 {{ applicants.length }}명 <span class="font-normal text-faint">순번대로</span></p>
      <ol v-if="applicants.length">
        <li v-for="(a, i) in applicants" :key="a.applicantNo" class="row-line flex items-center gap-3 py-2">
          <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.86rem] font-semibold tabular-nums text-sub">{{ i + 1 }}</span>
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-baseline gap-2"><span class="font-semibold">{{ a.name }}</span><span class="text-[0.84rem] tabular-nums text-faint">{{ a.applicantNo }}</span><span v-if="a.from" class="badge tone-brand">{{ a.from }} 조에서 옮겨 옴</span></span>
            <span class="block truncate text-[0.84rem] text-sub">{{ a.jobCategory }} · {{ a.majorField }} · {{ a.applyDivision }}</span>
          </span>
          <button type="button" class="btn btn-icon btn-sm shrink-0" :disabled="i === 0" :aria-label="`${a.name} 순번 올리기`" title="순번 올리기" @click="move(i, -1)"><ArrowUp :size="15" /></button>
          <button type="button" class="btn btn-icon btn-sm shrink-0" :disabled="i === applicants.length - 1" :aria-label="`${a.name} 순번 내리기`" title="순번 내리기" @click="move(i, 1)"><ArrowDown :size="15" /></button>
          <button type="button" class="btn btn-sm shrink-0" :title="`${a.name} 지원자를 이 조에서 뺍니다`" @click="removeApplicant(a)"><X :size="14" />빼기</button>
        </li>
      </ol>
      <p v-else class="py-2 text-[0.9rem] text-faint">이 조에 지원자가 없습니다. 아래에서 찾아 넣어 주세요.</p>

      <div class="mt-2 rounded-md bg-sunken p-3">
        <p class="label mb-1">지원자 넣기</p>
        <SearchBox v-model="aq" placeholder="이름 또는 접수번호" style="width: 100%" />
        <ul v-if="applicantHits" class="mt-2 divide-y divide-line rounded-md border border-line bg-surface">
          <li v-for="p in applicantHits" :key="p.applicantNo" class="flex items-center gap-3 px-3 py-2">
            <span class="min-w-0 flex-1">
              <span class="flex flex-wrap items-baseline gap-2"><span class="font-semibold">{{ p.name }}</span><span class="text-[0.84rem] tabular-nums text-faint">{{ p.applicantNo }}</span><span class="text-[0.84rem] text-sub">{{ p.jobCategory }}</span></span>
              <span class="block text-[0.82rem]" :class="p.locked ? 'text-warn' : 'text-faint'">
                <template v-if="p.groupCode === group.groupCode">지금 이 조 {{ p.order }}번</template>
                <template v-else-if="p.locked">면접일이 지난 {{ p.groupCode }} 조에 있어 옮길 수 없습니다</template>
                <template v-else-if="p.groupCode">지금 {{ p.groupCode }} 조 {{ p.order }}번 · 넣으면 그 조에서 빠집니다</template>
                <template v-else>들어 있는 조가 없습니다</template>
              </span>
            </span>
            <span v-if="hasApplicant(p.applicantNo)" class="shrink-0 text-[0.84rem] text-faint">이 조에 있음</span>
            <button v-else type="button" class="btn btn-sm shrink-0" :disabled="p.locked" @click="addApplicant(p)"><Plus :size="14" />{{ p.groupCode ? '옮겨 오기' : '넣기' }}</button>
          </li>
          <li v-if="!applicantHits.length" class="px-3 py-2.5 text-[0.88rem] text-sub">찾는 지원자가 없습니다. 이름이나 접수번호를 다시 확인해 주세요.</li>
        </ul>
        <p class="mt-1 text-[0.82rem] leading-snug text-faint">넣은 지원자는 맨 아래 순번에 들어갑니다. 화살표로 순번을 바꿉니다. 뺀 지원자는 들어 있는 조가 없게 됩니다.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
// 면접위원 > 신입: 내가 평가위원으로 들어가는 평가위원조와 그 조의 지원자를 본다. 면접위원 메뉴는 신입 · 경력 둘이다(2026-11-27 사용자 결정).
// [디자인 시안 2026-11-29] 일정표 모양으로 다시 그렸다: 위쪽 숫자를 한 줄로 낮추고 면접일을 가장 크게, 면접일까지 남은 날을 적고, 고른 것은 왼쪽 세로선으로 표시한다.
// 가져온 곳: 기존 목업(interview-mockup-2026-w53.html)의 면접관 "오늘" 화면의 구성(제목 줄의 숫자, 맨 위 "다음 면접" 카드, 왼쪽 일정 · 오른쪽 좁은 목록).
//            화면 파일은 개발팀 원본 TodayPage.vue 를 고친 것의 모양을 따라 새로 썼다(그 파일은 2026-11-27 지웠다).
// 바꾼 것(4차 미팅):
//   - 신입은 면접 한 건씩이 아니라 조 단위다. 그래서 "다음 면접" 대신 "다음 면접일"과 그날의 조, "오늘 일정" 대신 그날 조의 지원자(순번대로)를 보여 준다.
//   - 신입은 상태를 관리하지 않는다(질문 완료 · 면접 완료 없음). 평가도 없다. 지난 면접일은 흐리게만 보인다.
//   - 일정은 관리자가 올린 일정 파일(면접 종류마다 지원자 일정, 면접위원)에서 온다. 면접위원 파일의 사번이 로그인한 사람과 같은 조만 나온다.
// 2026-12-03 사용자 결정: 조는 면접 종류(인성 · 직무)마다 따로다. 같은 조 이름이라도 인성 A1과 직무 A1은 다른 조라서 조를 "면접 종류:조"로 가리고, 조 이름 앞에 면접 종류를 적는다.
// 2026-12-03 사용자 지시(한 면접위원이 같은 날 여러 조에 들 수 있어서. 그림으로 확인받은 모양 그대로):
//   - 오른쪽 "내 면접일": 조마다 한 줄이던 것을 면접일마다 한 줄로. 그날의 조를 모두 적는다("인성 B2 조", "직무 B8 조" …).
//   - 위 박스: 고른 날의 조를 "인성 B2 조 | 인성 B5 조 | 직무 B8 조"로 고르고, 고른 조로 "조 면접 입장"을 한다.
//   - 아래 "이날의 지원자": 조마다 한 항목(접고 펼친다). 위에서 고른 조가 펼쳐진다. 항목을 펼치면 위의 고른 조도 그 조로 바뀐다.
//   - 지원자 찾기(이름 · 접수번호. 그날의 조 안에서): 찾은 지원자가 있는 조만 펼쳐지고 맞는 사람만 보인다. 나머지 조는 "찾는 지원자 없음". 날을 바꾸면 찾는 말을 지운다.
// "조 면접 입장"과 지원자 줄을 누르면 조 면접 화면(GroupRoomPage.vue)으로 간다. 면접 진행(질문 창 띄우기)은 그 화면에서 한다.
// API는 명세에 없는 제안이다(api/index.js 의 myApi.newGradGroups).
// 2026-11-29 사용자 지시: 목록을 읽지 못했으면 "맡은 신입 면접이 없습니다" 대신 읽지 못했다는 것과 "다시 읽기"를 보여 준다.
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, CalendarClock, ChevronDown, DoorOpen, Users } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'
import LoadFailed from '@/components/LoadFailed.vue'
import SearchBox from '@/components/SearchBox.vue'
import { myApi } from '@/api/index.js'
import { useAuth } from '@/stores/auth.js'
import { useUi } from '@/stores/ui.js'
import { md, todayYmd } from '@/lib/format.js'

const auth = useAuth()
const ui = useUi()
const router = useRouter()
const groups = ref([])
const loading = ref(true)
const failed = ref(false) // 목록을 읽지 못했다
const pickedDate = ref(null) // 보고 있는 면접일('' = 날짜 없음)
const picked = ref(null) // 위 박스에서 고른 조(면접 종류:조)
const opened = ref([]) // 아래에서 펼친 조들
const q = ref('') // 지원자 찾기

const today = todayYmd()
const dayLabel = (d) => (d ? md(`${d}T00:00:00`) : '날짜 없음')
const isPast = (d) => !!d && d < today
const isToday = (d) => d === today
// 조의 열쇠: 채용 시즌 + 면접 종류 + 조(2026-12-03. 진행 중인 시즌이 여럿이면 조 이름이 겹칠 수 있다)
const keyOf = (x) => `${x.seasonId}:${x.interviewType}:${x.groupCode}`
// 내 조가 둘 이상의 채용 시즌에 걸쳐 있으면 위 박스의 한 줄에 시즌 이름을 붙인다
const manySeasons = computed(() => new Set(groups.value.map((x) => x.seasonId)).size > 1)
const short = (x) => x.interviewTypeName.replace(/ 면접$/, '') // 인성 · 직무
// 지원자 수는 접수번호로 한 번만 센다(한 지원자가 내 인성 조와 직무 조에 함께 들 수 있다)
const count = (list) => new Set(list.flatMap((x) => x.applicants.map((a) => a.applicantNo))).size

// 면접일마다 하나. 서버가 날짜 → 면접 종류(인성 먼저) 순서로 준다
const days = computed(() => {
  const map = new Map()
  groups.value.forEach((x) => {
    const k = x.date || ''
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(x)
  })
  return [...map.entries()].map(([date, list]) => ({ date, groups: list, applicants: count(list) }))
})
const day = computed(() => days.value.find((d) => d.date === pickedDate.value) || null)
const g = computed(() => day.value?.groups.find((x) => keyOf(x) === picked.value) || null)

/** 위 박스에서 조를 고른다: 아래에서도 그 조만 펼친다 */
function pickGroup(x) {
  picked.value = keyOf(x)
  opened.value = [keyOf(x)]
}
/** 날을 고른다: 그날의 첫 조를 고르고 찾는 말을 지운다 */
function pickDay(date) {
  pickedDate.value = date
  q.value = ''
  const first = days.value.find((d) => d.date === date)?.groups[0]
  if (first) pickGroup(first)
}
/** 아래 조 항목을 누른다: 펼치면 위의 고른 조도 그 조로, 펼친 것을 누르면 접는다 */
function toggle(x) {
  const k = keyOf(x)
  if (opened.value.includes(k)) opened.value = opened.value.filter((v) => v !== k)
  else {
    opened.value = [...opened.value, k]
    picked.value = k
  }
}

// 찾기: 이름 · 접수번호. 그날의 조마다 맞는 지원자
const word = computed(() => q.value.trim().toLowerCase())
const matchOf = (x) => (word.value ? x.applicants.filter((a) => a.name.toLowerCase().includes(word.value) || a.applicantNo.toLowerCase().includes(word.value)) : x.applicants)
const sections = computed(() => (day.value?.groups || []).map((x) => {
  const list = matchOf(x)
  return { x, key: keyOf(x), list, open: word.value ? list.length > 0 : opened.value.includes(keyOf(x)) }
}))
const found = computed(() => sections.value.reduce((n, s) => n + s.list.length, 0))
// 찾은 글자를 굵게 보이려고 이름을 셋으로 나눈다
function parts(name) {
  const i = word.value ? name.toLowerCase().indexOf(word.value) : -1
  return i < 0 ? [name, '', ''] : [name.slice(0, i), name.slice(i, i + word.value.length), name.slice(i + word.value.length)]
}

async function load() {
  loading.value = true
  failed.value = false
  try {
    groups.value = (await myApi.newGradGroups()).items
    // 처음에는 오늘이나 가장 가까운 앞날을 고른다. 모두 지났으면 마지막 면접일
    const next = days.value.find((d) => !isPast(d.date)) || days.value[days.value.length - 1]
    if (next) pickDay(next.date)
  } catch (e) {
    failed.value = true
    ui.fail(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

const stats = computed(() => [
  { label: '면접일', value: `${days.value.length}일` },
  { label: '맡은 조', value: `${groups.value.length}개` },
  { label: '지원자', value: `${count(groups.value)}명` },
])
// 큰 날짜 아래의 작은 제목: 오늘 / 다음 면접일 / 지난 면접일
const when = (d) => (isToday(d) ? '오늘 면접' : isPast(d) ? '지난 면접일' : '다음 면접일')
// 면접일까지 남은 날: '내일', '4일 뒤', '2일 전'. 오늘이거나 날짜가 없으면 빈 글
function away(d) {
  if (!d || isToday(d)) return ''
  const n = Math.round((new Date(`${d}T00:00:00`) - new Date(`${today}T00:00:00`)) / 86400000)
  return n === 1 ? '내일' : n > 0 ? `${n}일 뒤` : n === -1 ? '어제' : `${-n}일 전`
}
const open = (x, applicantNo) => router.push({ name: 'group-room', params: { season: String(x.seasonId), kind: x.interviewType, code: x.groupCode }, query: applicantNo ? { applicant: applicantNo } : {} })
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-[0.9rem] font-medium text-sub">{{ md(new Date().toISOString()) }}</p>
        <h1 class="h-page">{{ auth.user?.name }}님의 신입 면접</h1>
      </div>
      <!-- 숫자는 한 줄로 낮춘다. 이 화면에서 가장 큰 글자는 아래의 면접일이다 -->
      <dl v-if="groups.length" class="flex">
        <div v-for="s in stats" :key="s.label" class="flex items-baseline gap-1.5 border-l border-line px-4 first:border-0 first:pl-0 last:pr-0">
          <dt class="text-[0.86rem] text-sub">{{ s.label }}</dt>
          <dd class="text-[1.05rem] font-bold tabular-nums">{{ s.value }}</dd>
        </div>
      </dl>
    </header>

    <div v-if="loading" class="space-y-2"><div v-for="n in 4" :key="n" class="h-14 animate-pulse rounded-md bg-sunken" /></div>
    <section v-else-if="failed" class="card">
      <LoadFailed title="맡은 신입 면접을 불러오지 못했습니다" @retry="load" />
    </section>
    <section v-else-if="!groups.length" class="card">
      <EmptyState title="맡은 신입 면접이 없습니다" hint="관리자가 신입 면접 일정 파일을 올리면, 내가 평가위원으로 들어 있는 조가 여기에 보입니다.">
        <template #icon><CalendarClock :size="22" /></template>
      </EmptyState>
    </section>

    <template v-else-if="day && g">
      <!-- 위 박스: 고른 면접일을 가장 크게, 옆에서 그날의 조를 고른다. 오늘이면 왼쪽 세로선이 파랗다 -->
      <section class="border-y border-line py-5">
        <div class="flex flex-wrap items-center gap-x-8 gap-y-4 border-l-2 pl-5" :class="isToday(day.date) ? 'border-brand' : 'border-line'">
          <div class="min-w-[190px]">
            <p class="text-[2.6rem] font-bold leading-none tabular-nums tracking-[-0.04em]" :class="isPast(day.date) ? 'text-faint' : ''">{{ dayLabel(day.date) }}</p>
            <p class="mt-2 text-[0.95rem] font-semibold" :class="isPast(day.date) ? 'text-faint' : 'text-brand'">{{ when(day.date) }}<template v-if="away(day.date)"> · {{ away(day.date) }}</template></p>
          </div>
          <div class="min-w-0 flex-1">
            <span class="inline-flex flex-wrap items-center gap-0.5 rounded-md bg-sunken p-1" role="radiogroup" aria-label="그날의 조">
              <button v-for="x in day.groups" :key="keyOf(x)" type="button" role="radio" :aria-checked="keyOf(x) === picked" class="flex h-9 items-center gap-1.5 whitespace-nowrap rounded border px-3.5 text-[1rem] font-bold tabular-nums transition-colors" :class="keyOf(x) === picked ? 'border-line bg-surface text-ink' : 'border-transparent text-sub hover:text-ink'" @click="pickGroup(x)">
                <span class="text-[0.82rem] font-medium" :class="keyOf(x) === picked ? 'text-sub' : 'text-faint'">{{ short(x) }}</span>{{ x.groupCode }} 조
              </button>
            </span>
            <p class="mt-2 flex min-w-0 items-center gap-1.5 text-[0.9rem] text-sub">
              <span class="shrink-0 tabular-nums"><template v-if="manySeasons">{{ g.seasonName }} · </template>{{ g.interviewTypeName }} {{ g.groupCode }} 조 · 지원자 {{ g.applicants.length }}명 ·</span>
              <Users :size="15" class="shrink-0 text-faint" /><span class="truncate">면접위원 {{ g.interviewers.map((m) => m.name).join(', ') }}</span>
            </p>
          </div>
          <button class="btn btn-primary btn-lg" :disabled="!g.applicants.length" :title="`${g.interviewTypeName} ${g.groupCode} 조 면접 화면으로 들어갑니다`" @click="open(g)"><DoorOpen :size="18" />조 면접 입장</button>
        </div>
      </section>

      <div class="grid gap-6 lg:grid-cols-[1fr_340px]">
        <!-- 이날의 지원자: 조마다 한 항목. 고른 조가 펼쳐진다 -->
        <section class="min-w-0">
          <header class="flex items-center justify-between border-b border-line px-2 pb-2.5">
            <h2 class="h-sec">이날의 지원자 <span class="ml-1 text-[0.84rem] font-medium text-faint">순번대로</span></h2>
            <span class="text-[0.86rem] tabular-nums text-faint">조 {{ day.groups.length }}개 · {{ day.applicants }}명</span>
          </header>
          <div class="py-2.5"><SearchBox v-model="q" placeholder="지원자 이름 또는 접수번호" style="width: 100%" /></div>
          <div class="border-t border-line">
            <div v-for="s in sections" :key="s.key" class="border-b border-line">
              <button
                type="button"
                class="flex w-full items-center gap-2.5 border-l-2 px-2 py-2.5 text-left"
                :class="s.open ? 'border-l-brand bg-brand-soft/40' : 'border-l-transparent hover:bg-sunken/70'"
                :aria-expanded="s.open"
                @click="toggle(s.x)"
              >
                <ChevronDown :size="16" class="shrink-0 text-faint transition-transform" :class="s.open ? '' : '-rotate-90'" />
                <span class="shrink-0 whitespace-nowrap text-[1.02rem] font-bold tabular-nums" :class="word && !s.list.length ? 'text-faint' : ''"><span class="mr-1 text-[0.82rem] font-medium text-faint">{{ s.x.interviewTypeName }}</span>{{ s.x.groupCode }} 조</span>
                <span class="min-w-0 flex-1 truncate text-[0.86rem] text-faint">{{ s.x.interviewers.map((m) => m.name).join(', ') }}</span>
                <span class="shrink-0 text-[0.86rem] tabular-nums" :class="word ? (s.list.length ? 'font-semibold text-brand' : 'text-faint') : 'text-sub'">{{ word ? (s.list.length ? `${s.list.length}명 찾음` : '찾는 지원자 없음') : `${s.x.applicants.length}명` }}</span>
              </button>
              <template v-if="s.open">
                <p v-if="!s.x.applicants.length" class="py-3 pl-10 text-[0.88rem] text-faint">이 조에 지원자가 없습니다. 관리자가 올린 지원자 일정 파일에 이 조의 지원자가 없습니다.</p>
                <ol v-else>
                  <li v-for="a in s.list" :key="a.applicantNo">
                    <button type="button" class="flex w-full items-center gap-4 border-t border-line py-2.5 pl-10 pr-2 text-left hover:bg-sunken/70" @click="open(s.x, a.applicantNo)">
                      <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-[0.86rem] font-bold tabular-nums text-sub">{{ a.order }}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-semibold">{{ parts(a.name)[0] }}<mark v-if="parts(a.name)[1]" class="rounded-sm bg-warn-soft px-0.5 text-ink">{{ parts(a.name)[1] }}</mark>{{ parts(a.name)[2] }} <span class="text-[0.84rem] font-normal tabular-nums text-faint">{{ a.applicantNo }}</span></span>
                        <span class="block truncate text-[0.84rem] text-faint">{{ a.jobCategory }} · {{ a.majorField }} · {{ a.applyDivision }}</span>
                      </span>
                      <span class="flex w-[104px] items-center justify-end gap-1 text-[0.88rem] font-semibold text-brand">질문 보기<ArrowRight :size="15" /></span>
                    </button>
                  </li>
                </ol>
              </template>
            </div>
          </div>
          <p v-if="word && !found" class="px-2 py-6 text-center text-[0.9rem] text-sub">이날의 조에 "{{ q.trim() }}"인 지원자가 없습니다. 다른 날은 오른쪽 내 면접일에서 날을 고른 뒤 찾아 주세요.</p>
          <p class="px-2 pt-3 text-[0.8rem] leading-snug text-faint">
            <template v-if="word">찾은 지원자가 있는 조만 펼쳐지고, 그 조의 맞는 지원자만 보입니다. 찾는 말을 지우면 처음대로 돌아갑니다.</template>
            <template v-else>조를 누르면 펼쳐지고 접힙니다. 위에서 조를 고르면 그 조가 펼쳐집니다. 신입 면접은 조 단위로 진행하고, 평가는 이 시스템에 입력하지 않습니다.</template>
          </p>
        </section>

        <!-- 내 면접일: 면접일마다 한 줄, 그날의 조를 모두 적는다. 고른 날은 왼쪽 세로선으로 표시한다 -->
        <section>
          <header class="flex items-center justify-between border-b border-line px-2 pb-2.5">
            <h2 class="h-sec">내 면접일</h2>
            <span class="text-[0.86rem] tabular-nums text-faint">{{ days.length }}일 · 조 {{ groups.length }}개</span>
          </header>
          <ul>
            <li v-for="d in days" :key="d.date || 'none'">
              <button
                class="flex w-full items-start gap-3 border-b border-l-2 border-b-line py-2.5 pl-3 pr-2 text-left"
                :class="d.date === pickedDate ? 'border-l-brand bg-brand-soft/40' : 'border-l-transparent hover:bg-sunken/70'"
                :aria-current="d.date === pickedDate ? 'true' : undefined"
                @click="pickDay(d.date)"
              >
                <span class="min-w-0 flex-1" :class="isPast(d.date) ? 'opacity-60' : ''">
                  <span class="block truncate text-[1.02rem] font-bold tabular-nums tracking-tight">{{ dayLabel(d.date) }}</span>
                  <span class="block text-[0.82rem] tabular-nums" :class="isToday(d.date) ? 'font-semibold text-brand' : 'text-faint'">{{ isToday(d.date) ? '오늘' : away(d.date) || '날짜 없음' }} · 지원자 {{ d.applicants }}명</span>
                </span>
                <!-- 그날의 조: 한 줄에 하나씩 -->
                <span class="shrink-0 text-right" :class="isPast(d.date) ? 'opacity-60' : ''">
                  <span v-for="x in d.groups" :key="keyOf(x)" class="block whitespace-nowrap leading-snug tabular-nums">
                    <span class="text-[0.78rem] text-faint">{{ short(x) }}</span>
                    <span class="ml-1 text-[0.92rem] font-bold" :class="d.date === pickedDate && keyOf(x) === picked ? 'text-brand-ink' : 'text-sub'">{{ x.groupCode }} 조</span>
                  </span>
                </span>
              </button>
            </li>
          </ul>
          <p class="px-2 pt-3 text-[0.8rem] leading-snug text-faint">관리자가 올린 면접 일정 파일에서 내 사번이 들어 있는 조를 면접일마다 묶었습니다. 지난 면접일은 흐리게 보입니다.</p>
        </section>
      </div>
    </template>
  </div>
</template>

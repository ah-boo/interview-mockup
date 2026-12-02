<script setup>
// 시스템 관리 > 코드 관리: 화면과 서버에 박혀 있던 값(상태 · 구분 · 고르는 목록)을 코드로 꺼내 한곳에서 관리한다(2026-12-03 사용자 지시).
// 목업에서는 여기서 고친 이름 · 더한 코드가 다른 화면에 반영되지 않는다(다른 화면은 아직 lib/labels.js 의 표를 쓴다). 실제로는 화면이 코드를 서버에서 읽는다.
// 표는 둘이다. 코드 그룹(마스터)과 그 아래의 코드(서브). 왼쪽에서 그룹을 고르면 오른쪽에 그 그룹의 코드가 보인다.
// 코드는 그룹 코드로 그룹에 이어진다. 코드마다 "추가 내용" 세 칸이 있다(둘 다 2026-12-03 사용자 결정. 칸의 이름은 그룹에 두지 않는다 — 무엇을 적는지는 그룹의 설명에 적는다).
// 새로 쓴 화면이다(개발팀 원본 · 기존 목업에 없다). 모양은 시스템 관리의 다른 탭(사용자와 권한, 질문 은행)을 따랐다.
// 규칙(2026-12-03 사용자가 권장안대로 정함. 새 문서 21절 9):
//   - 코드 그룹은 화면에서 더하지 않는다. 그룹을 새로 쓰려면 프로그램이 함께 바뀌어야 하기 때문이다.
//   - 그룹은 두 가지다. 코드를 더할 수 있는 그룹(고르는 목록)과, 프로그램이 값을 보고 동작해 이름 · 설명 · 순서만 고치는 그룹(상태 등).
//   - 코드를 더할 때 이름만 적는다. 코드 값은 서버가 붙이고, 붙인 뒤에는 바꾸지 않는다.
//   - 코드는 지우지 않고 사용을 끈다. 이미 저장된 값의 이름이 계속 보여야 하기 때문이다.
//   - 배지의 색은 화면에서 고치지 않고 보기만 한다(색은 뜻이 있어 화면마다 같아야 한다).
// API는 명세에 없는 제안이다(api/index.js 의 codeApi).
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronDown, ChevronRight, ChevronUp, ListTree, Plus } from 'lucide-vue-next'
import AdminHead from './AdminHead.vue'
import EmptyState from '@/components/EmptyState.vue'
import LoadFailed from '@/components/LoadFailed.vue'
import Modal from '@/components/Modal.vue'
import SearchBox from '@/components/SearchBox.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import YnBadge from '@/components/YnBadge.vue'
import { codeApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'

const ui = useUi()
const route = useRoute()
const router = useRouter()
const groups = ref([])
const loaded = ref(false)
const failed = ref(false)
const q = ref('')
const kind = ref('') // '' 전체 | ADD 코드를 더할 수 있는 그룹 | FIXED 고정 그룹
const KIND_TABS = [{ value: '', label: '전체' }, { value: 'ADD', label: '추가 가능' }, { value: 'FIXED', label: '고정' }]

async function load() {
  groups.value = (await codeApi.groups()).items
  failed.value = false
}
const first = () =>
  load()
    .catch((e) => {
      failed.value = true
      ui.fail(e)
    })
    .finally(() => (loaded.value = true))
onMounted(first)

const stats = computed(() => [
  { label: '코드 그룹', value: groups.value.length },
  { label: '코드', value: groups.value.reduce((n, g) => n + g.codes.length, 0) },
  { label: '코드를 더할 수 있는 그룹', value: groups.value.filter((g) => g.addable).length },
])
// 검색은 그룹 이름 · 그룹 코드 · 그 안의 코드 이름을 함께 본다("대체 질문"으로 찾으면 질문 생성 결과가 나온다)
const shown = computed(() => {
  const k = q.value.trim().toLowerCase()
  return groups.value.filter((g) => {
    if (kind.value === 'ADD' && !g.addable) return false
    if (kind.value === 'FIXED' && g.addable) return false
    return !k || [g.name, g.groupCode, ...g.codes.map((c) => c.name)].some((x) => x.toLowerCase().includes(k))
  })
})
// 고른 그룹은 주소의 ?group= 에 남긴다(없으면 보이는 첫 그룹)
const sel = computed(() => groups.value.find((g) => g.groupCode === route.query.group) || shown.value[0] || null)
const pick = (g) => router.replace({ name: 'admin', query: { tab: 'codes', group: g.groupCode } })
const hasTone = computed(() => !!sel.value?.codes.some((c) => c.tone))
const put = (g) => (groups.value = groups.value.map((x) => (x.groupCode === g.groupCode ? g : x)))
// 추가 내용은 세 칸이다(코드 표의 extra_value_1 ~ 3)
const EXTRA = [0, 1, 2]

const saving = ref(false)
async function run(job, done) {
  if (saving.value) return
  saving.value = true
  try {
    put(await job())
    done?.()
  } catch (e) {
    ui.fail(e)
  } finally {
    saving.value = false
  }
}

// ---- 순서 바꾸기 ----
function move(i, step) {
  const codes = sel.value.codes.map((c) => c.code)
  const j = i + step
  if (j < 0 || j >= codes.length) return
  ;[codes[i], codes[j]] = [codes[j], codes[i]]
  run(() => codeApi.orderCodes(sel.value.groupCode, codes))
}

// ---- 코드 고치기 ----
const editing = ref(null) // { code, name, description, enabled, was }
const openEdit = (c) => (editing.value = { code: c.code, name: c.name, description: c.description, extras: [...c.extras], enabled: c.enabled, was: c })
const changed = computed(() => {
  const e = editing.value
  return !!e && (e.name.trim() !== e.was.name || e.description.trim() !== e.was.description || e.enabled !== e.was.enabled || e.extras.some((v, i) => v.trim() !== e.was.extras[i]))
})
function saveEdit() {
  const e = editing.value
  run(
    () => codeApi.updateCode(sel.value.groupCode, e.code, { name: e.name, description: e.description, extras: e.extras, ...(e.enabled !== e.was.enabled && { enabled: e.enabled }) }),
    () => {
      ui.toast(`${e.name.trim()} 코드를 저장했습니다.`, 'ok')
      editing.value = null
    },
  )
}

// ---- 코드 추가 ----
const adding = ref(null) // { name, description, extras[3] }
const openAdd = () => (adding.value = { name: '', description: '', extras: ['', '', ''] })
const addTitle = computed(() => (!sel.value ? '코드 그룹을 먼저 골라 주세요' : sel.value.addable ? '' : '프로그램이 값을 보고 동작하는 그룹이라 코드를 더할 수 없습니다'))
function add() {
  const a = adding.value
  run(
    () => codeApi.addCode(sel.value.groupCode, a),
    () => {
      ui.toast(`${a.name.trim()} 코드를 추가했습니다.`, 'ok')
      adding.value = null
    },
  )
}
</script>

<template>
  <div class="space-y-4">
    <AdminHead tab="codes">
      <template #actions>
        <button class="btn btn-primary" :disabled="!sel || !sel.addable" :title="addTitle" @click="openAdd"><Plus :size="16" />코드 추가</button>
      </template>
    </AdminHead>

    <dl v-if="!failed" class="flex flex-wrap gap-y-1">
      <div v-for="s in stats" :key="s.label" class="flex items-baseline gap-1.5 border-l border-line px-4 first:border-0 first:pl-0">
        <dt class="text-[0.86rem] text-sub">{{ s.label }}</dt>
        <dd class="text-[1.05rem] font-bold tabular-nums">{{ s.value }}개</dd>
      </div>
    </dl>

    <section v-if="failed" class="card">
      <LoadFailed title="코드를 불러오지 못했습니다" @retry="first" />
    </section>

    <div v-else class="grid items-start gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
      <!-- 왼쪽: 코드 그룹(마스터). 고르기만 한다 -->
      <section class="card" aria-label="코드 그룹">
        <div class="flex items-center gap-2 border-b border-line px-3 py-2.5">
          <SearchBox v-model="q" placeholder="그룹 또는 코드 이름" />
          <span class="ml-auto pr-1 text-[0.88rem] tabular-nums text-faint">{{ shown.length }}개</span>
        </div>
        <div class="flex border-b border-line px-1" role="tablist" aria-label="그룹 종류">
          <button v-for="t in KIND_TABS" :key="t.value || 'all'" type="button" class="tab h-9" :class="{ 'tab-on': kind === t.value }" role="tab" :aria-selected="kind === t.value" @click="kind = t.value">{{ t.label }}</button>
        </div>
        <ul v-if="shown.length" class="max-h-[calc(100vh-318px)] min-h-[240px] overflow-y-auto overscroll-contain">
          <li v-for="g in shown" :key="g.groupCode" class="border-b border-line last:border-0">
            <button type="button" class="flex w-full items-center gap-2 px-4 py-2.5 text-left" :class="sel?.groupCode === g.groupCode ? 'bg-brand-soft/40' : 'hover:bg-sunken/70'" :aria-current="sel?.groupCode === g.groupCode ? 'true' : undefined" @click="pick(g)">
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold">{{ g.name }}</span>
                <span class="block truncate text-[0.82rem] tabular-nums text-faint">코드 {{ g.codes.length }}개 · {{ g.groupCode }}</span>
              </span>
              <span v-if="g.addable" class="badge tone-brand shrink-0">추가 가능</span>
              <ChevronRight :size="17" class="shrink-0" :class="sel?.groupCode === g.groupCode ? 'text-brand' : 'text-faint'" />
            </button>
          </li>
        </ul>
        <template v-else-if="loaded">
          <EmptyState v-if="groups.length" title="찾는 코드 그룹이 없습니다" hint="검색어나 탭을 바꿔 보세요.">
            <template #icon><ListTree :size="22" /></template>
          </EmptyState>
          <EmptyState v-else title="등록된 코드 그룹이 없습니다" hint="코드 그룹은 시스템을 설치할 때 넣습니다.">
            <template #icon><ListTree :size="22" /></template>
          </EmptyState>
        </template>
      </section>

      <!-- 오른쪽: 고른 그룹의 코드(서브) -->
      <section v-if="sel" class="card" :aria-label="`${sel.name}의 코드`">
        <header class="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
          <div class="min-w-0">
            <h2 class="h-sec flex items-center gap-2">{{ sel.name }}<span class="text-[0.82rem] font-medium tabular-nums text-faint">{{ sel.groupCode }}</span></h2>
            <p class="mt-0.5 text-[0.88rem] leading-snug text-sub">{{ sel.description }}</p>
          </div>
          <span class="badge shrink-0" :class="sel.addable ? 'tone-brand' : 'tone-idle'">{{ sel.addable ? '추가 가능' : '고정' }}</span>
        </header>

        <table class="w-full table-fixed">
          <thead>
            <tr class="border-b border-line">
              <th class="th w-[92px] whitespace-nowrap pl-4">순서</th>
              <th class="th w-[250px] whitespace-nowrap">이름</th>
              <th v-if="hasTone" class="th w-[150px] whitespace-nowrap">화면 모양</th>
              <th class="th whitespace-nowrap">설명 · 추가 내용</th>
              <th v-if="sel.addable" class="th w-[64px] whitespace-nowrap">사용</th>
              <th class="th w-11" />
            </tr>
          </thead>
          <tbody>
            <tr v-for="(c, i) in sel.codes" :key="c.code" class="row-line cursor-pointer" tabindex="0" title="눌러서 고치기" @click="openEdit(c)" @keydown.enter.self="openEdit(c)">
              <td class="td pl-2.5">
                <span class="flex">
                  <button type="button" class="btn btn-ghost btn-icon btn-sm" :disabled="i === 0 || saving" :aria-label="`${c.name} 위로`" title="위로" @click.stop="move(i, -1)"><ChevronUp :size="16" /></button>
                  <button type="button" class="btn btn-ghost btn-icon btn-sm" :disabled="i === sel.codes.length - 1 || saving" :aria-label="`${c.name} 아래로`" title="아래로" @click.stop="move(i, 1)"><ChevronDown :size="16" /></button>
                </span>
              </td>
              <td class="td" :class="c.enabled ? '' : 'opacity-60'">
                <span class="block truncate font-semibold" :title="c.name">{{ c.name }}</span>
                <span class="block truncate text-[0.82rem] tabular-nums text-faint">{{ c.code }}</span>
              </td>
              <td v-if="hasTone" class="td">
                <span v-if="c.tone" class="badge" :class="`tone-${c.tone}`">{{ c.name }}</span>
                <span v-else class="text-[0.88rem] text-faint">글자만</span>
              </td>
              <td class="td text-[0.88rem] leading-snug">
                <span v-if="c.description" class="line-clamp-2 text-sub" :title="c.description">{{ c.description }}</span>
                <span v-else class="block text-faint">설명 없음</span>
                <template v-for="i in EXTRA" :key="i"><span v-if="c.extras[i]" class="block truncate text-[0.82rem] text-faint" :title="c.extras[i]"><span class="font-semibold">추가 내용 {{ i + 1 }}</span> {{ c.extras[i] }}</span></template>
              </td>
              <td v-if="sel.addable" class="td"><YnBadge :value="c.enabled" /></td>
              <td class="td text-faint"><ChevronRight :size="17" /></td>
            </tr>
          </tbody>
        </table>
        <p class="border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">
          <template v-if="sel.addable">이 그룹은 코드를 더할 수 있습니다. 쓰지 않는 코드는 지우지 않고 사용을 끕니다. 사용을 끄면 새로 고를 수 없고, 이미 저장된 값의 이름은 그대로 보입니다. 코드를 누르면 이름과 설명, 추가 내용을 고칠 수 있습니다.</template>
          <template v-else>프로그램이 값을 보고 동작하는 그룹입니다. 코드를 더하거나 사용을 끌 수 없습니다. 코드를 누르면 이름과 설명, 추가 내용을 고칠 수 있고, 순서는 화살표로 바꿉니다.</template>
        </p>
      </section>
    </div>

    <!-- 코드 고치기 -->
    <Modal v-if="editing" title="코드 고치기" @close="editing = null">
      <div class="min-w-0">
        <p class="text-[1.1rem] font-bold">{{ editing.was.name }}</p>
        <p class="text-[0.86rem] tabular-nums text-faint">{{ sel.name }} · {{ editing.code }}</p>
      </div>
      <div class="mt-4 space-y-3">
        <div>
          <label class="label mb-1 block" for="code-name">이름</label>
          <input id="code-name" v-model="editing.name" class="input" maxlength="100" autocomplete="off" />
          <p class="mt-1 text-[0.82rem] leading-snug text-faint">화면에 보이는 이름입니다. 고치면 이미 저장된 값도 새 이름으로 보입니다.</p>
        </div>
        <div>
          <label class="label mb-1 block" for="code-desc">설명</label>
          <textarea id="code-desc" v-model="editing.description" rows="2" class="input" maxlength="1000" placeholder="이 코드가 어떤 때 쓰이는지 적습니다" />
        </div>
        <div class="border-t border-line pt-3">
          <div class="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
            <template v-for="i in EXTRA" :key="i">
              <label class="text-[0.88rem] text-sub" :for="`code-extra-${i}`">추가 내용 {{ i + 1 }}</label>
              <input :id="`code-extra-${i}`" v-model="editing.extras[i]" class="input" maxlength="1000" autocomplete="off" />
            </template>
          </div>
          <p class="mt-1.5 text-[0.82rem] leading-snug text-faint">코드마다 더 적어 두는 내용입니다. 칸마다 무엇을 적는지는 그룹의 설명을 따릅니다. 쓰지 않는 칸은 비워 둡니다.</p>
        </div>
        <div v-if="sel.addable" class="flex items-center justify-between gap-3 border-t border-line pt-3">
          <div class="min-w-0">
            <p class="font-semibold">사용 여부</p>
            <p class="text-[0.82rem] leading-snug text-faint">끄면 새로 고를 수 없습니다. 이미 저장된 값의 이름은 그대로 보입니다.</p>
          </div>
          <ToggleSwitch v-model="editing.enabled" label="사용 여부" />
        </div>
      </div>
      <p class="mt-3 text-[0.82rem] leading-snug text-faint">코드 값({{ editing.code }})은 바꾸지 않습니다.<template v-if="!sel.addable"> 프로그램이 쓰는 값이라 사용을 끌 수 없습니다.</template></p>
      <template #footer>
        <button class="btn" :disabled="saving" @click="editing = null">취소</button>
        <button class="btn btn-primary" :disabled="!changed || !editing.name.trim() || saving" @click="saveEdit">{{ saving ? '저장하는 중…' : '저장' }}</button>
      </template>
    </Modal>

    <!-- 코드 추가 -->
    <Modal v-if="adding" title="코드 추가" @close="adding = null">
      <div class="border-l-2 border-brand pl-3.5">
        <p class="font-semibold">{{ sel.name }}</p>
        <p class="text-[0.86rem] leading-snug text-sub">{{ sel.description }}</p>
      </div>
      <div class="mt-4 space-y-3">
        <div>
          <label class="label mb-1 block" for="code-new-name">이름</label>
          <input id="code-new-name" v-model="adding.name" class="input" maxlength="100" autocomplete="off" :placeholder="sel.codes[0] ? `예: ${sel.codes[0].name}` : ''" />
          <p class="mt-1 text-[0.82rem] leading-snug text-faint">화면에서 고를 때 보이는 이름입니다. 이 그룹 안에서 겹치지 않아야 합니다.</p>
        </div>
        <div>
          <label class="label mb-1 block" for="code-new-desc">설명</label>
          <textarea id="code-new-desc" v-model="adding.description" rows="2" class="input" maxlength="1000" placeholder="이 코드가 어떤 때 쓰이는지 적습니다" />
        </div>
        <div class="border-t border-line pt-3">
          <div class="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
            <template v-for="i in EXTRA" :key="i">
              <label class="text-[0.88rem] text-sub" :for="`code-new-extra-${i}`">추가 내용 {{ i + 1 }}</label>
              <input :id="`code-new-extra-${i}`" v-model="adding.extras[i]" class="input" maxlength="1000" autocomplete="off" />
            </template>
          </div>
          <p class="mt-1.5 text-[0.82rem] leading-snug text-faint">코드마다 더 적어 두는 내용입니다. 칸마다 무엇을 적는지는 그룹의 설명을 따릅니다. 쓰지 않는 칸은 비워 둡니다.</p>
        </div>
      </div>
      <p class="mt-3 text-[0.82rem] leading-snug text-faint">코드 값은 추가할 때 시스템이 붙입니다(예: {{ sel.groupCode }}_{{ String(sel.codes.length + 1).padStart(2, '0') }}). 목록의 맨 아래에 들어가고, 순서는 추가한 뒤 바꿀 수 있습니다.</p>
      <template #footer>
        <button class="btn" :disabled="saving" @click="adding = null">취소</button>
        <button class="btn btn-primary" :disabled="!adding.name.trim() || saving" @click="add">{{ saving ? '추가하는 중…' : '추가' }}</button>
      </template>
    </Modal>
  </div>
</template>

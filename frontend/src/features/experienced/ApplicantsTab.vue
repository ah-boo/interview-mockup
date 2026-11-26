<script setup>
// 경력 > 지원자 · 질문: 채용 시스템에서 API로 지원자 정보를 가져오고, 가져온 지원자를 목록으로 본다.
// 신입의 지원자 · 질문 탭(features/newgrad/ApplicantsTab.vue)과 같은 구성이다: 왼쪽 목록 + 오른쪽 380px 카드.
// 다른 점: 엑셀 파일을 올리지 않는다. "지원자 정보 가져오기"를 누르면 서버가 채용 시스템을 불러 테이블 7개를 채운다. 면접 일정도 함께 들어온다(면접 일정 탭).
// 지금은 가져오기와 목록만 있다. 질문을 만드는 부분은 정해지면 이 탭에 넣는다.
import { computed, onMounted, ref, watch } from 'vue'
import { CircleCheckBig, CircleOff, DatabaseZap, RefreshCw, Users } from 'lucide-vue-next'
import ExperiencedHead from './ExperiencedHead.vue'
import CardHead from '@/components/CardHead.vue'
import EmptyState from '@/components/EmptyState.vue'
import SearchBox from '@/components/SearchBox.vue'
import FilterTabs from '@/components/FilterTabs.vue'
import Pager from '@/components/Pager.vue'
import { experiencedApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { mdhm } from '@/lib/format.js'
import { APPLICANT_TYPE, labelOf } from '@/lib/labels.js'

defineProps({ tab: { type: String, default: 'applicants' } })

const ui = useUi()
const sync = ref(null) // { items[{ table, name, rows }], lastSync, applicantCount, departments }
const list = ref({ items: [], total: 0 })
const loaded = ref(false)
const syncing = ref(false)
const q = ref('')
const type = ref('')
const dept = ref('')
const page = ref(0)
const SIZE = 50

const TYPE_TABS = [{ value: '', label: '전체' }, ...['PHD', 'CAREER', 'CAREER_PHD', 'CAREER_MASTER'].map((k) => ({ value: k, label: labelOf(APPLICANT_TYPE, k) }))]

async function loadList() {
  list.value = await experiencedApi.applicants({ q: q.value.trim(), applicantType: type.value, deptCode: dept.value, page: page.value, size: SIZE })
}
async function reload() {
  try {
    sync.value = await experiencedApi.applicantSync()
    await loadList()
  } catch (e) {
    ui.fail(e)
  } finally {
    loaded.value = true
  }
}
onMounted(reload)
// 검색 · 유형 · 지원부서를 바꾸면 첫 쪽부터 다시 읽는다
watch([q, type, dept], () => {
  page.value = 0
  loadList().catch((e) => ui.fail(e))
})
watch(page, () => loadList().catch((e) => ui.fail(e)))

const total = computed(() => sync.value?.applicantCount || 0)

async function runSync() {
  if (syncing.value) return
  syncing.value = true
  try {
    sync.value = await experiencedApi.runApplicantSync()
    // 가져온 뒤에는 없는 지원부서를 고르고 있을 수 있다
    if (dept.value && !sync.value.departments.some((d) => d.code === dept.value)) dept.value = ''
    page.value = 0
    await loadList()
    const s = sync.value.lastSync
    ui.toast(`지원자 정보를 가져왔습니다. 지원자 ${s.applicants}명${s.added ? ` (새 지원자 ${s.added}명)` : ''}, 면접 일정 ${s.interviews}건.`, 'ok')
  } catch (e) {
    ui.fail(e)
  } finally {
    syncing.value = false
  }
}

const educationOf = (a) => (a.finalEducation ? `${a.finalEducation.level}${a.finalEducation.integratedPhd ? '(석박사통합)' : ''} · ${a.finalEducation.majorName}` : '')
// 지원자마다 가져온 정보: [이름, 줄 수]
const infoOf = (a) => [['학력', a.counts.education], ['근무', a.counts.work], ['연구', a.counts.research], ['어학 · 자격', a.counts.certificate], ['활동', a.counts.activity], ['첨부', a.counts.attachment]]
</script>

<template>
  <div class="space-y-4">
    <ExperiencedHead tab="applicants">
      <template #actions>
        <button class="btn" :class="{ 'btn-primary': loaded && !total }" :disabled="!sync || syncing" @click="runSync">
          <RefreshCw :size="16" :class="{ 'animate-spin': syncing }" />{{ syncing ? '가져오는 중…' : '지원자 정보 가져오기' }}
        </button>
      </template>
    </ExperiencedHead>

    <!-- 목록의 열이 넓어 화면이 1400px보다 좁으면 오른쪽 카드를 목록 아래로 내린다(좁은 칸에서 표가 찌그러지지 않게) -->
    <div class="grid items-start gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_380px]">
      <section class="card min-w-0">
        <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
          <SearchBox v-model="q" placeholder="이름 또는 지원자ID" style="width: 180px" />
          <FilterTabs v-model="type" :options="TYPE_TABS" label="유형" />
          <select v-model="dept" class="input h-9 w-[150px] text-[0.9rem]" aria-label="지원부서" :title="sync?.departments.find((d) => d.code === dept)?.name || ''" :disabled="!sync?.departments.length">
            <option value="">지원부서 전체</option>
            <option v-for="d in sync?.departments || []" :key="d.code" :value="d.code">{{ d.name }}</option>
          </select>
          <span class="ml-auto pr-1 text-[0.88rem] tabular-nums text-faint">{{ list.total }}명</span>
        </div>

        <template v-if="list.items.length">
          <table class="w-full">
            <thead>
              <tr class="border-b border-line">
                <th class="th w-[170px] whitespace-nowrap">지원자</th>
                <th class="th w-[210px] whitespace-nowrap">유형 · 지원부서</th>
                <th class="th w-[230px] whitespace-nowrap">학력 · 대표 경력</th>
                <th class="th whitespace-nowrap">가져온 정보</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in list.items" :key="a.applicantId" class="row-line">
                <td class="td">
                  <span class="block whitespace-nowrap font-semibold">{{ a.name }}</span>
                  <span class="block whitespace-nowrap text-[0.84rem] tabular-nums text-faint">{{ a.applicantId }}</span>
                </td>
                <td class="td">
                  <span class="block whitespace-nowrap">{{ labelOf(APPLICANT_TYPE, a.applicantType) }}</span>
                  <span class="block max-w-[200px] truncate text-[0.84rem] text-faint" :title="a.applyDeptName">{{ a.applyDeptName }}</span>
                </td>
                <td class="td">
                  <span v-if="a.finalEducation" class="block max-w-[220px] truncate" :title="educationOf(a)">{{ educationOf(a) }}</span>
                  <span v-else class="block text-[0.86rem] text-faint">학력 없음</span>
                  <span v-if="a.mainCareer" class="block max-w-[220px] truncate text-[0.84rem] text-faint" :title="`${a.mainCareer.companyName} · ${a.mainCareer.jobDuty}`">{{ a.mainCareer.companyName }} · {{ a.mainCareer.jobDuty }}{{ a.mainCareer.employed ? ' (재직 중)' : '' }}</span>
                  <span v-else class="block text-[0.84rem] text-faint">근무경력 없음</span>
                </td>
                <td class="td text-[0.86rem] tabular-nums">
                  <span class="flex flex-wrap gap-x-2.5 gap-y-0.5">
                    <span v-for="x in infoOf(a)" :key="x[0]" :class="x[1] ? 'text-sub' : 'text-faint'">{{ x[0] }} {{ x[1] }}</span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
          <Pager v-model:page="page" :size="SIZE" :total="list.total" unit="명" />
        </template>
        <template v-else-if="loaded">
          <EmptyState v-if="total" title="찾는 지원자가 없습니다" hint="이름이나 지원자ID, 유형, 지원부서를 다시 확인해 주세요.">
            <template #icon><Users :size="22" /></template>
          </EmptyState>
          <EmptyState v-else title="가져온 지원자가 없습니다" hint="지원자 정보 가져오기를 눌러 채용 시스템에서 경력 지원자 정보를 가져와 주세요.">
            <template #icon><Users :size="22" /></template>
            <button type="button" class="btn btn-primary" :disabled="syncing" @click="runSync"><RefreshCw :size="16" :class="{ 'animate-spin': syncing }" />{{ syncing ? '가져오는 중…' : '지원자 정보 가져오기' }}</button>
          </EmptyState>
        </template>
        <p v-if="list.items.length" class="border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">‘지원자 기본’에 있는 지원자가 목록에 나옵니다. ‘가져온 정보’는 지원자마다 나머지 여섯 정보에서 지원자ID가 같은 줄의 수입니다. 대표 경력은 근무경력 가운데 대표경력으로 표시된 줄입니다.</p>
      </section>

      <section class="card">
        <CardHead :icon="DatabaseZap" title="가져온 지원자 정보"><span v-if="sync" class="text-[0.86rem] tabular-nums text-faint">{{ sync.items.length }}가지</span></CardHead>
        <div v-if="sync" class="space-y-3 p-4">
          <p class="flex items-center gap-2 text-[0.95rem]">
            <template v-if="syncing"><RefreshCw :size="17" class="animate-spin text-brand" />채용 시스템에서 가져오는 중입니다…</template>
            <template v-else-if="sync.lastSync"><CircleCheckBig :size="17" class="text-ok" />지원자 {{ sync.applicantCount }}명의 정보를 가져왔습니다</template>
            <template v-else><CircleOff :size="17" class="text-faint" />아직 가져온 적이 없습니다</template>
          </p>
          <p class="text-[0.86rem] leading-relaxed text-sub">경력 지원자 정보는 엑셀로 올리지 않고 채용 시스템에서 가져옵니다. 면접 일정도 함께 들어옵니다. 가져온 정보는 정보마다 저장소에 들어가고, 모든 정보는 지원자ID로 이어집니다.</p>
          <ul class="divide-y divide-line rounded-md bg-sunken text-[0.88rem]">
            <li v-for="t in sync.items" :key="t.table" class="flex items-center justify-between gap-3 px-3 py-2">
              <span class="font-semibold" :class="sync.lastSync ? '' : 'text-faint'">{{ t.name }}</span>
              <span v-if="sync.lastSync" class="tabular-nums text-sub">{{ t.rows.toLocaleString() }}건</span>
              <span v-else class="text-faint">가져오지 않음</span>
            </li>
          </ul>
          <p v-if="sync.lastSync" class="text-[0.86rem] tabular-nums text-sub">마지막으로 가져온 때 {{ mdhm(sync.lastSync.at) }} · {{ sync.lastSync.by }}</p>
          <p class="text-[0.78rem] leading-snug text-faint">다시 가져오면 채용 시스템의 지금 내용으로 바뀝니다. 이 화면에서는 지원자 정보를 고치지 않습니다.</p>
        </div>
      </section>
    </div>
  </div>
</template>

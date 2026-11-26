<script setup>
// 신입 > 지원자 · 질문: 지원자 엑셀 파일 8개(테이블마다 하나)를 올리고, 올라온 지원자를 목록으로 본다.
// 기존 목업의 "지원자 등록" 탭(왼쪽 목록 + 오른쪽 엑셀 업로드 카드)을 본보기로 썼다.
// 지금은 올리기와 목록만 있다. 질문을 만드는 부분은 정해지면 이 탭에 넣는다.
import { computed, onMounted, ref, watch } from 'vue'
import { CircleCheckBig, CircleOff, TriangleAlert, Upload, Users } from 'lucide-vue-next'
import NewGradHead from './NewGradHead.vue'
import ExcelUploadDialog from './ExcelUploadDialog.vue'
import CardHead from '@/components/CardHead.vue'
import EmptyState from '@/components/EmptyState.vue'
import SearchBox from '@/components/SearchBox.vue'
import FilterTabs from '@/components/FilterTabs.vue'
import Pager from '@/components/Pager.vue'
import { newGradApi } from '@/api/index.js'
import { useUi } from '@/stores/ui.js'
import { mdhm } from '@/lib/format.js'
import { APPLICANT_TYPE, labelOf } from '@/lib/labels.js'

const ui = useUi()
const files = ref(null) // { items[{ table, name, upload }], applicantCount, orphanRows }
const list = ref({ items: [], total: 0 })
const loaded = ref(false)
const q = ref('')
const type = ref('')
const page = ref(0)
const SIZE = 50
const dialog = ref(false)

// 파일 이름으로 어느 테이블인지 알아맞히는 낱말(목업용. 실제로는 서버가 첫 행의 열 이름으로 확인한다)
const KEYWORDS = {
  applicant: ['기본'], applicant_education: ['학력'], applicant_course: ['과목'], applicant_certificate: ['어학', '자격'],
  applicant_award: ['수상'], applicant_activity: ['활동'], applicant_career: ['경력사항', '경력'], applicant_essay: ['에세이'],
}
const kinds = computed(() => (files.value?.items || []).map((t) => ({ key: t.table, name: t.name, keywords: KEYWORDS[t.table] || [t.name] })))
const TYPE_TABS = [{ value: '', label: '전체' }, ...['OPEN', 'INTERN', 'SCHOLARSHIP'].map((k) => ({ value: k, label: labelOf(APPLICANT_TYPE, k) }))]

async function loadFiles() {
  files.value = await newGradApi.applicantFiles()
}
async function loadList() {
  list.value = await newGradApi.applicants({ q: q.value.trim(), applicantType: type.value, page: page.value, size: SIZE })
}
async function reload() {
  try {
    await Promise.all([loadFiles(), loadList()])
  } catch (e) {
    ui.fail(e)
  } finally {
    loaded.value = true
  }
}
onMounted(reload)
// 검색 · 유형을 바꾸면 첫 쪽부터 다시 읽는다
watch([q, type], () => {
  page.value = 0
  loadList().catch((e) => ui.fail(e))
})
watch(page, () => loadList().catch((e) => ui.fail(e)))

const uploadedCount = computed(() => (files.value?.items || []).filter((t) => t.upload).length)
const total = computed(() => files.value?.applicantCount || 0)
const baseMissing = computed(() => uploadedCount.value > 0 && !files.value.items.find((t) => t.table === 'applicant')?.upload)

const upload = (table, file) => newGradApi.uploadApplicantFile(table, file)
function uploaded() {
  reload()
  ui.toast('지원자 파일을 올렸습니다. 목록을 새로 읽었습니다.', 'ok')
}
// 지원자마다 올라온 정보: [이름, 줄 수]
const infoOf = (a) => [['학력', a.counts.education], ['과목', a.counts.course], ['어학 · 자격', a.counts.certificate], ['수상', a.counts.award], ['활동', a.counts.activity], ['경력', a.counts.career]]
</script>

<template>
  <div class="space-y-4">
    <NewGradHead tab="applicants">
      <template #actions>
        <button class="btn" :class="{ 'btn-primary': loaded && !total }" :disabled="!files" @click="dialog = true"><Upload :size="16" />지원자 파일 올리기</button>
      </template>
    </NewGradHead>

    <!-- 목록의 열이 넓어 화면이 1400px보다 좁으면 오른쪽 카드를 목록 아래로 내린다(좁은 칸에서 표가 찌그러지지 않게) -->
    <div class="grid items-start gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_380px]">
      <section class="card min-w-0">
        <div class="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
          <SearchBox v-model="q" placeholder="지원자 이름 또는 접수번호" />
          <FilterTabs v-model="type" :options="TYPE_TABS" label="유형" />
          <span class="ml-auto pr-1 text-[0.88rem] tabular-nums text-faint">{{ list.total }}명</span>
        </div>

        <template v-if="list.items.length">
          <table class="w-full">
            <thead>
              <tr class="border-b border-line">
                <th class="th w-[190px] whitespace-nowrap">지원자</th>
                <th class="th w-[90px] whitespace-nowrap">유형</th>
                <th class="th w-[190px] whitespace-nowrap">지원 직군</th>
                <th class="th w-[130px] whitespace-nowrap">전공계열</th>
                <th class="th whitespace-nowrap">올라온 정보</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in list.items" :key="a.applicantNo" class="row-line">
                <td class="td">
                  <span class="block whitespace-nowrap font-semibold">{{ a.name }}</span>
                  <span class="block whitespace-nowrap text-[0.84rem] tabular-nums text-faint">{{ a.applicantNo }}</span>
                </td>
                <td class="td whitespace-nowrap">{{ labelOf(APPLICANT_TYPE, a.applicantType) }}</td>
                <td class="td">
                  <span class="block max-w-[180px] truncate" :title="a.jobCategory">{{ a.jobCategory }}</span>
                  <span class="block max-w-[180px] truncate text-[0.84rem] text-faint" :title="`${a.applyDivision} · ${a.jobGroup}`">{{ a.applyDivision }} · {{ a.jobGroup }}</span>
                </td>
                <td class="td">
                  <span class="block whitespace-nowrap">{{ a.majorField }}</span>
                  <span class="block text-[0.84rem] text-faint">{{ a.finalEducation }}</span>
                </td>
                <td class="td text-[0.86rem] tabular-nums">
                  <span class="flex flex-wrap gap-x-2.5 gap-y-0.5">
                    <span v-for="x in infoOf(a)" :key="x[0]" :class="x[1] ? 'text-sub' : 'text-faint'">{{ x[0] }} {{ x[1] }}</span>
                    <span :class="a.counts.essay ? 'text-sub' : 'text-faint'">에세이 {{ a.counts.essay ? '있음' : '없음' }}</span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
          <Pager v-model:page="page" :size="SIZE" :total="list.total" unit="명" />
        </template>
        <template v-else-if="loaded">
          <EmptyState v-if="total" title="찾는 지원자가 없습니다" hint="이름이나 접수번호, 유형을 다시 확인해 주세요.">
            <template #icon><Users :size="22" /></template>
          </EmptyState>
          <EmptyState v-else title="등록된 지원자가 없습니다" :hint="baseMissing ? '기본사항 파일을 올려야 지원자가 목록에 나옵니다.' : '지원자 파일 올리기를 눌러 엑셀 파일 8개를 올려 주세요.'">
            <template #icon><Users :size="22" /></template>
            <button type="button" class="btn btn-primary" @click="dialog = true"><Upload :size="16" />지원자 파일 올리기</button>
          </EmptyState>
        </template>
        <p v-if="list.items.length" class="border-t border-line px-4 py-2.5 text-[0.8rem] leading-snug text-faint">기본사항 파일에 있는 지원자가 목록에 나옵니다. ‘올라온 정보’는 지원자마다 나머지 일곱 파일에서 접수번호가 같은 줄의 수입니다.</p>
      </section>

      <section class="card">
        <CardHead :icon="Upload" title="지원자 파일"><span v-if="files" class="text-[0.86rem] tabular-nums text-faint">{{ uploadedCount }} / {{ files.items.length }}개</span></CardHead>
        <div v-if="files" class="space-y-3 p-4">
          <p class="flex items-center gap-2 text-[0.95rem]">
            <template v-if="uploadedCount === files.items.length"><CircleCheckBig :size="17" class="text-ok" />파일 8개를 모두 올렸습니다</template>
            <template v-else-if="uploadedCount"><TriangleAlert :size="17" class="text-warn" />파일 {{ files.items.length - uploadedCount }}개를 아직 올리지 않았습니다</template>
            <template v-else><CircleOff :size="17" class="text-faint" />아직 올린 파일이 없습니다</template>
          </p>
          <p class="text-[0.86rem] leading-relaxed text-sub">신입 지원자 정보는 엑셀 파일 8개로 받습니다. 파일 하나가 정보 하나이고, 올리면 그 정보의 저장소에 들어갑니다. 모든 파일은 접수번호로 이어집니다.</p>
          <ul class="divide-y divide-line rounded-md bg-sunken text-[0.88rem]">
            <li v-for="t in files.items" :key="t.table" class="flex items-center justify-between gap-3 px-3 py-2">
              <span class="font-semibold" :class="t.upload ? '' : 'text-faint'">{{ t.name }}</span>
              <span v-if="t.upload" class="min-w-0 truncate text-right tabular-nums text-sub" :title="`${t.upload.fileName} · ${t.upload.uploadedBy}`">{{ t.upload.rows }}행 · {{ mdhm(t.upload.uploadedAt) }}</span>
              <span v-else class="text-faint">올리지 않음</span>
            </li>
          </ul>
          <p v-if="baseMissing" class="flex items-start gap-2 text-[0.84rem] leading-snug text-warn"><TriangleAlert :size="15" class="mt-0.5 shrink-0" />기본사항 파일이 없어 지원자가 목록에 나오지 않습니다. 기본사항을 올려 주세요.</p>
          <p v-else-if="files.orphanRows" class="flex items-start gap-2 text-[0.84rem] leading-snug text-warn"><TriangleAlert :size="15" class="mt-0.5 shrink-0" />기본사항에 없는 접수번호의 줄이 {{ files.orphanRows }}개 있습니다. 그 줄은 어느 지원자에게도 붙지 않습니다.</p>
          <p class="text-[0.78rem] leading-snug text-faint">같은 정보의 파일을 다시 올리면 그 정보 전체가 새 파일의 내용으로 바뀝니다. 다른 정보는 그대로입니다.</p>
        </div>
      </section>
    </div>

    <ExcelUploadDialog
      v-if="dialog"
      title="지원자 파일 올리기"
      :kinds="kinds"
      hint="파일 8개를 한 번에 고를 수 있습니다 · 파일 하나가 정보 하나 · 첫 행은 열 이름"
      :notes="['모든 파일은 접수번호로 이어집니다. 기본사항에 있는 지원자가 목록에 나옵니다.', '여덟 개를 한 번에 올리지 않아도 됩니다. 빠진 정보는 나중에 그 파일만 올리면 됩니다.', '같은 정보의 파일을 다시 올리면 그 정보 전체가 새 파일의 내용으로 바뀝니다.']"
      :upload="upload"
      @uploaded="uploaded"
      @close="dialog = false"
    />
  </div>
</template>

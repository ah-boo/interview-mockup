// DB 설계 문서(docs/db-design.md)의 표별 설명에서 Oracle 19c 생성 스크립트(docs/db-schema-oracle.sql)를 만든다.
// 칸(이름 · 형식 · NULL · 뜻)은 문서의 표에서 읽고, 제약 · 인덱스 · 처음 값은 아래 CONSTRAINTS 에 적는다.
// 문서에 표를 더하거나 제약을 바꾸면 CONSTRAINTS 도 함께 고친 뒤 다시 돌린다: node tools/db/build-oracle-ddl.js
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', '..')
const DOC = path.join(ROOT, 'docs', 'db-design.md')
const OUT = path.join(ROOT, 'docs', 'db-schema-oracle.sql')

const NEW_GRAD_KINDS = ['APPLICANT', 'EDUCATION', 'COURSE', 'CERTIFICATE', 'AWARD', 'ACTIVITY', 'CAREER', 'ESSAY']
const list = (values) => values.map((v) => `'${v}'`).join(', ')
const yesNo = (column) => ({ name: `${column}_check`, check: `${column} IS NULL OR ${column} IN ('Y', 'N')` })
const uploadKey = { name: 'upload_id_foreign_key', columns: ['upload_id'], references: 'new_grad_applicant_upload(id)' }

// 표마다: unique(유니크), check(검사), foreignKeys(우리 표끼리의 외래 키), indexes(찾기용), seed(처음 값)
const CONSTRAINTS = {
  permission: {
    unique: [{ name: 'permission_code_unique', columns: ['permission_code'] }],
    check: [{ name: 'is_enabled_check', check: "is_enabled IN ('Y', 'N')" }],
    seed: [
      "INSERT INTO permission (permission_code, permission_name, description, sort_order, is_enabled, created_at) VALUES ('ADMIN', '관리자', '에이전트 · 지원자 · 면접 일정 · 시스템 관리를 모두 쓴다', 1, 'Y', SYSTIMESTAMP);",
      "INSERT INTO permission (permission_code, permission_name, description, sort_order, is_enabled, created_at) VALUES ('INTERVIEWER', '면접위원', '맡은 면접의 사전 리포트 · 질문 · 면접 방 · 리포트를 본다', 2, 'Y', SYSTIMESTAMP);",
    ],
  },
  permission_assignment: {
    unique: [{ name: 'target_unique', columns: ['permission_id', 'employee_number', 'department_code', 'grant_source'] }],
    check: [
      { name: 'one_target_check', check: '(employee_number IS NOT NULL AND department_code IS NULL) OR (employee_number IS NULL AND department_code IS NOT NULL)' },
      { name: 'department_manual_check', check: "department_code IS NULL OR grant_source = 'MANUAL'" },
      { name: 'grant_source_check', check: `grant_source IN (${list(['MANUAL', 'NEW_GRAD_SCHEDULE', 'EXPERIENCED_SCHEDULE'])})` },
      { name: 'period_check', check: 'end_at IS NULL OR end_at > start_at' },
    ],
    foreignKeys: [{ name: 'permission_id_foreign_key', columns: ['permission_id'], references: 'permission(id)' }],
    indexes: [{ name: 'employee_number_index', columns: ['employee_number'] }, { name: 'department_code_index', columns: ['department_code'] }],
  },
  new_grad_applicant_upload: {
    check: [
      { name: 'information_kind_check', check: `information_kind IN (${list(NEW_GRAD_KINDS)})` },
      { name: 'applicant_type_scope_check', check: `applicant_type_scope IS NULL OR applicant_type_scope IN (${list(['OPEN', 'INTERN', 'SCHOLARSHIP'])})` },
    ],
    indexes: [{ name: 'information_kind_index', columns: ['information_kind', 'created_at'] }],
  },
  new_grad_applicant: {
    unique: [{ name: 'applicant_number_unique', columns: ['applicant_number'] }],
    check: [{ name: 'applicant_type_check', check: `applicant_type IN (${list(['OPEN', 'INTERN', 'SCHOLARSHIP'])})` }],
    foreignKeys: [uploadKey],
  },
  new_grad_applicant_education: {
    unique: [{ name: 'sequence_unique', columns: ['applicant_number', 'sequence_number'] }],
    check: [yesNo('is_apply_education')],
    foreignKeys: [uploadKey],
  },
  new_grad_applicant_course: { foreignKeys: [uploadKey], indexes: [{ name: 'applicant_number_index', columns: ['applicant_number'] }] },
  new_grad_applicant_certificate: { foreignKeys: [uploadKey], indexes: [{ name: 'applicant_number_index', columns: ['applicant_number'] }] },
  new_grad_applicant_award: { unique: [{ name: 'sequence_unique', columns: ['applicant_number', 'sequence_number'] }], foreignKeys: [uploadKey] },
  new_grad_applicant_activity: { unique: [{ name: 'sequence_unique', columns: ['applicant_number', 'sequence_number'] }], foreignKeys: [uploadKey] },
  new_grad_applicant_career: {
    unique: [{ name: 'sequence_unique', columns: ['applicant_number', 'sequence_number'] }],
    check: [yesNo('is_intern')],
    foreignKeys: [uploadKey],
  },
  new_grad_applicant_essay: { unique: [{ name: 'applicant_number_unique', columns: ['applicant_number'] }], foreignKeys: [uploadKey] },
}

// ---- 문서 읽기 ----
const doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const plain = (s) => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()
const quote = (s) => `'${s.replace(/'/g, "''")}'`

const tables = []
const sections = doc.split(/\n(?=### )/)
for (const sec of sections) {
  const head = sec.match(/^### 3\.\d+ `([a-z_]+)` — (.+)$/m)
  if (!head) continue
  const columns = []
  for (const line of sec.split('\n')) {
    const m = line.match(/^\| `([a-z_0-9]+)` \| ((?:NUMBER|VARCHAR2|TIMESTAMP|CLOB)[^|]*?) \| ([YN]) \| ([^|]*) \|/)
    if (m) columns.push({ name: m[1], type: m[2].trim(), nullable: m[3] === 'Y', meaning: plain(m[4]) })
  }
  tables.push({ name: head[1], title: plain(head[2]), columns })
}

// ---- 검사 ----
const problems = []
for (const t of tables) {
  if (!t.columns.length) problems.push(`${t.name}: 칸을 못 읽음`)
  if (!t.columns.some((c) => c.name === 'id')) problems.push(`${t.name}: id 칸이 없음`)
  if (!CONSTRAINTS[t.name]) problems.push(`${t.name}: 도구의 CONSTRAINTS 에 없음`)
  const names = new Set(t.columns.map((c) => c.name))
  const c = CONSTRAINTS[t.name] || {}
  ;[...(c.unique || []), ...(c.foreignKeys || []), ...(c.indexes || [])].forEach((k) =>
    k.columns.forEach((col) => names.has(col) || problems.push(`${t.name}: 제약 ${k.name} 의 칸 ${col} 이 문서에 없음`)),
  )
}
Object.keys(CONSTRAINTS).forEach((n) => tables.some((t) => t.name === n) || problems.push(`CONSTRAINTS 의 ${n} 가 문서에 없음`))
const tooLong = []
const checkName = (n) => n.length > 128 && tooLong.push(n)
if (problems.length) {
  console.error('멈춤:\n- ' + problems.join('\n- '))
  process.exit(1)
}

// ---- 쓰기 ----
const out = []
out.push('-- DSInterview DB 생성 스크립트 (Oracle 19c)')
out.push('-- 이 파일은 손으로 고치지 않는다. docs/db-design.md 를 고친 뒤 node tools/db/build-oracle-ddl.js 로 다시 만든다.')
out.push(`-- 표 ${tables.length}개. 사내 유저 · 부서 표로는 외래 키를 걸지 않는다.`)
out.push('')
for (const t of tables) {
  const c = CONSTRAINTS[t.name]
  checkName(t.name)
  out.push(`-- ${t.name}: ${t.title}`)
  out.push(`CREATE TABLE ${t.name} (`)
  const lines = t.columns.map((col) => {
    const type = col.name === 'id' ? `${col.type} GENERATED BY DEFAULT AS IDENTITY` : col.type
    checkName(col.name)
    // 자동 번호 칸은 Oracle이 NOT NULL 을 저절로 건다
    const notNull = !col.nullable && col.name !== 'id' ? ' NOT NULL' : ''
    return `  ${col.name.padEnd(28)} ${type}${notNull}`
  })
  const named = (n) => { const full = `${t.name}_${n}`; checkName(full); return full }
  lines.push(`  CONSTRAINT ${named('primary_key')} PRIMARY KEY (id)`)
  ;(c.unique || []).forEach((u) => lines.push(`  CONSTRAINT ${named(u.name)} UNIQUE (${u.columns.join(', ')})`))
  ;(c.check || []).forEach((k) => lines.push(`  CONSTRAINT ${named(k.name)} CHECK (${k.check})`))
  ;(c.foreignKeys || []).forEach((f) => lines.push(`  CONSTRAINT ${named(f.name)} FOREIGN KEY (${f.columns.join(', ')}) REFERENCES ${f.references}`))
  out.push(lines.join(',\n'))
  out.push(');')
  ;(c.indexes || []).forEach((i) => out.push(`CREATE INDEX ${named(i.name)} ON ${t.name} (${i.columns.join(', ')});`))
  out.push(`COMMENT ON TABLE ${t.name} IS ${quote(t.title)};`)
  t.columns.forEach((col) => out.push(`COMMENT ON COLUMN ${t.name}.${col.name} IS ${quote(col.meaning)};`))
  out.push('')
}
const seeds = tables.flatMap((t) => CONSTRAINTS[t.name].seed || [])
if (seeds.length) {
  out.push('-- 처음 값')
  out.push(...seeds)
  out.push('COMMIT;')
  out.push('')
}
if (tooLong.length) {
  console.error('128자를 넘는 이름: ' + tooLong.join(', '))
  process.exit(1)
}
fs.writeFileSync(OUT, out.join('\n'))
console.log(`만듦: ${path.relative(ROOT, OUT)} (표 ${tables.length}개, 칸 ${tables.reduce((n, t) => n + t.columns.length, 0)}개)`)

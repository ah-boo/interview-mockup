// 표 한눈에 보기(docs/20261204/tables.md)를 생성 스크립트(.sql)에서 만든다.
// 표 이름 · 한국어 이름 · 칸 수 · 기본 키 · 가리키는 표를 영역별로 모은다.
// 설계 .sql 을 다시 만든 뒤 이 스크립트도 다시 돌린다: node tools/db/build-table-list-20261204.js
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '../../docs/20261204');

const AREAS = [
  ['신입 지원자', 'new-grad-db'],
  ['신입 면접 일정', 'new-grad-schedule-db'],
  ['신입 사전 리포트와 질문', 'new-grad-generation-db'],
  ['페르소나', 'persona-db'],
  ['에이전트', 'agent-db'],
  ['시스템 관리', 'system-db'],
  ['경력', 'experienced-db'],
];

const out = [];
let total = 0;
const sections = [];
const edges = [];
for (const [area, base] of AREAS) {
  const sql = fs.readFileSync(path.join(dir, base + '.sql'), 'utf8').replace(/\r\n/g, '\n');
  const rows = [];
  const re = /CREATE TABLE (\w+) \(\n([\s\S]*?)\n\);/g;
  let m;
  while ((m = re.exec(sql))) {
    const name = m[1];
    const body = m[2].split('\n');
    const cols = body.filter((l) => /^  \w+ /.test(l) && !/^  CONSTRAINT /.test(l)).length;
    const pk = (m[2].match(/PRIMARY KEY \(([^)]+)\)/) || [, ''])[1];
    const cm = sql.match(new RegExp(`COMMENT ON TABLE ${name} IS '([^']*)'`));
    const ko = cm ? cm[1].replace(/''/g, "'") : '';
    const refs = new Set();
    const nullable = {};
    for (const l of body) {
      const c = l.match(/^  (\w+)\s+\S/);
      if (c && c[1] !== 'CONSTRAINT') nullable[c[1]] = !/NOT NULL/.test(l);
    }
    const fre = new RegExp(`ALTER TABLE ${name} ADD CONSTRAINT \\w+ FOREIGN KEY \\(([^)]+)\\) REFERENCES (\\w+)\\(`, 'g');
    let f;
    while ((f = fre.exec(sql))) {
      refs.add(f[2] === name ? '(자기 자신)' : f[2]);
      const fcols = f[1].split(',').map((x) => x.trim());
      edges.push({ parent: f[2], child: name, label: fcols.join(', '), optional: nullable[fcols[0]], soft: false });
    }
    // 외래 키 없이 지원자 번호로 잇는 연결(점선)
    const baseApplicant = name.startsWith('new_grad_') ? 'new_grad_applicant' : name.startsWith('experienced_') ? 'experienced_applicant' : null;
    if (baseApplicant && name !== baseApplicant && 'applicant_number' in nullable && !edges.some((x) => x.child === name && x.parent === baseApplicant))
      edges.push({ parent: baseApplicant, child: name, label: name.startsWith('new_grad_') ? '시즌 · 접수번호' : '지원자ID', optional: nullable.applicant_number, soft: true });
    const self = refs.delete('(자기 자신)');
    rows.push({ name, ko, cols, pk, refs: self ? [...refs, '(자기 자신)'] : [...refs] });
  }
  total += rows.length;
  sections.push({ area, base, rows });
}

out.push('# 표 한눈에 보기 (새 설계, 2026-12-04 ~)');
out.push('');
out.push(`> 이 문서는 \`tools/db/build-table-list-20261204.js\` 가 각 영역의 생성 스크립트(\`.sql\`)를 읽어 만든다. 손으로 고치지 않는다. 칸 하나하나의 뜻은 영역 문서의 표별 칸을 본다.`);
out.push('>');
out.push(`> 표는 모두 ${total}개다: ${sections.map((s) => `${s.area} ${s.rows.length}`).join(' · ')}. 칸 수는 끝 다섯 칸(삭제 유무 · 등록아이디 · 등록일 · 수정아이디 · 수정일)을 포함한다. 사용자 · 부서는 사내 표를 읽기만 하므로 여기 없다.`);
out.push('>');
out.push('> "가리키는 표"는 외래 키(다른 표의 줄을 가리키는 칸, DB가 지키는 연결)만 적는다. 지원자 정보 표들은 일부러 외래 키 없이 지원자 번호 글자로 기본 표와 잇는다(신입은 채용 시즌만 외래 키). 그래서 "없음"이어도 지원자 번호로 이어진 표가 있다.');
out.push('');
out.push('| 영역 | 표 수 | 문서 |');
out.push('|---|---|---|');
for (const s of sections) out.push(`| ${s.area} | ${s.rows.length} | [\`${s.base}.md\`](${s.base}.md) |`);
out.push('');
sections.forEach((s, i) => {
  out.push(`## ${i + 1}. ${s.area} (표 ${s.rows.length}개)`);
  out.push('');
  out.push('| # | 표 | 이름 | 칸 | 기본 키 | 가리키는 표 |');
  out.push('|---|---|---|---|---|---|');
  s.rows.forEach((r, j) => {
    out.push(`| ${j + 1} | \`${r.name}\` | ${r.ko} | ${r.cols} | \`${r.pk}\` | ${r.refs.length ? r.refs.map((x) => (x.startsWith('(') ? x : '`' + x + '`')).join(' · ') : '없음'} |`);
  });
  out.push('');
});
const koOf = {};
sections.forEach((s) => s.rows.forEach((r) => (koOf[r.name] = r.ko)));
const line = (x) => `    ${x.parent} ${x.optional ? '|o' : '||'}${x.soft ? '..' : '--'}o{ ${x.child} : "${x.label}"`;
const n = sections.length + 1;
out.push(`## ${n}. 연관도`);
out.push('');
out.push('실선은 외래 키, 점선은 외래 키 없이 지원자 번호(신입은 시즌 · 접수번호, 경력은 지원자ID)로 잇는 연결이다. `||` 는 꼭 하나, `|o` 는 없을 수도 있음(잇는 칸이 비어도 됨), `o{` 는 여럿이다. 선 위의 글은 잇는 칸이다. 사내 표(사용자 · 부서)를 사번으로 읽는 연결은 그리지 않는다.');
out.push('');
out.push(`### ${n}.1 그림`);
out.push('');
out.push('```mermaid');
out.push('erDiagram');
for (const x of edges) out.push(line(x));
out.push('```');
out.push('');
out.push(`### ${n}.2 글로 보기 (부모 표 → 그 표를 가리키는 표)`);
out.push('');
out.push('| 부모 표 | 이름 | 가리키는 표(잇는 칸) |');
out.push('|---|---|---|');
for (const p of [...new Set(edges.map((x) => x.parent))]) {
  const kids = edges
    .filter((x) => x.parent === p)
    .map((x) => `${x.child === p ? '(자기 자신)' : '`' + x.child + '`'}(${x.label}${x.soft ? ', 점선' : ''})`);
  out.push(`| \`${p}\` | ${koOf[p] || ''} | ${kids.join(' · ')} |`);
}
const alone = Object.keys(koOf).filter((t) => !edges.some((x) => x.parent === t || x.child === t));
out.push('');
out.push(`어느 표와도 잇지 않는 표: ${alone.length ? alone.map((t) => '`' + t + '`(' + koOf[t] + ')').join(' · ') : '없음'}.`);
out.push('');
fs.writeFileSync(path.join(dir, 'tables.md'), out.join('\n'));
console.log(`tables.md: 표 ${total}개`);

// 이미 만든 DB에 표 · 칸 설명(COMMENT)만 다시 넣는 스크립트를 만든다.
//   docs/20261204/comments.sql     : 설계 이름 그대로의 표
//   docs/20261204/comments-dev.sql : 이름 앞에 DEV_ 가 붙은 표(사내 개발 DB. 2026-12-07 사용자 "지금 만들어진건 DEV_로 붙여진 테이블들이야")
// 2026-12-07 사용자: "내부로 들어가서 디비를 만들었는데 코멘트가 작성이 되지 않았어. 코멘트를 등록할 수 있도록 sql문 만들어줘"
// 원본은 각 생성 스크립트(docs/20261204/*.sql)의 COMMENT ON 문이다. 생성 스크립트를 다시 만든 뒤 이 스크립트도 다시 돌린다.
// 실행: node tools/db/build-comments-20261204.js
const fs = require('fs')
const path = require('path')

const DIR = path.join(__dirname, '../../docs/20261204')
// 표를 만드는 순서(README 와 같다). sequences.sql 은 설명이 없다.
const FILES = ['agent-db.sql', 'persona-db.sql', 'system-db.sql', 'new-grad-db.sql', 'new-grad-schedule-db.sql', 'new-grad-generation-db.sql', 'experienced-db.sql']

function build(prefix, file) {
  const out = [
    `-- 이미 만든 표${prefix ? `(이름 앞에 ${prefix} 가 붙은 표)` : ''}에 표 · 칸 설명(COMMENT)만 넣는다. Oracle 19c.`,
    '-- tools/db/build-comments-20261204.js 가 각 생성 스크립트의 COMMENT ON 문을 모아 만든다. 손으로 고치지 않는다.',
    '-- 여러 번 돌려도 된다(COMMENT 는 덮어쓴다). 표를 만든 사용자(스키마)로 접속해 스크립트 전체를 실행한다.',
    '-- 파일은 UTF-8 이다. 한글이 깨지면 실행 도구의 파일 인코딩을 UTF-8 로 맞춘다.',
    '-- 표나 칸이 없으면 그 줄만 ORA-00942(표 없음) · ORA-00904(칸 없음)가 나고 나머지는 들어간다.',
    '',
  ]
  let total = 0
  const tables = []
  for (const f of FILES) {
    const lines = fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n').split('\n')
      .filter((l) => l.startsWith('COMMENT ON '))
      .map((l) => l.replace(/^COMMENT ON (TABLE|COLUMN) (\w+)/, (_, kind, t) => `COMMENT ON ${kind} ${prefix}${t}`))
    if (!lines.length) throw new Error(`${f} 에 COMMENT 가 없습니다`)
    const t = lines.filter((l) => l.startsWith('COMMENT ON TABLE ')).map((l) => l.split(' ')[3])
    tables.push(...t)
    out.push(`-- ${f}: 표 ${t.length}개 · 설명 ${lines.length}줄`, ...lines, '')
    total += lines.length
  }
  const names = tables.map((t) => `'${t.toUpperCase()}'`).join(', ')
  out.push('COMMIT;', '')
  out.push('-- 확인 1: 설명이 빠진 칸(0줄이어야 한다)')
  out.push(`-- SELECT table_name, column_name FROM user_col_comments WHERE comments IS NULL AND table_name IN (${names}) ORDER BY 1, 2;`)
  out.push('-- 확인 2: 설계에는 있는데 DB에 없는 표(0줄이어야 한다)')
  out.push(`-- SELECT column_value AS table_name FROM TABLE(sys.odcivarchar2list(${names})) WHERE column_value NOT IN (SELECT table_name FROM user_tables);`, '')
  fs.writeFileSync(path.join(DIR, file), out.join('\n'))
  console.log(`${file}: 표 ${tables.length}개 · 설명 ${total}줄`)
}
build('', 'comments.sql')
build('DEV_', 'comments-dev.sql')

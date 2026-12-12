// 이미 만든 DB를 2026-12-09 "질문마다 페르소나" 설계로 바꾸는 변경 스크립트를 만든다.
//   docs/20261204/alter-20261209-question-persona.sql     : 설계 이름 그대로의 표
//   docs/20261204/alter-20261209-question-persona-dev.sql : 이름 앞에 DEV_ 가 붙은 표(사내 개발 DB)
// 바뀌는 것(new-grad-generation-db.md 2.2의 8번, experienced-db.md 2절 9번 6a):
//   질문 줄에 persona_id · generated_question_set_id 를 더하고 채운다, 묶음의 persona_id 를 없앤다,
//   면접위원 묶음은 고른 질문만(CHECK), 질문 줄의 만든 묶음 CHECK, 외래 키 · 인덱스 · 설명.
// 실행: node tools/db/build-alter-20261209-question-persona.js (생성 스크립트를 먼저 돌려 둔다. 설명 글을 거기서 읽는다)
const fs = require('fs')
const path = require('path')

const DIR = path.join(__dirname, '../../docs/20261204')
const TRACKS = [
  { sqlFile: 'new-grad-generation-db.sql', set: 'new_grad_question_set', q: 'new_grad_question', short: 'new_grad_question', setShort: 'new_grad_question_set', setCheck: 17, qCheck: 6, title: '신입' },
  { sqlFile: 'experienced-db.sql', set: 'experienced_question_set', q: 'experienced_question', short: 'exp_question', setShort: 'exp_question_set', setCheck: 14, qCheck: 6, title: '경력' },
]

function build(prefix, file) {
  const T = (n) => `${prefix}${n}`
  const out = [
    `-- 2026-12-09 "질문마다 페르소나" 설계로 이미 만든 표${prefix ? `(이름 앞에 ${prefix} 가 붙은 표)` : ''}를 바꾼다. Oracle 19c.`,
    '-- tools/db/build-alter-20261209-question-persona.js 가 만든다. 손으로 고치지 않는다.',
    '-- 한 번만 돌린다. 표를 만든 사용자(스키마)로 접속해 스크립트 전체를 실행한다(SQL Developer 는 F5).',
    '-- 이미 있는 질문 줄은 묶음의 페르소나와 옮겨 적은 관계로 새 칸을 채운다. 묶음의 persona_id 칸은 마지막에 지운다(그 칸의 외래 키 · 인덱스도 함께 지워진다).',
    '-- "면접위원 묶음은 고른 질문만" CHECK 는 예전에 "페르소나 적용하기"로 만든 줄이 있을 수 있어 NOVALIDATE 로 건다(이미 있는 줄은 보지 않고 새 줄부터 막는다).',
    '',
    'SET SERVEROUTPUT ON',
    '',
  ]
  for (const t of TRACKS) {
    const sql = fs.readFileSync(path.join(DIR, t.sqlFile), 'utf8').replace(/\r\n/g, '\n')
    const comment = (col) => {
      const line = sql.split('\n').find((l) => l.startsWith(`COMMENT ON COLUMN ${t.q}.${col} IS `))
      if (!line) throw new Error(`${t.sqlFile} 에 ${t.q}.${col} 설명이 없습니다`)
      return line.replace(`COMMENT ON COLUMN ${t.q}.`, `COMMENT ON COLUMN ${T(t.q)}.`)
    }
    const setComment = sql.split('\n').find((l) => l.startsWith(`COMMENT ON COLUMN ${t.set}.regeneration_scope IS `))
    const genCheck = sql.split('\n').find((l) => l.includes(`CONSTRAINT ${t.short}_check_${t.qCheck} CHECK`))
    const scopeCheck = sql.split('\n').find((l) => l.includes(`CONSTRAINT ${t.setShort}_check_${t.setCheck} CHECK`))
    if (!genCheck || !genCheck.includes('generated_question_set_id')) throw new Error(`${t.title} 질문 CHECK 번호가 맞지 않습니다`)
    if (!scopeCheck || !scopeCheck.includes("regeneration_scope = 'SELECTED'")) throw new Error(`${t.title} 묶음 CHECK 번호가 맞지 않습니다`)
    const checkBody = (l) => l.trim().replace(/^CONSTRAINT \w+ CHECK /, '').replace(/,$/, '')
    out.push(
      `-- ===== ${t.title}: ${T(t.q)} =====`,
      `-- 1. 칸 더하기`,
      `ALTER TABLE ${T(t.q)} ADD (persona_id VARCHAR2(20 CHAR), generated_question_set_id VARCHAR2(20 CHAR));`,
      '',
      `-- 2. 그 묶음에서 AI가 만든 줄: 만든 묶음 = 자기 묶음, 페르소나 = 묶음의 페르소나`,
      `UPDATE ${T(t.q)} q SET q.generated_question_set_id = q.question_set_id,`,
      `  q.persona_id = (SELECT s.persona_id FROM ${T(t.set)} s WHERE s.question_set_id = q.question_set_id)`,
      ` WHERE q.copied_from_question_id IS NULL;`,
      '',
      `-- 3. 옮겨 적은 줄: 바탕 줄의 값을 그대로(여러 번 옮겨 적었으면 채워질 때까지 되풀이)`,
      'DECLARE',
      '  n PLS_INTEGER;',
      'BEGIN',
      '  LOOP',
      `    UPDATE ${T(t.q)} q SET (q.generated_question_set_id, q.persona_id) =`,
      `      (SELECT b.generated_question_set_id, b.persona_id FROM ${T(t.q)} b WHERE b.question_id = q.copied_from_question_id)`,
      `     WHERE q.generated_question_set_id IS NULL AND q.copied_from_question_id IS NOT NULL`,
      `       AND EXISTS (SELECT 1 FROM ${T(t.q)} b WHERE b.question_id = q.copied_from_question_id AND b.generated_question_set_id IS NOT NULL);`,
      '    n := SQL%ROWCOUNT;',
      '    EXIT WHEN n = 0;',
      '  END LOOP;',
      `  SELECT COUNT(*) INTO n FROM ${T(t.q)} WHERE generated_question_set_id IS NULL;`,
      `  DBMS_OUTPUT.PUT_LINE('${T(t.q)}: 만든 묶음을 채우지 못한 줄 ' || n || '개(0이어야 한다)');`,
      `  IF n > 0 THEN RAISE_APPLICATION_ERROR(-20001, '${T(t.q)}: 만든 묶음을 채우지 못한 줄이 있습니다. 바탕 줄이 없는 옮겨 적은 줄을 확인하세요.'); END IF;`,
      'END;',
      '/',
      'COMMIT;',
      '',
      `-- 4. 제약 · 인덱스`,
      `ALTER TABLE ${T(t.q)} MODIFY (generated_question_set_id NOT NULL);`,
      `ALTER TABLE ${T(t.q)} ADD CONSTRAINT ${T(t.short)}_check_${t.qCheck} CHECK ${checkBody(genCheck)};`,
      `ALTER TABLE ${T(t.q)} ADD CONSTRAINT ${T(t.short)}_persona_id_foreign_key FOREIGN KEY (persona_id) REFERENCES ${T('persona')}(persona_id);`,
      `ALTER TABLE ${T(t.q)} ADD CONSTRAINT ${T(t.short)}_generated_question_set_id_foreign_key FOREIGN KEY (generated_question_set_id) REFERENCES ${T(t.set)}(question_set_id);`,
      `CREATE INDEX ${T(t.short)}_persona_id_index ON ${T(t.q)} (persona_id);`,
      `CREATE INDEX ${T(t.short)}_generated_question_set_id_index ON ${T(t.q)} (generated_question_set_id);`,
      `ALTER TABLE ${T(t.set)} ADD CONSTRAINT ${T(t.setShort)}_check_${t.setCheck} CHECK ${checkBody(scopeCheck)} ENABLE NOVALIDATE;`,
      '',
      `-- 5. 설명`,
      comment('persona_id'),
      comment('generated_question_set_id'),
      setComment.replace(`COMMENT ON COLUMN ${t.set}.`, `COMMENT ON COLUMN ${T(t.set)}.`),
      '',
      `-- 6. 묶음의 페르소나 칸 지우기(외래 키 · 인덱스도 함께 지워진다)`,
      `ALTER TABLE ${T(t.set)} DROP COLUMN persona_id;`,
      '',
    )
  }
  out.push('-- 확인: 새 칸이 생기고 묶음의 persona_id 가 없어졌는지')
  out.push(`-- SELECT table_name, column_name, nullable FROM user_tab_columns WHERE table_name IN (${TRACKS.flatMap((t) => [t.q, t.set]).map((n) => `'${T(n).toUpperCase()}'`).join(', ')}) AND column_name IN ('PERSONA_ID', 'GENERATED_QUESTION_SET_ID') ORDER BY 1, 2;`, '')
  fs.writeFileSync(path.join(DIR, file), out.join('\n'))
  console.log(file)
}
build('', 'alter-20261209-question-persona.sql')
build('DEV_', 'alter-20261209-question-persona-dev.sql')

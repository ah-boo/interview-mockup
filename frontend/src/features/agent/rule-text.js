// 질문 유형의 대상 조건(글로 적는 방식)을 읽고 검사하는 도우미.
// 가져온 곳: 참고 목업(dsinterview_mockup.html 12/2판)의 질문 유형 2단계 "누구에게 물을까"(descToks · ambig · fieldGroups · plainRule).
// 2026-12-02 사용자 결정("권장대로"): 대상 조건을 지원자 정보 · 항목 · 조건을 고르는 칸 대신, 글 한 덩이로 적고 그 안에 「지원자 정보.항목」을 넣는 참고 목업 방식으로 다시 바꿨다.
//   - 「…」 안은 화면 이름이다(예: 「수상경력.수상명」). 저장도 이 글 그대로 한다. AI에게도 이 글이 그대로 간다.
//   - 시스템 계산: 여러 줄의 날짜를 이어 계산하는 값(공백 기간 등)은 AI가 자주 틀려서 서버가 미리 계산해 넣는다. 「시스템 계산.최대 공백 기간(개월)」처럼 쓴다.
// 바꾼 낱말: "이력서 항목" → "지원자 정보 항목", "LLM" → "AI", "데이터 연결에서 관리" → 뺌(우리 화면에는 DB 이름을 보이지 않는다).
import { sourcesFor } from './applicant-sources.js'

export const TOKEN_RE = /「([^」.]+)\.([^」]+)」/g
export const CALC_SOURCE = '시스템 계산'
export const token = (source, field) => `「${source}.${field}」`

// 서버가 미리 계산해 넣는 값. 구분마다 쓸 수 있는 것이 다르다(신입은 경력 기간이 없다)
const CALC = {
  NEW_GRAD: [
    { name: '최대 공백 기간(개월)', hint: '학업 · 군 복무 · 경력 사이의 가장 긴 빈 기간. 서버가 미리 계산해 넣습니다' },
    { name: '졸업 후 경과(개월)', hint: '최종 졸업 연월부터 지원일까지의 개월 수. 서버가 미리 계산해 넣습니다' },
  ],
  EXPERIENCED: [
    { name: '총 경력(개월)', hint: '근무경력의 재직 기간을 모두 더한 값. 서버가 미리 계산해 넣습니다' },
    { name: '최대 공백 기간(개월)', hint: '학업 · 군 복무 · 재직 사이의 가장 긴 빈 기간. 서버가 미리 계산해 넣습니다' },
    { name: '졸업 후 경과(개월)', hint: '최종 졸업일부터 지원일까지의 개월 수. 서버가 미리 계산해 넣습니다' },
  ],
}
export const calcFor = (track) => CALC[track] || []

// 항목의 값 종류(이름으로 짐작한다. 실제로는 서버가 준다)
export const FIELD_TYPE = { date: '날짜', num: '숫자', code: '코드', text: '글', calc: '계산값' }
export function fieldType(name) {
  if (/년월|일자|일$|_시작|_종료/.test(name)) return 'date'
  if (/학점|점수|만점|학년|년도|등급점수/.test(name)) return 'num'
  if (/여부|구분|유형|등급|학력$|국적|계열|병역|학기|최종학력|대표경력|석박사통합|성적/.test(name)) return 'code'
  return 'text'
}

/** 오른쪽 "지원자 정보 항목" 목록: [{ source, rows: 'one'|'many'|'calc', fields: [{ name, type, hint }] }] */
export function fieldGroups(track) {
  const groups = sourcesFor(track).map((s) => ({
    source: s.name, key: s.key, rows: s.rows,
    fields: s.fields.map((x) => ({ name: x.name, key: x.key, type: fieldType(x.name), hint: '' })),
  }))
  return [...groups, { source: CALC_SOURCE, key: 'calc', rows: 'calc', fields: calcFor(track).map((c) => ({ name: c.name, key: c.name, type: 'calc', hint: c.hint })) }]
}

/**
 * 글에 들어 있는 「지원자 정보.항목」을 순서대로(같은 것은 한 번) 꺼낸다.
 * ok: 이 구분에서 쓸 수 있는가, why: 못 쓰면 그 이유, source/field: 저장 키(시스템 계산은 source 'calc', field 는 이름)
 */
export function tokensOf(rule, track) {
  const groups = fieldGroups(track)
  const out = []
  for (const m of String(rule || '').matchAll(TOKEN_RE)) {
    const [, L, c] = m
    if (out.some((o) => o.L === L && o.c === c)) continue
    const g = groups.find((x) => x.source === L)
    const f = g?.fields.find((x) => x.name === c)
    let why = ''
    if (!g) why = L === CALC_SOURCE ? '없는 계산 항목입니다' : '이 구분의 지원자 정보에 없는 이름입니다'
    else if (!f) why = g.rows === 'calc' ? '이 구분에서 쓸 수 없는 계산 항목입니다' : `‘${L}’에 없는 항목입니다`
    out.push({ L, c, ok: !why, why, source: g?.key || '', field: f?.key || '', type: f?.type || '', hint: f?.hint || '' })
  }
  return out
}

/** 「…」를 풀어 읽기 쉬운 글로(목록 · 가져오기 화면에서 쓴다) */
export const plainRule = (r) => String(r || '').replace(TOKEN_RE, (_, L, c) => `${L}의 ‘${c}’`)

/**
 * 기준이 정해지지 않은 표현을 찾는다. [{ q: 묻는 글, opts: 고를 말, add: 고르면 글 끝에 붙일 문장 }]
 * 참고 목업의 규칙 그대로: 공백(개월 수 · 군 복무), 툴(몇 개 겹쳐야), 학점 · 수상(숫자), 흐린 형용사.
 */
export function ambig(rule) {
  // 「…(개월)」 6 처럼 계산 항목 뒤에 숫자를 쓴 것은 개월 수를 정한 것으로 본다
  const r = String(rule || '').replace(/\(개월\)」\s*[이가]?\s*(\d+)/g, '」 $1개월')
  const a = []
  if (/공백|속하지 않는 기간|빈 기간/.test(r)) {
    if (!/\d+\s*(개월|년)/.test(r)) a.push({ q: '공백을 몇 개월 이상으로 볼지 정해지지 않았습니다.', opts: ['3개월 이상', '6개월 이상', '12개월 이상'], add: ['공백은 3개월 이상으로 본다.', '공백은 6개월 이상으로 본다.', '공백은 12개월 이상으로 본다.'] })
    if (!/군/.test(r)) a.push({ q: '군 복무 기간을 공백으로 볼지 정해지지 않았습니다.', opts: ['공백으로 보지 않음', '공백으로 봄'], add: ['군 복무 기간은 공백으로 보지 않는다.', '군 복무 기간도 공백으로 본다.'] })
  } else if (/툴|도구/.test(r)) {
    if (!/하나|개 이상|모두|전부|절반/.test(r)) a.push({ q: '툴이 몇 개 겹쳐야 일치로 볼지 정해지지 않았습니다.', opts: ['하나 이상 겹치면', '절반 이상 겹치면', '모두 같으면'], add: ['툴이 하나 이상 겹치면 일치로 본다.', '툴이 절반 이상 겹치면 일치로 본다.', '툴이 모두 같으면 일치로 본다.'] })
  }
  if (/학점|평점/.test(r) && !/\d/.test(r)) a.push({ q: '학점 기준 값이 정해지지 않았습니다.', opts: ['4.0 이상', '4.3 이상'], add: ['학점은 4.0 이상을 기준으로 한다.', '학점은 4.3 이상을 기준으로 한다.'] })
  if (/수상/.test(r) && !/\d/.test(r)) a.push({ q: '수상이 몇 건 이상이어야 하는지 정해지지 않았습니다.', opts: ['2건 이상', '3건 이상'], add: ['수상은 2건 이상을 기준으로 한다.', '수상은 3건 이상을 기준으로 한다.'] })
  if (!/\d/.test(r)) {
    const seen = new Set()
    const words = r.replace(TOKEN_RE, ' ').match(/긴|짧은|짧게|오랜|오래|많은|많이|적은|다양한|높은|낮은|잦은|자주|충분한|우수한|뛰어난|적절한|풍부한|열정/g) || []
    words.forEach((w) => {
      if (seen.has(w) || (w === '긴' && a.length)) return
      seen.add(w)
      a.push({ q: `‘${w}’의 기준이 정해지지 않았습니다. 숫자나 구체적인 조건으로 고쳐 적어 주세요.`, opts: [], add: [] })
    })
  }
  return a
}

/** 고른 말의 문장을 글 끝에 붙인다 */
export const appendSentence = (rule, s) => `${String(rule || '').trim().replace(/[.\s]+$/, '')}. ${s}`

/** 대상 조건 검사 결과 한 번에: { tokens, bad, asks, notes[] } */
export function checkRule(rule, track) {
  const text = String(rule || '')
  const tokens = tokensOf(text, track)
  const bad = tokens.filter((t) => !t.ok)
  const asks = ambig(text)
  const notes = []
  if (text.trim() && !tokens.length) notes.push('지원자 정보 항목을 넣지 않았습니다. 오른쪽에서 항목을 누르면 글에 들어가고, AI가 그 값을 먼저 봅니다.')
  const dateish = tokens.some((t) => /학력|경력|근무/.test(t.L)) && /공백|빈 기간|속하지 않는/.test(text) && !tokens.some((t) => t.L === CALC_SOURCE)
  if (dateish) notes.push(`여러 줄의 날짜를 이어 계산하는 일은 AI가 자주 틀립니다. ${token(CALC_SOURCE, '최대 공백 기간(개월)')}처럼 서버가 미리 계산한 값을 쓰면 정확해집니다.`)
  return { tokens, bad, asks, notes }
}

/**
 * 목록에 붙이는 상태 하나(참고 목업의 순서): 모든 지원자 → 수정 필요(쓸 수 없는 항목) → 기준 확인 필요(모호한 표현) → 테스트 안 함(지금 글로 테스트하지 않음)
 * 값: 'ALL' | 'FIX' | 'ASK' | 'UNTESTED' | ''
 */
export function ruleStatus(item, track) {
  if (item.target === 'ALL') return 'ALL'
  const c = checkRule(item.rule, track)
  if (c.bad.length) return 'FIX'
  if (c.asks.length) return 'ASK'
  if ((item.testedRule || '') !== (item.rule || '')) return 'UNTESTED'
  return ''
}

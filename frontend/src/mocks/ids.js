// 가짜 서버의 글자 ID(2026-12-05). DB 설계(db-review-20261204 브랜치 docs/20261204/sequences.md)와 같은 모양이다:
//   머리글자 3자리 + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움) = 19자리. 예 AGT2026120400000001
// 시퀀스는 DB처럼 넷을 나눠 쓴다. 머리글자마다 어느 시퀀스를 쓰는지는 아래 표 그대로다.
//   공용 common_sequence: PSN(페르소나) · AGT(에이전트) · QTP(질문 유형) · RPI(리포트 항목)
//   신입용 new_grad_sequence: NGR(채용 시즌) · NGP(사전 리포트)
//   경력용 experienced_sequence: EIV(경력 면접 키) · ERM(경력 면접 방)
//   질문용 question_sequence: NGQ(질문 묶음) · NGI(면접 질문) · EQI(경력 면접 질문)
// 목업은 페이지를 열 때마다 1부터 다시 센다(실제 DB의 시퀀스는 이어진다). 번호는 겹치지 않게 하는 데만 쓰고, 순서 · 개수의 뜻은 없다.
const SEQUENCE_OF = { PSN: 'common', AGT: 'common', QTP: 'common', RPI: 'common', NGR: 'newGrad', NGP: 'newGrad', NGQ: 'question', NGI: 'question', EQI: 'question', EIV: 'experienced', ERM: 'experienced' }
const counters = { common: 0, newGrad: 0, experienced: 0, question: 0 }

const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

/**
 * 새 ID. day 는 만든 날짜(YYYYMMDD 글자 또는 'YYYY-MM-DD…' 날짜 글자). 주지 않으면 오늘.
 * 견본 데이터는 그 데이터를 만든 날짜를 준다(예 에이전트 견본 2026-11-26).
 */
export function newId(prefix, day) {
  const seq = SEQUENCE_OF[prefix]
  if (!seq) throw new Error(`알 수 없는 ID 머리글자: ${prefix}`)
  const date = day ? String(day).replace(/-/g, '').slice(0, 8) : ymd(new Date())
  counters[seq] = (counters[seq] % 99999999) + 1 // 99,999,999 다음은 1(CYCLE)
  return `${prefix}${date}${String(counters[seq]).padStart(8, '0')}`
}

/** ID 모양 검사. DB의 CHECK (REGEXP_LIKE(id, '^머리글자[0-9]{16}$')) 와 같다 */
export const isId = (prefix, v) => typeof v === 'string' && new RegExp(`^${prefix}[0-9]{16}$`).test(v)

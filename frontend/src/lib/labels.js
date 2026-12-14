// API 명세의 열거형 → 화면에 쓰는 한국어와 색.
// tone은 main.css의 .tone-* 이름이다. 목업에는 가져온 화면이 쓰는 표만 둔다. 이름과 값은 개발팀 interview-frontend 의 lib/labels.js 와 맞춘다.
//
// 코드 관리의 코드를 읽는다(2026-12-06 사용자 결정 "권장대로 하자". DB 설계 codes.md 0.1절):
//   - 코드 그룹에 있는 값의 표는 code('그룹 코드', 표)로 묶는다. 그러면 labelOf · toneOf · StatusBadge 가 코드 표(stores/codes.js)의 이름 · 배지 색을 먼저 쓰고,
//     코드를 받지 못했을 때만 이 파일의 이름 · 색을 쓴다(그것도 없으면 코드 값 글자). 이 파일의 이름 · 색은 그때 대신 쓰는 값이다.
//   - 고르는 칸 · 탭은 codeOptions(표), 순서가 있는 목록은 codeOrder(표, 값들)로 코드 표의 순서와 사용 여부를 따른다.
//   - 값 하나를 길게 풀어 쓰는 안내 글(REPORT_SKIP 의 label 등)은 코드 이름이 아니라 화면 글자다. 코드 그룹에 없는 화면 값(INTERVIEW_STATUS · ROLE 등)은 이 파일의 이름 그대로다.
import { codeOf, codeState, toneName } from '@/stores/codes.js'

/** 표를 코드 그룹에 묶는다. tone: false 이면 이름만 코드에서 읽는다(페르소나 이름 배지 색처럼 점 색을 따로 두는 표) */
const code = (group, table, { tone = true } = {}) => Object.defineProperties(table, { $group: { value: group }, $tone: { value: tone } })

export const TRACK = code('TRACK', {
  NEW_GRAD: { label: '신입', tone: 'brand' },
  EXPERIENCED: { label: '경력', tone: 'ok' },
})

// 유형(API 명세의 ApplicantType). 이름은 2026-11-26 사용자가 정한 에이전트 목록의 표기다.
// 개발팀 표와 다른 곳: INTERN "인턴 전환", PHD "박사", CAREER "일반 경력", CAREER_MASTER "경력 석사". CAREER_PHD 는 명세에 없는 새 값(제안).
export const APPLICANT_TYPE = code('APPLICANT_TYPE', {
  OPEN: { label: '공채' },
  INTERN: { label: '인턴' },
  SCHOLARSHIP: { label: '장학생' },
  PHD: { label: '신입박사' },
  CAREER: { label: '기업경력' },
  CAREER_PHD: { label: '기업경력+박사' },
  CAREER_MASTER: { label: '기업경력+석사' },
})

// 채용 시즌의 반기(코드 그룹 RECRUITMENT_HALF). 시즌을 만들 때 고른다
export const RECRUITMENT_HALF = code('RECRUITMENT_HALF', {
  H1: { label: '상반기' },
  H2: { label: '하반기' },
})

// 견본 면접 종류의 처음 이름. 면접 종류는 유형마다 관리자가 더하고 이름을 고친다(2026-11-27 사용자 결정) — 화면은 서버가 준 이름(interviewTypeName · name)을 먼저 쓰고(kindName), 없을 때만 이 표를 쓴다
// 신입 채용 시즌의 상태(2026-12-03 사용자 결정. 명세에 없는 제안 값). 마감하면 보기만 한다
export const SEASON_STATUS = code('RECRUITMENT_STATUS', {
  READY: { label: '준비 중', tone: 'idle' }, // 2026-12-05: 만든 직후. 지원자 파일을 처음 올리면 진행 중
  OPEN: { label: '진행 중', tone: 'brand' },
  CLOSED: { label: '마감', tone: 'neutral' },
})

export const INTERVIEW_TYPE = code('NEW_GRAD_INTERVIEW_KIND', {
  PERSONALITY: { label: '인성 면접' },
  JOB: { label: '직무 면접' },
})

// 질문 생성 결과(지원자 × 면접 종류. 명세에 없는 제안 값). 정상이 아닌 넷(개수 부족 · 대체 질문 · 실패 · 만들기 전)을 묶어 "확인 필요"라고 부른다.
// NONE · SKIPPED 의 tone 'idle' 은 main.css 에 없는 이름이라 회색 점이 나온다(한 칸에서 점 있는 배지와 없는 배지를 섞지 않는다)
export const QUESTION_RESULT = code('QUESTION_RESULT', {
  OK: { label: '정상', tone: 'ok' },
  SHORT: { label: '개수 부족', tone: 'warn' },
  FALLBACK: { label: '대체 질문', tone: 'warn' },
  FAILED: { label: '실패', tone: 'bad' },
  NONE: { label: '만들기 전', tone: 'idle' },
  RUNNING: { label: '만드는 중', tone: 'brand' },
  RETRY: { label: '다시 시도 기다림', tone: 'warn' }, // 2026-12-04 DB 설계에서 생긴 상태(실패한 뒤 다시 시도할 차례를 기다린다. DB codes.md 2.7)
  SKIPPED: { label: '만들지 않음', tone: 'idle' },
})

// 경력 첨부파일의 상태(지원자 · 질문 탭의 "첨부파일" 칸, 지원자 팝업의 첨부파일 탭). 코드 그룹 ATTACHMENT_STATUS.
// 받기 전 · 받기 실패는 2026-12-05 DB 설계에서 더했다: 목록은 뷰로 받고 원본 파일은 하나씩 API로 받는다(받기 전 → 추출 중 → 정상 · 글자 적음 · 실패, 받지 못하면 받기 실패)
export const EXTRACT_RESULT = code('ATTACHMENT_STATUS', {
  WAITING: { label: '받기 전', tone: 'idle' },
  DOWNLOAD_FAILED: { label: '받기 실패', tone: 'bad' },
  RUNNING: { label: '추출 중', tone: 'brand' },
  OK: { label: '정상', tone: 'ok' },
  LOW: { label: '글자 적음', tone: 'warn' },
  FAILED: { label: '실패', tone: 'bad' },
})
// 글자를 뽑는 방법: 워드 · PPT · PDF는 텍스트 추출, 이미지와 스캔한 PDF는 OCR
export const EXTRACT_METHOD = code('EXTRACTION_METHOD', {
  TEXT: { label: '텍스트 추출' },
  OCR: { label: 'OCR' },
})
// 첨부파일의 원본 형식
export const FILE_KIND = code('FILE_KIND', {
  WORD: { label: '워드' },
  PPT: { label: 'PPT' },
  PDF: { label: 'PDF' },
  IMAGE: { label: '이미지' },
  OTHER: { label: '기타' },
})

// 4차 미팅(2026-11-25): 시스템 안에서 평가를 받지 않는다. 끝난 면접은 모두 "완료"로 보인다.
// 개발팀 표에는 EVALUATING 이 "평가 대기"(warn)다. 전환할 때 상태 자체를 DONE 하나로 줄일지 정한다.
export const INTERVIEW_STATUS = {
  WAITING: { label: '일정 전', tone: 'neutral' },
  SCHEDULED: { label: '예정', tone: 'brand' },
  IN_PROGRESS: { label: '진행 중', tone: 'live' },
  EVALUATING: { label: '완료', tone: 'ok' },
  DONE: { label: '완료', tone: 'ok' },
  CANCELED: { label: '취소', tone: 'neutral' },
}

// 자동 작업(경력의 AI 리포트 만들기 · 메일 보내기)의 상태. 실패하면 서버가 다시 시도한다(2026-11-27 사용자 결정). 값은 명세에 없는 제안이다.
// RETRY: 실패해서 다시 시도를 기다리는 중. FAILED: 정한 횟수를 모두 실패.
// PENDING 의 tone 'idle' 은 main.css 에 없는 이름이라 회색 점이 나온다(한 표에서 점 있는 배지와 없는 배지를 섞지 않으려고 neutral 을 쓰지 않았다).
// SKIPPED: 만들지 않는 면접(그 에이전트의 면접 AI 사용 여부 · 사용 여부가 N이거나 맞는 에이전트가 없다)
export const REPORT_JOB = code('REPORT_JOB', {
  SKIPPED: { label: '만들지 않음', tone: 'idle' },
  PENDING: { label: '대기', tone: 'idle' },
  RUNNING: { label: '만드는 중', tone: 'brand' },
  RETRY: { label: '다시 시도 예정', tone: 'warn' },
  SUCCEEDED: { label: '만들어짐', tone: 'ok' },
  FAILED: { label: '실패', tone: 'bad' },
})
export const MAIL_JOB = code('MAIL_JOB', {
  SKIPPED: { label: '보내지 않음', tone: 'idle' },
  PENDING: { label: '대기', tone: 'idle' },
  RUNNING: { label: '보내는 중', tone: 'brand' },
  RETRY: { label: '다시 시도 예정', tone: 'warn' },
  SUCCEEDED: { label: '발송됨', tone: 'ok' },
  FAILED: { label: '실패', tone: 'bad' },
})
// 면접 평가 목록의 한 줄(끝난 면접)의 상태: 리포트와 메일이 모두 끝났는가
// 신입 지원자 탭의 지원자 상태 세 칸(2026-12-14 사용자 결정 "Y/N보다는 생성/미생성 같은 텍스트로", 글은 권장안). 명세에 없는 제안 값.
// 'idle' 은 main.css 에 없는 이름이라 회색 점이 나온다(세 칸 모두 점 있는 배지로 맞춘다)
export const BRIEF_STATE = {
  READY: { label: '있음', tone: 'ok' },
  RUNNING: { label: '만드는 중', tone: 'brand' },
  NONE: { label: '만들기 전', tone: 'idle' },
}
// 지원자 한 명의 질문(면접 종류를 모두 합쳐서). CHECK 는 개수 부족 · 대체 질문 · 실패가 있거나 일부 면접 종류만 만들기 전. 모든 면접 종류가 만들기 전이면 NONE
export const APPLICANT_QUESTION_STATE = {
  OK: { label: '정상', tone: 'ok' },
  CHECK: { label: '확인 필요', tone: 'bad' },
  RUNNING: { label: '만드는 중', tone: 'brand' },
  NONE: { label: '만들기 전', tone: 'idle' },
}
// 면접 일정(면접 종류를 모두 합쳐서). PARTIAL: 일정이 있는 면접 종류와 없는 면접 종류가 섞였다
export const SCHEDULE_STATE = {
  ALL: { label: '있음', tone: 'ok' },
  PARTIAL: { label: '일부 없음', tone: 'warn' },
  NONE: { label: '없음', tone: 'idle' },
}

export const REPORT_STATE = {
  SKIPPED: { label: '리포트 없음', tone: 'idle' },
  DONE: { label: '완료', tone: 'ok' },
  RUNNING: { label: '진행 중', tone: 'brand' },
  CHECK: { label: '확인 필요', tone: 'bad' },
}

// (면접위원이 질문을 다시 만드는 이유 REGEN_REASON 은 2026-12-04 DB 대조 점검(A-5)으로 뺐다. DB에서 질문 묶음의 이유 · 메모 칸이 빠졌다)

// 면접 방: 말한 사람(API 명세의 Speaker). 개발팀 표의 "면접관"을 "면접위원"으로 바꿨다
export const SPEAKER = code('SPEAKER', {
  INTERVIEWER: { label: '면접위원', tone: 'neutral' },
  CANDIDATE: { label: '지원자', tone: 'brand' },
  UNKNOWN: { label: '미확인', tone: 'warn' },
})
// 말한 사람을 어떻게 알아냈는가(코드 그룹 SPEAKER_METHOD. 2026-12-06 내부 값에서 코드로 옮김). 값이 없으면(판단하기 전) 방법을 붙이지 않는다
export const SPEAKER_METHOD = code('SPEAKER_METHOD', {
  MANUAL: { label: '사람이 지정' },
  QUESTION_MATCH: { label: '질문과 일치' },
  RULE: { label: '말투 규칙' },
  LLM: { label: 'AI 문맥 판정' },
  CHANNEL: { label: '마이크 분리' },
})
// 면접 방에서 추천한 꼬리 질문의 출처(명세에 없는 제안 값). PREPARED 는 회색 점, ANSWER 는 파란 점
export const FOLLOW_UP_ORIGIN = code('FOLLOW_UP_ORIGIN', {
  PREPARED: { label: '미리 만든 질문', tone: 'idle' },
  ANSWER: { label: '답변에서 만듦', tone: 'brand' },
})

// 서비스 상태(API 명세의 ServiceStatus)
export const SYSTEM_STATUS = {
  OK: { label: '정상', tone: 'ok' },
  DEGRADED: { label: '지연', tone: 'warn' },
  DOWN: { label: '멈춤', tone: 'bad' },
}

// 면접위원 권한의 상태(명세에 없는 제안 값. 2026-11-27 사용자 결정: 면접 일정에 들어오면 저절로 주고, 마지막 면접일 + 3일이 만료일)
// ACTIVE: 쓰는 중 / SOON: 만료일까지 3일 안(마지막 면접일이 지났거나 오늘).
// 만료되거나 거둔 권한은 줄을 지우므로 "회수됨"(REVOKED) · "맡은 면접 없음"(NONE)은 없앴다(2026-12-04 DB 대조 점검. 권한이 없는 사람은 사용자 목록에 나오지 않는다)
export const GRANT_STATE = {
  ACTIVE: { label: '사용 중', tone: 'ok' },
  SOON: { label: '곧 만료', tone: 'warn' },
}
// 권한을 받은 곳(코드 그룹 GRANT_SOURCE. 2026-12-05 DB 설계 system-db.md 값으로 바꿈). 관리자가 준 것(MANUAL)은 목업에 아직 화면이 없다
export const GRANT_SOURCE = code('GRANT_SOURCE', {
  MANUAL: { label: '관리자가 줌' },
  NEW_GRAD_SCHEDULE: { label: '신입 면접 일정' },
  EXPERIENCED_SCHEDULE: { label: '경력 면접 일정' },
})

// AI 모델의 종류와, 모델을 쓰는 작업의 묶음(시스템 관리 > AI 모델)
export const MODEL_KIND = {
  LLM: { label: 'LLM' },
  STT: { label: '음성 인식' },
}
// 모델을 쓰는 역할(서버의 role. Agent 설정의 역할 이름과 같다)
export const MODEL_ROLE = {
  'llm.fast': { label: '면접 중의 빠른 작업', desc: '문장 다듬기 · 화자 구분 · 꼬리 질문 추천' },
  'llm.quality': { label: '면접 전 · 후의 작업', desc: '사전 리포트와 질문 · AI 리포트' },
  'stt.live': { label: '면접 중 받아 적기', desc: '면접 중의 말을 글로 옮긴다' },
  'stt.post': { label: '면접 뒤 다시 받아 적기', desc: '면접이 끝나면 전체 음성을 다시 글로 옮긴다' },
}
// AI 리포트를 만들지 않는 까닭(서버의 skipReason). label 은 상세에 쓰는 안내 글(화면 글자. 코드 이름이 아니다)
export const REPORT_SKIP = {
  LIVE_OFF: { label: '이 면접의 에이전트는 면접 AI 사용 여부가 N이라 녹음을 하지 않습니다.' },
  AGENT_OFF: { label: '이 면접의 에이전트는 사용 여부가 N입니다.' },
  NO_AGENT: { label: '이 지원자의 유형과 면접 종류에 맞는 에이전트가 없습니다.' },
  // 백엔드가 주는 값: 메일을 보내는 기능이 아직 연결되지 않았다(리포트는 만들어진다)
  MAIL_OFF: { label: '메일 발송 기능이 아직 연결되지 않았습니다.' },
}
// 목록에 쓰는 짧은 이름: 코드 그룹 REPORT_SKIP_REASON 의 이름(2026-12-06). MAIL_OFF 는 코드가 아니라 이 이름 그대로다
export const REPORT_SKIP_REASON = code('REPORT_SKIP_REASON', {
  NO_AGENT: { label: '맞는 에이전트 없음' },
  AGENT_OFF: { label: '에이전트 사용 안 함' },
  LIVE_OFF: { label: '면접 AI 사용 안 함' },
  MAIL_OFF: { label: '메일 기능 없음' },
})
// 질문 유형의 질문 대상(명세에 없는 제안 값. 2026-12-02 참고 목업의 "누구에게 물을까")
export const QUESTION_TARGET = code('QUESTION_TARGET', {
  RULE: { label: '조건에 해당하는 지원자' },
  ALL: { label: '모든 지원자' },
})
// 판단이 애매할 때(지원자 정보가 비어 있거나 기준에 걸칠 때) AI가 할 일(제안 값)
export const RULE_UNSURE = code('RULE_UNSURE', {
  SKIP: { label: '질문 만들지 않음' },
  ASK: { label: '질문 만들기' },
})
// 질문 준비 목록에서 질문 유형 이름 옆에 붙는 상태(화면이 대상 조건 글을 검사해 정한다. features/agent/rule-text.js 의 ruleStatus)
export const RULE_STATUS = {
  ALL: { label: '모든 지원자', tone: 'brand' },
  FIX: { label: '수정 필요', tone: 'bad' },
  ASK: { label: '기준 확인 필요', tone: 'warn' },
  UNTESTED: { label: '테스트 안 함', tone: 'idle' },
}
// 실제 지원자로 테스트한 결과(제안 값)
export const RULE_TEST = code('JUDGMENT_RESULT', {
  HIT: { label: '해당', tone: 'ok' },
  MISS: { label: '해당 없음', tone: 'idle' },
  UNKNOWN: { label: '판단 불가', tone: 'warn' },
})
// 이름 배지(페르소나)의 색. 코드 관리의 "배지 색"(BADGE_COLOR) 그룹과 같다(2026-12-04 사용자 지시 "배지색을 코드값으로 관리하고 선택하는 화면을 만들자").
// tone 은 main.css 의 .tone-* 이름, light · dark 는 밝은 화면 · 어두운 화면의 점 색(RGB. 코드의 추가 내용 1 · 2). 이름 · RGB 는 임시
export const BADGE_COLOR = code('BADGE_COLOR', {
  NAVY: { label: '남색', tone: 'brand', light: '20 40 160', dark: '116 148 255' },
  GREEN: { label: '초록', tone: 'ok', light: '4 133 96', dark: '52 199 148' },
  GRAY: { label: '회색', tone: 'neutral', light: '139 149 161', dark: '112 117 128' },
  TEAL: { label: '청록', tone: 'teal', light: '13 128 140', dark: '45 190 200' },
  SKY: { label: '하늘', tone: 'sky', light: '2 132 199', dark: '56 189 248' },
  VIOLET: { label: '보라', tone: 'violet', light: '109 40 217', dark: '167 139 250' },
  PLUM: { label: '자주', tone: 'plum', light: '147 51 160', dark: '214 120 220' },
  OLIVE: { label: '올리브', tone: 'olive', light: '101 120 20', dark: '170 190 70' },
  BROWN: { label: '갈색', tone: 'brown', light: '120 80 50', dark: '196 150 110' },
  SLATE: { label: '청회색', tone: 'slate', light: '71 85 105', dark: '148 163 184' },
}, { tone: false })
/** 이름 배지의 점 색(.tone-* 이름). 회색도 점을 그린다(이름 배지끼리 점 있는 것과 없는 것을 섞지 않는다). 표에 없는 코드(코드 관리에서 더한 색)는 회색 점 */
export const badgeToneOf = (code) => {
  const t = BADGE_COLOR[code]?.tone
  return !t || t === 'neutral' ? 'idle' : t
}

// 페르소나의 질문 길이(코드 그룹 QUESTION_LENGTH. 2026-12-02 참고 목업의 칸). 목록에도 코드 이름 그대로 쓴다(2026-12-06. 전에는 짧은 이름을 따로 두었다)
export const QUESTION_LENGTH = code('QUESTION_LENGTH', {
  SHORT: { label: '짧게 (한 문장)' },
  MEDIUM: { label: '보통' },
  LONG: { label: '자세히 (배경 설명 포함)' },
})

// 사용자 역할
// tone 은 시스템 관리 > 사용자와 권한의 역할 배지 색이다(한 표에서 두 배지 모두 점이 있게 둘 다 색을 준다)
export const ROLE = {
  ADMIN: { label: '관리자', tone: 'brand' },
  INTERVIEWER: { label: '면접위원', tone: 'ok' },
}

/** 면접 종류의 이름: 서버가 준 이름, 없으면 견본의 처음 이름, 그것도 없으면 코드 */
export const kindName = (code, name) => name || labelOf(INTERVIEW_TYPE, code, code || '')
/** 에이전트(= 면접 종류 하나)의 이름: "신입 · 공채 · 인성 면접" */
export const agentLabel = (a) => (a ? [labelOf(TRACK, a.track), labelOf(APPLICANT_TYPE, a.applicantType), kindName(a.interviewType, a.name)].join(' · ') : '')

/**
 * 값의 이름: 코드 표의 이름 → 이 파일의 이름 → fallback(주지 않았으면 코드 값 글자, 값이 비면 '-').
 * 사용을 끈 코드도 이름은 그대로 보인다(이미 저장된 값)
 */
export function labelOf(map, key, fallback) {
  const c = map?.$group ? codeOf(map.$group, key) : null
  if (c) return c.name
  const l = map?.[key]?.label
  if (l != null) return l
  return fallback !== undefined ? fallback : key || '-'
}
/** 배지의 점 색(.tone-* 뒤의 이름): 코드 표를 받았으면 그 코드의 배지 색, 아니면 이 파일의 색. 없으면 'neutral'(점 없음) */
export function toneOf(map, key) {
  const c = map?.$group && map.$tone ? codeOf(map.$group, key) : null
  if (c) return toneName(c.tone)
  return map?.[key]?.tone ?? 'neutral'
}
/** 코드 표의 순서 값. 받지 못했거나 없는 값은 이 파일에 적힌 순서 뒤에 둔다 */
const orderOf = (map, key) => {
  const c = map?.$group ? codeOf(map.$group, key) : null
  if (c) return c.sortOrder
  const keys = Object.keys(map || {})
  return 1000 + (keys.includes(key) ? keys.indexOf(key) : keys.length)
}
/** 값들을 코드 표의 순서로 늘어놓는다(숫자 카드처럼 모든 값을 보여 주는 곳). keys 를 주지 않으면 이 파일의 값 전부 */
export function codeOrder(map, keys = Object.keys(map)) {
  return [...keys].sort((a, b) => orderOf(map, a) - orderOf(map, b))
}
/**
 * 고르는 칸 · 탭의 항목 [{ value, label }]: 코드 표의 순서, 사용 중인 코드만(사용을 끈 코드는 고르는 칸 · 탭에서만 빠진다).
 * keys: 이 화면이 다루는 값(코드 값은 프로그램에 고정. 예: 신입 탭은 신입 유형 셋). keep: 지금 저장된 값(꺼져 있어도 남긴다)
 */
export function codeOptions(map, { keys, keep } = {}) {
  const loaded = codeState.loaded && map?.$group && codeState.groups[map.$group]
  const all = keys || (loaded ? Object.keys(codeState.groups[map.$group]) : Object.keys(map))
  return codeOrder(map, all)
    .filter((k) => k === keep || !loaded || codeOf(map.$group, k)?.enabled !== false)
    .map((k) => ({ value: k, label: labelOf(map, k) }))
}

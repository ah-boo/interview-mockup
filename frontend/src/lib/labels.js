// API 명세의 열거형 → 화면에 쓰는 한국어와 색.
// 열거형이 늘면 여기만 고친다. tone은 main.css의 .tone-* 이름이다.
// 목업에는 가져온 화면이 쓰는 표만 둔다. 이름과 값은 개발팀 interview-frontend 의 lib/labels.js 와 맞춘다.

export const TRACK = {
  NEW_GRAD: { label: '신입', tone: 'brand' },
  EXPERIENCED: { label: '경력', tone: 'ok' },
}

// 유형(API 명세의 ApplicantType). 이름은 2026-11-26 사용자가 정한 에이전트 목록의 표기다.
// 개발팀 표와 다른 곳: INTERN "인턴 전환", PHD "박사", CAREER "일반 경력", CAREER_MASTER "경력 석사". CAREER_PHD 는 명세에 없는 새 값(제안).
export const APPLICANT_TYPE = {
  OPEN: { label: '공채' },
  INTERN: { label: '인턴' },
  SCHOLARSHIP: { label: '장학생' },
  PHD: { label: '신입박사' },
  CAREER: { label: '기업경력' },
  CAREER_PHD: { label: '기업경력+박사' },
  CAREER_MASTER: { label: '기업경력+석사' },
}

export const INTERVIEW_TYPE = {
  PERSONALITY: { label: '인성 면접' },
  JOB: { label: '직무 면접' },
}

// 질문 유형의 판단 방식(명세에 없는 제안 값). AI가 대상 조건에 해당하는지 판단하는 방법
export const JUDGE_MODE = {
  CALC: { label: '값으로 계산', tone: 'ok' },
  READ: { label: '내용을 읽고 판단', tone: 'brand' },
}

export const INTERVIEW_MODE = {
  OFFLINE: { label: '대면' },
  ONLINE: { label: '화상' },
}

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

/** 끝난 면접인가(평가 여부와 상관없이) */
export const isEnded = (status) => status === 'EVALUATING' || status === 'DONE'

export const JOB_STATUS = {
  PENDING: { label: '대기', tone: 'neutral' },
  RUNNING: { label: '생성 중', tone: 'brand' },
  SUCCEEDED: { label: '준비됨', tone: 'ok' },
  FAILED: { label: '실패', tone: 'bad' },
}

// 서비스 상태(API 명세의 ServiceStatus)
export const SYSTEM_STATUS = {
  OK: { label: '정상', tone: 'ok' },
  DEGRADED: { label: '지연', tone: 'warn' },
  DOWN: { label: '멈춤', tone: 'bad' },
}

// 사용자 역할
export const ROLE = {
  ADMIN: { label: '관리자' },
  INTERVIEWER: { label: '면접위원' },
}

// 채용 시즌 목록의 질문 상태(명세에 아직 없는 제안 값). n, m 은 화면에서 숫자로 바꿔 넣는다.
export const QUESTION_STATE = {
  NO_CANDIDATES: { label: '지원자 없음', tone: 'neutral' },
  NOT_GENERATED: { label: '질문 만들기 전', tone: 'neutral' },
  NEEDS_CHECK: { label: '질문 확인 필요 {n}명', tone: 'bad' },
  PARTIAL: { label: '질문 {n}/{m} 생성', tone: 'warn' },
  DONE: { label: '질문 생성 완료', tone: 'ok' },
}

/** 에이전트의 이름. 에이전트는 구분 · 유형 · 면접 종류의 조합이라 따로 된 이름이 없다: "신입 · 공채 · 인성 면접" */
export const agentLabel = (a) => (a ? [labelOf(TRACK, a.track), labelOf(APPLICANT_TYPE, a.applicantType), labelOf(INTERVIEW_TYPE, a.interviewType)].join(' · ') : '')

export function labelOf(map, key, fallback = '-') {
  return map[key]?.label ?? fallback
}
export function toneOf(map, key) {
  return map[key]?.tone ?? 'neutral'
}

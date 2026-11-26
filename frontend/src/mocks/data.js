// 가상 데이터. 가져온 화면이 쓰는 것만 둔다. 모양은 개발팀 interview-frontend 의 mocks/data.js 와 맞춘다.
// 날짜는 오늘을 기준으로 만들어, 언제 열어도 "오늘 면접"이 보인다.

/** 오늘에서 dayOffset 일 떨어진 날의 hour 시 */
const at = (dayOffset, hour) => {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

export const users = [
  { id: 1, employeeNo: 'E1001', name: '김서연', department: 'People팀', role: 'ADMIN', jobCodes: ['SW', 'AI'] },
  { id: 2, employeeNo: 'E1002', name: '박준호', department: 'SW개발1그룹', role: 'INTERVIEWER', jobCodes: ['SW'] },
  { id: 3, employeeNo: 'E1003', name: '이하린', department: 'HW설계팀', role: 'INTERVIEWER', jobCodes: ['HW', 'AI'] },
  { id: 4, employeeNo: 'E1004', name: '최민재', department: 'AI연구소', role: 'INTERVIEWER', jobCodes: ['AI', 'SW', 'HW'] },
  { id: 5, employeeNo: 'E1005', name: '정다인', department: 'SW개발2그룹', role: 'INTERVIEWER', jobCodes: ['SW', 'HW'] },
  { id: 6, employeeNo: 'E1006', name: '송우진', department: 'AI연구소', role: 'INTERVIEWER', jobCodes: ['AI'] },
  { id: 7, employeeNo: 'E1007', name: '유채은', department: 'HW설계팀', role: 'INTERVIEWER', jobCodes: ['HW'] },
  { id: 8, employeeNo: 'E1008', name: '권지호', department: 'SW개발1그룹', role: 'INTERVIEWER', jobCodes: ['SW', 'AI'] },
]

// 채용 시즌 = 채용(Recruitment). summary 는 목록에 붙는 요약으로, API 명세에 아직 없는 제안 값이다.
// 지금은 고정 값이다. 채용 시즌 상세를 가져오면 지원자 · 면접 · 질문 데이터에서 계산하도록 바꾼다.
export const recruitments = [
  {
    id: 1, title: '2026 하반기 신입 공채', track: 'NEW_GRAD', startDate: '2026-11-16', endDate: '2026-12-04',
    createdAt: '2026-11-05', createdBy: '김서연',
    summary: {
      interviews: [{ name: '신입 직무 면접', agentName: '신입 직무 면접' }, { name: '신입 인성 면접', agentName: '신입 인성 면접' }],
      candidateCount: 12, questionState: 'NEEDS_CHECK', questionCount: 3,
    },
  },
  {
    id: 2, title: '2026 경력 상시 채용', track: 'EXPERIENCED', startDate: '2026-01-01', endDate: '2026-12-31',
    createdAt: '2026-11-06', createdBy: '김서연',
    summary: {
      interviews: [{ name: '경력 직무 면접', agentName: '경력 직무 면접' }, { name: '경력 인성 면접', agentName: '경력 인성 면접' }],
      candidateCount: 10, questionState: 'NEEDS_CHECK', questionCount: 3,
    },
  },
]

export const candidates = [
  { id: 101, recruitmentId: 1, track: 'NEW_GRAD', applicantNo: 'N26-0101', name: '윤가람', jobTitle: '평가및분석' },
  { id: 102, recruitmentId: 2, track: 'EXPERIENCED', applicantNo: 'E26-0102', name: '장서진', jobTitle: 'SSD 펌웨어 개발' },
  { id: 103, recruitmentId: 1, track: 'NEW_GRAD', applicantNo: 'N26-0103', name: '배선우', jobTitle: 'AI 엔지니어' },
  { id: 104, recruitmentId: 1, track: 'NEW_GRAD', applicantNo: 'N26-0104', name: '채원영', jobTitle: '회로설계' },
  { id: 105, recruitmentId: 2, track: 'EXPERIENCED', applicantNo: 'E26-0105', name: '권세린', jobTitle: '공정기술' },
  { id: 106, recruitmentId: 1, track: 'NEW_GRAD', applicantNo: 'N26-0106', name: '길다은', jobTitle: 'SW개발' },
  { id: 107, recruitmentId: 2, track: 'EXPERIENCED', applicantNo: 'E26-0107', name: '백승민', jobTitle: '설비기술' },
  { id: 108, recruitmentId: 1, track: 'NEW_GRAD', applicantNo: 'N26-0108', name: '오세아', jobTitle: '공정설계' },
  { id: 109, recruitmentId: 1, track: 'NEW_GRAD', applicantNo: 'N26-0109', name: '임현우', jobTitle: 'SW개발' },
  { id: 110, recruitmentId: 2, track: 'EXPERIENCED', applicantNo: 'E26-0110', name: '문하준', jobTitle: '패키지개발' },
  { id: 111, recruitmentId: 2, track: 'EXPERIENCED', applicantNo: 'E26-0111', name: '서유나', jobTitle: 'AI 엔지니어' },
]

// 면접. interviewerIds 는 users 의 id. 박준호(2)가 모든 면접에, 다른 면접위원이 한 명씩 함께 들어간다.
const iv = (id, candidateId, type, mode, dayOffset, hour, status, other, extra = {}) => ({
  id, candidateId, type, seq: 1, mode, status, scheduledAt: at(dayOffset, hour), durationMinutes: 60,
  interviewerIds: [other, 2], briefingStatus: 'SUCCEEDED', reportStatus: null, reportBasis: null, ...extra,
})
export const interviews = [
  // 오늘
  iv(651, 101, 'PERSONALITY', 'OFFLINE', 0, 11, 'SCHEDULED', 6),
  iv(652, 102, 'PERSONALITY', 'ONLINE', 0, 14, 'SCHEDULED', 3),
  iv(653, 103, 'JOB', 'OFFLINE', 0, 16, 'SCHEDULED', 4),
  // 다가오는 면접
  iv(654, 104, 'PERSONALITY', 'OFFLINE', 1, 11, 'SCHEDULED', 7),
  iv(655, 105, 'JOB', 'ONLINE', 1, 15, 'SCHEDULED', 5),
  iv(656, 106, 'JOB', 'OFFLINE', 1, 16, 'SCHEDULED', 8),
  // 지난 면접. EVALUATING 은 예전 "평가 대기"다. 화면에서는 DONE 과 똑같이 "완료"로 보인다
  iv(641, 107, 'JOB', 'ONLINE', -1, 16, 'DONE', 5, { reportStatus: 'SUCCEEDED', reportBasis: 'REFINED' }),
  iv(642, 108, 'PERSONALITY', 'OFFLINE', -1, 14, 'EVALUATING', 6),
  iv(643, 109, 'JOB', 'OFFLINE', -1, 10, 'DONE', 4),
  iv(644, 110, 'JOB', 'ONLINE', -2, 16, 'EVALUATING', 3, { reportStatus: 'SUCCEEDED', reportBasis: 'LIVE' }),
  iv(645, 111, 'JOB', 'ONLINE', -2, 14, 'DONE', 8, { reportStatus: 'SUCCEEDED', reportBasis: 'REFINED' }),
]

// ---- 시스템 상태 (API 명세 2.13) ----
// 값은 화면 모양을 보기 위한 가짜 값이다. 실제로는 백엔드가 각 서비스와 AI 작업 기록에서 모은다.
export function systemStatus() {
  return {
    checkedAt: new Date().toISOString(),
    services: [
      { key: 'BACKEND', name: '백엔드', detail: '면접 기록 저장', status: 'OK', note: '' },
      { key: 'DB', name: 'DB', detail: 'Oracle', status: 'OK', note: '' },
      { key: 'AGENT', name: 'Agent', detail: '면접 방 실시간 처리', status: 'OK', note: '' },
      { key: 'STT', name: '음성 인식', detail: 'Whisper', status: 'OK', note: '' },
      { key: 'LLM', name: 'LLM', detail: '질문 · 꼬리 질문 · 보고서', status: 'DEGRADED', note: '응답이 평소보다 느립니다. 꼬리 질문과 보고서가 늦게 나올 수 있습니다.' },
    ],
    // 지금 요청하면 얼마나 기다리는지(초). usual 은 평소 값
    waits: [
      { key: 'BRIEFING', label: '사전 리포트와 질문 만들기', seconds: 45, usual: 30 },
      { key: 'REPORT', label: '면접 보고서 초안', seconds: 110, usual: 80 },
    ],
  }
}

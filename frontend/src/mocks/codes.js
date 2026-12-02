// 코드 관리(시스템 관리 > 코드 관리)의 견본: 코드 그룹(마스터)과 코드(서브).
// 지금 화면에 박혀 있는 값(lib/labels.js 의 표)을 그대로 읽어 견본을 만든다. 그래서 이름 · 색이 화면과 어긋나지 않는다.
// 코드는 그룹 코드(groupCode)로 그룹에 이어진다(2026-12-03 사용자 결정: 번호 대신 그룹 코드로 잇는다).
// "질문 은행의 분야 · 분류" 두 그룹은 견본이다. 질문 은행 화면은 아직 직접 적는 칸이고, 코드로 고르게 바꿀지는 정하지 않았다(새 문서 12절).
// addable: 관리자가 코드를 더하고 사용을 끌 수 있는 그룹. 아니면 프로그램이 값을 보고 동작하므로 이름 · 설명 · 추가 내용 · 순서만 고친다.
// extras: 코드마다 더 적어 두는 "추가 내용" 세 칸(2026-12-03 사용자 결정: 서브에만 세 칸. 마스터에는 칸의 이름을 두지 않는다).
//   칸마다 무엇을 적는지는 그룹의 설명에 적는다.
import * as L from '@/lib/labels.js'

const pick = (map, keys) => Object.fromEntries(keys.map((k) => [k, map[k]]))

// [그룹 코드, 이름, 값 표, 어디에 쓰는지, 코드를 더할 수 있나, 코드별 설명, 코드별 추가 내용(세 칸까지)]
const GROUPS = [
  [
    'REGEN_REASON', '질문을 다시 만드는 이유', L.REGEN_REASON, '면접위원이 질문을 다시 만들 때 고르는 이유입니다. 추가 내용 1에는 그 이유를 골랐을 때 AI에게 주는 지시를 적습니다.', true,
    { NOT_FIT: '질문이 지원자의 이력과 동떨어져 있을 때', TOO_GENERAL: '누구에게나 물을 수 있는 질문일 때', ALREADY_KNOWN: '서류만 봐도 답을 알 수 있을 때', GO_DEEPER: '한 주제를 더 파고들고 싶을 때', TONE: '묻는 방식이 어색할 때' },
    {
      NOT_FIT: ['지원자의 이력에 적힌 경험과 기술만으로 질문을 다시 만든다'],
      TOO_GENERAL: ['지원자가 실제로 한 일을 짚어 묻는 질문으로 다시 만든다'],
      ALREADY_KNOWN: ['서류에 적힌 사실을 되묻지 않고 그 과정과 판단을 묻는다'],
      GO_DEEPER: ['주제를 넓히지 않고 한 경험을 단계별로 깊이 묻는다'],
      TONE: ['뜻은 그대로 두고 묻는 방식만 바꾼다'],
    },
  ],
  ['QUESTION_BANK_FIELD', '질문 은행의 분야', { SW: { label: 'SW' }, AI: { label: 'AI' }, HW: { label: 'HW' } }, '질문 은행에 질문을 넣을 때 고르는 분야입니다.', true],
  ['QUESTION_BANK_CATEGORY', '질문 은행의 분류', { CS_BASIC: { label: 'CS기초' }, DESIGN: { label: '설계' }, ML_BASIC: { label: 'ML기초' }, CIRCUIT: { label: '회로' }, TEAMWORK: { label: '협업' } }, '질문 은행에 질문을 넣을 때 고르는 분류입니다.', true],
  ['TRACK', '구분', L.TRACK, '지원자와 에이전트를 나누는 가장 큰 갈래입니다.', false],
  ['ROLE', '역할', L.ROLE, '사용자의 역할입니다. 역할에 따라 메뉴가 달라집니다.', false, { ADMIN: '신입, 경력, 에이전트 관리, 페르소나, 시스템 관리를 쓴다', INTERVIEWER: '맡은 면접의 지원자와 질문을 보고 면접을 진행한다' }],
  ['INTERVIEW_STATUS', '면접 상태', pick(L.INTERVIEW_STATUS, ['WAITING', 'SCHEDULED', 'IN_PROGRESS', 'DONE', 'CANCELED']), '면접 일정 목록과 면접 방에 보이는 상태입니다.', false, { WAITING: '일정이 아직 들어오지 않았다', SCHEDULED: '일정이 정해졌고 시작 전이다', IN_PROGRESS: '면접 방이 열려 있다', DONE: '면접이 끝났다', CANCELED: '일정에서 빠졌다' }],
  ['QUESTION_RESULT', '질문 생성 결과', L.QUESTION_RESULT, '지원자 목록의 질문 칸에 면접 종류마다 보이는 결과입니다.', false, { OK: '정한 개수만큼 만들었다', SHORT: '정한 개수보다 적게 만들었다', FALLBACK: 'AI가 만들지 못해 대체 질문을 넣었다', FAILED: '만들지 못했다', NONE: '아직 만들지 않았다', RUNNING: '지금 만들고 있다', SKIPPED: '만들지 않는 면접이다' }],
  ['JUDGMENT_RESULT', '판단 결과', { HIT: { label: '해당', tone: 'ok' }, MISS: { label: '해당 없음', tone: 'idle' }, UNKNOWN: { label: '판단 불가', tone: 'warn' }, VALUE_MISMATCH: { label: '값 불일치', tone: 'bad' } }, '질문을 만들 때 질문 유형마다 지원자가 대상 조건에 해당하는지 AI가 판단한 결과입니다.', false, { HIT: '대상 조건에 해당한다', MISS: '대상 조건에 해당하지 않는다', UNKNOWN: '지원자 정보가 비어 판단하지 못했다', VALUE_MISMATCH: 'AI가 근거로 든 값과 원본 값이 다르다' }],
  ['QUESTION_TARGET', '질문 대상', L.QUESTION_TARGET, '질문 유형을 어떤 지원자에게 쓸지 정하는 값입니다.', false],
  ['RULE_UNSURE', '판단이 애매하면', L.RULE_UNSURE, '대상 조건에 해당하는지 판단하기 어려울 때 AI가 할 일입니다.', false],
  ['QUESTION_LENGTH', '질문 길이', L.QUESTION_LENGTH, '페르소나에서 고르는 질문의 길이입니다.', false],
  ['EXTRACT_RESULT', '추출 결과', L.EXTRACT_RESULT, '경력 지원자의 첨부파일에서 글자를 뽑은 결과입니다.', false, { OK: '글자를 뽑았다', LOW: '뽑은 글자가 너무 적다', FAILED: '글자를 뽑지 못했다', RUNNING: '지금 뽑고 있다' }],
  ['EXTRACT_METHOD', '추출 방법', L.EXTRACT_METHOD, '첨부파일에서 글자를 뽑은 방법입니다.', false, { TEXT: '워드 · PPT · PDF', OCR: '이미지와 스캔한 PDF' }],
  [
    'FILE_KIND', '첨부파일 형식', L.FILE_KIND, '첨부파일의 원본 형식입니다. 추가 내용 1에는 그 형식으로 보는 확장자, 추가 내용 2에는 글자를 뽑는 방법을 적습니다.', false,
    {},
    { WORD: ['docx, doc', '텍스트 추출'], PPT: ['pptx, ppt', '텍스트 추출'], PDF: ['pdf', '텍스트 추출. 스캔한 것은 OCR'], IMAGE: ['png, jpg, jpeg', 'OCR'], OTHER: ['', '뽑지 않는다'] },
  ],
  ['REPORT_JOB', 'AI 리포트 작업 상태', L.REPORT_JOB, '경력 면접이 끝난 뒤 AI 리포트를 만드는 작업의 상태입니다.', false],
  ['MAIL_JOB', '메일 작업 상태', L.MAIL_JOB, 'AI 리포트를 면접위원에게 메일로 보내는 작업의 상태입니다.', false],
  ['SPEAKER', '말한 사람', L.SPEAKER, '면접 방에서 받아 적은 말마다 붙는 값입니다.', false],
  ['SYSTEM_STATUS', '서비스 상태', L.SYSTEM_STATUS, '시스템 상태 탭과 화면 위쪽의 상태 표시에 쓰는 값입니다.', false],
  ['GRANT_STATE', '권한 상태', L.GRANT_STATE, '면접위원의 권한이 지금 어떤 상태인지 보여 주는 값입니다.', false],
]

const three = (a = []) => [0, 1, 2].map((i) => a[i] || '')

export const codeGroups = GROUPS.map(([groupCode, name, map, description, addable, notes = {}, extras = {}], i) => ({
  groupCode,
  name,
  description,
  addable,
  sortOrder: i + 1,
  codes: Object.entries(map).map(([code, v], j) => ({
    code,
    name: v.label,
    description: notes[code] || '',
    extras: three(extras[code]), // 추가 내용 1 · 2 · 3. 쓰지 않는 칸은 ''
    tone: v.tone || null, // 배지의 점 색. 없으면 글자만 보인다
    sortOrder: j + 1,
    enabled: true,
    updatedAt: null,
    updatedBy: null,
  })),
}))

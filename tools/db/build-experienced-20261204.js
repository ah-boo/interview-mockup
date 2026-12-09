// 새 구상(docs/20261204)의 경력 DB: 표 26개의 칸을 한 곳(아래 TABLES)에 적고
// 설계 문서의 "표별 칸" 절(docs/20261204/experienced-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/experienced-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-experienced-20261204.js
// 기준: 2026-12-05 사용자와 하나씩 정한 것(experienced-db.md 0절), 경력 파일 항목(upload-items.md "경력"), 목업 경력 화면(frontend/src/features/experienced).
// 참고: docs/20261201/db-design.md 3.36 ~ 3.47. 공통 규칙(글자 ID, 끝 다섯 칸, SYSTEM)은 sequences.md · new-grad-db.md 와 같다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const TS = 'TIMESTAMP'
const N = (p) => `NUMBER(${p})`
const YN = (c) => `${c} IN ('Y', 'N')`
const YNN = (c) => `${c} IS NULL OR ${c} IN ('Y', 'N')`
const q = (xs) => xs.map((x) => `'${x}'`).join(', ')

// 글자 ID: 머리글자 3자리 + 만든 날짜 8자리 + 경력용 시퀀스 8자리(sequences.md)
const KEY = (col, label, prefix, seq = 'experienced_sequence') => [col, V(20), 'N', `${label}. \`${prefix}\` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리. 예 \`${prefix}2026120500000001\`. 시퀀스 \`${seq}\``, '-']
const keyCheck = (col, prefix) => `REGEXP_LIKE(${col}, '^${prefix}[0-9]{16}$')`
const keyExpr = (prefix, seq = 'experienced_sequence') => `'${prefix}' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(${seq}.NEXTVAL, 8, '0')`
const APPLICANT = ['applicant_number', V(20), 'N', '지원자ID. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID. 2026-12-05 사용자)', '지원자ID']
const SEQ = (label) => ['sequence_number', N(10), 'N', `순번. 뷰가 준 값 그대로${label ? `(${label})` : ''}`, '순번']

const EXTRACTION = ['WAITING', 'DOWNLOAD_FAILED', 'RUNNING', 'OK', 'LOW', 'FAILED']
const FILE_KINDS = ['WORD', 'PPT', 'PDF', 'IMAGE', 'OTHER']
const IMPORT_STATUS = ['RUNNING', 'SUCCEEDED', 'FAILED']
const MATCH = ['MATCHED', 'DUPLICATE', 'UNKNOWN_KIND', 'NO_TYPE', 'NO_APPLICANT']

const JOB_STATUS = ['PENDING', 'RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED', 'SKIPPED']
const CAUSES = "'FIRST', 'ATTACHMENT_CHANGED', 'MANUAL'"
// 사전 리포트 · 질문 묶음의 다시 시도 칸(신입 new-grad-generation-db.md 2.1과 같다)
const ATTEMPT = [
  ['attempt_count', N(2), 'N', '이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다. 최대는 서버 설정(임시 3번)', '-'],
  ['last_attempted_at', TS, 'N', '마지막으로 시도를 시작한 때', '-'],
  ['next_attempt_at', TS, 'Y', '다음에 다시 시도할 때. `RETRY` 일 때만', '-'],
]
const AFTER = [
  ['failure_reason', V(1000), 'Y', '실패 까닭. 질문 묶음은 개수 부족의 까닭도 적는다', '-'],
  ['ai_model_name', V(100), 'Y', '만들 때 쓴 AI 모델 이름', '-'],
  ['creation_cause', V(30), 'N', '만든 까닭 `FIRST`(처음) · `ATTACHMENT_CHANGED`(다시 추출해 첨부파일이 바뀜, 자동) · `MANUAL`(사람이 다시 만들기를 누름)', '-'],
  ['is_current', V(1), 'N', '지금 쓰는 줄인가. 다 만든 줄만 `Y`', '-'],
  ['generated_at', TS, 'Y', '다 만든 때', '-'],
]
const RETRY_CHECK = (c) => `(${c} = 'RETRY' AND next_attempt_at IS NOT NULL) OR (${c} <> 'RETRY' AND next_attempt_at IS NULL)`
const COMMON_CHECKS = ['attempt_count >= 1', `creation_cause IN (${CAUSES})`, YN('is_current')]

// 칸: [이름, 형식, NULL, 뜻, 원본 항목('-' 이면 우리가 만든 칸)]
const TABLES = [
  {
    name: 'experienced_applicant', title: '경력 기본사항', pk: ['applicant_number'], source: '기본사항(11)',
    desc: '지원자당 1줄. 뷰의 기본사항과 우리가 정한 값(유형). 처음 받은 뒤에는 다시 받지 않는다(2절 2번).',
    cols: [
      ['applicant_number', V(20), 'N', '지원자ID. 기본 키. 채용 시스템이 지원 한 건마다 새로 만든다(같은 사람이 다시 지원해도 새 ID라 다른 지원자로 본다. 2026-12-05 사용자)', '지원자ID'],
      ['name', V(50), 'N', '이름', '성명'],
      ['sourcing_channel', V(50), 'Y', '발굴경로(헤드헌터 · 추천 · 직접지원 등)', '발굴경로'],
      ['apply_department_code', V(20), 'Y', '지원부서코드. DB 뷰라 코드도 받는다(2026-12-05 사용자)', '지원부서'],
      ['apply_department_name', V(100), 'Y', '지원부서명. 화면에 보이는 값', '지원부서'],
      ['recruiter_code', V(30), 'Y', '채용담당자 사번. 이름은 저장하지 않고 화면에서 사용자 표로 찾는다(없으면 `-`. 2026-12-05 사용자)', '채용담당자'],
      ['data_base_at', TS, 'Y', '데이터기준일', '데이터기준일'],
      ['applicant_type', V(30), 'Y', '유형 코드. 코드 그룹 `APPLICANT_TYPE` 의 경력 넷(`PHD` · `CAREER` · `CAREER_PHD` · `CAREER_MASTER`). 불러올 때 서버가 학력 · 근무경력으로 정한다(2절 3번). 어느 유형에도 맞지 않으면 NULL', '-'],
      ['import_id', V(20), 'N', '이 지원자를 받은 불러오기 → `experienced_applicant_import.import_id`', '-'],
    ],
    checks: [],
    fks: [['import_id', 'experienced_applicant_import', 'import_id']],
    indexes: [['applicant_type'], ['import_id']],
    notes: [
      '- 뺀 원본 항목: 성별 · 국적 · 병역구분 · 병역기간(블라인드. `../20261201/db-rules.md` 8절 9번 그대로), 경력유형(유형은 서버가 학력 · 근무경력으로 정하므로 받지 않는다 **(권장)**).',
      '- 유형 칸에는 `CHECK` 를 두지 않는다(코드 그룹으로만 관리. 2026-12-05 사용자 "코드로 관리하자").',
      '- 찾기용 인덱스 `applicant_type`: 유형별 지원자 목록 · 질문 만들기. `import_id`: 외래 키 칸.',
      '- 받은 때 · 받게 한 사람은 등록일 · 등록아이디에 있다.',
    ],
  },
  {
    name: 'experienced_applicant_education', title: '경력 학력', pk: ['applicant_number', 'sequence_number'], source: '학력(14)',
    desc: '지원자당 여러 줄. 유형 판정(박사 · 석사)에 쓴다.',
    cols: [
      APPLICANT, SEQ(),
      ['education_level', V(30), 'Y', '구분(학사 · 석사 · 박사 · 석박사통합 등). 받은 글자 그대로', '구분'],
      ['is_final_education', V(1), 'Y', '최종학력 `Y` · `N`', '최종학력'],
      ['is_integrated_phd', V(1), 'Y', '석박사통합 `Y` · `N`', '석박사통합'],
      ['school_name', V(100), 'Y', '학교명', '학교명'],
      ['school_location', V(100), 'Y', '소재지', '소재지'],
      ['major_field', V(50), 'Y', '전공계열', '전공계열'],
      ['major_name', V(100), 'Y', '전공', '전공'],
      ['admission_at', TS, 'Y', '입학일(그 날 00:00)', '입학일'],
      ['graduation_at', TS, 'Y', '졸업일(받은 날 그대로)', '졸업일'],
      ['graduation_status', V(20), 'Y', '졸업여부(졸업 · 수료 · 재학 · 중퇴). 받은 글자 그대로. 유형 판정은 "졸업"만 인정한다', '졸업여부'],
      ['advisor', V(50), 'Y', '지도교수', '지도교수'],
      ['lab_name', V(100), 'Y', '연구실', '연구실'],
    ],
    checks: [YNN('is_final_education'), YNN('is_integrated_phd')],
  },
  {
    name: 'experienced_applicant_work_career', title: '경력 근무경력', pk: ['applicant_number', 'sequence_number'], source: '근무경력(11)',
    desc: '지원자당 여러 줄. 줄이 하나라도 있으면 "근무경력 있음"(유형 판정).',
    cols: [
      APPLICANT, SEQ(),
      ['company_name', V(100), 'Y', '기업명', '기업명'],
      ['is_employed', V(1), 'Y', '재직여부 `Y` · `N`', '재직여부'],
      ['join_at', TS, 'Y', '입사일', '입사일'],
      ['leave_at', TS, 'Y', '퇴사일. 재직 중이면 NULL', '퇴사일'],
      ['is_main_career', V(1), 'Y', '대표경력 `Y` · `N`', '대표경력'],
      ['job_title', V(50), 'Y', '직책', '직책'],
      ['job_duty', V(100), 'Y', '직무', '직무'],
      ['work_country', V(50), 'Y', '근무국가', '근무국가'],
      ['responsibilities', 'CLOB', 'Y', '담당업무', '담당업무_원문'],
    ],
    checks: [YNN('is_employed'), YNN('is_main_career')],
  },
  {
    name: 'experienced_applicant_research_career', title: '경력 연구경력', pk: ['applicant_number', 'sequence_number'], source: '연구경력(7)',
    desc: '지원자당 여러 줄. 유형 판정에는 쓰지 않는다(근무경력이 아니다).',
    cols: [
      APPLICANT, SEQ(),
      ['research_organization', V(100), 'Y', '연구기관', '연구기관'],
      ['start_at', TS, 'Y', '시작일', '시작일'],
      ['end_at', TS, 'Y', '종료일(받은 날 그대로)', '종료일'],
      ['research_title', V(300), 'Y', '연구제목', '연구제목'],
      ['research_detail', 'CLOB', 'Y', '연구내용', '연구내용_원문'],
    ],
    checks: [],
  },
  {
    name: 'experienced_applicant_language_certificate', title: '경력 어학자격', pk: ['applicant_number', 'sequence_number'], source: '어학자격(5 + 순번)',
    desc: '지원자당 여러 줄. 항목 목록에는 순번이 없지만 뷰에는 있다(2026-12-05 사용자 "순번이 있어").',
    cols: [
      APPLICANT, SEQ('항목 목록에는 없고 뷰에 있다'),
      ['category', V(20), 'Y', '구분(어학 · 자격증)', '구분'],
      ['certificate_name', V(100), 'Y', '종류(TOEIC, OPIc 등)', '종류'],
      ['language', V(30), 'Y', '언어', '언어'],
      ['grade_score', V(30), 'Y', '등급점수(등급 · 점수 섞임. 예 900 / IH)', '등급점수'],
    ],
    checks: [],
  },
  {
    name: 'experienced_applicant_activity', title: '경력 면담지원활동', pk: ['applicant_number', 'sequence_number'], source: '면담지원활동(7)',
    desc: '지원자당 여러 줄.',
    cols: [
      APPLICANT, SEQ(),
      ['activity_type', V(30), 'Y', '활동구분(면담 · 지원활동 등)', '활동구분'],
      ['activity_name', V(200), 'Y', '활동명', '활동명'],
      ['start_at', TS, 'Y', '활동기간 시작', '활동기간_시작'],
      ['end_at', TS, 'Y', '활동기간 종료(받은 날 그대로)', '활동기간_종료'],
      ['activity_detail', 'CLOB', 'Y', '활동내용', '활동내용_원문'],
    ],
    checks: [],
  },
  {
    name: 'experienced_applicant_motivation', title: '경력 지원동기', pk: ['applicant_number', 'sequence_number'], source: '지원동기(3)',
    desc: '지원자당 여러 줄(문항마다 한 줄). 새로 더한 표(2026-12-05 사용자 결정).',
    cols: [
      APPLICANT,
      ['sequence_number', N(10), 'N', '순번. 원본에 없어 받은 순서대로 1부터 우리가 붙인다. 이 표를 가리키는 표가 없어 불러올 때마다 바뀌어도 된다', '-'],
      ['item_name', V(200), 'Y', '항목(문항 제목. 예 지원 동기)', '항목'],
      ['content', 'CLOB', 'Y', '내용(지원자가 쓴 글). 블라인드 정보가 섞여 있어도 받은 그대로 둔다(거르는 것은 질문을 만들 때 AI 쪽)', '내용'],
    ],
    checks: [],
    notes: ['- 키를 (지원자ID, 항목)으로 하지 않는다. 같은 제목의 문항이 두 번 오면 불러오기가 실패하기 때문이다.'],
  },
  {
    name: 'experienced_applicant_attachment', title: '경력 첨부파일', pk: ['attachment_id'], prefix: 'EXA', source: '관련문서(6)',
    desc: '첨부파일 하나. 목록은 뷰로, 원본 파일은 하나씩 API로 받는다(2026-12-05 사용자). 원본 파일은 파일 저장소에 두고 여기에는 원본 정보와 마지막 추출 결과만 둔다.',
    cols: [
      KEY('attachment_id', '첨부파일 ID', 'EXA'),
      APPLICANT, SEQ(),
      ['source_file_key', V(200), 'N', '원본 파일 키. API로 그 파일을 받을 때 쓰는 뷰의 값 **(임시: 칸 이름 · 길이는 뷰를 받고 맞춘다)**', '(뷰)'],
      ['document_type', V(30), 'Y', '문서유형(이력서 · 경력기술서 · 포트폴리오 등)', '문서유형'],
      ['file_name', V(255), 'N', '파일명', '파일명'],
      ['file_size', N(19), 'Y', '파일크기(byte). 뷰가 준 값', '파일크기'],
      ['file_kind', V(20), 'N', `원본 형식 ${FILE_KINDS.map((x) => `\`${x}\``).join(' · ')}. 파일명의 확장자로 정한다`, '-'],
      ['file_fingerprint', V(64), 'Y', '받은 파일 내용의 SHA-256 64자. 기록으로만 남긴다. 받기 전 · 받기 실패면 NULL', '-'],
      ['storage_path', V(500), 'Y', '파일 저장소 안의 원본 위치. 받기 전 · 받기 실패면 NULL', '-'],
      ['extraction_status', V(20), 'N', '상태 `WAITING`(받기 전) · `DOWNLOAD_FAILED`(받기 실패) · `RUNNING`(추출 중) · `OK`(정상) · `LOW`(글자 적음) · `FAILED`(추출 실패)', '-'],
      ['extraction_method', V(10), 'Y', '추출 방법 `TEXT`(텍스트 추출) · `OCR`. 추출을 시작하기 전에는 NULL', '-'],
      ['extracted_character_count', N(10), 'Y', '뽑힌 글자 수', '-'],
      ['extracted_text', 'CLOB', 'Y', '뽑힌 글. 사람이 고치지 않는다(2026-11-27 사용자 결정)', '-'],
      ['failure_reason', V(1000), 'Y', '받기 실패 · 추출 실패 · 글자 적음의 까닭', '-'],
      ['extraction_round', N(5), 'N', '추출 회차. 처음 1, 다시 받거나 다시 추출할 때마다 1씩 늘린다', '-'],
      ['last_attempted_at', TS, 'Y', '마지막으로 받기 · 추출을 시작한 때. 받기 전이면 NULL. 받는 중 · 추출 중에 멈춘 줄을 다시 집어 가는 데 쓴다(2절 11번)', '-'],
      ['extracted_at', TS, 'Y', '마지막 추출이 끝난 때', '-'],
    ],
    checks: [
      `file_kind IN (${q(FILE_KINDS)})`,
      `extraction_status IN (${q(EXTRACTION)})`,
      "extraction_method IS NULL OR extraction_method IN ('TEXT', 'OCR')",
      'extraction_round >= 1',
      "extraction_status IN ('WAITING', 'DOWNLOAD_FAILED') OR storage_path IS NOT NULL",
    ],
    rawUniques: [{ suffix: 'sequence', expr: "CASE WHEN is_deleted = 'N' THEN applicant_number END, CASE WHEN is_deleted = 'N' THEN sequence_number END" }],
    indexes: [['applicant_number'], ['extraction_status', 'last_attempted_at']],
    notes: [
      '- 찾기용 인덱스 (`extraction_status`, `last_attempted_at`): 받을 파일 · 멈춘 줄 찾기.',
      '- 함수 유니크 인덱스 `sequence`: 지우지 않은 줄끼리 (지원자ID, 순번)이 겹치지 않는다.',
      '- 뺀 원본 항목: 파일내용_원문(뷰에 있어도 저장하지 않고 우리가 뽑은 글만 쓴다. 2026-12-05 사용자).',
      '- **원본 파일은 DB에 넣지 않는다.** 저장소의 종류는 개발 환경에서 정한다.',
      '- 다시 추출한 사람은 수정아이디 · 수정일에 남는다(불러오기에서 저절로 했으면 `SYSTEM` 또는 불러오기를 누른 사람).',
      '- 경력 사전 리포트가 이 ID를 가리킨다(경력 사전 리포트 · 질문 표를 다시 정할 때 외래 키를 건다. `../20261201/` 3.44).',
    ],
  },
  {
    name: 'experienced_applicant_import', title: '경력 불러오기 기록', pk: ['import_id'], prefix: 'EXI', source: '-',
    desc: '불러오기(정해 둔 시각의 작업 또는 "불러오기" 버튼) 한 번에 한 줄. 화면의 "마지막으로 불러온 때"도 여기서 읽는다.',
    cols: [
      KEY('import_id', '불러오기 기록 ID', 'EXI'),
      ['import_status', V(20), 'N', '결과 `RUNNING`(불러오는 중) · `SUCCEEDED`(성공) · `FAILED`(실패)', '-'],
      ['failure_reason', V(1000), 'Y', '실패한 까닭(뷰에 연결하지 못함 등)', '-'],
      ['received_applicant_count', N(10), 'Y', '받은 지원자 수', '-'],
      ['new_applicant_count', N(10), 'Y', '새로 받은 지원자 수', '-'],
      ['existing_applicant_count', N(10), 'Y', '우리 쪽에 이미 있어 건너뛴 지원자 수', '-'],
      ['untyped_applicant_count', N(10), 'Y', '유형을 정할 수 없는 지원자 수(화면 알림 "유형을 정할 수 없는 지원자 N명")', '-'],
      ['new_attachment_count', N(10), 'Y', '새로 받은 지원자의 첨부파일 수(트랜잭션 뒤에 받는다)', '-'],
      ['received_schedule_count', N(10), 'Y', '받은 면접 일정 수', '-'],
      ['schedule_alert_count', N(10), 'Y', '면접 일정에서 알린 건수(맞춤 결과가 `MATCHED` 가 아닌 것)', '-'],
      ['finished_at', TS, 'Y', '끝난 때. 불러오는 중이면 NULL', '-'],
    ],
    checks: [`import_status IN (${q(IMPORT_STATUS)})`, "(import_status = 'RUNNING' AND finished_at IS NULL) OR (import_status <> 'RUNNING' AND finished_at IS NOT NULL)"],
    rawUniques: [{ suffix: 'running', expr: "CASE WHEN import_status = 'RUNNING' THEN 'RUNNING' END" }],
    indexes: [['created_at']],
    notes: [
      '- 함수 유니크 인덱스 `running`: `RUNNING` 인 줄은 하나뿐이다. 작업과 버튼이 겹치면 나중 것이 막힌다(409 `IMPORT_RUNNING`).',
      '- 등록아이디: 버튼이면 누른 관리자의 사번, 작업이면 `SYSTEM`. 작업인지 버튼인지는 이것으로 가른다.',
      '- 수는 끝날 때 채운다. 실패하면 그때까지 바꾼 것을 모두 되돌리고(한 트랜잭션), 수는 NULL로 둔다. 첨부파일 받기 · 추출은 트랜잭션이 끝난 뒤 따로 돈다(2절 5번).',
      '- 찾기용 인덱스 `created_at`: 마지막으로 불러온 때 · 기록 목록.',
    ],
  },
  {
    name: 'experienced_applicant_import_result', title: '경력 불러오기 결과(지원자별)', pk: ['import_id', 'applicant_number'], source: '-',
    desc: '불러오기 한 번 × 뷰에 있던 지원자 한 명. 새로 받았는지, 우리 쪽에 이미 있어 건너뛰었는지 남긴다(2026-12-05 사용자 "우리 쪽에 정보가 있는 사람들은 받아오면 안 되니까 그거에 대한 기록이 있으면 좋을 것 같아").',
    cols: [
      ['import_id', V(20), 'N', '어느 불러오기인가 → `experienced_applicant_import.import_id`', '-'],
      APPLICANT,
      ['result_code', V(20), 'N', '결과 `NEW`(새로 받음) · `EXISTS`(우리 쪽에 이미 있어 건너뜀)', '-'],
      ['applicant_name', V(50), 'Y', '그때 뷰의 이름. 건너뛴 지원자도 목록에서 누구인지 보이게 남긴다', '성명'],
      ['applicant_type', V(30), 'Y', '`NEW` 이면 그때 정한 유형 코드(유형이 없으면 NULL). `EXISTS` 이면 NULL', '-'],
    ],
    checks: [`result_code IN ('NEW', 'EXISTS')`, "result_code = 'NEW' OR applicant_type IS NULL"],
    fks: [['import_id', 'experienced_applicant_import', 'import_id']],
    indexes: [['applicant_number']],
    notes: [
      '- 찾기용 인덱스 `applicant_number`: 지원자 한 명이 언제 받혔고 언제 건너뛰어졌는지.',
      '- 유형을 정할 수 없는 새 지원자는 `result_code` = `NEW`, `applicant_type` = NULL 이다(불러오기 기록의 `untyped_applicant_count` 와 같다).',
      '- 결과 코드는 프로그램이 값을 보고 화면에 나누어 보이므로 `CHECK` 를 둔다.',
    ],
  },
  {
    name: 'experienced_interview_schedule', title: '경력 면접 일정 **(임시)**', pk: ['interview_id'], prefix: 'EIV', source: '(면접 일정 뷰)',
    desc: '채용 면접 시스템의 뷰가 준 면접 한 건. 지원자 정보와 같은 불러오기에서 받고 화면에서는 보기만 한다(2026-12-05 사용자. 내부에서 보고 다시 고칠 수 있다).',
    cols: [
      KEY('interview_id', '면접 키. 우리가 만든다. 화면 주소 · Agent 연결 · 면접 방 · 메모 · 평가 · 리포트 · 메일이 이 키를 쓴다(2026-12-05 사용자 "면접 키값을 우리가 만들어 사용하고 채용면접시스템에서 주는 건 기록용으로")', 'EIV'),
      ['schedule_number', V(30), 'N', '채용 면접 시스템의 면접ID. 기록용. 다시 불러올 때 같은 면접을 찾는 데만 쓴다', '면접ID'],
      APPLICANT,
      ['interview_kind_code', V(30), 'N', '면접 종류 코드. 경력 에이전트의 면접 종류 코드(`agent.interview_kind_code`)와 견준다', '면접 종류'],
      ['start_at', TS, 'N', '시작 시각(면접일 포함)', '시작 시각'],
      ['end_at', TS, 'Y', '끝 시각(이 시각은 포함하지 않음)', '끝 시각'],
      ['place_name', V(100), 'Y', '장소', '장소'],
      ['agent_id', V(20), 'Y', '맞춘 에이전트 → `agent.agent_id`. 지원자의 유형 + 면접 종류 코드로 찾는다. 맞추지 못했으면 NULL', '-'],
      ['match_status', V(20), 'N', '맞춘 결과 `MATCHED`(맞춤) · `DUPLICATE`(같은 지원자의 같은 면접 종류가 이미 있음) · `UNKNOWN_KIND`(그 유형에 없는 면접 종류) · `NO_TYPE`(지원자의 유형을 정하지 못함) · `NO_APPLICANT`(기본사항에 없는 지원자)', '-'],
    ],
    checks: [
      `match_status IN (${q(MATCH)})`,
      "(match_status = 'MATCHED' AND agent_id IS NOT NULL) OR (match_status <> 'MATCHED' AND agent_id IS NULL)",
      'end_at IS NULL OR end_at > start_at',
    ],
    fks: [['agent_id', 'agent', 'agent_id']],
    rawUniques: [{ suffix: 'source', expr: 'schedule_number' }, { suffix: 'matched', expr: "CASE WHEN match_status = 'MATCHED' AND is_deleted = 'N' THEN applicant_number END, CASE WHEN match_status = 'MATCHED' AND is_deleted = 'N' THEN agent_id END" }],
    indexes: [['applicant_number'], ['start_at'], ['agent_id']],
    notes: [
      '- 유니크 인덱스 `source`: 채용 면접 시스템의 면접ID는 겹치지 않는다(지운 줄 포함. 다시 오면 그 줄을 되살린다).',
      '- 함수 유니크 인덱스 `matched`: 지원자 한 명의 한 면접 종류에는 맞춘 일정이 하나뿐이다(둘째부터는 `DUPLICATE`).',
      '- 찾기용 인덱스: `applicant_number`(지원자 팝업), `start_at`(날짜별 일정), `agent_id`(외래 키 칸. 에이전트를 지울 때 "쓰인 곳"을 센다).',
      '- "면접 종류 확인 필요" 알림: `UNKNOWN_KIND` 와 함께, 맞췄지만 그 에이전트가 사용 여부 `N` 이고 켠 적이 없는 일정도 알린다. 저장하지 않고 읽을 때 정한다(2026-12-03 목업과 같다).',
      '- "일정이 없는 지원자"는 이 표에 맞춘 줄이 없는 경력 지원자다. 저장하지 않고 읽을 때 센다.',
    ],
  },
  {
    name: 'experienced_interview_schedule_interviewer', title: '경력 면접 일정 × 면접위원 **(임시)**', pk: ['interview_id', 'employee_number'], source: '(면접 일정 뷰)',
    desc: '경력 면접 한 건에 들어가는 면접위원 한 명.',
    cols: [
      ['interview_id', V(20), 'N', '어느 면접인가 → `experienced_interview_schedule.interview_id`', '면접ID'],
      ['employee_number', V(30), 'N', '면접위원 사번. 이름 · 부서는 저장하지 않고 사용자 표에서 찾는다(없으면 `-`)', '사번'],
      ['knox_id', V(50), 'Y', '녹스아이디', '녹스아이디'],
    ],
    checks: [],
    fks: [['interview_id', 'experienced_interview_schedule', 'interview_id']],
    indexes: [['employee_number']],
    notes: ['- 찾기용 인덱스 `employee_number`: 면접위원의 "내 경력 면접" 목록.', '- 불러올 때 그 일정의 줄을 실제로 지우고 새로 넣는다.'],
  },
  // ===== 면접 전: 사전 리포트 · 질문(2026-12-05 사용자 "경력 전용으로 따로". 신입 new-grad-generation-db.md 와 같은 모양) =====
  {
    name: 'experienced_pre_interview_report', title: '경력 사전 리포트', pk: ['pre_interview_report_id'], prefix: 'EPR', source: '-',
    desc: '경력 지원자 한 명의 사전 리포트를 한 번 만든 것. 다시 만들면 새 줄, 다시 시도하면 같은 줄을 고친다(2절 9번).',
    cols: [
      KEY('pre_interview_report_id', '사전 리포트 ID', 'EPR'),
      APPLICANT,
      ['generation_status', V(20), 'N', '상태 `RUNNING`(만드는 중) · `RETRY`(다시 시도 기다림) · `SUCCEEDED`(만들어짐) · `FAILED`(실패)', '-'],
      ...ATTEMPT,
      ['content', 'CLOB', 'Y', '사전 리포트 전체(JSON 하나. 모양은 신입과 같다). 다 만들기 전 · 실패는 NULL', '-'],
      ...AFTER,
    ],
    checks: ["generation_status IN ('RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED')", RETRY_CHECK('generation_status'), "is_current = 'N' OR generation_status = 'SUCCEEDED'", ...COMMON_CHECKS],
    rawUniques: [{ suffix: 'current', expr: "CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN applicant_number END" }],
    indexes: [['applicant_number'], ['generation_status', 'next_attempt_at']],
    notes: ['- 함수 유니크 인덱스 `current`: 지금 쓰는 줄은 지원자마다 하나.', '- 찾기용 인덱스: `applicant_number`(지원자의 리포트), (`generation_status`, `next_attempt_at`)(다시 시도할 줄).'],
  },
  {
    name: 'experienced_pre_interview_report_attachment', title: '경력 사전 리포트 × 첨부파일', pk: ['pre_interview_report_id', 'attachment_id'], source: '-',
    desc: '사전 리포트 하나가 첨부파일 하나를 어떻게 썼는지. 사전 리포트를 만들기 시작할 때 그 지원자의 첨부파일마다 한 줄씩 넣는다.',
    cols: [
      ['pre_interview_report_id', V(20), 'N', '어느 사전 리포트인가 → `experienced_pre_interview_report.pre_interview_report_id`', '-'],
      ['attachment_id', V(20), 'N', '어느 첨부파일인가 → `experienced_applicant_attachment.attachment_id`. 첨부파일은 지움 표시만 하므로 비지 않는다', '-'],
      ['file_name', V(255), 'N', '그때의 파일명', '-'],
      ['usage_status', V(20), 'N', '어떻게 썼나 `USED`(썼다) · `FAILED`(추출 실패라 뺌) · `LOW`(글자 적음이라 뺌) · `DOWNLOAD_FAILED`(받지 못해 뺌)', '-'],
      ['used_extraction_round', N(5), 'Y', '쓴 추출 회차. 쓰지 못했으면 NULL', '-'],
    ],
    checks: ["usage_status IN ('USED', 'FAILED', 'LOW', 'DOWNLOAD_FAILED')", "(usage_status = 'USED' AND used_extraction_round IS NOT NULL) OR (usage_status <> 'USED' AND used_extraction_round IS NULL)"],
    fks: [['pre_interview_report_id', 'experienced_pre_interview_report', 'pre_interview_report_id'], ['attachment_id', 'experienced_applicant_attachment', 'attachment_id']],
    indexes: [['attachment_id']],
    notes: ['- 찾기용 인덱스 `attachment_id`: 외래 키 칸. 기본 키가 사전 리포트로 시작하므로 리포트로 찾는 인덱스는 따로 두지 않는다.', '- `../20261201/` 3.44는 첨부파일이 실제로 지워져 NULL이 될 수 있어 번호 키를 두었다. 새 구상은 지움 표시만 하므로 (리포트, 첨부파일)을 기본 키로 쓴다.'],
  },
  {
    name: 'experienced_question_set', title: '경력 질문 묶음', pk: ['question_set_id'], prefix: 'EQS', seq: 'question_sequence', source: '-',
    desc: '경력 지원자 한 명 × 면접 종류(에이전트) 하나의 질문을 한 번 만든 것. 기본 묶음과 면접위원 묶음을 `creator_kind` 로 나눈다. 면접 일정이 맞춰진 면접 종류만 만든다(2026-12-05 사용자).',
    cols: [
      KEY('question_set_id', '질문 묶음 ID', 'EQS', 'question_sequence'),
      APPLICANT,
      ['agent_id', V(20), 'N', '어느 에이전트(유형 × 면접 종류)의 질문인가 → `agent.agent_id`. 면접은 (지원자ID, 에이전트)로 맞춘 일정에서 찾는다', '-'],
      ['creator_kind', V(20), 'N', '만든 쪽 `DEFAULT`(기본) · `INTERVIEWER`(면접위원)', '-'],
      ['interviewer_employee_number', V(30), 'Y', '면접위원 묶음을 만든 면접위원의 사번. 기본 묶음은 NULL', '-'],
      ['pre_interview_report_id', V(20), 'Y', '만들 때 쓴 사전 리포트 → `experienced_pre_interview_report.pre_interview_report_id`. 리포트가 실패했으면 NULL', '-'],
      ['regeneration_scope', V(20), 'N', '만든 범위 `ALL`(전체) · `SELECTED`(고른 질문만)', '-'],
      ['base_question_set_id', V(20), 'Y', '고른 질문만 다시 만들 때 바탕 묶음 → `experienced_question_set.question_set_id`. `ALL` 이면 NULL', '-'],
      ['target_question_count', N(2), 'N', '목표 질문 수(1~10). 질문 준비의 최대 질문 수를 옮겨 적는다', '-'],
      ['generation_result', V(20), 'N', '상태 · 결과 `RUNNING` · `RETRY` · `OK`(정상) · `SHORT`(개수 부족) · `FALLBACK`(대체 질문) · `FAILED`. 코드 그룹 `QUESTION_RESULT`', '-'],
      ...ATTEMPT,
      ...AFTER,
    ],
    checks: [
      "creator_kind IN ('DEFAULT', 'INTERVIEWER')",
      "(creator_kind = 'DEFAULT' AND interviewer_employee_number IS NULL) OR (creator_kind = 'INTERVIEWER' AND interviewer_employee_number IS NOT NULL)",
      "regeneration_scope IN ('ALL', 'SELECTED')",
      "(regeneration_scope = 'ALL' AND base_question_set_id IS NULL) OR (regeneration_scope = 'SELECTED' AND base_question_set_id IS NOT NULL)",
      'target_question_count BETWEEN 1 AND 10',
      "generation_result IN ('RUNNING', 'RETRY', 'OK', 'SHORT', 'FALLBACK', 'FAILED')",
      RETRY_CHECK('generation_result'),
      "is_current = 'N' OR generation_result IN ('OK', 'SHORT', 'FALLBACK')",
      ...COMMON_CHECKS,
      "creator_kind = 'DEFAULT' OR regeneration_scope = 'SELECTED'",
    ],
    fks: [['agent_id', 'agent', 'agent_id'], ['pre_interview_report_id', 'experienced_pre_interview_report', 'pre_interview_report_id'], ['base_question_set_id', 'experienced_question_set', 'question_set_id']],
    rawUniques: [{ suffix: 'current', expr: "CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN applicant_number END, CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN agent_id END, CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN NVL(interviewer_employee_number, '-') END" }],
    indexes: [['applicant_number', 'agent_id'], ['agent_id'], ['generation_result', 'next_attempt_at'], ['pre_interview_report_id'], ['base_question_set_id']],
    notes: [
      '- 함수 유니크 인덱스 `current`: 지금 쓰는 묶음은 (지원자ID, 에이전트, 만든 면접위원)마다 하나(기본 묶음은 사번 자리를 `-` 로 센다).',
      '- 찾기용 인덱스: (`applicant_number`, `agent_id`) 면접의 묶음, `agent_id`(에이전트를 지울 때 쓰였는지), (`generation_result`, `next_attempt_at`) 다시 시도할 줄, 외래 키 칸 둘.',
      '- 면접위원 묶음은 늘 고른 질문만(`SELECTED`)이다(`CHECK`). 페르소나는 묶음이 아니라 질문 줄(3.16)에 둔다(신입과 같다) (결정, 2026-12-09 사용자 "권장안대로 수정해줘").',
      '- 면접위원 묶음의 "기본 질문이 새로 만들어졌다" 표시는 저장하지 않는다. 그 면접의 지금 쓰는 기본 묶음이 면접위원 묶음보다 늦게 만들어졌으면 보인다(2절 9번).',
    ],
  },
  {
    name: 'experienced_question', title: '경력 면접 질문', pk: ['question_id'], prefix: 'EQI', seq: 'question_sequence', source: '-',
    desc: '질문 묶음 안의 질문 하나. 예상 꼬리 질문도 이 표에 두고 위 질문을 가리킨다. 결과가 나올 때 묶음의 상태와 한 트랜잭션에서 한꺼번에 넣는다. 받아 적은 말 · 꼬리 질문 추천 · 물었음 표시가 이 ID를 가리킨다.',
    cols: [
      KEY('question_id', '질문 ID', 'EQI', 'question_sequence'),
      ['question_set_id', V(20), 'N', '어느 묶음의 질문인가 → `experienced_question_set.question_set_id`', '-'],
      ['parent_question_id', V(20), 'Y', '예상 꼬리 질문이면 위 질문 → `experienced_question.question_id`. 준비된 질문은 NULL', '-'],
      ['question_type_id', V(20), 'Y', '어느 질문 유형으로 만들었나 → `question_type.question_type_id`. 예상 꼬리 질문 · 질문 유형 없이 만든 질문은 NULL', '-'],
      ['question_type_name', V(100), 'Y', '만든 때의 질문 유형 이름', '-'],
      ['question_type_priority', N(10), 'Y', '만든 때의 질문 유형 우선순위', '-'],
      ['copied_from_question_id', V(20), 'Y', '고른 질문만 다시 만들 때 바탕 묶음에서 옮겨 적은 줄 → `experienced_question.question_id`', '-'],
      ['persona_id', V(20), 'Y', '이 줄을 만들 때 쓴 페르소나 → `persona.persona_id`. NULL = 페르소나 없이(기본 묶음의 줄, 페르소나 없이 다시 만든 줄). 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 질문과 함께 새로 나온 예상 꼬리 질문에도 같은 페르소나를 적는다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")', '-'],
      ['generated_question_set_id', V(20), 'N', '이 줄을 AI가 실제로 만든 묶음 → `experienced_question_set.question_set_id`. 이 묶음에서 만든 줄은 자기 묶음, 옮겨 적은 줄은 바탕 줄의 값을 그대로 옮긴다. 그 묶음이 면접위원 묶음이면 "다시 만든 줄"이고, 예상 꼬리 질문의 값이 위 질문과 다르면 꼬리 질문만 따로 다시 만든 것이다 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")', '-'],
      ['sequence_number', N(3), 'N', '순서. 준비된 질문은 묶음 안, 예상 꼬리 질문은 위 질문 안에서 1부터', '-'],
      ['question_text', V(1000), 'N', '질문 글', '-'],
      ['referenced_information', V(500), 'Y', '참고한 지원자 정보(예: 근무경력, 첨부파일 이력서)', '-'],
      ['is_fallback', V(1), 'N', '대체 질문인가', '-'],
    ],
    checks: [YN('is_fallback'), 'sequence_number >= 1', 'parent_question_id IS NULL OR parent_question_id <> question_id', "(copied_from_question_id IS NULL AND generated_question_set_id = question_set_id) OR (copied_from_question_id IS NOT NULL AND generated_question_set_id <> question_set_id)"],
    fks: [['question_set_id', 'experienced_question_set', 'question_set_id'], ['parent_question_id', 'experienced_question', 'question_id'], ['copied_from_question_id', 'experienced_question', 'question_id'], ['question_type_id', 'question_type', 'question_type_id'], ['persona_id', 'persona', 'persona_id'], ['generated_question_set_id', 'experienced_question_set', 'question_set_id']],
    rawUniques: [{ suffix: 'order', expr: "question_set_id, NVL(parent_question_id, '-'), sequence_number" }],
    indexes: [['parent_question_id'], ['copied_from_question_id'], ['question_type_id'], ['persona_id'], ['generated_question_set_id']],
    notes: ['- 함수 유니크 인덱스 `order`: 같은 묶음 · 같은 위 질문 안에서 순서가 겹치지 않는다. 묶음으로 찾을 때도 쓰인다.', '- 찾기용 인덱스: 외래 키 칸 다섯(`persona_id` 는 페르소나를 지울 때 쓰는지 보기에도 쓴다).', '- `CHECK`: 이 묶음에서 만든 줄(`copied_from_question_id` NULL)은 `generated_question_set_id` 가 자기 묶음이고, 옮겨 적은 줄은 다른 묶음이다.', '- **질문마다 페르소나 (결정, 2026-12-09 사용자 "권장안대로 수정해줘")**: 면접위원의 다시 만들기는 늘 고른 질문 · 예상 꼬리 질문만이고(`SELECTED`), 한 요청에 페르소나는 하나다(없으면 페르소나 없이). 페르소나는 묶음이 아니라 질문 줄의 `persona_id` 에 남고, 옮겨 적을 때 `persona_id` · `generated_question_set_id` 를 그대로 옮기므로 여러 번 다시 만들어도 앞에서 다시 만든 줄의 페르소나가 남는다. 화면의 배지: 준비된 질문은 `generated_question_set_id` 의 묶음이 면접위원 묶음이면 "다시 만듦"(페르소나가 있으면 그 이름 · 색), 예상 꼬리 질문은 그 값이 위 질문과 다를 때만 따로 배지를 붙인다(위 질문과 함께 새로 나온 꼬리 질문은 위 질문의 배지로 보인다). 기본 묶음의 줄은 페르소나가 NULL이다(서버가 지킨다).'],
  },
  {
    name: 'experienced_question_type_judgment', title: '경력 질문 유형 판단 결과', pk: ['question_set_id', 'priority_order'], source: '-',
    desc: '기본 질문 묶음을 만들 때 질문 유형마다 대상 조건에 해당하는지 판단한 결과. 신입(`new-grad-generation-db.md` 3.4)과 같다.',
    cols: [
      ['question_set_id', V(20), 'N', '어느 질문 묶음의 판단인가 → `experienced_question_set.question_set_id`. 기본 묶음만', '-'],
      ['priority_order', N(10), 'N', '판단한 때의 질문 유형 우선순위', '-'],
      ['question_type_id', V(20), 'N', '어느 질문 유형인가 → `question_type.question_type_id`', '-'],
      ['question_type_name', V(100), 'N', '판단한 때의 질문 유형 이름', '-'],
      ['target_kind', V(10), 'N', '판단한 때의 질문 대상 `RULE` · `ALL`', '-'],
      ['target_rule', V(1000), 'Y', '판단한 때의 대상 조건 글. `ALL` 이면 NULL', '-'],
      ['judgment_result', V(20), 'N', '판단 결과 `HIT`(해당) · `MISS`(해당 없음) · `UNKNOWN`(판단 불가) · `VALUE_MISMATCH`(값 불일치)', '-'],
      ['judgment_reason', V(1000), 'Y', '근거(판단에 쓴 지원자 정보의 실제 값)', '-'],
      ['is_question_made', V(1), 'N', '이 질문 유형으로 질문을 만들었나', '-'],
    ],
    checks: ["target_kind IN ('RULE', 'ALL')", "judgment_result IN ('HIT', 'MISS', 'UNKNOWN', 'VALUE_MISMATCH')", YN('is_question_made'), "target_kind = 'RULE' OR (judgment_result = 'HIT' AND target_rule IS NULL)", "judgment_result IN ('HIT', 'UNKNOWN') OR is_question_made = 'N'"],
    fks: [['question_set_id', 'experienced_question_set', 'question_set_id'], ['question_type_id', 'question_type', 'question_type_id']],
    indexes: [['question_type_id']],
    notes: ['- 찾기용 인덱스 `question_type_id`: 외래 키 칸.'],
  },
  // ===== 면접 중 · 뒤(경력만. 면접 한 건 = 면접 일정의 면접ID, 2026-12-05 사용자) =====
  {
    name: 'experienced_interview_session', title: '경력 면접 방', pk: ['interview_session_id'], prefix: 'ERM', source: '-',
    desc: '경력 면접 한 건(면접ID)의 방 하나. 그 면접의 면접위원이 처음 열 때 만든다.',
    cols: [
      KEY('interview_session_id', '면접 방 ID', 'ERM'),
      ['interview_id', V(20), 'N', '어느 면접의 방인가 → `experienced_interview_schedule.interview_id`(1 : 0..1)', '-'],
      ['session_status', V(20), 'N', '상태 `CREATED`(열었지만 시작 전) · `LIVE`(진행 중) · `ENDED`(끝남)', '-'],
      ['main_interviewer_employee_number', V(30), 'Y', '마이크를 맡은 면접위원(메인 면접위원)의 사번. 면접 AI를 쓰지 않거나 정하기 전이면 NULL', '-'],
      ['speech_recognition_model_name', V(100), 'Y', '받아 적기에 쓴 음성 인식 모델 이름', '-'],
      ['started_at', TS, 'Y', '시작한 때', '-'],
      ['started_by', V(30), 'Y', '시작을 누른 면접위원의 사번', '-'],
      ['ended_at', TS, 'Y', '끝낸 때', '-'],
      ['ended_by', V(30), 'Y', '끝내기를 누른 면접위원의 사번', '-'],
    ],
    checks: ["session_status IN ('CREATED', 'LIVE', 'ENDED')", "started_at IS NOT NULL OR session_status = 'CREATED'", "ended_at IS NOT NULL OR session_status <> 'ENDED'"],
    fks: [['interview_id', 'experienced_interview_schedule', 'interview_id']],
    rawUniques: [{ suffix: 'schedule', expr: "CASE WHEN is_deleted = 'N' THEN interview_id END" }],
    indexes: [['interview_id']],
    notes: ['- 함수 유니크 인덱스 `schedule`: 면접 하나에 방 하나.', '- 시작은 면접일에만(409 `INTERVIEW_NOT_TODAY`). 시작하면 그 면접의 일정 · 면접위원 · 질문 묶음을 바꾸지 않는다(다시 불러와도, 다시 추출해도).', '- 끝내면 AI 리포트 줄을 `PENDING`(또는 `SKIPPED`)으로 넣는다.'],
  },
  {
    name: 'experienced_interview_utterance', title: '경력 받아 적은 말', pk: ['utterance_id'], prefix: 'EUT', source: '-',
    desc: '면접 방에서 받아 적은 말 한 토막. 면접 AI를 쓰는 면접에만 생긴다. 보관 기간을 두지 않고 남긴다(2026-12-05 사용자 "추후 필요하면 삭제").',
    cols: [
      KEY('utterance_id', '받아 적은 말 ID', 'EUT'),
      ['interview_session_id', V(20), 'N', '어느 방의 말인가 → `experienced_interview_session.interview_session_id`', '-'],
      ['transcript_source', V(10), 'N', '어느 받아 적기의 결과인가. `LIVE`(면접 중 실시간) · `POST`(면접 뒤 전체 음성을 다시 받아 적음) (결정, 2026-12-05 사용자 "권장대로 하자")', '-'],
      ['sequence_number', N(10), 'N', '방 · 출처 안의 순번(1부터)', '-'],
      ['speaker', V(20), 'N', '말한 사람 `INTERVIEWER`(면접위원) · `CANDIDATE`(지원자) · `UNKNOWN`(미확인)', '-'],
      ['speaker_method', V(20), 'Y', '말한 사람을 어떻게 알아냈나 `MANUAL` · `QUESTION_MATCH` · `RULE` · `LLM` · `CHANNEL`. 코드 그룹 `SPEAKER_METHOD`(codes.md 2.31, 2026-12-06)', '-'],
      ['raw_text', V(1000), 'N', '받아 적은 그대로의 글. 1000자를 넘으면 받아 적는 쪽이 다음 토막으로 나눈다', '-'],
      ['refined_text', V(1000), 'Y', '다듬은 글. 다듬기 전이면 NULL', '-'],
      ['start_offset_milliseconds', N(10), 'Y', '방을 시작한 때부터 말이 시작된 때까지(1/1000초)', '-'],
      ['end_offset_milliseconds', N(10), 'Y', '방을 시작한 때부터 말이 끝난 때까지(1/1000초)', '-'],
      ['question_id', V(20), 'Y', '어느 질문에 대한 말인가 → `experienced_question.question_id`. 모르면 NULL', '-'],
    ],
    checks: ["transcript_source IN ('LIVE', 'POST')", "speaker IN ('INTERVIEWER', 'CANDIDATE', 'UNKNOWN')", "speaker_method IS NULL OR speaker_method IN ('MANUAL', 'QUESTION_MATCH', 'RULE', 'LLM', 'CHANNEL')"],
    fks: [['interview_session_id', 'experienced_interview_session', 'interview_session_id'], ['question_id', 'experienced_question', 'question_id']],
    rawUniques: [{ suffix: 'order', expr: 'interview_session_id, transcript_source, sequence_number' }],
    indexes: [['question_id']],
    notes: ['- 유니크 인덱스 `order`: 방 · 출처 안에서 순번이 겹치지 않는다. 방으로 찾을 때도 쓰인다.', '- **두 받아 적기를 모두 남긴다**: 면접 중 화면은 `LIVE` 를 쓴다. 면접 뒤 다시 받아 적기가 끝나면 AI 리포트 · 기록 보기는 `POST` 를 쓰고, `POST` 가 없거나 실패했으면 `LIVE` 를 쓴다. 꼬리 질문 추천은 `LIVE` 토막을 가리킨다.', '- 다시 받아 적으려면 면접이 끝날 때까지 음성을 남겨 둔다(Agent 쪽). 다시 받아 적기가 끝나면 음성은 지운다 **(권장)**. 출처는 화면에 이름으로 나오지 않는 내부 값이라 코드 그룹 없이 `CHECK` 만 둔다.', '- 찾기용 인덱스 `question_id`: 질문마다 말 읽기 · 외래 키 칸.', '- 면접위원이 말한 사람을 고치면 `speaker` · `speaker_method`(`MANUAL`)를 바꾸고 수정아이디 · 수정일에 남는다.'],
  },
  {
    name: 'experienced_follow_up_recommendation', title: '경력 실시간 꼬리 질문 추천', pk: ['recommendation_id'], prefix: 'EFR', source: '-',
    desc: '면접 방에서 AI가 추천한 꼬리 질문 하나. 면접위원 모두가 같이 본다.',
    cols: [
      KEY('recommendation_id', '추천 ID', 'EFR'),
      ['interview_session_id', V(20), 'N', '어느 방의 추천인가 → `experienced_interview_session.interview_session_id`', '-'],
      ['utterance_id', V(20), 'Y', '보고 만든 말 → `experienced_interview_utterance.utterance_id`', '-'],
      ['question_id', V(20), 'Y', '이어 묻는 질문 → `experienced_question.question_id`. 모르면 NULL', '-'],
      ['origin_kind', V(20), 'N', '출처 `PREPARED`(예상 꼬리 질문을 추천) · `ANSWER`(답변에서 새로 만듦). 코드 그룹 `FOLLOW_UP_ORIGIN`(codes.md 2.30, 2026-12-06)', '-'],
      ['prepared_question_id', V(20), 'Y', '추천한 예상 꼬리 질문 → `experienced_question.question_id`. `PREPARED` 일 때만', '-'],
      ['recommendation_text', V(1000), 'N', '추천한 질문 글', '-'],
      ['rationale', V(500), 'Y', '추천한 까닭', '-'],
      ['agent_recommendation_key', V(50), 'Y', 'Agent가 실시간 이벤트에 붙인 추천 번호(예 `f-3-1-0`). 채택할 때 이 번호로 줄을 찾는다', '-'],
    ],
    checks: ["origin_kind IN ('PREPARED', 'ANSWER')", "(origin_kind = 'PREPARED' AND prepared_question_id IS NOT NULL) OR (origin_kind = 'ANSWER' AND prepared_question_id IS NULL)"],
    fks: [['interview_session_id', 'experienced_interview_session', 'interview_session_id'], ['utterance_id', 'experienced_interview_utterance', 'utterance_id'], ['question_id', 'experienced_question', 'question_id'], ['prepared_question_id', 'experienced_question', 'question_id']],
    rawUniques: [{ suffix: 'agent_key', expr: 'CASE WHEN agent_recommendation_key IS NOT NULL THEN interview_session_id END, agent_recommendation_key' }],
    indexes: [['interview_session_id'], ['utterance_id'], ['question_id'], ['prepared_question_id']],
    notes: ['- 함수 유니크 인덱스 `agent_key`: 한 방 안에서 Agent의 추천 번호가 겹치지 않는다.', '- 한 번에 추천하는 수는 그 면접 종류의 꼬리 질문 추천 수(`follow_up_setting.recommendation_count`).'],
  },
  {
    name: 'experienced_follow_up_adoption', title: '경력 꼬리 질문 채택', pk: ['recommendation_id', 'employee_number'], source: '-',
    desc: '면접위원 한 명이 추천 하나를 채택해 자기 질문 목록에 넣은 것. 면접위원마다 따로다(2026-11-27 사용자 결정).',
    cols: [
      ['recommendation_id', V(20), 'N', '어느 추천인가 → `experienced_follow_up_recommendation.recommendation_id`', '-'],
      ['employee_number', V(30), 'N', '채택한 면접위원의 사번', '-'],
      ['adoption_method', V(20), 'N', '채택 방법 `CLICK`(눌러서) · `SPOKEN`(말로 물어 저절로)', '-'],
    ],
    checks: ["adoption_method IN ('CLICK', 'SPOKEN')"],
    fks: [['recommendation_id', 'experienced_follow_up_recommendation', 'recommendation_id']],
    indexes: [['employee_number']],
    notes: ['- 물었는지는 물었음 표시에 둔다.'],
  },
  {
    name: 'experienced_question_asked_mark', title: '경력 물었음 표시', pk: ['asked_mark_id'], prefix: 'EAM', source: '-',
    desc: '면접위원 한 명이 질문 하나에 "물었음"을 표시한 것. 한 줄은 면접 질문 또는 꼬리 질문 추천 가운데 하나만 가리킨다.',
    cols: [
      KEY('asked_mark_id', '물었음 표시 ID', 'EAM'),
      ['employee_number', V(30), 'N', '표시한 면접위원의 사번', '-'],
      ['question_id', V(20), 'Y', '물은 준비된 질문 · 예상 꼬리 질문 → `experienced_question.question_id`', '-'],
      ['recommendation_id', V(20), 'Y', '물은 꼬리 질문(답변에서 만든 것) → `experienced_follow_up_recommendation.recommendation_id`', '-'],
      ['asked_at_sequence_number', N(10), 'Y', '표시한 때의 받아 적은 말 순번', '-'],
    ],
    checks: ['(question_id IS NOT NULL AND recommendation_id IS NULL) OR (question_id IS NULL AND recommendation_id IS NOT NULL)'],
    fks: [['question_id', 'experienced_question', 'question_id'], ['recommendation_id', 'experienced_follow_up_recommendation', 'recommendation_id']],
    rawUniques: [
      { suffix: 'question', expr: 'CASE WHEN question_id IS NOT NULL THEN employee_number END, question_id' },
      { suffix: 'recommendation', expr: 'CASE WHEN recommendation_id IS NOT NULL THEN employee_number END, recommendation_id' },
    ],
    indexes: [['question_id'], ['recommendation_id'], ['employee_number']],
    notes: ['- 함수 유니크 인덱스 둘: 면접위원마다 한 질문(추천)에 한 번.', '- **표시를 지우면 줄을 실제로 지운다**(지움 표시를 쓰지 않는 예외. 다시 표시하면 새 줄).'],
  },
  {
    name: 'experienced_interviewer_memo', title: '경력 면접위원 메모', pk: ['interview_id', 'employee_number'], source: '-',
    desc: '면접위원 한 명이 면접 한 건에 남긴 메모. 방을 열기 전에도 쓰고 면접 뒤에 본다. 본인만 본다.',
    cols: [
      ['interview_id', V(20), 'N', '어느 면접의 메모인가 → `experienced_interview_schedule.interview_id`', '-'],
      ['employee_number', V(30), 'N', '쓴 면접위원의 사번. 그 면접의 면접위원만', '-'],
      ['memo_text', 'CLOB', 'Y', '메모. 다 지우면 NULL', '-'],
    ],
    checks: [],
    fks: [['interview_id', 'experienced_interview_schedule', 'interview_id']],
    notes: ['- AI 리포트에는 넣지 않는다.'],
  },
  {
    name: 'experienced_interview_evaluation', title: '경력 면접 평가', pk: ['interview_id', 'employee_number', 'report_item_id'], source: '-',
    desc: '면접위원 한 명이 면접 한 건에 리포트 항목 하나마다 적은 평가 글(2026-12-03 사용자 결정). **적은 면접위원 본인만 본다. 관리자도 볼 수 없다**(2026-12-05 사용자 "일단").',
    cols: [
      ['interview_id', V(20), 'N', '어느 면접의 평가인가 → `experienced_interview_schedule.interview_id`', '-'],
      ['employee_number', V(30), 'N', '적은 면접위원의 사번', '-'],
      ['report_item_id', V(20), 'N', '어느 리포트 항목의 평가인가 → `report_item.report_item_id`. 리포트 항목은 지움 표시만 하므로 비지 않는다', '-'],
      ['report_item_name', V(100), 'N', '처음 적은 때의 리포트 항목 이름(항목을 지워도 이 이름으로 보인다)', '-'],
      ['report_item_sort_order', N(10), 'N', '처음 적은 때의 리포트 항목 순서', '-'],
      ['evaluation_text', V(1000), 'N', '평가 글(1,000자까지)', '-'],
    ],
    checks: [],
    fks: [['interview_id', 'experienced_interview_schedule', 'interview_id'], ['report_item_id', 'report_item', 'report_item_id']],
    indexes: [['report_item_id']],
    notes: ['- 화면은 그 면접의 항목 평가를 한꺼번에 보낸다. 글이 있는 항목은 줄을 넣거나 고치고(지움 표시였으면 되살린다), 글을 다 지운 항목은 지움 표시한다.', '- `../20261201/` 3.55a는 리포트 항목을 실제로 지워 NULL이 될 수 있어 번호 키를 두었다. 새 구상은 지움 표시만 하므로 (면접, 면접위원, 항목)을 기본 키로 쓴다.', '- AI 리포트에는 넣지 않는다.'],
  },
  {
    name: 'experienced_interview_report', title: '경력 AI 리포트', pk: ['interview_id'], source: '-',
    desc: '경력 면접 한 건의 AI 리포트. 면접 방이 끝나면 넣고 서버가 저절로 만든다. 다시 만들기 버튼이 없어 면접마다 한 줄이고, 다시 시도해도 같은 줄을 고친다.',
    cols: [
      ['interview_id', V(20), 'N', '기본 키. 어느 면접의 리포트인가 → `experienced_interview_schedule.interview_id`(1 : 0..1)', '-'],
      ['report_status', V(20), 'N', '상태 `PENDING`(대기) · `RUNNING`(하는 중) · `RETRY`(다시 시도 기다림) · `SUCCEEDED`(됨) · `FAILED`(실패) · `SKIPPED`(하지 않음)', '-'],
      ['content', 'CLOB', 'Y', '리포트 전체(JSON 하나. 한 줄 제목 · 전체 의견 · 리포트 항목마다 잘 드러남 · 미흡 · 확인 안 됨 · 인용). 만들기 전이면 NULL', '-'],
      ['referenced_question_count', N(5), 'Y', '참고한 질문 수', '-'],
      ['ai_model_name', V(100), 'Y', '만들 때 쓴 AI 모델 이름', '-'],
      ['attempt_count', N(3), 'N', '시도한 횟수. 처음 0', '-'],
      ['last_attempted_at', TS, 'Y', '마지막으로 시도를 시작한 때. 시작하기 전(`PENDING`)이면 NULL. 하는 중인 채로 오래 멈춘 작업을 찾는 데 쓴다(2절 11번)', '-'],
      ['next_attempt_at', TS, 'Y', '다음에 다시 시도할 때. `RETRY` 일 때만', '-'],
      ['failure_reason', V(1000), 'Y', '마지막 실패 까닭', '-'],
      ['skip_reason', V(30), 'Y', '만들지 않은 까닭 `NO_AGENT`(맞는 에이전트 없음) · `AGENT_OFF`(사용 여부 N) · `LIVE_OFF`(면접 AI 사용 여부 N). `SKIPPED` 일 때만', '-'],
      ['generated_at', TS, 'Y', '다 만든 때', '-'],
    ],
    checks: [`report_status IN (${q(JOB_STATUS)})`, 'attempt_count >= 0', "(report_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (report_status <> 'RETRY' AND next_attempt_at IS NULL)", "(report_status = 'SKIPPED' AND skip_reason IN ('NO_AGENT', 'AGENT_OFF', 'LIVE_OFF')) OR (report_status <> 'SKIPPED' AND skip_reason IS NULL)"],
    fks: [['interview_id', 'experienced_interview_schedule', 'interview_id']],
    indexes: [['report_status', 'next_attempt_at']],
    notes: ['- 찾기용 인덱스 (`report_status`, `next_attempt_at`): 다시 시도할 리포트 찾기.', '- 이 표가 원본이다(옛 `IV_REPORT` · `IV_AI_JOB` 대신). 가져가는 규칙은 2절 11번.'],
  },
  {
    name: 'experienced_mail_delivery', title: '경력 메일 발송', pk: ['interview_id', 'employee_number'], source: '-',
    desc: 'AI 리포트를 면접위원 한 명에게 보내는 메일 하나. 리포트가 만들어지면 그 면접의 면접위원마다 한 줄씩 넣는다. 리포트가 `SKIPPED` 이면 넣지 않는다.',
    cols: [
      ['interview_id', V(20), 'N', '어느 리포트의 메일인가 → `experienced_interview_report.interview_id`', '-'],
      ['employee_number', V(30), 'N', '받는 면접위원의 사번', '-'],
      ['delivery_status', V(20), 'N', '상태(AI 리포트와 같은 여섯 값)', '-'],
      ['recipient_email', V(200), 'Y', '보낸 주소. 보낼 때 사용자 표에서 읽어 남긴다', '-'],
      ['attempt_count', N(3), 'N', '시도한 횟수. 처음 0', '-'],
      ['last_attempted_at', TS, 'Y', '마지막으로 시도를 시작한 때. 시작하기 전(`PENDING`)이면 NULL. 하는 중인 채로 오래 멈춘 작업을 찾는 데 쓴다(2절 11번)', '-'],
      ['next_attempt_at', TS, 'Y', '다음에 다시 시도할 때. `RETRY` 일 때만', '-'],
      ['failure_reason', V(1000), 'Y', '마지막 실패 까닭(예: 받는 사람의 메일 주소를 찾을 수 없습니다)', '-'],
      ['sent_at', TS, 'Y', '보낸 때', '-'],
    ],
    checks: [`delivery_status IN (${q(JOB_STATUS)})`, 'attempt_count >= 0', "(delivery_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (delivery_status <> 'RETRY' AND next_attempt_at IS NULL)"],
    fks: [['interview_id', 'experienced_interview_report', 'interview_id']],
    indexes: [['delivery_status', 'next_attempt_at'], ['employee_number']],
    notes: ['- 메일 제목 · 본문은 저장하지 않는다. 리포트 내용에서 그때 만든다.', '- 화면의 메일 칸은 리포트를 만들기 전에도 면접위원마다 "대기"를 보인다(줄이 없을 때 읽으면서 만드는 값).'],
  },
]

const tail = () => [
  ['is_deleted', V(1), 'N', '삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다', '-'],
  ['created_by', V(30), 'N', '등록아이디. 넣은 사람의 사번(관리자 · 면접위원). 서버 작업(불러오기 · 자동 생성 · 면접 AI · 메일)이 넣었으면 `SYSTEM`', '-'],
  ['created_at', TS, 'N', '등록일. 넣은 때', '-'],
  ['updated_by', V(30), 'N', '수정아이디. 마지막으로 고친 사람의 사번(작업이면 `SYSTEM`). 처음 넣을 때는 등록아이디와 같다', '-'],
  ['updated_at', TS, 'N', '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다', '-'],
]
const DEFAULTS = { is_deleted: "'N'", extraction_status: "'WAITING'", extraction_round: '1', transcript_source: "'LIVE'" }
const allCols = (t) => [...t.cols, ...tail()]
const checksOf = (t) => [YN('is_deleted'), ...(t.prefix ? [keyCheck(t.pk[0], t.prefix)] : []), ...t.checks]
for (const t of TABLES) {
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
}

// ---- 문서 절 ----
const plain = (s) => s.replace(/\*\*\(임시\)\*\*/g, '').trim()
const md = []
TABLES.forEach((t, i) => {
  md.push(`### 3.${i + 1} \`${t.name}\` — ${t.title}`, '', `${t.desc}${t.source !== '-' ? ` 원본: ${t.source}.` : ''}`, '')
  md.push('| 칸 | 형식 | NULL | 기본값 | 뜻 | 원본 항목 |', '|---|---|---|---|---|---|')
  for (const [c, ty, nl, m, src] of allCols(t)) md.push(`| \`${c}\` | ${ty} | ${nl} | ${DEFAULTS[c] ? `\`${DEFAULTS[c]}\`` : ''} | ${m} | ${src} |`)
  md.push('', '- 제약:', `  - 기본 키 (${t.pk.map((c) => `\`${c}\``).join(', ')})`)
  for (const c of checksOf(t)) md.push(`  - \`CHECK (${c})\``)
  if (t.prefix) md.push(`- ID 매기기: \`${keyExpr(t.prefix, t.seq)}\`.`)
  md.push(`- 외래 키: ${(t.fks || []).length ? t.fks.map(([c, rt, rc]) => `\`${c}\` → \`${rt}.${rc}\``).join(', ') : '없음(기본사항과는 지원자ID 글자로 잇는다)'}.`)
  md.push(...(t.notes || []), '')
})

const DOC = path.join(__dirname, '../../docs/20261204/experienced-db.md')
const BEGIN = '<!-- 표별 칸: tools/db/build-experienced-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표별 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const sql = [
  '-- 새 구상(docs/20261204/experienced-db.md)의 경력 표 26개. Oracle 19c. 불러오기 기록을 먼저 만든다(기본사항 · 결과가 가리킨다).',
  '-- tools/db/build-experienced-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 시퀀스는 sequences.sql 이, 에이전트 표는 agent-db.sql 이 먼저 만든다(면접 일정이 agent 를 가리킨다).',
  '',
]
const SQL_ORDER = [...TABLES.filter((t) => t.name === 'experienced_applicant_import'), ...TABLES.filter((t) => t.name !== 'experienced_applicant_import')]
for (const t of SQL_ORDER) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name.replace('experienced_', 'exp_')}_primary_key PRIMARY KEY (${t.pk.join(', ')})`)
  checksOf(t).forEach((c, k) => lines.push(`  CONSTRAINT ${t.name.replace('experienced_', 'exp_')}_check_${k + 1} CHECK (${c})`))
  const title = plain(t.title)
  sql.push(`-- ${title}`, `CREATE TABLE ${t.name} (`, lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/\*/g, '').replace(/'/g, "''")}';`)
  if (t.prefix) sql.push(`-- ID: ${keyExpr(t.prefix, t.seq)}`)
  for (const [c, rt, rc] of t.fks || []) sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name.replace('experienced_', 'exp_')}_${c}_foreign_key FOREIGN KEY (${c}) REFERENCES ${rt}(${rc});`)
  for (const u of t.rawUniques || []) sql.push(`CREATE UNIQUE INDEX ${t.name.replace('experienced_', 'exp_')}_${u.suffix}_unique ON ${t.name} (${u.expr});`)
  for (const ix of t.indexes || []) sql.push(`CREATE INDEX ${t.name.replace('experienced_', 'exp_')}_${ix.join('_')}_index ON ${t.name} (${ix.join(', ')});`)
  sql.push('')
}
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/experienced-db.sql'), sql.join('\n'))
// Oracle 이름 길이(128바이트) 확인
for (const s of sql) { const m = s.match(/CONSTRAINT (\S+)|INDEX (\S+)/); const n = m && (m[1] || m[2]); if (n && n.length > 128) throw new Error(`이름이 깁니다: ${n}`) }
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))

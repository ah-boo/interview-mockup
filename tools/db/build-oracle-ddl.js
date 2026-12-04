// DB 설계 문서(docs/20261201/db-design.md)의 표별 설명에서 Oracle 19c 생성 스크립트(docs/20261201/db-schema-oracle.sql)를 만든다.
// 칸(이름 · 형식 · NULL · 뜻)은 문서의 표에서 읽고, 제약 · 인덱스 · 처음 값은 아래 CONSTRAINTS 에 적는다.
// 문서에 표를 더하거나 제약을 바꾸면 CONSTRAINTS 도 함께 고친 뒤 다시 돌린다: node tools/db/build-oracle-ddl.js
const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..', '..')
const DOC = path.join(ROOT, 'docs', '20261201', 'db-design.md')
const OUT = path.join(ROOT, 'docs', '20261201', 'db-schema-oracle.sql')

// 시퀀스를 한 번에 늘리는 수 = 개발팀 코드의 allocationSize
const SEQUENCE_STEP = 50
const NEW_GRAD_KINDS = ['APPLICANT', 'EDUCATION', 'COURSE', 'CERTIFICATE', 'AWARD', 'ACTIVITY', 'CAREER', 'ESSAY']
const list = (values) => values.map((v) => `'${v}'`).join(', ')
// 처음 값의 글: 작은따옴표를 겹치고, 줄바꿈은 CHR(10) 으로 잇는다
const quoteText = (s) => s.split('\n').map((line) => `'${line.replace(/'/g, "''")}'`).join(' || CHR(10) || ')
const yesNo = (column) => ({ name: `${column}_check`, check: `${column} IS NULL OR ${column} IN ('Y', 'N')` })
const uploadKey = { name: 'upload_id_foreign_key', columns: ['upload_id'], references: 'new_grad_applicant_upload(id)' }
// 신입 표는 모두 채용 시즌 아래에 있다(2026-12-03 사용자 결정. 문서 3.2a)
const recruitmentKey = { name: 'recruitment_id_foreign_key', columns: ['recruitment_id'], references: 'new_grad_recruitment(id)' }
// 사전 리포트 · 질문 묶음을 만든 까닭 · 다시 만들 까닭(문서 3.26의 4번)
const CAUSES = ['FIRST', 'APPLICANT_INFO_CHANGED', 'ATTACHMENT_CHANGED', 'MANUAL']
// AI 리포트 · 메일 같은 자동 작업의 상태(문서 3.49의 4번)
const JOB_STATES = ['PENDING', 'RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED', 'SKIPPED']
// 신입 일정의 면접 종류: 인성 · 직무 둘로 고정(2026-12-03 사용자 결정)
const kindCheck = { name: 'interview_kind_check', check: "interview_kind_code IN ('PERSONALITY', 'JOB')" }
const scheduleKey = { name: 'upload_id_foreign_key', columns: ['upload_id'], references: 'new_grad_schedule_upload(id)' }
// 지워지지 않은 줄끼리만 겹치지 않게 하는 함수 유니크 인덱스(지워진 줄은 같은 키로 여럿 남는다). 지금은 채용 시즌 이름에만 쓴다
// (2026-12-03에 "신규 채용"으로 신입 기본사항 · 일정 표 셋에 두었던 삭제 유무 · 삭제일은 채용 시즌으로 바꾸며 뺐다)
const liveUnique = (table, name, columns) =>
  `CREATE UNIQUE INDEX ${table}_${name} ON ${table} (${columns.map((c) => `CASE WHEN is_deleted = 'N' THEN ${c} END`).join(', ')});`
// id 가 없는 경력 원본 표의 기본 키(지원자 번호 + 순번)
const sequenceKey = ['applicant_number', 'sequence_number']
// id 가 없는 신입 원본 표의 기본 키(채용 시즌 + 접수번호 + 순번). 같은 접수번호가 다른 시즌에 있을 수 있다
const newGradSequenceKey = ['recruitment_id', 'applicant_number', 'sequence_number']

// 표마다: unique(유니크), check(검사), foreignKeys(우리 표끼리의 외래 키), indexes(찾기용), seed(처음 값)
const CONSTRAINTS = {
  permission: {
    unique: [{ name: 'permission_code_unique', columns: ['permission_code'] }],
    check: [{ name: 'is_enabled_check', check: "is_enabled IN ('Y', 'N')" }],
    seed: [
      "INSERT INTO permission (permission_code, permission_name, description, sort_order, is_enabled, created_at) VALUES ('ADMIN', '관리자', '에이전트 · 지원자 · 면접 일정 · 시스템 관리를 모두 쓴다', 1, 'Y', SYSTIMESTAMP);",
      "INSERT INTO permission (permission_code, permission_name, description, sort_order, is_enabled, created_at) VALUES ('INTERVIEWER', '면접위원', '맡은 면접의 사전 리포트 · 질문 · 면접 방 · 리포트를 본다', 2, 'Y', SYSTIMESTAMP);",
    ],
  },
  permission_assignment: {
    unique: [{ name: 'target_unique', columns: ['permission_id', 'employee_number', 'department_code', 'grant_source'] }],
    check: [
      { name: 'one_target_check', check: '(employee_number IS NOT NULL AND department_code IS NULL) OR (employee_number IS NULL AND department_code IS NOT NULL)' },
      { name: 'department_manual_check', check: "department_code IS NULL OR grant_source = 'MANUAL'" },
      { name: 'grant_source_check', check: `grant_source IN (${list(['MANUAL', 'NEW_GRAD_SCHEDULE', 'EXPERIENCED_SCHEDULE'])})` },
      { name: 'period_check', check: 'end_at IS NULL OR end_at > start_at' },
    ],
    foreignKeys: [{ name: 'permission_id_foreign_key', columns: ['permission_id'], references: 'permission(id)' }],
    indexes: [{ name: 'employee_number_index', columns: ['employee_number'] }, { name: 'department_code_index', columns: ['department_code'] }],
  },
  // 채용 시즌(2026-12-03 사용자 결정, 문서 3.2a). 마감은 자동(closed_by NULL) 또는 관리자. 지우면 이 줄에만 삭제 표시
  new_grad_recruitment: {
    check: [
      { name: 'recruitment_year_check', check: 'recruitment_year BETWEEN 2000 AND 2100' },
      { name: 'recruitment_half_check', check: "recruitment_half IN ('H1', 'H2')" },
      { name: 'status_check', check: "status IN ('OPEN', 'CLOSED')" },
      { name: 'closed_check', check: "(status = 'OPEN' AND closed_at IS NULL AND closed_by IS NULL) OR (status = 'CLOSED' AND closed_at IS NOT NULL)" },
      { name: 'is_deleted_check', check: "is_deleted IN ('Y', 'N')" },
      { name: 'deleted_check', check: "(is_deleted = 'N' AND deleted_date IS NULL AND deleted_by IS NULL) OR (is_deleted = 'Y' AND REGEXP_LIKE(deleted_date, '^[0-9]{8}$') AND deleted_by IS NOT NULL)" },
      // "확인 필요 모두 다시 만들기" 예약 칸 셋은 함께 채우거나 함께 비운다(문서 3.2a의 13번, 2026-12-03)
      { name: 'regeneration_schedule_check', check: '(regeneration_scheduled_at IS NULL AND regeneration_requested_at IS NULL AND regeneration_requested_by IS NULL) OR (regeneration_scheduled_at IS NOT NULL AND regeneration_requested_at IS NOT NULL AND regeneration_requested_by IS NOT NULL)' },
    ],
    // 자동 마감 작업과 목록의 30일 숨김이 쓴다
    indexes: [{ name: 'status_closed_at_index', columns: ['status', 'closed_at'] }],
    extra: [liveUnique('new_grad_recruitment', 'recruitment_name_unique', ['recruitment_name'])],
  },
  new_grad_applicant_upload: {
    // 올린 범위의 유형(applicant_type_scope)은 2026-12-03에 뺐다: 범위를 고르지 않고 파일의 유형 값으로 바꿀 줄을 정한다
    check: [{ name: 'information_kind_check', check: `information_kind IN (${list(NEW_GRAD_KINDS)})` }],
    foreignKeys: [recruitmentKey],
    indexes: [{ name: 'recruitment_information_kind_index', columns: ['recruitment_id', 'information_kind', 'created_at'] }],
  },
  new_grad_applicant: {
    primaryKey: ['recruitment_id', 'applicant_number'],
    check: [{ name: 'applicant_type_check', check: `applicant_type IN (${list(['OPEN', 'INTERN', 'SCHOLARSHIP'])})` }],
    foreignKeys: [recruitmentKey, uploadKey],
  },
  new_grad_applicant_education: {
    primaryKey: newGradSequenceKey,
    check: [yesNo('is_apply_education')],
    foreignKeys: [recruitmentKey, uploadKey],
  },
  new_grad_applicant_course: { primaryKey: newGradSequenceKey, foreignKeys: [recruitmentKey, uploadKey] },
  new_grad_applicant_certificate: { primaryKey: newGradSequenceKey, foreignKeys: [recruitmentKey, uploadKey] },
  new_grad_applicant_award: { primaryKey: newGradSequenceKey, foreignKeys: [recruitmentKey, uploadKey] },
  new_grad_applicant_activity: { primaryKey: newGradSequenceKey, foreignKeys: [recruitmentKey, uploadKey] },
  new_grad_applicant_career: {
    primaryKey: newGradSequenceKey,
    check: [yesNo('is_intern')],
    foreignKeys: [recruitmentKey, uploadKey],
  },
  new_grad_applicant_essay: { primaryKey: ['recruitment_id', 'applicant_number'], foreignKeys: [recruitmentKey, uploadKey] },

  // ---- 에이전트 설정 · 페르소나 (문서 3.14 ~ 3.23) ----
  applicant_type: {
    unique: [{ name: 'applicant_type_code_unique', columns: ['applicant_type_code'] }],
    check: [{ name: 'track_check', check: `track IN (${list(['NEW_GRAD', 'EXPERIENCED'])})` }],
    seed: [
      ['NEW_GRAD', 'OPEN', '공채', 1], ['NEW_GRAD', 'INTERN', '인턴', 2], ['NEW_GRAD', 'SCHOLARSHIP', '장학생', 3],
      ['EXPERIENCED', 'PHD', '신입박사', 4], ['EXPERIENCED', 'CAREER', '기업경력', 5], ['EXPERIENCED', 'CAREER_PHD', '기업경력+박사', 6], ['EXPERIENCED', 'CAREER_MASTER', '기업경력+석사', 7],
    ].map(([track, code, name, order]) => `INSERT INTO applicant_type (track, applicant_type_code, applicant_type_name, sort_order, created_at) VALUES ('${track}', '${code}', '${name}', ${order}, SYSTIMESTAMP);`),
  },
  interview_kind: {
    unique: [
      { name: 'code_unique', columns: ['applicant_type_id', 'interview_kind_code'] },
      { name: 'name_unique', columns: ['applicant_type_id', 'interview_kind_name'] },
    ],
    check: [yesNo('is_ai_enabled'), yesNo('is_enabled'), yesNo('has_been_enabled')],
    foreignKeys: [{ name: 'applicant_type_id_foreign_key', columns: ['applicant_type_id'], references: 'applicant_type(id)' }],
    // 유형마다 인성 · 직무. 면접 AI 사용 여부는 신입 N · 경력 Y(2026-11-26 사용자 결정)
    seed: [['PERSONALITY', '인성 면접', 1], ['JOB', '직무 면접', 2]].map(([code, name, order]) =>
      `INSERT INTO interview_kind (applicant_type_id, interview_kind_code, interview_kind_name, sort_order, is_ai_enabled, is_enabled, has_been_enabled, created_at) SELECT id, '${code}', '${name}', ${order}, CASE track WHEN 'EXPERIENCED' THEN 'Y' ELSE 'N' END, 'Y', 'Y', SYSTIMESTAMP FROM applicant_type;`),
  },
  question_generation_setting: {
    primaryKey: ['interview_kind_id'],
    check: [
      { name: 'max_question_count_check', check: 'max_question_count BETWEEN 1 AND 10' },
      { name: 'expected_follow_up_count_check', check: 'expected_follow_up_count BETWEEN 0 AND 4' },
    ],
    foreignKeys: [
      { name: 'interview_kind_id_foreign_key', columns: ['interview_kind_id'], references: 'interview_kind(id)' },
    ],
    seed: ['INSERT INTO question_generation_setting (interview_kind_id, max_question_count, expected_follow_up_count, created_at) SELECT id, 5, 2, SYSTIMESTAMP FROM interview_kind;'],
  },
  question_type: {
    unique: [{ name: 'name_unique', columns: ['question_generation_setting_id', 'question_type_name'] }],
    check: [
      yesNo('is_enabled'),
      { name: 'target_kind_check', check: `target_kind IN (${list(['RULE', 'ALL'])})` },
      { name: 'unsure_action_check', check: `unsure_action IN (${list(['SKIP', 'ASK'])})` },
      { name: 'target_rule_check', check: "(target_kind = 'RULE' AND target_rule IS NOT NULL) OR (target_kind = 'ALL' AND target_rule IS NULL AND tested_target_rule IS NULL)" },
    ],
    foreignKeys: [{ name: 'question_generation_setting_id_foreign_key', columns: ['question_generation_setting_id'], references: 'question_generation_setting(interview_kind_id)' }],
  },
  follow_up_setting: {
    primaryKey: ['interview_kind_id'],
    check: [{ name: 'recommendation_count_check', check: 'recommendation_count BETWEEN 1 AND 3' }, yesNo('use_persona_tone')],
    foreignKeys: [{ name: 'interview_kind_id_foreign_key', columns: ['interview_kind_id'], references: 'interview_kind(id)' }],
    seed: [
      "INSERT INTO follow_up_setting (interview_kind_id, generation_guide, recommendation_count, use_persona_tone, banned_question, created_at) SELECT k.id, '답변에서 구체적이지 않은 부분을 찾아 사실과 본인의 역할을 확인하는 질문을 만든다.', 2, 'Y', CASE t.track WHEN 'EXPERIENCED' THEN '전 직장의 영업 비밀에 해당하는 내용은 묻지 않는다.' END, SYSTIMESTAMP FROM interview_kind k JOIN applicant_type t ON t.id = k.applicant_type_id;",
    ],
  },
  report_setting: {
    primaryKey: ['interview_kind_id'],
    check: [
      yesNo('include_good'), yesNo('include_weak'), yesNo('include_unknown'), yesNo('include_quote'),
      { name: 'include_one_check', check: "include_good = 'Y' OR include_weak = 'Y' OR include_unknown = 'Y' OR include_quote = 'Y'" },
    ],
    foreignKeys: [{ name: 'interview_kind_id_foreign_key', columns: ['interview_kind_id'], references: 'interview_kind(id)' }],
    seed: [
      "INSERT INTO report_setting (interview_kind_id, include_good, include_weak, include_unknown, include_quote, writing_guide, created_at) SELECT id, 'Y', 'Y', 'N', 'Y', '점수나 등급은 매기지 않는다. 리포트 항목마다 잘 드러난 부분과 미흡했던 부분을 서술하고 근거가 된 답변을 인용한다. 합격 여부 판단은 쓰지 않는다.', SYSTIMESTAMP FROM interview_kind;",
    ],
  },
  report_item: {
    unique: [{ name: 'item_name_unique', columns: ['report_setting_id', 'item_name'] }],
    foreignKeys: [{ name: 'report_setting_id_foreign_key', columns: ['report_setting_id'], references: 'report_setting(interview_kind_id)' }],
    // 면접 종류 · 구분마다 두세 항목(목업 mocks/data.js 의 reportDefault)
    seed: [
      ['JOB', 'NEW_GRAD', [['직무 역량', '직무 지식과 경험을 구체적 사례로 설명하는가'], ['문제 해결', '문제의 원인을 파악하고 해결한 과정이 논리적인가'], ['협업과 소통', '함께 일하는 상황에서 본인의 역할과 행동이 드러나는가']]],
      // 경력 직무 면접은 글로벌인재포털의 평가 항목(2026-12-03 사용자 결정)
      ['JOB', 'EXPERIENCED', [['Job Description', '공고의 직무 내용과 지원자의 경력 · 경험이 맞는가'], ['보유역량 FIT', '업무 경험/성과, 전문지식']]],
      ['PERSONALITY', 'NEW_GRAD', [['협업과 소통', '갈등 상황에서 본인의 역할과 행동이 드러나는가'], ['태도와 책임감', '맡은 일을 끝까지 해내고 결과에 책임지는 모습이 보이는가'], ['가치관', '중요하게 여기는 원칙이 실제 선택과 행동으로 이어졌는가']]],
      ['PERSONALITY', 'EXPERIENCED', [['협업과 소통', '이해관계가 다른 상대와 일할 때 본인의 역할과 행동이 드러나는가'], ['이직 동기', '회사를 옮긴 기준이 일관되고 이번 지원과 이어지는가'], ['조직 적응', '새 조직의 방식에 맞추고 필요한 변화를 제안한 경험이 있는가']]],
    ].flatMap(([kind, track, items]) => items.map(([name, description], i) =>
      `INSERT INTO report_item (report_setting_id, sort_order, item_name, description, created_at) SELECT r.interview_kind_id, ${i + 1}, '${name}', '${description}', SYSTIMESTAMP FROM report_setting r JOIN interview_kind k ON k.id = r.interview_kind_id JOIN applicant_type t ON t.id = k.applicant_type_id WHERE k.interview_kind_code = '${kind}'${track ? ` AND t.track = '${track}'` : ''};`)),
  },
  persona: {
    unique: [{ name: 'persona_name_unique', columns: ['persona_name'] }],
    check: [
      { name: 'question_length_check', check: `question_length IN (${list(['SHORT', 'MEDIUM', 'LONG'])})` },
      { name: 'badge_tone_check', check: `badge_tone IN (${list(['brand', 'ok', 'neutral'])})` },
      yesNo('is_enabled'),
    ],
    // 목업 mocks/data.js 의 견본 다섯(2026-12-02). 꼬리 질문 가이드의 줄바꿈은 CHR(10)
    seed: [
      [
            "전통형",
            "brand",
            "이력서 순서대로 학력, 경력, 자격을 차례로 확인합니다.",
            "질문 유형이 정한 질문을 표준 문장 그대로 묻고, 답변에서 기간 · 수치 · 역할 중 빠진 사실만 짧게 다시 묻는다.",
            "MEDIUM",
            "답변이 모호하면 기간, 수치, 역할 중 빠진 것을 하나만 묻는다.\n성과가 과해 보이면 이력서 내용과 다르면 그 차이만 짧게 확인한다.\n답변이 충분하면 다음 이력 항목으로 넘어간다.",
            "모든 지원자에게 같은 표현으로 묻는다."
      ],
      [
            "행동 탐색형",
            "ok",
            "\"~했던 경험을 말해 주세요\"로 실제 사례를 끝까지 파고듭니다.",
            "질문 주제를 실제로 있었던 사례로 바꿔 묻고, 상황 · 과제 · 행동 · 결과 중 빠진 단계를 다시 묻는다.",
            "LONG",
            "답변이 모호하면 \"우리\"나 \"열심히\"가 나오면 본인이 한 행동을 다시 묻는다.\n성과가 과해 보이면 성과 숫자가 크면 본인 기여분이 얼마인지 나눠서 묻는다.\n답변이 충분하면 결과에서 배운 점이나 다음에 바꿀 점을 묻는다.",
            "가정이 아니라 실제로 있었던 일만 묻는다."
      ],
      [
            "상황 가정형",
            "neutral",
            "질문 주제를 입사 후 겪을 만한 상황으로 바꿔 어떻게 할지 묻습니다.",
            "질문 주제를 입사 후 생길 법한 가정 상황으로 바꿔 묻고, 조건을 바꿔도 판단 기준이 유지되는지 확인한다.",
            "MEDIUM",
            "답변이 모호하면 같은 상황에서 가장 먼저 할 행동을 묻는다.\n성과가 과해 보이면 시간, 자원, 사람 중 하나를 줄여 다시 묻는다.\n답변이 충분하면 다른 사람이 반대하면 어떻게 할지 묻는다.",
            "정답이 정해진 상황은 만들지 않는다."
      ],
      [
            "기술 심층형",
            "brand",
            "질문 주제는 그대로 두고, 답변의 근거와 판단 기준을 한 단계씩 더 파고듭니다.",
            "답변의 근거를 구체적인 사례, 수치, 판단 기준으로 한 단계씩 더 파고들고, 다른 선택지와 비교한 이유를 묻는다.",
            "MEDIUM",
            "답변이 모호하면 무엇을 근거로 그렇게 판단했는지 구체적인 사례를 묻는다.\n성과가 과해 보이면 수치가 나오면 어떻게 측정했는지 묻는다.\n답변이 충분하면 다른 선택지와 비교해 그 선택을 한 이유를 묻는다.",
            "질문 유형의 주제를 벗어나 기술 지식 시험으로 바꾸지 않는다."
      ],
      [
            "컬처핏형",
            "ok",
            "일하는 방식과 가치관이 조직과 맞는지 대화하듯 확인합니다.",
            "질문 주제에서 지원자가 중요하게 본 가치와 동기를 묻고, 그 가치가 일하는 방식으로 어떻게 이어지는지 다시 묻는다.",
            "MEDIUM",
            "답변이 모호하면 왜 그 선택을 했는지 이유를 묻는다.\n성과가 과해 보이면 성과보다 과정에서 중요했던 점을 묻는다.\n답변이 충분하면 우리 조직에서 같은 상황이면 어떨지 묻는다.",
            "종교, 가족 관계, 사생활은 묻지 않는다. 특정 성향을 정답으로 보지 않는다."
      ]
    ].map(([name, tone, description, style, length, guide, guard]) =>
      `INSERT INTO persona (persona_name, description, interview_style, question_length, follow_up_guide, guard_rule, badge_tone, is_enabled, created_at) VALUES (${quoteText(name)}, ${quoteText(description)}, ${quoteText(style)}, '${length}', ${quoteText(guide)}, ${quoteText(guard)}, '${tone}', 'Y', SYSTIMESTAMP);`),
  },

  // ---- 지원자와 면접 · 사전 리포트 · 질문 · 판단 결과 (문서 3.24 ~ 3.30) ----
  applicant: {
    // 신입은 (채용 시즌, 구분, 접수번호), 경력은 (NULL, 구분, 지원자ID). Oracle은 일부만 NULL인 유니크 키도 나머지가 같으면 겹침으로 본다
    // 채용 시즌을 앞에 둬서 "시즌의 지원자 목록"과 채용 시즌 외래 키를 이 제약이 맡는다(2026-12-04 외래 키 인덱스 점검)
    unique: [{ name: 'recruitment_track_applicant_number_unique', columns: ['new_grad_recruitment_id', 'track', 'applicant_number'] }],
    check: [
      { name: 'track_check', check: `track IN (${list(['NEW_GRAD', 'EXPERIENCED'])})` },
      { name: 'new_grad_recruitment_check', check: "(track = 'NEW_GRAD' AND new_grad_recruitment_id IS NOT NULL) OR (track = 'EXPERIENCED' AND new_grad_recruitment_id IS NULL)" },
    ],
    foreignKeys: [
      { name: 'applicant_type_id_foreign_key', columns: ['applicant_type_id'], references: 'applicant_type(id)' },
      { name: 'new_grad_recruitment_id_foreign_key', columns: ['new_grad_recruitment_id'], references: 'new_grad_recruitment(id)' },
    ],
  },
  interview: {
    unique: [{ name: 'applicant_kind_unique', columns: ['applicant_id', 'interview_kind_id'] }],
    foreignKeys: [
      { name: 'applicant_id_foreign_key', columns: ['applicant_id'], references: 'applicant(id)' },
      { name: 'interview_kind_id_foreign_key', columns: ['interview_kind_id'], references: 'interview_kind(id)' },
    ],
    indexes: [{ name: 'interview_at_index', columns: ['interview_at'] }, { name: 'interview_kind_id_index', columns: ['interview_kind_id'] }],
  },
  pre_interview_report: {
    check: [
      { name: 'generation_status_check', check: `generation_status IN (${list(['RUNNING', 'SUCCEEDED', 'FAILED'])})` },
      { name: 'creation_cause_check', check: `creation_cause IN (${list(CAUSES)})` },
      { name: 'needs_regeneration_cause_check', check: `needs_regeneration_cause IS NULL OR needs_regeneration_cause IN (${list(CAUSES)})` },
      yesNo('is_current'), yesNo('needs_regeneration'),
      { name: 'needs_regeneration_reason_check', check: "needs_regeneration = 'N' OR needs_regeneration_cause IS NOT NULL" },
    ],
    foreignKeys: [{ name: 'applicant_id_foreign_key', columns: ['applicant_id'], references: 'applicant(id)' }],
    indexes: [{ name: 'applicant_id_index', columns: ['applicant_id'] }],
    // 지금 쓰는 사전 리포트는 지원자마다 하나
    extra: ["CREATE UNIQUE INDEX pre_interview_report_current_unique ON pre_interview_report (CASE WHEN is_current = 'Y' THEN applicant_id END);"],
  },
  interview_question_set: {
    check: [
      { name: 'creator_kind_check', check: `creator_kind IN (${list(['DEFAULT', 'INTERVIEWER'])})` },
      { name: 'creator_employee_check', check: "(creator_kind = 'DEFAULT' AND interviewer_employee_number IS NULL) OR (creator_kind = 'INTERVIEWER' AND interviewer_employee_number IS NOT NULL)" },
      { name: 'target_question_count_check', check: 'target_question_count BETWEEN 1 AND 10' },
      { name: 'generation_result_check', check: `generation_result IN (${list(['RUNNING', 'OK', 'SHORT', 'FALLBACK', 'FAILED'])})` },
      { name: 'creation_cause_check', check: `creation_cause IN (${list(CAUSES)})` },
      { name: 'needs_regeneration_cause_check', check: `needs_regeneration_cause IS NULL OR needs_regeneration_cause IN (${list(CAUSES)})` },
      yesNo('is_current'), yesNo('needs_regeneration'),
      { name: 'needs_regeneration_default_check', check: "needs_regeneration = 'N' OR (creator_kind = 'DEFAULT' AND needs_regeneration_cause IS NOT NULL)" },
      // 고른 질문만 다시 만들기(2026-12-03): 범위와 바탕 묶음
      { name: 'regeneration_scope_check', check: `regeneration_scope IN (${list(['ALL', 'SELECTED'])})` },
      { name: 'base_question_set_check', check: "(regeneration_scope = 'ALL' AND base_question_set_id IS NULL) OR (regeneration_scope = 'SELECTED' AND base_question_set_id IS NOT NULL)" },
    ],
    foreignKeys: [
      { name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' },
      { name: 'persona_id_foreign_key', columns: ['persona_id'], references: 'persona(id)' },
      { name: 'pre_interview_report_id_foreign_key', columns: ['pre_interview_report_id'], references: 'pre_interview_report(id)' },
      { name: 'base_question_set_id_foreign_key', columns: ['base_question_set_id'], references: 'interview_question_set(id)' },
    ],
    indexes: [{ name: 'interview_id_index', columns: ['interview_id'] }, { name: 'persona_id_index', columns: ['persona_id'] }, { name: 'pre_interview_report_id_index', columns: ['pre_interview_report_id'] }, { name: 'base_question_set_id_index', columns: ['base_question_set_id'] }],
    // 지금 쓰는 묶음은 면접 × 만든 쪽(기본 / 그 면접위원)마다 하나
    extra: ["CREATE UNIQUE INDEX interview_question_set_current_unique ON interview_question_set (CASE WHEN is_current = 'Y' THEN interview_id END, CASE WHEN is_current = 'Y' THEN NVL(interviewer_employee_number, '-') END);"],
  },
  interview_question: {
    check: [yesNo('is_fallback')],
    foreignKeys: [
      { name: 'interview_question_set_id_foreign_key', columns: ['interview_question_set_id'], references: 'interview_question_set(id)' },
      { name: 'parent_question_id_foreign_key', columns: ['parent_question_id'], references: 'interview_question(id)' },
      { name: 'question_type_id_foreign_key', columns: ['question_type_id'], references: 'question_type(id)' },
      { name: 'copied_from_question_id_foreign_key', columns: ['copied_from_question_id'], references: 'interview_question(id)' },
    ],
    indexes: [{ name: 'interview_question_set_id_index', columns: ['interview_question_set_id'] }, { name: 'parent_question_id_index', columns: ['parent_question_id'] }, { name: 'question_type_id_index', columns: ['question_type_id'] }, { name: 'copied_from_question_id_index', columns: ['copied_from_question_id'] }],
  },
  question_type_judgment: {
    primaryKey: ['interview_question_set_id', 'priority_order'],
    check: [
      { name: 'target_kind_check', check: `target_kind IN (${list(['RULE', 'ALL'])})` },
      { name: 'judgment_result_check', check: `judgment_result IN (${list(['HIT', 'MISS', 'UNKNOWN', 'VALUE_MISMATCH'])})` },
      yesNo('is_question_made'),
      { name: 'all_target_check', check: "target_kind = 'RULE' OR (judgment_result = 'HIT' AND target_rule IS NULL)" },
      { name: 'question_made_check', check: "judgment_result IN ('HIT', 'UNKNOWN') OR is_question_made = 'N'" },
    ],
    foreignKeys: [
      { name: 'interview_question_set_id_foreign_key', columns: ['interview_question_set_id'], references: 'interview_question_set(id)' },
      { name: 'question_type_id_foreign_key', columns: ['question_type_id'], references: 'question_type(id)' },
    ],
    indexes: [{ name: 'question_type_id_index', columns: ['question_type_id'] }],
  },

  // ---- 신입 면접 일정 (문서 3.31 ~ 3.35) ----
  new_grad_schedule_upload: {
    check: [
      { name: 'change_kind_check', check: `change_kind IN (${list(['APPLICANT_SCHEDULE_FILE', 'INTERVIEWER_SCHEDULE_FILE', 'GROUP_EDIT'])})` },
      kindCheck,
      // 올린 범위의 유형(applicant_type_scope)은 2026-12-03에 뺐다: 범위를 고르지 않고 파일에 든 지원자의 유형으로 바꿀 줄을 정한다
      { name: 'file_or_group_check', check: "(change_kind = 'GROUP_EDIT' AND group_code IS NOT NULL AND file_name IS NULL) OR (change_kind <> 'GROUP_EDIT' AND file_name IS NOT NULL AND group_code IS NULL)" },
    ],
    foreignKeys: [recruitmentKey],
    indexes: [{ name: 'recruitment_change_kind_index', columns: ['recruitment_id', 'change_kind', 'created_at'] }],
  },
  // 면접 종류마다 일정이 따로다(2026-12-03 사용자 결정): 표 넷에 interview_kind_code, 조는 (면접 종류, 조 코드)로 가린다
  // 표 넷은 채용 시즌 아래에 있다(2026-12-03): 기본 키 앞에 recruitment_id. 다른 시즌은 같은 조 코드를 다시 쓴다
  // (같은 날 "신규 채용"으로 지운 줄을 남기려고 둔 id 와 함수 유니크 인덱스는 채용 시즌으로 바꾸며 받은 키로 되돌렸다)
  new_grad_interviewer_group: {
    primaryKey: ['recruitment_id', 'interview_kind_code', 'group_code'],
    check: [kindCheck],
    foreignKeys: [recruitmentKey, scheduleKey],
  },
  new_grad_applicant_schedule: {
    primaryKey: ['recruitment_id', 'interview_kind_code', 'applicant_number'],
    unique: [{ name: 'group_order_unique', columns: ['recruitment_id', 'interview_kind_code', 'group_code', 'interview_order'] }],
    check: [kindCheck, { name: 'time_slot_check', check: "time_slot IS NULL OR time_slot IN ('AM', 'PM')" }],
    foreignKeys: [recruitmentKey, scheduleKey],
  },
  new_grad_interviewer_schedule: {
    primaryKey: ['recruitment_id', 'interview_kind_code', 'group_code', 'employee_number'],
    check: [kindCheck],
    foreignKeys: [recruitmentKey, scheduleKey],
    indexes: [{ name: 'employee_number_index', columns: ['employee_number'] }],
  },
  interview_interviewer: {
    primaryKey: ['interview_id', 'employee_number'],
    check: [{ name: 'assignment_source_check', check: `assignment_source IN (${list(['NEW_GRAD_SCHEDULE', 'EXPERIENCED_SCHEDULE'])})` }],
    foreignKeys: [{ name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' }],
    indexes: [{ name: 'employee_number_index', columns: ['employee_number'] }],
  },

  // ---- 경력 지원자 정보 · 첨부파일 · 일정 (문서 3.36 ~ 3.47) ----
  experienced_applicant: { primaryKey: ['applicant_number'] },
  experienced_applicant_education: { primaryKey: sequenceKey, check: [yesNo('is_final_education'), yesNo('is_integrated_phd')] },
  experienced_applicant_work_career: { primaryKey: sequenceKey, check: [yesNo('is_employed'), yesNo('is_main_career')] },
  experienced_applicant_research_career: { primaryKey: sequenceKey },
  experienced_applicant_language_certificate: { primaryKey: sequenceKey },
  experienced_applicant_activity: { primaryKey: sequenceKey },
  experienced_applicant_attachment: {
    unique: [{ name: 'sequence_unique', columns: sequenceKey }],
    check: [
      { name: 'file_kind_check', check: `file_kind IN (${list(['WORD', 'PPT', 'PDF', 'IMAGE', 'OTHER'])})` },
      { name: 'extraction_status_check', check: `extraction_status IN (${list(['RUNNING', 'OK', 'LOW', 'FAILED'])})` },
      { name: 'extraction_method_check', check: "extraction_method IS NULL OR extraction_method IN ('TEXT', 'OCR')" },
      { name: 'extraction_round_check', check: 'extraction_round >= 1' },
    ],
  },
  pre_interview_report_attachment: {
    // 유니크를 걸지 않는다: 파일이 없어져 attachment_id 가 NULL이 된 줄이 한 사전 리포트에 둘 이상일 수 있다(Oracle은 일부만 NULL인 유니크 키를 겹침으로 본다)
    indexes: [{ name: 'pre_interview_report_id_index', columns: ['pre_interview_report_id'] }, { name: 'attachment_id_index', columns: ['attachment_id'] }],
    check: [
      { name: 'usage_status_check', check: `usage_status IN (${list(['USED', 'FAILED', 'LOW'])})` },
      { name: 'used_round_check', check: "(usage_status = 'USED' AND used_extraction_round IS NOT NULL) OR (usage_status <> 'USED' AND used_extraction_round IS NULL)" },
    ],
    foreignKeys: [
      { name: 'pre_interview_report_id_foreign_key', columns: ['pre_interview_report_id'], references: 'pre_interview_report(id)' },
      { name: 'attachment_id_foreign_key', columns: ['attachment_id'], references: 'experienced_applicant_attachment(id)' },
    ],
  },
  experienced_applicant_import: {
    check: [{ name: 'import_status_check', check: `import_status IN (${list(['RUNNING', 'SUCCEEDED', 'FAILED'])})` }],
    indexes: [{ name: 'created_at_index', columns: ['created_at'] }],
  },
  experienced_interview_schedule: {
    unique: [{ name: 'schedule_number_unique', columns: ['schedule_number'] }, { name: 'interview_id_unique', columns: ['interview_id'] }],
    check: [
      { name: 'match_status_check', check: `match_status IN (${list(['MATCHED', 'DUPLICATE', 'UNKNOWN_KIND', 'NO_APPLICANT'])})` },
      { name: 'matched_interview_check', check: "(match_status = 'MATCHED' AND interview_id IS NOT NULL) OR (match_status <> 'MATCHED' AND interview_id IS NULL)" },
      { name: 'period_check', check: 'end_at IS NULL OR end_at > start_at' },
    ],
    foreignKeys: [{ name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' }],
    indexes: [{ name: 'applicant_number_index', columns: ['applicant_number'] }, { name: 'start_at_index', columns: ['start_at'] }],
  },
  experienced_interview_schedule_interviewer: {
    primaryKey: ['schedule_id', 'employee_number'],
    foreignKeys: [{ name: 'schedule_id_foreign_key', columns: ['schedule_id'], references: 'experienced_interview_schedule(id)' }],
    indexes: [{ name: 'employee_number_index', columns: ['employee_number'] }],
  },

  // ---- 면접 진행 · 면접 뒤 (문서 3.49 ~ 3.58) ----
  interview_session: {
    unique: [{ name: 'interview_id_unique', columns: ['interview_id'] }],
    check: [
      { name: 'session_status_check', check: `session_status IN (${list(['CREATED', 'LIVE', 'ENDED'])})` },
      { name: 'started_check', check: "started_at IS NOT NULL OR session_status = 'CREATED'" },
      { name: 'ended_check', check: "ended_at IS NOT NULL OR session_status <> 'ENDED'" },
    ],
    foreignKeys: [{ name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' }],
  },
  interview_utterance: {
    unique: [{ name: 'sequence_unique', columns: ['interview_session_id', 'sequence_number'] }],
    check: [
      { name: 'speaker_check', check: `speaker IN (${list(['INTERVIEWER', 'CANDIDATE', 'UNKNOWN'])})` },
      { name: 'speaker_method_check', check: `speaker_method IS NULL OR speaker_method IN (${list(['MANUAL', 'QUESTION_MATCH', 'RULE', 'LLM', 'CHANNEL'])})` },
    ],
    foreignKeys: [
      { name: 'interview_session_id_foreign_key', columns: ['interview_session_id'], references: 'interview_session(id)' },
      { name: 'interview_question_id_foreign_key', columns: ['interview_question_id'], references: 'interview_question(id)' },
    ],
    indexes: [{ name: 'interview_question_id_index', columns: ['interview_question_id'] }],
  },
  follow_up_recommendation: {
    check: [
      { name: 'origin_kind_check', check: "origin_kind IN ('PREPARED', 'ANSWER')" },
      { name: 'prepared_question_check', check: "(origin_kind = 'PREPARED' AND prepared_question_id IS NOT NULL) OR (origin_kind = 'ANSWER' AND prepared_question_id IS NULL)" },
    ],
    foreignKeys: [
      { name: 'interview_session_id_foreign_key', columns: ['interview_session_id'], references: 'interview_session(id)' },
      { name: 'interview_utterance_id_foreign_key', columns: ['interview_utterance_id'], references: 'interview_utterance(id)' },
      { name: 'interview_question_id_foreign_key', columns: ['interview_question_id'], references: 'interview_question(id)' },
      { name: 'prepared_question_id_foreign_key', columns: ['prepared_question_id'], references: 'interview_question(id)' },
    ],
    indexes: [{ name: 'interview_session_id_index', columns: ['interview_session_id'] }, { name: 'interview_utterance_id_index', columns: ['interview_utterance_id'] }, { name: 'interview_question_id_index', columns: ['interview_question_id'] }, { name: 'prepared_question_id_index', columns: ['prepared_question_id'] }],
    // 한 방 안에서 Agent의 추천 번호는 겹치지 않는다. 번호가 NULL인 줄은 막지 않는다(부분 NULL 복합 유니크는 Oracle이 견주므로 함수 인덱스로. 문서 3.52, 2026-12-03)
    extra: ["CREATE UNIQUE INDEX follow_up_recommendation_agent_key_unique ON follow_up_recommendation (CASE WHEN agent_recommendation_key IS NOT NULL THEN interview_session_id END, agent_recommendation_key);"],
  },
  follow_up_adoption: {
    primaryKey: ['follow_up_recommendation_id', 'employee_number'],
    check: [{ name: 'adoption_method_check', check: "adoption_method IN ('CLICK', 'SPOKEN')" }],
    foreignKeys: [{ name: 'follow_up_recommendation_id_foreign_key', columns: ['follow_up_recommendation_id'], references: 'follow_up_recommendation(id)' }],
    indexes: [{ name: 'employee_number_index', columns: ['employee_number'] }],
  },
  question_asked_mark: {
    check: [{ name: 'one_target_check', check: '(interview_question_id IS NOT NULL AND follow_up_recommendation_id IS NULL) OR (interview_question_id IS NULL AND follow_up_recommendation_id IS NOT NULL)' }],
    foreignKeys: [
      { name: 'interview_question_id_foreign_key', columns: ['interview_question_id'], references: 'interview_question(id)' },
      { name: 'follow_up_recommendation_id_foreign_key', columns: ['follow_up_recommendation_id'], references: 'follow_up_recommendation(id)' },
    ],
    indexes: [
      { name: 'interview_question_id_index', columns: ['interview_question_id'] },
      { name: 'follow_up_recommendation_id_index', columns: ['follow_up_recommendation_id'] },
      { name: 'employee_number_index', columns: ['employee_number'] },
    ],
    // 면접위원마다 한 질문에 한 번. 일부 칸이 NULL인 보통 유니크는 NULL끼리도 겹친다고 막으므로 함수 인덱스로 건다
    extra: [
      'CREATE UNIQUE INDEX question_asked_mark_question_unique ON question_asked_mark (CASE WHEN interview_question_id IS NOT NULL THEN employee_number END, interview_question_id);',
      'CREATE UNIQUE INDEX question_asked_mark_recommendation_unique ON question_asked_mark (CASE WHEN follow_up_recommendation_id IS NOT NULL THEN employee_number END, follow_up_recommendation_id);',
    ],
  },
  interviewer_memo: {
    primaryKey: ['interview_id', 'employee_number'],
    foreignKeys: [{ name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' }],
  },
  // 경력 면접 평가(문서 3.55a, 2026-12-03 사용자 결정)
  interview_evaluation: {
    foreignKeys: [
      { name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' },
      { name: 'report_item_id_foreign_key', columns: ['report_item_id'], references: 'report_item(id)' },
    ],
    indexes: [
      { name: 'interview_employee_index', columns: ['interview_id', 'employee_number'] },
      { name: 'report_item_id_index', columns: ['report_item_id'] },
    ],
    // 면접 × 면접위원 × 리포트 항목마다 한 줄. 항목이 지워져 NULL인 줄은 막지 않는다
    extra: ["CREATE UNIQUE INDEX interview_evaluation_item_unique ON interview_evaluation (CASE WHEN report_item_id IS NOT NULL THEN interview_id END, CASE WHEN report_item_id IS NOT NULL THEN employee_number END, report_item_id);"],
  },
  interview_report: {
    primaryKey: ['interview_id'],
    check: [
      { name: 'report_status_check', check: `report_status IN (${list(JOB_STATES)})` },
      { name: 'attempt_count_check', check: 'attempt_count >= 0' },
      { name: 'retry_check', check: "report_status <> 'RETRY' OR next_attempt_at IS NOT NULL" },
      // 만들지 않은 까닭은 SKIPPED 일 때만(문서 3.56, 2026-12-03)
      { name: 'skip_reason_check', check: "(report_status = 'SKIPPED' AND skip_reason IN ('NO_AGENT', 'AGENT_OFF', 'LIVE_OFF')) OR (report_status <> 'SKIPPED' AND skip_reason IS NULL)" },
    ],
    foreignKeys: [{ name: 'interview_id_foreign_key', columns: ['interview_id'], references: 'interview(id)' }],
    indexes: [{ name: 'report_status_index', columns: ['report_status', 'next_attempt_at'] }],
  },
  mail_delivery: {
    primaryKey: ['interview_report_id', 'employee_number'],
    check: [
      { name: 'delivery_status_check', check: `delivery_status IN (${list(JOB_STATES)})` },
      { name: 'attempt_count_check', check: 'attempt_count >= 0' },
      { name: 'retry_check', check: "delivery_status <> 'RETRY' OR next_attempt_at IS NOT NULL" },
    ],
    foreignKeys: [{ name: 'interview_report_id_foreign_key', columns: ['interview_report_id'], references: 'interview_report(interview_id)' }],
    indexes: [{ name: 'delivery_status_index', columns: ['delivery_status', 'next_attempt_at'] }, { name: 'employee_number_index', columns: ['employee_number'] }],
  },

  // ---- 공통 코드 (문서 3.59 ~ 3.60). 코드는 번호가 아니라 그룹 코드로 그룹에 잇는다 ----
  common_code_group: {
    primaryKey: ['group_code'],
    unique: [{ name: 'group_name_unique', columns: ['group_name'] }],
  },
  common_code: {
    primaryKey: ['group_code', 'code'],
    unique: [{ name: 'code_name_unique', columns: ['group_code', 'code_name'] }],
    check: [
      { name: 'badge_tone_check', check: `badge_tone IS NULL OR badge_tone IN (${list(['brand', 'ok', 'warn', 'bad', 'live', 'idle', 'neutral'])})` },
      { name: 'is_enabled_check', check: "is_enabled IN ('Y', 'N')" },
    ],
    foreignKeys: [{ name: 'group_code_foreign_key', columns: ['group_code'], references: 'common_code_group(group_code)' }],
  },
}

// 처음 값을 넣는 순서(가리키는 표가 먼저). 여기 없는 표는 문서 순서대로 그 뒤에 넣는다
const SEED_ORDER = ['permission', 'applicant_type', 'persona', 'interview_kind', 'question_generation_setting', 'follow_up_setting', 'report_setting', 'report_item']

// ---- 문서 읽기 ----
const doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const plain = (s) => s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim()
const quote = (s) => `'${s.replace(/'/g, "''")}'`

const tables = []
const sections = doc.split(/\n(?=### )/)
for (const sec of sections) {
  // 절 번호 뒤의 영문 한 자는 번호를 밀지 않고 끼워 넣은 절(예 3.2a 채용 시즌)
  const head = sec.match(/^### 3\.\d+[a-z]? `([a-z_]+)` — (.+)$/m)
  if (!head) continue
  const columns = []
  for (const line of sec.split('\n')) {
    const m = line.match(/^\| `([a-z_0-9]+)` \| ((?:NUMBER|VARCHAR2|TIMESTAMP|CLOB)[^|]*?) \| ([YN]) \| ([^|]*) \|/)
    if (m) columns.push({ name: m[1], type: m[2].trim(), nullable: m[3] === 'Y', meaning: plain(m[4]) })
  }
  tables.push({ name: head[1], title: plain(head[2]), columns })
}

// ---- 검사 ----
const problems = []
for (const t of tables) {
  if (!t.columns.length) problems.push(`${t.name}: 칸을 못 읽음`)
  const hasId = t.columns.some((c) => c.name === 'id')
  const pk = (CONSTRAINTS[t.name] || {}).primaryKey
  if (hasId && pk) problems.push(`${t.name}: id 칸이 있는데 primaryKey 도 적었음`)
  if (!hasId && !pk) problems.push(`${t.name}: id 칸도 primaryKey 도 없음`)
  ;(pk || []).forEach((col) => t.columns.some((c) => c.name === col && !c.nullable) || problems.push(`${t.name}: 기본 키 칸 ${col} 이 문서에 없거나 NULL 허용`))
  if (!CONSTRAINTS[t.name]) problems.push(`${t.name}: 도구의 CONSTRAINTS 에 없음`)
  const names = new Set(t.columns.map((c) => c.name))
  const c = CONSTRAINTS[t.name] || {}
  ;[...(c.unique || []), ...(c.foreignKeys || []), ...(c.indexes || [])].forEach((k) =>
    k.columns.forEach((col) => names.has(col) || problems.push(`${t.name}: 제약 ${k.name} 의 칸 ${col} 이 문서에 없음`)),
  )
}
Object.keys(CONSTRAINTS).forEach((n) => tables.some((t) => t.name === n) || problems.push(`CONSTRAINTS 의 ${n} 가 문서에 없음`))
const tooLong = []
const checkName = (n) => n.length > 128 && tooLong.push(n)
if (problems.length) {
  console.error('멈춤:\n- ' + problems.join('\n- '))
  process.exit(1)
}

// ---- 쓰기 ----
const out = []
out.push('-- DSInterview DB 생성 스크립트 (Oracle 19c)')
out.push('-- 이 파일은 손으로 고치지 않는다. docs/20261201/db-design.md 를 고친 뒤 node tools/db/build-oracle-ddl.js 로 다시 만든다.')
out.push(`-- 표 ${tables.length}개. 번호 칸(id)이 있는 표는 표마다 시퀀스(표_sequence)로 번호를 매긴다. 사내 유저 · 부서 표로는 외래 키를 걸지 않는다.`)
out.push('')
const foreignKeys = []
for (const t of tables) {
  const c = CONSTRAINTS[t.name]
  checkName(t.name)
  out.push(`-- ${t.name}: ${t.title}`)
  const hasId = t.columns.some((col) => col.name === 'id')
  const sequence = `${t.name}_sequence`
  if (hasId) {
    checkName(sequence)
    // 개발팀 코드(JPA)의 allocationSize 와 같은 수만큼 한 번에 늘린다(문서 머리의 번호 규칙)
    out.push(`CREATE SEQUENCE ${sequence} START WITH 1 INCREMENT BY ${SEQUENCE_STEP};`)
  }
  out.push(`CREATE TABLE ${t.name} (`)
  const lines = t.columns.map((col) => {
    const type = col.name === 'id' ? `${col.type} DEFAULT ${sequence}.NEXTVAL` : col.type
    checkName(col.name)
    const notNull = !col.nullable ? ' NOT NULL' : ''
    return `  ${col.name.padEnd(28)} ${type}${notNull}`
  })
  const named = (n) => { const full = `${t.name}_${n}`; checkName(full); return full }
  lines.push(`  CONSTRAINT ${named('primary_key')} PRIMARY KEY (${hasId ? 'id' : c.primaryKey.join(', ')})`)
  ;(c.unique || []).forEach((u) => lines.push(`  CONSTRAINT ${named(u.name)} UNIQUE (${u.columns.join(', ')})`))
  ;(c.check || []).forEach((k) => lines.push(`  CONSTRAINT ${named(k.name)} CHECK (${k.check})`))
  // 외래 키는 모든 표를 만든 뒤 ALTER TABLE 로 건다(문서에서 가리키는 표가 뒤에 나와도 되게)
  ;(c.foreignKeys || []).forEach((f) => foreignKeys.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${named(f.name)} FOREIGN KEY (${f.columns.join(', ')}) REFERENCES ${f.references};`))
  out.push(lines.join(',\n'))
  out.push(');')
  ;(c.indexes || []).forEach((i) => out.push(`CREATE INDEX ${named(i.name)} ON ${t.name} (${i.columns.join(', ')});`))
  ;(c.extra || []).forEach((x) => out.push(x)) // 함수 인덱스처럼 칸 목록으로 적을 수 없는 것
  out.push(`COMMENT ON TABLE ${t.name} IS ${quote(t.title)};`)
  t.columns.forEach((col) => out.push(`COMMENT ON COLUMN ${t.name}.${col.name} IS ${quote(col.meaning)};`))
  out.push('')
}
if (foreignKeys.length) {
  out.push('-- 외래 키(우리 표끼리)')
  out.push(...foreignKeys)
  out.push('')
}
const seedTables = [...SEED_ORDER.filter((n) => tables.some((t) => t.name === n)), ...tables.map((t) => t.name).filter((n) => !SEED_ORDER.includes(n))]
const seeds = seedTables.flatMap((n) => CONSTRAINTS[n].seed || [])
if (seeds.length) {
  out.push('-- 처음 값')
  out.push(...seeds)
  out.push('COMMIT;')
  out.push('')
}
if (tooLong.length) {
  console.error('128자를 넘는 이름: ' + tooLong.join(', '))
  process.exit(1)
}
fs.writeFileSync(OUT, out.join('\n'))
console.log(`만듦: ${path.relative(ROOT, OUT)} (표 ${tables.length}개, 칸 ${tables.reduce((n, t) => n + t.columns.length, 0)}개)`)

-- 새 구상(docs/20261204/new-grad-generation-db.md)의 신입 사전 리포트 · 질문 묶음 표 2개. Oracle 19c.
-- tools/db/build-newgrad-generation-20261204.js 가 만든다. 손으로 고치지 않는다.
-- 채용 시즌(new_grad_recruitment)은 new-grad-db.sql 이 먼저 만든다.

-- 사전 리포트
CREATE TABLE new_grad_pre_interview_report (
  id                       NUMBER(19) NOT NULL,
  recruitment_id           VARCHAR2(20 CHAR) NOT NULL,
  applicant_number         VARCHAR2(20 CHAR) NOT NULL,
  generation_status        VARCHAR2(20 CHAR) NOT NULL,
  attempt_count            NUMBER(2) DEFAULT 1 NOT NULL,
  last_attempted_at        TIMESTAMP NOT NULL,
  next_attempt_at          TIMESTAMP,
  content                  CLOB,
  failure_reason           VARCHAR2(1000 CHAR),
  ai_model_name            VARCHAR2(100 CHAR),
  creation_cause           VARCHAR2(30 CHAR) NOT NULL,
  is_current               VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  needs_regeneration       VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  needs_regeneration_cause VARCHAR2(30 CHAR),
  generated_at             TIMESTAMP,
  is_deleted               VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  created_by               VARCHAR2(30 CHAR) NOT NULL,
  created_at               TIMESTAMP NOT NULL,
  updated_by               VARCHAR2(30 CHAR) NOT NULL,
  updated_at               TIMESTAMP NOT NULL,
  CONSTRAINT new_grad_pre_interview_report_primary_key PRIMARY KEY (id),
  CONSTRAINT new_grad_pre_interview_report_check_1 CHECK (is_deleted IN ('Y', 'N')),
  CONSTRAINT new_grad_pre_interview_report_check_2 CHECK (generation_status IN ('RUNNING', 'RETRY', 'SUCCEEDED', 'FAILED')),
  CONSTRAINT new_grad_pre_interview_report_check_3 CHECK ((generation_status = 'RETRY' AND next_attempt_at IS NOT NULL) OR (generation_status <> 'RETRY' AND next_attempt_at IS NULL)),
  CONSTRAINT new_grad_pre_interview_report_check_4 CHECK (is_current = 'N' OR generation_status = 'SUCCEEDED'),
  CONSTRAINT new_grad_pre_interview_report_check_5 CHECK (attempt_count >= 1),
  CONSTRAINT new_grad_pre_interview_report_check_6 CHECK (creation_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL')),
  CONSTRAINT new_grad_pre_interview_report_check_7 CHECK (needs_regeneration_cause IS NULL OR needs_regeneration_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL')),
  CONSTRAINT new_grad_pre_interview_report_check_8 CHECK (is_current IN ('Y', 'N')),
  CONSTRAINT new_grad_pre_interview_report_check_9 CHECK (needs_regeneration IN ('Y', 'N')),
  CONSTRAINT new_grad_pre_interview_report_check_10 CHECK (needs_regeneration = 'N' OR needs_regeneration_cause IS NOT NULL)
);
COMMENT ON TABLE new_grad_pre_interview_report IS '사전 리포트';
COMMENT ON COLUMN new_grad_pre_interview_report.id IS '기본 키. new_grad_pre_interview_report_sequence 로 매긴다';
COMMENT ON COLUMN new_grad_pre_interview_report.recruitment_id IS '채용 시즌 → new_grad_recruitment.recruitment_id(new-grad-db.md 3.1)';
COMMENT ON COLUMN new_grad_pre_interview_report.applicant_number IS '접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번)';
COMMENT ON COLUMN new_grad_pre_interview_report.generation_status IS '상태. RUNNING(만드는 중) · RETRY(다시 시도 기다림) · SUCCEEDED(만들어짐) · FAILED(실패)';
COMMENT ON COLUMN new_grad_pre_interview_report.attempt_count IS '이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다(2.1). 최대는 서버 설정(임시 3번)';
COMMENT ON COLUMN new_grad_pre_interview_report.last_attempted_at IS '마지막으로 시도를 시작한 때. 처음에는 등록일과 같다. 만드는 중이 오래 끝나지 않는 줄을 찾는 데 쓴다';
COMMENT ON COLUMN new_grad_pre_interview_report.next_attempt_at IS '다음에 다시 시도할 때. 다시 시도 기다림(RETRY)일 때만 채운다';
COMMENT ON COLUMN new_grad_pre_interview_report.content IS '사전 리포트 전체(JSON 하나). 모양은 ../20261201/ 3.27과 같다. 다 만들기 전 · 실패는 NULL';
COMMENT ON COLUMN new_grad_pre_interview_report.failure_reason IS '실패 까닭. 다시 시도 기다림 · 실패면 마지막 오류. 질문 묶음은 개수 부족의 까닭도 적는다';
COMMENT ON COLUMN new_grad_pre_interview_report.ai_model_name IS '만들 때 쓴 AI 모델 이름. 시작하기 전에 실패했으면 NULL';
COMMENT ON COLUMN new_grad_pre_interview_report.creation_cause IS '만든 까닭. FIRST(처음) · APPLICANT_INFO_CHANGED(지원자 정보가 바뀜) · MANUAL(사람이 다시 만들기를 누름)';
COMMENT ON COLUMN new_grad_pre_interview_report.is_current IS '지금 쓰는 줄인가. 다 만든 줄만 Y 가 될 수 있다(2.2의 1번)';
COMMENT ON COLUMN new_grad_pre_interview_report.needs_regeneration IS '다시 만들 것인가(2.3의 2번)';
COMMENT ON COLUMN new_grad_pre_interview_report.needs_regeneration_cause IS '다시 만들 까닭. 만든 까닭과 같은 값';
COMMENT ON COLUMN new_grad_pre_interview_report.generated_at IS '다 만든 때. 결과가 나오면 채운다';
COMMENT ON COLUMN new_grad_pre_interview_report.is_deleted IS '삭제 유무. N = 쓰는 줄, Y = 지운 줄. 넣을 때 N(기본값)';
COMMENT ON COLUMN new_grad_pre_interview_report.created_by IS '등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 SYSTEM';
COMMENT ON COLUMN new_grad_pre_interview_report.created_at IS '등록일. 만들기 시작한 때';
COMMENT ON COLUMN new_grad_pre_interview_report.updated_by IS '수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 SYSTEM';
COMMENT ON COLUMN new_grad_pre_interview_report.updated_at IS '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다';
CREATE SEQUENCE new_grad_pre_interview_report_sequence START WITH 1 INCREMENT BY 1;
ALTER TABLE new_grad_pre_interview_report ADD CONSTRAINT new_grad_pre_interview_report_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);
CREATE UNIQUE INDEX new_grad_pre_interview_report_current_unique ON new_grad_pre_interview_report (CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN recruitment_id END, CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN applicant_number END);
CREATE INDEX new_grad_pre_interview_report_recruitment_id_applicant_number_index ON new_grad_pre_interview_report (recruitment_id, applicant_number);
CREATE INDEX new_grad_pre_interview_report_generation_status_next_attempt_at_index ON new_grad_pre_interview_report (generation_status, next_attempt_at);

-- 질문 묶음
CREATE TABLE new_grad_question_set (
  id                          NUMBER(19) NOT NULL,
  recruitment_id              VARCHAR2(20 CHAR) NOT NULL,
  interview_kind_code         VARCHAR2(30 CHAR) NOT NULL,
  applicant_number            VARCHAR2(20 CHAR) NOT NULL,
  creator_kind                VARCHAR2(20 CHAR) NOT NULL,
  interviewer_employee_number VARCHAR2(30 CHAR),
  persona_id                  NUMBER(19),
  pre_interview_report_id     NUMBER(19),
  regeneration_scope          VARCHAR2(20 CHAR) NOT NULL,
  base_question_set_id        NUMBER(19),
  target_question_count       NUMBER(2) NOT NULL,
  generation_result           VARCHAR2(20 CHAR) NOT NULL,
  attempt_count               NUMBER(2) DEFAULT 1 NOT NULL,
  last_attempted_at           TIMESTAMP NOT NULL,
  next_attempt_at             TIMESTAMP,
  failure_reason              VARCHAR2(1000 CHAR),
  ai_model_name               VARCHAR2(100 CHAR),
  creation_cause              VARCHAR2(30 CHAR) NOT NULL,
  is_current                  VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  needs_regeneration          VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  needs_regeneration_cause    VARCHAR2(30 CHAR),
  generated_at                TIMESTAMP,
  is_deleted                  VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  created_by                  VARCHAR2(30 CHAR) NOT NULL,
  created_at                  TIMESTAMP NOT NULL,
  updated_by                  VARCHAR2(30 CHAR) NOT NULL,
  updated_at                  TIMESTAMP NOT NULL,
  CONSTRAINT new_grad_question_set_primary_key PRIMARY KEY (id),
  CONSTRAINT new_grad_question_set_check_1 CHECK (is_deleted IN ('Y', 'N')),
  CONSTRAINT new_grad_question_set_check_2 CHECK (interview_kind_code IN ('PERSONALITY', 'JOB')),
  CONSTRAINT new_grad_question_set_check_3 CHECK (creator_kind IN ('DEFAULT', 'INTERVIEWER')),
  CONSTRAINT new_grad_question_set_check_4 CHECK ((creator_kind = 'DEFAULT' AND interviewer_employee_number IS NULL) OR (creator_kind = 'INTERVIEWER' AND interviewer_employee_number IS NOT NULL)),
  CONSTRAINT new_grad_question_set_check_5 CHECK (regeneration_scope IN ('ALL', 'SELECTED')),
  CONSTRAINT new_grad_question_set_check_6 CHECK ((regeneration_scope = 'ALL' AND base_question_set_id IS NULL) OR (regeneration_scope = 'SELECTED' AND base_question_set_id IS NOT NULL)),
  CONSTRAINT new_grad_question_set_check_7 CHECK (target_question_count BETWEEN 1 AND 10),
  CONSTRAINT new_grad_question_set_check_8 CHECK (generation_result IN ('RUNNING', 'RETRY', 'OK', 'SHORT', 'FALLBACK', 'FAILED')),
  CONSTRAINT new_grad_question_set_check_9 CHECK ((generation_result = 'RETRY' AND next_attempt_at IS NOT NULL) OR (generation_result <> 'RETRY' AND next_attempt_at IS NULL)),
  CONSTRAINT new_grad_question_set_check_10 CHECK (is_current = 'N' OR generation_result IN ('OK', 'SHORT', 'FALLBACK')),
  CONSTRAINT new_grad_question_set_check_11 CHECK (attempt_count >= 1),
  CONSTRAINT new_grad_question_set_check_12 CHECK (creation_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL')),
  CONSTRAINT new_grad_question_set_check_13 CHECK (needs_regeneration_cause IS NULL OR needs_regeneration_cause IN ('FIRST', 'APPLICANT_INFO_CHANGED', 'MANUAL')),
  CONSTRAINT new_grad_question_set_check_14 CHECK (is_current IN ('Y', 'N')),
  CONSTRAINT new_grad_question_set_check_15 CHECK (needs_regeneration IN ('Y', 'N')),
  CONSTRAINT new_grad_question_set_check_16 CHECK (needs_regeneration = 'N' OR (creator_kind = 'DEFAULT' AND needs_regeneration_cause IS NOT NULL))
);
COMMENT ON TABLE new_grad_question_set IS '질문 묶음';
COMMENT ON COLUMN new_grad_question_set.id IS '기본 키. new_grad_question_set_sequence 로 매긴다';
COMMENT ON COLUMN new_grad_question_set.recruitment_id IS '채용 시즌 → new_grad_recruitment.recruitment_id(new-grad-db.md 3.1)';
COMMENT ON COLUMN new_grad_question_set.interview_kind_code IS '면접 종류 코드 PERSONALITY(인성 면접) · JOB(직무 면접). 코드 그룹 NEW_GRAD_INTERVIEW_KIND(codes.md 2.5)';
COMMENT ON COLUMN new_grad_question_set.applicant_number IS '접수번호. 신입 지원자 표와 (시즌, 접수번호) 글자로 잇는다(외래 키 없음, 2.3의 1번)';
COMMENT ON COLUMN new_grad_question_set.creator_kind IS '만든 쪽. DEFAULT(기본) · INTERVIEWER(면접위원)';
COMMENT ON COLUMN new_grad_question_set.interviewer_employee_number IS '면접위원 묶음을 만든 면접위원의 사번(사내 유저 표, 외래 키 없음). 기본 묶음은 NULL';
COMMENT ON COLUMN new_grad_question_set.persona_id IS '만들 때 쓴 페르소나 → persona.id. NULL = 페르소나 없이. 외래 키는 페르소나 표를 다시 정할 때 건다';
COMMENT ON COLUMN new_grad_question_set.pre_interview_report_id IS '만들 때 쓴 사전 리포트 → new_grad_pre_interview_report.id. 리포트가 실패했으면 NULL';
COMMENT ON COLUMN new_grad_question_set.regeneration_scope IS '만든 범위. ALL(전체. 처음 · 저녁 자동 생성도) · SELECTED(고른 질문만, ../20261201/ 3.26의 6번)';
COMMENT ON COLUMN new_grad_question_set.base_question_set_id IS '고른 질문만 다시 만들 때 바탕 묶음 → new_grad_question_set.id. ALL 이면 NULL';
COMMENT ON COLUMN new_grad_question_set.target_question_count IS '목표 질문 수(1~10). 만들기 시작할 때 질문 준비의 최대 질문 수를 옮겨 적는다';
COMMENT ON COLUMN new_grad_question_set.generation_result IS '상태 · 결과. RUNNING(만드는 중) · RETRY(다시 시도 기다림) · OK(정상) · SHORT(개수 부족) · FALLBACK(대체 질문이 들어감) · FAILED(실패)';
COMMENT ON COLUMN new_grad_question_set.attempt_count IS '이 한 번 만들기에 시도한 횟수. 시작할 때 1, 다시 시도할 때마다 1씩 는다(2.1). 최대는 서버 설정(임시 3번)';
COMMENT ON COLUMN new_grad_question_set.last_attempted_at IS '마지막으로 시도를 시작한 때. 처음에는 등록일과 같다. 만드는 중이 오래 끝나지 않는 줄을 찾는 데 쓴다';
COMMENT ON COLUMN new_grad_question_set.next_attempt_at IS '다음에 다시 시도할 때. 다시 시도 기다림(RETRY)일 때만 채운다';
COMMENT ON COLUMN new_grad_question_set.failure_reason IS '실패 까닭. 다시 시도 기다림 · 실패면 마지막 오류. 질문 묶음은 개수 부족의 까닭도 적는다';
COMMENT ON COLUMN new_grad_question_set.ai_model_name IS '만들 때 쓴 AI 모델 이름. 시작하기 전에 실패했으면 NULL';
COMMENT ON COLUMN new_grad_question_set.creation_cause IS '만든 까닭. FIRST(처음) · APPLICANT_INFO_CHANGED(지원자 정보가 바뀜) · MANUAL(사람이 다시 만들기를 누름)';
COMMENT ON COLUMN new_grad_question_set.is_current IS '지금 쓰는 줄인가. 다 만든 줄만 Y 가 될 수 있다(2.2의 1번)';
COMMENT ON COLUMN new_grad_question_set.needs_regeneration IS '다시 만들 것인가(2.3의 2번)';
COMMENT ON COLUMN new_grad_question_set.needs_regeneration_cause IS '다시 만들 까닭. 만든 까닭과 같은 값';
COMMENT ON COLUMN new_grad_question_set.generated_at IS '다 만든 때. 결과가 나오면 채운다';
COMMENT ON COLUMN new_grad_question_set.is_deleted IS '삭제 유무. N = 쓰는 줄, Y = 지운 줄. 넣을 때 N(기본값)';
COMMENT ON COLUMN new_grad_question_set.created_by IS '등록아이디. 만들기를 누른 사람의 사번. 저녁 자동 생성은 SYSTEM';
COMMENT ON COLUMN new_grad_question_set.created_at IS '등록일. 만들기 시작한 때';
COMMENT ON COLUMN new_grad_question_set.updated_by IS '수정아이디. 마지막으로 고친 사람의 사번. 처음 넣을 때는 등록아이디와 같다. 다시 시도 · 상태 바꾸기 등 시스템이 고치면 SYSTEM';
COMMENT ON COLUMN new_grad_question_set.updated_at IS '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다';
CREATE SEQUENCE new_grad_question_set_sequence START WITH 1 INCREMENT BY 1;
ALTER TABLE new_grad_question_set ADD CONSTRAINT new_grad_question_set_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);
ALTER TABLE new_grad_question_set ADD CONSTRAINT new_grad_question_set_pre_interview_report_id_foreign_key FOREIGN KEY (pre_interview_report_id) REFERENCES new_grad_pre_interview_report(id);
ALTER TABLE new_grad_question_set ADD CONSTRAINT new_grad_question_set_base_question_set_id_foreign_key FOREIGN KEY (base_question_set_id) REFERENCES new_grad_question_set(id);
CREATE UNIQUE INDEX new_grad_question_set_current_unique ON new_grad_question_set (CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN recruitment_id END, CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN interview_kind_code END, CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN applicant_number END, CASE WHEN is_current = 'Y' AND is_deleted = 'N' THEN NVL(interviewer_employee_number, '-') END);
CREATE INDEX new_grad_question_set_recruitment_id_interview_kind_code_applicant_number_index ON new_grad_question_set (recruitment_id, interview_kind_code, applicant_number);
CREATE INDEX new_grad_question_set_generation_result_next_attempt_at_index ON new_grad_question_set (generation_result, next_attempt_at);
CREATE INDEX new_grad_question_set_pre_interview_report_id_index ON new_grad_question_set (pre_interview_report_id);
CREATE INDEX new_grad_question_set_base_question_set_id_index ON new_grad_question_set (base_question_set_id);
CREATE INDEX new_grad_question_set_persona_id_index ON new_grad_question_set (persona_id);

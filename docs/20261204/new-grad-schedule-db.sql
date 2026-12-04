-- 새 구상(docs/20261204/new-grad-schedule-db.md)의 신입 면접 일정 표 4개. Oracle 19c.
-- tools/db/build-newgrad-schedule-20261204.js 가 만든다. 손으로 고치지 않는다.
-- 채용 시즌(new_grad_recruitment)은 new-grad-db.sql 이 먼저 만든다.

-- 일정 올린 기록
CREATE TABLE new_grad_schedule_upload (
  schedule_upload_id  NUMBER(19) NOT NULL,
  recruitment_id      VARCHAR2(20 CHAR) NOT NULL,
  interview_kind_code VARCHAR2(30 CHAR) NOT NULL,
  change_kind         VARCHAR2(30 CHAR) NOT NULL,
  file_name           VARCHAR2(300 CHAR),
  group_code          VARCHAR2(30 CHAR),
  row_count           NUMBER(10) NOT NULL,
  kept_group_count    NUMBER(10) NOT NULL,
  is_deleted          VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  created_by          VARCHAR2(30 CHAR) NOT NULL,
  created_at          TIMESTAMP NOT NULL,
  updated_by          VARCHAR2(30 CHAR) NOT NULL,
  updated_at          TIMESTAMP NOT NULL,
  CONSTRAINT new_grad_schedule_upload_primary_key PRIMARY KEY (schedule_upload_id),
  CONSTRAINT new_grad_schedule_upload_check_1 CHECK (is_deleted IN ('Y', 'N')),
  CONSTRAINT new_grad_schedule_upload_check_2 CHECK (change_kind IN ('APPLICANT_SCHEDULE_FILE', 'INTERVIEWER_SCHEDULE_FILE', 'GROUP_EDIT')),
  CONSTRAINT new_grad_schedule_upload_check_3 CHECK (interview_kind_code IN ('PERSONALITY', 'JOB')),
  CONSTRAINT new_grad_schedule_upload_check_4 CHECK ((change_kind = 'GROUP_EDIT' AND group_code IS NOT NULL AND file_name IS NULL) OR (change_kind <> 'GROUP_EDIT' AND file_name IS NOT NULL AND group_code IS NULL))
);
COMMENT ON TABLE new_grad_schedule_upload IS '일정 올린 기록';
COMMENT ON COLUMN new_grad_schedule_upload.schedule_upload_id IS '기본 키. 시퀀스 new_grad_schedule_upload_sequence 로 매긴다';
COMMENT ON COLUMN new_grad_schedule_upload.recruitment_id IS '채용 시즌 → new_grad_recruitment.recruitment_id(new-grad-db.md 3.1)';
COMMENT ON COLUMN new_grad_schedule_upload.interview_kind_code IS '면접 종류 코드 PERSONALITY(인성 면접) · JOB(직무 면접). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정)';
COMMENT ON COLUMN new_grad_schedule_upload.change_kind IS '무엇을 했나. APPLICANT_SCHEDULE_FILE(지원자 일정 파일) · INTERVIEWER_SCHEDULE_FILE(면접위원 파일) · GROUP_EDIT(화면에서 조 고치기)';
COMMENT ON COLUMN new_grad_schedule_upload.file_name IS '올린 파일 이름. 조 고치기는 NULL';
COMMENT ON COLUMN new_grad_schedule_upload.group_code IS '고친 조의 평가위원조 코드. 파일 올리기는 NULL';
COMMENT ON COLUMN new_grad_schedule_upload.row_count IS '바뀐 줄 수(파일에서 읽은 줄 수. 조 고치기는 그 조의 지원자 + 면접위원 수)';
COMMENT ON COLUMN new_grad_schedule_upload.kept_group_count IS '면접일이 지나 그대로 둔 조 수. 조 고치기는 0';
COMMENT ON COLUMN new_grad_schedule_upload.is_deleted IS '삭제 유무. N = 쓰는 줄, Y = 지운 줄. 넣을 때 N(기본값)';
COMMENT ON COLUMN new_grad_schedule_upload.created_by IS '등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 SYSTEM';
COMMENT ON COLUMN new_grad_schedule_upload.created_at IS '등록일. 넣은 때';
COMMENT ON COLUMN new_grad_schedule_upload.updated_by IS '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 SYSTEM';
COMMENT ON COLUMN new_grad_schedule_upload.updated_at IS '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다';
ALTER TABLE new_grad_schedule_upload ADD CONSTRAINT new_grad_schedule_upload_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);
CREATE INDEX new_grad_schedule_upload_recruitment_id_change_kind_created_at_index ON new_grad_schedule_upload (recruitment_id, change_kind, created_at);
CREATE SEQUENCE new_grad_schedule_upload_sequence START WITH 1 INCREMENT BY 1;

-- 평가위원조
CREATE TABLE new_grad_interviewer_group (
  recruitment_id      VARCHAR2(20 CHAR) NOT NULL,
  interview_kind_code VARCHAR2(30 CHAR) NOT NULL,
  group_code          VARCHAR2(30 CHAR) NOT NULL,
  interview_at        TIMESTAMP,
  version             NUMBER(10) NOT NULL,
  is_deleted          VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  created_by          VARCHAR2(30 CHAR) NOT NULL,
  created_at          TIMESTAMP NOT NULL,
  updated_by          VARCHAR2(30 CHAR) NOT NULL,
  updated_at          TIMESTAMP NOT NULL,
  CONSTRAINT new_grad_interviewer_group_primary_key PRIMARY KEY (recruitment_id, interview_kind_code, group_code),
  CONSTRAINT new_grad_interviewer_group_check_1 CHECK (is_deleted IN ('Y', 'N')),
  CONSTRAINT new_grad_interviewer_group_check_2 CHECK (interview_kind_code IN ('PERSONALITY', 'JOB'))
);
COMMENT ON TABLE new_grad_interviewer_group IS '평가위원조';
COMMENT ON COLUMN new_grad_interviewer_group.recruitment_id IS '채용 시즌 → new_grad_recruitment.recruitment_id(new-grad-db.md 3.1)';
COMMENT ON COLUMN new_grad_interviewer_group.interview_kind_code IS '면접 종류 코드 PERSONALITY(인성 면접) · JOB(직무 면접). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정)';
COMMENT ON COLUMN new_grad_interviewer_group.group_code IS '평가위원조 코드. 같은 시즌 · 같은 면접 종류 안에서 겹치지 않는다(인성 A1과 직무 A1은 다른 조)';
COMMENT ON COLUMN new_grad_interviewer_group.interview_at IS '면접일(그날 00:00). 지원자 일정 파일의 면접일자에서 정한다. 면접위원 파일만 들어와 아직 모르면 NULL';
COMMENT ON COLUMN new_grad_interviewer_group.version IS '고칠 때마다 1씩 늘린다. 두 사람이 같은 조를 함께 고치면 뒤의 사람을 409 SCHEDULE_CHANGED 로 막는다';
COMMENT ON COLUMN new_grad_interviewer_group.is_deleted IS '삭제 유무. N = 쓰는 줄, Y = 지운 줄. 넣을 때 N(기본값)';
COMMENT ON COLUMN new_grad_interviewer_group.created_by IS '등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 SYSTEM';
COMMENT ON COLUMN new_grad_interviewer_group.created_at IS '등록일. 넣은 때';
COMMENT ON COLUMN new_grad_interviewer_group.updated_by IS '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 SYSTEM';
COMMENT ON COLUMN new_grad_interviewer_group.updated_at IS '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다';
ALTER TABLE new_grad_interviewer_group ADD CONSTRAINT new_grad_interviewer_group_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);

-- 지원자 일정
CREATE TABLE new_grad_applicant_schedule (
  recruitment_id      VARCHAR2(20 CHAR) NOT NULL,
  interview_kind_code VARCHAR2(30 CHAR) NOT NULL,
  applicant_number    VARCHAR2(20 CHAR) NOT NULL,
  group_code          VARCHAR2(30 CHAR) NOT NULL,
  interview_order     NUMBER(5) NOT NULL,
  time_slot           VARCHAR2(10 CHAR),
  file_applicant_name VARCHAR2(50 CHAR),
  is_deleted          VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  created_by          VARCHAR2(30 CHAR) NOT NULL,
  created_at          TIMESTAMP NOT NULL,
  updated_by          VARCHAR2(30 CHAR) NOT NULL,
  updated_at          TIMESTAMP NOT NULL,
  CONSTRAINT new_grad_applicant_schedule_primary_key PRIMARY KEY (recruitment_id, interview_kind_code, applicant_number),
  CONSTRAINT new_grad_applicant_schedule_unique_1 UNIQUE (recruitment_id, interview_kind_code, group_code, interview_order),
  CONSTRAINT new_grad_applicant_schedule_check_1 CHECK (is_deleted IN ('Y', 'N')),
  CONSTRAINT new_grad_applicant_schedule_check_2 CHECK (interview_kind_code IN ('PERSONALITY', 'JOB')),
  CONSTRAINT new_grad_applicant_schedule_check_3 CHECK (time_slot IS NULL OR time_slot IN ('AM', 'PM'))
);
COMMENT ON TABLE new_grad_applicant_schedule IS '지원자 일정';
COMMENT ON COLUMN new_grad_applicant_schedule.recruitment_id IS '채용 시즌 → new_grad_recruitment.recruitment_id(new-grad-db.md 3.1)';
COMMENT ON COLUMN new_grad_applicant_schedule.interview_kind_code IS '면접 종류 코드 PERSONALITY(인성 면접) · JOB(직무 면접). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정)';
COMMENT ON COLUMN new_grad_applicant_schedule.applicant_number IS '접수번호. 같은 시즌 · 같은 면접 종류 안에서 겹치지 않는다(지원자는 면접 종류마다 한 조)';
COMMENT ON COLUMN new_grad_applicant_schedule.group_code IS '평가위원조 코드';
COMMENT ON COLUMN new_grad_applicant_schedule.interview_order IS '조 안의 순번(1부터). 파일의 "평가조"로 본다 (확인 필요)';
COMMENT ON COLUMN new_grad_applicant_schedule.time_slot IS '시각. 지금은 AM(오전) · PM(오후)로 본다 (확인 필요: 실제 시각일 수 있다). 저장하고 엑셀로 돌려주기만 한다';
COMMENT ON COLUMN new_grad_applicant_schedule.file_applicant_name IS '파일에 적힌 이름. 신입 지원자 표에 그 접수번호가 없을 때만 화면 · 내려받는 엑셀에 쓴다. 조 고치기로 넣은 지원자는 NULL';
COMMENT ON COLUMN new_grad_applicant_schedule.is_deleted IS '삭제 유무. N = 쓰는 줄, Y = 지운 줄. 넣을 때 N(기본값)';
COMMENT ON COLUMN new_grad_applicant_schedule.created_by IS '등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 SYSTEM';
COMMENT ON COLUMN new_grad_applicant_schedule.created_at IS '등록일. 넣은 때';
COMMENT ON COLUMN new_grad_applicant_schedule.updated_by IS '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 SYSTEM';
COMMENT ON COLUMN new_grad_applicant_schedule.updated_at IS '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다';
ALTER TABLE new_grad_applicant_schedule ADD CONSTRAINT new_grad_applicant_schedule_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);

-- 면접위원 일정
CREATE TABLE new_grad_interviewer_schedule (
  recruitment_id      VARCHAR2(20 CHAR) NOT NULL,
  interview_kind_code VARCHAR2(30 CHAR) NOT NULL,
  group_code          VARCHAR2(30 CHAR) NOT NULL,
  employee_number     VARCHAR2(30 CHAR) NOT NULL,
  knox_id             VARCHAR2(50 CHAR),
  is_deleted          VARCHAR2(1 CHAR) DEFAULT 'N' NOT NULL,
  created_by          VARCHAR2(30 CHAR) NOT NULL,
  created_at          TIMESTAMP NOT NULL,
  updated_by          VARCHAR2(30 CHAR) NOT NULL,
  updated_at          TIMESTAMP NOT NULL,
  CONSTRAINT new_grad_interviewer_schedule_primary_key PRIMARY KEY (recruitment_id, interview_kind_code, group_code, employee_number),
  CONSTRAINT new_grad_interviewer_schedule_check_1 CHECK (is_deleted IN ('Y', 'N')),
  CONSTRAINT new_grad_interviewer_schedule_check_2 CHECK (interview_kind_code IN ('PERSONALITY', 'JOB'))
);
COMMENT ON TABLE new_grad_interviewer_schedule IS '면접위원 일정';
COMMENT ON COLUMN new_grad_interviewer_schedule.recruitment_id IS '채용 시즌 → new_grad_recruitment.recruitment_id(new-grad-db.md 3.1)';
COMMENT ON COLUMN new_grad_interviewer_schedule.interview_kind_code IS '면접 종류 코드 PERSONALITY(인성 면접) · JOB(직무 면접). 파일 안의 열이 아니라 파일을 넣은 칸이 정한다(2026-12-03 결정)';
COMMENT ON COLUMN new_grad_interviewer_schedule.group_code IS '평가위원조 코드';
COMMENT ON COLUMN new_grad_interviewer_schedule.employee_number IS '사번 → 사내 유저 표(외래 키 없음)';
COMMENT ON COLUMN new_grad_interviewer_schedule.knox_id IS '녹스아이디';
COMMENT ON COLUMN new_grad_interviewer_schedule.is_deleted IS '삭제 유무. N = 쓰는 줄, Y = 지운 줄. 넣을 때 N(기본값)';
COMMENT ON COLUMN new_grad_interviewer_schedule.created_by IS '등록아이디. 넣은 관리자의 사번. 시스템이 넣으면 SYSTEM';
COMMENT ON COLUMN new_grad_interviewer_schedule.created_at IS '등록일. 넣은 때';
COMMENT ON COLUMN new_grad_interviewer_schedule.updated_by IS '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 SYSTEM';
COMMENT ON COLUMN new_grad_interviewer_schedule.updated_at IS '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다';
ALTER TABLE new_grad_interviewer_schedule ADD CONSTRAINT new_grad_interviewer_schedule_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);
CREATE INDEX new_grad_interviewer_schedule_employee_number_index ON new_grad_interviewer_schedule (employee_number);

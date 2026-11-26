-- 2026-11-26 사용자가 준 경력 지원자 DB 구조. 원문 그대로다. 고치지 않는다.
-- 풀이와 목업에서 쓰는 곳은 docs/dev-reference-v2.md 17절. 신입 구조는 docs/schema-newgrad-applicant.sql.

-- =====================================================
-- 경력 지원자 목업용 테이블 구조 (MySQL 기준)
-- 모든 테이블은 지원자ID(applicant_id)로 연결
-- 신입 테이블과 구분되도록 exp_ 접두어 사용
-- 일자 항목은 DATE, 여부 항목은 'Y'/'N'
-- =====================================================

-- 1. 지원자 기본 (지원자당 1행)
CREATE TABLE exp_applicant (
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  name                VARCHAR(50)  NOT NULL COMMENT '이름',
  gender              VARCHAR(10)           COMMENT '성별',
  nationality         VARCHAR(50)           COMMENT '국적',
  military_status     VARCHAR(20)           COMMENT '병역구분 (군필/미필/면제/비대상)',
  military_period     VARCHAR(50)           COMMENT '병역기간 (예: 2015-03 ~ 2016-12)',
  sourcing_channel    VARCHAR(50)           COMMENT '발굴경로 (헤드헌터/추천/직접지원 등)',
  apply_dept_code     VARCHAR(20)           COMMENT '지원부서코드',
  apply_dept_name     VARCHAR(100)          COMMENT '지원부서명',
  recruiter_code      VARCHAR(20)           COMMENT '채용담당자코드',
  career_type         VARCHAR(30)           COMMENT '경력유형',
  data_base_date      DATE                  COMMENT '데이터기준일',
  PRIMARY KEY (applicant_id)
) COMMENT '지원자 기본';

-- 2. 학력 (지원자당 여러 행)
CREATE TABLE exp_education (
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  seq                 INT          NOT NULL COMMENT '순번',
  edu_level           VARCHAR(30)           COMMENT '구분 (학사/석사/박사 등)',
  is_final_education  CHAR(1)               COMMENT '최종학력 (Y/N)',
  is_integrated_phd   CHAR(1)               COMMENT '석박사통합 (Y/N)',
  school_name         VARCHAR(100)          COMMENT '학교명',
  school_location     VARCHAR(100)          COMMENT '소재지',
  major_field         VARCHAR(50)           COMMENT '전공계열',
  major_name          VARCHAR(100)          COMMENT '전공',
  admission_date      DATE                  COMMENT '입학일',
  graduation_date     DATE                  COMMENT '졸업일',
  graduation_status   VARCHAR(20)           COMMENT '졸업여부 (졸업/수료/재학/중퇴)',
  advisor             VARCHAR(50)           COMMENT '지도교수',
  lab_name            VARCHAR(100)          COMMENT '연구실',
  PRIMARY KEY (applicant_id, seq),
  FOREIGN KEY (applicant_id) REFERENCES exp_applicant (applicant_id)
) COMMENT '학력';

-- 3. 근무경력 (지원자당 여러 행)
CREATE TABLE exp_work_career (
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  seq                 INT          NOT NULL COMMENT '순번',
  company_name        VARCHAR(100)          COMMENT '기업명',
  is_employed         CHAR(1)               COMMENT '재직여부 (Y/N)',
  join_date           DATE                  COMMENT '입사일',
  leave_date          DATE                  COMMENT '퇴사일 (재직 중이면 NULL)',
  is_main_career      CHAR(1)               COMMENT '대표경력 (Y/N)',
  job_title           VARCHAR(50)           COMMENT '직책',
  job_duty            VARCHAR(100)          COMMENT '직무',
  work_country        VARCHAR(50)           COMMENT '근무국가',
  responsibilities    TEXT                  COMMENT '담당업무',
  PRIMARY KEY (applicant_id, seq),
  FOREIGN KEY (applicant_id) REFERENCES exp_applicant (applicant_id)
) COMMENT '근무경력';

-- 4. 연구경력 (지원자당 여러 행)
CREATE TABLE exp_research_career (
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  seq                 INT          NOT NULL COMMENT '순번',
  research_org        VARCHAR(100)          COMMENT '연구기관',
  start_date          DATE                  COMMENT '시작일',
  end_date            DATE                  COMMENT '종료일',
  research_title      VARCHAR(300)          COMMENT '연구제목',
  research_detail     TEXT                  COMMENT '연구내용',
  PRIMARY KEY (applicant_id, seq),
  FOREIGN KEY (applicant_id) REFERENCES exp_applicant (applicant_id)
) COMMENT '연구경력';

-- 5. 어학자격 (지원자당 여러 행, 원본에 순번이 없어 ID 추가)
CREATE TABLE exp_language_cert (
  cert_id             BIGINT       NOT NULL AUTO_INCREMENT COMMENT '자격ID (목업용 추가)',
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  category            VARCHAR(20)           COMMENT '구분 (어학/자격증)',
  cert_name           VARCHAR(100)          COMMENT '종류 (TOEIC, OPIc 등)',
  language            VARCHAR(30)           COMMENT '언어',
  grade_score         VARCHAR(30)           COMMENT '등급점수 (등급·점수 혼용, 예: 900 / IH)',
  PRIMARY KEY (cert_id),
  FOREIGN KEY (applicant_id) REFERENCES exp_applicant (applicant_id)
) COMMENT '어학자격';

-- 6. 면담/지원활동 (지원자당 여러 행)
CREATE TABLE exp_activity (
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  seq                 INT          NOT NULL COMMENT '순번',
  activity_type       VARCHAR(30)           COMMENT '활동구분 (면담/지원활동 등)',
  activity_name       VARCHAR(200)          COMMENT '활동명',
  start_date          DATE                  COMMENT '활동기간_시작',
  end_date            DATE                  COMMENT '활동기간_종료',
  activity_detail     TEXT                  COMMENT '활동내용',
  PRIMARY KEY (applicant_id, seq),
  FOREIGN KEY (applicant_id) REFERENCES exp_applicant (applicant_id)
) COMMENT '면담/지원활동';

-- 7. 첨부문서 (지원자당 여러 행)
CREATE TABLE exp_attachment (
  applicant_id        VARCHAR(20)  NOT NULL COMMENT '지원자ID',
  seq                 INT          NOT NULL COMMENT '순번',
  doc_type            VARCHAR(30)           COMMENT '문서유형 (이력서/경력기술서/포트폴리오 등)',
  file_name           VARCHAR(255)          COMMENT '파일명',
  file_size           BIGINT                COMMENT '파일크기 (byte)',
  content             LONGTEXT              COMMENT '내용',
  PRIMARY KEY (applicant_id, seq),
  FOREIGN KEY (applicant_id) REFERENCES exp_applicant (applicant_id)
) COMMENT '첨부문서';

-- 2026-11-26 사용자가 준 신입 지원자 DB 구조. 원문 그대로다.
-- 같은 날 사용자 요청으로 기본사항에 유형(applicant_type) 칸 하나를 더했다. 그 밖에는 고치지 않는다.
-- 풀이와 목업에서 쓰는 곳은 docs/dev-reference-v2.md 16절.

-- =====================================================
-- 신입 지원자 목업용 테이블 구조 (MySQL 기준)
-- 모든 테이블은 접수번호(applicant_no)로 연결
-- 년월 항목은 'YYYY-MM' 문자열, 여부 항목은 'Y'/'N'
-- =====================================================

-- 1. 기본사항 (지원자당 1행)
CREATE TABLE applicant (
  applicant_no       VARCHAR(20)  NOT NULL COMMENT '접수번호',
  birth_date         DATE                  COMMENT '생년월일',
  name               VARCHAR(50)  NOT NULL COMMENT '이름',
  applicant_type     VARCHAR(20)           COMMENT '유형 (공채/인턴/장학생. 유형의 고유키로 저장: OPEN/INTERN/SCHOLARSHIP)',
  apply_division     VARCHAR(50)           COMMENT '지원부문',
  job_group          VARCHAR(50)           COMMENT '그룹직군',
  job_category       VARCHAR(50)           COMMENT '지원직군',
  major_field        VARCHAR(50)           COMMENT '전공계열',
  nationality        VARCHAR(50)           COMMENT '국적',
  hobby_skill        VARCHAR(200)          COMMENT '취미및특기',
  respected_person   VARCHAR(100)          COMMENT '존경인물',
  respected_reason   TEXT                  COMMENT '존경이유',
  test_type          VARCHAR(50)           COMMENT '검사유형',
  final_education    VARCHAR(50)           COMMENT '최종학력',
  apply_education    VARCHAR(50)           COMMENT '지원학력',
  military_status    VARCHAR(20)           COMMENT '병역사항 (군필/미필/면제/비대상)',
  exemption_type     VARCHAR(20)           COMMENT '비대상면제구분',
  exemption_reason   VARCHAR(200)          COMMENT '면제세부사유',
  military_branch    VARCHAR(20)           COMMENT '군별',
  discharge_type     VARCHAR(20)           COMMENT '전역구분',
  discharge_rank     VARCHAR(20)           COMMENT '전역계급',
  enlist_date        DATE                  COMMENT '입대일',
  discharge_date     DATE                  COMMENT '전역일',
  main_activities    TEXT                  COMMENT '주요활동사항',
  PRIMARY KEY (applicant_no)
) COMMENT '기본사항';

-- 2. 학력사항 (지원자당 여러 행)
CREATE TABLE applicant_education (
  applicant_no        VARCHAR(20)  NOT NULL COMMENT '접수번호',
  seq                 INT          NOT NULL COMMENT '순서',
  edu_level           VARCHAR(30)           COMMENT '학력',
  admission_ym        CHAR(7)               COMMENT '입학년월',
  graduation_ym       CHAR(7)               COMMENT '졸업년월',
  graduation_status   VARCHAR(20)           COMMENT '졸업여부 (졸업/졸업예정/재학/중퇴)',
  school_name         VARCHAR(100)          COMMENT '학교명',
  is_apply_education  CHAR(1)               COMMENT '지원학력여부 (Y/N)',
  major_field         VARCHAR(50)           COMMENT '전공계열',
  major_name          VARCHAR(100)          COMMENT '전공명',
  college_name        VARCHAR(100)          COMMENT '단과대학',
  school_region       VARCHAR(50)           COMMENT '학교지역',
  gpa_max             DECIMAL(3,2)          COMMENT '만점학점',
  gpa_earned          DECIMAL(3,2)          COMMENT '취득학점',
  gpa_converted       DECIMAL(5,2)          COMMENT '환산학점',
  academic_note       TEXT                  COMMENT '학업과정중특이사항',
  grad_detail_major   VARCHAR(100)          COMMENT '석사이상세부전공',
  grad_thesis_title   VARCHAR(300)          COMMENT '석사이상논문명',
  advisor             VARCHAR(50)           COMMENT '지도교수',
  PRIMARY KEY (applicant_no, seq),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '학력사항';

-- 3. 입력과목(수강과목) (지원자당 여러 행, 원본에 순서가 없어 ID 추가)
CREATE TABLE applicant_course (
  course_id      BIGINT       NOT NULL AUTO_INCREMENT COMMENT '과목ID (목업용 추가)',
  applicant_no   VARCHAR(20)  NOT NULL COMMENT '접수번호',
  grade_year     TINYINT               COMMENT '학년',
  course_year    SMALLINT              COMMENT '수강년도',
  semester       VARCHAR(10)           COMMENT '학기',
  course_type    VARCHAR(20)           COMMENT '구분 (전공필수/전공선택 등)',
  course_name    VARCHAR(100)          COMMENT '전공과목명',
  credit         DECIMAL(3,1)          COMMENT '취득학점 (이수학점, 예: 3)',
  grade          VARCHAR(5)            COMMENT '취득학점_1 (성적, 예: A+)',
  remark         VARCHAR(200)          COMMENT '비고',
  school_name    VARCHAR(100)          COMMENT '학교',
  major_field    VARCHAR(50)           COMMENT '전공계열',
  major_name     VARCHAR(100)          COMMENT '전공',
  PRIMARY KEY (course_id),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '입력과목(수강과목)';

-- 4. 어학및자격사항 (지원자당 여러 행, 원본에 순서가 없어 ID 추가)
CREATE TABLE applicant_certificate (
  cert_id         BIGINT       NOT NULL AUTO_INCREMENT COMMENT '자격ID (목업용 추가)',
  applicant_no    VARCHAR(20)  NOT NULL COMMENT '접수번호',
  category        VARCHAR(20)           COMMENT '구분값 (어학/자격증)',
  cert_name       VARCHAR(100)          COMMENT '자격종류',
  cert_grade      VARCHAR(30)           COMMENT '자격등급',
  score           DECIMAL(6,1)          COMMENT '자격취득점수',
  max_score       DECIMAL(6,1)          COMMENT '자격만점',
  acquired_date   DATE                  COMMENT '취득일자',
  cert_number     VARCHAR(50)           COMMENT '취득번호',
  test_location   VARCHAR(100)          COMMENT '응시장소',
  PRIMARY KEY (cert_id),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '어학및자격사항';

-- 5. 수상경력 (지원자당 여러 행)
CREATE TABLE applicant_award (
  applicant_no   VARCHAR(20)  NOT NULL COMMENT '접수번호',
  seq            INT          NOT NULL COMMENT '입력순서',
  award_type     VARCHAR(20)           COMMENT '구분 (교내/교외)',
  award_ym       CHAR(7)               COMMENT '수상년월',
  award_name     VARCHAR(200)          COMMENT '수상명',
  award_org      VARCHAR(100)          COMMENT '수상단체',
  award_detail   TEXT                  COMMENT '수상상세설명',
  PRIMARY KEY (applicant_no, seq),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '수상경력';

-- 6. 대내외활동 (지원자당 여러 행)
CREATE TABLE applicant_activity (
  applicant_no     VARCHAR(20)  NOT NULL COMMENT '접수번호',
  seq              INT          NOT NULL COMMENT '입력순서',
  category         VARCHAR(20)           COMMENT '구분 (교내/교외)',
  activity_type    VARCHAR(30)           COMMENT '활동구분 (동아리/봉사/공모전 등)',
  start_ym         CHAR(7)               COMMENT '시작년월',
  end_ym           CHAR(7)               COMMENT '종료년월',
  activity_name    VARCHAR(200)          COMMENT '활동명',
  activity_detail  TEXT                  COMMENT '활동상세설명',
  PRIMARY KEY (applicant_no, seq),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '대내외활동';

-- 7. 경력사항 (지원자당 여러 행)
CREATE TABLE applicant_career (
  applicant_no    VARCHAR(20)  NOT NULL COMMENT '접수번호',
  seq             INT          NOT NULL COMMENT '경력입력순서',
  company_name    VARCHAR(100)          COMMENT '근무처',
  department      VARCHAR(100)          COMMENT '부서명',
  position        VARCHAR(50)           COMMENT '직위',
  job_duty        VARCHAR(100)          COMMENT '직무',
  location        VARCHAR(100)          COMMENT '소재지',
  is_intern       CHAR(1)               COMMENT '인턴여부 (Y/N)',
  career_detail   TEXT                  COMMENT '경력상세설명',
  PRIMARY KEY (applicant_no, seq),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '경력사항';

-- 8. 에세이 (지원자당 1행)
CREATE TABLE applicant_essay (
  applicant_no   VARCHAR(20)   NOT NULL COMMENT '접수번호',
  essay_topic1   VARCHAR(500)           COMMENT '에세이주제1',
  essay1         TEXT                   COMMENT '에세이1',
  essay_topic2   VARCHAR(500)           COMMENT '에세이주제2',
  essay2         TEXT                   COMMENT '에세이2',
  essay_topic3   VARCHAR(500)           COMMENT '에세이주제3',
  essay3         TEXT                   COMMENT '에세이3',
  essay_topic4   VARCHAR(500)           COMMENT '에세이주제4',
  essay4         TEXT                   COMMENT '에세이4',
  PRIMARY KEY (applicant_no),
  FOREIGN KEY (applicant_no) REFERENCES applicant (applicant_no)
) COMMENT '에세이';

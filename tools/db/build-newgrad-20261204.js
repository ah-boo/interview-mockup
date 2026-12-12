// 새 구상(docs/20261204)의 신입 지원자 DB: 표 9개의 칸을 한 곳(아래 TABLES)에 적고
// 설계 문서의 "표별 칸" 절(docs/20261204/new-grad-db.md 의 표시 사이)과 Oracle 생성 스크립트(docs/20261204/new-grad-db.sql)를 만든다.
// 쓰는 법: node tools/db/build-newgrad-20261204.js
// 원본 항목 이름은 docs/20261204/upload-items.md(2026-12-04 사용자가 준 목록) 그대로다.
const fs = require('fs')
const path = require('path')

const V = (n) => `VARCHAR2(${n} CHAR)`
const YM = V(6) // 년월은 'YYYYMM' 여섯 자리(2026-12-04 사용자 지시. 전에는 'YYYY-MM')
const YN = V(1)
const CLOB = 'CLOB'
const TS = 'TIMESTAMP'
const N = (p, s) => (s === undefined ? `NUMBER(${p})` : `NUMBER(${p},${s})`)

// 빼는 이유(문서에 적는 말)
const WHY = {
  COMMON: '신입 지원자 표에 한 번만 둔다',
  KEY: '키 칸',
  ID: '저장하지 않는다(주민번호 · 생년월일. 접수번호로 잇는다)',
  BLIND: '저장하지 않는다(블라인드)',
  PRIVATE: '저장하지 않는다(개인 연락 · 민감 정보)',
  DUP: '저장하지 않는다(학력사항의 지원학력 줄과 같은 값으로 본다. 다르면 다시 정한다)',
  UNUSED: '저장하지 않는다(면접 · 질문에 쓰지 않는다)',
}
// 여러 파일에 반복되는 채용 구분 항목
const RECRUIT = ['지원회사명', '채용년도', '채용구분', '채용차수']

// 칸: [이름, 형식, NULL 가능(Y/N), 뜻, 원본 항목]
const TABLES = [
  {
    name: 'new_grad_applicant',
    title: '신입 지원자',
    file: '기본사항(지원자 줄을 만든다)',
    desc: '채용 시즌마다 지원자당 1줄. 여러 파일에 함께 나오는 공통 항목과 유형을 둔다. 목록 · 질문 · 면접 화면은 이 표를 읽는다. 목록의 전공계열 · 최종학력은 기본사항 표와 (시즌, 접수번호)로 이어 읽는다. **기본사항을 올릴 때만 줄을 만들고 고친다.**',
    multi: false,
    cols: [
      ['name', V(50), 'N', '이름', '이름'],
      ['applicant_type', V(30), 'N', '유형 코드. 코드 그룹 `APPLICANT_TYPE`(codes.md 2.3)의 신입 코드(추가 내용 1 = `NEW_GRAD`)만 넣는다. DB의 `CHECK` 는 두지 않고 서버가 코드 그룹에서 확인한다(2026-12-05 사용자 "코드로 관리하자"). 처음 값: `OPEN`(공채) · `INTERN`(인턴) · `SCHOLARSHIP`(장학생). 기본사항의 값으로 서버가 정한다(규칙 4)', '(판정)'],
      ['company_name', V(100), 'Y', '지원회사명', '지원회사명'],
      ['recruitment_year', N(4), 'Y', '채용년도', '채용년도'],
      ['recruitment_category', V(50), 'Y', '채용구분', '채용구분'],
      ['recruitment_round', V(20), 'Y', '채용차수', '채용차수'],
      ['apply_division', V(50), 'Y', '지원부문', '지원부문'],
      ['job_group', V(50), 'Y', '그룹직군', '그룹직군'],
      ['job_category', V(50), 'Y', '지원직군', '지원직군'],
    ],
    checks: [],
    skipped: [],
  },
  {
    name: 'new_grad_applicant_basic',
    title: '기본사항',
    file: '기본사항(90개)',
    desc: '채용 시즌마다 지원자당 1줄. 기본사항 파일에서 신입 지원자 표에 두지 않은 나머지 가운데 저장하는 것.',
    multi: false,
    cols: [
      ['progress_stage', V(50), 'Y', '진행단계', '진행단계'],
      ['pass_status', V(50), 'Y', '합불상태', '합불상태'],
      ['apply_division_1', V(50), 'Y', '지원부문_1(지원부문과 별도 항목. 뜻 확인 필요)', '지원부문_1'],
      ['job_group_1', V(50), 'Y', '그룹직군_1(그룹직군과 별도 항목. 뜻 확인 필요)', '그룹직군_1'],
      ['major_field', V(50), 'Y', '전공계열', '전공계열'],
      ['desired_job_1', V(50), 'Y', '희망직군1', '희망직군1'],
      ['desired_job_2', V(50), 'Y', '희망직군2', '희망직군2'],
      ['desired_job_3', V(50), 'Y', '희망직군3', '희망직군3'],
      ['desired_region_1', V(50), 'Y', '희망지역1', '희망지역1'],
      ['desired_region_2', V(50), 'Y', '희망지역2', '희망지역2'],
      ['desired_region_3', V(50), 'Y', '희망지역3', '희망지역3'],
      ['hobby_and_skill', V(200), 'Y', '취미및특기', '취미및특기'],
      ['respected_person', V(100), 'Y', '존경인물', '존경인물'],
      ['respected_reason', CLOB, 'Y', '존경이유', '존경이유'],
      ['test_type', V(50), 'Y', '검사유형', '검사유형'],
      ['job_posting_number', V(50), 'Y', '지원공고번호', '지원공고번호'],
      ['final_education', V(50), 'Y', '최종학력', '최종학력'],
      ['apply_education', V(50), 'Y', '지원학력', '지원학력'],
      // 지원학력의 학교 정보 14개(입학년월 ~ 지도교수). 2026-12-04 사용자 지시 "기본정보에도 입학년월~지도교수까지 저장하자. 일단은 저장해두고 필요시 사용여부를 정하자".
      // 학력사항의 같은 칸과 형식을 맞췄다. 학교지역도 범위 안이라 저장한다(학력사항에서는 블라인드로 뺀 칸이다)
      ['admission_year_month', YM, 'Y', '입학년월 \'YYYYMM\'', '입학년월'],
      ['graduation_year_month', YM, 'Y', '졸업년월 \'YYYYMM\'', '졸업년월'],
      ['graduation_status', V(20), 'Y', '졸업여부', '졸업여부'],
      ['school_name', V(100), 'Y', '학교명', '학교명'],
      ['major_name', V(100), 'Y', '전공명', '전공명'],
      ['college_name', V(100), 'Y', '단과대학', '단과대학'],
      ['school_region', V(50), 'Y', '학교지역', '학교지역'],
      ['grade_point_maximum', N(3, 2), 'Y', '만점학점', '만점학점'],
      ['grade_point_earned', N(3, 2), 'Y', '취득학점', '취득학점'],
      ['grade_point_converted', N(5, 2), 'Y', '환산학점', '환산학점'],
      ['academic_note', CLOB, 'Y', '학업과정중특기사항', '학업과정중특기사항'],
      ['graduate_detail_major', V(100), 'Y', '석사이상세부전공', '석사이상세부전공'],
      ['graduate_thesis_title', V(300), 'Y', '석사이상논문명', '석사이상논문명'],
      ['advisor', V(50), 'Y', '지도교수', '지도교수'],
      ['major_credit', N(5, 1), 'Y', '전공이수학점', '전공이수학점'],
      ['major_grade_point_average', N(5, 2), 'Y', '전공평균평점', '전공평균평점'],
      ['major_grade_point_maximum', N(5, 2), 'Y', '전공만점', '전공만점'],
      ['major_grade_point_converted', N(5, 2), 'Y', '전공환산학점', '전공환산학점'],
      ['liberal_credit', N(5, 1), 'Y', '교양기타이수학점', '교양기타이수학점'],
      ['liberal_grade_point_average', N(5, 2), 'Y', '교양기타평균평점', '교양기타평균평점'],
      ['liberal_grade_point_maximum', N(5, 2), 'Y', '교양기타만점', '교양기타만점'],
      ['liberal_grade_point_converted', N(5, 2), 'Y', '교양기타환산학점', '교양기타환산학점'],
      ['total_credit', N(5, 1), 'Y', '전체이수학점', '전체이수학점'],
      ['total_grade_point_average', N(5, 2), 'Y', '전체평균평점', '전체평균평점'],
      ['total_grade_point_maximum', N(5, 2), 'Y', '전체만점', '전체만점'],
      ['total_grade_point_converted', N(5, 2), 'Y', '전체환산학점', '전체환산학점'],
      ['main_activities', CLOB, 'Y', '주요활동사항', '주요활동사항'],
      // 병역 8개는 2026-12-04 사용자 지시 "기본 정보의 병역사항은 넣어주자"로 저장한다(전에는 블라인드라 뺐다). 형식은 11/26 받은 구조를 따랐다
      ['military_service_status', V(20), 'Y', '병역사항(군필 · 미필 · 면제 · 비대상)', '병역사항'],
      ['military_exemption_type', V(20), 'Y', '비대상면제구분', '비대상면제구분'],
      ['military_exemption_reason', V(200), 'Y', '면제세부사유', '면제세부사유'],
      ['military_branch', V(20), 'Y', '군별', '군별'],
      ['military_discharge_type', V(20), 'Y', '전역구분', '전역구분'],
      ['military_discharge_rank', V(20), 'Y', '전역계급', '전역계급'],
      ['military_enlisted_at', TS, 'Y', '입대일', '입대일'],
      ['military_discharged_at', TS, 'Y', '전역일', '전역일'],
      ['required_language', V(100), 'Y', '필수어학', '필수어학'],
      ['required_language_test_at', TS, 'Y', '필수어학 응시일자', '응시일자'],
      ['required_language_grade', V(30), 'Y', '필수어학 등급', '등급'],
      ['required_language_test_location', V(100), 'Y', '필수어학 응시장소', '응시장소'],
      ['required_language_certificate_number', V(50), 'Y', '필수어학 자격번호', '자격번호'],
    ],
    skipped: [
      [RECRUIT.join(' · '), 'COMMON'], ['접수번호', 'KEY'], ['생년월일', 'ID'], ['이름 · 지원부문 · 그룹직군 · 지원직군', 'COMMON'],
      ['정보제공동의회사1 ~ 3', 'UNUSED'], ['국적', 'BLIND'], ['보훈구분 · 보훈번호 · 장애구분 · 장애등급', 'PRIVATE'],
      ['적성검사응시지역 · 응시언어 · 영어사유 · 도움여부 · 요청사항', 'UNUSED'], ['저소득층여부 · 저소득층구분', 'PRIVATE'],
      ['우편번호 · 주소 · 주소상세 · 연락처 · 휴대폰 · 이메일1 · 이메일2', 'PRIVATE'],
    ],
  },
  {
    name: 'new_grad_applicant_education',
    title: '학력사항',
    file: '학력사항(27개)',
    desc: '지원자당 여러 줄. 순번은 파일의 "순서"다.',
    multi: true,
    seqFrom: '순서',
    cols: [
      ['education_level', V(30), 'Y', '학력', '학력'],
      ['admission_year_month', YM, 'Y', '입학년월 \'YYYYMM\'', '입학년월'],
      ['graduation_year_month', YM, 'Y', '졸업년월 \'YYYYMM\'', '졸업년월'],
      ['graduation_status', V(20), 'Y', '졸업여부', '졸업여부'],
      ['school_code', V(20), 'Y', '학교코드', '학교코드'],
      ['school_name', V(100), 'Y', '학교명', '학교명'],
      ['is_apply_education', YN, 'Y', '지원학력여부 `Y` · `N`', '지원학력여부'],
      ['major_field', V(50), 'Y', '전공계열', '전공계열'],
      ['major_name', V(100), 'Y', '전공명', '전공명'],
      ['college_name', V(100), 'Y', '단과대학', '단과대학'],
      // 학교지역코드 · 학교지역은 2026-12-04 사용자 "일단 저장하자"로 저장한다(전에는 블라인드라 뺐다. 쓸지는 필요할 때 정한다)
      ['school_region_code', V(20), 'Y', '학교지역코드', '학교지역코드'],
      ['school_region', V(50), 'Y', '학교지역', '학교지역'],
      ['grade_point_maximum', N(3, 2), 'Y', '만점학점', '만점학점'],
      ['grade_point_earned', N(3, 2), 'Y', '취득학점', '취득학점'],
      ['grade_point_converted', N(5, 2), 'Y', '환산학점', '환산학점'],
      ['academic_note', CLOB, 'Y', '학업과정중특기사항', '학업과정중특기사항'],
      ['graduate_detail_major', V(100), 'Y', '석사이상세부전공', '석사이상세부전공'],
      ['graduate_thesis_title', V(300), 'Y', '석사이상논문명', '석사이상논문명'],
      ['advisor', V(50), 'Y', '지도교수', '지도교수'],
    ],
    checks: ["is_apply_education IS NULL OR is_apply_education IN ('Y', 'N')"],
    skipped: [[RECRUIT.join(' · '), 'COMMON'], ['접수번호', 'KEY'], ['주민번호', 'ID'], ['이름', 'COMMON']],
  },
  {
    name: 'new_grad_applicant_course',
    title: '입력과목',
    file: '입력과목(21개)',
    desc: '지원자당 여러 줄. 파일에 순서 항목이 없어 올릴 때 파일의 줄 순서대로 순번을 매긴다.',
    multi: true,
    seqFrom: null,
    cols: [
      ['grade_year', N(2), 'Y', '학년', '학년'],
      ['course_year', N(4), 'Y', '수강년도', '수강년도'],
      ['semester', V(10), 'Y', '학기', '학기'],
      ['course_type', V(20), 'Y', '구분(전공필수 · 전공선택 등)', '구분'],
      ['course_name', V(100), 'Y', '전공과목명', '전공과목명'],
      ['credit', N(3, 1), 'Y', '취득학점(이수학점, 예 3)', '취득학점'],
      ['grade', V(5), 'Y', '취득학점_1(성적, 예 A+)', '취득학점_1'],
      ['remark', V(200), 'Y', '비고', '비고'],
      ['school_name', V(100), 'Y', '학교', '학교'],
      ['major_field', V(50), 'Y', '전공계열', '전공계열'],
      ['major_name', V(100), 'Y', '전공', '전공'],
    ],
    skipped: [['회사 · 회사코드 · 채용년도 · 채용구분 · 채용차수 · 공고번호 · 지원부문', 'COMMON'], ['접수번호', 'KEY'], ['주민번호', 'ID'], ['성명', 'COMMON']],
  },
  {
    name: 'new_grad_applicant_certificate',
    title: '어학및자격사항',
    file: '어학및자격사항(18개)',
    desc: '지원자당 여러 줄. 파일에 순서 항목이 없어 올릴 때 파일의 줄 순서대로 순번을 매긴다.',
    multi: true,
    seqFrom: null,
    cols: [
      ['category', V(20), 'Y', 'GBN(어학 · 자격증 구분으로 본다. 확인 필요)', 'GBN'],
      ['certificate_name', V(100), 'Y', '자격종류', '자격종류'],
      ['certificate_grade', V(30), 'Y', '자격등급', '자격등급'],
      ['score', N(6, 1), 'Y', '자격취득점수', '자격취득점수'],
      ['maximum_score', N(6, 1), 'Y', '자격만점', '자격만점'],
      ['acquired_at', TS, 'Y', '취득일자', '취득일자'],
      ['certificate_number', V(50), 'Y', '취득번호', '취득번호'],
      ['test_location', V(100), 'Y', '응시장소', '응시장소'],
    ],
    skipped: [[RECRUIT.join(' · ') + ' · 지원부문 · 그룹직군 · 지원직군', 'COMMON'], ['접수번호', 'KEY'], ['생년월일', 'ID'], ['이름', 'COMMON']],
  },
  {
    name: 'new_grad_applicant_award',
    title: '수상경력',
    file: '수상경력(14개)',
    desc: '지원자당 여러 줄. 순번은 파일의 "입력순서"다.',
    multi: true,
    seqFrom: '입력순서',
    cols: [
      ['award_type', V(20), 'Y', '구분', '구분'],
      ['award_year_month', YM, 'Y', '수상년월 \'YYYYMM\'', '수상년월'],
      ['award_name', V(200), 'Y', '수상명', '수상명'],
      ['award_organization', V(100), 'Y', '수상단체', '수상단체'],
      ['award_detail', CLOB, 'Y', '수상상세설명', '수상상세설명'],
      ['season_id', V(50), 'Y', 'SEASONID(뜻 확인 필요)', 'SEASONID'],
    ],
    skipped: [[RECRUIT.join(' · '), 'COMMON'], ['접수번호', 'KEY'], ['생년월일', 'ID'], ['이름', 'COMMON']],
  },
  {
    name: 'new_grad_applicant_activity',
    title: '대내외활동',
    file: '대내외활동(19개)',
    desc: '지원자당 여러 줄. 순번은 파일의 "입력순서"다.',
    multi: true,
    seqFrom: '입력순서',
    cols: [
      ['category_code', V(20), 'Y', 'GBNCD(구분의 코드로 본다. 확인 필요)', 'GBNCD'],
      ['category', V(20), 'Y', '구분', '구분'],
      ['activity_type', V(30), 'Y', '활동구분', '활동구분'],
      ['start_year_month', YM, 'Y', '시작년월 \'YYYYMM\'', '시작년월'],
      ['end_year_month', YM, 'Y', '종료년월 \'YYYYMM\'', '종료년월'],
      ['activity_name', V(200), 'Y', '활동명', '활동명'],
      ['activity_detail', CLOB, 'Y', '활동상세설명', '활동상세설명'],
    ],
    skipped: [[RECRUIT.join(' · ') + ' · 지원학력 · 지원부문 · 그룹직군 · 지원직군', 'COMMON'], ['접수번호', 'KEY'], ['생년월일', 'ID'], ['이름', 'COMMON']],
  },
  {
    name: 'new_grad_applicant_career',
    title: '경력사항',
    file: '경력사항(21개)',
    desc: '지원자당 여러 줄. 순번은 파일의 "경력입력순서"다.',
    multi: true,
    seqFrom: '경력입력순서',
    cols: [
      ['company_name', V(100), 'Y', '근무처', '근무처'],
      ['is_employed', YN, 'Y', '재직여부 `Y` · `N`', '재직여부'],
      ['join_year_month', YM, 'Y', '입사년월 \'YYYYMM\'', '입사년월'],
      ['leave_year_month', YM, 'Y', '퇴직년월 \'YYYYMM\'. 재직 중이면 NULL', '퇴직년월'],
      ['department', V(100), 'Y', '부서명', '부서명'],
      ['position', V(50), 'Y', '직위', '직위'],
      ['job_duty', V(100), 'Y', '직무', '직무'],
      ['location', V(100), 'Y', '소재지', '소재지'],
      ['is_intern', YN, 'Y', '인턴여부 `Y` · `N`', '인턴여부'],
      ['career_detail', CLOB, 'Y', '경력상세설명', '경력상세설명'],
    ],
    checks: ["is_employed IS NULL OR is_employed IN ('Y', 'N')", "is_intern IS NULL OR is_intern IN ('Y', 'N')"],
    skipped: [[RECRUIT.join(' · ') + ' · 지원부문 · 그룹직군 · 지원직군', 'COMMON'], ['접수번호', 'KEY'], ['주민번호', 'ID'], ['이름', 'COMMON']],
  },
  {
    name: 'new_grad_applicant_essay',
    title: '에세이',
    file: '에세이(16개)',
    desc: '채용 시즌마다 지원자당 1줄.',
    multi: false,
    cols: [
      ['rw', V(50), 'Y', 'RW(뜻 확인 필요)', 'RW'],
      ['essay_topic_1', V(500), 'Y', '에세이주제1', '에세이주제1'],
      ['essay_1', CLOB, 'Y', '에세이1', '에세이1'],
      ['essay_topic_2', V(500), 'Y', '에세이주제2', '에세이주제2'],
      ['essay_2', CLOB, 'Y', '에세이2', '에세이2'],
      ['essay_topic_3', V(500), 'Y', '에세이주제3', '에세이주제3'],
      ['essay_3', CLOB, 'Y', '에세이3', '에세이3'],
      ['essay_topic_4', V(500), 'Y', '에세이주제4', '에세이주제4'],
      ['essay_4', CLOB, 'Y', '에세이4', '에세이4'],
    ],
    skipped: [[RECRUIT.join(' · '), 'COMMON'], ['접수번호', 'KEY'], ['주민번호', 'ID'], ['이름', 'COMMON']],
  },
]

// 채용 시즌: ../20261201/db-design.md 3.2a 의 표를 가져와 키를 바꿨다(2026-12-04 사용자 지시
// "채용시즌 id를 recruitment_id로 바꾸고 VARCHAR2(20)으로, 값은 NGR2026120000 이런 식"). 끝 다섯 칸은 다른 표와 같은 순서로 옮겼다
const RECRUITMENT = {
  name: 'new_grad_recruitment',
  title: '채용 시즌',
  own: true,
  desc: '신입 채용 한 번(예 2026년 하반기 신입 채용). 관리자가 신입 > 채용 시즌에서 만든다. 신입 표 9개가 `recruitment_id` 로 가리킨다. 마감 · 지우기 · 다시 만들기 예약 규칙은 `../20261201/db-design.md` 3.2a와 같다.',
  pk: ['recruitment_id'],
  cols: [
    ['recruitment_id', V(20), 'N', '채용 시즌 ID. `NGR` + 만든 날짜 8자리(YYYYMMDD) + 시퀀스 번호 8자리(앞을 0으로 채움). 예 `NGR2026120400000001`. 만들 때 매기고 바꾸지 않는다', '-'],
    ['recruitment_name', V(60), 'N', '채용 시즌 이름(예 "2026년 하반기 신입 채용"). 지우지 않은 시즌끼리 겹치지 않는다', '-'],
    ['recruitment_year', N(4), 'N', '연도(2000 ~ 2100)', '-'],
    ['recruitment_half', V(2), 'N', '반기 `H1`(상반기) · `H2`(하반기). 코드 그룹 `RECRUITMENT_HALF`(codes.md 2.1)', '-'],
    ['status', V(20), 'N', '상태 `READY`(준비 중) · `OPEN`(진행 중) · `CLOSED`(마감). 코드 그룹 `RECRUITMENT_STATUS`(codes.md 2.2). 만들 때 `READY`, 지원자 파일을 처음 올리면 `OPEN`', '-'],
    ['closed_at', TS, 'Y', '마감일. 이 시즌 면접 일정의 가장 마지막 면접일 다음 날 00:00. 이때 자동 마감한다. 면접 일정을 올리거나 고칠 때마다 서버가 다시 계산해 고친다. 일정이 없으면 NULL', '-'],
    ['regeneration_scheduled_at', TS, 'Y', '예약한 "확인 필요 모두 다시 만들기"를 시작할 때. 예약이 없으면 NULL', '-'],
    ['regeneration_requested_at', TS, 'Y', '그 예약을 한 때', '-'],
    ['regeneration_requested_by', V(30), 'Y', '그 예약을 한 관리자의 사번', '-'],
  ],
  tailText: {
    is_deleted: '삭제 유무. `N` = 지금 시즌, `Y` = 지운 시즌. 만들 때 `N`(기본값). 지운 사람 · 때는 수정아이디 · 수정일에 남는다(지운 시즌은 더 고치지 않는다)',
    created_by: '등록아이디. 만든 관리자의 사번',
    created_at: '등록일. 만든 때',
    updated_by: '수정아이디. 마지막으로 고친 관리자의 사번(마감 · 지우기 · 이 시즌의 올리기 · 조 고치기 · 다시 만들기). 만들 때는 등록아이디와 같다. 자동 마감처럼 시스템이 고치면 `SYSTEM`',
    updated_at: '수정일. 마지막으로 고친 때. 만들 때는 등록일과 같다',
  },
  checks: [
    "REGEXP_LIKE(recruitment_id, '^NGR[0-9]{16}$')",
    'recruitment_year BETWEEN 2000 AND 2100',
    "recruitment_half IN ('H1', 'H2')",
    "status IN ('READY', 'OPEN', 'CLOSED')",
    '(regeneration_scheduled_at IS NULL AND regeneration_requested_at IS NULL AND regeneration_requested_by IS NULL) OR (regeneration_scheduled_at IS NOT NULL AND regeneration_requested_at IS NOT NULL AND regeneration_requested_by IS NOT NULL)',
  ],
  mdExtra: [
    "- **ID 매기기(결정, 2026-12-04 사용자 지시 \"순번 대신 시퀀스, 빈자리는 0으로 채움\")**: `'NGR' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(new_grad_sequence.NEXTVAL, 8, '0')`. 예 `NGR2026120400000001`.",
    '  - 시퀀스는 신입용 공유 시퀀스 `new_grad_sequence`(1 ~ 99,999,999, 1씩, 다 쓰면 1로 돌아감)다. 신입 사전 리포트와 함께 쓴다(`sequences.md`, 결정 2026-12-04 사용자 "신입용 · 경력용 · 질문용 · 공용 시퀀스, 최대 8자리, 순환"). 그래서 번호가 4자리에서 8자리로 늘었다. 4자리로 자르면 공유 시퀀스의 큰 번호가 잘려 겹친다.',
    '  - 시퀀스는 날짜가 바뀌어도 1로 돌아가지 않는다(결정, 2026-12-04 사용자 "이어지게 두어도 상관없어"). 다른 표와 나눠 쓰므로 시즌 ID의 번호는 띄엄띄엄이다. 번호는 겹치지 않게 하는 데만 쓰고 뜻을 두지 않는다.',
    "- **지우지 않은 시즌끼리 이름이 겹치지 않는다**: 함수 유니크 인덱스 `new_grad_recruitment_recruitment_name_unique` `(CASE WHEN is_deleted = 'N' THEN recruitment_name END)`.",
    '- **마감일(`closed_at`)**: 마감한 때가 아니라 **마감일**이다. **그 시즌의 가장 마지막 면접일 다음 날 00:00**이다 **(결정, 2026-12-05 사용자 "1번은 권장대로". 12/04의 "+3일"을 바꿈)**. 면접 일정(지원자 일정 · 면접위원 일정)을 올리거나 조를 고칠 때마다 서버가 다시 계산해 넣는다. 일정이 모두 없어지면 NULL. 상태와 상관없이 채운다.',
    '  - 예: 마지막 면접일이 12/15이면 마감일은 12/16 00:00이다. 12/15 하루는 진행 중이다.',
    '  - 자동 마감: 매일 0시 작업이 마감일이 지금 이하인 진행 중 시즌을 마감으로 바꾼다(수정아이디 `SYSTEM`). 목업의 자동 마감(마지막 면접일 다음 날)과 같다.',
    '  - 면접위원 권한 만료(마지막 면접일 + 3일, `system-db.md` 2절 3번)와는 따로다.',
    '  - 관리자가 직접 마감해도 마감일은 바꾸지 않는다. 누가 마감했는지는 수정아이디 · 수정일에 남는다(마감한 사람 칸 `closed_by` 는 뺐다, 결정 2026-12-04).',
    '  - **다시 열기는 없다(결정 2026-12-04, 2026-12-05 다시 확인)**: 마감한 시즌은 다시 진행 중으로 돌리지 못한다. 마감한 시즌은 보기만 된다. 목업의 다시 열기는 뺀다.',
    '  - **처음 상태는 준비 중(`READY`)**이다. 목업이 처음부터 진행 중으로 만드는 것은 설계에 맞춘다(2026-12-05).',
    '  - 마감 30일 뒤 목록에서 숨기는 날은 `closed_at` 이 아니라 마감한 때(상태가 마감으로 바뀐 줄의 수정일)로 센다. 관리자가 일찍 마감하면 그날부터 센다 **(권장)**.',
    '- 찾기용 인덱스: (`status`, `closed_at`)(자동 마감 작업, 마감 30일 뒤 숨김).',
  ],
  extraSql: [
    "CREATE UNIQUE INDEX new_grad_recruitment_recruitment_name_unique ON new_grad_recruitment (CASE WHEN is_deleted = 'N' THEN recruitment_name END);",
    'CREATE INDEX new_grad_recruitment_status_closed_at_index ON new_grad_recruitment (status, closed_at);',
    "-- ID: 'NGR' || TO_CHAR(SYSDATE, 'YYYYMMDD') || LPAD(new_grad_sequence.NEXTVAL, 8, '0'). 시퀀스는 sequences.sql 이 먼저 만든다",
  ],
  skipped: [],
}
TABLES.unshift(RECRUITMENT)

// 모든 표에 붙는 칸(채용 시즌 표는 빼고)
const head = (t) => t.own ? [] : [
  ['recruitment_id', V(20), 'N', '채용 시즌 → `new_grad_recruitment.recruitment_id`(3.1)', '-'],
  ['applicant_number', V(20), 'N', '접수번호', '접수번호'],
  ...(t.multi ? [['sequence_number', N(10), 'N', t.seqFrom ? `순번(파일의 "${t.seqFrom}")` : '순번(올릴 때 파일의 줄 순서대로 매김)', t.seqFrom || '-']] : []),
  // upload_id(올린 기록 번호)는 뺐다(2026-12-04 사용자: 올릴 때 기존 정보를 다 지우고 다시 넣으므로 필요 없다)
]
// 모든 표의 끝 다섯 칸(2026-12-04 사용자 지시 "모든 테이블에는 삭제유무, 등록아이디, 등록일, 수정아이디, 수정일"). 사용자가 말한 순서대로 둔다.
// 수정아이디 · 수정일도 비워 두지 않는다: 처음 넣을 때 등록아이디 · 등록일과 같은 값, 시스템이 한 일은 사번 대신 SYSTEM(같은 날 사용자 지시)
const tail = () => [
  ['is_deleted', YN, 'N', '삭제 유무. `N` = 쓰는 줄, `Y` = 지운 줄. 넣을 때 `N`(기본값)', '-'],
  ['created_by', V(30), 'N', '등록아이디. 이 줄을 넣은 관리자(올린 사람)의 사번. 시스템이 넣으면 `SYSTEM`', '-'],
  ['created_at', TS, 'N', '등록일. 이 줄을 넣은 때(올린 때)', '-'],
  ['updated_by', V(30), 'N', '수정아이디. 마지막으로 고친 관리자의 사번. 처음 넣을 때는 등록아이디와 같다. 시스템이 고치면 `SYSTEM`', '-'],
  ['updated_at', TS, 'N', '수정일. 마지막으로 고친 때. 처음 넣을 때는 등록일과 같다', '-'],
]
const DEFAULTS = { is_deleted: "'N'" }
const CHECK_DELETED = "is_deleted IN ('Y', 'N')"
const allCols = (t) => [...head(t), ...t.cols, ...tail().map((c) => (t.tailText && t.tailText[c[0]] ? [c[0], c[1], c[2], t.tailText[c[0]], c[4]] : c))]
const pkCols = (t) => t.pk || ['recruitment_id', 'applicant_number', ...(t.multi ? ['sequence_number'] : [])]

// 이름 길이 검사(Oracle 128자)
for (const t of TABLES) {
  for (const n of [t.name, `${t.name}_primary_key`, `${t.name}_recruitment_id_foreign_key`]) if (n.length > 128) throw new Error(`이름이 깁니다: ${n}`)
  const seen = new Set()
  for (const [c] of allCols(t)) { if (seen.has(c)) throw new Error(`${t.name}.${c} 겹침`); seen.add(c) }
}

// ---- 문서 절 ----
const md = []
TABLES.forEach((t, i) => {
  md.push(`### 3.${i + 1} \`${t.name}\` — ${t.title}`, '', t.own ? t.desc : `원본 파일: ${t.file}. ${t.desc}`, '')
  md.push('| 칸 | 형식 | NULL | 뜻 | 원본 항목 |', '|---|---|---|---|---|')
  for (const [c, ty, nl, m, src] of allCols(t)) md.push(`| \`${c}\` | ${ty} | ${nl} | ${m} | ${src} |`)
  md.push('')
  const cons = [`기본 키 (${pkCols(t).map((c) => `\`${c}\``).join(', ')})`, ...[CHECK_DELETED, ...(t.checks || [])].map((c) => `\`CHECK (${c})\``)]
  md.push(`- 제약: ${cons.join(', ')}.`)
  if (t.own) md.push(...t.mdExtra)
  else md.push(`- 외래 키: \`recruitment_id\` → \`new_grad_recruitment.recruitment_id\`.${i > 1 ? ' 접수번호로 신입 지원자 표에는 외래 키를 걸지 않는다(2절 5번).' : ''}`)
  if (t.skipped.length) {
    md.push('- 저장하지 않는 원본 항목:')
    for (const [items, why] of t.skipped) md.push(`  - ${items}: ${WHY[why]}`)
  }
  md.push('')
})
const DOC = path.join(__dirname, '../../docs/20261204/new-grad-db.md')
const BEGIN = '<!-- 표별 칸: tools/db/build-newgrad-20261204.js 가 만든다. 손으로 고치지 않는다 -->'
const END = '<!-- 표별 칸 끝 -->'
let doc = fs.readFileSync(DOC, 'utf8').replace(/\r\n/g, '\n')
const a = doc.indexOf(BEGIN), b = doc.indexOf(END)
if (a < 0 || b < a) throw new Error('문서에 표시가 없습니다')
doc = doc.slice(0, a + BEGIN.length) + '\n\n' + md.join('\n') + '\n' + doc.slice(b)
fs.writeFileSync(DOC, doc)

// ---- 생성 스크립트 ----
const sql = [
  '-- 새 구상(docs/20261204/new-grad-db.md)의 채용 시즌 표와 신입 지원자 표 9개. Oracle 19c.',
  '-- tools/db/build-newgrad-20261204.js 가 만든다. 손으로 고치지 않는다.',
  '-- 지원자 파일을 올린 기록 표(new_grad_applicant_upload)는 두지 않는다(2026-12-04).',
  '',
]
for (const t of TABLES) {
  const cols = allCols(t)
  const w = Math.max(...cols.map(([c]) => c.length))
  sql.push(`-- ${t.title}`, `CREATE TABLE ${t.name} (`)
  const lines = cols.map(([c, ty, nl]) => `  ${c.padEnd(w)} ${ty}${DEFAULTS[c] ? ` DEFAULT ${DEFAULTS[c]}` : ''}${nl === 'N' ? ' NOT NULL' : ''}`)
  lines.push(`  CONSTRAINT ${t.name}_primary_key PRIMARY KEY (${pkCols(t).join(', ')})`)
  ;[CHECK_DELETED, ...(t.checks || [])].forEach((c, k) => lines.push(`  CONSTRAINT ${t.name}_check_${k + 1} CHECK (${c})`))
  sql.push(lines.join(',\n'), ');')
  sql.push(`COMMENT ON TABLE ${t.name} IS '${t.title}';`)
  for (const [c, , , m] of cols) sql.push(`COMMENT ON COLUMN ${t.name}.${c} IS '${m.replace(/`/g, '').replace(/'/g, "''")}';`)
  if (t.own) { sql.push(...t.extraSql, ''); continue }
  sql.push(`ALTER TABLE ${t.name} ADD CONSTRAINT ${t.name}_recruitment_id_foreign_key FOREIGN KEY (recruitment_id) REFERENCES new_grad_recruitment(recruitment_id);`)
  sql.push('')
}
fs.writeFileSync(path.join(__dirname, '../../docs/20261204/new-grad-db.sql'), sql.join('\n'))
console.log(TABLES.map((t) => `${t.name} ${allCols(t).length}칸`).join('\n'))

// 질문 유형의 대상 조건(말로 적은 것)을 "AI가 해석한 기준"으로 바꾸는 흉내.
// 실제로는 서버가 LLM에 대상 조건과 지원자 DB 구조를 주고, 볼 지원자 정보 · 항목 · 조건 · 판단 방식을 받아 온다.
// 목업은 대상 조건에 들어 있는 낱말로 지원자 정보를 고른다(아래 HINTS). 같은 말을 넣으면 늘 같은 해석이 나온다.
// 지원자 정보와 항목의 키는 지원자 DB 구조의 이름이다(features/agent/applicant-sources.js. 실제로는 서버가 가진 것).
import { fieldName, sourceFields, sourceName } from '@/features/agent/applicant-sources.js'

// [낱말, 지원자 정보, 먼저 고르는 항목]. 위에서부터 먼저 맞는 것 하나를 쓴다
const HINTS = {
  NEW_GRAD: [
    [/학점|평점|GPA/i, 'applicant_education', ['gpa_converted']],
    [/석사|박사|논문|대학원|지도교수/, 'applicant_education', ['edu_level', 'grad_detail_major', 'grad_thesis_title']],
    [/휴학|중퇴|편입|졸업/, 'applicant_education', ['graduation_status', 'academic_note']],
    [/과목|수강/, 'applicant_course', ['course_name', 'grade']],
    [/어학|토익|TOEIC|OPIc|오픽|토플|영어/i, 'applicant_certificate', ['cert_name', 'cert_grade', 'score']],
    [/자격/, 'applicant_certificate', ['cert_name', 'cert_grade']],
    [/수상|입상|대회|상을/, 'applicant_award', ['award_name', 'award_detail']],
    [/인턴/, 'applicant_career', ['is_intern', 'company_name', 'career_detail']],
    [/활동|동아리|공모전|프로젝트|리더|회장|팀장|대표|봉사/, 'applicant_activity', ['activity_type', 'activity_name', 'activity_detail']],
    [/경력|근무|회사|직장/, 'applicant_career', ['company_name', 'job_duty', 'career_detail']],
    [/에세이|지원 ?동기|자기 ?소개/, 'applicant_essay', ['essay_topic1', 'essay1']],
    [/병역|군 ?복무|전역/, 'applicant', ['military_status', 'discharge_type']],
    [/존경/, 'applicant', ['respected_person', 'respected_reason']],
    [/취미|특기/, 'applicant', ['hobby_skill']],
    [/전공/, 'applicant_education', ['major_field', 'major_name']],
    [/직군|직무|지원 ?부문/, 'applicant', ['apply_division', 'job_category']],
  ],
  EXPERIENCED: [
    [/이직|재직|근속|퇴사|입사/, 'exp_work_career', ['company_name', 'join_date', 'leave_date']],
    [/연구|논문|특허|과제/, 'exp_research_career', ['research_title', 'research_detail']],
    [/어학|토익|TOEIC|OPIc|오픽|영어|자격/i, 'exp_language_cert', ['cert_name', 'grade_score']],
    [/학위|박사|석사|전공|졸업|지도교수|연구실/, 'exp_education', ['edu_level', 'major_name', 'graduation_status']],
    [/경력|근무|회사|직장|담당|직책|직무|업무/, 'exp_work_career', ['company_name', 'job_duty', 'responsibilities']],
    [/면담|활동/, 'exp_activity', ['activity_type', 'activity_name', 'activity_detail']],
    [/첨부|포트폴리오|이력서|문서/, 'exp_attachment', ['doc_type', 'content']],
    [/병역/, 'exp_applicant', ['military_status', 'military_period']],
    [/국적|해외/, 'exp_applicant', ['nationality']],
  ],
}

/** 판단 방식: 값으로 계산(CALC)인지, 적힌 내용을 읽고 판단(READ)인지 */
const modeOf = (text) => (/[0-9]|이상|이하|미만|초과|비어 있|적혀 있|가운데 하나/.test(text) && !/내용|다룬|드러나|언급|관련/.test(text) ? 'CALC' : 'READ')

/** 해석 문장: 어느 지원자 정보의 어느 항목에서 무엇을 보는지 풀어 쓴다 */
export function describeInterpretation(conditionMode, conditions, mode) {
  const lines = conditions.map((c) => `${sourceName(c.source)}의 ${c.fields.map((k) => fieldName(c.source, k)).join(', ')}에서 ‘${c.condition}’에 맞는지 봅니다.`)
  if (conditions.length > 1) lines.push(conditionMode === 'OR' ? '이 가운데 하나라도 맞으면 해당으로 봅니다.' : '모두 맞아야 해당으로 봅니다.')
  lines.push(mode === 'CALC' ? '값을 계산해 판단합니다.' : '적힌 내용을 읽고 판단합니다.')
  return lines.join(' ')
}

/** 견본 질문 유형에 해석을 붙인다: 이미 정해 둔 조건이 그대로 해석 결과다 */
export function seedInterpretation(seed) {
  const mode = seed.conditions.every((c) => modeOf(c.condition) === 'CALC') ? 'CALC' : 'READ'
  return {
    // 대상 조건은 설명("…한 사람")을 지원자를 가리키는 말로 바꿔 쓴다
    rule: /사람$/.test(seed.description) ? seed.description.replace(/사람$/, '지원자') : `${seed.description}에 해당하는 지원자`,
    interpretation: { text: describeInterpretation(seed.conditionMode, seed.conditions, mode), mode, edited: false },
  }
}

/** 대상 조건을 해석한다. 맞는 지원자 정보를 찾지 못하면 conditions 가 빈 배열이다 */
export function interpretRule(track, ruleText) {
  const rule = String(ruleText || '').trim()
  const hints = HINTS[track] || []
  const conditionMode = /이거나|또는|혹은/.test(rule) ? 'OR' : 'AND'
  // "…인 지원자"는 조건만 남긴다. 그 밖에는 적은 말을 그대로 조건으로 쓴다
  const clauses = rule.split(/\s*(?:이고|이면서|그리고|이거나|또는|혹은)\s+|\s*,\s*/).map((s) => s.trim().replace(/인\s*(?:지원자|사람)$/, '')).filter(Boolean)
  const conditions = []
  clauses.forEach((clause) => {
    const hit = hints.find(([re]) => re.test(clause))
    if (!hit) {
      // 낱말을 찾지 못한 마디는 앞 조건에 이어 붙인다
      if (conditions.length) conditions[conditions.length - 1].condition += `, ${clause}`
      return
    }
    const [, source, first] = hit
    // 그 지원자 정보의 항목 이름이 마디에 들어 있으면 그 항목도 함께 본다
    const named = sourceFields(source).filter((f) => f.name.length >= 2 && clause.replace(/\s/g, '').includes(f.name)).map((f) => f.key)
    const fields = [...new Set([...first, ...named])]
    const same = conditions.find((c) => c.source === source)
    if (same) {
      same.fields = [...new Set([...same.fields, ...fields])]
      same.condition += `, ${clause}`
    } else conditions.push({ source, fields, condition: clause })
  })
  if (!conditions.length) return { rule, text: '', mode: 'READ', conditionMode, conditions: [] }
  const mode = modeOf(rule)
  return { rule, text: describeInterpretation(conditionMode, conditions, mode), mode, conditionMode, conditions }
}

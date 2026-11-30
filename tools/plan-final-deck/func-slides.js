// 최종 기획서 5번 "기능 정의" 미리 보기
const path = require('path');
const D = require(process.env.DS_DECK_LIB);
const d = D.createDeck({ title: '미리 보기' });
const { C, X0, XW, TOP } = d;
// 2026-11-30: 개발팀 v2 화면을 가져온 목업(87531c2)에서 다시 찍은 캡처. 질문 창 시안 단추는 가리고 찍음
const IMG = (n) => path.join('C:/dev/interview/tools/plan-final-deck/img', 'crop_' + n + '.png');
const P = 'AI 면접 지원 플랫폼 — ';
const G = '05. 기능 정의';
d.cover({ title: '미리 보기', subtitle: '', date: '' });

// 5-1 정보 구조도
{
  const s = d.slide({ title: P + '정보 구조도', lead: ['관리자와 면접위원은 같은 사이트에 사내 계정으로 로그인하고 —', '역할에 따라 다른 메뉴를 봄'], group: G, section: '5.1 정보 구조도' });
  d.box(s, X0, TOP + 0.03, XW, 0.45, C.ink, C.ink, 'DSInterview · 사내 SSO 로그인', { color: C.white, bold: true, fs: 12 });
  const top = TOP + 0.65;
  const admin = [
    ['신입', ['지원자 · 질문', '면접 일정']],
    ['경력', ['지원자 · 질문', '면접 일정', '면접 평가']],
    ['에이전트 관리', ['구분 · 유형', '→ 면접 종류', '   → 질문 준비', '   → 꼬리 질문 추천', '   → 리포트 작성']],
    ['페르소나', ['페르소나 목록']],
    ['시스템 관리', ['사용자와 권한', 'AI 모델', '시스템 상태', '질문 은행']],
  ];
  const iv = [
    ['신입', ['내 조', '→ 조 면접']],
    ['경력', ['내 면접', '→ 사전 리포트', '→ 면접 방', '→ 면접 후']],
  ];
  const g = 0.1, aw = 8.25, iw = XW - aw - 0.25;
  d.box(s, X0, top, aw, 0.42, C.gold, C.gold, '관리자 화면', { color: C.white, bold: true, fs: 12 });
  d.box(s, X0 + aw + 0.25, top, iw, 0.42, C.iv, C.iv, '면접위원 화면', { color: C.white, bold: true, fs: 12 });
  const col = (list, x0, w0, tone) => {
    const n = list.length, cw = (w0 - (n - 1) * g) / n;
    list.forEach(([m, items], i) => {
      const x = x0 + i * (cw + g);
      d.box(s, x, top + 0.55, cw, 0.5, C[tone + 'L'], C[tone + 'B'], m, { bold: true, color: C[tone], fs: 11 });
      d.box(s, x, top + 1.15, cw, 2.05, C.white, C.line,
        items.map((t, k) => ({ text: t, options: { fontSize: 10, color: t.trim().startsWith('→') ? C.sub : C.ink, breakLine: k < items.length - 1, paraSpaceAfter: 4 } })),
        { raw: { align: 'left', valign: 'top' }, m: 8 });
    });
  };
  col(admin, X0, aw, 'gold');
  col(iv, X0 + aw + 0.25, iw, 'iv');
  d.text(s, '면접 AI 사용 여부가 N인 에이전트는 꼬리 질문 추천 · 리포트 작성 탭이 없음', X0, top + 3.35, XW, 0.3, { fs: 9.5, color: C.sub });
}

// 5-2 관리자 기능
{
  const s = d.slide({ title: P + '주요 기능 (관리자)', lead: ['담당자는 지원자 데이터를 넣고 결과를 확인하며 —', '질문의 기준과 말투를 에이전트 · 페르소나로 정함'], group: G, section: '5.2 관리자 기능' });
  d.table(s, ['메뉴', '기능', '하는 일'], [
    ['신입', '지원자 · 질문', '엑셀 8종 업로드(유형 선택) → 지원자 목록, 질문 생성 결과 확인 · 실패분 재생성(즉시 · 예약), 질문 엑셀 다운로드'],
    ['', '면접 일정', '일정 엑셀 2종 업로드 → 조 생성, 조의 면접위원 · 지원자 편집(동시 편집 충돌 방지), 목록 · 카드 · 현황판'],
    ['경력', '지원자 · 질문', '채용 시스템 연동(연동 즉시 질문 생성), 첨부파일 추출 결과 확인 · 다시 추출, 질문 생성 결과 확인'],
    ['', '면접 일정 · 면접 평가', '연동한 일정 조회, 면접 후 AI 리포트와 면접위원별 메일 발송 상태 조회'],
    ['에이전트 관리', '질문 준비 · 꼬리 질문\n추천 · 리포트 작성', '유형마다 면접 종류를 더하고 지우며, 면접 종류마다 질문 유형 · 대상 조건 · 대체 질문 · 최대 질문 수 ·\n기본 페르소나, 꼬리 질문 추천 방식, 리포트 항목을 정함'],
    ['페르소나', '페르소나 관리', '질문 말투(예: 기술 심층형)를 더하고 고치고 끔'],
    ['시스템 관리', '사용자 · AI · 질문 은행', '관리자 추가 · 역할, 면접위원 권한 조회, AI 모델 상태 조회, 시스템 상태 · 야간 배치 현황, 질문 은행'],
  ], [1.8, 2.5, XW - 4.3], TOP + 0.03, { rowH: [0.42, 0.62, 0.55, 0.62, 0.55, 0.72, 0.5, 0.55], fs: 10.5 });
}

// 5-3 면접위원 · AI 기능
{
  const s = d.slide({ title: P + '주요 기능 (면접위원 · AI)', lead: ['면접위원은 준비된 사전 리포트와 질문으로 면접을 보고 —', 'AI는 질문 생성 · STT · 꼬리 질문 추천 · 리포트를 맡음'], group: G, section: '5.3 면접위원 · AI 기능' });
  d.table(s, ['화면 · AI', '기능', '하는 일'], [
    ['신입 > 조 면접', '사전 리포트 · 질문', '조의 지원자를 이름 탭으로 골라 보고, PiP 질문 창을 띄움. 페르소나 · 이유로 내 질문을 다시 만듦'],
    ['경력 > 사전 리포트', '면접 전 준비', '맡은 면접의 사전 리포트와 질문을 보고, 면접 방을 시작하기 전까지 내 질문을 다시 만듦'],
    ['경력 > 면접 방', '실시간 지원', 'Knox 미팅 화상 연동. 실시간 STT, 질문 매칭, 꼬리 질문 추천 · 채택, 내 메모'],
    ['경력 > 면접 후', 'AI 리포트', '리포트 항목별 정리(평가 지원)와 메일 발송 상태를 봄'],
    ['AI · 면접 전', '사전 리포트 · 질문', '지원자 정보와 질문 유형으로 요약 · 확인할 점 · 질문 · 예상 꼬리 질문. 못 만들면 대체 질문'],
    ['AI · 면접 전 (경력)', '첨부파일 추출', '원본 파일 텍스트 추출(워드 · PPT · PDF), 이미지 · 스캔 PDF는 OCR'],
    ['AI · 면접 중 (경력)', 'STT · 추천', 'Knox 미팅 음성 STT, 질문 매칭, 답변 종료 감지 후 꼬리 질문 추천'],
    ['AI · 면접 후 (경력)', 'AI 리포트', '실시간 전사로 초안, 사후 STT로 보정본 생성. 리포트 항목별 근거 정리, 점수 · 합격 여부 없음'],
  ], [2.2, 2.0, XW - 4.2], TOP + 0.03, { rowH: [0.42, 0.6, 0.55, 0.55, 0.5, 0.6, 0.55, 0.55, 0.6], fs: 10.5 });
}

// 5-4 · 5-5 주요 화면
function screens(title, section, lead, items) {
  const s = d.slide({ title: P + title, lead, group: G, section });
  const g = 0.25, w = (XW - g) / 2, h = w / 1.6, y = TOP + 0.03;
  items.forEach(([img, cap, desc], i) => {
    const x = X0 + i * (w + g);
    d.box(s, x - 0.01, y - 0.01, w + 0.02, h + 0.02, C.white, C.line, null, { rect: true });
    s.addImage({ path: IMG(img), x, y, w, h });
    d.text(s, cap, x, y + h + 0.1, w, 0.3, { fs: 11.5, bold: true, color: C.navy });
    s.addText(d.lines(desc, { fs: 10.5 }), { x, y: y + h + 0.42, w, h: 0.75, valign: 'top', margin: 0, isTextBox: true });
  });
}
screens('주요 화면 (관리자)', '5.4 관리자 화면', ['목업 화면 그대로 —', '실제 개발은 이 화면 구성을 옮김'], [
  ['43-applicants', '신입 > 지원자 · 질문', ['지원자 목록에 면접 종류마다 질문 생성 결과가 보이고,', '확인이 필요한 지원자만 지금 바로 · 시각 예약으로 다시 만듦']],
  ['61b-prep', '에이전트 관리 > 질문 준비', ['면접 종류마다 질문 유형을 우선순위대로 두고,', '최대 질문 수 · 예상 꼬리 질문 수 · 기본 페르소나를 정함']],
]);
screens('주요 화면 (면접위원)', '5.5 면접위원 화면', ['목업 화면 그대로 —', '신입은 조 면접, 경력은 면접 방이 중심'], [
  ['44-group', '신입 > 조 면접', ['지원자를 이름 탭으로 골라 왼쪽 사전 리포트와', '오른쪽 질문 · 예상 꼬리 질문을 봄']],
  ['53b-room-live', '경력 > 면접 방', ['Knox 미팅 음성을 실시간 STT로 받아 질문을 매칭하고,', '답변이 끝나면 꼬리 질문을 추천함']],
]);
d.save();

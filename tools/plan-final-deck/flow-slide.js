// 최종 기획서 4번 "서비스 흐름" 고친 안 미리 보기
const D = require(process.env.DS_DECK_LIB);
const d = D.createDeck({ title: '미리 보기' });
const { C, X0, XW, TOP } = d;
d.cover({ title: '미리 보기', subtitle: '', date: '' });
{
  const s = d.slide({ title: 'AI 면접 지원 플랫폼 — 서비스 흐름', lead: ['담당자는 자료를 올리고 결과만 확인하고 —', '나머지는 시스템과 면접위원이 이어 받음'],
    group: '04. 서비스 흐름', section: '4.1 신입 · 경력 흐름' });
  const leg = [['관리자 (채용 담당자)', 'gold'], ['시스템 자동 처리', 'navy'], ['면접위원', 'iv']];
  // 면접위원 칸은 연한 바탕이 관리자 칸(연한 노랑)과 비슷해 보여, 테두리를 진한 주황으로 굵게 (2026-11-30 사용자 지시)
  const BD = (tone) => (tone === 'iv' ? C.iv : C[tone + 'B']);
  const LW = (tone) => (tone === 'iv' ? 1.75 : undefined);
  leg.forEach(([t, tone], i) => {
    const x = X0 + i * 2.6;
    d.box(s, x, TOP + 0.06, 0.42, 0.28, C[tone + 'L'], BD(tone), null, { r: 0.04, lw: LW(tone) });
    d.text(s, t, x + 0.52, TOP + 0.05, 2.1, 0.3, { fs: 10.5, bold: true, color: C[tone] });
  });
  const lw = 1.1, sx = X0 + lw + 0.15, avail = XW - lw - 0.15, g = 0.22;
  const lanes = [
    ['신입', [['gold', ['지원자 엑셀', '업로드']], ['gold', ['일정 엑셀', '업로드']], ['navy', ['조 · 면접위원', '권한 생성']], ['navy', ['(야간 배치)', '사전 리포트 ·', '질문 생성']], ['gold', ['결과 확인 ·', '확인 필요만', '다시 만들기']], ['iv', ['조 면접']]]],
    ['경력', [['gold', ['지원자 정보', '가져오기'], ['채용 시스템 연동']], ['navy', ['첨부파일', '텍스트 추출']], ['navy', ['사전 리포트', '· 질문', '생성']], ['iv', ['면접 전 확인', '· 다시', '만들기']], ['iv', ['면접 방', '(Knox 미팅)'], ['실시간 STT ·', '꼬리 질문 추천']], ['navy', ['AI 리포트', '(평가 지원)', '· 메일']], ['gold', ['발송 상태', '확인']]]],
  ];
  lanes.forEach(([name, steps], li) => {
    const y = TOP + 0.6 + li * 2.0, h = 1.7;
    d.box(s, X0, y, lw, h, C.navy, C.navy, name, { color: C.white, bold: true, fs: 14 });
    const n = steps.length, w = (avail - (n - 1) * g) / n;
    steps.forEach(([tone, ls, note], i) => {
      const x = sx + i * (w + g);
      const runs = d.lines(ls, { fs: 11, bold: true, color: C[tone] });
      if (note) { runs[runs.length - 1].options.breakLine = true; d.lines(note, { fs: 9.5, color: C.navy }).forEach(r => runs.push(r)); }
      d.box(s, x, y, w, h, C[tone + 'L'], BD(tone), runs, { raw: { align: 'center', valign: 'middle' }, m: 3, lw: LW(tone) });
      if (i < n - 1) d.arrow(s, x + w + 0.02, y + h / 2, x + w + g - 0.02, y + h / 2);
    });
  });
  // 5페이지(사용자)와 같은 마무리: 상자 대신 아래 한 줄 글 (2026-11-30 사용자 지시 "5페이지랑 디자인 맞추자")
  s.addText([{ text: '담당자가 손대는 단계(노란 칸): ', options: { bold: true, fontSize: 10.5, color: C.gold } },
    { text: '신입 3개 · 경력 2개. 나머지는 시스템과 면접위원이 이어 받음', options: { fontSize: 10.5, color: C.ink } }],
    { x: X0, y: TOP + 4.6, w: XW, h: 0.3, margin: 0, valign: 'middle', isTextBox: true });
}
d.save();

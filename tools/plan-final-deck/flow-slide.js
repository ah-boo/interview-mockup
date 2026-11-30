// 최종 기획서 4번 "서비스 흐름" 고친 안 미리 보기
const D = require(process.env.DS_DECK_LIB);
const d = D.createDeck({ title: '미리 보기' });
const { C, X0, XW, TOP } = d;
d.cover({ title: '미리 보기', subtitle: '', date: '' });
{
  const s = d.slide({ title: 'AI 면접 지원 플랫폼 — 서비스 흐름', lead: ['담당자는 자료를 올리고 결과만 확인하고 —', '나머지는 시스템과 면접위원이 이어 받음'],
    group: '04. 서비스 흐름', section: '4.1 신입 · 경력 흐름' });
  const leg = [['관리자 (채용 담당자)', 'gold'], ['시스템 자동 처리', 'navy'], ['면접위원', 'iv']];
  leg.forEach(([t, tone], i) => {
    const x = X0 + i * 2.6;
    d.box(s, x, TOP + 0.08, 0.32, 0.24, C[tone], C[tone], null, { r: 0.04 });
    d.text(s, t, x + 0.42, TOP + 0.05, 2.1, 0.3, { fs: 10.5 });
  });
  const lw = 1.1, sx = X0 + lw + 0.15, avail = XW - lw - 0.15, g = 0.22;
  const lanes = [
    ['신입', [['gold', ['지원자 엑셀', '업로드']], ['gold', ['일정 엑셀', '업로드']], ['navy', ['조 · 면접위원', '권한 생성']], ['navy', ['(야간 배치)', '사전 리포트 ·', '질문 생성']], ['gold', ['결과 확인 ·', '실패만 다시', '만들기']], ['iv', ['조 면접']]]],
    ['경력', [['gold', ['채용 시스템', '연동']], ['navy', ['첨부파일', '텍스트 추출']], ['navy', ['사전 리포트', '· 질문', '생성']], ['iv', ['면접 전 확인', '· 다시', '만들기']], ['iv', ['면접 방', '(Knox 미팅)'], ['실시간 STT ·', '꼬리 질문 추천']], ['navy', ['AI 리포트', '(평가 지원)', '· 메일']], ['gold', ['발송 상태', '확인']]]],
  ];
  lanes.forEach(([name, steps], li) => {
    const y = TOP + 0.6 + li * 2.0, h = 1.7;
    d.box(s, X0, y, lw, h, C.ink, C.ink, name, { color: C.white, bold: true, fs: 14 });
    const n = steps.length, w = (avail - (n - 1) * g) / n;
    steps.forEach(([tone, ls, note], i) => {
      const x = sx + i * (w + g);
      const runs = d.lines(ls, { fs: 11, bold: true, color: C[tone] });
      if (note) { runs[runs.length - 1].options.breakLine = true; d.lines(note, { fs: 9.5, color: C.navy }).forEach(r => runs.push(r)); }
      d.box(s, x, y, w, h, C[tone + 'L'], C[tone + 'B'], runs, { raw: { align: 'center', valign: 'middle' }, m: 3 });
      if (i < n - 1) d.arrow(s, x + w + 0.02, y + h / 2, x + w + g - 0.02, y + h / 2);
    });
  });
  d.box(s, X0, TOP + 4.6, XW, 0.55, C.goldL, C.goldB,
    [{ text: '담당자가 손대는 단계(노란 칸): ', options: { bold: true, fontSize: 11, color: C.gold } },
     { text: '신입 3개 · 경력 2개. 나머지는 시스템과 면접위원이 이어 받음', options: { fontSize: 11, color: C.ink } }],
    { raw: { align: 'left', valign: 'middle' }, m: 10 });
}
d.save();

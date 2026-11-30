// 최종 기획서 전체 덱. 장 스크립트(각각 따로 미리 보기로도 돈다)를 순서대로 이어 붙여 한 덱으로 만든다.
//   python <ds-plan-deck>/scripts/build.py deck.js out.pptx
// 각 장 스크립트의 머리(require · createDeck · cover · save) 줄은 빼고 본문만 실행한다.
const fs = require('fs');
const path = require('path');
const D = require(process.env.DS_DECK_LIB);
const d = D.createDeck({ title: 'AI 면접 지원 플랫폼 최종 기획서' });
const { C, X0, XW, TOP } = d;
d.cover({ title: 'AI 면접 지원 플랫폼 최종 기획서', subtitle: '완성품 · 범위 · 규칙 · 구성 · 일정', date: '2026.11.30',
  notes: '최종 기획서입니다. 4차 미팅과 목업, PoC(개발 v2 저장소, 2026-11-30)를 기준으로 완성품의 범위 · 규칙 · 구성 · 일정을 정리했습니다.' });

const PARTS = ['part-a.js', 'flow-slide.js', 'func-slides.js', 'rules-slides.js', 'data-slide.js', 'nfr-slide.js', 'arch-slides.js', 'part-b.js'];
const SKIP = [/require\(process\.env\.DS_DECK_LIB\)/, /D\.createDeck\(/, /^\s*const \{ C, X0, XW, TOP \} = d;/, /^\s*d\.cover\(/, /^\s*d\.save\(\);/];
for (const f of PARTS) {
  const body = fs.readFileSync(path.join(__dirname, f), 'utf8').split(/\r?\n/).filter((l) => !SKIP.some((r) => r.test(l))).join('\n');
  new Function('d', 'D', 'C', 'X0', 'XW', 'TOP', 'require', '__dirname', body)(d, D, C, X0, XW, TOP, require, __dirname);
}
d.save();

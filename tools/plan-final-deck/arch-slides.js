// 최종 기획서 9번 "시스템 구성" — PoC(interview-*-v2, 2026-11-30) 실제 구조 기준
const D = require(process.env.DS_DECK_LIB);
const d = D.createDeck({ title: '미리 보기' });
const { C, X0, XW, TOP } = d;
d.cover({ title: '미리 보기', subtitle: '', date: '' });
(() => {
  const G = '09. 시스템 구성';
  const P = 'AI 면접 지원 플랫폼 — ';
  const chip = (s, t, x, y, w, h) => d.box(s, x, y, w, h, C.white, C.navyB, d.lines(t, { fs: 9.5, color: C.ink }), { raw: { align: 'center', valign: 'middle' }, m: 3, r: 0.05 });
  const head = (s, t, sub, x, y, w) => s.addText([{ text: t + '  ', options: { bold: true, fontSize: 11, color: C.navy } }, { text: sub, options: { fontSize: 9.5, color: C.sub } }],
    { x, y, w, h: 0.3, margin: 0, valign: 'middle', isTextBox: true });
  const num = (s, n, x, y) => d.badge(s, n, x, y, C.navy, 0.28);

  // ---------- 9.1 구성도 ----------
  {
    const s = d.slide({ title: P + '시스템 구성도', lead: ['화면 · 백엔드 · AI 서버 세 서비스로 나누고 —', 'DB는 백엔드만, AI 호출은 AI 서버만 맡아 사내 시스템은 어댑터로 연동함'], group: G, section: '9.1 시스템 구성도' });
    const cx = X0, cw = 1.75, ax = cx + cw + 0.8, aw = 5.55, ex = ax + aw + 0.5, ew = X0 + XW - ex;
    const yA = TOP + 0.95, hA = 1.4, yR = yA + hA + 0.1, hR = 0.6, yB = yR + hR + 0.1, hB = 1.4, yO = yB + hB + 0.08, hO = 0.36;
    // 머리
    d.box(s, cx, TOP + 0.05, cw, 0.32, C.ink, C.ink, 'Client', { color: C.white, bold: true, fs: 10.5, r: 0.04 });
    d.box(s, ax - 0.1, TOP + 0.05, aw + 0.2, yO + hO + 0.08 - (TOP + 0.05), C.white, C.navyB, null, { dash: true, r: 0.04 });
    d.box(s, ax - 0.1, TOP + 0.05, aw + 0.2, 0.32, C.navy, C.navy, 'DSInterview — 개발 범위', { color: C.white, bold: true, fs: 10.5, r: 0.04 });
    d.box(s, ex, TOP + 0.05, ew, 0.32, C.sub, C.sub, '사내 시스템 (연동)', { color: C.white, bold: true, fs: 10.5, r: 0.04 });
    // 클라이언트
    d.box(s, cx, yA, cw, yB + hB - yA, C.white, C.line, null, { r: 0.05 });
    d.box(s, cx + 0.08, yA + 0.08, cw - 0.16, hA + 0.3, C.ivL, C.ivB, [{ text: '면접위원', options: { bold: true, fontSize: 11, color: C.iv, breakLine: true } }, ...d.lines(['브라우저 · Vue 3 SPA', 'PiP 질문 창', '음성 단말 1대'], { fs: 9.5, color: C.sub })]);
    d.box(s, cx + 0.08, yB + 0.1, cw - 0.16, hB - 0.2, C.goldL, C.goldB, [{ text: '관리자', options: { bold: true, fontSize: 11, color: C.gold, breakLine: true } }, ...d.lines(['브라우저 · Vue 3 SPA'], { fs: 9.5, color: C.sub })]);
    // Frontend
    d.box(s, ax, TOP + 0.47, aw, 0.38, C.navyL, C.navyB, [{ text: 'Frontend  ', options: { bold: true, fontSize: 10.5, color: C.navy } }, { text: 'Vue 3 · Vite 4 · Tailwind 3 · Pinia', options: { fontSize: 9.5, color: C.sub } }], { raw: { align: 'left', valign: 'middle' }, m: 8 });
    // AI 서버
    const mw = (aw - 0.2 - 2 * 0.08) / 3, mh = 0.45;
    d.box(s, ax, yA, aw, hA, C.navyL, C.navyB, null, {});
    head(s, 'AI Agent', 'Python 3.12 · FastAPI · LangGraph', ax + 0.1, yA + 0.04, aw - 0.2);
    [['생성 그래프', '사전 리포트 · 질문'], ['실시간 파이프라인', 'STT · 화자 판정 · 매칭'], ['꼬리 질문 그래프', '추천 · 중복 · 금지 검사'], ['리포트 그래프', '초안 → 보정본'], ['면접 방', 'WebSocket 세션'], ['Provider 어댑터', 'LLM · STT · 대체 모델']]
      .forEach((t, i) => chip(s, t, ax + 0.1 + (i % 3) * (mw + 0.08), yA + 0.38 + Math.floor(i / 3) * (mh + 0.06), mw, mh));
    // 가운데 줄: 내부 REST + Redis
    const rw = 2.5, rx = ax + aw - rw;
    d.arrow(s, ax + 1.0, yA + hA + 0.03, ax + 1.0, yB - 0.03, C.navy, { both: true });
    num(s, 3, ax + 1.12, yR + 0.16);
    s.addText(d.lines(['내부 REST', 'X-Internal-Key'], { fs: 9.5, color: C.navy }), { x: ax + 1.45, y: yR, w: 1.3, h: hR, margin: 0, valign: 'middle', isTextBox: true });
    d.box(s, rx, yR, rw, hR, C.white, C.navyB, [{ text: 'Redis  ', options: { bold: true, fontSize: 10.5, color: C.navy } }, { text: '방 상태 · 이벤트 버스 · 토큰', options: { fontSize: 9.5, color: C.sub } }], { raw: { align: 'center', valign: 'middle' }, m: 4 });
    num(s, 5, rx - 0.14, yR - 0.1);
    // 백엔드
    d.box(s, ax, yB, aw, hB, C.navyL, C.navyB, null, {});
    head(s, 'Backend API', 'Java 8 · Spring Boot 2.7.5 · JPA', ax + 0.1, yB + 0.04, aw - 0.2);
    [['인증 · 권한', 'JWT · 면접위원 권한'], ['신입 · 경력', '엑셀 · 연동 · 일정'], ['에이전트 관리', '질문 · 꼬리 · 리포트 설정'], ['AI 작업 관리', '비동기 실행 · 상태'], ['스케줄러', '야간 배치 · 메일 · 복구'], ['연동 어댑터', 'SSO · DB · 채용 · OCR']]
      .forEach((t, i) => chip(s, t, ax + 0.1 + (i % 3) * (mw + 0.08), yB + 0.38 + Math.floor(i / 3) * (mh + 0.06), mw, mh));
    // Oracle
    d.box(s, ax, yO, aw, hO, C.white, C.navyB, [{ text: 'Oracle  ', options: { bold: true, fontSize: 10.5, color: C.navy } }, { text: '업무 데이터 · 이력 (백엔드만 접근)', options: { fontSize: 9.5, color: C.sub } }], { raw: { align: 'center', valign: 'middle' }, m: 4 });
    num(s, 4, ax + aw + 0.08, yO + 0.04);
    // 클라이언트 → 서비스
    d.arrow(s, cx + cw + 0.03, yA + hA / 2, ax - 0.03, yA + hA / 2, C.faint, { both: true });
    d.arrow(s, cx + cw + 0.03, yB + hB / 2, ax - 0.03, yB + hB / 2, C.faint, { both: true });
    num(s, 2, cx + cw + 0.26, yA + hA / 2 - 0.42); d.text(s, 'WSS', cx + cw, yA + hA / 2 + 0.06, 0.8, 0.26, { fs: 9.5, color: C.sub, align: 'center' });
    num(s, 1, cx + cw + 0.26, yB + hB / 2 - 0.42); d.text(s, 'REST', cx + cw, yB + hB / 2 + 0.06, 0.8, 0.26, { fs: 9.5, color: C.sub, align: 'center' });
    // 사내 시스템
    const ext = (list, y0, h) => { const n = list.length, g = 0.06, eh = (h - (n - 1) * g) / n;
      list.forEach(([t, sub], i) => d.box(s, ex, y0 + i * (eh + g), ew, eh, C.soft, C.line, [{ text: t + '  ', options: { bold: true, fontSize: 10, color: C.ink } }, { text: sub, options: { fontSize: 9.5, color: C.sub } }], { raw: { align: 'left', valign: 'middle' }, m: 6, r: 0.04 })); };
    // 2026-11-30 PoC 재점검: OCR(첨부파일 추출)은 백엔드가 맡고, 메일은 Knox 메일. Knox 미팅은 화상 연동 API 확인 중
    ext([['사내 LLM', 'DS API Hub · 주 모델 + 대체'], ['사내 Whisper', 'large-v3 · STT'], ['Knox 미팅', '화상 면접 음성 · API 확인 필요']], yA, hA);
    ext([['사내 SSO', '로그인'], ['면접위원 DB', '사번 · 부서 · 메일'], ['글로벌 채용 시스템', '경력 지원자 · 일정'], ['OCR', '첨부파일 추출 · 확인 필요'], ['Knox 메일', 'AI 리포트 발송']], yB, hB);
    d.arrow(s, ax + aw + 0.03, yA + hA / 2, ex - 0.03, yA + hA / 2, C.faint, { both: true });
    d.arrow(s, ax + aw + 0.03, yB + hB / 2, ex - 0.03, yB + hB / 2, C.faint, { both: true });
    num(s, 7, ax + aw + 0.11, yA + hA / 2 - 0.42);
    num(s, 6, ax + aw + 0.11, yB + hB / 2 - 0.42);
    s.addText(d.lines(['① ~ ⑦ 통신 경로는 9.2', '사외 개발 → 사내 반입', '사내 연동은 어댑터 패턴'], { fs: 9.5, color: C.sub }), { x: ex, y: yR, w: ew, h: hR, margin: 0, valign: 'middle', isTextBox: true });
  }

  // ---------- 9.2 통신 경로 ----------
  {
    const s = d.slide({ title: P + '통신 경로와 인증', lead: ['통신 경로는 일곱 가지이고 —', '경로마다 방식과 인증을 정해 사내 연동만 바꿔 끼움'], group: G, section: '9.2 통신 경로와 인증' });
    d.table(s, ['경로', '방식', '인증', '주고받는 것'], [
      // 2026-11-30 PoC 재점검(backend 9426e52 · agent 3f053e7 · docs 12b6450)으로 고침
      ['① 화면 → 백엔드', 'REST /api/v1', 'JWT access 30분 ·\nrefresh 14일 (Redis)', '모든 조회 · 저장, 엑셀 업로드 · 내려받기'],
      ['② 화면 ↔ AI 서버', 'WebSocket /ws/v1/rooms', '방 입장권 (JWT 5분, 백엔드 발급).\n연결 후 첫 메시지, 실패 시 4401', '↑ 음성 PCM16 16kHz: 회의실 노트북 1대가\nKnox 미팅 소리를 보냄 (중복 시 4409)\n↓ 전사 · 질문 매칭 · 꼬리 질문 · 상태 이벤트'],
      ['③ 백엔드 ↔ AI 서버', '내부 REST /internal/v1', 'X-Internal-Key', '→ 사전 리포트 · 질문, 리포트, 방 마무리,\n   상태 · 헬스 체크\n← 전사 · 꼬리 질문 · 이벤트, 보정 전사 (콜백)'],
      ['④ 백엔드 → Oracle', 'JPA', 'DB 계정 (환경 변수)', '업무 데이터 전체. AI 서버는 DB에 접근하지 않음'],
      ['⑤ 백엔드 · AI 서버 → Redis', 'Redis (Sentinel)', '계정 (환경 변수)', '백엔드: refresh 토큰 / AI 서버: 방 상태 · 이벤트 버스 (수평 확장)'],
      ['⑥ 백엔드 → 사내 시스템', 'SSO · DB 조회 · View/API ·\nOCR · Knox 메일', '사내 인증 정보', '사내 SSO 로그인, 면접위원 DB, 글로벌 채용 시스템,\n첨부파일 OCR, Knox 메일'],
      ['⑦ AI 서버 → 사내 시스템', 'OpenAI 호환 API · STT API', 'API 키 (키 풀)', '사내 LLM (주 모델 + 대체 모델), Whisper large-v3,\nKnox 미팅 (화상 연동 API 확인 중)'],
    ], [2.5, 2.6, 2.5, XW - 7.6], TOP + 0.03, { rowH: [0.38, 0.55, 0.8, 0.8, 0.5, 0.5, 0.6, 0.6], fs: 10 });
    d.text(s, '비밀값(JWT 키 · 내부 키 · 모델 키 · DB 비밀번호)은 환경 변수로만 주입 · 음성은 기본 설정에서 디스크에 저장하지 않음', X0, TOP + 4.9, XW, 0.3, { fs: 9.5, color: C.sub });
  }

  // ---------- 9.3 주요 처리 흐름 ----------
  {
    const s = d.slide({ title: P + '주요 처리 흐름', lead: ['데이터 수집 · 사전 준비 · 실시간 · 면접 후 처리를 나눠 —', '실시간 경로만 WebSocket으로, 나머지는 비동기 작업으로 처리함'], group: G, section: '9.3 주요 처리 흐름' });
    const flows = [
      // 2026-11-30 사용자 결정: 색을 6 · 7페이지 규칙에 맞춤(u 관리자 노랑, i 면접위원 주황, w 두 역할 공통 흰 칸), Knox 메일, 회의실 노트북이 Knox 미팅 소리를 보냄
      ['① 로그인 · 권한', [['w', '브라우저\n(관리자 · 면접위원)'], ['e', '사내 SSO'], ['b', '토큰 발급\n(JWT)'], ['b', '역할 · 면접위원\n권한 검사']]],
      ['② 데이터 수집', [['u', '엑셀 업로드 /\n채용 시스템 연동'], ['b', '검증 · 저장\n(Oracle)'], ['e', '면접위원 DB\n조회'], ['b', '면접위원 권한\n생성 · 만료일']]],
      ['③ 사전 준비', [['b', '신입 야간 배치 ·\n경력 연동 즉시'], ['b', '텍스트 추출 ·\nOCR'], ['a', '사전 리포트\n생성 (LLM)'], ['a', '질문 · 예상 꼬리\n질문 (LLM)'], ['b', '저장 ·\n실패 재시도']]],
      ['④ 실시간\n(경력 면접)', [['i', '회의실 노트북\n(Knox 미팅 소리)'], ['a', 'STT\n(Whisper)'], ['a', '화자 판정 ·\n질문 매칭'], ['a', '꼬리 질문\n추천 (LLM)'], ['b', 'Redis\n이벤트 버스'], ['i', '면접위원 화면\n(WSS)']]],
      ['⑤ 면접 후\n(경력)', [['i', '면접위원이\n면접 종료'], ['a', '초안 리포트'], ['a', '사후 STT\n보정'], ['a', '보정본 리포트\n(LLM)'], ['e', 'Knox 메일\n(재시도 3회)'], ['i', '면접위원\n메일 계정']]],
    ];
    const tone = { u: ['goldL', 'goldB', 'gold'], i: ['ivL', 'iv', 'iv'], w: ['white', 'line', 'ink'], b: ['navyL', 'navyB', 'navy'], a: ['navy', 'navy', 'white'], e: ['soft', 'line', 'ink'] };
    const lw = 1.55, sx = X0 + lw + 0.15, avail = XW - lw - 0.15, g = 0.2, rh = 0.82, rg = 0.12;
    flows.forEach(([name, steps], r) => {
      const y = TOP + 0.4 + r * (rh + rg);
      d.box(s, X0, y, lw, rh, C.navy, C.navy, d.lines(name.split('\n'), { fs: 10.5, bold: true, color: C.white }), { raw: { align: 'center', valign: 'middle' }, m: 3 });
      const n = 6, w = (avail - (n - 1) * g) / n;
      steps.forEach(([k, t], i) => {
        const x = sx + i * (w + g), [f, b, c] = tone[k];
        d.box(s, x, y, w, rh, C[f], C[b], d.lines(t.split('\n'), { fs: 10, bold: k === 'a', color: C[c] }), { raw: { align: 'center', valign: 'middle' }, m: 3, lw: k === 'i' ? 1.75 : undefined });
        if (i < steps.length - 1) d.arrow(s, x + w + 0.02, y + rh / 2, x + w + g - 0.02, y + rh / 2, k === 'a' || steps[i + 1][0] === 'a' ? C.navy : C.faint);
      });
    });
    [['관리자', 'goldL', 'goldB'], ['면접위원', 'ivL', 'iv'], ['백엔드', 'navyL', 'navyB'], ['AI 서버', 'navy', 'navy'], ['사내 시스템', 'soft', 'line']]
      .forEach(([t, f, b], i) => { const x = X0 + i * 2.2; d.box(s, x, TOP + 0.05, 0.3, 0.22, C[f], C[b], null, { r: 0.04, lw: b === 'iv' ? 1.75 : undefined }); d.text(s, t, x + 0.4, TOP + 0.02, 1.7, 0.28, { fs: 10 }); });
  }
})();
d.save();

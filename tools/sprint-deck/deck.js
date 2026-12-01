// 1단계 스프린트 자료 — 1장 일정표 + 스프린트마다 목표(계획) · 회고(Keep · Problem · 미흡 · 이어서 할 것) (2026-12-01)
// 기준: 최종 기획서 20페이지(스프린트 · 기간 · 단계 · 목표 · 끝나는 기준). 작업 · 받을 것은 docs/sprint-plan-new-build.md 에서 줄여 옮김
// 글 원본: docs/sprint-plan-phase1.md
// 만들기: python ~/.claude/skills/ds-plan-deck/scripts/build.py tools/sprint-deck/deck.js <출력.pptx>
const D = require(process.env.DS_DECK_LIB);
const d = D.createDeck({ title: 'AI 면접 지원 플랫폼 1단계 스프린트' });
const { C, X0, XW, TOP } = d;
const P = 'AI 면접 지원 플랫폼 — ';

d.cover({ title: 'AI 면접 지원 플랫폼 1단계 스프린트', subtitle: '스프린트 일정 · 목표 · 회고', date: '2026.12.01' });

// 단계 색: 설계(끝남) 회색 / 로컬 개발 남색 / 개발 서버 적용 및 테스트 주황(테스트 구간)
const PH = { design: ['설계', C.faint], local: ['로컬 개발', C.navy], server: ['개발 서버 적용 및 테스트', C.iv] };

// ---------- 스프린트 데이터 ----------
const SP = [
  { id: 'S1', date: '11/23 ~ 11/27', ph: 'design', done: true,
    // 2026-12-01 사용자가 알려 준 11/27까지 한 일: 요건에 따른 목업 설계, 담당자 전달 자료 분석, 본 개발 앞 PoC 개발 · 테스트, PoC 결과를 컨플루언스에 정리
    lead: ['요건에 따른 목업 · 설계 방향을 정하고 전달받은 자료를 분석했으며 —', '본 개발에 앞서 PoC를 개발 · 테스트해 결과를 컨플루언스에 정리함'],
    goal: '요건에 따른 목업 설계, 전달받은 자료 분석,\nPoC 개발 · 테스트, 결과를 컨플루언스에 정리',
    crit: ['요건에 따른 목업 · 설계 방향 확정(현업 확인 전)', '담당자가 전달한 자료 분석', '본 개발에 앞서 PoC 개발 · 테스트', 'PoC 테스트 결과 · 관련 자료를 컨플루언스에 정리'],
    work: ['목업 설계: 4차 미팅 요건에 맞춰 관리자 · 면접위원 화면', '자료 분석: 신입 · 경력 지원자 DB 구조(신입 8 · 경력 7 테이블)', 'PoC: 본 개발 전에 핵심 흐름을 만들어 테스트', '정리: PoC 테스트 결과 · 관련 자료를 컨플루언스에'],
    get: ['현업 확인(목업 · 설계 방향) — 12/2 현업 회의에서 요청', '경력 실제 API · DB 정보, Knox 화상 연동 가능 여부'],
    keep: ['결정을 다음 날 바로 반영함', '목업을 개발팀 구조(Vue 3)로 만듦', 'PoC로 핵심 흐름을 미리 확인함', 'PoC 결과를 컨플루언스에 정리함'],
    problem: ['화면 모양이 달라 통일성 지적', '결정이 자주 바뀌어 문서를 거듭 고침'],
    carry: ['목업 · 설계 방향 현업 확인(12/2 회의)', '경력 실제 API · DB 정보 받기', 'Knox 화상 연동 가능 여부 확인'] },
  { id: 'S2', date: '11/30 ~ 12/4', ph: 'local',
    lead: ['저장소 · 규칙 · API 명세 · DB 설계로 개발 준비를 마치고 —', '사내 LLM 연결과 개발 속도 측정으로 뒤 스프린트 일정을 다시 잡음'],
    goal: '개발 준비(저장소 · 규칙 · API 명세 · DB 설계), 사내 LLM 연결',
    crit: ['저장소 셋(화면 · 서버 · AI 서버)이 사내 로컬에서 한 번에 뜸', 'API 명세 · DB 설계 ①(신입 · 경력 테이블)에 셋이 합의', '우리 코드에서 사내 LLM 호출 성공', '개발 속도 측정(화면 2개 · API 2묶음)'],
    work: ['함께  AI 규칙 파일 · API 명세 · DB 설계 ①', 'A  저장소 뼈대 · 테스트 틀 · 사내 시스템 연결 틀', 'B  신입 엑셀 8종 읽기 · 사내 LLM 연결', 'C  경력 샘플 가져오기 ① · 면접 방 연결(WebSocket)'],
    get: ['12/2 현업 회의 답 · 12/4 Knox 미팅 음성 수신 방식', '유저 · 부서 표, 사내 LLM 키, 신입 실제 엑셀 양식'] },
  { id: 'S3', date: '12/7 ~ 12/11', ph: 'local',
    lead: ['로그인 · 권한과 지원자 데이터가 들어오는 길을 만들고 —', '사내 AI로 질문 하나를 끝까지 만들고 Knox 미팅 음성을 받아 봄'],
    goal: '로그인 · 권한, 신입 엑셀 · 경력 샘플 가져오기,\n질문 하나 끝까지 만들기, Knox 미팅 음성 수신',
    crit: ['역할별 메뉴 · 권한(관리자 전용 API는 면접위원에게 403)', '신입 엑셀 8종으로 지원자 목록 생성(지난 지원자는 그대로)', '경력 샘플로 지원자 · 일정 생성', '사내 AI로 질문 1건 완주, Knox 미팅 음성이 AI 서버까지 옴'],
    work: ['함께  DB 설계 ②(설정 · 질문 · 리포트 · 권한 · 기록)', 'A  개발용 로그인 · 권한 검사, 사용자와 권한, 유형 · 면접 종류', 'B  엑셀 8종 저장 · 다시 올리기, 페르소나, 질문 하나 끝까지', 'C  경력 다시 가져오기, 마이크 한 단말 · 이어 받기, Knox 음성 ①'],
    get: ['12/11 채용 시스템 연동 정보 · 면접 종류 코드'] },
  { id: 'S4', date: '12/14 ~ 12/18', ph: 'local',
    lead: ['에이전트 설정 · 면접 일정 · 첨부파일 추출 · 면접 방 연결을 마치고 —', '사전 리포트 · 질문 만들기를 시작함'],
    goal: '에이전트 설정, 면접 일정, 첨부파일 추출, 면접 방 연결,\n사전 리포트 · 질문 만들기 시작',
    crit: ['일정 엑셀 2종으로 조 생성, 면접위원 권한 자동 부여', '에이전트 설정을 저장하고 다시 열면 그대로', '첨부파일 추출 상태 넷(정상 · 글자 적음 · 실패 · 추출 중) · 다시 추출', '두 단말이 한 면접 방에 입장(마이크 한 대 · 듣기 전용 · 이어 받기)'],
    work: ['A  면접위원 권한 자동 부여 · 만료, 인사 정보 실제 DB, 질문 유형', 'B  일정 엑셀 → 조, 조 고치기, 보기 셋, 신입 사전 리포트', 'C  첨부파일 글자 추출, 경력 탭 연결, 면접 방 화면'],
    get: ['12/18 현업 확인 마감: 리포트 항목 기본값(점수 없음), 금지 질문 기준'] },
  { id: 'S5', date: '12/21 ~ 12/24', ph: 'local',
    lead: ['야간 질문 생성과 받아 적기를 만들고 —', '사내 SSO · 채용 시스템에 실제로 붙임(성탄절로 4일)'],
    goal: '야간 질문 생성, 받아 적기, 사내 SSO · 채용 시스템 연결',
    crit: ['야간 작업이 질문 생성 · 결과 상태 · 면접일 잠금', '사내 SSO 로그인', '실제 채용 시스템에서 경력 지원자 가져오기(연동 정보를 받았다면)', '면접 방에서 받아 적기 동작'],
    work: ['A  사내 SSO, 시스템 상태 · 기록, 질문 준비 탭 · 꼬리 질문 추천 설정', 'B  질문 만들기 ① · ②, 야간 작업 · 다시 만들기 · 잠금', 'C  채용 시스템 연결, OCR, 경력 사전 리포트, Knox 음성 ②, 받아 적기'],
    get: ['사내 이력서 추출 도구(OCR) 사용 방법'] },
  { id: 'S6', date: '12/28 ~ 1/5', ph: 'local',
    lead: ['면접위원 화면 · 실시간 꼬리 질문 추천 · AI 리포트를 만들고 —', '1/5 실제 사내 시스템으로 통합 확인해 로컬 개발을 끝냄'],
    goal: '면접위원 화면, 실시간 꼬리 질문 추천, AI 리포트 · Knox 메일',
    crit: ['신입 조 면접에서 사전 리포트 · 질문 보기, 질문 다시 만들기', '경력 면접 방 완주(받아 적기 → 물은 질문 → 꼬리 질문 추천 · 채택)', 'AI 리포트 생성, 면접위원마다 Knox 메일(실패하면 다시 시도)', '1/5 로컬 개발 완료(실제 사내 시스템으로 통합 확인)'],
    work: ['함께  1/4 ~ 5 신입 · 경력 흐름 통합 확인', 'A  질문 은행, 실제 값 넣기, 엑셀 내려받기, 면접 평가 화면, 메일 본문', 'B  조 면접 · 내 질문 다시 만들기, AI 리포트, Knox 메일', 'C  경력 질문 · 내 면접, 말한 사람 구분, 물은 질문, 실시간 꼬리 질문'],
    get: ['보안 정책(보관 기간), 개발 서버 · Oracle · Redis 접속 정보(1/5까지)'] },
  { id: 'S7', date: '1/6 ~ 1/8', ph: 'server',
    lead: ['개발 서버에 배포하고 서버 주소로 SSO를 등록하고 —', 'KMS 암호화 · 녹음 동의를 넣어 신입 흐름을 확인함'],
    goal: '배포(Oracle · Redis), 서버 주소로 SSO 등록,\nKMS 암호화, 녹음 동의',
    crit: ['HTTPS · WebSocket 연결 확인', '서버 주소에서 SSO 로그인', '개발 서버에서 신입 흐름 확인'],
    work: ['함께  개발 서버에서 신입 흐름 확인 · 고치기', 'A  Oracle · Redis 연결, 배포 · HTTPS · WebSocket', 'B  서버 주소로 SSO 등록, 질문 품질 확인', 'C  KMS 연결 · 암호화, 녹음 · 개인정보 동의'],
    get: ['KMS 방식, 녹음 · 개인정보 동의 문구'] },
  { id: 'S8', date: '1/11 ~ 1/15', ph: 'server',
    lead: ['개발 서버에서 경력 흐름과 보안 · 부하 · 장애를 확인하고 —', '1/13 결과를 보고하고 1/15 1단계를 끝냄'],
    goal: '경력 흐름 확인, 보안 점검, 부하 · 장애 확인, 결과 보고',
    crit: ['개발 서버에서 경력 흐름(면접 방 · 리포트 · 메일) 확인', '보안 점검(API 권한 · 비밀값 · 기록), 부하 · 장애 확인', '1/13 결과 보고, 1/15 1단계 완료'],
    work: ['함께  보안 점검, 경력 흐름 확인 · 고치기, 문서 · 인계 · 보고', 'A  암호화 적용 · 확인, 사업부 · 총괄 권한', 'B  부하 확인(야간 생성량 · 동시 면접 20개)', 'C  보관 기간 · 지우기, 장애 동작 확인'],
    get: ['사업부 · 총괄 권한의 층(고객 결정)'] },
];

// ---------- 1. 일정표 ----------
{
  const s = d.slide({ title: P + '1단계 스프린트 일정', lead: ['11/23 설계부터 1/15 1단계 완료까지 스프린트 8개로 나누고 —', 'S6(1/5)에 로컬 개발을 끝내고, S7부터 개발 서버에 적용해 테스트함'], group: '01. 일정', section: '1.1 스프린트 일정' });
  const WK = ['11/23\n~ 27', '11/30\n~ 12/4', '12/7\n~ 11', '12/14\n~ 18', '12/21\n~ 24', '12/28\n~ 31', '1/4\n~ 8', '1/11\n~ 15'];
  const cS = 0.8, cP = 1.45, cD = 1.25, left = cS + cP + cD, ww = (XW - left) / WK.length;
  const hH = 0.55, rH = 0.46, mH = 0.72, y0 = TOP + 0.03;
  const ms = ['11/27\n설계 확정', '12/4\n개발 준비', '12/11\n사내 AI 확인', '12/18\n현업 마감', '12/25\n성탄절', '1/1\n신정', '1/5 로컬 완료\n1/6 서버 이전', '1/13 보고\n1/15 완료'];
  const rows = SP.map(p => [p.id, p.ph === 'server' ? '개발 서버\n적용 및 테스트' : PH[p.ph][0], p.date, ...WK.map(() => '')]);
  rows.push(['마일스톤', '', '', ...ms]);
  d.table(s, ['스프린트', '단계', '기간', ...WK], rows, [cS, cP, cD, ...WK.map(() => ww)], y0,
    { rowH: [hH, ...SP.map(() => rH), mH], fs: 9.5, center: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
  // 기간 막대: [시작 주, 시작 비율, 끝 주, 끝 비율]
  const span = { S1: [0, 0, 0, 1], S2: [1, 0, 1, 1], S3: [2, 0, 2, 1], S4: [3, 0, 3, 1], S5: [4, 0, 4, 0.8], S6: [5, 0, 6, 0.4], S7: [6, 0.4, 6, 1], S8: [7, 0, 7, 1] };
  SP.forEach((p, i) => {
    const [a, af, b, bf] = span[p.id];
    const x1 = X0 + left + ww * (a + af) + 0.06, x2 = X0 + left + ww * (b + bf) - 0.06;
    const y = y0 + hH + rH * i + 0.1;
    d.box(s, x1, y, x2 - x1, rH - 0.2, PH[p.ph][1], PH[p.ph][1], p.id, { fs: 9, bold: true, color: C.white, r: 0.05 });
  });
  const ly = y0 + hH + rH * SP.length + mH + 0.12;
  let lx = X0;
  [['design', '설계(끝남)'], ['local', '로컬 개발'], ['server', '개발 서버 적용 및 테스트']].forEach(([k, t]) => {
    d.box(s, lx, ly + 0.05, 0.3, 0.16, PH[k][1], PH[k][1], null, { r: 0.03 });
    d.text(s, t, lx + 0.38, ly, 2.4, 0.26, { fs: 9.5, color: C.sub });
    lx += 0.38 + (t.length * 0.12) + 0.45;
  });
  d.text(s, '12/21 주는 성탄절, 12/28 주는 신정으로 4일 · S6은 12/28 ~ 1/5, S7은 1/6 ~ 8', X0 + 6.2, ly, XW - 6.2, 0.26, { fs: 9.5, color: C.sub, align: 'right' });
}

// ---------- 2. 스프린트마다 목표(계획) 한 장 · 회고 한 장 (2026-12-01 사용자 지시로 두 장으로 나눔) ----------
const head = (t, gapB) => ({ text: t, options: { fontSize: 13, bold: true, color: C.navy, breakLine: true, paraSpaceBefore: gapB ? 16 : 0 } });
const items = (arr, code, o = {}) => arr.map(t => ({ text: t, options: { fontSize: o.fs ?? 12, color: o.color ?? C.ink, breakLine: true, bullet: { code, indent: 16 } } }));
const plain = (t) => t.split('\n').map(x => ({ text: x, options: { fontSize: 12, color: C.ink, breakLine: true } }));
const endRuns = (r) => { r[r.length - 1].options.breakLine = false; return r; };
const y0 = TOP + 0.03, H = 5.15, BAND = 0.42;
const band = (s, p) => {
  const [phName, phColor] = PH[p.ph];
  d.box(s, X0, y0, XW, BAND, phColor, phColor, [
    { text: p.id + '   ', options: { bold: true, fontSize: 13, color: C.white } },
    { text: p.date + '   ·   ' + phName + (p.done ? '   ·   끝남' : ''), options: { fontSize: 11, color: C.white } },
  ], { raw: { align: 'left', valign: 'middle' }, m: 8, r: 0.05 });
};
const panel = (s, x, w, runs) => {
  d.box(s, x, y0 + BAND + 0.1, w, H - BAND - 0.1, C.white, C.line, null, { r: 0.05 });
  s.addText(endRuns(runs), { x: x + 0.14, y: y0 + BAND + 0.2, w: w - 0.28, h: H - BAND - 0.3, fontFace: '맑은 고딕', valign: 'top', margin: 6, paraSpaceAfter: 7, isTextBox: true });
};

SP.forEach((p, i) => {
  const sec = '2.' + (i + 1) + ' ' + p.id + ' (' + p.date + ')';
  // 목표 · 계획
  {
    const s = d.slide({ title: P + p.id + ' 목표', lead: p.lead, group: '02. 스프린트별 목표 · 회고', section: sec + ' 목표' });
    band(s, p);
    const gap = 0.2, w = (XW - gap) / 2;
    const ck = p.done ? '2713' : '25A1';
    panel(s, X0, w, [head('목표'), ...plain(p.goal), head('끝나는 기준' + (p.done ? '' : ' (금요일 시연에서 확인)'), true), ...items(p.crit, ck)]);
    panel(s, X0 + w + gap, w, [
      head(p.done ? '한 일' : '주요 작업'), ...(p.done ? [] : [{ text: '구역 A 공통 · 설정 · 운영 / B 신입 · AI 생성 / C 경력 · 면접 방', options: { fontSize: 10.5, color: C.sub, breakLine: true } }]),
      ...items(p.work, '2022'),
      head(p.done ? '받지 못한 것' : '받을 것 · 확인할 것', true), ...items(p.get, '2022', { color: C.sub }),
    ]);
  }
  // 회고 (Keep · Problem · 미흡 · 이어서 할 것)
  {
    const lead = p.done ? ['S1을 돌아보며 잘된 것과 문제를 정리하고 —', '끝내지 못한 일을 S2로 넘김(초안)'] : [p.id + '가 끝나는 금요일에 잘된 것과 문제를 정리하고 —', '끝내지 못한 일을 ' + (i < SP.length - 1 ? SP[i + 1].id : '2단계') + '로 넘김'];
    const s = d.slide({ title: P + p.id + ' 회고', lead, group: '02. 스프린트별 목표 · 회고', section: sec + ' 회고' });
    band(s, p);
    const gap = 0.2, w = (XW - 2 * gap) / 3, ch = H - BAND - 0.1;
    [['Keep · 잘된 것', 'green', p.keep], ['Problem · 문제', 'red', p.problem], ['미흡 · 이어서 할 것' + (i < SP.length - 1 ? ' (→ ' + SP[i + 1].id + ')' : ' (→ 2단계)'), 'navy', p.carry]].forEach(([t, tone, arr], k) => {
      const body = arr ? items(arr, '2022') : [{ text: '스프린트가 끝나는 금요일 회고에서 채움', options: { fontSize: 11, color: C.faint } }];
      d.card(s, X0 + k * (w + gap), y0 + BAND + 0.1, w, ch, { tone, title: t + (arr ? '  (초안)' : ''), titleFs: 12, body: endRuns(body), psa: 8 });
    });
  }
});

d.save();

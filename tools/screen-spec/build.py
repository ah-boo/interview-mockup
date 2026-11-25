# 상세화면설계서 견본 3장: UserFlow PPT의 틀(레이아웃 · 글꼴 · 색)을 그대로 쓴다.
import copy, json, re, sys
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn

SRC = sys.argv[1]; OUT = sys.argv[2]; D = sys.argv[3]  # 원본 PPT, 결과, 캡처 폴더
BLUE = RGBColor(0x00, 0x6C, 0xB5); NAVY = RGBColor(0x16, 0x40, 0x6A); INK = RGBColor(0x1F, 0x29, 0x37)
SUB = RGBColor(0x4D, 0x55, 0x60); FAINT = RGBColor(0x6B, 0x77, 0x85); LINE = RGBColor(0xD5, 0xE3, 0xF1)
SUNK = RGBColor(0xF3, 0xF4, 0xF6); ICE = RGBColor(0xEA, 0xF4, 0xFB); WHITE = RGBColor(0xFF, 0xFF, 0xFF)
MARK = RGBColor(0xE0, 0x31, 0x31)
FL, FB = 'Pretendard Light', 'Pretendard SemiBold'

prs = Presentation(SRC)
# 원본 슬라이드는 모두 뺀다(레이아웃만 쓴다)
sld = prs.slides._sldIdLst
for s in list(sld):
    prs.part.drop_rel(s.get(qn('r:id'))); sld.remove(s)
LAY = next(l for l in prs.slide_layouts if l.name == '제안_제목및내용')

def run(p, text, size, bold=False, color=INK):
    r = p.add_run(); r.text = text; f = r.font
    f.size = Pt(size); f.name = FB if bold else FL; f.color.rgb = color
    rp = r._r.get_or_add_rPr()
    for tag in ('a:ea',):
        e = rp.find(qn(tag))
        if e is None: e = rp.makeelement(qn(tag), {}); rp.append(e)
        e.set('typeface', FB if bold else FL)
    return r

def box(sl, x, y, w, h, fill=None, line=None, shape=MSO_SHAPE.RECTANGLE, name=None):
    s = sl.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill is None: s.fill.background()
    else: s.fill.solid(); s.fill.fore_color.rgb = fill
    if line is None: s.line.fill.background()
    else: s.line.color.rgb = line; s.line.width = Pt(0.75)
    s.shadow.inherit = False
    if name: s.name = name
    return s

def text(sl, x, y, w, h, parts, size=10, anchor=MSO_ANCHOR.TOP, name=None, align=PP_ALIGN.LEFT):
    """parts: [[(글, 굵게?, 색), ...], ...] 한 줄씩"""
    t = sl.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    if name: t.name = name
    tf = t.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = Inches(0.06); tf.margin_top = tf.margin_bottom = Inches(0.03)
    for i, line in enumerate(parts):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = align
        if i: p.space_before = Pt(2)
        for seg in line:
            s, b, c = (seg + (False, INK))[:3] if isinstance(seg, tuple) else (seg, False, INK)
            run(p, s, size, b, c)
    return t

def header(sl, title, sub, crumb):
    for ph in sl.placeholders:
        i = ph.placeholder_format.idx
        if i == 0: ph.text_frame.text = title
        elif i == 13: ph.text_frame.text = sub
        elif i == 14: ph.text_frame.text = crumb

def info(sl, y, cells):
    """화면 ID · 주소 · 쓰는 사람 · API 한 줄"""
    x = 0.61; total = 12.11; widths = [c[2] for c in cells]
    for (lab, val, w) in cells:
        box(sl, x, y, w - 0.06, 0.34, fill=SUNK)
        text(sl, x + 0.04, y, w - 0.12, 0.34, [[(lab + '  ', True, BLUE), (val, False, INK)]], 9.5, MSO_ANCHOR.MIDDLE)
        x += w

def shot(sl, png, crop, x, y, maxw, maxh, marks, r=0.1):
    """캡처를 잘라 넣고, 번호 표시를 얹는다. marks: [(번호, 화면 x, 화면 y)]"""
    im = Image.open(png).crop(crop); path = png.replace('.png', '-c.png'); im.save(path)
    cw, ch = im.size; sc = min(maxw / cw, maxh / ch); w, h = cw * sc, ch * sc
    p = sl.shapes.add_picture(path, Inches(x), Inches(y), Inches(w), Inches(h)); p.name = 'Screen'
    p.line.color.rgb = LINE; p.line.width = Pt(0.75)
    for n, px, py in marks:
        cx = x + (px - crop[0]) * sc - r - 0.01; cy = y + (py - crop[1]) * sc + r * 0.6
        cx = min(max(cx, x + r), x + w - r); cy = min(max(cy, y + r), y + h - r)
        o = box(sl, cx - r, cy - r, 2 * r, 2 * r, fill=MARK, shape=MSO_SHAPE.OVAL, name=f'Mark {n}')
        o.line.color.rgb = WHITE; o.line.width = Pt(1)
        tf = o.text_frame; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf.word_wrap = False
        pp = tf.paragraphs[0]; pp.alignment = PP_ALIGN.CENTER; run(pp, str(n), 8 if n < 10 and r >= 0.1 else 7, True, WHITE)
    return w, h

def table(sl, x, y, w, rows, col=(0.34, 1.45), size=9.5, rh=0.3):
    """번호 · 항목 · 설명 표. 설명은 [(글, 굵게)] 나열 가능"""
    n = len(rows) + 1
    gt = sl.shapes.add_table(n, 3, Inches(x), Inches(y), Inches(w), Inches(rh * n)); gt.name = 'Spec'
    t = gt.table; t.first_row = True
    tbl = gt._element.graphic.graphicData.tbl
    tbl.tblPr.set('bandRow', '0')
    sty = tbl.tblPr.find(qn('a:tableStyleId'))
    if sty is not None: sty.text = '{5940675A-B579-460E-94D1-54222C63F5DA}'  # 스타일 없음, 표 눈금
    t.columns[0].width = Inches(col[0]); t.columns[1].width = Inches(col[1]); t.columns[2].width = Inches(w - col[0] - col[1])
    def cell(c, segs, bold=False, color=INK, fill=WHITE, align=PP_ALIGN.LEFT, sz=size):
        c.fill.solid(); c.fill.fore_color.rgb = fill
        c.margin_left = c.margin_right = Inches(0.06); c.margin_top = Inches(0.03); c.margin_bottom = Inches(0.03)
        c.vertical_anchor = MSO_ANCHOR.MIDDLE
        tf = c.text_frame; tf.word_wrap = True; p = tf.paragraphs[0]; p.alignment = align
        if isinstance(segs, str): segs = [(segs, bold)]
        for s, b in segs: run(p, s, sz, b, color)
        # 칸 테두리: 옅은 파랑
        tcPr = c._tc.get_or_add_tcPr()
        for ln in ('a:lnL', 'a:lnR', 'a:lnT', 'a:lnB'):
            e = tcPr.find(qn(ln))
            if e is not None: tcPr.remove(e)
            e = tcPr.makeelement(qn(ln), {'w': '9525'}); sf = e.makeelement(qn('a:solidFill'), {})
            clr = sf.makeelement(qn('a:srgbClr'), {'val': 'D5E3F1'}); sf.append(clr); e.append(sf)
            tcPr.insert(0, e) if False else tcPr.append(e)
        # lnX는 solidFill 앞에 와야 한다
        fills = [e for e in tcPr if e.tag == qn('a:solidFill')]
        for f in fills: tcPr.remove(f); tcPr.append(f)
    for j, hname in enumerate(['번호', '항목', '설명 · 동작 · 규칙']):
        cell(t.cell(0, j), hname, True, WHITE, NAVY, PP_ALIGN.CENTER if j == 0 else PP_ALIGN.LEFT)
    for i, (num, item, desc) in enumerate(rows, 1):
        cell(t.cell(i, 0), str(num), True, MARK, WHITE, PP_ALIGN.CENTER)
        cell(t.cell(i, 1), item, True, INK, ICE if False else WHITE)
        cell(t.cell(i, 2), desc if isinstance(desc, list) else [(desc, False)])
    for r in t.rows: r.height = Inches(rh)
    return gt

def note(sl, x, y, w, h, title, lines):
    box(sl, x, y, w, h, fill=SUNK)
    parts = [[(title, True, NAVY)]] + [[('· ' + l, False, SUB)] for l in lines]
    text(sl, x + 0.08, y + 0.05, w - 0.16, h - 0.1, parts, 9)

L = {}
for ln in open(D + '/../run2.log', encoding='utf8').read().splitlines():
    m = re.match(r'(s-\w+) => (\{.*\})', ln)
    if m: L[m.group(1)] = json.loads(m.group(2))
L.update({k: v for k, v in json.load(open(D + '/../rects.json', encoding='utf8')).items()})
TOP = 1.86

# ── AM-01 에이전트 목록 ─────────────────────────────
s = prs.slides.add_slide(LAY); r = L['s-list']
header(s, '에이전트 관리 — 에이전트 목록 (AM-01)', '면접 용도별 에이전트를 찾아보고, 등록하거나 상세로 들어가는 첫 화면', '03. 상세 화면 설계\n3.1 에이전트 관리')
info(s, 1.4, [('화면 ID', 'AM-01', 1.75), ('주소', '/agent', 2.0), ('쓰는 사람', '관리자', 1.9), ('API', 'GET /agent/types/summary', 6.46)])
hy = 200  # 표 머리 줄 높이에 열 번호를 단다
mk = [(1, *r['t'][:2]), (2, *r['add'][:2]), (3, *r['search'][:2]), (4, *r['tabs'][:2]),
      (5, r['c1'][0], hy), (6, r['c2'][0], hy), (7, r['c3'][0], hy), (8, r['c4'][0], hy), (9, r['c5'][0], hy), (10, r['c6'][0], hy),
      (11, r['c7'][0] + 22, 252), (12, *r['foot'][:2])]
w, h = shot(s, D + '/s-list.png', (88, 60, 1395, 530), 0.61, TOP, 6.35, 5.0, mk)
note(s, 0.61, TOP + h + 0.2, w, 1.2, '빈 화면 · 권한', [
    '검색 · 탭에 맞는 것이 없을 때: “찾는 에이전트가 없습니다 / 검색어나 사용 여부를 바꿔 보세요.”',
    '등록된 에이전트가 하나도 없을 때: “등록된 에이전트가 없습니다 / 에이전트 등록을 눌러 추가해 주세요.”',
    '관리자만 들어온다. 쓰기 API는 ADMIN이 아니면 403 FORBIDDEN.',
    '에이전트는 지우지 않는다. 쓰지 않을 때는 상세의 “정보 고치기”에서 사용 안 함으로 바꾼다.'])
table(s, 7.17, TOP, 5.55, [
    (1, '제목 줄', '“에이전트 관리”와 한 줄 설명. 설명 끝에 전체 에이전트 수 “· n개”'),
    (2, '에이전트 등록', '누르면 에이전트 등록(AM-02)으로 간다'),
    (3, '검색', '에이전트 이름 · 코드 · 설명에서 찾는다. 적는 대로 표를 거른다'),
    (4, '탭 · 건수', '전체 / 사용 중 / 사용 안 함. 검색과 함께 적용. 오른쪽 끝에 지금 보이는 건수'),
    (5, '에이전트', '이름, 아래 “코드 · 설명”. 길면 말줄임, 마우스를 올리면 전체'),
    (6, '질문 유형', '이름 배지 3개까지 + “+n”, 아래 “사용 m / n개”. 없으면 “질문 유형 없음”'),
    (7, '꼬리 질문 · 리포트', '“면접 중 AI 사용 · 추천 n개” 또는 “면접 중 AI 사용 안 함”, 아래 “평가 항목 n개”'),
    (8, '쓰는 면접', '면접자 관리에서 이 에이전트를 고른 면접 수 “면접 n개”. 없으면 “-”'),
    (9, '상태', '초록 “사용 중” / 회색 “사용 안 함”. 사용 안 함인 줄은 흐리게'),
    (10, '수정', '질문 준비 · 꼬리 질문 추천 · 리포트 작성 · 정보 가운데 가장 늦게 바꾼 날짜 · 사람'),
    (11, '줄 누르기', '줄 어디를 눌러도 에이전트 상세의 질문 준비 탭으로 간다'),
    (12, '표 아래 글', '“에이전트를 누르면 … ‘쓰는 면접’은 면접자 관리에서 이 에이전트를 고른 면접의 수입니다.”'),
], col=(0.42, 1.3), rh=0.36)

# ── AM-02 에이전트 등록 ─────────────────────────────
s = prs.slides.add_slide(LAY); r = L['s-reg']
header(s, '에이전트 관리 — 에이전트 등록 (AM-02)', '이름만 적으면 등록된다. 코드와 시작 설정은 시스템이 정하고 결과를 오른쪽에 보여 준다', '03. 상세 화면 설계\n3.1 에이전트 관리')
info(s, 1.4, [('화면 ID', 'AM-02', 1.75), ('주소', '/agent/types/new', 2.4), ('쓰는 사람', '관리자', 1.5), ('API', 'POST /agent/types  ·  GET /agent/types (처음 설정 목록)', 6.46)])
mk = [(1, *r['back'][:2]), (2, *r['t'][:2]), (3, *r['btn'][:2]), (4, *r['f1'][:2]), (5, *r['f2'][:2]), (6, *r['f3'][:2]),
      (7, *r['f4'][:2]), (8, *r['side'][:2]), (9, *r['box'][:2])]
w, h = shot(s, D + '/s-reg.png', (88, 60, 1395, 620), 0.61, TOP, 6.35, 5.0, mk)
note(s, 0.61, TOP + h + 0.2, w, 1.45, '등록하면 · 오류', [
    '알림 “에이전트 ‘(이름)’을(를) 등록했습니다. 질문 준비부터 정해 주세요.” → 에이전트 상세의 질문 준비 탭으로 간다',
    '질문 준비 · 꼬리 질문 추천 · 리포트 작성 설정이 함께 만들어진다. 복사한 질문 유형은 새 id를 받는다',
    '오류: 같은 이름 409 AGENT_TYPE_NAME_EXISTS · 없는 복사 대상 400 AGENT_TYPE_COPY · 없는 페르소나 400 AGENT_PERSONA',
    '주소 /agent/types/new 는 대소문자를 가린다(에이전트 코드 주소와 겹치지 않게)'])
table(s, 7.17, TOP, 5.55, [
    (1, '← 에이전트 관리', '목록(AM-01)으로 돌아간다'),
    (2, '제목 줄', '“에이전트 등록”과 한 줄 설명'),
    (3, '취소 · 등록', [('취소: 목록으로. ', False), ('등록: 에이전트 이름이 있을 때만 켜짐', True), ('. 누르는 동안 “등록하는 중…”', False)]),
    (4, '에이전트 이름', [('필수. ', True), ('한 줄. 같은 이름은 안 된다. 목록과 면접 관리에 이 이름으로 나온다', False)]),
    (5, '설명', '선택. 한 줄. 목록에서 이름 옆에 보인다'),
    (6, '처음 설정', '선택. “빈 설정으로 시작”(처음 값) / “(사용 중인 에이전트)의 설정 복사”. 사용 안 함인 에이전트는 나오지 않는다'),
    (7, '추천 페르소나', '선택. 켜 둔 페르소나에서 고른다. 처음 값은 복사할 에이전트의 것, 빈 설정이면 표준 구조화형. 직접 고르기 전에는 처음 설정을 따라 바뀐다'),
    (8, '등록하면 (코드)', [('코드는 적지 않는다. ', True), ('쓰지 않은 가장 작은 번호로 “AG-0n”을 붙이고, 등록한 뒤에는 바꿀 수 없다', False)]),
    (9, '시작 값 상자', '빈 설정: 질문 유형 없음 · 기본 지침(면접 중 AI 사용, 한 번에 2개 추천) · 기본 평가 항목 3개. 복사: “(에이전트)의 설정을 복사합니다.” 각주: 지울 수 없고 사용 안 함으로 바꾼다'),
], col=(0.42, 1.3), rh=0.42)

# ── AM-03 질문 유형 추가 · 수정 팝업 ─────────────────
s = prs.slides.add_slide(LAY); r = L['s-qt']
header(s, '에이전트 관리 — 질문 유형 추가 · 수정 팝업 (AM-03)', '질문 준비 탭에서 여는 팝업. 어떤 면접자에게 어떤 기준으로 질문을 만들지 정한다', '03. 상세 화면 설계\n3.1 에이전트 관리')
info(s, 1.4, [('화면 ID', 'AM-03', 1.75), ('주소', '없음 (?qt=new · ?qt=id로 바로 열기)', 3.3), ('쓰는 사람', '관리자', 1.4), ('API', 'POST · PUT · DELETE /agent/pre/:code/items', 5.66)])
M = r['modal']; cs = r['save']
mk = [(1, *r['t'][:2]), (2, *r['f1'][:2]), (3, *r['f2'][:2]), (4, *r['f3'][:2]), (5, r['join'][0], r['join'][1] - 40), (6, *r['cond'][:2]),
      (7, *r['addc'][:2]), (8, *r['f5'][:2]), (9, *r['f6'][:2]), (10, *r['f7'][:2]), (11, r['use'][0], r['use'][1]),
      (12, *r['side'][:2]), (13, *r['del'][:2]), (14, 1128, 1341)]
w, h = shot(s, D + '/s-qt.png', (M[0] - 16, M[1], M[0] + M[2], M[1] + M[3]), 0.61, TOP, 6.0, 5.1, mk, r=0.085)
tx = 0.61 + w + 0.3
table(s, tx, TOP, 12.72 - tx, [
    (1, '팝업 제목', '“질문 유형 추가 · (에이전트)” / “질문 유형 수정 · (에이전트)”. 길면 팝업 안에서 스크롤'),
    (2, '질문 유형 이름', [('필수. ', True), ('한 줄. 같은 에이전트 안에서 같은 이름은 안 된다(409 QTYPE_EXISTS)', False)]),
    (3, '설명', [('필수. ', True), ('어떤 면접자에게 쓰는 질문 유형인지 한 줄', False)]),
    (4, '질문 생성 기준', [('필수. ', True), ('여러 줄. AI가 질문을 만들 때 따르는 기준', False)]),
    (5, '결합 방식', '“모두 만족”(처음 값) / “하나라도 만족”. 아래 한 줄 설명이 바뀐다'),
    (6, '대상 조건 상자', [('1개 이상 필수. ', True), ('면접자 정보(8가지) → 항목(여러 개, 배지로 쌓이고 ×로 뺌) → 조건(글). 면접자 정보를 바꾸면 항목이 지워진다. 상자가 하나면 휴지통이 꺼진다', False)]),
    (7, '대상 조건 추가', '상자를 하나 더한다. 상자 사이에 “그리고” / “또는” 배지'),
    (8, '질문 예시', '선택. 한 줄에 하나. AI가 질문의 모양을 참고한다'),
    (9, '대체 질문', '선택. AI가 질문을 만들지 못했을 때 대신 넣는다'),
    (10, '금지 질문', '선택. 이 질문 유형에만 적용. 공통 금지 질문과 함께 쓴다'),
    (11, '이 질문 유형 사용', '스위치(처음 켬). 끄면 질문을 만들 때 이 질문 유형을 건너뛴다'),
    (12, '질문을 만드는 조건', '사용 여부, 입력한 대상 조건 요약, 우선순위(추가는 “맨 아래”), 마지막 저장 날짜 · 사람'),
    (13, '지우기', '수정에만 있다. 확인 팝업 “‘(이름)’ 질문 유형을 지울까요?” — 되돌릴 수 없다'),
    (14, '취소 · 추가 / 저장', [('필수 칸과 대상 조건(면접자 정보 · 항목 · 조건)이 모두 찰 때만 켜짐. ', True), ('누르는 동안 “저장하는 중…”. 추가는 우선순위 맨 아래로', False)]),
], col=(0.42, 1.45), rh=0.3, size=9)

prs.save(OUT)
print('saved', OUT)

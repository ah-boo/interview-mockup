# 새로 개발 · 바이브코딩 전제 WBS 를 만든다.
# 사용: PYTHONIOENCODING=utf-8 python tools/wbs/build_wbs_new.py
# 만드는 것: docs/wbs-new-build.md 의 표 부분(<!-- WBS:시작 --> ~ <!-- WBS:끝 -->), docs/wbs-new-build.xlsx,
#           docs/wbs-new-build-summary.html(한 장 요약. 인자로 경로를 주면 거기에)
import os, re, sys, html
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from wbs_new_data import GROUPS
from build_wbs import week_list

ROOT = os.path.dirname(os.path.dirname(HERE))
MD = os.path.join(ROOT, "docs", "wbs-new-build.md")
XLSX = os.path.join(ROOT, "docs", "wbs-new-build.xlsx")
HTML = os.path.join(ROOT, "docs", "wbs-new-build-summary.html")

LAYERS = ["준비", "화면", "서버", "AI", "연동", "확인"]
EFFECTS = ["많이", "보통", "적게"]
ZONES = ["A", "B", "C", "함께"]
PLACES = ["사내 로컬", "개발 서버"]
# 10주 차는 둘로 나눈다(2026-12-01 사용자 결정: 개발 서버로 옮기기 시작 1/6).
# 10a = 1/4 ~ 5(사내 로컬 개발을 이어 감), 10b = 1/6 ~ 8(개발 서버)
WEEKS = ["5", "6", "7", "8", "9", "10a", "10b", "11"]
WNAME = {w: w.rstrip("ab") for w in WEEKS}
ORDER = {w: i for i, w in enumerate(WEEKS)}
WLABEL = {"5": "11/30~12/4", "6": "12/7~11", "7": "12/14~18", "8": "12/21~24", "9": "12/28~31", "10a": "1/4~5", "10b": "1/6~8", "11": "1/11~15"}
DAYS = {"5": 5, "6": 5, "7": 5, "8": 4, "9": 4, "10a": 2, "10b": 3, "11": 5}
DEV = {"10b", "11"}
LOCAL_NAME = "사내 로컬 개발 (11/30 ~ 1/5)"
DEV_NAME = "개발 서버 (1/6 ~ 1/15)"
PEOPLE = 3
ZNAME = {"A": "A 공통 · 설정 · 운영", "B": "B 신입 · AI 생성", "C": "C 경력 · 면접 방"}
EFFECT_MEAN = {
    "많이": "목업 · 명세가 정답이라 AI가 대부분 만든다(화면 옮기기, 저장 · 조회 API)",
    "보통": "업무 규칙(검증 · 잠금 · 권한 · 다시 올리기)이 많아 사람이 하나씩 확인한다",
    "적게": "사내 환경 · 실시간 · AI 품질처럼 사람이 직접 돌려 보며 맞춘다",
}


def f1(x):
    return ("%.1f" % x).rstrip("0").rstrip(".")


def parse():
    groups, features, tasks = [], [], []
    for row in GROUPS:
        d = row[0].count(".")
        if d == 0:
            groups.append({"id": row[0], "name": row[1]})
        elif d == 1:
            features.append({"id": row[0], "name": row[1]})
        else:
            i, name, layer, eff, days, week, zone, place, ref, pre = row
            assert layer in LAYERS, (i, layer)
            assert eff in EFFECTS, (i, eff)
            assert zone in ZONES, (i, zone)
            assert place in PLACES, (i, place)
            assert week in WEEKS, (i, week, "작업 하나는 한 주에만 둔다")
            tasks.append(dict(id=i, name=name, layer=layer, eff=eff, days=float(days), week=week,
                              zone=zone, place=place, ref=ref, pre=pre))
    ws = {k["id"]: ORDER[k["week"]] for k in tasks}
    for k in tasks:
        for p in re.findall(r"\d+\.\d+\.\d+", k["pre"]):
            assert p in ws, (k["id"], "없는 작업을 먼저로 가리킴", p)
            if ws[p] > ws[k["id"]]:
                print("주의: %s(%s)가 먼저 끝나야 할 %s보다 앞에 있다" % (k["id"], WLABEL[k["week"]], p))
    return groups, features, tasks


def grp(tid):
    return tid.split(".")[0]


def feat(tid):
    return tid.rsplit(".", 1)[0]


def loads(tasks):
    zw, gw = defaultdict(float), defaultdict(float)
    for k in tasks:
        ws = [k["week"]]
        for w in ws:
            s = k["days"] / len(ws)
            gw[(grp(k["id"]), w)] += s
            if k["zone"] == "함께":
                for z in "ABC":
                    zw[(z, w)] += s / 3
            else:
                zw[(k["zone"], w)] += s
    return zw, gw


def numbers(tasks):
    zw, gw = loads(tasks)
    wk = {w: sum(zw[(z, w)] for z in "ABC") for w in WEEKS}
    total = sum(k["days"] for k in tasks)
    dec = sum(wk[w] for w in WEEKS if w not in DEV)
    jan = sum(wk[w] for w in DEV)
    cap_dec = PEOPLE * sum(DAYS[w] for w in WEEKS if w not in DEV)
    cap_jan = PEOPLE * sum(DAYS[w] for w in DEV)
    return dict(zw=zw, gw=gw, wk=wk, total=total, dec=dec, jan=jan, cap_dec=cap_dec, cap_jan=cap_jan)


def md(groups, features, tasks):
    n = numbers(tasks)
    L = []
    L.append("## 2. 한눈에\n")
    L.append("| | 넣은 일 | 쓸 수 있는 날(3명) | 남음(+) · 넘침(-) |")
    L.append("|---|---|---|---|")
    L.append("| 전체 | %s | %d | %s |" % (f1(n["total"]), n["cap_dec"] + n["cap_jan"], f1(n["cap_dec"] + n["cap_jan"] - n["total"])))
    L.append("| " + LOCAL_NAME + " | %s | %d | **%s** |" % (f1(n["dec"]), n["cap_dec"], f1(n["cap_dec"] - n["dec"])))
    L.append("| " + DEV_NAME + " | %s | %d | %s |" % (f1(n["jan"]), n["cap_jan"], f1(n["cap_jan"] - n["jan"])))
    L.append("")
    L.append("### 묶음별 · 주 차별 (일)\n")
    L.append("| 묶음 | " + " | ".join("%s주<br>%s" % (WNAME[w], WLABEL[w]) for w in WEEKS) + " | 합 |")
    L.append("|---|" + "---|" * (len(WEEKS) + 1))
    for g in groups:
        cells = [f1(n["gw"][(g["id"], w)]) if n["gw"][(g["id"], w)] > 0.04 else "" for w in WEEKS]
        L.append("| %s. %s | %s | %s |" % (g["id"], g["name"], " | ".join(cells), f1(sum(n["gw"][(g["id"], w)] for w in WEEKS))))
    row = []
    for w in WEEKS:
        cap = PEOPLE * DAYS[w]
        v = n["wk"][w]
        row.append(("**%s / %d**" if v > cap + 0.05 else "%s / %d") % (f1(v), cap))
    L.append("| **주별 합 / 쓸 수 있는 날** | %s | %s |" % (" | ".join(row), f1(n["total"])))
    L.append("")
    L.append("### 구역별 · 주 차별 (일, 한 사람이 하루 1일)\n")
    L.append("| 구역 | " + " | ".join("%s주 %s (%d일)" % (WNAME[w], WLABEL[w], DAYS[w]) for w in WEEKS) + " | 사내 로컬 | 개발 서버 |")
    L.append("|---|" + "---|" * (len(WEEKS) + 2))
    for z in "ABC":
        cells = []
        for w in WEEKS:
            v = n["zw"][(z, w)]
            cells.append(("**%s**" if v > DAYS[w] + 0.05 else "%s") % f1(v))
        d = sum(n["zw"][(z, w)] for w in WEEKS if w not in DEV)
        j = sum(n["zw"][(z, w)] for w in DEV)
        L.append("| %s | %s | %s | %s |" % (ZNAME[z], " | ".join(cells), f1(d), f1(j)))
    L.append("")
    L.append("굵은 숫자는 그 주에 한 사람이 할 수 있는 날보다 많은 것. '함께'는 세 사람에게 똑같이 나눴다.\n")
    L.append("### 바이브코딩이 줄여 주는 정도\n")
    L.append("| AI 효과 | 뜻 | 작업 수 | 일 |")
    L.append("|---|---|---|---|")
    for e in EFFECTS:
        ts = [k for k in tasks if k["eff"] == e]
        L.append("| %s | %s | %d | %s |" % (e, EFFECT_MEAN[e], len(ts), f1(sum(k["days"] for k in ts))))
    L.append("")
    L.append("### 층별\n")
    L.append("| 층 | 작업 수 | 일 |")
    L.append("|---|---|---|")
    for l in LAYERS:
        ts = [k for k in tasks if k["layer"] == l]
        L.append("| %s | %d | %s |" % (l, len(ts), f1(sum(k["days"] for k in ts))))
    L.append("")
    L.append("## 3. 기능별 작업\n")
    L.append("칸: **층** = 준비 / 화면 / 서버 / AI / 연동 / 확인 · **AI** = 바이브코딩이 줄여 주는 정도 · **일** = 한 사람 날 수(지시 · 검토 · 테스트 포함) · **주** = 주 차와 날짜(작업 하나는 한 주에만 둔다) · **어디서** = 사내 로컬 / 개발 서버. 근거(명세 절) · 먼저 끝나야 하는 것 · 구역은 엑셀에 있다.\n")
    for g in groups:
        gt = [k for k in tasks if grp(k["id"]) == g["id"]]
        L.append("### %s. %s (%s일)\n" % (g["id"], g["name"], f1(sum(k["days"] for k in gt))))
        L.append("| ID | 작업 | 층 | AI | 일 | 주 · 날짜 | 어디서 |")
        L.append("|---|---|---|---|---|---|---|")
        for f in features:
            if grp(f["id"]) != g["id"]:
                continue
            ft = [k for k in tasks if feat(k["id"]) == f["id"]]
            L.append("| **%s** | **%s** | | | **%s** | | |" % (f["id"], f["name"], f1(sum(k["days"] for k in ft))))
            for k in ft:
                L.append("| %s | %s | %s | %s | %s | %s주 · %s | %s |" % (k["id"], k["name"], k["layer"], k["eff"], f1(k["days"]), WNAME[k["week"]], WLABEL[k["week"]], k["place"]))
        L.append("")
    return "\n".join(L)


def xlsx(groups, features, tasks, path):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    wb = Workbook()
    ws = wb.active
    ws.title = "WBS"
    head = ["ID", "묶음", "기능", "작업", "층", "AI 효과", "일", "주 차", "날짜", "구역", "어디서", "근거", "먼저", "담당", "상태", "메모"]
    ws.append(head)
    hf = PatternFill("solid", fgColor="1F3A68")
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = hf
        c.alignment = Alignment(vertical="center", wrap_text=True)
    gname = {g["id"]: g["name"] for g in groups}
    fname = {f["id"]: f["name"] for f in features}
    for k in tasks:
        ws.append([k["id"], "%s. %s" % (grp(k["id"]), gname[grp(k["id"])]), "%s %s" % (feat(k["id"]), fname[feat(k["id"])]),
                   k["name"], k["layer"], k["eff"], k["days"], int(WNAME[k["week"]]), WLABEL[k["week"]], k["zone"], k["place"], k["ref"], k["pre"], "", "할 일", ""])
    thin = Side(style="thin", color="DDDDDD")
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=True)
            c.border = Border(bottom=thin)
        if row[10].value == "개발 서버":
            row[10].fill = PatternFill("solid", fgColor="FFF1E3")
    for col, w in zip("ABCDEFGHIJKLMNOP", [8, 22, 26, 60, 7, 8, 6, 7, 12, 6, 13, 26, 18, 10, 8, 20]):
        ws.column_dimensions[col].width = w
    ws.auto_filter.ref = "A1:P%d" % ws.max_row
    ws.freeze_panes = "E2"

    n = numbers(tasks)
    w2 = wb.create_sheet("주별 짐")
    w2.append(["구역"] + ["%s주 (%s, %d일)" % (WNAME[w], WLABEL[w], DAYS[w]) for w in WEEKS] + ["사내 로컬", "개발 서버"])
    for z in "ABC":
        w2.append([ZNAME[z]] + [round(n["zw"][(z, w)], 1) for w in WEEKS] +
                  [round(sum(n["zw"][(z, w)] for w in WEEKS if w not in DEV), 1), round(sum(n["zw"][(z, w)] for w in DEV), 1)])
    w2.append(["합 / 쓸 수 있는 날"] + ["%s / %d" % (f1(n["wk"][w]), PEOPLE * DAYS[w]) for w in WEEKS] +
              ["%s / %d" % (f1(n["dec"]), n["cap_dec"]), "%s / %d" % (f1(n["jan"]), n["cap_jan"])])
    w2.append([])
    w2.append(["묶음"] + ["%s주 %s" % (WNAME[w], WLABEL[w]) for w in WEEKS] + ["합"])
    for g in groups:
        w2.append(["%s. %s" % (g["id"], g["name"])] + [round(n["gw"][(g["id"], w)], 1) for w in WEEKS] +
                  [round(sum(n["gw"][(g["id"], w)] for w in WEEKS), 1)])
    w2.column_dimensions["A"].width = 30
    for c in w2[1] + w2[6]:
        c.font = Font(bold=True)
    wb.save(path)


SUMMARY = {
    "0": ("저장소 셋 뼈대, AI 규칙 파일, API 명세 확정, DB 설계, 사내 시스템 연결 틀.", "이게 잘돼야 뒤의 '많이' 작업이 빨라진다. 셋이 함께 한다."),
    "1": ("로그인 · 서버 권한 검사 · 사용자와 권한 · 면접위원 권한 · 시스템 상태 · 기록.", "사내 SSO도 12월에 사내 로컬에서 붙인다."),
    "2": ("유형 · 면접 종류 · 질문 유형 · 꼬리 질문 설정 · 리포트 항목 · 페르소나 · 질문 은행.", "LLM을 부르는 꼬리 질문 테스트만 ③으로 뺐다."),
    "3": ("엑셀 8종 · 일정 2종 올리기, 조 고치기, 보기 셋.", "받은 DB 구조로 5주 차부터 시작한다."),
    "4": ("채용 시스템에서 가져오기(샘플로 시작해 12/11 연동 정보를 받으면 실제로),", "첨부파일 글자 추출 · OCR, 관리자 화면."),
    "5": ("면접 방 WebSocket · 마이크 한 단말 · 이어 받기 · 화면.", "받아 적기 · 추천은 ③에서 채운다."),
    "6": ("사내 LLM 연결, 질문 하나를 끝까지 만들어 보기, Knox 미팅 소리 받기 시험.", "①과 함께 4일. 위험을 12월 초에 확인한다."),
    "7": ("신입 · 경력 사전 리포트와 질문, 야간 작업 · 잠금, 꼬리 질문 테스트,", "면접위원 화면과 내 질문 다시 만들기, 엑셀 내려받기."),
    "8": ("Knox 소리 확인 · 받아 적기 · 말한 사람 구분 · 꼬리 질문 추천(3초),", "AI 리포트(점수 없음) · 다시 시도 · Knox 메일."),
    "9": ("1/4 ~ 5 실제 사내 시스템으로 통합 확인, 1/6부터 Oracle · Redis · 배포 · SSO 주소 등록 · KMS,", "보안 · 정책 · 품질 · 부하 · 장애 확인, 1/13 보고."),
}


def summary_html(groups, tasks, out):
    n = numbers(tasks)

    def cell(v, w):
        if v < 0.05:
            return '<td class="c"></td>'
        lvl = min(4, int(v // 1.5) + 1)
        return '<td class="c"><span class="bar %s%d">%s</span></td>' % ("j" if w in DEV else "d", lvl, f1(v))

    rows = "".join("<tr><th class='gn'>%s. %s</th>%s<td class='tot'>%s</td></tr>" % (
        g["id"], html.escape(g["name"]), "".join(cell(n["gw"][(g["id"], w)], w) for w in WEEKS),
        f1(sum(n["gw"][(g["id"], w)] for w in WEEKS))) for g in groups)
    load = "".join("<td class='c %s'>%s / %d</td>" % ("over" if n["wk"][w] > PEOPLE * DAYS[w] + 0.05 else "ok", f1(n["wk"][w]), PEOPLE * DAYS[w]) for w in WEEKS)
    eff = "".join("<div class='e e%d'><b>%s</b> %s일<span>%s</span></div>" % (i, e, f1(sum(k["days"] for k in tasks if k["eff"] == e)), EFFECT_MEAN[e])
                  for i, e in enumerate(EFFECTS))
    cards = ""
    for g in groups:
        gt = [k for k in tasks if grp(k["id"]) == g["id"]]
        ws = sorted({ORDER[k["week"]] for k in gt})
        ws = [int(WNAME[WEEKS[ws[0]]]), int(WNAME[WEEKS[ws[-1]]])]
        a, b = SUMMARY[g["id"]]
        cards += "<div class='card'><div class='ch'><b>%s. %s</b><span>%s일 · %d~%d주</span></div><p>%s<br>%s</p></div>" % (
            g["id"], html.escape(g["name"]), f1(sum(k["days"] for k in gt)), ws[0], ws[-1], a, b)
    over = n["dec"] - n["cap_dec"]
    page = f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>WBS 한 장 요약</title><style>
body{{margin:0;background:#fff;font-family:'Malgun Gothic',sans-serif;color:#1f2430}}
.pg{{width:1080px;margin:0 auto;padding:26px 32px}}
h1{{font-size:22px;margin:0 0 4px}} .sub{{color:#666;font-size:13.5px;margin-bottom:16px}}
h2{{font-size:16px;margin:24px 0 10px;padding-left:10px;border-left:4px solid #2f5bd3}}
.kpis{{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}}
.k{{border:1px solid #e3e5ea;border-radius:8px;padding:12px 14px}} .k .l{{font-size:12.5px;color:#666}}
.k .v{{font-size:24px;font-weight:700;margin-top:2px}} .k .s{{font-size:12.5px;color:#666;margin-top:2px}}
.k.bad{{border-left:4px solid #d64545}} .k.bad .v{{color:#c03030}}
table{{border-collapse:collapse;width:100%}}
.gantt th,.gantt td{{border-bottom:1px solid #eef0f3;padding:6px 4px;font-size:13px}}
.gantt thead th{{font-weight:600;color:#555;text-align:center;font-size:12.5px}}
.pd{{background:#eaf0ff;color:#2f5bd3}} .pj{{background:#fff1e3;color:#b8620c}}
.gn{{text-align:left;width:290px;font-weight:600}} .c{{text-align:center;width:80px}} .tot{{text-align:right;width:50px;font-weight:600}}
.bar{{display:inline-block;min-width:44px;border-radius:4px;padding:2px 0;font-size:12.5px}}
.d1{{background:#e6edff}}.d2{{background:#c7d6ff}}.d3{{background:#9db6fb}}.d4{{background:#6f92f0;color:#fff}}
.j1{{background:#ffefdf}}.j2{{background:#ffd9b0}}.j3{{background:#ffbd7a}}.j4{{background:#f0953a;color:#fff}}
.load th{{text-align:left}} .over{{color:#c03030;font-weight:700}} .ok{{color:#2c7a4b}}
.note{{font-size:12.5px;color:#777;margin-top:6px}}
.effs{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}}
.e{{border:1px solid #e3e5ea;border-radius:8px;padding:10px 14px;font-size:14px}} .e span{{display:block;font-size:12.5px;color:#666;margin-top:4px;line-height:1.5}}
.e0{{border-left:4px solid #2c7a4b}} .e1{{border-left:4px solid #c9a227}} .e2{{border-left:4px solid #d64545}}
ol.dec{{margin:0;padding-left:20px}} ol.dec li{{margin:6px 0;font-size:14px;line-height:1.5}} ol.dec .why{{color:#666;font-size:13px}}
.cards{{display:grid;grid-template-columns:1fr 1fr;gap:10px}}
.card{{border:1px solid #e3e5ea;border-radius:8px;padding:10px 14px}}
.ch{{display:flex;justify-content:space-between;font-size:14px}} .ch span{{color:#666;font-size:12.5px}}
.card p{{margin:6px 0 0;font-size:13px;color:#444;line-height:1.55}}
</style></head><body><div class="pg">
<h1>DSInterview 기능별 WBS — 새로 개발 · 바이브코딩 전제</h1>
<div class="sub">AI 코딩 도구가 코드를 만들고 사람은 지시 · 검토 · 확인 · 1월 5일까지 사내 로컬에서 실제 사내 시스템으로 개발 → 1월 6일부터 개발 서버 → 1월 15일 1단계 완료 · 3명 기준</div>
<div class="kpis">
<div class="k"><div class="l">일 전체 ({len(tasks)}개 작업)</div><div class="v">{f1(n['total'])}일</div><div class="s">쓸 수 있는 날 {n['cap_dec'] + n['cap_jan']}일 (3명 × 33일)</div></div>
<div class="k bad"><div class="l">{LOCAL_NAME}</div><div class="v">{f1(n['dec'])} / {n['cap_dec']}일</div><div class="s">약 {over:.0f}일 넘침</div></div>
<div class="k"><div class="l">{DEV_NAME}</div><div class="v">{f1(n['jan'])} / {n['cap_jan']}일</div><div class="s">약 {n['cap_jan'] - n['jan']:.0f}일 남음</div></div>
</div>
<h2>언제 무엇을 만드나 (칸 안 숫자 = 그 주에 드는 날 수)</h2>
<table class="gantt"><thead>
<tr><th></th><th colspan="6" class="pd">사내 로컬 개발 (~1/5)</th><th colspan="2" class="pj">개발 서버 (1/6~)</th><th></th></tr>
<tr><th></th>{''.join('<th>%s주<br><span style="font-weight:400;color:#888">%s</span></th>' % (WNAME[w], WLABEL[w]) for w in WEEKS)}<th>합</th></tr>
</thead><tbody>{rows}<tr class="load"><th>주별 합 / 쓸 수 있는 날</th>{load}<td></td></tr></tbody></table>
<div class="note">빨간 숫자 = 그 주에 3명이 할 수 있는 날보다 일이 많다. 8 · 9주는 연휴로 4일씩, 10주는 1/4 ~ 5(사내 로컬 2일)와 1/6 ~ 8(개발 서버 3일)로 나눴다.</div>
<h2>바이브코딩이 줄여 주는 정도</h2>
<div class="effs">{eff}</div>
<h2>정해 주실 것</h2>
<ol class="dec">
<li><b>사내 로컬 개발 기간(~1/5)에 넘치는 약 {over:.0f}일을 어떻게 할까요?</b> <span class="why">— 권장: 12/4에 화면 2개 · API 2묶음으로 바이브코딩 속도를 재고 다시 잡는다. 그래도 넘치면 면접 방 품질 다듬기를 2단계로.</span></li>
<li><b>사내 로컬 PC에서 AI 코딩 도구를 쓸 수 있나요?</b> <span class="why">— 바이브코딩 전제. 사내 시스템 연동은 사내 로컬에서 된다(12/1 확인).</span></li>
<li><b>개발 서버를 1월 6일에 바로 쓸 수 있나요?</b> <span class="why">— 늦어지면 개발 서버 확인 기간(8일)이 줄어든다.</span></li>
</ol>
<h2>묶음별로 무엇을 만드나</h2>
<div class="cards">{cards}</div>
</div></body></html>"""
    open(out, "w", encoding="utf-8").write(page)


def main():
    groups, features, tasks = parse()
    body = md(groups, features, tasks)
    s = open(MD, encoding="utf-8").read()
    assert "<!-- WBS:시작 -->" in s and "<!-- WBS:끝 -->" in s, "표 자리 표시를 찾지 못함"
    s = re.sub(r"(<!-- WBS:시작 -->\n).*?(<!-- WBS:끝 -->)", lambda m: m.group(1) + body + "\n" + m.group(2), s, flags=re.S)
    open(MD, "w", encoding="utf-8").write(s)
    xlsx(groups, features, tasks, XLSX)
    summary_html(groups, tasks, sys.argv[1] if len(sys.argv) > 1 else HTML)
    n = numbers(tasks)
    print("작업 %d개, %s일 / 사내 로컬 %s(%d) / 개발 서버 %s(%d)" % (len(tasks), f1(n["total"]), f1(n["dec"]), n["cap_dec"], f1(n["jan"]), n["cap_jan"]))


if __name__ == "__main__":
    main()

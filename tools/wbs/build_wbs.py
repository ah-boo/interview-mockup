# docs/wbs-v2.md 의 표 부분과 docs/wbs-v2.xlsx 를 wbs_data.py 에서 만든다.
# 실행: python tools/wbs/build_wbs.py
# md 는 <!-- WBS:시작 --> ~ <!-- WBS:끝 --> 사이만 바꾼다(앞뒤 글은 손으로 고친다).
import os, re, sys
from collections import defaultdict, OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from wbs_data import GROUPS  # noqa: E402

WEEKS = OrderedDict([("5", ("11/30", "12/4", 5)), ("6", ("12/7", "12/11", 5)), ("7", ("12/14", "12/18", 5)),
                     ("8", ("12/21", "12/24", 4)), ("9", ("12/28", "12/31", 4)), ("10", ("1/4", "1/8", 5)),
                     ("11", ("1/11", "1/15", 5))])
KINDS = ["사내 연동", "실제 데이터", "회의 결정 맞추기", "새로 만들기", "품질 확인", "결정 받기", "점검 · 문서"]
ZONES = ["A", "B", "C", "함께"]
PLACES = ["로컬", "로컬 · 사내망", "개발 서버", "로컬 · 개발 서버"]
LOCAL_WEEKS = ["5", "6", "7", "8", "9"]
SERVER_WEEKS = ["10", "11"]
PEOPLE = 3


def parse():
    groups, features, tasks = [], [], []
    for row in GROUPS:
        depth = row[0].count(".")
        if depth == 0:
            groups.append({"id": row[0], "name": row[1]})
        elif depth == 1:
            features.append({"id": row[0], "name": row[1], "poc": row[2], "ref": row[3]})
        else:
            i, name, kind, poc, ref, dev, pre, days, week, zone, place = row
            assert kind in KINDS, (i, kind)
            assert place in PLACES, (i, place)
            assert zone in ZONES, (i, zone)
            tasks.append(dict(id=i, name=name, kind=kind, poc=poc, ref=ref, dev=dev, pre=pre,
                              days=float(days), week=week, zone=zone, place=place))
    return groups, features, tasks


def week_list(w):
    """'6~7' → ['6','7'], '6, 10' → ['6','10'], '5~11' → 5..11"""
    out = []
    for part in w.replace(" ", "").split(","):
        if "~" in part:
            a, b = part.split("~")
            out += [str(x) for x in range(int(a), int(b) + 1)]
        else:
            out.append(part)
    return out


def fmt(x):
    return ("%g" % x) if x else "0"


def by_week(tasks):
    """구역 × 주 차 일수. 주가 여러 개면 똑같이 나눈다."""
    t = defaultdict(float)
    for k in tasks:
        ws = week_list(k["week"])
        for w in ws:
            share = k["days"] / len(ws)
            if k["zone"] == "함께":
                for z in "ABC":
                    t[(z, w)] += share / 3
            else:
                t[(k["zone"], w)] += share
    return t


def md(groups, features, tasks):
    L = []
    feat_of = lambda tid: tid.rsplit(".", 1)[0]
    total = sum(k["days"] for k in tasks)

    # 2. 한눈에
    L.append("## 2. 한눈에\n")
    L.append("### 기능 묶음별\n")
    L.append("| 묶음 | 기능 수 | 작업 수 | 남은 일(일) |")
    L.append("|---|---|---|---|")
    for g in groups:
        fs = [f for f in features if f["id"].split(".")[0] == g["id"]]
        ts = [k for k in tasks if k["id"].split(".")[0] == g["id"]]
        L.append("| %s %s | %d | %d | %s |" % (g["id"], g["name"], len(fs), len(ts), fmt(sum(k["days"] for k in ts))))
    L.append("| **합계** | %d | %d | **%s** |" % (len(features), len(tasks), fmt(total)))
    L.append("")
    L.append("### 남은 일의 종류별\n")
    L.append("| 종류 | 뜻 | 작업 수 | 일 |")
    L.append("|---|---|---|---|")
    meaning = {
        "사내 연동": "PoC의 가짜 · 빈 자리를 사내 시스템(SSO · LLM · Whisper · 채용 시스템 · 메일 등)에 붙인다",
        "실제 데이터": "견본 값 · 가정한 양식을 고객이 준 실제 값 · 양식으로 바꾼다",
        "회의 결정 맞추기": "PoC가 회의 결정(평가 제외 · 상태 관리 제외 · OCR 등)과 어긋난 곳을 고친다",
        "새로 만들기": "PoC에 없어서 새로 만든다",
        "품질 확인": "코드는 있고, 실제 데이터 · 사내 AI로 돌려 보고 다듬는다",
        "결정 받기": "고객 · 현업의 답이 있어야 만들 수 있다. 일수는 답을 받은 뒤 반영하는 일",
        "점검 · 문서": "점검 · 보고 · 안내 · 회의",
    }
    for kd in KINDS:
        ts = [k for k in tasks if k["kind"] == kd]
        L.append("| %s | %s | %d | %s |" % (kd, meaning[kd], len(ts), fmt(sum(k["days"] for k in ts))))
    L.append("")

    # 어디서
    L.append("### 어디서 하는가 (12월 로컬 · 1월 개발 서버)\n")
    L.append("| 어디서 | 뜻 | 작업 수 | 일 |")
    L.append("|---|---|---|---|")
    pm = {"로컬": "로컬 PC에서 한다. 사내 시스템이 없어도 된다",
          "로컬 · 사내망": "로컬 PC에서 사내 LLM · Whisper · 인사 정보 같은 사내 API를 부른다(가정)",
          "개발 서버": "개발 서버가 있어야 한다(접속 허용 · 주소 · 서버 설정이 필요한 것)",
          "로컬 · 개발 서버": "둘 다(회의 · 시연)"}
    for pl in PLACES:
        ts = [k for k in tasks if k["place"] == pl]
        L.append("| %s | %s | %d | %s |" % (pl, pm[pl], len(ts), fmt(sum(k["days"] for k in ts))))
    t0 = by_week(tasks)
    lw = sum(t0[(z, w)] for z in "ABC" for w in LOCAL_WEEKS)
    sw = sum(t0[(z, w)] for z in "ABC" for w in SERVER_WEEKS)
    lc = PEOPLE * sum(WEEKS[w][2] for w in LOCAL_WEEKS)
    sc = PEOPLE * sum(WEEKS[w][2] for w in SERVER_WEEKS)
    L.append("")
    L.append("| 기간 | 주 차 | 넣은 일 | 일할 수 있는 날(3명) | 남음(+) · 넘침(-) |")
    L.append("|---|---|---|---|---|")
    L.append("| 로컬 개발 (11/30 ~ 12/31) | 5 ~ 9주 | %g | %d | %+g |" % (round(lw, 1), lc, round(lc - lw, 1)))
    L.append("| 개발 서버 적용 · 테스트 (1/4 ~ 1/15) | 10 ~ 11주 | %g | %d | %+g |" % (round(sw, 1), sc, round(sc - sw, 1)))
    L.append("")

    # 주별 짐
    L.append("### 주 차별 짐 (구역별, 일)\n")
    L.append("한 사람이 한 구역을 맡는다고 보고 더했다. '함께'는 세 사람에게 똑같이 나눴고, 주가 여러 개인 작업은 그 주들에 똑같이 나눴다. 일할 수 있는 날을 넘는 칸은 **굵게** 적었다.\n")
    t = by_week(tasks)
    L.append("| 구역 | " + " | ".join("%s주 (%s ~ %s, %d일)" % (w, a, b, d) for w, (a, b, d) in WEEKS.items()) + " | 합 |")
    L.append("|---|" + "---|" * (len(WEEKS) + 1))
    for z in "ABC":
        cells, s = [], 0
        for w, (_, _, d) in WEEKS.items():
            v = round(t[(z, w)], 1)
            s += v
            cells.append(("**%g**" % v) if v > d else ("%g" % v))
        L.append("| %s | %s | %g |" % (z, " | ".join(cells), round(s, 1)))
    cap = sum(d for _, _, d in WEEKS.values())
    L.append("| 일할 수 있는 날 | " + " | ".join(str(d) for _, _, d in WEEKS.values()) + " | %d |" % cap)
    L.append("")

    # 3. 기능별 작업
    L.append("## 3. 기능별 작업\n")
    L.append("칸: **종류** = 남은 일의 종류(2절) · **PoC** = PoC 상태 · **개발팀** = 개발팀 WBS 번호(`-` 는 우리만 찾은 일) · **먼저** = 먼저 끝나야 하거나 받아야 하는 것 · **일** = 한 사람 날 수 · **주** = 제안하는 주 차 · **구역** = A 공통 · 설정 / B 신입 / C 경력 / 함께 · **어디서** = 로컬 / 로컬 · 사내망 / 개발 서버(2절)\n")
    for g in groups:
        L.append("### %s. %s\n" % (g["id"], g["name"]))
        for f in [f for f in features if f["id"].split(".")[0] == g["id"]]:
            ts = [k for k in tasks if feat_of(k["id"]) == f["id"]]
            L.append("**%s %s** — PoC: %s · 근거: %s · 남은 일 %s일\n" % (f["id"], f["name"], f["poc"], f["ref"], fmt(sum(k["days"] for k in ts))))
            L.append("| ID | 작업 | 종류 | PoC | 개발팀 | 먼저 | 일 | 주 | 구역 | 어디서 |")
            L.append("|---|---|---|---|---|---|---|---|---|---|")
            for k in ts:
                L.append("| %s | %s | %s | %s | %s | %s | %s | %s | %s | %s |" % (
                    k["id"], k["name"], k["kind"], k["poc"], k["dev"], k["pre"] or "-", fmt(k["days"]), k["week"], k["zone"], k["place"]))
            L.append("")
    return "\n".join(L)


def xlsx(groups, features, tasks, path):
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "WBS"
    head = ["ID", "묶음", "기능", "작업", "남은 일 종류", "PoC 상태", "근거", "개발팀 WBS", "먼저 끝나야 하는 것", "일(MD)", "주 차", "구역", "어디서", "담당", "상태", "메모"]
    ws.append(["DSInterview 기능별 WBS 초안 (2026-11-30) — 원본 docs/wbs-v2.md · tools/wbs/wbs_data.py"])
    ws.append(["PoC(backend 9426e52 · agent 3f053e7 · docs 12b6450) 기준 남은 일. 일수는 임의로 잡은 것. 담당 · 상태 칸은 채워 쓰는 칸"])
    ws.append([])
    ws.append(head)
    hrow = ws.max_row
    navy = PatternFill("solid", fgColor="1F3864")
    gfill = PatternFill("solid", fgColor="D9E1F2")
    ffill = PatternFill("solid", fgColor="F2F2F2")
    thin = Side(style="thin", color="BFBFBF")
    for c in ws[hrow]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = navy
        c.alignment = Alignment(vertical="center", horizontal="center", wrap_text=True)
    gname = {g["id"]: g["name"] for g in groups}
    fname = {f["id"]: f["name"] for f in features}
    for g in groups:
        ws.append([g["id"], g["name"]])
        for c in ws[ws.max_row]:
            c.fill = gfill
            c.font = Font(bold=True)
        for f in [f for f in features if f["id"].split(".")[0] == g["id"]]:
            ws.append([f["id"], g["name"], f["name"], "", "", f["poc"], f["ref"]])
            for c in ws[ws.max_row]:
                c.fill = ffill
                c.font = Font(bold=True)
            for k in [k for k in tasks if k["id"].rsplit(".", 1)[0] == f["id"]]:
                ws.append([k["id"], gname[g["id"]], fname[f["id"]], k["name"], k["kind"], k["poc"], k["ref"], k["dev"],
                           k["pre"], k["days"], k["week"], k["zone"], k["place"], "", "남음", ""])
    last = ws.max_row
    ws.append([])
    ws.append(["", "", "", "합계", "", "", "", "", "", "=SUM(J%d:J%d)" % (hrow + 1, last)])
    ws[ws.max_row][3].font = Font(bold=True)
    widths = [8, 16, 24, 60, 14, 12, 26, 12, 22, 8, 8, 7, 14, 10, 8, 24]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    for row in ws.iter_rows(min_row=hrow, max_row=last):
        for c in row:
            c.border = Border(top=thin, bottom=thin, left=thin, right=thin)
            if c.row > hrow:
                c.alignment = Alignment(vertical="top", wrap_text=True)
    ws.freeze_panes = ws.cell(row=hrow + 1, column=5)
    ws.auto_filter.ref = "A%d:P%d" % (hrow, last)
    ws["A1"].font = Font(bold=True, size=13)

    # 주별 짐
    s = wb.create_sheet("주별 짐")
    s.append(["구역 × 주 차 일수(일). '함께'는 셋으로 나눔, 여러 주 작업은 주마다 똑같이 나눔"])
    s.append(["구역"] + ["%s주 %s~%s" % (w, a, b) for w, (a, b, _) in WEEKS.items()] + ["합"])
    t = by_week(tasks)
    red = Font(bold=True, color="C00000")
    for z in "ABC":
        vals = [round(t[(z, w)], 1) for w in WEEKS]
        s.append([z] + vals + [round(sum(vals), 1)])
        for j, (w, (_, _, d)) in enumerate(WEEKS.items()):
            if vals[j] > d:
                s.cell(row=s.max_row, column=j + 2).font = red
    s.append(["일할 수 있는 날"] + [d for _, _, d in WEEKS.values()] + [sum(d for _, _, d in WEEKS.values())])
    for c in s[2]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = navy
    s.column_dimensions["A"].width = 16
    for i in range(2, len(WEEKS) + 3):
        s.column_dimensions[get_column_letter(i)].width = 14

    # 종류별
    k2 = wb.create_sheet("종류별")
    k2.append(["남은 일 종류", "작업 수", "일"])
    for kd in KINDS:
        ts = [k for k in tasks if k["kind"] == kd]
        k2.append([kd, len(ts), sum(k["days"] for k in ts)])
    for c in k2[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = navy
    k2.column_dimensions["A"].width = 18
    wb.save(path)


def main():
    groups, features, tasks = parse()
    ids = [r[0] for r in GROUPS]
    assert len(ids) == len(set(ids)), "ID 겹침"
    body = md(groups, features, tasks)
    mdpath = os.path.join(ROOT, "docs", "wbs-v2.md")
    with open(mdpath, encoding="utf-8") as f:
        text = f.read()
    assert "<!-- WBS:시작 -->" in text and "<!-- WBS:끝 -->" in text, "표 자리 표시를 찾지 못함"
    new = re.sub(r"(<!-- WBS:시작 -->\n).*?(<!-- WBS:끝 -->)", lambda m: m.group(1) + body + "\n" + m.group(2), text, flags=re.S)
    with open(mdpath, "w", encoding="utf-8", newline="\n") as f:
        f.write(new)
    xlsx(groups, features, tasks, os.path.join(ROOT, "docs", "wbs-v2.xlsx"))
    print("작업 %d건, 합계 %g일" % (len(tasks), sum(k["days"] for k in tasks)))
    t = by_week(tasks)
    for z in "ABC":
        print(z, [round(t[(z, w)], 1) for w in WEEKS])


if __name__ == "__main__":
    main()

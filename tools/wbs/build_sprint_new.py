# 새 WBS(wbs_new_data.py)에서 스프린트 문서의 표 부분을 만든다.
# 사용: PYTHONIOENCODING=utf-8 python tools/wbs/build_sprint_new.py
# docs/sprint-plan-new-build.md 의 <!-- 스프린트:시작 --> ~ <!-- 스프린트:끝 --> 사이를 바꾼다.
# 스프린트의 목표 · 끝나는 기준 · 받을 것은 아래 SPRINTS 에 적는다(손으로 쓰는 부분).
import os, re, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build_wbs_new as W

ROOT = os.path.dirname(os.path.dirname(HERE))
MD = os.path.join(ROOT, "docs", "sprint-plan-new-build.md")

SPRINTS = [
    dict(no=1, weeks=[], period="11/23 ~ 11/27", place="설계(목업 · 문서)", past=True,
         goal="설계 확정: 4차 미팅 반영, 새 목업, 개발 인계 문서",
         done=["4차 미팅(11/25)에서 범위를 정했다: 평가 제외, 신입 · 경력 분리, 용어(지원자 · 면접위원), 다중 페르소나 등",
               "신입 · 경력 지원자 DB 구조를 받았다(11/26, 신입 테이블 8 · 경력 7)",
               "새 목업을 Vue 3 프로젝트로 만들었다(11/26 ~ 27): 관리자 메뉴 다섯(신입 · 경력 · 에이전트 관리 · 페르소나 · 시스템 관리), 면접위원 화면(신입 조 면접 · 경력 사전 리포트 · 면접 방 · 면접 후)",
               "개발 인계 문서(dev-handoff.md)를 썼고, 목업을 개발팀에 넘겼다(11/27). 개발팀 v2 화면이 이 목업에서 출발했다",
               "기획서 · User Flow · 기술검토 PPT, 상세화면설계서 견본을 만들었다(11/23 ~ 25)"],
         need=[]),
    dict(no=2, weeks=["5"], period="11/30 ~ 12/4", place="사내 로컬",
         goal="바이브코딩 준비, AI 길 뚫기 시작",
         done=["저장소 셋(화면 · 서버 · AI 서버)이 사내 로컬에서 한 번에 뜨고, AI 규칙 파일 · 지시문 틀이 들어갔다",
               "API 명세와 DB 설계 ①(받은 신입 · 경력 테이블)에 셋이 합의했다",
               "우리 코드에서 사내 LLM을 한 번 불러 답을 받았다",
               "**속도 재기(12/4)**: 화면 2개 · API 2묶음을 바이브코딩으로 만들고 걸린 시간을 적었다. 이 값으로 S3부터 일수를 다시 잡는다"],
         need=["**바로(S1)**: 사내 로컬 PC에서 AI 코딩 도구를 쓸 수 있는지 확인",
               "12/2 현업 회의 답(엑셀 양식 · 야간 생성 시간대 · 메일 시점 등)",
               "12/4 Knox 미팅 화상 음성을 받는 방식",
               "유저 · 부서 표, 사내 LLM 키, 신입 실제 엑셀 양식"]),
    dict(no=3, weeks=["6"], period="12/7 ~ 12/11", place="사내 로컬",
         goal="로그인 · 권한, 지원자 데이터가 들어오는 길",
         done=["개발용 로그인으로 관리자 · 면접위원이 자기 메뉴만 보고, 관리자 전용 API가 면접위원에게 403을 준다",
               "신입 엑셀 8종을 올리면 지원자 목록이 생기고, 다시 올려도 면접일이 지난 지원자는 그대로다",
               "경력 샘플을 가져오면 지원자 · 일정이 생긴다",
               "지원자 1명의 사전 리포트 → 질문이 사내 AI로 끝까지 만들어진다(②)",
               "Knox 미팅 소리가 AI 서버까지 온다(②)"],
         need=["12/11 핵심 자료: 채용 시스템 연동 정보 · 면접 종류 코드"]),
    dict(no=4, weeks=["7"], period="12/14 ~ 12/18", place="사내 로컬",
         goal="설정 · 일정 · 첨부파일을 마치고 AI 본격 시작",
         done=["일정 엑셀 2종을 올리면 조가 생기고, 조에 든 면접위원에게 권한이 저절로 생긴다",
               "에이전트의 유형 · 면접 종류 · 질문 유형을 저장하고 다시 열면 그대로다",
               "첨부파일 글자 추출 상태 넷(정상 · 글자 적음 · 실패 · 추출 중)이 보이고 다시 추출이 된다",
               "두 단말이 한 면접 방에 들어가 마이크 한 대 · 듣기 전용 · 이어 받기가 된다"],
         need=["12/18 현업 확인 마감: 리포트 항목 기본값(점수 없음), 금지 질문 기준"]),
    dict(no=5, weeks=["8"], period="12/21 ~ 12/24 (4일)", place="사내 로컬",
         goal="질문 만들기 · 받아 적기 · 사내 연동",
         done=["야간 작업이 지원자 × 면접 종류마다 질문을 만들고, 결과 상태가 남고, 면접일부터 잠긴다",
               "사내 SSO로 로그인한다",
               "실제 채용 시스템에서 경력 지원자를 가져온다(연동 정보를 받았다면)",
               "면접 방에서 말이 받아 적기 창에 글로 찍힌다"],
         need=["사내 이력서 추출 도구(OCR) 사용 방법"]),
    dict(no=6, weeks=["9", "10a"], period="12/28 ~ 1/5 (6일)", place="사내 로컬",
         goal="면접위원 화면 · 실시간 추천 · AI 리포트, 사내 로컬 개발 마감",
         done=["면접위원이 신입 조 면접에서 지원자를 넘기며 사전 리포트 · 질문을 보고, 자기 질문을 다시 만든다",
               "경력 면접 방이 처음부터 끝까지 돈다: 받아 적기 → 물은 질문 알아보기 → 꼬리 질문 추천 · 채택",
               "면접을 끝내면 AI 리포트가 만들어지고 면접위원마다 Knox 메일이 간다. 실패하면 다시 시도한다",
               "**1/5 통합 확인**: 신입 · 경력 흐름을 실제 사내 시스템으로 처음부터 끝까지 돌려 통과했다 = 사내 로컬 개발 끝"],
         need=["보안 정책(보관 기간 · 지우기)", "개발 서버 · Oracle · Redis 접속 정보(1/5까지)"]),
    dict(no=7, weeks=["10b"], period="1/6 ~ 1/8 (3일)", place="개발 서버",
         goal="개발 서버에 올리기",
         done=["개발 서버에 배포했고 HTTPS · WebSocket이 통한다(Oracle · Redis)",
               "개발 서버 주소에서 사내 SSO로 로그인한다",
               "개발 서버에서 신입 흐름을 처음부터 끝까지 확인했다"],
         need=["KMS 방식", "녹음 · 개인정보 동의 문구"]),
    dict(no=8, weeks=["11"], period="1/11 ~ 1/15", place="개발 서버",
         goal="개발 서버 확인 · 1단계 완료",
         done=["개발 서버에서 경력 흐름(면접 방 · 리포트 · 메일)을 처음부터 끝까지 확인했다",
               "보안 점검(모든 API 권한 · 비밀값 · 기록), 부하 · 장애 확인을 마쳤다",
               "1/13 보고, 1/15 1단계 완료"],
         need=["사업부 · 총괄 권한의 층(고객 결정)"]),
]


def f1(x):
    return W.f1(x)


def main():
    groups, features, tasks = W.parse()
    n = W.numbers(tasks)
    weeks_all = [w for s in SPRINTS for w in s["weeks"]]
    assert sorted(weeks_all) == sorted(W.WEEKS), "스프린트가 모든 주를 덮어야 한다"
    L = []

    L.append("## 3. 한눈에\n")
    L.append("| 스프린트 | 기간 | 어디서 | 목표 | 넣은 일 / 쓸 수 있는 날 |")
    L.append("|---|---|---|---|---|")
    for s in SPRINTS:
        if s.get("past"):
            L.append("| S%d | %s | %s | %s | 끝남(WBS 밖) |" % (s["no"], s["period"], s["place"], s["goal"]))
            continue
        load = sum(n["wk"][w] for w in s["weeks"])
        cap = W.PEOPLE * sum(W.DAYS[w] for w in s["weeks"])
        mark = "**%s / %d**" if load > cap + 0.05 else "%s / %d"
        L.append("| S%d | %s | %s | %s | %s |" % (s["no"], s["period"], s["place"], s["goal"], mark % (f1(load), cap)))
    L.append("")
    L.append("굵은 숫자는 넘치는 스프린트. 일은 한 사람이 하는 날 수, 쓸 수 있는 날은 3명 × 일하는 날.\n")

    L.append("### 구역별 짐 (일, 쓸 수 있는 날 = 한 사람의 일하는 날)\n")
    live = [s for s in SPRINTS if not s.get("past")]
    L.append("| 구역 | " + " | ".join("S%d (%d일)" % (s["no"], sum(W.DAYS[w] for w in s["weeks"])) for s in live) + " |")
    L.append("|---|" + "---|" * len(live))
    for z in "ABC":
        cells = []
        for s in live:
            v = sum(n["zw"][(z, w)] for w in s["weeks"])
            cap = sum(W.DAYS[w] for w in s["weeks"])
            cells.append(("**%s**" if v > cap + 0.05 else "%s") % f1(v))
        L.append("| %s | %s |" % (W.ZNAME[z], " | ".join(cells)))
    L.append("")

    L.append("## 4. 스프린트별 계획\n")
    for s in SPRINTS:
        if s.get("past"):
            L.append("### S%d. %s — %s (끝남)\n" % (s["no"], s["period"], s["goal"]))
            L.append("- 어디서: %s · 지난 주라 WBS 작업은 없고, 한 일을 기록으로 남긴다(git 기록 기준)" % s["place"])
            L.append("")
            L.append("**한 일**\n")
            for d in s["done"]:
                L.append("- [x] " + d)
            L.append("")
            continue
        ts = [k for k in tasks if k["week"] in s["weeks"]]
        load = sum(k["days"] for k in ts)
        cap = W.PEOPLE * sum(W.DAYS[w] for w in s["weeks"])
        L.append("### S%d. %s — %s\n" % (s["no"], s["period"], s["goal"]))
        L.append("- 어디서: %s · 작업 %d개 · 넣은 일 %s일 / 쓸 수 있는 날 %d일" % (s["place"], len(ts), f1(load), cap))
        L.append("")
        L.append("**끝나는 기준** (금요일 시연에서 목업과 같은 순서로 눌러 확인한다)\n")
        for d in s["done"]:
            L.append("- [ ] " + d)
        L.append("")
        L.append("**받을 것 · 확인할 것**\n")
        for d in s["need"]:
            L.append("- " + d)
        L.append("")
        L.append("| 구역 | ID | 작업 | 일 | 먼저 |")
        L.append("|---|---|---|---|---|")
        for z in ["함께", "A", "B", "C"]:
            for k in ts:
                if k["zone"] == z:
                    day = "" if len(s["weeks"]) == 1 else " (%s)" % W.WLABEL[k["week"]]
                    L.append("| %s | %s | %s%s | %s | %s |" % (z, k["id"], k["name"], day, f1(k["days"]), k["pre"] or ""))
        L.append("")

    body = "\n".join(L)
    s = open(MD, encoding="utf-8").read()
    assert "<!-- 스프린트:시작 -->" in s and "<!-- 스프린트:끝 -->" in s, "자리 표시를 찾지 못함"
    s = re.sub(r"(<!-- 스프린트:시작 -->\n).*?(<!-- 스프린트:끝 -->)", lambda m: m.group(1) + body + "\n" + m.group(2), s, flags=re.S)
    open(MD, "w", encoding="utf-8").write(s)
    print("스프린트 %d개, 작업 %d개" % (len(SPRINTS), len(tasks)))


if __name__ == "__main__":
    main()

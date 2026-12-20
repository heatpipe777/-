// 화면 배치 자동 점검 도구
// 에뮬레이터/폰에 설치된 앱(디버그 빌드)에 연결해서, 주요 화면을 차례로 열며
// ① 화면 밖으로 삐져나간 요소 ② 옆으로 넘기는 줄의 마지막 칸이 잘리는지 ③ 말줄임 없이 잘린 글자를 찾아요.
//
// 사용법 (프로젝트 폴더 밖에서 adb 실행):
//   adb forward tcp:9444 localabstract:webview_devtools_remote_<번호>
//   node scripts/layout-audit.mjs
const PORT = process.env.AUDIT_PORT || 9444; // 받아가게 전용 포트 (다른 작업방은 9333 사용)

const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
const page = pages.find((p) => p.type === "page" && p.url.startsWith("https://localhost"));
if (!page) throw new Error("앱 화면을 찾지 못했어요. 앱이 켜져 있는지 확인하세요.");

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let seq = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise((res) => {
    const id = ++seq;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 페이지 안에서 쓰는 도우미
const HELPERS = `
window.__audit = {
  click(text) {
    const els = [...document.querySelectorAll("button, [role=button], a")].filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      if (el.tagName === "A" && /^https?:/.test(el.getAttribute("href") || "") && !el.href.startsWith(location.origin)) return false;
      const label = (el.getAttribute("aria-label") || "") + " " + el.innerText.replace(/\\s+/g, " ");
      return label.includes(text);
    });
    els.sort((a, b) => a.innerText.length - b.innerText.length);
    if (!els[0]) return false;
    els[0].click();
    return true;
  },
  check(screen) {
    const vw = document.documentElement.clientWidth;
    const issues = [];
    const label = (el) => (el.innerText || el.getAttribute("aria-label") || el.tagName).replace(/\\s+/g, " ").trim().slice(0, 30);
    const visible = (el) => {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden" || +s.opacity === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const clipAncestor = (el) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (s.overflowX !== "visible" || s.overflow !== "visible") return p;
      }
      return null;
    };
    // ① 화면 밖으로 삐져나간 요소 (잘라주는 부모가 없는 경우)
    for (const el of document.querySelectorAll("body *")) {
      if (!visible(el) || el.closest("[aria-hidden=true]")) continue;
      const r = el.getBoundingClientRect();
      if ((r.right > vw + 1 || r.left < -1) && !clipAncestor(el) && getComputedStyle(el).position !== "fixed") {
        issues.push({ type: "화면 밖으로 나감", el: label(el), left: Math.round(r.left), right: Math.round(r.right), vw });
      }
    }
    // ② 가로 스크롤 줄: 끝까지 넘겼을 때 마지막 칸이 흐림/가장자리에 가리는지
    for (const row of document.querySelectorAll("*")) {
      const s = getComputedStyle(row);
      if (!(s.overflowX === "auto" || s.overflowX === "scroll") || row.scrollWidth <= row.clientWidth + 1 || !visible(row)) continue;
      const prev = row.scrollLeft;
      row.scrollLeft = row.scrollWidth;
      const items = [...row.children].filter((c) => !c.hasAttribute("data-scroll-end") && visible(c));
      const last = items[items.length - 1];
      const rr = row.getBoundingClientRect();
      // 흐림 효과(마스크)는 "transparent" 또는 "rgba(0, 0, 0, 0)"로 나타나요
      const maskStr = (s.webkitMaskImage || "") + (s.maskImage || "");
      const mask = /transparent|rgba\\([^)]*,\\s*0\\)/.test(maskStr) ? 24 : 0;
      const limit = Math.min(rr.right, vw) - mask;
      if (last) {
        const lr = last.getBoundingClientRect();
        if (lr.right > limit + 1) issues.push({ type: "가로 줄 마지막 칸 잘림", el: label(last), right: Math.round(lr.right), limit: Math.round(limit) });
      }
      // 첫 칸도 확인
      row.scrollLeft = 0;
      const first = items[0];
      if (first) {
        const fr = first.getBoundingClientRect();
        if (fr.left < Math.max(rr.left, 0) - 1) issues.push({ type: "가로 줄 첫 칸 잘림", el: label(first), left: Math.round(fr.left) });
      }
      row.scrollLeft = prev;
    }
    // ③ 말줄임(…) 없이 잘린 글자
    for (const el of document.querySelectorAll("p, span, h1, h2, h3, button, a, b")) {
      if (!visible(el) || !el.innerText.trim()) continue;
      const s = getComputedStyle(el);
      const ellipsis = s.textOverflow === "ellipsis" || s.webkitLineClamp !== "none";
      if (ellipsis) continue;
      if ((s.overflowX === "hidden" || s.overflow === "hidden") && el.scrollWidth > el.clientWidth + 1) {
        issues.push({ type: "글자 가로 잘림", el: label(el) });
      }
      if ((s.overflowY === "hidden" || s.overflow === "hidden") && el.scrollHeight > el.clientHeight + 2 && el.children.length === 0) {
        issues.push({ type: "글자 세로 잘림", el: label(el) });
      }
    }
    // ④ 글자 눌림: 줄 간격이 글자 크기의 1.35배보다 좁은 여러 줄 글자
    for (const el of document.querySelectorAll("p, span, h1, h2, h3, button, a, b, li")) {
      if (!visible(el) || !el.innerText.trim() || el.children.length > 2) continue;
      const st = getComputedStyle(el);
      const fsz = parseFloat(st.fontSize), lh = parseFloat(st.lineHeight);
      if (!lh || !fsz) continue;
      const lines = Math.round(el.getBoundingClientRect().height / lh);
      if (lines >= 2 && lh / fsz < 1.35) issues.push({ type: "글자 눌림(줄 간격 좁음)", el: label(el), ratio: +(lh / fsz).toFixed(2) });
    }
    // ⑤ 글자가 그림에 가려짐: 글자 줄의 양 끝·가운데 점에서 맨 위에 있는 요소가 다른 그림(img)이면 가린 것
    //    (화면이 좁은 폰에서 아이콘 줄이 "자세히 보기"를 덮었던 문제) — 화면을 한 칸씩 내려가며 모두 봐요
    const scroller = [...document.querySelectorAll("*")].filter((e) => { const o = getComputedStyle(e).overflowY; return (o === "auto" || o === "scroll") && e.scrollHeight > e.clientHeight + 10; }).sort((a, b) => b.clientHeight - a.clientHeight)[0] || document.scrollingElement;
    const vh = window.innerHeight, start = scroller.scrollTop, seen = new Set();
    for (let pos = 0; pos <= scroller.scrollHeight; pos += Math.max(200, scroller.clientHeight - 80)) {
      scroller.scrollTop = pos;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const host = t.parentElement;
        if (!t.textContent.trim() || !host || seen.has(host) || !visible(host) || host.closest("[aria-hidden=true]")) continue;
        const range = document.createRange(); range.selectNodeContents(t);
        for (const r of range.getClientRects()) {
          if (r.width < 4 || r.top < 0 || r.bottom > vh) continue;
          const y = r.top + r.height / 2;
          for (const x of [r.left + 2, r.left + r.width / 2, r.right - 2]) {
            const top = document.elementFromPoint(x, y);
            const modal = top?.closest(".fixed.inset-0"); // 떠 있는 창 뒤의 글자는 가려지는 게 정상
            if (top && top.tagName === "IMG" && !host.contains(top) && (!modal || modal.contains(host))) {
              seen.add(host);
              issues.push({ type: "글자가 그림에 가려짐", el: label(host) });
              break;
            }
          }
          if (seen.has(host)) break;
        }
      }
    }
    scroller.scrollTop = start;
    // 하단 탭바에 내용이 가리는지: 맨 아래까지 내렸을 때 마지막 내용의 아래쪽이 탭바 위에 있어야 해요
    return { screen, vw, issues };
  },
};
true;
`;

const SCREENS = [
  { name: "홈", steps: [["home"]] },
  { name: "업데이트 창", steps: [["home"], ["eval", "__showUpd()"]] },
  { name: "업데이트 창 닫힘", steps: [["click", "나중에"]] },
  { name: "지원금 목록", steps: [["home"], ["click", "지원금 찾기"]] },
  { name: "접수마감", steps: [["click", "접수마감"]] },
  { name: "지원금 상세", steps: [["click", "신청가능"], ["click", "일반경영안정자금"]] },
  { name: "바우처 상세", steps: [["home"], ["click", "지원금 찾기"], ["click", "신청가능"], ["click", "경영안정바우처"]] },
  { name: "바우처 지원대상", steps: [["click", "저도 받을 수 있나요"]] },
  { name: "바우처 신청일정", steps: [["home"], ["click", "지원금 찾기"], ["click", "신청가능"], ["click", "경영안정바우처"], ["click", "기간은 언제까지"]] },
  { name: "바우처 자주 묻는 질문", steps: [["home"], ["click", "지원금 찾기"], ["click", "신청가능"], ["click", "경영안정바우처"], ["click", "헷갈리는 부분"]] },
  { name: "지역센터", steps: [["home"], ["click", "지역센터"]] },
  { name: "금리·환율", steps: [["home"], ["click", "금리·환율"]] },
  { name: "환율 정보", steps: [["click", "환율 정보"]] },
  { name: "계산기", steps: [["home"], ["click", "사장님 필수 계산기"]] },
  { name: "계산기 상세 마진율·판매가", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "마진율·판매가"]] },
  { name: "계산기 상세 손익분기점", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "손익분기점"]] },
  { name: "계산기 상세 부가세 계산", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "부가세 계산"]] },
  { name: "계산기 상세 대출이자", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "대출이자"]] },
  { name: "계산기 상세 4대보험료", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "4대보험료"]] },
  { name: "계산기 상세 주휴수당", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "주휴수당"]] },
  { name: "계산기 상세 퇴직금", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "퇴직금"]] },
  { name: "계산기 상세 카드수수료", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "카드수수료"]] },
  { name: "계산기 상세 최저임금 체크", steps: [["home"], ["click", "사장님 필수 계산기"], ["click", "최저임금 체크"]] },
  { name: "도움말 Q&A", steps: [["home"], ["click", "도움말"]] },
  { name: "서류·양식", steps: [["home"], ["click", "서류"]] },
  { name: "홈 영수증 펼침", steps: [["home"], ["try", "더 보기"], ["try", "빌리는 돈"]] },
  { name: "새 공고 소식", steps: [["home"], ["click", "새 공고 전체 보기"]] },
  { name: "새 공고 지역 창", steps: [["click", "공고 지역 고르기"]] },
  { name: "새 공고 2주 안 마감", steps: [["click", "전체"], ["click", "2주 안 마감"]] },
  { name: "공고 상세", steps: [["click", "· 내수 ·"]] },
  { name: "사장님 일정", steps: [["home"], ["click", "서류"], ["home"], ["click", "일정 전체 보기"]] },
  { name: "내 일정 추가 창", steps: [["click", "내 일정 추가"]] },
  { name: "내 일정 추가 매년·음력", steps: [["click", "제사·기일"]] },
  { name: "뉴스", steps: [["home"], ["click", "정책 뉴스 전체 보기"]] },
  { name: "뉴스 상세", steps: [["click", "거제·통영"]] },
  { name: "즐겨찾기", steps: [["home"], ["click", "즐겨찾기"]] },
  { name: "MY", steps: [["home"], ["click", "MY"]] },
  { name: "내 이름", steps: [["click", "내 이름"]] },
  { name: "MY 복귀", steps: [["home"], ["click", "MY"]] },
  { name: "문의·제안", steps: [["home"], ["click", "MY"], ["click", "문의·제안"]] },
  { name: "알림 설정", steps: [["home"], ["click", "MY"], ["click", "알림 설정"]] },
  { name: "내 지역 선택 창", steps: [["home"], ["click", "MY"], ["click", "내 지역"]] },
  { name: "세부 지역 선택", steps: [["click", "경북"]] },
  { name: "지역 선택 완료", steps: [["click", "완료"]] },
  { name: "맞춤 진단 1단계", steps: [["home"], ["click", "맞춤"], ["try", "다시 진단"]] },
  { name: "맞춤 진단 결과", steps: [["click", "서울"], ["click", "음식점·카페"], ["click", "3천만원 이하"], ["click", "예비 창업"], ["click", "혼자 운영"], ["click", "건너뛰기"], ["click", "건너뛰기"]] },
];

await evaluate(HELPERS);
const results = [];
// 첫 실행 이름 입력 화면이 떠 있으면 먼저 점검하고 건너뛰어요
if (await evaluate(`document.body.innerText.includes("어떻게 불러드릴까요")`)) {
  results.push(await evaluate(`__audit.check("첫 실행 이름 입력")`));
  await evaluate(`__audit.click("건너뛰기")`);
  await sleep(900);
  // 처음엔 맞춤 진단 안내 화면으로 가요 → 점검 후 "나중에 할게요"로 홈
  if (await evaluate(`document.body.innerText.includes("나중에 할게요")`)) {
    results.push(await evaluate(`__audit.check("첫 실행 진단 안내")`));
    await evaluate(`__audit.click("나중에 할게요")`);
    await sleep(900);
  }
}
// 바뀐 화면만 점검: AUDIT_ONLY="계산기,MY" (이름 일부만 써도 돼요)
// 앞 화면에 이어서 들어가는 화면은, 홈에서 시작하는 화면까지 거슬러 올라가 함께 지나가요(점검 결과는 고른 것만)
const only = (process.env.AUDIT_ONLY || "").split(",").map((x) => x.trim()).filter(Boolean);
const picked = new Set();
if (only.length) {
  SCREENS.forEach((sc, i) => {
    if (!only.some((o) => sc.name.includes(o))) return;
    let k = i;
    while (k > 0 && SCREENS[k].steps[0]?.[0] !== "home") k--;
    for (let x = k; x <= i; x++) picked.add(x);
  });
}
const wanted = (sc) => !only.length || only.some((o) => sc.name.includes(o));
// 점검 중엔 전면 광고가 버튼을 가리지 않게 잠깐 멈추고(마지막 광고 시각을 미래로), 끝나면 원래 값으로 돌려놔요
const interSaved = await evaluate(`localStorage.getItem("interAd")`);
await evaluate(`(() => { const r = JSON.parse(localStorage.getItem("interAd") || "{}"); r.last = Date.now() + 864e5; localStorage.setItem("interAd", JSON.stringify(r)); return 1 })()`);
for (const [idx, sc] of SCREENS.entries()) {
  if (only.length && !picked.has(idx)) continue;
  for (const [kind, arg] of sc.steps) {
    if (kind === "home") {
      // 뒤로가기 버튼을 여러 번 눌러 홈으로
      for (let i = 0; i < 4; i++) {
        const ok = await evaluate(`__audit.click("뒤로가기")`);
        if (!ok) break;
        await sleep(400);
      }
    } else if (kind === "eval") {
      await evaluate(`${arg}; true`); // 가끔 뜨는 창을 점검용으로 바로 띄워요
    } else if (kind === "try") {
      // 있으면 누르고, 없으면 그냥 넘어가요 (예: 이미 진단했으면 결과 화면에서 "다시 진단")
      await evaluate(`__audit.click(${JSON.stringify(arg)})`);
    } else {
      const ok = await evaluate(`__audit.click(${JSON.stringify(arg)})`);
      if (!ok) results.push({ screen: sc.name, issues: [{ type: "이동 실패", el: arg }] });
    }
    await sleep(900);
  }
  await evaluate(HELPERS);
  // 도구 검증용: AUDIT_SELFTEST=1이면 끝 여백을 일부러 지우고 검사해요 (잘림을 잡아내야 정상)
  if (process.env.AUDIT_SELFTEST) await evaluate(`document.querySelectorAll("[data-scroll-end]").forEach((e) => e.remove()); true`);
  if (wanted(sc)) results.push(await evaluate(`__audit.check(${JSON.stringify(sc.name)})`));
  // 광고 검토용: AUDIT_ADROOM=1이면 화면마다 내용 아래 빈 공간(px)을 적어요 (큰 광고 300x250 자리 = 300px)
  if (process.env.AUDIT_ADROOM && wanted(sc)) {
    const free = await evaluate(`(() => { const col = document.querySelector("#root .min-h-screen > div"); if (!col) return null; let b = 0; for (const c of col.children) { if (getComputedStyle(c).position === "fixed") continue; b = Math.max(b, c.getBoundingClientRect().bottom + window.scrollY); } return Math.round(window.innerHeight - b); })()`);
    console.log(`ADROOM	${sc.name}	${free}`);
  }
  // 디자인 확인용: AUDIT_SHOTS=<폴더>면 화면마다 전체 길이 사진을 저장해요
  if (process.env.AUDIT_SHOTS && wanted(sc)) {
    const { mkdirSync, writeFileSync } = await import("node:fs");
    mkdirSync(process.env.AUDIT_SHOTS, { recursive: true });
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
    if (shot.result?.data) writeFileSync(`${process.env.AUDIT_SHOTS}/${String(idx).padStart(2, "0")}_${sc.name.replace(/[\/:*?"<>| ]/g, "_")}.png`, Buffer.from(shot.result.data, "base64"));
  }
}
await evaluate(interSaved === null ? `localStorage.removeItem("interAd")` : `localStorage.setItem("interAd", ${JSON.stringify(interSaved)})`);
ws.close();

let total = 0;
for (const r of results) {
  if (!r.issues.length) {
    console.log(`✅ ${r.screen}`);
    continue;
  }
  total += r.issues.length;
  console.log(`❌ ${r.screen}`);
  const seen = new Set();
  for (const i of r.issues) {
    const key = i.type + i.el;
    if (seen.has(key)) continue;
    seen.add(key);
    console.log("   -", i.type, "|", i.el, JSON.stringify(Object.fromEntries(Object.entries(i).filter(([k]) => !["type", "el"].includes(k)))));
  }
}
console.log(total ? `\n문제 ${total}건` : "\n문제 없음");

// 공고 화면 시안: 켜진 앱 안에 잠깐 끼워 넣고 찍어요 (저장 데이터는 안 바꿈, 끝나면 새로고침) — node scripts/dev/notice_mock.mjs <출력폴더>
import { execSync } from "child_process";
import fs from "fs";
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const ADB = "C:/Android/Sdk/platform-tools/adb.exe";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const all = JSON.parse(fs.readFileSync("data/notices.json", "utf8")).items;
const TODAY = "2026-12-18";
const A = {}; // 그림 이름 → 앱 안 주소
for (const f of fs.readdirSync("dist/assets")) { const m = f.match(/^(.+)-[\w-]{8}\.webp$/); if (m) A[m[1]] ??= "/assets/" + f; }
const IMG = { 금융: "fund", 경영: "manage", 내수: "voucher", 인력: "employ", 기술: "digital", 창업: "startup", 수출: "credit", 기타: "folder" };
const COL = { 금융: "#3D63DD", 경영: "#E8890C", 내수: "#2F9E63", 인력: "#7A46D6", 기술: "#0E9AA7", 창업: "#E0457A", 수출: "#2F86D6", 기타: "#8B93A7" };
const REG = { 서울: "seoul", 부산: "busan", 대구: "daegu", 인천: "incheon", 광주: "gwangju", 대전: "daejeon", 울산: "ulsan", 세종: "sejong", 경기: "gyeonggi", 강원: "gangwon", 충북: "chungbuk", 충남: "chungnam", 전북: "jeonbuk", 전남: "jeonnam", 경북: "gyeongbuk", 경남: "gyeongnam", 제주: "jeju" };
const R = "대구";
const mine = all.filter((n) => n.regions.includes(R) || n.regions.includes("전국")).sort((a, b) => b.posted.localeCompare(a.posted));
const days = (d) => Math.round((new Date(d) - new Date(TODAY)) / 864e5);
const fresh = mine.filter((n) => days(n.posted) >= -7);
const soon = mine.filter((n) => n.end && days(n.end) <= 14).sort((a, b) => a.end.localeCompare(b.end));
const e = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const md = (d) => `${+d.slice(5, 7)}.${+d.slice(8)}`;
const img = (k, w) => `<img src="${A[k] || ""}" style="width:${w}px;height:${w}px;object-fit:contain;flex-shrink:0">`;
const T = "#1F2430", M = "#8B93A7", B = "#3D63DD";
const CARD = "background:#fff;border:1px solid #EEF0F6;box-shadow:0 4px 16px rgba(40,60,120,.05);border-radius:22px;";
const ON = "background:linear-gradient(135deg,#5B8DF7,#3D63DD);color:#fff;box-shadow:0 4px 10px rgba(61,99,221,.22);";
const OFF = "background:#F3F5FA;color:#8B93A7;";
const row = "display:flex;align-items:center;";
const pill = (t, s) => `<span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;white-space:nowrap;${s}">${t}</span>`;
const dd = (n) => n.end ? (days(n.end) <= 7 ? pill(days(n.end) ? "D-" + days(n.end) : "오늘 마감", "background:#E5484D;color:#fff") : pill("D-" + days(n.end), "background:#EAF7F0;color:#2F9E63")) : pill(e(n.period), "background:#EAF7F0;color:#2F9E63");
const NEW = pill("NEW", "background:#FF7A1A;color:#fff");
const clamp = "display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;";
const head = (t, right = "") => `<div style="${row}gap:8px;margin:34px 0 10px"><span style="font-size:24px;color:${T};width:26px;line-height:1">‹</span><b style="font-size:17px;color:${T};flex:1">${t}</b>${right}</div>`;
const card = (n) => `<div style="${CARD}${row}gap:12px;padding:14px 14px 14px 12px;margin-bottom:10px">${img(IMG[n.field], 58)}<div style="flex:1;min-width:0"><div style="${row}gap:6px;margin-bottom:4px">${pill(n.field, `background:${COL[n.field]}1A;color:${COL[n.field]}`)}${pill(n.regions[0], "background:#F1F3F9;color:#8B93A7")}${days(n.posted) >= -3 ? NEW : ""}<span style="flex:1"></span>${dd(n)}</div><p style="font-size:15px;font-weight:700;line-height:1.5;color:${T};${clamp}">${e(n.title)}</p><div style="${row}margin-top:4px;font-size:12px;color:${M}"><span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(n.agency || n.office)} · ${md(n.posted)} 올라옴</span><span style="font-size:17px">♡</span></div></div></div>`;
const src = `<p style="font-size:11.5px;color:${M};margin:0 0 10px">출처: 기업마당(중소벤처기업부) · 매일 아침 갱신</p>`;
const chips = (arr) => `<div style="display:flex;gap:6px;margin:0 -20px 12px 0;overflow:hidden">${arr.map((c, i) => `<span style="font-size:12.5px;font-weight:600;padding:8px 15px;border-radius:99px;white-space:nowrap;${i ? OFF : ON}">${c}</span>`).join("")}</div>`;
const cnt = (f) => mine.filter((n) => n.field === f).length;
const fields = ["전체 " + mine.length, ...["금융", "경영", "내수", "인력", "기술"].filter(cnt).map((f) => `${f} ${cnt(f)}`)];
const search = `<div style="${row}gap:8px;margin-bottom:12px"><div style="flex:1;background:#F3F5FA;border-radius:16px;padding:12px 14px;font-size:14px;color:${M}">공고 이름·기관으로 검색</div><div style="background:#F3F5FA;border-radius:16px;padding:12px 13px;font-size:13px;font-weight:600;color:${T}">${R} ⌄</div></div>`;

// 전용 화면들
const A_LIST = head("지원금 목록") + `<div style="display:flex;background:#F1F3F8;border-radius:18px;padding:4px;margin-bottom:14px"><div style="flex:1;text-align:center;padding:10px 0;font-size:14px;font-weight:700;color:${M}">쉽게 정리한 지원금 24</div><div style="flex:1;text-align:center;padding:10px 0;font-size:14px;font-weight:800;color:${B};background:#fff;border-radius:15px;box-shadow:0 2px 6px rgba(0,0,0,.08)">최신 공고 ${mine.length}</div></div>` + search + chips(fields) + `<div style="${row}gap:12px;margin-bottom:8px"><b style="font-size:14.5px;color:${T};border-bottom:2px solid ${B};padding-bottom:3px">최근 올라온 순</b><span style="font-size:13px;color:${M}">마감 가까운 순</span></div>` + src + mine.slice(0, 6).map(card).join("");

const stat = (k, t, n, c, bg) => `<div style="flex:1;border-radius:20px;background:${bg};padding:11px 12px;${row}justify-content:space-between"><div><p style="font-size:12px;font-weight:700;color:#5E6577">${t}</p><p style="font-size:21px;font-weight:900;color:${c};line-height:1.35">${n}<span style="font-size:12px;font-weight:700">건</span></p></div>${img(k, 34)}</div>`;
const groups = [...new Set(mine.map((n) => n.posted))].slice(0, 5);
const line = (n, last) => `<div style="${row}gap:10px;padding:12px 0;${last ? "" : "border-bottom:1px solid #F1F2F6"}">${img(IMG[n.field], 42)}<div style="flex:1;min-width:0"><p style="font-size:14.5px;font-weight:700;line-height:1.5;color:${T};${clamp}">${e(n.title)}</p><p style="font-size:12px;color:${M};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${n.regions[0]} · ${n.field} · ${e(n.agency || n.office)}</p></div>${dd(n)}</div>`;
const dayName = (d) => (days(d) === 0 ? "오늘" : days(d) === -1 ? "어제" : "일월화수목금토"[new Date(d).getDay()] + "요일");
const B_LIST = head("새 공고 소식", `<span style="font-size:12.5px;font-weight:700;color:${B};background:#EEF2FE;border-radius:99px;padding:6px 12px">${R} ⌄</span>`) +
  `<div style="${row}gap:12px;border-radius:24px;padding:12px 16px;margin-bottom:12px;background:linear-gradient(135deg,#DCE8FF,#F4F8FF);border:1px solid #DDE7FB">${img("speaker", 70)}<div><p style="font-size:12.5px;font-weight:500;color:#5E6577">${R}·전국 공고를 매일 아침 확인해요</p><p style="font-size:17px;font-weight:800;color:${T}">이번 주 새 공고 ${fresh.length}건이 나왔어요!</p></div></div>` +
  `<div style="display:flex;gap:8px;margin-bottom:14px">${stat("bell", "이번 주 새 공고", fresh.length, B, "#EEF2FE")}${stat("calendar", "2주 안 마감", soon.length, "#E5484D", "#FDEFEF")}${stat("folder", "전체", mine.length, "#2F9E63", "#EAF7F0")}</div>` + chips(fields) +
  groups.map((g) => { const xs = mine.filter((n) => n.posted === g); return `<div style="${row}gap:6px;margin:4px 2px 7px"><b style="font-size:15px;color:${T}">${dayName(g)}</b><span style="font-size:12.5px;color:${M}">${md(g)} · ${xs.length}건</span></div><div style="${CARD}padding:0 14px;margin-bottom:12px">${xs.map((n, i) => line(n, i === xs.length - 1)).join("")}</div>`; }).join("") + src;

const rc = (r) => all.filter((n) => n.regions.includes(r)).length;
const rn = (r) => all.filter((n) => n.regions.includes(r) && days(n.posted) >= -7).length;
const C_LIST = head("지역별 공고") + `<div style="${row}gap:12px;border-radius:24px;padding:13px 16px;margin-bottom:14px;background:linear-gradient(135deg,#7AAEFF,#3B6BEA);color:#fff">${img(REG[R], 72)}<div style="flex:1"><p style="font-size:12.5px;font-weight:600;opacity:.9">내 지역</p><p style="font-size:19px;font-weight:900">${R} 공고 ${rc(R)}건</p><p style="font-size:12.5px">이번 주 새 공고 ${rn(R)}건 · 전국 공통 ${rc("전국")}건</p></div><span style="font-size:24px">›</span></div><b style="font-size:16px;color:${T}">다른 지역 둘러보기</b><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:10px 0 16px">${Object.keys(REG).filter((r) => r !== R).slice(0, 12).map((r) => `<div style="${CARD}border-radius:20px;padding:9px 6px 10px;text-align:center;position:relative">${rn(r) ? `<span style="position:absolute;right:7px;top:7px;font-size:10.5px;font-weight:800;color:#fff;background:#FF7A1A;border-radius:99px;padding:1px 7px">+${rn(r)}</span>` : ""}<div style="display:flex;justify-content:center">${img(REG[r], 50)}</div><p style="font-size:13.5px;font-weight:800;color:${T}">${r} <span style="color:${B}">${rc(r)}</span></p></div>`).join("")}</div><b style="font-size:16px;color:${T}">마감이 가까운 공고</b><div style="height:8px"></div>${soon.slice(0, 3).map(card).join("")}`;

const d = mine.find((n) => n.regions[0] === R && n.how && n.body.length > 120) || mine[0];
const info = (l, v) => `<div style="display:flex;gap:12px;padding:9px 0;border-bottom:1px solid #F1F2F6;font-size:13.5px"><span style="width:62px;flex-shrink:0;color:${M};font-weight:600">${l}</span><span style="flex:1;color:${T};font-weight:600;white-space:pre-line">${e(v)}</span></div>`;
const sec = (k, t, v) => `<div style="${CARD}padding:14px 16px;margin-bottom:10px"><p style="${row}gap:6px;font-size:14.5px;font-weight:800;color:${B};margin-bottom:6px">${img(k, 24)}${t}</p><p style="font-size:13.5px;line-height:1.7;color:#3A4152;white-space:pre-line">${e(v)}</p></div>`;
const DETAIL = head("공고 보기", `<span style="font-size:20px;color:${M}">♡</span>`) + `<div style="${row}gap:14px;border-radius:24px;padding:16px;margin-bottom:10px;background:linear-gradient(135deg,${COL[d.field]}2E,#fff 85%);border:1px solid #EEF0F6">${img(IMG[d.field], 62)}<div style="flex:1;min-width:0"><div style="${row}gap:6px;margin-bottom:4px">${pill(d.field, `background:#fff;color:${COL[d.field]}`)}${pill(d.regions[0], "background:#F1F3F9;color:#8B93A7")}</div><p style="font-size:16px;font-weight:700;line-height:1.5;color:${T}">${e(d.title)}</p></div></div><div style="${CARD}padding:5px 16px;margin-bottom:10px">${info("신청기간", d.period)}${info("대상", d.target)}${info("담당 기관", [d.office, d.agency].filter(Boolean).join(" · "))}${info("올라온 날", d.posted.replace(/-/g, "."))}</div>` + sec("doc", "공고 내용 (원문)", d.body) + sec("pen", "신청 방법", d.how) + (d.contact ? sec("phone", "문의처", d.contact) : "") + `<p style="font-size:11.5px;line-height:1.6;color:${M};padding:2px 4px 90px">출처: 기업마당(중소벤처기업부). 원문을 그대로 보여드려요. 신청 전에 원문 공고를 꼭 확인하세요.</p><div style="position:fixed;left:0;right:0;bottom:0;background:#fff;padding:10px 20px 14px;border-top:1px solid #F1F2F6"><div style="${ON}text-align:center;padding:15px;border-radius:18px;font-size:15.5px;font-weight:800">기업마당에서 원문 보고 신청하기 ↗</div></div>`;

// 홈에 들어가는 입구
const CTA = `[...document.querySelectorAll("button")].find(b=>/맞춤 지원금/.test(b.innerText))`;
const H_A = `(()=>{const b=[...document.querySelectorAll("button")].find(b=>b.getAttribute("aria-label")=="지원금 찾기 열기");const p=b.querySelectorAll("p")[1];p.insertAdjacentHTML("afterend",'<br><p style="position:relative;z-index:10;margin-top:6px;display:inline-flex;gap:4px;align-items:center;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;color:#fff;background:#FF7A1A;white-space:nowrap">새 공고 ${fresh.length}건</p>');return 1})()`;
const bHtml = `<div style="${CARD}padding:13px 14px 6px;margin:0 0 14px"><div style="${row}gap:8px">${img("speaker", 34)}<b style="font-size:15.5px;color:${T};flex:1">${R} 새 공고 <span style="color:${B}">${fresh.length}건</span></b><span style="font-size:12.5px;font-weight:700;color:${B}">모두 보기 ›</span></div>${fresh.slice(0, 2).map((n) => `<div style="${row}gap:8px;padding:8px 2px;border-top:1px solid #F1F2F6;margin-top:6px">${pill(dayName(n.posted), "background:#FFF1E6;color:#E8690C")}<span style="flex:1;min-width:0;font-size:13.5px;font-weight:600;color:${T};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(n.title)}</span></div>`).join("")}</div>`;
const cHtml = `<div style="margin:0 0 16px"><div style="${row}margin-bottom:8px"><b style="font-size:16px;color:${T};flex:1">우리 지역 공고</b><span style="font-size:12.5px;font-weight:700;color:${B}">지역별 보기 ›</span></div><div style="display:flex;gap:9px;margin-right:-20px;overflow:hidden">${[R, "전국", "경북", "부산"].map((r, i) => `<div style="${i ? CARD : "background:linear-gradient(135deg,#7AAEFF,#3B6BEA);color:#fff;border-radius:22px;"}${row}gap:8px;padding:10px 14px 10px 10px;flex-shrink:0">${img(REG[r] || "gov", 44)}<div><p style="font-size:14px;font-weight:800">${r} ${rc(r)}건</p><p style="font-size:11.5px;font-weight:600;opacity:.8">이번 주 +${rn(r)}</p></div></div>`).join("")}</div></div>`;
const after = (h) => `(()=>{${CTA}.insertAdjacentHTML("afterend",${JSON.stringify(h)});return 1})()`;
const full = (h) => `(()=>{const d=document.createElement("div");d.style.cssText="position:fixed;inset:0;z-index:55;background:#fff;overflow:auto;padding:var(--sat) 20px 20px";d.innerHTML=${JSON.stringify(h)};document.body.append(d);return 1})()`;
const SHOTS = [["A1", H_A], ["A2", full(A_LIST)], ["B1", after(bHtml)], ["B2", full(B_LIST)], ["C1", after(cHtml)], ["C2", full(C_LIST)], ["D", full(DETAIL)]];

const open = async () => {
  const p = (await (await fetch("http://127.0.0.1:9444/json")).json()).find((x) => x.type === "page" && x.url.startsWith("https://localhost"));
  const ws = new WebSocket(p.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const ev = (x) => new Promise((res) => { const my = ++id; ws.addEventListener("message", function h(m) { const j = JSON.parse(m.data); if (j.id === my) { ws.removeEventListener("message", h); res(j.result?.result?.value ?? JSON.stringify(j.result?.exceptionDetails?.exception?.description)); } }); ws.send(JSON.stringify({ id: my, method: "Runtime.evaluate", params: { expression: x, returnByValue: true, awaitPromise: true } })); });
  return { ws, ev };
};
for (const [name, js] of SHOTS) {
  let c = await open(); await c.ev("location.reload()"); c.ws.close();
  await sleep(4500);
  c = await open();
  await c.ev("(window.Capacitor?.Plugins?.AdMob?.removeBanner?.()||Promise.resolve()).then(()=>1,()=>0)");
  const r = await c.ev(js); await sleep(900);
  const bad = await c.ev("[...document.images].filter(i=>i.complete&&!i.naturalWidth).length+'/'+(document.documentElement.scrollWidth-innerWidth)");
  fs.writeFileSync(`${OUT}/${name}.png`, execSync(`"${ADB}" -s emulator-5554 exec-out screencap -p`, { maxBuffer: 3e7 }));
  console.log(name, r, "깨진그림/가로넘침", bad); c.ws.close();
}
const c = await open(); await c.ev("location.reload()"); c.ws.close();
const sharp = (await import("sharp")).default;
const label = (t) => Buffer.from(`<svg width="520" height="70"><text x="260" y="46" text-anchor="middle" font-family="Malgun Gothic" font-weight="700" font-size="28" fill="#1F2430">${t}</text></svg>`);
const board = async (file, cols) => { const comp = []; for (let i = 0; i < cols.length; i++) { comp.push({ input: label(cols[i][1]), left: 20 + i * 540, top: 0 }, { input: await sharp(`${OUT}/${cols[i][0]}.png`).resize({ width: 520 }).toBuffer(), left: 20 + i * 540, top: 74 }); } await sharp({ create: { width: 20 + cols.length * 540, height: 1250, channels: 3, background: "#D9DEEA" } }).composite(comp).png().toFile(`${OUT}/${file}`); };
await board("공고시안_1_홈.png", [["A1", "A안 홈"], ["B1", "B안 홈"], ["C1", "C안 홈"]]);
await board("공고시안_2_공고화면.png", [["A2", "A안 공고"], ["B2", "B안 공고"], ["C2", "C안 공고"], ["D", "공통 · 상세"]]);
console.log("대구", mine.length, "새", fresh.length, "곧마감", soon.length);

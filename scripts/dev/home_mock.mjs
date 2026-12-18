// 새 홈 시안: 켜진 앱 위에 잠깐 덮어 찍어요 (저장 데이터는 안 바꿈) — node scripts/dev/home_mock.mjs <출력폴더>
import { execSync } from "child_process";
import fs from "fs";
import sharp from "sharp";
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TODAY = "2026-12-18", R = "서울";
const built = fs.readdirSync("dist/assets");
// "mascot/coin"처럼 폴더까지 적으면 크기로 맞는 파일을 찾아요 (이름이 같은 그림이 있어서)
const im = (k, w, st = "") => { const n = k.split("/").pop(); const size = fs.statSync(`src/assets/${k}.webp`).size; const f = built.find((x) => x.startsWith(n + "-") && x.length === n.length + 14 && fs.statSync("dist/assets/" + x).size === size); if (!f) console.log("그림 없음", k); return `<img src="/assets/${f}" style="width:${w}px;height:${w}px;object-fit:contain;flex-shrink:0;${st}">`; };
const all = JSON.parse(fs.readFileSync("data/notices.json", "utf8")).items;
const mine = all.filter((n) => n.regions.some((r) => r === R || r === "전국")).sort((a, b) => b.posted.localeCompare(a.posted));
const days = (d) => Math.round((new Date(d) - new Date(TODAY)) / 864e5);
const fresh = mine.filter((n) => days(n.posted) >= -7);
const soon = mine.filter((n) => n.end && days(n.end) <= 14).sort((a, b) => a.end.localeCompare(b.end) || b.posted.localeCompare(a.posted));
const by = (t) => mine.find((n) => n.title.includes(t));
const md = (d) => `${+d.slice(5, 7)}.${+d.slice(8)}`;
const T = "#1F2430", M = "#7C8498", B = "#3D63DD", OR = "#F07A12", RED = "#E5484D", GR = "#2F9E63";
const CARD = "background:#fff;border:1px solid #EEF0F6;box-shadow:0 4px 16px rgba(40,60,120,.05);border-radius:22px;";
const row = "display:flex;align-items:center;";
const cut = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
const two = "display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;";
const pill = (t, bg, c, fs = 11) => `<span style="font-size:${fs}px;font-weight:800;padding:2px 8px;border-radius:99px;white-space:nowrap;flex-shrink:0;background:${bg};color:${c}">${t}</span>`;
const dday = (d) => (days(d) <= 0 ? "오늘 마감" : "D-" + days(d));
const ico = { heart: '<path d="M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', go: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>' };
const ic = (n, c = T, s = 22, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0">${ico[n]}</svg>`;
const top = (c, accent) => `<div style="${row}gap:8px;padding:26px 0 8px">${im("mascot/logo", 34)}<b style="flex:1;font-size:19px;font-weight:900;letter-spacing:-.04em;color:${c}">받아<span style="color:${accent}">가게</span></b>${ic("heart", c)}<span style="width:8px"></span>${ic("user", c)}</div>`;
const title = (t, more) => `<div style="${row}margin:20px 0 9px"><b style="flex:1;font-size:17px;font-weight:800;color:${T};letter-spacing:-.02em">${t}</b>${more ? `<span style="font-size:12.5px;font-weight:700;color:${M}">${more} ›</span>` : ""}</div>`;
// 어느 안이든 빠지는 기능이 없게 같은 도구 8칸을 써요
const TOOLS = [["hero/calc", "계산기"], ["hero/schedule", "내 일정"], ["hero/rate", "금리·환율"], ["hero/center", "지역센터"], ["hero/docs", "서류 준비"], ["hero/news", "정책 뉴스"], ["hero/faq", "도움말"], ["hero/alert", "알림 설정"]];
const heroFile = (k) => { const n = "hero-" + k.slice(5); const f = built.find((x) => x.startsWith(n + "-")); return `/assets/${f}`; };
const tools = (s = 46) => `<div style="${CARD}display:grid;grid-template-columns:repeat(4,1fr);gap:12px 4px;padding:14px 8px 12px">${TOOLS.map(([k, t]) => `<div style="text-align:center"><img src="${heroFile(k)}" style="width:${s}px;height:${s}px;object-fit:contain;margin:0 auto 3px;display:block"><span style="font-size:12px;font-weight:700;color:${T}">${t}</span></div>`).join("")}</div>`;
const IMGF = { 금융: "cat/fund", 경영: "cat/manage", 내수: "prog/voucher", 인력: "cat/employ", 기술: "cat/digital", 창업: "cat/startup" };
const pic = (n, w) => im(fs.existsSync(`src/assets/${IMGF[n.field]}.webp`) ? IMGF[n.field] : "cat/manage", w);
const nline = (n, last) => `<div style="${row}gap:10px;padding:11px 0;${last ? "" : "border-bottom:1px solid #F1F2F6"}">${pic(n, 42)}<div style="flex:1;min-width:0"><p style="font-size:14px;font-weight:700;line-height:1.45;color:${T};${two}">${n.title}</p><p style="font-size:11.5px;color:${M};${cut}">${md(n.posted)} · ${n.agency || n.office}</p></div>${n.end ? pill(dday(n.end), days(n.end) <= 7 ? "#FDEDED" : "#EAF7F0", days(n.end) <= 7 ? RED : GR) : pill(n.period, "#EAF7F0", GR)}</div>`;
const news = title("오늘의 정책 소식", "전체") + `<div style="${CARD}padding:13px 15px;font-size:14px;font-weight:700;line-height:1.5;color:${T}">2027년 중기부 예산 18.3조 국회 통과 — 소상공인 융자 4.55조·건강돌봄비 신설<p style="font-size:11.5px;font-weight:500;color:${M}">2026.12.03</p></div><p style="font-size:11.5px;color:${M};margin:16px 2px 30px;line-height:1.6">이 앱은 정부·공공기관의 공식 앱이 아닌 민간 정보 서비스예요. 공고 출처: 기업마당(중소벤처기업부)</p>`;

// 1안 오늘 브리핑: 들어오자마자 내 가게 숫자와 오늘 챙길 일
const todo = (tag, bg, c, t, s) => `<div style="${row}gap:11px;padding:12px 0;border-bottom:1px solid #F1F2F6"><span style="width:56px;text-align:center;font-size:12.5px;font-weight:900;padding:7px 0;border-radius:12px;background:${bg};color:${c};flex-shrink:0">${tag}</span><div style="flex:1;min-width:0"><p style="font-size:14.5px;font-weight:700;color:${T};${cut}">${t}</p><p style="font-size:12px;color:${M};${cut}">${s}</p></div>${ic("go", "#B5BAC8", 17, 2.4)}</div>`;
const num = (n, t, c) => `<div style="flex:1;text-align:center"><p style="font-size:25px;font-weight:900;color:${c};line-height:1.25">${n}</p><p style="font-size:12px;font-weight:600;color:${M}">${t}</p></div>`;
const H1 = `<div style="margin:0 -20px;padding:var(--sat) 20px 66px;background:linear-gradient(165deg,#2F5BE0 0%,#4F86F7 60%,#7AAEFF 100%);position:relative;overflow:hidden">${top("#fff", "#FFE680")}<div style="position:relative;padding:8px 0 0"><span style="display:inline-flex;align-items:center;gap:3px;font-size:12.5px;font-weight:700;color:#fff;background:rgba(255,255,255,.2);border-radius:99px;padding:4px 11px">${R} · 음식점·카페 ${ic("down", "#fff", 14, 2.6)}</span><p style="font-size:24px;font-weight:900;color:#fff;line-height:1.4;letter-spacing:-.03em;margin-top:9px">사장님, 오늘은<br><span style="color:#FFE680">3가지</span>만 챙기세요!</p></div>${im("mascot/coin", 142, "position:absolute;right:8px;bottom:42px;filter:drop-shadow(0 10px 14px rgba(10,30,110,.3))")}</div>
<div style="${CARD}margin-top:-46px;position:relative;border-radius:26px;padding:6px 16px 2px;box-shadow:0 10px 26px rgba(40,60,120,.12)">${todo("D-5", "#FDEDED", RED, "상세페이지 제작지원 마감", "한국중소벤처기업유통원 · 12.23까지")}${todo("새 공고", "#EEF2FE", B, `이번 주 ${R}·전국 새 공고 ${fresh.length}건`, fresh[0].title)}${todo("D-13", "#EAF7F0", GR, "자동차세 (2기분) 납부", "사장님 일정 · 12.31까지")}<div style="display:flex;padding:13px 0 12px">${num(24, "신청 가능 지원금", B)}${num(fresh.length, "새 공고", OR)}${num(soon.length, "2주 안 마감", RED)}</div></div>
<div style="${row}gap:9px;background:#F3F5FA;border-radius:18px;padding:14px 15px;margin-top:13px;font-size:14px;color:${M}">${ic("search", "#8A91A3", 19)}지원금·공고 이름으로 찾기</div><div style="height:13px"></div>${tools()}
${title(`${R}·전국 새 공고`, "모두 보기")}<div style="${CARD}padding:2px 14px">${fresh.slice(0, 3).map((n, i) => nline(n, i === 2)).join("")}</div>${news}`;

// 2안 카드 넘기기: 오늘 볼 공고를 한 장씩
const big = by("상세페이지 제작지원");
const H2 = `<div style="position:absolute;inset:0 0 auto 0;height:560px;background:linear-gradient(180deg,#FFF3D6,#fff);z-index:-1"></div><div style="padding-top:var(--sat)">${top(T, OR)}</div><div style="${row}margin:4px 0 12px"><div style="flex:1"><p style="font-size:13px;font-weight:600;color:#8A6A22">${R} · 음식점·카페</p><p style="font-size:21px;font-weight:900;color:${T};letter-spacing:-.03em">오늘 볼 공고 <span style="color:${OR}">1</span><span style="color:#C9B98F">/${fresh.length}</span></p></div>${im("mascot/hello", 66)}</div>
<div style="position:relative;margin-bottom:30px"><div style="position:absolute;left:26px;right:26px;bottom:-18px;height:80px;background:#FFE3A3;border-radius:28px"></div><div style="position:absolute;left:13px;right:13px;bottom:-9px;height:80px;background:#FFD160;border-radius:28px"></div><div style="position:relative;background:#fff;border-radius:30px;padding:18px 20px 18px;box-shadow:0 14px 34px rgba(160,110,10,.16)"><div style="${row}gap:6px">${pill(big.field, "#EAF7F0", GR, 12)}${pill(big.regions[0], "#F1F3F9", M, 12)}<span style="flex:1"></span>${pill(dday(big.end), RED, "#fff", 13)}</div><div style="display:flex;justify-content:center;margin:8px 0 6px">${pic(big, 128)}</div><p style="font-size:20px;font-weight:900;line-height:1.45;letter-spacing:-.02em;color:${T};text-align:center">${big.title}</p><p style="font-size:13px;color:${M};text-align:center;margin-top:6px">${big.agency}<br>신청기간 ${big.period}</p><div style="display:flex;gap:9px;margin-top:16px"><div style="flex:1;${row}justify-content:center;gap:5px;background:#F3F5FA;border-radius:18px;padding:14px 0;font-size:14.5px;font-weight:800;color:${M}">${ic("x", M, 17, 2.6)}넘기기</div><div style="flex:1;${row}justify-content:center;gap:5px;background:#FDEDED;border-radius:18px;padding:14px 0;font-size:14.5px;font-weight:800;color:${RED}">${ic("heart", RED, 17, 2.6)}관심</div><div style="flex:1.3;${row}justify-content:center;background:linear-gradient(135deg,#5B8DF7,#3D63DD);border-radius:18px;padding:14px 0;font-size:14.5px;font-weight:800;color:#fff">내용 보기</div></div></div></div>
<div style="display:flex;gap:9px"><div style="flex:1;${CARD}${row}gap:8px;padding:11px 12px">${im("home-tiles/cta-coin", 38)}<div><p style="font-size:12px;color:${M};font-weight:600">맞춤 지원금</p><b style="font-size:15px;color:${T}">결과 보기</b></div></div><div style="flex:1;${CARD}${row}gap:8px;padding:11px 12px">${im("cat/list-hero", 38)}<div><p style="font-size:12px;color:${M};font-weight:600">지원금 찾기</p><b style="font-size:15px;color:${T}">24건</b></div></div></div>${title("사장님 도구")}${tools()}${title("다가오는 일정", "전체")}<div style="${CARD}padding:2px 15px">${todo("D-13", "#EAF7F0", GR, "자동차세 (2기분)", "12.31까지")}${todo("D-38", "#EAF7F0", GR, "부가가치세 확정신고·납부", "1.25까지")}</div>${news}`;

// 3안 필요한 것부터: 고르면 결과가 바로 아래에
const need = (k, t, s, on) => `<div style="border-radius:22px;padding:12px 6px 11px;text-align:center;${on ? "background:linear-gradient(150deg,#5B8DF7,#3D63DD);box-shadow:0 8px 18px rgba(61,99,221,.3)" : CARD}">${im(k, 54, "margin:0 auto 4px;display:block")}<p style="font-size:14px;font-weight:800;color:${on ? "#fff" : T}">${t}</p><p style="font-size:11.5px;font-weight:600;color:${on ? "rgba(255,255,255,.85)" : M}">${s}</p></div>`;
const res = (k, t, a, tag) => `<div style="${CARD}${row}gap:12px;padding:12px 14px 12px 11px;margin-bottom:9px">${im(k, 54)}<div style="flex:1;min-width:0"><p style="font-size:15px;font-weight:800;color:${T};${cut}">${t}</p><p style="font-size:13px;font-weight:700;color:${B};${cut}">${a}</p></div>${pill(tag, "#EAF7F0", GR)}</div>`;
const H3 = `<div style="padding-top:var(--sat)">${top(T, OR)}</div><div style="${row}align-items:flex-end;gap:4px;margin:2px 0 12px">${im("mascot/hello", 92)}<div style="flex:1;background:#EEF3FF;border-radius:22px 22px 22px 6px;padding:13px 16px;margin-bottom:12px"><p style="font-size:12.5px;font-weight:600;color:#5E6577">${R} 사장님, 안녕하세요!</p><p style="font-size:19px;font-weight:900;color:#1F3A8A;letter-spacing:-.03em">지금 뭐가 필요하세요?</p></div></div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:9px">${need("cat/manage", "운영 자금", "대출·보증", 1)}${need("cat/fixed", "고정비", "전기·보험료")}${need("cat/credit", "대출 갈아타기", "저신용·대환")}${need("cat/employ", "직원 채용", "인건비")}${need("cat/digital", "온라인 판매", "디지털")}${need("cat/restart", "폐업·재기", "철거·재도전")}</div>
<div style="${row}gap:9px;background:#F3F5FA;border-radius:18px;padding:13px 15px;margin-top:12px;font-size:14px;color:${M}">${ic("search", "#8A91A3", 19)}직접 검색하기</div>
${title(`<span style="color:${B}">운영 자금</span> 지원금`, "모두 보기")}${res("prog/seoul", "서울시 중소기업육성자금", "서울신용보증재단 보증부대출", "상시접수")}${res("cat/manage", "일반경영안정자금", "최대 7,000만원", "상시접수")}
<div style="${row}gap:10px;background:#FFF4E5;border-radius:20px;padding:12px 14px;margin-top:4px">${im("mini/speaker", 36)}<div style="flex:1;min-width:0"><b style="font-size:14.5px;color:${T}">${R}·전국 새 공고 ${fresh.length}건</b><p style="font-size:12px;color:${M};${cut}">${fresh[0].title}</p></div>${ic("go", OR, 18, 2.6)}</div>${title("다가오는 일정", "전체")}<div style="${CARD}padding:2px 15px">${todo("D-13", "#EAF7F0", GR, "자동차세 (2기분)", "12.31까지")}</div>${title("사장님 도구")}${tools()}${news}`;

const p = (await (await fetch("http://127.0.0.1:9444/json")).json()).find((x) => x.type === "page" && x.url.startsWith("https://localhost"));
const ws = new WebSocket(p.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0; const pend = {};
ws.addEventListener("message", (m) => { const j = JSON.parse(m.data); pend[j.id]?.(j.result?.result?.value ?? JSON.stringify(j.result?.exceptionDetails)); });
const ev = (x) => new Promise((r) => { pend[++id] = r; ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: x, returnByValue: true, awaitPromise: true } })); });
await ev("(window.Capacitor?.Plugins?.AdMob?.removeBanner?.()||Promise.resolve()).then(()=>1,()=>0)");
const shot = (n) => fs.writeFileSync(`${OUT}/${n}.png`, execSync('"C:/Android/Sdk/platform-tools/adb.exe" -s emulator-5554 exec-out screencap -p', { maxBuffer: 3e7 }));
for (const [n, h] of [["1", H1], ["2", H2], ["3", H3]]) {
  await ev(`document.getElementById("mockx")?.remove();(()=>{const d=document.createElement("div");d.id="mockx";d.style.cssText="position:fixed;inset:0;z-index:99;background:#fff;overflow:auto;padding:0 20px";d.innerHTML=${JSON.stringify(h)};document.body.append(d)})();1`);
  await sleep(900); shot(n + "a");
  console.log(n, await ev(`(()=>{const d=mockx;const b=[...d.querySelectorAll("img")].filter(i=>!i.naturalWidth).length;const o=d.scrollWidth-d.clientWidth;const h=d.scrollHeight;d.scrollTop=9999;return "깨진그림 "+b+" 가로넘침 "+o+" 길이 "+h})()`));
  await sleep(500); shot(n + "b");
}
await ev("location.reload()"); ws.close();
const label = (t, w) => Buffer.from(`<svg width="${w}" height="70"><text x="${w / 2}" y="46" text-anchor="middle" font-family="Malgun Gothic" font-weight="700" font-size="28" fill="#1F2430">${t}</text></svg>`);
for (const [s, name] of [["a", "새홈시안_1_첫화면"], ["b", "새홈시안_2_아래쪽"]]) {
  const comp = [];
  for (const [i, t] of ["1안 오늘 브리핑", "2안 공고 카드 넘기기", "3안 필요한 것부터"].entries()) comp.push({ input: label(t, 520), left: 20 + i * 540, top: 0 }, { input: await sharp(`${OUT}/${i + 1}${s}.png`).resize({ width: 520 }).toBuffer(), left: 20 + i * 540, top: 74 });
  await sharp({ create: { width: 1640, height: 1250, channels: 3, background: "#D9DEEA" } }).composite(comp).png().toFile(`${OUT}/${name}.png`);
}

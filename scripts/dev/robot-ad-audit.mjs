// 로봇 기기 광고 끄기 점검 (키트 modules/robot-check): node scripts/dev/robot-ad-audit.mjs
// 에뮬레이터를 구글 테스트 로봇(Firebase Test Lab = Play 출시 전 보고서)처럼 꾸며(settings system firebase.test.lab=true)
// → 광고가 안 뜨는지(AdView 없음, 화면 아래 여백 없음) / 설정을 지우면 배너가 다시 뜨는지 확인. 끝나면 설정은 지움
import { execFileSync } from "child_process";
const ENV = { ...process.env, MSYS_NO_PATHCONV: "1" }, DEV = process.env.SERIAL || "emulator-5554", PKG = "com.goldenarchivew.sosanggongin", PORT = +(process.env.PORT || 9444);
const adb = (...a) => execFileSync("adb", ["-s", DEV, ...a], { env: ENV, maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }).toString();
const sh = (...a) => adb("shell", ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const restart = () => { sh("am", "force-stop", PKG); sh("monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1"); };
const evalInApp = async (expr) => {
  const pid = sh("pidof", PKG).trim();
  adb("forward", `tcp:${PORT}`, `localabstract:webview_devtools_remote_${pid}`);
  const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
  const ws = new WebSocket(pages.find((p) => p.type === "page" && p.url.startsWith("https://localhost")).webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  const res = await new Promise((r) => { ws.onmessage = (m) => r(JSON.parse(m.data)); ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: expr, returnByValue: true } })); });
  ws.close();
  return res.result?.result?.value;
};
const check = async () => {
  await sleep(12000); // 시작 화면 + 광고 받기
  const pad = await evalInApp(`document.body.style.paddingBottom || ""`);
  return { pad, view: /AdView|AdActivity/.test(sh("dumpsys", "activity", "top")) };
};
let ok = true;
try {
  sh("settings", "put", "system", "firebase.test.lab", "true"); restart();
  const r = await check(false); const pass = !r.pad && !r.view;
  console.log(pass ? "✅" : "❌", "로봇 기기: 광고 없음", JSON.stringify(r)); ok &&= pass;
} finally { sh("settings", "delete", "system", "firebase.test.lab"); }
restart();
{ const r = await check(true); const pass = !!r.pad && r.view; console.log(pass ? "✅" : "❌", "보통 기기: 배너 뜸", JSON.stringify(r)); ok &&= pass; }
process.exit(ok ? 0 : 1);

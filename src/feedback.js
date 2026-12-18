// 문의·제안 (키트 modules/feedback): MY → 「문의·제안」에서 쓰면 모든 앱이 함께 쓰는 Firestore 문의함에 쌓여요
// 관리자가 키트 tools/feedback.mjs로 상태·답변을 달면 이 휴대폰의 「내 문의」에 보여요
// 보내는 것: 종류·글·앱 버전·안드로이드 버전·휴대폰 모델. 이름·지역·진단 내용·기기 번호는 보내지 않아요
// 내 문의 번호는 이 휴대폰에만 저장하고, 그 번호로만 답변을 읽어요 (목록 보기·고치기·지우기는 서버 규칙이 막아요)
import { App as CapApp } from "@capacitor/app";
import { Device } from "@capacitor/device";

const APP = "badagage"; // 관리 도구에서 앱을 가르는 이름
const DOCS = "projects/golden-archive-w/databases/(default)/documents";
const BASE = `https://firestore.googleapis.com/v1/${DOCS}`;
const LIST_KEY = "feedbackList";
const AT_KEY = "feedbackCheckedAt";
export const MAX_LEN = 1000;
export const DAY_LIMIT = 5; // 실수로 여러 번 보내는 것 막기

const S = (v) => ({ stringValue: String(v) });
const idOf = (name) => name.split("/").pop();

// [{id, cat, text, at, status, reply, seen, told}] 새 것이 앞
export function myList() {
  try {
    const l = JSON.parse(localStorage.getItem(LIST_KEY) || "[]");
    return Array.isArray(l) ? l : [];
  } catch (e) {
    return [];
  }
}
const keep = (l) => {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(l.slice(0, 30)));
  } catch (e) {
    // 저장 공간이 없어도 보내기는 끝났으니 넘어가요
  }
};
export const sentToday = () => myList().filter((x) => Date.now() - x.at < 864e5).length;
export const unseenReplies = () => myList().filter((x) => x.reply && !x.seen).length;
export const markSeen = () => keep(myList().map((x) => (x.reply ? { ...x, seen: true, told: true } : x)));

const post = async (url, body) => {
  // 신호가 약한 곳에서 「보내는 중」에 멈춰 있지 않게 20초까지만 기다려요
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    if (!r.ok) throw new Error("feedback " + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
};

export async function send(cat, raw) {
  const text = raw.trim().slice(0, MAX_LEN);
  const [info, dev] = await Promise.all([CapApp.getInfo().catch(() => ({})), Device.getInfo().catch(() => ({}))]);
  const j = await post(`${BASE}/feedback`, {
    fields: {
      app: S(APP),
      ver: S((info.version || "?").slice(0, 20)),
      cat: S(cat),
      text: S(text),
      lang: S("ko"),
      os: S(`Android ${dev.osVersion || "?"}`.slice(0, 30)),
      model: S((dev.model || "?").slice(0, 40)),
      status: S("new"),
    },
  });
  keep([{ id: idOf(j.name), cat, text, at: Date.now(), status: "new" }, ...myList()]);
}

// 답을 기다리는 문의만 새로 받아요 (한 시간에 한 번, force면 바로)
export async function refreshReplies(force) {
  const ids = myList().filter((x) => x.status !== "done" && x.status !== "closed").map((x) => x.id);
  if (!ids.length || (!force && Date.now() - Number(localStorage.getItem(AT_KEY) || 0) < 36e5)) return;
  try {
    const rows = await post(`${BASE}:batchGet`, { documents: ids.map((id) => `${DOCS}/feedback/${id}`) });
    localStorage.setItem(AT_KEY, String(Date.now()));
    const got = {};
    for (const x of rows) if (x.found) got[idOf(x.found.name)] = x.found.fields || {};
    keep(
      myList().map((x) => {
        const g = got[x.id];
        if (!g) return x;
        const reply = g.reply?.stringValue || x.reply;
        const changed = (reply || "") !== (x.reply || "");
        return { ...x, status: g.status?.stringValue || x.status, reply, seen: changed ? false : x.seen, told: changed ? false : x.told };
      })
    );
  } catch (e) {
    // 인터넷이 없으면 다음에 다시 받아요
  }
}

// 앱을 켤 때: 아직 알리지 않은 새 답변이 있으면 한 번만 true
export async function newReplyCheck() {
  await refreshReplies();
  const l = myList();
  if (!l.some((x) => x.reply && !x.seen && !x.told)) return false;
  keep(l.map((x) => (x.reply ? { ...x, told: true } : x)));
  return true;
}

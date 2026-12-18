// 소상공인 공고(기업마당) — data/notices.json을 매일 GitHub가 새로 만들고, 앱은 6시간에 한 번 받아와요
// 받아온 것 → 휴대폰에 저장된 것 → 앱 안 기본값 순서. 공고 글은 원문 그대로 보여줘요 (변경 금지 조건)
import { useEffect, useState } from "react";
import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { validateNotices } from "./noticeRules.js";

const NOTICES_URL = "https://raw.githubusercontent.com/heatpipe777/-/main/data/notices.json";
const CACHE_KEY = "noticesCache";
const CHECK_KEY = "noticesCheckedAt";
const FAV_KEY = "noticeFavs";
const CHECK_MS = 6 * 3600e3;
export const FRESH_DAYS = 7; // 올라온 지 7일까지 "새 공고"
export const SOON_DAYS = 14;

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch (e) {
    return null;
  }
};
const write = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch (e) {
    // 저장 못 해도 이번 실행에는 써요
  }
};

let data = null; // { updated, items }
const listeners = new Set();
const setData = (d) => {
  data = d;
  listeners.forEach((f) => f());
};

let loading = null;
async function load() {
  if (!data) {
    const cached = read(CACHE_KEY);
    const bundled = (await import("../data/notices.json")).default;
    setData(cached && cached.updated >= bundled.updated && !validateNotices(cached).length ? cached : bundled);
  }
  if (Date.now() - (read(CHECK_KEY) || 0) < CHECK_MS) return;
  try {
    const url = `${NOTICES_URL}?t=${Math.floor(Date.now() / 60000)}`;
    const res = Capacitor.isNativePlatform()
      ? (await CapacitorHttp.get({ url, responseType: "json", connectTimeout: 8000, readTimeout: 12000 })).data
      : await (await fetch(url, { cache: "no-store" })).json();
    const f = typeof res === "string" ? JSON.parse(res) : res;
    if (validateNotices(f).length) return;
    write(CHECK_KEY, Date.now());
    if (f.updated < data.updated) return;
    write(CACHE_KEY, f);
    setData(f);
  } catch (e) {
    // 인터넷 끊김 등 — 지금 공고 그대로, 다음에 앱을 열 때 다시 받아요
  }
}
const refresh = () => (loading ||= load().catch(() => {}).finally(() => (loading = null)));

// 알림을 눌러 들어왔을 때: 6시간을 기다리지 않고 바로 다시 받아요 (알림에 나온 공고가 목록에 꼭 있게)
export const refreshNoticesNow = () => {
  write(CHECK_KEY, 0);
  return (loading || Promise.resolve()).then(refresh);
};

const midnight = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
// 오늘부터 며칠 뒤인지 (지난 날은 음수)
export const daysTo = (s) => {
  const n = new Date();
  return Math.round((midnight(s) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
};
export const isFresh = (n) => daysTo(n.posted) >= -FRESH_DAYS;
export const isSoon = (n) => !!n.end && daysTo(n.end) <= SOON_DAYS;
export const shortDate = (s) => `${+s.slice(5, 7)}.${+s.slice(8)}`;
export const deadlineText = (n) => (n.end ? (daysTo(n.end) === 0 ? "오늘 마감" : `D-${daysTo(n.end)}`) : n.period);

// region: "전체"면 모두, "서울"이면 서울 + 전국 공고. 마감 지난 공고는 빼고 최근에 올라온 순
export function noticesFor(items, region) {
  return items
    .filter((n) => (!n.end || daysTo(n.end) >= 0) && (region === "전체" || n.regions.includes("전국") || n.regions.includes(region)))
    .sort((a, b) => b.posted.localeCompare(a.posted) || b.id.localeCompare(a.id));
}

export function useNotices() {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((x) => x + 1);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    listeners.add(f);
    refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      listeners.delete(f);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return { ready: !!data, updated: data?.updated || "", items: data?.items || [] };
}

// 관심 공고 — 나중에 목록에서 빠져도 볼 수 있게 공고를 통째로 저장해요
export function useNoticeFavs() {
  const [favs, setFavs] = useState(() => {
    const v = read(FAV_KEY);
    return Array.isArray(v) ? v : [];
  });
  const toggle = (n) => {
    const next = favs.some((x) => x.id === n.id) ? favs.filter((x) => x.id !== n.id) : [n, ...favs].slice(0, 100);
    write(FAV_KEY, next);
    setFavs(next);
  };
  return { favs, toggle, has: (id) => favs.some((x) => x.id === id) };
}

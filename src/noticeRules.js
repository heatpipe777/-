// 공고 자료(data/notices.json) 규칙 — 수집 도구(scripts/notices-fetch.mjs)와 앱이 함께 써요
// 기업마당 공고는 공공누리 제3유형(출처표시·변경금지) → 글은 원문 그대로 두고, 거르기·정렬·지역 나누기만 해요
import { CONTENT_RULES } from "./contentRules.js";

export const NOTICE_SCHEMA = 1;
export const NOTICE_SOURCE = "기업마당(중소벤처기업부)";
const ALL = CONTENT_RULES.regions.filter((r) => r !== "전국");

// 공고에 나오는 지역 이름 → 앱 지역. 전남광주통합특별시 공고는 두 지역 모두에 보여요
const NAME_TO_REGIONS = {
  전남광주: ["광주", "전남"],
  호남권: ["광주", "전북", "전남"],
  영남권: ["부산", "대구", "울산", "경북", "경남"],
  충청권: ["대전", "세종", "충북", "충남"],
  수도권: ["서울", "인천", "경기"],
  비수도권: ALL.filter((r) => !["서울", "인천", "경기"].includes(r)),
  전국: ["전국"],
  ...Object.fromEntries(ALL.map((r) => [r, [r]])),
};
const OFFICE_TO_NAME = {
  서울특별시: "서울", 부산광역시: "부산", 대구광역시: "대구", 인천광역시: "인천", 대전광역시: "대전", 울산광역시: "울산",
  광주광역시: "광주", 전라남도: "전남", 전남광주통합특별시: "전남광주", 세종특별자치시: "세종", 경기도: "경기", 강원특별자치도: "강원",
  충청북도: "충북", 충청남도: "충남", 전북특별자치도: "전북", 경상북도: "경북", 경상남도: "경남", 제주특별자치도: "제주",
};
const toRegions = (names) => {
  const set = new Set(names.flatMap((n) => NAME_TO_REGIONS[n] || []));
  if (set.has("전국") || ALL.every((r) => set.has(r))) return ["전국"];
  return ALL.filter((r) => set.has(r));
};

// 지역: 제목 앞 [충남] → 맡은 시·도청 → 해시태그 순서로 봐요
export function noticeRegions({ title, office, tags }) {
  const m = title.match(/^\s*\[([^\]]+)\]\s*(\S*)/);
  if (m) {
    const names = m[1].split(/[ㆍ·,/]/).map((s) => s.trim());
    if (names.length === 1 && names[0] === "전남광주") {
      if (/^(동구|서구|남구|북구|광산구)$/.test(m[2])) return ["광주"];
      if (/^[가-힣]{2,3}[시군]$/.test(m[2])) return ["전남"];
    }
    const r = toRegions(names);
    if (r.length) return r;
  }
  if (OFFICE_TO_NAME[office]) return toRegions([OFFICE_TO_NAME[office]]);
  const r = toRegions(tags);
  return r.length ? r : ["전국"];
}

// 신청기간 글에서 날짜만 읽어요. "예산 소진시까지"처럼 날짜가 아니면 빈 값 (화면에는 원문 글을 그대로 보여요)
export function noticeDates(period) {
  const m = String(period).match(/^\s*(\d{4})[.-](\d{2})[.-](\d{2})\s*~\s*(\d{4})[.-](\d{2})[.-](\d{2})\s*$/);
  return m ? { start: `${m[1]}-${m[2]}-${m[3]}`, end: `${m[4]}-${m[5]}-${m[6]}` } : {};
}

const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + "T00:00:00"));
const isText = (s, max) => typeof s === "string" && s.trim().length > 0 && s.length <= max;

// 문제 목록을 돌려줘요 (빈 목록이면 통과)
export function validateNotices(f) {
  if (!f || typeof f !== "object") return ["파일이 비어 있거나 형식이 아니에요"];
  const errs = [];
  if (f.schema !== NOTICE_SCHEMA) errs.push(`schema는 ${NOTICE_SCHEMA}이어야 해요`);
  if (!isDate(f.updated)) errs.push("updated는 YYYY-MM-DD");
  if (!isText(f.source, 60)) errs.push("source(출처) 없음");
  const items = Array.isArray(f.items) ? f.items : [];
  if (items.length < 50) errs.push(`공고가 너무 적어요 (${items.length}건)`);
  const ids = new Set();
  items.forEach((n, i) => {
    const bad = (what) => errs.push(`items[${i}] ${n?.id || ""}: ${what}`);
    if (!n || typeof n !== "object") return bad("형식 오류");
    if (!/^PBLN_\d+$/.test(n.id || "")) bad("id 형식");
    if (ids.has(n.id)) bad("id 중복");
    ids.add(n.id);
    if (!isText(n.title, 200)) bad("title");
    if (!/^https:\/\/www\.bizinfo\.go\.kr\/\S+$/.test(n.url || "")) bad("url은 기업마당 주소");
    if (!isText(n.office, 60)) bad("office");
    if (!Array.isArray(n.regions) || !n.regions.length || n.regions.some((r) => !CONTENT_RULES.regions.includes(r))) bad("regions");
    if (!isText(n.period, 100)) bad("period");
    if (!isDate(n.posted)) bad("posted");
    if ((n.start && !isDate(n.start)) || (n.end && !isDate(n.end))) bad("start/end");
    if (typeof n.body !== "string" || /<\/?[a-z][^>]*>/i.test(n.body)) bad("body");
  });
  return errs;
}

// 기업마당 공고 받아 data/notices.json 만들기 — GitHub 예약 작업(.github/workflows/notices.yml)이 매일 실행
// 인증키는 환경 변수 DATA_GO_KR_KEY(GitHub 비밀 칸)에서만. ★ 키가 든 주소·오류 원문은 절대 출력하지 않아요 (공개 저장소)
// PC 시험: DATA_GO_KR_KEY="$(cat <열쇠 파일>)" node scripts/notices-fetch.mjs [저장할 파일]
import fs from "node:fs";
import { validateNotices, noticeRegions, noticeDates, NOTICE_SCHEMA, NOTICE_SOURCE } from "../src/noticeRules.js";

const OUT = process.argv[2] || "data/notices.json";
const fail = (msg) => {
  console.error("❌ " + msg + " — 파일을 바꾸지 않았어요");
  process.exit(1);
};
const raw = (process.env.DATA_GO_KR_KEY || "").trim();
if (!raw) fail("DATA_GO_KR_KEY 없음");
const KEY = raw.includes("%") ? raw : encodeURIComponent(raw);
const PAGE = 100;
const WAITS = [5, 15, 40, 90, 150]; // 다시 시도 전 기다리는 초 — 정부 서버가 몇 분 안 될 때를 넘기게 (2026-12-24 접속 실패)

async function getPage(page) {
  let why = "";
  for (let i = 0; i <= WAITS.length; i++) {
    if (i) await new Promise((r) => setTimeout(r, WAITS[i - 1] * 1000));
    try {
      const res = await fetch(
        `https://apis.data.go.kr/1421000/bizinfo/pblancBsnsService?dataType=json&numOfRows=${PAGE}&pageNo=${page}&serviceKey=${KEY}`,
        { signal: AbortSignal.timeout(30000) }
      );
      if (!res.ok) {
        why = `응답 ${res.status}`;
        continue;
      }
      const r = JSON.parse(await res.text()).response;
      if (r?.header?.resultCode !== "00") {
        why = `결과 코드 ${String(r?.header?.resultCode).slice(0, 4)}`;
        continue;
      }
      return { total: Number(r.body.totalCount), items: [].concat(r.body.items?.item || []) };
    } catch (e) {
      why = e.name; // 이름만 (원문에는 주소가 들어 있을 수 있어요)
    }
  }
  fail(`${page}쪽을 못 받음 (${why})`);
}

// HTML 꾸밈만 벗기고 글자는 원문 그대로
const ENT = { nbsp: " ", lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
const toText = (html) =>
  String(html || "")
    .replace(/\r/g, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, x, n) =>
      d ? String.fromCodePoint(+d) : x ? String.fromCodePoint(parseInt(x, 16)) : ENT[n.toLowerCase()] ?? m
    )
    .split("\n")
    .map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// 첫 쪽에서 전체 수를 알고, 나머지는 4쪽씩 동시에 (서버에 부담 주지 않는 만큼만)
const first = await getPage(1);
const total = first.total;
const all = [...first.items];
const pages = Array.from({ length: Math.min(Math.ceil(total / PAGE), 50) - 1 }, (_, i) => i + 2);
for (let i = 0; i < pages.length; i += 4) {
  for (const r of await Promise.all(pages.slice(i, i + 4).map(getPage))) all.push(...r.items);
}
if (!total || all.length < total * 0.98) fail(`${total}건 중 ${all.length}건만 받음`);

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
const MINE = /소상공인|소공인|자영업|전통시장|상점가/;
const items = [...new Map(all.map((x) => [x.pblancId, x])).values()]
  .filter((x) => MINE.test(`${x.trgetNm} ${x.pblancNm} ${x.hashtags}`))
  .map((x) => {
    const title = toText(x.pblancNm);
    const office = (x.jrsdInsttNm || "").trim();
    const period = toText(x.reqstBeginEndDe) || "공고문 확인";
    const apply = (x.rceptEngnHmpgUrl || "").trim();
    return {
      id: x.pblancId,
      title,
      url: x.pblancUrl,
      office,
      agency: (x.excInsttNm || "").trim() || undefined,
      regions: noticeRegions({ title, office, tags: (x.hashtags || "").split(",").map((t) => t.trim()) }),
      field: (x.pldirSportRealmLclasCodeNm || "").trim() || undefined,
      target: (x.trgetNm || "").trim() || undefined,
      period,
      ...noticeDates(period),
      posted: (x.creatPnttm || "").slice(0, 10),
      body: toText(x.bsnsSumryCn),
      how: toText(x.reqstMthPapersCn) || undefined,
      contact: toText(x.refrncNm) || undefined,
      applyUrl: /^https?:\/\/\S+$/.test(apply) ? apply : undefined,
    };
  })
  .filter((n) => !n.end || n.end >= today)
  .sort((a, b) => b.posted.localeCompare(a.posted) || b.id.localeCompare(a.id));

const file = { schema: NOTICE_SCHEMA, updated: today, source: NOTICE_SOURCE, items };
const errs = validateNotices(file);
if (errs.length) fail(`검사 실패 ${errs.length}건\n` + errs.slice(0, 10).join("\n"));

let old = [];
try {
  old = JSON.parse(fs.readFileSync(OUT, "utf8")).items;
} catch (e) {
  // 처음 만들 때
}
if (items.length < old.length * 0.5) fail(`공고가 갑자기 줄었음 (${old.length} → ${items.length})`);
const oldIds = new Set(old.map((n) => n.id));
const added = items.filter((n) => !oldIds.has(n.id)).length;
// 한 공고를 한 줄에 — 바뀐 공고만 기록에 남게
const head = JSON.stringify({ ...file, items: undefined }).slice(0, -1);
fs.writeFileSync(OUT, `${head},"items":[\n${items.map((n) => JSON.stringify(n)).join(",\n")}\n]}\n`);
console.log(`✅ 전체 ${total}건 중 소상공인 공고 ${items.length}건 (새 공고 ${added}, 빠진 공고 ${old.length + added - items.length})`);

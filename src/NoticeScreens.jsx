// 새 공고 소식(목록)·공고 상세 — 글은 기업마당 원문 그대로, 거르기·정렬만 해요
import React, { useEffect, useState } from "react";
import { Search, X, ChevronDown, ChevronRight, ExternalLink, Heart } from "lucide-react";
import { BLUE, BLUE_SOFT, TEXT, MUTED, GREEN, GREEN_SOFT, RED, RED_SOFT, CARD, CHIP_ON, CHIP_OFF, INPUT_BG, BTN_PRIMARY } from "./tokens.js";
import { noticesFor, isFresh, isSoon, daysTo, deadlineText } from "./notices.js";
import { CONTENT_RULES } from "./contentRules.js";
import manageImg from "./assets/cat/manage.webp";
import fundImg from "./assets/cat/guarantee.webp";
import salesImg from "./assets/prog/voucher.webp";
import employImg from "./assets/cat/employ.webp";
import digitalImg from "./assets/cat/digital.webp";
import startupImg from "./assets/cat/startup.webp";
import exportImg from "./assets/cat/credit.webp";
import searchImg from "./assets/mascot/search.webp";
import speakerImg from "./assets/mini/speaker.webp";
import bellImg from "./assets/mini/bell.webp";
import calImg from "./assets/mini/taxcal.webp";
import folderImg from "./assets/mini/folder.webp";
import docImg from "./assets/mini/doc.webp";
import penImg from "./assets/mini/pen.webp";
import phoneImg from "./assets/mini/phone.webp";

const FIELD = {
  금융: { img: fundImg, color: "#3D63DD" },
  경영: { img: manageImg, color: "#D9760A" },
  내수: { img: salesImg, color: "#2F9E63" },
  인력: { img: employImg, color: "#7A46D6" },
  기술: { img: digitalImg, color: "#0E8A96" },
  창업: { img: startupImg, color: "#D23C70" },
  수출: { img: exportImg, color: "#2F7FC4" },
};
const fieldOf = (n) => FIELD[n.field] || { img: manageImg, color: "#6B7386" };
export const NOTICE_FIELDS = Object.keys(FIELD);
const FIELD_ORDER = [...Object.keys(FIELD), "기타"];
const PAGE = 40;

function DeadlinePill({ n }) {
  const urgent = n.end && daysTo(n.end) <= 7;
  const over = n.end && daysTo(n.end) < 0;
  return (
    <span
      className="text-[11.5px] font-bold px-2 py-0.5 rounded-full shrink-0 truncate tabular-nums"
      style={{ maxWidth: 108, ...(over ? { background: "#F1F2F5", color: MUTED } : urgent ? { background: RED_SOFT, color: RED } : { background: GREEN_SOFT, color: GREEN }) }}
    >
      {over ? "마감" : deadlineText(n)}
    </span>
  );
}

export function NoticeRow({ n, onClick, first }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-2.5 py-3 text-left active:opacity-70" style={{ borderTop: first ? "none" : "1px solid #F1F2F6" }}>
      <img src={fieldOf(n).img} alt="" className="w-[42px] h-[42px] object-contain shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="block text-[14.5px] font-bold leading-snug line-clamp-2 break-keep" style={{ color: TEXT, overflowWrap: "anywhere" }}>{n.title}</span>
        <span className="block text-[12px] mt-0.5 truncate" style={{ color: MUTED }}>{n.regions.join("·")} · {n.field} · {n.agency || n.office}</span>
      </span>
      <DeadlinePill n={n} />
    </button>
  );
}

// 최근 7일은 날짜별, 그보다 오래된 공고는 달별로 묶어요
const groupLabel = (n) => {
  const d = daysTo(n.posted);
  if (d >= 0) return "오늘";
  if (d === -1) return "어제";
  if (isFresh(n)) return `${+n.posted.slice(5, 7)}월 ${+n.posted.slice(8)}일`;
  return `${n.posted.slice(0, 4)}년 ${+n.posted.slice(5, 7)}월`;
};

// 상세를 보고 돌아와도 고른 조건이 그대로 있게 화면 밖에 기억해요 (홈에서 새로 들어오면 처음부터)
let memo = null;
export const resetNoticeFilter = () => {
  memo = null;
};
export const showFreshNotices = (region) => {
  memo = { region, field: "전체", mode: "fresh", query: "", limit: PAGE };
};

// 지역 고르기 창 — 휴대폰 기본 선택 창은 다크 모드에서 까맣게 떠서 앱 모양으로 직접 만들어요 (뒤로가기 = 창만 닫기)
function RegionSheet({ value, onPick, onClose }) {
  useEffect(() => {
    window.__subBack = onClose;
    return () => {
      window.__subBack = null;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-5" style={{ background: "rgba(20,26,45,0.45)" }} onClick={onClose}>
      <div role="dialog" aria-label="공고 지역 고르기" className="w-full max-w-sm rounded-[26px] bg-white p-4 overflow-y-auto" style={{ maxHeight: "76vh" }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center mb-3">
          <p className="flex-1 text-[16px] font-extrabold" style={{ color: TEXT }}>어느 지역 공고를 볼까요?</p>
          <button onClick={onClose} aria-label="닫기" className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center"><X size={18} color={MUTED} /></button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {["전체", ...CONTENT_RULES.regions.filter((r) => r !== "전국")].map((r) => (
            <button key={r} onClick={() => onPick(r)} className="py-2.5 rounded-2xl text-[14px] font-bold" style={r === value ? CHIP_ON : { background: INPUT_BG, color: TEXT }}>{r}</button>
          ))}
        </div>
        <p className="text-[12px] mt-3 text-center break-keep" style={{ color: MUTED }}>지역을 골라도 전국 공고는 함께 보여드려요</p>
      </div>
    </div>
  );
}

export function NoticeList({ notices, region: homeRegion, onOpen, alert }) {
  const [f, setF] = useState(() => memo || { region: homeRegion, field: "전체", mode: "all", query: "", limit: PAGE });
  const [pick, setPick] = useState(false);
  const set = (patch) => {
    memo = { ...f, limit: PAGE, ...patch };
    setF(memo);
  };
  const base = noticesFor(notices.items, f.region);
  const fresh = base.filter(isFresh);
  const soon = base.filter(isSoon);
  const byMode = f.mode === "fresh" ? fresh : f.mode === "soon" ? [...soon].sort((a, b) => a.end.localeCompare(b.end)) : base;
  const q = f.query.trim();
  const found = q ? byMode.filter((n) => [n.title, n.agency, n.office, n.body].some((t) => t && t.includes(q))) : byMode;
  const fields = FIELD_ORDER.map((k) => [k, found.filter((n) => n.field === k).length]).filter(([k, c]) => c || k === f.field);
  const list = f.field === "전체" ? found : found.filter((n) => n.field === f.field);
  const groups = [];
  list.slice(0, f.limit).forEach((n) => {
    const label = f.mode === "soon" ? (daysTo(n.end) === 0 ? "오늘 마감" : `${+n.end.slice(5, 7)}월 ${+n.end.slice(8)}일 마감`) : groupLabel(n);
    const g = groups[groups.length - 1];
    if (g?.label === label) g.items.push(n);
    else groups.push({ label, items: [n] });
  });
  const tiles = [
    { key: "all", label: "전체", n: base.length, img: folderImg, color: BLUE, bg: BLUE_SOFT },
    { key: "fresh", label: "새 공고", n: fresh.length, img: bellImg, color: "#D9760A", bg: "#FFF4E5" },
    { key: "soon", label: "2주 안 마감", n: soon.length, img: calImg, color: RED, bg: RED_SOFT },
  ];
  return (
    <>
      <div className="flex items-center gap-3 rounded-[24px] px-4 py-3 mb-3" style={{ background: "linear-gradient(135deg, #DCE8FF 0%, #F4F8FF 100%)", border: "1px solid #DDE7FB" }}>
        <img src={speakerImg} alt="" className="w-14 h-14 object-contain shrink-0" />
        <div className="min-w-0">
          <p className="text-[12.5px] font-medium break-keep" style={{ color: "#5E6577" }}>{f.region === "전체" ? "모든 지역" : `${f.region}·전국`} 공고를 매일 확인해요</p>
          <p className="text-[17px] font-extrabold break-keep" style={{ color: TEXT, letterSpacing: "-0.3px" }}>
            {fresh.length ? `7일 안에 새 공고 ${fresh.length}건!` : `지금 볼 수 있는 공고 ${base.length}건`}
          </p>
        </div>
      </div>
      {/* 새 공고 알림: 꺼져 있으면 켜기, 켜져 있으면 설정으로 */}
      <div className="flex items-center gap-2.5 rounded-[18px] pl-3.5 pr-2.5 py-2 mb-3" style={CARD}>
        <img src={bellImg} alt="" className="w-7 h-7 object-contain shrink-0" />
        <p className="flex-1 min-w-0 text-[12.5px] font-semibold break-keep leading-snug" style={{ color: TEXT }}>{alert.text}</p>
        <button onClick={alert.onClick} className="shrink-0 px-3 py-2 rounded-full text-[12.5px] font-bold whitespace-nowrap" style={alert.on ? { background: BLUE_SOFT, color: BLUE } : BTN_PRIMARY}>{alert.on ? "알림 설정" : "알림 켜기"}</button>
      </div>
      <div className="flex gap-2 mb-3">
        {tiles.map((t) => (
          <button
            key={t.key}
            onClick={() => set({ mode: t.key, field: "전체" })}
            aria-pressed={f.mode === t.key}
            className="flex-1 min-w-0 rounded-[20px] px-3 py-2.5 text-left overflow-hidden"
            style={{ background: t.bg, border: `1.5px solid ${f.mode === t.key ? t.color : "transparent"}` }}
          >
            <span className="block text-[12px] font-bold whitespace-nowrap" style={{ color: "#5E6577" }}>{t.label}</span>
            <span className="flex flex-wrap items-center justify-between content-start gap-x-1 gap-y-4 overflow-hidden" style={{ height: "1.5em", fontSize: 20 }}>
              <span className="text-[20px] font-black leading-snug tabular-nums whitespace-nowrap shrink-0" style={{ color: t.color }}>{t.n}<span className="text-[12px] font-bold">건</span></span>
              {/* 좁은 화면·큰 글씨라 자리가 없으면 다음 줄로 밀려 안 보여요 (숫자가 먼저) */}
              <img src={t.img} alt="" className="w-7 h-7 shrink-0 object-contain" />
            </span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 min-w-0 flex items-center gap-2 px-3.5 py-3 rounded-2xl" style={{ background: INPUT_BG }}>
          <Search size={18} color="#8A91A3" className="shrink-0" />
          <input value={f.query} onChange={(e) => set({ query: e.target.value })} placeholder="공고 이름·기관으로 검색" className="flex-1 min-w-0 outline-none text-sm bg-transparent" style={{ color: TEXT }} />
          {f.query && <button onClick={() => set({ query: "" })} aria-label="검색어 지우기"><X size={14} color={MUTED} /></button>}
        </div>
        <button onClick={() => setPick(true)} aria-label="공고 지역 고르기" className="flex items-center gap-1 px-3 py-3 rounded-2xl shrink-0" style={{ background: INPUT_BG }}>
          <span className="text-[13px] font-semibold" style={{ color: TEXT }}>{f.region}</span>
          <ChevronDown size={14} color={MUTED} />
        </button>
        {pick && <RegionSheet value={f.region} onClose={() => setPick(false)} onPick={(region) => { setPick(false); set({ region, field: "전체" }); }} />}
      </div>
      <div className="flex gap-1.5 overflow-x-auto pt-1 pb-3 -mt-1 mb-1 -mx-5 px-5">
        {[["전체", found.length], ...fields].map(([k, c]) => (
          <button key={k} onClick={() => set({ field: k })} className="px-4 py-2 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0" style={f.field === k ? CHIP_ON : CHIP_OFF}>
            {k} <span className="tabular-nums" style={{ opacity: 0.7 }}>{c}</span>
          </button>
        ))}
        <span data-scroll-end aria-hidden="true" className="shrink-0 w-6" />
      </div>
      {!list.length && (
        <div className="text-center py-8 text-sm" style={{ color: MUTED }}>
          <img src={searchImg} alt="" className="w-[110px] h-[110px] mx-auto mb-2 object-contain" />
          {notices.ready ? "조건에 맞는 공고가 없어요." : "공고를 불러오고 있어요."}
        </div>
      )}
      {groups.map((g) => (
        <div key={g.label}>
          <p className="text-[15px] font-extrabold mx-0.5 mb-1.5" style={{ color: TEXT }}>{g.label}</p>
          <div className="rounded-[22px] px-3.5 mb-4" style={CARD}>
            {g.items.map((n, i) => <NoticeRow key={n.id} n={n} first={i === 0} onClick={() => onOpen(n.id)} />)}
          </div>
        </div>
      ))}
      {list.length > f.limit && (
        <button onClick={() => set({ limit: f.limit + PAGE })} className="w-full py-3.5 rounded-2xl text-[14px] font-bold mb-4" style={{ background: BLUE_SOFT, color: BLUE }}>
          공고 더 보기 ({f.limit}/{list.length})
        </button>
      )}
      <p className="text-[11.5px] leading-relaxed" style={{ color: MUTED }}>출처: 기업마당(중소벤처기업부) · {notices.updated.replace(/-/g, ".")} 기준<br />마감일은 바뀔 수 있으니 신청 전에 원문을 확인하세요.</p>
    </>
  );
}

const InfoRow = ({ label, value, last }) => (
  <div className="flex gap-3 py-2.5 text-[13.5px]" style={{ borderBottom: last ? "none" : "1px solid #F1F2F6" }}>
    <span className="w-[62px] shrink-0 font-semibold" style={{ color: MUTED }}>{label}</span>
    <span className="flex-1 min-w-0 font-semibold break-words" style={{ color: TEXT }}>{value}</span>
  </div>
);
const Original = ({ img, title, text }) => (
  <div className="rounded-[22px] px-4 py-3.5 mb-2.5" style={CARD}>
    <p className="flex items-center gap-1.5 text-[14.5px] font-extrabold mb-1.5" style={{ color: BLUE }}><img src={img} alt="" className="w-6 h-6 object-contain" />{title}</p>
    <p className="text-[13.5px] leading-relaxed whitespace-pre-line" style={{ color: "#3A4152", overflowWrap: "anywhere" }}>{text}</p>
  </div>
);

export function NoticeHeart({ active, onClick }) {
  return (
    <button onClick={onClick} aria-label={active ? "관심 공고 해제" : "관심 공고 저장"} className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center">
      <Heart size={22} color={active ? RED : TEXT} fill={active ? RED : "none"} />
    </button>
  );
}

export function NoticeDetail({ n }) {
  const c = fieldOf(n);
  const apply = /^https?:\/\//.test(n.applyUrl || "") ? n.applyUrl : null;
  return (
    <>
      <div className="flex items-center gap-3.5 rounded-[24px] p-4 mb-2.5" style={{ background: `linear-gradient(135deg, ${c.color}2E 0%, #FFFFFF 85%)`, border: "1px solid #EEF0F6" }}>
        <img src={c.img} alt="" className="w-[60px] h-[60px] object-contain shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: "rgba(255,255,255,0.85)", color: c.color }}>{n.field}</span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ background: "#F1F3F9", color: "#6B7386" }}>{n.regions.join("·")}</span>
            {n.end && <DeadlinePill n={n} />}
          </div>
          <p className="text-[16px] font-bold leading-snug break-keep" style={{ color: TEXT, overflowWrap: "anywhere" }}>{n.title}</p>
        </div>
      </div>
      <div className="rounded-[22px] px-4 py-1 mb-2.5" style={CARD}>
        <InfoRow label="신청기간" value={n.period} />
        {n.target && <InfoRow label="대상" value={n.target} />}
        <InfoRow label="담당 기관" value={[...new Set([n.office, n.agency].filter(Boolean))].join(" · ")} />
        <InfoRow label="올라온 날" value={n.posted.replace(/-/g, ".")} last />
      </div>
      {n.body && <Original img={docImg} title="공고 내용 (원문)" text={n.body} />}
      {n.how && <Original img={penImg} title="신청 방법" text={n.how} />}
      {n.contact && <Original img={phoneImg} title="문의처" text={n.contact} />}
      <a href={n.url} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-1.5 py-4 rounded-2xl text-[15px] font-bold mt-4" style={BTN_PRIMARY}>
        기업마당에서 원문 보기 <ExternalLink size={16} />
      </a>
      {apply && (
        <a href={apply} target="_blank" rel="noopener noreferrer" className="w-full flex items-center justify-center gap-1 py-3.5 rounded-2xl text-[14px] font-bold mt-2" style={{ background: BLUE_SOFT, color: BLUE }}>
          신청 사이트로 가기 <ChevronRight size={16} />
        </a>
      )}
      <p className="text-[11.5px] leading-relaxed mt-3" style={{ color: MUTED }}>출처: 기업마당(중소벤처기업부). 공고 글은 원문을 그대로 보여드려요. 신청 전에 원문 공고를 꼭 확인하세요.</p>
    </>
  );
}

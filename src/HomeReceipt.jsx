// 홈 화면 — 가게 차양 아래 계산대에서 "혜택 영수증"이 나와요 (2026-12-18 형님 선택)
// 반응을 보고 바꾸기 쉽게 홈만 따로 뒀어요. 계산은 App이 해서 넘겨주고 여기는 모양만 맡아요
import React, { useEffect, useState } from "react";
import { Search, Heart, User, ChevronDown, ChevronRight } from "lucide-react";
import { BLUE, BLUE_SOFT, TEXT, MUTED, GREEN, RED, BTN_PRIMARY } from "./tokens.js";
import { shortDate, deadlineText, daysTo } from "./notices.js";
import logoImg from "./assets/mascot/logo.webp";
import calcImg from "./assets/cat/hero-calc.webp";
import scheduleImg from "./assets/cat/hero-schedule.webp";
import rateImg from "./assets/cat/hero-rate.webp";
import centerImg from "./assets/cat/hero-center.webp";
import docsImg from "./assets/cat/hero-docs.webp";
import newsImg from "./assets/cat/hero-news.webp";
import faqImg from "./assets/cat/hero-faq.webp";
import alertImg from "./assets/cat/hero-alert.webp";

const TOOLS = [
  { key: "calc", label: "계산기", aria: "사장님 필수 계산기 열기", img: calcImg },
  { key: "schedule", label: "내 일정", aria: "사장님 일정 전체 보기", img: scheduleImg },
  { key: "rate", label: "금리·환율", aria: "금리·환율 정보 열기", img: rateImg },
  { key: "center", label: "지역센터", aria: "지역센터 찾기 열기", img: centerImg },
  { key: "docs", label: "서류 준비", aria: "서류 준비 체크리스트 열기", img: docsImg },
  { key: "news", label: "정책 뉴스", aria: "정책 뉴스 열기", img: newsImg },
  { key: "faq", label: "도움말", aria: "도움말 Q&A 열기", img: faqImg },
  { key: "alert", label: "알림 설정", aria: "알림 설정 열기", img: alertImg },
];

// 차양: 파랑·흰 줄 한 쌍(약 64px)이 화면 폭에 딱 떨어지게 폭을 조금씩 맞춰 반복해요(round) → 어떤 폰이든 양끝이 똑같아요
const svgUrl = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const AWNING = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="62" viewBox="0 0 64 62" preserveAspectRatio="none"><path d="M16 0h32v44a16 16 0 0 1-32 0z" fill="#fff"/><path d="M0 0h16v44a16 16 0 0 1-16 16zM48 0h16v60a16 16 0 0 1-16-16z" fill="#3F6FF0"/></svg>`
);
const ZIGZAG = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="10"><path d="M0 0h16v1l-8 9-8-9z" fill="#fff"/></svg>`);
const FULL = { marginInline: "calc(50% - 50vw)" }; // 태블릿에서도 화면 끝까지
const DASH = "1.5px dashed #D3D8E3";
const Dash = () => <div className="my-3" style={{ borderTop: DASH }} />;

let printed = false; // 출력되는 움직임은 앱을 켠 뒤 한 번만
function usePrint() {
  const [state, setState] = useState(printed ? "done" : "wait");
  useEffect(() => {
    if (printed) return;
    const go = () => {
      printed = true;
      setState("print");
    };
    if (window.__introDone !== false) return go();
    window.addEventListener("introDone", go, { once: true });
    const safe = setTimeout(go, 5000); // 신호를 못 받아도 영수증은 꼭 보이게
    return () => {
      window.removeEventListener("introDone", go);
      clearTimeout(safe);
    };
  }, []);
  return state;
}

function Line({ item, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-start gap-2.5 py-1.5 text-left active:opacity-60">
      <span className="flex-1 min-w-0">
        <span className="block text-[14.5px] font-bold leading-snug break-keep" style={{ color: TEXT }}>{item.name}</span>
        {item.note && <span className="block text-[12px] truncate" style={{ color: MUTED }}>{item.note}</span>}
      </span>
      <span className="text-right shrink-0" style={{ maxWidth: "46%" }}>
        {item.value && <span className="block text-[15.5px] font-black leading-snug break-keep" style={{ color: TEXT, letterSpacing: "-0.02em" }}>{item.value}</span>}
        <span className="block text-[12px] font-bold tabular-nums" style={{ color: item.urgent ? RED : MUTED }}>{item.when}</span>
      </span>
    </button>
  );
}

function Section({ title, color, items, open, onToggle, preview, onOpen }) {
  const shown = open ? items : items.slice(0, preview);
  const rest = items.length - preview;
  return (
    <>
      <button onClick={onToggle} disabled={rest <= 0} aria-expanded={open} className="w-full flex items-center text-[13px] font-extrabold py-0.5" style={{ color }}>
        <span className="flex-1 text-left">{title}</span>
        <span className="tabular-nums">{items.length}건</span>
        {rest > 0 && <ChevronDown size={15} strokeWidth={2.6} className="ml-0.5" style={{ transform: open ? "rotate(180deg)" : "none" }} />}
      </button>
      {shown.map((x) => <Line key={x.id} item={x} onClick={() => onOpen(x.id)} />)}
      {preview > 0 && rest > 0 && (
        <button onClick={onToggle} className="w-full py-1 text-[12.5px] font-bold" style={{ color: MUTED }}>{open ? "접기" : `외 ${rest}건 더 보기`}</button>
      )}
    </>
  );
}

const Title = ({ children, more, onMore, aria }) => (
  <div className="flex items-center justify-between mt-6 mb-2.5">
    <p className="text-[17px] font-extrabold" style={{ color: TEXT, letterSpacing: "-0.02em" }}>{children}</p>
    {more && <button onClick={onMore} aria-label={aria} className="text-[12.5px] font-semibold flex items-center py-1" style={{ color: MUTED }}>{more} <ChevronRight size={14} /></button>}
  </div>
);

export default function HomeReceipt({ callName, greeting, condition, diagnosed, grants, loans, favCount, fresh, recent, onGo, onProgram, onNotice, schedule, news }) {
  const print = usePrint();
  // 아래쪽 광고 자리도 홈 바탕색과 이어지게 (홈을 나가면 원래 흰색)
  useEffect(() => {
    document.body.style.background = "#F5F6FA";
    return () => {
      document.body.style.background = "";
    };
  }, []);
  const [openGrants, setOpenGrants] = useState(false);
  const [openLoans, setOpenLoans] = useState(false);
  const now = new Date();
  const two = (n) => String(n).padStart(2, "0");
  const date = `${now.getFullYear()}.${two(now.getMonth() + 1)}.${two(now.getDate())} (${"일월화수목금토"[now.getDay()]})`;
  const icon = "relative w-10 h-10 rounded-full flex items-center justify-center active:bg-[#F3F5FA]";
  return (
    <>
      <div className="flex items-center -mt-2 mb-2.5">
        <img src={logoImg} alt="" className="w-[34px] h-[34px] object-contain mr-1.5" />
        <p className="flex-1 text-[19px] font-black" style={{ color: TEXT, letterSpacing: "-0.04em" }}>받아<span style={{ color: "#F07A12" }}>가게</span></p>
        <button onClick={() => onGo("search")} aria-label="지원금 검색" className={icon}><Search size={22} color={TEXT} /></button>
        <button onClick={() => onGo("favorites")} aria-label="즐겨찾기" className={icon}>
          <Heart size={22} color={TEXT} />
          {favCount > 0 && <span className="absolute top-0.5 right-0 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center tabular-nums" style={{ background: RED, boxShadow: "0 0 0 2px white" }}>{favCount > 99 ? "99+" : favCount}</span>}
        </button>
        <button onClick={() => onGo("my")} aria-label="MY" className={`${icon} -mr-2`}><User size={22} color={TEXT} /></button>
      </div>

      <div className="-mb-10" style={{ ...FULL, background: "linear-gradient(180deg, #CFE0FF 0px, #E6EFFF 260px, #F5F6FA 620px)" }}>
        <div style={{ height: 62, background: `${AWNING} left top / 64px 62px round no-repeat` }}>
          <div className="h-5" style={{ background: "linear-gradient(180deg, rgba(27,63,176,0.26), rgba(27,63,176,0))" }} />
        </div>
        <div className="w-full max-w-md md:max-w-xl mx-auto px-5 pb-10">
          {/* 영수증이 나오는 틈 */}
          <div className="mt-3 h-[13px] rounded-full" style={{ background: "linear-gradient(180deg, #2B3A63, #475A8C)", boxShadow: "inset 0 2px 4px rgba(0,0,0,0.4)" }} />
          <div className="relative -mt-[7px] mx-1 px-2 pb-4 overflow-hidden">
            <style>{`@keyframes receiptOut { 0% { transform: translateY(-101%); } 30%, 38% { transform: translateY(-66%); } 65%, 73% { transform: translateY(-28%); } 100% { transform: translateY(0); } }
              @media (prefers-reduced-motion: reduce) { .receipt { animation: none !important; transform: none !important; } }`}</style>
            <div className="receipt" style={print === "wait" ? { transform: "translateY(-101%)" } : print === "print" ? { animation: "receiptOut 1.3s ease-out" } : undefined}>
              <div className="px-[18px] pt-5 pb-3" style={{ background: "linear-gradient(180deg, #DFE3EC 0px, #FFFFFF 14px)", boxShadow: "0 4px 12px rgba(40,70,150,0.10)" }}>
                <p className="text-[12.5px] font-semibold text-center tabular-nums" style={{ color: MUTED }}>{date}</p>
                <h1 className="text-[21px] font-black text-center break-keep" style={{ color: TEXT, letterSpacing: "-0.04em", lineHeight: 1.45 }}>{callName} 혜택 영수증</h1>
                <div className="flex justify-center mt-1.5">
                  <button onClick={() => onGo("condition")} aria-label={`내 조건 바꾸기 (${condition})`} className="inline-flex items-center gap-0.5 rounded-full pl-3 pr-2 py-1.5 text-[12.5px] font-bold" style={{ background: BLUE_SOFT, color: BLUE }}>
                    {condition} <ChevronDown size={14} strokeWidth={2.6} />
                  </button>
                </div>
                <Dash />
                <Section title="안 갚아도 되는 돈" color={GREEN} items={grants} preview={3} open={openGrants} onToggle={() => setOpenGrants(!openGrants)} onOpen={onProgram} />
                <Dash />
                <Section title="빌리는 돈 (정책자금 대출)" color={BLUE} items={loans} preview={0} open={openLoans} onToggle={() => setOpenLoans(!openLoans)} onOpen={onProgram} />
                <Dash />
                <div className="flex items-center">
                  <span className="flex-1 text-[15px] font-extrabold" style={{ color: TEXT }}>{diagnosed ? "내 조건에 맞는 지원" : "신청 가능 합계"}</span>
                  <b className="text-[26px] font-black tabular-nums" style={{ color: TEXT, letterSpacing: "-0.03em", lineHeight: 1.25 }}>{grants.length + loans.length}건</b>
                </div>
                <button onClick={() => onGo("diagnosis")} aria-label={diagnosed ? "내 맞춤 지원금 결과 보기" : "1분 맞춤 진단 받기"} className="w-full mt-3 py-3.5 rounded-2xl text-[15px] font-extrabold" style={BTN_PRIMARY}>
                  {diagnosed ? "맞춤 결과 자세히 보기" : "1분 진단으로 내 것만 보기"}
                </button>
                <button onClick={() => onGo("list")} aria-label="지원금 찾기 열기" className="w-full mt-1 py-2 text-[13px] font-bold flex items-center justify-center" style={{ color: MUTED }}>
                  전체 지원금 찾기 <ChevronRight size={14} />
                </button>
                <p className="text-[12px] font-semibold text-center break-keep pt-2.5 mt-0.5" style={{ color: MUTED, borderTop: DASH }}>{greeting}</p>
              </div>
              <div style={{ height: 10, marginTop: -1, background: `${ZIGZAG} center top / 16px 10px repeat-x` }} />
            </div>
          </div>

          <Title more="전체" onMore={() => onGo("notices")} aria="새 공고 전체 보기">{fresh > 0 ? <>새 공고 <span style={{ color: BLUE }}>{fresh}</span></> : "최근 공고"}</Title>
          <div className="rounded-[20px] px-4 bg-white">
            {recent.map((n, i) => (
              <button key={n.id} onClick={() => onNotice(n.id)} className="w-full text-left py-3 active:opacity-60" style={{ borderTop: i ? "1px solid #EFF1F5" : "none" }}>
                <span className="block text-[14.5px] font-bold leading-snug line-clamp-2 break-keep" style={{ color: TEXT, overflowWrap: "anywhere" }}>{n.title}</span>
                <span className="flex items-center text-[12px] mt-0.5" style={{ color: MUTED }}>
                  <span className="truncate min-w-0">{shortDate(n.posted)} · {n.regions.join("·")} · {n.agency || n.office}</span>
                  <b className="shrink-0 pl-2 ml-auto" style={{ color: n.end && daysTo(n.end) <= 7 ? RED : GREEN }}>{deadlineText(n)}</b>
                </span>
              </button>
            ))}
            {!recent.length && <p className="text-[13px] text-center py-5" style={{ color: MUTED }}>공고를 불러오고 있어요</p>}
          </div>

          <Title>가게 살림 도구</Title>
          <div className="grid grid-cols-4 gap-y-3.5 rounded-[20px] bg-white px-1.5 pt-4 pb-3.5">
            {TOOLS.map((t) => (
              <button key={t.key} onClick={() => onGo(t.key)} aria-label={t.aria} className="min-w-0 flex flex-col items-center gap-1 active:scale-95 transition-transform">
                <img src={t.img} alt="" draggable={false} className="w-11 h-11 object-contain" />
                <span className="text-[12px] font-semibold whitespace-nowrap" style={{ color: "#4A5163" }}>{t.label}</span>
              </button>
            ))}
          </div>

          <Title more="전체" onMore={() => onGo("schedule")} aria="일정 전체 보기">다가오는 일정</Title>
          <div className="rounded-[20px] bg-white px-4 py-0.5">{schedule}</div>

          <Title more="전체" onMore={() => onGo("news")} aria="정책 뉴스 전체 보기">오늘의 정책 소식</Title>
          <div className="rounded-[20px] bg-white overflow-hidden">{news}</div>

          <p className="text-[11.5px] leading-relaxed mt-5 px-0.5" style={{ color: MUTED }}>
            이 앱은 정부·지자체·공공기관의 공식 앱이 아니며, 어떤 기관도 대표하거나 대행하지 않아요. 소상공인시장진흥공단·
            <a href="https://www.bizinfo.go.kr" target="_blank" rel="noopener noreferrer" className="underline">기업마당</a>·각 지자체 등이 공개한 정보를 모아 안내하는 민간 정보 서비스예요.
          </p>
        </div>
      </div>
    </>
  );
}

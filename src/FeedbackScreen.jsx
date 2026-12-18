// 문의·제안 화면 (MY → 문의·제안): 위 = 쓰기, 아래 = 내 문의와 답변. 보내기·받기는 feedback.js
import { useEffect, useState } from "react";
import { BLUE, BLUE_SOFT, TEXT, MUTED, BORDER, GREEN, GREEN_SOFT, RED, GOLD, GOLD_SOFT, CARD, CHIP_ON, CHIP_OFF, INPUT_BG, BTN_PRIMARY } from "./tokens.js";
import { DAY_LIMIT, MAX_LEN, markSeen, myList, refreshReplies, send, sentToday } from "./feedback.js";
import emptyImg from "./assets/mascot/empty.webp";

const MAIL_URL = "mailto:heatpipe777@gmail.com?subject=" + encodeURIComponent("[받아가게] 문의");
const CATS = [
  { key: "idea", label: "개선 제안", hint: "있으면 좋겠다 싶은 기능이나 정보를 자유롭게 적어 주세요" },
  { key: "bug", label: "오류·틀린 정보", hint: "어느 화면에서 무엇이 잘못됐는지 적어 주세요. 틀린 정보라면 지원금 이름도 함께 알려 주세요" },
  { key: "etc", label: "기타 문의", hint: "궁금한 점을 자유롭게 적어 주세요" },
];
const STATUS = {
  new: { label: "접수됨", color: "#5E6577", bg: "#F3F5FA" },
  checking: { label: "확인 중", color: BLUE, bg: BLUE_SOFT },
  planned: { label: "반영 예정", color: GOLD, bg: GOLD_SOFT },
  done: { label: "반영 완료", color: GREEN, bg: GREEN_SOFT },
  closed: { label: "답변 완료", color: GREEN, bg: GREEN_SOFT },
};
const day = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
};

export default function FeedbackScreen() {
  const [cat, setCat] = useState("idea");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null); // { ok, msg } 보내기 버튼 아래 결과 글
  const [list, setList] = useState(myList);
  const len = text.trim().length;

  useEffect(() => {
    let on = true;
    refreshReplies(true).then(() => {
      if (!on) return;
      setList(myList());
      markSeen();
    });
    return () => {
      on = false;
    };
  }, []);
  // 뒤로 키로 키보드만 닫으면 입력칸 선택이 남아 배너가 안 돌아와요 → 화면 높이가 다시 커지면 선택을 풀어요
  useEffect(() => {
    let h = window.innerHeight;
    const onResize = () => {
      const n = window.innerHeight;
      if (n > h + 120 && document.activeElement?.tagName === "TEXTAREA") document.activeElement.blur();
      h = n;
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const submit = async () => {
    if (busy) return;
    if (len < 5) return setNote({ msg: "조금만 더 자세히 적어 주세요 (5자 이상)" });
    if (sentToday() >= DAY_LIMIT) return setNote({ msg: `하루에 ${DAY_LIMIT}번까지 보낼 수 있어요. 내일 다시 보내 주세요` });
    setBusy(true);
    setNote(null);
    try {
      await send(cat, text);
      setText("");
      setList(myList());
      setNote({ ok: true, msg: "잘 받았어요. 답변은 아래 「내 문의」에서 볼 수 있어요" });
    } catch (e) {
      setNote({ msg: "보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요" });
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="rounded-[22px] p-4" style={CARD}>
        <div className="flex flex-wrap gap-1.5">
          {CATS.map((c) => (
            <button key={c.key} aria-pressed={cat === c.key} onClick={() => setCat(c.key)} className="px-3.5 py-2 rounded-full text-[13px] font-semibold" style={cat === c.key ? CHIP_ON : CHIP_OFF}>
              {c.label}
            </button>
          ))}
        </div>
        <textarea
          aria-label="문의 내용"
          value={text}
          maxLength={MAX_LEN}
          rows={6}
          onChange={(e) => {
            setText(e.target.value);
            if (note) setNote(null);
          }}
          placeholder={CATS.find((c) => c.key === cat).hint}
          className="mt-3 block w-full resize-none rounded-2xl p-3.5 text-[15px] leading-relaxed outline-none break-keep"
          style={{ background: INPUT_BG, color: TEXT }}
        />
        <div className="mt-1.5 flex items-start justify-between gap-2 text-[11.5px]" style={{ color: MUTED }}>
          <span className="flex-1 min-w-0 break-keep">이름·전화번호·사업자번호는 적지 말아 주세요</span>
          <span className="shrink-0 tabular-nums">{text.length}/{MAX_LEN}</span>
        </div>
        <button onClick={submit} disabled={busy || !len} className="w-full py-3.5 mt-3 rounded-2xl text-[15px] font-bold disabled:opacity-50" style={BTN_PRIMARY}>
          {busy ? "보내는 중…" : "보내기"}
        </button>
        {note && <p role="status" className="mt-2.5 text-[13px] font-semibold text-center break-keep" style={{ color: note.ok ? GREEN : RED }}>{note.msg}</p>}
        <p className="mt-2 text-[11.5px] text-center break-keep" style={{ color: MUTED }}>앱 버전·안드로이드 버전·휴대폰 모델이 함께 보내져요</p>
      </div>

      <p className="text-[13px] font-bold mb-2.5 px-1 mt-5" style={{ color: TEXT }}>내 문의</p>
      <div className="rounded-[22px] overflow-hidden" style={CARD}>
        {list.length === 0 && (
          <div className="px-4 py-6 text-center">
            <img src={emptyImg} alt="" className="w-16 h-16 mx-auto object-contain" />
            <p className="mt-2 text-[13px] break-keep" style={{ color: MUTED }}>아직 보낸 문의가 없어요</p>
          </div>
        )}
        {list.map((x, i) => {
          const st = STATUS[x.status] || STATUS.new;
          return (
            <div key={x.id} className="px-4 py-3.5" style={i ? { borderTop: `1px solid ${BORDER}` } : {}}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-bold" style={{ color: TEXT }}>{CATS.find((c) => c.key === x.cat)?.label || "문의"}</span>
                <span className="text-[11.5px]" style={{ color: MUTED }}>{day(x.at)}</span>
                <span className="ml-auto shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold" style={{ color: st.color, background: st.bg }}>{st.label}</span>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed" style={{ color: "#5E6577" }}>{x.text}</p>
              {x.reply && (
                <div className="mt-2.5 rounded-2xl px-3.5 py-3" style={{ background: BLUE_SOFT }}>
                  <p className="text-[12px] font-bold" style={{ color: BLUE }}>받아가게 답변</p>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed" style={{ color: TEXT }}>{x.reply}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <a href={MAIL_URL} className="block w-fit mx-auto mt-4 px-3 py-2 text-[12.5px] font-semibold underline" style={{ color: MUTED }}>이메일로 문의하기</a>
    </div>
  );
}

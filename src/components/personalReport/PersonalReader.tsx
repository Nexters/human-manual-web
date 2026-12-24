import { send } from "@/lib/google-analytics";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { PersonalReportOutput } from "@/api/payment";
import tokki from "@/assets/img/relationshipReport/tokki-standing.png";
import { splitEmphasis } from "@/components/relationshipReport/parseReport";
import ChevronLeftIcon from "@/components/shared/icons/ChevronLeftIcon";
import Envelope from "./Envelope";

const questions = [
  ["나만 모르는", "내 매력", "은 뭘까?"],
  ["나는 어떤 순간에", "사랑받는다", "고 느낄까?"],
  ["말하지 않아도", "알아줬으면 하는 마음", "은?"],
  ["별일 없는 날에도", "유독 지치는 이유", "는 뭘까?"],
  ["남들이 보는 나와", "진짜 나", "는 얼마나 다를까?"],
];

export function PersonalLoading() {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % questions.length), 3600);
    return () => window.clearInterval(timer);
  }, [reduce]);
  const [intro, accent, end] = questions[index];
  return (
    <div className="pt-[5vh]">
      <div
        aria-hidden="true"
        className="relative mx-auto h-64 w-60 rounded-full bg-[radial-gradient(circle,#ffdeef,transparent_70%)]"
      >
        <motion.img
          src={tokki}
          alt=""
          className="absolute left-1/2 w-44 -translate-x-1/2 drop-shadow-md"
          animate={reduce ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 drop-shadow-lg [&>svg]:w-32"
          animate={reduce ? undefined : { rotate: [3, 12, 3] }}
          transition={{ duration: 3, repeat: Infinity }}
        >
          <Envelope />
        </motion.div>
      </div>
      <div aria-hidden="true" className="mt-5 grid min-h-24 place-items-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="text-[clamp(21px,6vw,26px)] leading-snug font-extrabold tracking-tight break-keep"
          >
            {intro}
            <br />
            <span className="text-[#d52979]">{accent}</span>
            {end}
          </motion.p>
        </AnimatePresence>
      </div>
      <div aria-hidden="true" className="my-5 flex justify-center gap-2">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-2 rounded-full bg-[#ff58a7]"
            animate={reduce ? undefined : { opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.18 }}
          />
        ))}
      </div>
      <div role="status">
        <h1 className="font-bold">비밀 사용 설명서를 준비하고 있어요</h1>
        <p className="mt-2 text-sm leading-6 text-gray-06">
          처음 만들 때는 약 1분이 걸려요.
          <br />
          완성된 설명서는 프리미엄 결과에서 다시 볼 수 있어요.
        </p>
      </div>
    </div>
  );
}

// 긴 문단만 문장 경계에서 나눈다. 인용문이나 강조 구간 중간은 자르지 않는다.
function paragraphs(body: string) {
  return body
    .trim()
    .split(/\n\s*\n/)
    .flatMap((block) => {
      if (block.length < 130) return [block];
      const lines: string[] = [];
      let start = 0;
      for (const match of block.matchAll(/[.!?] +/g)) {
        const stop = match.index + 1;
        if (stop - start < 70 || block.length - stop < 35) continue;
        const prefix = block.slice(0, stop);
        if (
          prefix.split("**").length % 2 === 0 ||
          prefix.lastIndexOf("“") > prefix.lastIndexOf("”")
        )
          continue;
        lines.push(block.slice(start, stop));
        start = stop + match[0].length - 1;
      }
      lines.push(block.slice(start));
      return lines;
    });
}

function Body({ body }: { body: string }) {
  const blocks = paragraphs(body);
  const hasHighlight = splitEmphasis(body).some((part) => part.strong);
  return (
    <div className="space-y-4 border-t border-gray-02 pt-4 pb-5 text-[16px] leading-[1.78] font-medium tracking-[-0.025em] whitespace-pre-line break-keep text-gray-07 [overflow-wrap:anywhere]">
      {blocks.map((block, i) => {
        const parts = splitEmphasis(block);
        // 강조 표기가 없는 기존 글은 마지막 문장의 결론을 짚어 준다.
        if (!hasHighlight && i === blocks.length - 1) {
          const end = block.match(/(?:^|(?<=[.!?]\s))[^.!?\n]{8,85}[.!?]$/);
          if (end)
            return (
              <p key={i}>
                {block.slice(0, end.index)}
                <Highlight text={end[0]} />
              </p>
            );
        }
        return (
          <p key={i}>
            {parts.map((part, k) =>
              part.strong ? <Highlight key={k} text={part.text} /> : part.text,
            )}
          </p>
        );
      })}
    </div>
  );
}

function Highlight({ text }: { text: string }) {
  return (
    <strong className="bg-[linear-gradient(transparent_65%,#ffd8eb_65%)] font-bold text-gray-09">
      {text}
    </strong>
  );
}

export function PersonalReader({
  report,
  sample = false,
}: {
  sample?: boolean;
  report: Pick<PersonalReportOutput, "nickname" | "content">;
}) {
  const sections = report.content.split(/^##\s*(?=(?:💌\s*)?\d+\.)/m).slice(1);
  const [open, setOpen] = useState([0, 1]);
  const all = open.length === sections.length;
  return (
    <>
      <header className="flex items-center justify-between gap-2 rounded-3xl bg-linear-to-br from-[#ffe8f2] to-[#eee8ff] px-5 py-6 text-left [&>svg]:w-20">
        <h1 className="text-[22px] leading-snug font-extrabold tracking-tight break-keep [overflow-wrap:anywhere]">
          <span className="block text-[17px] font-bold text-[#ad2466]">{report.nickname}님의</span>
          비밀 사용 설명서
        </h1>
        <Envelope />
      </header>
      <div className="mt-4 mb-2 flex items-center justify-between px-1 text-sm font-semibold text-gray-06">
        <p>나만 보는 심층 분석 · {sections.length}가지 주제</p>
        <button
          className="py-3 text-[#ad2466]"
          onClick={() => setOpen(all ? [] : sections.map((_, i) => i))}
        >
          {all ? "전체 접기" : "전체 펼치기"}
        </button>
      </div>
      <div className="space-y-3 text-left">
        {sections.map((section, i) => {
          const [heading, ...body] = section.trim().split("\n");
          const title = heading.replace(/^(?:💌\s*)?\d+\.\s*/, "").replaceAll("**", "");
          const expanded = open.includes(i);
          return (
            <article
              key={i}
              className={
                "rounded-[20px] border px-4 shadow-[0_4px_16px_#38214408] " +
                (i === 10 ? "border-pink-100 bg-[#fff1f7]" : "border-gray-01 bg-white")
              }
            >
              <h2>
                <button
                  aria-expanded={expanded}
                  aria-controls={"chapter-" + i}
                  onClick={() => {
                    if (!expanded)
                      send("personal_chapter_open", {
                        chapter_number: i + 1,
                        reader_type: sample ? "sample" : "paid",
                      });
                    setOpen((prev) =>
                      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
                    );
                  }}
                  className="flex w-full items-center gap-2.5 py-5 text-left text-[17px] leading-snug font-bold tracking-tight break-keep"
                >
                  <span className="text-[15px] font-extrabold text-[#b62368] tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1">
                    {title}
                    {i === 10 && " 💌"}
                  </span>
                  <ChevronLeftIcon
                    aria-hidden="true"
                    className={
                      "w-3 shrink-0 text-gray-05 motion-safe:transition-transform " +
                      (expanded ? "rotate-0" : "rotate-180")
                    }
                  />
                </button>
              </h2>
              <div id={"chapter-" + i} hidden={!expanded}>
                <Body body={body.join("\n")} />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

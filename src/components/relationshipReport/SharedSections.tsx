import type { ReactNode } from "react";
import type { SharedSection } from "@/api/reportShare";
import tokki from "@/assets/img/relationshipReport/tokki.png";
import { splitEmphasis } from "./parseReport";

export default function SharedSections({
  sections,
  control,
}: {
  sections: SharedSection[];
  control?: (s: SharedSection) => ReactNode;
}) {
  return (
    <div className="divide-gray-02 divide-y text-gray-09 tracking-[-0.5px] [overflow-wrap:anywhere]">
      <div className="flex items-center justify-between py-6">
        <div>
          <p className="text-[14px] text-gray-06 font-semibold">
            함께 읽고 싶은 {sections.length}가지 이야기
          </p>
          <h2 className="mt-1 font-bold text-[24px] tracking-[-0.04em]">
            우리의{" "}
            <span className="bg-[linear-gradient(transparent_64%,#ffd1ec_64%,#ffd1ec_92%,transparent_92%)]">
              관계 설명서
            </span>
          </h2>
        </div>
        <img src={tokki} alt="" className="w-[24%] max-h-20 object-contain" />
      </div>
      {sections.map(({ number, title, body }) => (
        <article key={number} className="relative py-7">
          {control?.({ number, title, body })}
          <div className="text-sub-4 font-bold text-sm mb-2">
            {number >= 2 && number <= 6 ? `장면 ${number - 1}` : String(number).padStart(2, "0")}
          </div>
          <h2 className="font-bold text-xl mb-4 break-keep">{title}</h2>
          <p className="break-keep whitespace-pre-line leading-[1.85] text-[16px] text-gray-07">
            {splitEmphasis(body).map(({ strong, text }, i) =>
              strong ? (
                <strong
                  className="text-gray-09 bg-[linear-gradient(transparent_62%,#ffe1f4_62%)]"
                  key={i}
                >
                  {text}
                </strong>
              ) : (
                text
              ),
            )}
          </p>
        </article>
      ))}
    </div>
  );
}

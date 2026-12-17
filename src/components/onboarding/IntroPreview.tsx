import { motion, useReducedMotion } from "framer-motion";
import bear from "@/assets/img/onboarding/teddy_bear.png";
import box from "@/assets/img/onboarding/fragile_box.png";
import wand from "@/assets/img/onboarding/magic_wand.png";
import manual from "@/assets/img/onboarding/manual.svg";

const items = [
  { label: "나의 장난감", image: bear },
  { label: "나의 포장도구", image: box, tool: wand },
  { label: "나 사용설명서", image: manual },
];

export default function IntroPreview() {
  const reduced = useReducedMotion();
  return (
    <section className="relative pt-[clamp(18px,4dvh,46px)] text-center text-[#183959]">
      <h1 className="text-[clamp(17px,4.8vw,20px)] font-bold tracking-tight">
        3분 뒤, 나만의 장난감이 도착해요
      </h1>
      <ul className="mx-auto mt-[clamp(12px,2.2dvh,24px)] grid w-[86%] max-w-[336px] grid-cols-3">
        {items.map(({ label, image, tool }, index) => (
          <li key={label} className="flex flex-col items-center gap-1.5 text-[13px] font-semibold">
            <motion.div
              className="relative grid size-[clamp(62px,10dvh,90px)] place-items-center rounded-full border border-white/60 bg-white/25 shadow-[inset_0_-5px_10px_#ffffff66,0_6px_15px_#3578ad1a] before:absolute before:top-[13%] before:left-[18%] before:h-[7%] before:w-[15%] before:-rotate-35 before:rounded-full before:bg-white/80"
              animate={reduced ? undefined : { y: [0, -4, 0] }}
              transition={{
                duration: 3.6,
                delay: index * 0.55,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <img
                className={`size-[82%] object-contain drop-shadow-[0_3px_3px_#1d43682b] ${tool ? "-translate-x-[12%]" : ""}`}
                src={image}
                alt=""
              />
              {tool && (
                <img
                  src={tool}
                  alt=""
                  className="absolute top-[15%] left-[33%] size-[75%] object-contain drop-shadow-[0_2px_2px_#1d43684d]"
                />
              )}
            </motion.div>
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

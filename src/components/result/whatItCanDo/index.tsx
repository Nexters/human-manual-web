import checkIcon from "@/assets/img/result/check.png";
import Typography from "@/components/shared/Typography";
import SectionTitle from "@/components/result/SectionTitle";

interface WhatItCanDoProps {
  can_do: string[];
  /** 결과지 주인 닉네임. 남이 이 사람을 대하는 방법이라 "나" 대신 이름으로 부른다. */
  nickname?: string | null;
}

// ------- WhatItCanDo UI ------
export default function WhatItCanDo({ can_do, nickname }: WhatItCanDoProps) {
  const target = nickname ? `${nickname}님을` : "나를";
  return (
    <div className="flex flex-col gap-6 px-5 py-8">
      {/* ----- 상단 타이틀 섹션 ----- */}
      <SectionTitle
        title="이렇게 다뤄주세요"
        subtitle={`${target} 기분 좋게 만드는 행동들이에요`}
      />

      {/* ----- 케어 방법 리스트 ----- */}
      <div className="flex flex-col gap-3">
        {can_do.map((item) => (
          <div
            key={item}
            className="flex min-h-[46px] items-center gap-4 rounded-[10px] bg-gray-01 px-4 py-2.5"
          >
            <img src={checkIcon} alt="" className="size-9 shrink-0" />
            <Typography variant="me2" className="text-gray-07 break-keep">
              {item}
            </Typography>
          </div>
        ))}
      </div>
    </div>
  );
}

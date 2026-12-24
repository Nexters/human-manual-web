import errorIcon from "@/assets/img/result/error.png";
import Typography from "@/components/shared/Typography";
import SectionTitle from "@/components/result/SectionTitle";

interface WarningProps {
  warnings: string[];
  angerContinuation?: React.ReactNode;
  /** 결과지 주인 닉네임. 남이 이 사람을 대하는 방법이라 "나" 대신 이름으로 부른다. */
  nickname?: string | null;
}

// ------- Warning UI ------
export default function Warning({ warnings, nickname, angerContinuation }: WarningProps) {
  const target = nickname ? `${nickname}님을` : "나를";
  return (
    <div className="flex flex-col gap-6 px-5 py-8">
      {/* ----- 상단 타이틀 섹션 ----- */}
      <SectionTitle
        title="이렇게 하면 고장나요"
        subtitle={`${target} 지치게 만드는 행동들이에요`}
      />

      {/* ----- 주의사항 리스트 ----- */}
      <div className="flex flex-col gap-3">
        {warnings.map((warning, index) => (
          <div key={warning} className="rounded-[10px] bg-gray-01 px-4 py-2.5">
            <div className="flex min-h-[26px] items-center gap-4">
              <img src={errorIcon} alt="" className="size-9 shrink-0" />
              <Typography variant="me2" className="text-gray-07 break-keep">
                {warning}
              </Typography>
            </div>
            {/* 세 번째 주의사항은 화가 나는 상황이다. */}
            {index === 2 && angerContinuation}
          </div>
        ))}
      </div>
    </div>
  );
}

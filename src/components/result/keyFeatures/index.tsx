import Typography from "@/components/shared/Typography";
import SectionTitle from "@/components/result/SectionTitle";
import { TAG_COLORS } from "@/constants/tagColors";
import type { FeatureOutput } from "@/types/assessment";

interface KeyFeaturesProps {
  features: FeatureOutput[];
  storyTitle: string;
  storyDescription: string;
  emotionContinuation?: React.ReactNode;
}

const DEFAULT_TAG = "열정";

// ------- KeyFeatures UI ------
export default function KeyFeatures({
  features,
  storyTitle,
  storyDescription,
  emotionContinuation,
}: KeyFeaturesProps) {
  return (
    <div className="flex flex-col gap-6 px-5 py-8">
      {/* ----- 상단 타이틀 섹션 ----- */}
      <SectionTitle title="핵심 특징" subtitle="나는 이렇게 작동해요" />

      {/* ----- 안내 텍스트 ----- */}
      <div className="flex flex-col justify-center gap-2 rounded-[10px] bg-gray-01 p-4 ">
        <Typography variant="sb3" className="text-gray-09 text-center break-keep">
          {storyTitle}
        </Typography>
        <Typography variant="me2" className="text-center text-gray-07 break-keep">
          {storyDescription}
        </Typography>
      </div>

      {/* ----- 특징 카드 리스트 ----- */}
      <div className="flex flex-col gap-2">
        {features.map((feature, index) => {
          const tagColor = TAG_COLORS[index % TAG_COLORS.length];
          return (
            <div
              key={feature.title}
              className="flex flex-col gap-2 rounded-[10px] bg-white px-3.5 py-3"
            >
              <span
                className="inline-flex w-fit items-center rounded-[5px] px-2 py-0.5"
                style={{ backgroundColor: tagColor.bg, color: tagColor.text }}
              >
                <Typography variant="me3" as="span">
                  {feature.tag || DEFAULT_TAG}
                </Typography>
              </span>
              <div className="flex flex-col gap-1">
                <Typography variant="sb4" className="text-gray-09 break-keep">
                  {feature.title}
                </Typography>
                <Typography variant="me3" className="text-gray-07 break-keep">
                  {feature.description}
                </Typography>
                {/* 세 번째 특징은 감정 처리 방식이다. */}
                {index === 2 && emotionContinuation}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

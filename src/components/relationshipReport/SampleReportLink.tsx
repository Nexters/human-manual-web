import { Link } from "react-router-dom";
import Typography from "@/components/shared/Typography";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { reportPaths } from "@/components/relationshipReport/reportFlow";

// 결제 버튼 아래 "설명서 예시 보기". 무엇을 받는지 결제 전에 실제 화면으로 보여준다.
export default function SampleReportLink() {
  return (
    <Link
      to={reportPaths.sample}
      onClick={() => trackEvent(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_SAMPLE_CLICK)}
      className="border-sub-4/40 text-sub-4 mt-2.5 flex h-[50px] w-full items-center justify-center gap-1.5 rounded-[14px] border bg-white transition-colors hover:bg-[#fff5fb] active:bg-[#ffe9f6]"
    >
      <span aria-hidden>📖</span>
      <Typography variant="sb4" as="span">
        설명서 예시 먼저 보기
      </Typography>
    </Link>
  );
}

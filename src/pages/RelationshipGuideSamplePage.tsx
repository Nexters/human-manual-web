import { useNavigate } from "react-router-dom";
import ReportView from "@/components/relationshipReport/ReportView";
import { parseReport } from "@/components/relationshipReport/parseReport";
import {
  SAMPLE_REPORT_MARKDOWN,
  SAMPLE_REPORT_PAIR,
} from "@/components/relationshipReport/sampleReport";
import TopBar from "@/components/shared/TopBar";
import Typography from "@/components/shared/Typography";

const sampleReport = parseReport(SAMPLE_REPORT_MARKDOWN);

// 결제 전에 보는 맞춤 관계 설명서 예시. 가상의 두 사람이라 내 정보는 쓰지 않고,
// 다 보면 왔던 결제 화면으로 돌아간다.
export default function RelationshipGuideSamplePage() {
  const navigate = useNavigate();
  const goBack = () => navigate(-1);

  return (
    <div className="min-h-dvh bg-[#f8f9fc]">
      <TopBar title="설명서 예시" onBack={goBack} />
      <div className="bg-sub-5 px-5 py-3 text-center">
        <Typography variant="me3" className="text-sub-4 font-semibold break-keep">
          가상의 두 사람(지현 · ENFP, 규민 · ISTP)으로 만든 예시예요
        </Typography>
      </div>
      <ReportView
        report={sampleReport}
        mine={SAMPLE_REPORT_PAIR.mine}
        friend={SAMPLE_REPORT_PAIR.friend}
        footer={
          <div className="px-5 pb-10">
            <button type="button" onClick={goBack} className="pakit-start-link w-full">
              우리 둘의 설명서 만들러 가기
            </button>
          </div>
        }
      />
    </div>
  );
}

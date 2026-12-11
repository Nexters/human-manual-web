import { useLocation, useNavigate } from "react-router-dom";
import ReportView from "@/components/relationshipReport/ReportView";
import { parseReport } from "@/components/relationshipReport/parseReport";
import {
  SAMPLE_REPORT_MARKDOWN,
  SAMPLE_REPORT_PAIR,
} from "@/components/relationshipReport/sampleReport";
import TopBar from "@/components/shared/TopBar";
import Typography from "@/components/shared/Typography";
import { useMyResultStore } from "@/stores/myResultStore";

const sampleReport = parseReport(SAMPLE_REPORT_MARKDOWN);

// 결제 전에 보는 맞춤 관계 설명서 예시. 가상의 두 사람이라 내 정보는 쓰지 않고,
// 다 보면 왔던 결제 화면으로 돌아간다. 주소로 바로 열어 돌아갈 화면이 없으면
// 내 결과가 있는 사람은 궁합을 시작할 내 결과 페이지로, 없는 사람은 테스트를 할 홈으로 보낸다.
export default function RelationshipGuideSamplePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const myResultCode = useMyResultStore((state) => state.resultCode);
  const goBack = () => {
    // react-router는 앱에서 처음 연 화면의 key를 "default"로 둔다.
    if (location.key !== "default") navigate(-1);
    else navigate(myResultCode ? `/result/${myResultCode}` : "/", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-[#f8f9fc]">
      <TopBar title="설명서 예시" onBack={goBack} />
      <div className="bg-sub-5 px-5 py-3 text-center">
        <Typography variant="me3" className="text-sub-4 font-semibold break-keep">
          지현님과 규민님은 예시를 위한 가상의 인물이에요
        </Typography>
      </div>
      <ReportView
        report={sampleReport}
        mine={SAMPLE_REPORT_PAIR.mine}
        friend={SAMPLE_REPORT_PAIR.friend}
        footer={
          // 예시가 길어 맨 아래 버튼까지 내려오지 않는 사람이 많다. 화면 아래에 붙여 두고
          // 끝까지 내려오면 제자리에 놓인다.
          <div className="sticky bottom-0 bg-gradient-to-b from-[#f8f9fc]/0 to-[#f8f9fc] to-40% px-5 pt-10 pb-[calc(env(safe-area-inset-bottom)+20px)]">
            <button type="button" onClick={goBack} className="pakit-start-link w-full">
              우리 둘의 설명서 만들러 가기
            </button>
          </div>
        }
      />
    </div>
  );
}

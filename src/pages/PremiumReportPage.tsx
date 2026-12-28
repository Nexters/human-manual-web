import { useEffect } from "react";
import { guideOutcome } from "@/lib/google-analytics/guide";
import KakaoLoginButton from "@/components/auth/KakaoLoginButton";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { isUnauthorized } from "@/api/auth";
import { getCompatibility } from "@/api/compatibility";
import { generatePaidRomanticReport, getMyPayments, isReportInProgress } from "@/api/payment";
import ReportLoading from "@/components/relationshipReport/ReportLoading";
import ReportShare from "@/components/relationshipReport/ReportShare";
import ReportView from "@/components/relationshipReport/ReportView";
import { parseReport } from "@/components/relationshipReport/parseReport";
import Button from "@/components/shared/Button";
import TopBar from "@/components/shared/TopBar";
import { accountQueryKey, useAuth } from "@/hooks/useAuth";
import { startKakaoLogin } from "@/lib/auth";

export default function PremiumReportPage() {
  const { orderId = "" } = useParams();
  const navigate = useNavigate();
  const auth = useAuth();
  const enabled = Boolean(auth.data) && Boolean(orderId);
  // 두 사람은 금방 오고 본문 생성은 오래 걸린다. 한 질의로 묶으면 그동안 로딩 화면의
  // 동그라미가 비어 있게 되므로 따로 받는다.
  const pair = useQuery({
    queryKey: [...accountQueryKey, auth.data?.user_id, "premium-pair", orderId],
    queryFn: async () => {
      // 서버가 보관한 구매 대상 코드로 복원하므로 브라우저의 결제 세션이 없어도 열린다.
      const payments = await getMyPayments();
      const order = payments.items.find((item) => item.order_id === orderId);
      if (!order?.partner_result_code) throw new Error("구매한 결과를 찾을 수 없어요.");
      const people = await getCompatibility(order.mine_result_code, order.partner_result_code);
      return { order, people };
    },
    enabled,
    // 없는 주문은 다시 물어도 없다. 기본 재시도(3번)는 오류 안내를 8초 넘게 늦추므로,
    // 한 질의였을 때처럼 바로 오류를 보여주고 "다시 시도" 버튼에 맡긴다.
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const result = useQuery({
    queryKey: [...accountQueryKey, auth.data?.user_id, "premium-report", orderId],
    queryFn: async () => parseReport((await generatePaidRomanticReport(orderId)).content),
    enabled,
    // 다른 탭이나 결제 직후 요청이 먼저 생성을 잡고 있으면 끝날 때까지 기다렸다 다시 묻는다.
    retry: (failureCount, error) => isReportInProgress(error) && failureCount < 30,
    retryDelay: 5_000,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const loginRequired =
    (!auth.isPending && !auth.isError && !auth.data) ||
    isUnauthorized(result.error) ||
    isUnauthorized(pair.error);

  useEffect(() => {
    if (!enabled || loginRequired) return;
    if (result.isError || pair.isError) guideOutcome(orderId, "report_error");
    else if (result.data && pair.data) guideOutcome(orderId, "report_view");
  }, [enabled, loginRequired, orderId, result.isError, pair.isError, result.data, pair.data]);

  return (
    <div className="min-h-dvh bg-[#f8f9fc]">
      <TopBar title="프리미엄 결과" onBack={() => navigate("/my/premium")} />
      {loginRequired ? (
        <div className="pakit-account">
          <div className="pakit-account-gate">
            <p>로그인하면 구매한 프리미엄 결과를 확인할 수 있어요.</p>
            <KakaoLoginButton onClick={startKakaoLogin} />
          </div>
        </div>
      ) : auth.isError || result.isError || pair.isError ? (
        <div className="pakit-account">
          <div className="pakit-account-gate" role="alert">
            <p>구매한 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>
            <p className="text-xs text-gray-06 break-all">주문번호 {orderId}</p>
            <Button
              onClick={() =>
                void (auth.isError
                  ? auth.refetch()
                  : pair.isError
                    ? pair.refetch()
                    : result.refetch())
              }
            >
              다시 시도
            </Button>
            <Link to="/support">결제 관련 문의하기</Link>
          </div>
        </div>
      ) : auth.isPending || result.isPending || pair.isPending ? (
        <div role="status" aria-label="프리미엄 결과를 불러오는 중이에요">
          <ReportLoading
            mine={pair.data?.people.mine}
            friend={pair.data?.people.friend}
            relationshipKind={pair.data?.order.relationship_kind}
          />
        </div>
      ) : (
        <ReportView
          report={result.data}
          mine={pair.data.people.mine}
          friend={pair.data.people.friend}
          footer={
            <div className="px-5 pb-24">
              <ReportShare />
              <Link to="/my/premium" className="pakit-start-link">
                프리미엄 결과 목록으로
              </Link>
            </div>
          }
        />
      )}
    </div>
  );
}

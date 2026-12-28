import { getPaymentFlowContext } from "@/lib/paymentFlow";
import { guideOutcome, guideProduct } from "@/lib/google-analytics/guide";
import { personalParams, personalOutcome, personalProduct } from "@/lib/google-analytics/personal";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import TopBar from "@/components/shared/TopBar";
import Typography from "@/components/shared/Typography";
import ReportLoading from "@/components/relationshipReport/ReportLoading";
import { generatePaidRomanticReport, getPaymentOrder, isReportInProgress } from "@/api/payment";
import { getCompatibility } from "@/api/compatibility";
import type { CompatibilityOutput } from "@/types/compatibility";
import type { MyPaymentOrder } from "@/types/payment";
import { trackPurchase } from "@/lib/google-analytics";
import { firstInSession } from "@/lib/google-analytics/firstInSession";
import { trackMetaEvent } from "@/lib/meta-pixel";

type ViewState = "loading" | "canceled" | "failed";

export default function KakaoPayCompletePage() {
  const navigate = useNavigate();
  // 카카오페이에서 돌아오면 앱이 새로 열려 key 가 "default" 다. 이미 산 설명서를
  // "바로 보기"로 다시 열 때도 이 화면을 거치므로, 그 경우는 새 구매로 세지 않는다.
  const isPaymentReturn = useLocation().key === "default";
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("order_id") ?? "";
  const redirectStatus = searchParams.get("status");
  const started = useRef(false);
  // 설명서 생성은 오래 걸린다. 그동안 빈 동그라미와 "연인"이라는 제목을 띄우지 않도록
  // 주문과 두 사람을 먼저 받아 로딩 화면에 넘긴다.
  const [order, setOrder] = useState<MyPaymentOrder | null>(null);
  const [pair, setPair] = useState<CompatibilityOutput | null>(null);
  const [state, setState] = useState<ViewState>(
    redirectStatus === "canceled"
      ? "canceled"
      : redirectStatus === "failed" || !orderId
        ? "failed"
        : "loading",
  );
  const [failureMessage, setFailureMessage] = useState(
    orderId
      ? "결제 승인 상태를 확인하지 못했어요. 잠시 후 다시 시도해주세요."
      : "주문 정보를 찾을 수 없어요. 결제 페이지에서 다시 시도해주세요.",
  );
  useEffect(() => {
    let guide = !!getPaymentFlowContext(orderId);
    let generating = false;
    if (redirectStatus === "canceled" || redirectStatus === "failed") {
      if (guide)
        guideOutcome(orderId, redirectStatus === "canceled" ? "pay_canceled" : "pay_failed");
      personalOutcome(
        orderId,
        redirectStatus === "canceled" ? "personal_pay_canceled" : "personal_pay_failed",
      );
      return;
    }
    if (started.current) return;
    if (!orderId) return;

    started.current = true;
    void getPaymentOrder(orderId)
      .then((order) => {
        guide = order.product_code === guideProduct || !!order.partner_result_code;
        if (order.status === "CANCELED") {
          if (guide) guideOutcome(orderId, "pay_canceled");
          personalOutcome(orderId, "personal_pay_canceled");
          setState("canceled");
          return null;
        }
        if (order.status !== "APPROVED") {
          if (guide) guideOutcome(orderId, "pay_failed");
          personalOutcome(orderId, "personal_pay_failed");
          setFailureMessage("카카오페이 결제 승인이 확인되지 않았어요.");
          setState("failed");
          return null;
        }
        // 승인된 주문에서만, 새로고침해도 한 번만 보낸다. 금액을 실어야 광고 관리자에서
        // 광고비 대비 매출(ROAS)이 바로 보인다.
        if (isPaymentReturn && firstInSession(`purchase:${order.order_id}`)) {
          void trackPurchase(
            order,
            order.product_code === personalProduct
              ? personalParams(order.mine_result_code)
              : { relationship_kind: order.relationship_kind },
          );
          trackMetaEvent("Purchase", {
            value: order.amount,
            currency: order.currency,
            content_name: order.product_name,
            content_ids: [order.product_code],
            content_type: "product",
          });
        }
        if (order.product_code === "personal-report-v1") {
          navigate("/my/personal/" + encodeURIComponent(orderId), { replace: true });
          return null;
        }
        if (!order.partner_result_code) throw new Error("Missing partner");
        setOrder(order);
        // 두 사람 정보는 로딩 화면을 채울 뿐이라, 실패해도 생성을 막지 않는다.
        void getCompatibility(order.mine_result_code, order.partner_result_code)
          .then(setPair)
          .catch(() => undefined);
        generating = true;
        return generatePaidRomanticReport(orderId);
      })
      .then((generated) => {
        if (!generated) return;
        // 결제 콜백 화면은 임시 경로다. 정식 결과 URL로 교체해야 브라우저를
        // 나중에 복원해도 결제 세션이 아닌 저장된 결과를 다시 불러올 수 있다.
        navigate(`/my/premium/${encodeURIComponent(orderId)}`, { replace: true });
      })
      .catch((error: unknown) => {
        if (isReportInProgress(error)) {
          // 새로고침 등으로 먼저 시작된 생성이 아직 돌고 있다. 결과 화면이 기다렸다 받아온다.
          navigate(`/my/premium/${encodeURIComponent(orderId)}`, { replace: true });
          return;
        }
        if (guide) guideOutcome(orderId, generating ? "report_error" : "verify_error");
        else personalOutcome(orderId, "personal_verify_error");
        setFailureMessage("결제 확인 또는 설명서 생성에 실패했어요. 잠시 후 다시 시도해주세요.");
        setState("failed");
      });
  }, [isPaymentReturn, navigate, orderId, redirectStatus]);

  // 주문을 받기 전에는 어느 쪽인지 알 수 없어 중립으로 둔다.
  const title = order
    ? order.relationship_kind === "friend"
      ? "친구 관계 설명서"
      : "연인 관계 설명서"
    : "결제 확인";
  const topBar = <TopBar title={title} className="bg-[#f8f9fc]/95 backdrop-blur" />;

  if (state === "loading") {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <ReportLoading
          mine={pair?.mine}
          friend={pair?.friend}
          relationshipKind={order?.relationship_kind}
        />
      </div>
    );
  }

  const canceled = state === "canceled";
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <TopBar title="결제 결과" />
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
        <Typography variant="h2" className="text-gray-09">
          {canceled ? "결제가 취소됐어요" : "결제를 완료하지 못했어요"}
        </Typography>
        <Typography variant="me2" className="text-gray-06 break-keep">
          {canceled ? "결제된 금액은 없어요." : failureMessage}
        </Typography>
        {orderId && !canceled && (
          <Typography variant="me4" className="text-gray-04">
            주문번호 {orderId}
          </Typography>
        )}
        <Link to="/" className="rounded-[12px] bg-gray-09 px-5 py-3 text-white">
          홈으로 돌아가기
        </Link>
        <Link to="/my/premium" className="underline">
          구매한 설명서 확인하기
        </Link>
      </div>
    </div>
  );
}

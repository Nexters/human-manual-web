import { useRef, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import TopBar from "@/components/shared/TopBar";
import Typography from "@/components/shared/Typography";
import { useCompatibility } from "@/hooks/useCompatibility";
import { useKakaoPayCheckout } from "@/hooks/useKakaoPayCheckout";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { takeResultCode } from "@/lib/resultCode";
import { getPendingGenderSelection } from "@/lib/paymentFlow";
import { SALE_PRICE } from "@/constants/price";
import { startKakaoLogin } from "@/lib/auth";
import { trackGuide, startGuideLogin, completeGuideLogin } from "@/lib/google-analytics/guide";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { reportPaths } from "@/components/relationshipReport/reportFlow";
import { getPaymentResultErrorMessage } from "@/api/payment";
import KakaoLoginButton from "@/components/auth/KakaoLoginButton";
import kakaoPayLogo from "@/assets/img/payment/kakaopay-payment.png";

function LoadingView() {
  return (
    <div className="flex flex-1 items-center justify-center px-5">
      <Typography variant="me2" className="text-gray-06">
        주문 정보를 불러오고 있어요
      </Typography>
    </div>
  );
}

export default function RelationshipGuideCheckoutPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mine = takeResultCode(searchParams.get("mine")) ?? "";
  const friend = takeResultCode(searchParams.get("friend")) ?? "";
  const auth = useAuth();
  const { data, isLoading, isError } = useCompatibility(mine, friend);
  const { open: openToast } = useToast();
  const [genderSelection] = useState(() => getPendingGenderSelection(mine, friend));
  const [isTermsAgreed, setIsTermsAgreed] = useState(false);
  const [isImmediateProvisionAgreed, setIsImmediateProvisionAgreed] = useState(false);
  const { pay, isPaying } = useKakaoPayCheckout({
    mine,
    friend,
    mineGender: genderSelection?.mineGender ?? "",
    partnerGender: genderSelection?.partnerGender ?? "",
    relationshipKind: genderSelection?.relationshipKind ?? "romantic",
    concern: genderSelection?.concern ?? "",
  });
  const canPay = isTermsAgreed && isImmediateProvisionAgreed && !isPaying;
  const purchasedOrderId =
    data?.relationship_report?.status === "READY" ||
    data?.relationship_report?.status === "PAID_PENDING_REPORT"
      ? data.relationship_report.order_id
      : null;

  useEffect(() => {
    if (!purchasedOrderId) return;
    navigate(`/my/premium/${encodeURIComponent(purchasedOrderId)}`, { replace: true });
  }, [navigate, purchasedOrderId]);

  const viewed = useRef("");
  useEffect(() => {
    if (!mine || !friend || !auth.data || auth.isError) return;
    completeGuideLogin(mine, friend);
    const key = mine + ":" + friend;
    if (!data || isError || !genderSelection || purchasedOrderId || viewed.current === key) return;
    viewed.current = key;
    trackGuide(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_CHECKOUT_VIEW, genderSelection);
  }, [auth.data, auth.isError, mine, friend, data, isError, genderSelection, purchasedOrderId]);

  const handleBack = () => {
    navigate(reportPaths.intro(mine, friend));
  };

  const handlePayment = () => {
    trackGuide(GA_EVENTS.COMPATIBILITY.RELATIONSHIP_GUIDE_PAY_CLICK, genderSelection);
    void pay().catch((error: unknown) => {
      openToast(
        getPaymentResultErrorMessage(error) ??
          "결제를 시작하지 못했어요. 잠시 후 다시 시도해주세요",
      );
    });
  };

  const topBar = <TopBar title="결제하기" onBack={handleBack} />;

  if (!mine || !friend) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <div className="flex flex-1 items-center justify-center px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            주문 정보를 찾을 수 없어요. 케미 결과에서 다시 시도해주세요.
          </Typography>
        </div>
      </div>
    );
  }

  if (auth.isPending) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <LoadingView />
      </div>
    );
  }

  if (auth.isError) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            로그인 상태를 확인하지 못했어요. 잠시 후 다시 시도해주세요.
          </Typography>
          <button
            type="button"
            onClick={() => void auth.refetch()}
            className="rounded-[12px] bg-gray-09 px-5 py-3 text-white"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (!auth.data) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
          <div className="flex flex-col gap-2">
            <Typography variant="h2" className="text-gray-09">
              결제를 계속하려면 로그인해주세요
            </Typography>
            <Typography variant="me2" className="text-gray-06 break-keep">
              로그인하면 구매한 설명서가 있는지 확인하고 이어서 진행할게요.
            </Typography>
          </div>
          <KakaoLoginButton
            onClick={() => {
              startGuideLogin(mine, friend);
              startKakaoLogin(window.location.pathname + window.location.search);
            }}
          />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <LoadingView />
      </div>
    );
  }

  if (purchasedOrderId) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <LoadingView />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <div className="flex flex-1 items-center justify-center px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            주문 정보를 불러오지 못했어요. 잠시 후 다시 시도해주세요.
          </Typography>
        </div>
      </div>
    );
  }

  if (!genderSelection) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        {topBar}
        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 text-center">
          <Typography variant="me2" className="text-gray-07">
            두 사람의 성별을 먼저 선택해주세요.
          </Typography>
          <Link
            to={reportPaths.intro(mine, friend)}
            className="rounded-[12px] bg-gray-09 px-5 py-3 text-white"
          >
            설명서 소개로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white">
      {topBar}

      <div className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-10">
        <section aria-labelledby="order-product-title">
          <Typography id="order-product-title" variant="h2" className="text-gray-09">
            주문 상품
          </Typography>

          <div className="border-gray-02 mt-4 flex items-center justify-between gap-4 rounded-[20px] border bg-[#fff9fc] p-5">
            <div className="min-w-0">
              <Typography variant="h3" className="text-gray-09">
                맞춤 관계 설명서
              </Typography>
              <Typography variant="me3" className="mt-1 text-gray-06 break-keep">
                {data.mine.nickname}님과 {data.friend.nickname}님의 관계 사용법
              </Typography>
              <Typography variant="me4" className="mt-2 leading-[1.5] text-gray-04">
                결제 완료 후 바로 확인 · 계속 열람 가능
              </Typography>
            </div>
            <Typography variant="h3" className="shrink-0 text-gray-09">
              {SALE_PRICE.toLocaleString()}원
            </Typography>
          </div>
        </section>

        <section aria-labelledby="payment-amount-title">
          <Typography id="payment-amount-title" variant="h2" className="text-gray-09">
            결제 금액
          </Typography>

          <div className="border-gray-02 mt-4 flex items-center justify-between rounded-[20px] border px-5 py-6">
            <Typography variant="me2" className="text-gray-07">
              최종 결제 금액
            </Typography>
            <span className="text-[28px] leading-none font-bold tracking-[-1.12px] text-gray-09">
              {SALE_PRICE.toLocaleString()}원
            </span>
          </div>
        </section>

        <section aria-labelledby="payment-method-title">
          <Typography id="payment-method-title" variant="h2" className="text-gray-09">
            결제 수단
          </Typography>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-[18px] border border-[#FFEB00] bg-[#FFEB00] px-5 py-5">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={kakaoPayLogo}
                alt=""
                width={241}
                height={100}
                className="h-10 w-auto shrink-0"
              />
              <Typography variant="sb4" className="text-gray-09">
                카카오페이
              </Typography>
            </div>
            <span
              aria-label="선택됨"
              className="flex size-6 items-center justify-center rounded-full bg-gray-09 text-[13px] font-bold text-white"
            >
              ✓
            </span>
          </div>
        </section>

        <section aria-labelledby="agreement-title">
          <Typography id="agreement-title" variant="h2" className="text-gray-09">
            주문 확인
          </Typography>

          <div className="border-gray-02 mt-4 rounded-[16px] border bg-gray-00 px-4 py-4">
            <div className="flex items-start gap-3">
              <input
                id="terms-agreement"
                type="checkbox"
                checked={isTermsAgreed}
                onChange={(event) => setIsTermsAgreed(event.target.checked)}
                className="accent-sub-4 mt-0.5 size-5 shrink-0"
              />
              <label htmlFor="terms-agreement" className="block cursor-pointer">
                <Typography variant="me3" as="span" className="text-gray-07 break-keep">
                  <span className="text-sub-4 mr-1">[필수]</span>위 주문 내용을 확인했으며,
                  이용약관과 취소·환불 정책에 동의합니다.
                </Typography>
              </label>
            </div>

            <div className="border-gray-02 mt-4 flex items-start gap-3 border-t pt-4">
              <input
                id="immediate-provision-agreement"
                type="checkbox"
                checked={isImmediateProvisionAgreed}
                onChange={(event) => setIsImmediateProvisionAgreed(event.target.checked)}
                className="accent-sub-4 mt-0.5 size-5 shrink-0"
              />
              <label htmlFor="immediate-provision-agreement" className="block cursor-pointer">
                <Typography variant="me3" as="span" className="text-gray-07 break-keep">
                  <span className="text-sub-4 mr-1">[필수]</span>결제 완료 즉시 설명서 제공이
                  시작되며, 제공이 시작된 뒤에는 단순 변심에 따른 청약철회가 제한될 수 있음을
                  확인했습니다.
                </Typography>
              </label>
            </div>

            <div className="mt-4 border-t border-gray-02 pt-4">
              <nav aria-label="결제 정책" className="mt-3 flex flex-col gap-2">
                {[
                  ["/terms", "이용약관"],
                  ["/privacy", "개인정보처리방침"],
                  ["/refund-policy", "취소·환불 정책"],
                ].map(([to, label]) => (
                  <Link
                    key={to}
                    to={to}
                    className="flex items-center justify-between text-[12px] leading-[1.5] font-medium tracking-[-0.48px] text-gray-05"
                  >
                    <span>{label}</span>
                    <span className="underline underline-offset-2">자세히 보기 ›</span>
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </section>

        <div className="mt-auto pt-1">
          <button
            type="button"
            disabled={!canPay}
            onClick={handlePayment}
            className="flex h-[58px] w-full items-center justify-center rounded-[14px] bg-[#FFEB00] text-[#191919] transition-opacity hover:opacity-90 active:opacity-80 disabled:cursor-not-allowed disabled:bg-gray-02 disabled:text-gray-04"
          >
            <Typography variant="h3" as="span">
              {isPaying
                ? "결제창을 여는 중이에요"
                : `${SALE_PRICE.toLocaleString()}원 카카오페이로 결제하기`}
            </Typography>
          </button>
          <Typography variant="me4" className="mt-3 text-center leading-[1.5] text-gray-04">
            결제 버튼을 누르면 카카오페이 결제 화면으로 이동해요
          </Typography>
        </div>
      </div>
    </div>
  );
}

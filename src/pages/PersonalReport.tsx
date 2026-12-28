import { personalStep, personalOutcome } from "@/lib/google-analytics/personal";
import { motion } from "framer-motion";
import Envelope from "@/components/personalReport/Envelope";
import { PersonalLoading, PersonalReader } from "@/components/personalReport/PersonalReader";
import { TAG_COLORS } from "@/constants/tagColors";
import type { CSSProperties } from "react";
import LockedPreview from "@/components/compatibility/LockedPreview";
import KakaoPaySummary from "@/components/shared/KakaoPaySummary";
import { activeSeason } from "@/lib/season";
import { chapters, previewFor } from "@/lib/personalPreview";
import type { AssessmentSubmissionOutput } from "@/types/assessment";
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { useQuery } from "@tanstack/react-query";
import {
  fetchPersonalReport,
  getMyPayments,
  preparePersonalPayment,
  recordPersonalPurchaseClick,
  selectKakaoPayRedirectUrl,
  syncMyResult,
} from "@/api/payment";
import { isUnauthorized } from "@/api/auth";
import { accountQueryKey, useAuth } from "@/hooks/useAuth";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";
import { useMyResultStore } from "@/stores/myResultStore";
import { startKakaoLogin } from "@/lib/auth";
import KakaoLoginButton from "@/components/auth/KakaoLoginButton";
import PaymentAgreements from "@/components/shared/PaymentAgreements";
import Typography from "@/components/shared/Typography";
import TopBar from "@/components/shared/TopBar";

const price = 990;
const chapterIntro = {
  1: "1장에서는 사람들이 내 말과 행동을 보고 짐작하는 모습과 그때 내가 속으로 느끼는 감정이 어떻게 다른지 살펴봐요.",
  7: "7장에서는 화가 났을 때 상대에게 무엇을 존중받고 싶었는지, 그게 나에게 왜 중요한지 살펴봐요.",
};

function usePurchase(code: string) {
  const auth = useAuth();
  const orders = useQuery({
    queryKey: [...accountQueryKey, auth.data?.user_id, "payments"],
    queryFn: getMyPayments,
    enabled: !!auth.data,
    retry: false,
  });
  const order = orders.data?.items.find(
    (o) => o.product_code === "personal-report-v1" && o.mine_result_code === code,
  );
  const navigate = useNavigate();
  function checkout() {
    const url = "/result/" + encodeURIComponent(code) + "/secret";
    navigate(url);
  }
  return {
    checkout,
    auth,
    orders,
    path: order ? "/my/personal/" + encodeURIComponent(order.order_id) : null,
  };
}

export function SecretCard({
  result,
  onVisibility,
}: {
  result: AssessmentSubmissionOutput;
  onVisibility: (visible: boolean) => void;
}) {
  useEffect(() => () => onVisibility(false), [onVisibility]);
  const code = result.result_code;
  const { path, auth, orders, checkout } = usePurchase(code);
  if (auth.data && orders.isPending) return null;
  const [lead, emphasis] =
    activeSeason() === "xmas"
      ? ["2026년도 다 끝나가는데,", "정작 나를 얼마나 알고 있나요?"]
      : ["다들 아는데 나만 모르는", "내 매력은 뭘까?"];
  return (
    <motion.section
      onViewportEnter={() => {
        onVisibility(true);
        if (!path)
          personalStep("view_item", code, {
            offer_variant: activeSeason() === "xmas" ? "year_end" : "standard",
          });
      }}
      onViewportLeave={() => onVisibility(false)}
      id="personal-offer"
      tabIndex={-1}
      aria-label="비밀 사용 설명서 안내"
      className="scroll-mt-20 mx-5 my-8 rounded-3xl bg-linear-to-br from-[#fff0f6] to-[#f2edff] p-5 text-gray-09"
    >
      <p className="text-[14px] font-bold tracking-tight text-[#A72C6C]">
        {result.participant.nickname}님의 비밀 사용 설명서
      </p>
      <div className="mt-2 @container flex items-center justify-between gap-1 [&>svg]:w-[23%]">
        <h2 className="text-[clamp(15px,6.25cqw,23px)] leading-[1.38] font-bold tracking-[-0.045em] break-keep">
          {lead}
          <br />
          <span className="bg-[linear-gradient(transparent_65%,#ffcde3_65%)]">{emphasis}</span>
        </h2>
        <Envelope />
      </div>
      <ul className="mt-4 space-y-2 rounded-2xl bg-white/75 px-4 py-3 text-[15px] font-semibold tracking-tight">
        {chapters.map((title, index) => {
          const number = index + 1;
          const highlighted = [2, 5, 6, 8].includes(number);
          return (
            <li key={title} className="flex items-baseline gap-3">
              <span className="text-sm font-bold text-[#A72C6C] tabular-nums">
                {String(number).padStart(2, "0")}
              </span>
              <span className={highlighted ? "font-bold text-[#BC1765]" : undefined}>
                {title}
                {number === 11 && <span aria-hidden="true"> 💌</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[15px] leading-relaxed tracking-tight break-keep text-gray-07">
        내 답변 속에 숨어 있는 마음을 AI가
        <br />
        <strong className="text-gray-09">총 {chapters.length}가지 주제</strong>로 풀어드려요.
      </p>
      {path ? (
        <Link
          to={path}
          className="mt-5 block rounded-2xl bg-gray-09 py-4 text-center font-bold text-white"
        >
          구매한 설명서 열기
        </Link>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              personalStep("personal_buy_click", code, { purchase_entry: "card" });
              void recordPersonalPurchaseClick(code);
              checkout();
            }}
            className="mt-5 block w-full rounded-2xl bg-gray-09 py-4 text-center font-bold text-white"
          >
            비밀 사용 설명서 구매하기 · {price}원
          </button>
          <Link
            to="/personal/sample"
            onClick={() => personalStep("personal_sample_click", code)}
            state={{ resultCode: code }}
            className="border-sub-4/40 text-sub-4 mt-2.5 flex h-[50px] w-full items-center justify-center gap-1.5 rounded-[14px] border bg-white transition-colors hover:bg-[#fff5fb] active:bg-[#ffe9f6]"
          >
            <span aria-hidden>📖</span>
            <Typography variant="sb4" as="span">
              설명서 예시 먼저 보기
            </Typography>
          </Link>
        </>
      )}
    </motion.section>
  );
}

export function PersonalContinuation({
  chapter,
  result,
}: {
  chapter: 1 | 7;
  result: AssessmentSubmissionOutput;
}) {
  const code = result.result_code;
  const { path, auth, orders } = usePurchase(code);
  if (auth.data && orders.isPending) return null;
  const preview = previewFor(chapter, result);
  if (!preview) return null;
  const teaser_area = chapter === 1 ? "mind" : "warning";
  const label = preview.label;
  const accent = chapter === 1 ? TAG_COLORS[2] : TAG_COLORS[0];
  return (
    <motion.div
      onViewportEnter={() => {
        if (!path) personalStep("personal_teaser_view", code, { teaser_area });
      }}
      className="mt-3 border-t border-gray-02 pt-4"
      style={{ "--preview-bg": accent.bg, "--preview-ink": accent.text } as CSSProperties}
    >
      <p className="text-[16px] leading-[1.5] font-semibold tracking-[-0.04em] break-keep text-balance text-(--preview-ink)">
        {preview.question}
      </p>
      <div className="mt-2 space-y-2">
        {preview.example.split(/(?<=\.) (?!그게 )/).map((paragraph) => (
          <Typography
            key={paragraph}
            variant={chapter === 1 ? "me3" : "me2"}
            className="text-gray-07 break-keep"
          >
            {paragraph}
          </Typography>
        ))}
      </div>
      {!path && (
        <LockedPreview
          className="mt-2 [&>span:first-child]:line-clamp-2 [&>span:first-child]:mask-b-from-0% [&>span:last-child]:mt-2 [&>span:last-child]:rounded-[10px] [&>span:last-child]:bg-(--preview-bg) [&>span:last-child]:px-2 [&>span:last-child]:py-3 [&>span:last-child]:text-center [&>span:last-child]:text-(--preview-ink)"
          filler={chapterIntro[chapter]}
          label={label}
          ariaLabel={label + " · 비밀 사용 설명서 안내로 이동"}
          labelAlign="left"
          onClick={() => {
            personalStep("personal_teaser_click", code, { teaser_area });
            const card = document.getElementById("personal-offer");
            card?.focus({ preventScroll: true });
            card?.scrollIntoView({
              block: "start",
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          }}
        />
      )}
    </motion.div>
  );
}

const agreementKey = "personal-checkout-agreed";

function loginForPayment() {
  const checkout = window.location.pathname;
  try {
    const returnTo = checkout + "#confirm-" + crypto.randomUUID();
    sessionStorage.setItem(agreementKey, returnTo);
    startKakaoLogin(returnTo);
  } catch {
    startKakaoLogin(checkout);
  }
}

export function PersonalCheckout() {
  const { id } = useParams();
  return <PersonalOrder key={id} />;
}

function PersonalOrder() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const result = useAssessmentResult(id);
  const { auth, orders, path } = usePurchase(id);
  const { account, isPending } = usePrimaryResult();
  const local = useMyResultStore((s) => s.resultCode);
  const linked = account.data?.items.find((i) => i.result_code === id);
  const mine = id === local || !!linked;
  const needsLogin =
    auth.data === null || isUnauthorized(orders.error) || isUnauthorized(account.error);
  // 같은 탭에서 이 주문에 동의하고 로그인한 경우에만 한 번 복원한다.
  const [resume] = useState(() => {
    try {
      return (
        window.location.hash.startsWith("#confirm-") &&
        sessionStorage.getItem(agreementKey) === window.location.pathname + window.location.hash
      );
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (resume) {
      sessionStorage.removeItem(agreementKey);
      navigate(window.location.pathname, { replace: true });
    }
  }, [resume, navigate]);
  const [terms, setTerms] = useState(resume);
  const [immediate, setImmediate] = useState(resume);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready =
    !isPending &&
    !!result.data &&
    !auth.isError &&
    (needsLogin || (!orders.isError && !account.isError)) &&
    !(auth.data && orders.isPending) &&
    mine &&
    !linked?.is_legacy &&
    !path;
  useEffect(() => {
    if (!ready) return;
    personalStep("begin_checkout", id);
    if (resume && !needsLogin) personalStep("personal_login_complete", id);
    if (terms && immediate) personalStep("personal_agree_complete", id);
  }, [ready, id, resume, needsLogin, terms, immediate]);
  function login() {
    personalStep("personal_login_start", id);
    loginForPayment();
  }
  async function pay() {
    if (!terms || !immediate || busy || !mine) return;
    if (needsLogin) return login();
    personalStep("personal_pay_click", id);
    setBusy(true);
    setError("");
    try {
      if (local === id) await syncMyResult(id);
      const payment = await preparePersonalPayment(id);
      const url = selectKakaoPayRedirectUrl(payment);
      personalStep("add_payment_info", id, {}, payment.order_id);
      window.location.assign(url);
    } catch (e) {
      if (isUnauthorized(e)) return login();
      const data = axios.isAxiosError(e) ? e.response?.data : null;
      if (data?.error?.code === "PERSONAL_ALREADY_PAID")
        return navigate("/my/personal/" + encodeURIComponent(data.order_id), { replace: true });
      personalStep("personal_ready_error", id);
      setError(data?.error?.message ?? "결제창을 열지 못했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
    }
  }
  const back = "/result/" + encodeURIComponent(id);
  if (path) return <Navigate replace to={path} />;
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <TopBar title="결제하기" onBack={() => navigate(back, { replace: true })} />
      <div className="flex flex-1 flex-col gap-8 px-5 pt-6 pb-10 text-gray-09">
        {isPending || result.isPending || (auth.data && orders.isPending) ? (
          <p role="status">주문 정보를 불러오고 있어요.</p>
        ) : auth.isError ||
          (!needsLogin && (orders.isError || account.isError)) ||
          result.isError ? (
          <button
            onClick={() =>
              void (
                auth.isError ? auth : result.isError ? result : orders.isError ? orders : account
              ).refetch()
            }
          >
            주문 정보 다시 확인하기
          </button>
        ) : linked?.is_legacy ? (
          <p>
            이전 버전의 결과라 설명서를 만들 수 없어요.{" "}
            <Link to="/test/1" className="underline">
              다시 테스트하기
            </Link>
          </p>
        ) : !result.data || !mine ? (
          <p>
            내 테스트 결과에서만 구매할 수 있어요.{" "}
            <Link className="underline" to="/my/results">
              내 결과 보기
            </Link>
          </p>
        ) : (
          <>
            <section aria-labelledby="order-product-title">
              <Typography id="order-product-title" variant="h2">
                주문 상품
              </Typography>
              <div className="mt-4 rounded-[20px] border border-gray-02 bg-[#fff9fc] p-5">
                <div className="flex items-center justify-between gap-3">
                  <Typography variant="h3" className="break-keep">
                    {result.data.participant.nickname}님의 비밀 사용 설명서
                  </Typography>
                  <Typography variant="h3" className="shrink-0">
                    {price}원
                  </Typography>
                </div>
                <Typography variant="me3" className="mt-2 text-gray-06 break-keep">
                  닉네임, MBTI, 입력한 성별과 테스트 답변을 바탕으로 AI가 작성해요. 결제 후 약 1분이
                  걸리며 구매한 계정의 프리미엄 결과에서 계속 열람할 수 있어요.
                </Typography>
              </div>
            </section>
            <KakaoPaySummary amount={price} />
            <PaymentAgreements
              isTermsAgreed={terms}
              setIsTermsAgreed={setTerms}
              isImmediateProvisionAgreed={immediate}
              setIsImmediateProvisionAgreed={setImmediate}
            />
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
            <div className="mt-auto pt-1">
              <button
                type="button"
                className="flex h-[58px] w-full items-center justify-center rounded-[14px] bg-[#FFEB00] text-[#191919] disabled:cursor-not-allowed disabled:bg-gray-02 disabled:text-gray-04"
                disabled={!terms || !immediate || busy}
                onClick={pay}
              >
                <Typography variant="h3" as="span">
                  {busy
                    ? "결제창을 여는 중이에요"
                    : needsLogin
                      ? "카카오 로그인 후 결제 계속하기"
                      : price + "원 카카오페이로 결제하기"}
                </Typography>
              </button>
              <Typography variant="me4" className="mt-3 text-center text-gray-04">
                {needsLogin
                  ? "구매한 설명서를 계정에 보관하려면 로그인이 필요해요."
                  : "결제 버튼을 누르면 카카오페이 결제 화면으로 이동해요"}
              </Typography>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function PersonalReport() {
  const { orderId = "" } = useParams();
  const auth = useAuth();
  const navigate = useNavigate();
  const result = useQuery({
    queryKey: [...accountQueryKey, auth.data?.user_id, "personal", orderId],
    enabled: !!auth.data && !!orderId,
    queryFn: async ({ signal }) => {
      for (let i = 0; i < 105; i++) {
        signal.throwIfAborted();
        const report = await fetchPersonalReport(orderId, i > 0);
        if (report) return report;
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
      throw new Error("Generation timed out");
    },
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (result.data) personalOutcome(orderId, "personal_report_view");
    else if (result.isError) personalOutcome(orderId, "personal_report_error");
  }, [orderId, result.data, result.isError]);
  return (
    <div className="min-h-dvh bg-[#faf8fc] pb-12">
      <TopBar title="비밀 사용 설명서" onBack={() => navigate("/my/premium")} />
      <div className="px-5 py-8 text-center text-gray-09">
        {auth.isError || (result.isError && !isUnauthorized(result.error)) ? (
          <div role="alert" className="space-y-4">
            <p>
              설명서를 불러오지 못했어요.
              <br />
              다시 시도해도 추가 결제는 없어요.
            </p>
            <button
              className="rounded-xl bg-gray-09 px-6 py-3 text-white"
              onClick={() => void (auth.isError ? auth.refetch() : result.refetch())}
            >
              다시 시도
            </button>
            <p className="text-xs">주문번호 {orderId}</p>
            <Link className="underline" to="/support">
              결제 관련 문의하기
            </Link>
          </div>
        ) : (!auth.isPending && !auth.data) || isUnauthorized(result.error) ? (
          <KakaoLoginButton onClick={startKakaoLogin} />
        ) : !result.data ? (
          <PersonalLoading />
        ) : (
          <PersonalReader key={orderId} report={result.data} />
        )}
        <Link className="mt-8 inline-block font-semibold underline" to="/my/premium">
          프리미엄 결과 목록으로
        </Link>
      </div>
    </div>
  );
}

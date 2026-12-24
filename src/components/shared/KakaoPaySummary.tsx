import kakaoPayLogo from "@/assets/img/payment/kakaopay-payment.png";
import Typography from "@/components/shared/Typography";

export default function KakaoPaySummary({ amount }: { amount: number }) {
  return (
    <>
      <section aria-labelledby="payment-amount-title">
        <Typography id="payment-amount-title" variant="h2" className="text-gray-09">
          결제 금액
        </Typography>

        <div className="border-gray-02 mt-4 flex items-center justify-between rounded-[20px] border px-5 py-6">
          <Typography variant="me2" className="text-gray-07">
            최종 결제 금액
          </Typography>
          <span className="text-[28px] leading-none font-bold tracking-[-1.12px] text-gray-09">
            {amount.toLocaleString()}원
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
    </>
  );
}

import { Link } from "react-router-dom";
import Typography from "@/components/shared/Typography";
export default function PaymentAgreements({
  isTermsAgreed,
  setIsTermsAgreed,
  isImmediateProvisionAgreed,
  setIsImmediateProvisionAgreed,
}: {
  isTermsAgreed: boolean;
  setIsTermsAgreed: (value: boolean) => void;
  isImmediateProvisionAgreed: boolean;
  setIsImmediateProvisionAgreed: (value: boolean) => void;
}) {
  return (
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
              <span className="text-sub-4 mr-1">[필수]</span>위 주문 내용을 확인했으며, 이용약관과
              취소·환불 정책에 동의합니다.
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
              <span className="text-sub-4 mr-1">[필수]</span>결제 완료 즉시 설명서 제공이 시작되며,
              제공이 시작된 뒤에는 단순 변심에 따른 청약철회가 제한될 수 있음을 확인했습니다.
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
  );
}

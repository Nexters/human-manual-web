import { recordPersonalPurchaseClick } from "@/api/payment";
import { personalStep } from "@/lib/google-analytics/personal";
import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PersonalReader } from "@/components/personalReport/PersonalReader";
import TopBar from "@/components/shared/TopBar";
import content from "@/components/personalReport/juyeon.md?raw";
import { usePrimaryResult } from "@/hooks/usePrimaryResult";

const sample = { nickname: "주연", content };

export function Component() {
  const navigate = useNavigate();
  const location = useLocation();
  const { code } = usePrimaryResult();
  const from = location.state?.resultCode;
  useEffect(() => personalStep("personal_sample_view", from ?? "", { sample_seen: "yes" }), [from]);
  const back = () =>
    location.key !== "default"
      ? navigate(-1)
      : navigate(code ? "/result/" + encodeURIComponent(code) : "/", { replace: true });
  return (
    <div className="min-h-dvh bg-[#faf8fc] text-center text-gray-09">
      <TopBar title="설명서 예시" onBack={back} />
      <p className="bg-[#ffedf6] px-4 py-3 text-sm font-semibold text-[#ad2466]">
        주연님은 예시를 위해 만든 가상의 인물이에요.
      </p>
      <div className="px-5 pt-5">
        <PersonalReader sample report={sample} />
      </div>
      <div className="sticky bottom-0 bg-linear-to-b from-transparent to-[#faf8fc] to-35% px-5 pt-8 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        {from ? (
          <Link
            onClick={() => {
              personalStep("personal_buy_click", from, { purchase_entry: "sample" });
              void recordPersonalPurchaseClick(from);
            }}
            to={"/result/" + encodeURIComponent(from) + "/secret"}
            className="block rounded-2xl bg-gray-09 py-4 font-bold text-white"
          >
            내 비밀 사용 설명서 구매하기 · 990원
          </Link>
        ) : (
          <button className="pakit-start-link w-full" onClick={back}>
            {code ? "내 결과로 돌아가기" : "나도 테스트하기"}
          </button>
        )}
      </div>
    </div>
  );
}

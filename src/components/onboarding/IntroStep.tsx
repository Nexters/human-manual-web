import IntroPreview from "./IntroPreview";
import Button from "@/components/shared/Button";
import SpeechBubble from "@/components/onboarding/SpeechBubble";
import onboardingBg from "@/assets/img/onboarding-bg.jpg";
import characterGreeting from "@/assets/gif/character-greeting.webp";

type IntroStepProps = {
  friendNickname?: string;
  onNext: () => void;
};

export default function IntroStep({ friendNickname, onNext }: IntroStepProps) {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <img
        src={onboardingBg}
        alt=""
        className="absolute inset-0 size-full object-cover object-[center_48%]"
      />
      <div className="absolute inset-0 bg-white/10 bg-linear-to-b from-[#78bfff] via-[#9ed6ff] via-24% to-transparent to-46%" />
      <IntroPreview />
      <div className="relative min-h-[146px] flex-1">
        <img
          src={characterGreeting}
          alt=""
          className="absolute inset-x-0 bottom-0 mx-auto h-full max-h-[360px] w-full origin-[center_30%] scale-110 object-contain"
        />
      </div>
      <div className="relative flex flex-col gap-5 px-5 pt-1.5 pb-5">
        <SpeechBubble
          message={
            <>
              안녕하세요! <span className="text-sub-4 font-bold">배달원 토키</span>예요.
              <br />
              {friendNickname ? (
                <>
                  당신을 꼭 닮은 장난감을 만들고
                  <br />
                  {friendNickname}님과의 케미까지 알려드릴게요!
                </>
              ) : (
                <span className="block text-balance">당신을 꼭 닮은 장난감을 만들어 드릴게요!</span>
              )}
            </>
          }
        />
        <Button className="w-full" onClick={onNext}>
          {friendNickname ? "우리 케미 알아보기" : "내 장난감 만들기"}
        </Button>
      </div>
    </div>
  );
}

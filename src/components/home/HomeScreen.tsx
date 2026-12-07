import KakaoLoginButton from "@/components/auth/KakaoLoginButton";
import { useChemiShareModal } from "@/hooks/useChemiShareModal";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth, accountQueryKey } from "@/hooks/useAuth";
import { getMyResults } from "@/api/auth";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useMyResultStore } from "@/stores/myResultStore";
import { startKakaoLogin } from "@/lib/auth";
import blocks from "@/assets/img/splash-blocks.png";
import christmasBlocks from "@/assets/img/splash-blocks-xmas.webp";
import logo from "@/assets/img/logo.png";
import Button from "@/components/shared/Button";
import ShareNodesIcon from "@/components/shared/icons/ShareNodesIcon";
import SeasonDecor from "@/components/season/SeasonDecor";
import { activeSeason } from "@/lib/season";

export default function HomeScreen({
  participantCount,
  onStart,
  onCheckCompatibility,
  onOpenMyResult,
}: {
  participantCount?: number;
  onStart: () => void;
  onCheckCompatibility: () => void;
  onOpenMyResult: () => void;
}) {
  const auth = useAuth();
  const code = useMyResultStore((s) => s.resultCode);
  const account = useQuery({
    queryKey: [...accountQueryKey, auth.data?.user_id, "results"],
    queryFn: getMyResults,
    enabled: Boolean(auth.data),
    retry: false,
  });
  const isGuest = !auth.isPending && !auth.isError && !auth.data;
  const primary = account.data?.items[0];
  const detail = useAssessmentResult(primary?.result_code ?? (isGuest ? code : "") ?? "");
  const result = primary
    ? {
        code: primary.result_code,
        adjective: detail.data?.overview.adjective,
        noun: primary.noun,
        nickname: primary.nickname,
        image: primary.image_url,
        name: primary.result_name || primary.noun,
      }
    : isGuest && code && detail.data
      ? {
          code,
          adjective: detail.data.overview.adjective,
          noun: detail.data.overview.noun,
          nickname: detail.data.participant.nickname,
          image: detail.data.overview.image_url,
          name: detail.data.overview.result_name || detail.data.overview.noun,
        }
      : null;
  const openChemiTest = useChemiShareModal(result ?? undefined);
  const season = activeSeason();
  return (
    <div className="pakit-home" data-season={season ?? undefined}>
      <SeasonDecor season={season} />
      <section className={`pakit-hero${result ? " pakit-hero-returning" : ""}`}>
        {!result && (
          <>
            <h1>
              <img src={logo} alt="Pakit" />
            </h1>
            <p className="pakit-tagline">나를 닮은 장난감을 만나다</p>
            <p className="pakit-hero-description">
              내 성향을 알아보고,
              <br />
              친구와의 케미도 확인해요.
            </p>
          </>
        )}
        {result && (
          <div className="pakit-returning-intro">
            <h1>나를 닮은 장난감을 만나다</h1>
            <p>내 성향을 알아보고, 친구와의 케미도 확인해요.</p>
          </div>
        )}
        {participantCount !== undefined && (
          <div className="pakit-participants">
            <span aria-hidden="true" />
            {participantCount.toLocaleString("ko-KR")}명이 함께했어요
          </div>
        )}
        {result ? (
          <Link
            to={`/result/${encodeURIComponent(result.code)}`}
            className="pakit-character-display"
            aria-label={`${result.noun} ${result.nickname} 내 결과 자세히 보기`}
          >
            <img
              src={result.image}
              alt={`${result.noun} 캐릭터`}
              className="pakit-hero-character"
            />
            <div className="pakit-result-heading">
              {result.adjective && <p>{result.adjective}</p>}
              <h2>{[result.noun, result.nickname].filter(Boolean).join(" ")}</h2>
            </div>
            <span className="pakit-result-link">
              내 결과 자세히 보기 <span aria-hidden="true">→</span>
            </span>
          </Link>
        ) : (
          <img
            src={season === "xmas" ? christmasBlocks : blocks}
            alt=""
            className="pakit-hero-character"
          />
        )}
        <div className="pakit-home-actions">
          {result ? (
            <div className="pakit-chemi-invite">
              <Button className="w-full" onClick={openChemiTest}>
                <span className="inline-flex items-center gap-2">
                  <ShareNodesIcon aria-hidden="true" className="size-5 shrink-0" />
                  친구와 케미 테스트
                </span>
              </Button>
            </div>
          ) : (
            <>
              <Button onClick={onStart}>테스트 시작하기</Button>
              <Button variant="outline" onClick={onCheckCompatibility}>
                친구와 케미 보기
              </Button>
            </>
          )}
          {isGuest && (
            <div className="pakit-save-prompt">
              <KakaoLoginButton onClick={() => startKakaoLogin("/my/results")} />
              <p className="pakit-save-notice">
                로그인하지 않으면 결과가 사라질 수 있어요. 로그인하면 자동으로 보관돼요.
              </p>
            </div>
          )}
          <div className="pakit-home-links">
            {result && (
              <button onClick={onStart} className="pakit-text-button">
                다시 테스트하기
              </button>
            )}
            {auth.data && (
              <button type="button" onClick={onOpenMyResult} className="pakit-text-button">
                내 보관함
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

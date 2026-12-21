import FriendChemiTestModal from "@/components/result/FriendChemiTestModal";
import { useModal } from "@/hooks/useModal";
import { useToast } from "@/hooks/useToast";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { canUseSystemShare, copyForShare, share } from "@/utils/share";

/** 홈, 결과지, 보관함, 케미 페이지에서 같은 케미 초대 팝업을 연다. */
export function useChemiShareModal(
  mine: { code: string } | undefined,
  /** GA 에서 구분할 위치 이름. */
  place: string,
) {
  const toast = useToast();
  const { open, close } = useModal();
  return () => {
    if (!mine) return;
    const url = new URL("/", window.location.origin);
    url.searchParams.set("friend", mine.code);
    if (place === "케미지도") {
      url.searchParams.set("via", "map");
      trackEvent({ ...GA_EVENTS.MAP.INVITE, mapOwner: "own" });
    }
    if (place === "케미뽑기통") url.searchParams.set("via", "gacha");
    trackEvent({ ...GA_EVENTS.CHEMI_SHARE.OPEN, label: place });
    open({
      title: "케미 테스트",
      contents: (
        <FriendChemiTestModal
          url={url.toString()}
          onVariantChange={(variant) =>
            trackEvent({ ...GA_EVENTS.CHEMI_SHARE.CHANGE, label: place, messageVariant: variant })
          }
          onShare={async (message, variant) => {
            try {
              await copyForShare(message, { label: place, messageVariant: variant }, "copy_text");
              toast.open("문구를 복사했어요");
            } catch {
              if (!canUseSystemShare()) {
                toast.open("문구를 복사하지 못했어요. 다시 시도해주세요.");
                return;
              }
            }
            trackEvent({
              ...GA_EVENTS.CHEMI_SHARE.SHARE,
              label: `${place}_문구공유`,
              messageVariant: variant,
              shareMethod: canUseSystemShare() ? "system" : "copy_text",
            });
            if (canUseSystemShare()) {
              // 문구 안에 링크가 이미 있어 text 만 넘긴다(ShareData 주석 참고).
              await share({ text: message }, { label: place, messageVariant: variant });
            }
            close();
          }}
          onCopyLink={async () => {
            try {
              await copyForShare(url.toString(), { label: place }, "copy_link");
              trackEvent({
                ...GA_EVENTS.CHEMI_SHARE.SHARE,
                label: `${place}_링크복사`,
                shareMethod: "copy_link",
              });
              toast.open("링크를 복사했어요");
              close();
            } catch {
              toast.open("링크를 복사하지 못했어요. 다시 시도해주세요.");
            }
          }}
        />
      ),
    });
  };
}

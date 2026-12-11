import FriendChemiTestModal from "@/components/result/FriendChemiTestModal";
import { useModal } from "@/hooks/useModal";
import { useToast } from "@/hooks/useToast";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import { buildChemiTestMessage, canUseSystemShare, share } from "@/utils/share";

/** 홈과 보관함에서 같은 케미 초대 팝업을 연다. */
export function useChemiShareModal(
  mine: { code: string; name: string } | undefined,
  /** GA 에서 구분할 위치 이름. */
  place: string,
) {
  const toast = useToast();
  const { open, close } = useModal();
  return () => {
    if (!mine) return;
    const url = new URL("/", window.location.origin);
    url.searchParams.set("friend", mine.code);
    const message = buildChemiTestMessage({ resultName: mine.name, url: url.toString() });
    trackEvent({ ...GA_EVENTS.CHEMI_SHARE.OPEN, label: place });
    open({
      title: "친구 케미 테스트",
      contents: (
        <FriendChemiTestModal
          message={message}
          onShare={async () => {
            try {
              await navigator.clipboard.writeText(message);
              toast.open("문구를 복사했어요");
            } catch {
              if (!canUseSystemShare()) {
                toast.open("문구를 복사하지 못했어요. 다시 시도해주세요.");
                return;
              }
            }
            trackEvent({ ...GA_EVENTS.CHEMI_SHARE.SHARE, label: `${place}_문구공유` });
            if (canUseSystemShare()) {
              await share({
                title: `나 '${mine.name}' 나왔어.`,
                text: "우리 케미는 몇 점일까? 여기서 확인해줘!",
                url: url.toString(),
              });
            }
            close();
          }}
          onCopyLink={async () => {
            try {
              await navigator.clipboard.writeText(url.toString());
              trackEvent({ ...GA_EVENTS.CHEMI_SHARE.SHARE, label: `${place}_링크복사` });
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

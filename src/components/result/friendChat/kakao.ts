import { activeSeason } from "@/lib/season";

type ShareLink = { webUrl: string; mobileWebUrl: string };

interface Kakao {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    sendDefault(options: {
      objectType: "feed";
      content: {
        title: string;
        description: string;
        imageUrl: string;
        imageWidth: number;
        imageHeight: number;
        link: ShareLink;
      };
      buttons: { title: string; link: ShareLink }[];
      serverCallbackArgs: { pakit_result: string; pakit_share: string };
    }): void;
  };
}

declare global {
  interface Window {
    Kakao?: Kakao;
  }
}

// Load before the tap so the SDK can open a popup within the user gesture.
export async function loadKakao(key: string) {
  if (!window.Kakao) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js";
      script.integrity = "sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj";
      script.crossOrigin = "anonymous";
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        reject(new Error("Kakao SDK unavailable"));
      };
      document.head.appendChild(script);
    });
  }
  const sdk = window.Kakao;
  if (!sdk) throw new Error("Kakao SDK unavailable");
  if (!sdk.isInitialized()) sdk.init(key);
  return sdk;
}

export function invite(sdk: Kakao, resultCode: string, nickname?: string | null) {
  const url = new URL("/", window.location.origin);
  url.searchParams.set("friend", resultCode);
  url.searchParams.set("via", "friend_chat");
  const link = { webUrl: url.href, mobileWebUrl: url.href };
  const image = new URL("/api/og/invite", url.origin);
  image.searchParams.set("code", resultCode);
  image.searchParams.set("v", "3");
  if (activeSeason() === "xmas") image.searchParams.set("theme", "xmas");

  const shareId = crypto.randomUUID();
  sdk.Share.sendDefault({
    objectType: "feed",
    content: {
      title: `${nickname?.trim() || "친구"}님과의 케미, 궁금하지 않아요?`,
      description: "나랑 얼마나 잘 맞을까? 지금 확인해 보세요.",
      imageUrl: image.href,
      imageWidth: 1200,
      imageHeight: 630,
      link,
    },
    buttons: [{ title: "우리 케미 확인하기", link }],
    serverCallbackArgs: { pakit_result: resultCode, pakit_share: shareId },
  });
  return shareId;
}

interface Kakao {
  init(key: string): void;
  isInitialized(): boolean;
  Share: {
    sendDefault(options: {
      objectType: "text";
      text: string;
      link: { webUrl: string; mobileWebUrl: string };
      buttonTitle: string;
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

export function invite(sdk: Kakao, resultCode: string) {
  const url = new URL("/", window.location.origin);
  url.searchParams.set("friend", resultCode);
  sdk.Share.sendDefault({
    objectType: "text",
    text: "우리 둘은 얼마나 잘 맞을까? 나랑 케미 테스트 해 보자 👀",
    link: { webUrl: url.href, mobileWebUrl: url.href },
    buttonTitle: "케미 테스트 하기",
    serverCallbackArgs: { pakit_result: resultCode, pakit_share: crypto.randomUUID() },
  });
}

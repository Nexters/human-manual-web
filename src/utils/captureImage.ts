import { toBlob } from "html-to-image";

/** 캡처 대상 DOM을 벗어나지 않도록, 실제 렌더 너비만큼만 잘라낸다. */
async function captureElement(element: HTMLElement, backgroundColor: string) {
  return toBlob(element, {
    // 저장 버튼이나 안내 아이콘처럼 화면에서만 쓰는 요소는 그림에서 뺀다.
    // SVGElement는 HTMLElement도 dataset도 아니라, 속성으로 직접 본다.
    filter: (node) => !(node instanceof Element) || !node.hasAttribute("data-capture-hide"),
    // 원격 캐릭터 이미지가 캐시된 채로 CORS 없이 그려지는 걸 막는다.
    cacheBust: true,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    backgroundColor,
    width: element.scrollWidth,
    height: element.scrollHeight,
  });
}

/**
 * DOM 요소를 이미지로 캡처해 저장한다.
 * 파일 공유가 가능한 환경(대부분의 모바일)에서는 공유 시트를 띄워 "저장"을
 * 고를 수 있게 하고, 그렇지 않으면(데스크톱 등) 바로 다운로드한다.
 *
 * backgroundColor는 캡처 대상의 투명한 자리를 채운다. 저장한 그림은 어떤 배경 위에
 * 올려질지 모르므로, 카드 바깥 여백을 흰색으로 두면 흰 배경에서 카드 모양이 사라진다.
 */
export async function saveElementAsImage(
  element: HTMLElement,
  fileName: string,
  backgroundColor = "#ffffff",
) {
  const blob = await captureElement(element, backgroundColor);
  if (!blob) {
    throw new Error("이미지를 만들지 못했어요.");
  }

  const file = new File([blob], fileName, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch {
      // 사용자가 공유를 취소한 경우 등은 무시한다.
      return false;
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}

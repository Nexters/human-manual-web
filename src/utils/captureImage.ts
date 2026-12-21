import { toBlob, toCanvas } from "html-to-image";

// WebKit은 SVG foreignObject 안의 PNG를 디코딩하기 전에 캔버스를 그릴 수 있다.
// 부모가 자리를 유지하는 이미지들만 따로 읽어 같은 위치에 직접 합성한다.
async function loadImage(src: string) {
  const image = new Image();
  const url = new URL(src);
  if (url.origin !== location.origin && /^https?:$/.test(url.protocol)) {
    image.crossOrigin = "anonymous";
    url.searchParams.set("capture", String(Date.now()));
  }
  image.src = url.href;
  await image.decode();
  return image;
}

async function captureElement(element: HTMLElement, backgroundColor: string) {
  const webkit =
    /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium/.test(navigator.userAgent);
  const options = {
    filter: (node: Node) =>
      !(node instanceof Element) ||
      (!node.hasAttribute("data-capture-hide") &&
        !(webkit && node.hasAttribute("data-capture-draw"))),
    cacheBust: true,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    backgroundColor,
    width: element.scrollWidth,
    height: element.scrollHeight,
  };
  if (!webkit) return toBlob(element, options);

  const frame = element.getBoundingClientRect();
  const sources = new Map<string, Promise<HTMLImageElement>>();
  const layers = Array.from(
    element.querySelectorAll<HTMLImageElement>("img[data-capture-draw]"),
    (img) => {
      const src = img.currentSrc || img.src;
      const image = sources.get(src) ?? loadImage(src);
      sources.set(src, image);
      const rect = img.getBoundingClientRect();
      return image.then((bitmap) => ({ bitmap, rect }));
    },
  );
  const [canvas, images] = await Promise.all([toCanvas(element, options), Promise.all(layers)]);
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.scale(canvas.width / options.width, canvas.height / options.height);
  for (const { bitmap, rect } of images) {
    const scale = Math.min(rect.width / bitmap.naturalWidth, rect.height / bitmap.naturalHeight);
    const w = bitmap.naturalWidth * scale,
      h = bitmap.naturalHeight * scale;
    context.drawImage(
      bitmap,
      rect.left - frame.left + (rect.width - w) / 2,
      rect.top - frame.top + (rect.height - h) / 2,
      w,
      h,
    );
  }
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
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

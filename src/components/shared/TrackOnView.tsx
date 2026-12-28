import { useEffect, useRef, type ReactNode } from "react";
import { trackEvent, type GaEvent } from "@/lib/google-analytics";
import { firstInSession } from "@/lib/google-analytics/firstInSession";

type TrackOnViewProps = {
  /** 렌더마다 새로 만들지 않은 고정 객체(GA_EVENTS)를 넘긴다. */
  event: GaEvent;
  /** 탭마다 이 값으로 한 번만 센다. */
  onceKey: string;
  enabled?: boolean;
  onView?: () => void;
  children: ReactNode;
};

// 감싼 영역의 윗부분이 화면 절반 위로 올라오면 "봤다"로 치고 이벤트를 한 번만 보낸다.
// 영역이 화면보다 길 수 있어 노출 비율 대신 위치로 판단한다.
export default function TrackOnView({
  event,
  onceKey,
  enabled = true,
  onView,
  children,
}: TrackOnViewProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (firstInSession(onceKey)) {
          trackEvent(event);
          onView?.();
        }
        observer.disconnect();
      },
      { rootMargin: "0px 0px -50% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [event, onceKey, enabled, onView]);

  return <div ref={ref}>{children}</div>;
}

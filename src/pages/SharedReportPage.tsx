import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { readLink, type SharedSection } from "@/api/reportShare";
import SharedSections from "@/components/relationshipReport/SharedSections";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";

export default function SharedReportPage() {
  const [sections, setSections] = useState<SharedSection[] | null>(null);
  const [error, setError] = useState(() => !history.state?.reportKey);
  useEffect(() => {
    let active = true;
    const token = history.state?.reportKey;
    if (!token) return;
    readLink(token)
      .then((data) => {
        if (!active) return;
        setSections(data);
        trackEvent(GA_EVENTS.REPORT_SHARE.VIEW);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="px-5 pb-10">
      {error ? (
        <div className="py-12 text-center">
          <h1 className="text-xl font-bold">설명서를 열 수 없어요</h1>
          <p className="mt-3 text-gray-06">링크가 삭제됐거나 올바르지 않을 수 있어요.</p>
          <button className="mt-5 text-main font-semibold" onClick={() => location.reload()}>
            다시 시도하기
          </button>
        </div>
      ) : sections ? (
        <SharedSections sections={sections} />
      ) : (
        <p role="status">설명서를 불러오고 있어요</p>
      )}
      {(sections || error) && (
        <Link to="/" className="block text-center rounded-[12px] bg-main py-4 text-white font-bold">
          나도 다른 친구와 케미 보기
        </Link>
      )}
    </div>
  );
}

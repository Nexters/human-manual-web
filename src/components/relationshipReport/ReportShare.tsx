import { useEffect, useState } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { getOptions, makeLink, updateLink, revokeLink, type ShareOptions } from "@/api/reportShare";

import CheckIcon from "@/components/shared/icons/CheckIcon";
import CopyIcon from "@/components/shared/icons/CopyIcon";
import Typography from "@/components/shared/Typography";
import Button from "@/components/shared/Button";
import ShareNodesIcon from "@/components/shared/icons/ShareNodesIcon";
import { trackEvent } from "@/lib/google-analytics";
import { GA_EVENTS } from "@/lib/google-analytics/event";
import SharedSections from "./SharedSections";

const events = GA_EVENTS.REPORT_SHARE;
const primary =
  "h-[56px] w-full rounded-[14px] bg-sub-4 disabled:bg-gray-02 disabled:text-gray-05 shadow-[0_8px_20px_rgba(255,58,180,0.14)] disabled:shadow-none";

const labels = [
  "핵심 구조",
  "장면 1",
  "장면 2",
  "장면 3",
  "장면 4",
  "장면 5",
  "관계의 힘",
  "서로에게",
  "둘만의 규칙",
  "성장 방향",
];

export default function ReportShare() {
  return (
    <Link
      to="share"
      state={{ fromReport: true }}
      aria-label="설명서 공유하기"
      onClick={() => trackEvent(events.OPEN)}
      className="fixed z-30 right-[max(20px,calc(50%-200px))] bottom-[calc(24px+env(safe-area-inset-bottom))] rounded-full bg-sub-4 p-4 text-white shadow-[0_6px_18px_rgba(255,58,180,0.28)] ring-[3px] ring-white"
    >
      <ShareNodesIcon className="size-6" />
    </Link>
  );
}

export function ReportSharePage() {
  const { orderId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  function close() {
    if (location.state?.fromReport) navigate(-1);
    else navigate("/my/premium/" + orderId, { replace: true });
  }

  const [options, setOptions] = useState<ShareOptions>();
  const [selected, setSelected] = useState<number[]>([]);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const link = options?.share;
  const url = link ? window.location.origin + "/s/report#" + link.token : "";
  const sections = options?.sections ?? [];
  const chosen = sections.filter((item) => selected.includes(item.number));
  const all = chosen.length === sections.length;
  const changed =
    link &&
    (link.selected.length !== selected.length || selected.some((n) => !link.selected.includes(n)));
  function choose(numbers: number[]) {
    setMessage("");
    setSelected(numbers);
  }
  const canShare = typeof navigator.share === "function";
  useEffect(() => {
    let active = true;
    getOptions(orderId)
      .then((data) => {
        if (!active) return;
        setOptions(data);
        setSelected(data.share?.selected ?? data.sections.map((s) => s.number));
      })
      .catch(() => setMessage("공유할 항목을 불러올 수 없어요. 잠시 후 다시 열어주세요."));
    return () => {
      active = false;
    };
  }, [orderId]);
  async function save() {
    setBusy(true);
    try {
      const share = link
        ? await updateLink(orderId, { token: link.token, selected })
        : await makeLink(orderId, selected);
      setOptions({ sections, share });

      setMessage(link ? "기존 링크에 변경한 범위를 저장했어요." : "링크를 만들었어요.");
      trackEvent({ ...(link ? events.UPDATE : events.CREATE), label: String(selected.length) });
    } catch {
      setMessage("공유 설정을 저장할 수 없어요. 창을 닫고 다시 확인해 주세요.");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (
      !link ||
      !window.confirm(
        "링크를 삭제할까요? 받은 사람도 이 링크로 다시 볼 수 없어요. 원본 설명서는 그대로 남아요.",
      )
    )
      return;
    setBusy(true);
    try {
      await revokeLink(orderId, link.token);
      setOptions({ sections, share: null });
      setSelected(sections.map((s) => s.number));

      setMessage("공유 링크를 삭제했어요.");
      trackEvent(events.REVOKE);
    } catch {
      setMessage("삭제되지 않았어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }
  async function send(native: boolean) {
    try {
      if (native && navigator.share) {
        await navigator.share({ title: "우리의 관계 설명서", url });
        trackEvent({ ...events.SEND, shareMethod: "system" });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("링크를 복사했어요.");
        trackEvent({ ...events.SEND, shareMethod: "copy_link" });
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setMessage("아래 링크를 길게 눌러 복사해 주세요.");
    }
  }
  const ready = link && !changed;
  return (
    <main
      aria-label="공유할 부분 고르기"
      className="mx-auto flex h-dvh max-w-[440px] flex-col bg-white text-gray-09 tracking-[-0.04em]"
    >
      <header className="border-b border-gray-02 shrink-0">
        <div className="flex h-13 items-center justify-between px-3">
          <button aria-label="닫기" onClick={close} className="grid size-11 place-items-center">
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m5 5 14 14M19 5 5 19" />
            </svg>
          </button>
          <Typography variant="h3" as="h1">
            공유할 부분 고르기
          </Typography>
          <span
            aria-live="polite"
            className="text-sm font-semibold text-gray-06 w-11 text-center tabular-nums"
          >
            {chosen.length}/{sections.length}
          </span>
        </div>
        {options && (
          <div
            role="group"
            aria-label="공유할 항목"
            className="flex flex-wrap gap-1.5 px-3 pt-1 pb-3 overflow-y-auto max-h-[29dvh]"
          >
            <button
              disabled={busy}
              aria-pressed={all}
              aria-label={all ? "전체 해제" : "전체 선택"}
              onClick={() => choose(all ? [] : sections.map((s) => s.number))}
              className="rounded-full text-sm font-bold px-2.5 h-8 bg-gray-01 text-gray-06 aria-pressed:bg-sub-4 aria-pressed:text-white"
            >
              전체
            </button>
            {sections.map(({ number, title }) => (
              <label
                key={number}
                title={title}
                className="cursor-pointer rounded-full px-2.5 h-8 inline-flex items-center text-[13px] font-semibold text-gray-06 bg-gray-01 has-[:checked]:bg-sub-5 has-[:checked]:text-[#962760] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-main"
              >
                <input
                  type="checkbox"
                  aria-label={title}
                  className="sr-only"
                  disabled={busy}
                  checked={selected.includes(number)}
                  onChange={() =>
                    choose(
                      selected.includes(number)
                        ? selected.filter((n) => n !== number)
                        : [...selected, number],
                    )
                  }
                />
                {labels[number - 1]}
              </label>
            ))}
          </div>
        )}
      </header>
      <div className="flex-1 overflow-y-auto overscroll-contain bg-[#f8f5f7] px-4 pb-6">
        {!options ? (
          !message && (
            <p role="status" className="py-8 text-center text-gray-06">
              설명서를 불러오고 있어요
            </p>
          )
        ) : !chosen.length ? (
          <p className="text-center text-gray-06 py-10">위에서 공유할 부분을 골라주세요.</p>
        ) : (
          <>
            <p className="text-center text-[13px] font-medium text-gray-06 py-3">
              받는 사람이 볼 내용이에요. 체크를 눌러 제외할 수 있어요.
            </p>
            <div className="rounded-[20px] bg-white border border-gray-02 px-4 shadow-[0_5px_24px_rgba(25,31,40,0.05)]">
              <SharedSections
                sections={chosen}
                control={({ number, title }) => (
                  <button
                    aria-label={title + " 제외"}
                    disabled={busy}
                    className="absolute top-4 -right-2 size-11 grid place-items-center"
                    onClick={() => choose(selected.filter((n) => n !== number))}
                  >
                    <span className="rounded-full bg-sub-4 text-white size-6 grid place-items-center">
                      <CheckIcon className="w-3" />
                    </span>
                  </button>
                )}
              />
            </div>
          </>
        )}
      </div>
      <footer className="shrink-0 border-t border-gray-02 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))]">
        {message && (
          <p role="status" className="text-center text-[13px] text-gray-07 mb-2">
            {message}
          </p>
        )}
        {ready ? (
          <div className="flex items-center mb-2 gap-3">
            <div className="flex items-center flex-1 min-w-0 rounded-xl bg-[#fff4fa] pl-3">
              <input
                aria-label="공유 링크"
                readOnly
                value={url}
                onFocus={(e) => e.target.select()}
                className="text-[14px] h-11 text-gray-07 truncate min-w-0 flex-1"
              />
              <button
                aria-label="주소 복사"
                className="grid size-11 place-items-center"
                onClick={() => send(false)}
              >
                <CopyIcon className="size-4 text-gray-07" />
              </button>
            </div>
            <button
              className="text-sm text-gray-06 font-semibold py-3"
              disabled={busy}
              onClick={remove}
            >
              링크 삭제
            </button>
          </div>
        ) : changed ? (
          <div className="flex items-center justify-between text-[13px] text-gray-06 mb-2">
            <span>저장하면 기존 링크에도 반영돼요.</span>
            <button
              disabled={busy}
              className="font-bold py-1"
              onClick={() => choose(link.selected)}
            >
              변경 취소
            </button>
          </div>
        ) : (
          <p className="text-center text-[13px] text-gray-06 mb-3 break-keep">
            링크가 있는 누구나 볼 수 있어요. 이름과 고민을 확인해 주세요.
          </p>
        )}
        <Button
          className={primary}
          disabled={!chosen.length || busy}
          onClick={() => (ready ? send(canShare) : save())}
        >
          {busy
            ? "처리 중…"
            : !chosen.length
              ? "공유할 부분을 골라주세요"
              : ready
                ? canShare
                  ? "공유하기"
                  : "링크 복사"
                : link
                  ? "공유 범위 저장"
                  : "공유 링크 만들기"}
        </Button>
      </footer>
    </main>
  );
}

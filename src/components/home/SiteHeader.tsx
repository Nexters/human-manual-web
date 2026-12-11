import { entryState } from "@/lib/google-analytics/entry";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AccountHeader from "@/components/auth/AccountHeader";
import logo from "@/assets/img/logo.png";
import { notifyHomeNavigation } from "@/lib/homeNavigation";
import { OPEN_SITE_MENU_EVENT } from "@/lib/siteMenu";
import "./home.css";

export default function SiteHeader({ account = false }: { account?: boolean }) {
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  useEffect(() => {
    const open = () => setVisible(true);
    window.addEventListener(OPEN_SITE_MENU_EVENT, open);
    return () => window.removeEventListener(OPEN_SITE_MENU_EVENT, open);
  }, []);
  useEffect(() => {
    if (visible) dialog.current?.showModal();
    else dialog.current?.close();
    if (!visible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [visible]);
  const links = [
    ["/", "홈"],
    ["/?start=1", "테스트 시작하기"],
    ["/my/results", "내 보관함"],
    ["/my/compatibilities", "친구와의 케미"],
    ["/my/premium", "프리미엄 결과"],
    ["/my/payments", "결제 내역"],
    ["/support", "문의하기"],
  ];
  const menuButton = (
    <button className="pakit-icon" aria-label="메뉴 열기" onClick={() => setVisible(true)}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
  );
  return (
    <>
      {account ? (
        <AccountHeader menu={menuButton} showAuth={false} />
      ) : (
        <header className="pakit-header">
          <Link to="/" aria-label="Pakit 홈" onClick={notifyHomeNavigation}>
            <img src={logo} alt="Pakit" />
          </Link>
          {menuButton}
        </header>
      )}
      <dialog
        ref={dialog}
        className="pakit-drawer"
        onCancel={() => setVisible(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setVisible(false);
        }}
      >
        <div className="pakit-drawer-inner">
          <div className="pakit-drawer-head">
            <Link
              to="/"
              aria-label="Pakit 홈"
              onClick={() => {
                notifyHomeNavigation();
                setVisible(false);
              }}
            >
              <img src={logo} alt="Pakit" />
            </Link>
            <button className="pakit-icon" aria-label="메뉴 닫기" onClick={() => setVisible(false)}>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <nav aria-label="전체 메뉴" className="pakit-menu-links">
            {links.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                state={to === "/?start=1" ? entryState("메뉴") : undefined}
                aria-current={location.pathname === to ? "page" : undefined}
                onClick={() => {
                  if (to === "/") notifyHomeNavigation();
                  setVisible(false);
                }}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="pakit-menu-policies">
            <Link to="/terms" onClick={() => setVisible(false)}>
              이용약관
            </Link>
            <Link to="/privacy" onClick={() => setVisible(false)}>
              개인정보처리방침
            </Link>
            <Link to="/refund-policy" onClick={() => setVisible(false)}>
              취소·환불 정책
            </Link>
          </div>
          <div className="pakit-menu-account">
            <AccountHeader showTabs={false} />
          </div>
        </div>
      </dialog>
    </>
  );
}

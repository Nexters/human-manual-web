export const OPEN_SITE_MENU_EVENT = "pakit:open-site-menu";

/** 헤더 밖(홈 본문 등)에서 햄버거 메뉴를 연다. 메뉴 안에 카카오 로그인 버튼이 있다. */
export function openSiteMenu() {
  window.dispatchEvent(new Event(OPEN_SITE_MENU_EVENT));
}

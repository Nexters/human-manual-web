/** 관계 설명서 가격. 카드와 소개 페이지가 같은 숫자를 보여주도록 한곳에 둔다. */
export const LIST_PRICE = 3900;
export const SALE_PRICE = 990;
export const DISCOUNT_PERCENT = Math.round((1 - SALE_PRICE / LIST_PRICE) * 100);

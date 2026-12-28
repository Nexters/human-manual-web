import axios from "axios";
import { apiClient } from "@/api/client";
import type { ErrorResponse } from "@/types/common";
import type {
  KakaoPayReadyInput,
  KakaoPayReadyOutput,
  MyPaymentOrder,
  MyPaymentOrdersOutput,
  RomanticReportOutput,
} from "@/types/payment";

// 기록 실패나 응답 지연이 주문 화면 이동을 막지 않게 한다.
export async function recordPersonalPurchaseClick(code: string) {
  try {
    await apiClient.post("/api/personal-reports/purchase-click", { mine_result_code: code });
  } catch {
    // 결제와 독립적인 통계 요청이다.
  }
}

interface ResultSyncOutput {
  synced: string[];
  already_synced: string[];
  rejected: string[];
}

const PAYMENT_RESULT_ERROR_CODES = new Set([
  "PAYMENT_MINE_RESULT_NOT_FOUND",
  "PAYMENT_PARTNER_RESULT_NOT_FOUND",
  "PAYMENT_MINE_RESULT_RETEST_REQUIRED",
  "PAYMENT_PARTNER_RESULT_RETEST_REQUIRED",
]);

// 서버가 생성 권리를 선점한 요청에만 AI를 호출한다. 그 사이 들어온 요청은 이 코드를 받는다.
export function isReportInProgress(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const detail = (error.response?.data as ErrorResponse | undefined)?.error;
  return detail?.code === "RELATIONSHIP_REPORT_IN_PROGRESS";
}

export function getPaymentResultErrorMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) return null;
  const detail = (error.response?.data as ErrorResponse | undefined)?.error;
  return detail && PAYMENT_RESULT_ERROR_CODES.has(detail.code) ? detail.message : null;
}

export async function syncMyResult(resultCode: string): Promise<ResultSyncOutput> {
  const response = await apiClient.post<ResultSyncOutput>("/api/auth/me/results/sync", {
    result_codes: [resultCode],
  });
  return response.data;
}

export async function prepareKakaoPayPayment(
  input: KakaoPayReadyInput,
): Promise<KakaoPayReadyOutput> {
  const response = await apiClient.post<KakaoPayReadyOutput>("/api/payments/kakaopay/ready", input);
  return response.data;
}

export async function getPaymentOrder(orderId: string): Promise<MyPaymentOrder> {
  const response = await apiClient.get<MyPaymentOrder>(
    `/api/payments/kakaopay/${encodeURIComponent(orderId)}`,
  );
  return response.data;
}

export async function getMyPayments(): Promise<MyPaymentOrdersOutput> {
  const response = await apiClient.get<MyPaymentOrdersOutput>("/api/payments/kakaopay");
  return response.data;
}

export async function generatePaidRomanticReport(orderId: string): Promise<RomanticReportOutput> {
  const response = await apiClient.post<RomanticReportOutput>(
    `/api/relationship-reports/romantic/orders/${encodeURIComponent(orderId)}`,
    undefined,
    { timeout: 180_000 },
  );
  return response.data;
}

export function startKakaoLogin(returnTo: string): void {
  const apiOrigin = new URL(
    apiClient.defaults.baseURL ?? window.location.origin,
    window.location.origin,
  );
  const loginUrl = new URL("/api/auth/kakao/login", apiOrigin);
  loginUrl.searchParams.set("return_to", returnTo);
  window.location.assign(loginUrl);
}

export function selectKakaoPayRedirectUrl(payment: KakaoPayReadyOutput): string {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent);
  return isMobile ? payment.redirect_url.mobile : payment.redirect_url.pc;
}

export async function preparePersonalPayment(code: string) {
  return (
    await apiClient.post<KakaoPayReadyOutput>("/api/payments/kakaopay/personal/ready", {
      mine_result_code: code,
    })
  ).data;
}

export interface PersonalReportOutput {
  nickname: string;
  content: string;
  created_at: string;
}

export async function fetchPersonalReport(orderId: string, poll: boolean) {
  const response = await apiClient.post<PersonalReportOutput>(
    "/api/personal-reports/orders/" + encodeURIComponent(orderId),
    undefined,
    { params: { poll } },
  );
  return response.status === 202 ? null : response.data;
}

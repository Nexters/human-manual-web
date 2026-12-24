import { apiClient } from "./client";

export type SharedSection = { number: number; title: string; body: string };
export type ReportLink = { token: string; selected: number[] };
export type ShareOptions = { sections: SharedSection[]; share: ReportLink | null };

const path = (orderId: string) =>
  `/api/relationship-reports/romantic/orders/${encodeURIComponent(orderId)}/share`;
export const getOptions = async (orderId: string) =>
  (await apiClient.get<ShareOptions>(path(orderId))).data;
export const makeLink = async (orderId: string, selected: number[]) =>
  (await apiClient.post<ReportLink>(path(orderId), { selected })).data;
export const updateLink = async (orderId: string, link: ReportLink) =>
  (await apiClient.put<ReportLink>(path(orderId), link)).data;
export const revokeLink = async (orderId: string, token: string) =>
  apiClient.delete(path(orderId), { data: { token } });
export const readLink = async (token: string) =>
  (
    await apiClient.post<{ sections: SharedSection[] }>(
      "/api/relationship-reports/shared",
      { token },
      { withCredentials: false },
    )
  ).data.sections;

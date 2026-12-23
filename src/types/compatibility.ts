import type { Gender } from "@/types/assessment";

export interface CompatibilityPersonOutput {
  nickname: string;
  noun: string;
  character_id: string;
  image_url: string;
  is_legacy: boolean;
  /** 테스트에서 성별을 묻기 전에 만들어진 결과에는 없다. */
  gender: Gender | null;
}

export interface SynergyOutput {
  score: number;
  title: string;
  description: string;
  tags: string[];
}

export interface CompatibilityDetailOutput {
  key: "distance" | "conflict" | "care" | "pace";
  score: number;
  title: string;
  label: string;
  description: string;
}

export interface CompatibilityTipOutput {
  target: "mine" | "friend";
  character_id: string;
  image_url: string;
  title: string;
  description: string;
}

export interface RelationshipTipOutput {
  title: string;
  description: string;
}

export type RelationshipReportAccessStatus =
  "LOGIN_REQUIRED" | "NOT_PURCHASED" | "PAID_PENDING_REPORT" | "READY";

export interface RelationshipReportAccessOutput {
  status: RelationshipReportAccessStatus;
  order_id: string | null;
  report_code: string | null;
}

export interface CompatibilityOutput {
  mine: CompatibilityPersonOutput;
  friend: CompatibilityPersonOutput;
  headline: string;
  description: string;
  synergy: SynergyOutput;
  details: CompatibilityDetailOutput[];
  tips: CompatibilityTipOutput[];
  relationship_tip: RelationshipTipOutput;
  relationship_report?: RelationshipReportAccessOutput;
}

export type CompatibilityArea = "distance" | "conflict" | "care" | "pace";

export interface CompatibilityRankingItemOutput {
  rank: number;
  result_code: string;
  nickname: string | null;
  result_name: string;
  noun: string;
  character_id: string;
  image_url: string;
  score: number;
  tested_at: string;
  /** 두 사람이 가장 잘 맞는 영역. 장난감 지도에서 이 친구가 놓이는 구역이다. */
  best_area: CompatibilityArea | null;
  headline?: string | null;
  preview?: string | null;
}

export interface CompatibilityRankingOutput {
  result_code: string;
  total: number;
  rankings: CompatibilityRankingItemOutput[];
}

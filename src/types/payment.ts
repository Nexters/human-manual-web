import type { RelationshipKind } from "@/lib/relationshipKind";

export type PaymentStatus = "CREATED" | "READY" | "APPROVED" | "CANCELED" | "FAILED";

export interface KakaoPayReadyInput {
  mine_result_code: string;
  partner_result_code: string;
  mine_gender: string;
  partner_gender: string;
  relationship_kind: RelationshipKind;
  /** 쓰지 않고 넘어갈 수 있는 칸이라, 비어 있으면 보내지 않는다. */
  concern?: string;
}

export interface PaymentOrder {
  order_id: string;
  product_code: string;
  product_name: string;
  status: PaymentStatus;
  amount: number;
  currency: "KRW";
  fulfillment_reference: string | null;
  created_at: string;
  approved_at: string | null;
}

export interface KakaoPayReadyOutput extends PaymentOrder {
  redirect_url: {
    app: string;
    mobile: string;
    pc: string;
  };
}

export interface MyPaymentOrder extends PaymentOrder {
  mine_result_code: string;
  partner_result_code: string | null;
  mine_gender?: string | null;
  partner_gender?: string | null;
  /** 관계를 묻기 전에 만들어진 주문에는 없다. */
  relationship_kind?: RelationshipKind | null;
}

export interface MyPaymentOrdersOutput {
  total: number;
  items: MyPaymentOrder[];
}

export interface RomanticReportOutput {
  report_code: string;
  content: string;
  created_at: string;
}

// Payments, part 1 (cash): what a courier collects, the cash they hold, and handing it to a dispatcher.
import { request } from "./http";

export type PaymentMethod = "CASH" | "ONLINE";

export interface DuePayment {
  paymentId: number;
  parcelId: number;
  trackingNumber: string;
  kind: "DELIVERY_FEE" | "COD";
  method: PaymentMethod;
  amount: number;
  currency: string;
  status: "PENDING" | "COLLECTED" | "PAID" | "FAILED";
}

export interface Collection {
  paymentId: number;
  trackingNumber: string;
  kind: "DELIVERY_FEE" | "COD";
  payer: string | null;
  amount: number;
  collectedAt: string;
}

export interface Handover {
  id: number;
  amount: number;
  receivedBy: string;
  receivedAt: string;
}

export interface CourierCash {
  cashInHand: number;
  collectedToday: number;
  handedOverToday: number;
  inHand: Collection[];
  handovers: Handover[];
}

export interface CourierCashRow {
  courierId: number;
  name: string;
  collections: number;
  cashInHand: number;
  lastHandoverAt: string | null;
}

export interface DispatcherCash {
  cashWithCouriers: number;
  receivedToday: number;
  couriers: CourierCashRow[];
}

export const paymentsApi = {
  due: () => request<DuePayment[]>("GET", "/v1/courier/payments"),
  collect: (paymentId: number) => request<DuePayment>("POST", `/v1/courier/payments/${paymentId}/collect`),
  courierCash: () => request<CourierCash>("GET", "/v1/courier/cash"),
  dispatcherCash: () => request<DispatcherCash>("GET", "/dispatcher/cash"),
  receive: (courierId: number, amount: number) =>
    request<{ remittanceId: number; amount: number }>("POST", `/dispatcher/cash/${courierId}/receive`, { amount }),
};

/** "LKR 5,120.00" */
export function money(amount: number, currency = "LKR"): string {
  return `${currency} ${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function dateTime(value: string | null): string {
  if (!value) return "Never";
  return new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}


// ---- Payments, part 3: settlements with merchants ------------------------------------------------

export interface ReadyOrder {
  orderId: number;
  trackingNumber: string;
  externalReference: string | null;
  recipientName: string | null;
  codAmount: number | null;
  deliveryFee: number;
}

export interface Settlement {
  id: number;
  orders: number;
  codTotal: number;
  feeTotal: number;
  payout: number;
  settledAt: string;
}

export interface MerchantSettlements {
  codTotal: number;
  feeTotal: number;
  payout: number;
  ready: ReadyOrder[];
  waitingForCash: number;
  history: Settlement[];
}

export interface MerchantSettlementRow {
  merchantId: number;
  businessName: string;
  orders: number;
  codTotal: number;
  feeTotal: number;
  payout: number;
  lastSettledAt: string | null;
}

export interface AdminSettlements {
  payoutTotal: number;
  merchants: MerchantSettlementRow[];
}

export const settlementsApi = {
  mine: () => request<MerchantSettlements>("GET", "/merchant/settlements"),
  overview: () => request<AdminSettlements>("GET", "/admin/settlements"),
  settle: (merchantId: number, payout: number) =>
    request<Settlement>("POST", `/admin/settlements/${merchantId}`, { payout }),
};

/** "SwiftDrop pays LKR 40,800.00" / "Merchant owes LKR 400.00" from the merchant's side. */
export function payoutLabel(payout: number): string {
  return payout >= 0 ? `SwiftDrop pays ${money(payout)}` : `Merchant owes ${money(-payout)}`;
}
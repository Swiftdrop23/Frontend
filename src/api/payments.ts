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

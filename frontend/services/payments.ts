import { apiFetch } from "@/lib/api";
import type { ApiResponse, Payment, PaymentPayload } from "@/types";

export async function getPaymentsByInvoice(
  token: string,
  invoiceId: number | string
) {
  return apiFetch<
    ApiResponse<{
      payments: Payment[];
    }>
  >(`/payments/invoice/${invoiceId}`, {
    token,
  });
}

export async function createPayment(token: string, payload: PaymentPayload) {
  return apiFetch<
    ApiResponse<{
      payment: Payment;
    }>
  >("/payments", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function deletePayment(token: string, id: number | string) {
  return apiFetch<ApiResponse>(`/payments/${id}`, {
    method: "DELETE",
    token,
  });
}
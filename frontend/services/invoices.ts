import { apiFetch } from "@/lib/api";
import type {
  ApiResponse,
  Invoice,
  InvoicePayload,
  InvoiceStatus,
} from "@/types";

export type InvoiceFilters = {
  search?: string;
  status?: string;
};

export async function getInvoices(token: string, filters: InvoiceFilters = {}) {
  const query = new URLSearchParams();

  if (filters.search?.trim()) {
    query.set("search", filters.search.trim());
  }

  if (filters.status?.trim()) {
    query.set("status", filters.status.trim());
  }

  const endpoint = query.toString()
    ? `/invoices?${query.toString()}`
    : "/invoices";

  return apiFetch<
    ApiResponse<{
      invoices: Invoice[];
    }>
  >(endpoint, {
    token,
  });
}

export async function getInvoiceById(token: string, id: number | string) {
  return apiFetch<
    ApiResponse<{
      invoice: Invoice;
    }>
  >(`/invoices/${id}`, {
    token,
  });
}

export async function createInvoice(token: string, payload: InvoicePayload) {
  return apiFetch<
    ApiResponse<{
      invoice: Invoice;
    }>
  >("/invoices", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function updateInvoice(
  token: string,
  id: number | string,
  payload: InvoicePayload
) {
  return apiFetch<
    ApiResponse<{
      invoice: Invoice;
    }>
  >(`/invoices/${id}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export async function updateInvoiceStatus(
  token: string,
  id: number | string,
  status: InvoiceStatus
) {
  return apiFetch<
    ApiResponse<{
      invoice: Invoice;
    }>
  >(`/invoices/${id}/status`, {
    method: "PATCH",
    token,
    body: {
      status,
    },
  });
}

export async function deleteInvoice(token: string, id: number | string) {
  return apiFetch<ApiResponse>(`/invoices/${id}`, {
    method: "DELETE",
    token,
  });
}
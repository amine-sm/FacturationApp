import { apiFetch } from "@/lib/api";
import type { ApiResponse, Client, ClientPayload } from "@/types";

export async function getClients(token: string, search = "") {
  const query = new URLSearchParams();

  if (search.trim()) {
    query.set("search", search.trim());
  }

  const endpoint = query.toString()
    ? `/clients?${query.toString()}`
    : "/clients";

  return apiFetch<
    ApiResponse<{
      clients: Client[];
    }>
  >(endpoint, {
    token,
  });
}

export async function getClientById(token: string, id: number | string) {
  return apiFetch<
    ApiResponse<{
      client: Client;
    }>
  >(`/clients/${id}`, {
    token,
  });
}

export async function createClient(token: string, payload: ClientPayload) {
  return apiFetch<
    ApiResponse<{
      client: Client;
    }>
  >("/clients", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function updateClient(
  token: string,
  id: number | string,
  payload: ClientPayload
) {
  return apiFetch<
    ApiResponse<{
      client: Client;
    }>
  >(`/clients/${id}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export async function deleteClient(token: string, id: number | string) {
  return apiFetch<ApiResponse>(`/clients/${id}`, {
    method: "DELETE",
    token,
  });
}
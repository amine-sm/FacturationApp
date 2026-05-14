import { apiFetch } from "@/lib/api";
import type { ApiResponse, Product, ProductPayload } from "@/types";

export async function getProducts(token: string, search = "") {
  const query = new URLSearchParams();

  if (search.trim()) {
    query.set("search", search.trim());
  }

  const endpoint = query.toString()
    ? `/products?${query.toString()}`
    : "/products";

  return apiFetch<
    ApiResponse<{
      products: Product[];
    }>
  >(endpoint, {
    token,
  });
}

export async function getProductById(token: string, id: number | string) {
  return apiFetch<
    ApiResponse<{
      product: Product;
    }>
  >(`/products/${id}`, {
    token,
  });
}

export async function createProduct(token: string, payload: ProductPayload) {
  return apiFetch<
    ApiResponse<{
      product: Product;
    }>
  >("/products", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function updateProduct(
  token: string,
  id: number | string,
  payload: ProductPayload
) {
  return apiFetch<
    ApiResponse<{
      product: Product;
    }>
  >(`/products/${id}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export async function deleteProduct(token: string, id: number | string) {
  return apiFetch<ApiResponse>(`/products/${id}`, {
    method: "DELETE",
    token,
  });
}
import { apiFetch } from "@/lib/api";
import type { Admin } from "@/types";

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
};

export type AuthResponse = {
  success: boolean;
  message: string;
  token: string;
  admin: Admin;
};

export async function loginAdmin(payload: LoginPayload) {
  return apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: payload,
  });
}

export async function registerAdmin(payload: RegisterPayload) {
  return apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: payload,
  });
}

export async function getMe(token: string) {
  return apiFetch<{
    success: boolean;
    admin: Admin;
  }>("/auth/me", {
    token,
  });
}
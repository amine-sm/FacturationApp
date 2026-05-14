export type AdminUser = {
  id: number;
  name: string;
  email: string;
};

const TOKEN_KEY = "facturation_token";
const ADMIN_KEY = "facturation_admin";

export function saveAuth(token: string, admin: AdminUser) {
  if (typeof window === "undefined") return;

  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(ADMIN_KEY, JSON.stringify(admin));
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;

  return localStorage.getItem(TOKEN_KEY);
}

export function getAdmin(): AdminUser | null {
  if (typeof window === "undefined") return null;

  const admin = localStorage.getItem(ADMIN_KEY);

  if (!admin) return null;

  try {
    return JSON.parse(admin);
  } catch {
    return null;
  }
}

export function logout() {
  if (typeof window === "undefined") return;

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ADMIN_KEY);

  window.location.href = "/login";
}

export function isAuthenticated() {
  return !!getToken();
}
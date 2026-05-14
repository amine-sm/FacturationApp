import { apiFetch } from "@/lib/api";
import type {
  ApiResponse,
  CompanySettings,
  CompanySettingsPayload,
} from "@/types";

export async function getCompanySettings(token: string) {
  return apiFetch<
    ApiResponse<{
      settings: CompanySettings;
    }>
  >("/settings/company", {
    token,
  });
}

export async function updateCompanySettings(
  token: string,
  payload: CompanySettingsPayload
) {
  return apiFetch<
    ApiResponse<{
      settings: CompanySettings;
    }>
  >("/settings/company", {
    method: "PUT",
    token,
    body: payload,
  });
}
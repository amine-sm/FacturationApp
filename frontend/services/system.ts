import { API_URL } from "@/lib/api";

export type CurrentDatabaseResponse = {
  success: boolean;
  database: {
    path: string;
    name: string;
  };
};

export async function getCurrentDatabase() {
  const response = await fetch(`${API_URL}/system/database`, {
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || "Erreur base de données");
  }

  return data as CurrentDatabaseResponse;
}

export function downloadDatabaseBackup() {
  window.location.href = `${API_URL}/system/backup`;
}

export async function selectDatabaseFile(file: File) {
  const formData = new FormData();
  formData.append("database", file);

  const response = await fetch(`${API_URL}/system/select-upload`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || "Erreur sélection base");
  }

  return data as CurrentDatabaseResponse;
}
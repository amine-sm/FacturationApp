"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  LogIn,
  Upload,
} from "lucide-react";

import {
  downloadDatabaseBackup,
  getCurrentDatabase,
  selectDatabaseFile,
} from "@/services/system";

export default function DatabasePage() {
  const [databaseName, setDatabaseName] = useState("");
  const [databasePath, setDatabasePath] = useState("");

  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCurrentDatabase() {
    setLoading(true);
    setError("");

    try {
      const data = await getCurrentDatabase();

      setDatabaseName(data.database.name);
      setDatabasePath(data.database.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur chargement DB");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCurrentDatabase();
  }, []);

  async function handleSelectFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    setSelecting(true);
    setError("");
    setSuccess("");

    try {
      const data = await selectDatabaseFile(file);

      setDatabaseName(data.database.name);
      setDatabasePath(data.database.path);
      setSuccess("Base de données sélectionnée avec succès.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur sélection DB");
    } finally {
      setSelecting(false);
      e.target.value = "";
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <section className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="bg-[#1B4F59] text-white p-8">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/15 flex items-center justify-center">
              <Database size={30} />
            </div>

            <div>
              <h1 className="text-3xl font-bold">Base de données</h1>
              <p className="text-white/70 mt-1">
                Sélectionnez ou sauvegardez votre base SQLite avant la connexion.
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {loading ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center">
              <Loader2
                size={34}
                className="animate-spin mx-auto text-[#1B4F59]"
              />
              <p className="mt-3 text-slate-500">Chargement...</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">
              <p className="text-sm font-semibold text-slate-500">
                Base active
              </p>

              <h2 className="mt-2 text-xl font-bold text-slate-900">
                {databaseName || "Aucune base sélectionnée"}
              </h2>

              <p className="mt-2 text-sm text-slate-500 break-all">
                {databasePath}
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-center gap-3">
              <AlertCircle size={20} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-green-700 flex items-center gap-3">
              <CheckCircle2 size={20} />
              <span>{success}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={downloadDatabaseBackup}
              className="h-14 rounded-2xl bg-[#FE5737] text-white font-bold flex items-center justify-center gap-3 hover:bg-[#e64c30]"
            >
              <Download size={20} />
              Télécharger backup
            </button>

            <label className="h-14 rounded-2xl bg-[#1B4F59] text-white font-bold flex items-center justify-center gap-3 hover:bg-[#163f47] cursor-pointer">
              {selecting ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Upload size={20} />
              )}
              Sélectionner une base

              <input
                type="file"
                accept=".sqlite,.db,.sqlite3"
                onChange={handleSelectFile}
                className="hidden"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Après avoir sélectionné la base, continuez vers la connexion.
            </p>

            <Link
              href="/login"
              className="h-12 px-6 rounded-2xl bg-slate-900 text-white font-bold flex items-center justify-center gap-2 hover:bg-slate-800"
            >
              <LogIn size={18} />
              Aller au login
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
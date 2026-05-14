"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, FileText, Loader2, Lock, Mail } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { saveAuth } from "@/lib/auth";
import type { Admin } from "@/types";

type LoginResponse = {
  success: boolean;
  message: string;
  token: string;
  admin: Admin;
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("admin@gmail.com");
  const [password, setPassword] = useState("123456");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const data = await apiFetch<LoginResponse>("/auth/login", {
        method: "POST",
        body: {
          email,
          password,
        },
      });

      saveAuth(data.token, data.admin);

      router.push("/admin/dashboard");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erreur de connexion";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
        <section className="hidden lg:flex flex-col justify-between bg-[#1B4F59] text-white p-10">
          <div>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-white/15 flex items-center justify-center">
                <FileText size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Facturation Pro</h1>
                <p className="text-white/70 text-sm">
                  Gestion de factures simple et rapide
                </p>
              </div>
            </div>

            <div className="mt-16">
              <h2 className="text-4xl font-bold leading-tight">
                Gérez vos clients, produits et factures dans une seule interface.
              </h2>
              <p className="mt-5 text-white/75 leading-7">
                Application web professionnelle avec Express, SQLite et Next.js.
                Après, tu pourras facilement ajouter Electron pour la version
                desktop.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-2xl font-bold">PDF</p>
              <p className="text-xs text-white/70">Factures</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-2xl font-bold">SQLite</p>
              <p className="text-xs text-white/70">Local DB</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-2xl font-bold">JWT</p>
              <p className="text-xs text-white/70">Sécurité</p>
            </div>
          </div>
        </section>

        <section className="p-8 sm:p-12">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-[#1B4F59] text-white flex items-center justify-center">
              <FileText size={26} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Facturation Pro
              </h1>
              <p className="text-sm text-slate-500">Connexion admin</p>
            </div>
          </div>

          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              Connexion admin
            </h2>
            <p className="mt-2 text-slate-500">
              Connectez-vous pour gérer vos factures.
            </p>
          </div>

          {error && (
            <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-8 space-y-5">
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Email
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-[#1B4F59]">
                <Mail size={20} className="text-slate-400" />
                <input
                  type="email"
                  className="w-full bg-transparent outline-none text-slate-900 placeholder:text-slate-400"
                  placeholder="admin@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-slate-700">
                Mot de passe
              </label>
              <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-[#1B4F59]">
                <Lock size={20} className="text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  className="w-full bg-transparent outline-none text-slate-900 placeholder:text-slate-400"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-2xl bg-[#FE5737] text-white font-semibold hover:bg-[#e64c30] transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={20} className="animate-spin" />}
              {loading ? "Connexion..." : "Se connecter"}
            </button>
          </form>

          <div className="mt-8 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-800">Compte test :</p>
            <p>Email : admin@gmail.com</p>
            <p>Mot de passe : 123456</p>
          </div>
        </section>
      </div>
    </main>
  );
}
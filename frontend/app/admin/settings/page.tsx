"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Palette,
  Save,
} from "lucide-react";

import { getToken } from "@/lib/auth";
import type { CompanySettingsPayload } from "@/types";
import {
  getCompanySettings,
  updateCompanySettings,
} from "@/services/settings";

const emptyForm: CompanySettingsPayload = {
  company_name: "",
  slogan: "",
  address: "",
  city: "",
  country: "",
  phone: "",
  email: "",
  website: "",

  rc: "",
  nif: "",
  nis: "",
  ai: "",

  bank_name: "",
  rib: "",
  iban: "",
  bic: "",

  payment_mode: "Virement",
  footer_text: "",
  logo_url: "",

  invoice_prefix: "FAC",
  invoice_color: "#333333",
  invoice_accent_color: "#FFC01E",

  site_primary_color: "#1B4F59",
  site_accent_color: "#FE5737",
  site_background_color: "#F6F8FB",
};

export default function SettingsPage() {
  const [form, setForm] = useState<CompanySettingsPayload>(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadSettings() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const data = await getCompanySettings(token);

      setForm({
        company_name: data.settings.company_name || "",
        slogan: data.settings.slogan || "",
        address: data.settings.address || "",
        city: data.settings.city || "",
        country: data.settings.country || "",
        phone: data.settings.phone || "",
        email: data.settings.email || "",
        website: data.settings.website || "",

        rc: data.settings.rc || "",
        nif: data.settings.nif || "",
        nis: data.settings.nis || "",
        ai: data.settings.ai || "",

        bank_name: data.settings.bank_name || "",
        rib: data.settings.rib || "",
        iban: data.settings.iban || "",
        bic: data.settings.bic || "",

        payment_mode: data.settings.payment_mode || "Virement",
        footer_text: data.settings.footer_text || "",
        logo_url: data.settings.logo_url || "",

        invoice_prefix: data.settings.invoice_prefix || "FAC",
        invoice_color: data.settings.invoice_color || "#333333",
        invoice_accent_color:
          data.settings.invoice_accent_color || "#FFC01E",

        site_primary_color: data.settings.site_primary_color || "#1B4F59",
        site_accent_color: data.settings.site_accent_color || "#FE5737",
        site_background_color:
          data.settings.site_background_color || "#F6F8FB",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    if (!form.company_name.trim()) {
      setError("Le nom de l'entreprise est obligatoire.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateCompanySettings(token, form);
      setSuccess("Paramètres enregistrés avec succès.");

      document.documentElement.style.setProperty(
        "--site-primary",
        form.site_primary_color
      );
      document.documentElement.style.setProperty(
        "--site-accent",
        form.site_accent_color
      );
      document.documentElement.style.setProperty(
        "--site-background",
        form.site_background_color
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center">
        <Loader2 className="animate-spin mx-auto text-[#1B4F59]" size={36} />
        <p className="mt-3 text-slate-500">Chargement des paramètres...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p
              className="text-sm font-semibold"
              style={{ color: form.site_accent_color }}
            >
              Paramètres
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Entreprise, facture & couleurs
            </h1>

            <p className="mt-2 text-slate-500">
              Modifiez les informations de l’entreprise, le contenu des factures
              et les couleurs du site.
            </p>
          </div>

          <button
            disabled={saving}
            className="h-11 px-5 rounded-2xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            style={{ backgroundColor: form.site_accent_color }}
          >
            {saving ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            Enregistrer
          </button>
        </div>
      </section>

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

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Card title="Informations entreprise">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nom de l'entreprise *"
                value={form.company_name}
                onChange={(v) => setForm({ ...form, company_name: v })}
              />

              <Input
                label="Slogan"
                value={form.slogan}
                onChange={(v) => setForm({ ...form, slogan: v })}
              />

              <Input
                label="Adresse"
                value={form.address}
                onChange={(v) => setForm({ ...form, address: v })}
              />

              <Input
                label="Ville"
                value={form.city}
                onChange={(v) => setForm({ ...form, city: v })}
              />

              <Input
                label="Pays"
                value={form.country}
                onChange={(v) => setForm({ ...form, country: v })}
              />

              <Input
                label="Téléphone"
                value={form.phone}
                onChange={(v) => setForm({ ...form, phone: v })}
              />

              <Input
                label="Email"
                value={form.email}
                onChange={(v) => setForm({ ...form, email: v })}
              />

              <Input
                label="Site web"
                value={form.website}
                onChange={(v) => setForm({ ...form, website: v })}
              />

              <Input
                label="Logo URL"
                value={form.logo_url}
                onChange={(v) => setForm({ ...form, logo_url: v })}
                className="md:col-span-2"
              />
            </div>
          </Card>

          <Card title="Informations fiscales">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="RC"
                value={form.rc}
                onChange={(v) => setForm({ ...form, rc: v })}
              />

              <Input
                label="NIF"
                value={form.nif}
                onChange={(v) => setForm({ ...form, nif: v })}
              />

              <Input
                label="NIS"
                value={form.nis}
                onChange={(v) => setForm({ ...form, nis: v })}
              />

              <Input
                label="AI"
                value={form.ai}
                onChange={(v) => setForm({ ...form, ai: v })}
              />
            </div>
          </Card>

          <Card title="Informations bancaires">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Banque"
                value={form.bank_name}
                onChange={(v) => setForm({ ...form, bank_name: v })}
              />

              <Input
                label="RIB"
                value={form.rib}
                onChange={(v) => setForm({ ...form, rib: v })}
              />

              <Input
                label="IBAN"
                value={form.iban}
                onChange={(v) => setForm({ ...form, iban: v })}
              />

              <Input
                label="BIC"
                value={form.bic}
                onChange={(v) => setForm({ ...form, bic: v })}
              />
            </div>
          </Card>

          <Card title="Texte pied de facture">
            <textarea
              value={form.footer_text}
              onChange={(e) =>
                setForm({ ...form, footer_text: e.target.value })
              }
              rows={6}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
              placeholder="Conditions de paiement, mentions légales..."
            />
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Couleurs du site">
            <div className="space-y-4">
              <ColorInput
                label="Couleur principale du site"
                value={form.site_primary_color}
                onChange={(v) =>
                  setForm({ ...form, site_primary_color: v })
                }
              />

              <ColorInput
                label="Couleur secondaire du site"
                value={form.site_accent_color}
                onChange={(v) => setForm({ ...form, site_accent_color: v })}
              />

              <ColorInput
                label="Fond du site"
                value={form.site_background_color}
                onChange={(v) =>
                  setForm({ ...form, site_background_color: v })
                }
              />
            </div>
          </Card>

          <Card title="Apparence facture">
            <div className="space-y-4">
              <Input
                label="Préfixe facture"
                value={form.invoice_prefix}
                onChange={(v) => setForm({ ...form, invoice_prefix: v })}
              />

              <ColorInput
                label="Couleur principale facture"
                value={form.invoice_color}
                onChange={(v) => setForm({ ...form, invoice_color: v })}
              />

              <ColorInput
                label="Couleur accent facture"
                value={form.invoice_accent_color}
                onChange={(v) =>
                  setForm({ ...form, invoice_accent_color: v })
                }
              />

              <Input
                label="Mode paiement"
                value={form.payment_mode}
                onChange={(v) => setForm({ ...form, payment_mode: v })}
              />
            </div>
          </Card>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div
                className="h-12 w-12 rounded-2xl text-white flex items-center justify-center"
                style={{ backgroundColor: form.site_primary_color }}
              >
                <Building2 size={24} />
              </div>

              <div>
                <p className="font-bold text-slate-900">
                  {form.company_name || "Votre entreprise"}
                </p>
                <p className="text-sm text-slate-500">
                  {form.slogan || "Slogan"}
                </p>
              </div>
            </div>

            <div
              className="mt-5 rounded-2xl p-4 text-sm"
              style={{
                backgroundColor: form.site_background_color,
                border: `1px solid ${form.site_primary_color}22`,
              }}
            >
              <p>{form.address || "Adresse"}</p>
              <p>{form.city || "Ville"}</p>
              <p>{form.country || "Pays"}</p>
              <p>{form.phone || "Téléphone"}</p>
              <p>{form.email || "Email"}</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div
                className="rounded-2xl p-4 text-white text-sm font-semibold"
                style={{ backgroundColor: form.site_primary_color }}
              >
                Principal
              </div>

              <div
                className="rounded-2xl p-4 text-white text-sm font-semibold"
                style={{ backgroundColor: form.site_accent_color }}
              >
                Secondaire
              </div>
            </div>
          </div>

          <button
            disabled={saving}
            className="w-full h-12 rounded-2xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            style={{ backgroundColor: form.site_accent_color }}
          >
            {saving ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            Enregistrer paramètres
          </button>
        </aside>
      </section>
    </form>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-semibold text-slate-700">{label}</span>

      <input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
      />
    </label>
  );
}

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">{label}</span>

      <div className="mt-2 flex items-center gap-3">
        <input
          type="color"
          value={value || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-16 rounded-xl border border-slate-200 bg-white p-1"
        />

        <input
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 outline-none focus:border-[#1B4F59]"
        />
      </div>
    </label>
  );
}
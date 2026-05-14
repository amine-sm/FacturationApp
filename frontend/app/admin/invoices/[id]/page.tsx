"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { useParams } from "next/navigation";

import { getToken } from "@/lib/auth";
import type {
  CompanySettings,
  Invoice,
  InvoiceStatus,
  PaymentPayload,
} from "@/types";
import { getInvoiceById, updateInvoiceStatus } from "@/services/invoices";
import { createPayment, deletePayment } from "@/services/payments";
import { getCompanySettings } from "@/services/settings";

const fallbackSettings: CompanySettings = {
  id: 1,

  company_name: "Facturation Pro",
  slogan: "Solutions professionnelles",
  address: "Adresse de votre entreprise",
  city: "Alger",
  country: "Algérie",
  phone: "0550 00 00 00",
  email: "contact@entreprise.com",
  website: "www.entreprise.com",

  rc: "",
  nif: "",
  nis: "",
  ai: "",

  bank_name: "Banque",
  rib: "RIB",
  iban: "IBAN",
  bic: "BIC",

  payment_mode: "Virement",
  footer_text:
    "En cas de retard de paiement, une pénalité de retard pourra être appliquée. Aucun escompte ne sera accordé en cas de paiement anticipé.",
  logo_url: "",

  invoice_prefix: "FAC",
  invoice_color: "#1B4F59",
  invoice_accent_color: "#FE5737",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function statusLabel(status: InvoiceStatus) {
  if (status === "paid") return "Payée";
  if (status === "sent") return "Envoyée";
  if (status === "cancelled") return "Annulée";
  return "Brouillon";
}

function statusClass(status: InvoiceStatus) {
  if (status === "paid") return "bg-green-50 text-green-700 border-green-200";
  if (status === "sent") return "bg-blue-50 text-blue-700 border-blue-200";
  if (status === "cancelled") return "bg-red-50 text-red-700 border-red-200";
  return "bg-slate-100 text-slate-700 border-slate-200";
}

function paymentMethodLabel(method?: string) {
  if (method === "cash") return "Espèces";
  if (method === "bank") return "Banque";
  if (method === "ccp") return "CCP";
  if (method === "baridi") return "BaridiMob";
  if (method === "cheque") return "Chèque";
  return method || "-";
}

function safeText(value?: string | null, fallback = "-") {
  const text = String(value || "").trim();
  return text || fallback;
}

function getPublicLogoUrl(logoUrl?: string | null) {
  if (!logoUrl) return "";

  if (logoUrl.startsWith("http://") || logoUrl.startsWith("https://")) {
    return logoUrl;
  }

  const backendUrl =
    process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  if (logoUrl.startsWith("/")) {
    return `${backendUrl}${logoUrl}`;
  }

  return `${backendUrl}/${logoUrl}`;
}

export default function InvoiceDetailPage() {
  const params = useParams();
  const invoiceId = String(params.id);

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [settings, setSettings] = useState<CompanySettings>(fallbackSettings);

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentNote, setPaymentNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingPayment, setSavingPayment] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState<number | null>(
    null
  );
  const [error, setError] = useState("");

  const primaryColor = settings.invoice_color || "#1B4F59";
  const accentColor = settings.invoice_accent_color || "#FE5737";

  const logoUrl = useMemo(() => {
    return getPublicLogoUrl(settings.logo_url);
  }, [settings.logo_url]);

  async function loadInvoice() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [invoiceData, settingsData] = await Promise.all([
        getInvoiceById(token, invoiceId),
        getCompanySettings(token),
      ]);

      setInvoice(invoiceData.invoice);

      setSettings({
        ...fallbackSettings,
        ...(settingsData?.settings || {}),
      });

      const remaining = Number(invoiceData.invoice.remaining_amount || 0);
      setPaymentAmount(remaining > 0 ? String(remaining) : "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  async function handleStatusChange(status: InvoiceStatus) {
    const token = getToken();

    if (!token || !invoice) return;

    setChangingStatus(true);
    setError("");

    try {
      await updateInvoiceStatus(token, invoice.id, status);
      await loadInvoice();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur statut");
    } finally {
      setChangingStatus(false);
    }
  }

  async function handleAddPayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const token = getToken();

    if (!token || !invoice) return;

    if (!paymentAmount || Number(paymentAmount) <= 0) {
      setError("Montant invalide.");
      return;
    }

    const payload: PaymentPayload = {
      invoice_id: invoice.id,
      amount: Number(paymentAmount),
      method: paymentMethod,
      payment_date: new Date().toISOString().slice(0, 10),
      note: paymentNote,
    };

    setSavingPayment(true);
    setError("");

    try {
      await createPayment(token, payload);
      setPaymentNote("");
      await loadInvoice();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur paiement");
    } finally {
      setSavingPayment(false);
    }
  }

  async function handleDeletePayment(paymentId: number) {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    const ok = window.confirm("Supprimer ce paiement ?");

    if (!ok) return;

    setDeletingPaymentId(paymentId);
    setError("");

    try {
      await deletePayment(token, paymentId);
      await loadInvoice();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur suppression paiement"
      );
    } finally {
      setDeletingPaymentId(null);
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center print:hidden shadow-sm">
        <Loader2 className="animate-spin mx-auto text-[#1B4F59]" size={36} />
        <p className="mt-3 text-slate-500">Chargement de la facture...</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="space-y-6 print:hidden">
        <Link
          href="/admin/invoices"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#1B4F59]"
        >
          <ArrowLeft size={17} />
          Retour aux factures
        </Link>

        <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm">
          <AlertCircle size={42} className="mx-auto text-red-400" />
          <p className="mt-3 text-slate-700">
            {error || "Facture introuvable."}
          </p>
        </div>
      </div>
    );
  }

  const paidAmount = Number(invoice.paid_amount || 0);
  const remainingAmount = Number(invoice.remaining_amount || 0);
  const isPaid = remainingAmount <= 0;
  const netToPay = Math.max(remainingAmount, 0);

  const companyLegalInfo = [
    settings.rc ? `RC : ${settings.rc}` : "",
    settings.nif ? `NIF : ${settings.nif}` : "",
    settings.nis ? `NIS : ${settings.nis}` : "",
    settings.ai ? `AI : ${settings.ai}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  return (
    <div className="space-y-6 print:space-y-0 print:bg-white invoice-page-print">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <Link
              href="/admin/invoices"
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#1B4F59]"
            >
              <ArrowLeft size={17} />
              Retour aux factures
            </Link>

            <p className="mt-4 text-sm font-semibold text-[#FE5737]">
              Détail facture
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold text-slate-900">
                {invoice.invoice_number}
              </h1>

              <span
                className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${statusClass(
                  invoice.status
                )}`}
              >
                {statusLabel(invoice.status)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={invoice.status}
              disabled={changingStatus}
              onChange={(e) =>
                handleStatusChange(e.target.value as InvoiceStatus)
              }
              className="h-11 rounded-2xl border border-slate-200 bg-white px-4 outline-none focus:border-[#1B4F59]"
            >
              <option value="draft">Brouillon</option>
              <option value="sent">Envoyée</option>
              <option value="paid">Payée</option>
              <option value="cancelled">Annulée</option>
            </select>

            <Link
              href={`/admin/invoices/${invoice.id}/edit`}
              className="h-11 px-5 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold flex items-center gap-2 hover:bg-slate-50"
            >
              <Pencil size={18} />
              Modifier
            </Link>

            <button
              onClick={() => window.print()}
              className="h-11 px-5 rounded-2xl text-white font-semibold flex items-center gap-2 hover:opacity-90"
              style={{ backgroundColor: primaryColor }}
            >
              <Printer size={18} />
              Imprimer
            </button>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-center gap-3 print:hidden">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6 print:block print:m-0 print:p-0 invoice-grid-print">
        <div className="xl:col-span-2 bg-white shadow-sm overflow-hidden rounded-3xl border border-slate-200 invoice-print-box">
          <div className="invoice-a4">
            <div className="invoice-header">
              <div>
                <div
                  className="invoice-logo-box"
                  style={{ backgroundColor: primaryColor }}
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={settings.company_name || "Logo"}
                      className="invoice-logo-img"
                    />
                  ) : (
                    <div className="invoice-logo-text">
                      <div className="invoice-logo-main">
                        {safeText(settings.company_name, "LOGO")
                          .slice(0, 10)
                          .toUpperCase()}
                      </div>

                      <div className="invoice-logo-sub">
                        {safeText(settings.slogan, "Votre slogan")}
                      </div>
                    </div>
                  )}
                </div>

                <div className="invoice-company">
                  <h2>{safeText(settings.company_name, "Nom entreprise")}</h2>

                  <div className="invoice-company-address">
                    <p>{safeText(settings.address, "Adresse")}</p>
                    <p>{safeText(settings.city, "Ville")}</p>
                    <p>{safeText(settings.country, "Algérie")}</p>
                  </div>

                  <div className="invoice-company-contact">
                    {settings.phone && <p>Tél. : {settings.phone}</p>}
                    {settings.email && <p>Email : {settings.email}</p>}
                    {settings.website && (
                      <p className="invoice-link">{settings.website}</p>
                    )}
                  </div>

                  {companyLegalInfo && (
                    <div className="invoice-company-contact">
                      <p>{companyLegalInfo}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="invoice-top-right">
                <div
                  className="invoice-title-box"
                  style={{
                    borderColor: primaryColor,
                    backgroundColor: `${primaryColor}12`,
                  }}
                >
                  <h1 style={{ color: primaryColor }}>FACTURE</h1>
                </div>

                <div className="invoice-meta">
                  <p>
                    <b>Référence :</b> {invoice.invoice_number}
                  </p>

                  <p>
                    <b>Statut :</b> {statusLabel(invoice.status)}
                  </p>

                  <p className="invoice-meta-date">
                    <b>Date de facturation :</b> {invoice.issue_date || "-"}
                  </p>

                  {invoice.due_date && (
                    <p>
                      <b>Date d&apos;échéance :</b> {invoice.due_date}
                    </p>
                  )}

                  <p>
                    <b>Référence client :</b> C-
                    {String(invoice.client_id || 0).padStart(6, "0")}
                  </p>
                </div>

                <div
                  className="invoice-client-box"
                  style={{ borderLeftColor: accentColor }}
                >
                  <div className="invoice-client-name">
                    {safeText(invoice.client_name, "Nom du client")}
                  </div>

                  <div className="invoice-client-address">
                    <p>{safeText(invoice.client_address, "Adresse client")}</p>
                    <p>Algérie</p>
                  </div>

                  {invoice.client_phone && (
                    <div className="invoice-client-phone">
                      Tél. : {invoice.client_phone}
                    </div>
                  )}

                  <div className="invoice-client-extra">
                    {invoice.client_email && <p>{invoice.client_email}</p>}
                    {invoice.client_nif && <p>NIF : {invoice.client_nif}</p>}
                    {invoice.client_nis && <p>NIS : {invoice.client_nis}</p>}
                    {invoice.client_rc && <p>RC : {invoice.client_rc}</p>}
                    {invoice.client_ai && <p>AI : {invoice.client_ai}</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="invoice-table-wrap">
              <table className="invoice-table">
                <thead>
                  <tr style={{ backgroundColor: primaryColor }}>
                    <th className="text-left">Description</th>
                    <th className="text-right">Prix Unit. HT</th>
                    <th className="text-right">Quantité</th>
                    <th className="text-right">Total HT</th>
                    <th className="text-right">TVA</th>
                    <th className="text-right">Total TTC</th>
                  </tr>
                </thead>

                <tbody>
                  {(invoice.items || []).map((item, index) => {
                    const quantity = Number(item.quantity || 0);
                    const unitPrice = Number(item.unit_price || 0);
                    const tva = Number(item.tva || 0);
                    const totalHT = quantity * unitPrice;
                    const tvaAmount = totalHT * (tva / 100);
                    const totalTTC = Number(item.total || totalHT + tvaAmount);

                    return (
                      <tr key={item.id || index}>
                        <td>
                          <p className="invoice-item-title">
                            {safeText(item.description, "Article")}
                          </p>
                        </td>

                        <td className="text-right">
                          {formatMoney(unitPrice)}
                        </td>

                        <td className="text-right">{quantity}</td>

                        <td className="text-right">{formatMoney(totalHT)}</td>

                        <td className="text-right">
                          <p>{tva} %</p>
                          <p className="invoice-vat-small">
                            {formatMoney(tvaAmount)}
                          </p>
                        </td>

                        <td className="text-right font-bold">
                          {formatMoney(totalTTC)}
                        </td>
                      </tr>
                    );
                  })}

                  {(invoice.items || []).length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center">
                        Aucune ligne dans cette facture.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="invoice-bottom">
              <div className="invoice-bank">
                <h3 style={{ color: primaryColor }}>Informations Bancaires</h3>

                <div className="invoice-bank-grid">
                  <p className="font-bold">Banque</p>
                  <p>{safeText(settings.bank_name)}</p>

                  <p className="font-bold">RIB</p>
                  <p>{safeText(settings.rib)}</p>

                  <p className="font-bold">IBAN</p>
                  <p>{safeText(settings.iban)}</p>

                  <p className="font-bold">BIC</p>
                  <p>{safeText(settings.bic)}</p>
                </div>

                <div className="invoice-notes">
                  <p className="font-bold">Mode de paiement :</p>
                  <p>{safeText(settings.payment_mode, "Virement")}</p>
                </div>
              </div>

              <div className="invoice-total-box">
                <div className="invoice-total-section">
                  <div className="invoice-total-line invoice-total-title">
                    <span>Sous-total HT</span>
                    <span>{formatMoney(invoice.subtotal)}</span>
                  </div>

                  <div className="invoice-total-line invoice-total-title">
                    <span>TVA</span>
                    <span>{formatMoney(invoice.tva_total)}</span>
                  </div>

                  <div className="invoice-total-line invoice-total-title">
                    <span>Remise</span>
                    <span>- {formatMoney(invoice.discount)}</span>
                  </div>

                  <div className="invoice-total-line invoice-total-title">
                    <span>Total TTC</span>
                    <span>{formatMoney(invoice.total)}</span>
                  </div>
                </div>

                {paidAmount > 0 && (
                  <div className="invoice-total-section">
                    <div className="invoice-total-line">
                      <span>Montant payé</span>
                      <span>{formatMoney(paidAmount)}</span>
                    </div>
                  </div>
                )}

                <div
                  className="invoice-total-section"
                  style={{
                    backgroundColor: `${accentColor}12`,
                  }}
                >
                  <div className="invoice-total-line invoice-net">
                    <span>Net à payer</span>
                    <span style={{ color: accentColor }}>
                      {formatMoney(netToPay)}
                    </span>
                  </div>
                </div>

                <div className="invoice-total-section invoice-small-section">
                  <div className="invoice-total-line">
                    <span>Date d&apos;échéance</span>
                    <span>{invoice.due_date || "-"}</span>
                  </div>
                </div>

                <p className="invoice-service-type">Prestation de service</p>
              </div>
            </div>

            {invoice.notes && (
              <div className="invoice-notes">
                <p className="font-bold">Notes :</p>
                <p>{invoice.notes}</p>
              </div>
            )}

            <div className="invoice-footer">
              {companyLegalInfo && <p>{companyLegalInfo}</p>}

              <p>
                {safeText(
                  settings.footer_text,
                  "Aucun escompte ne sera accordé en cas de paiement anticipé."
                )}
              </p>

              <div className="invoice-footer-bottom">
                <div
                  className="invoice-made-with"
                  style={{ backgroundColor: primaryColor }}
                >
                  créé avec <span>{safeText(settings.company_name)}</span>
                </div>

                <div className="invoice-page-number">
                  <p>{invoice.invoice_number}</p>
                  <p>1 sur 1</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-6 print:hidden">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Paiement</h2>

            <div className="mt-5 space-y-3">
              <SummaryRow label="Total" value={formatMoney(invoice.total)} />

              <SummaryRow
                label="Payé"
                value={formatMoney(invoice.paid_amount || 0)}
              />

              <SummaryRow
                label="Reste"
                value={formatMoney(invoice.remaining_amount || 0)}
              />
            </div>

            {isPaid && (
              <div className="mt-5 rounded-2xl bg-green-50 text-green-700 p-4 flex items-center gap-3">
                <CheckCircle2 size={20} />
                <span className="font-semibold">Facture payée</span>
              </div>
            )}

            <form onSubmit={handleAddPayment} className="mt-6 space-y-4">
              <Input
                label="Montant"
                type="number"
                value={paymentAmount}
                onChange={setPaymentAmount}
              />

              <label className="block">
                <span className="text-sm font-semibold text-slate-700">
                  Méthode
                </span>

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
                >
                  <option value="cash">Espèces</option>
                  <option value="bank">Banque</option>
                  <option value="ccp">CCP</option>
                  <option value="baridi">BaridiMob</option>
                  <option value="cheque">Chèque</option>
                </select>
              </label>

              <Input
                label="Note"
                value={paymentNote}
                onChange={setPaymentNote}
              />

              <button
                disabled={savingPayment}
                className="w-full h-11 rounded-2xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60 hover:opacity-90"
                style={{ backgroundColor: accentColor }}
              >
                {savingPayment ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Plus size={18} />
                )}
                Ajouter paiement
              </button>
            </form>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              Historique paiements
            </h2>

            <div className="mt-5 space-y-3">
              {(invoice.payments || []).length === 0 ? (
                <p className="text-sm text-slate-500">Aucun paiement.</p>
              ) : (
                (invoice.payments || []).map((payment) => (
                  <div
                    key={payment.id}
                    className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {formatMoney(payment.amount)}
                      </p>

                      <p className="text-xs text-slate-500">
                        {payment.payment_date} -{" "}
                        {paymentMethodLabel(payment.method)}
                      </p>

                      {payment.note && (
                        <p className="text-xs text-slate-500 mt-1">
                          {payment.note}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => handleDeletePayment(payment.id)}
                      disabled={deletingPaymentId === payment.id}
                      className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center disabled:opacity-50 hover:bg-red-100"
                    >
                      {deletingPaymentId === payment.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-bold text-slate-900 text-right">{value}</span>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">{label}</span>

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
      />
    </label>
  );
}
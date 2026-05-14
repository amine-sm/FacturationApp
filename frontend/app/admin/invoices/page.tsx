"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  Eye,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";

import { getToken } from "@/lib/auth";
import type { Invoice } from "@/types";
import { deleteInvoice, getInvoices } from "@/services/invoices";
import { filterInvoicesByDate } from "@/services/analytics";

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function statusLabel(status: Invoice["status"]) {
  if (status === "paid") return "Payée";
  if (status === "sent") return "Envoyée";
  if (status === "cancelled") return "Annulée";
  return "Brouillon";
}

function statusClass(status: Invoice["status"]) {
  if (status === "paid") return "bg-green-50 text-green-700";
  if (status === "sent") return "bg-blue-50 text-blue-700";
  if (status === "cancelled") return "bg-red-50 text-red-700";
  return "bg-slate-100 text-slate-700";
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function loadInvoices() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await getInvoices(token, {
        search,
        status,
      });

      setInvoices(data.invoices || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInvoices();
  }, []);

  const filteredInvoices = useMemo(() => {
    return filterInvoicesByDate(invoices, {
      dateFrom,
      dateTo,
    });
  }, [invoices, dateFrom, dateTo]);

  async function handleDelete(invoice: Invoice) {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    const ok = window.confirm(
      `Voulez-vous vraiment supprimer la facture ${invoice.invoice_number} ?`
    );

    if (!ok) return;

    setDeletingId(invoice.id);
    setError("");

    try {
      await deleteInvoice(token, invoice.id);
      await loadInvoices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur suppression");
    } finally {
      setDeletingId(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setStatus("");
    setDateFrom("");
    setDateTo("");

    setTimeout(() => {
      loadInvoices();
    }, 0);
  }

  function filterToday() {
    const today = todayDate();
    setDateFrom(today);
    setDateTo(today);
  }

  const totalAmount = filteredInvoices.reduce(
    (sum, invoice) => sum + Number(invoice.total || 0),
    0
  );

  const paidAmount = filteredInvoices
    .filter((invoice) => invoice.status === "paid")
    .reduce((sum, invoice) => sum + Number(invoice.total || 0), 0);

  const unpaidCount = filteredInvoices.filter(
    (invoice) => invoice.status !== "paid" && invoice.status !== "cancelled"
  ).length;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-[#FE5737]">
              Gestion factures
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Factures
            </h1>

            <p className="mt-2 text-slate-500">
              Liste, recherche, filtrage par date et suppression des factures.
            </p>
          </div>

          <Link
            href="/admin/invoices/new"
            className="h-11 px-5 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#e64c30]"
          >
            <Plus size={18} />
            Nouvelle facture
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          title="Total factures"
          value={filteredInvoices.length}
          detail={formatMoney(totalAmount)}
        />

        <StatCard
          title="Factures payées"
          value={
            filteredInvoices.filter((invoice) => invoice.status === "paid")
              .length
          }
          detail={formatMoney(paidAmount)}
        />

        <StatCard title="Non payées" value={unpaidCount} detail="À suivre" />
      </section>

      <section className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_200px_170px_170px_auto_auto] gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Search size={20} className="text-slate-400" />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadInvoices();
              }}
              placeholder="Rechercher par numéro, client, téléphone..."
              className="bg-transparent outline-none w-full text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none text-slate-700"
          >
            <option value="">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="sent">Envoyée</option>
            <option value="paid">Payée</option>
            <option value="cancelled">Annulée</option>
          </select>

          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <CalendarDays size={18} className="text-slate-400" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="bg-transparent outline-none w-full text-slate-700"
              title="Date début"
            />
          </label>

          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <CalendarDays size={18} className="text-slate-400" />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="bg-transparent outline-none w-full text-slate-700"
              title="Date fin"
            />
          </label>

          <button
            onClick={loadInvoices}
            className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw size={18} />
            Actualiser
          </button>

          <button
            onClick={resetFilters}
            className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <RotateCcw size={18} />
            Reset
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={filterToday}
            className="h-9 px-4 rounded-xl bg-[#1B4F59] text-white text-sm font-semibold hover:bg-[#163f47]"
          >
            Aujourd’hui
          </button>

          <button
            onClick={() => {
              const now = new Date();
              const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
                .toISOString()
                .slice(0, 10);
              const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
                .toISOString()
                .slice(0, 10);

              setDateFrom(firstDay);
              setDateTo(lastDay);
            }}
            className="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
          >
            Ce mois
          </button>

          <button
            onClick={() => {
              const now = new Date();
              const firstDay = new Date(now.getFullYear(), 0, 1)
                .toISOString()
                .slice(0, 10);
              const lastDay = new Date(now.getFullYear(), 11, 31)
                .toISOString()
                .slice(0, 10);

              setDateFrom(firstDay);
              setDateTo(lastDay);
            }}
            className="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
          >
            Cette année
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="animate-spin mx-auto text-[#1B4F59]" size={36} />
            <p className="mt-3 text-slate-500">Chargement des factures...</p>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={46} className="mx-auto text-slate-300" />
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              Aucune facture
            </h3>
            <p className="mt-2 text-slate-500">
              Aucune facture ne correspond aux filtres sélectionnés.
            </p>

            <Link
              href="/admin/invoices/new"
              className="mt-5 inline-flex h-11 px-5 rounded-2xl bg-[#FE5737] text-white font-semibold items-center justify-center gap-2 hover:bg-[#e64c30]"
            >
              <Plus size={18} />
              Nouvelle facture
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-500">
                  <th className="p-4">Numéro</th>
                  <th className="p-4">Client</th>
                  <th className="p-4">Téléphone</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredInvoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="p-4">
                      <div>
                        <p className="font-bold text-slate-900">
                          {invoice.invoice_number}
                        </p>
                        <p className="text-xs text-slate-400">
                          ID #{invoice.id}
                        </p>
                      </div>
                    </td>

                    <td className="p-4 text-slate-700 font-semibold">
                      {invoice.client_name || "-"}
                    </td>

                    <td className="p-4 text-slate-600">
                      {invoice.client_phone || "-"}
                    </td>

                    <td className="p-4 text-slate-600">
                      {invoice.issue_date || "-"}
                    </td>

                    <td className="p-4 font-bold text-slate-900">
                      {formatMoney(invoice.total)}
                    </td>

                    <td className="p-4">
                      <span
                        className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${statusClass(
                          invoice.status
                        )}`}
                      >
                        {statusLabel(invoice.status)}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/invoices/${invoice.id}`}
                          className="h-9 w-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center hover:bg-blue-100"
                          title="Voir facture"
                        >
                          <Eye size={17} />
                        </Link>

                        <button
                          onClick={() => handleDelete(invoice)}
                          disabled={deletingId === invoice.id}
                          className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center hover:bg-red-100 disabled:opacity-50"
                          title="Supprimer facture"
                        >
                          {deletingId === invoice.id ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Trash2 size={17} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  detail,
}: {
  title: string;
  value: number;
  detail: string;
}) {
  return (
    <div className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-sm font-semibold text-[#FE5737]">{detail}</p>
    </div>
  );
}
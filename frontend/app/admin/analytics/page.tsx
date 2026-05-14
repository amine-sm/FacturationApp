
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Package,
  RefreshCw,
  RotateCcw,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";

import { getToken } from "@/lib/auth";
import type { Client, Invoice, Product } from "@/types";
import { getClients } from "@/services/clients";
import { getProducts } from "@/services/products";
import { getInvoices } from "@/services/invoices";

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function getInvoiceDate(invoice: Invoice) {
  return invoice.issue_date || invoice.created_at || "";
}

function filterInvoicesByDate(
  invoices: Invoice[],
  dateFrom: string,
  dateTo: string
) {
  if (!dateFrom && !dateTo) return invoices;

  return invoices.filter((invoice) => {
    const invoiceDate = getInvoiceDate(invoice).slice(0, 10);

    if (!invoiceDate) return false;

    if (dateFrom && invoiceDate < dateFrom) {
      return false;
    }

    if (dateTo && invoiceDate > dateTo) {
      return false;
    }

    return true;
  });
}

function getMonthLabel(dateValue?: string) {
  if (!dateValue) return "Sans date";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return dateValue.slice(0, 7) || "Sans date";
  }

  return date.toLocaleDateString("fr-FR", {
    month: "short",
    year: "numeric",
  });
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function getCurrentMonthRange() {
  const now = new Date();

  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .slice(0, 10);

  return {
    firstDay,
    lastDay,
  };
}

function getCurrentYearRange() {
  const now = new Date();

  return {
    firstDay: new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10),
    lastDay: new Date(now.getFullYear(), 11, 31).toISOString().slice(0, 10),
  };
}

export default function AnalyticsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAnalytics() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [clientsData, productsData, invoicesData] = await Promise.all([
        getClients(token),
        getProducts(token),
        getInvoices(token),
      ]);

      setClients(clientsData.clients || []);
      setProducts(productsData.products || []);
      setInvoices(invoicesData.invoices || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  const filteredInvoices = useMemo(() => {
    return filterInvoicesByDate(invoices, dateFrom, dateTo);
  }, [invoices, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const paidInvoices = filteredInvoices.filter(
      (invoice) => invoice.status === "paid"
    );

    const sentInvoices = filteredInvoices.filter(
      (invoice) => invoice.status === "sent"
    );

    const draftInvoices = filteredInvoices.filter(
      (invoice) => invoice.status === "draft"
    );

    const cancelledInvoices = filteredInvoices.filter(
      (invoice) => invoice.status === "cancelled"
    );

    const unpaidInvoices = filteredInvoices.filter(
      (invoice) => invoice.status !== "paid" && invoice.status !== "cancelled"
    );

    const totalRevenue = paidInvoices.reduce(
      (sum, invoice) => sum + Number(invoice.total || 0),
      0
    );

    const totalInvoicesAmount = filteredInvoices.reduce(
      (sum, invoice) => sum + Number(invoice.total || 0),
      0
    );

    const unpaidAmount = unpaidInvoices.reduce(
      (sum, invoice) => sum + Number(invoice.total || 0),
      0
    );

    const averageInvoice =
      filteredInvoices.length > 0
        ? totalInvoicesAmount / filteredInvoices.length
        : 0;

    return {
      totalClients: clients.length,
      totalProducts: products.length,
      totalInvoices: filteredInvoices.length,

      paidInvoices: paidInvoices.length,
      sentInvoices: sentInvoices.length,
      draftInvoices: draftInvoices.length,
      cancelledInvoices: cancelledInvoices.length,
      unpaidInvoices: unpaidInvoices.length,

      totalRevenue,
      totalInvoicesAmount,
      unpaidAmount,
      averageInvoice,
    };
  }, [clients, products, filteredInvoices]);

  const monthlyRevenue = useMemo(() => {
    const map = new Map<string, number>();

    filteredInvoices
      .filter((invoice) => invoice.status === "paid")
      .forEach((invoice) => {
        const key = getMonthLabel(invoice.issue_date || invoice.created_at);
        const current = map.get(key) || 0;
        map.set(key, current + Number(invoice.total || 0));
      });

    return Array.from(map.entries()).map(([month, total]) => ({
      month,
      total,
    }));
  }, [filteredInvoices]);

  const statusStats = useMemo(() => {
    return [
      {
        label: "Payées",
        value: stats.paidInvoices,
        amount: stats.totalRevenue,
        icon: CheckCircle2,
        className: "bg-green-50 text-green-700 border-green-100",
        barClass: "bg-green-500",
      },
      {
        label: "Envoyées",
        value: stats.sentInvoices,
        amount: filteredInvoices
          .filter((invoice) => invoice.status === "sent")
          .reduce((sum, invoice) => sum + Number(invoice.total || 0), 0),
        icon: Clock,
        className: "bg-blue-50 text-blue-700 border-blue-100",
        barClass: "bg-blue-500",
      },
      {
        label: "Brouillons",
        value: stats.draftInvoices,
        amount: filteredInvoices
          .filter((invoice) => invoice.status === "draft")
          .reduce((sum, invoice) => sum + Number(invoice.total || 0), 0),
        icon: FileText,
        className: "bg-slate-50 text-slate-700 border-slate-100",
        barClass: "bg-slate-500",
      },
      {
        label: "Annulées",
        value: stats.cancelledInvoices,
        amount: filteredInvoices
          .filter((invoice) => invoice.status === "cancelled")
          .reduce((sum, invoice) => sum + Number(invoice.total || 0), 0),
        icon: XCircle,
        className: "bg-red-50 text-red-700 border-red-100",
        barClass: "bg-red-500",
      },
    ];
  }, [stats, filteredInvoices]);

  const maxMonthlyRevenue = Math.max(
    ...monthlyRevenue.map((item) => item.total),
    1
  );

  const maxStatusCount = Math.max(...statusStats.map((item) => item.value), 1);

  const topInvoices = useMemo(() => {
    return [...filteredInvoices]
      .sort((a, b) => Number(b.total || 0) - Number(a.total || 0))
      .slice(0, 5);
  }, [filteredInvoices]);

  const mainCards = [
    {
      label: "Chiffre payé",
      value: formatMoney(stats.totalRevenue),
      detail: `${stats.paidInvoices} facture(s) payée(s)`,
      icon: Wallet,
      className: "bg-green-50 text-green-700",
    },
    {
      label: "Montant non payé",
      value: formatMoney(stats.unpaidAmount),
      detail: `${stats.unpaidInvoices} facture(s) à suivre`,
      icon: Clock,
      className: "bg-orange-50 text-orange-700",
    },
    {
      label: "Total factures",
      value: stats.totalInvoices,
      detail: formatMoney(stats.totalInvoicesAmount),
      icon: FileText,
      className: "bg-blue-50 text-blue-700",
    },
    {
      label: "Facture moyenne",
      value: formatMoney(stats.averageInvoice),
      detail: "Moyenne selon filtre",
      icon: TrendingUp,
      className: "bg-purple-50 text-purple-700",
    },
  ];

  function resetDateFilters() {
    setDateFrom("");
    setDateTo("");
  }

  function filterToday() {
    const today = todayDate();
    setDateFrom(today);
    setDateTo(today);
  }

  function filterThisMonth() {
    const range = getCurrentMonthRange();
    setDateFrom(range.firstDay);
    setDateTo(range.lastDay);
  }

  function filterThisYear() {
    const range = getCurrentYearRange();
    setDateFrom(range.firstDay);
    setDateTo(range.lastDay);
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-[#FE5737]">
              Statistiques
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Analytics
            </h1>

            <p className="mt-2 text-slate-500">
              Suivez vos clients, produits, factures et paiements avec filtrage
              par date.
            </p>
          </div>

          <button
            onClick={loadAnalytics}
            className="h-11 px-5 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw size={18} />
            Actualiser
          </button>
        </div>
      </section>

      <section className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_180px_180px_auto] gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Filtrer les statistiques
            </p>
            <p className="text-sm text-slate-500">
              Les cartes, graphiques et top factures seront recalculés selon la
              période.
            </p>
          </div>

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
            onClick={resetDateFilters}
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
            onClick={filterThisMonth}
            className="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
          >
            Ce mois
          </button>

          <button
            onClick={filterThisYear}
            className="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200"
          >
            Cette année
          </button>

          {(dateFrom || dateTo) && (
            <div className="h-9 px-4 rounded-xl bg-orange-50 text-orange-700 text-sm font-semibold flex items-center">
              Période : {dateFrom || "..."} → {dateTo || "..."}
            </div>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm">
          <Loader2 className="animate-spin mx-auto text-[#1B4F59]" size={36} />
          <p className="mt-3 text-slate-500">Chargement des statistiques...</p>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {mainCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  key={card.label}
                  className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-500">{card.label}</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">
                        {card.value}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-[#FE5737]">
                        {card.detail}
                      </p>
                    </div>

                    <div
                      className={`h-12 w-12 rounded-2xl flex items-center justify-center ${card.className}`}
                    >
                      <Icon size={24} />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <SmallCard
              label="Clients"
              value={stats.totalClients}
              icon={<Users size={24} />}
            />

            <SmallCard
              label="Produits / Services"
              value={stats.totalProducts}
              icon={<Package size={24} />}
            />

            <SmallCard
              label="Factures filtrées"
              value={stats.totalInvoices}
              icon={<FileText size={24} />}
            />
          </section>

          <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-[#1B4F59] text-white flex items-center justify-center">
                  <BarChart3 size={24} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Chiffre d’affaires par mois
                  </h2>
                  <p className="text-sm text-slate-500">
                    Basé uniquement sur les factures payées dans la période.
                  </p>
                </div>
              </div>

              {monthlyRevenue.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-10 text-center text-slate-500">
                  Aucune facture payée dans cette période.
                </div>
              ) : (
                <div className="space-y-5">
                  {monthlyRevenue.map((item) => {
                    const percent = Math.max(
                      8,
                      Math.round((item.total / maxMonthlyRevenue) * 100)
                    );

                    return (
                      <div key={item.month}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-bold text-slate-700">
                            {item.month}
                          </span>
                          <span className="text-sm font-bold text-slate-900">
                            {formatMoney(item.total)}
                          </span>
                        </div>

                        <div className="h-4 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#FE5737]"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900">
                Répartition statuts
              </h2>
              <p className="text-sm text-slate-500">
                Nombre de factures par statut dans la période.
              </p>

              <div className="mt-6 space-y-5">
                {statusStats.map((item) => {
                  const Icon = item.icon;
                  const percent =
                    item.value === 0
                      ? 0
                      : Math.max(
                          8,
                          Math.round((item.value / maxStatusCount) * 100)
                        );

                  return (
                    <div key={item.label}>
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-10 w-10 rounded-2xl border flex items-center justify-center ${item.className}`}
                          >
                            <Icon size={20} />
                          </div>

                          <div>
                            <p className="font-bold text-slate-900">
                              {item.label}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatMoney(item.amount)}
                            </p>
                          </div>
                        </div>

                        <span className="font-black text-slate-900">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.barClass}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Top factures
                  </h2>
                  <p className="text-sm text-slate-500">
                    Les plus grandes factures dans la période sélectionnée.
                  </p>
                </div>
              </div>

              {topInvoices.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-10 text-center text-slate-500">
                  Aucune facture disponible dans cette période.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-slate-500">
                        <th className="py-3 pr-4">Facture</th>
                        <th className="py-3 pr-4">Client</th>
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 pr-4">Statut</th>
                        <th className="py-3 pr-4 text-right">Montant</th>
                      </tr>
                    </thead>

                    <tbody>
                      {topInvoices.map((invoice) => (
                        <tr
                          key={invoice.id}
                          className="border-b border-slate-100 last:border-0"
                        >
                          <td className="py-4 pr-4 font-bold text-slate-900">
                            {invoice.invoice_number}
                          </td>

                          <td className="py-4 pr-4 text-slate-600">
                            {invoice.client_name || "-"}
                          </td>

                          <td className="py-4 pr-4 text-slate-600">
                            {invoice.issue_date || "-"}
                          </td>

                          <td className="py-4 pr-4">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                                invoice.status === "paid"
                                  ? "bg-green-50 text-green-700"
                                  : invoice.status === "sent"
                                  ? "bg-blue-50 text-blue-700"
                                  : invoice.status === "cancelled"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {invoice.status === "paid"
                                ? "Payée"
                                : invoice.status === "sent"
                                ? "Envoyée"
                                : invoice.status === "cancelled"
                                ? "Annulée"
                                : "Brouillon"}
                            </span>
                          </td>

                          <td className="py-4 pr-4 text-right font-black text-slate-900">
                            {formatMoney(invoice.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-[#1B4F59] text-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Résumé rapide</h2>

              <div className="mt-6 space-y-4">
                <QuickLine
                  label="Factures payées"
                  value={String(stats.paidInvoices)}
                />
                <QuickLine
                  label="Factures envoyées"
                  value={String(stats.sentInvoices)}
                />
                <QuickLine
                  label="Brouillons"
                  value={String(stats.draftInvoices)}
                />
                <QuickLine
                  label="Annulées"
                  value={String(stats.cancelledInvoices)}
                />
              </div>

              <div className="mt-6 rounded-2xl bg-white/10 p-4">
                <p className="text-sm text-white/70">Performance</p>
                <p className="mt-2 text-2xl font-black">
                  {stats.totalInvoices > 0
                    ? `${Math.round(
                        (stats.paidInvoices / stats.totalInvoices) * 100
                      )}%`
                    : "0%"}
                </p>
                <p className="text-sm text-white/70">
                  Taux des factures payées dans la période
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SmallCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{value}</p>
        </div>

        <div className="h-12 w-12 rounded-2xl bg-slate-100 text-[#1B4F59] flex items-center justify-center">
          {icon}
        </div>
      </div>
    </div>
  );
}

function QuickLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center border-b border-white/10 pb-3">
      <span className="text-white/75">{label}</span>
      <span className="font-black">{value}</span>
    </div>
  );
}
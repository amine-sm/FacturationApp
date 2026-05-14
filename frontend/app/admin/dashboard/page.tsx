"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Package,
  Plus,
  RefreshCw,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { Client, Invoice, Product } from "@/types";

type ClientsResponse = {
  success: boolean;
  clients: Client[];
};

type ProductsResponse = {
  success: boolean;
  products: Product[];
};

type InvoicesResponse = {
  success: boolean;
  invoices: Invoice[];
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export default function DashboardPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    const token = getToken();

    if (!token) return;

    setLoading(true);
    setError("");

    try {
      const [clientsData, productsData, invoicesData] = await Promise.all([
        apiFetch<ClientsResponse>("/clients", { token }),
        apiFetch<ProductsResponse>("/products", { token }),
        apiFetch<InvoicesResponse>("/invoices", { token }),
      ]);

      setClients(clientsData.clients || []);
      setProducts(productsData.products || []);
      setInvoices(invoicesData.invoices || []);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erreur de chargement";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const totalRevenue = invoices
    .filter((invoice) => invoice.status === "paid")
    .reduce((sum, invoice) => sum + Number(invoice.total || 0), 0);

  const unpaidInvoices = invoices.filter(
    (invoice) => invoice.status !== "paid" && invoice.status !== "cancelled"
  );

  const paidInvoices = invoices.filter((invoice) => invoice.status === "paid");

  const stats = [
    {
      label: "Clients",
      value: clients.length,
      icon: Users,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Produits / Services",
      value: products.length,
      icon: Package,
      color: "bg-purple-50 text-purple-700",
    },
    {
      label: "Factures",
      value: invoices.length,
      icon: FileText,
      color: "bg-orange-50 text-orange-700",
    },
    {
      label: "Chiffre payé",
      value: formatMoney(totalRevenue),
      icon: Wallet,
      color: "bg-green-50 text-green-700",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-[#FE5737]">
              Tableau de bord
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Bienvenue dans Facturation Pro
            </h1>
            <p className="mt-2 text-slate-500">
              Gérez vos clients, produits, factures et paiements depuis une
              seule interface.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={loadDashboard}
              className="h-11 px-4 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold flex items-center gap-2 hover:bg-slate-50"
            >
              <RefreshCw size={18} />
              Actualiser
            </button>

            <Link
              href="/admin/invoices/new"
              className="h-11 px-4 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center gap-2 hover:bg-[#e64c30]"
            >
              <Plus size={18} />
              Nouvelle facture
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-center gap-3">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center">
          <div className="h-12 w-12 border-4 border-[#1B4F59] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-slate-500">Chargement des données...</p>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">{stat.label}</p>
                      <p className="mt-2 text-2xl font-bold text-slate-900">
                        {stat.value}
                      </p>
                    </div>

                    <div
                      className={`h-12 w-12 rounded-2xl flex items-center justify-center ${stat.color}`}
                    >
                      <Icon size={24} />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Dernières factures
                  </h2>
                  <p className="text-sm text-slate-500">
                    Les factures les plus récentes
                  </p>
                </div>

                <Link
                  href="/admin/invoices"
                  className="text-sm font-semibold text-[#FE5737]"
                >
                  Voir tout
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-3 pr-4">Numéro</th>
                      <th className="py-3 pr-4">Client</th>
                      <th className="py-3 pr-4">Total</th>
                      <th className="py-3 pr-4">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.slice(0, 6).map((invoice) => (
                      <tr
                        key={invoice.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="py-4 pr-4 font-semibold text-slate-900">
                          {invoice.invoice_number}
                        </td>
                        <td className="py-4 pr-4 text-slate-600">
                          {invoice.client_name || "Client"}
                        </td>
                        <td className="py-4 pr-4 font-semibold text-slate-900">
                          {formatMoney(invoice.total)}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                              invoice.status === "paid"
                                ? "bg-green-50 text-green-700"
                                : invoice.status === "cancelled"
                                ? "bg-red-50 text-red-700"
                                : invoice.status === "sent"
                                ? "bg-blue-50 text-blue-700"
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
                      </tr>
                    ))}

                    {invoices.length === 0 && (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-10 text-center text-slate-500"
                        >
                          Aucune facture pour le moment.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-slate-900">
                Résumé paiement
              </h2>
              <p className="text-sm text-slate-500">
                État rapide des factures
              </p>

              <div className="mt-6 space-y-4">
                <div className="rounded-2xl bg-green-50 p-4 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <p className="font-bold text-green-800">
                      {paidInvoices.length} payée(s)
                    </p>
                    <p className="text-sm text-green-700">
                      {formatMoney(totalRevenue)}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-orange-50 p-4 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center">
                    <AlertCircle size={22} />
                  </div>
                  <div>
                    <p className="font-bold text-orange-800">
                      {unpaidInvoices.length} non payée(s)
                    </p>
                    <p className="text-sm text-orange-700">
                      À suivre avec les clients
                    </p>
                  </div>
                </div>
              </div>

              <Link
                href="/admin/invoices/new"
                className="mt-6 h-12 rounded-2xl bg-[#1B4F59] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#163f47]"
              >
                <Plus size={18} />
                Créer une facture
              </Link>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";

import { getToken } from "@/lib/auth";
import type { Client, InvoiceItem, InvoiceStatus, Product } from "@/types";
import { getClients } from "@/services/clients";
import { getProducts } from "@/services/products";
import { getInvoiceById, updateInvoice } from "@/services/invoices";

type FormItem = {
  product_id: string;
  description: string;
  quantity: string;
  unit_price: string;
  tva: string;
};

const emptyItem: FormItem = {
  product_id: "",
  description: "",
  quantity: "1",
  unit_price: "0",
  tva: "19",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export default function EditInvoicePage() {
  const router = useRouter();
  const params = useParams();
  const invoiceId = String(params.id);

  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [clientId, setClientId] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>("sent");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<FormItem[]>([{ ...emptyItem }]);

  const [invoiceNumber, setInvoiceNumber] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadData() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [clientsData, productsData, invoiceData] = await Promise.all([
        getClients(token),
        getProducts(token),
        getInvoiceById(token, invoiceId),
      ]);

      const invoice = invoiceData.invoice;

      setClients(clientsData.clients || []);
      setProducts(productsData.products || []);

      setInvoiceNumber(invoice.invoice_number || "");
      setClientId(String(invoice.client_id || ""));
      setStatus(invoice.status || "sent");
      setIssueDate(invoice.issue_date || "");
      setDueDate(invoice.due_date || "");
      setDiscount(String(invoice.discount || 0));
      setNotes(invoice.notes || "");

      const mappedItems: FormItem[] =
        invoice.items && invoice.items.length > 0
          ? invoice.items.map((item) => ({
              product_id: item.product_id ? String(item.product_id) : "",
              description: item.description || "",
              quantity: String(item.quantity || 1),
              unit_price: String(item.unit_price || 0),
              tva: String(item.tva || 0),
            }))
          : [{ ...emptyItem }];

      setItems(mappedItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [invoiceId]);

  function updateItem(index: number, field: keyof FormItem, value: string) {
    const nextItems = [...items];

    nextItems[index] = {
      ...nextItems[index],
      [field]: value,
    };

    setItems(nextItems);
  }

  function handleProductChange(index: number, productId: string) {
    const product = products.find((p) => String(p.id) === productId);
    const nextItems = [...items];

    if (product) {
      nextItems[index] = {
        product_id: String(product.id),
        description: product.name,
        quantity: nextItems[index].quantity || "1",
        unit_price: String(product.price || 0),
        tva: String(product.tva || 0),
      };
    } else {
      nextItems[index] = {
        ...nextItems[index],
        product_id: "",
      };
    }

    setItems(nextItems);
  }

  function addItem() {
    setItems([...items, { ...emptyItem }]);
  }

  function removeItem(index: number) {
    if (items.length === 1) return;

    setItems(items.filter((_, i) => i !== index));
  }

  const totals = useMemo(() => {
    let subtotal = 0;
    let tvaTotal = 0;

    for (const item of items) {
      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(item.unit_price || 0);
      const tva = Number(item.tva || 0);

      const lineHT = quantity * unitPrice;
      const lineTVA = lineHT * (tva / 100);

      subtotal += lineHT;
      tvaTotal += lineTVA;
    }

    const discountValue = Number(discount || 0);
    const total = subtotal + tvaTotal - discountValue;

    return {
      subtotal,
      tvaTotal,
      discountValue,
      total,
    };
  }, [items, discount]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    if (!clientId) {
      setError("Veuillez choisir un client.");
      return;
    }

    const finalItems: InvoiceItem[] = items
      .filter((item) => item.description.trim())
      .map((item) => ({
        product_id: item.product_id ? Number(item.product_id) : null,
        description: item.description,
        quantity: Number(item.quantity || 1),
        unit_price: Number(item.unit_price || 0),
        tva: Number(item.tva || 0),
      }));

    if (finalItems.length === 0) {
      setError("La facture doit contenir au moins une ligne.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await updateInvoice(token, invoiceId, {
        client_id: Number(clientId),
        status,
        discount: Number(discount || 0),
        issue_date: issueDate,
        due_date: dueDate,
        notes,
        items: finalItems,
      });

      router.push(`/admin/invoices/${invoiceId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur modification facture"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center">
        <Loader2 className="animate-spin mx-auto text-[#1B4F59]" size={36} />
        <p className="mt-3 text-slate-500">Chargement...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <Link
              href={`/admin/invoices/${invoiceId}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-[#1B4F59]"
            >
              <ArrowLeft size={17} />
              Retour à la facture
            </Link>

            <p className="mt-4 text-sm font-semibold text-[#FE5737]">
              Modifier facture
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              {invoiceNumber || "Facture"}
            </h1>

            <p className="mt-2 text-slate-500">
              Modifiez le client, les dates, le statut et les lignes.
            </p>
          </div>

          <button
            disabled={saving}
            className="h-11 px-5 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#e64c30] disabled:opacity-60"
          >
            {saving ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            Modifier
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-center gap-3">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">
              Informations facture
            </h2>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block md:col-span-2">
                <span className="text-sm font-semibold text-slate-700">
                  Client *
                </span>

                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
                >
                  <option value="">Choisir un client</option>

                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} {client.phone ? `- ${client.phone}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-slate-700">
                  Statut
                </span>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
                >
                  <option value="draft">Brouillon</option>
                  <option value="sent">Envoyée</option>
                  <option value="paid">Payée</option>
                  <option value="cancelled">Annulée</option>
                </select>
              </label>

              <Input
                label="Date facture"
                type="date"
                value={issueDate}
                onChange={setIssueDate}
              />

              <Input
                label="Date échéance"
                type="date"
                value={dueDate}
                onChange={setDueDate}
              />

              <Input
                label="Remise DZD"
                type="number"
                value={discount}
                onChange={setDiscount}
              />

              <label className="block md:col-span-2">
                <span className="text-sm font-semibold text-slate-700">
                  Notes
                </span>

                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
                />
              </label>
            </div>
          </div>

          <InvoiceItemsEditor
            items={items}
            products={products}
            updateItem={updateItem}
            handleProductChange={handleProductChange}
            addItem={addItem}
            removeItem={removeItem}
          />
        </div>

        <InvoiceSummary
          subtotal={totals.subtotal}
          tvaTotal={totals.tvaTotal}
          discountValue={totals.discountValue}
          total={totals.total}
          saving={saving}
          buttonText="Enregistrer modifications"
        />
      </section>
    </form>
  );
}

function InvoiceItemsEditor({
  items,
  products,
  updateItem,
  handleProductChange,
  addItem,
  removeItem,
}: {
  items: FormItem[];
  products: Product[];
  updateItem: (index: number, field: keyof FormItem, value: string) => void;
  handleProductChange: (index: number, productId: string) => void;
  addItem: () => void;
  removeItem: (index: number) => void;
}) {
  return (
    <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Lignes facture</h2>
          <p className="text-sm text-slate-500">
            Modifiez vos produits ou services.
          </p>
        </div>

        <button
          type="button"
          onClick={addItem}
          className="h-10 px-4 rounded-2xl bg-[#1B4F59] text-white font-semibold flex items-center gap-2"
        >
          <Plus size={17} />
          Ligne
        </button>
      </div>

      <div className="space-y-4">
        {items.map((item, index) => {
          const quantity = Number(item.quantity || 0);
          const unitPrice = Number(item.unit_price || 0);
          const tva = Number(item.tva || 0);
          const lineHT = quantity * unitPrice;
          const lineTotal = lineHT + lineHT * (tva / 100);

          return (
            <div
              key={index}
              className="rounded-3xl border border-slate-200 p-4 bg-slate-50"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <label className="block lg:col-span-3">
                  <span className="text-xs font-semibold text-slate-600">
                    Produit
                  </span>

                  <select
                    value={item.product_id}
                    onChange={(e) =>
                      handleProductChange(index, e.target.value)
                    }
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#1B4F59]"
                  >
                    <option value="">Libre</option>

                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block lg:col-span-4">
                  <span className="text-xs font-semibold text-slate-600">
                    Description
                  </span>

                  <input
                    value={item.description}
                    onChange={(e) =>
                      updateItem(index, "description", e.target.value)
                    }
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#1B4F59]"
                  />
                </label>

                <label className="block lg:col-span-1">
                  <span className="text-xs font-semibold text-slate-600">
                    Qté
                  </span>

                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, "quantity", e.target.value)
                    }
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#1B4F59]"
                  />
                </label>

                <label className="block lg:col-span-2">
                  <span className="text-xs font-semibold text-slate-600">
                    Prix HT
                  </span>

                  <input
                    type="number"
                    value={item.unit_price}
                    onChange={(e) =>
                      updateItem(index, "unit_price", e.target.value)
                    }
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#1B4F59]"
                  />
                </label>

                <label className="block lg:col-span-1">
                  <span className="text-xs font-semibold text-slate-600">
                    TVA
                  </span>

                  <input
                    type="number"
                    value={item.tva}
                    onChange={(e) => updateItem(index, "tva", e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-3 py-3 outline-none focus:border-[#1B4F59]"
                  />
                </label>

                <div className="lg:col-span-1 flex lg:items-end justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                    className="h-11 w-11 rounded-2xl bg-red-50 text-red-700 flex items-center justify-center disabled:opacity-40"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="flex justify-end mt-3">
                <p className="text-sm font-bold text-slate-900">
                  Total ligne : {formatMoney(lineTotal)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InvoiceSummary({
  subtotal,
  tvaTotal,
  discountValue,
  total,
  saving,
  buttonText,
}: {
  subtotal: number;
  tvaTotal: number;
  discountValue: number;
  total: number;
  saving: boolean;
  buttonText: string;
}) {
  return (
    <aside className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm h-fit">
      <h2 className="text-xl font-bold text-slate-900">Résumé</h2>

      <div className="mt-6 space-y-4">
        <SummaryRow label="Sous-total HT" value={formatMoney(subtotal)} />
        <SummaryRow label="TVA" value={formatMoney(tvaTotal)} />
        <SummaryRow label="Remise" value={`- ${formatMoney(discountValue)}`} />

        <div className="border-t border-slate-200 pt-4 flex justify-between">
          <span className="font-bold text-slate-900">Total TTC</span>
          <span className="text-2xl font-bold text-[#FE5737]">
            {formatMoney(total)}
          </span>
        </div>
      </div>

      <button
        disabled={saving}
        className="mt-6 w-full h-12 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#e64c30] disabled:opacity-60"
      >
        {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
        {buttonText}
      </button>
    </aside>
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

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}
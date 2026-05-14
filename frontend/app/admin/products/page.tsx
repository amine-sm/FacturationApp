"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Edit,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { getToken } from "@/lib/auth";
import type { Product, ProductPayload } from "@/types";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "@/services/products";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  tva: "19",
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadProducts() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await getProducts(token, search);
      setProducts(data.products || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function openCreateModal() {
    setEditingProduct(null);
    setForm(emptyForm);
    setModalOpen(true);
    setError("");
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setForm({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price || 0),
      tva: String(product.tva || 0),
    });
    setModalOpen(true);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    if (!form.name.trim()) {
      setError("Le nom du produit est obligatoire.");
      return;
    }

    const payload: ProductPayload = {
      name: form.name,
      description: form.description,
      price: Number(form.price || 0),
      tva: Number(form.tva || 0),
    };

    setSaving(true);
    setError("");

    try {
      if (editingProduct) {
        await updateProduct(token, editingProduct.id, payload);
      } else {
        await createProduct(token, payload);
      }

      setModalOpen(false);
      setEditingProduct(null);
      setForm(emptyForm);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    const ok = window.confirm(`Supprimer le produit "${product.name}" ?`);

    if (!ok) return;

    setError("");

    try {
      await deleteProduct(token, product.id);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur suppression");
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-sm font-semibold text-[#FE5737]">
              Produits & services
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Produits
            </h1>
            <p className="mt-2 text-slate-500">
              Gérez vos produits, services, prix et TVA.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="h-11 px-5 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center gap-2 hover:bg-[#e64c30]"
          >
            <Plus size={18} />
            Nouveau produit
          </button>
        </div>
      </section>

      <section className="rounded-3xl bg-white border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 w-full md:max-w-md">
            <Search size={20} className="text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadProducts();
              }}
              placeholder="Rechercher produit..."
              className="bg-transparent outline-none w-full text-slate-900"
            />
          </div>

          <button
            onClick={loadProducts}
            className="h-11 px-4 rounded-2xl border border-slate-200 bg-white text-slate-700 font-semibold flex items-center justify-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw size={18} />
            Actualiser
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
            <p className="mt-3 text-slate-500">Chargement...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={42} className="mx-auto text-slate-300" />
            <p className="mt-3 text-slate-500">Aucun produit trouvé.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-500">
                  <th className="p-4">Nom</th>
                  <th className="p-4">Description</th>
                  <th className="p-4">Prix HT</th>
                  <th className="p-4">TVA</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="p-4 font-semibold text-slate-900">
                      {product.name}
                    </td>
                    <td className="p-4 text-slate-600">
                      {product.description || "-"}
                    </td>
                    <td className="p-4 font-semibold text-slate-900">
                      {formatMoney(product.price)}
                    </td>
                    <td className="p-4 text-slate-600">{product.tva}%</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="h-9 w-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center hover:bg-blue-100"
                        >
                          <Edit size={17} />
                        </button>

                        <button
                          onClick={() => handleDelete(product)}
                          className="h-9 w-9 rounded-xl bg-red-50 text-red-700 flex items-center justify-center hover:bg-red-100"
                        >
                          <Trash2 size={17} />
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingProduct ? "Modifier produit" : "Nouveau produit"}
                </h2>
                <p className="text-sm text-slate-500">
                  Produit ou service facturable.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <Input
                label="Nom *"
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
              />

              <Input
                label="Description"
                value={form.description}
                onChange={(v) => setForm({ ...form, description: v })}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Prix HT"
                  type="number"
                  value={form.price}
                  onChange={(v) => setForm({ ...form, price: v })}
                />

                <Input
                  label="TVA %"
                  type="number"
                  value={form.tva}
                  onChange={(v) => setForm({ ...form, tva: v })}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-5 rounded-2xl border border-slate-200 font-semibold hover:bg-slate-50"
                >
                  Annuler
                </button>

                <button
                  disabled={saving}
                  className="h-11 px-5 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center gap-2 disabled:opacity-60 hover:bg-[#e64c30]"
                >
                  {saving && <Loader2 size={18} className="animate-spin" />}
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { getToken } from "@/lib/auth";
import type { Client, ClientPayload } from "@/types";
import {
  createClient,
  deleteClient,
  getClients,
  updateClient,
} from "@/services/clients";

const emptyForm: ClientPayload = {
  name: "",
  email: "",
  phone: "",
  address: "",
  nif: "",
  nis: "",
  rc: "",
  ai: "",
};

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<ClientPayload>(emptyForm);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadClients() {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const data = await getClients(token, search);
      setClients(data.clients || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClients();
  }, []);

  function openCreateModal() {
    setEditingClient(null);
    setForm(emptyForm);
    setModalOpen(true);
    setError("");
  }

  function openEditModal(client: Client) {
    setEditingClient(client);
    setForm({
      name: client.name || "",
      email: client.email || "",
      phone: client.phone || "",
      address: client.address || "",
      nif: client.nif || "",
      nis: client.nis || "",
      rc: client.rc || "",
      ai: client.ai || "",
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
      setError("Le nom du client est obligatoire.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingClient) {
        await updateClient(token, editingClient.id, form);
      } else {
        await createClient(token, form);
      }

      setModalOpen(false);
      setEditingClient(null);
      setForm(emptyForm);
      await loadClients();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(client: Client) {
    const token = getToken();

    if (!token) {
      setError("Session expirée. Veuillez vous reconnecter.");
      return;
    }

    const ok = window.confirm(`Supprimer le client "${client.name}" ?`);

    if (!ok) return;

    setError("");

    try {
      await deleteClient(token, client.id);
      await loadClients();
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
              Gestion clients
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Clients
            </h1>
            <p className="mt-2 text-slate-500">
              Ajoutez, modifiez et recherchez vos clients.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="h-11 px-5 rounded-2xl bg-[#FE5737] text-white font-semibold flex items-center gap-2 hover:bg-[#e64c30]"
          >
            <Plus size={18} />
            Nouveau client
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
                if (e.key === "Enter") loadClients();
              }}
              placeholder="Rechercher client..."
              className="bg-transparent outline-none w-full text-slate-900"
            />
          </div>

          <button
            onClick={loadClients}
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
        ) : clients.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={42} className="mx-auto text-slate-300" />
            <p className="mt-3 text-slate-500">Aucun client trouvé.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-slate-500">
                  <th className="p-4">Nom</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Téléphone</th>
                  <th className="p-4">NIF</th>
                  <th className="p-4">RC</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {clients.map((client) => (
                  <tr
                    key={client.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="p-4 font-semibold text-slate-900">
                      {client.name}
                    </td>
                    <td className="p-4 text-slate-600">
                      {client.email || "-"}
                    </td>
                    <td className="p-4 text-slate-600">
                      {client.phone || "-"}
                    </td>
                    <td className="p-4 text-slate-600">{client.nif || "-"}</td>
                    <td className="p-4 text-slate-600">{client.rc || "-"}</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(client)}
                          className="h-9 w-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center hover:bg-blue-100"
                        >
                          <Edit size={17} />
                        </button>

                        <button
                          onClick={() => handleDelete(client)}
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
          <div className="w-full max-w-3xl bg-white rounded-3xl shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingClient ? "Modifier client" : "Nouveau client"}
                </h2>
                <p className="text-sm text-slate-500">
                  Remplissez les informations du client.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4"
            >
              <Input
                label="Nom *"
                value={form.name}
                onChange={(v) => setForm({ ...form, name: v })}
              />
              <Input
                label="Email"
                value={form.email || ""}
                onChange={(v) => setForm({ ...form, email: v })}
              />
              <Input
                label="Téléphone"
                value={form.phone || ""}
                onChange={(v) => setForm({ ...form, phone: v })}
              />
              <Input
                label="Adresse"
                value={form.address || ""}
                onChange={(v) => setForm({ ...form, address: v })}
              />
              <Input
                label="NIF"
                value={form.nif || ""}
                onChange={(v) => setForm({ ...form, nif: v })}
              />
              <Input
                label="NIS"
                value={form.nis || ""}
                onChange={(v) => setForm({ ...form, nis: v })}
              />
              <Input
                label="RC"
                value={form.rc || ""}
                onChange={(v) => setForm({ ...form, rc: v })}
              />
              <Input
                label="AI"
                value={form.ai || ""}
                onChange={(v) => setForm({ ...form, ai: v })}
              />

              <div className="md:col-span-2 flex justify-end gap-3 pt-4">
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-[#1B4F59]"
      />
    </label>
  );
}
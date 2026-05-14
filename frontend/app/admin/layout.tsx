"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  Users,
  X,
} from "lucide-react";

import { getAdmin, getToken, logout, type AdminUser } from "@/lib/auth";
import type { CompanySettings } from "@/types";
import { getCompanySettings } from "@/services/settings";

const navItems = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Clients",
    href: "/admin/clients",
    icon: Users,
  },
  {
    label: "Produits",
    href: "/admin/products",
    icon: Package,
  },
  {
    label: "Factures",
    href: "/admin/invoices",
    icon: FileText,
  },
  {
    label: "Statistiques",
    href: "/admin/analytics",
    icon: BarChart3,
  },
  {
    label: "Paramètres",
    href: "/admin/settings",
    icon: Settings,
  },
  {
    label: "Base de données",
    href: "/database",
    icon: Database,
  },
];

function getHoverColor(color: string) {
  return color || "#163f47";
}

function applySiteColors(settings?: CompanySettings | null) {
  const primary = settings?.site_primary_color || "#1B4F59";
  const accent = settings?.site_accent_color || "#FE5737";
  const background = settings?.site_background_color || "#FFFFFF";

  document.documentElement.style.setProperty("--site-primary", primary);
  document.documentElement.style.setProperty("--site-accent", accent);
  document.documentElement.style.setProperty("--site-background", background);

  document.documentElement.style.setProperty(
    "--site-primary-hover",
    getHoverColor(primary)
  );

  document.documentElement.style.setProperty(
    "--site-accent-hover",
    getHoverColor(accent)
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();
    const currentAdmin = getAdmin();

    if (!token || !currentAdmin) {
      router.push("/login");
      return;
    }

    setAdmin(currentAdmin);

    getCompanySettings(token)
      .then((data) => {
        setSettings(data.settings);
        applySiteColors(data.settings);
      })
      .catch(() => {
        setSettings(null);
        applySiteColors(null);
      })
      .finally(() => {
        setChecking(false);
      });
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-site print:hidden">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-primary-site border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-slate-600">Chargement...</p>
        </div>
      </div>
    );
  }

  const companyName = settings?.company_name || "Facturation Pro";
  const slogan = settings?.slogan || "Admin panel";

  return (
    <div className="min-h-screen bg-site print:bg-white">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-primary-site text-white transform transition-transform duration-300 lg:translate-x-0 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 flex items-center justify-between px-6 border-b border-white/10">
          <Link href="/admin/dashboard" className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-white/15 flex items-center justify-center overflow-hidden">
              {settings?.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={companyName}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <FileText size={24} />
              )}
            </div>

            <div className="min-w-0">
              <h1 className="font-bold text-lg truncate">{companyName}</h1>
              <p className="text-xs text-white/60 truncate">{slogan}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center hover:bg-white/20 transition"
          >
            <X size={22} />
          </button>
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;

            const active =
              pathname === item.href ||
              (item.href.startsWith("/admin") &&
                item.href !== "/admin/dashboard" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition ${
                  active
                    ? "bg-accent-site text-white shadow-lg"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={20} />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
          <div className="rounded-2xl bg-white/10 p-4 mb-3">
            <p className="text-sm font-semibold">{admin?.name}</p>
            <p className="text-xs text-white/60 truncate">{admin?.email}</p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white text-primary-site py-3 font-semibold hover:bg-slate-100 transition"
          >
            <LogOut size={18} />
            Déconnexion
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden print:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="lg:pl-72 print:pl-0">
        <header className="sticky top-0 z-30 h-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-11 w-11 rounded-2xl border border-slate-200 flex items-center justify-center text-primary-site bg-white"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Espace administration
              </h2>
              <p className="text-sm text-slate-500">Gestion de facturation</p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold text-slate-900">
                {admin?.name}
              </p>
              <p className="text-xs text-slate-500">{admin?.email}</p>
            </div>

            <div className="h-11 w-11 rounded-2xl bg-primary-site text-white flex items-center justify-center font-bold">
              {admin?.name?.charAt(0)?.toUpperCase() || "A"}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 print:p-0 print:m-0 print:bg-white">
          {children}
        </main>
      </div>
    </div>
  );
}
"use client";

import { useState } from "react";
import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Database,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { adminLogout } from "@/actions/admin-auth";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/voters", label: "Pemilih", icon: Users },
  { href: "/admin/database", label: "Database", icon: Database },
  { href: "/admin/candidates", label: "Kandidat", icon: UserRound },
  { href: "/admin/results", label: "Hasil Suara", icon: BarChart3 },
  { href: "/admin/settings", label: "Pengaturan", icon: Settings },
];

function LinkPendingIndicator() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <Loader2 className="ml-auto h-3.5 w-3.5 animate-spin text-blue-600" />
  );
}

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const navigation = (onNavigate?: () => void) => (
    <nav className="space-y-1 p-3">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            onMouseEnter={() => router.prefetch(item.href)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active
                ? "bg-slate-100 text-slate-900"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <item.icon
              className={`h-4 w-4 ${
                active ? "text-blue-600" : "text-slate-400"
              }`}
            />
            {item.label}
            <LinkPendingIndicator />
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex flex-1 bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-dvh md:overflow-hidden">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <Image
            src="/images/hme.png"
            alt="Logo HME"
            width={36}
            height={24}
            className="h-6 w-auto"
          />
          <span className="text-sm font-semibold text-slate-900">
            Admin KPK 2026
          </span>
        </div>
        <div className="flex-1 overflow-hidden">{navigation()}</div>
        <div className="border-t border-slate-200 p-3">
          <form action={adminLogout}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
          <span className="text-sm font-semibold text-slate-900">
            Admin KPK 2026
          </span>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="rounded-lg p-2 text-slate-600"
            aria-label="Buka menu"
          >
            <Menu className="h-6 w-6" />
          </button>
        </header>

        {menuOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <button
              type="button"
              aria-label="Tutup menu"
              className="absolute inset-0 bg-slate-900/40"
              onClick={() => setMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 flex-col overflow-hidden bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
                <span className="text-sm font-semibold text-slate-900">
                  Admin KPK 2026
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-2 text-slate-600"
                  aria-label="Tutup menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                {navigation(() => setMenuOpen(false))}
              </div>
              <div className="border-t border-slate-200 p-3">
                <form action={adminLogout}>
                  <button
                    type="submit"
                    className="flex w-full items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar
                  </button>
                </form>
              </div>
            </aside>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

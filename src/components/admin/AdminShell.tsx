"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { adminLogout } from "@/actions/admin-auth";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/voters", label: "Pemilih", icon: Users },
  { href: "/admin/candidates", label: "Kandidat", icon: UserRound },
  { href: "/admin/results", label: "Hasil Suara", icon: BarChart3 },
];

export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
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
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active
                ? "bg-accent text-primary"
                : "text-blue-100/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex flex-1 bg-[#081a38] text-white">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-white/10 bg-[#06152d] md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <Image
            src="/images/hme.png"
            alt="Logo HME"
            width={40}
            height={26}
            className="h-7 w-auto"
          />
          <span className="text-lg font-black tracking-tight">
            ADMIN <span className="text-accent">KPK 26</span>
          </span>
        </div>
        <div className="flex-1 overflow-y-auto">{navigation()}</div>
        <div className="border-t border-white/10 p-3">
          <form action={adminLogout}>
            <button className="flex w-full items-center gap-2 rounded-xl bg-red-500/15 px-3 py-2.5 text-sm font-bold text-red-100 transition hover:bg-red-500/25">
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-white/10 bg-[#06152d] px-4 md:hidden">
          <span className="font-black">
            ADMIN <span className="text-accent">KPK 26</span>
          </span>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="rounded-lg p-2 text-white"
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
              className="absolute inset-0 bg-black/60"
              onClick={() => setMenuOpen(false)}
            />
            <aside className="relative z-10 flex w-72 flex-col bg-[#06152d] shadow-2xl">
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
                <span className="font-black">
                  ADMIN <span className="text-accent">KPK 26</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg p-2 text-white"
                  aria-label="Tutup menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {navigation(() => setMenuOpen(false))}
              </div>
              <div className="border-t border-white/10 p-3">
                <form action={adminLogout}>
                  <button className="flex w-full items-center gap-2 rounded-xl bg-red-500/15 px-3 py-2.5 text-sm font-bold text-red-100 hover:bg-red-500/25">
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

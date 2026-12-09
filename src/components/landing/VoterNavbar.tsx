"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  Home,
  LogOut,
  Menu,
  User,
  Vote,
  X,
} from "lucide-react";
import { logout } from "@/actions/auth";

type VoterNavbarProps = {
  name: string;
  nim: string;
  votingOpen: boolean;
};

export default function VoterNavbar({
  name,
  nim,
  votingOpen,
}: VoterNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-primary/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/images/hme.png"
            alt="Logo HME"
            width={40}
            height={26}
            className="h-7 w-auto"
            priority
          />
          <span className="text-lg font-black tracking-tight text-white">
            KPK <span className="text-accent">2026</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          <Link
            href="/"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10 hover:text-accent"
          >
            Home
          </Link>
          <Link
            href="/voting"
            className="rounded-lg px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10 hover:text-accent"
          >
            Bilik Suara
          </Link>
          <span
            className={`ml-1 rounded-full px-3 py-1 text-xs font-bold ${
              votingOpen
                ? "bg-emerald-500/20 text-emerald-100"
                : "bg-red-500/20 text-red-100"
            }`}
          >
            {votingOpen ? "Voting Dibuka" : "Voting Ditutup"}
          </span>

          <div className="relative ml-2">
            <button
              type="button"
              onClick={() => setProfileOpen((value) => !value)}
              className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pl-1 pr-3 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-primary">
                <User className="h-4 w-4" />
              </span>
              <span className="max-w-32 truncate">{name}</span>
              <ChevronDown className="h-4 w-4 opacity-70" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-primary/95 shadow-2xl backdrop-blur">
                <div className="border-b border-white/10 px-4 py-3">
                  <p className="truncate text-sm font-bold text-white">{name}</p>
                  <p className="text-xs text-blue-100/60">{nim}</p>
                </div>
                <Link
                  href="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-blue-100/80 transition hover:bg-white/10 hover:text-white"
                >
                  <User className="h-4 w-4" />
                  Profil
                </Link>
                <form action={logout}>
                  <button className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-red-200 transition hover:bg-red-500/10">
                    <LogOut className="h-4 w-4" />
                    Keluar
                  </button>
                </form>
              </div>
            )}
          </div>
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          className="rounded-lg p-2 text-white md:hidden"
          aria-label="Buka menu"
        >
          {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-white/10 bg-primary/95 px-4 py-4 md:hidden">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-primary">
              <User className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{name}</p>
              <p className="text-xs text-blue-100/60">{nim}</p>
            </div>
          </div>

          <nav className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Home className="h-4 w-4" />
              Home
            </Link>
            <Link
              href="/voting"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Vote className="h-4 w-4" />
              Bilik Suara
            </Link>
            <Link
              href="/profile"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              <User className="h-4 w-4" />
              Profil
            </Link>
            <div
              className={`mt-2 rounded-lg px-3 py-2 text-xs font-bold ${
                votingOpen
                  ? "bg-emerald-500/20 text-emerald-100"
                  : "bg-red-500/20 text-red-100"
              }`}
            >
              {votingOpen ? "Voting Dibuka" : "Voting Ditutup"}
            </div>
            <form action={logout}>
              <button className="mt-2 flex w-full items-center gap-2 rounded-lg bg-red-500/15 px-3 py-2 text-sm font-bold text-red-100 hover:bg-red-500/25">
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </form>
          </nav>
        </div>
      )}
    </header>
  );
}

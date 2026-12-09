# KPK 2026

Website Pemilihan Ketua Himpunan Mahasiswa Teknik Elektro Universitas Jember 2026.

## Stack

- **Next.js 16** (App Router, Server Actions)
- **TypeScript**
- **Tailwind CSS 4**
- **Supabase** (Postgres) untuk database
- Cloudflare Turnstile, Google OAuth, dan Telegram Bot (sesuai alur KPK-25)

## Status

Rebuild bertahap. Saat ini tersedia:

- Scaffold Next.js + TypeScript + Tailwind.
- Halaman **404 responsif** dengan background pemilu dari `public/images/bg.png`
  (versi web yang dioptimalkan: `public/images/bg.jpg`).
- Setup environment, Git, dan konfigurasi Vercel.

Alur lengkap voter/admin ada di [`workflow.md`](./workflow.md).

## Menjalankan

```bash
npm install
cp .env.example .env   # lalu isi nilainya
npm run dev
```

Buka <http://localhost:3000>.

## Script

```bash
npm run dev        # development
npm run build      # build produksi
npm start          # jalankan hasil build
npm run lint       # ESLint
npm run typecheck  # TypeScript tanpa emit
```

## Struktur

```text
src/
├─ app/
│  ├─ globals.css      # tema Tailwind + animasi
│  ├─ layout.tsx       # font & metadata
│  ├─ page.tsx         # landing sementara
│  └─ not-found.tsx    # halaman 404
└─ components/
   └─ Background.tsx   # background responsif
public/images/bg.png   # aset background asli
public/images/bg.jpg   # versi web teroptimasi (dipakai UI)
vercel.json            # konfigurasi deploy Vercel (region sin1)
.vercelignore          # file yang tidak diunggah ke Vercel
```

## Environment

Lihat `.env.example`. Variabel penting:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_BASE_URL`
- `ADMIN_USERNAME`, `ADMIN_PASSWORD`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `NEXT_PUBLIC_BOT_USERNAME`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`

> `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `GOOGLE_CLIENT_SECRET`,
> `TURNSTILE_SECRET_KEY`, dan `ADMIN_PASSWORD` hanya boleh dipakai di server.

## Deploy ke Vercel

1. Buat project baru di <https://vercel.com/new> lalu import repo `bagaslabs/KPK26`.
2. Framework Preset: **Next.js** (terdeteksi otomatis). Build & install command default.
3. Region: **Singapore (`sin1`)** — sudah diset di `vercel.json`.
4. Buka **Project Settings → Environment Variables**, lalu tambahkan variabel dari
   `.env.example`. Jangan upload file `.env` (sudah dikecualikan di `.vercelignore`).
5. Deploy. Saat ini halaman `/` dan 404 tidak butuh env, jadi build tetap jalan
   meski env belum diisi.
6. Setelah domain aktif dan backend siap, daftarkan webhook Telegram ke
   `https://<domain-vercel>/api/telegram`.

# Workflow & Dokumentasi Lengkap KPK-25

Dokumen ini adalah hasil pembacaan ulang **source code KPK-25** (aplikasi Pemilihan Ketua Himpunan / Kahim HME Universitas Jember) sebagai acuan upgrade ke **KPK-26**.

> Catatan penting: dokumen ini merekonstruksi perilaku aplikasi dari kode di folder `KPK25/`. Beberapa bagian berjalan di sisi Supabase dan **tidak tersimpan di repo** — terutama fungsi RPC `cast_vote`, default kolom, dan schema tabel asli. Bagian yang demikian ditandai dengan peringatan.

---

## 1. Ringkasan

KPK-25 adalah aplikasi web voting satu orang satu suara dengan alur:

1. Pemilih login (utama: Google `@mail.unej.ac.id`, cadangan: NIM + password).
2. Sistem memverifikasi captcha dan mem-fingerprint perangkat.
3. Pemilih mengambil token lewat bot Telegram (binding 1 Telegram = 1 NIM).
4. Pemilih memilih kandidat dan memasukkan token 6 karakter.
5. Suara disimpan atomik lewat RPC `cast_vote`.
6. Admin mengelola jadwal voting, kandidat, pemilih, hasil, dan deteksi multi-login.

Model kepercayaan utama:

- **1 NIM = 1 suara** (`voters.has_voted`).
- **1 token = 1 pemakaian** (`voting_tokens.is_used`).
- **1 akun Telegram = 1 NIM** (`voters.telegram_chat_id`).
- **Device lock + batas 10 akun per perangkat** (FingerprintJS).

---

## 2. Tech Stack

| Kategori | Teknologi |
|---|---|
| Framework | Next.js `16.0.10` (App Router, Server Actions) |
| UI | React `19.2.1`, Tailwind CSS `4`, `lucide-react`, `clsx` |
| Bahasa | TypeScript `5` |
| Database | Supabase Postgres (`@supabase/supabase-js` `2.84.x`) |
| Auth voter | Google OAuth (`google-auth-library`) + NIM/password (`bcryptjs`) |
| Captcha | Cloudflare Turnstile (`@marsidev/react-turnstile`) |
| Device ID | FingerprintJS (`@fingerprintjs/fingerprintjs`) |
| Token | Telegram Bot API (webhook `/api/telegram`) |
| Session | Cookie `httpOnly` (`voter_session`, `admin_session`) |

Perintah proyek:

```bash
npm install
npm run dev     # next dev
npm run lint    # eslint
npm run build   # next build
npm run start   # next start
```

---

## 3. Struktur Folder

```
KPK25/
├─ public/images/                 # HME.png, paslon1.png, paslon2.png, person.png
├─ src/
│  ├─ actions/
│  │  ├─ auth.ts                  # adminLogin, clientLogin, changeClientPassword, logout
│  │  ├─ auth-google.ts           # googleLogin (start OAuth + pre-check)
│  │  ├─ vote.ts                  # submitVote, getTelegramLink, getCandidates
│  │  ├─ candidate.ts             # addCandidate, deleteCandidate (admin)
│  │  └─ admin.ts                 # import, token manual, jadwal, statistik, spammers
│  ├─ app/
│  │  ├─ page.tsx                 # landing "/"
│  │  ├─ layout.tsx               # root layout + AlertProvider + Footer
│  │  ├─ (client)/                # layout + halaman voter
│  │  │  ├─ login/page.tsx
│  │  │  ├─ welcome/page.tsx
│  │  │  ├─ profile/page.tsx
│  │  │  └─ voting/page.tsx, voting/submit/page.tsx
│  │  ├─ (admin)/                 # layout admin + halaman admin
│  │  │  ├─ layout.tsx
│  │  │  └─ admin/{login,dashboard,candidates,voters,result,spammers}/page.tsx
│  │  └─ api/
│  │     ├─ auth/google/callback/route.ts
│  │     └─ telegram/route.ts
│  ├─ components/                 # Header, Welcome, Accordion, VotingCard, VoterActions, dll
│  ├─ context/AlertContext.tsx    # modal alert/confirm/prompt
│  ├─ lib/
│  │  ├─ supabase.ts              # supabase (anon) + supabaseAdmin (service role)
│  │  └─ candidates.ts            # getCandidatesCached (unstable_cache)
│  └─ middleware.ts               # proteksi route berbasis cookie
├─ .env
├─ DOKUMENTASI.md                 # dokumentasi lama (ringkas)
└─ README.md
```

---

## 4. Environment Variables

| Variable | Sisi | Kegunaan |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client/server | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client | client Supabase (RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | bypass RLS untuk server actions/API |
| `NEXT_PUBLIC_BASE_URL` | server | base URL OAuth callback |
| `ADMIN_USERNAME` | server | login admin |
| `ADMIN_PASSWORD` | server | login admin (dibandingkan plaintext) |
| `GOOGLE_CLIENT_ID` | server | OAuth Google |
| `GOOGLE_CLIENT_SECRET` | server | OAuth Google |
| `NEXT_PUBLIC_BOT_USERNAME` | client/server | username bot Telegram |
| `TELEGRAM_BOT_TOKEN` | server | kirim pesan + webhook |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | client | widget Turnstile |
| `TURNSTILE_SECRET_KEY` | server | verifikasi Turnstile |

> Jangan pernah expose `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `GOOGLE_CLIENT_SECRET`, `TURNSTILE_SECRET_KEY`, `ADMIN_PASSWORD` ke client.

---

## 5. Skema Database (rekonstruksi dari kode)

> **Peringatan:** repo KPK-25 **tidak menyertakan migrasi/SQL schema**. Skema di bawah disimpulkan dari query di kode. Schema asli dan fungsi `cast_vote` berada di dashboard Supabase. Untuk KPK-26, sangat disarankan menyimpan schema + RPC sebagai migrasi (`supabase/migrations/`).

### 5.1 Tabel `voters`

| Kolom | Tipe (inferensi) | Keterangan |
|---|---|---|
| `nim` | text, PK | username voter |
| `name` | text | nama tampil |
| `password_hash` | text | bcrypt hash |
| `has_voted` | boolean | penanda sudah mencoblos |
| `device_id` | text, nullable | FingerprintJS visitorId (device lock) |
| `telegram_chat_id` | bigint, nullable | binding Telegram |

### 5.2 Tabel `candidates`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | int/bigint, PK | auto |
| `number` | int | nomor urut paslon |
| `name` | text | nama kandidat |
| `nim` | text | NIM kandidat |
| `vision` | text | visi |
| `mission` | text | misi |
| `image_src` | text | path gambar (`/images/...`) |
| `vote_count` | int | jumlah suara |

### 5.3 Tabel `voting_tokens`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `token` | text | 6 karakter (default `is_used=false`) |
| `is_used` | boolean | sekali pakai |

> Di kode, token **tidak diikat ke NIM** dan tidak punya expiry eksplisit. Ini kelemahan yang perlu diperbaiki di KPK-26.

### 5.4 Tabel `telegram_verifications`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `code` | text, unique | kode `/start <code>` |
| `nim` | text | pemilik kode |
| `is_claimed` | boolean | sudah dipakai bot |
| `expires_at` | timestamptz | default DB (diasumsikan +15 menit) |
| `created_at` | timestamptz | default DB |

### 5.5 Tabel `settings`

| Kolom | Tipe | Keterangan |
|---|---|---|
| `key` | text, PK | `voting_start`, `voting_end`, `voting_status` |
| `value` | text | nilai sesuai key |

### 5.6 RPC `cast_vote(p_nim text, p_token text, p_candidate_id int)`

Tidak ada di repo. Berdasarkan pemakaian di `src/actions/vote.ts`, RPC mengembalikan JSON `{ success, message }` dan diharapkan melakukan (secara atomik/transaksi):

1. Validasi voter ada dan `has_voted = false`.
2. Validasi token ada dan `is_used = false`.
3. Validasi kandidat ada.
4. (Disarankan) Validasi status voting `open`.
5. Tandai token `is_used = true`.
6. `vote_count` kandidat +1.
7. Set `voters.has_voted = true`.
8. Return sukses.

> **Wajib diverifikasi di Supabase sebelum KPK-26**: apakah RPC sudah mengecek `voting_status`, apakah benar atomik, dan apakah token terikat NIM.

### 5.7 Contoh DDL referensi (bukan sumber asli)

```sql
-- REFERENSI SAJA. Rekonstruksi dari pemakaian kode, bukan dump schema asli.
create table voters (
  nim text primary key,
  name text not null,
  password_hash text not null,
  has_voted boolean not null default false,
  device_id text,
  telegram_chat_id bigint
);

create table candidates (
  id bigint generated by default as identity primary key,
  number int not null,
  name text not null,
  nim text,
  vision text,
  mission text,
  image_src text,
  vote_count int not null default 0
);

create table voting_tokens (
  token text primary key,
  is_used boolean not null default false
);

create table telegram_verifications (
  code text primary key default upper(substr(md5(random()::text), 1, 8)),
  nim text references voters(nim),
  is_claimed boolean not null default false,
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  created_at timestamptz not null default now()
);

create table settings (
  key text primary key,
  value text not null
);
```

---

## 6. Workflow Pemilih (Voter) — End to End

```mermaid
flowchart TD
  A["/ Landing"] -->|Klik Login| B["/login"]
  B --> C["FingerprintJS: deviceId + Turnstile captcha"]
  C -->|Mode Google| D["googleLogin: cek domain + NIM + device"]
  D --> E["OAuth Google"]
  E --> F["/api/auth/google/callback"]
  F -->|Set voter_session| G["/welcome"]
  C -->|Mode Manual| H["clientLogin: bcrypt + rate limit device"]
  H -->|Set voter_session| G
  G --> I["/voting"]
  I -->|Ambil Token| J["getTelegramLink: buat code"]
  J --> K["Bot Telegram /start code"]
  K -->|api/telegram| L["Binding TG + buat token 6 char"]
  L --> M["Token dikirim ke Telegram"]
  M --> N["Pilih kandidat + input token"]
  N --> O["submitVote -> RPC cast_vote"]
  O -->|Sukses| P["/voting/submit Terima kasih"]
  I -->|Ganti password| Q["/profile"]
```

### 6.1 Langkah detail

1. **Landing `/`**
   - Menampilkan logo HME, judul, tombol **Login** (`src/components/Welcome.tsx`).
   - Middleware: jika sudah punya cookie voter → `/welcome`; admin → `/admin/dashboard`.

2. **Login `/login`**
   - Saat mount, `FingerprintJS.load()` menghasilkan `visitorId` → `deviceId`.
   - **Turnstile** wajib sukses sebelum tombol aktif.
   - Dua mode:
     - **Google (default)**: input email `NIM@mail.unej.ac.id`.
     - **Manual (cadangan)**: NIM + password.

3. **Login Google** (`src/actions/auth-google.ts` → callback)
   - Validasi suffix email harus `@mail.unej.ac.id`.
   - NIM = bagian sebelum `@`.
   - Cek NIM ada di tabel `voters`.
   - **Pre-check device lock**: jika `voters.device_id` sudah terisi dan ≠ `deviceId` sekarang → ditolak.
   - Redirect ke Google dengan `hd=mail.unej.ac.id`, `login_hint`, `state = deviceId|uuid`.
   - Callback (`/api/auth/google/callback`):
     - Tukar `code` → token, verifikasi `id_token`.
     - Validasi email masih domain UNEJ.
     - Cek voter ada.
     - **Rate limit perangkat**: hitung akun pada `device_id`; maksimal **10 akun**; jika NIM belum terdaftar di device dan kuota penuh → redirect error.
     - Set `device_id` bila berbeda.
     - Set cookie `voter_session` = `{nim, name}` (`httpOnly`, `secure` di production, `maxAge 3600`, `path /`).
     - Redirect `/welcome`.

4. **Login Manual** (`src/actions/auth.ts` → `clientLogin`)
   - Verifikasi Turnstile.
   - Ambil voter, `bcrypt.compare(password, password_hash)`.
   - Rate limit perangkat: maksimal **10 akun** (`MAX_ACCOUNTS_PER_DEVICE = 10`).
   - Jika `device_id` berbeda tetapi masih dalam kuota → `device_id` diperbarui (bisa pindah perangkat).
   - Set `voter_session`, redirect `/welcome`.

5. **Welcome `/welcome`**
   - Server component membaca cookie `voter_session`, menampilkan nama.
   - Accordion panduan: ganti password & cara menuju bilik suara/mengambil token via bot Telegram.

6. **Profil `/profile`**
   - Form ganti password (lama + baru).
   - `changeClientPassword`: verifikasi password lama (bcrypt), hash password baru (bcrypt, cost 10), simpan.

7. **Bilik Suara `/voting`**
   - `getCandidates()` mengambil kandidat dari cache (`unstable_cache`, tag `candidates`, revalidate 3600s).
   - Menampilkan kartu paslon (nomor, foto, nama, NIM, visi, misi) + tombol **Vote**.
   - Tombol **Ambil Token via Telegram** memanggil `getTelegramLink()`.
   - Pemilih memilih paslon → muncul panel input token 6 karakter + tombol **SAHKAN**.

8. **Ambil token** (`getTelegramLink`)
   - Wajib punya session.
   - Jika `voters.has_voted = true` → ditolak (tidak boleh ambil token lagi).
   - Insert baris `telegram_verifications { nim }` → dapat `code`.
   - Kembalikan URL `https://t.me/<bot>?start=<code>`.
   - Client mencoba skema `tg://resolve?...`, fallback buka universal link setelah 500ms, dan menampilkan panduan manual (`/start <code>`) yang bisa disalin.
   - Cooldown tombol: 30 detik (teks alert menyebut 100 detik — tidak konsisten).

9. **Bot Telegram** (`/api/telegram`, webhook POST)
   - Hanya memproses pesan berawalan `/start`.
   - Ambil `code`; jika kosong → tolak.
   - Cari `telegram_verifications` dengan `code`, `is_claimed = false`, `expires_at > now()` + join `voters`.
   - **Anti-joki 1**: akun Telegram (`chat.id`) sudah terikat ke NIM lain → tolak.
   - **Anti-joki 2**: NIM sudah terikat ke Telegram lain → tolak.
   - Jika belum terikat → simpan `telegram_chat_id`.
   - Generate token voting 6 karakter, insert `voting_tokens`.
   - Tandai `telegram_verifications.is_claimed = true`.
   - Kirim token ke chat Telegram.

10. **Pencoblosan** (`submitVote`)
    - Ambil NIM dari cookie session.
    - Panggil RPC `cast_vote(p_nim, p_token, p_candidate_id)`.
    - Jika sukses → redirect `/voting/submit`.

11. **Terima kasih `/voting/submit`**
    - Halaman statis konfirmasi suara terekam + tombol kembali ke beranda.

---

## 7. Aturan Voting (Lengkap)

### 7.1 Kelayakan & Login

| Aturan | Detail | Implementasi |
|---|---|---|
| NIM harus terdaftar | Hanya NIM di tabel `voters` yang bisa login | `auth.ts`, `auth-google.ts`, callback |
| Google wajib domain kampus | Email harus berakhiran `@mail.unej.ac.id` | `auth-google.ts`, callback |
| NIM dari email | `nim = email.split('@')[0]` | `auth-google.ts` |
| Manual pakai password | Password disimpan bcrypt | `auth.ts`, `admin.ts` |
| Captcha wajib | Turnstile diverifikasi ke Cloudflare | `verifyCaptcha()` |
| Device ID wajib | Turnstile + FingerprintJS harus siap sebelum submit | `/login` |
| Session voter | Cookie `httpOnly`, berlaku **1 jam** | `cookies().set(...)` |
| Session admin | Cookie `admin_session`, berlaku **24 jam** | `adminLogin` |
| Logout | Hapus `voter_session` + `admin_session` | `logout()` |

### 7.2 Device Lock & Rate Limit

- FingerprintJS menghasilkan `visitorId` perangkat; disimpan di `voters.device_id`.
- **Batas 10 akun per perangkat** (`MAX_ACCOUNTS_PER_DEVICE = 10`), dicek di login manual dan callback Google.
- **Google**: jika akun sudah punya `device_id` berbeda → langsung ditolak (tidak bisa pindah perangkat).
- **Manual**: akun boleh pindah perangkat selama kuota 10 belum penuh → `device_id` diperbarui.
- Admin bisa **Reset Device Lock** per pemilih (`resetVoterDevice` → `device_id = null`).

> Inkonsistensi Google vs manual perlu diseragamkan di KPK-26.

### 7.3 Token

| Aturan | Detail |
|---|---|
| Panjang token | 6 karakter alfanumerik uppercase |
| Sumber token | Bot Telegram (utama) atau generator admin (backup) |
| Kode verifikasi Telegram | Sekali klaim (`is_claimed`), kedaluwarsa ±15 menit |
| Token sekali pakai | `voting_tokens.is_used` |
| Setelah vote | `has_voted = true`; tidak bisa minta token lagi |
| Input token | `maxLength=6`, otomatis uppercase, tombol aktif jika `length >= 6` |

Kelemahan token di KPK-25 (perbaiki di KPK-26):

- Token dibuat dengan `Math.random()` (bukan CSPRNG).
- Token **tidak diikat ke NIM** → token bisa dipakai NIM mana pun yang belum vote.
- Token admin manual tidak punya expiry.
- Token Telegram tidak punya expiry di tabel `voting_tokens`.

### 7.4 Anti-Joki Telegram

- Satu `chat.id` Telegram hanya boleh terikat ke **satu NIM**.
- Satu NIM hanya boleh terikat ke **satu `telegram_chat_id`**.
- Admin bisa **Reset Telegram Binding** (`telegram_chat_id = null`).

### 7.5 Satu NIM Satu Suara

- Dijaga oleh `voters.has_voted` (dicek di `getTelegramLink`) dan oleh RPC `cast_vote` (dicek saat submit).
- Setelah sukses, `has_voted = true` (diasumsikan dilakukan di dalam RPC).

### 7.6 Status & Jadwal Voting

- Disimpan di tabel `settings`:
  - `voting_status` = `open` | `closed`
  - `voting_start` = string `datetime-local`
  - `voting_end` = string `datetime-local`
- `resolveVotingState()`:
  - Jika `voting_start`/`voting_end` kosong → pakai `voting_status` manual.
  - Jika ada jadwal → `open` bila `now` di antara start dan end, selain itu `closed`.
  - Menulis `voting_status` hanya saat berubah.
- `toggleVoting()` (manual) **menghapus jadwal** lalu set status manual.
- `setVotingSchedule()` menyimpan jadwal dan langsung resolve status.
- `clearVotingSchedule()` menghapus jadwal → kembali mode manual.

> **Penting:** di repo ini, halaman `/voting` dan `getTelegramLink()` **tidak mengecek status `open`**. Jika RPC `cast_vote` tidak mengecek status, pemilih bisa mencoblos saat voting ditutup. Pastikan guard status ada di RPC dan tambahkan juga di UI/action untuk KPK-26.

---

## 8. Penjelasan Tiap Halaman

### 8.1 Halaman Klien (Voter)

| Route | Akses | Tipe | File | Fungsi |
|---|---|---|---|---|
| `/` | publik | Server | `src/app/page.tsx` | Landing + tombol Login |
| `/login` | publik (redirect jika sudah login) | Client | `src/app/(client)/login/page.tsx` | Google / manual + captcha + fingerprint |
| `/welcome` | voter | Server | `src/app/(client)/welcome/page.tsx` | Sapaan + panduan |
| `/profile` | voter | Client | `src/app/(client)/profile/page.tsx` | Ganti password |
| `/voting` | voter | Client | `src/app/(client)/voting/page.tsx` | Bilik suara + ambil token + submit |
| `/voting/submit` | voter* | Server | `src/app/(client)/voting/submit/page.tsx` | Konfirmasi suara |

\* Tidak ada guard khusus selain middleware karena berada di bawah `/voting`.

**Landing `/`** — `Header` + `Welcome`. Menampilkan branding KPK 26 dan tombol Login. Tidak menampilkan status voting.

**Login `/login`** — Form dua mode. Wajib menyelesaikan Turnstile; tombol nonaktif hingga `deviceId` dan `captchaToken` siap. Error Google (`?error=...`) ditampilkan dari query string. Loading tetap aktif saat redirect OAuth.

**Welcome `/welcome`** — Membaca `voter_session` untuk nama. Dua kelompok accordion: (1) amankan akun/ganti password, (2) langkah di hari pemilihan (buka bilik suara, ambil token via bot `@KPK_26Bot`).

**Profile `/profile`** — Hanya ganti password (tidak ada edit profil lain). Pesan sukses/gagal inline.

**Voting `/voting`** — Daftar kandidat dari cache. Tombol ambil token membuka Telegram (skema `tg://` + fallback). Panel konfirmasi bawah menampilkan paslon terpilih, input token, tombol SAHKAN/Batal. Jika kandidat kosong → "Memuat data kandidat...".

**Submit `/voting/submit`** — Halaman statis "Terima Kasih", tanpa cek apakah user benar-benar sudah vote.

### 8.2 Halaman Admin

| Route | Akses | Tipe | File | Fungsi |
|---|---|---|---|---|
| `/admin/login` | publik | Client | `src/app/(admin)/admin/login/page.tsx` | Login admin + Turnstile |
| `/admin/dashboard` | admin | Client | `src/app/(admin)/admin/dashboard/page.tsx` | Status/jadwal voting, token manual, import CSV |
| `/admin/candidates` | admin | Server | `src/app/(admin)/admin/candidates/page.tsx` | CRUD kandidat |
| `/admin/voters` | admin | Server | `src/app/(admin)/admin/voters/page.tsx` | Daftar pemilih + aksi reset |
| `/admin/result` | admin | Server | `src/app/(admin)/admin/result/page.tsx` | Real count + statistik angkatan |
| `/admin/spammers` | admin | Server | `src/app/(admin)/admin/spammers/page.tsx` | Deteksi device dipakai >1 akun |

**Admin Layout** (`src/app/(admin)/layout.tsx`) — Sidebar desktop + drawer mobile. Menu: Dashboard, Data Kandidat, Data Pemilih, Hasil Suara, Deteksi Multi-Login. Tombol Logout. Halaman login dirender tanpa sidebar.

**Admin Login** — `adminLogin`: verifikasi Turnstile → bandingkan `ADMIN_USERNAME`/`ADMIN_PASSWORD` dari env → set `admin_session=authenticated` (httpOnly, secure di production, 24 jam) → `/admin/dashboard`.

**Dashboard** — 
- **Status voting**: tampilkan `OPEN`/`CLOSED`, form jadwal otomatis (mulai/selesai), tombol simpan/hapus jadwal, serta tombol BUKA/TUTUP MANUAL (dinonaktifkan saat jadwal aktif).
- **Backup Token Generator**: opsional input NIM untuk memastikan belum vote; menampilkan token 6 karakter.
- **Bulk Import Pemilih**: textarea CSV `NIM,Nama,Password` per baris; password di-hash bcrypt per batch 25; `upsert` ke `voters`.

**Data Kandidat** — Form tambah (nomor, nama, NIM, path foto, visi, misi) + daftar kandidat dengan tombol hapus. Setelah tambah/hapus: `revalidatePath` dan `revalidateTag('candidates')` agar `/voting` ikut update. `revalidate = 3600` + tombol Refresh manual.

**Data Pemilih** — Tabel NIM, nama, status vote. Aksi per baris (`VoterActions`): **Ubah Pass** (prompt), **Reset Device**, **Reset TG** (konfirmasi). `revalidate = 3600` + Refresh manual.

**Hasil Suara** — Perolehan suara per kandidat (bar + persentase + penanda "Memimpin"), total suara sah, partisipasi `sudah/total`, status **Data Sinkron / Data Selisih** (membandingkan jumlah `has_voted` vs total `vote_count`), dan tabel partisipasi per angkatan (2 digit awal NIM). `revalidate = 3600` + Refresh manual.

**Deteksi Multi-Login** — `getSpammers()` mengelompokkan `voters.device_id` yang dipakai >1 akun, menampilkan device, jumlah akun, NIM, nama, status vote. `revalidate = 3600` + Refresh manual.

### 8.3 API Routes

| Route | Method | Fungsi | Catatan |
|---|---|---|---|
| `/api/auth/google/callback` | GET | Tukar code OAuth, verifikasi, set session | state hanya membawa `deviceId` |
| `/api/telegram` | POST | Webhook bot Telegram | **tanpa verifikasi secret token** |

Middleware **melewati semua `/api`** (`return NextResponse.next()`), jadi keamanan API bergantung pada validasi internal masing-masing route.

---

## 9. Workflow Admin

```mermaid
flowchart TD
  A["/admin/login"] -->|Turnstile + kredensial env| B["admin_session"]
  B --> C["/admin/dashboard"]
  C --> D["Atur jadwal / toggle status"]
  C --> E["Import CSV pemilih"]
  C --> F["Generate token backup"]
  C --> G["/admin/candidates"]
  C --> H["/admin/voters"]
  C --> I["/admin/result"]
  C --> J["/admin/spammers"]
  H --> K["Ubah pass / Reset device / Reset TG"]
  G --> L["Tambah / hapus kandidat -> revalidate cache"]
```

Urutan operasional yang disarankan:

1. Import data pemilih (CSV) di Dashboard.
2. Tambah kandidat di Data Kandidat.
3. Atur jadwal voting (atau buka manual).
4. Pantau partisipasi di Hasil Suara & Deteksi Multi-Login.
5. Gunakan token backup hanya untuk kendala darurat.

---

## 10. Middleware & Proteksi Route

File: `src/middleware.ts`.

- Abaikan aset statis (`/_next`, `/static`, path ber-ekstensi file).
- `/api/*` → lolos (proteksi ditangani Cloudflare/internal route).
- `/admin/*`:
  - Ada `voter_session` → redirect `/welcome`.
  - Tidak ada `admin_session` dan bukan `/admin/login` → redirect `/admin/login`.
  - Sudah login admin tapi buka `/admin/login` → redirect `/admin/dashboard`.
- Halaman voter (`/welcome`, `/profile`, `/voting`) dan `/login`:
  - Ada `admin_session` → redirect `/admin/dashboard`.
  - Tidak ada `voter_session` di halaman voter → redirect `/login`.
  - Sudah login voter buka `/login` → redirect `/welcome` (kecuali ada `?error`).
- `/`:
  - `admin_session` → `/admin/dashboard`.
  - `voter_session` → `/welcome`.

---

## 11. Peta Server Actions

| Action | File | Akses | Fungsi |
|---|---|---|---|
| `adminLogin` | `actions/auth.ts` | publik | login admin + captcha |
| `clientLogin` | `actions/auth.ts` | publik | login manual + captcha + device limit |
| `changeClientPassword` | `actions/auth.ts` | voter | ganti password |
| `logout` | `actions/auth.ts` | semua | hapus session |
| `googleLogin` | `actions/auth-google.ts` | publik | mulai OAuth + pre-check |
| `submitVote` | `actions/vote.ts` | voter | panggil RPC `cast_vote` |
| `getTelegramLink` | `actions/vote.ts` | voter | buat kode verifikasi Telegram |
| `getCandidates` | `actions/vote.ts` | voter | daftar kandidat (cache) |
| `addCandidate` / `deleteCandidate` | `actions/candidate.ts` | admin | CRUD kandidat |
| `bulkImport` | `actions/admin.ts` | admin | import CSV pemilih |
| `generateManualToken` | `actions/admin.ts` | admin | token backup |
| `resetVoterPassword` / `resetVoterDevice` / `resetVoterTelegram` | `actions/admin.ts` | admin | reset per pemilih |
| `setVotingSchedule` / `clearVotingSchedule` / `toggleVoting` | `actions/admin.ts` | admin | kontrol status & jadwal |
| `getVotingState` / `getVotingStatus` / `getScheduleData` | `actions/admin.ts` | admin | baca status/jadwal |
| `getVoterStatistics` | `actions/admin.ts` | admin | statistik partisipasi |
| `manualRefreshData` | `actions/admin.ts` | admin | `revalidatePath` manual |
| `getSpammers` | `actions/admin.ts` | admin | deteksi device duplikat |

> Catatan: `generateManualToken`, `bulkImport`, `reset*`, `toggleVoting`, `setVotingSchedule`, dan `getVoterStatistics` **tidak memanggil `checkAdminAuth()`** — berbeda dengan `candidate.ts`. Proteksinya saat ini mengandalkan middleware (halaman) dan pemanggilan dari UI admin. Ini celah yang perlu ditutup di KPK-26 dengan otorisasi eksplisit di setiap action.

---

## 12. Lapisan Keamanan Saat Ini

| Lapisan | Status |
|---|---|
| Captcha Turnstile (voter & admin) | ✅ |
| Password bcrypt (cost 10) | ✅ |
| Cookie `httpOnly` + `secure` (production) | ✅ |
| Service role key hanya server | ✅ |
| Device fingerprint + lock + batas 10 akun | ✅ |
| Binding Telegram 1:1 (anti-joki) | ✅ |
| 1 NIM 1 suara | ✅ (via `has_voted` + RPC) |
| Token sekali pakai | ✅ (via `is_used`) |
| Jadwal/status voting | ✅ (admin), ⚠️ tidak dicek di jalur client |
| Admin route middleware | ✅ |
| DDoS/rate limit edge | ✅ (Cloudflare, di luar repo) |
| Verifikasi signature webhook Telegram | ❌ belum ada |
| Token CSPRNG | ❌ pakai `Math.random()` |
| Migrasi/SQL schema di repo | ❌ tidak ada |
| Otorisasi eksplisit di semua action admin | ⚠️ sebagian belum |
| Test otomatis | ❌ tidak ada |

---

## 13. Temuan & Rekomendasi untuk KPK-26

Prioritas tinggi:

1. **Simpan schema & RPC sebagai migrasi** (`supabase/migrations`). Saat ini `cast_vote` tidak terlihat di repo sehingga sulit diaudit.
2. **Pastikan `cast_vote` mengecek `voting_status = open`** dan berjalan atomik (transaksi). Tambahkan juga guard status di `/voting` dan `getTelegramLink`.
3. **Ikat token ke NIM** (tambah `voting_tokens.nim`, `expires_at`) dan cek di RPC (`token.nim = p_nim`). Ini mencegah token dipakai NIM lain.
4. **Ganti `Math.random()` dengan CSPRNG** (`crypto.randomInt` / `crypto.randomUUID`) dan perpanjang token (mis. 8–10 karakter).
5. **Verifikasi webhook Telegram** dengan `X-Telegram-Bot-Api-Secret-Token` (set saat `setWebhook`) dan batasi endpoint.
6. **Seragamkan device lock** Google vs manual (pilih: selalu tolak pindah perangkat, atau selalu izinkan selama kuota).
7. **Tambahkan otorisasi (`checkAdminAuth`) di semua action admin** yang belum memilikinya.
8. **Tambahkan expiry pada token admin manual** dan catat `generated_for`.

Prioritas menengah:

9. Perbaiki label dokumentasi lama: captcha memakai **Turnstile**, bukan reCAPTCHA.
10. Konsistenkan cooldown ambil token (teks 100 detik vs timer 30 detik).
11. Validasi `state` OAuth dengan nonce tersimpan (anti-CSRF OAuth).
12. Tambahkan cleanup otomatis untuk `telegram_verifications` kedaluwarsa dan token tak terpakai.
13. Pertimbangkan rate limit per NIM/IP di server action (bukan hanya per device).
14. Tambahkan halaman/endpoint status publik (opsional) agar voter tahu voting buka/tutup.
15. Tambahkan test (unit untuk action kritis, integrasi untuk alur vote).
16. Pertimbangkan audit log admin (siapa reset apa, kapan).

---

## 14. Setup & Deployment (ringkas)

1. Siapkan project Supabase, buat tabel + RPC `cast_vote` (lihat §5).
2. Buat file `.env` (lihat §4) — jangan commit.
3. Konfigurasi Google OAuth:
   - Authorized redirect URI: `<NEXT_PUBLIC_BASE_URL>/api/auth/google/callback`
   - Batasi domain `mail.unej.ac.id`.
4. Konfigurasi Cloudflare Turnstile (site key + secret).
5. Konfigurasi bot Telegram:
   - Set webhook ke `<NEXT_PUBLIC_BASE_URL>/api/telegram`.
   - Set `NEXT_PUBLIC_BOT_USERNAME`.
6. Jalankan `npm install` lalu `npm run dev`.
7. Build produksi: `npm run build && npm run start` (atau deploy ke Vercel).
8. Proteksi edge (Cloudflare) untuk rate limit/DDoS.

---

## 15. Ringkasan Alur dalam Satu Kalimat

**Login (Google/manual + captcha + fingerprint + device lock) → ambil kode di `/voting` → verifikasi & terbit token via bot Telegram (1 Telegram = 1 NIM) → pilih paslon + masukkan token → RPC `cast_vote` mencatat 1 suara (1 NIM = 1 suara, token sekali pakai) → halaman terima kasih; admin mengatur jadwal, kandidat, pemilih, hasil, dan deteksi multi-login.**

---

## 16. Lampiran: Perbedaan DOKUMENTASI.md Lama vs Kode

| Poin | DOKUMENTASI.md | Kode aktual |
|---|---|---|
| Captcha login | disebut "reCAPTCHA" | **Cloudflare Turnstile** |
| Batas akun/device | 10 | 10 (`MAX_ACCOUNTS_PER_DEVICE`) |
| Login Google device lock | "ditolak jika terikat perangkat lain" | benar untuk Google; manual boleh pindah selama kuota |
| Ambil token saat sudah vote | "tidak bisa" | benar (`has_voted` dicek) |
| Cek status voting di voter | tidak disebut | **tidak ada** di `/voting`/`getTelegramLink` |
| Token | 6 karakter | 6 karakter, `Math.random()` |
| Token terikat NIM | tidak disebut | **tidak** |
| Expiry kode Telegram | 15 menit | mengandalkan default DB (tidak di-set di kode) |
| Otorisasi action admin | "semua route `/admin/*` dilindungi middleware" | benar untuk halaman; sebagian action admin tanpa cek eksplisit |

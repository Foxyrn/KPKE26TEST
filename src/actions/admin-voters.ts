"use server";

import { randomInt } from "crypto";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { formatVoterName } from "@/lib/format";
import { getStudentNameMap, getStudents } from "@/lib/student-data";
import { getSupabaseAdmin } from "@/lib/supabase";

const NIM_PATTERN = /^\d{6,20}$/;
const DEFAULT_NAME = "Mahasiswa";
const PASSWORD_LENGTH = 8;
const EMERGENCY_TOKEN_LENGTH = 8;
const EMERGENCY_TOKEN_TTL_MINUTES = 15;
const MAX_BACKUP_LENGTH = 10 * 1024 * 1024;

const PASSWORD_CHARS =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
const PASSWORD_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const PASSWORD_DIGITS = "23456789";
const TOKEN_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type ImportEntry = {
  nim: string;
  name?: string;
  password?: string;
};

type Credential = {
  nim: string;
  name?: string;
  password: string;
};

type BackupVoter = {
  nim: string;
  name: string;
  password_plain: string | null;
  password_hash: string;
  has_voted: boolean;
  is_active: boolean;
  device_id: string | null;
  telegram_chat_id: number | string | null;
  created_at?: string;
};

function normalizeNim(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const nim = String(value).trim();
  return NIM_PATTERN.test(nim) ? nim : null;
}

function generatePassword(length = PASSWORD_LENGTH): string {
  const chars: string[] = [
    PASSWORD_LETTERS[randomInt(PASSWORD_LETTERS.length)],
    PASSWORD_DIGITS[randomInt(PASSWORD_DIGITS.length)],
  ];

  while (chars.length < length) {
    chars.push(PASSWORD_CHARS[randomInt(PASSWORD_CHARS.length)]);
  }

  for (let index = chars.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [chars[index], chars[swapIndex]] = [chars[swapIndex], chars[index]];
  }

  return chars.join("");
}

function generateToken(length = EMERGENCY_TOKEN_LENGTH): string {
  let token = "";
  for (let index = 0; index < length; index += 1) {
    token += TOKEN_CHARS[randomInt(TOKEN_CHARS.length)];
  }
  return token;
}

function toTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toBoolean(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

function toTelegramChatId(value: unknown): number | string | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^-?\d+$/.test(trimmed)) return trimmed;
  }
  return null;
}

function toCreatedAt(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function parseEntries(parsed: unknown): ImportEntry[] {
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { voters?: unknown }).voters)
      ? (parsed as { voters: unknown[] }).voters
      : [];

  const entries: ImportEntry[] = [];

  for (const item of list) {
    if (typeof item === "string" || typeof item === "number") {
      const nim = normalizeNim(item);
      if (nim) entries.push({ nim });
      continue;
    }

    if (item && typeof item === "object") {
      const row = item as {
        nim?: unknown;
        name?: unknown;
        password?: unknown;
      };
      const nim = normalizeNim(row.nim);
      if (!nim) continue;

      entries.push({
        nim,
        name: typeof row.name === "string" ? row.name.trim() : undefined,
        password:
          typeof row.password === "string" ? row.password : undefined,
      });
    }
  }

  const unique = new Map<string, ImportEntry>();
  for (const entry of entries) {
    unique.set(entry.nim, entry);
  }

  return [...unique.values()];
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function parseCsvEntries(text: string): ImportEntry[] {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ""));
  if (rows.length === 0) return [];

  const header = rows[0].map((cell) => cell.trim().toLowerCase());
  const nimIndex = header.indexOf("nim");
  const passwordIndex = header.indexOf("password");
  const startIndex = nimIndex >= 0 ? 1 : 0;
  const column = nimIndex >= 0 ? nimIndex : 0;

  const entries: ImportEntry[] = [];

  for (let index = startIndex; index < rows.length; index += 1) {
    const cells = rows[index];
    const nim = normalizeNim(cells[column]);
    if (!nim) continue;

    const password =
      passwordIndex >= 0 ? cells[passwordIndex]?.trim() : undefined;

    entries.push({
      nim,
      password: password && password.length > 0 ? password : undefined,
    });
  }

  const unique = new Map<string, ImportEntry>();
  for (const entry of entries) {
    unique.set(entry.nim, entry);
  }

  return [...unique.values()];
}

async function buildBulkRows(entries: ImportEntry[]): Promise<{
  rows: { nim: string; name: string; password: string }[];
  credentials: Credential[];
  missing: string[];
}> {
  const nameMap = await getStudentNameMap(entries.map((entry) => entry.nim));
  const missing = entries
    .filter((entry) => !nameMap.has(entry.nim))
    .map((entry) => entry.nim);
  const validEntries = entries.filter((entry) => nameMap.has(entry.nim));

  const rows: { nim: string; name: string; password: string }[] = [];
  const credentials: Credential[] = [];

  for (const entry of validEntries) {
    const fullName = nameMap.get(entry.nim) ?? DEFAULT_NAME;
    const generatedPassword = entry.password ? null : generatePassword();
    const password = entry.password || generatedPassword || "";

    if (generatedPassword) {
      credentials.push({
        nim: entry.nim,
        name: fullName,
        password: generatedPassword,
      });
    }

    rows.push({
      nim: entry.nim,
      name: formatVoterName(fullName),
      password,
    });
  }

  return { rows, credentials, missing };
}

async function insertVotersBulk(
  rows: { nim: string; name: string; password: string }[],
): Promise<number> {
  const admin = getSupabaseAdmin();
  const batchSize = 25;
  let inserted = 0;

  for (let index = 0; index < rows.length; index += batchSize) {
    const batch = rows.slice(index, index + batchSize);
    const { data, error } = await admin.rpc("create_voters_bulk", {
      p_rows: batch,
    });

    if (error) {
      throw new Error(
        `${error.message} (${inserted}/${rows.length} data tersimpan)`,
      );
    }

    inserted += typeof data === "number" ? data : batch.length;
  }

  return inserted;
}

async function findExistingNims(nims: string[]): Promise<Set<string>> {
  const admin = getSupabaseAdmin();
  const existing = new Set<string>();

  for (let index = 0; index < nims.length; index += 500) {
    const { data, error } = await admin
      .from("voters")
      .select("nim")
      .in("nim", nims.slice(index, index + 500));

    if (error) throw new Error(error.message);

    for (const row of (data ?? []) as { nim: string }[]) {
      existing.add(row.nim);
    }
  }

  return existing;
}

export async function addVoter(formData: FormData) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const nim = normalizeNim(formData.get("nim"));
  if (!nim) {
    return { success: false, message: "NIM tidak valid (hanya angka)." };
  }

  try {
    const existing = await findExistingNims([nim]);
    if (existing.has(nim)) {
      return { success: false, message: `NIM ${nim} sudah terdaftar.` };
    }

    const { rows, credentials, missing } = await buildBulkRows([{ nim }]);
    if (rows.length === 0 || missing.length > 0) {
      return {
        success: false,
        message: `NIM ${nim} tidak ada di Database mahasiswa.`,
      };
    }

    const admin = getSupabaseAdmin();
    const { data: inserted, error } = await admin.rpc(
      "create_voters_bulk",
      { p_rows: rows },
    );

    if (error) {
      return { success: false, message: error.message };
    }
    if (!inserted) {
      return { success: false, message: `NIM ${nim} gagal ditambahkan.` };
    }

    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: `NIM ${nim} ditambahkan. Password: ${
        credentials[0]?.password ?? "-"
      }`,
      credential: credentials[0],
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal menambah pemilih.",
    };
  }
}

export async function updateVoterName(nim: string, name: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const normalizedNim = normalizeNim(nim);
  if (!normalizedNim) {
    return { success: false, message: "NIM tidak valid." };
  }

  const formattedName = formatVoterName(String(name ?? ""));
  if (!formattedName) {
    return { success: false, message: "Nama tidak boleh kosong." };
  }
  if (formattedName.length > 80) {
    return { success: false, message: "Nama maksimal 80 karakter." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("voters")
      .update({ name: formattedName })
      .eq("nim", normalizedNim);

    if (error) {
      return { success: false, message: error.message };
    }

    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: `Nama ${normalizedNim} diperbarui menjadi ${formattedName}.`,
      name: formattedName,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal mengubah nama.",
    };
  }
}

export async function resetVoterPassword(nim: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const normalizedNim = normalizeNim(nim);
  if (!normalizedNim) {
    return { success: false, message: "NIM tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const password = generatePassword();
    const { data: updated, error } = await admin.rpc("set_voter_password", {
      p_nim: normalizedNim,
      p_password: password,
    });

    if (error) {
      return { success: false, message: error.message };
    }
    if (!updated) {
      return { success: false, message: "NIM tidak ditemukan." };
    }

    revalidatePath("/admin/voters");

    return {
      success: true,
      message: `Password NIM ${normalizedNim} berhasil direset.`,
      credential: { nim: normalizedNim, password },
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal mereset password.",
    };
  }
}

export async function setVoterActive(nim: string, active: boolean) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const normalizedNim = normalizeNim(nim);
  if (!normalizedNim) {
    return { success: false, message: "NIM tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("voters")
      .update({ is_active: Boolean(active) })
      .eq("nim", normalizedNim);

    if (error) {
      return { success: false, message: error.message };
    }

    revalidatePath("/admin/voters");

    return {
      success: true,
      message: active
        ? `Pemilih ${normalizedNim} diaktifkan.`
        : `Pemilih ${normalizedNim} dinonaktifkan.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal mengubah status.",
    };
  }
}

export async function restartVoterSession(nim: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const normalizedNim = normalizeNim(nim);
  if (!normalizedNim) {
    return { success: false, message: "NIM tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.rpc("restart_voter_session", {
      p_nim: normalizedNim,
    });

    if (error) {
      return { success: false, message: error.message };
    }
    if (!data) {
      return { success: false, message: "Pemilih tidak ditemukan." };
    }

    revalidatePath("/admin/voters");
    return {
      success: true,
      message: `Sesi ${normalizedNim} dihentikan.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menghentikan sesi pemilih.",
    };
  }
}

export async function generateEmergencyToken(nim: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const normalizedNim = normalizeNim(nim);
  if (!normalizedNim) {
    return { success: false, message: "NIM tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: voter, error: voterError } = await admin
      .from("voters")
      .select("nim, has_voted")
      .eq("nim", normalizedNim)
      .maybeSingle();

    if (voterError) {
      return { success: false, message: voterError.message };
    }
    if (!voter) {
      return { success: false, message: "Pemilih tidak ditemukan." };
    }
    if (voter.has_voted) {
      return {
        success: false,
        message: "Pemilih sudah menggunakan hak suara.",
      };
    }

    const { error: clearError } = await admin
      .from("voting_tokens")
      .delete()
      .eq("generated_for", normalizedNim)
      .eq("is_used", false);

    if (clearError) {
      return { success: false, message: clearError.message };
    }

    const expiresAt = new Date(
      Date.now() + EMERGENCY_TOKEN_TTL_MINUTES * 60_000,
    ).toISOString();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const token = generateToken();
      const { error } = await admin.from("voting_tokens").insert({
        token,
        generated_for: normalizedNim,
        is_used: false,
        expires_at: expiresAt,
      });

      if (!error) {
        revalidatePath("/admin/voters");
        return {
          success: true,
          message: `Token darurat untuk ${normalizedNim} dibuat.`,
          token,
          expiresAt,
        };
      }

      if (error.code !== "23505") {
        return { success: false, message: error.message };
      }
    }

    return {
      success: false,
      message: "Gagal membuat token unik. Silakan coba lagi.",
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal membuat token darurat.",
    };
  }
}

export async function deleteVoter(nim: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const normalizedNim = normalizeNim(nim);
  if (!normalizedNim) {
    return { success: false, message: "NIM tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("voters")
      .delete()
      .eq("nim", normalizedNim);

    if (error) {
      return { success: false, message: error.message };
    }

    await admin
      .from("voting_tokens")
      .delete()
      .eq("generated_for", normalizedNim);

    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");

    return { success: true, message: `Pemilih ${normalizedNim} dihapus.` };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : "Gagal menghapus.",
    };
  }
}

export async function deleteAllVoters() {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  try {
    const admin = getSupabaseAdmin();
    const { error } = await admin.from("voters").delete().neq("nim", "");

    if (error) {
      return { success: false, message: error.message };
    }

    await admin.from("voting_tokens").delete().neq("token", "");
    await admin.from("candidates").update({ vote_count: 0 }).neq("id", 0);

    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/results");

    return {
      success: true,
      message: "Semua data pemilih dihapus dan suara kandidat direset.",
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal menghapus semua data.",
    };
  }
}

export async function loadVotersBackup(payload: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  if (typeof payload !== "string" || payload.trim().length === 0) {
    return { success: false, message: "File backup kosong." };
  }
  if (payload.length > MAX_BACKUP_LENGTH) {
    return { success: false, message: "File backup maksimal 10 MB." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { success: false, message: "File backup bukan JSON yang valid." };
  }

  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed &&
        typeof parsed === "object" &&
        Array.isArray((parsed as { voters?: unknown }).voters)
      ? (parsed as { voters: unknown[] }).voters
      : [];

  const unique = new Map<string, Record<string, unknown>>();
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const nim = normalizeNim(row.nim);
    if (!nim) continue;
    unique.set(nim, row);
  }

  if (unique.size === 0) {
    return { success: false, message: "Tidak ada data pemilih valid di file." };
  }

  const admin = getSupabaseAdmin();
  const nameMap = await getStudentNameMap([...unique.keys()]);
  const rows: BackupVoter[] = [];
  const credentials: Credential[] = [];
  const missingHashNims: string[] = [];

  for (const [nim, row] of unique) {
    const passwordPlain =
      typeof row.password_plain === "string" && row.password_plain.length > 0
        ? row.password_plain
        : null;
    const passwordHash =
      typeof row.password_hash === "string" &&
      /^\$2[aby]\$/.test(row.password_hash)
        ? row.password_hash
        : "";
    let plain = passwordPlain;

    if (!passwordHash) {
      missingHashNims.push(nim);
      if (!plain) {
        plain = generatePassword();
        credentials.push({
          nim,
          name: nameMap.get(nim) ?? toTrimmedString(row.name) ?? undefined,
          password: plain,
        });
      }
    }

    rows.push({
      nim,
      name: formatVoterName(
        nameMap.get(nim) ?? toTrimmedString(row.name) ?? DEFAULT_NAME,
      ),
      password_plain: plain,
      password_hash: passwordHash,
      has_voted: toBoolean(row.has_voted),
      is_active:
        row.is_active === undefined ? true : toBoolean(row.is_active),
      device_id: toTrimmedString(row.device_id),
      telegram_chat_id: toTelegramChatId(row.telegram_chat_id),
      created_at: toCreatedAt(row.created_at),
    });
  }

  let loaded = 0;

  for (const row of rows) {
    const { error } = await admin
      .from("voters")
      .upsert(row, { onConflict: "nim" });

    if (error) {
      return {
        success: false,
        message: `Gagal memuat NIM ${row.nim}: ${error.message}`,
        credentials,
      };
    }

    loaded += 1;
  }

  if (missingHashNims.length > 0) {
    for (let index = 0; index < missingHashNims.length; index += 25) {
      const batch = missingHashNims.slice(index, index + 25);
      const { error } = await admin.rpc("hash_voter_passwords", {
        p_nims: batch,
      });

      if (error) {
        return {
          success: false,
          message: `Gagal meng-hash password: ${error.message}`,
          credentials,
        };
      }
    }
  }

  revalidatePath("/admin/voters");
  revalidatePath("/admin/dashboard");

  const parts = [`${loaded} data pemilih dimuat/diperbarui.`];
  if (credentials.length > 0) {
    parts.push(`${credentials.length} password baru digenerate.`);
  }

  return { success: true, message: parts.join(" "), credentials };
}

export async function importVoters(formData: FormData) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, message: "Pilih file JSON/CSV terlebih dahulu." };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { success: false, message: "File maksimal 2 MB." };
  }

  const isCsv =
    file.name.toLowerCase().endsWith(".csv") ||
    file.type.includes("csv");

  let entries: ImportEntry[];

  if (isCsv) {
    entries = parseCsvEntries(await file.text());
  } else {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      return { success: false, message: "File JSON tidak valid." };
    }
    entries = parseEntries(parsed);
  }

  if (entries.length === 0) {
    return { success: false, message: "Tidak ada NIM valid dalam file." };
  }

  try {
    const existing = await findExistingNims(entries.map((entry) => entry.nim));
    const newEntries = entries.filter((entry) => !existing.has(entry.nim));

    if (newEntries.length === 0) {
      return {
        success: true,
        message: `Semua NIM sudah terdaftar (${existing.size} dilewati). Tidak ada data baru.`,
        credentials: [],
      };
    }

    const { rows, credentials, missing } = await buildBulkRows(newEntries);

    if (rows.length === 0) {
      return {
        success: false,
        message:
          missing.length > 0
            ? `Tidak ada NIM yang cocok di Database: ${missing
                .slice(0, 10)
                .join(", ")}${missing.length > 10 ? ", ..." : ""}.`
            : "Tidak ada NIM baru untuk diproses.",
        credentials: [],
      };
    }

    const insertedCount = await insertVotersBulk(rows);

    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");

    const parts = [
      `${insertedCount} NIM baru diproses.`,
      `${existing.size} NIM sudah ada dilewati.`,
    ];
    if (missing.length > 0) {
      parts.push(
        `${missing.length} NIM tidak ada di Database: ${missing
          .slice(0, 10)
          .join(", ")}${missing.length > 10 ? ", ..." : ""}.`,
      );
    }

    return {
      success: true,
      message: parts.join(" "),
      credentials,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal import pemilih.",
    };
  }
}

export async function importAllStudents() {
  if (!(await getAdminSession())) {
    return {
      success: false,
      message: "Sesi admin tidak valid.",
      credentials: [],
    };
  }

  try {
    const students = await getStudents();
    if (students.length === 0) {
      return {
        success: false,
        message: "Database mahasiswa masih kosong.",
        credentials: [],
      };
    }

    const existing = await findExistingNims(
      students.map((student) => student.nim),
    );
    const entries = students
      .filter((student) => !existing.has(student.nim))
      .map((student) => ({ nim: student.nim }));

    if (entries.length === 0) {
      return {
        success: true,
        message: `Semua NIM di Database sudah menjadi pemilih (${existing.size} dilewati).`,
        credentials: [],
      };
    }

    const studentMap = new Map(
      students.map((student) => [student.nim, student]),
    );
    const credentials: Credential[] = [];
    const rows = entries.map((entry) => {
      const fullName = studentMap.get(entry.nim)?.name ?? DEFAULT_NAME;
      const password = generatePassword();
      credentials.push({ nim: entry.nim, name: fullName, password });
      return {
        nim: entry.nim,
        name: formatVoterName(fullName),
        password,
      };
    });

    const insertedCount = await insertVotersBulk(rows);

    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: `${insertedCount} pemilih baru ditambahkan dari Database. ${existing.size} NIM sudah ada dilewati.`,
      credentials,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal import pemilih dari Database.",
      credentials: [],
    };
  }
}

export async function prepareImportFromDatabase() {
  if (!(await getAdminSession())) {
    return {
      success: false,
      message: "Sesi admin tidak valid.",
      entries: [] as { nim: string }[],
      existing: 0,
    };
  }

  try {
    const students = await getStudents();
    if (students.length === 0) {
      return {
        success: false,
        message: "Database mahasiswa masih kosong.",
        entries: [] as { nim: string }[],
        existing: 0,
      };
    }

    const existing = await findExistingNims(
      students.map((student) => student.nim),
    );
    const entries = students
      .filter((student) => !existing.has(student.nim))
      .map((student) => ({ nim: student.nim }));

    return {
      success: true,
      message:
        entries.length > 0
          ? `${entries.length} NIM siap diimport.`
          : "Semua NIM di Database sudah menjadi pemilih.",
      entries,
      existing: existing.size,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menyiapkan import dari Database.",
      entries: [] as { nim: string }[],
      existing: 0,
    };
  }
}

export async function prepareImportFromFile(formData: FormData) {
  if (!(await getAdminSession())) {
    return {
      success: false,
      message: "Sesi admin tidak valid.",
      entries: [] as { nim: string; password?: string }[],
      missing: [] as string[],
      existing: 0,
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return {
      success: false,
      message: "Pilih file JSON/CSV terlebih dahulu.",
      entries: [] as { nim: string; password?: string }[],
      missing: [] as string[],
      existing: 0,
    };
  }
  if (file.size > 2 * 1024 * 1024) {
    return {
      success: false,
      message: "File maksimal 2 MB.",
      entries: [] as { nim: string; password?: string }[],
      missing: [] as string[],
      existing: 0,
    };
  }

  const isCsv =
    file.name.toLowerCase().endsWith(".csv") ||
    file.type.includes("csv");

  let parsedEntries: ImportEntry[];

  if (isCsv) {
    parsedEntries = parseCsvEntries(await file.text());
  } else {
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      return {
        success: false,
        message: "File JSON tidak valid.",
        entries: [] as { nim: string; password?: string }[],
        missing: [] as string[],
        existing: 0,
      };
    }
    parsedEntries = parseEntries(parsed);
  }

  if (parsedEntries.length === 0) {
    return {
      success: false,
      message: "Tidak ada NIM valid dalam file.",
      entries: [] as { nim: string; password?: string }[],
      missing: [] as string[],
      existing: 0,
    };
  }

  try {
    const existing = await findExistingNims(
      parsedEntries.map((entry) => entry.nim),
    );
    const newEntries = parsedEntries.filter(
      (entry) => !existing.has(entry.nim),
    );
    const nameMap = await getStudentNameMap(
      newEntries.map((entry) => entry.nim),
    );
    const missing = newEntries
      .filter((entry) => !nameMap.has(entry.nim))
      .map((entry) => entry.nim);
    const valid = newEntries.filter((entry) => nameMap.has(entry.nim));

    return {
      success: true,
      message:
        valid.length > 0
          ? `${valid.length} NIM siap diimport.`
          : "Tidak ada NIM baru untuk diimport.",
      entries: valid.map((entry) => ({
        nim: entry.nim,
        password: entry.password,
      })),
      missing,
      existing: existing.size,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menyiapkan import dari file.",
      entries: [] as { nim: string; password?: string }[],
      missing: [] as string[],
      existing: 0,
    };
  }
}

export async function importVoterBatch(
  entries: { nim: string; password?: string }[],
) {
  if (!(await getAdminSession())) {
    return {
      success: false,
      message: "Sesi admin tidak valid.",
      inserted: 0,
      skipped: 0,
      credentials: [] as Credential[],
      missing: [] as string[],
    };
  }

  const batch = entries.slice(0, 25);
  if (batch.length === 0) {
    return {
      success: true,
      message: "Tidak ada data.",
      inserted: 0,
      skipped: 0,
      credentials: [] as Credential[],
      missing: [] as string[],
    };
  }

  try {
    const nameMap = await getStudentNameMap(
      batch.map((entry) => entry.nim),
    );
    const valid = batch.filter((entry) => nameMap.has(entry.nim));
    const missing = batch
      .filter((entry) => !nameMap.has(entry.nim))
      .map((entry) => entry.nim);

    if (valid.length === 0) {
      return {
        success: true,
        message: "NIM tidak ada di Database.",
        inserted: 0,
        skipped: batch.length,
        credentials: [] as Credential[],
        missing,
      };
    }

    const credentials: Credential[] = [];
    const rows = valid.map((entry) => {
      const fullName = nameMap.get(entry.nim) ?? DEFAULT_NAME;
      const generatedPassword = entry.password ? null : generatePassword();
      const password = entry.password || generatedPassword || "";

      if (generatedPassword) {
        credentials.push({
          nim: entry.nim,
          name: fullName,
          password: generatedPassword,
        });
      }

      return {
        nim: entry.nim,
        name: formatVoterName(fullName),
        password,
      };
    });

    const admin = getSupabaseAdmin();
    const { data, error } = await admin.rpc("create_voters_bulk", {
      p_rows: rows,
    });

    if (error) {
      return {
        success: false,
        message: error.message,
        inserted: 0,
        skipped: 0,
        credentials,
        missing,
      };
    }

    const inserted = typeof data === "number" ? data : rows.length;

    return {
      success: true,
      message: "OK",
      inserted,
      skipped: valid.length - inserted + missing.length,
      credentials,
      missing,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal import batch pemilih.",
      inserted: 0,
      skipped: 0,
      credentials: [] as Credential[],
      missing: [] as string[],
    };
  }
}

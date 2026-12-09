"use server";

import { randomInt } from "crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { getSupabaseAdmin } from "@/lib/supabase";

const NIM_PATTERN = /^\d{6,20}$/;
const DEFAULT_NAME = "Mahasiswa";
const PASSWORD_COST = 10;
const PASSWORD_LENGTH = 8;
const FIXED_TOKEN_LENGTH = 12;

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

type VoterRow = {
  nim: string;
  name: string;
  password_hash: string;
  password_plain: string;
  has_voted: boolean;
  fixed_token: string;
};

type Credential = {
  nim: string;
  password: string;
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

function generateFixedToken(length = FIXED_TOKEN_LENGTH): string {
  let token = "";
  for (let index = 0; index < length; index += 1) {
    token += TOKEN_CHARS[randomInt(TOKEN_CHARS.length)];
  }
  return token;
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

async function buildRows(
  entries: ImportEntry[],
): Promise<{ rows: VoterRow[]; credentials: Credential[] }> {
  const rows: VoterRow[] = [];
  const credentials: Credential[] = [];

  for (let index = 0; index < entries.length; index += 10) {
    const chunk = entries.slice(index, index + 10);
    const hashed = await Promise.all(
      chunk.map(async (entry) => {
        const generatedPassword = entry.password ? null : generatePassword();
        const password = entry.password || generatedPassword || "";

        if (generatedPassword) {
          credentials.push({ nim: entry.nim, password: generatedPassword });
        }

        return {
          nim: entry.nim,
          name: entry.name || DEFAULT_NAME,
          password_hash: await bcrypt.hash(password, PASSWORD_COST),
          password_plain: password,
          has_voted: false,
          fixed_token: generateFixedToken(),
        };
      }),
    );
    rows.push(...hashed);
  }

  return { rows, credentials };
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

async function insertRows(rows: VoterRow[]): Promise<void> {
  const admin = getSupabaseAdmin();

  for (let index = 0; index < rows.length; index += 100) {
    const { error } = await admin
      .from("voters")
      .insert(rows.slice(index, index + 100));

    if (error) {
      throw new Error(error.message);
    }
  }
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

    const { rows, credentials } = await buildRows([{ nim }]);
    await insertRows(rows);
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
    const { data: voter } = await admin
      .from("voters")
      .select("nim")
      .eq("nim", normalizedNim)
      .maybeSingle();

    if (!voter) {
      return { success: false, message: "NIM tidak ditemukan." };
    }

    const password = generatePassword();
    const passwordHash = await bcrypt.hash(password, PASSWORD_COST);
    const { error } = await admin
      .from("voters")
      .update({ password_hash: passwordHash, password_plain: password })
      .eq("nim", normalizedNim);

    if (error) {
      return { success: false, message: error.message };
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

export async function importVoters(formData: FormData) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, message: "Pilih file JSON terlebih dahulu." };
  }
  if (file.size > 2 * 1024 * 1024) {
    return { success: false, message: "File JSON maksimal 2 MB." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return { success: false, message: "File JSON tidak valid." };
  }

  const entries = parseEntries(parsed);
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

    const { rows, credentials } = await buildRows(newEntries);
    await insertRows(rows);
    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");

    return {
      success: true,
      message: `${rows.length} NIM baru diproses. ${existing.size} NIM sudah ada dilewati.`,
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

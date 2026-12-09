"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { getSupabaseAdmin } from "@/lib/supabase";

const NIM_PATTERN = /^\d{6,20}$/;
const DEFAULT_NAME = "Mahasiswa";
const PASSWORD_COST = 10;

type ImportEntry = {
  nim: string;
  name?: string;
  password?: string;
};

type VoterRow = {
  nim: string;
  name: string;
  password_hash: string;
  has_voted: boolean;
};

function normalizeNim(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const nim = String(value).trim();
  return NIM_PATTERN.test(nim) ? nim : null;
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

async function buildRows(entries: ImportEntry[]): Promise<VoterRow[]> {
  const rows: VoterRow[] = [];

  for (let index = 0; index < entries.length; index += 10) {
    const chunk = entries.slice(index, index + 10);
    const hashed = await Promise.all(
      chunk.map(async (entry) => ({
        nim: entry.nim,
        name: entry.name || DEFAULT_NAME,
        password_hash: await bcrypt.hash(
          entry.password || entry.nim,
          PASSWORD_COST,
        ),
        has_voted: false,
      })),
    );
    rows.push(...hashed);
  }

  return rows;
}

async function upsertRows(rows: VoterRow[]): Promise<void> {
  const admin = getSupabaseAdmin();

  for (let index = 0; index < rows.length; index += 100) {
    const { error } = await admin.from("voters").upsert(
      rows.slice(index, index + 100),
      { onConflict: "nim", ignoreDuplicates: true },
    );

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
    const rows = await buildRows([{ nim }]);
    await upsertRows(rows);
    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");
    return {
      success: true,
      message: `NIM ${nim} ditambahkan. Password default: NIM.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal menambah pemilih.",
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
    const rows = await buildRows(entries);
    await upsertRows(rows);
    revalidatePath("/admin/voters");
    revalidatePath("/admin/dashboard");
    return {
      success: true,
      message: `${rows.length} NIM diproses. Password default: NIM (atau dari file).`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal import pemilih.",
    };
  }
}

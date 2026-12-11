import { getSupabaseAdmin } from "@/lib/supabase";

export type StudentRecord = {
  nim: string;
  name: string;
  university: string;
  programStudy: string;
  sourceId: string | null;
  createdAt: string | null;
};

type StudentRow = {
  nim: string;
  name: string;
  university: string | null;
  program_study: string | null;
  source_id: string | null;
  created_at: string | null;
};

function mapStudent(row: StudentRow): StudentRecord {
  return {
    nim: row.nim,
    name: row.name,
    university: row.university ?? "UNIVERSITAS JEMBER",
    programStudy: row.program_study ?? "TEKNIK ELEKTRO",
    sourceId: row.source_id,
    createdAt: row.created_at,
  };
}

export async function getStudents(): Promise<StudentRecord[]> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("student_database")
      .select("nim, name, university, program_study, source_id, created_at")
      .order("nim", { ascending: true });

    return ((data ?? []) as StudentRow[]).map(mapStudent);
  } catch {
    return [];
  }
}

export async function getStudentNameMap(
  nims: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(nims.map((nim) => nim.trim()).filter(Boolean))];

  if (unique.length === 0) return map;

  try {
    const admin = getSupabaseAdmin();

    for (let index = 0; index < unique.length; index += 500) {
      const { data } = await admin
        .from("student_database")
        .select("nim, name")
        .in("nim", unique.slice(index, index + 500));

      for (const row of (data ?? []) as { nim: string; name: string }[]) {
        map.set(row.nim, row.name);
      }
    }
  } catch {
    // anggap tidak ditemukan; pemanggil akan menolak NIM terkait
  }

  return map;
}

export async function getStudentSourceIdMap(
  nims: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = [...new Set(nims.map((nim) => nim.trim()).filter(Boolean))];

  if (unique.length === 0) return map;

  try {
    const admin = getSupabaseAdmin();

    for (let index = 0; index < unique.length; index += 500) {
      const { data } = await admin
        .from("student_database")
        .select("nim, source_id")
        .in("nim", unique.slice(index, index + 500));

      for (const row of (data ?? []) as {
        nim: string;
        source_id: string | null;
      }[]) {
        if (row.source_id) {
          map.set(row.nim, row.source_id);
        }
      }
    }
  } catch {
    // abaikan; link PDDIKTI tidak ditampilkan
  }

  return map;
}

export async function getStudentByNim(
  nim: string,
): Promise<StudentRecord | null> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("student_database")
      .select("nim, name, university, program_study, source_id, created_at")
      .eq("nim", nim)
      .maybeSingle();

    return data ? mapStudent(data as StudentRow) : null;
  } catch {
    return null;
  }
}

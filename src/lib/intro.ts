import { getSupabaseAdmin } from "@/lib/supabase";

// Intro hanya tampil bila kolom voters.intro_seen_at terbaca dan masih null.
// Jika query gagal (mis. migrasi belum dijalankan), intro dilewati agar halaman
// utama tidak pernah terblokir.
export async function shouldShowIntro(nim: string): Promise<boolean> {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("voters")
      .select("intro_seen_at")
      .eq("nim", nim)
      .maybeSingle();

    if (error || !data) return false;
    return data.intro_seen_at == null;
  } catch {
    return false;
  }
}

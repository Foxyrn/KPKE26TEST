"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { getSupabaseAdmin } from "@/lib/supabase";

const NIM_PATTERN = /^\d{6,20}$/;

function clean(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function deleteStudent(nim: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const value = clean(nim);
  if (!NIM_PATTERN.test(value)) {
    return {
      success: false,
      message: "NIM tidak valid (hanya angka, 6-20 digit).",
    };
  }

  try {
    const admin = getSupabaseAdmin();
    const { error } = await admin
      .from("student_database")
      .delete()
      .eq("nim", value);

    if (error) {
      return { success: false, message: error.message };
    }

    revalidatePath("/admin/database");
    revalidatePath("/admin/voters");
    return {
      success: true,
      message: `NIM ${value} dihapus dari Database.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menghapus data mahasiswa.",
    };
  }
}

export async function addStudent(formData: FormData) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const nim = clean(formData.get("nim"));
  if (!NIM_PATTERN.test(nim)) {
    return {
      success: false,
      message: "NIM tidak valid (hanya angka, 6-20 digit).",
    };
  }

  const name = clean(formData.get("name"));
  if (!name) {
    return { success: false, message: "Nama wajib diisi." };
  }

  const university =
    clean(formData.get("university")) || "UNIVERSITAS JEMBER";
  const programStudy =
    clean(formData.get("program_study")) || "TEKNIK ELEKTRO";

  try {
    const admin = getSupabaseAdmin();
    const { error } = await admin.from("student_database").insert({
      nim,
      name,
      university,
      program_study: programStudy,
    });

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          message: `NIM ${nim} sudah ada di Database.`,
        };
      }
      return { success: false, message: error.message };
    }

    revalidatePath("/admin/database");
    return {
      success: true,
      message: `NIM ${nim} ditambahkan ke Database.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menambah data mahasiswa.",
    };
  }
}

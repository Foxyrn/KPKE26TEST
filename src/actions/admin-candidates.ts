"use server";

import sharp from "sharp";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { getSupabaseAdmin } from "@/lib/supabase";

const MAX_BYTES = 5 * 1024 * 1024;
const BUCKET = "candidates";

type PreparedImage = {
  buffer: Buffer;
  contentType: string;
  ext: string;
};

async function prepareImage(file: File): Promise<PreparedImage> {
  const input = Buffer.from(await file.arrayBuffer());

  if (file.type === "image/png" && input.length <= MAX_BYTES) {
    return { buffer: input, contentType: "image/png", ext: "png" };
  }
  if (file.type === "image/jpeg" && input.length <= MAX_BYTES) {
    return { buffer: input, contentType: "image/jpeg", ext: "jpg" };
  }
  if (file.type !== "image/png" && file.type !== "image/jpeg") {
    throw new Error("Format foto harus PNG atau JPEG.");
  }

  let width = 1600;
  let quality = 82;
  let output = input;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    output = await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();

    if (output.length <= MAX_BYTES) break;

    quality = Math.max(40, quality - 8);
    width = Math.max(800, width - 200);
  }

  if (output.length > MAX_BYTES) {
    throw new Error("Gagal mengompres foto di bawah 5 MB.");
  }

  return { buffer: output, contentType: "image/jpeg", ext: "jpg" };
}

export async function createCandidate(formData: FormData) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const number = Number(formData.get("number"));
  const name = String(formData.get("name") ?? "").trim();
  const nim = String(formData.get("nim") ?? "").trim();
  const vision = String(formData.get("vision") ?? "").trim();
  const mission = String(formData.get("mission") ?? "").trim();
  const photo = formData.get("photo");

  if (!Number.isInteger(number) || number <= 0) {
    return { success: false, message: "Nomor urut tidak valid." };
  }
  if (!name) {
    return { success: false, message: "Nama kandidat wajib diisi." };
  }

  const admin = getSupabaseAdmin();

  const { data: existing } = await admin
    .from("candidates")
    .select("id")
    .eq("number", number)
    .maybeSingle();

  if (existing) {
    return { success: false, message: `Nomor urut ${number} sudah dipakai.` };
  }

  let imageSrc: string | null = null;

  try {
    if (photo instanceof File && photo.size > 0) {
      const prepared = await prepareImage(photo);
      const path = `candidate-${number}-${Date.now()}.${prepared.ext}`;
      const { error: uploadError } = await admin.storage
        .from(BUCKET)
        .upload(path, prepared.buffer, {
          contentType: prepared.contentType,
          upsert: false,
        });

      if (uploadError) {
        return {
          success: false,
          message: `Gagal upload foto: ${uploadError.message}`,
        };
      }

      imageSrc = admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }

    const { error } = await admin.from("candidates").insert({
      number,
      name,
      nim: nim || null,
      vision: vision || null,
      mission: mission || null,
      image_src: imageSrc,
      vote_count: 0,
    });

    if (error) {
      return { success: false, message: error.message };
    }

    revalidatePath("/admin/candidates");
    revalidatePath("/voting");
    revalidateTag("candidates", "max");

    return { success: true, message: `Kandidat ${name} ditambahkan.` };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal menambah kandidat.",
    };
  }
}

export async function removeCandidate(id: number) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from("candidates")
    .select("image_src")
    .eq("id", id)
    .maybeSingle();

  const { error } = await admin.from("candidates").delete().eq("id", id);
  if (error) {
    return { success: false, message: error.message };
  }

  const marker = `/storage/v1/object/public/${BUCKET}/`;
  if (data?.image_src) {
    const index = data.image_src.indexOf(marker);
    if (index >= 0) {
      const path = data.image_src.slice(index + marker.length);
      await admin.storage.from(BUCKET).remove([path]);
    }
  }

  revalidatePath("/admin/candidates");
  revalidatePath("/voting");
  revalidateTag("candidates", "max");

  return { success: true, message: "Kandidat dihapus." };
}

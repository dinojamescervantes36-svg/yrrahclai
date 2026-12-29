import { getSupabaseClient, isSupabaseConfigured } from "./supabase/client";

const BUCKET = "photos";
const MAX_SIDE = 1600;

export type Photo = { path: string; url: string; createdAt: number };

function toBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, 0.82));
}

/** Shrinks a picked photo and re-encodes it as WebP (JPEG where unsupported). */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Browsers that can't write WebP silently hand back a PNG instead.
  let blob = await toBlob(canvas, "image/webp");
  if (blob?.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg");
  if (!blob) throw new Error("Couldn't process that photo.");
  return blob;
}

export async function uploadPhoto(file: File): Promise<void> {
  const blob = await compress(file);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  // Time first so names sort by upload date; random so links can't be guessed.
  const path = `${Date.now()}-${crypto.getRandomValues(new Uint32Array(4)).join("")}.${ext}`;
  const { error } = await getSupabaseClient()
    .storage.from(BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw error;
}

export async function listPhotos(): Promise<Photo[]> {
  if (!isSupabaseConfigured) return [];
  const bucket = getSupabaseClient().storage.from(BUCKET);
  const { data, error } = await bucket.list("", {
    limit: 200,
    sortBy: { column: "name", order: "desc" },
  });
  if (error) throw error;
  return data
    .filter((file) => file.id)
    .map((file) => ({
      path: file.name,
      url: bucket.getPublicUrl(file.name).data.publicUrl,
      createdAt: new Date(file.created_at ?? 0).getTime(),
    }));
}

export async function deletePhoto(path: string): Promise<void> {
  const { error } = await getSupabaseClient().storage.from(BUCKET).remove([path]);
  if (error) throw error;
}

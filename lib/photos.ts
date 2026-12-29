import { getSupabaseClient, isSupabaseConfigured } from "./supabase/client";

const BUCKET = "photos";
const MAX_SIDE = 1600;

export type Photo = { path: string; createdAt: number };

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

/**
 * A random id that is hard to guess. Not crypto.randomUUID(): that only exists
 * on https and localhost, not when a phone opens the app by the PC's address.
 */
export function newId(): string {
  return crypto.getRandomValues(new Uint32Array(4)).join("");
}

/** Uploads one picked photo and returns its file name in the bucket. */
export async function uploadPhoto(file: File): Promise<string> {
  const blob = await compress(file);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  // Time first so names sort by upload date; random so links can't be guessed.
  const path = `${Date.now()}-${newId()}.${ext}`;
  const { error } = await getSupabaseClient()
    .storage.from(BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) throw error;
  return path;
}

/** Turns a bucket file name (or a /public path) into something <img> can load. */
export function photoUrl(path: string): string {
  if (path.startsWith("/")) return path;
  return getSupabaseClient().storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function listPhotos(): Promise<Photo[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabaseClient()
    .storage.from(BUCKET)
    .list("", { limit: 1000, sortBy: { column: "name", order: "desc" } });
  if (error) throw error;
  return data
    .filter((file) => file.id)
    .map((file) => ({ path: file.name, createdAt: new Date(file.created_at ?? 0).getTime() }));
}

export async function deletePhotos(paths: string[]): Promise<void> {
  const uploaded = paths.filter((path) => !path.startsWith("/"));
  if (!uploaded.length) return;
  const { error } = await getSupabaseClient().storage.from(BUCKET).remove(uploaded);
  if (error) throw error;
}

export type MemoryDetails = { title: string; takenOn: string; note: string };

export type Memory = MemoryDetails & {
  id: string;
  uploadedBy: string | null;
  /** Bucket file names or /public paths; the first one is the cover. */
  photos: string[];
};

export async function fetchMemories(): Promise<Memory[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await getSupabaseClient()
    .from("memories")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    title: row.title ?? "",
    takenOn: row.taken_on ?? "",
    note: row.note ?? "",
    uploadedBy: row.uploaded_by,
    photos: row.photos,
  }));
}

/** Creates the memory, or updates it if its id already exists. */
export async function saveMemory(memory: Memory): Promise<void> {
  const { error } = await getSupabaseClient()
    .from("memories")
    .upsert({
      id: memory.id,
      title: memory.title.trim() || null,
      taken_on: memory.takenOn || null,
      note: memory.note.trim() || null,
      uploaded_by: memory.uploadedBy,
      photos: memory.photos,
    });
  if (error) throw error;
}

export async function deleteMemory(memory: Memory): Promise<void> {
  await deletePhotos(memory.photos);
  const { error } = await getSupabaseClient().from("memories").delete().eq("id", memory.id);
  if (error) throw error;
}

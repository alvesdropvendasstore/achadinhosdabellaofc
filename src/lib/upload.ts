import imageCompression from "browser-image-compression";
import { supabase } from "@/integrations/supabase/client";

export type UploadBucket = "site-assets" | "products" | "avatars";
export type SiteAssetFolder = "logo" | "banner" | "favicon" | "social";

export const ACCEPTED_MIME = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/svg+xml",
];
export const ACCEPTED_EXT = [".png", ".jpg", ".jpeg", ".webp", ".svg"];

// 10 years — signed URL lifetime for private buckets (workspace blocks public buckets)
export const SIGNED_URL_TTL = 60 * 60 * 24 * 365 * 10;

export function validateImageFile(file: File, maxSizeMB: number): string | null {
  if (!ACCEPTED_MIME.includes(file.type)) {
    return `Formato não suportado. Use: PNG, JPG, JPEG, WEBP ou SVG.`;
  }
  if (file.size > maxSizeMB * 1024 * 1024) {
    return `Arquivo muito grande. Máximo ${maxSizeMB}MB.`;
  }
  return null;
}

export async function compressImage(
  file: File,
  opts: { maxSizeMB: number; convertToWebP: boolean }
): Promise<File> {
  // Never touch SVG
  if (file.type === "image/svg+xml") return file;

  const compressed = await imageCompression(file, {
    maxSizeMB: opts.maxSizeMB,
    maxWidthOrHeight: 2000,
    useWebWorker: true,
    fileType: opts.convertToWebP ? "image/webp" : file.type,
    initialQuality: 0.85,
  });

  const targetType = opts.convertToWebP ? "image/webp" : file.type;
  const ext = targetType === "image/webp" ? "webp" : file.name.split(".").pop() ?? "jpg";
  const base = file.name.replace(/\.[^.]+$/, "");
  return new File([compressed], `${base}.${ext}`, { type: targetType });
}

function slugifyName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  const ext = name.split(".").pop() ?? "bin";
  const clean = base
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  return `${clean || "file"}-${Date.now().toString(36)}.${ext}`;
}

export async function getImageUrl(
  bucket: UploadBucket,
  path: string
): Promise<string> {
  // Buckets are private (workspace policy), so use signed URLs.
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, SIGNED_URL_TTL);
  if (error || !data?.signedUrl) {
    // Fallback to public URL (works if the bucket ever becomes public)
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }
  return data.signedUrl;
}

export async function uploadImage(params: {
  file: File;
  bucket: UploadBucket;
  folder?: string;
  onProgress?: (pct: number) => void;
}): Promise<{ path: string; url: string }> {
  const { file, bucket, folder, onProgress } = params;
  onProgress?.(5);

  const filename = slugifyName(file.name);
  const path = folder ? `${folder.replace(/^\/+|\/+$/g, "")}/${filename}` : filename;

  onProgress?.(25);
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw error;

  onProgress?.(80);
  const url = await getImageUrl(bucket, path);
  onProgress?.(100);
  return { path, url };
}

/** Best-effort delete. Accepts either a storage path or a signed/public URL. */
export async function removeImage(bucket: UploadBucket, pathOrUrl: string): Promise<void> {
  let path = pathOrUrl;
  const marker = `/object/`;
  const idx = pathOrUrl.indexOf(marker);
  if (idx !== -1) {
    // .../object/(sign|public|authenticated)/<bucket>/<path>?...
    const after = pathOrUrl.slice(idx + marker.length);
    const parts = after.split("/");
    parts.shift(); // sign|public|authenticated
    parts.shift(); // bucket
    path = parts.join("/").split("?")[0];
  }
  if (!path) return;
  await supabase.storage.from(bucket).remove([path]);
}

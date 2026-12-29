import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, RefreshCw, Trash2, UploadCloud, ClipboardPaste, Link2 } from "lucide-react";
import {
  ACCEPTED_EXT,
  ACCEPTED_MIME,
  compressImage,
  removeImage,
  uploadImage,
  validateImageFile,
  type UploadBucket,
} from "@/lib/upload";
import { cn } from "@/lib/utils";

export type ImageUploaderProps = {
  value?: string | null;
  onChange: (url: string | null) => void;
  bucket: UploadBucket;
  folder?: string;
  /** Max file size in MB before compression. Default 5. */
  maxSizeMB?: number;
  /** Target size after compression. Default 1. */
  compressToMB?: number;
  /** Convert to WebP when possible (skipped for SVG). Default true. */
  convertToWebP?: boolean;
  label?: string;
  helperText?: string;
  className?: string;
  /** Delete file from storage when removed/replaced. Default true. */
  deleteOnRemove?: boolean;
  aspect?: "square" | "wide" | "auto";
};

export function ImageUploader({
  value,
  onChange,
  bucket,
  folder,
  maxSizeMB = 5,
  compressToMB = 1,
  convertToWebP = true,
  label,
  helperText,
  className,
  deleteOnRemove = true,
  aspect = "wide",
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const [imageUrl, setImageUrl] = useState("");

  const handleFile = useCallback(
    async (file: File) => {
      const err = validateImageFile(file, maxSizeMB);
      if (err) {
        toast.error(err);
        return;
      }
      setUploading(true);
      setProgress(2);
      try {
        setProgress(10);
        const processed = await compressImage(file, {
          maxSizeMB: compressToMB,
          convertToWebP,
        });
        setProgress(20);

        // If replacing, try to delete the previous file
        const previous = value;

        const { url } = await uploadImage({
          file: processed,
          bucket,
          folder,
          onProgress: (p) => setProgress(Math.max(20, p)),
        });

        onChange(url);
        toast.success("Imagem enviada com sucesso");

        if (previous && deleteOnRemove) {
          removeImage(bucket, previous).catch(() => void 0);
        }
      } catch (e) {
        console.error(e);
        toast.error(e instanceof Error ? e.message : "Falha ao enviar imagem");
      } finally {
        setUploading(false);
        setProgress(0);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [bucket, compressToMB, convertToWebP, deleteOnRemove, folder, maxSizeMB, onChange, value]
  );

  const onPaste = (e: React.ClipboardEvent) => {
    const file = Array.from(e.clipboardData.items).find((item) => item.type.startsWith("image/"))?.getAsFile();
    if (file) { e.preventDefault(); void handleFile(file); }
  };

  const applyImageUrl = () => {
    const url = imageUrl.trim();
    if (!/^https?:\\/\\//i.test(url)) return toast.error("Cole um endereço de imagem válido (http/https).");
    onChange(url);
    setImageUrl("");
    toast.success("Imagem adicionada pelo link");
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const onRemove = async () => {
    if (!value) return;
    if (deleteOnRemove) {
      removeImage(bucket, value).catch(() => void 0);
    }
    onChange(null);
    toast.success("Imagem removida");
  };

  const aspectClass =
    aspect === "square" ? "aspect-square" : aspect === "wide" ? "aspect-[16/9]" : "min-h-[180px]";

  return (
    <div className={cn("w-full space-y-2", className)}>
      <input ref={inputRef} type="file" accept={ACCEPTED_MIME.join(",")} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); }} />
      {label && (
        <div className="mb-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
      )}

      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-border bg-muted/30">
          <div className={cn("w-full", aspectClass)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt="Preview" className="h-full w-full object-cover" />
          </div>
          <div className="absolute inset-0 flex items-end justify-end gap-2 bg-gradient-to-t from-black/70 via-transparent to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-black text-primary-foreground shadow-glow"
              disabled={uploading}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Substituir
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="flex items-center gap-1.5 rounded-full bg-destructive px-3 py-1.5 text-xs font-black text-destructive-foreground"
              disabled={uploading}
            >
              <Trash2 className="h-3.5 w-3.5" /> Remover
            </button>
          </div>
          {uploading && <ProgressOverlay progress={progress} />}
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          className={cn(
            "relative flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-colors",
            aspectClass,
            dragActive
              ? "border-primary bg-primary/5"
              : "border-border bg-muted/20 hover:border-primary/60 hover:bg-muted/30"
          )}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <div className="text-sm font-bold">Enviando… {progress}%</div>
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="rounded-full bg-primary/10 p-3">
                {dragActive ? (
                  <UploadCloud className="h-6 w-6 text-primary" />
                ) : (
                  <ImagePlus className="h-6 w-6 text-primary" />
                )}
              </div>
              <div className="text-sm font-bold">
                {dragActive ? "Solte para enviar" : "Clique ou arraste uma imagem"}
              </div>
              <div className="text-xs text-muted-foreground">
                {helperText ?? `${ACCEPTED_EXT.join(", ")} · até ${maxSizeMB}MB`}
              </div>
            </div>
          )}
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => pasteRef.current?.focus()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-bold hover:bg-muted"><ClipboardPaste className="h-3.5 w-3.5" /> Colar imagem (Ctrl+V)</button>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-bold hover:bg-muted disabled:opacity-50"><ImagePlus className="h-3.5 w-3.5" /> Escolher arquivo</button>
      </div>
      <textarea ref={pasteRef} onPaste={onPaste} rows={1} aria-label="Área para colar imagem" placeholder="Clique aqui e pressione Ctrl+V para colar uma imagem copiada" className="w-full resize-none rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary" />
      <div className="flex gap-2">
        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyImageUrl(); } }} placeholder="Ou cole aqui o link direto da imagem" className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary" />
        <button type="button" onClick={applyImageUrl} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 text-xs font-bold hover:bg-muted"><Link2 className="h-3.5 w-3.5" /> Usar link</button>
      </div>
    </div>
  );
}

function ProgressOverlay({ progress }: { progress: number }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-sm">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
      <div className="text-sm font-bold">Enviando… {progress}%</div>
      <div className="h-1.5 w-48 overflow-hidden rounded-full bg-border">
        <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export default ImageUploader;

"use client";

import { useRef, useState } from "react";
import { cn } from "@/utils/cn";

/**
 * Image picker for products.
 * - File upload is resized client-side (max 800px, JPEG q0.82) into a data URL so it
 *   works on Vercel's read-only filesystem (no object storage required).
 * - A URL can also be pasted for externally-hosted images.
 * For large catalogs, swap the data-URL path for Vercel Blob / S3 uploads.
 */
export function ProductImagePicker({
  value,
  onChange,
  label = "تصویر محصول",
}: {
  value: string | null;
  onChange: (next: string | null) => void;
  label?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("فقط فایل تصویری مجاز است.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("حجم تصویر نباید بیش از ۸ مگابایت باشد.");
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await resizeToDataUrl(file, 800, 0.82);
      onChange(dataUrl);
    } catch {
      setError("پردازش تصویر ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={cn(
            "grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-background)]",
            !value && "text-[var(--color-muted-text)]"
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt={label} className="h-full w-full object-cover" />
          ) : (
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-secondary text-xs"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              {busy ? "در حال پردازش…" : "آپلود تصویر"}
            </button>
            {value ? (
              <button type="button" className="btn-ghost text-xs" onClick={() => onChange(null)}>
                حذف تصویر
              </button>
            ) : null}
          </div>
          <input
            type="url"
            dir="ltr"
            placeholder="یا نشانی (URL) تصویر را بچسبانید"
            value={value && value.startsWith("http") ? value : ""}
            onChange={(e) => onChange(e.target.value || null)}
            className="input-base text-xs"
          />
        </div>
      </div>
      {error ? <span className="field-error">{error}</span> : null}
      <span className="field-hint">تصویر آپلودی خودکار فشرده می‌شود (حداکثر ۸۰۰px).</span>
    </div>
  );
}

function resizeToDataUrl(file: File, maxSize: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no ctx"));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => reject(new Error("img load"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });
}

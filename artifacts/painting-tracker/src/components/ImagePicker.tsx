import { useState, useRef } from "react";
import { Camera, X, ImagePlus } from "lucide-react";

interface ImagePickerProps {
  value?: string | null;
  onChange: (base64: string | null) => void;
  existingImageUrl?: string | null;
}

export function ImagePicker({ value, onChange, existingImageUrl }: ImagePickerProps) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const preview = value || existingImageUrl;

  const handleFile = (file: File) => {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Допустимые форматы: JPEG, PNG, WEBP");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Размер файла не должен превышать 10 МБ");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => onChange(e.target?.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div
        data-testid="image-picker-area"
        className="relative w-full rounded-3xl overflow-hidden cursor-pointer transition-all"
        style={{
          aspectRatio: "16/9",
          background: preview ? "transparent" : "hsl(var(--md-surface-variant))",
          border: preview ? "none" : `2px dashed hsl(var(--md-outline))`,
        }}
        onClick={() => inputRef.current?.click()}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt="Превью"
              className="w-full h-full object-cover"
              data-testid="image-preview"
            />
            <div
              className="absolute inset-0 flex items-end justify-end p-2"
              style={{ background: "linear-gradient(to top, rgba(0,0,0,0.4) 0%, transparent 50%)" }}
            >
              <button
                type="button"
                data-testid="image-remove"
                onClick={(e) => { e.stopPropagation(); onChange(null); setError(null); }}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "rgba(0,0,0,0.6)" }}
              >
                <X size={14} color="white" />
              </button>
            </div>
            {/* Tap to change overlay */}
            <div
              className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
              style={{ background: "rgba(0,0,0,0.3)" }}
            >
              <div
                className="flex items-center gap-2 px-4 py-2 rounded-full text-white text-sm font-semibold"
                style={{ background: "rgba(0,0,0,0.5)" }}
              >
                <Camera size={15} /> Изменить фото
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-3 py-10">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center"
              style={{ background: "hsl(var(--md-primary-container))" }}
            >
              <ImagePlus size={24} style={{ color: "hsl(var(--md-primary))" }} />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold" style={{ color: "hsl(var(--md-on-surface))" }}>
                Добавить фотографию
              </p>
              <p className="text-xs mt-0.5" style={{ color: "hsl(var(--md-on-surface-variant))" }}>
                JPEG, PNG, WEBP · до 10 МБ
              </p>
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs font-medium" data-testid="image-error" style={{ color: "hsl(var(--md-error))" }}>
          {error}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        data-testid="image-input"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

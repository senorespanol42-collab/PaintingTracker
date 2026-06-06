import { useState, useRef } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Допустимые форматы: JPEG, PNG, WEBP");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Размер файла не должен превышать 10 МБ");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      onChange(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2">
      <div
        data-testid="image-picker-area"
        className={`relative w-full aspect-video rounded-xl border-2 border-dashed transition-colors cursor-pointer
          ${preview ? "border-transparent" : "border-border hover:border-primary/50 bg-muted/30"}`}
        onClick={() => inputRef.current?.click()}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt="Превью"
              className="w-full h-full object-cover rounded-xl"
              data-testid="image-preview"
            />
            <button
              type="button"
              data-testid="image-remove"
              onClick={(e) => { e.stopPropagation(); onChange(null); setError(null); }}
              className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70"
            >
              <X size={14} />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full py-8 gap-2 text-muted-foreground">
            <Camera size={28} />
            <span className="text-sm">Нажмите, чтобы добавить фото</span>
            <span className="text-xs">JPEG, PNG, WEBP до 10 МБ</span>
          </div>
        )}
      </div>
      {error && (
        <p className="text-xs text-destructive" data-testid="image-error">{error}</p>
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

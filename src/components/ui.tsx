"use client";
import { Minus, Plus } from "lucide-react";
import { imageSrc } from "@/lib/pricing";

export function Photo({ src, alt, width = 640, className = "", eager = false }: { src: string; alt: string; width?: number; className?: string; eager?: boolean }) {
  const fallback = (img: HTMLImageElement | null) => {
    if (img && !img.src.endsWith("/placeholder.svg")) img.src = "/placeholder.svg";
  };
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageSrc(src, width)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      className={`bg-coal-soft object-cover ${className}`}
      // картинка могла не загрузиться ещё до запуска React
      ref={(img) => { if (img?.complete && img.naturalWidth === 0) fallback(img); }}
      onError={(e) => fallback(e.currentTarget)}
    />
  );
}

export function Stepper({ value, onChange, min = 0, label }: { value: number; onChange: (v: number) => void; min?: number; label: string }) {
  return (
    <div className="inline-flex shrink-0 items-center rounded-full bg-coal/5 p-1" role="group" aria-label={`Количество: ${label}`}>
      <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-white disabled:opacity-30" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label="Убавить">
        <Minus size={16} />
      </button>
      <span className="w-7 text-center font-bold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-white disabled:opacity-30" onClick={() => onChange(value + 1)} disabled={value >= 50} aria-label="Добавить ещё">
        <Plus size={16} />
      </button>
    </div>
  );
}

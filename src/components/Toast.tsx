"use client";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

type T = { id: number; text: string };
const listeners = new Set<(t: T) => void>();
export function toast(text: string) {
  const t = { id: Date.now() + Math.random(), text };
  listeners.forEach((l) => l(t));
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const on = (t: T) => {
      setItems((v) => [...v, t]);
      setTimeout(() => setItems((v) => v.filter((x) => x.id !== t.id)), 3600);
    };
    listeners.add(on);
    return () => void listeners.delete(on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 md:bottom-8" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="flex animate-rise items-center gap-2 rounded-full bg-pine px-5 py-3 text-[14px] font-semibold text-ivory shadow-lift">
          <CheckCircle2 className="size-4 text-brass-300" /> {t.text}
        </div>
      ))}
    </div>
  );
}

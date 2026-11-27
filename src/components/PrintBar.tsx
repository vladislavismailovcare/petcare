"use client";
import { Printer } from "lucide-react";

export function PrintBar({ hint }: { hint: string }) {
  return (
    <div className="no-print container-x flex flex-wrap items-center justify-between gap-3 py-6">
      <p className="max-w-xl text-[14px] text-ink-500">{hint}</p>
      <button onClick={() => window.print()} className="btn-dark"><Printer className="size-4" /> Печать / PDF</button>
    </div>
  );
}

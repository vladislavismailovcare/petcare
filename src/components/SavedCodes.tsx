"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

/** Номера, которые человек получил на этом устройстве. Хранятся только в браузере. */
export function SavedCodes() {
  const [codes, setCodes] = useState<string[]>([]);
  useEffect(() => {
    try { setCodes(JSON.parse(localStorage.getItem("pc_codes") ?? "[]")); } catch {}
  }, []);
  if (!codes.length) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-[12px] font-bold tracking-wider text-ink-400 uppercase">Ваши номера</span>
      {codes.map((c) => <Link key={c} href={`/track?code=${c}`} className="chip bg-paper font-mono text-ink-700 ring-1 ring-ink/10 hover:ring-clay">{c}</Link>)}
    </div>
  );
}

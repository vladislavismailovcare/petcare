"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { claimCodes } from "@/app/me/actions";
import { toast } from "./Toast";

/** Номера, полученные на этом устройстве до входа, тихо привязываются к аккаунту */
export function ClaimCodes() {
  const router = useRouter();
  useEffect(() => {
    let codes: string[] = [];
    try { codes = JSON.parse(localStorage.getItem("pc_codes") ?? "[]"); } catch {}
    if (!codes.length) return;
    claimCodes(codes).then((n) => {
      if (n > 0) {
        toast(`Привязали к аккаунту: ${n}`);
        router.refresh();
      }
    }).catch(() => {});
  }, [router]);
  return null;
}

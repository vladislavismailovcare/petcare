import Link from "next/link";
import clsx from "clsx";
import { Cat, Dog, PawPrint } from "lucide-react";
import { CITIES } from "@/lib/catalog";
import { COLORS, LOST_KIND, LOST_SPECIES } from "@/lib/street";
import { since } from "@/lib/format";

type Post = { id: string; kind: string; species: string; petName: string | null; color: string; features: string; city: string; district: string | null; landmark: string; date: Date; hue: string; status: string };

export function LostArt({ post, className }: { post: Pick<Post, "species" | "hue" | "kind">; className?: string }) {
  const I = post.species === "dog" ? Dog : post.species === "cat" ? Cat : PawPrint;
  const light = ["#f4efe6", "#e1c497"].includes(post.hue);
  return (
    <div className={clsx("relative grid place-items-center overflow-hidden rounded-t-full rounded-b-3xl", className)} style={{ background: `${post.hue}33` }}>
      <span className="grid size-[58%] place-items-center rounded-full" style={{ background: post.hue }}>
        <I className={clsx("size-1/2", light ? "text-pine" : "text-ivory")} strokeWidth={1.4} />
      </span>
    </div>
  );
}

export function LostCard({ post, matches = 0 }: { post: Post; matches?: number }) {
  const k = LOST_KIND[post.kind];
  return (
    <Link href={`/lost/${post.id}`} className="card group flex gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
      <LostArt post={post} className="h-28 w-24 shrink-0" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={clsx("chip text-[11px]", post.status === "resolved" ? "bg-sage-100 text-pine" : k.tone === "clay" ? "bg-clay text-white" : "bg-pine text-ivory")}>{post.status === "resolved" ? "Нашёлся дома" : k.label}</span>
          {matches > 0 && post.status === "active" && <span className="chip bg-brass-100 text-[11px] text-brass-700">{matches} похож{matches === 1 ? "ее" : "их"}</span>}
        </div>
        <p className="mt-2 text-[16px] font-bold text-ink">{post.petName ?? LOST_SPECIES[post.species]}{post.petName && <span className="font-normal text-ink-500"> · {LOST_SPECIES[post.species].toLowerCase()}</span>}</p>
        <p className="mt-0.5 text-[12.5px] text-ink-500">{COLORS[post.color]?.label ?? ""} · {CITIES[post.city]}{post.district ? `, ${post.district}` : ""} · {since(post.date)}</p>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-snug text-ink-700">{post.features}</p>
      </div>
    </Link>
  );
}

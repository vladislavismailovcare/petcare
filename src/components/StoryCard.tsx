import Link from "next/link";
import clsx from "clsx";
import { Heart, Users } from "lucide-react";
import type { Story } from "@prisma/client";
import { photoSrc } from "@/lib/photo";
import { PetPortrait, parseCoat } from "./PetPortrait";
import { Chip } from "./ui";
import { STORY_KIND } from "@/lib/stories";

/** Фото истории или, если его нет, иллюстрированный портрет в арке */
export function StoryArt({ s, after, className }: { s: Pick<Story, "slug" | "photo" | "photoAfter" | "coat" | "species" | "petName">; after?: boolean; className?: string }) {
  const src = after ? s.photoAfter : s.photo;
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photoSrc("story", s.slug, src, after ? 1 : 0)} alt={s.petName} className={clsx("arch aspect-[5/6] w-full object-cover", className)} />;
  const species = s.species === "cat" ? "cat" : "dog";
  return <PetPortrait species={species} coat={parseCoat(s.coat ?? "")} seed={s.petName.length * 7 + (after ? 3 : 0)} className={clsx("w-full", className)} title={`Портрет: ${s.petName}`} bandana={after ? "#1f3d33" : null} />;
}

export function StoryCard({ s, big }: { s: Story; big?: boolean }) {
  const k = STORY_KIND[s.kind] ?? STORY_KIND.home;
  return (
    <Link href={`/stories/${s.slug}`} className={clsx("card group flex flex-col overflow-hidden p-0 transition duration-500 hover:-translate-y-1 hover:shadow-lift", big && "md:flex-row")}>
      <div className={clsx("bg-linen px-8 pt-8", big ? "md:w-[42%] md:shrink-0 md:pb-8" : "")}>
        <div className="mx-auto max-w-[220px] transition duration-700 group-hover:-translate-y-1"><StoryArt s={s} after={!!s.photoAfter} /></div>
      </div>
      <div className={clsx("flex flex-1 flex-col p-6", big && "md:p-10")}>
        <Chip tone={k.tone} className="self-start">{k.label}</Chip>
        <h3 className={clsx("font-display mt-4 leading-[1.05] font-semibold text-pine", big ? "text-[38px] sm:text-[48px]" : "text-[27px]")}>{s.title}</h3>
        <p className={clsx("mt-3 leading-relaxed text-ink-700", big ? "text-[16px]" : "line-clamp-3 text-[14.5px]")}>{s.lead}</p>
        {big && s.quote && <p className="font-display mt-5 border-l-2 border-clay pl-4 text-[22px] leading-snug text-ink italic">«{s.quote}»</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-6 text-[13px] text-ink-500">
          <span>{s.author}</span>
          <span className="flex items-center gap-3">
            {s.helpers > 0 && <span className="flex items-center gap-1" title="Сколько людей помогли на этом пути"><Users className="size-4" /> {s.helpers}</span>}
            <span className="flex items-center gap-1 text-clay-700"><Heart className="size-4" /> {s.hearts}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

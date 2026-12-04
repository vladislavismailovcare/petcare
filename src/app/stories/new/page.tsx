import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { StoryForm } from "@/components/SectionForms";

export const metadata: Metadata = { title: "Рассказать историю" };
export const dynamic = "force-dynamic";

export default async function NewStoryPage() {
  const shelters = await db.shelter.findMany({ where: { status: "published" }, select: { slug: true, name: true }, orderBy: { name: "asc" } });
  return (
    <div className="container-x pt-8">
      <Link href="/stories" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все истории</Link>
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_minmax(0,620px)]">
        <div>
          <p className="eyebrow text-clay-700">Трогательные истории</p>
          <h1 className="font-display mt-4 text-[48px] leading-[0.96] font-semibold text-pine sm:text-[64px]">Расскажите, как это было</h1>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-ink-700">Ваша история может стать причиной, по которой кто-то заполнит анкету или поддержит сбор. Треть людей начинают помогать животным именно после чужого поста.</p>
          <div className="mt-8 max-w-md space-y-4 rounded-4xl bg-linen p-6 text-[14px] leading-relaxed text-ink-700">
            <p><b className="text-pine">Что написать.</b> Каким вы встретили животное, что было трудно, кто помог, что изменилось. Без сахара — живые детали трогают сильнее.</p>
            <p><b className="text-pine">Фото.</b> Живые снимки: дома, на прогулке, на руках. Если есть «было» — пришлите модератору отдельно, он добавит.</p>
            <p><b className="text-pine">Что дальше.</b> Модератор свяжется с вами и с приютом, сверит факты и опубликует за 2 дня.</p>
          </div>
        </div>
        <div className="card p-6 sm:p-8"><StoryForm shelters={shelters} /></div>
      </div>
    </div>
  );
}

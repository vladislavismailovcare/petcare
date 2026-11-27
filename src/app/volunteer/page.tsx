import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { PageHero } from "@/components/FilterBar";
import { VolunteerMatcher } from "@/components/VolunteerMatcher";
import { EVENTS } from "@/lib/community";
import { dateShort } from "@/lib/format";

export const metadata: Metadata = { title: "Волонтёрство" };
export const dynamic = "force-dynamic";

export default async function VolunteerPage() {
  const list = await db.opportunity.findMany({
    where: { status: "open", shelter: { status: "published" } },
    include: { shelter: { select: { name: true, city: true } } },
    orderBy: { createdAt: "desc" },
  });
  const taken = list.reduce((a, o) => a + o.taken, 0);
  return (
    <>
      <PageHero
        eyebrow="Volunteer Matching · подбор волонтёров"
        title={<>Ваши руки, время и навыки <span className="italic font-medium text-clay">там, где их ждут</span></>}
        text="Отметьте, что умеете и когда свободны: покажем задачи приютов рядом с вами. Записаться можно в один клик, без регистрации."
        aside={
          <div className="rounded-4xl bg-linen p-6">
            <p className="eyebrow text-clay">Ближайшее событие</p>
            <p className="font-display mt-2 text-[26px] leading-tight font-semibold text-pine">{EVENTS[0].title}</p>
            <p className="mt-1 text-[13.5px] text-ink-500">{dateShort(EVENTS[0].date)} · {EVENTS[0].time} · идут {EVENTS[0].going}</p>
            <Link href="/community" className="mt-4 inline-block text-[13.5px] font-bold text-clay">Все события сообщества →</Link>
            <p className="mt-5 border-t border-ink/10 pt-4 text-[13px] text-ink-500">Уже записались на задачи: <b className="text-pine">{taken} человек</b></p>
          </div>
        }
      />
      <section className="container-x"><VolunteerMatcher list={list} /></section>
    </>
  );
}

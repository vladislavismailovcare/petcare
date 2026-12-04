import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowRight, Heart, Receipt, Users } from "lucide-react";
import { db } from "@/lib/db";
import { PetCard, FundCard } from "@/components/cards";
import { StoryArt, StoryCard } from "@/components/StoryCard";
import { Chip, StockCredit, TrustDots } from "@/components/ui";
import { heartStory } from "@/app/sections/actions";
import { AUTHOR_ROLE, STORY_KIND, type StoryStep } from "@/lib/stories";
import { date, money, parseList } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await db.story.findUnique({ where: { slug: (await params).slug } });
  return { title: s?.status === "published" ? s.title : "История", description: s?.lead };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = await db.story.findUnique({ where: { slug: (await params).slug } });
  if (!s || s.status !== "published") notFound();
  const k = STORY_KIND[s.kind] ?? STORY_KIND.home;
  const body = parseList(s.body);
  let steps: StoryStep[] = [];
  try { steps = JSON.parse(s.timeline) as StoryStep[]; } catch {}
  const hearted = ((await cookies()).get("pc_hearts")?.value ?? "").split(".").includes(s.slug);
  const [shelter, fund, next, more] = await Promise.all([
    s.shelterSlug ? db.shelter.findUnique({ where: { slug: s.shelterSlug } }) : null,
    s.fundSlug ? db.fundraiser.findUnique({ where: { slug: s.fundSlug }, include: { shelter: true, pet: true, reports: true } }) : null,
    db.pet.findMany({ where: { status: "available", species: s.species === "cat" ? "cat" : "dog", shelter: { status: "published", ...(s.shelterSlug ? { slug: s.shelterSlug } : {}) } }, orderBy: { arrivedAt: "asc" }, take: 3, include: { shelter: true } }),
    db.story.findMany({ where: { status: "published", id: { not: s.id } }, orderBy: [{ featured: "desc" }, { hearts: "desc" }], take: 3 }),
  ]);
  const spent = fund?.reports.filter((r) => r.checked).reduce((a, r) => a + r.amount, 0) ?? 0;
  const sh = shelter?.status === "published" ? shelter : null;

  return (
    <article>
      <header className="bg-linen">
        <div className="container-x grid gap-10 pt-8 pb-14 lg:grid-cols-[1fr_minmax(0,460px)] lg:items-end">
          <div>
            <Link href="/stories" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-700 hover:text-pine"><ArrowLeft className="size-4" /> Все истории</Link>
            <div className="mt-8 flex flex-wrap items-center gap-2"><Chip tone={k.tone}>{k.label}</Chip>{s.featured && <Chip tone="dark">История недели</Chip>}</div>
            <h1 className="font-display mt-5 text-[46px] leading-[0.96] font-semibold text-pine sm:text-[72px]">{s.title}</h1>
            <p className="mt-6 max-w-2xl text-[18px] leading-[1.6] text-ink-700">{s.lead}</p>
            <p className="mt-6 text-[14px] text-ink-700"><b>{s.author}</b>, {AUTHOR_ROLE[s.authorRole] ?? "автор"} · {date(s.createdAt)}{sh && <> · <Link href={`/shelters/${sh.slug}`} className="font-semibold text-pine underline underline-offset-4">{sh.name}</Link></>}</p>
          </div>
          <div className={`grid items-end gap-4 ${s.photo && s.photoAfter ? "grid-cols-2" : "grid-cols-1"}`}>
            {s.photo && s.photoAfter ? (
              <>
                <figure><StoryArt s={s} /><StockCredit src={s.photo} /><figcaption className="mt-2 text-center text-[12px] font-bold tracking-[0.18em] text-ink-500 uppercase">Было</figcaption></figure>
                <figure><StoryArt s={s} after /><StockCredit src={s.photoAfter} /><figcaption className="mt-2 text-center text-[12px] font-bold tracking-[0.18em] text-pine uppercase">Стало</figcaption></figure>
              </>
            ) : (
              <div className="mx-auto w-full max-w-[300px]"><StoryArt s={s} after={!!s.photoAfter} /><StockCredit src={s.photoAfter ?? s.photo} /></div>
            )}
          </div>
        </div>
      </header>

      <div className="container-x mt-14 grid gap-12 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 max-w-[720px]">
          {body.map((para, i) => (
            <p key={i} className={i === 0 ? "font-display text-[25px] leading-[1.45] text-ink first-letter:float-left first-letter:mr-3 first-letter:text-[76px] first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-clay sm:text-[28px]" : "mt-6 text-[17px] leading-[1.75] text-ink-700"}>{para}</p>
          ))}
          {s.quote && (
            <blockquote className="my-12 rounded-4xl bg-pine px-8 py-10 text-ivory sm:px-12">
              <p className="font-display text-[30px] leading-snug italic sm:text-[36px]">«{s.quote}»</p>
              <footer className="mt-4 text-[14px] text-ivory/70">— {s.author}</footer>
            </blockquote>
          )}
          {steps.length > 0 && (
            <section className="mt-12">
              <p className="eyebrow text-clay-700">Путь {s.petName}</p>
              <ol className="relative mt-6 space-y-7 border-l-2 border-dashed border-clay/40 pl-8">
                {steps.map((x, i) => (
                  <li key={i} className="relative">
                    <span className={`absolute top-1 -left-[41px] grid size-5 place-items-center rounded-full ring-4 ring-ivory ${i === steps.length - 1 ? "bg-pine" : "bg-clay"}`} />
                    <p className="text-[12px] font-bold tracking-[0.14em] text-ink-500 uppercase">{x.when}</p>
                    <p className="mt-1 text-[15.5px] leading-relaxed text-ink">{x.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-8">
            <form action={heartStory}>
              <input type="hidden" name="slug" value={s.slug} />
              <button disabled={hearted} className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-[14px] font-bold ring-1 transition ${hearted ? "bg-clay-50 text-clay-700 ring-clay-200" : "text-ink-700 ring-ink/15 hover:text-clay-700 hover:ring-clay"}`}>
                <Heart className={`size-5 ${hearted ? "fill-current" : ""}`} /> {hearted ? "Вас тронуло" : "Тронуло"} · {s.hearts}
              </button>
            </form>
            <Link href="/stories/new" className="btn-ghost !py-3">Рассказать свою</Link>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6">
            <p className="eyebrow text-pine-600">Кто помог</p>
            <p className="mt-3 flex items-center gap-3"><Users className="size-6 text-clay-700" /><span className="font-display text-[40px] leading-none font-semibold text-pine">{s.helpers}</span><span className="text-[13px] leading-snug text-ink-700">человек на этом пути: доноры, волонтёры, кураторы</span></p>
            {fund && (
              <Link href={`/donate/${fund.slug}`} className="mt-5 block rounded-3xl bg-brass-50 p-4 ring-1 ring-brass-100 transition hover:ring-brass">
                <p className="flex items-center gap-2 text-[13px] font-bold text-brass-700"><Receipt className="size-4" /> Сбор и отчёт с чеками</p>
                <p className="mt-1 text-[14.5px] font-bold text-ink">{fund.title}</p>
                <p className="mt-1 text-[13px] text-ink-700">Собрано {money(fund.raised)} · подтверждено чеками {money(spent)}</p>
              </Link>
            )}
            {sh && <div className="mt-5 flex items-center justify-between gap-3 text-[13px] text-ink-700"><span>{sh.name}</span><TrustDots flags={sh} /></div>}
          </div>
          {fund && fund.status === "active" && <FundCard f={fund} shelter={fund.shelter} pet={fund.pet} />}
        </aside>
      </div>

      {next.length > 0 && (
        <section className="container-x mt-20">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div><p className="eyebrow text-clay-700">Чтобы и у них так закончилось</p><h2 className="font-display mt-2 text-[40px] leading-tight font-semibold text-pine sm:text-[48px]">Их история ещё пишется</h2></div>
            <Link href="/pets" className="inline-flex items-center gap-2 text-[14px] font-bold text-pine">Все питомцы <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">{next.map((p) => <PetCard key={p.id} pet={p} shelter={p.shelter} />)}</div>
        </section>
      )}

      {more.length > 0 && (
        <section className="container-x mt-20">
          <p className="font-display text-[34px] font-semibold text-pine">Ещё истории</p>
          <div className="mt-6 grid gap-5 md:grid-cols-3">{more.map((x) => <StoryCard key={x.id} s={x} />)}</div>
        </section>
      )}
    </article>
  );
}

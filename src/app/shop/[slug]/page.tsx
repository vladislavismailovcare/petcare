import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Check, ExternalLink, Gift, ShieldAlert, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { PetArt } from "@/components/cards";
import { ProductArt } from "@/components/ProductArt";
import { WishForm } from "@/components/SectionForms";
import { Chip, DemoBadge } from "@/components/ui";
import { PRODUCTS, SHOP_CATEGORY, SIZE_TABLE, partnerBySlug, productBySlug } from "@/lib/shop";
import { money } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = productBySlug((await params).slug);
  return { title: p?.title ?? "Товар партнёра", description: p?.lead };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = productBySlug((await params).slug);
  if (!p) notFound();
  const pa = partnerBySlug(p.partner)!;
  const wishes = await db.wish.findMany({ where: { product: p.slug, status: "open" }, orderBy: { createdAt: "asc" } });
  const shelters = await db.shelter.findMany({ where: { slug: { in: wishes.map((w) => w.shelterSlug) }, status: "published" }, select: { slug: true, name: true } });
  const pets = await db.pet.findMany({ where: { slug: { in: wishes.map((w) => w.petSlug ?? "") } }, select: { slug: true, name: true, species: true, coat: true, number: true, photoUrl: true, ageMonths: true } });
  const shBy = Object.fromEntries(shelters.map((s) => [s.slug, s.name]));
  const petBy = Object.fromEntries(pets.map((x) => [x.slug, x]));
  const open = wishes.filter((w) => shBy[w.shelterSlug]);
  const more = PRODUCTS.filter((x) => x.slug !== p.slug && (x.category === p.category || x.partner === p.partner)).slice(0, 4);
  const sizes = p.sizes ? SIZE_TABLE.filter((r) => p.sizes!.includes(r.size)) : [];

  return (
    <div className="container-x pt-8">
      <Link href="/shop" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Одежда и игрушки</Link>
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_420px]">
        <div className="min-w-0">
          <div className="grid gap-8 md:grid-cols-[minmax(0,320px)_1fr] md:items-start">
            <div className="rounded-5xl bg-paper p-6 ring-1 ring-ink/[0.06]"><ProductArt art={p.art} colors={p.colors} title={p.title} className="w-full" /></div>
            <div>
              <div className="flex flex-wrap gap-2"><Chip>{SHOP_CATEGORY[p.category].label}</Chip>{p.season === "winter" && <Chip tone="pine">Зима</Chip>}<Chip tone="brass">{pa.share}% приютам</Chip><DemoBadge /></div>
              <h1 className="font-display mt-4 text-[44px] leading-[0.98] font-semibold text-pine sm:text-[56px]">{p.title}</h1>
              <p className="mt-4 text-[16.5px] leading-relaxed text-ink-700">{p.lead}</p>
              <p className="mt-5 font-display text-[40px] leading-none font-semibold text-pine">{money(p.price)}</p>
              <p className="mt-1 text-[13px] text-ink-500">у партнёра «{pa.name}» · по промокоду <b className="text-ink">{pa.promo}</b> скидка, а {pa.share}% уходит в сборы приютов</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={pa.contact} target="_blank" rel="noreferrer" className="btn-dark">Заказать у партнёра <ExternalLink className="size-4" /></a>
                {open.length > 0 && <a href="#gift" className="btn-primary"><Gift className="size-4" /> Подарить приюту</a>}
              </div>
            </div>
          </div>

          <section className="mt-14 grid gap-5 md:grid-cols-2">
            <div className="card p-6">
              <p className="font-bold text-pine">Чем хороша</p>
              <ul className="mt-4 space-y-2.5 text-[14.5px] text-ink-700">{p.why.map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-pine" />{x}</li>)}</ul>
              <p className="mt-4 text-[13px] text-ink-500">Материал: {p.material}</p>
            </div>
            <div className="rounded-4xl bg-clay-50 p-6 ring-1 ring-clay-100">
              <p className="flex items-center gap-2 font-bold text-clay-700"><ShieldAlert className="size-5" /> Безопасность</p>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-700">{p.safety}</p>
              {p.forShelters && <><p className="mt-5 font-bold text-pine">Почему приюты просят эту вещь</p><p className="mt-2 text-[14px] leading-relaxed text-ink-700">{p.forShelters}</p></>}
            </div>
          </section>

          {sizes.length > 0 && (
            <section className="mt-10">
              <p className="font-bold text-pine">Размеры, см</p>
              <div className="card mt-3 overflow-x-auto p-2">
                <table className="w-full min-w-[460px] text-left text-[13.5px]">
                  <thead><tr className="text-[11px] tracking-wider text-ink-500 uppercase"><th className="px-4 py-2">Размер</th><th>Грудь</th><th>Спина</th><th>Шея</th><th>Например</th></tr></thead>
                  <tbody>{sizes.map((r) => <tr key={r.size} className="border-t border-ink/10"><td className="px-4 py-2.5 font-bold text-pine">{r.size}</td><td>{r.chest.join("–")}</td><td>{r.back.join("–")}</td><td>{r.neck.join("–")}</td><td className="text-ink-500">{r.example}</td></tr>)}</tbody>
                </table>
              </div>
              <Link href="/shop#size" className="mt-3 inline-block text-[13.5px] font-bold text-pine underline underline-offset-4">Подобрать размер по меркам</Link>
            </section>
          )}

          {more.length > 0 && (
            <section className="mt-14">
              <p className="font-display text-[30px] font-semibold text-pine">Ещё от партнёров</p>
              <div className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-4">
                {more.map((x) => (
                  <Link key={x.slug} href={`/shop/${x.slug}`} className="group">
                    <div className="rounded-3xl bg-paper p-3 ring-1 ring-ink/[0.06] transition group-hover:-translate-y-1"><ProductArt art={x.art} colors={x.colors} className="w-full" /></div>
                    <p className="mt-2 text-[14px] leading-snug font-bold text-ink">{x.title}</p>
                    <p className="text-[13px] font-semibold text-pine">{money(x.price)}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" id="gift">
          {open.length > 0 ? (
            <div className="card p-6">
              <p className="eyebrow text-clay-700">Подарить приюту</p>
              <p className="font-display mt-1 text-[28px] leading-tight font-semibold text-pine">Её ждут {open.length === 1 ? "в приюте" : `${open.length} животных`}</p>
              <div className="mt-5 grid gap-5">
                {open.slice(0, 3).map((w) => {
                  const pet = w.petSlug ? petBy[w.petSlug] : null;
                  return (
                    <div key={w.id} className="rounded-3xl bg-ivory p-4 ring-1 ring-ink/5">
                      <div className="flex gap-3">
                        {pet && <div className="w-14 shrink-0"><PetArt pet={pet} /></div>}
                        <div className="min-w-0 text-[13.5px]">
                          <p className="font-bold text-ink">{pet ? pet.name : "Приюту"}{w.size && ` · размер ${w.size}`}{w.qty > 1 && ` · ${w.qty} шт.`}</p>
                          <p className="text-ink-500">{shBy[w.shelterSlug]}</p>
                          <p className="mt-1 leading-snug text-ink-700">«{w.reason}»</p>
                        </div>
                      </div>
                      <div className="mt-4"><WishForm wish={w.id} partner={pa.name} promo={pa.promo} price={p.price * w.qty} /></div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="card p-6">
              <p className="eyebrow text-clay-700">Подарить приюту</p>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-700">Сейчас приюты не просят эту вещь. Посмотрите <Link href="/shop" className="font-bold text-pine underline underline-offset-4">другие просьбы</Link> или <Link href="/help" className="font-bold text-pine underline underline-offset-4">нужды приютов</Link>.</p>
            </div>
          )}
          <div className="card p-6">
            <p className="flex items-center gap-2 font-bold text-pine">{pa.name} <DemoBadge /></p>
            <p className="mt-1 text-[13px] text-ink-500">{pa.kind}</p>
            <ul className="mt-4 space-y-2 text-[13px] leading-snug text-ink-700">{pa.checks.slice(0, 3).map((c) => <li key={c} className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-brass-700" />{c}</li>)}</ul>
            <p className="mt-4 flex gap-2 text-[12.5px] text-ink-500"><Truck className="size-4 shrink-0" /> {pa.delivery}</p>
            <Link href="/shop#partners" className="mt-4 inline-block text-[13px] font-bold text-pine underline underline-offset-4">Все партнёры и проверка</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

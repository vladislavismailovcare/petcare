import type { Metadata } from "next";
import Link from "next/link";
import { photoSrc } from "@/lib/photo";
import { ArrowRight, BadgeCheck, Gift, HandCoins, Receipt, ShieldCheck, Truck } from "lucide-react";
import { db } from "@/lib/db";
import { FilterGroup, PageHero, type Params } from "@/components/FilterBar";
import { PetArt } from "@/components/cards";
import { ProductArt } from "@/components/ProductArt";
import { SizeCalc } from "@/components/SectionForms";
import { Chip, DemoBadge, SectionHead, Steps } from "@/components/ui";
import { PARTNERS, PRODUCTS, SHOP_CATEGORY, WISH_STATUS, partnerBySlug, productBySlug } from "@/lib/shop";
import { money, num, since } from "@/lib/format";

export const metadata: Metadata = { title: "Одежда и игрушки партнёров", description: "Одежда, игрушки и лежанки от проверенных партнёров: часть каждой покупки уходит приютам, а вещь можно подарить конкретному животному из приюта с чеком и фото." };
export const dynamic = "force-dynamic";

export default async function ShopPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const list = PRODUCTS.filter((x) => (!p.cat || x.category === p.cat) && (!p.for || x.species === p.for || x.species === "both") && (!p.season || x.season === p.season));
  const wishes = await db.wish.findMany({ where: { status: { in: ["open", "reserved", "paid", "delivered"] } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 40 });
  const shelters = await db.shelter.findMany({ where: { slug: { in: [...new Set(wishes.map((w) => w.shelterSlug))] }, status: "published" }, select: { slug: true, name: true, demo: true } });
  const petSlugs = wishes.map((w) => w.petSlug).filter((x): x is string => !!x);
  const pets = await db.pet.findMany({ where: { slug: { in: petSlugs } }, select: { slug: true, name: true, species: true, coat: true, number: true, photoUrl: true } });
  const shelterBy = Object.fromEntries(shelters.map((s) => [s.slug, s]));
  const petBy = Object.fromEntries(pets.map((x) => [x.slug, x]));
  const visible = wishes.filter((w) => shelterBy[w.shelterSlug]);
  const open = visible.filter((w) => w.status === "open").slice(0, 6);
  const delivered = visible.filter((w) => w.status === "delivered").slice(0, 3);
  const given = PARTNERS.reduce((a, x) => a + x.given, 0);
  const gifts = PARTNERS.reduce((a, x) => a + x.gifts, 0);

  return (
    <>
      <PageHero
        eyebrow="Одежда и игрушки партнёров"
        title={<>Покупка, которая <span className="italic font-medium text-clay">греет дважды</span></>}
        text="Комбинезоны на казахстанскую зиму, игрушки без опасных деталей и лежанки для старичков — от партнёров, которых проверил модератор. Часть каждой покупки уходит в сборы приютов, а любую вещь можно подарить конкретному животному: партнёр привезёт её в приют, а вы получите чек и фото."
        aside={
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-4xl bg-pine p-6 text-ivory"><p className="font-display text-[40px] leading-none font-semibold text-brass-300">{(given / 1e6).toFixed(1).replace(".", ",")} млн ₸</p><p className="mt-2 text-[13px] text-ivory/70">партнёры передали приютам</p></div>
            <div className="rounded-4xl bg-linen p-6"><p className="font-display text-[40px] leading-none font-semibold text-pine">{num(gifts)}</p><p className="mt-2 text-[13px] text-ink-700">подарков доставлено приютским животным</p></div>
            <p className="col-span-2 flex items-center gap-2 px-1 text-[12.5px] text-ink-500"><DemoBadge /> Партнёры и суммы — пример, как это будет работать</p>
          </div>
        }
      />

      {/* просьбы приютов */}
      {open.length > 0 && (
        <section className="container-x">
          <SectionHead eyebrow="Просьбы приютов · подарок с именем" title={<>Им это нужно <span className="italic font-medium text-clay">этой зимой</span></>} text="Приют просит конкретную вещь для конкретного животного. Вы оплачиваете её партнёру напрямую — Pet Care денег не касается. Партнёр привозит, приют фотографирует, а по номеру подарка вы видите каждый шаг." />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {open.map((w) => {
              const pr = productBySlug(w.product);
              if (!pr) return null;
              const pet = w.petSlug ? petBy[w.petSlug] : null;
              return (
                <Link key={w.id} href={`/shop/${pr.slug}#gift`} className="card group flex flex-col p-6 transition duration-500 hover:-translate-y-1 hover:shadow-lift">
                  <div className="flex items-start gap-4">
                    <div className="w-20 shrink-0">{pet ? <PetArt pet={pet} /> : <ProductArt art={pr.art} colors={pr.colors} />}</div>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-ink-500">{pet ? `Для ${pet.name}` : "Для приюта"} · {shelterBy[w.shelterSlug].name}</p>
                      <p className="mt-1 text-[16px] leading-snug font-bold text-ink">{pr.title}{w.size && `, ${w.size}`}{w.qty > 1 && ` × ${w.qty}`}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-[14px] leading-relaxed text-ink-700">«{w.reason}»</p>
                  <div className="mt-auto flex items-center justify-between pt-5">
                    <b className="text-[16px] text-ink">{money(pr.price * w.qty)}</b>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-clay px-4 py-2 text-[13px] font-bold text-white shadow-clay"><Gift className="size-4" /> Подарить</span>
                  </div>
                </Link>
              );
            })}
          </div>
          {delivered.length > 0 && (
            <div className="mt-6 rounded-4xl bg-linen p-6 sm:p-8">
              <p className="eyebrow text-pine-600">Уже доставлено</p>
              <ul className="mt-4 grid gap-4 md:grid-cols-3">
                {delivered.map((w) => {
                  const pr = productBySlug(w.product)!;
                  const pet = w.petSlug ? petBy[w.petSlug] : null;
                  return (
                    <li key={w.id} className="flex gap-4 rounded-3xl bg-paper p-4 ring-1 ring-ink/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {w.photo ? <img src={photoSrc("wish", w.id, w.photo)} alt={`${pr.title} в приюте`} className="size-20 shrink-0 rounded-2xl object-cover" /> : <div className="w-16 shrink-0"><ProductArt art={pr.art} colors={pr.colors} /></div>}
                      <div className="min-w-0 text-[13px]">
                        <p className="font-bold text-ink">{pet ? `${pet.name}: ` : ""}{pr.title}</p>
                        {w.thanks && <p className="mt-1 leading-snug text-ink-700">«{w.thanks}»</p>}
                        <p className="mt-1 text-ink-500">от {w.donorName ?? "дарителя"} · {w.deliveredAt ? since(w.deliveredAt) : ""}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* как работает подарок */}
      <section className="container-x mt-16">
        <div className="card p-6 sm:p-8">
          <p className="eyebrow text-pine-600">Путь подарка</p>
          <p className="font-display mt-2 text-[30px] leading-tight font-semibold text-pine">Вы видите вещь на животном, а не просто «спасибо»</p>
          <div className="mt-6"><Steps steps={Object.values(WISH_STATUS).map((s) => s.label)} current={3} /></div>
          <div className="mt-6 grid gap-4 text-[14px] leading-relaxed text-ink-700 md:grid-cols-4">
            <p><b className="text-ink">1. Приют просит.</b> Вещь, размер и зачем она нужна. Модератор сверяет просьбу с карточкой животного.</p>
            <p><b className="text-ink">2. Вы дарите.</b> Бронируете вещь и платите партнёру напрямую. Номер подарка GF- закреплён за вами.</p>
            <p><b className="text-ink">3. Партнёр везёт.</b> Чек с фискальным признаком ОФД виден по номеру: его можно проверить на сайте оператора.</p>
            <p><b className="text-ink">4. Приют подтверждает.</b> Фото вещи на животном приходит вам и появляется здесь.</p>
          </div>
        </div>
      </section>

      {/* каталог */}
      <section className="container-x mt-16" id="catalog">
        <SectionHead eyebrow="Каталог партнёров" title="Для себя и в подарок" text="Цены партнёров. По промокоду Pet Care у партнёра скидка, а процент с покупки уходит в сборы приютов — это видно в отчёте партнёра." />
        <div className="card mb-8 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="Что" name="cat" options={Object.entries(SHOP_CATEGORY).map(([k, v]) => [k, v.label])} params={p} base="/shop" />
          <FilterGroup label="Для кого" name="for" options={[["dog", "Собаки"], ["cat", "Кошки"]]} params={p} base="/shop" />
          <FilterGroup label="Сезон" name="season" options={[["winter", "Зима"]]} params={p} base="/shop" />
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {list.map((x) => {
            const pa = partnerBySlug(x.partner)!;
            return (
              <Link key={x.slug} href={`/shop/${x.slug}`} className="group block">
                <div className="rounded-4xl bg-paper p-4 ring-1 ring-ink/[0.06] transition duration-500 group-hover:-translate-y-1 group-hover:shadow-lift">
                  <ProductArt art={x.art} colors={x.colors} title={x.title} className="w-full" />
                </div>
                <p className="mt-3 text-[12px] font-semibold text-ink-500">{pa.name} · {pa.share}% приютам</p>
                <h3 className="mt-1 text-[15.5px] leading-snug font-bold text-ink">{x.title}</h3>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <b className="text-[15px] text-pine">{money(x.price)}</b>
                  {x.sizes && <span className="text-[12px] text-ink-500">{x.sizes[0]}–{x.sizes[x.sizes.length - 1]}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* размер */}
      <section className="container-x mt-20" id="size">
        <SectionHead eyebrow="Чтобы не возвращать" title="Размер собачьей одежды" />
        <SizeCalc />
      </section>

      {/* безопасность */}
      <section className="container-x mt-20">
        <SectionHead eyebrow="Проверено ветврачом" title="Безопасные игрушки и одежда" text="Что проверяет ветеринар партнёра, прежде чем вещь попадёт в каталог. Эти же правила стоит помнить, покупая где угодно." />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            ["Игрушка больше пасти", "Мяч, который собака может целиком взять в рот, она может и проглотить. Диаметр — больше ширины пасти."],
            ["Без нитей и мелких деталей", "Глаза-бусины, пуговицы, распустившийся канат — частая причина операций на кишечнике у кошек и щенков."],
            ["Одежда — только на прогулку", "Дома и ночью собака в комбинезоне перегревается. Снимайте сразу после прогулки и сушите."],
            ["Сначала дома, потом на улице", "Ботинки и шлейку надевают дома на 5 минут с лакомством. На улице в новой вещи — через 3–4 дня."],
          ].map(([t, d]) => (
            <div key={t} className="card p-6"><ShieldCheck className="size-6 text-pine" /><p className="mt-4 font-bold text-ink">{t}</p><p className="mt-2 text-[14px] leading-relaxed text-ink-700">{d}</p></div>
          ))}
        </div>
      </section>

      {/* партнёры */}
      <section className="container-x mt-20" id="partners">
        <SectionHead eyebrow="Партнёры" title={<>Кто они и <span className="italic font-medium text-clay">как мы их проверили</span></>} text="Партнёр — не рекламодатель. Он подписывает договор: процент приютам, чеки через ОФД и бесплатная доставка подарков. Нарушит — каталог и промокод отключаются." />
        <div className="grid gap-5 lg:grid-cols-3">
          {PARTNERS.map((x) => (
            <div key={x.slug} className="card flex flex-col overflow-hidden p-0">
              <div className="p-7" style={{ background: `linear-gradient(150deg, hsl(${x.hue} 35% 88%), #fbf8f3 80%)` }}>
                <div className="flex items-center justify-between gap-2"><Chip tone="ink" className="bg-paper/80">{x.kind}</Chip><DemoBadge className="bg-paper/80" /></div>
                <p className="font-display mt-4 text-[32px] leading-none font-semibold text-pine">{x.name}</p>
                <p className="mt-3 text-[14px] leading-relaxed text-ink-700">{x.about}</p>
              </div>
              <div className="flex flex-1 flex-col p-7 pt-5">
                <dl className="grid grid-cols-3 gap-3 border-b border-ink/10 pb-5">
                  <div><dt className="font-display text-[30px] leading-none font-semibold text-clay-700">{x.share}%</dt><dd className="mt-1 text-[12px] text-ink-500">приютам</dd></div>
                  <div><dt className="font-display text-[30px] leading-none font-semibold text-pine">{num(x.gifts)}</dt><dd className="mt-1 text-[12px] text-ink-500">подарков</dd></div>
                  <div><dt className="font-display text-[24px] leading-none font-semibold text-pine">{x.promo}</dt><dd className="mt-1 text-[12px] text-ink-500">промокод</dd></div>
                </dl>
                <ul className="mt-5 space-y-2.5 text-[13.5px] leading-snug text-ink-700">{x.checks.map((c) => <li key={c} className="flex gap-2"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-brass-700" />{c}</li>)}</ul>
                <p className="mt-auto flex items-center gap-2 pt-5 text-[12.5px] text-ink-500"><Truck className="size-4 shrink-0" /> {x.delivery}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            [HandCoins, "Pet Care не продаёт", "Платформа не берёт деньги и не наценивает. Вы платите партнёру, приют получает процент по договору."],
            [Receipt, "Каждый подарок — с чеком ОФД", "Фискальный признак чека проверяется на сайте оператора фискальных данных: чек нельзя нарисовать."],
            [Gift, "Партнёром может стать любой", "Магазин, ателье или мастер. Условия: регистрация, договор о проценте приютам и проверка товаров ветврачом."],
          ].map(([I, t, d]) => {
            const Ico = I as typeof Gift;
            return <div key={String(t)} className="rounded-4xl bg-ivory p-6 ring-1 ring-ink/5"><Ico className="size-6 text-clay-700" /><p className="mt-3 font-bold text-ink">{String(t)}</p><p className="mt-1.5 text-[14px] leading-relaxed text-ink-700">{String(d)}</p></div>;
          })}
        </div>
        <Link href="/for-shelters" className="btn-dark mt-8">Стать партнёром <ArrowRight className="size-4" /></Link>
      </section>
    </>
  );
}

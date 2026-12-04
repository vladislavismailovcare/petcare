import type { Metadata } from "next";
import { photoSrc } from "@/lib/photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Heart, Minus, Printer, ShieldCheck, Stethoscope, HeartHandshake } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { toggleFavorite } from "@/app/me/actions";
import { db } from "@/lib/db";
import { PetArt, PetCard, MoreLink } from "@/components/cards";
import { AdoptionForm } from "@/components/forms";
import { Chip, DemoBadge, Progress, StockCredit, TrustDots } from "@/components/ui";
import { CITIES, ENERGY, PET_STATUS, SHELTER_KIND, SIZE, trustLevel } from "@/lib/catalog";
import { age, date, money, parseList, pct, petNo, since } from "@/lib/format";
import { hoursText, responseStats } from "@/lib/trust";
import { productBySlug } from "@/lib/shop";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const pet = await db.pet.findUnique({ where: { slug: (await params).slug } });
  return { title: pet ? `${pet.name} ищет дом` : "Питомец" };
}

const STEPS = [
  ["Анкета", "5 минут, без регистрации. Можно приложить результат симулятора."],
  ["Звонок куратора", "Расскажет о характере и задаст пару вопросов о вашем быте."],
  ["Встреча в приюте", "Знакомство и прогулка. Можно приехать всей семьёй."],
  ["Договор и переезд", "Договор ответственного содержания и 3 месяца поддержки куратора."],
];

export default async function PetPage({ params }: { params: Promise<{ slug: string }> }) {
  const pet = await db.pet.findUnique({
    where: { slug: (await params).slug },
    include: { shelter: true, requests: { where: { status: { in: ["open", "progress"] } } }, fundraisers: { where: { status: "active" } } },
  });
  if (!pet || pet.shelter.status !== "published") notFound();
  const similar = await db.pet.findMany({
    where: { id: { not: pet.id }, species: pet.species, status: "available", shelter: { status: "published" } },
    take: 4, orderBy: { arrivedAt: "asc" }, include: { shelter: true },
  });
  const me = await currentUser();
  const fav = me ? await db.favorite.findUnique({ where: { userId_petId: { userId: me.id, petId: pet.id } } }) : null;
  const favCount = await db.favorite.count({ where: { petId: pet.id } });
  const traits = parseList(pet.character);
  const st = PET_STATUS[pet.status];
  const he = pet.sex === "f" ? "она" : "он";
  const label = pet.species === "dog" ? (pet.sex === "f" ? "Собака" : "Пёс") : pet.sex === "f" ? "Кошка" : "Кот";

  const facts: [string, string][] = [
    ["Вид", label],
    ["Возраст", age(pet.ageMonths)],
    ["Размер", SIZE[pet.size]],
    ["Порода", pet.breed],
    ["Темперамент", ENERGY[pet.energy]],
    ["В приюте", since(pet.arrivedAt).replace(" назад", "")],
    ["Куратор", pet.curator],
  ];
  const compat: [string, boolean][] = [
    ["Ладит с детьми", pet.goodKids],
    ["Ладит с кошками", pet.goodCats],
    ["Ладит с собаками", pet.goodDogs],
    ["Подходит для первого питомца", pet.firstTimeOk],
  ];

  const days = Math.max(1, Math.round((Date.now() - +pet.arrivedAt) / 86_400_000));
  const ending = pet.sex === "f" ? "а" : "";
  const voice = [
    `Привет! Я ${pet.name}.`,
    pet.ageMonths < 12 ? `Мне ${age(pet.ageMonths)} — я ещё расту и всему учусь.` : pet.ageMonths >= 96 ? `Мне ${age(pet.ageMonths)}. За мячом я уже не бегаю, зато умею просто быть рядом.` : `Мне ${age(pet.ageMonths)}.`,
    traits.length ? `Кураторы говорят, что я ${traits.slice(0, 3).join(", ")}.` : "",
    pet.energy === 1 ? "Больше всего люблю тихие вечера и мягкое место у батареи." : pet.energy === 3 ? `Мне нужен человек, который любит движение: я готов${ending} гулять часами.` : "Люблю прогулки, но полежать рядом тоже люблю.",
    pet.goodKids ? "С детьми лажу." : "Маленьких детей я пока побаиваюсь.",
    pet.species === "dog" ? (pet.goodCats ? "Кошек не обижаю." : "Кошек лучше не надо — простите.") : pet.goodDogs ? "Спокойных собак не боюсь." : "",
    pet.firstTimeOk ? "Если у вас ещё не было питомца — ничего, научимся вместе." : "Со мной лучше тем, у кого уже был опыт.",
    pet.status === "adopted" ? "А ещё — я уже дома!" : `Я жду свою семью ${days} ${days % 10 === 1 && days % 100 !== 11 ? "день" : [2, 3, 4].includes(days % 10) && ![12, 13, 14].includes(days % 100) ? "дня" : "дней"}.`,
  ].filter(Boolean).join(" ");
  const resp = await responseStats(pet.shelterId);
  const wishes = await db.wish.findMany({ where: { petSlug: pet.slug, status: "open" } });

  // i + 1: нулевое фото — главное (photoUrl). Ссылка на data: в новой вкладке браузеры блокируют, поэтому отдаём адресом
  const gallery = parseList(pet.gallery ?? "[]").map((x, i) => (x.startsWith("data:image/") || x.startsWith("https://") ? photoSrc("pet", pet.number, x, i + 1) : null)).filter((x): x is string => !!x).slice(0, 4);
  return (
    <div className="container-x pt-8">
      <Link href="/pets" className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все питомцы</Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_420px]">
        <div>
          {/* паспорт */}
          <section className="grid gap-8 md:grid-cols-[minmax(0,340px)_1fr]">
            <div className="relative mx-auto w-full max-w-[280px] md:max-w-none">
              <PetArt pet={pet} bandana={pet.status === "available" ? "#c2603a" : "#b08a4a"} className="drop-shadow-[0_30px_40px_rgba(19,39,31,0.18)]" />
              <StockCredit src={pet.photoUrl} />
              {gallery.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {gallery.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <a key={i} href={src} target="_blank" rel="noreferrer"><img src={src} alt={`${pet.name}, фото ${i + 2}`} className="aspect-square w-full rounded-2xl object-cover ring-1 ring-ink/10" /></a>
                  ))}
                </div>
              )}
              <p className="mt-3 text-center text-[11px] font-bold tracking-[0.2em] text-ink-400 uppercase">Паспорт {petNo(pet.number)}</p>
            </div>
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2"><Chip tone={st.tone}>{st.label}</Chip>{pet.shelter.demo && <DemoBadge />}</span>
                <form action={toggleFavorite}>
                  <input type="hidden" name="petId" value={pet.id} />
                  <input type="hidden" name="back" value={`/pets/${pet.slug}`} />
                  <button className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-semibold ring-1 transition ${fav ? "bg-clay text-white ring-clay" : "text-ink-700 ring-ink/15 hover:ring-clay hover:text-clay"}`} aria-pressed={!!fav}>
                    <Heart className={`size-4 ${fav ? "fill-current" : ""}`} /> {fav ? "В избранном" : "В избранное"}{favCount > 0 && <span className="opacity-70">· {favCount}</span>}
                  </button>
                </form>
              </div>
              <h1 className="font-display mt-4 text-[64px] leading-[0.9] font-semibold text-pine sm:text-[84px]">{pet.name}</h1>
              <p className="mt-3 text-[15px] text-ink-500">{label} · {age(pet.ageMonths)} · {pet.shelter.name}, {CITIES[pet.shelter.city]}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">{traits.map((t) => <Chip key={t} tone="ink">{t}</Chip>)}</div>
              {pet.status !== "adopted" && <a href="#apply" className="btn-dark mt-6 w-full lg:hidden">Хочу познакомиться</a>}
              <dl className="mt-7 grid border-t border-ink/10">
                {facts.map(([k, v]) => (
                  <div key={k} className="hairline flex items-baseline justify-between gap-3 py-2.5">
                    <dt className="text-[12px] font-bold tracking-wider text-ink-400 uppercase">{k}</dt>
                    <dd className="text-right text-[14px] font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* питомец рассказывает о себе */}
          <section className="mt-14 rounded-4xl bg-linen p-7 sm:p-9">
            <p className="eyebrow text-clay-700">{pet.name} о себе</p>
            <p className="font-display mt-3 text-[24px] leading-[1.45] text-ink italic sm:text-[27px]">«{voice}»</p>
            <p className="mt-4 text-[12.5px] text-ink-500">Записано со слов куратора {pet.curator}: так {pet.name} описал{pet.sex === "f" ? "а" : ""} бы себя, если бы умел{pet.sex === "f" ? "а" : ""} говорить.</p>
          </section>

          {/* история */}
          <section className="mt-14">
            <p className="eyebrow text-clay">История</p>
            <p className="font-display mt-4 text-[26px] leading-[1.35] text-ink first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-[78px] first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-clay sm:text-[30px]">
              {pet.story}
            </p>
          </section>

          {/* здоровье и совместимость */}
          <section className="mt-12 grid gap-5 md:grid-cols-2">
            <div className="card p-6">
              <p className="flex items-center gap-2 font-bold text-pine"><Stethoscope className="size-5" /> Здоровье</p>
              <ul className="mt-4 space-y-2.5 text-[14.5px]">
                {[["Привит(а) по возрасту", pet.vaccinated], ["Стерилизован(а)", pet.sterilized], ["Чипирован(а), номер в ветпаспорте", pet.chipped], ["Обработан(а) от паразитов", true]].map(([t, ok]) => (
                  <li key={String(t)} className="flex items-center gap-2.5">
                    <span className={`grid size-6 place-items-center rounded-full ${ok ? "bg-pine text-ivory" : "bg-ink/10 text-ink-400"}`}>{ok ? <Check className="size-3.5" /> : <Minus className="size-3.5" />}</span>
                    {String(t)}
                  </li>
                ))}
              </ul>
              {pet.specialNeeds && <p className="mt-4 rounded-2xl bg-brass-50 p-4 text-[13.5px] text-brass-700 ring-1 ring-brass-100"><b>Особый уход:</b> {pet.specialNeeds}</p>}
            </div>
            <div className="card p-6">
              <p className="flex items-center gap-2 font-bold text-pine"><HeartHandshake className="size-5" /> С кем {he} уживётся</p>
              <ul className="mt-4 space-y-2.5 text-[14.5px]">
                {compat.map(([t, ok]) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <span className={`grid size-6 place-items-center rounded-full ${ok ? "bg-pine text-ivory" : "bg-clay-100 text-clay-700"}`}>{ok ? <Check className="size-3.5" /> : <Minus className="size-3.5" />}</span>
                    <span className={ok ? "" : "text-ink-500"}>{t}{!ok && " — лучше нет"}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[12.5px] text-ink-400">Оценка куратора по наблюдению в приюте и на передержке.</p>
            </div>
          </section>

          {/* как усыновить */}
          <section className="mt-14">
            <p className="eyebrow text-clay">Процедура</p>
            <h2 className="font-display mt-3 text-[40px] leading-tight font-semibold text-pine">Как {pet.name} переедет к вам</h2>
            <ol className="mt-7 grid gap-4 sm:grid-cols-4">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="relative rounded-3xl bg-linen/60 p-5">
                  <span className="font-display text-[34px] leading-none font-semibold text-clay">{i + 1}</span>
                  <p className="mt-3 font-bold text-ink">{t}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-500">{d}</p>
                </li>
              ))}
            </ol>
            <div className="mt-5 rounded-3xl p-5 ring-1 ring-ink/10">
              <p className="text-[13px] font-bold tracking-wider text-ink-400 uppercase">Требования к владельцу</p>
              <ul className="mt-3 grid gap-2 text-[14px] text-ink-700 sm:grid-cols-2">
                <li>• Возраст от 18 лет, удостоверение личности при договоре</li>
                <li>• Согласие всех членов семьи и хозяина съёмного жилья</li>
                <li>• Регистрация животного по закону РК в течение месяца</li>
                <li>• Фото-отчёт куратору через 2 недели, 1 и 3 месяца</li>
              </ul>
              <MoreLink href="/care/owner-duties-law">Обязанности владельца по закону</MoreLink>
            </div>
          </section>

          {/* помочь иначе */}
          {(pet.requests.length > 0 || pet.fundraisers.length > 0 || wishes.length > 0) && (
            <section className="mt-14 rounded-4xl bg-pine p-7 text-ivory sm:p-9">
              <p className="eyebrow text-brass-300">Не можете взять домой?</p>
              <h2 className="font-display mt-3 text-[36px] leading-tight font-semibold">Помогите {pet.name} иначе</h2>
              <div className="mt-6 grid gap-3">
                {pet.fundraisers.map((f) => (
                  <Link key={f.id} href={`/donate/${f.slug}`} className="rounded-3xl bg-ivory/[0.07] p-5 ring-1 ring-ivory/10 transition hover:bg-ivory/[0.12]">
                    <div className="flex justify-between text-[14px]"><b>{f.title}</b><span className="text-brass-300">{pct(f.raised, f.goal)}%</span></div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ivory/10"><div className="h-full rounded-full bg-brass-300" style={{ width: `${pct(f.raised, f.goal)}%` }} /></div>
                    <p className="mt-2 text-[12.5px] text-ivory/60">{money(f.raised)} из {money(f.goal)}</p>
                  </Link>
                ))}
                {wishes.map((w) => {
                  const pr = productBySlug(w.product);
                  return pr && (
                    <Link key={w.id} href={`/shop/${pr.slug}#gift`} className="flex items-center justify-between gap-4 rounded-3xl bg-ivory/[0.07] p-5 ring-1 ring-ivory/10 transition hover:bg-ivory/[0.12]">
                      <span className="text-[14px]"><b>Подарить {pet.name}: {pr.title.toLowerCase()}{w.size && `, ${w.size}`}</b><span className="mt-1 block text-[12.5px] text-ivory/65">«{w.reason}»</span></span>
                      <span className="shrink-0 font-bold text-brass-300">{money(pr.price * w.qty)}</span>
                    </Link>
                  );
                })}
                {pet.requests.map((r) => (
                  <Link key={r.id} href={`/help/${r.id}`} className="rounded-3xl bg-ivory/[0.07] p-5 ring-1 ring-ivory/10 transition hover:bg-ivory/[0.12]">
                    <div className="flex justify-between text-[14px]"><b>{r.title}</b><span className="text-brass-300">{r.covered}/{r.needed} {r.unit}</span></div>
                    <Progress value={r.covered} goal={r.needed} tone="brass" className="mt-3 !bg-ivory/10" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* правая колонка */}
        <aside id="apply" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-6 sm:p-7">
            {pet.status === "adopted" ? (
              <div className="text-center">
                <p className="font-display text-[34px] font-semibold text-pine">{pet.name} уже дома 🏡</p>
                <p className="mt-2 text-ink-500">Спасибо всем, кто помог. Посмотрите тех, кто ещё ждёт.</p>
              </div>
            ) : (
              <>
                <p className="font-display text-[32px] leading-tight font-semibold text-pine">Познакомиться с {pet.name}</p>
                <p className="mt-1.5 mb-6 text-[13.5px] text-ink-500">
                  {pet.status === "reserved" ? "Сейчас знакомится с семьёй, но анкета попадёт в очередь — так бывает, что знакомство не складывается." : `Куратор ${pet.curator} ответит${resp.median !== null ? ` — обычно приют отвечает за ${hoursText(resp.median)}` : " в течение 2 дней"}.`}
                </p>
                <AdoptionForm petId={pet.id} petName={pet.name} city={pet.shelter.city} />
              </>
            )}
          </div>
          <Link href={`/shelters/${pet.shelter.slug}/check`} className="card mt-4 flex items-center justify-between gap-4 p-5 transition hover:shadow-lift">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-ink-400 uppercase">{SHELTER_KIND[pet.shelter.kind]}</p>
              <p className="mt-0.5 font-bold text-ink">{pet.shelter.name}</p>
              <TrustDots flags={pet.shelter} className="mt-2" />
              <p className="mt-2 text-[12.5px] font-semibold text-pine underline underline-offset-4">Паспорт проверки приюта</p>
            </div>
            <ShieldCheck className={`size-8 ${trustLevel(pet.shelter) >= 3 ? "text-brass" : "text-ink-300"}`} />
          </Link>
          <Link href={`/print/pet/${pet.slug}`} className="mt-3 flex items-center justify-center gap-2 py-2 text-[13px] font-semibold text-ink-500 hover:text-pine">
            <Printer className="size-4" /> QR-паспорт для вольера
          </Link>
          <p className="text-center text-[11.5px] text-ink-400">В приюте с {date(pet.arrivedAt)}</p>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-24">
          <h2 className="font-display mb-8 text-[40px] font-semibold text-pine">Ещё ждут дома</h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {similar.map((p) => <PetCard key={p.id} pet={p} shelter={p.shelter} />)}
          </div>
        </section>
      )}
    </div>
  );
}

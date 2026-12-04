import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, CalendarHeart, HandHeart, Home as HomeIcon, QrCode, Scale, ShieldCheck, Sparkles, Receipt, Lock, BookCheck, Stethoscope, PawPrint, Briefcase } from "lucide-react";
import { db } from "@/lib/db";
import { PetArt, PetCard, RequestCard, FundCard, UrgentFund } from "@/components/cards";
import { Chip, SectionHead, TrustSeal, Progress } from "@/components/ui";
import { GUIDES, GUIDE_CATEGORIES } from "@/lib/guides";
import { CAMPAIGNS } from "@/lib/community";
import { money, num, pct, petNo } from "@/lib/format";
import { TRUST_LEVELS } from "@/lib/catalog";
import { Reveal } from "@/components/Reveal";
import { openState, parseJSON, type Hours } from "@/lib/vets";
import { EVENTS } from "@/lib/events";
import { getLang } from "@/lib/lang";
import { upcomingShows } from "@/lib/shows";
import { StoryArt } from "@/components/StoryCard";
import { DemoBadge } from "@/components/ui";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const INTENTS = [
  { n: "01", title: "Хочу взять питомца", text: "Подберём по характеру, а не только по фото", href: "/pets", icon: HomeIcon },
  { n: "02", title: "Хочу помочь, но не могу взять", text: "Закройте конкретную нужду приюта: корм, лекарства, поездка", href: "/help", icon: HandHeart },
  { n: "03", title: "Хочу стать волонтёром", text: "Задачи по вашим навыкам, времени и району", href: "/volunteer", icon: CalendarHeart },
  { n: "04", title: "Готов ли я к питомцу?", text: "Симулятор: деньги, время и риски за 2 минуты", href: "/ready", icon: Scale },
  { n: "05", title: "Проверить приют перед переводом", text: "Документы, выезд модератора, отчёты с чеками", href: "/shelters", icon: ShieldCheck },
  { n: "06", title: "Я представляю приют", text: "Публикуйте нужды и получайте помощь адресно", href: "/for-shelters", icon: Building2 },
];

export default async function Home() {
  const lang = await getLang();
  const L = (x: string) => t(lang, x);
  const [pets, requests, funds, shelterCount, petCount, doneCount, raised, hero, naida, clinics, urgentFund] = await Promise.all([
    db.pet.findMany({ where: { status: "available", shelter: { status: "published" } }, orderBy: { arrivedAt: "asc" }, take: 4, include: { shelter: true } }),
    db.helpRequest.findMany({ where: { status: { in: ["open", "progress"] }, shelter: { status: "published" } }, orderBy: [{ urgency: "desc" }, { createdAt: "desc" }], take: 3, include: { shelter: true } }),
    db.fundraiser.findMany({ where: { status: "active", urgent: false }, orderBy: { raised: "desc" }, take: 2, include: { shelter: true, pet: true } }),
    db.shelter.count({ where: { status: "published" } }),
    db.pet.count({ where: { status: { not: "adopted" } } }),
    db.helpRequest.count({ where: { status: "done" } }),
    db.fundraiser.aggregate({ _sum: { raised: true } }),
    db.pet.findMany({ where: { name: { in: ["Бублик", "Маркиз", "Луна"] } } }),
    db.fundraiser.findFirst({ where: { slug: "operation-nayda" } }),
    db.clinic.findMany({ where: { status: "published" }, select: { hours: true, allDay: true } }),
    db.fundraiser.findFirst({ where: { urgent: true, status: "active", shelter: { status: "published" } }, orderBy: { createdAt: "desc" }, include: { shelter: true } }),
  ]);
  const h = (n: string) => hero.find((p) => p.name === n);
  const campaign = CAMPAIGNS[0];
  const openNow = clinics.filter((c) => openState(parseJSON<Hours>(c.hours, []), c.allDay).open).length;
  const street = await db.streetReport.findMany({ where: { status: { not: "rejected" } }, select: { count: true, vaccinated: true } });
  const streetKnown = street.reduce((x, r) => x + r.count, 0);
  const streetSafe = street.filter((r) => r.vaccinated).reduce((x, r) => x + r.count, 0);
  const lostActive = await db.lostPost.count({ where: { status: "active" } });
  const [story, wishesOpen, keks] = await Promise.all([
    db.story.findFirst({ where: { status: "published" }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }] }),
    db.wish.count({ where: { status: "open" } }),
    db.fundraiser.findFirst({ where: { slug: "keks-eyes" }, include: { reports: { where: { checked: true } }, shelter: true } }),
  ]);
  const show = upcomingShows()[0];
  const nextEvent = [...EVENTS].sort((a, b) => +a.start - +b.start).find((e) => e.kind !== "show" && +e.start > Date.now());

  return (
    <>
      {/* ——— СРОЧНО: строка над первым экраном, видна сразу ——— */}
      {urgentFund && (
        <Link href={`/donate/${urgentFund.slug}`} className="group block bg-[#2b1a14] text-ivory">
          <div className="container-x flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-[13.5px]">
            <span className="flex items-center gap-2 font-extrabold tracking-[0.18em] text-clay-200 uppercase"><span className="relative flex size-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-clay opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-clay" /></span>{L("Срочно")}</span>
            <b className="font-semibold">{urgentFund.title}</b>
            <span className="text-ivory/65">{pct(urgentFund.raised, urgentFund.goal)}% {L("из")} {money(urgentFund.goal)} · {urgentFund.shelter.name}</span>
            <span className="ml-auto inline-flex items-center gap-1 font-bold text-clay-200 group-hover:text-white">{L("Помочь сейчас")} <ArrowRight className="size-4" /></span>
          </div>
        </Link>
      )}

      {/* ——— HERO ——— */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-12 pt-10 pb-16 lg:grid-cols-[1.05fr_1fr] lg:pt-16 lg:pb-24">
          <div className="animate-rise">
            <p className="eyebrow flex items-center gap-2 text-clay">
              <span className="h-px w-8 bg-clay" /> {lang === "kk" ? "Әр із үйге апарады" : "Каждый след ведёт домой"}
            </p>
            <h1 className="font-display mt-6 text-[56px] leading-[0.92] font-semibold text-pine sm:text-[84px] lg:text-[96px]">
              {lang === "kk" ? <><span className="italic font-medium text-clay">Ниеттен</span><br />нақты іске</> : <>От <span className="italic font-medium text-clay">«хочу помочь»</span><br />до действия</>}
            </h1>
            <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-ink-700">
              {L("Приюты, волонтёры, будущие владельцы и благотворители в одной экосистеме. Вы не просто узнаёте о проблеме, а сразу видите, кому и чем помочь, и")} <b className="font-semibold text-pine">{L("видите результат своей помощи")}</b>.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/pets" className="btn-dark">{L("Найти питомца")} <ArrowRight className="size-4" /></Link>
              <Link href="/help" className="btn-primary">{L("Помочь приюту сегодня")}</Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4 border-t sm:gap-6 border-ink/10 pt-6">
              {[
                [shelterCount, L("приютов прошли проверку")],
                [petCount, L("животных ищут дом")],
                [`${((raised._sum.raised ?? 0) / 1e6).toFixed(1).replace(".", ",")} млн`, L("₸ собрано на лечение и корм")],
              ].map(([v, l]) => (
                <div key={String(l)}>
                  <dt className="font-display text-[30px] leading-none font-semibold whitespace-nowrap text-pine sm:text-[38px]">{v}</dt>
                  <dd className="mt-1.5 text-[12.5px] leading-snug text-ink-500">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* композиция из арок */}
          <div className="relative mx-auto h-[520px] w-full max-w-[540px] sm:h-[600px]">
            <div className="absolute top-6 left-1/2 h-[92%] w-[86%] -translate-x-1/2 rounded-t-full bg-linen" />
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 540 600" fill="none" aria-hidden>
              <path d="M40 520 C 120 420, 60 300, 190 260 S 380 260, 470 120" stroke="#c2603a" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" className="animate-dash" />
            </svg>
            {h("Луна") && (
              <div className="absolute top-[6%] right-[2%] w-[38%] animate-float [animation-delay:-2s]">
                <PetArt pet={h("Луна")!} />
              </div>
            )}
            {h("Бублик") && (
              <div className="absolute top-[22%] left-[16%] w-[52%] drop-shadow-[0_30px_40px_rgba(19,39,31,0.25)]">
                <PetArt pet={h("Бублик")!} />
              </div>
            )}
            {h("Маркиз") && (
              <div className="absolute bottom-[3%] right-[6%] w-[34%] animate-float">
                <PetArt pet={h("Маркиз")!} />
              </div>
            )}
            <div className="absolute top-[12%] left-0 rotate-[-8deg]">
              <TrustSeal level={4} size={96} />
            </div>
            <div className="card absolute bottom-[16%] left-[-2%] w-[220px] p-4 sm:left-[2%]">
              <p className="text-[11px] font-bold tracking-wider text-ink-400 uppercase">{L("Сбор · операция")}</p>
              <p className="mt-1 text-[14px] font-bold text-ink">{L("Найда снова будет ходить")}</p>
              {naida && (
                <>
                  <Progress value={naida.raised} goal={naida.goal} className="mt-3" />
                  <p className="mt-2 text-[12px] text-ink-500"><b className="text-pine">{pct(naida.raised, naida.goal)}%</b> · {L("счёт клиники проверен")}</p>
                </>
              )}
            </div>
            {h("Бублик") && (
              <Link href={`/pets/${h("Бублик")!.slug}`} className="absolute top-[50%] right-[0%] flex items-center gap-2 rounded-full bg-pine py-2 pr-4 pl-2 text-[13px] font-semibold text-ivory shadow-lift">
                <span className="grid size-7 place-items-center rounded-full bg-clay text-[10px] font-bold">{petNo(h("Бублик")!.number).replace("№ ", "")}</span>
                {L("Бублик ждёт 190 дней")}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ——— СРОЧНО: виден сразу после первого экрана ——— */}
      {urgentFund && (
        <section className="container-x -mt-4 pb-4 sm:-mt-8">
          <UrgentFund f={urgentFund} shelter={urgentFund.shelter} />
        </section>
      )}

      {/* ——— С ЧЕГО НАЧАТЬ: шесть сценариев ——— */}
      <section className="container-x py-16 sm:py-20">
        <SectionHead eyebrow={L("Шесть входов в одну систему")} title={<>{L("С чем вы")} <span className="italic font-medium text-clay">{L("пришли?")}</span></>} text={L("Выберите, что ближе. Каждый путь заканчивается конкретным действием, а не прочитанной статьёй.")} />
        <div className="grid gap-px overflow-hidden rounded-4xl bg-ink/[0.08] ring-1 ring-ink/[0.08] sm:grid-cols-2 lg:grid-cols-3">
          {INTENTS.map((it, i) => (
            <Reveal key={it.n} delay={i * 0.05}>
              <Link href={it.href} className="group relative flex h-full min-h-[210px] flex-col bg-paper p-7 transition duration-500 hover:bg-pine">
                <div className="flex items-start justify-between">
                  <span className="font-display text-[22px] font-semibold text-ink-300 italic transition group-hover:text-brass-300">{it.n}</span>
                  <span className="grid size-12 place-items-center rounded-full bg-linen text-pine transition group-hover:bg-clay group-hover:text-ivory">
                    <it.icon className="size-5" strokeWidth={1.8} />
                  </span>
                </div>
                <h3 className="font-display mt-auto pt-8 text-[30px] leading-[1.05] font-semibold text-pine transition group-hover:text-ivory">{L(it.title)}</h3>
                <p className="mt-2 text-[14px] text-ink-500 transition group-hover:text-ivory/70">{L(it.text)}</p>
                <ArrowUpRight className="absolute right-7 bottom-7 size-5 text-clay opacity-0 transition group-hover:opacity-100" />
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ——— СРОЧНЫЕ НУЖДЫ ——— */}
      <section className="container-x py-12">
        <SectionHead eyebrow="Help Requests · проверено модератором" title={L("Нужно прямо сейчас")} text="Каждый запрос проверен: приют подтвердил потребность документом, модератор — что она реальна. Вы видите, сколько уже закрыто и кто везёт остальное." href="/help" cta="Все запросы" />
        <div className="grid gap-5 md:grid-cols-3">
          {requests.map((r) => <RequestCard key={r.id} r={r} shelter={r.shelter} />)}
        </div>
      </section>

      {/* ——— ПИТОМЦЫ ——— */}
      <section className="container-x py-16">
        <SectionHead eyebrow="Adoption · дольше всех ждут" title={<>Им нужен <span className="italic font-medium text-clay">дом</span></>} text="Сначала показываем тех, кто ждёт дольше всех. У каждого — паспорт: история, характер, здоровье и куратор, который знает его лучше всех." href="/pets" cta="Все питомцы" />
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {pets.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.06}>
              <PetCard pet={p} shelter={p.shelter} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ——— ГЛАВНАЯ ИДЕЯ: один путь от карточки до отчёта ——— */}
      <section className="container-x py-16">
        <div className="rounded-4xl bg-linen p-8 sm:p-12">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:items-center">
            <div>
              <p className="eyebrow text-clay-700">Главная идея Pet Care</p>
              <h2 className="font-display mt-3 text-[40px] leading-[0.98] font-semibold text-pine sm:text-[54px]">Помощь, у которой <span className="italic font-medium text-clay">виден конец</span></h2>
              <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-ink-700">Обычно всё обрывается на переводе «куда-то». Здесь у каждого действия есть номер, статус и отчёт: чек с фискальным признаком, фото и история о том, чем всё закончилось.</p>
              <Link href="/path" className="btn-dark mt-7">Пройти путь на примере Кекса <ArrowRight className="size-4" /></Link>
            </div>
            <ol className="grid gap-3 sm:grid-cols-2">
              {[
                ["Увидел", "Кекс слепнет, нужна операция", `/donate/${keks?.slug ?? ""}`],
                ["Проверил", `Паспорт проверки: ${keks?.shelter.name ?? "приют"}`, keks ? `/shelters/${keks.shelter.slug}/check` : "/shelters"],
                ["Помог", "Перевёл напрямую на счёт приюта", "/donate#donor"],
                ["Получил отчёт", keks ? `${keks.reports.length} чека сверены модератором, ${money(keks.reports.reduce((x, r) => x + r.amount, 0))}` : "Чеки и фото после сбора", "/track"],
                ["Узнал финал", "Кекс снова видит и живёт дома", story ? `/stories/${story.slug}` : "/stories"],
                ["Остался", "Выставки, подарки, волонтёрство рядом", "/volunteer#path"],
              ].map(([t, d, href], i) => (
                <li key={t}>
                  <Link href={href} className="flex h-full gap-4 rounded-3xl bg-paper p-5 transition hover:-translate-y-0.5 hover:shadow-soft">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pine text-[14px] font-bold text-ivory">{i + 1}</span>
                    <span><b className="block text-ink">{t}</b><span className="mt-0.5 block text-[13px] leading-snug text-ink-500">{d}</span></span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ——— НОВЫЕ РАЗДЕЛЫ: истории, выставки, подарки ——— */}
      <section className="container-x py-12">
        <SectionHead eyebrow="Тепло и жизнь вокруг приютов" title={<>Истории, выставки и <span className="italic font-medium text-clay">подарки</span></>} text="Не только сборы: живые истории тех, кто уже дома, выставки с рингом для приютских и одежда с игрушками от партнёров, которые приют сам попросил." />
        <div className="grid gap-5 lg:grid-cols-3">
          <Link href={story ? `/stories/${story.slug}` : "/stories"} className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
            {story && <StoryArt s={story} after className="aspect-[4/3] w-full" />}
            <div className="flex flex-1 flex-col p-7">
              <p className="eyebrow text-clay-700">Трогательные истории</p>
              <p className="font-display mt-2 text-[28px] leading-[1.05] font-semibold text-pine">{story?.title ?? "Истории тех, кто уже дома"}</p>
              {story?.lead && <p className="mt-2 line-clamp-2 text-[13.5px] text-ink-500">{story.lead}</p>}
              <span className="mt-auto inline-flex items-center gap-1 pt-5 text-[14px] font-bold text-pine">Все истории <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
            </div>
          </Link>
          <Link href={show ? `/shows/${show.slug}` : "/shows"} className="group flex flex-col rounded-4xl bg-pine p-7 text-ivory transition hover:bg-pine-800">
            <p className="eyebrow flex items-center gap-2 text-brass-300">Мероприятия · выставка <DemoBadge light /></p>
            <p className="font-display mt-3 text-[32px] leading-[1.02] font-semibold">{show?.title ?? "Выставки"}</p>
            <p className="mt-2 text-[14px] text-ivory/75">{show?.tagline}</p>
            {show?.shelterRing && <p className="mt-5 rounded-2xl bg-ivory/10 p-4 text-[13.5px] leading-relaxed text-ivory/85"><b className="text-ivory">{show.shelterRing.title}.</b> {show.shelterRing.pets.length} животных из приютов на подиуме — проголосуйте, о ком рассказать подробнее.</p>}
            <span className="mt-auto inline-flex items-center gap-1 pt-6 text-[14px] font-bold text-brass-300">Расписание и запись <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
          </Link>
          <Link href="/shop" className="card group flex flex-col p-7 transition hover:-translate-y-1 hover:shadow-lift">
            <p className="eyebrow text-clay-700">Одежда и игрушки партнёров</p>
            <p className="font-display mt-3 text-[32px] leading-[1.02] font-semibold text-pine">Подарите то, что приют попросил</p>
            <p className="mt-2 text-[14px] text-ink-500">Комбинезон по меркам конкретной собаки, игрушки для котят на передержке. Партнёр привозит сам, приют присылает фото.</p>
            <p className="mt-6 font-display text-[48px] leading-none font-semibold text-clay">{wishesOpen}</p>
            <p className="text-[12.5px] text-ink-500">подарков ждут дарителя</p>
            <span className="mt-auto inline-flex items-center gap-1 pt-5 text-[14px] font-bold text-pine">Выбрать подарок <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
          </Link>
        </div>
      </section>

      {/* ——— СБОРЫ ——— */}
      <section className="container-x py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <SectionHead className="!mb-6" eyebrow="Direct Donations" title={<>Прозрачно <span className="italic font-medium text-clay">до тенге</span></>} />
            <ul className="space-y-5">
              {[
                [Building2, "Деньги идут напрямую на счёт приюта", "Платформа не держит деньги у себя. Реквизиты сверены модератором с документами."],
                [Receipt, "Смета до начала сбора", "Вы видите, на что именно нужна сумма: счёт клиники, договор с поставщиком."],
                [BookCheck, "Отчёт с чеками после", "Модератор сверяет каждый чек. Приют без отчёта не может открыть новый сбор."],
              ].map(([I, t, d]) => {
                const Ico = I as typeof Receipt;
                return (
                  <li key={String(t)} className="flex gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brass-100 text-brass-700"><Ico className="size-5" /></span>
                    <div>
                      <p className="font-bold text-ink">{String(t)}</p>
                      <p className="mt-1 text-[14px] leading-relaxed text-ink-500">{String(d)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href="/donate" className="btn-dark mt-8">Все сборы и отчёты <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid content-start gap-5">
            {funds.map((f) => <FundCard key={f.id} f={f} shelter={f.shelter} pet={f.pet} />)}
          </div>
        </div>
      </section>

      {/* ——— ДОВЕРИЕ ——— */}
      <section className="container-x py-12">
        <div className="relative overflow-hidden rounded-5xl bg-linen p-8 sm:p-14">
          <div className="grid gap-10 lg:grid-cols-[auto_1fr] lg:items-center">
            <TrustSeal level={4} size={180} className="mx-auto" />
            <div>
              <p className="eyebrow text-brass-700">Shelter Registry · проверка</p>
              <h2 className="font-display mt-3 text-[40px] leading-[1.02] font-semibold text-pine sm:text-[54px]">Четыре уровня проверки, прежде чем вы поможете</h2>
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {TRUST_LEVELS.map((t, i) => (
                  <div key={t.key} className="rounded-3xl bg-paper/80 p-5 ring-1 ring-ink/5">
                    <p className="font-display text-[22px] font-semibold text-pine"><span className="mr-2 text-brass">{i + 1}</span>{t.title}</p>
                    <p className="mt-1 text-[13.5px] leading-relaxed text-ink-500">{t.text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-4 text-[13.5px] text-ink-500">
                <span className="flex items-center gap-1.5"><Lock className="size-4 text-pine" /> Контакты людей зашифрованы</span>
                <Link href="/trust" className="font-bold text-clay">Подробно о проверке →</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ——— ЗНАНИЯ ——— */}
      <section className="container-x py-16">
        <SectionHead eyebrow="Responsible Ownership · Expert Guides" title={L("Знать — тоже помогать")} text="Короткие материалы по рекомендациям WSAVA, International Cat Care и закону РК. Под каждым — источники и дата сверки." href="/care" cta="Все материалы" />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr_1fr]">
          <Link href="/ready" className="group relative flex min-h-[320px] flex-col overflow-hidden rounded-4xl bg-clay p-8 text-ivory">
            <Sparkles className="size-7 text-clay-200" />
            <p className="eyebrow mt-auto text-clay-100">Pet Owner Simulator</p>
            <h3 className="font-display mt-2 text-[40px] leading-[1] font-semibold">Готов ли я к питомцу?</h3>
            <p className="mt-3 max-w-sm text-[14.5px] text-ivory/80">Деньги, время и риски для вашего образа жизни. Честно и за 2 минуты.</p>
            <span className="mt-6 inline-flex items-center gap-2 text-[14px] font-bold">Пройти симулятор <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
            <svg className="absolute -top-10 -right-10 size-56 opacity-20" viewBox="0 0 100 100" aria-hidden><path d="M10 100 V 50 A 40 40 0 0 1 90 50 V 100" fill="none" stroke="#fbf8f3" strokeWidth="1.2" /><path d="M25 100 V 55 A 25 25 0 0 1 75 55 V 100" fill="none" stroke="#fbf8f3" strokeWidth="1.2" /></svg>
          </Link>
          {GUIDES.slice(1, 3).map((g) => (
            <Link key={g.slug} href={`/care/${g.slug}`} className="card group flex flex-col p-7 transition hover:-translate-y-1 hover:shadow-lift">
              <Chip tone={GUIDE_CATEGORIES[g.category].tone}>{GUIDE_CATEGORIES[g.category].label}</Chip>
              <h3 className="font-display mt-5 text-[28px] leading-[1.08] font-semibold text-pine">{g.title}</h3>
              <p className="mt-2 line-clamp-3 text-[14px] text-ink-500">{g.lead}</p>
              <p className="mt-auto pt-6 text-[12.5px] font-semibold text-ink-700">{g.expert.name} <span className="font-normal text-ink-400">· {g.expert.role}</span></p>
            </Link>
          ))}
        </div>
      </section>

      {/* ——— ВСЁ ВОКРУГ ПИТОМЦА ——— */}
      <section className="container-x py-12">
        <SectionHead eyebrow="Одна платформа для всего пути" title={<>Всё, что нужно <span className="italic font-medium text-clay">после «да»</span></>} text="Врач, корм, уход, выставки и встречи с животными вживую. Чтобы взятый из приюта питомец остался дома, а не вернулся обратно." />
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/vets" className="group flex min-h-[220px] flex-col rounded-4xl bg-pine p-7 text-ivory transition hover:bg-pine-800">
            <Stethoscope className="size-7 text-brass-300" strokeWidth={1.6} />
            <p className="font-display mt-auto text-[30px] leading-none font-semibold">{L("Ветклиники")}</p>
            <p className="mt-2 text-[13.5px] text-ivory/70">{openNow} из {clinics.length} открыты прямо сейчас · запись онлайн, честные цены</p>
          </Link>
          <Link href="/animals" className="card group flex min-h-[220px] flex-col p-7 transition hover:-translate-y-1 hover:shadow-lift">
            <PawPrint className="size-7 text-clay" strokeWidth={1.6} />
            <p className="font-display mt-auto text-[30px] leading-none font-semibold text-pine">{L("Все животные")}</p>
            <p className="mt-2 text-[13.5px] text-ink-500">Собаки, кошки, кролики, птицы, рептилии: корм, уход, разведение</p>
          </Link>
          <Link href={nextEvent ? `/events/${nextEvent.slug}` : "/events"} className="card group flex min-h-[220px] flex-col p-7 transition hover:-translate-y-1 hover:shadow-lift">
            <CalendarHeart className="size-7 text-clay" strokeWidth={1.6} />
            <p className="font-display mt-auto text-[30px] leading-none font-semibold text-pine">{L("События и встречи")}</p>
            <p className="mt-2 text-[13.5px] text-ink-500">{nextEvent ? `Ближайшее: ${nextEvent.title}` : "Дни знакомств, субботники, лекции"}</p>
          </Link>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1.6fr_1fr]">
          <Link href="/street" className="group grid gap-6 rounded-4xl bg-clay p-7 text-white shadow-clay transition hover:bg-clay-600 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="eyebrow text-clay-100">{L("Новое · гуманная альтернатива отлову")}</p>
              <p className="font-display mt-3 text-[34px] leading-none font-semibold">{L("Бездомные рядом")}</p>
              <p className="mt-2 max-w-md text-[14px] text-white/80">{L("Отметьте собаку или кошку на карте. Волонтёры и клиники стерилизуют, привьют и вернут её. Цель ВОЗ: 70% привитых.")}</p>
            </div>
            <div className="text-right"><p className="font-display text-[56px] leading-none font-semibold">{streetKnown ? Math.round((streetSafe / streetKnown) * 100) : 0}%</p><p className="text-[12px] text-white/75">{L("уже привиты")}</p></div>
          </Link>
          <Link href="/lost" className="card group flex flex-col p-7 transition hover:-translate-y-1 hover:shadow-lift">
            <p className="eyebrow text-clay">{L("Потерялся · Нашёл")}</p>
            <p className="font-display mt-3 text-[30px] leading-none font-semibold text-pine">{L("Помочь вернуться домой")}</p>
            <p className="mt-auto pt-4 text-[13.5px] text-ink-500">{lostActive} активных объявлений · подбор совпадений по приметам и месту</p>
          </Link>
        </div>
      </section>

      {/* ——— КАМПАНИЯ + ОФЛАЙН ——— */}
      <section className="container-x grid gap-5 py-8 lg:grid-cols-[1.4fr_1fr]">
        <Link href="/community" className="grain group relative overflow-hidden rounded-4xl bg-pine-800 p-8 text-ivory sm:p-10">
          <p className="eyebrow text-brass-300">Social Campaign · {campaign.period}</p>
          <h3 className="font-display mt-4 max-w-md text-[44px] leading-[0.98] font-semibold">{campaign.title}</h3>
          <p className="mt-4 max-w-md text-[15px] text-ivory/70">{campaign.tagline}</p>
          <div className="mt-8 max-w-sm">
            <div className="mb-2 flex justify-between text-[13px]"><b>{campaign.metric.value} из {campaign.metric.goal}</b><span className="text-ivory/60">{campaign.metric.unit}</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-ivory/10"><div className="h-full rounded-full bg-brass-300" style={{ width: `${pct(campaign.metric.value, campaign.metric.goal)}%` }} /></div>
          </div>
          <p className="mt-6 text-[13px] font-semibold text-brass-300">{campaign.hashtag}</p>
        </Link>
        <div className="card flex flex-col p-8">
          <span className="grid size-12 place-items-center rounded-2xl bg-ink text-ivory"><QrCode className="size-6" /></span>
          <p className="eyebrow mt-6 text-clay">Offline Touchpoint</p>
          <h3 className="font-display mt-2 text-[32px] leading-[1.02] font-semibold text-pine">QR-паспорт на каждом вольере</h3>
          <p className="mt-3 text-[14.5px] text-ink-500">Пришли в приют — наведите камеру на табличку. История, характер и кнопка «Хочу познакомиться» откроются в телефоне.</p>
          <Link href={pets[0] ? `/print/pet/${pets[0].slug}` : "/pets"} className="mt-auto inline-flex items-center gap-1 pt-6 text-[14px] font-bold text-clay">Посмотреть паспорт для печати <ArrowUpRight className="size-4" /></Link>
        </div>
      </section>

      <section className="container-x py-10">
        <p className="text-center text-[13px] text-ink-400">Закрыто запросов помощи: <b className="text-pine">{num(doneCount)}</b> · Все суммы и статусы обновляются сразу после действий приютов и модераторов</p>
      </section>
    </>
  );
}

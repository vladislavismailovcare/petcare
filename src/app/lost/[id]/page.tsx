import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, CircleCheck, MapPin, ShieldAlert } from "lucide-react";
import { db } from "@/lib/db";
import { StreetMap } from "@/components/StreetMap";
import { RespondForm } from "@/components/StreetForms";
import { LostArt, LostCard } from "@/components/LostCard";
import { resolveLost } from "@/app/actions";
import { CITIES } from "@/lib/catalog";
import { COLORS, LOST_KIND, LOST_SPECIES, matchScore } from "@/lib/street";
import { date, since } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const x = await db.lostPost.findUnique({ where: { id: (await params).id } });
  if (!x) return { title: "Объявление" };
  return { title: `${LOST_KIND[x.kind].verb}: ${x.petName ?? LOST_SPECIES[x.species]}`, description: x.features };
}

export default async function LostPost({ params }: { params: Promise<{ id: string }> }) {
  const x = await db.lostPost.findUnique({ where: { id: (await params).id } });
  if (!x || x.status === "hidden") notFound();
  const others = await db.lostPost.findMany({ where: { status: "active", city: x.city, kind: x.kind === "lost" ? "found" : "lost" } });
  const matches = others.map((o) => ({ o, s: matchScore(x, o) })).filter((m) => m.s >= 45).sort((a, b) => b.s - a.s).slice(0, 4);
  const k = LOST_KIND[x.kind];
  return (
    <div className="container-x pt-8">
      <Link href={`/lost?city=${x.city}`} className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-500 hover:text-pine"><ArrowLeft className="size-4" /> Все объявления</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0">
          <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
            <LostArt post={x} className="h-56 w-full sm:w-44" />
            <div>
              <span className={x.status === "resolved" ? "chip bg-sage-100 text-pine" : k.tone === "clay" ? "chip bg-clay text-white" : "chip bg-pine text-ivory"}>{x.status === "resolved" ? "Нашёлся, объявление закрыто" : k.label}</span>
              <h1 className="font-display mt-3 text-[48px] leading-none font-semibold text-pine sm:text-[60px]">{x.petName ?? LOST_SPECIES[x.species]}</h1>
              <p className="mt-3 text-[15px] text-ink-500">{LOST_SPECIES[x.species]} · {COLORS[x.color]?.label ?? x.color}{x.collar ? " · есть ошейник" : ""}{x.chip ? " · чипирован" : ""}</p>
              <ul className="mt-5 grid gap-2 text-[14px] text-ink-700">
                <li className="flex gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0 text-clay" /> {k.verb} {date(x.date)} · {since(x.date)}</li>
                <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-clay" /> {CITIES[x.city]}{x.district ? `, ${x.district} район` : ""} · {x.landmark}</li>
              </ul>
            </div>
          </div>
          <div className="mt-8 rounded-3xl bg-paper p-6 ring-1 ring-ink/5">
            <p className="eyebrow text-clay">Приметы</p>
            <p className="mt-2 text-[16px] leading-relaxed text-ink-700">{x.features}</p>
          </div>
          <div className="card mt-6 overflow-hidden p-2"><StreetMap city={x.city} label="Место на схеме" dots={[{ id: x.id, x: x.x, y: x.y, color: x.kind === "lost" ? "#c2603a" : "#1f3d33", ring: true, size: 2 }, ...matches.map(({ o }) => ({ id: o.id, x: o.x, y: o.y, color: "#b08a4a", size: 1.4, href: `/lost/${o.id}`, title: `Похожее: ${o.landmark}` }))]} /></div>

          <section className="mt-10">
            <h2 className="font-display text-[34px] font-semibold text-pine">Возможные совпадения</h2>
            <p className="mt-1 text-[14px] text-ink-500">{x.kind === "lost" ? "Животные, которых нашли рядом" : "Хозяева, которые ищут похожего питомца"}. Подбор учитывает вид, окрас, район, расстояние, даты и приметы.</p>
            <div className="mt-4 grid gap-3">
              {matches.map(({ o, s }) => (
                <div key={o.id} className="relative">
                  <LostCard post={o} />
                  <span className="absolute top-4 right-4 rounded-full bg-brass-100 px-2.5 py-1 text-[12px] font-bold text-brass-700">{s}% совпадение</span>
                </div>
              ))}
              {!matches.length && <p className="card p-5 text-[14px] text-ink-500">Пока совпадений нет. Мы сравниваем каждое новое объявление с этим, загляните позже.</p>}
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          {x.status === "active" ? (
            <div className="card p-6">
              <p className="font-display text-[26px] font-semibold text-pine">{x.kind === "lost" ? "Видели этого питомца?" : "Это ваш питомец?"}</p>
              <p className="mt-1 mb-5 text-[13.5px] text-ink-500">{x.name.split(" ")[0]} получит ваше сообщение и телефон.</p>
              <RespondForm postId={x.id} kind={x.kind} />
            </div>
          ) : (
            <div className="rounded-4xl bg-pine p-6 text-ivory"><CircleCheck className="size-8 text-brass-300" /><p className="font-display mt-3 text-[26px] font-semibold">Питомец дома</p><p className="mt-1 text-[14px] text-ivory/70">Спасибо всем, кто откликнулся.</p></div>
          )}
          <div className="rounded-3xl bg-clay-50 p-5 text-[13px] leading-relaxed text-clay-700 ring-1 ring-clay-200">
            <p className="flex items-center gap-2 font-bold"><ShieldAlert className="size-4" /> Осторожно с мошенниками</p>
            <p className="mt-2">Не переводите деньги до встречи. Попросите назвать примету, которой нет в объявлении. Встречайтесь в людном месте.</p>
          </div>
          {x.status === "active" && (
            <form action={resolveLost} className="card grid gap-3 p-5">
              <p className="text-[13.5px] font-bold text-ink">Это ваше объявление?</p>
              <p className="text-[12.5px] text-ink-500">Ответы людей с телефонами видны по номеру на странице «Статус». Питомец нашёлся? Закройте объявление.</p>
              <input name="code" className="field" placeholder="LF-XXXX-XX" required pattern="[Ll][Ff]-.{4,12}" />
              <button className="btn-ghost w-full" type="submit">Питомец нашёлся, закрыть</button>
              <Link href="/track" className="text-center text-[12.5px] font-bold text-clay">Посмотреть ответы по номеру</Link>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}

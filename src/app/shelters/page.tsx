import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ShelterCard } from "@/components/cards";
import { FilterGroup, PageHero, Toggle, type Params } from "@/components/FilterBar";
import { CityMap, CountryMap } from "@/components/Maps";
import { CITIES, SHELTER_KIND, trustLevel } from "@/lib/catalog";
import { Empty } from "@/components/ui";

export const metadata: Metadata = { title: "Реестр приютов" };
export const dynamic = "force-dynamic";

export default async function SheltersPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const where: Prisma.ShelterWhereInput = { status: "published" };
  if (p.city) where.city = p.city;
  if (p.kind) where.kind = p.kind;
  const all = await db.shelter.findMany({ where, include: { _count: { select: { pets: { where: { status: "available" } }, requests: { where: { status: { in: ["open", "progress"] } } } } } }, orderBy: { animalsNow: "desc" } });
  const shelters = p.verified === "1" ? all.filter((s) => trustLevel(s) >= 3) : p.needs === "1" ? all.filter((s) => s._count.requests > 0) : all;
  const byCity = await db.shelter.groupBy({ by: ["city"], where: { status: "published" }, _count: true });
  const counts = Object.fromEntries(byCity.map((c) => [c.city, c._count]));

  return (
    <>
      <PageHero
        eyebrow="Shelter Registry · единый каталог"
        title={<>Приюты, которым <span className="italic font-medium text-clay">можно доверять</span></>}
        text="Все организации в одном месте: чем занимаются, где находятся, как их посетить и что им нужно сейчас. Каждый профиль проверен модератором, уровень проверки виден сразу."
        aside={
          <div className="card overflow-hidden p-4">
            {p.city ? (
              <CityMap city={p.city} points={shelters.map((s) => ({ slug: s.slug, name: s.name, x: s.mapX, y: s.mapY }))} />
            ) : (
              <CountryMap counts={counts} />
            )}
            <p className="px-2 pt-3 text-[12px] text-ink-400">{p.city ? `${CITIES[p.city]}: нажмите на метку, чтобы открыть приют` : "Нажмите на город, чтобы увидеть приюты на схеме"}</p>
          </div>
        }
      />
      <section className="container-x">
        <div className="card mb-10 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="Город" name="city" options={Object.entries(CITIES)} params={p} base="/shelters" />
          <FilterGroup label="Тип" name="kind" options={Object.entries(SHELTER_KIND)} params={p} base="/shelters" />
          <div className="flex flex-wrap items-center gap-1.5 border-t border-ink/5 pt-4">
            <Toggle label="Проверка 3 из 4 и выше" name="verified" params={p} base="/shelters" />
            <Toggle label="Есть открытые запросы" name="needs" params={p} base="/shelters" />
          </div>
        </div>
        {shelters.length === 0 ? (
          <Empty title="Пока нет приютов по фильтру" text="Знаете приют в этом городе? Расскажите ему о Pet Care.">
            <Link href="/for-shelters" className="btn-dark">Для приютов</Link>
          </Empty>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {shelters.map((s) => <ShelterCard key={s.id} s={s} pets={s._count.pets} />)}
          </div>
        )}
      </section>
    </>
  );
}

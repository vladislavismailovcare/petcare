import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { PetCard } from "@/components/cards";
import { FilterGroup, PageHero, Toggle, hrefWith, type Params } from "@/components/FilterBar";
import { Empty } from "@/components/ui";
import { CITIES } from "@/lib/catalog";
import { plural } from "@/lib/format";

export const metadata: Metadata = { title: "Взять питомца" };
export const dynamic = "force-dynamic";

const AGE: Record<string, Prisma.IntFilter> = {
  baby: { lt: 12 },
  young: { gte: 12, lt: 36 },
  adult: { gte: 36, lt: 84 },
  senior: { gte: 84 },
};

export default async function PetsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const p = await searchParams;
  const where: Prisma.PetWhereInput = {
    shelter: { status: "published", ...(p.city ? { city: p.city } : {}) },
    status: p.all === "1" ? undefined : { in: ["available", "reserved"] },
  };
  if (p.species) where.species = p.species;
  if (p.size) where.size = p.size;
  if (p.age && AGE[p.age]) where.ageMonths = AGE[p.age];
  if (p.first === "1") where.firstTimeOk = true;
  if (p.kids === "1") where.goodKids = true;
  if (p.cats === "1") where.goodCats = true;
  if (p.energy) where.energy = Number(p.energy);
  if (p.special === "1") where.specialNeeds = { not: null };

  const orderBy: Prisma.PetOrderByWithRelationInput =
    p.sort === "new" ? { arrivedAt: "desc" } : p.sort === "young" ? { ageMonths: "asc" } : { arrivedAt: "asc" };

  const pets = await db.pet.findMany({ where, orderBy: [{ status: "asc" }, orderBy], include: { shelter: true } });
  const base = "/pets";

  return (
    <>
      <PageHero
        eyebrow="Adoption · ответственное усыновление"
        title={<>Найдите того, кто <span className="italic font-medium text-clay">ждёт именно вас</span></>}
        text="Каждый питомец привит, чипирован и стерилизован. Куратор приюта знает его характер и честно расскажет, кому он подойдёт."
        aside={
          <Link href="/ready" className="group flex items-center gap-4 rounded-4xl bg-clay p-6 text-ivory shadow-clay">
            <Sparkles className="size-8 shrink-0 text-clay-200" />
            <span>
              <span className="block text-[17px] font-bold">Не знаете, кого выбрать?</span>
              <span className="block text-[13.5px] text-ivory/80">Симулятор подберёт по образу жизни за 2 минуты →</span>
            </span>
          </Link>
        }
      />

      <section className="container-x">
        <div className="card mb-10 grid gap-4 p-5 sm:p-6">
          <FilterGroup label="Кто" name="species" options={[["dog", "Собаки"], ["cat", "Кошки"]]} params={p} base={base} />
          <FilterGroup label="Возраст" name="age" options={[["baby", "До года"], ["young", "1–3 года"], ["adult", "3–7 лет"], ["senior", "Старше 7"]]} params={p} base={base} />
          <FilterGroup label="Размер" name="size" options={[["s", "Маленький"], ["m", "Средний"], ["l", "Крупный"]]} params={p} base={base} />
          <FilterGroup label="Город" name="city" options={Object.entries(CITIES)} params={p} base={base} />
          <FilterGroup label="Темперамент" name="energy" options={[["1", "Спокойный"], ["2", "Умеренный"], ["3", "Активный"]]} params={p} base={base} />
          <div className="flex flex-wrap items-center gap-1.5 border-t border-ink/5 pt-4">
            <span className="mr-1 text-[12px] font-bold tracking-wider text-ink-400 uppercase">Важно</span>
            <Toggle label="Первый питомец" name="first" params={p} base={base} />
            <Toggle label="Ладит с детьми" name="kids" params={p} base={base} />
            <Toggle label="Ладит с кошками" name="cats" params={p} base={base} />
            <Toggle label="Особый уход" name="special" params={p} base={base} />
            <Toggle label="Показать уже пристроенных" name="all" params={p} base={base} />
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-ink-500">
            <b className="text-ink">{pets.length}</b> {plural(pets.length, "питомец", "питомца", "питомцев")}
          </p>
          <div className="flex gap-1.5 text-[13px]">
            {[["", "Дольше ждут"], ["new", "Недавно в приюте"], ["young", "Младше"]].map(([v, l]) => (
              <Link key={v} href={hrefWith(base, p, { sort: v || undefined })} className={(p.sort ?? "") === v ? "chip bg-ink text-ivory" : "chip text-ink-500 hover:text-ink"}>
                {l}
              </Link>
            ))}
          </div>
        </div>

        {pets.length === 0 ? (
          <Empty title="Никого не нашли" text="Попробуйте убрать часть фильтров. Новые животные появляются каждую неделю.">
            <Link href="/pets" className="btn-dark">Сбросить фильтры</Link>
          </Empty>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
            {pets.map((pet) => <PetCard key={pet.id} pet={pet} shelter={pet.shelter} />)}
          </div>
        )}
      </section>
    </>
  );
}

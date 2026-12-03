import { db } from "@/lib/db";
import { parseList } from "@/lib/format";

const DATA = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const notFound = () => new Response("Not found", { status: 404 });

/** Отдаёт фото из базы картинкой. Показываем только то, что и так публично на сайте. */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const i = Math.max(0, Math.min(4, Number(new URL(req.url).searchParams.get("i")) || 0));
  let src: string | null | undefined;
  if (kind === "pet") {
    const n = Number(id);
    if (!Number.isInteger(n)) return notFound();
    const pet = await db.pet.findUnique({ where: { number: n }, select: { photoUrl: true, gallery: true, shelter: { select: { status: true } } } });
    if (!pet || pet.shelter.status === "hidden") return notFound();
    src = [pet.photoUrl, ...parseList(pet.gallery ?? "[]")][i];
  } else if (kind === "fund") {
    const f = await db.fundraiser.findUnique({ where: { slug: id }, select: { photo: true, status: true } });
    if (!f || ["moderation", "rejected"].includes(f.status)) return notFound();
    src = f.photo;
  } else if (kind === "street") {
    // фото с улицы публично только после проверки модератором
    const r = await db.streetReport.findUnique({ where: { id }, select: { photo: true, status: true } });
    if (!r || ["new", "rejected"].includes(r.status)) return notFound();
    src = r.photo;
  }
  const m = src?.match(DATA);
  if (!m) return notFound();
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}

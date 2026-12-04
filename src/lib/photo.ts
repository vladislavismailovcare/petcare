/**
 * Фото хранятся в базе как data:image/...;base64. Вставлять их прямо в HTML нельзя: страница со списком
 * питомцев весила бы десятки мегабайт (каждое фото попадает в страницу дважды — в HTML и в данные React).
 * Поэтому на страницах фото отдаются отдельной ссылкой /photo/<вид>/<id>, а браузер кеширует их.
 */
export type PhotoKind = "pet" | "fund" | "street" | "story" | "wish" | "report";

/** Короткая «версия» фото для адреса: при замене фото адрес меняется и кеш не мешает. */
function version(data: string) {
  let h = 2166136261;
  for (let i = 0; i < data.length; i += 97) h = Math.imul(h ^ data.charCodeAt(i), 16777619);
  return `${data.length.toString(36)}${(h >>> 0).toString(36)}`;
}

export function photoSrc(kind: PhotoKind, id: string | number, data: string, i = 0) {
  if (!data.startsWith("data:")) return data;
  return `/photo/${kind}/${encodeURIComponent(String(id))}?i=${i}&v=${version(data)}`;
}

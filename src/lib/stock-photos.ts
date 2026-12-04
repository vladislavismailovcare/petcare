/**
 * Фото-примеры с Unsplash (бесплатная лицензия Unsplash) для демо-карточек. Лежат в public/photos.
 * Это не фото животных из приютов: на странице рядом с ними всегда подпись «Пример · фото: автор / Unsplash».
 * Настоящие фото приют загружает в кабинете, и они заменяют пример.
 */
export const STOCK_AUTHORS: Record<string, string> = {
  "acidfern": "acidfern",
  "alexander-andrews": "Alexander Andrews",
  "anatoly-maltsev": "Anatoly Maltsev",
  "andreia-oliveira": "Andreia Oliveira",
  "anton-darius": "Anton Darius",
  "celine-druguet": "Céline Druguet",
  "christian-lendl": "Christian Lendl",
  "jane-thomson": "Jane Thomson",
  "jonathan-ikemura": "Jonathan Ikemura",
  "kari-shea": "Kari Shea",
  "marco-biondi": "Marco Biondi",
  "priyansh-patidar": "Priyansh Patidar",
  "ranjit-mirdha": "Ranjit Mirdha",
  "richard-callupe": "Richard Callupe",
  "sai-kamal": "Sai Kamal",
  "sajad-nori": "Sajad Nori",
  "shashwat-narkhede": "Shashwat Narkhede",
  "stefan-szankowski": "Stefan Szankowski",
  "tuqa-nabi": "Tuqa Nabi",
  "unsplash": "автор не указан",
  "vadim-kaipov": "Vadim Kaipov",
  "zane-lee": "Zane Lee",
  "siddharth-singh": "Siddharth Singh",
  "yan-rosentsveyg": "Yan Rosentsveyg",
  "barnabas-davoti": "Barnabas Davoti",
  "rui-wang": "Rui Wang",
  "grace-anne-bobadilla": "Grace Anne Bobadilla",
};

/** Автор фото-примера по адресу /photos/<автор>-N.jpg, иначе null (значит фото настоящее). */
export function stockCredit(src?: string | null): string | null {
  const m = src?.match(/^\/photos\/([a-z-]+?)(?:-\d+)?\.jpg$/);
  return m ? STOCK_AUTHORS[m[1]] ?? null : null;
}

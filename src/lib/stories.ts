/** Подписи для «Трогательных историй» */
export const STORY_KIND: Record<string, { label: string; tone: string; text: string }> = {
  home: { label: "Нашёл дом", tone: "clay", text: "От вольера до дивана" },
  rescue: { label: "Спасение", tone: "brass", text: "Нашли, забрали, вылечили" },
  recovery: { label: "Выздоровление", tone: "pine", text: "Сбор, операция и первые шаги" },
  reunion: { label: "Вернулся домой", tone: "sage", text: "Потерялся и нашёлся" },
  volunteer: { label: "Волонтёры", tone: "ink", text: "Люди, которые приходят каждую субботу" },
  letter: { label: "Письмо из дома", tone: "clay", text: "Как дела через полгода" },
};

export const AUTHOR_ROLE: Record<string, string> = {
  adopter: "взял(а) из приюта",
  shelter: "куратор приюта",
  volunteer: "волонтёр",
  donor: "помогал(а) сбору",
  finder: "нашёл(ла) на улице",
};

export type StoryStep = { when: string; text: string };

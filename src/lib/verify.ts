/**
 * Где каждый может сам проверить организацию и чек — без входа и без нас.
 * Источники: kgd.gov.kz, stat.gov.kz, consumer.oofd.kz, egov.kz, Kaspi Гид (декабрь 2026).
 */
export const BIN_CHECK = [
  { label: "Бюро национальной статистики", href: "https://stat.gov.kz/ru/cabinet/juridical/by/bin/", note: "название, руководитель, дата регистрации" },
  { label: "КГД: поиск налогоплательщика", href: "https://kgd.gov.kz/ru/services/taxpayer_search", note: "статус налогоплательщика, неблагонадёжность" },
];

export const OFD_CHECK = [
  { label: "Оператор фискальных данных", href: "https://consumer.oofd.kz", note: "данные с низа чека: ФП, сумма, дата" },
  { label: "КГД: проверка чека", href: "https://kgd.gov.kz/ru/services/kkm_check", note: "проверка кассового чека без входа" },
  { label: "Kaspi: проверка чека", href: "https://guide.kaspi.kz/client/ru/fiscal_receipt_check", note: "сумма, дата, время, РНМ и ФП или QR-код" },
];

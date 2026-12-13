// Removes contact details and addresses before text is sent to the AI provider.
// JS `\b` and `\w` only understand Latin letters, so Cyrillic needs explicit \p{L} boundaries.

const START = String.raw`(?<![\p{L}\d])`;
const END = String.raw`(?![\p{L}\d])`;
// Dash, dot, comma or spaces between parts of an address.
const GAP = String.raw`[\s,.№-]+`;

// A number that is a quantity or a time ("10 минут", "3 мужчины") is not a house number.
const UNITS = String.raw`человек|мужчин|женщин|парн|девуш|подрост|минут|мин|час|раз|лет|год|дн|утра|вечера|ноч|метр|адам|ер|әйел|сағат|рет|жас|күн|people|men|women|minutes?|hours?|times|years?|days?|meters?|am|pm`;
const NUM = String.raw`\d{1,4}(?:[/-]\d{1,4})?[\p{L}]?${END}(?!:\d)(?!\s*(?:${UNITS}))`;

// Names may be typed in lower case, so a lower-case name counts only with a number after it.
// Common words that follow "на улице ..." are not names.
const NOT_NAME = String.raw`(?!(?:около|примерно|было|были|после|перед|почти|где|когда|там|стоят|идут|ещё|еще|меня|за|на|в|и|с|was|were|with|about|around|at)${END}|\p{L}+(?:л|ла|ло|ли)\s)`;
const PROPER = String.raw`\p{Lu}\p{L}*(?:-\p{L}+)*(?:\s+\p{Lu}\p{L}*(?:-\p{L}+)*){0,2}`;
const LOWER = String.raw`${NOT_NAME}[\p{L}-]{2,}(?:\s+${NOT_NAME}[\p{L}-]{2,})?`;

const HOUSE_WORD = String.raw`(?:[Дд]ом(?:е|у|ом)?|[Дд]|[Кк]вартир[аеуы]|[Кк]в|[Пп]одъезд[еу]?|[Кк]орпус|[Үү]й|[Пп]әтер|[Hh]ouse|[Aa]partment|[Aa]pt|[Ff]lat)`;
const HOUSE = String.raw`${HOUSE_WORD}${GAP}${NUM}`;
const TAIL = String.raw`(?:${GAP}(?:${HOUSE}|${NUM}(?:\s*-?\s*(?:үй|пәтер)${END})?))*`;

const STREET_RU = String.raw`(?:[Уу]лиц(?:а|е|у|ы|ей)|[Уу]л|[Пп]роспект(?:а|е|у|ом)?|[Пп]р-т|[Пп]р|[Пп]ереул(?:ок|ке|ку|ка)|[Пп]ер|[Бб]ульвар(?:а|е|у)?|[Мм]икрорайон(?:а|е|у)?|[Мм]кр|[Мм]кр-н)`;
const STREET_KK = String.raw`(?:көшес\p{L}*|даңғыл\p{L}*|бульвар\p{L}*|шағын\s?аудан\p{L}*|ықшам\s?аудан\p{L}*)`;
const STREET_EN = String.raw`(?:[Ss]treet|[Ss]t|[Aa]venue|[Aa]ve|[Rr]oad|[Mm]icrodistrict)`;

const ADDRESS = [
  // улица Абая 10, кв. 5 / ул. абая 10 / street Abay 10
  String.raw`${START}(?:${STREET_RU}|${STREET_EN})${END}\.?\s*(?:${PROPER}${TAIL}|${LOWER}${GAP}${NUM}${TAIL})`,
  // Абай көшесі 10, 5 пәтер
  String.raw`${START}(?:${PROPER}|(?:\p{Lu}\p{L}*\s+)?[\p{L}-]{2,})\s+${STREET_KK}${TAIL}`,
  // 10 Abay Street
  String.raw`${START}(?:${NUM}\s+)?${PROPER}\s+${STREET_EN}${END}${TAIL}`,
  // на Абая 10
  String.raw`(?<=${START}(?:[Нн]а|[Пп]о|[Вв]озле|[Оо]коло)\s)${PROPER}${GAP}${NUM}${TAIL}`,
  // дом 10, кв. 5 / үй 10
  String.raw`${START}${HOUSE}${TAIL}`,
  // 10-үй, 5 пәтер
  String.raw`${START}\d{1,4}\p{L}?\s*-?\s*(?:үй|пәтер)(?:де|ге|ден|дің|і)?${END}`,
].map((source) => new RegExp(source, "gu"));

export function redact(text: string) {
  let result = text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email removed]")
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, "[number removed]");
  for (const pattern of ADDRESS) result = result.replace(pattern, "[address removed]");
  return result;
}

// Run: node --test supabase/functions/_shared/redact.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { redact } from "./redact.ts";

const A = "[address removed]";

const hidden: Array<[string, string]> = [
  ["я живу на улице Абая 10, рядом парк", `я живу на ${A}, рядом парк`],
  ["улица Абая 10", A],
  ["ул. Абая, д. 10, кв. 5", A],
  ["ул.Абая 10", A],
  ["ул абая 10", A],
  ["улица толе би 59", A],
  ["проспект Достык 5/1 вечером", `${A} вечером`],
  ["на проспекте Аль-Фараби шёл за мной", `на ${A} шёл за мной`],
  ["он ждал на Абая 10", `он ждал на ${A}`],
  ["мкр Самал-2, дом 10", A],
  ["микрорайон Аксай 4 дом 12а", A],
  ["мой дом 10, квартира 45", `мой ${A}`],
  ["Абай көшесі 10", A],
  ["абай көшесінде тұрамын", `${A} тұрамын`],
  ["Достық даңғылы, 5-үй", A],
  ["Төле би көшесі 59, 12 пәтер", A],
  ["мен 10 үйде тұрамын", `мен ${A} тұрамын`],
  ["I live at street Abay 10", `I live at ${A}`],
  ["near 10 Abay Street at night", `near ${A} at night`],
  ["пишите a@b.kz или +7 701 123 45 67", "пишите [email removed] или [number removed]"],
];

const kept = [
  "на улице было темно",
  "на улице стояли 3 мужчины",
  "на улице около 10 человек",
  "на улице в 10 вечера",
  "мне страшно идти домой",
  "я была дома 10 минут",
  "в доме 10 человек",
  "за мной шёл мужчина до подъезда",
  "көшеде қараңғы болды",
  "көшеде 3 адам тұрды",
  "үйге барудан қорқамын",
  "the street was dark",
  "he was in the house with 3 men",
  "звоните 112 или 102",
];

for (const [input, expected] of hidden) test(`hides: ${input}`, () => assert.equal(redact(input), expected));
for (const input of kept) test(`keeps: ${input}`, () => assert.equal(redact(input), input));

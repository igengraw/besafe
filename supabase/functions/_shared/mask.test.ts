// Run: node --test "supabase/functions/_shared/*.test.ts"
import test from "node:test";
import assert from "node:assert/strict";
import { MASK, maskFragments, maskKnown } from "./mask.ts";

const eq = (name: string, actual: string, expected: string) =>
  test(name, () => assert.equal(actual, expected));

eq("patterns become masks", maskKnown("он живёт на ул. Абая 10, тел +7 701 123 45 67"), `он живёт на ${MASK}, тел ${MASK}`);
eq("masks every occurrence", maskFragments("Арман ждал. Это был Арман.", ["Арман"]), `${MASK} ждал. Это был ${MASK}.`);
eq("ignores case", maskFragments("арман из 11Б", ["Арман"]), `${MASK} из 11Б`);
eq("whole words only", maskFragments("Ян пришёл в январе", ["Ян"]), `${MASK} пришёл в январе`);
eq("longest first", maskFragments("Айгуль Сериковна кричала", ["Айгуль", "Айгуль Сериковна"]), `${MASK} кричала`);
eq("regex characters are literal", maskFragments("ник @a.b+c (он)", ["@a.b+c"]), `ник ${MASK} (он)`);
eq("invented fragments change nothing", maskFragments("за мной шёл мужчина", ["Иван", "", ".", 5, null]), "за мной шёл мужчина");
eq("a bad answer changes nothing", maskFragments("текст", { a: 1 }), "текст");

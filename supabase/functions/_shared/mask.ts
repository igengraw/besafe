import { redact } from "./redact.ts";

// What a moderator sees in place of personal data. Language-neutral on purpose.
export const MASK = "█████";

// Step 1, before the AI: contacts and addresses found by patterns.
export function maskKnown(text: string) {
  return redact(text).replace(/\[(?:email|number|address) removed\]/g, MASK);
}

// Step 2, after the AI. The model only points at fragments and never rewrites the
// text, so it cannot change the person's words. Fragments that are not in the
// text are ignored.
export function maskFragments(text: string, fragments: unknown) {
  if (!Array.isArray(fragments)) return text;
  const unique = [...new Set(
    fragments.filter((f): f is string => typeof f === "string").map((f) => f.trim()),
  )]
    .filter((f) => f.length >= 2 && /[\p{L}\d]/u.test(f))
    .sort((a, b) => b.length - a.length);

  let result = text;
  for (const fragment of unique) {
    const escaped = fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Whole words only: masking "Ян" must not damage "Январь".
    result = result.replace(new RegExp(`(?<![\\p{L}\\d])${escaped}(?![\\p{L}\\d])`, "giu"), MASK);
  }
  return result;
}

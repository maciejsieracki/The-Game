// R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224 (K2): patterns for code names in the values of locales/pl and locales/en.
// The player must not see a function, field, file or constant name from the code. Fluent variables `{ $x }` are not text and are skipped.
// Patterns: camelCase, snake_case, UPPER_SNAKE, file names, backticks, function calls (4+ letters followed by "("),
// and layer/protocol names visible in the text ("Rust", "serde", "DTO", "CreateSession", "NOT_IMPLEMENTED").
export const PATTERNS = {
  camel: /[a-z][A-Z]/,
  snake: /[a-z]_[a-z]/,
  upperSnake: /[A-Z]+_[A-Z_]+/,
  file: /\.(ts|mjs|js|json|ftl|rs|html|css)\b/,
  backtick: /`/,
  call: /\b[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{4,}\(/,
  // Internal names seen by the player (D5 round 3): Tauri, MOCK, null/undefined, hook (also inflected: hooka).
  // R6 (poz. 44): etykieta z kodu „Równowaga W” (funkcja rownowaga(W) bez nawiasów) jest nazwą z kodu, jak „Równowaga(W)”.
  word: /\b(Rust|serde|DTO|CreateSession|NOT_IMPLEMENTED|Tauri|MOCK|null|undefined|hook\w*|Równowaga W)\b/,
  // Code-style assignment instead of a sentence: "+=", "−=", "×=" (also the minus sign U+2212 and × U+00D7).
  assign: /[+\-−×*]=/,
};

/** Text without Fluent variables (replaced by a neutral character so they cannot form a fake name). */
export const stripVars = (text) => text.replace(/\{\s*\$\w+\s*\}/g, '0').replace(/\$\w+/g, '');

/** Names of the patterns that match the text (an empty list = text without code names). */
export function codeNamesIn(text) {
  const plain = stripVars(text);
  return Object.entries(PATTERNS).filter(([, re]) => re.test(plain)).map(([name]) => name);
}

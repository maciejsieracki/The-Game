// R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224 (K2): wzorce nazw z kodu w wartościach locales/pl i locales/en.
// Gracz nie widzi nazwy funkcji, pola, pliku ani stałej z kodu. Zmienne Fluent `{ $x }` nie są tekstem i są pomijane.
// Wzorce: camelCase, snake_case, UPPER_SNAKE, nazwy plików, backticki, wywołanie funkcji (≥4 litery + „(”),
// oraz nazwy warstwy/protokołu widoczne w tekście („Rust”, „serde”, „DTO”, „CreateSession”, „NOT_IMPLEMENTED”).
export const PATTERNS = {
  camel: /[a-z][A-Z]/,
  snake: /[a-z]_[a-z]/,
  upperSnake: /[A-Z]+_[A-Z_]+/,
  file: /\.(ts|mjs|js|json|ftl|rs|html|css)\b/,
  backtick: /`/,
  call: /\b[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{4,}\(/,
  word: /\b(Rust|serde|DTO|CreateSession|NOT_IMPLEMENTED)\b/,
  // Zapis z kodu zamiast zdania: „+=”, „−=”, „×=” (także znak minus U+2212 i × U+00D7).
  assign: /[+\-−×*]=/,
};

/** Tekst bez zmiennych Fluent (zastąpionych znakiem neutralnym, żeby nie tworzyły pozornej nazwy). */
export const stripVars = (text) => text.replace(/\{\s*\$\w+\s*\}/g, '0').replace(/\$\w+/g, '');

/** Nazwy wzorców, które pasują do tekstu (pusta lista = tekst bez nazw z kodu). */
export function codeNamesIn(text) {
  const plain = stripVars(text);
  return Object.entries(PATTERNS).filter(([, re]) => re.test(plain)).map(([name]) => name);
}

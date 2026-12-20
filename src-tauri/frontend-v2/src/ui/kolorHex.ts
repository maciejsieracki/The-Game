/**
 * Walidacja `kolorHex` (katalog Rust, dane niezaufane) przed wstawieniem do atrybutu `style`.
 * Wspólny helper dla newGameFlow (medalion) i diploUiSkin (proporczyk, hero audiencji).
 * Dozwolone wyłącznie `#rrggbb` / `#rgb`; wszystko inne = `undefined` (zachowanie jak brak koloru).
 */
const HEX_RE = /^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

/** Zwraca przycięty, poprawny kolor (`#rrggbb` lub `#rgb`) albo `undefined`. */
export function safeKolorHex(kolorHex?: string): string | undefined {
  const v = typeof kolorHex === 'string' ? kolorHex.trim() : '';
  return HEX_RE.test(v) ? v : undefined;
}

/** Jak `safeKolorHex`, ale zawsze w formie `#rrggbb` (rozwija `#rgb`) — do doklejania alfy (`${hex}55`). */
export function safeKolorHex6(kolorHex?: string): string | undefined {
  const v = safeKolorHex(kolorHex);
  if (!v) return undefined;
  return v.length === 4 ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v;
}

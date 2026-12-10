/**
 * diplomacyGoodsLabel.ts — prezentacja etykiet dóbr dyplomacji w kategoriach („Dobra handlowe").
 * Czysto prezentacyjne: NIE zmienia `ilosc`, filtrów ofert ani kupna (game/diplomacy-goods.ts).
 * Surowce DOSTĘPOWE (boolean: Sól, Koń, Żelazo) nie mają liczonego zapasu sztuk, więc
 * „×0" z indeksu znaczy brak liczby, a nie zero sztuk — nie pokazujemy go przy nich.
 * Surowce ilościowe (Drewno, Ruda, Brąz…) zachowują „×N" także przy zapasie 0.
 */
const NO_COUNT_DISPLAY_LABELS: ReadonlySet<string> = new Set(['Sól', 'Koń', 'Żelazo']);

export function goodsCategoryDisplayLabel(label: string): string {
  const m = /^(.*) ×0$/.exec(label);
  const base = m?.[1];
  if (base !== undefined && NO_COUNT_DISPLAY_LABELS.has(base)) return base;
  return label;
}

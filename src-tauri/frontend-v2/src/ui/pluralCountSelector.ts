// R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223 (W1): wspólny argument `<nazwa>Num` dla kluczy, których napis liczby
// bywa skracany (np. „1,2 tys.” zamiast 1234). Liczba do wyboru formy i napis do pokazania są osobnymi argumentami
// (wzorem formatPlI18n.ts); tu tylko wybór tego, co trafia do selektora Fluent.

/**
 * Argument sterujący odmianą dla napisu `shown`, który pokazuje się zamiast liczby `n`.
 *
 * Forma wynika z `n` tylko wtedy, gdy napis jest zwykłą liczbą (`String(n)`). Przy skrócie zwracany jest sam napis:
 * Fluent nie dopasowuje go do żadnej kategorii CLDR, więc wybiera wariant `*[other]` (dla klucza osób: „osób”).
 */
export function pluralCountSelector(n: number, shown: string): number | string {
  return shown === String(n) ? n : shown;
}

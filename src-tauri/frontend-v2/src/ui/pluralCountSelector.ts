// R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223 (W1): wspólny argument `<nazwa>Num` dla kluczy, których napis liczby
// bywa skracany (np. „1,2 tys.” zamiast 1234). Liczba do wyboru formy i napis do pokazania są osobnymi argumentami
// (wzorem formatPlI18n.ts); tu tylko wybór tego, co trafia do selektora Fluent.

/**
 * Argument sterujący odmianą dla napisu `shown`, który pokazuje się zamiast liczby `n`.
 *
 * Forma wynika z `n` tylko wtedy, gdy napis jest zwykłą liczbą (`String(n)`). Przy skrócie zwracany jest sam napis:
 * Fluent nie dopasowuje go do żadnej kategorii CLDR, więc wybiera wariant `*[other]` (dla klucza osób: „osób”).
 *
 * Założenie (ODMIANA-RESZTA, obrona r4): `n` jest zawsze liczbą CAŁKOWITĄ. Wszystkie wywołania z tym selektorem
 * podają liczbę mieszkańców miasta = clampLudki(liczba całkowita) × ludekNaLudka (gra/data/epoka-ludnosc-manpower.json,
 * wartości całkowite), a formatery zwracają wtedy String(n) dla n < 1000 albo skrót. Gdyby `n` był ułamkiem i napis
 * równał się String(n), Fluent wybrałby dla pl wariant `*[other]`, czyli dla kluczy osób „osób” zamiast „osoby”;
 * ta ścieżka jest nieosiągalna i nie jest obsługiwana.
 */
export function pluralCountSelector(n: number, shown: string): number | string {
  return shown === String(n) ? n : shown;
}

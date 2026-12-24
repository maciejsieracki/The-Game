/**
 * capture-settle.mjs — stan strony przed zrzutem PNG w harnessie nowej gry (R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC).
 *
 * Przyczyna niestabilności — pomiar CI (dział, DOPISEK 2026-12-23 18:13 UTC; Chromium HeadlessChrome/153):
 *   - ZMIERZONY OBSZAR I OBRAZ: k2-epoka, 1280×720, górny pasek (bbox x 35–733, y 1–73). Różnica: 4014 px, w tym 1839 px
 *     o 1 poziom koloru. Występują dwa stałe obrazy (6cf80d2a, 2a25d472), każdy stały w czasie, po obu stronach
 *     (web 2a25d472 w 16/80 zrzutach, port w 25/80). Czekanie (100 ms co zrzut, 7 zrzutów) nie zmienia wyniku.
 *   - ZMIERZONY SKUTEK PRZERYSOWANIA (pomiar na gałęzi diag, rust-port-wip/claude-d5-newgame-stab-diag, SHA 44b0f593a,
 *     run 51401537708, 100 prób k2-epoka na ramię): ramię bez przerysowania 43 awarie; ramię z `--disable-partial-raster`
 *     29; ramię z wyłączonymi animacjami i przejściami od wczytania 41; ramię z PEŁNYM PRZERYSOWANIEM przed zrzutem 0
 *     (200/200 zrzutów to obraz 6cf80d2a). Ramię przerysowania z tego pomiaru NIE zapisuje i nie przywraca przewinięć
 *     ani fokusu i serializuje DOM PO przerysowaniu. Kod z tego commita różni się od niego (patrz niżej).
 *   - MECHANIZM — HIPOTEZA ZGODNA Z POMIAREM, NIE POTWIERDZONA: Chromium zachowuje w tym pasku wynik renderowania
 *     z wcześniejszych kroków rysowania. Nie ustalono, który element DOM daje różnicę; uzupełnić z artefaktu K4
 *     (`newgame-diag/k2-epoka-1280x720-diff.json` i PNG) po przebiegu CI.
 *   - Błędna hipoteza z rundy 1 (dekodowanie obrazu tła) została odrzucona; `img.decode()` i czekanie na animacje usunięte.
 *
 * Poprawka: `forceFullRepaint()` tuż przed każdym zrzutem PNG (wszystkie scenariusze, obie strony): display:none na
 * <html>, dwie klatki RAF, przywrócenie poprzedniej wartości (i usunięcie pustego atrybutu style), dwie klatki RAF.
 * Przerysowanie zmienia stan, który harness porównuje (przewinięcia, fokus, zaznaczenie w polu), więc jest on
 * zapisywany przed i przywracany po. DOM jest serializowany PRZED przerysowaniem, więc porównanie DOM go nie dotyka.
 * Bez stałych opóźnień, bez progów tolerancji, bez ponawiania.
 *
 * STATUS DOWODU DLA TEGO KODU: wariant z pomiaru CI (powyżej) różni się od `forceFullRepaint()` w tym pliku (brak zapisu
 * i przywracania przewinięć oraz fokusu; DOM serializowany po przerysowaniu). Ten kod NIE był mierzony w warunkach awarii.
 * Wymaga pomiaru na dokładnym SHA po pushu przez dział (K7, CI harness:newgame z częstością awarii przed/po).
 *
 * `settleForCapture()` czeka tylko na fonty. To warunek deterministycznego układu tekstu (fonty ładują się asynchronicznie),
 * NIE część poprawki; pomiary powyżej nie wykazały jego wpływu na tę awarię.
 *
 * Obie funkcje są samodzielne (bez domknięć) — przekazywane do `page.evaluate(...)`.
 */
export async function settleForCapture() {
  await document.fonts.ready;
  return { fonts: document.fonts.status };
}

export async function forceFullRepaint() {
  const root = document.documentElement;
  const twoFrames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  // Stan, który display:none resetuje lub gubi: przewinięcia elementów (np. `.content`), przewinięcie okna,
  // fokus i zaznaczenie w polu tekstowym. Zapisujemy przed, przywracamy po.
  const scrolled = [];
  for (const el of document.querySelectorAll('*')) {
    if (el.scrollTop || el.scrollLeft) scrolled.push([el, el.scrollLeft, el.scrollTop]);
  }
  const winX = window.scrollX;
  const winY = window.scrollY;
  const active = document.activeElement;
  const sel =
    active && typeof active.selectionStart === 'number'
      ? [active.selectionStart, active.selectionEnd, active.selectionDirection]
      : null;
  const prev = root.style.display;
  root.style.display = 'none';
  await twoFrames();
  root.style.display = prev;
  if (root.getAttribute('style') === '') root.removeAttribute('style');
  for (const [el, x, y] of scrolled) {
    el.scrollLeft = x;
    el.scrollTop = y;
  }
  if (winX || winY) window.scrollTo(winX, winY);
  let focusRestored = null;
  if (active && active.isConnected && typeof active.focus === 'function') {
    if (document.activeElement !== active) active.focus({ preventScroll: true });
    focusRestored = document.activeElement === active;
    if (sel && focusRestored && typeof active.setSelectionRange === 'function') {
      try {
        active.setSelectionRange(sel[0], sel[1], sel[2]);
      } catch {
        // pola bez zaznaczenia tekstu (np. type=range) — pomijamy
      }
    }
  }
  await twoFrames();
  return { scrolled: scrolled.length, window: Boolean(winX || winY), focusRestored };
}

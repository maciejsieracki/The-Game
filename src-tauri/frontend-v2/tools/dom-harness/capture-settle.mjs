/**
 * capture-settle.mjs — stan strony przed zrzutem PNG w harnessie nowej gry (R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC).
 *
 * Przyczyna niestabilności (zmierzona w CI przez dział, DOPISEK 2026-12-23 18:13 UTC, runy 51396109692,
 * 51398920687, 51401537708; Chromium HeadlessChrome/153):
 *   - k2-epoka, 1280×720: Chromium zostawia w górnym pasku (y 1–73, x 35–733) wynik zależny od historii rysowania
 *     poprzednich kroków. Występują dwa stałe obrazy (6cf80d2a, 2a25d472), każdy stały w czasie, po obu stronach
 *     (web 2a25d472 w 16/80, port w 25/80). Różnica: 4014 px, w tym 1839 px o 1 poziom koloru.
 *   - Pomiar na 100 próbach k2-epoka: bez zmian 43 awarie; `--disable-partial-raster` 29; wyłączone animacje
 *     i przejścia od wczytania strony 41; PEŁNE PRZERYSOWANIE przed zrzutem 0 (200/200 zrzutów to obraz 6cf80d2a).
 *   - Czekanie nie zmienia wyniku. To nie jest błąd gry ani niedokończone dekodowanie obrazu (hipoteza z rundy 1
 *     o dekodowaniu obrazu tła została odrzucona; `img.decode()` i czekanie na animacje usunięte).
 *
 * Poprawka: `forceFullRepaint()` tuż przed każdym zrzutem PNG (wszystkie scenariusze, obie strony): display:none na
 * <html>, dwie klatki RAF, przywrócenie poprzedniej wartości (i usunięcie pustego atrybutu style), dwie klatki RAF.
 * Przerysowanie zmienia stan, który harness porównuje (przewinięcia, fokus, zaznaczenie w polu), więc jest on
 * zapisywany przed i przywracany po. DOM jest serializowany PRZED przerysowaniem, więc porównanie DOM go nie dotyka.
 * Bez stałych opóźnień, bez progów tolerancji, bez ponawiania.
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

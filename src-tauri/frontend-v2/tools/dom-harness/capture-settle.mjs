/**
 * capture-settle.mjs — deterministyczne czekanie przed zrzutem PNG w harnessach kreatora (R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC).
 *
 * Przyczyna niestabilności (k2-epoka, PIX bez różnicy DOM): `render()` kreatora wstawia NOWY `<img>` z obrazem tła
 * `hero-intro.png` (data: URL, ~2 MB PNG). Obraz jest już w pamięci przeglądarki, więc `img.complete` bywa `true`
 * natychmiast, ale dekodowanie bitmapy (poza wątkiem głównym) może jeszcze trwać. Dotychczasowe czekanie
 * (`complete` + dwie klatki RAF) nie gwarantuje, że bitmapa jest gotowa przed zrzutem; zrzut z niedokończonym
 * dekodowaniem różni się tylko obszarem tła (i półprzezroczystych kart nad nim).
 *
 * Poprawka: fonty, `img.decode()` dla KAŻDEGO obrazu w dokumencie (promise kończy się dopiero po dekodowaniu),
 * skończone animacje/przejścia CSS, potem dwie klatki RAF, by wynik trafił do rastra. Bez stałych opóźnień i bez progów.
 *
 * Funkcja jest samodzielna (bez domknięć) — przekazywana do `page.evaluate(settleForCapture)`.
 * Obrazy uszkodzone (`decode()` odrzuca) nie przerywają czekania; ich liczbę zwraca wynik, a porównanie DOM/PNG
 * i tak wykrywa rozbieżność po obu stronach.
 */
export async function settleForCapture() {
  await document.fonts.ready;
  const images = [...document.images];
  const broken = [];
  await Promise.all(
    images.map((im, i) =>
      im.decode().catch(() => {
        broken.push(i);
      }),
    ),
  );
  // Skończone przejścia i animacje CSS (np. `transition: all .18s` po zmianie stylu) dobiegają końca przed zrzutem.
  // Nieskończone (pulsowanie, kręcenie) pomijamy — zrzut i tak zatrzymuje je w `animations: 'disabled'`.
  const finite = document.getAnimations().filter((a) => {
    const iterations = a.effect?.getComputedTiming?.().iterations;
    return (a.playState === 'running' || a.playState === 'pending') && iterations !== Infinity;
  });
  const animations = finite.length;
  await Promise.all(finite.map((a) => a.finished.catch(() => undefined)));
  await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  return { images: images.length, broken: broken.length, animations };
}

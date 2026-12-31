# 15-evaluator-r2 — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: Pełny przebieg testów frontendu kończy się na tej maszynie bez braku pamięci przy domyślnym limicie Node, a plik src/main.newgame-error.test.mjs zużywa rozsądną ilość pamięci. Przyczyna usunięta, limit nie podniesiony, plik nie podzielony, liczba testów i asercje bez zmian.
OCENIANY COMMIT: 9e548471c060907d77b525b919a302507984a40d (gałąź claude-wip/d5-front-oom), baza 16de03b37dcaca03f83ebff04b1b4b1968194cd5.

ZMIANY/COMMIT: Zakres diffu względem bazy: src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (+15/-3, wyłącznie pomocnik releaseEarlierImages, wywołanie w bootMain, earlierWindows.push i komentarz) oraz katalog runu (00-dispatch, 10, 12, 14). Allowlista zachowana: viewRefresh.fixture.mjs jest pomocniczym plikiem testowym. src/main.newgame-error.test.mjs nietknięty (21 testów, asercje bez zmian). Brak zmian w gra/, WERSJE.md, parity-v2, kodzie aplikacji. Commit nie jest pushowany, nic nie zacommitowano w tej rundzie.

## Pomiary własne (świeży worktree w 9e548471, osobny worktree bazy 16de03b37d, node_modules z npm ci)

Próbkowanie szczytu RSS drzewa procesów co 50 ms, to samo środowisko, przebiegi sekwencyjne.

| Warunek | Wariant | Wynik | Szczyt drzewa RSS | Czas (wall) |
|---|---|---|---|---|
| domyślny limit Node (2096 MB heap) | baza 16de03b37d | exit 1, FATAL OOM, 16 z 17 wyników | 2277 MB | 199 s |
| domyślny limit Node | 9e548471 | 21/21, exit 0 | 1615 MB | 107 s |
| 8 GB (--max-old-space-size=8192) | baza 16de03b37d | 21/21, exit 0 | 5297 MB | 110 s |
| 8 GB | 9e548471 | 21/21, exit 0 | 2130 MB | 86 s |

Zgodne z raportami operatora (5308/2309 MB przy 8 GB, 2308/1636 MB przy domyślnym limicie, w granicach szumu przy równoległych tematach).

Pełna lista 87 plików (find src tools -name '*.test.mjs'), domyślny limit: exit 0, 818 testów, 813 zielonych, 0 nieudanych, 5 pominiętych (celowe: CIV_TESTDATA_EXTERNAL, dane z cargo, gra na żądanie), szczyt drzewa 2712 MB, 288 s wall.

Mutacje (w worktree 9e548471, src/ui/newGameError.ts, przywracane z kopii, po przywróceniu git status czysty):
- M-a: linia 82 `if (event.repeat)` na `if (false)`: 2 nieudane (19/21).
- M-b: linia 46 `technicalText` zwraca `text` bez kodu: 5 nieudanych (16/21).
- M-c: linia 104 `focus: () => button.focus()` na `focus: () => undefined`: 12 nieudanych (9/21).
Wymóg M5 (co najmniej 3): spełniony.

Bramki: `npm run typecheck` rc=0; `npm run check` rc=0 (verify-port-completeness: wyjątków=1, bez błędów); `node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5`: 0 trafień, 0 ostrzeżeń, 15 dodanych linii w 1 pliku, tryb error, rc=0; `git diff --check` rc=0.

Cargo: nie użyto, nie utworzono CARGO_TARGET_DIR. Natywnej aplikacji nie uruchamiano. Worktrees ewaluacyjne usunięte.

## Ustalenia

1. [nit] src-tauri/frontend-v2/src/viewRefresh.fixture.mjs:15-27 i :41. Nowy blok komentarza `//` (linie 28-33) oraz `const earlierWindows` (34-39) wstawiono między JSDoc funkcji bootMain a jej deklarację. JSDoc przestał opisywać bootMain (hover w IDE go nie pokaże). Poprawka: przenieść blok `//` i pomocnik nad JSDoc przy :15, albo JSDoc przenieść tuż przed `export async function bootMain`.

2. [important] Poprawka usuwa skutek, nie źródło ładunku. Źródło: viewRefresh.fixture.mjs:171-175 wywołuje `bundle(...)` bez `urlAsHash`, więc hero-intro.png (2.72 MB) i hero-menu.png (2.90 MB) trafiają jako base64 data URL (tools/dom-harness/build.mjs:68, :121-125). Parse5 składa wartość atrybutu znak po znaku (node_modules/parse5/dist/tokenizer/index.js:1606) przy każdym boocie. Operator usuwa `src` dopiero z zachowanych okien (releaseEarlierImages), więc ładunek nadal powstaje i jest parsowany w każdym boocie oraz w bieżącym oknie.
   Sprawdzenie alternatywy (w throwaway worktree, cofnięte): dodanie `urlAsHash: true` do wywołania bundle w viewRefresh.fixture.mjs:171-175 (opcja harnessu już istnieje, build.mjs:127-133, i jest używana w main.newgame-error.test.mjs:332). Wynik dla pliku docelowego przy domyślnym limicie: 21/21, szczyt drzewa 825 MB, wall 14.5 s (zamiast 1615 MB i 107 s dla 9e548471). Pozostałe trzy pliki bootMain zielone w obu wariantach: main.viewRefresh.test.mjs 8/8, main.viewRefresh.error.test.mjs 1/1, main.newgame-reopen.test.mjs 11/11.
   Oczekiwana poprawka: albo przyjąć `urlAsHash: true` w bootMain (wtedy releaseEarlierImages jest zbędne, można je usunąć razem z komentarzem), albo w raporcie 10/14 uzasadnić, dlaczego base64 zostaje, i poprawić stwierdzenie „przyczyna usunięta” na „skutek ograniczony”. Obecny stan nie spełnia dosłownie M2 („przyczyna”), bo źródło ładunku w harnessie zostaje. defenseNeeded=true.

3. [important] M2 niedomknięte: raport 10-operator-r1.md (M2, pkt 1) nie wskazuje, co trzyma DOM starych bootów przy życiu. Sam raport stwierdza, że zamknięcie okien jsdom nie zmienia wzrostu, więc nośnikiem nie jest samo okno, tylko stan modułów w bundlach trzymanych przez cache ESM. Ten nośnik nie jest nazwany plik:linia. Dodatkowo ok. 15 MB na test (549 MB na końcu pliku) pozostaje niewyjaśnione. Stwierdzenie „przyczyna usunięta” jest więc zbyt mocne. Poprawka: w raporcie 14 (lub 16) wskazać nośnik albo jawnie oznaczyć jako niezidentyfikowany, i zastąpić „przyczyna usunięta” opisem tego, co zmierzono. Zarzut 4 (rozsądność ~550 MB) pozostaje decyzją właściciela; wynik z pkt 2 pokazuje, że ten zapas wynika głównie z ładunku, który można usunąć u źródła.

4. [nit] Raport 10-operator-r1.md i 14-operator-r2.md podają M4 jako „lista jak w frontend-v2.yml (87 plików)”. Frontend-v2.yml uruchamia tylko osiem plików node --test (plus test:i18n) i nie uruchamia main.newgame-error.test.mjs. Lista 87 plików to find po src i tools, czyli nadzbiór. Etykietę trzeba poprawić, bo CI z tego workflow nie dowodzi zieleni tego pliku.

Weryfikacja zakresu: testy bootMain znajdują się w czterech plikach (main.viewRefresh.test.mjs, main.viewRefresh.error.test.mjs, main.newgame-error.test.mjs, main.newgame-reopen.test.mjs). Żaden nie czyta `src` obrazów w starych oknach (grep na img, .src, 'src', getAttribute, hero w tych plikach: 0 trafień). Stwierdzenie w komentarzu fixture (linia 33) jest więc zgodne z kodem.

Poza zakresem tematu, nie weryfikowano: src/ui/newGameError.ts:71-77 (finish nie zdejmuje keydown) opisany przez operatora z analizy kodu.

## BLOKADY
Brak blokad technicznych. Otwarte: ustalenia 2 i 3 do decyzji Operatora/Final Control, zarzut 4 do decyzji właściciela.

## TESTY (podsumowanie)
Kryteria M1, M3, M4, M5, M6 zmierzone samodzielnie i zgodne z raportami. M2 częściowo (pkt 3). Plik docelowy 21/21 przy obu limitach, pełna lista 818 testów zielona.

RUNDY: 2/5
NASTĘPNY KROK: Operator r3 z tym samym ID: ustalenia 1-4 (pkt 2 najpierw; wariant urlAsHash zmierzony, do przyjęcia lub uzasadnienia). Potem Evaluator r3, Final Control. Integracja i READY_FOR_DEPLOY dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO

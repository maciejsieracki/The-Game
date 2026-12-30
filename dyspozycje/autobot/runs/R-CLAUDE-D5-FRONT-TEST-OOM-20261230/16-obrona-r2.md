# 16-obrona-r2 — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: Pełny przebieg testów frontendu kończy się na tej maszynie bez braku pamięci przy domyślnym limicie Node, a plik src/main.newgame-error.test.mjs zużywa rozsądną ilość pamięci. Przyczyna usunięta, limit nie podniesiony, plik nie podzielony, liczba testów i asercje bez zmian.
BAZA OBRONY: 9e548471c060907d77b525b919a302507984a40d (gałąź claude-wip/d5-front-oom, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-front-oom).

ZMIANY/COMMIT: jeden plik kodu: src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (pomocnik releaseEarlierImages i earlierWindows usunięte; bootMain bundluje z `urlAsHash: true`, linia 160) oraz ten raport. Pełny SHA commita: pole commit wyniku i `git log claude-wip/d5-front-oom`. Nietknięte: src/main.newgame-error.test.mjs (21 testów), kod aplikacji (src/ui/newGameError.ts po mutacjach przywrócony, cmp OK), gra/, WERSJE.md, parity-v2, Cargo (nie użyto, CARGO_TARGET_DIR nie utworzono).

## Odpowiedzi na zarzuty Evaluatora (runda 2)

1. PRZYJMUJĘ — zarzut trafny. Blok komentarza `//` i `earlierWindows`/`releaseEarlierImages` stał między JSDoc a `export async function bootMain`. W tej rundzie cały blok usunięto razem z pomocnikiem (zbędnego po poprawce 2, zob. odpowiedź 2). Dowód: `grep -n "earlierWindows\|releaseEarlierImages"` na pliku daje 0 trafień; JSDoc kończy się w linii 27 (`*/`), a linia 28 to `export async function bootMain({`. Diff: `git diff 9e548471 -- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs` pokazuje usunięcie bloku 28–39 i wywołania w bootMain.

2. PRZYJMUJĘ — zarzut trafny; przyczyna ładunku usunięta u źródła, nie tylko skutek. Bundle w viewRefresh.fixture.mjs dostał `urlAsHash: true` (linia 160, cytat: `urlAsHash: true,` w wywołaniu `bundle([join(root, 'src/main.ts'), ...], out, { language: null, urlAsHash: true, alias: ... })`). Hero-intro.png i hero-menu.png trafiają jako `data:image/png;sha256,…`, a nie jako base64 ok. 2,7–2,9 mln znaków, więc parse5 nie składa ich znak po znaku przy każdym boocie. Opcja harnessu już istnieje (tools/dom-harness/build.mjs:127–133, 148–153), a main.newgame-error.test.mjs:332 używa jej tak samo.
   Pomiar PRZED/PO w tych samych warunkach (domyślny limit sterty: `env -u NODE_OPTIONS NODE_OPTIONS=--use-openssl-ca`, bez `--max-old-space-size`; szczyt = suma VmRSS drzewa procesów próbkowana co 50 ms; skrypt: /tmp/claude-0/s/978716030049/scratchpad/d5-oom-r2/peak-run.sh; logi w /tmp/claude-0/s/978716030049/scratchpad/d5-oom-r2/):
   - PRZED (HEAD 9e548471, bez urlAsHash, z releaseEarlierImages): `src/main.newgame-error.test.mjs`, rc=0, 21/21 (tests 21, pass 21, fail 0), szczyt 1665 MB, wall 76,2 s (PRZED-r2-default.log).
   - PO (ta poprawka): rc=0, 21/21 (tests 21, pass 21, fail 0), szczyt 822 MB, wall 16,3 s (PO-r2-default.log).
   - Baza 16de03b37 (fixture z pierwszej rundy, bez poprawki) była w r1 i r2 FATAL OOM przy domyślnym limicie (2277 MB), nie powtarzana w tej rundzie.
   Pozostałe pliki bootMain w tym samym stanie PO (`src/main.viewRefresh.test.mjs`, `src/main.viewRefresh.error.test.mjs`, `src/main.newgame-reopen.test.mjs`): rc=0, tests 20, pass 20, fail 0, szczyt 748 MB (PO-r2-trio.log).
   Żaden test nie czyta `src` obrazów w starych oknach (grep w czterech plikach bootMain: 0 trafień na `base64` i `data:image`; zob. też odpowiedź 3).

3. PRZYJMUJĘ — zarzut trafny w części dotyczącej sformułowania; nośnik residuum NIEZIDENTYFIKOWANY.
   - Źródło ładunku (base64 hero-obrazów w bundlu harnessu, viewRefresh.fixture.mjs) jest usunięte w tej rundzie (odpowiedź 2). To jest jedyna przyczyna, którą ten raport wskazuje plik:linia.
   - Nośnika trzymającego DOM starych bootów NIE wskazuję plik:linia. Hipoteza z 10-operator-r1.md (stan modułów w bundlach trzymanych przez cache ESM) nie została w tej rundzie zweryfikowana; traktować ją jako hipotezę, nie ustalenie.
   - Residuum z r1 (sterta zachowana po GC ok. 549 MB na końcu pliku, ok. 15 MB na test) NIE zostało zmierzone ponownie w tej rundzie i NIE zostało wyjaśnione.
   - Sformułowanie „przyczyna usunięta” z raportów 10 i 14 zastępuje się w tym raporcie opisem zmierzonym: „źródło ładunku w harnessie (base64 obrazów hero, parsowane przy każdym boocie) usunięte; szczyt drzewa procesów przy domyślnym limicie spadł z 1665 MB do 822 MB; residuum sterty niezidentyfikowane”.
   - Zarzut 4 z 15-evaluator-r2 (czy ok. 550 MB żywego stosu to „rozsądna ilość pamięci”) zostaje DO DECYZJI WŁAŚCICIELA; nie rozstrzygam go tutaj i nie zmieniam kodu z jego powodu.

4. ODRZUCAM — zarzut nietrafny. Evaluator twierdzi, że .github/workflows/frontend-v2.yml uruchamia 8 plików node --test i nie obejmuje main.newgame-error.test.mjs. Wytwór mówi co innego:
   - .github/workflows/frontend-v2.yml:130–145 (commit 9e548471): „Wszystkie testy frontend-v2 (*.test.mjs w src/ i tools/) przez wyszukanie plikow, nie reczna liste.”; linia 138: `files_list=$(find src tools -name '*.test.mjs' | sort)`; linia 145: `node --test "${files[@]}"`.
   - Ta sama linia w bazie 16de03b37: `git show 16de03b37dcaca03f83ebff04b1b4b1968194cd5:.github/workflows/frontend-v2.yml`, linia 138 — identyczna.
   - Wynik find w tym worktree: 87 plików (`find src tools -name '*.test.mjs' | wc -l`), w tym src/main.newgame-error.test.mjs. Czyli CI uruchamia 87 plików, także ten, i etykieta „lista jak w frontend-v2.yml (87 plików)” w raportach 10 i 14 jest poprawna. Nie zmieniam jej.

## TESTY (wszystkie w src-tauri/frontend-v2, po poprawce)

- Plik docelowy, domyślny limit: 21/21, rc=0, szczyt 822 MB (PO) vs 1665 MB (PRZED w tych samych warunkach). Asercje i liczba testów bez zmian.
- Trzy pozostałe pliki bootMain, domyślny limit: 20/20, rc=0, szczyt 748 MB.
- Pełna lista CI (`find src tools -name '*.test.mjs' | sort`, 87 plików), domyślny limit: rc=0, tests 818, pass 813, fail 0, skipped 5 (celowe z r1: CIV_TESTDATA_EXTERNAL, dane z cargo, gra na żądanie), szczyt drzewa 1679 MB, wall 161 s (PO-r2-full-87.log).
- Mutacje na src/ui/newGameError.ts (sed na kopii, przywracane z kopii, `cmp` OK po każdej):
  - M-a linia 82 `if (event.repeat) {` → `if (false) {`: 2 nieudane (19 pass, 2 fail).
  - M-b linia 46 `technicalText` → `return text;`: 5 nieudanych (16 pass, 5 fail).
  - M-c linia 104 `focus: () => button.focus()` → `() => undefined`: 12 nieudanych (9 pass, 12 fail).
  - Wymóg M5 (co najmniej 3): spełniony, 3 z 3 wykryte.
- Bramki (src-tauri/frontend-v2 i korzeń worktree):
  - `npm run typecheck`: rc=0.
  - `npm run check`: rc=0.
  - `node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5` (z korzenia worktree, skrypt jest w tools/i18n/ w korzeniu repo): rc=0, „0 hit(s); 0 warning(s); 15 in-scope added line(s) in 1 file(s) checked; mode=error”. Komentarze nowego kodu są po angielsku.
  - `git diff --check`: rc=0.
- Cargo: nie użyto, nie utworzono CARGO_TARGET_DIR. Natywnej aplikacji nie uruchamiano.

## Zmiany względem 9e548471

- viewRefresh.fixture.mjs: −16 / +4 linii (zob. `git diff`). Usunięte: blok komentarza, `earlierWindows`, `releaseEarlierImages`, wywołanie w bootMain, `earlierWindows.push(W)`. Dodane: `urlAsHash: true` w bundle i dwa komentarze po angielsku.
- Commit: trailery. Dispatch podawał `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja sesji w tym środowisku wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wariantu sesji (jak w commitach 64ed13214d i 9e548471); to rozbieżność do decyzji orkiestratora, bez wpływu na kod.

## BLOKADY

- Brak blokad technicznych.
- Otwarte do decyzji właściciela: zarzut 4 z 15-evaluator-r2 (rozsądność ok. 550 MB żywego stosu / residuum ok. 15 MB na test, nieidentyfikowane).
- Otwarte techniczne (nieroztrzygnięte w tej rundzie): nośnik residuum sterty; w raporcie oznaczony jako niezidentyfikowany.
- Poza zakresem tematu, zgłoszone wcześniej (analiza kodu, nie mierzone): src/ui/newGameError.ts:71–77 (finish nie zdejmuje keydown).

RUNDY: 2/5
NASTĘPNY KROK: Evaluator r3 z tym samym ID R-CLAUDE-D5-FRONT-TEST-OOM-20261230 na claude-wip/d5-front-oom (nowy commit), potem Final Control. Integracja i READY_FOR_DEPLOY dopiero po Final Control.
DEPLOY/PUSH: NIE WYKONANO

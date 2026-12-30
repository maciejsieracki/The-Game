# 10-operator-r1 — R-CLAUDE-D5-FRONT-TEST-OOM-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FRONT-TEST-OOM-20261230
GOAL: Pełny przebieg testów frontendu kończy się na tej maszynie bez braku pamięci przy domyślnym limicie Node, a plik src/main.newgame-error.test.mjs zużywa rozsądną ilość pamięci. Przyczyna usunięta, limit nie podniesiony, plik nie podzielony, liczba testów i asercje bez zmian.

ZMIANY/COMMIT: commit 64ed13214d (gałąź claude-wip/d5-front-oom, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-front-oom), baza 16de03b37d.
- src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (+13): przed każdym bootem usuwany jest atrybut `src` ze wszystkich obrazów okien poprzednich bootów (pomocnik releaseEarlierImages, lista earlierWindows).
- Nie zmieniono: src/main.newgame-error.test.mjs, kodu aplikacji, gra/, WERSJE.md, niczego poza allowlistą. `git diff --check` czyste. Commit nie jest pushowany.

## M2 — przyczyna (plik:linia)

Wyciek jest w harnessie testowym, nie w pętli gry. Łańcuch przyczyn:

1. src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (bootMain, przed poprawką: bundle linia 156, import linia 160; cleanup linia 186): każdy start aplikacji bundluje main.ts i importuje go jako nowy moduł. Cache ESM trzyma wszystkie bundle do końca procesu, a okno jsdom nie jest zamykane (cleanup usuwa tylko katalog).
2. src-tauri/frontend-v2/src/main.newgame-error.test.mjs:67 (start) i :315: `test.after(() => app.cleanup())` jest rejestrowane wewnątrz testu, więc hook działa dopiero na końcu pliku. Każdy obiekt `app` żyje do końca pliku.
3. Ładunek: src/ui/newGameFlow.ts:2505 i src/ui/mainMenu.ts:282 wstawiają do HTML `'<img src="' + heroIntroUrl + '" ...'` (hero-intro.png, 2 039 500 B, około 2,72 mln znaków base64) oraz `heroMenuUrl` (hero-menu.png, 2 175 174 B). Harness zamienia `?url` na data URL (tools/dom-harness/build.mjs). parse5 dopisuje wartość atrybutu znak po znaku (node_modules/parse5/dist/tokenizer/index.js:485, :1606, `value += String.fromCodePoint(cp)`), więc powstaje około 2,7 mln węzłów ConsString po ok. 32 B, czyli ok. 83 MB na jeden obraz. Zrzut sterty po jednym teście: jedno drzewo 2 719 346 węzłów „concatenated string” to wartość atrybutu `src` elementu HTMLImageElementImpl (obraz hero-intro). Obraz hero-menu liczy się tym samym mechanizmem; jego drzewa nie mierzyłem osobno.

Dowody z pomiarów:
- sam boot bez przepływów kreatora (driver, 6 bootów, wymuszony GC): ok. 8,5 MB na boot, więc sam bootstrap nie jest przyczyną;
- pełny plik: ok. 100 MB na test, rosnące aż do limitu sterty (ok. 2 GB) i FATAL ERROR;
- zamknięcie wszystkich wcześniejszych okien jsdom nie zmienia wzrostu (ok. 100 MB na test), więc okna same nie są głównym nośnikiem;
- usunięcie atrybutu src z obrazów wcześniejszych okien daje maksimum sterty 543–549 MB przy 21/21.

Czy dotyczy gracza: w kodzie aplikacji nie znaleziono wycieku na tej ścieżce. Gracz ma jedną stronę, a ekran startowy i kreator są wymieniane przez innerHTML (np. rootEl.innerHTML = '' w src/ui/newGameFlow.ts), więc stary obraz jest zwalniany przez GC. Rope jest artefaktem parse5 w jsdom. Nie weryfikowano w przeglądarce ani w aplikacji natywnej (zakaz z dispatchu).

Uwaga o kodzie aplikacji (nie przyczyna OOM, nie zmieniano): src/ui/newGameError.ts:71-74 (finish) nie zdejmuje nasłuchu keydown; onKey (:75) zdejmuje się dopiero przy najbliższym keydown po odłączeniu ekranu (:77, rejestracja :93). Dotyczy gracza: jeden odłączony ekran błędu na każdy nieudany start, do najbliższego klawisza. Rozmiar pomijalny, tylko z analizy kodu, nie mierzone.

## M1 i M3 — pomiary (ta sama maszyna, równoległe tematy na 4 rdzeniach, czasy z obciążeniem)

Domyślny limit: NODE_OPTIONS=--use-openssl-ca (sterta Node ok. 2 GB). Limit 8 GB: NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192 (domyślne środowisko sesji). Szczyt = szczyt sumy RSS drzewa procesów, próbkowanie co 50 ms.

Plik osobno (node --test src/main.newgame-error.test.mjs):
| wariant | przed (HEAD) | po (64ed13214d) |
|---|---|---|
| domyślny limit | exit 1, FATAL OOM po 16 z 17 wyników; szczyt 2308 MB; 88,8 s; user 149 s | 21/21 zielone; szczyt 1656 MB (ponowny pomiar po zmianie nazwy zmiennej: 1636 MB); 64,5 s; user 66 s |
| limit 8 GB | 21/21; szczyt 5308 MB (proces testu 5124 MB, esbuild 134 MB); 83,9 s; user 82,9 s | 21/21; szczyt 2309 MB (proces testu 2104 MB, esbuild 156 MB); 62,5 s; user 67,5 s |

Sterta zachowana po GC (próbka co 1 s): przed rosła ok. 100 MB na test i osiągnęła ok. 2,2 GB przy OOM; po: maksimum 549 MB, przyrost wyraźnie wolniejszy (225 MB przy 13 s, 549 MB przy 75 s).

Pełna lista CI (87 plików z `find src tools -name '*.test.mjs' | sort`, domyślny limit):
| wariant | wynik | szczyt drzewa | czas | user |
|---|---|---|---|---|
| przed (HEAD, fixture z HEAD w worktree) | exit 1; jedyny padający plik: src/main.newgame-error.test.mjs (FATAL OOM); 814 testów, 808 zielonych, 5 pominiętych | 3248 MB | 267,8 s | 396,8 s |
| po (64ed13214d, ponowny przebieg po zmianie nazwy) | exit 0; 818 testów, 813 zielonych, 0 nieudanych, 5 pominiętych | 2822 MB | 187,9 s | 323,2 s |

Pięć pominiętych testów jest celowych w lokalnym przebiegu i tak samo w przed: CIV_TESTDATA_EXTERNAL albo dane z testu Rust (cargo), gra na żądanie. Nie zmieniano ich.

## M4 — pełny node --test frontendu
Lista jak w frontend-v2.yml (find src tools -name '*.test.mjs', 87 plików): po zmianie 818 testów, 813 zielonych, 0 nieudanych, 5 pominiętych (patrz wyżej). Cargo nie było potrzebne, nie uruchamiano natywnej aplikacji, nie tworzono .target.

## M5 — mutacje (tymczasowe, w src/ui/newGameError.ts, po jednej, przywracane z kopii; po przywróceniu git status pokazuje tylko zatwierdzone zmiany)
- M-a `if (event.repeat)` na `if (false)` (klawisz przytrzymany nie jest blokowany): 2 nieudane (Enter i Escape, wiersz „held key”).
- M-b tekst techniczny bez kodu (`return text`): 5 nieudanych (engine refusal, event emission, response without a generation, response to another request, render_session refused).
- M-c `focus` bez przeniesienia fokusu (`focus: () => undefined`): 12 nieudanych.
- M-d Enter na liście zamyka ekran (`!onControl`): 1 nieudany (Enter returns…).
Wszystkie cztery wykryte (wymóg: co najmniej 3).

## M6 — bramki
- typecheck (npm run typecheck, tsc --noEmit): exit 0.
- check (npm run check, wszystkie skrypty verify): exit 0.
- KOD-EN: `node tools/i18n/check-new-code-en.mjs --base 16de03b37dcaca03f83ebff04b1b4b1968194cd5` z korzenia worktree po commicie: 0 trafień, 0 ostrzeżeń, 13 dodanych linii w zakresie w 1 pliku, tryb error.
- git diff --check: czysto.

## TESTY (podsumowanie)
- Plik docelowy: 21/21 zielone w obu limitach; liczba testów i asercje bez zmian (plik nietknięty).
- Pełna lista CI: 818 testów, 813 zielonych, 0 nieudanych, 5 pominiętych celowo.
- Mutacje: 4/4 wykryte.
- Bramki: typecheck, check, KOD-EN, diff --check: zielone.

## BLOKADY
Brak blokad technicznych. Notatki:
1. Retencja nie jest zerowa: ok. 15 MB na test (225 MB przy 13 s, 549 MB na końcu). Nie wyjaśniono tej reszty. Zapas do limitu jest duży (maksimum ok. 550 MB przy limicie ok. 2 GB).
2. Poprawka siedzi we wspólnym pliku pomocniczym src-tauri/frontend-v2/src/viewRefresh.fixture.mjs, używanym też przez main.viewRefresh.test.mjs, main.viewRefresh.error.test.mjs i main.newgame-reopen.test.mjs. Wszystkie zielone w pełnym przebiegu, ale to szerszy zakres niż sam plik z OOM.
3. Pomiary są z obciążeniem równoległych tematów (czasy różnią się między przebiegami; wyrównano je czasem CPU i szczytem RSS).
4. Commit ma trailery z atrybucji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), a nie wiersz z dispatchu (Co-Authored-By: Claude <noreply@anthropic.com>). Zgłaszam do decyzji orkiestratora.
5. Zanim poprawka zostanie zaakceptowana, warto rozważyć wyzerowanie handlera keydown w newGameError.ts (notatka wyżej), ale to kod aplikacji spoza allowlisty tego tematu.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator, potem Final Control z tym samym ID R-CLAUDE-D5-FRONT-TEST-OOM-20261230, na gałęzi claude-wip/d5-front-oom (commit 64ed13214d). Integracja i READY_FOR_DEPLOY wyłącznie po Final Control.
DEPLOY/PUSH: NIE WYKONANO

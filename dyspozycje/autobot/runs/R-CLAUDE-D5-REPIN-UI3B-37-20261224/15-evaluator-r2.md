# 15-evaluator-r2 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 2/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: oceniany commit 0070bd96d97ee5781c82360ac46fd7f3009e654d (gałąź claude-wip/d5-repin-ui3b). Diff względem bazy 372845a3b: wyłącznie `src-tauri/frontend-v2/tools/dom-harness/*` (run-repin-ui3b.mjs, mutate-repin-ui3b.mjs, pix-text-divergence.mjs + test, run-repin-ui2c.mjs komentarz, expected-repin-ui3b-diffs.json) oraz `runs/<ID>/`. Brak zmian w `src/`, `gra/`, Rust, locales, workflow. Evaluator nie zmieniał kodu i nie commitował. Wykonano jedną mutację w własnym worktree (`src/ui/newGameFlow.ts:1127`, kolor `.arr`), przywróconą; `git diff -- src` czysty.
TESTY: patrz tabela poniżej (wszystko wykonane przez Evaluatora w świeżym worktree `eval-5-REPIN-UI3B-37-20261224-r2`, web = `git archive 9b019a7d8 gra/src gra/data`, Chromium 159).
BLOKADY: (a) K4 niespełnione: repin-ui3b EXIT 1 w dwóch niezależnych biegach, przyczyna `ng-k4-ziemia` #0 nieustalona; (b) bramka i18n `check-new-code-en` ma 2 trafienia w nowym kodzie, raport Operatora r2 podaje 0; (c) zarzut 5 z rundy 1 (blokada `auto_build_enabled`) nadal DO DECYZJI CZŁOWIEKA.
RUNDY: 2/5
NASTĘPNY KROK: Operator r3 (ten sam ID, ta sama gałąź) usuwa defekty 1–4 poniżej; potem Evaluator r3 i Final Control. Przy nieustalonej przyczynie różnicy, która jest decyzją produktową, właściwym wyjściem jest DECISION_REQUIRED (nie zielony wynik z wyjątkiem).
DEPLOY/PUSH: NIE WYKONANO

## Pomiar Evaluatora (commit 0070bd96d)

| Bramka | Wynik | Porównanie z raportami |
|---|---|---|
| `run-repin-ui3b` bieg 1 (`--dump-diffs`, `--png-dir`) | EXIT 1; `zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0`; `NIEOCZEKIWANA ng-k4-ziemia DOM #0 @1275` (web `landFractionPercent":20`, port `landFractionPercent":50`); `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 webVectorsSha256=08e0c960…`; real 2m37s, user 21s | zgodne z 14-operator-r2 |
| `run-repin-ui3b` bieg 2 | EXIT 1, identyczny wynik i hash | K4 wymaga 3 biegów pod rząd z EXIT 0; nie osiągnięte, bieg 3 pominięty (wynik już rozstrzygnięty) |
| `mutate` kolor (ad hoc, `--kinds ng`) `.civ-newgame .arr` `color:var(--gold)`→`var(--bd-mid)` | EXIT 1, `nieoczekiwanych=31`, `nieaktualnych=28` (zakres ng); przywrócono, `git diff -- src` czysty | K5 (kolor) potwierdzone |
| `node --test tools/dom-harness/*.test.mjs` | 29/29 pass, EXIT 0 | zgodne z 14 |
| `npm run typecheck` / `typecheck:harness` | EXIT 0 / EXIT 0 | zgodne |
| `npm run check` | EXIT 0 (verify-repin-ui3 `niezgodnych=0`, r4 `niezgodnych=0`, port `bez_wpisu=0`) | 14 nie uruchamiał |
| `npm run test:i18n` | EXIT 0 | 14 nie uruchamiał |
| `harness:repin-ui2c` (pin 9b019a7d8) | EXIT 0, `różnic=0`, sha e8441162… | zgodne z 10 i 12 |
| `harness:repin-ui3d` (pin 9b019a7d8) | EXIT 0, `różnic=0`, asercje 40/40 | 14 nie uruchamiał |
| `harness:repin-ui3c` (web: istniejący `fc-r3-web86u3`) | EXIT 0, `różnic=0`, `PIX_różnych=0`, asercje 14/14 | 14 nie uruchamiał |
| `harness:newgame` (pin 86d510c66) | EXIT 0, `oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0` | 14 nie uruchamiał |
| `harness:i18n` | EXIT 0, `WYNIK: PASS` | 14 nie uruchamiał |
| `git diff --check 372845a3b HEAD` | EXIT 0 | zgodne |
| `tools/i18n/check-new-code-en.mjs --base 372845a3b` | EXIT 0 (tryb warn), ale `new-code-en: 2 hit(s); 108 in-scope added line(s) in 5 file(s)` | 14 podaje `0 hit(s)`: NIEZGODNE (defekt 2) |

Uwagi do pomiaru: bramki ui2c/ui3c/ui3d/newgame/i18n wykonano na stanie HEAD; src/ i gra/ są identyczne z bazą, a zmieniony kod narzędzi nie jest importowany przez te harnessy (wyjątek: `pix-text-divergence.mjs` importuje tylko run-repin-ui3b.mjs i jego test). Bazy 372845a3b nie uruchamiano osobno. Pełne 27 mutantów `mutate-repin-ui3b` nie zostało ponownie zmierzone (ok. 1 h); K5 sprawdzono przez mutację kolorową oraz przez raport Operatora r2 (N3, Z4, N2 wykryte, N1 i N4 przeżyły).

## Ocena kryteriów końca (dispatch)

- K1 (tabela 37 różnic z przyczyną i dowodem; suma): CZĘŚCIOWO. Baza ma 39 wpisów, wszystkie dopasowane ściśle (39/39, nieaktualnych 0); plus 1 nieoczekiwana = 40 zaobserwowanych, suma zgodna. Przyczyna `ng-k4-ziemia` #0 napisana wprost jako NIEUSTALONA i nie wpisana na listę wyjątków (zgodnie z K1). Tabela w 10-operator-r1.md nadal ma 37 wierszy (zawiera wpis ASYNC usunięty w obronie); w 14-operator-r2.md brak aktualnej tabeli (defekt 3).
- K2 (przyczyna 2): brak wpisów w kategorii; brak zmian w `src/`. Zgodne.
- K3 (przyczyna 1 na istniejącym mechanizmie; przyczyna 3 naprawa pomiaru): mechanizm wpisów z tematem R-CLAUDE-HARNESS-NEWGAME-B-20261220 obecny; brak wpisów przyczyny 3. Zgodne.
- K4 (zielono na bazie, 0 nieopisanych, kod 0, trzy przebiegi pod rząd): NIE SPEŁNIONE. EXIT 1 w dwóch niezależnych biegach; jedna nieopisana różnica.
- K5 (mutacja tekstu, koloru i wymiaru daje czerwony wynik): SPEŁNIONE. Tekst: N3, Z4 (raport Operatora r2); wymiar: N2 (raport); kolor: mutacja Evaluatora daje EXIT 1 z 31 nowymi różnicami. Zaznaczenie: N1 i N4 (parametry startu) przeżywają; udokumentowane w `purpose` jako ograniczenie pokrycia.
- K6 (bramki bez pogorszenia): SPEŁNIONE dla wszystkich wymienionych w dispatchu, z wyjątkiem `check-new-code-en` (defekt 2, tryb warn, EXIT 0).
- K7: poza zakresem Evaluatora.

## Ustalenia

1. [K4, GOAL — ważne] `ng-k4-ziemia` #0 nadal czerwieni run. Wynik EXIT 1 w dwóch biegach (oba: `zaobserwowano=40 dopasowano=39 nieoczekiwanych=1`). Różnica: po zmianie typu świata na „ziemia” web zapisuje `landFractionPercent":20`, port `":50` w prefs `civ-newgame-prefs-v1`. Kod: `src-tauri/frontend-v2/src/ui/newGameFlow.ts:1791-1794` (`resetAdvLandOnWorldTypeChange()` potem `markNewGamePrefsDirtyAndSave()`), przeliczenie `syncAdvLandFromWorldType()` w `renderSettStep` (~l.2150) i po asynchronicznym prepare (~l.2536). Oczekiwana poprawka: ustalić przyczynę pomiarem wartości udziału lądu w pamięci w chwili zapisu prefs (w kopii, bez commita) i sklasyfikować wg (1)–(4) z dowodem. Jeśli to niezamierzone odstępstwo portu (przyczyna 2): poprawić `src/ui/newGameFlow.ts` w miejscu wskazanym przez pomiar, z uzasadnieniem w K2. Jeśli to decyzja produktowa: DECISION_REQUIRED, nie wpis na liście wyjątków przy czerwonym wyniku. Po tym run ma dać EXIT 0 w trzech biegach pod rząd.

2. [bramka check-new-code-en — ważne] Raport 14-operator-r2.md (tabela „Testy i bramki”) podaje `0 hit(s), 60 dodanych linii w 4 plikach`. Pomiar Evaluatora na 0070bd96d: `new-code-en: 2 hit(s); 108 in-scope added line(s) in 5 file(s)`. Trafienia w nowym kodzie: `src-tauri/frontend-v2/tools/dom-harness/mutate-repin-ui3b.mjs:113` (`rozbieżności=`) i `:158` (`zniknęły=`). Oczekiwana poprawka: zastąpić te literały angielskimi (np. `differences=`, `removed=`, `vs baseline: new=…`), ponownie uruchomić `node tools/i18n/check-new-code-en.mjs --base 372845a3b131f4e74d55e2bd1ce5ba11034c22d6` (0 hit(s)) i poprawić liczby w raporcie. Uwaga: w raporcie 14 zdanie „Nowe komunikaty konsoli są po polsku” jest sprzeczne z regułą „komentarze i nowy kod po angielsku”; jeśli reguła ma obowiązywać także dla literałów, zmienić.

3. [K1, raportowanie — nit] Brak aktualnej tabeli K1 w rundzie 2. Oczekiwana poprawka: w raporcie Operatora r3 podać tabelę per kategoria: NOT_IMPLEMENTED_DISABLED 9, RUST_START_STEP 21, PIX_DERIVED 6, PIX_TEXT_DIVERGENCE 3 (= 39 dopasowanych) + 1 nieoczekiwana (`ng-k4-ziemia` #0) = 40 zaobserwowanych, z odwołaniem do `--dump-diffs`. Tabela w 10-operator-r1.md (37 wierszy) jest historyczna; nie nadpisywać jej, lecz oznaczyć jako stan rundy 1.

4. [dokument bazy, nit] `src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json`, pole `purpose` (linia 5): „driver … nigdy „Utwórz grę w silniku”” — etykieta w kodzie to „Utwórz grę” (`src/ui/newGameFlow.ts:2447`, klucz `ng-create-session`, `locales/pl/newgame.ftl`). Obrona poprawiła to w `categories.RUST_START_STEP`, ale nie w `purpose`. Oczekiwana poprawka: zmienić na „Utwórz grę” w `purpose`.

5. [pokrycie, notatka — bez blokady K5] Mutanty N1 (`mutate-repin-ui3b.mjs` #15) i N4 (#18) przeżywają: driver nie klika startu, więc parametry `onStart` (w tym `autoBuildEnabled`) nie wchodzą do porównania. Udokumentowane w `purpose` i w 12/14. Cel „nowa różnica od razu czerwieni wynik” nie obejmuje więc parametrów startu. Oczekiwana decyzja: zaakceptować jako jawne ograniczenie z osobnym tematem (już zaproponowanym) albo wpisać do listy DECISION_REQUIRED. Nie wymaga poprawki w tym temacie, jeśli zostanie jawnie zaakceptowane.

6. [poza zakresem, do zgłoszenia] `src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json` l.12–13 ma ten sam błędny cytat „Utwórz grę w silniku”. Nie zmieniać w tym temacie; zgłosić w temacie harness:newgame.

## Nie zmienione przez Evaluatora

Brak commitów i pushy. Worktree `eval-5-REPIN-UI3B-37-20261224-r2` (detach na 0070bd96d) usunięty po ocenie. Logi biegów w scratchpadzie: `/tmp/claude-0/s/978716030049/scratchpad/eval-r2-out/`.

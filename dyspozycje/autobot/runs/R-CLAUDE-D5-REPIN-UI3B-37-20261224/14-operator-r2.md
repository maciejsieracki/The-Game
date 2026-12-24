# 14-operator-r2 — R-CLAUDE-D5-REPIN-UI3B-37-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-REPIN-UI3B-37-20261224 (runda 2/5)
GOAL: repin-ui3b kończy się zielono na bazie, a każda pozostała różnica jest jawnie wpisana z przyczyną, więc nowa różnica od razu czerwieni wynik.
ZMIANY/COMMIT: baza 7b85faf3a (gałąź claude-wip/d5-repin-ui3b). Commit operatora r2: SHA w polu `commit` wyniku. Zmienione pliki (allowlista `src-tauri/frontend-v2/tools/**` i `runs/<ID>/`):
- `src-tauri/frontend-v2/tools/dom-harness/expected-repin-ui3b-diffs.json` (poprawki 1 i 3: `categories.RUST_START_STEP` desc/ref, `categories.ASYNC_QUERY_DEFAULT` desc/ref);
- `src-tauri/frontend-v2/tools/dom-harness/mutate-repin-ui3b.mjs` (poprawka 2: reguła wykrycia mutanta, bazy per rodzaj, nagłówek);
- `runs/<ID>/14-operator-r2.md` (ten raport).
Bez zmian w `src/`, `gra/`, Rust, locales, workflow. Plik `11-evaluator-r1.md` (untracked, z rundy 1) nie jest częścią commita.
TESTY: patrz „Testy i bramki” niżej.
BLOKADY: (a) przyczyna `ng-k4-ziemia` #0 nieustalona — wynik repin-ui3b pozostaje czerwony (EXIT 1, 1 nieoczekiwana różnica), K4 nie jest spełnione; (b) zarzut 5 z rundy 1 (blokada `auto_build_enabled`) — DO DECYZJI CZŁOWIEKA, nie zmieniano; (c) `expected-newgame-diffs.json` l.12–13 (baza harness:newgame) ma ten sam błędny cytat „Utwórz grę w silniku” — poza zakresem tematu, odnotowane, nie zmieniano.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2 (ten sam ID, ta sama gałąź) ocenia poprawki 1–5 i powtarza bramki K6 z tabeli poniżej; Final Control po Evaluatorze.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na ustalenia Final Control (runda 1)

1. NAPRAWIONE. `expected-repin-ui3b-diffs.json` l.13 (desc) i l.14 (ref), kategoria RUST_START_STEP: cytat „Utwórz grę w silniku” zamieniony na „Utwórz grę”. Dowód w kodzie: `src/ui/newGameFlow.ts` l.2447 `t('ng-create-session')`; `locales/pl/newgame.ftl` l.234 `ng-create-session = Utwórz grę`. W ref wskazano klucz `ng-create-session`. Ten sam błąd jest w `expected-newgame-diffs.json` l.12 (desc) i l.13 (ref) — poza zakresem tematu, nie zmieniano; do zgłoszenia w temacie harness:newgame.

2. NAPRAWIONE. `mutate-repin-ui3b.mjs`: dotychczasowe `ok = r.status === 1` zastąpiono regułą: mutant wykryty tylko gdy zbiór identyfikatorów `NIEOCZEKIWANA` / `NIEAKTUALNY-WPIS` (bez fragmentu po ` @`) różni się od uruchomienia bez mutacji dla tego samego `--kinds`. Bazy liczone raz na rodzaj (`baselineOf`, przed zapisem mutacji). Gate (G1–G5) bez zmian: nadal `EXIT=1` + linia `DELTA <plik>`.
Dowód: N1 (#15) i N4 (#18) → `PRZEŻYŁA`, `nowe=0 zniknęły=0`, zgodnie z akapitem „Ograniczenie pokrycia” w `purpose`. Wszystkie pozostałe mutanty niegate wykryte z realnymi różnicami względem bazy (np. R6: nowe=398; E1–E3: nowe=2 każdy).

3. NAPRAWIONE. `expected-repin-ui3b-diffs.json`: desc ASYNC_QUERY_DEFAULT — zamiast „nie zmierzono wartości w pamięci” jest „Zmierzono zapisane prefs (web 20, port 50); nie zmierzono wartości udziału lądu w pamięci (stanu kontrolki i JS w chwili renderu)”. ref — `newGameFlow.ts` l.524 (komentarz „The exact Rust default is applied after the next asynchronous query snapshot arrives.” w `resetAdvLandOnWorldTypeChange`), zamiast „~l.519”. Sprawdzono `sed -n 522,526p`.

4. NAPRAWIONE (korekta odpowiedzi na zarzut 5 z `12-obrona-r1.md`, którego treści nie zmieniano). Zakresy w `newGameFlow.ts`: komentarz o ustawieniach niereprezentowanych w Rust to l.1808–1810 (dotychczas podawano 1808–1809); funkcja `unsupportedStartSetting` to l.1811–1819 (dotychczas 1811–1818). Sprawdzono `sed -n 1806,1820p`.

5. NAPRAWIONE w raporcie (w plikach nie było sformułowania „37 = baza” poza nazwą tematu). Liczba różnic na bazie wynosi 40: `zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0`. Liczba 37 była nieprawdziwa; pochodzi z nazwy tematu i z dispatchu.

## Pomiar

- Bieg pełny repin-ui3b, bez mutacji, web = `git archive 9b019a7d8 gra/src gra/data` (katalog `defense-r1-web9b` w scratchpadzie, `webVectorsSha256=08e0c960de6171b1f0c53bf2b148a557b82212fcfa1670958d535ff58fe95623`, takie samo jak w obronie r1), Chromium `HeadlessChrome/159.0.0.0`:
  `scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=1`, `BAZA-ODSTEPSTW: zaobserwowano=40 dopasowano=39 nieoczekiwanych=1 nieaktualnych=0`, `NIEOCZEKIWANA ng-k4-ziemia DOM #0`. EXIT 1 (oczekiwane: przyczyna nieustalona).
- Baza per rodzaj (bez mutacji, reguła nowej mutacji): siege 0 różnic, recruit 0, edt 0, ng 1 (`ng-k4-ziemia` #0).
- Mutation harness (`mutate-repin-ui3b.mjs`, pełny zakres 0–27, 27 mutantów): `wykrytych=25 przeżyło=2` (N1, N4). Pliki po każdej mutacji przywrócone bajtowo (skrypt sprawdza); `git status` po biegu: tylko pliki tematu.
- Czas: bieg w tle, ok. 27 min zegarowo, bez pomiaru CPU (inne tematy na tych samych rdzeniach).

## Testy i bramki

| Bramka | Wynik |
|---|---|
| `node --test tools/dom-harness/*.test.mjs` | 29/29 pass |
| `node --check tools/dom-harness/mutate-repin-ui3b.mjs` | OK |
| `npm run typecheck:harness` | EXIT 0 |
| `node tools/i18n/check-new-code-en.mjs --base 372845a3b` | EXIT 0, `0 hit(s)`, 60 dodanych linii w 4 plikach |
| `git diff --check` | EXIT 0 |
| `run-repin-ui3b` bez mutacji (pełny) | EXIT 1 (zob. „Pomiar”), 40 różnic na bazie: 39 w bazie, 1 nieoczekiwana |
| `mutate-repin-ui3b` (pełny) | EXIT 1: 25 wykrytych, 2 przeżyły (N1, N4) — celowe, zgodnie z purpose |

Nie uruchamiano w tej rundzie: `harness:repin-ui2c`, `harness:repin-ui3c`, `harness:repin-ui3d`, `harness:newgame`, `harness:i18n`, `npm run check`, `typecheck`, `test:i18n`, pełne K4 (trzy przebiegi pod rząd). Zmiany dotyczą tylko `tools/dom-harness/` (`mutate-repin-ui3b.mjs` jest CLI wywoływanym przez `package.json`; `expected-repin-ui3b-diffs.json` czyta wyłącznie `run-repin-ui3b.mjs`; żaden moduł nie importuje zmienionych plików). Bramki K6 pozostają do Evaluatora r2.

Cargo: nie uruchamiano, katalog `.target` nie powstał. Node_modules worktree nie zmieniano.

## Uwagi

- Atrybucja commita: zastosowano linię `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z systemowym przypomnieniem o atrybucji (jak w rundzie 1), a nie dosłowną linią `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Linia `Claude-Session` zgodna z dispatchem.
- Nowe komentarze w kodzie są po angielsku (`check-new-code-en`: 0 trafień). Nowe komunikaty konsoli są po polsku, jak pozostałe w pliku.
- Zarzut 2 z rundy 1 ujawnił, że poprzednie raporty mutacji (w tym `12-obrona-r1.md`) traktowały EXIT=1 jako wykrycie. Dotyczy to tylko mutantów rodzaju niegate; po poprawce wyniki mutacji są dokładnie te, które opisuje `purpose` (N1, N4 przeżywają).

DEPLOY/PUSH: NIE WYKONANO

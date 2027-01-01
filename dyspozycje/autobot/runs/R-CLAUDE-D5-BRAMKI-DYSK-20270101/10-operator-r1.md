# 10-operator-r1 — R-CLAUDE-D5-BRAMKI-DYSK-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-20270101
GOAL: Poz. 199: zużycie dysku przez bramki przed pushem (cargo target, node_modules, katalogi /tmp/civ-*): pomiar i automatyczne sprzątanie wyłącznie własnych plików.

## ZMIANY/COMMIT

Gałąź: claude-wip/d5-bdsk (worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bdsk). Baza: 18ef96b28c (dispatch). Commit: ostatni commit tej gałęzi (SHA w polu `commit` wyniku; ten raport jest dołączony do tego samego commita).

Allowlista: `tools/**`, katalog runu. Zmienione pliki:
- `tools/sprzatanie-biegu.mjs` (nowy): `createRunTracker` (mkTemp / adopt / reserve / cleanup / registered), `installAbortCleanup` (sprzątanie przy normalnym wyjściu, SIGINT i SIGTERM; kod wyjścia 128+sygnał), `measureBytes` (rozmiar drzewa bez podążania za dowiązaniami).
- `tools/sprzatanie-biegu.test.mjs` (nowy): 8 testów.
- `tools/bramki-przed-push.mjs`: `cargoTargetProvider(celCargo, makeTemp = null, tracker = createRunTracker())`; usuwa tylko katalog utworzony przez bieg (`adopt`); `installAbortCleanup` w `main`. Sygnatura zgodna wstecz, istniejący test nadal przechodzi.
- `tools/bramki-dlugie.mjs`: `installAbortCleanup(cargo)` wokół `runLongGates`.
- `tools/gpu3d-filtr.mjs`: katalog cargo tworzony przez tracker (`tracker.mkTemp('gpu3d-filtr-cargo-')`), sprzątanie w `finally` i przy przerwaniu; usunięty nieużywany import `os`, `mkdtempSync`, `rmSync`.

Zasady sprzątania (K2):
- Usuwane są wyłącznie ścieżki zarejestrowane w biegu (utworzone przez `mkTemp` albo przekazane przez `adopt`).
- `reserve(p)` nie rejestruje ścieżki, która istnieje przed biegiem; takiej ścieżki nigdy nie usuwa się.
- Brak dopasowywania po wzorcu nazwy: katalogi innych tematów w `/tmp` (`battle-*`, `civ-*`, `bramki-*` z innych biegów itd.) nie są dotykane.

Nie zmieniono: `gra/`, progów, wyników bramek, `check-new-code-en.mjs` (patrz BLOKADY), żadnych katalogów poza worktree tematu.

## TESTY

PRZED (pomiar /tmp, prefiksy narzędzi; katalogi innych tematów nie były dotykane):
- `new-code-en-*`: 60 katalogów, 159 773 805 B (≈160 MB). Większość utworzona w burście 2027-01-01 08:11:57–08:12:02, czyli poza biegami tego tematu; nie usuwano (nie są zarejestrowane przez ten bieg, K2).
- `fixtures-repro-*`: 1 katalog, 44 815 268 B (≈45 MB), pozostałość poza tym tematem; nie usuwano.
- `bramki-cargo-*`, `gpu3d-filtr-cargo-*`, `fixtures-generatory-*`, `bramki-kept-*`, `bramki-dlugie-test-*`: 0.
- Wolne miejsce na `/`: 9 081 937 920 B (≈8.46 GiB) wg df.

PO (ten sam pomiar):
- `new-code-en-*`: 60 / 159 773 805 B (bez zmian; pełny zestaw testów tego tematu nie dołożył żadnego).
- `fixtures-repro-*`: 1 / 44 815 268 B (bez zmian).
- Wszystkie prefiksy biegów: 0 nowych pozostałości.
- Wolne miejsce: 9 079 029 760 B (≈8.46 GiB); różnica 2.9 MB to ruch innych tematów na dysku współdzielonym.

Kontrole wykonane:
- `node --test tools/sprzatanie-biegu.test.mjs`: 8/8 zielone.
- `node --test tools/bramki-przed-push.test.mjs tools/bramki-dlugie.test.mjs tools/gpu3d-filtr.test.mjs tools/i18n/check-new-code-en.test.mjs tools/sprzatanie-biegu.test.mjs`: 252/252 zielone (po poprawce, patrz niżej).
- Pełny zestaw `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 936/936 zielone, exit 0.
- `git diff --check`: czysto.
- Bramka języka `tools/i18n/check-new-code-en.mjs --mode error --base 18ef96b28c --head HEAD`: `new-code-en: 0 hit(s); 0 warning(s); 264 in-scope added line(s) in 5 file(s)`.
- Kontrola negatywna (w `sprzatanie-biegu.test.mjs`): obcy katalog z innego biegu i plik istniejący przed biegiem przeżywają `cleanup()`; katalog istniejący przed `reserve` nie jest rejestrowany.
- Mutacja 1 (usuwanie wyłączone, `rmSync` pominięte): 5 testów czerwonych, 3 zielone.
- Mutacja 2 (`reserve` ignoruje istniejące ścieżki): 1 test czerwony, 7 zielonych.
- Po przywróceniu z kopii zapasowej: `cmp` identyczne, 8/8 zielone. Nie użyto `git checkout`.
- Żywy test ścieżki domyślnej: `cargoTargetProvider(null)` utworzył katalog `/tmp/bramki-cargo-*` z 4 MiB artefaktem; po `cleanup()` katalog zniknął.
- Test przerwania: proces potomny z `installAbortCleanup` dostał SIGTERM, zakończył się kodem 143 i usunął własny katalog; normalne wyjście również sprząta.

Pomiar K1 (które bramki tworzą jakie katalogi, wg kodu):
- `bramki-przed-push` i `bramki-dlugie` (bramki cargo): `CARGO_TARGET_DIR` = `bramki-cargo-*` w tmp. Sprzątanie w `finally`; przy SIGINT/SIGTERM nie było sprzątania (naprawione).
- `gpu3d-filtr` (bramka cargo lokalna): `gpu3d-filtr-cargo-*`. Sprzątanie w `finally`; przy przerwaniu nie było (naprawione).
- `tools/i18n/check-new-code-en.mjs`: `new-code-en-*` (plik diffa). Sprzątanie w `finally`; przy przerwaniu nie było (NIE naprawione, patrz BLOKADY).
- `fixtures-generatory.mjs`, `fixtures-repro.mjs`: `fixtures-*-*` w `finally` (asynchroniczne `rm`); przy przerwaniu nie było sprzątania (NIE podłączone do trackera).
- `web-compare-lokalnie.mjs`: katalog roboczy `<work>/target`, nie katalog tymczasowy; nie dotyczy.
- Testy: `ci-logi.test.mjs`, `bramki-dlugie.test.mjs`, `bramki-przed-push.test.mjs` sprzątają w `finally`/`after`; w pomiarze PO nie zostawiły pozostałości.

Uwaga o pomiarze cargo: pełny build cargo nie został uruchomiony. Wolne miejsce wynosiło ≈8.46 GiB, a dispatch zakazuje długich buildów poniżej 8 GB, dysk jest współdzielony z innymi tematami, a wynik nie był potrzebny do sprawdzenia logiki sprzątania. Ścieżkę cargo sprawdzono artefaktem 4 MiB.

## BLOKADY

1. Bramka `tools/i18n/check-new-code-en.mjs` pozostała samodzielna (bez importu `sprzatanie-biegu.mjs`). Powód: test `L1 real` w `bramki-przed-push.test.mjs` kopiuje tę bramkę samą do klona i bez tego importu gate zwracał CZERWONA (ERR_MODULE_NOT_FOUND). Pierwsza wersja z importem została cofnięta. Skutek: przerwanie tej bramki nadal zostawia katalog `new-code-en-*`. Decyzja do podjęcia w osobnym temacie: albo duplikacja 25 linii obsługi sygnałów w bramce językowej, albo kopiowanie `sprzatanie-biegu.mjs` w teście L1.
2. `fixtures-generatory.mjs` i `fixtures-repro.mjs` nie są podłączone do trackera (sprzątanie asynchroniczne, poza zakresem dispatchu "narzędzie bramek" w tym biegu). Pozostałość `fixtures-repro-*` (45 MB) nie została usunięta.
3. 60 katalogów `new-code-en-*` (160 MB) i 1 `fixtures-repro-*` (45 MB) pochodzą spoza tego biegu i nie są zarejestrowane; zgodnie z K2 nie zostały usunięte. Do ręcznego sprzątnięcia przez właściciela lub temat, który je utworzył.
4. Przy zgodności z dispatchem: "Co-Authored-By: Claude <noreply@anthropic.com>" zastąpiono linią "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>", bo systemowe wytyczne atrybucji commitów wskazują tę linię. Trailer `Claude-Session` bez zmian.

## RUNDY

1/10. Zero FAIL w tej rundzie. Wynik: PASS-WITH-NOTES (uwagi 1–4 powyżej). Kolejna runda nie jest wymagana, chyba że właściciel zdecyduje o punktach 1–2.

## NASTĘPNY KROK

Evaluator (model wg dispatchu: haiku/medium) weryfikuje K1–K3 na commicie tematu; Final Control po Evaluatorze. Integracja do wip i push należą do orkiestratora po osobnej autoryzacji.

## DEPLOY/PUSH: NIE WYKONANO

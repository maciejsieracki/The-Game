# 26-operator-r5 — R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224
GOAL: Usunąć ustalenia Final Control rundy 4 (1: komentarze PL w nowym kodzie; 2: wpis K3 dla literówki „obleczenie”; 3: nazwa testu redraw wskazująca main.ts) bez zmiany zachowania, bez zmian w Rust, gra/ i locales/pl.

ZMIANY/COMMIT: commit `9a45b3246ab5547df09c75dbd2c2488bcc76e1cd` na gałęzi `claude-wip/d5-teksty-silnik` (poprzedni HEAD `bcf5bc674`). Allowlista, 6 plików:
- `src-tauri/frontend-v2/src/ui/engineTextKeys.ts`: komentarze w liniach 2–5, 13, 16, 23, 27 przetłumaczone na angielski (ustalenie 1).
- `src-tauri/frontend-v2/src/ui/newGameFlow.ts`: komentarze w liniach 729 i 736 po angielsku (ustalenie 1).
- `src-tauri/frontend-v2/tools/dom-harness/i18n-dto-marker-entry.ts`: komentarz w liniach 27–28 po angielsku (ustalenie 1).
- `src-tauri/frontend-v2/tools/i18n-engine-values.json`: nowy klucz `k3_literowka_pl_dla_d3_d6` z wpisem dla literówki (ustalenie 2). Klucz nie jest w `matrix_reason_szablon_k3`, bo test `i18n-engine-values.test.mjs` wymaga tam dokładnie 2 szablonów z `{parametr}`.
- `src-tauri/frontend-v2/src/ui/rivalsPanel.test.mjs`: nazwa testu redraw nie zawiera już „main.ts redraw path”; pokrycie wiringu daje `harness:i18n` (appWiring rivals-redraw) (NIT 3).
- `src-tauri/frontend-v2/tools/repin-ui3-manifest.json`: SHA i rozmiar portu `src/ui/newGameFlow.ts` (po odwróceniu nakładki i18n: `3bad4a48…` / 139701 B, wcześniej `aebe3add…` / 139709 B) oraz dwa wyjątki `onlyPort` zgodne z nowymi komentarzami. Konsekwencja zmiany komentarzy: bez tego `npm run check` i `node --test` (`verify-repin-ui3-copies.test.mjs:97`) są czerwone.

Zmiana zachowania: brak. Zmieniono tylko komentarze, nazwę testu, dane JSON nieczytane przez UI oraz manifest. Brak zmian w Rust, `gra/`, `locales/pl`, `WERSJE.md`, `sld-overwrite-1`, `bmhd-technologia`. Nic nie wypchnięto.

Ustalenie 2, szczegóły: `data-matrix-param-walka_atak_obleczenie` (`locales/en/data.ftl:231`) i `data-matrix-param-walka_obrona_obleczenie` (`:250`). PL zawiera „obleczenie” zamiast „oblężenie”; PL nie poprawiony. Źródło PL: zrzut katalogu Rust (`cells[].paramLabel`). Identyfikatory parametrów: `rust-port/engine/data/civ-matrix.json:43,85`, `rust-port/engine/data/derived/civ-matrix-semantic.json:114,196`. Identyfikator domeny „obleczenie” (`rust-port/engine/src/domain/civ_bonuses.rs:34` CAT_OBLEZENIE, `:60` CEL_OBLEZENIE) jest kluczem danych, nie tekstem dla gracza, więc się go nie rusza.

Pozostałe trafienia `check-new-code-en` (tryb warn): `rivalsPanel.ts:10` i `rivalsPanel.test.mjs:3` to cytaty danych PL („Sparta · Grecy · miasto-państwo”). Zgodnie z ustaleniem FC zostają.

TESTY (na commicie `9a45b3246`, w worktree tematu; bez cargo, bo nie ma zmian w Rust, więc `CARGO_TARGET_DIR` nie był tworzony):
- `node --test` (src-tauri/frontend-v2): exit 0, 501/501 pass, 0 fail. Przed poprawką manifestu: 500/501, jedna czerwona kopia (`verify-repin-ui3-copies.test.mjs:97`), ta sama przyczyna co w `check`.
- `npm run check`: exit 0 (po poprawce manifestu; przed: exit 1, SHA `newGameFlow.ts`).
- `npm run test:i18n`: exit 0.
- `npm run typecheck`: exit 0. `npm run typecheck:harness`: exit 0.
- `npm run harness:i18n`: exit 0, WYNIK: PASS.
- `npm run harness:newgame`: exit 0.
- `npm run harness:mapa-duza`: exit 0, consoleErrors 0.
- `harness:repin-ui2c --web-dir <pin 9b019a7d8>`: exit 0, różnic=0. Pin wyeksportowany przez `git archive 9b019a7d8 gra` do scratchpadu (tylko odczyt); katalog usunięty po bramkach.
- `harness:repin-ui3b --web-dir <pin 9b019a7d8>`: exit 1, różnic=37. Liczba jak w bazie 8db48a40 i w rundzie 4 (wg FC). Zbioru 37 nie porównano ponownie z bazą w tej rundzie. Zmiany wykonawcze w `src/` to wyłącznie komentarze i nazwa testu, więc renderowanie się nie zmienia. To ograniczenie pomiaru, nie wynik.
- `harness:repin-ui3c --web-dir …`: exit 0, różnic=0. `harness:repin-ui3d --web-dir …`: exit 0, różnic=0.
- `node tools/i18n/check-new-code-en.mjs --base 8db48a40c5a2de63f953cc5d46dc8e952f5bee38` (HEAD commita): exit 0, mode=warn, 51 trafień = 49 literałów PL w testach i danych (dopuszczalne, jak w rundzie 4) + 2 cytaty danych (`rivalsPanel.ts:10`, `rivalsPanel.test.mjs:3`). Komentarzy w nowym kodzie po polsku, poza cytatami danych: 0.
- `git diff --check HEAD~1 HEAD`: czysto.

BLOKADY:
- K7 (przebieg CI po pushu) nie jest mierzalny lokalnie. Wymaga pusha, którego agenci nie wykonują.
- `harness:repin-ui2c` bez `--web-dir` (lub z lokalnym origin/main) kończy się exit 2. Dotyczy wywołania bez argumentu, nie bramki tematu. Według FC w rundzie 4 jest to ten sam stan w bazie.
- Trailer `Co-Authored-By` w commicie: użyto linii z konfiguracji atrybucji sesji (`Claude Haiku 5.5 <noreply@anthropic.com>`), a nie literalnej linii z dispatchu (`Claude <noreply@anthropic.com>`). Jeśli dispatch ma pierwszeństwo, wymagana jest poprawka commita (amend, bez push). Nie wykonano.
- Raport tej rundy (`26-operator-r5.md`) oraz pliki 23–25 (rundy 4) pozostają niezacommitowane. Commit obejmuje tylko kod, komentarze, dane i manifest.

RUNDY: 5/5 (ostatnia). Ostatni werdykt: FC rundy 4 PASS-WITH-NOTES (ustalenia 1–3 naprawione w tej rundzie). Decyzja wymagana: nie.

NASTĘPNY KROK: Evaluator i Final Control (runda 5) na commicie `9a45b3246ab5547df09c75dbd2c2488bcc76e1cd`. Integracja przez orkiestratora dopiero po Final Control.

DEPLOY/PUSH: NIE WYKONANO

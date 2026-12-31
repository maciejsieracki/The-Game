# 24-obrona-r4 — R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę.
ZMIANY/COMMIT: commit Obrony r4 na gałęzi claude-wip/d5-resztki-46 (SHA w polu commit wyniku), baza wip e5fad4d3f (dopisek działu 2026-12-30). Zmienione pliki (add konkretnych plików, bez git add -A):
- locales/en/ui-cards2.ftl: bar-epoka „Era” → „Era:” (zarzut 1, :4)
- locales/en/ui-city2.ftl: k05b-karty-epoka „Era” → „Era:” (zarzut 2, :91)
- src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs: sekcja R4 (zarzut 5): SITES = pełna lista miejsc z tabeli w 22-operator-r4.md, source pin + wynik EN i PL, strażnik src/ui (esc() wliczone, ttvw-epoka na liście), mutacje czerwone
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/22-operator-r4.md: korekta raportu (zarzut 4)
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/24-obrona-r4.md: ten raport
Już w HEAD (przed Obroną r4, zgodne z dopiskiem działu pkt 1, nie zmieniano): technologyAdapter.ts:369 używa tar-epoka-podtytul; locales/en/ui-cards2.ftl:117–118 (tar-epoka = „Era”, tar-epoka-podtytul = „Era:”); locales/pl/ui-cards2.ftl:117–118 (oba „Epoka”).
Niezapisane zmiany przerwanej Obrony r4 przejrzane: cofnięto tar-epoka-podtytul → tar-epoka w technologyAdapter.ts i w ui-cards2.ftl (EN i PL) do stanu HEAD, bo to sprzeczne z dopiskiem działu (pkt 1). Zachowano bar-epoka, k05b-karty-epoka, przepisany test, poprawiony 22-operator-r4.md. Kopia niezapisanych zmian przed cofnięciem: scratchpad obrona-r4-bak/uncommitted-before-fix.diff.
Brak zmian w gra/ i WERSJE.md. Nie wykonano push, merge ani PR.

TESTY: wszystkie wyniki po korekcie (stan roboczy = commit Obrony r4).

Odpowiedzi na zarzuty (kolejne numery = zarzuty z 23-evaluator-r4.md):
- 1. PRZYJMUJĘ: bar-epoka EN „Era:” (locales/en/ui-cards2.ftl:4). Dowód: test „R4: every listed era-name site reads…” dla bar-epoka: EN „Era: Bronze”, PL „Epoka Brąz” (zielony); mutacja bar-epoka = „Era” → 2 testy czerwone. buildingAdapter.ts:336 składa `${tx('bar-epoka')} ${epochLabelNum(…)}` → „Era: Bronze”; fallback buildingAdapter.ts:91 → „Era: 4”.
- 2. PRZYJMUJĘ (klucz), toLowerCase ZOSTAJE wg dopisku działu pkt 2: k05b-karty-epoka EN „Era:” (locales/en/ui-city2.ftl:91). Kod k05b-karty.ts:176 bez zmian (`.toLowerCase()` na epochLabelNum). Test opisuje to w sekcji „R4: the k05b-karty era line is uppercase on screen”: web cityPanel.ts:7305 (pin 07d2fbd72, repin-r4) i :7201 (pin 9b019a7d8, repin-ui3) składają `Epoka ${…toLowerCase()}`; CSS text-transform:uppercase: port k02-styles.ts:801, web cityPanel.ts:2891 (07d2fbd72) / :2808 (9b019a7d8). Na ekranie ERA: BRONZE / EPOKA BRĄZ; DOM „Era: bronze” (test zielony; mutacja k05b-karty-epoka = „Era” → 3 czerwone).
- 3. PRZYJMUJĘ: moja poprzednia korekta (usunięcie tar-epoka-podtytul) była błędna wobec dopisku działu z 2026-12-30 pkt 1. Przywrócono: technologyAdapter.ts:369 `tx('tar-epoka-podtytul')` („Era: Bronze” EN, „Epoka Brąz” PL), tar-epoka (:347, etykieta komórki) „Era” EN / „Epoka” PL. Dowód: test „R4: tech grid label (tar-epoka, "Era") and tech subtitle (tar-epoka-podtytul, "Era:") are separate keys” zielony; mutacja subtitle → tar-epoka: 3 czerwone. Plik technologyAdapter.ts jest w allowliście po rozszerzeniu działu; zmiana wobec commita Operatora r4: brak (już w HEAD). Wpis 22-operator-r4.md poprawiony.
- 4. PRZYJMUJĘ: 22-operator-r4.md, sekcja 1: pełna lista 9 wywołań składania (tdne-epoka ×3, ttvw-epoka, tar-epoka-podtytul, iar-epoka, war-epoka, bar-epoka, k04b-stock-epoka, k05b-karty-epoka); usunięto „Allowlista zachowana” i „buildingAdapter.ts:336 nie składa nazwy epoki”. Dowód: grep w src/ui (`tx|t|i18nT('…epoka…')} ${`) z numerami linii w tabeli.
- 5. PRZYJMUJĘ: test przepisany. SITES: 7 kluczy + tdne-epoka (3 miejsca) + ttvw-epoka (T1); dla każdego: source pin (regex na linię kodu) i złożony wynik EN/PL (`en(key) + ' ' + name`, z tą samą funkcją val-bronze, z toLowerCase tam, gdzie kod ma toLowerCase). Strażnik źródła: NAME rozszerzony o `esc(`, więc wykrywa też techTreeView.ts:615; każda kompozycja „tx(epoka-key)} ${nazwa}” w src/ui musi być na liście albo w GUARD_EXCEPTIONS (spr-epoka, sciencePicker.ts:938, SVG „ERA BRONZE”); etykieta EN każdego klucza listy kończy się dwukropkiem; literalne „Era ” przed nazwą zabronione w src/ui. Dowód: 24/24 zielone; mutacje (każda na kopii pliku, przywrócona): bar-epoka „Era” → 2 czerwone; k05b-karty-epoka „Era” → 3 czerwone; subtitle na tar-epoka → 3 czerwone; tdne-epoka „Era” → 2 czerwone. Po przywróceniu 24/24.

BRAMKI (po korekcie, wykonane w worktree; katalog target cargo usunięty):
- npm run typecheck: EXIT 0. npm run typecheck:harness: EXIT 0.
- npm run check: EXIT 0 (verify-port-completeness: src=298, z_odpowiednikiem_w_webie=123, bez_wpisu=0, wyjątków=1; verify-repin-r4-exclusions: plików=33, wyłączeń=2296, niezgodnych=0; verify-repin-ui3-copies: zielony).
- npm run test:i18n: EXIT 0.
- npm run harness:i18n: EXIT 0, WYNIK: PASS.
- npm run harness:i18n:mutate: EXIT 0 (M31 i M32 czerwone, zgodnie z oczekiwaniem).
- Wszystkie *.test.mjs z src/ i tools/ (85 plików, bez check-frontend-ci-paths) uruchomione jednym `node --test`: tests 803, pass 801, skipped 1, fail 1. Jedyna porażka: src/main.newgame-error.test.mjs — SIGKILL po 216 s („the kernel killed at least one process for lack of memory”; limit pamięci wspólny z innymi procesami). Ten sam plik uruchomiony osobno: pass 21, fail 0. Nie jest to defekt testu; nie zmieniano go.
- Test pliku resztki-46 po ostatniej edycji: 24/24 pass.
- Repin (web = git archive 9b019a7d8 gra/src gra/data, pin repin-ui3 z web-pins.tsv; ten sam pin, którego używa harness): run-repin-ui3b EXIT 0 (scen=173, kroków=1049, asercji pokrycia 55/55, błędów strony=0, różnic=0; surowy wiersz „ng” 30 różnic — znany rozjazd z FC r3, bez związku z kluczami epok). run-repin-ui2e EXIT 0 (wektorów=183, różnic=0). run-repin-ui2c EXIT 0 (wektorów=752, różnic=0). run-repin-ui3c EXIT 0 (przypadków=696, różnic=0). run-repin-ui3d EXIT 0 (scen 10×2, asercji 40/40, różnic=0).
- Pin 07d2fbd72 (repin-r4-07d2fbd7, używany przez verify-repin-r4-exclusions i w dispatchu) — cytaty z gra/ sprawdzone w tym pinie (cityPanel.ts:7305, CSS :2891).
- tools/i18n/check-new-code-en.mjs --mode error --base e5fad4d3f (z korzenia repo): EXIT 0, 0 trafień, 5 ostrzeżeń nieblokujących (k05b-jednostki.ts:130, :131, :134; i18n-resztki-46.test.mjs:59, :60 — „jednostk”, bez zmiany, jak w korekcie Operatora).
- cargo test --locked --all-targets w rust-port/i18n (CARGO_TARGET_DIR prywatny w worktree, CARGO_INCREMENTAL=0): EXIT 0, 6 passed. Katalog target usunięty po bramce.
- git diff --check (zakres e5fad4d3f dla plików śledzonych w tej rundzie i względem HEAD): EXIT 0.
- Nie uruchamiano: bramki tylko CI (bridge-contract-cjs, frontend-v2.yml/Playwright, tauri-*, msrv), natywnej aplikacji Tauri, `node tools/bramki-przed-push.mjs --pelne` jako jednej całości (poszczególne bramki z tej listy uruchomiono osobno).

BLOKADY: brak nowych. Do decyzji FC (nie blokuje GOAL): residuum z sekcji 4 raportu Operatora (buildModeHud.ts:557 bmhd-epoka „era”; sciencePicker.ts:938 SVG ERA; liczby zamiast nazw w k07a/k03/k08e) — poza zakresem składania nazwy epoki, bez zmian.

NOTATKI:
- Commit Obrony r4 ma trailery zgodnie z systemowym przypisaniem tej sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>), a nie z linią „Claude <noreply@anthropic.com>” z dispatchu. Decyzja: przypisanie systemowe ma pierwszeństwo nad tekstem dispatchu; zmiana do uzgodnienia, jeśli dział chce dokładnie linii z dispatchu.
- Dwa piny webu są w gałęzi świadomie: repin-ui3 = 9b019a7d8 (harness repin), repin-r4 = 07d2fbd7 (r4-exclusions, cytaty dispatchu). Różnią się w 191 plikach gra/; cytaty w tekstach są podawane z oboma numerami linii.
- Dwukropek w EN jest składany przez kod w miejscach z nazwą epoki; etykiety bez nazwy („Era” w siatce drzewka) są bez dwukropka. Forma samodzielna „X Age” bez zmian (ttvw-braz).

RUNDY: 4/5 (Obrona r4; po tej rundzie zużyte 4 z 5, runda 5 jest ostatnia)

NASTĘPNY KROK: Evaluator r5 (ten sam TEMAT, to samo ID, runda 5/5 po tej obronie), następnie Final Control. Gdy Evaluator r5 odrzuci — LIMIT-5-EXCEEDED z decyzją wymaganą.

DEPLOY/PUSH: NIE WYKONANO

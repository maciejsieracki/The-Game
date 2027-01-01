# 32-obrona-r6 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) wpięte w CI po EXIT 0 z jawną tabelą odstępstw, mutacje czerwieni, wskazanie plik:linia. Runda 6: odpowiedź na zarzuty Evaluatora 31-evaluator-r6.md (ustalenia 1–3).
ZMIANY/COMMIT: Commit obrony r6 na gałęzi claude-wip/d5-hkb (nowy commit ponad d7475923ee, bez przepisywania historii; SHA w polu `commit`). Allowlista: `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231/26-operator-r5.md` (usunięcie końcowych spacji w linii 7) oraz ten raport `32-obrona-r6.md`. Zmiany w `src-tauri/frontend-v2/tools/**`, `.github/workflows/frontend-v2.yml`, `src/`, `locales/`, `package.json` i `gra/`: brak.

## Odpowiedzi na zarzuty

1. ODRZUCAM — zarzut opiera się na pomyłce w odczycie kroku CI. Topic harnessy NIE są w kroku „K-series harnesses (jsdom, pin-manifest)”, który zaczyna się w `.github/workflows/frontend-v2.yml:202` i uruchamia tylko `run-k03`, `run-k02-breakdown`, `run-k02-units`, `run-k04-units`, `run-k04-units-b2` z pinem `pin-manifest` = edb8fb56 (linia 208). Harnessy tematu są w kroku „K-series harnesses B (jsdom, pin repin-ui3-9b019a7d)”, `frontend-v2.yml:224`, którego pin to `web-pins.sh sha repin-ui3-9b019a7d` (linia 230) = 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (`.github/scripts/web-pins.tsv`). Linie 252–255 w tym kroku: `run-k07b-units`, `run-k08d-handel-pin`, `run-k08e-pin`, `run-k08d-wealth-pin`. Ewaluator zrepliował komendy kroku B z `--pin-dir` na edb8fb56, dlatego wyszły rc 2 i 1 (zarzut dotyczy więc jego reprodukcji, nie CI).
   Dowód (pin 9b019a7d8 przez `git archive gra/src gra/data`, katalog poza repo, wszystkie komendy kroku B z `--pin-dir` tam, gdzie krok je podaje; `NODE_OPTIONS` jak w CI, bez `READ_PROBE`):
   - run-k08a-units EXIT 0; run-k08c-wiring EXIT 0; run-k08c-podzial-pin EXIT 0; run-k08d-wiring EXIT 0; run-k08e-wiring EXIT 0; run-k09a-deps EXIT 0; run-k09a-wiring EXIT 0; run-k09b-wiring EXIT 0;
   - run-k06a-units EXIT 0; run-k08b-rail EXIT 0; run-k08b-title EXIT 0; run-k08b-title-pin EXIT 0; run-k08d-religia-pin EXIT 0; run-k06a-wiring EXIT 0; run-k07a-units EXIT 0; run-k06b-units EXIT 0;
   - run-k07b-units EXIT 0; run-k08d-handel-pin EXIT 0; run-k08e-pin EXIT 0; run-k08d-wealth-pin EXIT 0; run-k09a-pin EXIT 0; run-k08c-praca-pin EXIT 0.
   Czerwone harnessy z listy zarzutu (k08c-wiring, k08b-*, k06b-units, k07a-units itd.) są zielone na 9b019a7d8, co potwierdza, że krok B jest na właściwym pinie. Zmiana pinu na edb8fb56 byłaby błędem, bo harnessy tematu nie były mierzone na tym pinie. Plik wejściowy kroku pin-manifest (linie 202–217) nie był zmieniany.

2. ODRZUCAM (nie blokuje; zatwierdzenie należy do Final Control) — etykieta „Równowaga W” jest tą samą nazwą z kodu co `rownowaga(W)`, o którą chodzi w poz. 44:
   - pin `gra/src/ui/cityPanel.ts:5013`: `gridDetailRow(g3, 'Równowaga W', ...)` — etykieta karty;
   - pin `gra/src/ui/cityPanel.ts:5018`: `'Koszt utrzymania = rownowaga(W) × pieniądz brutto miasta tej tury.'` — ta sama nazwa funkcji/zmiennej `W` z kodu, zapisana przy etykiecie bez nawiasów;
   - decyzja właściciela `dyspozycje/rust-port/REJESTR-RUST.md:4233` (2026-12-23, D5-41 → D5-44, wariant B): „103 teksty widoczne dla gracza z nazwami z kodu dostają zwykłe słowa zamiast tych nazw”;
   - dispatch r6 (`00-dispatch.md`, dopisek r6) wprost wymienia „rownowaga(W)” jako przykład wariantu B, który ma dostać wpis w `tools/i18n-web-divergence.json`.
   Wpis `k08d-wealth-rownowaga-w` (reason z odniesieniem do decyzji) obejmuje wyłącznie tę jedną etykietę. Nie rozszerza odstępstwa na inne różnice.

3. PRZYJMUJĘ — trailing whitespace usunięto w `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231/26-operator-r5.md:7` (`sed -i 's/[[:space:]]*$//'` na tym pliku; `git diff --stat`: 1 insertion, 1 deletion). Dowód: `git diff --check` w worktree = EXIT 0 (przed poprawką: `26-operator-r5.md:7: trailing whitespace.`).

## TESTY (po zmianach, worktree d7475923ee + commit obrony)
- Wszystkie 22 komendy kroku K-series B z pinem 9b019a7d8: EXIT 0 (lista w odpowiedzi 1).
- `node --test tools/*.test.mjs` w `src-tauri/frontend-v2`: tests 227, pass 222, fail 0, skipped 5, EXIT 0.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0 (plik workflow nie zmieniony w tej rundzie).
- `git diff --check` (worktree): EXIT 0.
- Nie uruchamiano cargo ani Tauri (brak potrzeby, zakres to skrypty harnessów i raport). Nie tworzono `.target`, nic do usunięcia. `npm run build/dev` w `gra/`: nie uruchamiano. `gra/`: nietknięte.
- Nie uruchamiano `npm run check` ponownie w tej rundzie: zmiana kodu w rundzie 6 to tylko spacje w raporcie; wynik `npm run check` z operator-r6 (EXIT 0) pozostaje aktualny.

## BLOKADY / NOTATKI DLA FINAL CONTROL
1. Trailery commitu: dispatch wskazuje `Co-Authored-By: Claude <noreply@anthropic.com>`. Obowiązująca w tej sesji atrybucja (system) to `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano atrybucję systemową, z linią `Claude-Session:` z dispatchu. Do potwierdzenia przez orkiestratora.
2. Bramka `verify-repin-ui2-copies` → `KBLOK CONTENT k08d/wealth` (`tools/dom-harness/verify-k08d-copies.mjs`) i usunięcie trzech podstawień w `k08d-subs.mjs` (opisane w operator-r6): zostają do potwierdzenia przez Final Control. `npm run check` z operator-r6 EXIT 0.
3. Nie wystawiono READY_FOR_DEPLOY. Nie pushowano, nie tworzono PR, nie mergowano.

RUNDY: 6/10 (ta obrona = runda 6; pozostało 4)
NASTĘPNY KROK: Evaluator r7 (ten sam ID, ta sama gałąź) potwierdza odpowiedzi 1–3 i wynik bramek B-step na 9b019a7d8; potem Final Control. Orkiestrator integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO

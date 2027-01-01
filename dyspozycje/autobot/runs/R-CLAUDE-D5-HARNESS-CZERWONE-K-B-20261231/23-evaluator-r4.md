# 23-evaluator-r4 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness wpięte w CI po EXIT 0 z jawną tabelą odstępstw, mutacje czerwieni, wskazanie plik:linia. Ocenione: commit 9aa3fc16257d814fb0026fa2a32337c1b3562515 (branch claude-wip/d5-hkb, runda 4).
ZMIANY/COMMIT: Commit 9aa3fc1625 (baza 741eb94f04). Zakres diffu względem bazy: 19 plików, +675/−23. Wszystkie w allowlist (src-tauri/frontend-v2/tools/**, .github/workflows/frontend-v2.yml, katalog runu). Brak zmian w src-tauri/frontend-v2/src/, locales/, gra/ (diff bazy względem src-tauri/frontend-v2/src pusty). `git diff --check` względem bazy: czysto. Commit ma poprawne trailery atrybucji (Co-Authored-By: Claude Haiku 5.5, Claude-Session).
TESTY (wykonane przez evaluatora w świeżym worktree `--detach 9aa3fc1625`, pin 9b019a7d8 z `git archive gra/src gra/data`, npm ci OK):
- `node --test tools/*.test.mjs`: 220 testów, pass 215, fail 0, skipped 5 (zgodnie z raportem operatora).
- Harnessy wpięte w CI, krok „K-series harnesses B” (19 uruchomień, ta sama kolejność co w workflow): wszystkie EXIT 0 — run-k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k06a-units, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin, k06a-wiring, k07a-units, k06b-units, k09a-pin, k08c-praca-pin (26/26).
- Harnessy poza CI (nadal czerwone): run-k07b-units EXIT 1; run-k08d-handel-pin EXIT 1; run-k08d-wealth-pin EXIT 1; run-k08e-pin EXIT 1. Wszystkie cztery zgodne z opisem operatora i wpisami w dom-harness-ci-exceptions.json.
- run-k08c-owned-purchase-pin: EXIT 0 (nie wpięty w CI; wpis wyjątku z powodem „mutacje 21 przeżyło”).
- Mutacja tabelowa (weryfikacja evaluatora): w locales/pl/ui-city3.ftl:74 dopisano ` X` do wartości `k08c-praca-dobudynkow-round-praca-budynki` (wpis tabeli), run-k08c-praca-pin → EXIT 1 (5 FAIL exec.praca.*). Plik przywrócony, git status czysty. Mutacja tekstu objętego tabelą czerwieni harness — kryterium spełnione dla tego harnessu.
- Nie uruchamiano ponownie: npm run check, npm run test:i18n, tsc, actionlint, node tools/check-dom-harness-ci.mjs (zgłoszone przez operatora jako EXIT 0; evaluator nie powtarzał). Nie uruchamiano Tauri ani cargo; nic do usuwania w .target.
BLOKADY:
- Cel poz. 145 nieosiągnięty: 4 z 7 harnessów (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) nadal EXIT 1 i poza CI. Operator sam oznaczył FAIL.
- Przyczyna: tools/dom-harness/k-odstepstwa.mjs dopasowuje wyłącznie teksty literalne (webValue === pin). Rozbieżności w szablonach Fluent z { $zmienna } i w odmianie liczebnika nie mają jak trafić do tabeli.
- Decyzja do właściciela (sprawa narzędzia, spoza gry — zgodnie z dispatchem to DECISION_REQUIRED): czy rozszerzyć kontrakt tabeli o dopasowanie szablonów/wariantów liczebnika, czy zostawić cztery harnessy czerwone z opisem.
- Mutacje K2 niepełne: run-k06a-wiring — mutacja `k06a-fundament-porzadek` PRZEŻYŁA (EXIT 0, operator potwierdza; zmierzona 1 próbka). run-k07a-units — tylko 2 klucze zmutowane.
- run-k08c-owned-purchase-pin: 21 przeżywających mutantów. Każdy nazwany z przyczyną (nieosiągnięte gałęzie, luka pomiaru classList, komentarz). Kryterium „domknąć albo nazwać” z r3 formalnie spełnione przez nazwanie; harness nie jest wpięty.
- Trailer commitu: zastąpiono dispatchową linię `Co-Authored-By: Claude <noreply@anthropic.com>` wersją `Claude Haiku 5.5` zgodnie z atrybucją sesji — zgodne z systemową instrukcją atrybucji.
RUNDY: 4/10 (ta ocena = runda 4; pozostało 6)
NASTĘPNY KROK: Runda 5 (ten sam ID, ta sama gałąź): (a) decyzja właściciela o kontrakcie tabeli dla szablonów Fluent i liczebników (DECISION_REQUIRED z tego raportu); (b) po decyzji — wpisy szablonowe dla k07b, k08d-handel, k08d-wealth, k08e z weryfikacją webValue, wpięcie w CI po EXIT 0 i usunięcie z dom-harness-ci-exceptions.json; (c) mutacje k06a-wiring (pełne) i k07a-units (pełne), z czerwienią; (d) zbadać k08e „osoby” dla 24 względem pinu „osób” (k08e-karty-a.ts / k08e-magazyn.ts) jako możliwy defekt portu; (e) owned — scenariusze dla luk, jeśli właściciel zechce domknięcia zamiast nazwania. Orkiestrator integruje; READY_FOR_DEPLOY nie wystawiony.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia do naprawy (defenseNeeded = true)
1. Cel poz. 145 niezrealizowany: run-k07b-units, run-k08d-handel-pin, run-k08d-wealth-pin, run-k08e-pin nadal EXIT 1 poza CI (src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json). Wymagana decyzja właściciela o obsłudze szablonów Fluent `{ $zmienna }` i liczebników w tools/dom-harness/k-odstepstwa.mjs (sprawdzTabele/applyOdstepstwa dopasowują tylko webValue === pin).
2. run-k06a-wiring: mutacja `k06a-fundament-porzadek` przeżyła (EXIT 0). Oczekiwana poprawka: zmutować wszystkie klucze k06a-wiring i dopisać asercję, która czerwieni przy mutacji; do tego czasu nie spełnia K2 „mutacja czerwieni”.
3. run-k07a-units: zmutowane tylko 2 klucze (`k07a-fundament-gracz`, `k07a-fundament-ai`). Oczekiwana poprawka: pełne mutacje dla kluczy wpiętego harnessu.
4. run-k08c-owned-purchase-pin: 21 przeżywających mutantów (tools/dom-harness/mutate-k08c-literals.mjs --batch owned; luki w k08b-owned.ts:34-95 i k08b-purchase.ts:40-82). Nazwane z przyczyną — nie blokuje tego wyniku, ale harness pozostaje poza CI z wpisem „wymagane nowe scenariusze”.
5. Do weryfikacji przez Operatora: k08e-pin, wiersz „ludnosc.full / magazyn.view”: pin „≈ 24 osób”, port „≈ 24 osoby”. Podejrzenie defektu portu (src/ui/cityPanel/k08e-karty-a.ts, k08e-magazyn.ts; selektor liczebnika nie odpowiada wartości). Nie zweryfikowane przez evaluatora.

Pozytywne ustalenia (bez wymaganej zmiany): allowlista czysta; tabela odstępstw k08c-praca zgodna z rejestrem (testy k-odstepstwa.test.mjs zielone); mutacja tekstu objętego tabelą czerwieni harness (zweryfikowane tu); martwe wpisy wykrywane przez ods.noDead.

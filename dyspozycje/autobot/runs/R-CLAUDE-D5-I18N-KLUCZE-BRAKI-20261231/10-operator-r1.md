STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231
GOAL: Poz. 166 — porównać klucze locales/pl i locales/en (.ftl); test lub strażnik brakujących kluczy. Najpierw sprawdzić istniejące mechanizmy (parity CI poz. 28, klucze nieużywane poz. 63), nie dublować; jeśli istnieje i działa, raport z dowodem mutacją.
ZMIANY/COMMIT: brak zmian w kodzie ani w locales. Istniejący strażnik to src-tauri/frontend-v2/tools/i18n-parity.test.mjs (K1–K4, 9 testów, uruchamiany w CI przez glob `find src tools -name '*.test.mjs'` w .github/workflows/frontend-v2.yml, working-directory src-tauri/frontend-v2). Commit wyłącznie raportu tej rundy (allowlista: katalog runu). Commit SHA: patrz pole commit w wyniku.
TESTY:
- PRZED (baza 061a4675fc, worktree 9e38c4af5c, brak zmian kodu):
  - Liczba kluczy: pl 4830, en 5192.
  - Klucze tylko w en: 362 (wszystkie w locales/en/data.ftl, linie 7–393). Klucze tylko w pl: 0.
  - Problemy parsera (Junk/duplikat): pl 0, en 0. checkParity violations: 0.
  - node --test src-tauri/frontend-v2/tools/i18n-parity.test.mjs: 9/9 pass, real 2.38 s, user 3.07 s.
- Mutacja na kopii locales (poza repo, katalog scratchpad/klucze-analiza/mut): usunięto wpis pl `turn-counter` (pl/common.ftl:2). checkParity zwrócił 1 naruszenie: `K1 turn-counter: tylko w en (common.ftl:2)`. Po przywróceniu pliku: 0 naruszeń.
- PO (ten sam kod, po mutacji przywróconej): i18n-parity.test.mjs 9/9 pass, real 1.74 s, user 2.85 s. Pomiar porównywalny (te same warunki, inne procesy biegły równolegle).
- tools/i18n/check-new-code-en.test.mjs (root): 122/122 pass, real 22.5 s, user 13.7 s.
- git diff --check: czysto.
- Kryterium K1 (liczby i braki w obie strony): spełnione. Pełna lista 362 kluczy tylko-en (plik:linie): data.ftl:7–393. Podział po prefiksie: data-matrix-param 93, data-unit 75, data-civ-unit 15, data-civ-style 15, data-civ-religion 15, data-civ-name 15, data-setting-* (map_size 13, world_type 9, rivers/resources/relief/map_quality/game_speed/forest/desert 7 każdy, pozostałe 1–5), data-matrix-reason 12, data-matrix-status 8, data-menu-desc 9, data-menu-stage 1, data-power-label 1, data-city 1. Każdy klucz ma konkretną linię w data.ftl. Pełna lista 362 pozycji w formie `locales/en/data.ftl:<linia> <klucz>` (oraz pusty wykaz pl-tylko: 0): `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/braki-lista.txt`, wygenerowana przez `node dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-KLUCZE-BRAKI-20261231/braki-lista.mjs` z korzenia repo (ten sam parser co i18n-parity.test.mjs).
- Kryterium K2 (strażnik czerwieni na brakującym kluczu, mutacja): spełnione, patrz mutacja powyżej. Strażnik zgłasza brak w obie strony (K1), a test sam ma mutacje dla usunięcia z en i dla złej składni/duplikatu.
- Kryterium K3 (tools/*.test.mjs, diff --check, check-new-code-en): spełnione, patrz wyżej.
BLOKADY: brak. Uwagi (nie blokują):
  1. Klucze tylko-en są celowym wyjątkiem: test i18n-parity.test.mjs (komentarz nagłówkowy, stała DATA_FILE) mówi, że pl pokazuje dane katalogu Rust bez tłumaczenia. Nie dodano tłumaczeń pl: byłaby to zmiana tekstu pl, a to decyzja właściciela (źródło w kodzie: komentarz `i18n-parity.test.mjs:28`, stała `DATA_FILE` w linii 29). Odwołanie do „K8” w CLAUDE.md lub decyzjach właściciela usunięte: nie zweryfikowano go w repo. To nie jest brak do uzupełnienia w tej rundzie.
  2. K3 nie obejmuje 33 wywołań z kluczem dynamicznym (raportowane przez test jako „niesprawdzone”). To ograniczenie istniejącego testu, nie tego tematu.
  3. Nieużywane klucze (poz. 63) i parity CI (poz. 28) to osobne, już zamknięte tematy (D5-63, D5-28 w rejestrze zadań); nie sprawdzono ich ponownie.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje K1–K3 na tym samym ID i gałęzi claude-wip/d5-klucze; następnie Final Control. Integracja i READY_FOR_DEPLOY poza tym etapem.
DEPLOY/PUSH: NIE WYKONANO

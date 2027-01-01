STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101
GOAL: Ocenić commit 800598ba37 (podział job web-compare w .github/workflows/rust-renderer.yml na medium, high w 2 shardach, low i summary) pod kątem allowlisty, kryteriów K1-K3 z dispatchu i zachowania wszystkich scen, kroków i progów.
ZMIANY/COMMIT: Ocenione: 800598ba37eb8e78af7f32006669ae2f7493c180 (baza 5d7d5df25c). Zakres diffu = allowlista: .github/workflows/rust-renderer.yml, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/check-web-compare-high.mjs, tools/check-web-compare-high.test.mjs, tools/ci-persist-credentials.mjs, katalog runu (10-operator-r1.md). Brak zmian w rust-port/, gra/ ani w web_compare. Ten raport nie jest commitowany.
TESTY:
- K2, listy scen (mierzone sam, skrypt na pliku z commita): lista high bazy = 124 scen, bez duplikatów. Shard 1 = 62 sceny, shard 2 = 62 sceny, rozłączne, suma 124 scen, ta sama kolejność co w bazie (0 braków, 0 nadmiarów). Lista low identyczna z bazą (16 scen). Medium bez zmian (all).
- Strażnik tools/check-web-compare-high.mjs na pliku z commita: 124 sceny w SCENES, 124 w high, 0 wyjątków, exit 0. Kontrola negatywna na prawdziwym pliku (kopia, przywrócona po teście): usunięcie fog_objects z shardu 1 -> exit 1 „scene fog_objects has no high entry”; duplikat map_flattened -> map_flat w shardzie 2 -> exit 1 „listed twice ... (shards must be disjoint)” oraz brak map_flattened.
- Testy node --test każdego pliku osobno (tools/*.test.mjs: 29 plików, tools/i18n/*.test.mjs: 1 plik): wszystkie exit 0, fail 0. Największe: bramki-przed-push 89/89, rust-lint-coverage 229/229, check-web-compare-high 24/24, web-compare-podsumowanie 31/31, check-new-code-en 136/136.
- actionlint .github/workflows/*.yml: exit 0.
- git diff --check 5d7d5df25c..800598ba37: czysto.
- Bramka języka tools/i18n/check-new-code-en.mjs --base 5d7d5df25c --head HEAD --mode error: 0 trafień, 482 dodane linie w 5 plikach; grep diakrytyków w dodanych liniach .github/tools: 0.
- K1 (pomiar przed), sprawdzony przez gh run view: przebieg zielony 53181432953 — medium krok 18m58s (18:36:43-18:55:41), high 21m53s (18:55:41-19:17:34), low 55s, zgodnie z raportem. Przebieg anulowany 53191892239 — medium 21m25s (20:03:16-20:24:41), high anulowany po 22m09s (20:24:41-20:46:50), low/summary pominięte, zgodnie z raportem. Szacunki czasów po podziale są oznaczone jako szacunki w raporcie operatora i nie są zmierzone; to dopuszczalne wg K1 (szacunek oznaczony jako szacunek).
- Limit timeout-minutes 45 nie został podniesiony (potwierdzone w pliku: medium, high-1, high-2, low = 45; summary = 15).
- Zachowanie guardów: tests ci-persist-credentials (TOKEN_EXCEPTIONS dla high-1, high-2, low z tym samym powodem co web-compare), web-pins, ci-logi, ci-wyzwalacze, cargo-locked, workflows-sha-pin, workflows-node24: zielone.
- Summary: podsumowanie czyta wyłącznie metrics.json (tools/web-compare-podsumowanie.mjs), a summary odtwarza strukturę medium/<scena>/metrics.json i high/<scena>/metrics.json z artefaktów web-compare-metrics-*; ścieżki zgodne z uploadem (path = runner.temp/web-compare-metrics). Baseline-out uploaduje ten sam układ co wcześniej, warunki needs.*.result są poprawne.
- Nie uruchamiano: CI, cargo, build-web, natywnej aplikacji Tauri, pełnych renderów (zgodnie z dispatchem). Brak CARGO_TARGET_DIR do usunięcia (nic nie zbudowano).
BLOKADY:
- Niezweryfikowane bez przebiegu CI: gh run download --pattern w summary, rzeczywiste czasy nowych jobów (szacunki), warunki success() w kroku baseline-out po zmianie właściciela joba (summary).
- Nazwa joba medium zmieniła się z „Web vs Rust screenshot comparison (lavapipe + Chromium)” na „... : medium”, a high/low dostały nowe nazwy. Jeśli w ustawieniach repo (required checks, reguły gałęzi) są nazwy sprzed zmiany, trzeba je zaktualizować przed merge. Poza zakresem repo, nie zweryfikowano.
- Nie zweryfikowano w przeglądarce ani na GPU (zmiana wyłącznie CI i skryptów, brak zmian w web_compare).
RUNDY: 1/10
NASTĘPNY KROK: Obrona (Operator) poprawia nit z ustalenia 1 (ten sam commit i gałąź, bez zmiany zakresu); Final Control po Obronie. Bez push, PR i merge z tego tematu.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. tools/bramki-przed-push.map.json:891 — powód bramki nadal cytuje „Web compare summary ... (rust-renderer.yml, lines 486-489)”. W bazie 5d7d5df25c ten numer był poprawny; po podziale krok summary jest w linii 943 (run w 946), więc numer jest nieaktualny. Poprawka: zmienić „lines 486-489” na „lines 943-946” w tej jednej wartości „powod” (zgodnie z trzema opisami już poprawionymi w tym commicie). Waga: nit, nie wpływa na wynik testów (test D5-OPISY liczy tylko 3 opisy).

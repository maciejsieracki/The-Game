# 11-evaluator-r1 — R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225
GOAL: Każda scena web_compare jest w CI sprawdzana w jakości high albo ma jawny wyjątek z powodem; brak jednego i drugiego czerwieni CI z nazwą sceny.
RUNDA: 1/5 (Evaluator; oceniany commit 50cd57139a7d21748b250a91ae007f4760435c70, gałąź claude-wip/d5-lista-high, baza 1dfff3ee3)

## ZMIANY/COMMIT

Commit 50cd57139 (ponad 8f1946ede z dispatchem). Diff względem bazy 1dfff3ee3: 7 plików, +517/-1. Cały diff przeczytany; zakres mieści się w allowliście tematu:
- .github/workflows/rust-renderer.yml: nowy krok „Web compare high list covers every scene” (linie 239-246, `if: success() || failure()`, `working-directory: .`, `node tools/check-web-compare-high.mjs`); `tools/check-web-compare-high*.mjs` w `paths` obu zdarzeń (linie 12, 23).
- tools/check-web-compare-high.mjs (nowy, 147 linii): strażnik.
- tools/check-web-compare-high.test.mjs (nowy, 186 linii): 18 testów.
- tools/bramki-przed-push.map.json: bramki `web-compare-high-straznik` i `web-compare-high-testy`, reguła dla gpu_web_compare.rs, run.sh, high-exceptions.txt, workflow i tools/check-web-compare-high*.mjs, `lokalne` dla rust-renderer.yml.
- rust-port/renderer/tools/web_compare/high-exceptions.txt (nowy, bez wpisów, z nagłówkiem opisującym format).
- katalog runu: 00-dispatch.md, 10-operator-r1.md.

Nie zmieniono: gra/, rust-port/renderer/tests/gpu_web_compare.rs, run.sh, README.md, kodu renderera, progów, preset, polecenia run.sh, wymogu MSAA ani `WEB_COMPARE_SCENES`/`QUALITY`/`OUT` kroku high (diff potwierdza). `git diff --check 1dfff3ee3 50cd57139`: czysto.

## TESTY (Evaluator, świeży worktree na 50cd57139, usunięty po bramkach)

Porównanie list (posortowane, `comm` w obie strony):
- SCENES (rust-port/renderer/tests/gpu_web_compare.rs:1436): 57 nazw (terrain = pusta nazwa).
- Lista kroku high (rust-renderer.yml:318): 57 nazw.
- `run.sh --list-scenes`: 57 nazw.
- Różnice: 0 w obu kierunkach; duplikatów: 0; wyjątków: 0. Identyczna lista w bazie 1dfff3ee3 (diff workflow nie zmienia listy high).
- ROI (`run.sh --list-roi-scenes`): 54 nazwy, wszystkie w liście high.

Bramki i testy:
- `node tools/check-web-compare-high.mjs` → exit 0 („57 scenes in SCENES, 57 in the high step, 0 excepted”).
- `node --test tools/check-web-compare-high.test.mjs` → 18/18.
- `node --test tools/bramki-przed-push.test.mjs` → 63/63 (razem z 18 testami straznika: 81, zgodnie z raportem operatora).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → 335/335.
- `actionlint .github/workflows/rust-renderer.yml` → exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 1dfff3ee3` → 0 trafień, exit 0.
- `node tools/rust-testy-po-lint.mjs` i `node --test tools/rust-testy-po-lint.test.mjs` → exit 0.

Mutacje (na kopiach plików w worktree, przywrócone; `git status` czysty po przywróceniu):
- A: `mutant_scene` dodana do SCENES → exit 1, nazwa sceny w komunikacie. OK.
- B: `owner_colors` usunięta z listy high → exit 1, nazwa sceny. OK.
- C: pusta lista high → exit 2 („the high step lists no scene”). OK.
- D: pusta stała SCENES → exit 2. OK.
- E: wyjątek `ghost_scene` (nieistniejąca) → exit 1 z numerem linii pliku wyjątków. OK.
- F: `"Mutant"` (wielka litera) w SCENES → exit 0. BŁĄD, patrz ustalenie 1.
- G: `"mutant2"` (cyfra) w SCENES i w liście high → strażnik exit 0; `run.sh --list-scenes` zwraca błąd (exit 2, bez listy), więc CI czerwieni się w kroku medium, nie w strażniku. Rozjazd klas znaków, patrz ustalenie 2.

Nie uruchamiano (zgodnie z planem): cargo, web_compare, natywnej aplikacji Tauri, bramek frontend-v2 (brak node_modules; operator zgłosił je jako NIE SPRAWDZONO, nie dotyczą zmiany).

Przegląd workflow: krok strażnika jest w jobie web-compare po checkout i po setup-node 22; `working-directory: .` jest potrzebny, bo domyślny katalog jobu to rust-port/renderer. `paths` obejmują rust-port/renderer/** (więc gpu_web_compare.rs, run.sh i high-exceptions.txt uruchamiają job), workflow i tools/check-web-compare-high*.mjs. Bez zastrzeżeń.

## OCENA KRYTERIÓW

- W1: potwierdzone niezależnie (57/57, zero różnic). Dispatch podaje „56 nazw”; to błąd dispatchu, nie zmiany (operator to zgłosił).
- W2: wariant (b), jawna lista zostaje, strażnik porównuje ją ze źródłem. Zestaw scen high bez zmian (57). Uzasadnienie w raporcie operatora przyjęte.
- W3: częściowo. Pusta lista → 2; brak wpisu → 1; wyjątek bez powodu → 1; nieistniejąca scena w liście lub wyjątku → 1; scena w liście i wyjątku → 1; duplikaty → 1; brak pliku → 2; kontrola bez GPU, przeglądarki i cargo. Luka: tokeny spoza klasy znaków są cicho pomijane (ustalenia 1 i 2).
- W4: bramka lokalna `web-compare-high-straznik` w map, reguła wzorców, `lokalne` dla rust-renderer.yml; testy map zielone. Bez zastrzeżeń.
- W5: progi, preset, polecenie run.sh i wymóg MSAA bez zmian. Bez zastrzeżeń.
- W6: mutacje A, B, C, D, E zweryfikowane niezależnie; operator dodatkowo M1-M6. Bez zastrzeżeń poza F.
- W7: wszystkie wymienione kontrole zielone (powyżej).

Ocena: kod spełnia GOAL dla obecnego zestawu scen (57/57 pokryte, brak wyjątków, każda rozbieżność w obecnych danych czerwieni). Wada jest wąska: nazwa sceny spoza klasy znaków `[a-z_-]` nie trafia do kontroli. Obecnie nie ma takiej sceny, więc nie ma skutku w CI; w zakresie tematu jest to jednak luka strażnika, dlatego defenseNeeded=true.

## BLOKADY

Brak blokad technicznych. Decyzji właściciela nie wymagano; nic nie rozstrzyga się „jak w webie” (lista high = lista all).

## USTALENIA (do naprawy przez Obronę, bez zmiany zakresu)

1. tools/check-web-compare-high.mjs:31 (`parseSourceScenes`, z SCENE_TOKEN w linii 24 `/"([a-z0-9_-]*)"/g`): tokeny stałej SCENES, które nie pasują do klasy, są po cichu odrzucane przez `matchAll`. Odtworzone: `"Mutant"` dodane do rust-port/renderer/tests/gpu_web_compare.rs:1436 → strażnik exit 0 (57 scen, bez „Mutant”), a `run.sh --list-scenes` też pomija tę nazwę. Scena nigdy nie jest uruchamiana w web_compare (ani medium, ani high) i CI pozostaje zielone, czyli dokładnie przypadek z dispatchu („nikt się o tym nie dowie”). Poprawka: parsować całą zawartość nawiasów stałej i każdy element `"..."` walidować regexem klasy; nieznany lub niepasujący token → błąd (exit 2) z nazwą tokenu. Dodać test w tools/check-web-compare-high.test.mjs: SOURCE z `"Mutant"` → błąd parsowania.
2. tools/check-web-compare-high.mjs:24 vs rust-port/renderer/tools/web_compare/run.sh (funkcja `list_scenes`: `grep -E '^const SCENES...'` z `"[a-z_-]+"` i `grep -oE '"[a-z_-]*"'`): klasy znaków się różnią (strażnik akceptuje cyfry, run.sh nie). Odtworzone: `"mutant2"` → strażnik exit 0, `run.sh --list-scenes` kończy się błędem, więc CI czerwieni się dopiero w kroku medium (nie w strażniku). Poprawka: jedna klasa znaków w obu miejscach. Najprościej: strażnik używa `[a-z_-]` jak run.sh, a reszta tokenów → exit 2 (wraz z ustaleniem 1). Jeśli cyfry są potrzebne w nazwach scen, trzeba poszerzyć run.sh, co wykracza poza obecny zakres (run.sh nie jest na allowliście, chyba że rozwiązanie tego wymaga); to decyzja na kolejną rundę, nie wada obecnego kodu. Priorytet niski.

Uwaga do ustaleń: obecny stan repozytorium jest poprawny; oba ustalenia dotyczą przyszłych nazw scen spoza konwencji.

RUNDY: 1/5. Ostatni werdykt: PASS-WITH-NOTES (Evaluator r1). Liczba zużytych rund: 1.
DECYZJA WYMAGANA: nie.
NASTĘPNY KROK: Obrona (defenseNeeded=true) naprawia ustalenie 1 (i 2, jeśli nie wymaga zmiany run.sh) z tym samym ID i gałęzią; potem Final Control. Nie READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO. Evaluator nie pushuje, nie merguje, nie tworzy PR, nie zmienia gra/, nie commituje.

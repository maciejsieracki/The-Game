# R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1 — dispatch (czat rzek, 2026-12-19)
GOAL: usunąć regresję generowania map, wprowadzoną przez zmianę gęstości rzek (a6b8974cf): regresja map-gen-regression na main b8e312917 = EXIT=0, na kandydacie fc9b7c620 = EXIT=1. Właściciel zdecydował (2026-12-19): „Napraw najpierw” — przed wdrożeniem.
BAZA: fc9b7c620 (= a6b8974cf + odświeżone REF_HASHES). Potomek main b8e312917 (F1005).
OBJAWY (z r1/pomiary w katalogu runu R-WEB-MAP-RIVER-LEVEL-REFHASH-VERIFY-Q1, surowe logi map-gen-regression.log / BASE-… / PRE-…):
 (1) seed=7 typ=pangea rivers=medium (poziom Normalnie, mała mapa): 1/335 tras bez ujścia (0/39 głównych bez realnego morza).
 (2) seed=123 typ=wyspy rivers=medium: orphans=2 (2 pola rzeki odcięte od sieci).
 (3) Z tego: „0 tras bez ujścia: FAIL (1)”, „0 sierot sieci rzecznej: FAIL (2)”, „poprawność generatora: FAIL (2 twarde naruszenia)”.
 Źródło: zmiana budżetów drzewa rzek „Normalnie” (głównych 1,15 na 140 pól, 7 średnich, 8 małych na rodzica) i/lub celu pokrycia wnętrza w gen-helpers.ts. Operator ZNAJDUJE przyczynę (ścieżka kodu, która zostawia rzekę bez ujścia lub sierotę), nie zgaduje.
WYMAGANIA (twarde):
 - map-gen-regression: EXIT=0 (0 FAIL) na pełnym przebiegu; river-always-created 15/0, best-effort 22/0, sea-buffer 9/0, mouth-gap 4/0, tree-proportion --quick 56/0, interior-coverage 99/0, medium-river 29/0, path-adjacency 0 fail, level-density (ścisłe Mało<Normalnie<Dużo, margines ≥3%), tsc 0.
 - Poprawka NIE może pogorszyć wyniku wariantu A: „Mało” bit-identyczne z bazą b8e312917 (md5, test D5); Ziemia bez zmian; liczby pól rzek Normalnie/Dużo na 15 mapach z r3/pomiary/tabela-pola-rzek-r3.md (RIVLEVEL) nie mogą spaść o więcej niż 1% względem fc9b7c620 (zmiany w górę dozwolone); czas generowania Pangea 168x120 Normalnie ≤ +15% względem b8e312917.
 - Preferuj naprawę „u źródła” (nie generuj rzeki, której nie da się zakończyć w ujściu; ostatnią próbę rzeki rób zgodnie z zasadą „rzeka powstaje zawsze, jeśli jest rodzic” — dodatek R5b, ale NIGDY kosztem rzeki bez ujścia ani sieroty). Zakaz osłabiania testów, wyłączania przypadków, zmiany ziaren testu.
 - NIE zmieniaj: RIVER_MAX_ATTEMPTS, próg F ×1,55, zasady ujść/hierarchii, tabeli N/M, „Mało”.
ALLOWLISTA: gra/src/map/gen-helpers.ts; gra/tools/map-gen-hash-identity-test.cjs (WYŁĄCZNIE wartości REF_HASHES, odświeżone po poprawce wg zasady „tylko Normalnie/Dużo poza Ziemią mogą się zmienić; zmiana „Mało” lub Ziemi = STOP”); gra/tools/river-level-density-test.cjs; pliki w tym katalogu runu.
BRAMKI: długie bramki (map-gen-regression pełny, river-grid-coverage, world-detail) uruchamia Operator, raz po ostatniej zmianie kodu, powłokowo (nohup, odpytywanie ≤590 s); river-grid-coverage ma 13/4 i world-detail ~48 jako znane czerwone na bazie (nie naprawiać, zgłosić liczby). Evaluator/FC (R1b) ufają logom commitowanym (git add -f), powtarzają szybkie bramki (tsc, hash-identity, level-density, always-created…) i sprawdzają allowlistę.
Raport: 10-operator-claude.md. Nie integrujesz, nie wdrażasz, nie pushujesz na main.

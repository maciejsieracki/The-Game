STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: wariant B właściciela: Mało = baza (bit-identyczne), Normalnie więcej rzek niż baza, Dużo > Normalnie > Mało ściśle (margines >= 3%), czas generowania Normalnie <= +15% względem bazy.
ZMIANY/COMMIT: kandydat a6b8974cf (potomek 8441e6878 — `git merge-base --is-ancestor` = tak). Diff: gra/src/map/gen-helpers.ts, gra/tools/river-interior-coverage-test.cjs, gra/tools/river-level-density-test.cjs + raporty/pomiary w runs/<ID>/. Wszystko w allowliście; brak zmian poza nią. Nie integrowano, nie pushowano.

WERDYKT FINAL CONTROL: BLOCK do decyzji właściciela (nie FAIL techniczny, nie PASS). Kandydat jest technicznie zdrowy, ale cel B nie jest w pełni spełniony i nie da się go domknąć w obecnym limicie czasu bez decyzji produktowej.

OCENA ZARZUTÓW (bez etykiet ról)
1. Normalnie poniżej bazy — CZĘŚCIOWO NAPRAWIONE, reszta wymaga decyzji. Z 6 map spadło do 2: Pangea 168x120 z42 2203 -> 2082 (-5,5%), Wyspy 168x120 z777 2502 -> 2445 (-2,3%); 10 map w górę (+0,4..+9,5%), Ziemia bez zmian (zgodnie z ECHO Q2=A). Zarzut nadal prawdziwy na 2 mapach. Dalsze podniesienie wymaga mnożnika głównych > 1,15, co wg pomiarów Operatora łamie limit czasu +15% — dispatch każe w takim razie STOP/DECISION_REQUIRED, więc obrona słusznie nie naprawia dalej. To wybór gry (A/B/C w 30-obrona-claude.md), nie błąd inżynierski.
2. Czas Pangei — NAPRAWIONE w granicach szumu. Szacunek +2..+10% (sekwencyjnie baza 47,7 s / r3 48,5 s; naprzemiennie +~0..+10%, szum ~8%). Pomiar nie w pełni czysty — NIE_ZMIERZONE dokładnie przy pełnym obciążeniu hosta; margines do +15% wąski.
3. Niskie marginesy — ODDAL (uwaga): najmniejszy D2 = 1,034 (Dużo/Normalnie Kontynenty 84x60 z777) przy progu 1,03; kruche przy dalszych zmianach generatora.
4. Bramki — CZĘŚCIOWO: patrz TESTY. map-gen-regression i river-grid-coverage NIE uruchomione przez nikogo (ani Operator, ani ja — każda >1,5 h łącznie); hash-identity czerwone zamierzenie do --capture REF_HASHES (osobny temat). To blokuje READY_FOR_DEPLOY niezależnie od decyzji.
5. Mało bit-identyczne — ODDAL, z notą: test D5 (md5 riverPaths na 5 mapach vs baza) jest teraz w repo i przechodzi w moim uruchomieniu level-density; pokrycie 5 z 15 map. Liczby pól Mało na 15 mapach zgodne z bazą (tabela r3).

TESTY (własne uruchomienie FC, kandydat a6b8974cf, node_modules z npm ci, TypeScript 5.9.3; surowe logi w scratchpadzie sesji)
- tsc --noEmit: EXIT=0
- river-always-created: EXIT=0
- river-best-effort-no-all-or-nothing: 22 pass / 0 fail (log; proces zabity po limicie czasu już po wypisaniu wyniku)
- river-sea-buffer: EXIT=0; river-mouth-gap-enforce: EXIT=0
- river-tree-proportion --quick: 56 pass / 0 fail
- river-interior-coverage: EXIT=0; medium-river: EXIT=0
- river-level-density (D1-D5): 231 pass / 0 fail
- river-path-adjacency: 17794 pass / 0 fail
- map-gen-hash-identity: 6 OK / 14 FAIL (FAIL = Normalnie/Dużo na Kontynentach i Pangei, zamierzone; Ziemia OK; REF_HASHES poza allowlistą). Zgodne z raportem obrony.
- world-detail-coast-river: NIE URUCHOMIONE przeze mnie (obrona: 48 naruszeń landTouchingSea, ten sam wynik co r1; w r1 zmierzone jako czerwone już na bazie) — NIE_ZMIERZONE przez FC.
- map-gen-regression, river-grid-coverage: NIE URUCHOMIONE (patrz zarzut 4).
- Pięć bramek referencyjnych z R-PROC-AUTOBOT §Bramki: pokryte tylko w części powyżej (tsc + testy tematu); pełny zestaw referencyjny NIE_ZMIERZONY przez FC.
- Poziom testowy: Standardowy 168x120 i 84x60, wszystkie trzy poziomy rzek (w tym najwyższy Dużo).

BLOKADY
- DECISION_REQUIRED (właściciel, ABC przez orkiestratora, język gry): Normalnie na Pangei (ziarno 42, -5,5%) i Wyspach (ziarno 777, -2,3%) ma nieco MNIEJ rzek niż dziś. Warianty z obrony: A (obecny, czas +2..+10%, 2 mapy niżej — rekomendacja Operatora), B (więcej rzek wszędzie, ale Pangea generuje się o ok. 25..35% dłużej), C (jak A, ale zostawić Pangeę/Wyspy bez zmian). Rekomendacja FC: A, jeśli właściciel akceptuje 2 mapy o 2..6% poniżej dzisiejszej gęstości.
- Przed READY_FOR_DEPLOY: uruchomić map-gen-regression i river-grid-coverage (raz), world-detail-coast-river do rozstrzygnięcia (czerwone już na bazie), oraz osobny temat --capture REF_HASHES.

RUNDY: 3/5 w temacie (r1, r2 operatora, r3 obrona); to jest werdykt FC rundy r3.
NASTĘPNY KROK: orkiestrator zadaje pytanie ABC A/B/C; po decyzji: ECHO, ewentualnie runda Operatora (B), potem długie bramki i REF_HASHES.
DEPLOY/PUSH: NIE WYKONANO

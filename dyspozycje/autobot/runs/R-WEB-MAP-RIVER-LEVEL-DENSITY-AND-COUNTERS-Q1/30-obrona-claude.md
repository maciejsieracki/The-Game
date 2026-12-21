STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1
GOAL: obrona r2 na raport Evaluatora (zarzuty 1–5, kandydat 7fde83c24): Normalnie > Mało i Dużo > Normalnie na wszystkich 15 mapach (margines ≥ 3%), Mało bit-identyczne z bazą b8e312917, Normalnie więcej rzek niż baza, czas Normalnie ≤ +15%.
ZMIANY/COMMIT: kod gra/src/map/gen-helpers.ts (Normalnie: budżet 1,15 głównej / 7 średnich / 8 małych; cel pokrycia medium 1,1 → 1,0); testy gra/tools/river-interior-coverage-test.cjs (E0d 0,7/1,1 → 0,7/1,0), gra/tools/river-level-density-test.cjs (+D5: Mało bit-identyczne z bazą, md5 riverPaths na 5 mapach). Pomiary: r3/pomiary/. Commit w tej rundzie (czubek = SHA w polu sha).

ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ, częściowo naprawiono. Normalnie spadało vs baza na 6 z 12 map (nie licząc Ziemi). Po zmianie spada na 2 z 15 (Pangea ziarno 42: 2203 → 2082, −5,5%; Wyspy ziarno 777: 2502 → 2445, −2,3%). Pozostałe: 10 map w górę (+0,4% … +9,5%), Ziemia bez zmian (0%). Cel „więcej rzek na Normalnie wszędzie" NIE jest spełniony na tych 2 mapach. Próby dalszego podniesienia (MF 1,2–1,6, MM 6–7, cel pokrycia 0,95–1,0; ponad 20 konfiguracji zmierzonych) wracają albo do czasu Pangei ponad +15%, albo łamią Normalnie > Mało/Dużo na innych mapach. Decyzja dla właściciela (patrz BLOKADY).
2. PRZYJMUJĘ, naprawiono. Czas Pangea 168x120 Normalnie: r2 +19…+35% (MF 1,6). Teraz MF 1,15: pomiar sekwencyjny baza 47,7 s / r3 48,5 s; naprzemiennie baza 49,6 / 54,6 s, r3 54,1 / 54,9 s. Szacunek +2…+10% (szum ~±8%). Mieści się w +15%, ale pomiar nie jest w pełni czysty (Pangea z42 r3 49,7 s bez pary równoległej). NIE_ZMIERZONE: dokładna wartość przy pełnym obciążeniu hosta.
3. PRZYJMUJĘ jako informację. Najmniejszy margines D2: Dużo/Normalnie Kontynenty 84x60 ziarno 777 = 1,034 (≥1,03, przechodzi), Normalnie/Mało Pangea z42 = 1,045. Marginesy są niskie, zmiana generatora wymaga ponownego testu D2.
4. PRZYJMUJĘ, częściowo. Uruchomione w tej rundzie (surowe logi r3/pomiary/gate-*.log, gates-summary.txt): tsc EXIT=0; river-always-created 15/0; river-best-effort 22/0; river-sea-buffer 9/0; river-mouth-gap-enforce 4/0; river-tree-proportion --quick 56/0; river-interior-coverage 99/0 (E1 ścisłe, E0d 1,0/1,1 Ziemia, 0,7/1,0 pozostałe); medium-river 29/0; river-level-density 231/0 (D1–D5); river-path-adjacency 17794/0; map-gen-hash-identity 6 OK / 14 FAIL (zamierzone: Normalnie i Dużo, Ziemia OK; REF_HASHES poza allowlistą, do --capture po decyzji); world-detail-coast-river: 48 naruszeń landTouchingSea (ten sam wynik co w r1; w r1 zmierzone na bazie: Kontynenty 42 Dużo landTouchingSea=50 — asercja była czerwona przed zmianą).
   NIE URUCHOMIONE w tej rundzie (NIE_ZMIERZONE): map-gen-regression i river-grid-coverage (długie, >1,5 h łącznie wg r2; nie zmieściły się w rundzie). Evaluator/FC muszą je uruchomić przed READY_FOR_DEPLOY lub zlecić jako osobną bramkę.
5. PRZYJMUJĘ, naprawiono. Dodany test D5 w river-level-density-test.cjs: md5 riverPaths „Mało” na 5 mapach (kontynenty 84x60 z42/z7, kontynenty 168x120 z7, pangea 168x120 z7, wyspy 168x120 z42) porównany z wartościami policzonymi na bazie b8e312917 (r3/pomiary/mallo-md5-baza.txt). Wynik: 5/5 zgodne (mallo-md5-r3.txt), także zgodność „kinds”. Pokrycie 5 map, nie 15 — rozszerzenie do pozostałych wymaga kolejnych md5 z bazy.

TABELA PRZED → PO: r3/pomiary/tabela-pola-rzek-r3.md (Mało = baza; Normalnie baza → r3 z %; Dużo bez zmian względem r2; Ziemia Normalnie bez zmian).
Czynności pomocnicze (usunięte przed commitem): zmienne środowiskowe RW_* do strojenia w źródle, bundle w scratchpadzie, tools/.rw-sweep-entry.ts.

Kolejne sprawdzenia i zmiana względem r2 (dla orkiestratora): w r2 Normalnie spadało na 6 mapach; w r3 na 2. Dużo i Mało nie zmieniły się względem r2/bazy.

BLOKADY: DECISION_REQUIRED — 2 mapy (Pangea 168x120 z42 −5,5%, Wyspy 168x120 z777 −2,3%) mają Normalnie poniżej bazy. Na Pangei z42 podniesienie Normalnie powyżej bazy wymaga mnożnika głównych wyższego niż 1,15, a to podnosi czas Pangei Normalnie ponad +15% (zmierzone: MF 1,3 → +25% w jednym pomiarze, MF 1,6 → +35% w r2). Wariant do wyboru przez właściciela (pytanie ABC przez orkiestratora, pełne ID R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1):
  A (obecny kandydat r3): Normalnie wyżej niż baza na 10 z 15 map (Ziemia bez zmian), 2 mapy niżej o 2–6%; czas +2…+10%; Mało i Dużo kolejność OK na wszystkich mapach.
  B: podnieść Normalnie na Pangei i Wyspach kosztem czasu Pangei ponad +15% (MF ~1,3–1,6): Normalnie > bazy wszędzie, czas +25…+35% tylko na Pangei.
  C: zostawić Normalnie jak w bazie na Pangei i Wyspach (MF tylko na Kontynentach): czas bez zmian, ale kolejność Normalnie > Mało na Pangei z7 zależy od tego, czy Mało zostaje (dziś 2153 vs 2041, +5,5%).
  Do decyzji; rekomendacja: A (najbliższe celowi z zachowaniem limitu czasu; 2 mapy poniżej bazy o 2–6% są widoczne w liczbach).
Dodatkowo: map-gen-hash-identity czerwone do --capture (REF_HASHES poza allowlistą); map-gen-regression i river-grid-coverage NIE URUCHOMIONE.

UWAGI-DLA-ORKIESTRATORA:
- Wszystkie tymczasowe zmienne RW_* usunięte z kodu przed commitem (kontrola: grep RW_ w gra/src = 0).
- Skrót dla orkiestratora przy pytaniu do właściciela (język gry): „Normalnie” na większości map ma więcej rzek niż dotąd (do +10%), ale na Pangei ziarno 42 i na Wyspach ziarno 777 o 2–6% mniej niż dotąd; podniesienie tych dwóch map kosztuje ok. 25–35% dłuższe generowanie Pangei.
- Operator nie uruchamiał dłuższych bramek ponad limit; w razie decyzji B Evaluator/FC uruchamiają map-gen-regression i river-grid-coverage raz.
- Nie uruchamiano nowych sesji ani tasków.

DEPLOY/PUSH: NIE WYKONANO

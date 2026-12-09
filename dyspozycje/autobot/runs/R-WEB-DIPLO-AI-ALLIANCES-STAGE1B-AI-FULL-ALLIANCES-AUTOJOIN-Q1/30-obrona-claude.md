STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1
GOAL: CZĘŚĆ 1 (formalne sojusze AI↔AI przez ścieżkę wykonawczą komendy zaproponuj_sojusz), CZĘŚĆ 2 (automatyczne wejście sojuszników pełnych do wojny sojusznika), CZĘŚĆ 3 (ulga wspólnego wroga dla trwających wojen, także para gracz↔AI).
ZMIANY/COMMIT: baza 18f3087b0 (kandydat obrony z bazy e113ad611). Zmiany w gra/: NOWY gra/src/game/diplomacy-ai-alliances.ts (czysta decyzja propozycji AI→AI); gra/src/main.ts (import; nowa gałąź `zaproponuj_sojusz` dla targetId != 0 w pętli komend AI; nowa funkcja applyAiAiAllianceProposalCmd tuż przed tickAiAiAllianceRequests); NOWY gra/tools/ai-ai-alliance-proposal-exec-test.cjs. Commit: patrz sekcja DEPLOY/PUSH i SHA w odpowiedzi. Allowlista pliku raportu: dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1/30-obrona-claude.md.
TESTY:
 - tsc --noEmit: tylko znany błąd gra/src/ui/eventViewport.ts(38,24) (TS2488). Bez nowych błędów.
 - node gra/tools/ai-ai-alliance-proposal-exec-test.cjs (WYKONAWCZY, esbuild na realnym module): P1–P9 OK (wojna, rozejm, juz_sojusz, limit, akceptacja pełny, akceptacja defensywny, odmowa E1 przy Zaufaniu 10, wspolnaWojnaAktywna znosi Relację przy Zaufaniu 100, determinizm). Mutanty M1–M5 (bramka wojny, bramka limitu, bramka sojuszu, E1 zastąpione akceptacją, mapowanie rodzaju): 5/5 WYKRYTE. WSZYSTKO ZIELONE.
 - node gra/tools/ai-ai-alliance-tick-test.cjs: suite 19/19 OK, mutanty 8/8 wykryte (bez regresji).
 - node gra/tools/ai-ai-alliance-limit-test.cjs: OK, mutanty 4/4 + wiring 4/4.
 - NIE WYKONANO: testy wiringu main.ts (≥6 mutacji usunięcia wywołań w pętli AI i w applyAllianceObligationsOnWar); zapis/wczytanie; regresje ai-alliance*, city-state-alliance-test, diplomacy*, zero-trust, tick-brake, ai-test oraz 5 bramek referencyjnych; wiki-rules-text-guard i regeneracja wikiBundle.json; pomiar 60-turowy (4 ziarna × Normalny/Trudny, baza vs kandydat, determinizm ×2). Powód: zakres CZĘŚCI 2 i 3 nie jest zrealizowany (patrz niżej), a pomiar wymaga osobnej rundy harnessu.
 - Ograniczenie: npm ci --ignore-scripts w gra/ (worktree) — node_modules nie jest w repo i nie był commitowany.

ODPOWIEDZI NA ZARZUTY (1–8):
 1. PRZYJMUJĘ, CZĘŚCIOWO WYKONANE. Wprowadzono ścieżkę wykonawczą: pętla komend main.ts obsługuje `zaproponuj_sojusz` dla celu AI (dotąd brak gałęzi = gubienie po cichu, dowód: brak `zaproponuj_sojusz` w gałęziach targetId != 0 przed zmianą). applyAiAiAllianceProposalCmd: bramki wojna/rozejm/istniejący sojusz/limit (aiAiAllianceLimitPozwala), E1 evaluateTreatyOffer; akceptacja → addTreaty (sojusz_pelny lub sojusz_defensywny wg allianceKind) + syncRelationFromDeals, dopłata D z ochroną skarbca. Moduł diplomacy-ai-alliances.ts nie istniał przed zmianą. Nie zrobiono: wpisów czynnika w diplomacy-factors.ts, zapisu/wczytania (save), parametrów w gra/data/*.json (wartości nadal z istniejących danych E1).
    Fakt do uwzględnienia: tor tickAiAiAllianceRequests (ai-ai-alliance-tick.ts) już zawierał sojusze AI↔AI przez planner; nowa gałąź dodaje drugą ścieżkę dla komendy z ai.ts. Obie korzystają z tego samego limitu i E1.
 2. PRZYJMUJĘ, NIE WYKONANO. Heurystyka N4 w alliance-war-obligation.ts (shouldHonorAllianceWarObligation) nadal odmawia sojusznikom pełnym przy activeWarCount >= 1 i przy stosunku sił < 0,55/0,75. Brak zmian w gra/src/game/alliance-war-obligation.ts i ai.ts.
 3. PRZYJMUJĘ, NIE WYKONANO. Brak ulgi wspólnego wroga dla trwających wojen i pary gracz↔AI (brak zmian w diplomacy.ts / ai.ts / diplomacy-factors.ts / parametrach).
 4. PRZYJMUJĘ, CZĘŚCIOWO. Testy wykonawcze modułu są (P1–P9, mutacje M1–M5 na realnym module). Brak testów wiringu main.ts (≥6 wymaganych) — są wymagane i nie zrobione.
 5. PRZYJMUJĘ: NIE ZMIERZONO. Pomiar 60-turowy nie został wykonany.
 6. PRZYJMUJĘ: NIE WYKONANO. Brak zmian tekstów wiki/poradnika i brak regeneracji wikiBundle.json (zmiany tekstów wynikną dopiero z CZĘŚCI 2–3; bieżąca zmiana nie zmienia tekstów gracza).
 7. ODRZUCAM w części zarzutu o BLOCK: ta runda dostarcza commit z kodem i testem (CZĘŚĆ 1). Pozostały BLOCK dotyczy zakresu CZĘŚCI 2–3, pomiaru i wiki, których nie da się sensownie zrobić w jednej rundzie bez stanu połowicznego. Proszę orkiestratora o rozbicie na tematy (CZĘŚĆ 2, CZĘŚĆ 3, POMIAR+WIKI).
 8. PRZYJMUJĘ z dowodem wykonawczym częściowym: zaproponuj_sojusz AI→AI był gubiony w pętli komend (brak gałęzi dla targetId != 0; przed zmianą w gra/src/main.ts istniał tylko `else if (cmd.type === 'zaproponuj_pokoj' ...)` i żadna gałąź dla zaproponuj_sojusz). Po zmianie gałąź istnieje i jest wywoływana z targetId != 0, ale NIE potwierdzono jej w pełnej partii gry (harness); potwierdzone są wyłącznie decyzja i zawarcie w module wykonawczym testu.

BLOKADY:
 - Zakres: CZĘŚĆ 2 i CZĘŚĆ 3 niezrealizowane; testy wiringu main.ts, regresje wymienione w dispatchu, wiki/bundle i pomiar 60-turowy niezrealizowane.
 - Brak zgody orkiestratora na podział tematu (proponowany: ALLY1B-P2 auto-wejście sojuszników, ALLY1B-P3 ulga wspólnego wroga, ALLY1B-M pomiar + wiki).
 - Brak pytań ABC do właściciela; ewentualne pytanie tylko po pomiarze (blok obejmujący > połowę cywilizacji w ≥ 2 z 4 ziaren).
RUNDY: 2/5 (runda 1 BLOCK bez kodu; runda 2 = ta obrona, z kodem CZĘŚĆ 1).
NASTĘPNY KROK: orkiestrator rozbija temat na CZĘŚĆ 2 i CZĘŚĆ 3 oraz POMIAR+WIKI; kolejna runda Operatora startuje od bazy po tym commicie (SHA w odpowiedzi). Przed wdrożeniem: wiring test main.ts (≥6 mutacji) dla pętli zaproponuj_sojusz.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA:
 - gra/node_modules zainstalowane przez npm ci --ignore-scripts w worktree (nie commitowane).
 - Tor tickAiAiAllianceRequests już tworzy sojusze AI↔AI; nowa ścieżka z komendy AI jest dodatkowa, nie zastępuje toru. Pomiar częstości sojuszy (#434 ALLIANCEMEAS) powinien być wykonany przed CZĘŚCIĄ 2, bo auto-wejście zmieni liczbę wojen.

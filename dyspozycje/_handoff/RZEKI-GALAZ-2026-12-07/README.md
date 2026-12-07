# PRZEKAZANIE: gałąź „RZEKI” (utworzona 2026-12-07 na prośbę właściciela)

Ten dokument jest JEDYNYM nośnikiem kontekstu dla nowego czatu. Nowy czat NIE ma pamięci rozmowy z czatu głównego (orkiestrator bitwa/wzrost/generator) — ma tylko to, co jest w repo. Przeczytaj w całości, potem `README.md` repo, `CLAUDE.md` i `docs/decyzje/R-PROC-AUTOBOT.md` §Bramki.


## 0. DECYZJA NADRZĘDNA WŁAŚCICIELA Q106 (2026-12-07, po przygotowaniu tego dokumentu — MA PIERWSZEŃSTWO nad §6–§7)
Właściciel (dosłownie): „Wystarczy zmienić tylko jeden parametr, bo my cały czas modyfikujemy coś, co być może nie zawsze może być spełnione i jeżeli jest taka sytuacja, że jest wszystko albo nic, to trzeba zmienić ją inaczej. Każdy parametr jest określony jako docelowy, czyli taki jaki chcemy osiągnąć, ale jeżeli nie jest możliwy, to jest akceptowalny niższy, który udało się uzyskać. Zmodyfikuj wszystkie zasady w ten sposób.” oraz: „Dopiero wtedy będziemy w stanie ocenić czy jest konieczna jakakolwiek modyfikacja parametrów, bo być może one są dobre, tylko po prostu sposób podejścia wszystko albo nic niweczy te plany.”
Znaczenie dla pracy:
1. **KOLEJNOŚĆ:** najpierw zmieniamy SPOSÓB działania reguł (z „wszystko albo nic” na „cel docelowy → jeśli się nie da, akceptowalny niższy osiągnięty wynik”) **BEZ zmiany wartości parametrów** (minLen 15/25/35, 1:4:16, odstępy ujść, cel pokrycia, długości cieków… zostają dokładnie jak dziś). Dopiero PO tej zmianie i pomiarze oceniamy, czy jakiekolwiek wartości parametrów trzeba ruszać. Sugestie z §6 dotyczące zmiany wartości są ODŁOŻONE do tej oceny.
2. **Każda reguła z listy „wszystko albo nic” przerabiasz na drabinę docelowy → niższy akceptowalny** (wartości docelowe = dzisiejsze parametry). Przykłady kierunku (projekt szczegółowy i dolne granice ustalasz Ty, jako decyzje inżynierskie z pomiarem; do właściciela tylko skutek dla gry):
   - rzeka główna: dziś trasa < minLen → odrzucona. Docelowo: próbuj cel (minLen); jeśli się nie da, akceptuj najdłuższą osiągniętą trasę nie krótszą niż dolny próg inżynierski (np. `RIVER_MIN_MAIN_LEN` lub ułamek celu), zamiast porzucać ujście;
   - drzewo 1:4:16: dziś niekompletne → cała główna wycofana. Docelowo: 4×4 jeśli się da; w przeciwnym razie tyle średnich i małych, ile się udało (np. 3 średnie, 2 średnie, sama główna), nigdy nie kasuj głównej tylko dlatego, że drzewo niepełne; filtr końcowy `enforceRiverTreeParentRatio` / `riverTreePruneToRatio` musi respektować tę drabinę (dziś kasuje niekompletne);
   - dopływy: docelowo 12/3 pola, akceptowalne krótsze aż do dolnego progu (dziś minimum 6/2);
   - limit odstępu ujść: docelowo 2/7 pola; jeśli nie da się dołożyć, zostaje najmniejsza osiągnięta luka (nie błąd);
   - cel pokrycia wnętrza Q56 i krótkie cieki: docelowo cel; zostaje najlepszy osiągnięty poziom pokrycia/długość cieku, zamiast odrzucenia;
   - liczba głównych (`want`): docelowo `want`; osiągnięta liczba, jeśli mniejsza, jest akceptowana (bez „braku rzeki”, dopóki choć jedna mieści się w dolnym progu);
   - dosiew (topUp): upewnij się, że to, co dołoży, nie jest potem kasowane przez końcowy filtr (hipoteza §6 niezmierzona).
   Zostają jako WARUNKI WAŻNOŚCI (nie cele; nie degradują się): rzeka musi dochodzić do prawdziwego morza, bufor od morza, brak krzyżowania, brak wejścia na zajęte pola, kolejność odpływu.
3. **Kryteria sukcesu (pomiary przed/po, parametry bez zmian, Standardowy + Mały, 6 ziaren, Kontynenty/Wyspy/Pangea, Mało/Normalnie/Dużo, ustawienia maksymalne):** rzek na ląd 5–300 pól (ile lądów ma rzekę), liczba rzek głównych/średnich/małych, monotoniczność Mało ≤ Normalnie ≤ Dużo na każdej klasie lądu, odsetek lądów bez żadnej rzeki, długości faktyczne vs docelowe, czas generowania (ponawianie kosztuje — pilnuj względem bazy), determinizm (to samo ziarno = ta sama mapa; zmieni się wynik KAŻDEJ mapy, więc nowe skróty referencyjne w testach tożsamości i jawna zgoda właściciela na zmianę map przed deployem), testy rzek (river-*, world-density, map-gen-*), niezmienniki.
4. **RIVFAIL (pomiar bazowy) zostaje jako krok 0**, ale przerobiony na punkt odniesienia „przed zmianą podejścia” (liczniki odrzuceń per ląd) — nie jako warunek wstępny dalszej pracy: jeśli to przyspiesza, zacznij projekt zmiany podejścia równolegle (jeden slot).
5. Po wdrożeniu zmiany podejścia i pomiarze: raport dla właściciela, czy wartości parametrów wymagają zmian (wtedy dopiero pytanie Q74 w nowej postaci, przez turniej C-018).

## 1. Kim jesteś i co robisz
Jesteś osobnym orkiestratorem AutoBot (Civ „The Game”, repo maciejsieracki/The-Game) odpowiedzialnym WYŁĄCZNIE za temat **reguł generowania rzek**. Właściciel rozmawia z Tobą bezpośrednio (wyjątek od C-043 na jego wyraźne polecenie z 2026-12-07). Komunikacja po polsku, krótko, uczciwie (NIE ZMIERZONO tam, gdzie nie zmierzono). Pytania do właściciela wyłącznie wg „ZASAD PYTAŃ ABC” z CLAUDE.md (język skutku dla gry, turniej C-018 przed pokazaniem, forma AskUserQuestion z rekomendacją pierwszą).

## 2. Podział z czatem głównym (żeby się nie nadepnąć)
- Czat główny zostaje przy: bitwa (B2–B7), wzrost ludności/AI (GROWTHDIAG, GROWTHAI), kreator (WORLDDETAIL, STONECAP), szybkość generatora (SPEEDUP2), jeziora (LAKES2), dane/teksty jednostek, deploye na ROBOCZĄ i integracja kandydatów do main.
- Ty: analiza i zmiany reguł rzek (pytanie Q74, zadanie RIVFAIL, projekt i implementacja zmian wskazanych przez właściciela).
- **Nie deployujesz i nie integrujesz do main.** Kandydat po FC zapisujesz w `refs/keep/<TAG>-r<N>-cand/-fc` i raportujesz właścicielowi oraz czatowi głównemu (wpis w `dyspozycje/REJESTR-RZEKI.md` — NIE dopisuj do `REJESTR-PROSB-I-ZADAN.md`, żeby uniknąć konfliktów; czat główny przenosi wpisy). Integrację do main i deploy (FALA, tylko ROBOCZA, tylko za jawną zgodą właściciela na każdą FALĘ) robi czat główny — przekaż mu SHA kandydata.
- Gałąź robocza: własna `claude/rzeki-<losowe>` (utworzy ją środowisko). NIE pushuj na `claude/sprawdzenie-funkcjonalnosci-ek4ra0` ani na main.
- Zasoby wspólne: dysk (~5–10 GB wolnego, sprawdzaj `df -h /`, start tematu ≥ 4 GB, sprzątaj worktree `wf_*` po każdym temacie po zapisaniu `refs/keep`), 4 sloty Workflow łącznie — czat główny zwykle używa 3–4. Używaj NAJWYŻEJ 1 slota naraz i sprawdź `ListAgents`/powiadomienia, czy jest wolny.
- Konflikty plików: reguły rzek siedzą w `gra/src/map/gen-helpers.ts`, `gra/src/map/generator.ts`, `gra/src/map/newGameMapDefaults.ts`, `gra/src/map/riverGenSwitch.ts`. W tych samych plikach pracują (czat główny): SPEEDUP2 (optymalizacje gen-helpers.ts, wynik mapy bez zmian), WORLDDETAIL (coastWidth w generator.ts/gen-helpers.ts), LAKES2 (kopie pomiarowe). Każdy Twój kandydat opieraj na AKTUALNYM `origin/main` (`git fetch`), nie zmieniaj formatowania ani niezwiązanych linii.

## 3. Zasady pracy (skrót z CLAUDE.md — obowiązują)
- Cała praca merytoryczna przez Workflow (Operator HAIKU → Evaluator SONNET → Obrona HAIKU → Final Control SONNET; max 5 rund; Sonnet na Operatorze tylko po 2 nieudanych rundach Haiku TEGO SAMEGO ID z `haikuFailures: 2` i `sonnetWhy`). NIGDY nie poprawiasz kodu gry ręcznie.
- Dispatch (`dyspozycje/autobot/runs/<ID>/00-dispatch.md`) zapisany, zacommitowany i wypchnięty PRZED uruchomieniem Workflow. Narzędzia: `mkwf.sh <TAG> "<opis>"` generuje `WEB-<TAG>.js` z szablonu `WEB-NEW.js` (oba w tym katalogu; skopiuj do swojego scratchpada, `mkwf.sh` robi `cd "$(dirname "$0")"`). Wywołanie: `Workflow({scriptPath, args:{id, tag, mode:"full", branch:"<Twoja gałąź>", cand:"<pełny SHA bazy>", round:N, [opModel, haikuFailures, sonnetWhy]}})`; wznowienie `resumeFromRunId`.
- Po zakończeniu tematu: `git update-ref refs/keep/<TAG>-r<N>-{op,eval,cand,fc}`, `git checkout refs/keep/<TAG>-r<N>-fc -- dyspozycje/autobot/runs/<ID>`, wpis w rejestrze, push, `git worktree remove --force .claude/worktrees/wf_*`, `df -h /`.
- Nigdy `npm run build/dev/export-data` w gra/, nigdy `git add -A`, `npm ci --ignore-scripts`; commity z trailerami z system-reminder sesji.
- GitHub tylko przez `gh api` REST. Raport końcowy w kontrakcie STATUS/DOMAIN/TEMAT/GOAL/ZMIANY/TESTY/BLOKADY/RUNDY/NASTĘPNY KROK/DEPLOY.

## 4. Stan rzek (po FALI 969, main 032cc1cc5)
Na ROBOCZEJ jest: generator z drzewem rzek 1:4:16 (kandydat FALI 966), krótkie cieki na lądach 8–56 i ≥57 (Q47=B), odstęp ujść liniowy (Q55/RIVQ55C a), cel pokrycia wnętrza Q56, `tierCap` Dużo 6 (Q66=A), suwak pustyni naprawiony (Q65=A), test rzek dopasowany do zmierzonych wartości (Q63=A), przyspieszenie generatora ~2×, powtarzalność map dla ziarna (Q59=A), poziom a ziarno: poziom rzek przesuwa strumień losowań.
Decyzje właściciela dotyczące rzek: Q40/Q47 (krótkie cieki), Q54/Q55/Q56 (gęstość na małych lądach, odstęp ujść, pokrycie wnętrz), Q61, Q63=A, Q65=A, Q66=A, Q73 (rzeki Dużo na małej mapie: pytanie w turnieju), **Q74 OTWARTE** (patrz niżej).

## 5. Zadanie bieżące właściciela (2026-12-07)
Właściciel zgłosił: „na każdym poziomie, jeżeli chodzi o ilość rzek, rzek było jak najwięcej, w zależności od poziomu oraz na każdym lądzie, niezależnie od wielkości lądu”. Zlecił: pełna specyfikacja parametrów × Mało/Normalnie/Dużo (zrobione: `RAPORT-RZEKI-PELNY.md` i `raport-rzeki.html` w tym katalogu; pełne źródło w `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1/` + `pomiary/`, `refs/keep/RIVSPEC-r1-fc` 072a56ace), analiza reguł (`R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1`, `refs/keep/RIVMAX-r1-fc` 309db0911), pytanie Q74 (`.../R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-DECISION-Q74/TURNIEJ-C018-SEDZIA.md` + `FAKTY.md`; rekomendacja turnieju: wariant B). Właściciel chciał najpierw przeczytać raport i potem analizować „drzewa” rzek. Po raporcie poprosił jeszcze o: (1) analizę każdego parametru pod kątem modyfikacji; (2) co się dzieje, gdy parametr nie może być spełniony. Odpowiedź w czacie głównym jest streszczona w §6.

## 6. Wnioski z analizy kodu (czat główny, 2026-12-07; z odczytu `origin/main` gen-helpers.ts, NIE z pomiaru)
**Gdy parametr nie może być spełniony — zasada „wszystko albo nic”:**
- Główna: rośnie od ujścia w głąb lądu do maks. długości lub braku dozwolonych pól; jeśli wyszła < minLen (Mało 15 / Normalnie 25 / Dużo 35 przy Standardowym) → ODRZUCONA w całości, ujście oznaczone jako nieudane (`failed`), nie próbowane ponownie. Brak łagodniejszego minimum. Wyjątek: maksLen (45/75/90) tylko obcina wzrost.
- Prób głównych `want*6+10`, każde ujście raz; po wyczerpaniu ląd może mieć 0 głównych.
- Drzewo 1:4:16: główna wymaga 4 średnich, każda 4 małych (do 12 podejść); jeśli niekompletne → cała główna wycofana (rollback) i potem ponownie czyszczona przez `riverTreePruneToRatio` i `enforceRiverTreeParentRatio` (końcowy filtr zostawia tylko kompletne drzewa + krótkie cieki na lądach 8–56). Dopływy: docelowo średni 12 / mały 3, minimum 6 / 2 (mogą być krótsze, nie krótsze niż minimum).
- Bufor od morza (≥2) i `canRiverDrainStep`: krok zabroniony → rzeka szuka innej drogi lub kończy wcześniej → < minLen → odrzucona.
- Limit odstępu ujść (2 dla mas 5–20, 7 dla 56+): dokładanie głównych w największej luce; gdy się nie da, luka zostaje (test odstępu czerwony).
- Cel pokrycia wnętrza Q56: pętla dokładania krótkich cieków, kończy gdy cel osiągnięty/postój/limit rund; niezaspokojone wnętrze zostaje bez rzeki, bez błędu.
- Krótkie cieki: za długi / wejście na zajęte pole → odrzucony, następne ujście.
- Dosiew (topUp, komórki siatki, 5/6/6): HIPOTEZA (niezmierzona): dołożone ścieżki niebędące kompletnymi drzewami są usuwane przez końcowy `enforceRiverTreeParentRatio`.
**Hipoteza centralna (do zmierzenia w RIVFAIL):** Dużo wymaga głównej ≥35 pól, więc małe lądy jej nie mieszczą i nie dostają żadnej rzeki z drzewa (cała główna wycofana), a Mało (15) i Normalnie (25) czasem się mieszczą — stąd odwrócenie liczby głównych (wyspy 7,0/3,7/0,7) i brak działania poziomu na małych lądach. Kod ma liczniki per ląd (`onMassDiagnostics`: rawTooShort, finalizeRejected, failedFullTrees, bestMeds, bestValidMeds, maxMainPathLength).

**Sugestie modyfikacji (propozycje, nic nie wdrożone; wg ważności):**
1. minLen głównej zależny od wielkości lądu i monotoniczny (Mało ≥ Normalnie ≥ Dużo); E1 (35→25) potwierdza kierunek (główne ×1,3–×8; suma rzek wyspy −9%, pangea +12% — mierzyć razem z krótkimi ciekami).
2. Łagodniejsza proporcja drzewa na małych lądach (np. 1:2:4 poniżej ~300 pól) — zamiast zera częściowe drzewo (najsilniejsza zmiana; ryzyko wyglądu).
3. Próg drzewa 57 ma sens dopiero z punktem 2 (samo obniżenie: +2–3%, E2).
4. Krótkie cieki zależne od poziomu (maks. długość 8→12 na Dużo, więcej cieków na lądach 8–56; próg 8→5 pól kosztuje +0,3–1,1% rzek, E3).
5. Limit odstępu ujść zależny od poziomu (np. Mało 7 / Normalnie 5 / Dużo 3; dla mas 5–20 minimum 3 zamiast 2).
6. „Minimum głównych” zależne od poziomu (np. 1/1/2 od ~100 pól) zamiast samego mnożnika 0,6/1/3.
7. maxMediums/maxSmalls (5/6/10, 6/8/12) powyżej wymogu 4/4 pomagają tylko jako zapas prób — uprościć.
8. Dolne granice długości dopływów na małych lądach obniżyć, by kompletne drzewo się mieściło.
9. Cel pokrycia wnętrza: więcej rund dokładania na Dużo.
10. Sprzątanie: `tierCap` bez efektu (E4), siatka N×N, `river_scale`, `maxRiversForMapAndDensity` (martwy kod).
11. Osobne strumienie losowań dla rzek (E5: poziom przesuwa całą mapę za rzekami) — zmienia KAŻDĄ mapę, decyzja właściciela.
Rekomendowana kolejność: najpierw RIVFAIL (pomiar), potem zmiany 1+2+5 razem (wzajemnie zależne).

## 7. Zadania do wykonania (kolejność)
1. **RIVFAIL** (pomiar, zero zmian gry): na 6 ziarnach × Kontynenty/Wyspy/Pangea × Mało/Normalnie/Dużo, Standardowy rozmiar (+ jeden Mały), ustawienia maksymalne, kopie pomiarowe poza repo: ile lądów 57–300 pól dostaje główną; ile odpada na „trasa za krótka” (rawTooShort), ile na niekompletnym drzewie (failedFullTrees), ile usuwa końcowy filtr (`removedPaths` z `enforceRiverTreeParentRatio`); czy ścieżki dosiewu przeżywają filtr; rozkład maxMainPathLength per wielkość lądu. Pomiary sekwencyjnie, zapisz load. Zacznij od odtworzenia narzędzi z `refs/keep/RIVSPEC-r1-fc` (`pomiary/harness/`, `params-dump-v2.cjs`).
2. Na podstawie RIVFAIL: pytanie Q74 w nowej, sprecyzowanej postaci (przez turniej C-018 — wzorzec skryptu: `WEB-TURNIEJ-Q93.js` w scratchpadzie czatu głównego; zbuduj analogiczny dla Twoich FAKTY w katalogu `dyspozycje/autobot/runs/<ID-pytania>/`).
3. Po odpowiedzi: implementacja wybranego wariantu jako temat Workflow (dispatch → Operator… → FC), test czerwony→zielony, test tożsamości map tam, gdzie wynik ma NIE ulec zmianie, pomiar czasu generowania przed/po (czas wzrósł ~3× w kandydacie 966 przed SPEEDUP — pilnuj).
4. Kandydat do czatu głównego → integracja i deploy (zgoda właściciela na FALĘ).

## 8. Dalsze odniesienia
- Rejestr historii rzek: `dyspozycje/REJESTR-PROSB-I-ZADAN.md` (szukaj „RIVER”, „RIVQ”, „RIVSLOW”, „WORLDDENSITY”, „SPEEDUP”).
- Testy rzek: `gra/tools/river-*-test.cjs` (część czerwonych przedistniejących: river-grid-coverage 11/6, river-sea-buffer 6/3, river-mouth-gap-enforce 2/2 po cherry-picku).
- Zasada testowania: wszystkie testy/pomiary przy maksymalnych ustawieniach (poziom Dużo, pełne gęstości).
- `PYTANIA-OTWARTE.md`: wpisy ECHO decyzji właściciela (grep „Q40”, „Q55”, „Q56”, „Q61”, „Q63”, „Q65”, „Q66”, „Q73”, „Q74”).

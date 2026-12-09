# R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar + weryfikacja na żywo; zero zmian kodu gry)
TEMAT: R-WEB-STOCKPILE-DEFAULT-ON-LIVE-AND-GROWTH-MEASURE-Q1
GOAL: zweryfikować w żywej przeglądarce i pomiarem, że „Korzystaj z zapasów” domyślnie włączone (FALA 979) działa i jaki ma skutek.
BAZA: d16e1d04497b39412922bf79c0cab8e95b3fd1da; KANDYDAT: ec5487c71f0f43952edf422e0a7a005ac3f5c850 (potomek bazy, tylko raport + pomiary).

## ZMIANY/COMMIT
- Allowlista (git diff --name-only baza..kandydat): wyłącznie `runs/<ID>/10-operator-claude.md`, 4x `pomiary/*.png`, `pomiary/live-wynik.json`. Brak zmian w `gra/`. SPEŁNIONE.
- Mutacja robocza w moim worktree (usunięcie domyślnego dodania właścicieli do `autoRationsStockpileOwners` w main.ts) została cofnięta (`git checkout -- gra/src/main.ts`); nie zacommitowana.

## TESTY (własne, odtworzone)
1. `npx tsc --noEmit` (gra/, kandydat): 1 błąd TS2488 `src/ui/eventViewport.ts(38,24)` — identycznie jak raportuje Operator; przedistniejący, poza zakresem (kandydat nie zmienia gra/).
2. Kod domyślnego stanu: `gra/src/main.ts` ~6683–6689 (Q110=A) — przy nowej grze `autoRationsStockpileOwners` = wszyscy `humanOwnerIds`; wczytanie zapisu (~53796–53801) czyści zbiór i czyta `meta.autoRationsStockpileOwners` (zapis zachowuje wartość; stary zapis bez pola → wyłączone, zgodnie z „tylko nowe gry”).
3. LIVE (własny build `vite build --outDir /tmp/ev-stock/dist` z ec5487c71, Chrome 1920x1080, `?civTest=1`, `startNewGame('hard',3,'hard',false)`, `foundPlayerStartCity`, `openEmpirePanel('spichlerz')`, odczyt `input[data-autofeed-stockpile]`):
   - A: domyślnie checked=true; po `saveLoadRoundTrip` true.
   - B: domyślnie true; po ręcznym kliknięciu false; po round-trip false.
   - pageerror: 0 w obu przebiegach. Wynik zgodny z `live-wynik.json` Operatora.
4. MUTACJA (własna): po usunięciu dodania domyślnego build `/tmp/ev-stock/dist-mut` daje A: default=false, B: default=false, po kliknięciu true — sondę live ocenia więc rozróżnia stan domyślny (nie jest tautologią). Cofnięta.
5. Zrzuty: 01-A (ON), 02-B (OFF, gałka z lewej) czytelne; wycinki małe, ciemny motyw.
6. TEKSTY: własny grep (docs/, wikiBundle.json, gra/src/ui, gra/src/game, main.ts) na „Korzystaj z zapas”, „przełącznik … zapas”, „Auto-Żywienie” w wiki — jedyne trafienia to etykieta/tooltip w `empireDetailPanel.ts:280–289` (bez wzmianki o stanie domyślnym). Lista do poprawy PUSTA — potwierdzam wniosek Operatora.

## ZARZUTY
1. POMIAR 40 TUR (pkt 2 dispatchu) — NIE ZMIERZONO, uzasadnienie niewystarczające. Operator podaje jako powód brak migawki `main.ts.post2` w scratchpadzie poprzedniej rundy, ale narzędzia łańcucha (`patch-active.py`, `patch-clean.py`, `build2.sh`, `run4.cjs`, `phase.py`, `analyze3.py`…) są wersjonowane w `runs/R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1/pomiary-r3/narzedzia/` na gałęzi dispatchów (`origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0`), a baza FALI 978 (3e81324e8) istnieje (`git cat-file -t` = commit). Raport nie dokumentuje żadnej próby odtworzenia ani jej niepowodzenia (brak logu, brak wskazania, który krok pękł); „nie mieści się w tej rundzie” to szacunek, nie pomiar. Dispatch dopuszczał NIE ZMIERZONO tylko gdy „nie da się odtworzyć w czasie”; to nie zostało wykazane. Skutek: brak odpowiedzi „jaki skutek ma zmiana dla gracza” (wzrost %/turę, zapas żywności, luka AI−gracz) — połowa GOAL otwarta. Dodatkowo: gracz pasywny w serii B miał ustawienie wyłączone, więc pomiar ma sens tylko jako baza-vs-kandydat dla pasywnego; to zadanie pozostaje do wykonania (osobna runda/temat).
2. Zakres „LIVE” węższy niż sugeruje nagłówek: „zapis→wczytanie” to `saveLoadRoundTrip` (snapshot/restore w pamięci), nie okno Zapisz/Wczytaj ani plik z dysku — Operator to jawnie zaznacza w NOCIE; ocena: uczciwie opisane, ale scenariusz „zapis na dysk → wczytanie” NIE ZMIERZONO (mój przebieg używa tego samego haka, więc też go nie zamyka).
3. (drobny) `pomiary/01-B-wylaczone-recznie-panel-domyslnie.png` przedstawia stan DOMYŚLNY (ON) pod nazwą „wyłączone ręcznie”; zrzut stanu OFF jest dopiero w `02-B`. Nazwa mylna, bez wpływu na wynik.
4. (informacyjny, poza zakresem) 1 błąd tsc w `eventViewport.ts:38` na bazie — do osobnego tematu; Operator zgłosił poprawnie.

Brak: osłabionych testów (temat bez testów), zmian logiki gry poza zakresem, naruszenia allowlisty, zakazanych komend (build tylko do /tmp).

## BLOKADY
Brak. Zarzut 1 to luka merytoryczna, nie techniczna.

## RUNDY
1/5 (Evaluator; werdyktu końcowego nie wydaję).

## NASTĘPNY KROK
Obrona/FC: rozstrzygnąć zarzut 1 — albo osobny temat pomiaru 40 tur z użyciem narzędzi z pomiary-r3/narzedzia (baza 3e81324e8 vs d16e1d044, ziarna 42/7/123/4242, hard, max poziomy), albo świadome zamknięcie na LIVE+teksty ze zgodą orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

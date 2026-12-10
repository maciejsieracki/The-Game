# R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1 (ALLYDIAG, #443) — raport Operatora, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza na żywo z licznikami w buildzie POMIAROWYM; zmian kodu gry w repo: brak)
TEMAT: R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1
GOAL: ustalić na żywo, dlaczego w pełnych partiach AUTO (Trudny, dyplomacja trudna, pace wysoki, 8 cywilizacji) nie powstaje żaden sojusz komputer↔komputer i żadna wspólna wojna; podać liczby i siłę przyczyn. Bez rekomendacji zmian reguł (decyzja właściciela).
ZMIANY/COMMIT: tylko katalog `dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1/` (pomiary/, dane/, ten raport). `gra/` w repo bez zmian. Nakładka pomiarowa (overlay + licznik `window.__allyDiag`) żyje wyłącznie w kopii źródeł poza repo (`/home/user/alldiag-src`, usunięta po pomiarze) i w `pomiary/allydiag-patch.py`.
BAZA: cb96d2799864346d894112376b663f0748dbce0e (origin/main, FALA 987), wykonana w worktree `wf_502f8887-3ee-1` (detached).

## Wersja i parametry

- Bundle: vite build kopii `gra/` z cb96d27 + `overlay-diplo-startgame.py` (przekazanie diplomacyWarLevel) + `allydiag-patch.py` (liczniki, bez zmiany logiki). Build ponowiony po dodaniu rozkładu probek (ostatnie pomiary na buildzie z probkami).
- Parametry (read-back z `summary.json`, zgodny z argumentami): `unitCostPace: wysoki`, `difficulty: hard` (trudny), `diplomacyWarLevel: trudna`, `endTurnHelper: true`, 8 cywilizacji (owners: gracz + 7 AI), helper końca tury ON, `--hash 0`.
- Ziarna i długości: 60 tur — 4242, 7, 1337, 123; 100 tur — 4242, 7. Łącznie 6 partii, każda zakończona bez FATAL (exit 0).
- „Maksimum” zgodnie z zasadą testowania: trudność AI = najwyższa (trudny), dyplomacja = trudna, tempo kosztów = wysoki. NIE ZMIERZONO: 15 cywilizacji (kreator dopuszcza więcej niż 8; wg wcześniejszego audytu limit Epoki Kamienia to 8) i inne wielkości mapy — poza dispatchem, zostają jako otwarte.
- Uwaga: dwie wcześniejsze partie 60 tur (bez probek) zostały przerwane i odrzucone przed przebudową buildu; nie wchodzą do wyników.

## Wyniki (liczby z surowych rekordów `dane/kand-*/seed*.jsonl.gz`; zestawienie: `pomiary/zestawienie-allydiag.py`)

| Partia | Tury | Max Zaufanie | Max Relacja | Pary ≥90 Zaufanie / ≥130 Relacja | Sojusze AI↔AI (max naraz) | Próby toru AI→AI | Odmowy toru | Wojny AI↔AI pary (max) |
|---|---|---|---|---|---|---|---|---|
| 4242 | 60 | 30,74 | 60,74 | 0 / 0 | 0 | 396 | 396 (100 %) | 2 |
| 7 | 60 | 29,34 | 59,34 | 0 / 0 | 0 | 396 | 396 (100 %) | 3 |
| 1337 | 60 | 33,50 | 63,50 | 0 / 0 | 0 | 395 | 395 (100 %) | 3 |
| 123 | 60 | 31,11 | 61,11 | 0 / 0 | 0 | 392 | 392 (100 %) | 3 |
| 4242 | 100 | 31,89 | 61,89 | 0 / 0 | 0 | 676 | 676 (100 %) | 2 |
| 7 | 100 | 29,34 | 59,34 | 0 / 0 | 0 | 676 | 676 (100 %) | 3 |

Każda partia: 21 par AI↔AI (7 głównych cywilizacji AI w puli sojuszy; reszta odpada), żadnej pary nie spełniającej jednocześnie Zaufania ≥90 i Relacji ≥130 w żadnej turze.

### Przyczyna 1 (główna, siła: blokuje 100 % prób): bramka gotowości 0,54

- Wszystkie odmowy toru AI→AI mają jeden powód: `gotowość … poniżej progu 0.54` (`ai-ai-treaty-evaluate.ts:224`, krok 5 oceny). Kroki 1–4 (wojna, rozejm, granica, sojusz istniejący) nie zatrzymały żadnej próby, a kroki 6+ (rdzeń Zaufanie/Relacja) nie zostały osiągnięte.
- Probki gotowości w każdej partii (407–687 próbek): **gotowość = 0 w 100 % próbek**. Mechanizm: `diplomacy.ts` ~l. 1454–1474 — `willingnessAlly` > 0 dopiero, gdy `coreMet` albo (Zaufanie ≥ `minAllyZ` i Relacja ≥ `minAllyScore`). Przy zaobserwowanym Zaufaniu ≤ 33 i Relacji ≤ 64 warunek nie jest spełniony.
- Wniosek: w tych partiach zablokowany jest cały tor sojuszu — pierwszym (i jedynym widocznym) punktem odcięcia jest gotowość, a ta wynika z progów zaufania/relacji (przy czym dokładne wartości `minAllyZ`/`minAllyScore` po korekcie łatwości NIE ZMIERZONO — nie czytano ich w grze).

### Przyczyna 2 (siła: blokuje 100 % deklaracji wspólnej wojny): limit wojen naturalnych

- Wspólna wojna AI↔AI (`runAiAiSharedWarProposals`): ścieżka przechodzi wszystkie bramki R1/R2 i zgodę (`canProposeSharedWar` = 'ok' w 100 % ocen; `evaluateSharedWarAcceptance` = 'ok' w 3690–11012 ocenach na partię; `interCivWarBlockedForAi` = nie w 100 %), a następnie `declareSharedWarOnX` zwraca false w 100 % (`sw_declare=nie` = liczba akceptacji).
- Jedyną gałęzią zwracającą false w `declareSharedWarOnX` jest `warLimitAllowsDeclaration(b, x, 'naturalna')` (kod, `main.ts` ~l. 14632). Parametr `maxWojenNaturalnych = 1` (`diplomacy-war-limit-params.json`): dołączający B ma już wojnę naturalną, więc deklaracja jest odrzucana. (Zliczone pośrednio z kodu; licznika osobnego nie dodano.)
- Kilka wyjątków: `blokada_pokoju_B_X` (pakt/pokój B↔X) w 8–1838 ocenach na partię — nieistotne przy skali.

### Przyczyna 3 (strukturalna, do potwierdzenia): Relacja nie może dojść do 130

- Respekt AI↔AI w **wszystkich 4956 próbkach par** = 30 (wartość startowa), czyli Relacja = Zaufanie + 30. Aby Relacja ≥130, potrzeba Zaufania ≥100 (górny kraniec skali). Przy zachowanym respekcie rdzeń sojuszu (Zaufanie ≥90 **i** Relacja ≥130) jest praktycznie nieosiągalny.
- Przyczyna braku zmiany respektu AI↔AI NIE ZMIERZONO (możliwe: respekt AI↔AI nie jest aktualizowany w tym torze; wymaga osobnej diagnozy).

### Dynamika zaufania (odpowiedź na dispatch pkt 4 — liczby, nie przypuszczenia)

- Start par: Zaufanie 20 (startZaufanie). Mediana spada do ~0 w ciągu ok. 10–13 tur; po T13 pary ustalają się na 0 (podłoga) i przez resztę partii prawie nie wracają.
- Rozkład przyrostów pary-tura (wszystkie partie 60 tur): zmiana 0,0 w 2499 przypadkach; typowe spadki −3,0 (177), −2,6 (41), −2,9 (34); najczęstsze wzrosty +0,1…+0,6. Maks. wzrost jednorazowo +6,7, maks. spadek −17,5.
- Źródło spadku −3/turę NIE ZIDENTYFIKOWANE w tym przebiegu. Kandydaci wg nazw w `diplomacy-factors.ts`: kara za wspólną granicę (`ekspansjaGranica`, −3/turę) i urazy historyczne (−2/turę); spadki występują też w parach bez wspólnej granicy, więc to nie jedyne źródło.
- Wniosek: przy obecnym tempie (netto ujemnym) próg Zaufania 90 nie jest osiągalny w 60–100 turach. Wartości liczbowe (tempo wzrostu/spadku per tura) są z pomiaru, nie z przypuszczeń.

### Pozostałe liczniki (skumulowane z całej partii)

- Wspólna wojna AI↔AI: pary (A w wojnie z X, B nie w wojnie z A ani X) — naiwny warunek spełniony w 400–1500 trójkach na partię (suma po turach), max 4–6 par (A,X) naraz. Propozycje wspólnej wojny dochodzą do deklaracji: 0.
- Ulga wspólnego wroga (`sharedEnemyRelief`): 0 par z ulgą > 0 w każdej partii (wymaga trwającej wspólnej wojny — brak).
- Auto-wejście sojusznika (`joinAllyToWar`): 0 wywołań (brak sojuszy).
- Oferty wspólnej wojny AI→gracz (kanał ALLY1C): 2–8 na partię; nie analizowano ich akceptacji (poza zakresem).
- Wojny AI↔AI: 2–3 pary naraz (max). Wojny z graczem: nie zliczano w tym rozszerzeniu.

## Co to znaczy dla pytania właściciela (bez rekomendacji zmiany reguł)

- Zero sojuszy wynika z trzech warstw, w kolejności działania: (1) gotowość 0 (100 % odrzuceń) ← (2) Zaufanie ≤ ~33 i Relacja ≤ ~64 zbyt nisko; (3) respekt AI↔AI stały na 30 ogranicza Relację. Wspólna wojna jest dodatkowo zablokowana przez limit wojen naturalnych (100 % deklaracji).
- Siła przyczyn: pierwsza i druga warstwa wyjaśniają całość obserwowanych odrzuceń; trzecia (respekt) to osobny, niepotwierdzony jeszcze mechanizm.

## Ograniczenia (NIE ZMIERZONO tam, gdzie wpisano)

- Wartości progów po korekcie łatwości (`minAllyZ`, `minAllyScore`) — nie odczytywano w grze; wnioski o gotowości wynikają z tego, że wszystkie próbki dają 0.
- Przyczyna stałego respektu 30 — NIE ZMIERZONO.
- Źródło spadku zaufania −3/turę — NIE ZIDENTYFIKOWANE w pomiarze (kandydaci wymienieni wyżej).
- 15 cywilizacji i inne wielkości mapy — NIE ZMIERZONO (poza dispatchem).
- Skutek w innych trudnościach AI (łatwy/normalny) — poza zakresem.

## Dane i pliki

- Skrypty (ten katalog `pomiary/`): `run-alliances.cjs` (runner, + migawka `rec.allyDiag`), `run-lane-allydiag.sh` (pas partii), `allydiag-patch.py` (nakładka liczników, nie zmienia logiki), `overlay-diplo-startgame.py`, `live-harness-endturn.cjs`, `analiza.cjs`, `analiza-allydiag.py`, `zestawienie-allydiag.py`.
- Dane: `dane/kand-s<ziarno>-t<tury>/` — `seed<S>.jsonl.gz` (rekordy tur; pole `allyDiag` = rozkład Zaufania/Relacji, pary [a,b,Zaufanie,Relacja], probki toru, skumulowane liczniki), `seed<S>.summary.json`, `seed<S>.state.json`, `seed<S>.events.log`, `run.log`.
- Aby uruchomić zestawienie, rozpakuj `seed*.jsonl.gz` do `seed*.jsonl`.
- Bundle, profile i kopia źródeł poza repo usunięte po zebraniu danych.

## Uwagi dla orkiestratora

- Pomiar 60 tur trwa ok. 9–10 min na partię (3 równolegle na 4 CPU); 100 tur ok. 25 min.
- Wcześniejsze przebiegi w `pomiary/run-lane.sh` (baseline) wskazywały na nieistniejący worktree `wf_dd325610`/`wf_b9c02db5`; w tym przebiegu używano `GRA_DIR_OVERRIDE` i ścieżek bieżącego worktree.

NASTĘPNY KROK: orkiestrator decyduje, czy przeprowadzić osobny temat diagnozy respektu AI↔AI (czy jest aktualizowany) oraz odczyt progów `minAllyZ`/`minAllyScore` w grze; pytania o reguły — tylko przez turniej ABC (decyzja właściciela).
DEPLOY/PUSH: NIE WYKONANO

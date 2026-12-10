# R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1 — raport Operatora r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza na kopii poza repo; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-DIAG-BATTLE-S4B-ENGAGE-INVARIANT-VIOLATIONS-Q1
GOAL: rozstrzygnąć, czy 3 naruszenia niezmiennika „cel nie jest pierwszym wiążącym” w S4b (rydwany, ziarna 2, 4, 8) to (a) dozwolone przez USTALENIA (wyjątek rydwanów), (b) błąd gry, czy (c) przedistniejące na bazie.

## Wynik w jednym zdaniu

Odpowiedź: (b) BŁĄD GRY, nie wyjątek i nie artefakt. Naruszający jest zwykły wojownik piechoty (strona broniąca), nie rydwan. Cios wykonuje zamrożony plan ruchu z `_resolveAutoBatchAttack`, który omija sprawdzenie zwarcia. Wyjątek „uderz i odskocz” (Z10) tego nie tłumaczy. (c) jest wykluczone: baza 1cadf007d nie ma mechanizmu zwarcia w ogóle.

## Krok 1 — odtworzenie (kandydat ed46bfefe, kopia poza repo)

Kopia: `git archive ed46bfefe gra` do katalogu poza repo, `npm ci --ignore-scripts`, sonda `tools/battle-engagement-lock-entry.ts` z runnera `battle-engagement-lock-run.cjs` (Chromium `/usr/bin/google-chrome`, Vite dev, AUTO, prędkość idx 9 / speedMul 8, trudność ×1,05 symetrycznie, teren Równina). Scenariusz S4b: `Rydwan egipski:4` vs `Wojownik tyrreński:14`.

Sekwencje zdarzeń dla naruszeń (wyjście sondy z wpisem DBG, dodanym tylko w kopii):

- Ziarno 2: wiążący w zasięgu to `atk2` (33,75) i `atk0` (34,76); broniący `def0` (34,75) zadaje cios `atk0`, mimo że pierwszym wiążącym jest `atk2`. Stos: `_doAttack` ← `_resolveAutoBatchAttack` ← `_resolveAutoBatchMovement` ← krok planu auto-batch. Nie przez `_engagedLockStep` (LOCK_STEP, battleScene.ts ok. l. 6451).
- Ziarno 4: broniący `def9` (35,78), wiążący w zasięgu `atk1` (36,78) i `atk2` (35,77); `atk3` poza zasięgiem. Cios idzie w `atk2`, choć pierwszym wiążącym jest `atk1`. Stos ten sam (auto-batch).
- Ziarno 8: broniący `def4` (35,76), wiążący `atk2` (35,77) i `atk0` (34,76); cios w `atk0`, pierwszy wiążący `atk2`. Stos ten sam (auto-batch).

Wspólny mechanizm: w AUTO plan ruchu i ataku jest zamrażany przy planowaniu (`_launchAutoBatchResolution` → `_resolveAutoBatchMovement` → `_resolveAutoBatchAttack`, battleScene.ts ok. l. 6180–6245 i 6291–6340). `_resolveAutoBatchAttack` sprawdza tylko, czy cel żyje, jest wrogiem i jest w zasięgu. Nie sprawdza `engagedWith` ani kolejności wiążących. Zwarcie (`_engagedLockStep`, Q100=A „bije PIERWSZEGO wiążącego”) działa tylko przy aktywacji jednostki (LOCK_STEP), więc fala auto-batch je omija. Zwarcie powstaje w tej samej fali (wiązanie przez cios rydwanu), a zamrożony cel nie zostaje przeliczony.

## Krok 2 — poprawka sondy bazy

Nie była potrzebna jako wykonana czynność. Baza 1cadf007d nie zawiera `engagedWith`, `_engageMelee`, `_engagedLockStep` ani `_liveEngagers` (0 trafień w `battleScene.ts`). Mechanizmu zwarcia w bazie nie ma, więc licznik naruszeń nie ma tam czego mierzyć. Shim z dispatchu (`_liveEngagers → []`) nie odpowiada na pytanie.

Uwaga do dispatchu: nagłówek podaje bazę 1cadf007d, a treść DODATKU mówi o origin/main 1a571aee1. Obie są bazami bez zwarcia. Dispatch zawiera też sprzeczność: „BAZA = origin/main 1a571aee1” oraz „BAZA/KANDYDAT: 1cadf007d (origin/main)”, a bieżący origin/main to 8490ea96e. Nie rozstrzygałem tego, bo wynik nie zależy od wyboru bazy.

## Krok 3 — pomiar (kandydat ed46bfefe, ziarna 1–16, S4b, nie wykonano na bazie)

| Ziarna | Naruszenia (cel nie jest pierwszym wiążącym) | Jednostki |
|---|---|---|
| 1–8 | 3 (ziarna 2, 4, 8) | naruszający: piechota broniąca, wszystkie 3 przypadki przez auto-batch |
| 9–16 | 3 (ziarna 10, 11, 14) | NIE ZBADANO typu i ścieżki dla 10/11/14 (sonda zrzucała stos tylko dla 2/4/8) |

Razem 6 z 16 walk ma 1 naruszenie. Dla wszystkich 16 walk: rydwany (atakujący) przeżywają 4 z 4, obrońcy giną (0 żywych); rundy 15–19; `chariotStrikes` 0–4; `chariotBound` = 0 we wszystkich walkach (rydwan nigdy nie jest wiązany, zgodnie z wyjątkiem Z10).

Baza: NIE ZMIERZONO (brak mechanizmu, patrz krok 2). Ziarna 1–8 kandydata: pełna tabela w pliku wyjściowym (poza repo), ponieważ runner zapisuje surowy JSON.

Skala: pomiar był na poziomie maksymalnym (AUTO, prędkość 8, ×1,05 symetrycznie, „max=300000”). Ziarna z S4b nie były mierzone przy innych trudnościach ani terenach.

## Krok 4 — wniosek w języku gry

- Czy to dozwolone przez USTALENIA? NIE.
  - Z6 (Q99=A) i Q100=A: zablokowana jednostka bije wiążącego, z którym zwarła się pierwsza, dopóki żyje i stoi w zasięgu. Broniąca piechota wiązana przez dwóch rydwanów ma bić pierwszego z nich.
  - Z10 (rydwany „uderz i odskocz”) dotyczy ruchu samego rydwanu po ciosie. Nie zmienia tego, kogo piechota ma bić. Naruszający nie jest rydwanem.
  - Wniosek: odstępstwo od reguły, nie zamierzona przewaga.
- Skutek dla gracza: w AUTO piechota czasem bije drugiego rydwanu zamiast pierwszego. To zmienia kto ginie i kiedy, ale nie zmienia wyniku walki w mierzonych przypadkach (rydwany wygrywają 16/16 niezależnie). Dlatego jest to błąd reguły, nie błąd bilansu.
- Mechanizm w kodzie (kandydat ed46bfefe, kopia): `_resolveAutoBatchAttack` (ok. l. 6223–6245) wywołuje `_doAttack` na zamrożonym celu bez przeliczenia `_liveEngagers`. `_engagedLockStep` (ok. l. 9491–9504) wybiera `adjacent[0]`, ale tylko w LOCK_STEP (ok. l. 6451), czyli w aktywacji.
- Minimalna propozycja poprawki (bez kodowania w repo): na początku `_resolveAutoBatchAttack` (przed `_doAttack`), gdy atakujący ma żywych wiążących w zasięgu 1 (`_liveEngagers(attacker)` z filtrem `_canStrikeTargetFrom`), zamienić `target` na pierwszego z tej listy (ta sama reguła co `adjacent[0]` w `_engagedLockStep`). Alternatywa: pominąć cios i wywołać `done()`, jeśli lista jest pusta, ale cel zamrożony jest inny. Testy: dodać asercję `wrongTarget === 0` dla ziaren 2, 4, 8, 10, 11, 14 (S4b) i ponownie przebiegnąć S4b 1–16 oraz pełną listę `battle-engagement-lock-*` w kopii.

## Ryzyka i zastrzeżenia

- Nie zbadano ziaren 10, 11, 14 pod kątem ścieżki ani typu broniącego. Zakładam tę samą ścieżkę, ale to nie jest zmierzone.
- Nie badano innych scenariuszy (S1–S4a, S3) pod kątem tego samego naruszenia. Wniosek dotyczy tylko S4b.
- Nie wykonano bazy ani sprawdzenia czy naruszenie występuje na innej gałęzi niż ed46bfefe.
- Mechanizm potwierdzono stosem dla ziaren 2, 4, 8. Poprawki nie testowano.

## Uwagi dla orkiestratora (poza zakresem, do decyzji)

- Rydwany wygrywają 16/16 w S4b (AUTO, maksimum) przeciw 14 wojownikom tyrreńskim. Dla właściciela to pytanie o balans, nie o zwarcie. Nie zakładam tematu.
- Nagłówek dispatchu (baza 1cadf007d) i treść DODATKU (origin/main 1a571aee1) są sprzeczne co do bazy. Warto ujednolicić przy następnej rundzie.

## Pliki

- Kandydat: ed46bfefe (gałąź origin autobot-wip/INTEG-B7C-r1, tip 41146257a).
- Kopia pomiarowa (poza repo) usunięta po pracy: /home/user/vb-s4b-cand (usunięta).
- Surowe wyniki (poza repo): katalog scratchpad sesji, pliki cand-s4b.json, cand-s4b-9-16.json, dbg-2.json, dbg-4-8.json.

RUNDY: 1/5
NASTĘPNY KROK: orkiestrator decyduje o temacie poprawki `_resolveAutoBatchAttack` (zwarcie w fali auto-batch) i o wpisaniu go do kolejki jako błąd gry (bez pytania ABC, bo to kwestia zgodności z już zapisaną regułą Q100/Z6). Przed poprawką: dopisać pomiar ziaren 10, 11, 14 (typ i ścieżka).
TESTY: pomiar S4b ziarna 1–16 na kandydacie (wynik: 6 naruszeń, patrz tabela); baza: NIE ZMIERZONO; testy repo: NIE uruchamiano (zakaz zmian w repo, dozwolone tylko tsc/node tools).
BLOKADY: baza bez mechanizmu zwarcia, więc porównanie bazy nie ma sensu; brak sprawdzenia ziaren 10, 11, 14 pod kątem ścieżki.
DEPLOY/PUSH: NIE WYKONANO

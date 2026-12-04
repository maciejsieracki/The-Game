# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Final Control, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian gra/src)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: ustalić, czy AI w wojnie z graczem „przestaje atakować po T3” i czy brak przejęcia pustej stolicy w 4242 T5 to błąd gry; werdykt uczciwy.
ZMIANY/COMMIT: kandydat f213854ab (baza 0381db0230ab62d559a94945d6c97ee549f9a51d). `git merge-base --is-ancestor 0381db0230 f213854ab` = TAK. `git diff --stat 0381db0230 f213854ab`: 6 plików (10-operator-claude-r4.md, 30-obrona-claude.md, data/r4-scen-4242.json, data/r4-scen-777.json, gra/tools/ai-war-noattack-diag-live.cjs, gra/tools/ai-war-noattack-r4-patch-bundle.cjs); `gra/src`: ZERO zmian. Wszystko w allowliście (runs/<ID>/**, gra/tools/ai-war-noattack-*.cjs).

## Weryfikacja własna (tip f213854ab, gra/, świeże npm ci)
- `npx tsc --noEmit`: exit 0
- logic-test: LOGIC OK (213/213)
- tech-tree-test: 20 pass, 0 fail
- research-test: PASSED 33 / FAILED 0
- unit-replace-test: 21/21
- combat-test: 6/6 pass
- unit-power-test: 6 pass, 0 fail
- ai-test: 297 passed, 0 failed

Wszystkie zgodne z wartościami referencyjnymi; kod gry niezmieniony względem bazy.
Sprawdzenie kodu: ai.ts:4257-4261 (`if (appendAiGeneralCampaignOrders(...)) return commands;` przed krokiem 4) i pętla zbiórki ai.ts ~5617-5631 (move bez targetCityId) zgodne z opisem Operatora. Zmiany w diag-live to wyłącznie logowanie (phaseLog/pushLog).

## Ocena zarzutów Evaluatora i obrony (per zarzut)
1. Werdykt „ZAMIERZONE” przedwczesny — ZARZUT TRAFNY, obrona przyjęta i naprawiona: werdykt zastąpiony przez „mechanizm zmierzony; błąd vs zamierzone NIEROZSTRZYGNIĘTE -> pytanie ABC”. Wystarczające. ODDAL jako uwaga: 10-operator-claude-r4.md §3 nadal zawiera nieaktualne „ZAMIERZONE” — obowiązuje 30-obrona-claude.md (sekcja WERDYKT PO OBRONIE).
2. Brak kontroli parytetu gracz->puste miasto AI na żywo — TRAFNY, NIE ZMIERZONO (parytet z kodu: tryAutoCaptureEmptyCityAt). Nie blokuje: rozstrzygnięcie błąd/zamierzone jest decyzją o grze, nie faktem technicznym. ODDAL (uwaga; ewentualny osobny temat pomiarowy).
3. Brak 4242 T10–T12 i naturalnej wojny >=20 tur — TRAFNY, NIE ZMIERZONO (r1–r3: brak naturalnej wojny do T17–T21, więc częstość w grze naturalnej nieznana). ODDAL (uwaga).
4. Odstępstwo od dispatchu (esbuild+patch zamiast vite build; poziom „maksymalny”) — TRAFNY, jawnie przyznany w obronie; haki tylko odczytowe, zero zmian gra/src, ryzyko niskie. Poziom użyty wymieniony w obronie (Trudny, koszt jednostek Wysoki, mapa Mała, 9 rywali, rzeki Dużo, barbarzyńcy/dyplomacja/kultura trudne) — „maksimum wg harnessu”, nie zweryfikowane jako absolutne. ODDAL (uwaga).
5. Realna luka AI przy pustej stolicy w zbiórce — TRAFNY i przyjęty; kandydat ABC idzie do turnieju C-018, nie jest zamykany jako „zamierzone”. ODDAL (do orkiestratora).

Żaden zarzut nie wymaga naprawy (NAPRAW/FAIL): braki są pomiarowe i nie zmieniają zmierzonego mechanizmu ani rozstrzygnięcia (decyzja produktowa).

## Ustalenia zmierzone
- Hipoteza „AI przestaje atakować po T3” OBALONA: ziarno 777 — ataki T4, przejęcie stolicy T5 (gameOver T6); ziarno 4242 — atak T4, potem brak celu w zasięgu.
- 4242 T3–T8: wszystkie rozkazy jednostek civtest-* z pętli zbiórki kampanii wodza (ai.ts:5617-5631) wywołanej z ai.ts:4258-4261, która zwraca rozkazy przed krokiem 4/4b; w T5 jednostka przy dystansie 1 od pustej stolicy gracza dostaje move bez targetCityId. 777 (camp=null): ścieżka 4b przejmuje miasto.
- Częstość w grze naturalnej: NIE ZMIERZONO.

## UWAGI-DLA-ORKIESTRATORA
- Kandydat pytania ABC (zachowanie AI przy pustym mieście gracza w trakcie zbiórki armii wodza; A: przejmuje od razu / B: obecne / C: przejmuje poza zbiórką) przepuść przez turniej C-018 przed pokazaniem właścicielowi; język skutków dla gry (szkic w 30-obrona-claude.md). Przy A/C: zmiana w ai.ts ~5617 + test decideAITurn (stan 4242 T5) i mutacja.
- Opcjonalny osobny temat pomiarowy: parytet gracz->puste miasto AI na żywo, 4242 T10–T12, naturalna wojna >=20 tur (tylko jeśli decyzja ABC tego wymaga).
- 10-operator-claude-r4.md ma nieaktualny werdykt ZAMIERZONE (zastąpiony obroną).

BLOKADY: brak technicznych. NIE ZMIERZONO: jak wyżej.
RUNDY: 4/5 (runda 5 niepotrzebna — wynik wymaga decyzji właściciela, nie kolejnego pomiaru).
NASTĘPNY KROK: integracja dokumentacyjna orkiestratora (zero zmian gry, bez deployu); turniej C-018 dla kandydata ABC.
DEPLOY/PUSH: NIE WYKONANO

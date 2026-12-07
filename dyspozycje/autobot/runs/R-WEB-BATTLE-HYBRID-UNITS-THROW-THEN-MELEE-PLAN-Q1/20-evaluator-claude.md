# R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1 — raport Evaluatora (claude)

STATUS: FAIL (zarzuty 1-4 do poprawy przez Operatora; pozostałe to uwagi)
DOMAIN: GAME (temat planistyczny)
TEMAT: R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1
GOAL: plan zmiany jednostek hybrydowych (zasięg wręcz 1 + dystansowy; rzuty do wyczerpania pocisków, potem zwarcie), W1/W2 z rekomendacją.
ZMIANY-COMMIT: oceniany kandydat e74abb9b1 (baza f3239c6ea). `git diff --name-only f3239c6ea..e74abb9b1` = wyłącznie runs/<ID>/10-operator-claude.md (allowlista OK; zero zmian gra/src, gra/data, gra/tools; brak katalogu pomiary/).
TESTY: tsc / 5 bramek referencyjnych / testy tematu: NIE DOTYCZY (temat planistyczny, zero zmian kodu; w worktree brak gra/node_modules, nie instalowano). Własna weryfikacja = odczyt danych i kodu: units.json (75 wpisów; lista zgodna z tabelami 1a-1d: 6 hybryd, 4 jednostki zwarcia z zasięgiem 2 bez pocisków, Katapulta); numery linii 1444-1452, 1476-1487, 1491, 8552, 9318, 9889-9891, 8959/8977/9013, 5573-5576 potwierdzone. Mutacja własna: nie dotyczy (brak testów dowodowych).
BLOKADY: brak
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Final Control / decyzja orkiestratora; Operator r2 poprawia zarzuty 1-4.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. Pkt 3 dispatchu (pomiar stanu obecnego) niewykonany bez dobrego powodu. Raport 10-operator-claude.md §3 i §7: "brak node_modules; instalacja nie wykonana". Dispatch wprost dopuszczał `npm ci --ignore-scripts` (wolne ok. 14 GB, sprawdzone). Brak runs/<ID>/pomiary/. Dwie kluczowe tezy planu (hybryda nie wchodzi w regułę zwarcia; liczba rzutów na turę i kroki po ciosie) pozostają hipotezami. Formalnie jawne NIE ZMIERZONO spełnia kryterium binarne (c), ale powód jest niewystarczający.
2. Błędny opis mechanizmu w §2d (battleScene.ts:8551-8580, 9318-9335 i `_fullMoveRuleActive` tuż pod 9335). Raport: "Reguła po ciosie wymaga zatrzasku → hybryda może nie wejść w regułę". W kodzie `_meleeLatched` jest zatrzaskiem CAŁEJ BITWY (zapala go dowolna jednostka `!rangedBase`), a `_fullMoveRuleActive(ru)` nie sprawdza `rangedBase` danej jednostki. Gdy zatrzask działa, Hastati (rangedBase=true) PODLEGAJĄ regule i ONE_STRIKE (rzut liczy się jako jedyny cios w rundzie). Prawdziwy skutek: hybryda sama nie zapala zatrzasku, a w bitwie złożonej wyłącznie z hybryd/strzelców reguła nie włącza się wcale. Plan (§4b) opiera "usunięcie błędu 2d" na błędnej diagnozie, więc Paczka B może poprawiać nie to, co trzeba.
3. §1a podaje "Atak (wręcz)" z kolumny `Atak`, a silnik (combat.ts:124, unit-power.ts:122) czyta `meleeAttack`/`missileAttack`. Różnice niewidoczne w raporcie: Hastati Atak 6 vs meleeAttack 7; Konnica łucznicza 14 vs 8; Rydwan egipski 8 vs 12; Jeździec z oszczepami 14 vs 12. Teza "każda ma osobną wartość ataku wręcz i dystansowego" nie wskazuje, która rodzina pól jest używana; plan siły (§4c) i decyzja nr 4 tego wymagają. (`Atak dystansowy` = `missileAttack` — sprawdzone, równe.)
4. Sprzeczności wewnętrzne w ocenie W1/W2: §4b — W2 "najbardziej inwazyjny wariant"; §4d — W2 "najmniej zmian w silniku"; §6 pkt 1 — W2 "prostszy w kodzie". Rekomendacja W1 idzie wbrew słowom właściciela ("najrozsądniejsza" = W2) i jest uzasadniona sprzecznymi przesłankami. Brak analizy, jak W2 (rzut z sąsiedztwa) oddziałuje na KITE/primaryRanged.
5. Grep użyć `Zasięg ataku (hex)` niepełny (dispatch 2b: cały gra/src). Pominięte: main.ts:38322 (pole null w obiekcie garnizonu), game/siegeDefenders.ts:158 (to samo), render/units.ts:121 i 3263, render/jednostki-z3-plemiona.ts, render/braz-konnica-opus5.ts, render/zelazo-* (opisy). Większość to teksty/null, ale tabela 2g jest niekompletna i nie ocenia ich wpływu.
6. "Odnowienie amunicji: NIE USTALONO" (§2e, §4g, §6 pkt 6, §7), mimo że sam raport stwierdza brak przypisań `ammoLeft` poza inicjalizacją i l. 9890 — kod daje odpowiedź (brak odnowienia w bitwie), więc to ustalone. Podobnie "Ręczne UI rozkazów dla hybryd: NIE USTALONO", a dispatch 4b wymaga opisu trybu ręcznego i podpowiedzi zasięgu (battleScene.ts ok. 12178, 19581 dostępne do odczytu).
7. Drobne: §4a "76 wpisów (75 + ewentualny duplikat)" — plik ma 75 (sprawdzone); §1a odsyła do "pkt 6, rozbieżności", a są w pkt 5; §5 pomija, że braz-rydwan-konny-opus5.ts:5 mówi "Atak dystansowy=0" (obok l. 85 "6") — dwie wartości w jednym pliku.

Elementy sprawdzone bez zarzutu: spis jednostek (liczby zgodne z units.json), `attackRange`/`isRanged`/`canShoot`, zużycie amunicji, `reach = canShoot ? range : 1`, ONE_STRIKE, `_meleeContactNow` używa statycznego `!u.rangedBase`, jednostki bez pocisków mają amunicję nieograniczoną (ammoCount → Infinity), rozbieżności komentarzy Jeździec (2 vs 14) i Konnica (6 vs 12), lista testów 4e istnieje w gra/tools, lista decyzji do właściciela sensowna.

UWAGI-DLA-ORKIESTRATORA: pomiar w stylu SIDESYM (Hastati 10 vs 10) zlecić w r2 tego samego ID, z `npm ci --ignore-scripts`.

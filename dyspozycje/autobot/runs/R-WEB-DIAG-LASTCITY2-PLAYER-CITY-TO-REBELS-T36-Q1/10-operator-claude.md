STATUS: DECISION_REQUIRED
DOMAIN: GAME (diagnoza, runda 2 = wyłącznie pomiary; zero zmian kodu gry)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: ustalić przyczynę przejścia jedynego miasta gracza (Memfis) do rebeliantów (-99) i rozstrzygnąć A (zamierzona reguła), B (artefakt harnessu), C (błąd gry).
ZMIANY/COMMIT: kod gry nietknięty (baza 300a9b249 = raporty r1; kod = main 567814d09). Zmieniony tylko runs/<ID>/** (raport + surowe pomiary w pomiary-r2/). SHA: patrz sekcja COMMIT na końcu.
RUNDY: 2/5 (Operator HAIKU). Wykonano: K0 (ścisły), K0b (z obejściem bramki skarbca, tylko w kopii pomiarowej), K1 (garnizon), K3 i K4 z surowych danych. K2 NIE ZMIERZONO.

## 1. Metoda (wszystko poza repo gry)
- Kopia gra/ w /tmp/lc2/kopia: `tools/egypt-growth-audit-patch.cjs` (ustawienia maksymalne: racja 6, Praca 100%, koszt jednostek „wysoki”, barbarzyńcy „trudny”, kultura/religia „trudny”, civTypesCount 14) + własna instrumentacja: pola porPct/prawPct/szczęście/Porządek/linie szczęścia i Prawa w `__cityOwnerChangeLogDebug.humanCities()` (diff: pomiary-r2/narzedzia/PATCH-pomiar-main.ts.diff).
- Build: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/lc2/dist3` (npm ci --ignore-scripts w gra/). Runner: headless Chromium, realny doStartGame, realne endTurn, ziarna 123, 42, 7, 4242, do T40, egipt, trudność „normal”, pace „normalny”, koszt „wysoki”.
- Trudność: dispatch wskazał „normalny” (jak VANISH); zasada testowania (maksimum) wymagałaby „trudny”. Pomiar na „trudny” NIE WYKONANO (do decyzji orkiestratora).
- Odtworzenie: jedyne zmienne między wariantami K0b/K1 to obejście bramki (wspólne) oraz wstrzyknięcie jednostki (K1).

## 2. Wyniki (tura buntu / stan do T40, dane surowe z JSON)
| ziarno | K0 ścisły (bramka skarbca aktywna) | K0b (bramka obejściem, pasywny) | K1 (+1 Wojownik w mieście w T0) |
|---|---|---|---|
| 123 | BLOKADA końca tury w T22 (skarbiec: „zabraknie 13”, nawet max podatek nie wystarcza) | BUNT w turze 39 (transfer -99); łaska 3→0 w T35–T38 | brak buntu; garnizon zginął w T31; miasto zdobyte przez właściciela 9 w T40 (ścieżka applyCityCaptureToMap, NIE rebelia) |
| 42 | BLOKADA w T22 | brak buntu do T40 (garnizon 2 jedn. żyje; Porządek 50) | brak buntu do T40 (garnizon 3 jedn. żyje) |
| 7 | brak blokady do T40 | brak buntu do T40 (Porządek 44) | brak buntu do T40 (Porządek 53) |
| 4242 | BLOKADA w T18 | brak buntu do T40 (garnizon zginął w T21; porPct 15,6 od T32 — 3,6 pkt nad progiem) | brak buntu do T40 (garnizon zginął w T23; porPct 15,6) |

Porównanie z VANISH (r1): tam bunt 123 w T36 i 42 w T37. Tu: 123 w T39 (K0b), 42 nie. Różnica NIE ROZSTRZYGNIĘTA (inny przebieg wzrostu i utrata garnizonu; bramka skarbca w K0 blokuje start w 3 z 4 ziaren — patrz UWAGI).

## 3. Łańcuch przyczyn z surowych danych (ziarno 123, K0b, miasto Memfis)
Wartości: porPct = wynik Porządku łącznie (próg buntu 12), szPct = szczęście, prawPct = Prawo.
- T2–T12: porPct 61,4 → 56,8 (rośnie pop 1→3); Prawo 92,3 → 89,2 (linia „Garnizon (2 jedn.)” = 40 pkt).
- T13: porPct 49,3 (pop 3), Prawo 82,8.
- T22 → T23: jednostki 2 → 0 (garnizon usunięty w walce, bez rozkazu). T24: Prawo 82,8 → 23,7 (linia Garnizonu znika), porPct 49,3 → 19,8 (nadal ≥12).
- T27 pop 4; T28–T33: porPct 14,8–15,7; linia „Osiedle (4 mieszk.)” w Prawie = 2, w szczęściu = 5.
- T34 pop 5; T35: linia „Osiedle” znika (w Prawie −2, w szczęściu −5), szPct 11,5 → 2,2, prawPct 19,9 → 16,5, porPct 15,7 → 9,4 < 12 → START ŁASKI = 3 (T35); 2 (T36); 1 (T37); 0 (T38); T39 transfer do rebeliantów (own 0 → −99; zapis w logu: `transferCityToRebelFactionWithLedger`, turn 39).
- Spadek Prawa 19,9 → 16,5 przy pop 5 = utrata linii „Osiedle” (p > 4 → 0; society-breakdown.ts:346).

Ziarno 42 (K0b): garnizon 2 jedn. żyje do T40 — Prawo 82,8 — porPct 49–50 → brak łaski. Ziarno 4242 (K0b): garnizon zginął T21; porPct 27,5 (T22) → 22,2 → 15,6 (T32); pop 5 dopiero w T31; bez łaski. Ziarno 7: porPct 43–44, brak łaski.

## 4. Mechanizm w kodzie (potwierdzony danymi)
- Próg buntu REVOLT_CRITICAL_POR_PCT = 12, łaska REVOLT_GRACE_TURNS = 3 — society-breakdown.ts:218–219; updateRevoltGrace :1261.
- Bramka startu buntu shouldStartCityRebellion — society-breakdown.ts:522.
- Transfer do rebeliantów: main.ts:42162 (transferCityToRebelFactionWithLedger), REBEL_FACTION_OWNER_ID = -99 (society-breakdown.ts:232).
- Osiedle tylko dla pop 1–4 (pickOsiedlePopBonus: `if (p < 1 || p > 4) return 0`, society-breakdown.ts:346) — skok −5 szczęścia i −2 Prawa w jednej turze przy 5. mieszkańcu.
- Garnizon w Prawie: perUnit 20 × liczba jednostek (society-breakdown.ts:945 „Garnizon (N jedn.)”). Brak jednostek = brak linii.
- Wniosek: przy pasywnym graczu, którego jednostki giną w centrum miasta, Porządek spada poniżej 12 po przejściu 4→5 mieszkańców i bunt następuje po czterech turach. Przy utrzymanym garnizonie (K1) porPct 53–65 i bunt nie występuje.

## 5. Dodatkowe pomiary
- K3 (surowe dane tura→stan Memfis T26–T40): w sekcji 3 oraz w pomiary-r2/surowe/K0b-*.json.gz (pola humanCities). Składniki szczęścia w T22: kultura +6, religia +6, Osiedle +8, Wysokie podatki −7,78, Zaopatrzenie −4. NIE ZMIERZONO: barbarzyńcy w promieniu 5 heksów i oblężenie (nie zarejestrowane w runnerze).
- K4 (instrumentacja zmiany właściciela): zapis tylko dla bunt K0b-123 (T39, transferCityToRebelFactionWithLedger); K1-123 zdobycie w T40 (applyCityCaptureToMap, właściciel 9). Hak noteCityOwnerChangeForTest (main.ts:5935) i __cityOwnerChangeLogDebug działały; w logu zapisy pochodzą też z innych miast (filtr po nazwie).
- K2 (niższe podatki): NIE ZMIERZONO — w harnessie nie ma hooka ustawiania podatku. Wyliczenie z linii (NIE POMIAR): usunięcie składnika „Wysokie podatki” (−7,78) podniosłoby szczęście o ok. 7,8 pkt, a Porządek przy porPct 9,4 o ok. 3,9 pkt — powyżej progu 12 w turze 35 dla ziarna 123.
- Seed 7 (K0 ścisły): bez blokady do T40.

## 6. Werdykt A/B/C
- C (błąd gry): NIE STWIERDZONO. Każdy krok łańcucha wynika z jawnej reguły w kodzie (próg, łaska, Osiedle, garnizon, transfer).
- B (artefakt harnessu): CZĘŚCIOWO. Warunkiem buntu w pomiarze była utrata garnizonu przez pasywnego gracza (jednostki giną w walce z barbarzyńcami w mieście). Ten mechanizm jest częściowo artefaktem (brak rozkazów), ale konsekwencja (Porządek poniżej 12 bez garnizonu) jest zgodna z regułami.
- A (zamierzona reguła): TAK, potwierdzona w kodzie i w danych. Bunt w realnej grze wymaga jednocześnie: brak lub utrata garnizonu ORAZ przejście 4→5 mieszkańców (utrata Osiedla) ORAZ Porządek poniżej 12 przez 4 tury. Z ≥4 ziaren: bunt w 1 (ziarno 123, tura 39, K0b). W realnej grze z utrzymanym garnizonem (K1, 4 ziarna do T40): 0 buntów.
- Zastrzeżenie: K1 nie jest aktywnym graczem (jednostka wstrzyknięta w T0, bez rozkazów i bez uzupełnień). Garnizon ginął w 2 z 4 ziaren (T23, T31). Realna gra z aktywnym graczem NIE ZMIERZONA.

## 7. DECISION_REQUIRED (pytanie projektowe, bez proponowania rozwiązania)
Temat: czy miasto gracza, które bez garnizonu urośnie z 4 do 5 mieszkańców, ma ryzykować bunt po czterech turach.
- Wariant A (bez zmiany): miasto, które przy 5. mieszkańcu nie ma garnizonu i ma niski porządek, po czterech turach może przejść do rebeliantów (w pomiarze: 1 z 4 ziaren).
- Wariant B (zmiana reguły): gracz zobaczy inny przebieg wzrostu miasta bez garnizonu; forma zmiany wymaga osobnego tematu.

## 8. NIE ZMIERZONO / luki
- K2 (podatki) i pomiar przy „trudny” (zasada maksimum): NIE ZMIERZONO.
- Aktywny gracz z garnizonem uzupełnianym i rozkazami: NIE ZMIERZONO.
- Barbarzyńcy w promieniu 5 i oblężenie (K3): NIE ZMIERZONO.
- Przyczyna różnicy wobec VANISH (bunt 42 T37 vs brak): NIE ROZSTRZYGNIĘTA.

## 9. UWAGI-DLA-ORKIESTRATORA
- BRAMKA SKARBCA (osobny kandydat, nie rozstrzygany): w ścisłym przebiegu (K0) pasywny gracz z jednostkami trafia w T18–T22 na „Nie można zakończyć tury. Skarbiec: zabraknie 13. Nawet maksymalny podatek nie wystarczy — rozwiąż jednostki” (harness nie ma przycisku rozwiązania). Obejście (K0b) tylko w kopii pomiarowej; w grze to zamierzona blokada (HIGHCOST r2). Pytanie: czy pasywny gracz ma taką blokadę zawsze — warto przekazać do TREASURYWARN.
- Rozbieżność trudności: dispatch (normalny) kontra zasada maksimum — zaznaczone wyżej.
- Surowe dane: pomiary-r2/surowe/ (K0-strict, K0b, K1; JSON.gz), narzędzia: pomiary-r2/narzedzia/ (run3g.cjs, an2.py, an3.py, PATCH-pomiar-main.ts.diff). Kopie pomiarowe i dist w /tmp usunięte po pomiarze.
- Brak zmian w grze: nie buduję, nie wdrażam; DEPLOY/PUSH: NIE WYKONANO.

NASTĘPNY KROK: orkiestrator: (1) zadać pytanie z §7 przez turniej C-018 (wariant A/B jak wyżej); (2) osobny temat pomiarowy: K1 z aktywnym graczem + pomiar podatków (K2) + barbarzyńcy (K3) na trudności „trudny”; (3) osobny kandydat: bramka skarbca pasywnego gracza (§9).
DEPLOY/PUSH: NIE WYKONANO

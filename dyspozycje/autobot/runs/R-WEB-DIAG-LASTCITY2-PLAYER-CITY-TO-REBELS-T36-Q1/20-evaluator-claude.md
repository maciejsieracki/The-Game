STATUS: FAIL
DOMAIN: GAME (diagnoza; kandydat bez zmian kodu gry)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: niezależna ocena kandydata 0fe48d59e4ff718a0d39c85d1c9054f863574b92 (baza 567814d095300f574029aa9567ac0797509851d9) — diagnoza przyczyny przejścia jedynego miasta gracza na rebeliantów w T36/T37.
ZMIANY-COMMIT: kandydat zmienia WYŁĄCZNIE runs/<ID>/10-operator-claude.md (git diff --name-only baza..kandydat = 1 plik, +73 linii). gra/ nietknięte. Ten raport: 20-evaluator-claude.md.

## Co sprawdziłem samodzielnie
1. Allowlista: OK (1 plik w runs/<ID>/, zero zmian w gra/src i gra/tools). Brak osłabionych testów (brak zmian testów). Brak zmian logiki gry.
2. Bramki (tsc, logic, tech-tree, research, unit-replace, combat) i mutacja: NIE URUCHAMIANO — kandydat nie zmienia kodu, więc wynik = wynik bazy; mutacja nie ma czego badać (brak testu dowodowego). Oznacza to brak jakiegokolwiek nowego dowodu testowego.
3. Dane: pobrałem surowe wyniki-R4-B-normalny-seed123/42.json.gz i wydrukowałem Memfis (python3 -I). Tabela operatora ZGADZA SIĘ z surowymi danymi: ziarno 123: T31 pop5 szPct 11,5/prawPct 19,9, grace None; T32 szPct 2,2/prawPct 16,5, grace 3; T33 2; T34 1; T35 0; T36 ownerId -99. Ziarno 42: grace 3 w T33, 0 w T36, -99 w T37.
4. Kod na bazie 567814d09: cytaty potwierdzone — REVOLT_CRITICAL_POR_PCT=12 i GRACE=3 (society-breakdown.ts:218-219), updateRevoltGrace (:1261-1300, logika 3→2→1→0→bunt zgodna), shouldStartCityRebellion (:522-), pickOsiedlePopBonus p>4→0 (:338-), computePorPct (:1124-), wagi 0,5/0,5 (order.ts:194-198), pętla Porządku main.ts:45676-45730, transferCityToRebelFactionWithLedger main.ts:42162-42170 (ownerId=-99), linia Garnizon society-breakdown.ts:940-950, kara brak garnizonu usunięta (:178, :983). Numery linii trafne.

## ZARZUTY
1. [KRYTERIA/KROK 3, brak serii kontrolnej] Dispatch (krok 3 i KRYTERIA "wynik serii kontrolnej") wymaga serii z AKTYWNYM graczem minimalnym (garnizon w mieście). Operator jej nie wykonał (raport §1, §5: NIE ZMIERZONO, "koszt czasu"), choć DODATEK dopuszczał vite build --outDir /tmp i nohup. Bez niej nie da się rozstrzygnąć A/B/C ani odpowiedzieć na pytanie "czy w realnej grze (aktywny gracz) może wystąpić" (krok 4). Wniosek §4 pkt 3 ("jedna jednostka w mieście wystarczyłaby") to hipoteza, nie pomiar.
2. [KRYTERIA, brak jasnego werdyktu A/B/C] Raport ogłasza jednocześnie "(B) częściowo", "(A) TAK" i "(C) NIE STWIERDZONO". To nie jest jeden werdykt; A i B wykluczają się jako przyczyna zasadnicza, a rozstrzygnięcie zależy właśnie od niezmierzonej serii kontrolnej (zarzut 1).
3. [KROK 2, brak instrumentacji] Dispatch żąda logu w funkcji zmieniającej właściciela na -99. Operator: "nie dokładano nowego logu"; ślad to tylko różnica dump T35→T36. Raport nie wspomina, że w repo istnieje już hak noteCityOwnerChangeForTest(..., 'transferCityToRebelFactionWithLedger') (main.ts:42166, komentarz "PLRREVOLT: instrumentacja") — gotowy mechanizm potwierdzenia źródła -99, niewykorzystany.
4. [KRYTERIA, tabela niepełna] Krok 2 żąda co turę: ludność, szczęście, lojalność, garnizon (liczba/siła), wrogów w pobliżu, zasoby, flagi (bunt, oblężenie). Tabela ma pop/szczęście/szPct/prawPct/grace/właściciel. Brak: garnizonu (dump.cities nie zawiera jednostek, unitLog T34 = rows [] — "brak garnizonu" NIE wynika z danych tego raportu, tylko z cudzego raportu VANISH), barbarzyńców w pobliżu, zasobów, oblężenia. Pełna tabela tylko dla jednego ziarna (42 i 4242 słownie).
5. [DOWÓD, przybliżenie zamiast surowego] Kolumna "(szPct+prawPct)/2" i wniosek "Porządek łącznie ~9,3 < 12" to ręczne przybliżenie operatora; surowy porPct z gry (dump go nie zawiera) NIE został zmierzony (raport sam to przyznaje). Dla ziarna 4242 (15,6 vs próg 12) ta sama arytmetyka bez weryfikacji.
6. [PRZEGAPIONE SKŁADNIKI W DANYCH] Surowy dump Memfis (ziarno 123, tura 34) ma w szLines: "Wysokie podatki (Zamożność 10%)" −7,78 oraz "Zaopatrzenie obywateli (surowce)" −4 (upkeep.missing: drewno, kamien, ceramika; happinessDelta −4), kultura +6, religia +6 przy kulturze 0. To składniki szczęścia porównywalne z utratą Osiedla (5); raport przypisuje spadek wyłącznie Osiedlu i nie rozważa, że pasywny gracz sam generuje wysokie podatki i braki surowców. Wniosek o "marginesie" (zarzut 5) je pomija.
7. [KRYTERIA krok 4, ≥4 ziaren] Ziarno 7 NIE ZMIERZONO; ziarno 4242 bez własnej tabeli tura→stan (tylko akapit). "2 z 3" zamiast wymaganych ≥4 — luka zgłoszona uczciwie, ale kryterium niespełnione.
8. [PYTANIE ABC niezgodne z zasadami] §6: wariant B ("reguła progu osiedla albo progu buntu zostaje zmieniona… forma zmiany wymaga osobnego tematu") nie opisuje skutku dla gracza ani konsekwencji implementacyjnej/testowej; wariant A bez ≥2 za/przeciw; użyty żargon ("próg osiedla", "próg buntu"). DECISION_REQUIRED jest przedwczesne, skoro A vs B nierozstrzygnięte (zarzuty 1–2) — pytanie o zmianę reguły może dotyczyć artefaktu harnessu.
9. [FORMA] Raport: "SHA: patrz sekcja COMMIT na końcu" — sekcji COMMIT brak; BLOKADY "brak blokad procesu" mimo niewykonania kroku dispatchu.

## Podsumowanie
Dane tabeli i cytaty kodu są wiarygodne (zweryfikowane na surowych danych i na bazie), ale temat NIE jest zamknięty: brak serii kontrolnej (jedyny sposób odróżnienia A od B), brak jednego werdyktu, brak pomiaru porPct i garnizonu, 2–3 ziarna zamiast ≥4. Rekomendacja: runda 2 z serią kontrolną (aktywny gracz z 1 jednostką w Memfis, ziarna 123/42/7/4242, do T40, maksimum ustawień), surowym porPct i garnizonem w dumpie.

TESTY: bez kodu — bramki identyczne jak baza; analiza danych python3 -I na surowych json.gz (wyniki wyżej).
BLOKADY: brak środowiskowych.
RUNDY: Evaluator rundy 1/5.
UWAGI-DLA-ORKIESTRATORA: pytanie §6 nie powinno iść do turnieju C-018 przed serią kontrolną.
NASTĘPNY KROK: Operator r2 (ten sam ID) z serią kontrolną.
DEPLOY-PUSH: NIE WYKONANO

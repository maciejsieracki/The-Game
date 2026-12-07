STATUS: FAIL
DOMAIN: GAME (diagnoza, tylko pomiary; kod gry nietknięty)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: niezależna ocena kandydata 57e4e0a34 (baza 653eea4ce8c5) — runda 3, Evaluator (bez werdyktu końcowego)
ZMIANY/COMMIT: ten raport. Kandydat: git diff --name-only 653eea4ce..57e4e0a34 = 24 pliki, wszystkie pod runs/<ID>/** (raport operatora, pomiary-r3/{narzedzia,surowe,tabele}); 0 plików poza allowlistą, 0 w gra/. Brak osłabionych testów (testów nie zmieniono).
TESTY: Bramki kodowe (tsc, logic, tech-tree, research, unit-replace, combat) NIE URUCHAMIANE — kod gry w kandydacie jest identyczny z bazą (git diff 653eea4ce..57e4e0a34 pokazuje 0 plików w gra/), więc wynik byłby identyczny z bazą; mutacja testów dowodowych NIE DOTYCZY (brak nowych testów). Zamiast tego odtworzono z surowych JSON (surowe/run-*.json.gz): K0bT-7: perTurn 40 tur, T31 Memfis population 4, porPct 39,9, szPct 22,3, revoltGraceRemaining null, osiedle true — zgodne z tabele-skrot.md; settings w JSON = hard/hard/racja 6/praca 100/koszt wysoki/barb trudny; errors [] w K0bT-123 i K0bT-7. Liczby tabeli skrótowej zgadzają się z surowym wyjściem w sprawdzonych próbkach.
BLOKADY: brak
RUNDY: ocena r3/5
NASTĘPNY KROK: Final Control; zarzuty 1–3 wymagają decyzji FC (r4 z pomiarem hipotezy albo przyjęcie z zastrzeżeniem)
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numerowane)
1. 10-operator-claude.md §7 (werdykt A): werdykt „A" nie jest poparty żadnym pomiarem tej rundy. Wszystkie 12 przebiegów hard daje 0 buntów, maxPop 2–4, maxGrace 0; raport (§3, §7) sam przyznaje, że hipoteza łańcucha buntu (pop 5 → utrata Osiedla → Porządek <12 → łaska → bunt) NIE była testowana. Jedyne bunty (123 T36/T39, 42 T37) pochodzą z r2/VANISH (normal), przepisane, nie zmierzone ponownie (§10). Kryterium GOAL (jasny werdykt z liczb z surowego wyjścia) niespełnione dla hipotezy.
2. §7: werdykt wewnętrznie niespójny: jednocześnie „B CZĘŚCIOWO" i „WERDYKT A", a częstość w realnej grze z aktywnym graczem: „NIE ZMIERZONO". Dispatch wymagał „A = zamierzona reguła i w realnej grze rzadka — ile z 4 ziaren"; serii z aktywnym graczem nie ma. Rozróżnienie A/B nierozstrzygnięte.
3. Brak pomiaru rozstrzygającego: hard z wymuszonym pop >=5 i martwym garnizonem (§9 NIE ZMIERZONO); seria „normal" z nową instrumentacją (K0bN) niewykonana (§10), mimo że orkiestrator zaznaczył, że koszt czasu nie jest powodem pominięcia.
4. K0sH (ścisła, bez obejścia): wszystkie 4 ziarna done=false, kończą na T18–T21 (tura nie przechodzi), brak danych do T40 (tabele-skrot.md). Wymóg „4 ziarna do T40" niespełniony dla serii najbliższej realnej grze; K0bT używa obejścia bramki skarbca, więc jest mniej reprezentatywna.
5. K2 (podatki): wpływ na złoto NIE ZMIERZONO (§4); rozbicie linii szczęścia („Wysokie podatki", „Zaopatrzenie obywateli", „Osiedle") w hard NIE ZMIERZONO (tylko sumy) — dispatch K2/K3 wymagał obu. Różnica Porządku K2 vs K0bT w ziarnach 123/42 niemiarodajna (inny pop) — raport to przyznaje.
6. §8 DECISION_REQUIRED zawiera twierdzenia niezmierzone/niedokładne: „po czterech turach" (łaska to 3 tury wg society-breakdown.ts:219 cytowanego w r1) oraz „bez wcześniejszego ostrzeżenia" — surowe dane mają pole revoltWarning (humanCities), którego raport nie analizuje; brak dowodu. Przykład liczbowy miesza normal (1 z 4) z hard (0 z 4). Wariant B nie opisuje skutku dla gracza („forma wymaga osobnego tematu").
7. §2–3: ziarna 123 i 42 dają identyczne pop/szPct/porPct/garnizon w każdej serii mimo odmiennych map; wyjaśnienie („te same składniki") to hipoteza bez weryfikacji (np. porównania terenu z dumpu). Dla 4242 i 7 wyniki są różne, więc ziarno działa, ale rozbieżność 123/42 nierozstrzygnięta.
8. §3/K4: „garnizon nie zginął" oparte na braku wpisów w summarize.js, nie na jawnym sprawdzeniu pbLoss/unitLog; hak noteCityOwnerChangeForTest (K4) nie jest wymieniony jako użyty w hard — „0 transferów na -99" pochodzi z pól owner/rebelState. Słabość metodyczna, nie błąd wyniku.
9. §10 (korekty zarzutów r2 4/7/8): wartości K1 normal (minPor 20,7 / 15,6) są przepisane z r2, nie zweryfikowane w tej rundzie (przyznane); pomiary-r3 nie zawiera na to dowodu.
(Pozytywnie: allowlista czysta, brak zmian logiki gry, liczby hard zgodne z surowymi próbkami, NIE ZMIERZONO oznaczone uczciwie.)

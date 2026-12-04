STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić, czy po wczytaniu zapisu AI zachowuje się inaczej niż bez zapisu (K3) i naprawić niezapisane pole stanu AI
ZMIANY/COMMIT: ocena kandydata b069be8bc (baza 3795da882). Allowlista: git diff --name-only = raport 10-operator-claude.md, evidence-r3/*, gra/src/main.ts, gra/tools/saveload-matrix-q2-runner.cjs; wszystko w allowliście. Brak zmian gra/data, WERSJE.md, rust-port, gra-robocza. Logika gry zmieniona tylko w main.ts: zeroTrustCountersForSave / restoreZeroTrustCountersFromSave / pole meta.zeroTrustCounters (pole dopisywane tylko gdy są liczniki > 0; brak pola = jak dotąd).
TESTY (własny przebieg Evaluatora na b069be8bc, surowe wyjścia):
- tsc --noEmit: 0 błędów (exit 0)
- logic-test 213/213; tech-tree 20 pass/0 fail; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6 pass/0 fail; save-block-pre-capital PASS=26 FAIL=0; battle-save-disabled 8 PASS/0 FAIL; diplomacy-zero-trust-unit-test PASS=44 FAIL=0
- Żywe odtworzenie SAMODZIELNE (vite build do /tmp, systemowy google-chrome, egipt s4242 T25, MATRIX_TOPUP=300, Trudny, koszty Wysoki, rivers=Dużo, civTypesCount=14 = poziom maksymalny runnera):
  * tip b069be8bc (naprawa): skarb AI owner 4/7: t27 936/260, t28 756/157, t29 161/149, t30 168/151, t31 169/118 = identyczne z kontrolą z evidence (control 936/260 ...), zapis saved:true.
  * MOJA MUTACJA (ten sam kod, wywołanie restoreZeroTrustCountersFromSave zastąpione samym resetZeroTrustSession): t27 1010/332, t28 904/303, t29 396/300, t30 490/387, t31 491/366 = rozjazd K3 wraca (czerwony). Tip = zielony, mutacja = czerwony.
- Zgodność z evidence-r3: wartości kontroli/zapisu/FIX w json.gz odczytane niezależnie i zgodne z tym, co zmierzyłem.
- Kolejność: prepareSessionForLoad (reset) poprzedza restoreGameFromSave (odtworzenie) — potwierdzone żywym wynikiem.
- Przeglądem kodu: zbiór par (AI głównych + gracz) w zeroTrustCountersForSave zgodny z zeroTrustBreakOrders (poza wykluczeniem wasali, które nie wpływa na licznik zapisany); odtworzenie przez zeroTrustAdvancePair(ai,p,0) n razy daje licznik n (zaufanie 0 => +1), walidacja kształtu i zakres 1..10000.
BLOKADY: brak
ZARZUTY:
1. (nit, test) Brak testu w repo: dowód czerwony->zielony to wyłącznie przebiegi runnera + json.gz w evidence; nie dodano pliku testu regresyjnego (np. test jednostkowy round-trip licznika w gra/tools/ai-save-*.cjs). Dispatch dopuszczał "test żywy", więc spełnione formalnie, ale bramka nie wejdzie do stałego zestawu.
2. (nit, spójność) Nieaktualne komentarze: main.ts:2864 ("nie w SaveGame") i main.ts:10620 ("nie przechodzi między ... wczytaniami") oraz nagłówek diplomacy-zero-trust.ts ("NIE jest w SaveGame (decyzja ABC)") sprzeczne z nową naprawą; moduł poza allowlistą, ale komentarze w main.ts dało się poprawić.
3. (nit, styl) Zduplikowany import z './game/diplomacy-zero-trust' (nowa linia import { zeroTrustAdvancePair } obok istniejącego, main.ts:77-78) — do scalenia.
4. (proces, DECISION_REQUIRED, nie błąd kodu) Naprawa odwraca zapisaną wcześniej decyzję ABC "licznik zerowego zaufania poza zapisem"; wpływ na gracza: po wczytaniu AI zrywa umowy tak jak w grze ciągłej. Wg zasad ABC to zmiana zachowania gry — integracja/FALA wymaga potwierdzenia właściciela (Operator zasygnalizował to w raporcie).
5. (nit, zakres pomiaru) Ścieżka Menu->Wczytaj z przebudową mapy oraz inne komórki macierzy (inne cywilizacje/ziarna/T) NIE ZMIERZONE; weryfikacja żywa dotyczy jednej komórki (egipt s4242 T25). resetNeighborTenureSession (ta sama klasa) NIE ZMIERZONO — uwaga Operatora słuszna.
Brak zarzutów dotyczących osłabionych testów, zmian logiki poza zakresem ani wyjścia poza allowlistę.
NASTĘPNY KROK: obrona -> Final Control; przed integracją pytanie ABC do właściciela (zarzut 4)
UWAGI-DLA-ORKIESTRATORA: dopisać osobny temat pomiaru resetNeighborTenureSession po wczytaniu; rozważyć test regresyjny licznika zerowego zaufania w zestawie bramek.
RUNDY: 3/5 (ocena Evaluatora)
DEPLOY/PUSH: NIE WYKONANO

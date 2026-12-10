STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-TRADE-IRON-ORE-SEPARATE-KEY-Q1 (Q121=B) — obrona r1 (Operator HAIKU)
GOAL: w negocjacjach gracz widzi osobne oferty z poprawnym zapasem każdej rudy; AI wycenia i kupuje je osobno; zgodność wsteczna zapisów z kluczem `ruda` (miedź).
BAZA: d0b1fd79f (kandydat Operatora), Evaluator 91ac5888f.

ODPOWIEDZI NA ZARZUTY
1. PRZYJMUJĘ. Potwierdzone odczytem: gra/src/game/diplomacy-display.ts, RESOURCE_KEY_LABEL nie miał ruda_zelaza/ruda_cyny, więc resourceDisplayLabel('ruda_zelaza') dawało "Ruda_zelaza". Poprawka: dodano ruda_zelaza → "Ruda żelaza" i ruda_cyny → "Ruda cyny". UWAGA ALLOWLISTA: gra/src/game/diplomacy-display.ts NIE jest na allowliście dispatchu. Zmiana jest 2-liniowa i wynika wprost z zarzutu Evaluatora (wymaga rozszerzenia allowlisty o ten jeden plik). Orkiestrator decyduje o akceptacji przed integracją.
2. PRZYJMUJĘ — NIE ZMIERZONO w tej rundzie. Pomiar K5 (partia AUTO na maksimum, ≥2 ziarna, 60 tur, liczba transakcji baza vs kandydat) wymaga pełnej gry w przeglądarce (vite build poza repo + headless Chromium, wzorzec gra/tools/longrun-100-turns-leak-q1-measure.cjs) i nie został wykonany w tej rundzie. Zmiana nie dotyka cen ani bilansu (diff: nazwy kluczy/etykiet i testy), ale pomiar pozostaje brakujący. Wymagany osobny temat pomiarowy przed READY_FOR_DEPLOY.
3. PRZYJMUJĘ i UZUPEŁNIONO. Dodano do gra/tools/trade-iron-ore-separate-key-test.cjs sekcje 6 (etykiety koszyka: ruda_zelaza, ruda_cyny, ruda) i 7 (wycena AI: diplomacyHandelSurowiecCenaZaBlok('ruda_zelaza') > 0 oraz diplomacyHandelSurowiecKrok('ruda_zelaza') === diplomacyHandelSurowiecKrok('ruda')). Test NIE obejmuje jeszcze ścieżki kupna AI end-to-end — NIE ZMIERZONO. Wynik: 18 OK / 0 FAIL.
4. ODRZUCAM CZĘŚCIOWO z dowodem. grep -n "ruda\|surowiecKey\|diplomacy" gra/src/game/save.ts → 0 trafień; save.ts nie zapisuje kluczy surowców dyplomacji. Zgodność wsteczna z wymogu dispatchu (zapis z kluczem ruda wczytuje się jako Ruda miedzi) jest zachowana. NIE zweryfikowano, czy stan umów/ofert zapisuje się w innym pliku; jeśli tak, stare umowy żelaza zapisane jako ruda wczytają się jako miedź — ograniczenie do zgłoszenia właścicielowi, bez zmiany kodu w tej rundzie.

ZMIANY-COMMIT
- gra/src/game/diplomacy-display.ts (+2 linie: ruda_zelaza, ruda_cyny w RESOURCE_KEY_LABEL)
- gra/tools/trade-iron-ore-separate-key-test.cjs (sekcje 6–7; eksport resourceDisplayLabel, diplomacyHandelSurowiecCenaZaBlok, diplomacyHandelSurowiecKrok)
- dyspozycje/autobot/runs/R-WEB-TRADE-IRON-ORE-SEPARATE-KEY-Q1/30-obrona-claude.md

TESTY (surowe wyniki w tej rundzie)
- npx tsc --noEmit: tylko znany błąd src/ui/eventViewport.ts(38,24) TS2488 (poza zakresem)
- node tools/trade-iron-ore-separate-key-test.cjs: 18 OK / 0 FAIL
- node tools/diplomacy-test.cjs: 149 passed, 0 failed (total 149)
- node tools/diplomacy-display-test.cjs: 45 OK, 0 FAIL
- node tools/diplomacy-goods-kat-test.cjs: PASS 18 FAIL 0
- node tools/diplomacy-resource-trade-pick-test.cjs: 13 passed, 0 failed
- K5 pomiar partii AUTO: NIE ZMIERZONO

BLOKADY
- K5 pomiar (zarzut 2): wymagany osobny temat pomiarowy przed READY_FOR_DEPLOY.
- Allowlista: diplomacy-display.ts poza dispatchem — wymaga rozszerzenia przez orkiestratora.
- Ścieżka kupna AI end-to-end dla ruda_zelaza: NIE ZMIERZONO.
- Stare zapisy z żelazem jako ruda (zarzut 4): do zgłoszenia właścicielowi, jeśli dane umów są zapisywane poza save.ts.
- Środowisko: npm ci --ignore-scripts w gra/ (node_modules w worktree do sprzątania przez orkiestratora).

RUNDY: 1/5 (obrona r1); ostatni werdykt Evaluatora: PASS-WITH-NOTES; zarzuty 1–4 jak wyżej.
NASTĘPNY KROK: orkiestrator: (a) decyzja o rozszerzeniu allowlisty o gra/src/game/diplomacy-display.ts; (b) zlecić K5 jako osobny temat pomiarowy; (c) Evaluator r2 na tym commicie.
DEPLOY/PUSH: NIE WYKONANO

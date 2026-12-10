STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw GRACZOWI-liderowi (Q116=B + utoczenia 1–3 + zasada projektowa): warunki (a)–(k) z dispatchu; Normalny/Trudny; limit uczestników wg epoki gracza (Kamień 2, Brąz 3, Żelazo 4); suma sił > 80% siły gracza; rozpad przy pokoju/ustaniu zerowego Zaufania; ostrzeżenie kilka tur przed bramką 40 tur.
ZMIANY/COMMIT: commit 3abef2ccb (K2) — nowe pliki: gra/src/game/diplomacy-coalition.ts (czysta logika), gra/data/diplomacy-coalition-params.json (parametry), gra/tools/diplomacy-coalition-test.cjs (test). Ten raport: dyspozycje/autobot/runs/R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1/10-operator-claude.md. Baza 7f3bdf81a. Brak zmian w main.ts, save.ts, ai*.ts, diplomacy*.ts (haki K3 nie wykonane).
TESTY: gra/tools/diplomacy-coalition-test.cjs: 16 PASS / 0 FAIL (uruchomione z typescript 5.6.3 z katalogu scratchpad przez NODE_PATH; gra/node_modules nie jest zainstalowane w worktree). Mutanty (usunięcie każdego warunku osobno): lider, suma>80%, limit epoki, wyłączenie Łatwego, wyłączenie sojuszników gracza, Zaufanie>0, rozpad przy pokoju, flaga wyłączona — 8/8 wykryte (każdy daje FAIL). tsc --noEmit --strict na samym module: exit 0. Bramki K5 (tsc całego projektu, logic, tech-tree, diplomacy-test, ai-test i pozostałe z dispatchu) NIE URUCHOMIONE — K3/K4 nie wykonane. Pomiar K6: NIE ZMIERZONO.
BLOKADY: (1) K1 (tabela punktów zaczepienia) wykonana tylko w rozpoznaniu, bez pliku; punkty: diplomacy-zero-trust.ts (licznik Zaufania ≤0, zeroTrustBreakDue), diplomacy-military-strength.ts (compareMilitaryStrength, progPrzewagiProc), ai-ai-alliance-proposal.ts (tworzenie sojuszu AI↔AI), diplomacy-knife-in-back.ts (KNIFE, działa niezależnie). (2) K3 NIE WYKONANE: brak tick koalicji w ai/dyplomacji/main.ts, brak wypowiedzenia wojny AI→gracz, brak pola w zapisie (save.ts) i round-tripu, brak ostrzeżenia w dzienniku. (3) K4 NIE WYKONANE: teksty poradnika/encyklopedii, wikiBundle.json, wiki-rules-text-guard-test. (4) K5 bramki NIE URUCHOMIONE. (5) Automatyczny sojusz koalicyjny bez progu Zaufanie≥90/Relacja≥130 (utoczenie 2) NIE zaimplementowany; moduł tylko wybiera uczestników i sumuje siły.
RUNDY: 1/5
NASTĘPNY KROK: runda 2 — K3 (haki w ai-ai-alliance-*.ts / diplomacy*.ts / main.ts / save.ts, pole stanu koalicji z obsługą starych zapisów), potem K4 (teksty + regeneracja wikiBundle), potem K5 (bramki). Uwaga orkiestratora: K3–K5 nie mieszczą się w jednej rundzie Haiku; rozważyć podział na K3 oraz K4+K5.
DEPLOY/PUSH: NIE WYKONANO

ZAŁOŻENIA (do korekty przez orkiestratora, bez pytania właściciela):
- „Siła” = computeMilitaryStrength / compareMilitaryStrength (wejście: sila), nie Power. „Wyraźnie najsilniejszy” = przewaga 'A' wg progPrzewagiProc (domyślnie 20%) wobec KAŻDEJ AI osobno.
- „Zerowe stosunki” = relacjaDoGracza === 0 (liczbowo). Jeśli silnik trzyma relację jako etykietę, K3 musi ją zmapować na zero.
- Pokój z graczem wyklucza kandydata (rozpad, warunek h).
- Suma sił liczona tylko z wybranych uczestników (top-N wg siły w limicie epoki); koalicja powstaje tylko, gdy suma·100 > 80·siłaGracza (ścisła nierówność; dokładnie 80% nie wystarcza).
- Ostrzeżenie w turach [oknoWojenTur − ostrzezenieTur, oknoWojenTur) = tury 37–39 (oknoWojenTur=40 = bramka R1).
- Epoki w kodzie: 'stone' | 'bronze' | 'iron' (jak w ai.ts); poziomy: 'normal' | 'hard' (jak w save-label.ts / culture-religion.ts); K3 mapuje na identyfikatory silnika.

DECYZJA WYMAGANA: brak (wszystkie wartości z utoczeń 1–3 wpisane w params).

Uwaga dla orkiestratora: PYTANIA-OTWARTE.md w bazie 7f3bdf81a NIE zawiera wpisów Q114–Q116. Są na gałęzi origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 (linie ~32955–32985). Treść decyzji użyto z dispatchu i z tej gałęzi.

## RUNDA 2/5 (Operator HAIKU 5.5) — raport częściowy
STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw graczowi-liderowi (Q116=B + utoczenia 1–3 + zasada projektowa) — wykonanie K1→K5.
ZMIANY/COMMIT: K1 wykonane: `runs/.../K1-hooki.md` (mapa punktów zaczepienia, plik:linia), commit 526574149. Baza 5ffa5c13f (K2 z r1: moduł czysty + params + test). Brak zmian w kodzie gry w tej rundzie.
TESTY: NIE URUCHOMIONO. Brak `npm ci` w worktree (tsc, testy) — bramek K5 nie wykonano; brak testów zachowania K3 i mutantów.
BLOKADY: K3 (haki w ai/dyplomacji, main.ts, save.ts, auto-sojusz koalicyjny bez progu 90/130, wypowiedzenie AI→gracz, ostrzeżenie, rozpad, stan w zapisie) NIE wykonane — zakres większy niż pozostały budżet rundy. Otwarte punkty z K1 §G: getter poziomu trudności silnika, mapowanie epoki liczbowej→'stone|bronze|iron', predykat „sojusznik gracza”, gate typu 'wspolna' vs ALLYCAP, serializer save.ts. K4 (teksty poradnik/wiki, wikiBundle) i K5 (bramki) NIE wykonane.
RUNDY: 2/5; ostatni werdykt r1: FC FAIL (tylko K2).
NASTĘPNY KROK: runda 3 — K3 wg K1-hooki.md: najpierw rozstrzygnąć §G (getter trudności, mapowanie epoki), potem tick koalicji po processDiploCrisisQueue (main.ts ~27598) z wzorcem ownerDeclareWarOn/processDiploCrisisQueue; zapis stanu w save.ts/restoreGameFromSave; potem K4 i K5 (npm ci --ignore-scripts; tsc bez --ignoreDeprecations).
DEPLOY/PUSH: NIE WYKONANO

## RUNDA 3/5 (Operator SONNET 5.5 wg dodatku orkiestratora) - raport
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1
GOAL: koalicja AI przeciw graczowi-liderowi (Q116=B + utoczenia 1-3), K3 (haki, zapis) + K4 (teksty) + K5 (bramki).
ZMIERZONO/ZMIANY-COMMIT (baza 9643c6ee7):
- e6830b321 K3: `tickDiploCoalition()` w main.ts (po `processDiploCrisisQueue`, raz na ture, poza blokiem brakeOn); plan czysty `planCoalitionTick` + stan `CoalitionState` w diplomacy-coalition.ts; param `minUczestnikow=2`; zapis `diploCoalition` w save.ts + main.ts (export/import, reset w nowej grze; stare zapisy bez pola = brak koalicji).
- d37ba2d9d K3: testy ticka (zachowanie), zapis round-trip, wiring main/save, 12 mutantow.
- c9befb45d K4: teksty w encyklopedii (wypowiedzenie-wojny.md) i poradniku (12-dyplomacja.md), wikiBundle.json regenerowany `node tools/bundle-wiki-for-game.cjs` (diff 1 linia JSON), straznik wiki-rules-text-guard-test +5 fraz (RED 5 FAIL na bazowym bundle, GREEN na nowym).
ZALOZENIA (G.1-G.5 + wlasne, decyzje inzynierskie):
- G.1 trudnosc = `_menuDifficulty` (easy/normal/hard); G.2 epoka gracza: 1 Kamien, 2 Braz, >=3 Zelazo; G.3 sojusznik gracza = status 'sojusz' lub aktywny traktat sojuszu z graczem.
- "Zerowe stosunki" = BRAK aktywnych umow z graczem (nie `relationScore==0`: Respekt wobec silnego gracza jest dodatni, wiec relationScore==0 praktycznie nigdy nie zachodzi i koalicja byla by martwa). Pokoj/rozejm (status 'pokoj' lub isPeaceLockedBetween) wyklucza uczestnika.
- Siła gracza w warunku (a)/(c) = minimum po AI z `diploMilitarySideOf(gracz, AI).sila` (siła zalezy od pary: punkty bitew/trybut).
- Ostrzezenie: w turze `turaWojny - 3`, gdzie `turaWojny = max(tura_utworzenia + 3, 40)`; utworzenie po turze 40 = ostrzezenie od razu i wojna po 3 turach. Wpis w warEventLog (`coalition-warn-<tura>`) + showHintMessage.
- G.4: wojna koalicyjna idzie jako wojna NATURALNA AI->gracz (`withWarTyp 'naturalna'`, bez flagi agresora: `zarejestrujWypowiedzenie(...,'hamulec')`, `breakTreatiesOnWar bezKary`), przez `diploCrisisWarGateBlocked` (limit wojen naturalnych, R2 Kamien 1 wojna, R1 evaluateInterCivWarGate) + R1 tura>=40 w planie. Sufit ALLYCAP wspolnych wojen NIE dotyczy (typ 'wspolna' nieuzywany); pamiec wspolnej wojny ALLY2 (k) nie jest wywolywana dla wojny naturalnej - NIE ZMIERZONO czy koniec takiej wojny zapisuje pamiec (ALLY2 zapisuje na koncu wspolnej wojny wg kodu ALLY2, bez zmian).
- Sojusz koalicyjny (f): traktat 'sojusz_defensywny' dla par uczestnikow z pominieciem progu 90/130, ale z limitem sojuszy AI (`aiAiAllianceLimitPozwala`); pary w wojnie/blokadzie pokoju nie tworza koalicji (`pairOk`).
- Rozpad (h): uczestnik z pokojem/rozejmem, Zaufaniem>0 lub umowa z graczem odpada; <2 uczestnikow = rozpad (wpis w dzienniku). Flaga OFF/Latwy = rozpad.
- Po utworzeniu koalicja trwa do rozpadu; ponowna ocena lidera/sumy sil NIE jest powtarzana dla trwajacej koalicji (tylko warunki (h)).
TESTY (surowe wyjscie, katalog gra/): diplomacy-coalition-test 25 PASS / 0 FAIL; mutanty 12/12 wykryte (wojna bez zapasu, bez R1, brak sojuszy, ostrzezenie zawsze/nigdy, brak rozpadu przy pokoju, ignorowanie pairOk, min uczestnikow x2, ponawianie wypowiedzianych, zapis gubi ostrzezono, brak rozpadu przy zmianie poziomu). K5 (kod wyjscia 0): logic 213/213, tech-tree, research, unit-replace (6 plikow), combat 6/6, diplomacy-test 149/0, ai-test 297/0, diplo-shared-war-cap, diplo-shared-war-limit-exempt, diplomacy-war-limit-unit, alliance-war-call-saveload, shared-war-memory, wiki-rules-text-guard (GREEN 23 fraz), diplo-knife-in-back, diplo-war-declare-zero-trust. tsc --noEmit: jedyny blad eventViewport.ts(38,24) TS2488 (znany).
BLOKADY / NIE ZMIERZONO: (1) Brak testu zywego w przegladarce i brak testu integracyjnego wykonujacego `tickDiploCoalition` na zywym stanie silnika (main.ts nie jest ladowalny w node); zachowanie silnika pokryte tylko testem planu (czyste) + statycznym guardem wiringu + tsc. (2) K6 pomiar skutku w pelnych partiach: NIE ZMIERZONO (osobny temat). (3) Poziom maksymalny: testy planu na 'hard' nie sa wymagane przez logike (Normalny i Trudny identyczne); w testach uzyto 'normal' (dozwolony), maksimum Zelazo (4 uczestnikow) pokryte w tescie (e) z r1. (4) Efekt uboczny do oceny: `diplomacyCrisisCounters.delete(para)` po wypowiedzeniu koalicyjnym.
UWAGI-DLA-ORKIESTRATORA: wymagany pomiar live (koalicja na zywych 60 turach, maksimum) przed deployem; do decyzji wlasciciela ewentualnie: czy ponownie oceniac lidera/sume sil dla trwajacej koalicji.
RUNDY: 3/5
NASTEPNY KROK: Evaluator -> Obrona -> Final Control; potem integracja i (osobny temat) pomiar K6.
DEPLOY/PUSH: NIE WYKONANO

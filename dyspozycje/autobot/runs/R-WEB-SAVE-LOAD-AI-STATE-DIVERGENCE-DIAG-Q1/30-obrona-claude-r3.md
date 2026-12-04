STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-DIAG-Q1
GOAL: ustalić przyczynę rozjazdu AI po wczytaniu zapisu (K3: egipt s4242 T25, skarb AI właścicieli 4/7 od t27) i potwierdzić naprawę; obrona r3 odpowiada na zarzuty Evaluatora (b069be8bc / 1b435566d).
DOMAIN: GAME
ZMIANY-COMMIT: kod obrony d045c692b (gra/src/main.ts: 2 komentarze zaktualizowane, duplikat importu scalony; NOWY gra/tools/save-zero-trust-roundtrip-test.cjs). Raport: ten commit. Baza kodu: b069be8bc. Żadnych zmian w gra/data, WERSJE.md, gra-robocza/, rust-port/. diplomacy-zero-trust.ts NIE zmieniony (poza allowlistą).

## ODPOWIEDZI NA ZARZUTY
1. Brak testu regresyjnego w repo — PRZYJMUJĘ, naprawiono. Nowy gra/tools/save-zero-trust-roundtrip-test.cjs (8 PASS / 0 FAIL): (a) na prawdziwym module diplomacy-zero-trust (esbuild): zapis listy [ai, partner, licznik] -> reset -> odtworzenie przez zeroTrustAdvancePair daje te same liczniki (3,1,0,0); kontrola zaufanie>0 zeruje; (b) źródło main.ts: zapis meta.zeroTrustCounters warunkowy (>0), wywołanie restoreZeroTrustCountersFromSave w restoreGameFromSave, jeden import. Mutacja: podmiana wywołania restore na nieistniejącą nazwę w kopii main.ts -> FAIL=1, exit 1 (test wykrywa usunięcie okablowania). Uwaga: walidator wiersza jest nieeksportowany w main.ts, więc test (a) testuje ten sam mechanizm, nie sam walidator; dowód zachowania gry pozostaje testem żywym z evidence-r3.
2. Nieaktualne komentarze „nie w SaveGame” w main.ts — PRZYJMUJĘ, naprawiono: main.ts ~2864 (initAllAiOwnersForNewGame) i ~10620 (prepareSessionForLoad) wskazują teraz zapis meta.zeroTrustCounters / restoreGameFromSave. Nagłówek gra/src/game/diplomacy-zero-trust.ts (linia 8, „NIE jest w SaveGame”) — PRZYJMUJĘ jako prawdziwie nieaktualny, ale NIE zmieniono: plik jest poza allowlistą. Orkiestrator musi rozszerzyć allowlistę o ten jeden komentarz albo zlecić osobny temat.
3. Zduplikowany import — PRZYJMUJĘ, scalono (jedna linia z isZeroTrustEnabled ... zeroTrustAdvancePair ... resetZeroTrustSession; test sprawdza brak duplikatu).
4. DECISION_REQUIRED (proces) — PRZYJMUJĘ jako kwestię procesową, kodu nie zmieniam. Ślad: poprzedni temat R-WEB-DIPLO-ZERO-TRUST-TREATY-BREAK-PROTECTOR-Q1 zapisał „Stan licznika nie jest w SaveGame (decyzja ABC)” (10-operator, pkt 5), ale jego FC (50-final-control-claude.md, linia 16) wymienia jako OTWARTĄ pozycję „ABC: zapis licznika w SaveGame”. Czyli sama decyzja „poza zapisem” nie jest w rejestrze jako rozstrzygnięta odpowiedzią właściciela. Naprawa zmienia zachowanie po wczytaniu, więc integracja wymaga potwierdzenia właściciela (zasady ABC: pytanie w skutkach dla gry, z wariantami A = zapis licznika jak w tej naprawie, B = licznik po wczytaniu zawsze od 0).
5. Zakres weryfikacji żywej (jedna komórka) — PRZYJMUJĘ jako ograniczenie. NIE ZMIERZONO w tej rundzie: inne cywilizacje, inne ziarna, ścieżka Menu→Wczytaj z przebudową mapy (fromInGamePause=true), resetNeighborTenureSession (ta sama klasa, uwaga 1 z 10-operator). Nie uruchamiałem nowych przebiegów Chromium; dowód żywy to artefakty evidence-r3 z poprzedniej rundy (ten sam kod naprawy 50a2dea22, bez zmian w kodzie zachowania w tej rundzie — obrona zmieniła tylko komentarze, kolejność importu i test).

## WERYFIKACJA W TEJ RUNDZIE
- Kod zachowania nie zmieniony względem 50a2dea22 (zmiany: komentarze, import, nowy test). Test żywy czerwony->zielony z r3 nie był powtarzany.
- Bramki (surowe wyniki, gra/, node_modules = symlink do worktree wf_...-1 bo brak własnego, `npm ci` nie wykonywany):
  - tsc --noEmit: exit 0, brak wyjścia
  - logic-test: LOGIC OK (213/213)
  - tech-tree-test: 20 pass, 0 fail
  - research-test: PASSED: 33 / FAILED: 0 / TOTAL: 33
  - unit-replace-test: WSZYSTKIE TESTY ZIELONE (21/21)
  - combat-test: COMBAT TEST: 6/6 pass
  - unit-power-test: 6 pass, 0 fail
  - save-block-pre-capital-test: PASS=26 FAIL=0
  - battle-save-disabled-test: 8 PASS / 0 FAIL
  - diplomacy-zero-trust-unit-test: PASS=44 FAIL=0 (dodatkowo)
  - save-zero-trust-roundtrip-test: PASS=8 FAIL=0; mutacja: PASS=7 FAIL=1 (exit 1)
- git diff --check: czysto. git status przed commitem: tylko gra/src/main.ts i nowy test. Commit bez -A, podpis bez zmian konfiguracji.

## BLOKADY
- Brak własnego node_modules w worktree (użyto symlinka do sąsiedniego worktree, nie jest śledzony przez git).
- Zarzut 4 wymaga decyzji właściciela (nie kodu).
- Komentarz w diplomacy-zero-trust.ts wymaga rozszerzenia allowlisty.

## UWAGI-DLA-ORKIESTRATORA
1. Integracja: po FC i decyzji właściciela o zapisie licznika. Jeśli właściciel wybierze wariant B, naprawa 50a2dea22 + test z tej rundy trzeba cofnąć.
2. Allowlista: nagłówek diplomacy-zero-trust.ts (linia 8) do aktualizacji po zgodzie na rozszerzenie allowlisty.
3. Symlink node_modules w worktree wf_6120ad37-1ac-3/gra — usunąć przy sprzątaniu (nie commitowany).

NASTĘPNY KROK: Evaluator (ponowna ocena d045c692b) -> Final Control -> decyzja właściciela o zapisie licznika zerowego zaufania przed integracją.
RUNDY: 4/5 (obrona)
DEPLOY/PUSH: NIE WYKONANO

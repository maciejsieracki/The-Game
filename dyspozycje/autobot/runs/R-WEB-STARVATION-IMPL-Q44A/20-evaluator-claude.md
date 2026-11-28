STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-STARVATION-IMPL-Q44A
GOAL: Zdjąć blokadę końca tury gracza z powodu żywności (Q42=C), głód wojska bez zmian (Q44=A), komunikat, testy, live, dokument.
ZMIANY-COMMIT: Evaluator niezależny; kandydat 9eaf5e958 (baza 22b62f79a, jest przodkiem). Allowlista OK: diff = no-negative-stocks.ts, main.ts, starvation-no-food-gate-test.cjs, 10-operator-claude.md. Ścieżka AI, empire-food/army-starvation/population-growth-v85, gra/data nietknięte; żaden istniejący test nie zmieniony (nie osłabiono).
TESTY (własny bieg, surowe wyjście): tsc exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace-archer-slinger 51/0; combat 6/6; ai-test 297/0; early-grace-15 33/0; no-negative-stocks-c2 44/0; save-load-ai-cs-absorption-state 27/0; save-load-ai-state-fields 29/0; save-block-pre-capital 26/0; load-camera PASS; glod-wojska-karencja 40/0; army-hunger-combat 13/0; population-civ-matrix-wiring 122/0; starvation-no-food-gate (nowy) 5/0; endgate-lever-baseline 5/0; end-turn-gate-levers 34/0; projection-only 49/0; end-turn-block-event 36/0; no-negative-stocks-endturn 19/0; no-negative-stocks 25/0.
MUTACJE własne: (M1) no-negative-stocks.ts `if (extra.ignorujZywnosc)` -> `if (false)`: nowy test CZERWONY (3 pass/2 fail). (M2) main.ts `ignorujZywnosc: true` -> `false` (wpięcie w grze): nowy test ZIELONY 5/0 = mutant przeżył. Pliki przywrócone.
ZARZUTY:
1. Brak dokumentu dyspozycje/analizy/GLOD-WDROZENIE-Q44A-2026-11-28.md (kryterium f).
2. Testy z pkt 3 dispatchu nie przepisane, brak tabeli test|przed|po|powód; endgate-lever-baseline, end-turn-gate-levers, projection-only, end-turn-block-event, nnsendturn/c3-turn, end-turn-gate-live-test, live-nns-gate-smoke bez zmian (operator sam to przyznaje). Brak testu pilnującego, że wpięcie w main.ts przekazuje ignorujZywnosc (mutant M2 przeżywa).
3. Brak testu wymaganego: tura z ujemną żywnością przechodzi, jednostka traci zdrowie po 3 turach, miasto nie traci ludności; brak mutacji semantycznych tego testu.
4. Komunikat o głodzie (showHintMessage w advanceSeat, main.ts ~50078) bez żadnego testu (mutacja usunięcia bloku nie jest wykrywana); nie wzorzec end-turn-block-event/wydarzenie, tylko krótki hint 6 s; warunek opiera się na _nnsHumanForecast (nie zweryfikowano w żywym przebiegu).
5. Test live Chromium (Trudny, koszty x4, t16-t20) nie wykonany, brak udokumentowanej próby: NIE ZMIERZONO (kryterium d). Ścieżki hintu/HUD (main.ts 43841 nnsHint, 43626 itd.) nieobserwowane w UI.
6. Ryzyko niezweryfikowane: po zdjęciu blokady miasta nienakarmione (I-16, applyHungerPenaltyV85) nadal mogą tracić ludność przy deficycie żywności; Q44=A mówi, że miasta NIE tracą mieszkańców z powodu deficytu wojska. Nikt nie zmierzył, czy przy ujemnym zapasie centralnym gracza miasta tracą ludność (brak testu/pomiaru).
UWAGI-DLA-ORKIESTRATORA: node_modules w worktree zainstalowane przez npm ci --ignore-scripts. Brak innych uwag. Kod zmiany minimalny i poprawny w zakresie decideEndTurnGate (jedna ścieżka przez nnsGateForPlayer obejmuje canPlayerInitiateEndTurn, triggerPlayerEndTurn i advance); skarbiec nadal blokuje (test 3).
RUNDY: ocena Evaluatora dla rundy 1/5
NASTĘPNY KROK: Runda 2 Operatora: zarzuty 1-6.
DEPLOY-PUSH: NIE WYKONANO

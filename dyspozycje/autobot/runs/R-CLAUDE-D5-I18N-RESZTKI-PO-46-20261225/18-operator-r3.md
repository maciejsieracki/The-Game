STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: gałąź claude-wip/d5-resztki-46, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-resztki-46. Baza f9f4fa98bd (runda 2). Commit rundy 3: patrz pole commit w StructuredOutput (SHA nie jest wpisany tutaj, bo raport jest częścią tego commita).
  Allowlista (zmienione pliki, git add konkretnych ścieżek):
  - src-tauri/frontend-v2/tools/i18n-web-divergence.json: wpis ng-sum-easy (linia 1526): dodane pole "domK4": false; uzasadnienie poprawione (cytat newGameFlow.ts:2250 zamiast 2249 — nit 4 FC; skutek w harnessie i powód wyłączenia opisane).
  - src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs: BASE_ENTRIES odfiltrowuje wpisy z domK4 === false (komentarz po angielsku).
  - src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs: import k4DomText; nowy test „T4 (harness DOM)”: selektor trudności „Łatwy” nie jest zamieniany, wpis ma domK4 false i uzasadnienie wskazuje newGameFlow.ts:2250 i selektor trudności.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225/18-operator-r3.md (ten raport).
  gra/: 0 zmian (web tylko przez git archive 9b019a7d8, 07d2fbd72, 86d510c66, edb8fb56 do katalogów w scratchpadzie). Poza allowlistą: 0. Untracked 15-evaluator-r2.md i 17-final-control-r2.md z poprzednich rund NIE są dodane do commita (nie są moje).

FIX ZARZUTÓW FC RUNDY 2:
  Pkt 1 i 2 (ng-sum-easy, repin-ui3b): wybrany wariant (b) z modyfikacją. Wpis zostaje w divergence (bajty i dokumentacja), ale tekstowa zamiana K4 w DOM go nie obejmuje (domK4 false). Przyczyna (potwierdzona pomiarem na f9f4fa98b): zamiana wartości „Łatwy” działa na całym tekście DOM, więc trafia też w etykietę selektora trudności ng-level-easy, którą web i port pokazują jako „Łatwy”.
  Odstępstwo od tekstu dispatchu/FC (wariant b): NIE dopisałem wiersza do tools/dom-harness/expected-repin-ui3b-diffs.json. Powód: po wyłączeniu zamiany harness nie zaobserwował żadnej różnicy wiersza „Barbarzyncy” (w scenariuszach ui3b nie ma poziomu barbarzyńców „latwy”, a w run-repin-ui3b.mjs nie ma ustawienia barbariansLevel), więc wpis bazowy byłby NIEAKTUALNY i psułby bramkę. Różnica wiersza jest realna w grze (web „Latwy”, port „Łatwy”) i jest opisana w uzasadnieniu wpisu divergence.
  Pkt 3 (kryterium): run-repin-ui3b na web 9b019a7d8 daje EXIT 0, bez NIEOCZEKIWANYCH i NIEAKTUALNYCH (patrz TESTY).
  Pkt 4 (nit, cytat): uzasadnienie wpisu cytuje web newGameFlow.ts:2250 (literał 'Latwy'), 2249 = const bLabel, 2292 = wiersz ['Barbarzyncy', bLabel] (sprawdzone na 07d2fbd72).
  Pkt 5 (repin-ui2c pre-existing): bez zmiany; wynik przed i po zmianie identyczny (557 różnic, diff logów pusty poza czasem sys).
  Pkt 6 (nie zmierzone z roli FC): nie ruszane w tej rundzie; nie były w zakresie poprawki.

TESTY (wszystkie na worktree po zmianie; wynik przed zmianą w nawiasie):
- run-repin-ui3b, web 9b019a7d8 (wpis web w /tmp/claude-0/s/978716030049/scratchpad/web-9b019a7d8-r3): EXIT 0. BAZA-ODSTEPSTW zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0; run-repin-ui3b: scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 (jak na bazie) asercji_pokrycia=55/55 błędów_strony=0 różnic=0 (przed: EXIT 1, różnic=16, 8 NIEOCZEKIWANYCH + 8 NIEAKTUALNYCH).
- Mutacja: usunięcie filtra domK4 z k4-dom-expand.mjs → test T4 (harness DOM) czerwony (fail 1); przywrócono (cmp bez różnic).
- node --test tools/dom-harness/i18n-resztki-46.test.mjs: 17/17 (poprzednio 16/16 + nowy test).
- node --test (połączone): i18n-plural-call, plural-variants, i18n-plural, i18n-ticket-number, verify-repin-ui3-copies, i18n-resztki-46: 82/82. i18n-plural-odmiana: 5/5. i18n-overlay, i18n-visible-text: 69/69 (razem z testami poprzedniego pakietu). check-frontend-ci-paths: 11/11.
- npm run typecheck, typecheck:harness, check (self-test, no-logic-imports, verify-pin-copies, verify-repin-ui2-copies, verify-repin-ui3-copies, verify-repin-r4-exclusions, verify-port-completeness), harness:i18n, harness:i18n:mutate: EXIT 0.
- harness:newgame-rust-path (pin edb8fb56): exit=0, przypadków=24, niespełnionych=0.
- run-repin-ui3c (web 9b019a7d8): EXIT 0, różnic=0, PIX_różnych=0. run-repin-ui3d (web 9b019a7d8): EXIT 0, różnic=0.
- run-repin-ui2e (web 9b019a7d8): EXIT 0, różnic=0 na kodzie rundy 3 (wpis ng-sum-easy był tam nadal zamieniany). Zmienione w obronie rundy 3 (pkt 2): ui2e stosuje ten sam filtr domK4 co k4-dom-expand.mjs; wynik po zmianie: patrz 20-obrona-r3.md.
- run-repin-ui2c (web 86d510c66): EXIT 1, różnic=557 — pre-existing, identyczny wynik przed i po zmianie.
- check-new-code-en (KOD-EN): ZMIENIONE w obronie rundy 3 (pkt 4 Evaluatora). Pomiar na commicie d40efb0378: EXIT 1, 4 błędy (k4-dom-expand.mjs:16; i18n-resztki-46.test.mjs:104, :105, :112). Ten zapis „EXIT 0, 0 trafień” był błędny. Po poprawce (20-obrona-r3.md, pkt 1) wynik: patrz sekcja TESTY w 20-obrona-r3.md.
- git diff --check: czysty (cached i unstaged).
- NIE URUCHOMIONO: bridge-contract-cjs (CI, ~15–20 min, zmiana nie dotyka kontraktu mostu), i18n-testy cargo w rust-port/i18n (w tej rundzie nie zmieniono locales/ ani kluczy, więc nie było powodu do przebiegu), pełny zestaw frontend-v2-testy-node (uruchomiono wszystkie testy, które czytają i18n-web-divergence.json lub k4-dom-expand.mjs), harnessy Playwright mapa-duza i newgame (tylko CI), gpu3d/Tauri/MSRV/Windows (tylko CI). Nie uruchamiano natywnej aplikacji Tauri. Cargo nie było potrzebne, CARGO_TARGET_DIR nie został utworzony.

BLOKADY: brak twardych blokad. Notatka: powyższa zmiana wariantu (b) bez wiersza w expected-repin-ui3b-diffs.json wynika z pomiaru (harness nie obserwuje wiersza); jeśli FC woli wpis bazowy mimo to, wymagałby osobnej decyzji, bo wtedy bramka pada jako NIEAKTUALNY.

RUNDY: 3/5
NASTĘPNY KROK: Evaluator rundy 3 (ta sama gałąź, to samo ID): sprawdzić domK4 false w i18n-web-divergence.json i w k4-dom-expand.mjs, wynik run-repin-ui3b (EXIT 0, 39/39), nowy test T4 (harness DOM) i decyzję o braku wiersza w expected-repin-ui3b-diffs.json; potem Final Control. R1 i R3 bez zmian względem rundy 2.
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225
GOAL: Gracz EN i PL widzi w wymienionych miejscach poprawne, naturalne zdanie po złożeniu tekstu z danymi, a siedem zmian działu ma niezależną ocenę (dispatch, GOAL bez zmian).
ZMIANY/COMMIT: Obrona rundy 3 (zarzuty 1–4 ustaleń Evaluatora 19-evaluator-r3.md). Baza 099b82819a9565c69edb308763b65a0bf3064ea7. Gałąź claude-wip/d5-resztki-46, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-resztki-46.
  - Commit kodu: c04197d990 (zarzuty 1–3). Pliki (git add konkretnych ścieżek): src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs, src-tauri/frontend-v2/tools/dom-harness/i18n-resztki-46.test.mjs, src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2e.mjs, src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs, src-tauri/frontend-v2/tools/i18n-web-divergence.json.
  - Commit raportu: SHA końcowy podany w polu commit wyniku (zawiera 18-operator-r3.md z korektą KOD-EN i ten raport 20-obrona-r3.md). Zmiany w commicie raportu dotyczą wyłącznie dyspozycje/.
  - gra/: 0 zmian (git diff base..HEAD -- gra/ pusty). Poza allowlistą: 0. Untracked 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md nie są dodawane do commita (nie są moje).
  - Nie pushowano, nie tworzono PR, nie mergowano.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJMUJĘ — KOD-EN. Przed poprawką (commit d40efb0378): `node tools/i18n/check-new-code-en.mjs --mode error --base 099b82819a9565c69edb308763b65a0bf3064ea7` EXIT 1, 4 błędy (k4-dom-expand.mjs:16; i18n-resztki-46.test.mjs:104, :105, :112). Poprawki:
   - k4-dom-expand.mjs:14–17: komentarz przepisany po angielsku, bez polskich znaków („...show with the Polish diacritic...”); usunięty cytat „Łatwy”.
   - i18n-resztki-46.test.mjs:103–105: komentarz i nazwa testu po angielsku („T4 (harness DOM): the difficulty selector label is not replaced by K4; ...”).
   - i18n-resztki-46.test.mjs:112: dopisany inline `// i18n-allow: regex matches the Polish selector name in the entry reason text` (regex dopasowuje polski tekst w uzasadnieniu wpisu, to jest zamierzone).
   - Wynik po poprawce na commicie c04197d990: EXIT 0, „new-code-en: 0 hit(s); 5 warning(s); 173 in-scope added line(s) in 11 file(s) checked”, 0 bloków `::error` (log: /tmp/claude-0/s/978716030049/scratchpad/kodEN-r4b.log). Pozostałe 5 ostrzeżeń nie blokuje (k05b-jednostki.ts:130, :131, :134; i18n-resztki-46.test.mjs:59, :60).
2. PRZYJMUJĘ — wariant (a), spójność domK4. run-repin-ui2e.mjs:43–46 filtruje teraz `.entries.filter((e) => e.lang === 'pl' && e.domK4 !== false)` (wcześniej tylko `e.lang === 'pl'`); komentarz w linii 39–44 opisuje flagę. Bajtowe bramki w i18n-overlay.mjs (webPolishMessages, linia ~94, filtr `e.lang === 'pl'`) zostają świadomie bez filtra domK4: porównują bajty locale z webem, więc wpis dalej jest zamieniany na webValue; opisano to w reason wpisu. Asercja: i18n-resztki-46.test.mjs, test „T4 (harness DOM): run-repin-ui2e.mjs applies the same domK4 filter as k4-dom-expand.mjs” sprawdza oba pliki (regex `e\.domK4 !== false` w k4-dom-expand.mjs i `e\.lang === 'pl' && e\.domK4 !== false` w run-repin-ui2e.mjs). Opis wpisu ng-sum-easy (tools/i18n-web-divergence.json:1526) rozszerzony o ui2e i o bajtowe bramki.
   Dowód wyniku: `node tools/dom-harness/run-repin-ui2e.mjs --web-dir .../web-9b019a7d8` (web 9b019a7d8) EXIT 0; „modułów=5 funkcji=6 wektorów=183 scen=30 błędów_strony=0 różnic=0” (log: /tmp/claude-0/s/978716030049/scratchpad/ui2e-r4.log, czas 21 s real). Wynik 0 różnic przed i po zmianie: ta zmiana nie zmienia wyniku ui2e, bo DOM web i port pokazują tę samą etykietę selektora. Test T4 (harness DOM) w i18n-resztki-46.test.mjs: 18/18 pass.
3. PRZYJMUJĘ — foldPl. Blok foldPl (i18n-ticket-number.test.mjs:127–130) przeniesiony nad JSDoc divergenceViolations; JSDoc „K4: each declared divergence ...” znajduje się teraz bezpośrednio nad `export function divergenceViolations` (linia 132–133). Kod funkcji bez zmian.
4. PRZYJMUJĘ — raport. 18-operator-r3.md, sekcja TESTY: wpis KOD-EN zastąpiony zdaniem o pomiarze rzeczywistym (EXIT 1, 4 błędy na d40efb0378, po poprawce EXIT 0 z tego raportu), oraz wpis ui2e („bez zmiany kodu ui2e”) zaktualizowany do stanu po zarzucie 2. Ten raport 20-obrona-r3.md jest zapisany narzędziem Write.

TESTY (na commicie c04197d990 / worktree obrony):
- KOD-EN (tryb error, baza 099b8281...): EXIT 0, 0 hit (przed poprawką: EXIT 1, 4 hit).
- node --test tools/dom-harness/i18n-resztki-46.test.mjs: 18/18 pass (poprzednio 17/17; dodany test o filtrze domK4 w ui2e).
- node --test (zestaw powiązany: i18n-resztki-46, i18n-plural-call, i18n-plural-odmiana, i18n-plural, i18n-ticket-number, verify-repin-ui3-copies, plural-variants): 88/88 pass.
- node --test $(find src tools -name '*.test.mjs') (pełny zestaw frontend-v2): tests 784, pass 783, fail 0, skipped 1 (log: /tmp/claude-0/s/978716030049/scratchpad/nodetest-r4.log), EXIT 0.
- run-repin-ui2e (web 9b019a7d8): EXIT 0, różnic=0, błędów_strony=0 (patrz zarzut 2).
- run-repin-ui3b (web 9b019a7d8): EXIT 0. Końcowa linia: „scen=173 kroków=1049 zrzutów=22 PIX_różnych=9 asercji_pokrycia=55/55 błędów_strony=0 różnic=0”; „BAZA-ODSTEPSTW: zaobserwowano=39 dopasowano=39 nieoczekiwanych=0 nieaktualnych=0” (log: /tmp/claude-0/s/978716030049/scratchpad/ui3b-r4.log). Uwaga: linia grupy `ng` pokazuje „różnic=30” jako liczbę surową przed rozliczeniem przez rejestr BAZA-ODSTEPSTW (39/39); końcowy wynik to różnic=0. Ta część kodu nie została zmieniona w tej rundzie (k4-dom-expand.mjs: zmieniony tylko komentarz).
- Nie uruchamiano ponownie: ui2c, ui3c, ui3d (zmiany dotyczą tylko komentarzy k4-dom-expand.mjs i filtru ui2e, którego wynik zmierzono), bramki tylko-CI, cargo (nie zmieniono locales ani kluczy), natywnej aplikacji Tauri. CARGO_TARGET_DIR nie był tworzony.
- git diff --check (cached przed commitem c04197d990): czysty.

BLOKADY: brak twardych blokad. Notatki:
- Otwarta sprawa słownikowa spoza zakresu tej rundy (nie zmieniano): PL dae-na-stole-przyjmij-w = „na stole — Przyjmij w PN” (pin weba diplomacy-audience-actions.ts:101), a PL dabe-exchange-tooltip = „Punkty wymiany (PW)”. Zgodne z webem; rozjazd PN/PW istnieje w pinie weba. Do odnotowania w słowniczku, nie defekt tej rundy.
- Pozostałe ustalenia Evaluatora bez zarzutu (T1 kluczami, T2 w k05b/empireOverlayHud, T3 bez wyjątku, T4 wariant b z domK4 false, T5 wariant z „PW” w EN, „Technologies of the era, Stone: all discovered”) pozostają bez zmian.

RUNDY: 3/5 (obrona rundy 3; limit nie przekroczony)
NASTĘPNY KROK: Evaluator rundy 4 (to samo ID, ta sama gałąź; sprawdzić commit c04197d990 i commit raportu, w tym KOD-EN EXIT 0 i run-repin-ui2e), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz, gałąź claude-wip/d5-hcz. Baza obrony r3: 3a515b8a73d9242fd213578eea0b6241fc36661e. SHA commita obrony: w polu `commit` odpowiedzi StructuredOutput (raport nie zawiera własnego SHA).
  Allowlista (kod): src-tauri/frontend-v2/tools/dom-harness/ — zmienione pliki:
  - run-repin-ui2b.mjs — zarzut 1: obejście H6 usunięte; web dostaje pełny koszt rekrutacji `moneyCost: o.surcharge + sc.stara` (linia ~216), `stara: STARA_KOSZT` w scenach pickera (linie ~145–146, ~158, ~164). Komentarz pod tą linią przepisany (linie ~208–214).
  - run-level1a.mjs, run-c4.mjs, run-cycles.mjs, run-hud-empire.mjs — zarzut 2: `contentHash` z `harness-pin-${pinLabelOf({ pinDir: PIN_DIR })}` zamiast stałej `'harness-pin-edb8fb56'`; import `./pin-label.mjs` dodany na górze pliku.
  - run-level1a.mjs, run-c4.mjs, run-level2.mjs, run-cycles.mjs, run-hud-empire.mjs — zarzut 3: `totalApproved` liczone z `r.approvedText`, wypisywane jako `approved=<n>` w linii podsumowania i jako pole `totalApproved` w JSON. Asercje i liczby diffs bez zmian.
  - Dokumentacja (allowlista katalogu runu): 20-obrona-r3.md (ten raport); logi-r4/ (logi pomiarów r4 i bramek, patrz TESTY).
  Nie zmieniano: src/** (port Rust), gra/, .github/, tools/i18n-web-divergence.json, WERSJE, parity-v2. Nie wykonano cargo, nie uruchomiono natywnej aplikacji Tauri. Plik 11-evaluator-r1.md pozostaje nieśledzony i NIE wchodzi do commita. Pliki pomocnicze w scratchpadzie (patch-r4.mjs, patch-ui2b-stara.mjs, run-*.sh) nie wchodzą do repo; do logi-r4/ skopiowano tylko run-*.sh.

ODPOWIEDZI NA ZARZUTY EVALUATORA (runda 3, pkt 1–4):
  1. PRZYJMUJĘ — obejście H6 usunięte. Dowód poprawki: run-repin-ui2b.mjs, gałąź `U.side === 'web'` pickera: `moneyCost: o.surcharge + sc.stara` (zamiast `moneyCost: o.surcharge`); `sc.stara` = STARA_KOSZT = 30 z danych sceny (nie z gra/data; patrz Uwagi). Web 07d2fbd72 czyta moneyCost jako pełny koszt (gra/src/ui/unitReplacePicker.ts:22–23, :158, :181–183, :211) — teraz dostaje pełny koszt, a port dostaje tylko dopłatę (affordable = skarb >= surcharge, bez zmian). Rozbieżność jest MIERZONA, nie zakrywana: ui2b 07d2fbd72 — różnic 1006 → 1014, kind `picker` 164 → 172 rekordów (logi-r4/ui2b-07d2fbd72.out, linia `picker   scen=  44 … różnic=172`); PIX_różnych=8 bez zmiany. Pokrycie COVER: 55/55 na obu pinach (logi-r4/ui2b-07d2fbd72.out, ui2b-86d510c.out, linia `asercji_pokrycia=55/55`). Pokrycie nie jest już wymuszone kopią surcharge; 54/55 z r2 NIE odtworzono (nie mierzono wariantu bez moneyCost — nie twierdzę, która asercja wtedy padała). Na pinie 86d510c66 web czyta dopłatę (`opts.skarb >= o.surcharge`), więc picker daje 0 różnic na 86d510c (logi-r4/ui2b-86d510c.out, `picker … różnic=0`); ui2b 86d510c = 703, bez zmiany względem r3. Komentarz linie ~208–214 przepisany: wskazuje gałąź web, źródło kosztu (scena), stronę portu i że różnica jest pomiarem (U5/P5).
  2. PRZYJMUJĘ — etykieta wyprowadzona z PIN_DIR przez `pinLabelOf` (pin-label.mjs, ta sama reguła co run.mjs). Dowód: run-level1a.mjs, run-c4.mjs, run-cycles.mjs, run-hud-empire.mjs — `contentHash: \`harness-pin-${pinLabelOf({ pinDir: PIN_DIR })}\``; `grep -rn contentHash` w src/ i tools/: jedyny czytelnik to typ `src/viewmodel/types.ts:214` (deklaracja, bez odczytu); `git grep -n contentHash 07d2fbd72 -- gra/src` = 0 trafień. Etykieta nie wpływa na wynik: level1a 07d2fbd72 po zmianie daje `diffs=153` (ta sama liczba co przed zmianą, logi-r3 i logi-r4). Uwaga: basename katalogu pinu to `pin-07d2fbd72`, więc contentHash to `harness-pin-pin-07d2fbd72` (ta sama konwencja co w run.mjs); etykieta jest czytelna, ale zdublowane „pin” jest świadomym skutkiem reguły z pin-label.mjs. Severity nit — bez dalszej zmiany.
  3. PRZYJMUJĘ — `approved=<n>` w linii podsumowania i `totalApproved` w JSON dodane w: run-level1a, run-c4, run-level2, run-cycles, run-hud-empire. Dowód wyniku: level1a `dom-harness-level1a: pin-dir=…pin-07d2fbd72 modules=17 cases=3618 diffs=153 approved=297 jsdomErrors=0` (logi-r4/level1a-07d2fbd72.out); c4 `… diffs=1005 approved=0`; level2 `… diffs=682 approved=52`; cycles `… diffs=1408 approved=4`; hud-empire `… diffs=825 approved=0` (logi-r4/*-07d2fbd72.out). Zatwierdzone rozbieżności są teraz widoczne w wyniku, nadal nie wchodzą do diffs. Pominięte świadomie: run-repin-ui2e-cycles.mjs (też liczy approvedText, linia 234), bo nie był zmieniany w tym temacie; wskazuję jako pozostałość do decyzji FC (poza zarzutem 3, który dotyczy „zmienionych harnessów”).
  4. PRZYJMUJĘ — tabela K1 r3 (18-operator-r3.md) poprawiona przez ponowny pomiar i wskazanie logów; poniżej tabela z plikami źródłowymi. Dla 07d2fbd72: level1a, c4, level2, cycles, hud-empire, ui2b zmierzone w r4 (logi-r4/); ui2d i ui2e-cycles nie były ponownie uruchamiane w r4 — ich wyniki pochodzą z logów r3 w logi-r3/ (pliki `ui2d-*.out`, `ui2e-cycles-*.out` z liniami `różnic=`), kod tych harnessów nie zmienił się od r3. Ten raport nie powołuje się na żadną liczbę bez pliku logu. Stary wpis „zmierzone r3” dla c4/level2/cycles/hud-empire na 07d2fbd72 nie miał logu w logi-r3 i jest zastąpiony pomiarem r4.

TABELA K1 (diffs / przypadki; approved w nawiasie gdy znane):
  | harness | pin edb8fb56 (logi-r3) | pin 07d2fbd72 (logi-r4 / r3) | pin 86d510c (logi-r4 / r3) |
  | level1a | 210 / 3618 (logi-r3) | 153 / 3618 (logi-r4; approved 297) | n/d — harness nie używa tego pinu |
  | c4 | 22 / 1649 (logi-r3) | 1005 / 1670 (logi-r4; approved 0) | n/d |
  | level2 | 473 / 1784 (logi-r3) | 682 / 1798 (logi-r4; approved 52) | n/d |
  | cycles | 2731 / 6394 (logi-r3) | 1408 / 6448 (logi-r4; approved 4) | n/d |
  | hud-empire | 842 / 927 (logi-r3) | 825 / 925 (logi-r4; approved 0) | n/d |
  | ui2b | BŁĄD pinu: brak gra/src/ui/aiOwnerProgressFrame.ts (logi-r3) | 1014 (logi-r4; r3 = 1006 przed poprawką pkt 1) | 703 (logi-r4; = r3) |
  | ui2d | BŁĄD pinu (logi-r2/r3) | 357 / 797 (logi-r3) | 326 / 797 (logi-r3) |
  | ui2e-cycles | BŁĄD pinu: brak MIASTO_AKCJE_DOZWOLONE (logi-r2/r3) | 1412 / 9335 (logi-r3) | 78 / 9335 (logi-r3) |
  Wszystkie wpisy „BŁĄD pinu” oznaczają: harnessy ui2* są repinowane do 86d510c66 (run-repin-ui2d.mjs:5, :340; run-repin-ui2e-cycles.mjs:5, :20); na edb8fb56 nie mają danych. To błąd pinu, nie harnessu.

PORT / HARNESS / NIEUSTALONE — zmiany względem r3 (tylko tam, gdzie zmieniły się fakty):
  - H6 (fixture pickera ui2b): ZAMKNIĘTE jako HARNESS (obejście usunięte, pkt 1). Rozbieżność pickera przeszła do klasyfikacji P5.
  - P5 (picker, PORT, właściciele D3 kod portu i D6 słownik): web 07d2fbd72 gra/src/ui/unitReplacePicker.ts:22–23, :158, :181–183, :211 (pełny koszt rekrutacji, D1 = C); port src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:169–170, :194–195 (dopłata, `affordable = skarb >= surcharge`); locales/pl/ui-panels.ftl:130. Zmierzone: picker 172 rekordy na 07d2fbd72 (logi-r4), 0 na 86d510c. Brak wpisu w tools/i18n-web-divergence.json. Werdykt PORT, nie zatwierdzone odstępstwo.
  - H3 (pin na sztywno): zamknięte dla wszystkich ośmiu harnessów (pkt 2 tej obrony; run-level1a pole `pin` z PIN_DIR w r3, etykieta contentHash w r4).
  - H5, H4, H7, P1–P4, U1–U8: bez zmian względem r3 (patrz 18-operator-r3.md, sekcje HARNESS/PORT/NIEUSTALONE). Nie analizowane w tej rundzie; nie przypisuję im werdyktów.

TESTY:
  - `node --test tools/dom-harness/*.test.mjs` (w src-tauri/frontend-v2): `# tests 119`, `# pass 119`, `# fail 0`.
  - `node tools/check-dom-harness-ci.mjs`: `check-dom-harness-ci: ok; harness files reached from CI: 67; run-*.mjs outside CI with an entry: 17`, exit 0 (logi-r4/check-ci.out).
  - Bramka języka `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (z korzenia worktree): `new-code-en: 0 hit(s); 0 warning(s); … mode=error`, exit 0 (logi-r4/lang.out, przed commitem obrony). Po commicie powtórzona: `new-code-en: 0 hit(s); 0 warning(s); 131 in-scope added line(s) in 10 file(s) checked; mode=error`, exit 0 (logi-r4/lang-post.out).
  - `node --check` dla: run-level1a, run-c4, run-level2, run-cycles, run-hud-empire, run-repin-ui2b — OK.
  - Pomiary r4 (komendy w logi-r4/run-r4.sh i run-ui2b.sh, run-ui2b-86.sh):
    - level1a 07d2fbd72: `diffs=153 approved=297` (wall 9 s).
    - c4 07d2fbd72: `diffs=1005 approved=0` (wall 20 s).
    - level2 07d2fbd72: `diffs=682 approved=52` (wall 84 s).
    - cycles 07d2fbd72: `diffs=1408 approved=4` (wall 263 s).
    - hud-empire 07d2fbd72: `diffs=825 approved=0` (wall 178 s).
    - ui2b 07d2fbd72 (po poprawce pkt 1): `PIX_różnych=8 asercji_pokrycia=55/55 różnic=1014` (wall 231 s).
    - ui2b 86d510c (po poprawce pkt 1): `PIX_różnych=4 asercji_pokrycia=55/55 różnic=703` (wall 230 s).
    - Pierwsza próba ui2b 07d2 padła (`STARA_KOSZT is not defined` w page.evaluate — stała z węzła nie trafia do przeglądarki); naprawiona przez `stara` w scenie; ponowny przebieg to wynik powyżej. Druga próba bez katalogu tymczasowego (ENOENT) — naprawiona przez mkdir; brak wpływu na wynik.
  - Czas i CPU: czasy podane jako wall clock; rundy były równoległe z innymi tematami na 4 rdzeniach (dispatch), więc porównania czasu między rundami nie są miarodajne.
  - Pinów w scratchpadzie nie ma w chwili pisania raportu: pin-07d2fbd72 zniknął z katalogu scratchpad (pin-86d510c istnieje). Pomiary r4 wykonano, gdy pin istniał (logi-r4 mają pełne wyniki). Ponowny przebieg wymagałby odtworzenia pinu: `git archive 07d2fbd72 gra/src gra/data | tar -x -C <PIN_DIR>`.
  - git diff --check (kod, bez logów): czysto (`git diff --check -- src-tauri/frontend-v2/tools dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/20-obrona-r3.md`). Logi-r4/*.out zawierają zrzuty HTML z końcowymi spacjami (wynik harnessu, nie kod) — 14 ostrzeżeń `trailing whitespace`; zostawiono bez zmian, żeby nie modyfikować dowodów pomiaru (ten sam wyjątek co w r3).

BLOKADY:
  - Wynik K1 dla ui2d/ui2e-cycles nie jest powtórzony w r4 (tylko logi r3). Jeśli FC zażąda, powtórzyć w r4.
  - P4 (level2 budowa klik#7 „44 P” vs „22 P”) — przyczyna nieustalona; poza tą obroną.
  - U1–U8 — przyczyny nieustalone (jak w 18-operator-r3.md).
  - Pin 07d2fbd72 nieobecny w scratchpadzie (patrz TESTY); bez pinu nie da się powtórzyć pomiarów r4.

UWAGI:
  - STARA_KOSZT = 30 to stała sceny harnessu, nie wartość z gra/data. Dane gry w 07d2fbd72 (gra/data/units.json, `Wojownik` → `Pieniądz (koszt)` = 5) wskazują 5. Wybrano 30 jako wartość sceny; zmiana na 5 wymaga ponownego przebiegu ui2b na obu pinach (ok. 8 min) i zmienia liczby pickera. Decyzja do FC: czy zamienić na wartość z danych gry.
  - Poprawka pkt 1 nie zmienia werdyktu P5: port nadal liczy dopłatę. Zmienia tylko to, że różnica jest widoczna w wyniku.

DECISION_REQUIRED: brak dla pkt 1–4. Kwestia wyboru wartości kosztu w scenie (UWAGI) jest techniczna i została opisana; nie blokuje PASS.
RUNDY: 3/10 (obrona nie zwiększa licznika)
NASTĘPNY KROK: (1) FC r3: potwierdzić pkt 1–4 i dowody w logi-r4/; (2) FC: decyzja o wartości STARA_KOSZT (30 sceny vs 5 z gra/data); (3) FC: ui2e-cycles approvedText w summary — zlecić czy pominąć; (4) D3/D6: P5 (picker, 172 rekordy na 07d2fbd72) wraz z P1–P3; (5) r4 operatora: U1–U8, H5, decyzja o pinie referencyjnym ui2*.
DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI (pole odpowiedzi StructuredOutput, ta sama treść):
1. PRZYJMUJĘ — obejście usunięte; moneyCost = surcharge + sc.stara (run-repin-ui2b.mjs, gałąź picker); picker 164→172 rekordów na 07d2fbd72, 0 na 86d510c; COVER 55/55 na obu pinach (logi-r4/ui2b-*.out); komentarz przepisany.
2. PRZYJMUJĘ — contentHash z pinLabelOf(PIN_DIR) w czterech harnessach; contentHash nieczytany (grep src/tools: tylko typ types.ts:214; git grep gra/src 07d2fbd72 = 0); level1a 07d2fbd72 diffs=153 bez zmian.
3. PRZYJMUJĘ — approved=<n> w summary i totalApproved w JSON w pięciu harnessach; wyniki: level1a 297, level2 52, cycles 4, c4 0, hud-empire 0 (logi-r4). ui2e-cycles nie zmieniany — wskazany jako pozostałość.
4. PRZYJMUJĘ — tabela K1 z logami: r4 dla level1a, c4, level2, cycles, hud-empire (07d2), ui2b (07d2, 86d510c); ui2d/ui2e-cycles z logów r3 (logi-r3/*.out, pomiar r3, kod niezmieniony). Każda liczba ma plik źródłowy.

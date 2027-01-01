STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6). Ocena rundy 3 (Evaluator).
ZMIANY/COMMIT: ocenany commit 3a515b8a73d9242fd213578eea0b6241fc36661e (claude-wip/d5-hcz, świeży worktree eval-S-CZERWONE-PORT-20270101-r3, usunięty po ocenie). Diff względem bazy 2eb058a2ce4a555fb11b36bd77206b93ed2634a3: 49 plików, wszystkie w allowliście (src-tauri/frontend-v2/tools/dom-harness/** oraz katalog runu). Poza allowlistą: brak. Nie zmieniano src/** (Rust), gra/, .github/, tools/i18n-web-divergence.json. Nie commitowano, nie pushowano.
TESTY:
  - node --test tools/dom-harness/*.test.mjs (src-tauri/frontend-v2): tests 119, pass 119, fail 0. Test kontrolny isApprovedText (k4-dom-expand.test.mjs) obejmuje przypadki: zatwierdzona para, dodatkowa niezatwierdzona różnica w tym samym stringu (false), zła liczba (false), identyczne teksty (false) oraz guard wywołania w 6 harnessach.
  - node tools/check-dom-harness-ci.mjs: ok; harness files reached from CI: 67; run-*.mjs outside CI with an entry: 17; exit 0.
  - git diff --check (zakres tools/ bazy..HEAD): czysto.
  - node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3: new-code-en: 0 hit(s); 110 in-scope added line(s) in 10 file(s); mode=error; exit 0.
  - Ponowny pomiar (świeży worktree, te same komendy co operator, ten sam czas obciążenia):
    | harness | pin | cases | diffs | wynik operatora r3 |
    | level1a | 07d2fbd72 | 3618 | 153 | 153 (zgodne) |
    | level1a | edb8fb56 | 3618 | 210 | 210 (zgodne) |
    | c4 | 07d2fbd72 | 1670 | 1005 | 1005 (zgodne) |
    | level2 | 07d2fbd72 | 1798 | 682 | 682 (zgodne) |
    Nie powtarzano: cycles (253 s), hud-empire (173 s), ui2b/ui2d/ui2e-cycles (koszt czasowy). Liczby dla nich z raportu operatora (r2/r3) NIE są przeze mnie potwierdzone.
  - Dowody plik:linia sprawdzone w pinie/porcie: HIDDEN_BUILDING_CARDS (pin registry.ts:42-55, port bez filtra), buildingAdapter.ts pin:179 `label: 'Podatek'` vs port:146 `tx('bar-pieniadz')`, ui-cards2.ftl:6 `bar-pieniadz = Pieniądz`, i18n-web-divergence.json:1543-1551 (hex-liczba, kind plural, webValue „{ $count } hex”), k4-dom-expand.mjs:20 (filtr `kind !== 'plural'`). Zgodne z raportem.
  - Dowód dla P5: pin unitReplacePicker.ts:22-23 (PEŁNY koszt rekrutacji, moneyCost), :158 („Koszt = pełna rekrutacja”), :181-183 i :211 (dostępność i tekst z moneyCost). Port: unitReplacePicker.ts:169-170 (affordable = o.affordable && !o.blockedReason). Zgodne z raportem.
BLOKADY:
  - Ustalenie 1 (poniżej): obejście fixture H6 w run-repin-ui2b.mjs zmienia wejście strony web; ta część harnessu nie mierzy już web 07d2fbd72.
  - Ustalenie 2: etykiety contentHash z pinem edb8fb56 nadal w harnessach uruchamianych na 07d2fbd72 (H3 niedomknięte).
  - K1 tylko częściowo: przyczyny U1–U8 i P4 pozostają nieustalone (zgodnie z regułą „nieustalona = oznaczona”, dopuszczalne przy raporcie częściowym), ale żaden z 8 harnessów nie jest zielony na przypiętym pinie; K2 (wpięcie w CI) słusznie nie wykonane.
  - Nie wykonano natywnej aplikacji Tauri ani cargo (brak zmian w Rust).
BLOKADY / WERDYKT OCENY:
  Ustalenia wymagające poprawki (w zakresie tematu):
  1. run-repin-ui2b.mjs:207-213 — obejście H6 podaje stronie web `moneyCost: o.surcharge`. Pin 07d2fbd72 czyta moneyCost jako PEŁNY koszt rekrutacji (unitReplacePicker.ts:22-23, :158, :181-183, :211), więc po stronie web dostępność i tekst kosztu są liczone z dopłaty, nie z kosztu web. Komentarz twierdzi, że różnica „NIE jest ukryta”, a efekt jest odwrotny: zgodność dostępności i kosztu po obu stronach jest wymuszona fixture (COVER 54/55 → 55/55), a nie zmierzona. Oczekiwana poprawka (K2: harness ma mierzyć web, nie przepisywać go): dostarczyć fixture stronie web pełny koszt rekrutacji z danych sceny lub z danych gry (bez kopiowania surcharge do moneyCost); jeśli pełnego kosztu nie da się odtworzyć, scenariusz pickera ma zostać bez obejścia, a rozbieżność ma być mierzona i zgłoszona jako P5, z COVER 54/55 odnotowanym jako brak pokrycia. Komentarz w linii 208-212 poprawić zgodnie z tym.
  2. run-level1a.mjs:116, run-c4.mjs:131, run-cycles.mjs:166, run-hud-empire.mjs:169 — `contentHash: 'harness-pin-edb8fb56'` jest etykietą stałą z błędnym pinem; te harnessy są uruchamiane na 07d2fbd72. Oczekiwana poprawka: wyprowadzić etykietę z PIN_DIR (np. nazwa katalogu pinu) w tych czterech plikach, bez zmiany asercji i bez zmiany liczb; operator ma sprawdzić, czy etykieta wpływa na wynik, i to opisać w raporcie. (Severity: nit, ale pozycja z K2 i operator sam ją odłożył.)
  3. Sumy zatwierdzonych rozbieżności nie są wypisywane: r.approvedText jest liczone (run-level1a.mjs:160, run-c4.mjs:204 i analogicznie w pozostałych harnessach), ale linia podsumowania (np. run-level1a.mjs:821) go nie zawiera. Zatwierdzone różnice znikają więc z widocznych wyników. Oczekiwana poprawka: dopisać approved=<n> do linii podsumowania i do JSON we wszystkich zmienionych harnessach. (Severity: nit.)
  4. Raport operatora (18-operator-r3.md, tabela K1) łączy pomiary r3 z liczbami z r2 (c4, level2, cycles, hud-empire na 07d2fbd72; ui2b 1006, ui2d 357, ui2e-cycles 1412). Oznaczenie źródła jest, ale przy r4 każda liczba ma być powtórzona z logu w logi-r4/ albo opisana jako „z r2, niepotwierdzona w r3”. Uwaga dotyczy dokumentacji, nie kodu.
  Werdykty przyczyn potwierdzone w tej ocenie: P1 (PORT, D3, potwierdzenie D6), P2 (PORT, D3), P3 (PORT, D3 etykieta, D6 słownik), P5 (PORT, D3/D6) — dowody zgodne z raportem; H3 częściowo (ustalenie 2); H5 (plural hex-liczba) nie zastosowane w harnessach DOM, poprawnie opisane.
  Ocena: status FAIL wynika z ustalenia 1 (integralność strony web w harnessie ui2b, K2). Pozostałe pozycje to poprawki niskiej wagi. Liczby operatora dla level1a, c4 i level2 są zgodne z ponownym pomiarem.
DECISION_REQUIRED: brak (ustalenia 1–3 są do wykonania przez Operatora; wybór pinu referencyjnego dla ui2* pozostaje pytaniem FC/orkiestratora, jak opisał operator).
RUNDY: 3/10
NASTĘPNY KROK: Operator r4 — (1) poprawić obejście H6 w run-repin-ui2b.mjs:207-213 wg ustalenia 1 (web dostaje pełny koszt albo scenariusz pickera mierzy rozbieżność bez obejścia), powtórzyć pomiar pickera na 07d2fbd72; (2) ustalenie 2 i 3 w czterech/sześciu harnessach, bez zmiany asercji; (3) powtórzyć i zalogować w logi-r4/ pomiary, na które opiera się K1 (ui2b, ui2d, ui2e-cycles, cycles, hud-empire na 07d2fbd72); (4) Evaluator r4 i Final Control r4 z tym samym ID. Po poprawkach i zielonych bramkach wracamy do K2 (wpięcie w CI tylko dla harnessów zielonych na przypiętym pinie).
DEPLOY/PUSH: NIE WYKONANO

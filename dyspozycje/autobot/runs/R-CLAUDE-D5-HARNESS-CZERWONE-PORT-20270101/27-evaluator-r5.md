STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).

ZMIANY/COMMIT: ocena commita 1c0d9fd3f3a3d2752492b298c0a1f11c3bb2ae86 (claude-wip/d5-hcz, brak zmian w kodzie przez Evaluatora, brak commita).
- Zakres diffu rundy 5 (8176a59605..1c0d9fd3f3): tylko src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs (+12/-1) oraz raporty 22/24/26 i logi-r7. Mieści się w allowliście (src-tauri/frontend-v2/tools/**, tools/**, .github/**, katalog runu). Brak zmian w src/**, Rust, gra/, .github/**, tools/i18n-web-divergence.json.
- Zakres diffu całego tematu (2eb058a2..1c0d9fd3f3): 91 plików, wszystkie w allowliście (dom-harness/*.mjs, k4-dom-expand.test.mjs, logi, raporty).
- Naprawa defektu ui2b zweryfikowana w kodzie: run-repin-ui2b.mjs:145-147 to teraz `//` (dawne `/**` z commita 1601496184 zamknięte dopiero w nagłówku „Kod strony”). Kontrola liczby scen: run-repin-ui2b.mjs:511-519 (EXPECTED_SCENES merge 24, split 14, picker 22, siege 132) — liczby zgodne z definicjami scen (picker 3×7+1=22; siege 22×3×2=132).

TESTY (wykonane przez Evaluatora we własnym worktree /tmp/claude-0/s/978716030049/scratchpad/eval-S-CZERWONE-PORT-20270101-r5, HEAD 1c0d9fd3f3; npm ci w src-tauri/frontend-v2; pin 07d2fbd72 odtworzony przez git archive do scratchpad/eval-r5-pin):
- git diff --check 2eb058a2..HEAD: czysto (rc 0).
- Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (z korzenia repo): new-code-en: 0 hit(s); 1 warning; allowed 2; exit 0. Ostrzeżenie dotyczy run-repin-ui2b.mjs:152 (token „Jednostk”), nie :151 jak w raporcie 26; marker i18n-allow jest w tej samej linii, a ostrzeżenie mimo to zostaje (patrz finding 6).
- `node --test tools/*.test.mjs` (src-tauri/frontend-v2): tests 238, pass 233, fail 0, skipped 5, EXIT 0 — zgodnie z logi-r7/node-test-tools-r5.txt.
- Kontrola negatywna (reprodukcja defektu): kopia run-repin-ui2b.mjs z `/**` w linii 145 (usunięta po teście) → `harness error: scene kind "picker" has 0 scenes, expected 22 (SCENES.length=38)`, EXIT 2. Zgodnie z raportem 26.
- Pełny ui2b na HEAD, pin 07d2fbd72, 3 min 45 s wall, user 17 s: scen=192×2, kroków=1356, PIX_różnych=8, asercji_pokrycia=55/55, różnic=1014, webVectorsSha256=08b83e89d50cefeb5d70217d612082a5ac8f5a3ee2eef85121b3bf8cd4070006 — identyczne z logi-r7 (oba przebiegi).
- Ponowny pomiar level1a (pin 07d2fbd72): diffs=153, approved=297, jsdomErrors=0 — zgodne z logi-r4.
- Ponowny pomiar ui2d (pin 07d2fbd72): przypadków=797, różnic=357, webVectorsSha256=9e9d8b3c…ade3ae — zgodne z logi-r6 i r3.
- NIE przemierzono w tej rundzie: level2, c4, cycles, hud-empire, ui2e-cycles (ostatnie dane: logi-r4 i logi-r6; ui2e-cycles wymaga ok. 300 s). Wartości z logów przyjęte, nie własny pomiar.
- Web — weryfikacja odwołań (git show 07d2fbd72): gra/src/ui/unitReplacePicker.ts:22-23 (moneyCost = PEŁNY koszt), :158 (tekst „Koszt = pełna rekrutacja”), :181-183 (affordable z moneyCost); gra/src/main.ts:7913-7918 (replaceUnitMoneyCost), :8018 (moneyCost: unit.money); gra/data/units.json:8 „Pieniądz (koszt)”: 5 dla Wojownika. Werdykt P5 = PORT jest poparty kodem webu; patrz finding 4 co do wielkości.

BLOKADY:
- Nie wykonano cargo (brak zmian w Rust), brak CARGO_TARGET_DIR do usunięcia.
- Werdykt FAIL dotyczy kompletności klasyfikacji K1 i opisu, nie kodu naprawy (K2/K3 spełnione).
- Pozostałe ustalenia K1 (H, I, J, L, M, PIX) operator oznaczył jawnie jako nieustalone — to dopuszczalne wg dispatchu.

RUNDY: 5/10 (ocena rundy 5). Ostatni werdykt: FC r4 — FAIL. Decyzja wymagana: brak.

FINDINGS (do naprawy w rundzie 6; plik:linia; oczekiwana poprawka):
1. K1 ui2e-cycles bez werdyktu: 26-operator-r5.md (sekcja K1) podaje tylko „zgodne z r3” dla 1412 różnic na 07d2fbd72. Brak rozbicia na przyczyny i brak werdyktu PORT/HARNESS/odstępstwo. Pominięto porównanie pinów, które jest najbardziej informatywne: logi-r3/ui2e-cycles-86d510c.out = różnic 78 (9335 przyp.) vs logi-r3/ui2e-cycles-07d2fbd72.out = 1412 (9335 przyp.). Skok 78→1412 wymaga klasyfikacji (port vs harness vs pin). Poprawka: dodać w 26/27 wiersze K1 dla ui2e-cycles na obu pinach z rozbiciem przyczyn, dowodem plik:linia po obu stronach i werdyktem albo jawnym „PRZYCZYNA NIEUSTALONA”.
2. K1 ui2d: 357 różnic rozbite w finding 4 raportu 26 (grupy 327 = hex 120, unit 10, css 1, bm 15, building 160, improvement 20, improvementCopy 1; pageerror 28; PIX 2), ale dla grup 327 nie podano werdyktu ani mapowania na klasy A-E z 24-obrona-r4.md. Poprawka: przypisać każdą grupę do klasy (lub oznaczyć jako nieustaloną) i dodać wpis do tabeli K1.
3. Pomiar na „obecnym pinie” nieopisany dla 5 harnessów: dispatch wymaga stanu na obecnym pinie i na 07d2fbd72. Raport 26 podaje obecny pin tylko dla ui2b (86d510c66). Dla level1a, level2, c4, cycles, hud-empire brak liczb na obecnym pinie w K1, mimo że logi-r3 mają przebiegi na pinie edb8fb56 (level1a 210 vs 153; cycles 2731; hud-empire 842; level2 i c4 logi bez podsumowania liczbowego w ostatniej linii). Poprawka: wskazać, który pin jest „obecny” (edb8fb56 czy 86d510c66), dopisać liczby z logów obu pinów do tabeli K1 i zaznaczyć, które wartości są z pomiaru Evaluatora (level1a, ui2d, ui2b), a które z logów.
4. Opis fixture P5 w raporcie jest błędny i werdykt zależy od stałej fixture: run-repin-ui2b.mjs:230 stosuje `moneyCost: o.surcharge + sc.stara` tylko po stronie WEB; port dostaje surcharge (`affordable: sc.skarb >= o.surcharge`). Raport 26 (sekcja „Fixture harnessu … modeluje wejście portu”) jest nieprawdziwy w tym zdaniu i wskazuje zakres :222-229, podczas gdy transformacja jest w :230, a komentarz w :222-229. Komentarz w :224 mówi „ASSUMPTION NOT CONFIRMED ON WEB 07d2fbd72”, a raport nazywa P5 werdyktem PORT. Liczba 172 różnic picker zależy od STARA_KOSZT=5 (units.json:8) i nie jest tylko luką portu. Poprawka: poprawić zdanie w 26 (fixture działa po stronie web, port dostaje surcharge), poprawić odwołania do linii, w raporcie napisać, że kierunek werdyktu PORT wynika z kodu webu (gra/src/ui/unitReplacePicker.ts:22-23,:181-183; gra/src/main.ts:8018), a wielkość różnic jest zależna od fixture; usunąć „NOT CONFIRMED” z komentarza albo potwierdzić założenie.
5. Niezgłoszona zmiana harnessu między r3 a r5: ui2b na 07d2fbd72 w logi-r3 = 1006 różnic, webVectorsSha256=d6577fbf…; w logi-r5/r7 = 1014, webVectorsSha256=08b83e89…. Ten sam pin, inny hash strony web, czyli zmieniła się konfiguracja fixture/harnessu. Raport 26 nie wspomina o tym, a twierdzi „zgodne z r3” dla ui2d i ui2e-cycles (to akurat prawdziwe). Poprawka: dopisać w 26 notę, że ui2b r3 nie jest porównywalne z r5 (powód: transformacja moneyCost i zmiana komentarzy), i podać przyczynę różnicy 1006→1014.
6. Ostrzeżenie bramki języka: run-repin-ui2b.mjs:152 (`Jednostk`, linia z markerem `// i18n-allow:`) nadal generuje ostrzeżenie; raport 26 podaje :151 i twierdzi „oznaczony i18n-allow”. Bramka nie blokuje (0 hit), więc to nit. Poprawka: poprawić numer linii w raporcie; sprawdzić, czy marker musi być w linii z kluczem (`u.Jednostka`) zamiast w linii komentarza, albo zaakceptować ostrzeżenie i opisać to w raporcie.
7. Nit (kod): komentarze w run-repin-ui2b.mjs:145-147 i :511 opisują historię rundy („Round 5 fix”, „negative control”). Komentarz ma opisywać zachowanie harnessu, nie rundę. Poprawka: usunąć odwołania do rundy z kodu, zostawić opis kontroli liczby scen.

NASTĘPNY KROK: Operator runda 6 (ten sam TEMAT) — uzupełnić K1 wg findings 1-5 (ui2e-cycles na obu pinach, ui2d grupy → klasy, wskazać obecny pin i liczby dla pięciu harnessów, poprawić opis fixture P5 i notę o r3), następnie Evaluator r6 i Final Control. Nie zmieniać kodu poza nitem 7 i nitem 6, jeśli dotyczy.

DEPLOY/PUSH: NIE WYKONANO

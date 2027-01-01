STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz, gałąź claude-wip/d5-hcz. Commity obrony: d3f97cf6bc (poprawki kodu i testów, patrz niżej). Ten raport jest w osobnym commicie po nim (SHA w StructuredOutput).
  Allowlista (src-tauri/frontend-v2/tools/dom-harness/**, katalog runu): k4-dom-expand.mjs, k4-dom-expand.test.mjs, run-level1a.mjs, run-c4.mjs, run-level2.mjs, run-cycles.mjs, run-hud-empire.mjs, run-repin-ui2e-cycles.mjs, 12-obrona-r1.md. Poza allowlistą nic nie zmieniono (src/**, gra/, .github/, WERSJE, parity-v2 nietknięte). Plik 11-evaluator-r1.md pozostaje nieśledzony i nie wchodzi do commita.

=== ODPOWIEDZI NA ZARZUTY EVALUATORA ===

1. PRZYJMUJĘ — predykat wyeksportowany, używany we wszystkich sześciu harnessach, testowany.
   - src-tauri/frontend-v2/tools/dom-harness/k4-dom-expand.mjs:46: `export const isApprovedText = (pin, v2) => pin !== v2 && pin === k4DomText(v2);`
   - Sześć call-site'ów zamiast kopii warunku (`grep -n "isApprovedText(a, b)" run-*.mjs`): run-level1a.mjs:159, run-c4.mjs:203, run-level2.mjs:200, run-cycles.mjs:224, run-hud-empire.mjs:255, run-repin-ui2e-cycles.mjs:233. W żadnym harnessie nie zostało `k4DomText(b)` (sprawdzone testem strażnika).
   - k4-dom-expand.test.mjs: testy kontrolne wołają eksportowany `isApprovedText` (zatwierdzona para → true; para z dodatkową różnicą w ciągu → false; zmiana liczby → false; identyczne teksty → false). Dodatkowo sześć testów strażnika: każdy harness musi zawierać dokładnie jedno `if (isApprovedText(a, b)) {` i nie może zawierać `a === k4DomText(b)`. Zmiana linii warunku w harnessie powoduje czerwony node --test.
   - Wynik: `node --test tools/dom-harness/*.test.mjs` → pass 119, fail 0 (poprzednio 112; +4 testy predykatu, +6 strażników, −3 stare testy kopii).

2. PRZYJMUJĘ — przyczyna zapisana w raporcie jako H5 z liczbami; zastosowanie ekspansji liczebnika NIE wykonano w tej rundzie.
   - Fakt: wpis tools/i18n-web-divergence.json:1543-1554 (key hex-liczba, kind plural, value `{ $count } { $countNum -> [one] heks [few] heksy [many] heksów *[other] heksa }`, webValue `{ $count } hex`). Filtr w k4-dom-expand.mjs:20 (`e.kind !== 'plural'`) wyklucza go z k4DomText, a harnessy nie wołają pluralPortExpander (jedynie run-repin-ui2c.mjs:766-769 to robi).
   - Werdykt: zatwierdzone odstępstwo (PORT-owa odmiana pl), po stronie harnessu brak mechanizmu → HARNESS (luka w harnessie, nie błąd portu). Właściciel: D6 (słownik pl).
   - Dowód dla level1a: w logu pin-run (hcz-l1a-edb.log, linie 76–77, wiersz „Rzym <x>” / „Ostia”): pin „3 hex”, „2 hex” vs port „3 heksy”, „2 heksy”; rekord RÓŻNICA culture#1 (empireOverlayHud.ts).
   - Liczby (sonda tymczasowa na worktree, przywrócona bajtowo; warunek: pin zawiera słowo „hex” i port zawiera „heks”; liczone na rekordach z różnicą):
     | harness (pin edb8fb56) | rekordy z przyczyną H5 |
     | level1a | 1 (culture#1, empireOverlayHud.ts) — policzone dokładnie |
     | c4 | 0 |
     | level2 | ≥5 (budowa(podstawowy):klik#3, budowa(pula-40):klik#15, budowa(miasto-override):klik#20, budowa(miasto-bez-override):klik#7, budowa(załóż-miasto):klik#4 — z listy unikalnych consoleErrors; pełnej liczby nie zliczono) |
     | cycles | ≥5 (ta sama metoda, lista consoleErrors) |
     | hud-empire | ≥5 (ta sama metoda) |
     | repin-ui2b, ui2d, ui2e-cycles | nie mierzono (patrz pkt 5) |
   - Zastosowanie ekspansji w harnessach (jak run-repin-ui2c.mjs:769) zmieniłoby liczby różnic i wymaga osobnej rundy; zapisane jako NASTĘPNY KROK.

3. PRZYJMUJĘ — numer linii i etykieta poprawione; wariant „Handel” NIE jest udowodniony, więc P3 przepisano.
   - buildingAdapter.ts:139 to mapper wierszy top3: `return { label: text(o.tytul), value: text(o.tekst) };` (src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:139). Wiązanie etykiety pieniądza to buildingAdapter.ts:146: `{ key: 'pieniadz', get label() { return tx('bar-pieniadz'); } }`.
   - locales/pl/ui-cards2.ftl:6: `bar-pieniadz = Pieniądz` (nie „Handel”).
   - „Handel” nie pochodzi z buildingAdapter.ts: w src/ui/entityCards/ słowo „Handel” występuje tylko w improvementAdapter.ts:115 (`tx('iar-handel')`) i wonderAdapter.ts:47 (`tx('war-handel')`).
   - Log level2 tej rundy nie zawiera ani „Handel”, ani „Podatek” (grep po hcz-out-run-level2.log: 0 trafień), więc obserwacja „Handel” z poprzedniej rundy nie jest w niej potwierdzona.
   - Pin: gra/src/ui/entityCards/buildingAdapter.ts:179 (git show 07d2fbd72): `{ key: 'pieniadz', label: 'Podatek' },` (komentarz 176–178: R-WEB-CARDS-RESOURCE-PURPOSE-Q1).
   - Przepisana P3: pin 07d2fbd72 „Podatek” (buildingAdapter.ts:179) vs port „Pieniądz” (buildingAdapter.ts:146 → ui-cards2.ftl:6). Różnica etykiety, nie „Handel”. Wpływ w level2 (budowa(podstawowy) klik#1/3/5/9) do potwierdzenia w następnej rundzie z wyciągiem logu. Właściciel: D3 (etykieta), D6 (słownik).

4. PRZYJMUJĘ — sekcja TESTY uzupełniona o komendy i wyniki (K3 zamiast nieistniejącej sekcji bramki języka).
   - `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (z korzenia worktree), po commicie d3f97cf6bc: `new-code-en: 0 hit(s); 0 warning(s); 89 in-scope added line(s) in 9 file(s) checked; own commits 4`, exit 0.
   - `node --test tools/dom-harness/*.test.mjs` (w src-tauri/frontend-v2): pass 119, fail 0.
   - `node tools/check-dom-harness-ci.mjs` (w src-tauri/frontend-v2): „ok; harness files reached from CI: 67; run-*.mjs outside CI with an entry: 17”, exit 0.
   - `git diff --check`: czysto.
   - Bramka języka znalazła 1 trafienie w pierwszej wersji tej poprawki (nowa linia logu level1a z „modułów”, „różnic”); naprawiono przez komunikat po angielsku (patrz pkt 6), commit zamendowany, gate ponownie 0.

5. PRZYJMUJĘ — powody „n/d” na pinie edb8fb56 podane; odczyt wymaga innego odniesienia, nie jest to błąd uruchomienia.
   - run-repin-ui2b.mjs:564 — źródło odniesienia: `web origin/main 86d510c66 (Chromium 141, git archive gra/src gra/data)`. Harness jest przypięty do weba 86d510c, nie do 07d2fbd72/edb8fb56 → „n/d” na edb8 (nie mierzono).
   - run-repin-ui2d.mjs:5 i :340, :710 — porty repinowane do `origin/main` 86d510c66 („NIE kopie bajtowe”), `contentHash: 'harness-main-86d510c66'`. → „n/d” na edb8.
   - run-repin-ui2e-cycles.mjs:5, :9 i :20 — „odniesienie = web --web-dir (nie pin edb8fb56)”, `git archive 86d510c66 gra/src gra/data`. → „n/d” na edb8.
   - Na 07d2fbd72 ui2d i ui2e-cycles zgłaszały BŁĄD BUILD (exit 2) przed poprawką; po poprawce (H1) liczby: ui2d 357, ui2e-cycles 1412. Na 86d510c: ui2d 326, ui2e-cycles 78 (z tabeli poprzedniej rundy, nie powtarzano).
   - ui2b: n/d na edb8 z powodu j.w.; na 07d2 1071, na 86d5 703 (bez zmiany). Przyczyny tych liczb: U5/U6/U7 (nieustalone, jawnie oznaczone).

6. PRZYJMUJĘ (opcjonalne, zrobione) — nagłówek logu level1a nie drukuje już „pin=edb8fb56”.
   - run-level1a.mjs, linia 821 po zmianie: `console.log(\`dom-harness-level1a: pin-dir=${PIN_DIR} modules=${rows.length} cases=${totalCases} diffs=${totalDiffs} jsdomErrors=${jsdomErrors.length}\`)`.
   - Dowód: `node tools/dom-harness/run-level1a.mjs --pin-dir .../scratchpad/pin-edb8fb56` → `dom-harness-level1a: pin-dir=/tmp/claude-0/s/978716030049/scratchpad/pin-edb8fb56 modules=17 cases=3618 diffs=210 jsdomErrors=0`. Liczba 210 zgodna z poprzednią rundą.
   - Zmiana języka komunikatu (PL→EN) wymagana przez bramkę języka. mutate-level1a.mjs parsuje tylko prefiks `dom-harness-level1a:`, więc nie jest zmieniany.
   - Pozostałe harnessy (c4, level2, cycles, hud-empire, newgame, cityux) nadal drukują „pin=edb8fb56” na sztywno. To ten sam defekt H3, nie naprawiany poza level1a (poza zakresem zarzutu).

=== WYNIKI (K1–K3) ===
K1 (stan na pinach): tabela z poprzedniej rundy pozostaje aktualna, z poprawkami H1/H2 (bez zmian w tej rundzie poza H5 opisanym w pkt 2). Nowe: przyczyna H5 (plural) z liczbami proxy. Nieustalone: U1–U8 (jawnie oznaczone, jak w raporcie r1).
K2: poprawki wyłącznie w harnessie (k4-dom-expand.mjs, testy, run-*.mjs, zmiana komunikatu). Asercje nie osłabione, src/** i gra/ nietknięte. Żaden harness nie jest zielony na przypiętym pinie → nic nie wpięto w .github/ (zgodnie z poprzednią decyzją).
K3: node --test 119/119, check-dom-harness-ci ok, git diff --check czysto, bramka języka 0 trafień.

=== BLOKADY / WERDYKTY PRZYCZYN ===
HARNESS (naprawione wcześniej): H1 (build.mjs, brak katalogu glob), H2 (zatwierdzone odstępstwa tekstu w 6 harnessach DOM, k4DomText).
HARNESS (nowe w tej rundzie): H5 — zatwierdzona odmiana liczebnika (hex-liczba, kind plural) nie jest stosowana w harnessach DOM. Nie naprawiona; liczby proxy w pkt 2. Właściciel: D6.
HARNESS (znany, poza zakresem): H3 — „pin=edb8fb56” na sztywno w pozostałych harnessach (naprawiony tylko level1a). H4 — pin 86d510c jest starszy niż port („Spichlerz II” vs „Spichlerz Królewski”, empireDetailTypes.ts:36, hud.ts:1098 na 07d2fbd72).
PORT (luki do spisania z właścicielem, D3/D6): P1 ukryte karty budynków (registry.ts:30–57 pin vs port registry.ts:34), P2 sekcja „Top 5 korzyści” kart odkryć (renderer.ts:1096–1101, technologyAdapter.ts:33,67), P3 (przepisana, patrz pkt 3: pin „Podatek” buildingAdapter.ts:179 vs port „Pieniądz” buildingAdapter.ts:146 → ui-cards2.ftl:6), P4 (level2 budowa(podstawowy) klik#7 „44 P” vs „22 P” — przyczyna nieustalona).
NIEUSTALONE (jawnie oznaczone): U1 (level1a 153 na 07d2, w tym CSS/układ), U2 (level2 682), U3 (cycles 1408/623), U4 (hud-empire 825/649), U5 (ui2b 1071/703), U6 (ui2d 357/326), U7 (ui2e-cycles 1412/78; diplomacyAudience 186 na 07d2 — zmiana webu między 86d5 a 07d2, nieprzeanalizowana), U8 (c4 edb8: 22, nie zbadane).
DECISION_REQUIRED: brak. Żaden zarzut nie wymaga decyzji właściciela; H5 i P1–P4 to luki do zgłoszenia, nie pytania o intencję.

RUNDY: 1/10 (obrona r1; bez eskalacji)
NASTĘPNY KROK: (1) Operator r2: zastosować ekspansję liczebnika w harnessach DOM (H5, wzór run-repin-ui2c.mjs:766-769) i policzyć różnice dokładnie per harness. (2) D3/D6: zgłosić P1–P3 (P3 z poprawioną etykietą) oraz H5 do właściciela słownika. (3) Klasyfikacja U1–U8, zwłaszcza level2 budowa klik#7 (P4) i cycles hexContextTooltip. (4) Decyzja o pinie harnessów ui2b/ui2d/ui2e-cycles (86d510c jest nieaktualny wobec portu, poz. 224 zakłada 07d2fbd72). (5) Dopiero po zerowych różnicach na przypiętym pinie wpinać w CI (K2).
DEPLOY/PUSH: NIE WYKONANO

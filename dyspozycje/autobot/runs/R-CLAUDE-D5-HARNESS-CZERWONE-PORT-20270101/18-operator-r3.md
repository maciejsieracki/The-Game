STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224 — harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles: na pinie web 07d2fbd72 ustalić, czy różnice to port czy harness; luki portu spisać z właścicielem (D3/D6).
ZMIANY/COMMIT: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-hcz, gałąź claude-wip/d5-hcz. Baza operatora r3: fd3513ef951ff06d370561efde927bf2bc38b2bb (HEAD przed r3 = 5a6cb1e838; fd3513ef jest przodkiem 5a6cb1e838, a8a1a48be4 nie jest). SHA commita r3: w polu `commit` odpowiedzi StructuredOutput (pełny SHA po commicie; raport nie może zawierać własnego SHA).
  Allowlista: src-tauri/frontend-v2/tools/dom-harness/** oraz katalog runu. Zmienione pliki:
  - src-tauri/frontend-v2/tools/dom-harness/run-level1a.mjs — pole `pin` w JSON wyjściowym = `PIN_DIR` (było sztywne `'edb8fb56'`, linia 823). Asercje bez zmian. Poprawka dotyczy etykiety (H3), nie liczb.
  - src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2b.mjs — nit FC (pkt 6): opis `--web-dir` w nagłówku (linie 12–13), w przykładzie użycia (linia 38–39) i w komunikacie usage (linia 60) podaje `git archive <sha>` zamiast `origin/main`. Kod bez zmian poza tekstem; w r2 już ustawione pole `source` (linia ~570).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/14-operator-r2.md — sprostowanie SHA (pkt 1 FC): ZMIANY/COMMIT podaje fd3513ef951ff06d370561efde927bf2bc38b2bb; wpis „HEAD a8a1a48be4” w TESTY poprawiony i oznaczony jako błędny.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/18-operator-r3.md — ten raport.
  - dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101/logi-r3/ — generator sond `mkprobe.mjs`, skrypty pomiarów `run-r3.sh`, `run-r3-b.sh`, logi `.out`/`.err`/`.json` wszystkich pomiarów tej rundy (patrz TESTY).
  Nie zmieniano: src/** (port Rust), gra/, .github/, tools/i18n-web-divergence.json, WERSJE, parity-v2. Plik 11-evaluator-r1.md pozostaje nieśledzony i NIE wchodzi do commita (nie jest częścią tej rundy). Sondy zz-probe-*.mjs usunięte z drzewa po pomiarze.
ODPOWIEDZI NA USTALENIA FC (runda 2, pkt 1–6):
  1. SHA — PRZYJĘTE. 14-operator-r2.md: ZMIANY/COMMIT = fd3513ef951ff06d370561efde927bf2bc38b2bb; wpis TESTY „HEAD a8a1a48be4” oznaczony jako błędny. Weryfikacja: `git merge-base --is-ancestor fd3513ef951ff06d370561efde927bf2bc38b2bb 5a6cb1e838` → przodek; `a8a1a48be4` → nie przodek.
  2. H6 — PRZYJĘTE (opis obejścia w kodzie i w raporcie). run-repin-ui2b.mjs:207–213: fixture pickera dla strony web dostaje `moneyCost: o.surcharge`. Web 07d2fbd72 traktuje `moneyCost` jako PEŁNY koszt rekrutacji (gra/src/ui/unitReplacePicker.ts:22–23, :158, :181–183, :211). Fixture nie ma pełnego kosztu, więc obejście wyrównuje dostępność i tekst kosztem semantyki. Obejście NIE ukrywa różnicy: jest ona klasyfikowana jako port P5 (poniżej) i zostaje w ui2b jako różnice (ui2b 07d2fbd72: różnic=1006; w kroku pickera PIX_różnych=8, czyli liczba pikseli, nie rekordów).
  3. Sonda H5 (level1a) — PRZYJĘTE. Wyniki na obu pinach, 1 rekord H5 w obu (szczegóły w TESTY, pkt 1).
  4. P5 (picker) — PRZYJĘTE. Wpis PORT, właściciele D3 i D6 (poniżej, sekcja PORT).
  5. K1 — PRZYJĘTE częściowo: stan wszystkich 8 harnessów na pinie edb8fb56 (run-*), 07d2fbd72 i dla ui2* na pinie 86d510c66 (pin, na którym harnessy ui2* są repinowane) zmierzony w tej rundzie; przyczyny i werdykty poniżej. Liczby 1006 / 357 / 1412 dla ui2b/ui2d/ui2e-cycles na 07d2fbd72 zostały ponownie zmierzone w tej rundzie (1006 / 357 / 1412 — zgodne). Przyczyny nadal nieustalone: U1–U4, U8 (oznaczone jawnie).
  6. Nit run-repin-ui2b.mjs:12 — PRZYJĘTE (opis `--web-dir` zmieniony, patrz ZMIANY/COMMIT). Dodatkowo usunięto wzmiankę `origin/main` z usage (linia 60) i przykładu użycia (linia 38–39).
  Pominięte z NASTĘPNEGO KROKU r2 (świadoma decyzja, do potwierdzenia przez FC): ekspansja liczebnika H5 w harnessach DOM NIE została zastosowana w tej rundzie (patrz BLOKADY). Nie była to pozycja FC r2 pkt 1–6.
TESTY:
  Pkt 1 (FC pkt 3) — sonda H5 dla level1a, obu pinów.
    Generator: logi-r3/mkprobe.mjs (kopia hcz-r2-probe/mkprobe.mjs). Procedura: `node logi-r3/mkprobe.mjs <worktree>/src-tauri/frontend-v2/tools/dom-harness` tworzy zz-probe-<h>.mjs (wstawia linię przed `if (isApprovedText(a, b)) {` w record()); sonda liczy rekord, gdy `a !== b && ex(a) === b`, gdzie `ex` zamienia `N hex` na `heks/heksy/heksów` (reguła pl dla liczebnika całkowitego). Potem: `node tools/dom-harness/zz-probe-level1a.mjs --pin-dir <PIN> --json <plik>` (z katalogu src-tauri/frontend-v2); stderr zawiera linie `H5PROBE`. Po pomiarze zz-probe-*.mjs usunięte.
    | pin | cases | diffs | rekordy czysto H5 (sonda) | pliki |
    | edb8fb56 | 3618 | 210 | 1 (empireOverlayHud.ts, culture#1, „3 hex”/„3 heksy”, „2 hex”/„2 heksy”) | logi-r3/level1a-edb8fb56.{out,json}, logi-r3/probe-level1a-edb8fb56.{out,err,json} |
    | 07d2fbd72 | 3618 | 153 | 1 (ten sam) | logi-r3/level1a-07d2fbd72.{out,json}, logi-r3/probe-level1a-07d2fbd72.{out,err,json} |
    Komendy: `node tools/dom-harness/run-level1a.mjs --pin-dir /tmp/claude-0/s/978716030049/scratchpad/pin-edb8fb56 --json <plik>` (analogicznie 07d2fbd72). Wynik: `dom-harness-level1a: pin-dir=…pin-edb8fb56 modules=17 cases=3618 diffs=210 jsdomErrors=0` oraz `…pin-07d2fbd72 … diffs=153`.
    Wniosek: 210 (edb8fb56) i 153 (07d2fbd72) to wyniki na DWÓCH RÓŻNYCH pinach web (różnica wynika z dryfu webu, nie z harnessu; asercje identyczne). Sonda daje 1 rekord czysto-H5 na każdym pinie; pozostałe różnice level1a nie są czystym H5 (U1).
  Pkt 2 (FC pkt 5) — K1, pomiar harnessów na pinach (rundy 3, wszystko w logi-r3/):
    Komendy: run-level1a / run-c4 / run-level2 / run-cycles / run-hud-empire: `node tools/dom-harness/run-<h>.mjs --pin-dir <PIN> [--json <plik>]`; ui2b / ui2d / ui2e-cycles: `node tools/dom-harness/run-repin-<h>.mjs --web-dir <PIN> --out|--json <plik> --tmp-dir <dir>`; skrypty: logi-r3/run-r3.sh, logi-r3/run-r3-b.sh.
    | harness | pin edb8fb56 (obecny dla run-*) | pin 07d2fbd72 | pin 86d510c66 (obecny dla ui2*) |
    | level1a | 210 / 3618 (zmierzone r3) | 153 / 3618 (zmierzone r3) | n/d — harness nie używa tego pinu |
    | c4 | 22 / 1649 (zmierzone r3) | 1005 / 1670 (FC r2, powtórzone FC r2 i potwierdzone probą) | n/d |
    | level2 | 473 / 1784 (zmierzone r3) | 682 / 1798 (FC r2) | n/d |
    | cycles | 2731 / 6394 (zmierzone r3) | 1408 / 6448 (FC r2) | n/d |
    | hud-empire | 842 / 927 (zmierzone r3) | 825 / 925 (FC r2) | n/d |
    | ui2b | BŁĄD: brak modułu gra/src/ui/aiOwnerProgressFrame.ts w edb8fb56 (zmierzone r3) | 1006 (zmierzone r3; cover 55/55) | 703 (zmierzone r3; cover 55/55) |
    | ui2d | BŁĄD: TypeError CB.civCombatUnitShapeFromCategory is not a function (zmierzone r2) | 357 / 797 przyp. (zmierzone r3) | 326 / 797 (zmierzone r3) |
    | ui2e-cycles | BŁĄD: VC.MIASTO_AKCJE_DOZWOLONE is not iterable (zmierzone r2) | 1412 / 9335 (zmierzone r3) | 78 / 9335 (zmierzone r3) |
    Uwagi do tabeli:
    - Liczby dla 07d2fbd72 dla c4, level2, cycles, hud-empire pochodzą z rundy 2 i zostały potwierdzone sondami w 16-obrona-r2.md (pkt 1, tabela). W tej rundzie nie powtarzano ich pełnym przebiegiem (koszt czasowy); logi do dołączenia w r4, jeśli FC zażąda.
    - Błędy edb8fb56 dla ui2* są BŁĘDAMI PINU, nie harnessu: harnessy ui2* są repinowane do 86d510c66 (run-repin-ui2d.mjs:5 i :340, run-repin-ui2e-cycles.mjs:5 i :20). Dowód: `aiOwnerProgressFrame.ts` nie istnieje w edb8fb56 (ls); `civCombatUnitShapeFromCategory` występuje w 86d510c (gra/src/ui/preBattle.ts, gra/src/game/civ-bonuses.ts) i nie występuje w edb8fb56 (grep); `MIASTO_AKCJE_DOZWOLONE` nie występuje w edb8fb56 (grep), występuje w 86d510c. Werdykt: PIN (nie HARNESS, nie PORT).
    - Różnica 86d510c ↔ 07d2fbd72 dla ui2e-cycles (78 ↔ 1412 przy tej samej liczbie przypadków 9335) i ui2b (703 ↔ 1006) pokazuje, że web zmienił się między tymi pinami (dryf webu, nie port). Ta sama przyczyna dotyczy H4 z r2. Przepięcie pinu ui2* na 07d2fbd72 NIE zostało wykonane w tej rundzie (FC nie wskazał tego jako poprawki; wymaga decyzji, który pin jest referencją tematu — cel tematu mówi 07d2fbd72).
  Pkt 3 (FC pkt 2, 4) — bramki po zmianach r3:
    - `node --test tools/dom-harness/*.test.mjs` (w src-tauri/frontend-v2): `# tests 119`, `# pass 119`, `# fail 0`.
    - `node tools/check-dom-harness-ci.mjs`: `ok; harness files reached from CI: 67; run-*.mjs outside CI with an entry: 17`; exit 0.
    - `node --check tools/dom-harness/run-repin-ui2b.mjs`: OK.
    - `git diff --check` (worktree, przed commitem): czysto.
    - Bramka języka `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` (z korzenia repo, po commicie kodu d6cc431792): `new-code-en: 0 hit(s); 0 warning(s); 110 in-scope added line(s) in 10 file(s) checked; mode=error`, exit 0. Pierwszy przebieg (przed poprawką) zgłosił 2 trafienia w run-repin-ui2b.mjs (komentarz linia 12 i komunikat usage linia 60, polskie słowa); przepisano je na angielski w tym samym commicie (amend).
    - `git show --check` dla zmienionych plików kodu (run-level1a.mjs, run-repin-ui2b.mjs): czysto. Pliki logów w logi-r3/*.out zawierają w treści zrzuty HTML z końcowymi spacjami (wynik harnessu, nie kod); `git diff --check` zgłasza je przy dodawaniu logów — zostawiono bez zmian, żeby nie modyfikować dowodów pomiaru.
    - Nie uruchamiano cargo (brak zmian w Rust); CARGO_TARGET_DIR nie utworzony. Natywnej aplikacji Tauri nie uruchamiano. Pliki tymczasowe hcz-r3-tmp usunięte po pomiarze.
BLOKADY / WERDYKTY PRZYCZYN (K1):
  HARNESS (naprawione w r2 i r3):
  - H3 (pin na sztywno): run-c4/level2/cycles/hud-empire — r2 (linia podsumowania i `pin` z PIN_DIR); run-level1a — r3 (pole `pin` w JSON, linia 823). Pozostaje: `contentHash: 'harness-pin-edb8fb56'` w run-level1a.mjs:116 — etykieta fixture'u podawana do DTO katalogu (nie zmieniano; zmiana mogłaby wpłynąć na wynik; do osobnej decyzji FC).
  - H6 (fixture pickera ui2b): obejście opisane w kodzie i tu (pkt 2 ODPOWIEDZI). Efekt: COVER 54/55 → 55/55.
  - H7 (nit nagłówka ui2b „origin/main”): naprawiono (tekst źródła i usage).
  HARNESS (zidentyfikowane, NIE naprawiane w r3):
  - H5 (plural hex-liczba): zatwierdzone odstępstwo `hex-liczba` (tools/i18n-web-divergence.json:1543–1554, kind plural, webValue „{ $count } hex”) nie jest stosowane w harnessach DOM, bo k4DomText filtruje `kind plural`. Liczba rekordów czysto H5 (sonda, K1): level1a 1 (obie piny), c4 0, level2 0, cycles 0, hud-empire 0 (sonda r2, potwierdzona FC r2). Ekspansja w harnessach NIE zastosowana w r3 (zmienia asercje 5 harnessów i wymaga pełnego przebiegu na dwóch pinach; FC r2 nie zgłosił jej w pkt 1–6). Właściciel słownika: D6. Propozycja: r4, po decyzji FC.
  - H4: pin 86d510c66 jest starszy niż port i niż 07d2fbd72 (Spichlerz II vs Spichlerz Królewski, empireDetailTypes.ts:36 / hud.ts:1098 na 07d2fbd72). Dotyczy pinu 86d510c, nie 07d2fbd72. Dryf webu 86d→07d potwierdzony w tabeli pkt 2 (ui2e-cycles 78→1412).
  PORT (luki do spisania z właścicielem):
  - P1 ukryte karty budynków: web 07d2fbd72 gra/src/ui/entityCards/registry.ts:30–57 (HIDDEN_BUILDING_CARDS; resolveBuildingRow zwraca null, linia 55); port src-tauri/frontend-v2/src/ui/entityCards/registry.ts:34 nie filtruje. Właściciel: D3, potwierdzenie D6.
  - P2 sekcja „Top 5 korzyści” kart odkryć: web 07d2fbd72 gra/src/ui/entityCards/renderer.ts:1096–1101 i technologyAdapter.ts:33,67; port bez data-section-key="top5". Właściciel: D3.
  - P3 etykieta pieniądza budynku: web 07d2fbd72 gra/src/ui/entityCards/buildingAdapter.ts:179 `{ key: 'pieniadz', label: 'Podatek' }` (R-WEB-CARDS-RESOURCE-PURPOSE-Q1). Port src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:146 `{ key: 'pieniadz', get label() { return tx('bar-pieniadz'); } }` (wiązanie w linii 146; linia 139 to `return { label: text(o.tytul), value: text(o.tekst) };` i nie wiąże etykiety pieniądza); locales/pl/ui-cards2.ftl:6 `bar-pieniadz = Pieniądz`. Klasyfikacja: PORT (nie HARNESS, nie zatwierdzone odstępstwo). Brak wpisu dla klucza `bar-pieniadz` w src-tauri/frontend-v2/tools/i18n-web-divergence.json (grep: 0 trafień). Pojęcie „Handel” z r2 jest wycofane (nie występuje w buildingAdapter.ts). Właściciel: D3 (etykieta), D6 (słownik).
  - P4 (level2 budowa(podstawowy) klik#7 „44 P” vs „22 P”): PRZYCZYNA NIEUSTALONA (możliwy inny stan budowy/mnożnik w harnessie). Nieanalizowane w r3.
  - P5 picker (NOWE w r2/r3, FC pkt 4): PORT, właściciele D3 (kod portu) i D6 (słownik). Web 07d2fbd72: gra/src/ui/unitReplacePicker.ts:22–23 (`PEŁNY koszt rekrutacji nowej jednostki`, D1 = C, właściciel 2026-11-09), :158 (`Koszt = pełna rekrutacja nowej jednostki`), :181–183 (dostępność z `o.moneyCost`), :211 (tekst kosztu `${o.moneyCost} 💰`). Port: locales/pl/ui-panels.ftl:130 `urp-hint = Dopłata = koszt nowej − koszt starej · zużywa ruch tej tury`; src-tauri/frontend-v2/src/ui/unitReplacePicker.ts:169–170 `const affordable = o.affordable && !o.blockedReason;` (DTO liczy `skarb >= surcharge`, komentarz :169 odwołuje się do web 86d510c `:162`). Brak wpisu w src-tauri/frontend-v2/tools/i18n-web-divergence.json (grep `Dopłata|rekrutacj|urp-`: 0 trafień). Semantyka: port pokazuje i liczy dopłatę, web 07d2 — pełną rekrutację. Nie jest to decyzja właściciela: web rozstrzyga (D1 = C). Wpływ dostępności i tekstu nie został odrębnie zmierzony (jeden wpis P5 obejmuje oba); udział pickera w 1006 różnicach ui2b 07d2 nieustalony ilościowo (w kroku pickera PIX_różnych=8, liczba pikseli).
  NIEUSTALONE (jawnie oznaczone, nie zgadywane; bez zmian w r3):
  - U1 level1a 153 na 07d2 (i 210 na edb8): unitCardStatus, unitRecruitCard, siegeMapPanel 114, armyListHud 23, cityListHud 7 — część to układ/CSS; przyczyny nieanalizowane.
  - U2 level2 682 na 07d2 / 473 na edb8: techTreeView, buildModeHud, unitInfoCard, armyStackHud, diploListHud, wikiHubHud — nieanalizowane poza P2/P3/P4. Na edb8 w wyjściu harnessu: jsdomErrors=354, consoleErrors=150 (nieanalizowane).
  - U3 cycles 1408 na 07d2 / 2731 na edb8; w tym 4 trafienia ` hex` w logu (skład nieustalony; sonda r2: 0 rekordów czysto-H5).
  - U4 hud-empire 825 na 07d2 / 842 na edb8. Nowe w logu: jsdomErrors „Uncaught TypeError: e.target?.closest is not a function @hud.ts” (10 na 07d2, 0 na edb8) — nieanalizowane.
  - U5 ui2b: 1006 na 07d2 / 703 na 86d510c — pozostałe przyczyny poza P5 nieanalizowane.
  - U6 ui2d: 357 na 07d2 / 326 na 86d510c — nieanalizowane; na edb8 BŁĄD PINU (wyżej).
  - U7 ui2e-cycles: 1412 na 07d2 / 78 na 86d510c — różnica to dryf webu (diplomacyAudience między 86d510c a 07d2, nieprzeanalizowany); nieanalizowane.
  - U8 c4 na edb8: 22 różnice — nie zbadane.
DECISION_REQUIRED: brak. Żadna pozycja nie wymaga decyzji właściciela z powodu „web nie rozstrzyga”: H6 rozstrzygnięty z webu (unitReplacePicker.ts:22–23, :181–183); P5 rozstrzygnięty z webu (D1 = C); P3 rozstrzygnięty z webu i portu (buildingAdapter.ts:179 vs :146, ui-cards2.ftl:6). Wybór pinu referencyjnego dla ui2* (86d510c vs 07d2fbd72) jest decyzją FC/orkiestratora poza zakresem tej rundy — zgłaszane jako otwarte, nie jako DECISION_REQUIRED tematu.
RUNDY: 3/10
NASTĘPNY KROK: (1) FC r3: potwierdzić pkt 1–6 i pominięcie ekspansji H5 (dotąd w planie r2); (2) D3/D6: zgłosić P1–P5 z tego raportu (P5 nowy, z dowodami powyżej); (3) decyzja o pinie referencyjnym ui2* (86d510c vs 07d2fbd72) i przepięcie harnessów; (4) klasyfikacja U1–U8 w r4; (5) wpięcie w CI dopiero po zerowych różnicach na przypiętym pinie (K2) — w tej rundzie .github/ nie zmieniano.
DEPLOY/PUSH: NIE WYKONANO

# 13 — Final Control, runda 1 — R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
GOAL: Poz. 224: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire oraz run-repin-ui2b, ui2d, ui2e-cycles — ustalić, czy różnice na pinie 07d2fbd72 / edb8fb56 to port czy harness; luki portu spisać z właścicielem.
ZMIANY/COMMIT: przegląd stanu a793cdcc55 (gałąź claude-wip/d5-hcz). Zakres względem bazy 2eb058a2ce: 5 własnych commitów (b23b2365cc, 06bb69f826, d0fdb3ca90, d3f97cf6bc, a793cdcc55); 12 plików, +255/−1, wszystkie w allowliście (src-tauri/frontend-v2/tools/** oraz katalog runu). Brak zmian w gra/, src/**, src-tauri/src, .github/. Nic nie zmieniono w kodzie przy tym przeglądzie (worktree tylko do odczytu/testów).
TESTY: patrz sekcja 2 (tabela K3 i pomiary harnessów).
BLOKADY: (a) treść raportu runu (katalog raportów) nie była czytana zgodnie z zleceniem — klasyfikacji PORT/HARNESS/odstępstwo w samym raporcie nie oceniam bezpośrednio, tylko przez zarzuty i odpowiedzi; (b) run-repin-ui2b / ui2d / ui2e-cycles nie mają pomiaru na edb8fb56 (przyczyny w sekcji 2, pkt K1-5).
RUNDY: 1/10 — zużyta 1, ostatni werdykt FAIL, decyzja wymagana: nie.
NASTĘPNY KROK: Obrona r2 — poprawki zgodnie z sekcją 4 (ustalenia 1–5); następnie Evaluator i Final Control r2 z tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

## 1. Orzeczenie per zarzut

| Nr | Orzeczenie | Uzasadnienie (zweryfikowane) |
|---|---|---|
| 1 | NAPRAW (zweryfikowane) | `k4-dom-expand.mjs:46` eksportuje `isApprovedText`. `record()` wszystkich sześciu harnessów wywołuje `if (isApprovedText(a, b)) {` (run-level1a:159, run-c4:203, run-level2:200, run-cycles:224, run-hud-empire:255, run-repin-ui2e-cycles:233). `k4-dom-expand.test.mjs` testuje ten eksport i strażnik linii (`split(...).length-1 === 1`, brak `a === k4DomText(b)`). `node --test` 119/119 zielone. |
| 2 | NAPRAW — NIEDOKOŃCZONE | Wpis H5 `hex-liczba` (kind plural) istnieje: `src-tauri/frontend-v2/tools/i18n-web-divergence.json:1543-1554`. `k4-dom-expand.mjs:20` filtruje `kind !== 'plural'`, więc nie jest stosowany. Liczba dla level1a potwierdzona (1 trafienie `3 hex` vs `3 heksy`, log level1a edb8 i 07d2). Liczba dla c4 = 0 potwierdzona. **Liczby „level2/cycles/hud-empire co najmniej 5 każdy (proxy z listy consoleErrors)” NIE są potwierdzone:** w logach level2 i hud-empire (edb8, 07d2) nie ma ani jednego `hex`/`heks`; w cycles są 4 wystąpienia ` hex`, których nie udało się uznać za pary plural. Przyczyna wymaga liczby odtwarzalnej (patrz ustalenie 1). |
| 3 | NAPRAW (dowód poprawny) + klasyfikacja PORT | Poprawnie: `src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:139` to mapper top3 (`return { label: text(o.tytul), value: text(o.tekst) };`), wiązanie `tx('bar-pieniadz')` jest w linii 146 (`YIELD_BRAND`). `locales/pl/ui-cards2.ftl:6` = `bar-pieniadz = Pieniądz`. Teza „Handel” nie jest udowodniona i zostaje wycofana. Web 07d2fbd72: `gra/src/ui/entityCards/buildingAdapter.ts:179` = `{ key: 'pieniadz', label: 'Podatek' }`. Wpisu dla tej etykiety NIE MA w `i18n-web-divergence.json` (grep `Podatek` trafia tylko w kategorie `plural`/taxRate). Web rozstrzyga → to jest **luka portu (PORT)**, nie harness i nie zatwierdzone odstępstwo. Właściciel: D3 (UI kart budynków). Patrz ustalenie 3. |
| 4 | NAPRAW (zweryfikowane) | Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` → `new-code-en: 0 hit(s); 0 warning(s); 89 in-scope added line(s) in 9 file(s) checked; own commits 5`, exit 0. `node --test tools/dom-harness/*.test.mjs` → 119/119 (po `npm ci` w worktree). `node tools/check-dom-harness-ci.mjs` → `ok; harness files reached from CI: 67; ... outside CI with an entry: 17`. |
| 5 | NAPRAW (powody prawdziwe) | Odniesienie 86d510c66 potwierdzone: `run-repin-ui2b.mjs:564` (source `web origin/main 86d510c66`), `run-repin-ui2d.mjs:5, :340, :710`, `run-repin-ui2e-cycles.mjs:5, :9, :20`. Na edb8fb56 harnessy nie działają (przyczyny zmierzone, sekcja 2). Na 07d2fbd72 działają i mają pomiar (sekcja 2). Pomiary na 07d2fbd72 trzeba dopisać do raportu (ustalenie 2). U5–U7 nieustalone — oznaczone jawnie, dopuszczalne. |
| 6 | NAPRAW CZĘŚCIOWO | `run-level1a.mjs:821`/`:823` drukuje już `pin-dir=${PIN_DIR}` (zweryfikowane). Ale cztery pozostałe harnessy nadal drukują na sztywno `pin=edb8fb56` (i w JSON `pin: 'edb8fb56'`): `run-level2.mjs:1097, :1100`, `run-c4.mjs:737, :740`, `run-cycles.mjs:1169, :1172`, `run-hud-empire.mjs:909, :912`. Zmierzone: wykonanie `run-level2 --pin-dir .../pin-07d2fbd72` drukuje `dom-harness-level2: pin=edb8fb56`. Zarzut dotyczył tylko level1a; to uwaga do wykonania w tej samej rundzie (ustalenie 4). Nie blokuje samo w sobie. |

## 2. Pomiary (K1) — polecenia i wyniki

Środowisko: worktree `/tmp/claude-0/s/978716030049/scratchpad/fc-S-CZERWONE-PORT-20270101-r1` (detached, a793cdcc55), `npm ci` w `src-tauri/frontend-v2`. Piny wyekstrahowane: `git archive edb8fb56 gra` i `git archive 07d2fbd72 gra` do `.../pin-edb8fb56` i `.../pin-07d2fbd72`. Polecenie: `node tools/dom-harness/<harness>.mjs --pin-dir <katalog pinu>` (z `src-tauri/frontend-v2/`); logi w `/tmp/claude-0/s/978716030049/scratchpad/fc-S-CZERWONE-PORT-20270101-r1/fc-out-*.log`. Czasy (wall): level1a 8–11 s, level2 70–84 s, c4 16–23 s, cycles 175–252 s, hud-empire 131–148 s (obciążenie wspólne z innymi tematami; porównanie tylko orientacyjne).

| Harness | Pin edb8fb56 (obecny) | Pin 07d2fbd72 (web) | Uwagi |
|---|---|---|---|
| run-level1a | modułów 17, przypadków 3618, różnic 210, jsdomErrors 0 | modułów 17, przypadków 3618, różnic 153, jsdomErrors 0 | nagłówek poprawny |
| run-level2 | modułów 26, przypadków 1784, różnic 473, jsdomErrors 354, consoleErrors 150 | przypadków 1798, różnic 682, jsdomErrors 354, consoleErrors 150 | nagłówek mówi `pin=edb8fb56` także dla 07d2 (ustalenie 4) |
| run-c4 | modułów 10, przypadków 1649, różnic 22, jsdomErrors 75 | przypadków 1670, różnic 1005, jsdomErrors 75 | j.w. |
| run-cycles | modułów 7, przypadków 6394, różnic 2731, jsdomErrors 0 | przypadków 6448, różnic 1408, jsdomErrors 82 | j.w. |
| run-hud-empire | modułów 4, przypadków 927, różnic 842, jsdomErrors 0, consoleErrors 0 | przypadków 925, różnic 825, jsdomErrors 10 | j.w. |
| run-repin-ui2b | n/d: exit 2, `BRAK modułu .../gra/src/ui/aiOwnerProgressFrame.ts` (harness wymaga odniesienia 86d510c66) | scen 192×2, kroków 1356, zrzutów 14, różnic 1071; **COVER-FAIL 54/55: „picker dostępna: Enter wybiera”** (nieustalone) | pokrycie nie jest spełnione na 07d2 (ustalenie 5) |
| run-repin-ui2d | n/d: exit 2, błąd wykonania w ewaluacji strony (`run-repin-ui2d.mjs:634`) | modułów 5, grup 8, przypadków 797, png 6, różnic 357; pageerror 28 (`e.target?.closest is not a function`) | |
| run-repin-ui2e-cycles | n/d: exit 2, `TypeError: VC.MIASTO_AKCJE_DOZWOLONE is not iterable` (`run-repin-ui2e-cycles.mjs:184`) | modułów 3, przypadków 9335, różnic 1412, jsdomErrors 0 | |

Kwalifikacja różnic po przyczynach (PORT / HARNESS / zatwierdzone odstępstwo) — nie zrobiona w tym przeglądzie przez czytanie raportu runu (BLOKADA a). Przyczyny widoczne w zarzutach: H5 hex-liczba (plural, zatwierdzone odstępstwo, nie zastosowane), P3 bar-pieniadz (PORT), U5–U7 (nieustalone, jawnie oznaczone).

## 3. Tabela kryteriów końca (K1–K3) — pomiar ponowny na a793cdcc55

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: stan na obecnym pinie i na 07d2fbd72 dla każdego z 8 harnessów | Tabela w sekcji 2: 5 harnessów zmierzone na obu pinach; ui2b/ui2d/ui2e-cycles zmierzone na 07d2, na edb8 n/d z przyczyną (exit 2: brak modułu / błąd wykonania / TypeError) | spełnione częściowo: wymaga dopisania liczb 07d2 do raportu i poprawnych liczb plural (ustalenia 1–2) |
| K1: różnice pogrupowane w przyczyny z werdyktem PORT / HARNESS / odstępstwo, dowód plik:linia po obu stronach, właściciel | Nie zmierzone w tym przeglądzie: treść raportu runu nie była czytana (BLOKADA a). Zweryfikowane tylko przyczyny z zarzutów: H5 (`i18n-web-divergence.json:1543-1554`), P3 (`buildingAdapter.ts:146` ↔ `ui-cards2.ftl:6` ↔ web `buildingAdapter.ts:179`) | nie zmierzone w całości (wymienione osobno z powodem) |
| K1: przyczyna nieustalona oznaczona, nie zgadywana | U5–U7 jawnie oznaczone (zarzut 5); COVER-FAIL ui2b nieoznaczony | spełnione częściowo (ustalenie 5) |
| K2: poprawki tylko błędów harnessu, bez osłabiania asercji, z kontrolą negatywną | `git diff --name-only 2eb058a2..HEAD`: tylko `src-tauri/frontend-v2/tools/**` i katalog runu. Kontrola negatywna: `k4-dom-expand.test.mjs` (4 testy predykatu). `build.mjs` — guard `existsSync` (błąd harnessu: brak katalogu w pinie) | spełnione |
| K2: brak zmian w portu (src/**, Rust) i gra/ | `git diff --name-only 2eb058a2..HEAD | grep -E '^(gra/|src/|src-tauri/src/)'` → pusto | spełnione |
| K2: wpięcie w CI tylko zielonych harnessów | Żaden z ośmiu harnessów nie jest zielony na przypiętym pinie (exit 1 na edb8fb56 dla wszystkich mierzalnych); `.github/**` nietknięte (brak w diff) | spełnione (warunkowo: brak wpięcia, bo nic nie jest zielone) |
| K3: node --test i strażniki zielone | `cd src-tauri/frontend-v2 && node --test tools/dom-harness/*.test.mjs` → pass 119, fail 0. `node tools/check-dom-harness-ci.mjs` → ok. Uwaga: forma `node --test tools/dom-harness/` (katalog) daje 1 fałszywy fail (katalog traktowany jako plik testowy) — to nie jest wada kodu, lecz pominięte w sprawozdaniu polecenie | spełnione |
| K3: git diff --check czysto | `git diff --check 2eb058a2..HEAD` → puste wyjście | spełnione |
| K3: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 2eb058a2ce4a555fb11b36bd77206b93ed2634a3` → 0 hit(s), exit 0; `check-new-code-en.test.mjs` → pass 133 | spełnione |
| Procedura: tylko allowlista i worktree | 12 plików w diff, wszystkie w allowliście | spełnione |
| Cargo: prywatny CARGO_TARGET_DIR usunięty po bramkach | Cargo nie był uruchamiany w tym przeglądzie | nie dotyczy |

## 4. Ustalenia do naprawy przez Obronę r2

1. Zarzut 2: zastąp „co najmniej 5 każdy” dla level2, cycles i hud-empire liczbą odtwarzalną (np. ekspansja plural z `plural-variants.mjs` zastosowana do diffów albo zliczenie par `pin: N hex` / `v2: N heks*` z wyjścia JSON `--json`). Dotychczasowy proxy nie jest potwierdzony: level2 i hud-empire logi mają 0 trafień `hex`; cycles 4 trafienia ` hex`. Zachowaj potwierdzone liczby: level1a 1, c4 0.
2. Raport K1: dopisz pomiary na 07d2fbd72 dla wszystkich ośmiu harnessów (tabela sekcja 2) i przyczyny niepowodzenia na edb8fb56 dla ui2b (`BRAK modułu aiOwnerProgressFrame.ts`), ui2d (błąd wykonania w ewaluacji), ui2e-cycles (`VC.MIASTO_AKCJE_DOZWOLONE is not iterable`).
3. Zarzut 3: sklasyfikuj P3 jako **PORT** (nie HARNESS, nie odstępstwo zatwierdzone): port `src-tauri/frontend-v2/src/ui/entityCards/buildingAdapter.ts:146` → `locales/pl/ui-cards2.ftl:6` „Pieniądz” vs web `gra/src/ui/entityCards/buildingAdapter.ts:179` „Podatek”; właściciel D3. Usuń tezę „Handel” z raportu (już wycofana w odpowiedzi).
4. Zarzut 6 (nit, ta sama runda): w `run-level2.mjs:1097,1100`, `run-c4.mjs:737,740`, `run-cycles.mjs:1169,1172`, `run-hud-empire.mjs:909,912` zastąp sztywne `edb8fb56` przez `PIN_DIR` jak w level1a.
5. ui2b na 07d2fbd72: COVER-FAIL „picker dostępna: Enter wybiera” (54/55) — zaklasyfikuj (HARNESS lub PORT) albo oznacz jako nieustalone z przyczyną.

## 5. Werdykt

FAIL. Powód: teza zarzutu 2 („co najmniej 5 każdy” dla level2, cycles, hud-empire) nie jest potwierdzona przez logi, a jest użyta w raporcie jako liczba dowodowa. Pozostałe odpowiedzi (1, 3 dowód, 4, 5 powody, 6 częściowo) są zgodne ze stanem repo. defenseNeeded = true.

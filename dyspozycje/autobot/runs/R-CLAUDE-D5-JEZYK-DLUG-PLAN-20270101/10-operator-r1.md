STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101
GOAL: Poz. 243: plan spłaty długu językowego D5. Na podstawie trybu raportowego strażnika języka podzielić trafienia należące do D5 na katalogi i partie do tłumaczenia, z priorytetem. Tylko raport, bez zmian w kodzie.
ZMIANY/COMMIT: allowlista = katalog runu `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/`. Nowe pliki: `10-operator-r1.md` (ten raport) i `d5-partie.sh` (skrypt odtwarzający liczby z sekcji 2). Zmian poza katalogiem runu: brak. Gałąź `claude-wip/d5-jdlp`, baza dispatchu `ac5363bd7b`, commit dispatchu `e0e207eeca`. SHA commita tego etapu: w polu `commit` wyniku. `gra/` nietknięte. `git add` konkretnych plików, bez `git add -A`.
TESTY: patrz sekcja 6 (pomiar PRZED i PO, sumy, odtwarzalność).
BLOKADY: brak blokad technicznych. Uwagi nieblokujące: sekcja 7.
RUNDY: 1/10
NASTĘPNY KROK: orkiestrator: zatwierdzić regułę priorytetów (sekcja 4) i wskazać partie P1 do pierwszej rundy wykonawczej. Partie P3 oraz partie z udziałem literałów, kodu lub nazw testów (sekcja 5) wymagają osobnej decyzji co do tłumaczenia i przeglądu per plik.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Polecenie i przypisanie do D5

Polecenie raportu (z katalogu worktree, na `e0e207eeca`):

    node tools/i18n/check-new-code-en.mjs --report

Wynik: kod 0, nic nie blokuje. Sekcja `== D5 CI-NARZEDZIA-I18N` liczy trafienia (`trafienie`) i ostrzeżenia (`ostrzezenie`). Trafienia są liczone do planu, ostrzeżenia nie (nie blokują, sekcja 7).

Przypisanie trafienia do działu (`DEPARTMENT_RULES`, pierwsza pasująca reguła wygrywa, w `tools/i18n/check-new-code-en.mjs`):
- D1: `rust-port/renderer/**`, `tools/web_compare/**`;
- D2: `src-tauri/src/gpu3d/**`;
- D4: `rust-port/engine/src/mapgen/**` i testy z „mapgen” w nazwie;
- D3: heurystyka po nazwie (`dto`, `render`, `bridge` w `rust-port/engine/src`, plik `src-tauri/src/render_payload.rs`);
- D5: `rust-port/engine/tests/**` (reguła jawna), a poza tym reguła domyślna: wszystko, czego nie złapała reguła wyższa, w tym `src-tauri/frontend-v2/**`, `tools/**`, `.github/**`, `rust-port/view-model/**`, `rust-port/client/**`;
- D6: `rust-port/engine/src/**` poza D3 i D4.

Sumy raportu (trafienia; dopuszczone linie nie wchodzą do liczb):

| Dział | Trafienia | Ostrzeżenia |
|---|---:|---:|
| D1 RENDERER | 142 | 511 |
| D2 OKNO | 8 | 91 |
| D3 SILNIK-DTO | 93 | 112 |
| D4 MAPGEN | 11 | 3 |
| D5 CI-NARZEDZIA-I18N | 21897 | 6996 |
| D6 ROZGRYWKA | 7431 | 2779 |
| Razem | 29582 | 10492 |

Suma trafień D5 = 21897. Jest ona równa sumie partii w sekcji 4 (sprawdzone skryptem, sekcja 6).

## 2. Pomiar PRZED

- Polecenie: `node tools/i18n/check-new-code-en.mjs --report` na `e0e207eeca`.
- Czas: real 16,4 s, user 7,2 s, sys 9,7 s (obciążenie wspólnego dysku i czterech rdzeni przez inne tematy).
- Razem: 2509 plików, 974 781 linii w zakresie; trafienia 29582, ostrzeżenia 10492, dopuszczone 200 (lista 7, inline 193), cytowane 110, web 16.

## 3. Jak liczone są partie

Liczba = trafienia D5 z raportu (`trafienie`), pogrupowane po pliku. Przypisanie pliku do partii: funkcja `batch_of` w `d5-partie.sh`, reguły `case` w kolejności (pierwsze dopasowanie wygrywa, ogony katalogów są na końcu każdej grupy). Partie są rozłączne: 1227 plików, każdy w dokładnie jednej partii. Trafień z ostrzeżeń i z linii dopuszczonych nie liczono.

Zasada wielkości (poprawka po zarzucie 1): partia to jeden katalog albo jedna rodzina nazw plików (np. `p6_siege_tactics_*`, `run-repin-ui2[a-c]*`, `cityPanel/k05*`) i ma około 400 trafień lub mniej. Wyjątek: `U09` (`frontend-v2/src/ui/empireDetailPanel.ts`, 851 trafień w jednym pliku) nie da się rozdzielić po plikach; podział po zakresach linii wymaga osobnego przebiegu i nie jest wykonany w tym etapie. Pozostałe 90 partii ma od 15 do 392 trafień (największa poza U09: `H10`, 392).

Skrypt `d5-partie.sh` (w katalogu runu) uruchamia raport jeszcze raz i wypisuje sumy per partia, liczbę plików, główne rodzaje i tabelę rodzaj × partia.

## 4. Partie do tłumaczenia (priorytet)

Reguła priorytetów (liczona z raportu przez skrypt, kolumna „Główne rodzaje” podaje trafienia per rodzaj):
- **P1**: co najmniej 85% trafień to komentarze, partia ma 400 trafień lub mniej. Tłumaczenie bez zmiany zachowania (komentarze); robić najpierw.
- **P2**: pozostałe partie (400 trafień lub mniej) poniżej progu 50% literałów, kodu i nazw testów; komentarze 50–85% albo mieszanka z komunikatami. Robić po P1, z przeglądem komunikatów i kodu.
- **P3**: co najmniej 50% trafień to literały, kod lub nazwy testów (tekst zależny od zachowania, sekcja 5), albo partia ponad 400 trafień (`U09`). Robić na końcu, per plik.

Podsumowanie: P1 — 36 partii, 8662 trafień; P2 — 47 partii, 11282 trafień; P3 — 8 partii, 1953 trafień (w tym `U09`, 851). Razem 91 partii, 21897 trafień, 1227 plików.

Kolejność wykonania: P1 w kolejności ID, potem P2, na końcu P3.

Tabela (wszystkie 91 partii; „Pliki” = liczba plików z trafieniami w partii):

| Partia | Katalog / rodzina plików | Pliki | Trafienia | Główne rodzaje (trafienia) | Priorytet |
|---|---|---:|---:|---|---|
| E01 | rust-port/engine/tests: p6_k5loop_wiring_a_pin*.rs | 1 | 336 | komentarz 247, literał w kodzie 74 | P2 |
| E02 | rust-port/engine/tests: p6_k5loop_wiring_a_gen*.mjs (generator) | 1 | 195 | komentarz 98, literał w kodzie 82 | P2 |
| E03 | rust-port/engine/tests: p6_k5loop_wiring_a.rs, p6_k5loop_wiring_b* | 4 | 145 | komentarz 132, literał w kodzie 13 | P1 |
| E04 | rust-port/engine/tests: p6_k5loop_siege* | 6 | 251 | komentarz 233, literał w kodzie 16 | P1 |
| E05 | rust-port/engine/tests: p6_k5loop_close*, p6_k5loop_outcome_pin* | 9 | 281 | komentarz 266, literał w kodzie 11 | P1 |
| E06 | rust-port/engine/tests: reszta p6_k5loop_* (adapter, auto, tags_rest) | 9 | 159 | komentarz 140, literał w kodzie 19 | P1 |
| E07 | rust-port/engine/tests: p4_417a* | 2 | 149 | komentarz 117, literał w kodzie 26 | P2 |
| E08 | rust-port/engine/tests: p4_1i* (1i1, 1i1b, 1i2, 1i3, 1i5a/b, 1i6) | 10 | 341 | komentarz 265, literał w kodzie 73 | P2 |
| E09 | rust-port/engine/tests: p4_364, 371, 404, 407, 415, 416* | 11 | 299 | komentarz 237, literał w kodzie 48 | P2 |
| E10 | rust-port/engine/tests: reszta p4_* (1h, 1j, 1b, 1c, 1q6, save, fq) | 16 | 159 | komentarz 157, literał w kodzie 2 | P1 |
| E11 | rust-port/engine/tests: p6_siege_tactics_* | 49 | 360 | komentarz 325, literał w kodzie 27 | P1 |
| E12 | rust-port/engine/tests: p6_siege_* bez tactics (capture, capital, fortification, surrender, transfer, wonder, wylom) | 21 | 127 | komentarz 107, literał w kodzie 13 | P2 |
| E13 | rust-port/engine/tests: p6_repin* | 65 | 288 | komentarz 242, literał w kodzie 46 | P2 |
| E14 | rust-port/engine/tests: p6_k5doc*, p6_k5_* | 28 | 214 | komentarz 210, literał w kodzie 4 | P1 |
| E15 | rust-port/engine/tests: p6_wire*, p6_w6s* | 32 | 252 | komentarz 206, literał w kodzie 43 | P2 |
| E16 | rust-port/engine/tests: p6_battle*, p6_combat*, p6_tura* | 25 | 278 | komentarz 157, literał w kodzie 121 | P2 |
| E17 | rust-port/engine/tests: p6_zdobycie, wieze, tower, oblezenie, szturm, kapitulacja* | 20 | 385 | komentarz 304, literał w kodzie 79 | P2 |
| E18 | rust-port/engine/tests: p6_zapis, stan, sesja, zloze(a), ulepszenia, produkcja, m01, m12* | 37 | 252 | komentarz 239, literał w kodzie 12 | P1 |
| E19 | rust-port/engine/tests: p6_victory, player, city, unit, adv, cred, dyplo*, tickdiplo* | 47 | 314 | komentarz 243, literał w kodzie 68 | P2 |
| E20 | rust-port/engine/tests: p6_[1-8]* (numerowane serie 1–8) | 76 | 340 | komentarz 272, literał w kodzie 67 | P2 |
| E21 | rust-port/engine/tests: p6_m0-9*, r7k7*, power*, ai*, econ*, empirefood*, eliminacja*, wojna*, ustaw*, aipeace* | 103 | 370 | komentarz 344, literał w kodzie 22 | P1 |
| E22 | rust-port/engine/tests: r3d_* | 5 | 104 | komentarz 92, literał w kodzie 11 | P1 |
| E23 | rust-port/engine/tests: data_*, assets_manifest*, derived_values*, suite_guard*, parity_suite* | 12 | 199 | literał w kodzie 114, komentarz 78 | P3 |
| E24 | rust-port/engine/tests: view_*, diplo_list* | 9 | 113 | komentarz 100, literał w kodzie 13 | P1 |
| E25 | rust-port/engine/tests: reszta (playable, combat, unit, economy, city, gen, ...) | 28 | 125 | komentarz 82, literał w kodzie 43 | P2 |
| E26 | rust-port/engine/tests: reszta p6_* (brake, js, counter, cases, trade, heal, ...) | 34 | 136 | komentarz 114, literał w kodzie 22 | P2 |
| G01 | .github/ (workflow) | 13 | 69 | komentarz 66, kod 2 | P1 |
| H01 | dom-harness: run-repin-ui2[a-c]* | 3 | 186 | komentarz 110, literał w kodzie 46 | P2 |
| H02 | dom-harness: mutate-repin-ui2* | 7 | 272 | literał w kodzie 127, komentarz 86 | P2 |
| H03 | dom-harness: run-k0[1-4]* | 12 | 328 | komentarz 166, literał w kodzie 143 | P2 |
| H04 | dom-harness: run-k0[5-6]* | 6 | 208 | komentarz 173, literał w kodzie 26 | P2 |
| H05 | dom-harness: mutate-k0[1-4]* | 11 | 94 | literał w kodzie 42, komentarz 34 | P2 |
| H06 | dom-harness: mutate-k0[5-7]* | 10 | 190 | komentarz 88, literał w kodzie 72 | P2 |
| H07 | dom-harness: verify-* | 14 | 344 | komentarz 254, literał w kodzie 49 | P2 |
| H08 | dom-harness: i18n-*, mutate-i18n-* | 7 | 275 | komentarz 151, literał w kodzie 67 | P2 |
| H09 | dom-harness: gen-*, build-*, png-*, capture-*, chromium*, esbuild* | 15 | 200 | komentarz 158, komunikat dla ludzi 23 | P2 |
| H10 | dom-harness: run/mutate cycles*, level* | 6 | 392 | literał w kodzie 183, komentarz 139 | P2 |
| H11 | dom-harness: run/mutate c4*, cityux*, hud-empire* | 6 | 265 | komentarz 116, literał w kodzie 104 | P2 |
| H12 | dom-harness: plural*, measure*, select* | 12 | 218 | komentarz 164, literał w kodzie 22 | P2 |
| H13 | dom-harness: run-repin-ui2[d-g]*, run-repin-ui2e* | 5 | 323 | komentarz 182, literał w kodzie 84 | P2 |
| H14 | dom-harness: run-repin-ui3* | 5 | 319 | komentarz 155, literał w kodzie 98 | P2 |
| H15 | dom-harness: mutate-repin-ui3* | 5 | 159 | literał w kodzie 83, komentarz 40 | P3 |
| H16 | dom-harness: run-k07*, run-k08[ab]* | 6 | 198 | komentarz 138, literał w kodzie 35 | P2 |
| H17 | dom-harness: run-k08[cd]* | 8 | 254 | komentarz 147, literał w kodzie 93 | P2 |
| H18 | dom-harness: run-k08e*, run-k09* | 6 | 206 | komentarz 135, literał w kodzie 64 | P2 |
| H19 | dom-harness: mutate-k0[89]* | 14 | 259 | komentarz 117, literał w kodzie 108 | P2 |
| H20 | dom-harness: reszta run-*/mutate-* (newgame, mapa, tile) | 6 | 178 | komentarz 91, literał w kodzie 56 | P2 |
| H21 | dom-harness: repin*, k-*, k.* (bez run/mutate) | 7 | 190 | komentarz 115, literał w kodzie 59 | P2 |
| H22 | dom-harness: reszta (k0*, unit*, city*, ...) | 16 | 276 | komentarz 230, literał w kodzie 41 | P2 |
| K01 | tools/ (skrypty CI, testy narzędzi) | 12 | 137 | komentarz 87, nazwa testu 23 | P2 |
| R01 | reszta: rust-port/client, i18n/tests, spike-gpu-embed, src-tauri/src/*, src-tauri/frontend/main.js | 10 | 113 | literał w kodzie 59, komentarz 32 | P3 |
| S01 | frontend-v2/src/controller: testy *.test.mjs, *.fixture.mjs | 16 | 212 | literał w kodzie 78, nazwa testu 68 | P3 |
| S02 | frontend-v2/src/controller: cityPanel*, cityIdAdapter, k0*Wiring | 12 | 228 | komentarz 208, komunikat dla ludzi 19 | P1 |
| S03 | frontend-v2/src/controller: reszta (bridgeTypes, commands, mock, catalogs, saveLoad, ...) | 15 | 321 | komentarz 303, komunikat dla ludzi 10 | P1 |
| S04 | frontend-v2/src/controller: turnEvents, diploList, diplomacyQueries, empireQueries, hex*, unitCard, ... | 11 | 187 | komentarz 150, komunikat dla ludzi 37 | P2 |
| S05 | frontend-v2/src/viewmodel, src/rendering | 7 | 256 | komentarz 250, nazwa testu 3 | P1 |
| S06 | frontend-v2/src: main*, viewRefresh*, newGameWizard* | 16 | 196 | komentarz 100, literał w kodzie 77 | P2 |
| S07 | frontend-v2/src: battlePanels, i18n (reszta poza ui/) | 2 | 15 | komunikat dla ludzi 6, literał w kodzie 5 | P3 |
| T01 | frontend-v2/tools: i18n-* (bez plural-odmiana.test.mjs), k-odstepstwa* | 13 | 217 | literał w kodzie 113, nazwa testu 41 | P3 |
| T02 | frontend-v2/tools: verify-repin-ui3* | 2 | 193 | komentarz 96, literał w kodzie 50 | P2 |
| T03 | frontend-v2/tools: verify-repin-* (reszta), repin-ui2-overlay, selftest-verify-repin*, verify-pin-copies* | 7 | 241 | komentarz 126, literał w kodzie 56 | P2 |
| T04 | frontend-v2/tools: reszta (check-no-logic, gpu3d-proba, run-*, verify-port-*, ...) | 12 | 189 | komentarz 121, literał w kodzie 39 | P2 |
| T05 | frontend-v2/tools: i18n-plural-odmiana.test.mjs | 1 | 187 | literał w kodzie 185, nazwa testu 2 | P3 |
| U01 | frontend-v2/src/ui/cityPanel: k01* | 6 | 190 | komentarz 168, literał w kodzie 14 | P1 |
| U02 | frontend-v2/src/ui/cityPanel: k02*, k03*, k04* | 20 | 185 | komentarz 173, kod 9 | P1 |
| U03 | frontend-v2/src/ui/cityPanel: k05* | 7 | 256 | komentarz 226, literał w kodzie 23 | P1 |
| U04 | frontend-v2/src/ui/cityPanel: k06*, k07* | 9 | 265 | komentarz 260, komunikat dla ludzi 5 | P1 |
| U05 | frontend-v2/src/ui/cityPanel: k08*, k09*, k-ui3e* | 26 | 324 | komentarz 319, literał w kodzie 2 | P1 |
| U06 | frontend-v2/src/ui/entityCards: renderer.ts | 1 | 289 | komentarz 236, kod 53 | P2 |
| U07 | frontend-v2/src/ui/entityCards: *Adapter.ts | 5 | 319 | komentarz 304, komunikat dla ludzi 10 | P1 |
| U08 | frontend-v2/src/ui/entityCards: types, civpedia, registry, slug | 4 | 184 | komentarz 181, kod 3 | P1 |
| U09 | frontend-v2/src/ui: empireDetailPanel.ts (jeden plik, wyjątek, sekcja 4) | 1 | 851 | komentarz 792, kod 56 | P3 |
| U10 | frontend-v2/src/ui: empireDetailTypes.ts | 1 | 247 | komentarz 247 | P1 |
| U11 | frontend-v2/src/ui: diplomacyTradeBasket.ts | 1 | 345 | komentarz 344, literał w kodzie 1 | P1 |
| U12 | frontend-v2/src/ui: diplomacyAudience.ts | 1 | 290 | komentarz 277, kod 12 | P1 |
| U13 | frontend-v2/src/ui: diplo*, diplomacy*, interHuman*, rivals* | 11 | 292 | komentarz 272, literał w kodzie 12 | P1 |
| U14 | frontend-v2/src/ui: hud*, hudChip* | 5 | 328 | komentarz 314, kod 14 | P1 |
| U15 | frontend-v2/src/ui: sidePanel*, sideListHud* | 5 | 303 | komentarz 245, kod 57 | P2 |
| U16 | frontend-v2/src/ui: hex*, hover*, contextPanel*, building*, cityUxFrame*, escape* | 10 | 163 | komentarz 129, literał w kodzie 12 | P2 |
| U17 | frontend-v2/src/ui: army*, cityListHud*, cityForeignPick*, cityAttackChoice*, cityUnitPick*, orderPanel* | 13 | 155 | komentarz 150, literał w kodzie 4 | P1 |
| U18 | frontend-v2/src/ui: unit*, mapUnit*, improvementBuildConfirm* | 14 | 258 | komentarz 244, kod 6 | P1 |
| U19 | frontend-v2/src/ui: minimap*, bottomBar*, mapToolbar*, powerOverlay*, empireOverlay*, leaderBanners*, mapLoading*, buildMode*, buildStamp* | 10 | 342 | komentarz 320, kod 21 | P1 |
| U20 | frontend-v2/src/ui: tech*, naukaLabel* | 5 | 313 | komentarz 231, kod 55 | P2 |
| U21 | frontend-v2/src/ui: science*, wikiHub* | 4 | 274 | komentarz 261, literał w kodzie 13 | P1 |
| U22 | frontend-v2/src/ui: newGame*, aiCivPicker*, hotSeat*, mainMenu*, portNewGame* | 6 | 263 | komentarz 241, literał w kodzie 12 | P1 |
| U23 | frontend-v2/src/ui: saveLoad*, gamePauseMenu*, end*, victory*, foundFirstCity* | 7 | 178 | komentarz 178 | P1 |
| U24 | frontend-v2/src/ui: preBattle*, postBattle*, battleHudTheme*, cityCapture*, civElim*, triumph*, wonderCompleted*, turnTransition*, siege* | 10 | 337 | komentarz 335, literał w kodzie 2 | P1 |
| U25 | frontend-v2/src/ui: format*, i18nValues*, treasury*, plural*, power-labels*, engineTextKeys*, markdown*, dataText*, resourceColors*, leaderPortraits*, kolorHex*, brand*, iconRegistry*, civBrandDisplay*, uiParams*, perfReport*, sceneTiming*, viewErrors*, cityPanelUxBridge*, port*, hexTile* | 28 | 307 | komentarz 257, literał w kodzie 45 | P2 |
| U26 | frontend-v2/src/ui: empire* (bez empireDetail/empireOverlay) | 4 | 95 | komentarz 95 | P1 |
| U27 | frontend-v2/src/ui: reszta (brandAssets, icons, ...) | 4 | 24 | komentarz 20, literał w kodzie 4 | P2 |
| V01 | rust-port/view-model (src, tests) | 13 | 253 | komentarz 245, literał w kodzie 4 | P1 |

Sprawdzenie sum: suma kolumny „Trafienia” = 21897 (= suma trafień D5); suma kolumny „Pliki” = 1227 (każdy plik w jednej partii).

## 5. Tekst zależny od zachowania (nie tłumaczyć mechanicznie)

Z rozkładu rodzajów (sekcja 6): komentarze i nazwy są tłumaczalne wprost. Poniższe wymagają osobnej decyzji dla każdego trafienia:

1. `literał w kodzie` (3557 trafień, w tym 1069 w `rust-port/engine/tests/**`): napisy w asercjach i w danych testów. Część to oczekiwane teksty gry lub UI (zgodne z webem), więc zmiana musi zachować wartość oczekiwaną. Przykłady: `src-tauri/frontend-v2/src/controller/cityPick.test.mjs:252` (regex `/Miasto\s*Rzym\s*Ludność 1$/` na tekście renderu), `src-tauri/frontend-v2/tools/dom-harness/png-diff-map.test.mjs:110` (regex na komunikat z kodu, `nieobsługiwany`). Już dopuszczone w `tools/i18n/kod-en-dopuszczenia.tsv` (22 linie): tłumaczyć nie trzeba.

2. `kod` (422 trafienia): identyfikatory, klasy CSS, regexy i znaki folding. Przykłady: `src-tauri/frontend-v2/src/ui/leaderPortraits.ts:81` (`.replace(/[Łł]/g, 'l')`, to jest normalizacja zachowania, nie tekst; nie tłumaczyć), `src-tauri/frontend-v2/src/ui/cityPanel/k08d-religia.ts:179` (`/szczęście/i` na etykiecie gry), `.github/workflows/actionlint.yml:1` (`name:`, może być nazwą wymaganego kontrolera, sprawdzić przed zmianą).

3. `komunikat dla ludzi` (1012 trafień), część to tokeny maszynowe: `ASERCJA_V2_NIESPEŁNIONA` występuje w wielu plikach (`src-tauri/frontend-v2/tools/dom-harness/run-cycles.mjs`, `run-cityux.mjs`, `run-newgame.mjs`, `run-level2.mjs`, `run-hud-empire.mjs`, `run-repin-ui2e-cycles.mjs`), a `BLOK-ZAKRES` jest w `verify-k07b-copies.mjs:46`. Zmiana tych tokenów wymaga zmiany wszystkich miejsc naraz. Prefiks `::error::` w `.github/workflows/actionlint.yml:60` jest składnią GitHub i musi zostać.

4. `nazwa testu` (238 trafień): nazwy testów mogą być filtrami (`cargo test <nazwa>::`, generator `tests/suites/generate.py`, `--test-name-pattern`). Przed przemianowaniem sprawdzić wywołania w `tools/`, `.github/` i `generate.py`. Przykłady: `src-tauri/frontend-v2/src/controller/saveLoad.test.mjs:91`, `tools/cargo-lock-wersje.test.mjs:116`.

5. Partie P3 (sekcja 4) oraz partie P2 z udziałem literałów, kodu lub nazw testów co najmniej 25% (kolumna „Główne rodzaje”) wymagają przeglądu per plik, nie tłumaczenia hurtowego.

Wniosek dla planu: w każdej partii najpierw wydzielić pozycje z pkt 1–4 (osobny podpunkt), resztę (komentarze) tłumaczyć mechanicznie z przeglądem.

## 6. Pomiar PO i odtwarzalność

- Etap nie zmienia kodu produktu. Zmienione pliki to wyłącznie katalog runu (`dyspozycje/`, poza zakresem bramki).
- Pomiar PO: `node tools/i18n/check-new-code-en.mjs --report` uruchomiony po zmianach tego etapu, przed commitem (zmienione pliki leżą w `dyspozycje/`, poza skanem, więc wynik jest ten sam po commicie). Wynik: trafienia D5 = 21897, ostrzeżenia D5 = 6996, jak PRZED w sekcji 2.
- Skrypt: `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-PLAN-20270101/d5-partie.sh` z korzenia worktree. Wynik: 91 partii; suma trafień = 21897 (zgodna z sekcją 1); suma plików = 1227. Tabela rodzaj × partia jest na wyjściu skryptu. Rodzaje w sumie: kod 422, komentarz 16668, komunikat dla ludzi 1012, literał w kodzie 3557, nazwa testu 238; suma 21897.
- Bramka języka na zakresie zmian: `node tools/i18n/check-new-code-en.mjs --base ac5363bd7b --head <SHA commita tego etapu>`. Wynik zmierzony przez ewaluatora na `85dea19c4c`: `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked`. Zakres bramki to `rust-port/`, `src-tauri/`, `tools/`, `.github/` z rozszerzeniami `.rs .ts .tsx .mjs .js .sh .yml`; `dyspozycje/` jest wyłączone (`outside-port-scope`), więc pliki raportu i skrypt nie dają trafień. Powtórzenie na SHA commita tego etapu: patrz raport obrony `12-obrona-r1.md`.
- Kod i komunikaty skryptu są po angielsku (wymóg dispatchu, pkt K2 i zarzut 3). Bramka nie skanuje `dyspozycje/`, więc samo wykonanie skryptu tego nie wymusza; zachowano zasadę dla całości.
- Cargo: nie uruchamiano (brak zmian w kodzie Rust), worktree target nie powstał, nic do usunięcia.
- Node: bez `npm ci`, skrypt nie wymaga node_modules frontendu.

## 7. Uwagi (nieblokujące)

1. Przypisanie domyślne: `rust-port/view-model/**` (253 trafienia) nie jest nazwane w `DZIALY.md`. Reguła raportu przypisuje je do D5 jako regułę domyślną. Orkiestrator powinien potwierdzić, czy to D5 (czy D3), zanim partia V01 trafi do planu. Do ustalenia, nie zmienia sumy 21897.
2. Ostrzeżenia D5 (6996) nie są w planie. Są to linie z wzorcami, które strażnik zgłasza bez blokady (`kod` 1849, `literał` 3367, `komentarz` 599, `komunikat` 848, `nazwa testu` 333). Plan dla nich: po wykonaniu partii trafień sprawdzić, czy ostrzeżenia znikają same; ich osobna lista nie była potrzebna do K1–K2.
3. Liczby dopuszczonych linii D5 nie są rozbite w raporcie (raport podaje 200 dla całości). Partie zawierają tylko linie niedopuszczone.
4. Dział D5 obejmuje tylko „reszta” z `DZIALY.md` (tools, .github, locales, i18n frontu, harnessy). Trafienia w `src-tauri/frontend-v2/src/ui/**` (wiele to kod widoku) są w D5 z reguły domyślnej, choć `DZIALY.md` mówi o D2 tylko dla wywołań 3D. Nie zmienia to sumy, ale przed tłumaczeniem partii U01–U27 orkiestrator może chcieć potwierdzić, że nie koliduje to z pracą D2 na tych samych plikach (ryzyko konfliktu scaleń).
5. Brak decyzji właściciela nie jest potrzebny do tego raportu. Pytania z sekcji 5 (czy tłumaczyć oczekiwane teksty testów) są pytaniem o zachowanie, a web daje odpowiedź dla tekstów gry (pin `07d2fbd72`); ta odpowiedź zostanie udzielona przy wykonaniu partii, nie tutaj.

## 8. Granice

- Nie zmieniano `gra/` ani żadnego pliku spoza katalogu runu.
- Brak push, merge, PR, deployu, rerunów CI.
- Worktree tematu nie usunięto.

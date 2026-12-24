# 16-obrona-r2 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, runda 2 (Obrona)

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: Gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd (wariant B, decyzja właściciela 2026-12-23).
ZMIANY/COMMIT: commit rundy 2 na gałęzi `claude-wip/d5-nazwy-z-kodu` w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-nazwy-z-kodu` (rodzic `16e13e6a9`; SHA w polu commit wyniku). Zmienione pliki (8): patrz sekcja „Wykaz zmian”. Bez zmian: `gra/`, Rust, workflow, `WERSJE.md`, parity-v2, deploy.
TESTY: patrz sekcja „Testy”. Wszystkie bramki lokalne zielone po poprawkach.
BLOKADY: decyzje właściciela (nie defekty kodu): Q1–Q6 w sekcji „Pytania do właściciela”. K6 pozostaje otwarte. K7 (CI po pushu) poza zakresem agentów, NIE WYKONANO.
RUNDY: 2/5
NASTĘPNY KROK: decyzje właściciela na Q1–Q6; po nich runda 3 (tylko punkty, które tego wymagają) albo Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (1–9)

1. PRZYJMUJĘ. Harness `run-newgame-rust-path.mjs` miał nieaktualne oczekiwania z tekstów rundy 1. Poprawiono asercje w linii 185 (`Wczytywanie danych gry…`), 232 (`/Start zablokowany|Utwórz grę/`), 234 (`Podgląd startu niedostępny w tej wersji gry.`). Harness wykazał jeszcze trzy wpisy z tekstów bazy (`ng-load-error` z „z Rust”, `ng-unsupported-note` z „Niedostępne przy Starcie Rust”); poprawiono linie 194, 208 i 223 do wartości z `locales/pl/*.ftl` HEAD. Dowód: `node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <pin edb8fb56>` → `exit=0 przypadków=23 niespełnionych=0` (przed poprawką: 3 niespełnione).

2. PRZYJMUJĘ. Tabela `10b-k1-tabela-przed-po-r1.md` zastąpiona wygenerowaną skryptem z locales (bez ręcznego przepisywania): 152 wiersze, każdy z PL przed/po i EN przed/po z plików `.ftl` (baza `e7d23dac`, HEAD `16e13e6a9`). Kolumny: plik:linia (PL i EN), miejsce wywołania w `src/` (plik:linia, liczba dodatkowych trafień), nakładka weba (znacznik `i18n-overlay` w pliku wywołującym: 105 tak / 47 nie), nieużywany w `src/` (0). Dowód: 9 kluczy z zarzutu obecnych w tabeli (po jednym wierszu każdy), `ng-create-session` = „Utwórz grę” (wiersz 36), `create-unconfirmed-text` (wiersz 23), `k04c-zamoznosc-cap-w-1-pula` (wiersz 77). Wyłączenia: 9 kluczy z listy 10b-k4 niezmienionych w HEAD (`spr-postep-prog-hint` i osiem fałszywych trafień skrótów `np.` / `e.g.`), każdy z powodem z wiersza 10b-k4 i tekstem HEAD. Wykaz odczytu (pełny odczyt skryptem vs fragmenty) jest w samej tabeli. Pusta komórka PRZED/PO: 0.

3. DO DECYZJI CZŁOWIEKA (Q1, Q2, Q3). Sprawdzono każde wywołanie `t()` z wymienionymi zmiennymi (skrypt odczytujący `src/` bez testów, 18 trafień; plus `LocalizedError` dla `err-*`). Wynik:
   - `err-found-city-*` i `err-load-*`: w `locales/pl/ui-errors.ftl:23–35` żaden klucz nie ma zmiennej (`{ $ }`), wywołania nie przekazują argumentów. Nic z kodu nie trafia do tekstu. OK.
   - `main.ts:240` (`error-missing-epochs`, `civId: missingEpochs.id`), `main.ts:242` (`error-missing-civ`, `civKey: input.civKey`), `main.ts:374` (`session-civ-id`, `value: state.params.civId`): wartości to identyfikatory danych silnika (w fixture'ach: `rome`, `gaul`). Są widoczne w tekście błędu kreatora (`ng-load-error`) i w panelu sesji. Dispatch wymaga zachowania zmiennych w tekstach błędów (`{ $message }` i inne zostają), więc nie usunięto wartości bez decyzji → Q1.
   - `main.ts:378` (`session-civ-name`, `state.params.civName`): źródła `civName` nie ustalono w tej rundzie → Q1.
   - `k04c-porzadek.ts:90` i `k08e-karty-b.ts:165` (`bandName` = `i.bandLabel` / `state.bandLabel ?? porBandLabel(band)`): etykiety, OK.
   - `k06b-kolejki.ts:459–460` (`eraName`): `EPOCH_NUMBER_TO_NAME` → `valueLabel` → `KEYS` (`Kamień`→`val-stone`, `Brąz`→`val-bronze`, `Żelazo`→`val-iron`); fallback „Epoka N”. OK.
   - `k07a-fundament.ts:639`, `k04d-kultura.ts:97`, `k08d-religia.ts:75` (`relName` = `empire.stateReligion ?? relSt.dominujaca ?? '—'`): nazwa czy identyfikator religii nie ustalono → Q3.
   - `hexTileYieldSection.ts:105, 144` (`resource` przez `named()`): `named()` zwraca surowy klucz, gdy brak `tile-resource-<key>` (`hexTileYieldSection.ts:37–41`). W PL jest dziewięć kluczy surowców; pokrycia dla pozostałych nie sprawdzono. Zachowanie sprzed serii → Q2a.
   - `newGameFlow.ts:2406` (`ng-sum-as-main`, `difficulty` przez `settingOptionText`): `dataText` zwraca surowy `p.difficulty`, gdy brak tłumaczenia. Brak `data-setting-difficulty-opt-*` w PL (także w bazie `e7d23dac`); EN ma tylko `latwy`/`normalny`/`trudny`. Zachowanie sprzed serii → Q2b.
   - `techDiscoveryNotice.ts:365` (`buildingNames: buildings.map(b => b.nazwa ?? b.id)`): fallback do surowego `id`, gdy brak `nazwa`. Nie sprawdzono, czy `nazwa` zawsze istnieje → Q2c.
   - `techDiscoveryNotice.ts:214, 220` (`resourceUnlocked`, `improvementNames`): teksty z danych (`tech['Odblokowuje …']`), OK.
   - `newGameFlow.ts:1305` (`names` = `preview.sameTypeRivalNames`): w ścieżce Rust `newGameQueries.ts:237` zwraca `[]`, więc brak identyfikatorów w tej ścieżce. OK w tej ścieżce.
   - `rivalsPanel.ts:147` (`names` = `row.cityNames`): nazwy miast. OK.
   - `newGameFlow.ts:1352, 1379, 1383` (`status`, `reason`, `label`, `intensityLabel`): pola `*Label`/`*Pl` z viewmodelu, etykiety. OK.
   - `newGameFlow.ts:2605–2606` (`stage`, `version`): `dataText` z fallbackiem do nazwy etapu. OK. `newGameFlow.ts:2646` (`step`): liczba. OK. `foundFirstCityPanel.ts:64–66` (`where`, `name`): współrzędne i nazwa miasta. OK.
   Zmiana tekstu w tej rundzie NIE została wykonana dla tego punktu, bo każdy wariant wymaga decyzji (Q1–Q3).

4. DO DECYZJI CZŁOWIEKA (część a) i PRZYJMUJĘ (część b).
   - (a) Nazwa pola w `err-field-power-finite`: dispatch wymaga „z nazwą pola słowami”, a jednocześnie „zestaw zmiennych bez zmian”. Warianty: A) bez zmian (nazwa pola tylko w logu `units[i].power`); B) nowa zmienna `field` z wyrazem „atak”/„obrona”/„suma” (zmiana zestawu zmiennych); C) nazwa pola wpisana do `where` (np. „3, pole atak”, zestaw bez zmian, zmienia się znaczenie `where`). Decyzja właściciela → Q4.
   - (b) Powtórzenie „siła”: PRZYJMUJĘ. Naprawiono w PL i EN, zestaw zmiennych bez zmian. PL `locales/pl/ui-errors.ftl:5–7`: „Siła pola: jednostka nr { $where } …”. EN `locales/en/ui-errors.ftl:4–6`: „Field power: unit no. { $where } …” (usunięto też powtórzone „power” z EN). Test K5 przypinający tekst zaktualizowano: `tools/i18n-nazwy-z-kodu-tekst.test.mjs:62–63`. Komentarze z nazwami wyrazów zaktualizowano w `src/controller/fieldPower.ts:49` i `src/controller/localizedError.test.mjs:28`. Testy: 10/10 w trzech plikach ukierunkowanych, 475/475 w pełnym zestawie.

5. DO DECYZJI CZŁOWIEKA (dział, Q6). Trailer: dispatch rundy 2 nakazuje linię `Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session`. Atrybucja systemowa tej sesji nakazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session`. Commit rundy 2 użyje linii atrybucji systemowej (zgodna z `16e13e6a9`). Commit `16e13e6a9` nie został przepisany (przepisanie historii wykracza poza obronę). Dział rozstrzyga; wg dispatchu nie blokuje.

6. PRZYJMUJĘ. Pełna allowlista rundy 2 jest w sekcji „Allowlista” poniżej, z trzema plikami dopisanymi: `tools/i18n-nazwy-z-kodu.exceptions.json`, `tools/i18n-nazwy-z-kodu-lib.mjs` (strażnik K2 z rundy 1, wymagany przez K2: jawna lista wyjątków) i `tools/dom-harness/run-newgame-rust-path.mjs` (w allowliście katalogu, zmiana tylko oczekiwań tekstów). Dopisanie plików K2 do allowlisty jako rozszerzenie zakresu dispatchu zależy od akceptacji działu (Q6).

7. DO DECYZJI CZŁOWIEKA (Q5). K6 pozostaje otwarte, zgodnie z dopiskiem B1 nie blokuje. Obrona nie wykonała zrzutów: panele handlu miasta i porządku wymagają przeglądarki Chromium i zrzutów przed/po z buildu bazy `e7d23dac` i HEAD w dwóch viewportach (1280x720, 360x640). To zakres operatora, nie obrony. Nie mierzono K6 ponownie. Zamknięcie K6 w rundzie 3 albo przyjęcie jako otwarte → Q5.

8. PRZYJMUJĘ (z poprawką). Liczenie wpisów expected-newgame-diffs.json, baza `e7d23dac` (145 wpisów) → HEAD (147):
   - NOT_IMPLEMENTED_DISABLED 46 → 17: 29 wpisów przeniesionych do NAZWY_Z_KODU_WARIANT_B z notatką „wcześniej kategoria NOT_IMPLEMENTED_DISABLED”.
   - RUST_START_STEP 60 → 48: 12 wpisów przeniesionych do NAZWY_Z_KODU_WARIANT_B z notatką „wcześniej kategoria RUST_START_STEP”. Zarzut wspomina tylko o 29; te 12 jest w tym samym wzorcu i zostaje opisane tutaj.
   - Nowe: 2 (`k3-pusty-profil` body z tekstem `Brak cywilizacji…`; `k3-pusty-profil` png). 43 = 29 + 12 + 2.
   - Potwierdzenie „tylko tekst”: w wpisach DOM (body) selektory i struktura są takie same, różni się wyłącznie treść w cudzysłowie, np. k4-fotel2 body: web „Niedostępne przy Starcie Rust: …” → port „Niedostępne w tej wersji: …” (ta sama struktura `p.v2-query-warning`). Wpisy layout różnią się szerokością `content` w px (np. k4-fotel2 1082→1064, 1581→1491; k4-typ-ziemia 1528→1438), co jest skutkiem długości tekstu w reflow, nie zmianą struktury. Są jawnie opisane w notatkach („zmieniony tekst portu”). Pełnego dopasowania strukturalnego nie wykonano dla wszystkich 41 wpisów. Mój szablon dopasował 19; pozostałe wymagają ręcznego przeglądu.
   - Poprawka: wpis `k3-pusty-profil` png miał pustą notatkę (`note: ""`). Uzupełniono opis w `tools/dom-harness/expected-newgame-diffs.json` (JSON poprawny, sprawdzony `JSON.parse`).
   - Dowód: `npm run harness:newgame` → `oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0`, `EXIT=0`.

9. ODRZUCAM. Literały `act: 'handel'` (`src/ui/hud.ts:1419`) i `act: 'surowce'` (`src/ui/hud.ts:1448`) trafiają do atrybutu `data-act="${act}"` (`src/ui/hud.ts:935`). To wartość wewnętrzna, nie tekst widoczny. `tools/i18n-visible-text-lib.mjs:90–95` wyjaśnia konwencję: `allow.json` przyjmuje wyjątki klasy a (identyfikator, wartość wewnętrzna) i klasy b (tłumaczone przy rysowaniu); uzasadnienia trzymane są w `TECHNICAL_EXCEPTIONS` w lib. Wpisy są w klasie a, więc JSON jest właściwym miejscem wg konwencji. Nie dodano uzasadnień do JSON, bo format tego nie przewiduje.

## Wykaz zmian (commit rundy 2)

- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/10b-k1-tabela-przed-po-r1.md` — tabela przed/po wygenerowana z locales (152 wiersze, wyłączenia, wykaz odczytu).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/16-obrona-r2.md` — ten raport.
- `locales/pl/ui-errors.ftl` — `err-field-power-fields`, `-finite`, `-not-number`: usunięte powtórzenie „siła”.
- `locales/en/ui-errors.ftl` — te same trzy klucze: usunięte powtórzenie „power”.
- `src-tauri/frontend-v2/tools/dom-harness/run-newgame-rust-path.mjs` — oczekiwania z tekstów HEAD (linie 185, 194, 208, 223, 232, 234).
- `src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json` — uzupełniona notatka wpisu `k3-pusty-profil` png.
- `src-tauri/frontend-v2/tools/i18n-nazwy-z-kodu-tekst.test.mjs` — oczekiwane teksty K5 dla `err-field-power-finite` (PL i EN).
- `src-tauri/frontend-v2/src/controller/fieldPower.ts` — tylko komentarz (linia 49).
- `src-tauri/frontend-v2/src/controller/localizedError.test.mjs` — tylko komentarz (linia 28).

## Allowlista rundy 2 (pełna)

- `locales/{pl,en}/*.ftl` (korzeń repo).
- `src-tauri/frontend-v2/tools/` — `i18n-web-divergence.json`, `i18n-overlay.mjs`, `i18n-*.test.mjs`, `i18n-parity.exceptions.json`, `i18n-visible-text.allow.json`, `i18n-nazwy-z-kodu.exceptions.json`, `i18n-nazwy-z-kodu-lib.mjs` (K2, dopisane, Q6), `dom-harness/` (oczekiwania, `run-newgame-rust-path.mjs`, `expected-newgame-diffs.json`), `native-harness/` (rozszerzenie z rundy 1).
- `src-tauri/frontend-v2/src/controller/*` i `rendering/visibleMapSvg.ts` (rozszerzenie z rundy 1, B3). W tej rundzie zmieniono tylko komentarze w `fieldPower.ts` i `localizedError.test.mjs`.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/` (raporty).
- Poza allowlistą: nic. `gra/`, Rust, workflow, `WERSJE.md`: bez zmian.

## Testy (wyniki w tej rundzie, po poprawkach)

- `node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <pin edb8fb56>`: exit 0, przypadków 23, niespełnionych 0. Przed poprawką: 3 niespełnione (asercje z tekstów rundy 1).
- `node --test tools/i18n-nazwy-z-kodu-tekst.test.mjs src/controller/localizedError.test.mjs src/controller/fieldPower.test.mjs`: 10 pass, 0 fail.
- `node --test` wszystkich 57 plików `*.test.mjs` w `src/` i `tools/`: 475 pass, 0 fail, 0 cancelled.
- `npm run typecheck` (tsc --noEmit): exit 0.
- `npm run check`: exit 0 (verify-pin-copies, verify-repin-ui2/ui3 copies, verify-repin-r4-exclusions, verify-port-completeness: 123 z odpowiednikiem, 0 bez wpisu).
- `npm run test:i18n`: exit 0.
- `npm run harness:newgame`: exit 0, oczekiwane 141, known_bug 6, nieoczekiwane 0, nieaktualne 0.
- `git diff --check`: czysto (po poprawce końca pliku tabeli).
- Nie uruchamiano: cargo (brak zmian w Rust), CI po pushu (K7, poza zakresem), zrzutów Chromium (K6, patrz odpowiedź 7), repin ui2c/ui3b/ui3c/ui3d (nie zmieniano ich wejść w tej rundzie).
- Cargo: nie uruchamiano, `CARGO_TARGET_DIR` nie utworzono, nic do usunięcia.

## Wykaz odczytu (obrona)

- Pełny odczyt skryptem: wszystkie `locales/{pl,en}/*.ftl` w bazie i HEAD; wszystkie pliki `.ts/.mjs/.js` w `src-tauri/frontend-v2/src/` (312, skan literałów i wywołań `t()`); `10b-k4-tabela-r1.md` (144 wiersze); `expected-newgame-diffs.json` (baza i HEAD, parsowanie).
- Fragmentami (Read/grep): `00-dispatch.md` (całość), `run-newgame-rust-path.mjs` (linie 1–40, 180–240 i wyszukiwania), `main.ts` (236–244, 368–380), `i18nValues.ts`, `hexTileYieldSection.ts`, `dataText.ts`, `techDiscoveryNotice.ts` (wyszukiwania i fragmenty), `hud.ts` (fragmenty 930–950, 1412–1450), `i18n-visible-text-lib.mjs` (84–110), `fieldPower.ts` (45–70), `14-operator-r2.md` (wyszukiwanie po kluczach).

## Pytania do właściciela

- Q1 (odp. 3): identyfikatory cywilizacji w tekstach błędów i panelu sesji (`main.ts:240, 242, 374`; wartości typu `rome`, `gaul`). Zostawić wartość (dispatch: zmienne w błędach zostają) czy zastąpić tekst wersją bez wartości (zmiana zestawu zmiennych)?
- Q2 (odp. 3): fallbacki do surowego identyfikatora (pochodzą sprzed tej serii): (a) `named()` dla `tile-resource-*` i brak kluczy części surowców; (b) `ng-sum-as-main` z `difficulty` i brak `data-setting-difficulty-opt-*` w PL; (c) `buildingNames` z `b.id`. Dodać klucze/tłumaczenia (nazwy to decyzja nazewnicza) czy zostawić?
- Q3 (odp. 3): `relName` (`empire.stateReligion ?? relSt.dominujaca`): nazwa czy identyfikator religii?
- Q4 (odp. 4a): nazwa pola w `err-field-power-finite`: A) bez zmian; B) nowa zmienna `field` (zmiana zestawu zmiennych); C) nazwa pola w `where`.
- Q5 (odp. 7): K6 — zamknąć w rundzie 3 (zrzuty paneli handlu i porządku, 1280x720 i 360x640, przed/po) czy przyjąć jako otwarte?
- Q6 (odp. 5, 6): trailer commitu (atrybucja systemowa Haiku 5.5 vs dispatch „Claude”) i akceptacja dopisania trzech plików K2 do allowlisty.

Uwaga o samooszukiwaniu: „wszystkie” w tabeli oznacza 152 wiersze wygenerowane skryptem (pełna lista kluczy zmienionych PL i EN). Dopasowanie strukturalne wpisów K4 jest częściowe (19 z 41); reszta opisana jawnie, bez twierdzenia o pełnym dopasowaniu.

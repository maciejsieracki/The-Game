STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV1-UI-FIX-B-20261220
GOAL: `npx tsc --noEmit -p .` w src-tauri/frontend-v2 = 0 błędów bez osłabiania testów typów i bez zmiany kontraktu Rust; dane katalogu Rust w ścieżce Start Rust nie trafiają do innerHTML.
ZMIANY/COMMIT: 016604d49 na claude-wip/civ1-ui-fix-b (worktree /tmp/claude-0/s/652261097068/op-b-wt, baza 40a7ea74f). 8 plików, wszystkie w allowliście (bridgeTypes.ts NIE ruszany).
TESTY (przed → po):
- tsc: 11 błędów → 0 (tsc-before.txt / tsc-after.txt w scratchpad/civ1-b). Faktyczna lista przed różniła się szczegółami od dispatchu: newGameQueries.ts 99/103 = `readonly string[]` vs mutowalne `string[]` (nie brak `roster`), 135 = `string` vs `DensityTierDto`.
- node --test: cityIdAdapter 3/3, newGameCatalog 15/15, newGameQueries 2/2, sessionEvents 7/7, startParams 4/4, main.session-render 3/3 — przed i po wszystko zielone (po poprawce testu main.session-render, patrz niżej).
- npm run check: przed rc=1, po rc=1, ten sam jedyny zbiór: verify-repin-ui3-copies niezgodnych=2 (SHA + DELTA newGameFlow.ts, dryf manifestu istniejący na bazie; zmienił się tylko skrót pliku). pin-copies 0, ui2 0.
- harness:newgame --pin-dir scratchpad/civ1-a/pin: przed 1194/1194, po 1194/1194 różnic, jsdomErrors=0 (bez wzrostu). Uwaga: przebieg „przed” ruszył na czystej bazie, ale edycje zaczęły się w trakcie; liczba 1194 jest identyczna z bazą części A, więc wniosek nie zmienia się.
- run-newgame-rust-path: przed (stary newGameFlow.ts + nowy test) 23 przypadki / 4 niespełnione (nazwa cywilizacji, .dn, jednostka specjalna, wiersz summaryRows z `<b>x</b>`); po 23/23 (exit 0). Bazowo 18/18.
- npx vite build rc=0.
BLOKADY: brak. Wymagane Rust/Tauri nie ruszane.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

ZMIANY per błąd:
1) bridgeTypes.typetest.ts 555/567 (TS2344): do oczekiwanych typów `EngineBridgeResponse` i `BridgeResponse` dodano `sessionGeneration?: number;` (Equal zostało Equal). Dowód z Rust: rust-port/engine/src/bridge.rs:661-664 — `/// Opaque identity of the current engine session…` `#[serde(default, skip_serializing_if = "Option::is_none")] pub session_generation: Option<u64>,` w `BridgeResponse` (`rename_all = "camelCase"`) → pole opcjonalne `sessionGeneration`. bridgeTypes.ts:233 i commands.ts:95 już mają `sessionGeneration?: number` — TS poprawny, test był nieaktualny. Dodano komentarz z cytatem wierszy. Uwaga (poza zakresem): Rust BridgeResponse ma też `newGameCatalog: Option<NewGameCatalogDto>` (bridge.rs ~685); w typach TS/ teście go nie ma — nie ruszałem (zakaz osłabiania; luka kontraktowa do osobnego tematu).
2) newGameCatalog.ts:384 (TS2352): `matrixProfile as unknown as CivMatrixProfileDto` z komentarzem — wcześniej isRecord + civilizationId zweryfikowane w catalogFromResponse, reszta kształtu to kontrakt Rust (fixtures testowe mają profil częściowy, pełny guard zmieniłby zachowanie). Przy okazji (błąd 135): `WorldGenerationPresetDto` w katalogu używa teraz `DensityTierDto`, a `worldGenerationPresetFromUnknown` waliduje wartości low|medium|high (Rust `DensityTier::key()`, params.rs:94-100; Rust bridge.rs:415-421 zwraca key()). Zachowanie: wartości spoza trzech są teraz odrzucane (wcześniej dowolny string) — zgodnie z typem widoku.
3) newGameQueries.ts 99/103: helper `menuBundle()` kopiuje readonly opts/descs do mutowalnych tablic (te same wartości; kopie zamiast aliasu). Brak parametru `roster` w `civTypesMenuForMapLabel`: provider Rust ignoruje roster, bo katalog Rust już policzył menu dla dokładnej pary (mapa, epoka) — kontrakt „Rust liczy, UI pyta” (nagłówek pliku; tu pozostała walidacja label/epoch). Web (pin 07d2fbd72) liczył menu z rosterem po stronie UI; semantyka po stronie Rust to Rust-owa decyzja (NIE sprawdzałem równoważności liczbowo — NIE_ZMIERZONO), TS bez zmian semantyki. Sygnatura z mniejszą liczbą parametrów jest zgodna z interfejsem TS.
4) sessionEvents.ts:167 (TS2345): `const commandKind: string = engineCommand.kind` po guardzie typeof; używane zamiast `engineCommand.kind` (zawężenie nie przeżywa domknięcia invokeTracked). Logika bez zmian.
5) main.ts:38 (4× TS7006): JSDoc → sygnatura TS `(attempt: number, latestAttempt: number, expectedGeneration: number, result: RenderSessionSnapshot): boolean`. Skutek uboczny: test main.session-render.test.mjs wycinał surowy kod funkcji i `Function(...)` na nim — z typami TS rzucał SyntaxError. Poprawiono test (allowlist): import `typescript` i `ts.transpileModule` wycinka przed `Function`; 3/3 zielone. Asercje testu bez zmian.

innerHTML — nowe helpery w newGameFlow.ts: `escHtml(value)` (& < > " ') i `elText(tag, cls, text)` (textContent). DOM/klasy bez zmian.
- c.name w kartach cywilizacji (4 miejsca: 1479, 1596, 2088 — .cn; detail head .dn 1495 i 1616 dla fotela 2) → escHtml.
- superJednostka (detail .su .v, 2 miejsca) → escHtml.
- epoki (renderEpochStep 1682): e.name, badge, e.flavor → escHtml.
- ustawienia (1711, 1738): setting.lbl, s.lbl → escHtml.
- summaryRows/rows (2394): r[0], r[1] → escHtml (obejmuje startPreview.summaryRows).
- civMedallionHtml: kolorHex w atrybucie style → escHtml (kolorHex z katalogu).
- el(…, html) → elText dla: preview.playerCapitalName i rywale (klaster), epName (navhint), civ-matrix (paramLabel, label badge, Wartość/Mediana/Siła/polarity, statusLabelPl), preview.modelLine, adv-lbl row.lbl.
- Pozostawione innerHTML ze statycznym/kodowym HTML: medalion SVG, ikony ustawień, &#8249;/&#8250;, nagłówki, epochTechSummary (stałe stringi z <strong>), stepper n/lbl (statyczne), `el('div','kv','Obce typy…'+liczba)`.
Nowe asercje w run-newgame-rust-path.mjs (case 3): civ „<b>x</b> …” w .cn, .dn, .su .v oraz summaryRows [['<i>K</i>','<b>x</b>&amp;']] renderowane dosłownie bez elementów b/i.
Logi: scratchpad/civ1-b/{tsc-before,tsc-after,node-before,node-after,check-before,check-after-full,harness-before,harness-after,rustpath-before,rustpath-after,vite}.*

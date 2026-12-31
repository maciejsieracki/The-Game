# 24 — Obrona, runda 4 · R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (pozycja 38, dział D3 SILNIK-DTO, z PANELE-DANE-SILNIK)
GOAL: odpowiedzieć na osiem zarzutów Evaluatora rundy 4 (`23-evaluator-r4.md`), naprawić zarzuty przyjęte, podać dowody; decyzje D1, D2, D3, D5 i D6 zostają orkiestratorowi (allowlista, dane silnika, odchylenia, konflikty z origin, luka `wiki`). Bez pushu, merge, PR i deployu; `gra/` nietknięte.
ZMIANY/COMMIT: commit na `claude-wip/d3-katalog` (pełny SHA w polu `commit` wyniku; ten plik jest w tym commicie, więc nie podaje własnego SHA). Baza tej rundy: `133ff7da2`. Pliki: `src-tauri/frontend-v2/src/viewmodel/types.ts` (−2 linie: pole `contentHash`), `src-tauri/frontend-v2/src/controller/mockCatalog.ts` (−1 linia), `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/22-operator-r4.md` (tabela pól 2a, korekty wierszy, D6, doprecyzowania), ten raport `24-obrona-r4.md`. Pliki `16/19/20/21/23-*.md` są untracked z poprzednich rund i nie zostały dodane.
TESTY: sekcja „Wyniki bramek” niżej (przed → po).
BLOKADY: (1) D1: dane silnika różne od pinu w czterech kluczach (80 rekordów) — decyzja orkiestratora; (2) D2: allowlista — osiem plików poza nią; (3) D3: odchylenia `Eq` i przenumerowanie `COMMAND_KINDS` do zapisu; (4) D6: luka `wiki` z ryzykiem `TypeError`; (5) D5: 9 konfliktów z origin `b433567d7` — integracja; (6) długie bramki i MSRV tylko w CI.
RUNDY: 4/5 (Obrona w rundzie 4, ten sam ID). Po tym etapie: decyzje orkiestratora, potem Evaluator na nowym commicie (ten sam ID); Final Control dopiero po poprawkach.
NASTĘPNY KROK: orkiestrator rozstrzyga D1, D2, D3, D5, D6; następnie Evaluator ponownie. Final Control i integracja dopiero po tym.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty (numer = numer zarzutu)

1. DO DECYZJI CZŁOWIEKA (D2). Fakt potwierdzony: osiem plików poza allowlistą (`src-tauri/frontend-v2/src/main.cameraFocus.test.mjs`, `main.cameraKeys.test.mjs`, `main.cityPanel.test.mjs`, `main.diploList.test.mjs`, `main.language.test.mjs`, `main.mapState.test.mjs`, `main.mapView.test.mjs`, `viewRefresh.fixture.mjs`). Wkład tematu w każdy z nich: `git diff --numstat d86cc2de0 HEAD -- <plik>` = `2 0`. Przyczyna: `main.ts:165` (`staticPart = await createStaticCatalogReader(tauriTransport).load()`) wymaga stubu `get_static_catalog` w testach jsdom. Obrona nie rozszerza allowlisty (dispatch: „Operator nie rozszerza allowlisty sam”). Dwie drogi, obie poza tą rundą: rozszerzenie allowlisty w dispatchu/runie albo zmiana projektu startu. Wybór: orkiestrator.

2. PRZYJMUJĘ. Tabela pól zostaje dopisana do `22-operator-r4.md`, sekcja „2a. Tabela pól `StaticCatalogDto`”: 52 wiersze (15 pól najwyższego poziomu + 28 pól `constants` + 9 pól `labels`). Każdy wiersz: czytający w froncie (plik:linia, bez testów i atrap), linia weba (pin `07d2fbd72`), źródło w silniku (plik:linia), wartość względem pinu (wektor / test / plik danych), status PODAJE / DODAJĘ / FRONT / LUKA. Tabela z rundy 1 (`10-operator-r1.md`) jest oznaczona jako nieaktualna w tym raporcie. Dowód: `grep -n "## 2a" dyspozycje/.../22-operator-r4.md`; podsumowanie: DODAJĘ 42, PODAJE 8 (w tym `uiParams` jako PODAJE-ROZB), FRONT 1 (`fogExploredBrightness`), LUKA 1 (`wiki`), razem 52.

3. DO DECYZJI CZŁOWIEKA (D1). Część faktyczna przyjęta: GOAL pkt 1 („wartości równe pinowi”) NIE JEST spełniony dla czterech kluczy: `units` (35 z 75 rekordów), `counters` (brakuje 1 rekordu), `tech` (32 z 32 rekordów: pole `id`, 5× „Odblokowuje budynek”, 1× „Uwagi”), `terrainImprovements` (12 z 24 rekordów). Dopisane wprost w `22-operator-r4.md` §0 („GOAL pkt 1 … NIE JEST SPEŁNIONY”). Samej synchronizacji danych nie wykonuję: dispatch zakazuje zmiany danych („Rozbieżność opisz i zgłoś, danych nie zmieniaj”). Decyzja o synchronizacji albo przyjęciu rozbieżności należy do orkiestratora (D1).

4. PRZYJMUJĘ. Pomiar: `find src-tauri/frontend-v2/src src-tauri/frontend-v2/tools -name '*.test.mjs'` = 80 plików (src 53, tools 27). `node --test` na tych 80 plikach: `# tests 734`, `# pass 733`, `# skipped 1`, `# fail 0`, rc 0 (zapis: `/tmp/claude-0/s/895838939024/scratchpad/katalog-node-test.txt`). Wiersz w `22-operator-r4.md` §4 skorygowany; poprzedni wpis „686 testów, 685 pass, 60 plików” był błędny.

5. PRZYJMUJĘ (z zapisem odchylenia). Pole `contentHash` usunięte z interfejsu `StaticCatalogDto` (`types.ts`, po zmianie interfejs zaczyna się od `buildings`) i z `MOCK_STATIC_CATALOG` (`controller/mockCatalog.ts:15`). Dowody: `grep -rn contentHash src-tauri/frontend-v2/src` = 0 trafień; `npx tsc --noEmit` rc 0; `npm run check` rc 0; `node --test` 733 pass, 0 fail. Uwaga: w bazie `138211cab` pole było wymagane (`types.ts:214`), więc usunięcie jest odchyleniem od bazy; zapisane w `22-operator-r4.md` §7. Siedem harnessów `tools/dom-harness/*.mjs` ma `contentHash` w obiektach JS bez typu; są poza allowlistą, nie zmieniane, i nie wpływają na `tsc`.

6. DO DECYZJI CZŁOWIEKA (D6). Fakt potwierdzony: `main.ts:188` `wiki: undefined`; `ui/wikiHubHud.ts:76-78` (`const wikiBundle = staticCatalog().wiki as …; const PORADNIK = wikiBundle.poradnik`) czyta `wiki` przy ewaluacji modułu, więc `undefined` daje `TypeError` przy jego załadowaniu. Moduł nie jest ładowany dziś: `grep -rn portLevel2 src-tauri/frontend-v2/src` nie daje importerów (tylko definicja i komentarze). Pierwsza część GOAL pkt 1 nie jest spełniona dla `wiki`; zapisane w `22-operator-r4.md` §0 i §7 (ryzyko). Komentarz `ui/portLevel2.ts:5-8` (dynamiczny import z `main.ts`) jest nieaktualny, ale plik jest poza zakresem (`ui/**` zakazane) i nie został zmieniony. Wybór: dostawa `wiki` jako nowa pozycja silnika (poza 12 kluczami, poza zakresem tematu) albo akceptacja luki z warunkiem „nie podpinać `portLevel2` przed dostawą `wiki`”. Obrona nie wybiera.

7. DO DECYZJI CZŁOWIEKA (D3). Dwie części, obie zapisane jako odchylenia:
   (a) Brak `Eq` w `BridgeResponse` (`bridge.rs:824-826`) i `BridgeDispatch` (`bridge.rs:1564-1565`). `d86cc2de0` miał je (`bridge.rs:798`, `:1442`). Przyczyna: `BridgeResponse.static_catalog: Option<StaticCatalogDto>` (`bridge.rs:879`) zawiera `f64` (`rust-port/view-model/src/static_catalog.rs:61`, `max_procent_nauka: f64`, przez `static_catalog_view.rs:28` pole `constants`). `f64` nie implementuje `Eq`, więc `derive(Eq)` nie kompiluje się. Odchylenie wymuszone; zmiana DTO na typy bez `f64` byłaby poza dispatchem.
   (b) `COMMAND_KINDS` w `bridge_contract.rs:34`: baza `138211cab` ma 29 wpisów, HEAD 32 (`git diff 138211cab HEAD -- rust-port/engine/tests/bridge_contract.rs`). Dodane wpisy: `build_improvement` i `undo_improvement` są w `d86cc2de0:bridge_contract.rs:59-60`, a w `138211cab` ich nie ma (`grep -c '"build_improvement"'` = 0; `git show 5cf32b529^2:…` = 1). Weszły więc scaleniem z origin, nie tematem, i to one przesuwają indeksy od pozycji 25. Wkład tematu to jeden wpis: `get_static_catalog` dopisany na końcu tablicy (indeks 31, `bridge_contract.rs:66` i `:104`), bez przesunięcia poprzednich indeksów. Kolejności tablicy nie zmieniałem, bo byłaby to ręczna przeróbka scalenia. Zapis odchyleń: D3 w `22-operator-r4.md` §6 i §7.

8. PRZYJMUJĘ. `git fetch origin` (rc 0) przyniósł `origin/rust-port-wip/civ3-claude-20261220` = `b433567d7ea53cbe2188112e77adddd402f64d27` (r4 Operatora podawał `b0c0a948b`). `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220`: rc 1, `grep -c '^CONFLICT'` = 9, te same pliki co w r4: `rust-port/engine/src/domain/mod.rs`, `rust-port/engine/tests/bridge_contract.rs`, `rust-port/engine/tests/suites/README.md`, `rust-port/engine/tests/suites/g08.rs`, `g09.rs`, `g10.rs`, `g11.rs`, `g12.rs`, `src-tauri/frontend-v2/src/main.cameraKeys.test.mjs`. SHA zaktualizowany w `22-operator-r4.md` (nagłówek BLOKADY, §4, §5). Rozstrzygnięcie konfliktów należy do integracji (D5), nie do tego tematu.

## Wyniki bramek (przed → po)

| Bramka | PRZED | PO |
|---|---|---|
| `npx tsc --noEmit` (frontend-v2) | rc 0 (wynik Operatora r4) | rc 0 (po usunięciu `contentHash`) |
| `npm run check` (frontend-v2) | rc 0 (wynik Operatora r4) | rc 0; `verify-port-completeness`: src=296, bez wpisu=0; `verify-repin-r4-exclusions`: niezgodnych=0 |
| `node --test` wszystkie `*.test.mjs` z `src` i `tools` (80 plików) | 733 pass, 1 skip, 0 fail (korekta zarzutu 4) | 734 testy, 733 pass, 1 skip, 0 fail, rc 0 |
| `git diff --check` (pliki zmienione w tej rundzie) | rc 0 | rc 0 |
| Rust (`bridge_contract`, `suite_g12 static_catalog`) | 67/67 i 59/59 (Operator, `133ff7da2`) | nie uruchamiano ponownie: ta runda nie zmienia Rust |

## Uwagi procesowe

- Stopka commita: zgodnie z atrybucją systemową dla tej sesji (`Co-Authored-By: Claude <model> <noreply@anthropic.com>`), a nie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Linia `Claude-Session` bez zmian. Ta sama różnica co w `22-operator-r4.md` §8; decyzja orkiestratora, jeśli chce wersji z dispatchu.
- `git add` wyłącznie konkretnych plików (zakaz `git add -A`). Worktree tematu nie usunięto. Katalog `CARGO_TARGET_DIR` nie był tworzony w tej rundzie.
- Brak pushu, merge, PR i deployu.

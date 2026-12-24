# 18 Operator r3 — R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii weba ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: Allowlista: `runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/tabela-186.tsv` (kolumna `dowod` w 17 wierszach; statusy, liczby, pin i treść bez zmian) oraz `18-operator-r3.md`. Brak zmian w kodzie, locales, rejestrze i `gra/`. `14-operator-r2.md` zostaje jako historia r2. Commit w worktree `claude-wip/d5-linie-web`; pełny SHA jest w polu `commit` wyniku (raport nie może podać własnego SHA).
TESTY: (1) `git diff --check -- tabela-186.tsv`: rc=0. (2) `python3 -I verify-r2.py` uruchomiony z katalogu worktree (bez `--origin`): 186 wierszy, suma 186 (BRAK 2, NIEUSTALONE 150, PRZENIESIONE 4, ZBĘDNE 30); unikalne 176, suma 176; treść 186/186 zgodna z `git show <pin>:gra/<plik>`; grupy 13, pokrycie 1..186 bez braków i zdublowań; z 16 plików osiągalny z `main.ts` tylko `ui/icons/brandAssets.ts`; WYNIK: OK. (3) Porównanie przed/po (kopia `tabela-186.before-r3.tsv` w scratchpadzie): 187 linii, różnica tylko w kolumnie 7 (`dowod`), w 17 wierszach; kolumny 1–6 i 8 bez zmian. (4) Każdy z 17 kluczy sprawdzony odczytem portu (plik:linia w §3) oraz brakiem klucza w `NewGameCatalogDto` (`rust-port/engine/src/bridge.rs:382-404`) i w `src-tauri/frontend-v2/src/main.ts:158-161` (dokleja tylko `fogExploredBrightness`; jedyne wywołanie `installStaticCatalog` to `main.ts:158`). (5) `buildings.json` przy pin 9b019a7d8 (skrypt `scratchpad/r3check/cmp177.py`, `python3 -I`): web 43 rekordy, port 44; wspólnych nazw 42; `koszt_surowce` różny w 30. (6) Nie uruchamiano cargo ani npm (brak zmian w kodzie; katalog `.target` nie powstał).
BLOKADY: Brak blokad wykonawczych. Rozbieżność z tekstem zadania: linia Co-Authored-By w commicie (§6), do decyzji orkiestratora. Rozstrzygnięcia danych i katalogu (dział danych, D3) pozostają otwarte; wiersze zostają NIEUSTALONE z podaną brakującą wartością.
RUNDY: 3/5 (poprawka po FAIL Final Control r2; ten sam ID i gałąź).
NASTĘPNY KROK: Evaluator r3 sprawdza ustalenia 1–3 i 8 (§1) na `18-operator-r3.md` i `tabela-186.tsv`; potem Obrona r3 i Final Control r3. Orkiestrator rozstrzyga zarzut 8 (§6).
DEPLOY/PUSH: NIE WYKONANO

## 0. L5: podsumowanie dla orkiestratora (po poprawce r3; zastępuje §0 raportu 14)

- **Wiersze (186):** PRZENIESIONE 4, NIEUSTALONE 150, ZBĘDNE 30, BRAK 2; suma 186.
- **Unikalne linie (176):** PRZENIESIONE 4, NIEUSTALONE 145, ZBĘDNE 25, BRAK 2; suma 176.
- **Grupy BRAK, od najważniejszej dla gracza:** tylko G-A (wiersze 30, 36): pozycja „miasto” w koszyku dyplomacji (cena PW, „(pokój)”). Port renderuje pozycję, nie liczy jej wyceny; Rust nie ma wariantu `miasto` (`rust-port/engine/src/domain/diplomacy_basket.rs:69-70`). Dział D3 (propozycja), rozmiar średni.
- **PRZENIESIONE (37, 51, 68, 176):** logika i dane zgodne, ale moduły są nieosiągalne z `main.ts` (graf importów: z 16 plików tabeli tylko `ui/icons/brandAssets.ts`). Status zgodnie z definicją L1; osiągalność zapisana w dowodach i w L2.
- **Brakujące wartości katalogu: 29 wierszy, 12 kluczy.** Każdy z tych wierszy czyta pole `staticCatalog()`, którego nie zwracają `NewGameCatalogDto` (`bridge.rs:382-404`) ani `NewGameCatalogConstantsDto` (`bridge.rs:557-563`); `main.ts:158-161` dokleja tylko `fogExploredBrightness`. W produkcji wartość jest `undefined`. Wiersze zostają NIEUSTALONE z podaną brakującą wartością, nie BRAK. Jeśli dział uzna „nie dostarczać”, wiersze przechodzą do BRAK.
  - `constants.handelSurowceKeys`: 49, 50
  - `constants.researchQueueMax`: 137
  - `constants.mapGenPhaseLabels`: 183
  - `labels` (`powerHudLabelPl`): 185
  - `terrainImprovements`: 105, 107, 160, 178
  - `terrainImprovementWorkCost`: 106
  - `techTerrainUnlockLabels`: 139, 166
  - `units`: 110, 162, 180, 186
  - `counters`: 111
  - `tech`: 42, 108, 140, 163, 164, 165, 179
  - `buildings`: 109, 141, 161, 177
  - `wonders`: 181
  - Suma: 2+1+1+1+4+1+2+4+1+7+4+1 = 29.
- **Osiągalność:** bez zmian (15 z 16 plików tabeli nieosiągalnych z `main.ts`).

## 1. Ustalenia Final Control r2 (`17-final-control-r2.md` §3) — wykonanie

| Ustalenie | Wykonanie |
|---|---|
| 1 | Dla wszystkich 17 wierszy (42, 106, 108, 109, 139, 140, 141, 161, 163, 164, 165, 166, 177, 179, 180, 181, 186) w kolumnie `dowod` podano: klucz, plik:linia portu, brak klucza w DTO i w `main.ts`, „w produkcji wartość undefined”, plik nieosiągalny z `main.ts` oraz brakującą wartość. Status NIEUSTALONE bez zmian. Dla 108, 109, 140, 161, 163, 164, 165, 177, 179, 180, 181, 186 DANE-ROZBIEŻNE nie jest przyczyną główną; opis danych przeniesiono do zdania „Pomocniczo (nie przyczyna statusu)”. Dla 42, 106, 139, 141, 166 przyczyną jest brak klucza. Porównanie JSON nie jest już w pierwszym zdaniu dowodu. |
| 2 | Wiersz 177: zdanie „Gracz widzi inne koszty” usunięte. Zastąpione warunkowym zdaniem: „Gdyby moduł był podłączony i katalog zawierał buildings, koszty różniłyby się w 30 rekordach.” Liczbę 30 sprawdzono skryptem (TESTY, pkt 5). |
| 3 | §0 (L5) wymienia 29 wierszy i 12 kluczy (powyżej). §4: G-H i G-I wymieniają klucze i wiersze. Wiersz 141 (klucz `buildings`, `sciencePicker.ts:287`) należy do G-E; członkostwo grup bez zmian, pokrycie 1..186 zachowane, wpis w G-E dodany. Rozmiar G-I zmieniono z „mały” na „średni” z uzasadnieniem w §4. G-H: „mały” zmieniono na „mały–średni” (cztery klucze do DTO). |
| 8 | Zdanie o źródle „tekst zadania orkiestracji” usunięto z §7 pkt 3 raportu 14 (ten raport zostaje historią, jego §7 jest nieaktualny). Decyzja o linii Co-Authored-By: §6 niniejszego raportu. |

## 2. Liczby

Bez zmian względem §0 i względem raportu 14 §2. Zmiana dotyczy wyłącznie treści dowodów, nie statusów.

## 3. Wiersze z poprawionym dowodem (kolumna `dowod`)

Port: prefiks `src-tauri/frontend-v2/src/`.

| nr | klucz katalogu | port (plik:linia) | odczyt |
|---|---|---|---|
| 42 | `tech` | `ui/diplomacyTradeBasket.ts:448` | w funkcji |
| 106 | `terrainImprovementWorkCost` | `ui/entityCards/improvementAdapter.ts:99` | `?.[key]`, bez wyjątku |
| 108 | `tech` | `ui/entityCards/technologyAdapter.ts:108` | na poziomie modułu |
| 109 | `buildings` | `ui/entityCards/technologyAdapter.ts:135` | w funkcji |
| 139 | `techTerrainUnlockLabels` | `ui/sciencePicker.ts:127` | w funkcji |
| 140 | `tech` | `ui/sciencePicker.ts:155` | na poziomie modułu |
| 141 | `buildings` | `ui/sciencePicker.ts:287` | na poziomie modułu |
| 161 | `buildings` | `ui/techDiscoveryNotice.ts:354` | w funkcji |
| 163 | `tech` | `ui/techDiscoveryNotice.ts:356` | w funkcji |
| 164 | `tech` | `ui/techDiscoveryNotice.ts:508` | w funkcji |
| 165 | `tech` | `ui/techTreeView.ts:163` | w funkcji |
| 166 | `techTerrainUnlockLabels` | `ui/techTreeView.ts:174` | w funkcji |
| 177 | `buildings` | `ui/entityCards/registry.ts:32` | na poziomie modułu |
| 179 | `tech` | `ui/entityCards/registry.ts:82` | na poziomie modułu |
| 180 | `units` | `ui/entityCards/registry.ts:102` | na poziomie modułu |
| 181 | `wonders` | `ui/entityCards/registry.ts:178` | na poziomie modułu |
| 186 | `units` | `ui/techUnlockParse.ts:49` | w funkcji `unitsUnlockedByTech` |

## 4. L2: grupy (poprawki)

- **G-E** (22 wiersze, członkostwo bez zmian): dopisano zależność wiersza 141: klucz `buildings` nieobecny w `NewGameCatalogDto` (`sciencePicker.ts:287`), ten sam mechanizm co w L5.
- **G-H** (9 wierszy: 49, 50, 53, 54, 106, 137, 139, 166, 184), NIEUSTALONE 9. Pliki: różne; osiągalność: nie (wszystkie poza grafem). Dział: dział katalogu (klucze); wiersze 53, 54, 184 do potwierdzenia. Rozmiar: mały–średni.
- **G-I** (23 wiersze: 42, 105, 107, 108, 109, 110, 111, 140, 160, 161, 162, 163, 164, 165, 176, 177, 178, 179, 180, 181, 183, 185, 186), NIEUSTALONE 22, PRZENIESIONE 1 (176). Katalog danych zamiast importu JSON i rozbieżności danych. Osiągalność: wszystkie moduły nieosiągalne z `main.ts`. Dział: dział danych (D2 lub właściciel tech.json/buildings.json, do potwierdzenia) oraz podłączenie kluczy do DTO. **Rozmiar: średni** (zmiana z „mały”). Uzasadnienie: (a) osiem kluczy do dodania do DTO: `tech`, `buildings`, `units`, `counters`, `terrainImprovements`, `labels`, `wonders` w `NewGameCatalogDto` (`bridge.rs:382-404`) oraz `constants.mapGenPhaseLabels` w `NewGameCatalogConstantsDto` (`bridge.rs:557-563`); dla `terrainImprovements` istnieje ładowanie w `rust-port/engine/src/data/loader.rs:218`, dla pozostałych nie sprawdzono producenta; (b) cztery obszary rozstrzygnięć danych: tech.json (P-1), buildings.json („Mury”, koszty), units.json („Zastąp specjalnie”, pole Tech), wonders.json; (c) podłączenie do DTO to osobna praca od ujednolicenia plików JSON. Rozmiar jest oszacowaniem operatora, nie pomiarem.

Wiersze brakującego klucza rozłożone po grupach: G-H 6 (49, 50, 106, 137, 139, 166), G-E 1 (141), G-I 22 (42, 105, 107, 108, 109, 110, 111, 140, 160, 161, 162, 163, 164, 165, 177, 178, 179, 180, 181, 183, 185, 186). Razem 29.

### Dane z silnika per grupa (poprawione wiersze G-H i G-I; stan bazy 9a2e8b73)

| Grupa | Dane z silnika (Rust, plik:linia) | Co brakuje w DTO / producent |
|---|---|---|
| G-H | `rust-port/engine/src/domain/improvements.rs:822` (`scale_terrain_improvement_work_cost`); `rust-port/engine/src/domain/player.rs:370` i `rust-port/engine/data/derived/player-state-params.json:20` (`research_queue_max` = 4) | nieobecne w DTO: `constants.handelSurowceKeys` (49, 50), `constants.researchQueueMax` (137), `terrainImprovementWorkCost` (106), `techTerrainUnlockLabels` (139, 166); `terrain_unlock_labels` i `CIV_BUILD_STAMP`: 0 trafień |
| G-I | dane: `rust-port/engine/data/tech.json`, `buildings.json`, `units.json`, `wonders.json`; `rust-port/engine/src/data/loader.rs:218` (`terrain_improvements`) | nieobecne w `NewGameCatalogDto` (`bridge.rs:382-404`) ani w `NewGameCatalogConstantsDto` (`bridge.rs:557-563`): `tech`, `buildings`, `units`, `counters`, `terrainImprovements`, `labels`, `wonders`, `constants.mapGenPhaseLabels`; producent dla `counters` i `labels` nie sprawdzony |

Pozostałe grupy (G-A…G-M) bez zmian względem raportu 14 §4.

## 5. Zakres zmian

Poza kolumną `dowod` w 17 wierszach i tym raportem nic nie zmieniono. Statusy, liczby, piny, treść linii, grupy i osiągalność są takie same jak w r2. Dowody PRZENIESIONE (37, 51, 68, 176) i ustalenia FC r2 pkt 4–9 nie były przedmiotem tej rundy.

## 6. Commit i atrybucja

- Pliki commita (`git add` konkretnych ścieżek): `tabela-186.tsv`, `18-operator-r3.md`. Nieśledzone pliki `11-`, `13-`, `15-`, `17-` nie są w commicie.
- Stopka: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, potem `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`.
- Odchylenie od tekstu zadania: zadanie wymagało literalnej linii `Co-Authored-By: Claude <noreply@anthropic.com>`. Wybrano linię z ustawienia atrybucji tej sesji (Haiku 5.5), bo to ustawienie zabrania dopisywania linii atrybucji, których nie wymienia, a tekst zadania skryptu nie ma autorytetu użytkownika. Zarzut 8 zostaje decyzją orkiestratora: jeśli wymagana jest literalna linia, poprawić commit w worktree tematu przed integracją.

## 7. Sprzątanie i granice

- Worktree tematu nie został usunięty. Brak push, merge, PR, deployu. Zmian w `gra/`: 0. Cargo i npm nie uruchamiano; `.target` nie powstał.

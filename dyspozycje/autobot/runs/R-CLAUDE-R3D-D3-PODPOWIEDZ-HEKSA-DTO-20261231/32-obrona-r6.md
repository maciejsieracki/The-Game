STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Most udostępnia zapytanie o treść podpowiedzi heksa (q, r) z zachowaniem weba (pin 07d2fbd72). Runda 6, obrona: dwa zarzuty Evaluatora (31-evaluator-r6.md) do komentarzy na bazie 56accd401b.

ODPOWIEDZI:
1. PRZYJMUJĘ. Zmierzone tymczasowym testem (cofniętym): las bez rzeki (q=2) total_eq=true, production_eq=true, cała odpowiedź różna; wiersz Forest ma tax -1.0 w podpowiedzi i tax +2.0 w GetTileYield. Farma ze złożem złota (q=4): cała odpowiedź równa. Poprawione hex_tooltip_view.rs:89-90 (total i production jak w GetTileYield dla heksu bez rzeki, fotel główny; wiersze lasu i rzeki w parts to stałe webu i różnią się od GetTileYield) oraz hexTooltip.ts:110-111 ("the same shape (HexYieldDto) as in GetTileYield"). Doprecyzowane też zdanie przy full_tile_yield (hex_tooltip_view.rs:291, "of these two only the river changes the numbers"), bo liczby w wierszu lasu też różnią się od tile_yield_view.
2. PRZYJMUJĘ. Na pinie NAKLADKA_LABEL w gra/src/game/resource-access.ts ma tylko ZlozeGliny, ZlozeRudy i ZlozeKonia (komentarz: złoża zwierzęce usunięte z mapy), a labelForHex dla pozostałych nakładek zwraca null. build_terrain (render_frame.rs:1473-1479) daje tylko Brak i Las. Komentarz pola gaps (hex_tooltip_view.rs:97-100) mówi teraz, że dziś żadnej linii nie brakuje. Nazwa lamaDeposit w GAPS zostaje, kontrakt bez zmian. Tabela K1 poniżej poprawiona.

TABELA K1 (linie web = pin 07d2fbd72; linie silnika po tej poprawce):

| pole DTO | reguła weba | źródło w silniku | jest / brak |
|---|---|---|---|
| hex (q,r) | hexDetailHex, nagłówek hctp-heks-q-r (hexContextTooltip.ts) | klucz_of, hex_tooltip_view.rs:183 | jest |
| terrainLabelKey | TEREN_LABEL, ui:541 | terrain_label_key, hex_tooltip_view.rs:130 | jest |
| forest | hex.nakladka === Las, ui:363 | build_hex.overlay.web_value()=="las" | jest |
| river | hex.rzeka?.obecna, ui:364 | build_hex.river_present | jest |
| deposit | collectResourceLabels ui:331-357; brak złoża ui:560; lama ui:349 | deposit_of (label_for_hex, hex_hidden_deposit_hint), hex_tooltip_view.rs:156 | jest; wiersza lamy z nakładki web też nie tworzy, żadnej linii dziś nie brakuje |
| builtImprovementKeys | builtImprovementKeys ui:248-250 | improvement_keys_for_hex | jest |
| tileYield.total | fullTileYield ui:262 (tileYield z maRzeke) | hex_tile_yield (turn_economy_territory) | jest |
| tileYield.parts (terrain/forest/river/improvement) | yieldParts ui:278-288; RIVER_BONUS ui:110, FOREST_BONUS ui:111 | full_tile_yield (:292), RIVER_ROW_DELTA (:273), FOREST_ROW_DELTA (:281) | jest |
| city (id, owner, name, population) | cityOn main.ts:6791-6812 | state.cities | jest |
| gaps: improvementUnlocks | labelsForImprovementUnlock (tekst) | brak | brak (nazwane w gaps) |
| gaps: possibleImprovements | listTerrainPossibleImprovements | brak jednej funkcji | brak (nazwane) |
| gaps: workedMagazyn | hexWorkedForMagazyn (wiersze "przy 👤") | brak | brak (nazwane) |
| gaps: lamaDeposit | isLamaDepositVisibleForCiv (= isIncaCiv, livestock-unlock.ts:39-41) tylko tłumi wiersz; NAKLADKA_LABEL bez ZlozeLamy | is_inca_civ (improvement_build.rs:773) niewywoływane; build_terrain nie daje ZlozeLamy | nazwa w gaps zostaje; dziś żadnej linii nie brakuje |
| gaps: irrigation | hexHasRiverAccess | funkcja prywatna silnika | brak (nazwane) |
| gaps: cityOwnerLabel | ownerDiploLabel (tekst dyplomacji) | brak | brak (nazwane) |
| gaps: cityStateFlag | startCityState | brak w DTO | brak (nazwane) |
| gaps: hiddenDepositEra | nazwa epoki w tekście hint | brak | brak (nazwane) |

Stała GAPS: 8 pozycji (hex_tooltip_view.rs:376-385), bez zmian.

ZMIANY/COMMIT: rust-port/engine/src/domain/hex_tooltip_view.rs i src-tauri/frontend-v2/src/controller/hexTooltip.ts (same komentarze), 31-evaluator-r6.md, 32-obrona-r6.md. SHA w polu commit odpowiedzi strukturalnej. Brak zmian w gra/, tools/, testach i kodzie wykonywalnym.

TESTY (CARGO_TARGET_DIR=wt-podp/.target, usunięty po bramkach):
- cargo +1.100.1 fmt --check (rust-port/engine): rc 0 (powtórzone po końcowym przełamaniu wiersza komentarza).
- cargo +1.100.1 test --test suite_g01 hex_tooltip: 8 passed, 0 failed.
- cargo +1.100.1 clippy --all-targets -- -D warnings (rust-port/engine): rc 0.
- node tools/i18n/check-new-code-en.mjs --base 89691554c8: rc 0, 0 trafień, 2 ostrzeżenia (literał "brak", :201 i :303).
- node tools/bramki-przed-push.mjs --base 89691554c8: rc 0, szybkie bramki zielone (w tym bridge-contract-engine i frontend-v2-szybkie).
- git diff --check: rc 0.
- Po bramkach zmieniono tylko przełamanie dwóch wierszy komentarza Rust (powtórzone fmt --check i diff --check).
- NIE URUCHOMIONO: długie i tylko-CI bramki (m.in. src-tauri-clippy, engine-testy).

BLOKADY: brak. Uwagi: (a) długie bramki niezmierzone, jak wyżej; (b) stopka commita ma "Co-Authored-By: Claude Sonnet 5.6" zgodnie z instrukcją atrybucji środowiska, zamiast "Claude" z treści zadania.

RUNDY: 6/10

NASTĘPNY KROK: Final Control przed integracją przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

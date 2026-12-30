STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Każdy wpis NIEROZSTRZYGNIĘTY z SPIS.md (979) dostaje werdykt WIDOCZNY / NIEWIDOCZNY / NIE DA SIĘ USTALIĆ z dowodem plik:linia; widoczne trafiają do CZESC-D1, -D2, -D3, -D4, -D6.md; liczby sumują się do 979 (K4).
ZMIANY/COMMIT: allowlista = katalog runu. Zmienione/nowe pliki: `WERDYKTY-R3.md` (nowy: 74 rozstrzygnięcia z grupy `diplomacy.rs` 3268–3981), `CZESC-D6.md` (usunięte 74 wiersze przeniesione do NIEWIDOCZNY, nowy nagłówek liczb), ten raport `18-operator-r3.md`. Pliki R2 (`WERDYKTY-R2.md`, `14-operator-r2.md`, `graf-osiagalnosci-r2.py`) bez zmian jako historia. Zmian kodu, `gra/`, `WERSJE.md`, `SPIS.md`, cudzych sekcji rejestru: brak. Commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-widocznosc`, gałąź `claude-wip/d5-widocznosc`, `git add` konkretnych plików (bez `-A`); SHA w polu `commit`.

KROK 3 DISPATCHU R3 (od strony frontendu), stan:
(a) Wykonane częściowo. Przeszukanie `src-tauri/frontend-v2/src` (295 plików .ts bez testów) po `textContent|innerHTML|title|fillText|innerText`: setki miejsc. Pełna tabela pól DTO -> wstawienie do DOM NIE zrobiona w tej rundzie. Zaobserwowane wzorce: część pól przechodzi przez `t()`/`tx()`/`valueLabel` (klucze i18n), część wstawiana wprost (np. `c.productionName`, `c.metaLine`, `def.nazwa`, `def.kategoria`, `ht.textContent = def.nazwa`, `it.nazwa`, `r.label`, `r.value`).
(b) Wykonane dla jednej grupy (patrz niżej). Pozostałe grupy NIE zrobione.
(c) Zastosowane do grupy diplomacji (74 wpisy), z dowodem negatywnym opisanym niżej.

ROZSTRZYGNIĘTA GRUPA: `engine/src/domain/diplomacy.rs` 3268–3981 (ciało `evaluate_proposal_with_params`, teksty `ProposalEvaluation::reject(...)` i pokrewne), 74 wpisy, dział D6.
- Dowód negatywny (ścieżka wywołań, bez testów): `grep -rnw` po `rust-port/` dla `evaluate_proposal`, `evaluate_proposal_with_params`, `propose`, `ProposalEvaluation`. Produkcyjne trafienia to tylko definicje i wywołania wewnątrz tej samej ścieżki: `diplomacy.rs:3256` (`evaluate_proposal` nie ma wywołania poza sobą), `diplomacy.rs:3260` (wywołanie z `evaluate_proposal`), `diplomacy_truce_flow.rs:163` (`TruceDiplomacy::propose`), `diplomacy_truce_flow.rs:167` (wywołanie z `propose`). Jedyne wywołanie `propose` poza definicją to `rust-port/engine/tests/p6_repin_rozejm_silnik.rs` (test). Brak trafień w `src-tauri/src` i w `frontend-v2/src`.
- Wniosek: łańcuch od komend Tauri do tych stringów kończy się przed produkcją, więc werdykt NIEWIDOCZNY (nie „nie da się ustalić”). Zgodnie z regułą przeciw samooszukiwaniu: to, że nazwa występuje w grafie nazw, nie czyni funkcji widoczną; tu nawet nazwa nie ma wywołania produkcyjnego.
- Zmiana względem R2: 74 wpisy z NIE DA SIĘ USTALIĆ -> NIEWIDOCZNY (szczegóły: `WERDYKTY-R3.md`).

SPRAWDZONE W TEJ RUNDZIE, BEZ ROZSTRZYGNIĘCIA (ślad dla następnej rundy):
- `frontend-v2/src/ui/diplomacyProposalBanner.ts:39` `showDiplomacyProposalBanner(accepted, reason)` wstawia `reason` przez `esc()` bez `t()`. Funkcja jest tylko re-eksportowana (`ui/diplomacyAudience.ts:2505`) i nie ma żadnego wywołania w `frontend-v2/src`. Ujście bez wywołań: to samo nie daje dowodu WIDOCZNY dla żadnego wpisu.
- Pola DTO dla przepływów dyplomacji z `reason` nie znaleziono w `view-model/src` ani w `engine/src/bridge*.rs` / `dto*.rs`.

LICZBY (979 = 0 + 765 + 214; K4 spełnione formalnie):
- WIDOCZNE: 0 (brak łańcucha pola DTO do ekranu EN dla żadnego wpisu).
- NIE DA SIĘ USTALIĆ: 765 (R2: 839 minus 74 przeniesione). Podział: D1 87, D3 40, D4 29, D6 609.
- NIEWIDOCZNY: 214 (R2: 140 plus 74 z tej rundy). D1 37, D4 2, D6 175.
- D2: 0.
- Uwaga o danych: w `WERDYKTY-R2.md` jeden wiersz (`engine/src/domain/mapgen/masks.rs:275`, treść zawiera `|`) psuje parsowanie kolumn; nie jest w grupie R3 i jest liczony w 839 z R2. Do poprawy w generatorze (escape `|`).

TESTY:
- Przeliczenie: skrypt jednorazowy (Python, `-I`) wybrał 74 wiersze z `WERDYKTY-R2.md` po pliku, linii 3268–3981 i dziale D6 (wszystkie 74 spełniły warunki), usunął je z `CZESC-D6.md` (wiersze danych D6: 683 -> 609). Skrypt nie jest zapisany w runie.
- `git diff --check`: do sprawdzenia przed commitem (patrz sekcja poniżej).
- Cargo, npm, testy i build NIE uruchamiane (zmiana wyłącznie dokumentacyjna w katalogu runu; brak kompilacji). Nie tworzono `CARGO_TARGET_DIR`.
- Evaluator: próbka 10 łańcuchów z grupy diplomacji do sprawdzenia (`rust-port/engine/src/domain/diplomacy.rs:3256-3981`, `diplomacy_truce_flow.rs:163-167`, `tests/p6_repin_rozejm_silnik.rs`).

BLOKADY (nierozstrzygnięte, bez BLOCK):
- Krok 3(a)/(b)/(c) dispatchu dla pozostałych 765 wpisów: nie wykonane. Kolejne grupy wg dispatchu: production, society, resource_access, data/units, civilizations; a także reszta `diplomacy.rs` poza zakresem 3268–3981 (np. `default` ok. 1887 i `grant_technology` 2344, `grant_resource_access` 2434; stringi `RESOURCE_ACCESS_TRADE_WITHDRAWN_REASON` 3061).
- Metoda nazwowa R2 pozostaje nadzbiorem (wspólne nazwy łączą elementy); dla każdej nowej grupy trzeba zawęzić łańcuch do ścieżki od konkretnej komendy.
- Otwarta decyzja z SPIS (klient -> D2 „do potwierdzenia”) bez zmian.
- Konflikt atrybucji: dispatch każe `Co-Authored-By: Claude <noreply@anthropic.com>`, reguły sesji każą `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. W commicie użyto wiersza z reguł sesji (zgodnie z R2); wiersz `Claude-Session` jest identyczny w obu.

RUNDY: 3/10
NASTĘPNY KROK: Runda 4 (rundy 1–5 haiku medium): (a) dokończyć tabelę pole DTO -> wstawienie do DOM dla frontend-v2 (zaczynając od `ui/cityListHud.ts`, `ui/cityPanel/k05b-karty.ts`, `ui/cityPanel/k08c-podzial.ts`, `ui/wikiHubHud.ts`, `ui/diplomacyTradeBasket.ts`), z rozróżnieniem t()/tx()/valueLabel; (b) przypisać grupy z 765 (production, society, resource_access, data/units, civilizations) do pól z (a) ścieżką od komend; (c) rozstrzygnąć grupami, bramka po każdej: 0 + 765 + 214 = 979.
DEPLOY/PUSH: NIE WYKONANO

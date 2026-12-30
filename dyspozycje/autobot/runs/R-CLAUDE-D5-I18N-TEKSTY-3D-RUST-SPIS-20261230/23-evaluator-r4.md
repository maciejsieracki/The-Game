# 23 — Evaluator, runda 4

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy. Ocena rundy 4 (commit 07aaa01546e7ef2804dc337402c8d48dfd2e4083).
ZMIANY/COMMIT: Oceniany commit 07aaa01546e7ef2804dc337402c8d48dfd2e4083 (gałąź claude-wip/d5-teksty-3d). Diff względem bazy dbfaf6865a01321d0d68dd3917aaf23a618ec077: 13 plików, wszystkie w katalogu runu (allowlista zachowana). Commit rundy 4 dotyka trzech plików: `SPIS.md`, `buduj-wiersze-r4.py`, `22-operator-r4.md`. Zero zmian w kodzie Rust i w `gra/`. Ocena bez zmian w kodzie i bez commita.
TESTY:
- Świeży worktree na commicie 07aaa01546 (`/tmp/claude-0/s/978716030049/scratchpad/eval-TY-3D-RUST-SPIS-20261230-r4`, usunięty na końcu).
- `python3 -I buduj-wiersze-r4.py` z `rust-port/` (bez `--zapisz`): `MISSING_IN_SCAN` 0, `NEW` 0 (idempotencja), `KLUCZ_RECL` 25, `SCAN_LINES` 1204; `git status` po przebiegu czysty (skrypt nic nie zapisał).
- Liczby niezależnie przeliczone z tabeli SPIS.md: wiersze 1225 (A 199, B 1026), 11 kolumn w każdym wierszu; NIE TEKST GRY 106; tekst 1119; NIEWIDOCZNE OBECNIE 140; NIEROZSTRZYGNIĘTE 979; widoczne potwierdzone 0; format 248; stały 871; klucz: istniejący 250, podciąg 36; web: tak 477 / nie 270 / nieustalony 372; testy: tak 456 / nie 291 / nieustalony 372. Wszystkie zgodne z §Liczby.
- UNIT_MODEL_TABLE: 77 linii z literałami w `renderer/src/models/unit_core/routing.rs` 707–800, wszystkie w SPIS (0 brakujących), wszystkie NIEROZSTRZYGNIĘTE. Wiersze 181–199 zgodne z plikiem (linie 717–794, literały obecne).
- Wiersz 1025: funkcja otaczająca `evaluate_proposal_with_params` (diplomacy.rs:3268) potwierdzona; literał w `diplomacy.rs:3786` potwierdzony (gałąź `else` `"Traktat handlowy zawarty"`); web `gra/src/game/diplomacy-proposals.ts:1557` ma wariant tekstu; wywołanie w `diplomacy_truce_flow.rs:167`.
- Wiersz 1026: funkcja otaczająca `install_body_inputs` (siege_battle_adapter_body.rs:486) potwierdzona; literał :495 potwierdzony; `AdapterError::InvariantViolated` `Display` = `write!(f, "{self:?}")` (siege_battle_adapter.rs:60) potwierdzony; wywołanie w siege_battle_session.rs:975 z `?`.
- Niezależny skan: wszystkie linie niekomentarzowe z polskimi diakrytykami w `renderer/src`, `client/src`, `engine/src` (poza katalogami test) porównane z SPIS. Brakujące (134) to: (a) 50 linii `#[serde(rename)]` z §Wykluczone atrybuty (wszystkie 50 tam wymienione); (b) 12 literałów w modułach `#[cfg(test)]` (bridge.rs:2903, 3498; economy_city_terrain.rs:235–237; playable.rs:4283, 5361, 5503; siege_tactics_blow_env.rs:252–260; siege_tactics_inputs_terrain.rs:690, 698). Wykluczenia są uzasadnione. Brak luk w zakresie diakrytyków.
- Wykluczone logi (playable.rs:2868, 2892 — `eprintln!`) potwierdzone.
- Dział vs. ZADANIA-DZIALOW i DZIALY.md: patrz ustalenie 1.
- `git diff --check` i allowlista: zgodne (commit dotyka wyłącznie katalogu runu).
- Cargo i npm nie uruchamiano: runda nie zmienia kodu. Natywnej aplikacji Tauri nie uruchamiano.
BLOKADY:
1. Ustalenie 1 poniżej: 24 wiersze z błędnym przydziałem działu (D6 zamiast D3). To wada w zakresie tematu (kolumna „dział” jest wynikiem K1 i ma służyć podziałowi zmian na działy).
2. Ustalenie 2 (nit): dowód „odwołań” dla dwóch wierszy wskazuje linie importu, nie wywołania.
3. Zakres bez zmian: kompletność polskich literałów bez diakrytyków spoza zbiorów FW/VOC/lexicon pozostaje otwarta i jest jawnie opisana w §Metoda (OGRANICZENIE). Ta ocena jej nie zamyka i nie traktuje jej jako wady rundy 4.
RUNDY: 4/10
NASTĘPNY KROK: Operator r5 (ten sam TEMAT, ten sam worktree): poprawić ustalenia 1–2 i przeliczyć SPIS przez skrypt (bez ręcznej edycji liczb). Potem Evaluator r5 i Final Control r5.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [ważne, K1 — przydział działu] Dwadzieścia cztery wiersze tabeli B mają dział D6, choć wg podziału działów powinny mieć D3:
   - `engine/src/domain/render_frame.rs` — 20 wierszy (np. SPIS.md wiersze 131, 698–710, 711–714, 979–980 wg numeracji wiersza; plik:linia `render_frame.rs:215`, `:218`, `:311`, `:679`, `:681`, `:751`);
   - `engine/src/domain/dto_bridge.rs` — 4 wiersze (`dto_bridge.rs:85`, `:87`, `:88`, `:89`; wiersze 568, 569, 968, 969).
   Dowód: `dyspozycje/autobot/workflow/DZIALY.md` wiersz D3 = „rust-port/engine/src/** (DTO/most dla 3D)”, a D6 = „rust-port/engine/src/** poza DTO/render (D3)”. W `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` pozycje dotyczące `render_frame.rs` (23, 31, 32, 36, 37, 48, 49, 50, 60) leżą w sekcji „## D3 SILNIK-DTO” (linie 184–264), a nie D6 (linia 419). SPIS §Zakres podaje regułę „`engine/src/domain/**` → D6” bez wyjątku dla DTO/render, więc ten wyjątek został pominięty.
   Oczekiwana poprawka: (a) w §Zakres dopisać wyjątek DTO/render → D3 dla `render_frame.rs` i `dto_bridge.rs` (z odwołaniem do DZIALY.md i ZADANIA-DZIALOW.md); (b) zmienić kolumnę „dział” na D3 dla tych 24 wierszy; (c) zaktualizować mapowanie działów w `buduj-wiersze-r4.py` (wg ścieżki), żeby przeliczenie dawało to samo; (d) przeliczyć §Liczby (dział tekstu) skryptem. Sprawdzić przy tym, czy `engine/src/domain/siege_surrender.rs` (wiersze 130, 788–790) nie wymaga tej samej decyzji — pozostawiam to do decyzji Operatora z uzasadnieniem w tabeli.

2. [nit, K1 — dowód odwołań] Wiersz 1025 (SPIS.md:1353) w kolumnie „łańcuch” podaje jako odwołanie `engine/src/domain/diplomacy_truce_flow.rs:24`. Ta linia to import (`use crate::domain::diplomacy::{... evaluate_proposal_with_params, ...}`), a wywołanie jest w `diplomacy_truce_flow.rs:167`. Wiersz 1026 (SPIS.md:1354) podaje `engine/src/domain/siege_battle_session.rs:52` — to także linia importu (blok `use`); wywołanie jest w `:975`. Oczekiwana poprawka: w obu wierszach wskazać linię wywołania (167 i 975) albo jawnie oznaczyć import jako „import, nie wywołanie”. Stan NIEROZSTRZYGNIĘTE pozostaje poprawny.

## Co zostało sprawdzone i jest zgodne

- Allowlista: diff względem bazy tylko w katalogu runu; commit 07aaa01546 dotyka `SPIS.md`, `buduj-wiersze-r4.py`, `22-operator-r4.md`.
- Liczby §Liczby i kolumny: zgodne z tabelą (patrz TESTY).
- Kompletność względem skanu i diakrytyków: 0 brakujących poza testami i atrybutami serde.
- Rekomputacja działa idempotentnie bez zapisu.
- Dowody dla wierszy 1025 i 1026 (funkcje otaczające, literały, web) potwierdzone; status NIEROZSTRZYGNIĘTE uzasadniony.
- Wykluczenia serde (50 linii): nazwy kluczy danych, które web czyta jako klucze (np. `u['Pieniądz (koszt)']` w `gra/src/ui/cityPanel.ts:7949`), więc są słusznie oznaczone jako dane, nie tekst gry.
- Granice: brak zmian w `gra/`, brak push, brak PR, brak merge.

defenseNeeded: true

# Obrona r3: R-CLAUDE-D6-BADANIA-GRACZA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-BADANIA-GRACZA-20261224 (pozycja 75 D6)
GOAL: Gracz przez komendy silnika wybiera cel badań i układa plan; koniec tury prowadzi jego badania jak web (pin 07d2fbd72); zbadana technologia trafia do stanu, odblokowuje budynki i ulepszenia i przetrwa zapis i odczyt.
ZMIANY/COMMIT:
- Baza rundy: a01d4efaf (Operator r3 i Evaluator r3 na tej gałęzi).
- Commit kodu: eab6fdd74 („D6-75 obrona r3: dokumentacja set_owner_praca_pool wraca nad jej funkcje (zarzut 1)”). Jedyny zmieniony plik: `rust-port/engine/src/domain/playable.rs` (2 linie dokumentacji przeniesione, bez zmiany kodu; `git show --stat eab6fdd74`: 2 insertions, 2 deletions).
- Commit raportu: ten plik, `20-obrona-r3.md`, w commicie następującym po eab6fdd74 (SHA w polu `commit` wyniku orkiestratora).
- Nie dodano plików nieśledzonych `17-final-control-r2.md` i `19-evaluator-r3.md` (należą do Final Control i Evaluatora). Nie zmieniano `gra/`, allowlisty ani innych plików.

## ODPOWIEDZI NA ZARZUTY EVALUATORA R3

1. PRZYJMUJĘ — dokumentacja `P6-WIRE-WAR-R7K7-C` wróciła nad `set_owner_praca_pool`.
   Dowód: `rust-port/engine/src/domain/playable.rs:2683-2685` (po poprawce):
   `/// P6-WIRE-WAR-R7K7-C: ustawia pule Pracy wlasciciela (takze gracza ludzkiego; ...)`,
   `/// Wartosci NaN i nieskonczone sa odrzucane.`,
   `pub fn set_owner_praca_pool(&mut self, owner: u64, value: f64) -> ...` (linia 2685).
   Blok `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (nad `set_research_target`, linia 2634 i dalej) nie zawiera już linii P6. Diff: `git show eab6fdd74` (tylko przesunięcie dwóch linii, kod bez zmian). `git diff --check`: wynik 0.

2. PRZYJMUJĘ — częściowo, z opisanymi wyjątkami. Zarzut dotyczył 38 ostrzeżeń checkera `check-new-code-en` (nieblokujące). Sprawdzono każdą linię ze zbioru. Po wykluczeniu identyfikatora tematu i nazw, które muszą pozostać, nie została w nowych liniach żadna polska wyrazowa nazwa do przetłumaczenia. Poniżej rozkład 38 trafień (liczba przed poprawką i po niej taka sama, 38; poprawka dotyczyła tylko dokumentacji w jednej linii, która nie zawiera „gracz”):

   a) 28 trafień: identyfikator tematu `R-CLAUDE-D6-BADANIA-GRACZA-20261224` w komentarzach (wyjątek opisany w raporcie, nie dopisek i18n-allow: checker ignoruje dopisek w komentarzach, a pełne ID tematu jest wymagane przez proces). Lokalizacje: `bridge.rs:112,116,119,121,124,865,1061,1438`; `playable.rs:922,1648,2094,2636,2643,2649,2655,2665,2672,2679,2897,2971,2978,5872`; `domain/player_research.rs:1`; `tests/p6_badania_gracza.rs:1`; `tests/p6_badania_gracza_bridge.rs:1`; `tests/p6_badania_gracza_replay.rs:1`; `tests/p6_unit_replace_l3_state.rs:358,367`.

   b) 6 trafień: nazwy modułów testowych w generowanym `tests/suites/g04.rs:40-45` (`#[path = "../p6_badania_gracza*.rs"]` i `mod p6_badania_gracza*;`). Nazwy plików zostają zgodnie z istniejącą konwencją plików testowych tego obszaru (`p6_dyplomacja_*`, `p6_zapis_*`, `p6_produkcja_kolejka*`, `p6_ulepszenia_budowa_r1`, wszystkie w `tests/suites/g04.rs`/`g05.rs`). Zmiana nazwy wymagałaby zmiany generatora i ponownego wygenerowania suite, poza zakresem poprawki. Wyjątek opisany tutaj.

   c) 2 trafienia: ścieżki plików w komentarzu i w literale: `tests/p6_badania_gracza_replay.rs:2` (ścieżka do `tests/p6_badania_gracza_vectors/generator.mjs`) i `tests/p6_badania_gracza_replay.rs:15` (`include_str!("p6_badania_gracza_vectors/vectors.json")`). Wyjątek nazwy pliku, jak w b).

   d) 1 trafienie: `rust-port/engine/src/domain/playable.rs:2988`, `self.state.gracz_kiedys_mial_miasto = flag_before;`. Nazwa pola jest istniejąca w bazie (`git grep gracz_kiedys_mial_miasto e5fad4d3f`: `rust-port/engine/src/domain/overlays_view.rs:1047`, `rust-port/client/tests/engine_bridge_renderer.rs:2017`, `dto_bridge.rs:27`). Zmiana nazwy pola dotyka plików spoza tematu, więc zostaje. Wyjątek.

   e) 1 trafienie: `rust-port/engine/src/domain/player_research.rs:17`, w tabeli wierszy pinu: `main.ts :37214-37228 (`graczeSave`, ...)`. To cytat nazwy webowej (funkcja zapisu z pinu 07d2fbd72). Zmiana na angielski zniekształciłaby cytat. Wyjątek.

   Sprawdzenie: po usunięciu z linii dodanych przez temat identyfikatora tematu, nazw plików z (b) i (c), pola z (d) i cytatu z (e), `git diff e5fad4d3f HEAD` nie zawiera już słowa „gracz” w żadnej formie. Checker: `new-code-en: 0 hit(s); 38 warning(s)` (wynik `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD --mode error`, po poprawce 1).

   Uwaga poza zarzutem (dla jawności, nie zmieniono): nowe linie używają nazw mirror z weba, np. `zbadane`, `badana`, `nauka`, `pula`, `koszt`, `epoka` (`domain/player_research.rs`, `tests/p6_badania_gracza_vectors/generator.mjs`). Checker ich nie zgłasza (nie są na liście słów). Istniejący kod ma ten sam wzór, np. `e5fad4d3f:rust-port/engine/src/data/derived.rs:1081` (`pub nauka: f64`), `e5fad4d3f:rust-port/engine/src/data/buildings_tech.rs:50` (`pub nauka: i64`). Nie zmieniano. Jeśli dział wymaga tłumaczenia także nazw mirror, to osobna decyzja, do rozstrzygnięcia przez Final Control.

3. PRZYJMUJĘ — `cargo +1.88.0 check --locked --lib` w src-tauri uruchomiony po zmianach r3 (na eab6fdd74, czyli po wszystkich zmianach kodu tematu).
   Wynik: EXIT 0, `Finished dev profile [unoptimized] target(s) in 3m 01s`, 0 ostrzeżeń (`grep -c "^warning"` na logu = 0), 0 błędów. Składają się też `civ-engine` (rust-port/engine) i `civ-client`. Log: `/tmp/claude-0/s/681008379446/scratchpad/d6-badania-check-tauri-r3.log`.
   Pełny `bramki-przed-push.mjs` i pełny `cargo test` engine nie zostały ponownie uruchomione w tej rundzie: zmiana w eab6fdd74 to przesunięcie dwóch linii komentarza, bez zmiany kodu i zestawu testów. Dowody dla pozostałych kroków są z Operatora r3 (wynik zielony dla testów silnika 5833 passed, 0 failed, EXIT 0, na fb9d2281d; kod nie zmienił się od tamtego czasu poza komentarzem).

## TESTY (na eab6fdd74)

- `cargo +1.88.0 check --locked --lib` (src-tauri, CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0): EXIT 0, 0 ostrzeżeń.
- `cargo +1.100.1 fmt -- --check` (rust-port/engine): EXIT 0.
- `cargo +1.100.1 check --locked --lib` (rust-port/engine): EXIT 0.
- `python3 tests/suites/generate.py --check` (uruchomione w rust-port/engine): `OK: grupy i Cargo.toml zgodne z generatorem`, EXIT 0.
- `python3 -m unittest tests/suites/test_generate.py` (rust-port/engine): OK.
- `git diff --check`: wynik 0 (czysto).
- `node tools/i18n/check-new-code-en.mjs --base e5fad4d3f --head HEAD --mode error`: 0 blokad, 38 ostrzeżeń (bez zmian; patrz odpowiedź 2).
- Katalog `.target` (CARGO_TARGET_DIR) usunięty po bramkach.

## BLOKADY

Brak blokad tematu. Ograniczenia jawne (bez zmian względem Operatora r3): jeden człowiek (`HUMAN_OWNER_ID`), dochód nauki gracza = 0 do D6-17, luki K9 z nagłówka `player_research.rs`.

## NOTATKI

- Plik `17-final-control-r2.md` i `19-evaluator-r3.md` pozostają nieśledzone i nie zostały dodane do commita.
- Zgodnie z dispatchem nie wykonano `git push`, merge, PR, deployu ani zmian w `gra/`. `node_modules` frontendu nie były potrzebne (zmiana w silniku, nie we froncie).

RUNDY: 3/5
NASTĘPNY KROK: Final Control r3 na eab6fdd74 (plus commit raportu), z dowodami z tego raportu; potem integracja orkiestratora. Pytanie do Final Control: wyjątki z odpowiedzi 2 (identyfikator tematu, nazwy plików, pole `gracz_kiedys_mial_miasto`, cytat `graczeSave`) oraz rozstrzygnięcie F1 z c9c00a417.
DEPLOY/PUSH: NIE WYKONANO

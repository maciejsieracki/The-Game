# R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231 — raport Evaluatora, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231
GOAL: pozycje, właściciele i liczba miast-państw w sesji portu = web (pin `07d2fbd72`) na seedach dla 4 typów świata i wszystkich poziomów trudności miast-państw; naprawa tylko przy różnicy.
Oceniany commit: `9567ae8ab6355d1b26341a0405e6086140f5347f` (kod w `ec53268092`), baza `831c6d115e`.

## Werdykt

Wszystkie 4 kryteria: PRAWDA. Nie znalazłem wady wymagającej Obrony. Kod nie był przeze mnie zmieniany ani commitowany.

## Zakres diffu (16 plików, przeczytany)

Wszystko mieści się w allowliście:
- `rust-port/engine/src/domain/playable/first_city.rs` (+6/-2): warunek profilu obronnego przy `typ_city_copy_owners`.
- `rust-port/engine/tests/p6_d4_city_states.rs` i `p6_d4_city_states_vectors/{gen_d4_city_states.mjs,web-city-states.json}`.
- `rust-port/engine/tests/suites/{README.md,g04..g12.rs}`: `generate.py` daje po nich 0 zapisów.
- Dispatch i raport Operatora w katalogu runu.

`gra/`, `Cargo.toml`, `domain/mapgen/` i frontend bez zmian.

## Kryteria końca (zmierzone we własnym worktree)

1. PRAWDA. Wektory wygenerowałem od nowa z `git archive` pinu (`gra/src`, `gra/data`, `esbuild` 0.28.2, `three` 0.169.0): plik jest **bajt w bajt identyczny** z zacommitowanym (120 przypadków, 48 map, 1780 miast, w tym 1260 miast-państw). Macierz to 4 typy świata x 3 trudności gry x {nieustawiona, easy, normal, hard, off} x 2 cywilizacje. Zgodność wejścia (`mapHash`, obie liczby, heks startu) sprawdza test przed porównaniem rozmieszczenia.
2. PRAWDA. Po naprawie 0 różnic (4 x 30 przypadków). Szerszy pomiar `--sweep` powtórzyłem po obu stronach: 376 przypadków, 112 map, 15 cywilizacji, 7475 miast (5875 miast-państw), testy portu 4/4 zielone, czyli 0 różnic. Przyczyna potwierdzona w pinie: `gra/src/main.ts:11135-11137` i `gra/src/game/civ-ai-data.ts` (`civAiProfilMapy`, domyślna trudność `normal`, jak w `is_kopia_typu_obronna`). Obce miasta-państwa idą do kopii bezwarunkowo po obu stronach (`gra/src/game/cluster-start.ts:236`, `start_position.rs:394`).
3. PRAWDA. Odstępstwo „gracz wybiera miejsce pierwszy” i limity kreatora są w `REJESTR-RUST.md` (`origin/claude/rust-sivvrn`, decyzje właściciela 2026-12-23) i nie są liczone jako różnice.
4. PRAWDA. Mutacje na `first_city.rs`, plik za każdym razem przywrócony:

| Mutacja | kontynenty | pangea | wyspy | ziemia |
|---|---|---|---|---|
| cofnięcie naprawy (PRZED) | 12 | 12 | 12 | 12 |
| odwrócona kolejność kandydatów (M1) | 40 | 40 | 40 | 40 |
| próg miasta-państwa jak zwykły w `check_can_found` (M2) | 0 | 0 | 8 | 24 |

PRZED: 48 różnic, wszystkie w `typCityCopyOwners` (asyria 24, babilonia 12, fenicjanie 12), 4 testy czerwone i 1 zielony. Liczby zgodne z raportem Operatora. Mutacji M3–M5 nie powtarzałem.

## Skutki naprawy poza startem

Po raz pierwszy w porcie powstają miasta-państwa obecne tylko w `simplified_diplomacy_owners` (gracz Babilonia, Asyria, Fenicjanie). Przejrzałem w silniku użycia obu zbiorów. Bramki „czy miasto-państwo” biorą sumę zbiorów (`ai_turn_research.rs:402`, `playable.rs:3326`, `render_frame.rs`, `ai_turn_profile.rs`, etykiety właścicieli). Miejsca patrzące tylko na kopie (`ai_owner_list`, `owner_difficulty`, `turn_economy_empirefood.rs:327`, bonusy stolic) odpowiadają zachowaniu weba. W webie nie-kopia jest dla planisty zwykłą AI (`ai.ts`, `isMajorAiOwner = !defensiveCopy`). Regresji nie znalazłem. Przebiegu kolejnych tur dla tych cywilizacji nie porównywałem z webem (poza GOAL).

## Uwagi (nie wymagają Obrony)

1. Test strażniczy macierzy (`p6_d4_city_states.rs`, `city_state_vectors_cover_all_world_types_and_difficulties`) nie sprawdza, że w wektorach są oba profile cywilizacji. Zacommitowane wektory mają oba, a generator opisuje to w `MATRIX`.
2. Sama zmiana argumentu `true` na `false` w wywołaniu `check_can_found` dla własnych miast-państw nie czerwieni testu (5/5 zielone). Próg liczy się też z właścicieli już obecnych w `start_city_state_owners`. Kryterium 4 spełniają inne mutacje.
3. Uwaga 4 Operatora jest nieaktualna: czubek `claude-wip/d4-start-pierwszy` to teraz `45c49a2585`. `git merge-tree` daje konflikty w `tests/suites/README.md` i `g04..g12.rs` (pliki generowane, rozwiązać przez `generate.py`). `first_city.rs` scala się automatycznie. Wyniku scalenia nie kompilowałem ani nie testowałem. Integracja powinna powtórzyć testy po scaleniu.

## ZMIANY/COMMIT

Brak zmian kodu i commitów. Jedyny nowy plik to ten raport (niezacommitowany).

## TESTY (Rust 1.100.1, na `9567ae8ab6`)

| Bramka | Wynik |
|---|---|
| `cargo test --locked --no-fail-fast` (engine) | 53 cele, 6065 passed, 0 failed, 8 ignored |
| `cargo clippy --locked --all-targets -- -D warnings` (engine) | exit 0 |
| `rust-port/client` `cargo test --locked` | 293 passed, 0 failed |
| `rust-port/view-model` `cargo test --locked` | 160 passed, 0 failed |
| `cargo fmt --check` (engine) | czysto |
| `tests/suites/generate.py` / `test_generate.py` | 0 zapisów / exit 0 |
| `git diff --check 831c6d115e..HEAD` | czysto |
| `check-new-code-en.mjs --mode error` | 0 trafień, 1 ostrzeżenie (ID tematu w linii 1 testu) |

## Domknięcie

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Final Control (Obrona nie ma nic do naprawy).
DEPLOY/PUSH: NIE WYKONANO.

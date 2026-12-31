STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; pozostałe rozmiary i typy jak w webie.
ZMIANY/COMMIT: oceniany f97cfd11a7609f8a669f75d65dd0c9e2f9a2c087; Evaluator nie zmieniał kodu i nie commitował (jedyny zapis to ten raport).
RUNDY: 7/10
DEPLOY/PUSH: NIE WYKONANO

## Werdykt

Ustalenie F1 z Final Control rundy 6 (pary 0,75 w brązie i żelazie) jest naprawione. Nie znalazłem wad w zakresie tematu.

## Zakres diffu

Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: 93e2e7736. Pliki mieszczą się w allowliście z dopiskami rund 2, 4, 5 i 6. `git diff --check` kod 0. Commit rundy 7 dotyka reguły limitu, generatora, danych, dwóch testów silnika, komentarzy w teście frontendu i harnessie oraz raportów.

## Pomiar niezależny (tymczasowa sonda przez most, z prawdziwym rosterem; usunięta)

3 epoki x 2 rozmiary x 2 typy x ląd 0..100 x wszystkie oferowane pary: 8000 par, 0 poniżej 0,90 (przeliczone osobnym skryptem z CSV, gen=2). `civTypesEffective` równe wybranej liczbie dla każdej opcji z menu.

Pary bez pomiaru (reguła 4): (4,5) Malenki i (5,6) Mały, razem 18 komórek. Zastępcze udziały są zgodne z listą z raportu Operatora rundy 7.

Tabela stara i nowa (28 wierszy): zmienione `civ_max` tylko Malenki kontynenty 20% (4 -> 3) i Mały kontynenty 20% (brak -> 6); `city_states_max` dla dotychczasowych kluczy, `measurement` i `reference_menu_stone` bez zmian.

## Kryteria końca

1. PRAWDA. `generate.py --check`: aktualne; testy zgodności z CSV i tabelą zielone, mutacja progu je czerwieni.
2. PRAWDA. Regułę liczy silnik; pole `new_game_limits` jest opcjonalne; test żądania bez pola zielony.
3. PRAWDA. `d4_limits_every_offered_pair_has_margin` obejmuje trzy epoki; mój pomiar przez most to potwierdza.
4. PRAWDA. Test menu poza pomiarem zielony w pełnym `cargo test`.
5. PRAWDA. `main.newgame-limits.test.mjs` zielony w pełnym przebiegu `*.test.mjs`.
6. PRAWDA. `run-newgame-rust-path.mjs --pin-dir <git archive 07d2fbd72 gra>`: exit 0, 33 przypadki, 0 niespełnionych (atrapa silnika, nie natywna aplikacja).
7. PRAWDA. `run-newgame-current.mjs --no-png`: oczekiwane=133, known_bug=6, nieoczekiwane=0, nieaktualne=0.
8. PRAWDA. Mutacje na `suite_g04 d4_limits new_game_limits` (10 testów), pliki przywrócone kopią (`cmp` zgodne):
   - próg 0,90 -> 0,50: 5 czerwonych;
   - limit miast-państw bez zależności od liczby cywilizacji: 4 czerwone;
   - suma menu tylko z epoki kamienia: 5 czerwonych;
   - `value_under_cap` bez obniżania: 3 czerwone.

## TESTY (RUSTUP_TOOLCHAIN=1.100.1, własny worktree)

- `cargo test --locked`: kod 0; 53 wiersze `test result`; 5876 passed, 0 failed, 8 ignored (zgodne z raportem Operatora).
- `cargo clippy --locked --all-targets -- -D warnings`: 0. `cargo fmt --check`: 0.
- `tests/suites/generate.py --check`: zgodne.
- Frontend: `npm ci`, `npm run check` 0, `npm run typecheck` 0; `*.test.mjs`: 831 testów, 826 pass, 0 fail, 5 skipped.
- KOD-EN (flagi z dispatchu): 0 trafień, 28 ostrzeżeń nieblokujących.
- Nie uruchomiono: `bramki-przed-push --pelne` (należy do kierownika), natywna aplikacja Tauri (zakaz).

## Uwagi (nie wymagają Obrony)

1. Integracja: scalenie f97cfd11a z aktualnym `origin/rust-port-wip/civ3-claude-20261220` (8634842ed) ma konflikty w `rust-port/engine/src/domain/mod.rs` (dwa sąsiednie wpisy `pub mod negotiation_prune;` i `pub mod new_game_limits;`, zostawić oba) oraz w `tests/suites/README.md` i `g04.rs`-`g12.rs` (przegenerować `tests/suites/generate.py`). Po scaleniu potrzebne ponowne bramki silnika.
2. Zmiana epoki przy włączonych limitach nie ma osobnego testu frontendu. Sprawdzona tylko lekturą: kliknięcie epoki woła `render()`, a pętla migawek w `newGameFlow.ts` pyta silnik ponownie, gdy liczba cywilizacji zmieni się po synchronizacji menu.

BLOKADY: brak
NASTĘPNY KROK: Final Control rundy 7, potem integracja (z rozwiązaniem konfliktów z uwagi 1).

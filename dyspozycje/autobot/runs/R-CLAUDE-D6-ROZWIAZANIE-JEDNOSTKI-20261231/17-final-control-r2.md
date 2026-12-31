# FINAL CONTROL r2: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 (pozycja 77 D6)
GOAL: gracz rozwiązuje własną jednostkę komendą mostu; ludzie i surowce werbunku wracają do puli państwa, bez zwrotu Pieniądza (web `disbandPlayerUnit`, `gra/src/main.ts:7327-7388` @ 07d2fbd72).
ZMIANY/COMMIT: stan zmierzony na 6f23e86487 (gałąź claude-wip/d6-rozwiazanie). FC nie commituje. Merge-base z bazą 1e338101cb zgodny. Zakres zmian (`git diff 1e338101cb HEAD`), wszystko w allowliście:
- rust-port/engine/src/bridge.rs (komenda `DisbandUnit`, adaptery Civ i Mock, `MockEngineAdapter::from_game`)
- rust-port/engine/src/domain/mod.rs (`pub mod unit_disband`)
- rust-port/engine/src/domain/playable.rs (`disband_unit` z guardem bitwy oblężenia)
- rust-port/engine/src/domain/unit_disband/mod.rs (nowy moduł, 383 linie)
- rust-port/engine/tests/p6_rozwiazanie_disband.rs (nowy)
- rust-port/engine/tests/bridge_contract.rs (dopisek allowlisty)
- rust-port/engine/tests/suites/{README.md,g09.rs,g10.rs,g11.rs,g12.rs} (wygenerowane; `generate.py --check` OK)
- src-tauri/frontend-v2/src/controller/bridgeTypes.ts i bridgeTypes.typetest.ts
- dyspozycje/autobot/runs/R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231/** (raporty)
Poza allowlistą: brak. Nie dotknięto gra/, renderera, mapgen, Cargo.toml, client. Od 7775d456c6 do 6f23e86487 zmieniono tylko unit_disband/mod.rs (zmiana nazwy zmiennej, komentarz, linie odniesień), playable.rs (komentarz), p6_rozwiazanie_disband.rs (asercje), raporty.

## Pomiary K1-K4 (kryteria z dispatchu i dopisków; dopiski nie dodają kryteriów)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: tabela skutków webu z liniami; każdy skutek odwzorowany albo jawna luka | Web `disbandPlayerUnit` = `main.ts:7327-7388` (zmierzone: funkcja kończy się w linii 7388). Skutki i pokrycie: zwrot manpower (7337-7338) → `refund_unit_manpower` mod.rs:88-110 TAK; zwrot surowców 100% (7340-7345, `disbandStockRefundCredit`) → jawna luka mod.rs:15-17, D6-107; splice z `units` (7349) → mod.rs:65 TAK; zakończenie oblężenia (7350-7360) → `end_siege_if_unattended` mod.rs:131-165 TAK, z luką fallbacku `siegeBesiegerByCity` (mod.rs:19); sync garnizonu (7362) → jawna luka mod.rs:18; odznaczenie selekcji i planned march (7367-7370) → mod.rs:61-64 TAK; odmowy (7329, 7333: brak / nie własna) → mod.rs:42-49 TAK (`UnitNotFound` / `UnitNotOwned`); odświeżenie UI/mgły/HUD → jawnie poza silnikiem mod.rs:24. Dodatek portu bez odpowiednika w webie (guard bitwy oblężenia) jawnie opisany mod.rs:20-23 i playable.rs:2307-2311. | spełnione (każdy skutek odwzorowany albo jawna luka; zwrot surowców niespełniony jako luka jawna, patrz zarzut 1) |
| K2: test przez komendę mostu; cudza lub nieistniejąca jednostka = odmowa z kodem, stan bez zmian | `cargo +1.100.1 test --locked --no-fail-fast` w rust-port/engine: testy `own_unit_is_removed_and_the_rest_of_the_state_is_kept`, `foreign_unit_is_refused_and_the_state_is_unchanged`, `unknown_unit_is_refused_and_the_state_is_unchanged`, `bridge_adapters_refuse_a_foreign_unit_and_keep_the_state`, `bridge_adapters_share_the_disband_contract`: wszystkie ok. | spełnione |
| K3: zapis i odczyt po rozwiązaniu daje ten sam stan | `disbanded_state_survives_a_save_and_load_round_trip` (asercja `loaded == saved`): ok | spełnione |
| K4: bridge_contract i typy frontu zgodne | `every_command_serializes_with_its_wire_kind_and_round_trips` ok; liczba wariantów `EngineCommand` (zliczone w bridge.rs) = 40 = `COMMAND_KINDS` (40); `RUST_COMMAND_KINDS` w bridgeTypes.typetest.ts = 27 = `_TwentySevenKinds` (27), zliczone statycznie. Typecheck frontu (tsc) NIE uruchomiony w tej rundzie (brak node_modules w worktree; patrz sekcja niemierzone). | spełnione (testy Rust i zliczenie statyczne) |

Kryteria niemierzone w tej rundzie (wymienione osobno):
- Typecheck frontu (tsc), harness i18n, testy node frontu (`bramki-przed-push.mjs` z frontendem): nie uruchomione, bo brak `npm ci` w worktree. Powód: pominięto celowo, ponieważ w zakresie 7775d456c6..6f23e86487 nie ma zmian w src-tauri, rust-port/client, gra, tools (zmierzone: `git diff --stat 7775d456c6 6f23e86487` w worktree pokazuje tylko raporty i trzy pliki rust-port/engine). Wynik zielony z 7775d456c6 dotyczy więc tej samej treści frontu.
- Testy klienta (`cargo test` w rust-port/client): nie powtórzone w tej rundzie. Powód: jak wyżej, klient nie zmieniony od 7775d456c6; engine zmieniony tylko w nazwach, komentarzach i asercjach testowych, bez zmiany API.

## Bramki zmierzone (6f23e86487)
- `cargo +1.100.1 test --locked --no-fail-fast` (rust-port/engine, CARGO_INCREMENTAL=0, CARGO_PROFILE_*_DEBUG=0): EXIT 0; 4663 passed, 0 failed, 48 binariów `test result: ok`. Pełny test engine z zarzutu „zweryfikuj” jest więc wykonany.
- `cargo +1.100.1 clippy --locked -p civ-engine --all-targets -- -D warnings`: EXIT 0.
- `cargo +1.100.1 fmt --check` (engine): EXIT 0.
- `python3 rust-port/engine/tests/suites/generate.py --check`: OK (grupy i Cargo.toml zgodne z generatorem).
- `git diff --check 1e338101cb HEAD`: czysto.
- `node tools/i18n/check-new-code-en.mjs --base 1e338101cb`: 0 trafień, exit 0; 6 ostrzeżeń, niebloczących. Ostrzeżenia dotyczą słowa „JEDNOSTK” w identyfikatorze tematu R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231 w komentarzach (fałszywy alarm wzorca, nie polski tekst). Polskich znaków diakrytycznych w dodanym kodzie nie ma (jedyny trafiony wiersz to nagłówek tabeli w README suites, dokument, nie kod).
- Usunięto katalog `.target` tematu i tymczasowy worktree FC (`git worktree remove --force`).

## Zarzuty, rozstrzygnięte

1. Zwrot surowców werbunku niezrealizowany (port nie zapisuje stockPaid): ODDAL jako powód FAIL, z uwagą.
   - Teza zarzutu prawdziwa: web zapisuje `stockPaid` przy werbunku/zakupie (`gra/src/main.ts:8127`, `:18262`, `:39855`), port nie (`rust-port/engine/src/domain/ai_turn_purchase.rs:26`: „stockPaid bookkeeping … is not ported”). Bez śladu zwrot = 0, więc cel „100% surowców” nie jest spełniony w tym temacie.
   - Luka jest jawna (mod.rs:15-17, dopisek rundy 1 i 2), a jej naprawa wymaga zmian poza allowlistą tematu (werbunek / ai_turn_purchase; zależność D6-29).
   - Wpis rejestru istnieje: `origin/rust-port-wip/civ3-claude-20261220:dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`, linia 617, w sekcji „D6 ROZGRYWKA”: „107. ROZWIAZANIE-ZWROT-SUROWCOW … po D6-29”. Pozycja 107 w linii 454 to inny temat (BRAMKI-OPISY-NIEAKTUALNE), więc nie ma kolizji numeru. W liście zadań jest też D6-107 (#134).
   - Uwaga dla orkiestratora: GOAL tematu jest częściowy. Integracja powinna zapisać to w rejestrze jako część zależnościową, a nie jako zamknięte 100%.

2. Guard `ensure_no_siege_battle` (refuse_during_siege_battle) nie istnieje w webie: ODDAL (udokumentowane ograniczenie portu, z uwagą).
   - Teza prawdziwa: web `disbandPlayerUnit` (7327-7388) nie ma guardu bitwy. Port zwraca `SiegeBattleInProgress` (playable.rs:2307-2311, mod.rs:74-84).
   - Uzasadnienie techniczne sprawdzone: `ActiveSiegeBattle` trzyma `anchor_unit_id` (`rust-port/engine/src/domain/siege_battle_apply.rs:491`, `:611`). Usunięcie jednostki w trakcie bitwy zostawiłoby bitwę z nieistniejącym kotwicą. Inne komendy mapy w playable.rs (np. ok. :2389) też są bramkowane tym samym błędem.
   - Odmowa jest przetestowana: `disband_refused_during_siege_battle_leaves_state_unchanged` ok.
   - Zastrzeżenie: to świadoma rozbieżność z webem, a nie parytet. Akceptacja działu nie jest decyzją właściciela. Orkiestrator powinien odnotować ją w rejestrze jako rozbieżność od webu. Nie blokuje integracji.

## Ustalenia do naprawy przed integracją
Brak. Żadnego ustalenia nie trzeba naprawiać w tej rundzie. Uwagi: GOAL częściowy (zarzut 1, zapis w rejestrze po stronie orkiestratora); guard bitwy to świadoma rozbieżność od webu (zarzut 2, do odnotowania).

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false. Kryteria K1-K4 spełnione. Bramki Rust (test pełny, clippy, fmt, generator, diff-check, i18n) zielone na 6f23e86487. Niemierzone: typecheck frontu i testy klienta (bez zmian w tych ścieżkach od 7775d456c6).

RUNDY: 2/10. Ostatni werdykt: operator/evaluator r2 → obrona r2 → FC r2 PASS-WITH-NOTES.
NASTĘPNY KROK: integracja przez orkiestratora po odnotowaniu w rejestrze luk D6-107 (zwrot surowców) i rozbieżności guardu bitwy. Bez deployu i bez pusha.
DEPLOY/PUSH: NIE WYKONANO

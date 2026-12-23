# 10-operator-r1 — R-CLAUDE-D5-CI-TESTY-WOLNE-20261223

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-TESTY-WOLNE-20261223
GOAL: Oba testy (p6_8i_pick, p6_k5loop_wiring_a_pin) wykonują się wyraźnie krócej, z tym samym pokryciem, bez #[ignore]; p6_8i_pick poniżej 60 s i ≥2× szybciej niż PRZED.

ZMIANY/COMMIT:
- Allowlista: `rust-port/engine/tests/p6_8i_pick.rs` (zmieniony), `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-TESTY-WOLNE-20261223/10-operator-r1.md` (ten raport).
- Zmiana: pętla scenariuszy w `pick_auto_improvements_matches_pinned_web_vectors` liczy scenariusze na wątkach (`std::thread::scope`, licznik atomowy), wyniki składane w kolejności indeksów; logika porównania wyniesiona do `check_scenario` bez zmiany asercji. Brak zmian w `src/**`, `Cargo.toml`, `p6_k5loop_wiring_a_pin.rs` i wektorach.
- Commit: patrz sekcja końcowa (SHA w wyniku StructuredOutput).

TESTY:

PRZED (worktree baza db191645b, bez zmian kodu; 4 rdzenie, wspólne z innymi tematami — load 2-5):
- p6_8i_pick: wall 83.68 s / CPU 83.59 s (run 1); wall 89.41 s / CPU 89.16 s (run 2). Pojedynczy `pick_auto_improvements_matches_pinned_web_vectors`: 93.95 s (CPU 93.09 s). Pozostałe 4 testy < 0.4 s.
  Wąskie gardło (pomiar, nie domysł): instrumentacja czasu w `check`-pętli: wywołania silnika `run_scenario` = 89.95 s z 90.24 s całości, 5128 scenariuszy; czas w harnessie testu pomijalny.
- p6_k5loop_wiring_a_pin (19 testów): wall 71.07 s / CPU 166.14 s (run 1); wall 88.44 s / CPU 178.28 s (run 2). Czasy pojedynczych testów: `predkosc_bitwy_wektory_pinu_bajt_w_bajt` 47.03 s; `zmiana_predkosci_w_trakcie_mutanty_sterownika_daja_fail` 35.05 s; `zmiana_predkosci_w_trakcie_klasy_raf_mutanty_sterownika_daja_fail` 16.09 s; `kolejnosc_trafienia_wiezy_w_klatce_wektory_pinu_bajt_w_bajt` 12.61 s; pozostałe ≤ 10 s. Parsowanie `vectors()` (instrumentacja): 0.012 s — nie jest wąskim gardłem. Sumaryczny CPU ≈ 166 s to czas symulacji silnika w testach (pomiar, nie profil wewnątrz silnika).
- CI (odczyt, `gh run view 51204577778 --log`, commit f668ff23, który ma już `[profile.dev] opt-level=1`): Linux/Public: p6_8i_pick 66.57 s, p6_k5loop_wiring_a_pin 62.96 s; Windows: p6_8i_pick 81.72 s, p6_k5loop_wiring_a_pin 63.10 s.

PO (ten sam worktree, zmieniony tylko `p6_8i_pick.rs`; k5loop bez zmian):
- p6_8i_pick: wall 38.40 s / CPU 96.85 s (run 1); wall 37.53 s / CPU 90.64 s (run 2). Pomiar kontrolny w pętli mutacyjnej (baseline, ten sam kod): wall 31.39 s / CPU 86.29 s. Wall spadł 2.2–3.0× względem PRZED; CPU bez zmian (86–97 s vs 84–94 s). Zysk pochodzi z równoległości, nie z mniejszej pracy — na CI (4 rdzenie, wspólne z innymi jobami) może być mniejszy.
- p6_k5loop_wiring_a_pin (bez zmian kodu, pomiar pod load ~5): wall 90.55 s / CPU 164.29 s, 19 passed.

K1 (PRZED): spełnione — czasy wall i CPU, ≥2 przebiegi, wąskie gardło p6_8i_pick zmierzone instrumentacją (engine 99.7%); k5loop wskazany per test.

K2 (PO):
- p6_8i_pick: SPEŁNIONE — wall 31–38 s < 60 s; ≥2× względem PRZED (wall 83.7/89.4 s i 93.9 s pojedynczo).
- p6_k5loop_wiring_a_pin: NIESPEŁNIONE i nieosiągalne testowo bez zmiany silnika lub progu. Dolna granica wall na 4 rdzeniach przy CPU 164–178 s wynosi ok. 41–45 s, a cel 2× to ok. 35 s (przy PRZED 71 s) lub ok. 31 s (przy CI 63 s). Nawet idealna równoległość testów nie daje 2×. Przyczyna leży w czasie symulacji w `src/**` (kandydat: stepping `SiegeBattleSession` / `siege_tactics_loop::frame_raf`, używany przez `predkosc_bitwy_wektory_pinu_bajt_w_bajt` i testy mutantów); nie profilowałem wnętrza silnika (poza allowlistą). Brak zgody na zmianę `src/**` w tym temacie.

K3 (pokrycie):
- p6_8i_pick: liczba testów 5 → 5; `assert` 30 → 30; `#[ignore]` 0. Programowo: zbiór przetworzonych scenariuszy (linie `P6_8I_DUMP=` z `got`/`want`, posortowane) identyczny PRZED i PO: 5128 scenariuszy, 3570 z niepustymi oczekiwanymi pikami; `cmp` bez różnic.
- p6_k5loop_wiring_a_pin: plik nietknięty (19 testów, bez zmian).

K4 (nietautologiczność; mutacje w `src/domain/auto_improvements.rs`, cofane przez kopię pliku):
- M1: `JEDEN_NA_ILU_OBYWATELI` 10.0 → 11.0: test CZERWONY PRZED (4 passed, 1 failed) i PO (4 passed, 1 failed).
- M2: `AUTO_ULEPSZENIA_PRACA_RESERVE` 30.0 → 31.0: test CZERWONY PRZED i PO (4 passed, 1 failed).
- Po mutacjach: `git diff -- rust-port/engine/src` pusty; plik testu przywrócony (cmp OK).

K5 (bramki zmienionego targetu):
- `rustfmt --check --edition 2021 tests/p6_8i_pick.rs`: OK.
- `cargo clippy --locked --test p6_8i_pick -- -D warnings`: rc 0.
- Testy zielone lokalnie: p6_8i_pick 5 passed (PO); p6_k5loop_wiring_a_pin 19 passed (PO).
- `git diff --check`: OK.
- Brak uruchomienia pełnego „All engine targets” (zgodnie z dispatchem). Test `edge_tax_for_work_amount_bitexact` nie dotyczy tematu.

BLOKADY:
- K2 dla `p6_k5loop_wiring_a_pin` — wymaga decyzji właściciela: (a) zgoda na prace wydajnościowe w `rust-port/engine/src/**` (poza allowlistą tematu; kandydat: stepping SiegeBattleSession/frame_raf), albo (b) zmiana progu dla tego targetu. Bez tego temat nie spełnia K2 w całości.
- Rozbieżność attribution: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`; obowiązująca instrukcja sesji nakazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` — zastosowano wersję sesji.

RUNDY: 1/5 (ostatni werdykt: brak — pierwsza runda; decyzja wymagana: K2 k5loop)

NASTĘPNY KROK: Evaluator (R-CLAUDE-D5-CI-TESTY-WOLNE-20261223, runda 1) weryfikuje pomiary i mutacje; właściciel rozstrzyga K2 dla p6_k5loop_wiring_a_pin (zgoda na zmianę silnika albo zmiana progu) — do tego czasu DECISION_REQUIRED.

DEPLOY/PUSH: NIE WYKONANO

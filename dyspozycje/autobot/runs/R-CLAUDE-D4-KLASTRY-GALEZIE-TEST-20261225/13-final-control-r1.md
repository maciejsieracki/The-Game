STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225
GOAL: Każda osiągalna gałąź wyboru środka klastra gracza ma wektor z uruchomionego pinu, zgodny w porcie, a zepsucie tej gałęzi czerwieni test.
ZMIANY/COMMIT: stan 6186fd9be9c59aa7ebdc4dede8bc9af21fd14949; bez zmian w src/ i gra/. Final Control nie zmieniał kodu i nie commitował.

## Orzeczenie per zarzut

1. NAPRAW, wykonane w 89ce76ec7; nic nie zostało do poprawy.
   - Zarzut był słuszny. Przypadki `quarters-move-center` i `quarters-move-capital` mają `states: 0`, więc lista `pendingStateSlots` jest w nich pusta przed blokiem web clusters.ts:3450-3454 i po nim.
   - Gałąź jest osiągalna: w moim przebiegu `--fuzz` (5270 map) znacznik `klastry.quarterMovesPlayerStates` zapalił się 20 razy, w tym dla 50162, 50175, 50287, 51307 i 200434.
   - Poprawka jest w repo: przypadki 50175 (1 miasto-państwo) i 50162 (2), osobny znacznik w generatorze i w `BRANCHES`. Znacznik zapala się tylko przy faktycznej zmianie listy.
   - Mutacja: pominięcie `if relocate_ki == 0` (cluster_layout.rs:2643) czerwieni test na obu nowych przypadkach. 50175: port [[19,25]], web [[19,24]]. 50162: port [[13,26],[17,19]], web [[26,14],[31,9]]. Bez mutacji 4/4 zielone.

## Kryteria końca (K1), zmierzone na 6186fd9be

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Lista gałęzi web z odpowiednikiem w porcie i oznaczeniem | Lista odtworzona niezależnie z pinu (`git show 07d2fbd72:gra/src/map/clusters.ts`), znaczników generatora i nagłówka testu; tabela niżej. `grep pickPlayerClusterCenter(`: definicja i 4 wywołania (:1263, :2584, :2660, :3788), wszystkie ujęte | spełnione (zastrzeżenie niżej) |
| 2. Konfiguracja dla każdej niepokrytej gałęzi albo dowód nieosiągalności | `gen_cluster_center_branches.mjs --write` ze świeżego `git archive` pinu: 25 + 5 + 3 przypadki, `cmp` z plikiem w repo: identyczne co do bajtu. `--fuzz` 5270 map: żaden znacznik gałęzi nieosiągalnych się nie zapalił; uzasadnienia sprawdzone w kodzie pinu | spełnione |
| 3. Port zgodny: środek, losowania, dalszy układ | `cargo test --locked --test suite_g04 p6_d4_cluster_center`: 4 passed, 0 failed. Test porównuje heks i liczbę losowań każdego wywołania oraz pełny układ klastrów | spełnione |
| 4. Nowy test tests/p6_d4_cluster_center_branches.rs | Plik istnieje, jest w suites/g04.rs:70-71, 4 testy, bez `#[ignore]` | spełnione |
| 5. Trzy mutacje z poz. 29 i mutacja każdej nowo pokrytej gałęzi | Łatka mutacji w moim worktree plus własna mutacja bloku miast-państw: 31 z 31 mutacji gałęzi osiągalnych czerwieni test. Trzy z poz. 29: `fallback-no-mass-gate`, `skip-strict`, `forced-no-capital`, wszystkie FAILED. Przeżyły 3 mutacje gałęzi nieosiągalnych (`U-...`), co dispatch dopuszcza. Zmiany cofnięte, `git status` pusty | spełnione |
| 6. Zielone p6_d4_player_cluster, p6_d4_start_hex, p6_d4_genopts_session | Pełny `cargo test --locked --test suite_g04`: 331 passed, 0 failed, 4 ignored (wszystkie w p6_d4_civ_capacity, spoza tematu); trzy moduły są w tym suite | spełnione |
| Dopisek: brak mutacji próbnych w src/ i testach | `git diff e5fad4d3f 6186fd9be -- rust-port/engine/src rust-port/engine/Cargo.toml`: pusty | spełnione |
| Dopisek: zakres wobec wip e5fad4d3f = allowlista | `git merge-base`: e5fad4d3f. `git diff --stat`: 17 plików, wyłącznie nowy test, jego wektory, tests/suites/** i katalog runu | spełnione |
| Bramka: suite z p6_m00_skeleton, suite_guard | suite_g06: 330 passed, 0 failed; suite_guard: 7 passed, 0 failed | spełnione |
| Bramka: generate.py | `python3 tests/suites/generate.py`: zapisano 0 plików, `git status` pusty | spełnione |
| Bramka: fmt, clippy, diff --check | `cargo fmt --check`: 0; `cargo clippy --locked --all-targets -- -D warnings`: 0; `git diff --check`: 0 | spełnione |
| Bramka: KOD-EN | `check-new-code-en.mjs` z dispatchu: 0 trafień, 1 nieblokujące ostrzeżenie (pole `.miasta` istniejącej struktury) | spełnione |
| Bramka: nowy test do 90 s | 0,35 s (toolchain 1.100.1, profil test) | spełnione |

Nie zmierzono:
- Oznaczenie „pokryta dziś / niepokryta”, czyli stan sprzed tematu, w kryterium 1. Mutacji nie puszczałem na starym teście p6_d4_player_cluster (ponad 60 s na przebieg). Przyjąłem z dispatchu, że trzy mutacje z poz. 29 wcześniej przeżywały. Nie sprawdzałem też samej listy w raporcie Operatora, bo katalogu raportów nie czytam.
- Pełny przebieg `--pelne`: według dispatchu robi go kierownik.

## Gałęzie (stan na 6186fd9be)

| Web clusters.ts | Port | Stan |
|---|---|---|
| :762 strict: jeden kandydat, remis | cluster_mass.rs:1678-1683 | pokryta |
| :769-779 lista awaryjna: odrzuca bramka masy, odrzuca bramka morza, brak heksu | cluster_mass.rs:1685-1701 | pokryta |
| :779 lista awaryjna z heksem | cluster_mass.rs:1701 | nieosiągalna: te same bramki co strict |
| :1263 heks albo brak | cluster_mass.rs:2454-2466 | pokryta |
| Indeks 0 dla innego typu, fazy 1, 2, 5, 5b | cluster_mass.rs:2478, 2528, 2638, 2668 | pokryta |
| Wyrównanie i ćwiartki przesuwają środek gracza | cluster_mass.rs:2128, 2242 | pokryta |
| :2584 brak heksu; z heksem tylko w wywołaniu bezpośrednim | cluster_layout.rs:1435 | pokryta |
| :2660 brak heksu | cluster_layout.rs:1564 | pokryta |
| :2661 z heksem | cluster_layout.rs:1576 | nieosiągalna: :2584 wybrało z tych samych danych, a bramka gracza zawiera bramkę lądu |
| Ponowienia układu gracza: region, masa, brak innego środka, 5 prób | cluster_layout.rs:1645 | pokryta |
| :3615 dopełnianie przy pustej liście środków | cluster_compute.rs:613 | nieosiągalna: faza 5b wcześniej stawia środek |
| :3784-3798 układ gotowy, forced z heksem, forced bez heksu | cluster_compute.rs:775-791 | pokryta |
| resolvePlayerCapitalPos: heks albo brak | cluster_compute.rs:794 | pokryta |
| :3859 naprawa morza bez heksu | cluster_compute.rs:826 | pokryta |
| :3859 naprawa morza z heksem | cluster_compute.rs:826 | nieosiągalna: działa tylko, gdy żaden heks nie przechodzi bramek |
| :3907 separacja stolicy gracza | cluster_compute.rs:891 | nieosiągalna: brak wcześniejszych stolic |
| :3938 przepakowanie dodaje stolicę | cluster_compute.rs:925 | pokryta |
| :2808, :3163 naprawy separacji | cluster_layout.rs:1861 (stolice), :2265 (bryły) | nieosiągalna dla gracza: przesuwany jest późniejszy klaster z pary |
| :3446-3454 ćwiartki przesuwają gotowy klaster gracza, także z miastami-państwami | cluster_layout.rs:2643 | pokryta (zarzut 1) |

TESTY: suite_g04 331/0, suite_g06 330/0, suite_guard 7/0, fmt 0, clippy 0, KOD-EN 0 trafień, wektory identyczne z pinem.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

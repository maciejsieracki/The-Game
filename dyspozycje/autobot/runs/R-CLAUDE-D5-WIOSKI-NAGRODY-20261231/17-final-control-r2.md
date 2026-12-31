STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
ZMIANY/COMMIT: stan 2b4b7b7adcf5957973079d77f969c0c98c4caf9b (gałąź claude-wip/d5-wioski). Baza diffu 8a8d6d0ba064538c280a1f88dde17408de6b234c, merge-base z origin/rust-port-wip/civ3-claude-20261220 = 8a8d6d0ba0. Zakres zmian = allowlista: 9 plików, wszystkie w rust-port/engine/tests/** (suites/g06.rs, village_rewards_web_vectors.rs, gen.mjs, vectors.json) i w katalogu runu. Poza allowlistą: brak. Kod src/ i gra/ nietknięte. Świeży worktree FC (detached, 2b4b7b7) usunięty, katalog CARGO_TARGET_DIR usunięty.
RUNDY: 2/10 (FC r2)

## Odpowiedzi na zarzuty (weryfikacja na stanie 2b4b7b7)

1. K1 / GOAL (wejście AI i człowieka bez wektora) — DO DECYZJI CZŁOWIEKA.
   Pomiar: kotwice G1-G10 istnieją w vectors.json (10 wpisów, linie 31862, 31917, 31804, 31643, 42537, 43693, 43644, 44148, 44139, 200). Każda linia zgadza się z pinem 07d2fbd72 (git show, sed). Kotwica sprawdza tylko dryf pinu, nie zachowanie gałęzi. Mutacja G7 (43644 -> 43645) w vectors.json: `cargo +1.100.1 test --locked --test suite_g06 web_branch_anchors` -> FAILED, EXIT 101 ("G7: pinned line"); plik przywrócony, cmp OK.
   Ocena: odpowiedź jest zgodna z kodem i uczciwa (operator sam pisze, że K1 w sensie zachowania dla G1-G9 nie jest spełnione). Kryterium GOAL „wejście AI i człowieka” ma wektor tylko dla kotwic tekstowych, więc jako kryterium nie jest spełnione. Zgodnie z procedurą dispatchu („jeśli to za mało, K1 zostaje FAIL i zakres zmienia orkiestrator”) rozstrzyga orkiestrator: (a) przyjąć kotwice jako zakres K1 i zmienić kryterium, albo (b) poszerzyć allowlistę o wyciągnięcie logiki main.ts (wymaga zmiany w gra/, poza tematem).

2. Niespójna lista luk K1 — ODDAL w części nagłówka.
   Nagłówek village_rewards_web_vectors.rs (linie 24-44) i gen.mjs (webAnchors) wymieniają tę samą listę G1-G10 z plik:linia; G9 (main.ts:44139) jest w obu. Części raportowej (tabela w 10-operator-r1.md) nie weryfikuję: katalog raportów jest poza zakresem tej rundy FC.

3. Nit: rustfmt 1.100.1 — ODDAL (zapisane jawnie).
   Pomiar: /root/.rustup/toolchains/1.100.1-x86_64-unknown-linux-gnu/bin/rustfmt --version -> rustfmt 1.11.0-stable (20ddd01716). `rustfmt --edition 2021 --check tests/village_rewards_web_vectors.rs` -> EXIT 0. Commit 888c0432f9 zapisuje to w message. Formatowanie na prawdziwym 1.100.1 nadal niepotwierdzone (patrz tabela).

4. Nit: liczba ostrzeżeń check-new-code-en — NAPRAW (numery linii nieaktualne).
   Pomiar: `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba064538c280a1f88dde17408de6b234c --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch claude-wip/d5-wioski` -> 0 hit, 4 warning, EXIT 0. Liczba 4 jest poprawna. Ostrzeżenia są w village_rewards_web_vectors.rs liniach 77, 92, 162, 217 (w odpowiedzi podano 69, 84, 154, 209 — stare numery sprzed dopisania 8 linii nagłówka). Poprawka: podać 77, 92, 162, 217 w raportach.

Dodatkowe ustalenie (nit, do poprawki przy okazji): gen.mjs, pole `sources.checkVillageRewardAt` = „gra/src/main.ts:31794-31993”. W pinie funkcja kończy się na linii 31972 (pierwsze `    }` po 31794). Poprawka: 31794-31972 i ponowne wygenerowanie vectors.json (wynik regeneracji obecnie identyczny z plikiem, więc zmiana jest tylko metadanych).

## Tabela kryteriów końca (dispatch + dopiski rund; pomiar na 2b4b7b7)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: lista rodzajów nagród z web (plik:linia) | villageRewards.ts:79-88 `pickVillageReward` (zloto / tech / jednostka); main.ts:31856 `kind === 'zloto'`, main.ts:31857 `kind === 'tech'` (pin 07d2fbd72) | spełnione |
| K1b: każdy rodzaj nagrody ma test wektorowy | `cargo +1.100.1 test --locked --test suite_g06 village_rewards` -> 7 passed, EXIT 0 (pick_table, gold_tech_and_unit, reward_units, exclude_truth_table, spawn_scenarios, anchors) | spełnione (poziom rodzaju) |
| K1c: wejście AI i człowieka, ścieżki G1-G9 mają wektor | G1-G9 tylko kotwice tekstowe; brak wektora zachowania (main.ts nieuruchamialny w node); mutacja G7 -> FAILED EXIT 101 pokazuje tylko dryf linii | niespełnione (zarzut 1, decyzja orkiestratora) |
| K1d: zapis wektorów zgodny z pinem | `ESBUILD=/root/.cache/civ-web-compare-lokalnie/gra/node_modules/esbuild node rust-port/engine/tests/village_rewards_web_vectors/gen.mjs <out>` -> EXIT 0; cmp z vectors.json -> IDENTYCZNE | spełnione |
| K2: różnice port vs web opisane plik:linia | nagłówek testu (linie 1-60): brak funkcji nagród w port; `rust-port/engine/src/domain/playable.rs:510` `villageRewardsEnabled:NOT_IMPLEMENTED` (zweryfikowane); grep src po villageRewards/VillageReward: brak funkcji nagród (tylko opcja mapgen) | spełnione |
| K2b: naprawa silnika poza tematem (zgłoszona do D6) | diff nie dotyka src/; nagłówek mówi o D6 | spełnione |
| K3: mutacja czerwieni | G7 43644 -> 43645 w vectors.json -> FAILED, EXIT 101; przywrócono, cmp OK | spełnione |
| K3: clippy 1.100.1 | `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` -> EXIT 0 | spełnione |
| K3: fmt 1.100.1 | `rustfmt --edition 2021 --check` EXIT 0, ale binarka toolchainu zgłasza rustfmt 1.11.0 | NIE DA SIĘ ZMIERZYĆ na prawdziwym 1.100.1 w tym środowisku (jawne zapisanie w commit 888c0432f9) |
| K3: suite_guard | `cargo +1.100.1 test --locked --test suite_guard` -> 36 passed, EXIT 0 | spełnione |
| K3: generate --check | `python3 tests/suites/generate.py --check` (w rust-port/engine) -> „OK: grupy i Cargo.toml zgodne z generatorem”, EXIT 0 | spełnione |
| K3: git diff --check | `git diff --check 8a8d6d0ba0..HEAD` -> EXIT 0 | spełnione |
| K3: check-new-code-en | 0 blokujących, 4 ostrzeżenia, EXIT 0 (patrz zarzut 4) | spełnione |
| K3: suite_g06 zawiera test | tests/suites/g06.rs: `#[path = "../village_rewards_web_vectors.rs"] mod village_rewards_web_vectors;`; Cargo.toml ma autotests=false, więc test nie jest osobnym targetem (`--test village_rewards_web_vectors` daje błąd „no test target”); uruchamiany przez suite_g06 | spełnione (uwaga: ścieżka uruchomienia to suite_g06, nie osobny target) |

Niemierzalne kryteria: brak. Pomiar czasu CPU (dispatch: porównanie czasów w tych samych warunkach) nie był kryterium końca; nie podano.

## Werdykt

FAIL. Powód: K1c (GOAL: wejście AI i człowieka z wektorem) jest niespełnione. Kotwice nie weryfikują zachowania. Dispatch przewiduje w tym przypadku FAIL i zmianę zakresu przez orkiestratora. Pozostałe kryteria K2, K3 są spełnione, poza fmt na prawdziwym 1.100.1 (niemierzalne w tym środowisku, jawnie zapisane).

Ustalenia dla Obrony (naprawialne bez zmiany zakresu):
1. Odpowiedź 4 / raporty: numery ostrzeżeń check-new-code-en podać jako 77, 92, 162, 217 (nie 69, 84, 154, 209).
2. gen.mjs `sources.checkVillageRewardAt`: zmienić „31794-31993” na „31794-31972”, zregenerować vectors.json (oczekiwany wynik: tylko to pole).
Decyzja dla orkiestratora (poza zakresem Obrony): zakres K1 dla G1-G9 (kotwice wystarczą czy wymagane wektory zachowania z poszerzeniem allowlisty o gra/).

NASTĘPNY KROK: orkiestrator rozstrzyga zakres K1c; po tym Operator poprawia pozycje 1-2 i Obrona/FC powtarza bramki (suite_g06, suite_guard, generate --check, git diff --check, check-new-code-en).
DEPLOY/PUSH: NIE WYKONANO

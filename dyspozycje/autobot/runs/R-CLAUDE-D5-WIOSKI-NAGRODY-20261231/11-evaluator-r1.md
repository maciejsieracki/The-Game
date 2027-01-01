# 11-evaluator-r1 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
OCENIANY COMMIT: a41b54e48e4877b1cfd0403e616118d96f188718 (claude-wip/d5-wioski), baza 8a8d6d0ba0.

## Zakres diffu (allowlista: rust-port/engine/tests/**, katalog runu)

Diff `8a8d6d0ba0..a41b54e48e` (6 plików, 1071 linii dodanych, 0 usuniętych):
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/00-dispatch.md` (katalog runu)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/10-operator-r1.md` (katalog runu)
- `rust-port/engine/tests/suites/g06.rs` (+2, wygenerowany przez `tests/suites/generate.py`)
- `rust-port/engine/tests/village_rewards_web_vectors.rs` (nowy)
- `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs` (nowy)
- `rust-port/engine/tests/village_rewards_web_vectors/vectors.json` (nowy)

Zakres mieści się w allowliście. Brak zmian w `gra/`, `src/`, `docs/`, `WERSJE.md`. `git diff --check 8a8d6d0ba0 HEAD` — OK.

## Weryfikacja niezależna (świeży worktree na a41b54e48e, usunięty po pracy)

- Wektory odtworzone z pinu: uruchomiłem `gen.mjs` (esbuild 0.25.10) z ESBUILD=… — wynik `vectors.json` jest bajt-w-bajt identyczny (`cmp`). Wektory są faktycznie wyprowadzone z kodu web przy pinie 07d2fbd72.
- Odczyty web (pin 07d2fbd72): `villageRewards.ts:33-35` (wagi 50/30/20), `:79-88` (pick), `:113-123` (shouldExcludeUnitReward), `:133-138` (gold), `:141-144` (tech), `:147-150` (unitForEra), `:181-230` (findVillageRewardSpawnHex: ring od dist 1, explored pierwszeństwo, sort q/r, occupancy, garnizon, stack limit). Odniesienia `main.ts:31764-31770, 31816-31822, 31846-31851, 31853, 31857-31863, 31901-31909, 31916-31917, 31927, 31965-31969, 42537, 43644, 43693, 44148, 44963` sprawdzone — zgodne z raportem operatora.
- Port: `checkVillageRewardAt`, `pickVillageReward`, `villageGoldAmount`, `VILLAGE_UNIT_BY_ERA`, `findVillageRewardSpawnHex`, `shouldExcludeUnitReward` — zero trafień w `rust-port/` poza nowym testem. `playable.rs:437, 503, 510` (flaga NOT_IMPLEMENTED) zgodne. `generate.rs:1204`, `ai_turn.rs:1258-1261, 1347-1349`, `pathfinding.rs:2852` zgodne. `rust-port/engine/data/units.json` identyczny z `gra/data/units.json` w pinie (`cmp`). Różnice port vs web opisane w K2 są zgodne z kodem.
- Bramki:
  - `cargo test --test suite_g06 village_rewards` — 6 passed, 0 failed, EXIT 0 (toolchain stable 1.97.0; real 7m24s, user 9m45s, z kompilacją od zera).
  - `cargo test --test suite_guard` — 36 passed, 0 failed, EXIT 0.
  - `python3 tests/suites/generate.py --check` — OK, EXIT 0.
  - `cargo +1.100.1 clippy --test suite_g06 -- -D warnings` — EXIT 0 (toolchain zgodny z dispatchem; operator użył 1.97.0).
  - `rustfmt +1.100.1 --edition 2021 --check tests/village_rewards_web_vectors.rs` — EXIT 0. Uwaga: `rustfmt +1.100.1 --version` zgłosił `rustfmt 1.11.0-stable`, więc shim rustfmt nie odpowiada wersji toolchaina; wynik traktuję jako zgodny, z tą uwagą.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --own-branch claude-wip/d5-wioski` — 0 blokujących, 3 ostrzeżenia (literał `"jednostka"` i pole `.jednostka`), EXIT 0.
- Mutacja (niezależna od operatora): w kopii `vectors.json` zmieniono `gold[7].amount` o +1 → `gold_tech_and_unit_for_era_follow_pinned_formulas` FAILED (EXIT 101), pozostałe 5 zielone. Plik przywrócony, `cmp` potwierdza, worktree bez zmian.
- Operatorowe mutacje M1 i M2 nie były powtarzane; nie są potrzebne do oceny.
- Sprzątanie: worktree `eval--WIOSKI-NAGRODY-20261231-r1` usunięty, katalogi `.target-eval` i `.target-eval-1100` oraz `esb-r1` usunięte. Nie wykonano push, merge, PR ani zmian w `gra/`.

## Ustalenia

1. [ważne — K1 zawyżone] `rust-port/engine/tests/village_rewards_web_vectors.rs:239-270` (`spawn_scenarios_are_geometrically_valid`) oraz `vectors.json` → klucz `spawn`. Wektory spawnu zapisują tylko nazwę scenariusza i wynik `{q,r}`, bez wejść (ring/passable, units, garnizon, stackLimit, exploredHexes). Test sprawdza tylko, że wynik leży w odległości 1..=2 od chatki (3,3) lub że brak wyniku dla przypadku `nothing-free-within-radius`. Nie sprawdza: pominięcia zajętego heksu, ignorowania garnizonu, stack limitu, pierwszeństwa heksów odkrytych (`explored-preferred-in-ring`), przejścia do ringu 2 (`ring1-impassable-goes-to-ring2`) ani tie-break q/r (`ring1-tie-break-q-r`). Tabela K1 w `10-operator-r1.md` podaje to jako „pokrycie” warunków spawnu, co jest zawyżeniem. Oczekiwana poprawka, jedna z dwóch: (a) `gen.mjs` (linie z `spawnCases`) zapisuje także wejścia każdego scenariusza (hut, units, stackLimit, exploredHexes, listę nieprzejezdnych heksów), a test Rust asercją sprawdza reguły: wynik nie jest zajęty przez jednostkę spoza garnizonu, nie przekracza stack limitu, wybiera odkryty przed nieodkrytym w tym samym dystansie oraz najniższe q, potem r; albo (b) zmienić opis w `10-operator-r1.md` i w nagłówku pliku `.rs`: pokrycie spawnu to dane bez asercji, a geometria to jedyna sprawdzana własność.

2. [średnie — K1 niepełne] `10-operator-r1.md`, K1, wiersze oznaczone „brak osobnego wektora/brak w porcie”: gałąź „brak aktywnych badań → złoto” (`main.ts:31861-31863`), wejście gracza, wejście AI, odkrycie przez zwiadowcę (`main.ts:43693`), wejście po animacji (`main.ts:43644`, `44148`). K1 wymaga pokrycia każdego rodzaju nagrody i warunku testem wektorowym, więc te wiersze nie spełniają kryterium dosłownie. Oczekiwana poprawka: w raporcie oznaczyć K1 jako częściowe (lista niepokrytych wierszy z plik:linia) albo dodać wektor dla gałęzi fallback-złota, jeśli warunek da się wyciągnąć do `villageRewards.ts` (obecnie leży w `main.ts`, nieuruchamialnym w node). Wejścia gracza/AI/zwiadowcy zostają jako K2 (port nie ma tej logiki), co jest uczciwe.

3. [niskie — duplikacja reguł] `village_rewards_web_vectors.rs:` `expected_pick` (linie 48-62) i `expected_exclude` (linie 64-78) to ponowne przepisanie reguł web w Rust, nie generowane z pinu. Anchor check w `gen.mjs` obejmuje tylko predykat `isVillageRewardUnitMilitary` i `lookupUnitDef`, nie kopie Rust. Dryf pinu nie zostanie wykryty przez te funkcje. Oczekiwana poprawka: komentarz przy obu funkcjach z informacją, że to kopia reguły pinu, oraz wpis w nagłówku pliku. Zmiana nie jest blokująca.

4. [niskie — hardkod] `village_rewards_web_vectors.rs` (`spawn_scenarios_are_geometrically_valid`) zakłada hut (3,3) na sztywno, a `gen.mjs` (`const hut = { hutQ: 3, hutR: 3 }`) również. Wartość nie trafia do JSON. Oczekiwana poprawka: zapisać `hut` w `vectors.json` i czytać z niego (łączy się z pkt 1).

5. [nit — ostrzeżenia i18n] `village_rewards_web_vectors.rs:59, 128, 183` — literał i pole `jednostka` (nazwa kategorii z web, wymagana). Gate nie blokuje (0 hit). Brak zmiany wymagana; można dopisać komentarz w języku angielskim wyjaśniający, że to identyfikator z pinu.

6. [nit — raport operatora] `10-operator-r1.md`, sekcja TESTY: „clippy/fmt 1.100.1” zrealizowano na toolchainie 1.97.0 (operator to zapisał). Niezależnie zweryfikowano clippy na 1.100.1 (EXIT 0). Oczekiwana poprawka: uzupełnić raport o ten wynik. Nie blokuje.

## Zgodność z kryteriami dispatchu

- K1 (lista rodzajów nagród z web plik:linia i pokrycie): lista kompletna i zweryfikowana (pkt 2 — pokrycie częściowe, pkt 1 — spawn bez asercji).
- K2 (różnice port vs web plik:linia; naprawa poza tematem, zgłoszenie D6): spełnione. Zweryfikowane: brak `checkVillageRewardAt` w porcie, flaga NOT_IMPLEMENTED, scouty AI tylko idą do wiosek.
- K3 (mutacja czerwieni, clippy/fmt 1.100.1, suite_guard, generate --check, git diff --check, check-new-code-en): spełnione. Mutacja zweryfikowana niezależnie; clippy 1.100.1 zielony.
- Granice (R-PROC-AUTOBOT §9): brak zmian w `gra/` ani `src/`, brak `git add -A` w commicie, brak zmian `WERSJE.md`. Commit ma linie Co-Authored-By zgodne z nagłówkiem systemowym.

## TESTY

- `cargo test --test suite_g06 village_rewards` — 6 passed, EXIT 0 (stable 1.97.0).
- `cargo test --test suite_guard` — 36 passed, EXIT 0.
- `python3 tests/suites/generate.py --check` — OK, EXIT 0.
- `cargo +1.100.1 clippy --test suite_g06 -- -D warnings` — EXIT 0.
- `rustfmt +1.100.1 --edition 2021 --check` (plik testu) — EXIT 0 (shim zgłasza 1.11.0, patrz wyżej).
- `git diff --check 8a8d6d0ba0 HEAD` — OK.
- `check-new-code-en.mjs --mode error` — 0 blokujących, 3 ostrzeżenia, EXIT 0.
- Odtworzenie wektorów z pinu (esbuild 0.25.10): bajt-w-bajt identyczne.
- Mutacja gold +1: test FAILED, przywrócono.
- Nie uruchamiano ponownie suite_g08 (zmiana nie dotyka g08; operator podał 493 passed przy PRZED).

## BLOKADY

Brak blokad uniemożliwiających ocenę. Otwarte pozycje to wyłącznie ustalenia 1-6 powyżej. Brak decyzji właściciela wymaganej do tej oceny. Port nie wykonuje nagrody z wioski — zgłoszenie dla D6 jest poprawnie opisane w K2 (naprawa silnika poza zakresem).

## RUNDY

1/10. Zero FAIL. Brak poprawek kodu w tej rundzie (Evaluator nie poprawia kodu).

## NASTĘPNY KROK

Defense (runda 1) ma ustalić pkt 1 i 2 (poprawka testu spawnu albo korekta raportu K1; pkt 3-6 opcjonalnie). Po poprawce ponowna ocena Evaluatora z tym samym ID. Dopiero po PASS: Final Control, potem integracja przez orkiestratora. Nie wykonywać push ani merge w tej rundzie.

DEPLOY/PUSH: NIE WYKONANO

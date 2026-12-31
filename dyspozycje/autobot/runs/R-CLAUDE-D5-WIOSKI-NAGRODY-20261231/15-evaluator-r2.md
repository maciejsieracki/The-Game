# 15-evaluator-r2 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).
OCENIANY COMMIT: 182a532dd8dd0020d7890d232f089be689175199 (claude-wip/d5-wioski), baza 8a8d6d0ba0
RUNDA: 2/10

## Wynik w skrócie

Kod i testy są poprawne i zielone, ale kryterium K1 z dispatchu (lista rodzajów nagród z web i pokrycie KAŻDEGO testem wektorowym) oraz GOAL (wejście AI i człowieka) NIE są spełnione. Operator sam oznaczył K1 jako CZĘŚCIOWE (10-operator-r1.md, tabela K1, 5 wierszy „NIEPOKRYTE wektorem”) i mimo to wystawił PASS-WITH-NOTES. Zgodnie z dispatchem to wada w zakresie tematu (defenseNeeded=true).

## Ustalenia

1. K1 / GOAL niespełnione: pięć ścieżek web nagród nie ma wektora ani testu. Pliki:linie w pinie 07d2fbd72: fallback złota przy braku aktywnych badań `gra/src/main.ts:31861-31863`; wejście gracza na ścieżkę `gra/src/main.ts:31643`; wejście AI `gra/src/main.ts:42537`; odkrycie chatki przez zwiadowcę `gra/src/main.ts:43693`; wejście po animacji i pojedynczy heks `gra/src/main.ts:43644`, `gra/src/main.ts:44148`. Operator uznał, że warunki leżą w `main.ts` (nieuruchamialnym w node), a więc nie są testowane. Oczekiwana poprawka w allowlist (`rust-port/engine/tests/**`): rozszerzyć `tests/village_rewards_web_vectors/gen.mjs` o sprawdzanie kotwic tekstowych tych gałęzi w `main.ts` (ten sam wzorzec, którym gen.mjs już sprawdza `isVillageRewardUnitMilitary` i `lookupUnitDef`) oraz dodać do `village_rewards_web_vectors.rs` test, który wymusza obecność tych kotwic i ich wpis w tabeli pokrycia. Jeśli to nie wystarcza, K1 pozostaje FAIL i zakres tematu musi zmienić właściciel/orkiestrator; nie jest to pytanie „czy jak w webie”, bo web rozstrzyga warunki.
2. Niespójna lista luk K1: nagłówek `rust-port/engine/tests/village_rewards_web_vectors.rs` (linie 1-30) wymienia siedem luk, w tym gałęzie ownerId 0 vs >0 (`main.ts:31794`), fallback przy braku miejsca/jednostki (`main.ts:31916-31917`) i lukę miasta obcego (`villageRewards.ts:200`, `gen.mjs:161`). Tabela w `10-operator-r1.md` wymienia pięć innych wierszy i nie zawiera tych trzech. Oczekiwana poprawka: jedna, zgodna lista w nagłówku pliku i w raporcie operatora, z tymi samymi plik:linia.
3. Nit (weryfikacja toolchainu): `rustfmt +1.100.1` w `14-operator-r2.md` i `12-obrona-r1.md` zgłasza wersję 1.11.0 (shim). Wynik formatowania nie jest więc potwierdzony na 1.100.1. Oczekiwana poprawka: zapisać to jawnie w TESTY albo uruchomić rustfmt z zainstalowanego toolchainu 1.100.1.
4. Nit (spójność raportów): liczba ostrzeżeń nieblokujących `check-new-code-en` to 3 w `10-operator-r1.md` i 4 w `14-operator-r2.md`, przy tym samym commicie testów. Oczekiwana poprawka: jedna liczba z aktualnego uruchomienia.

## Weryfikacja niezależna (świeży worktree na 182a532dd8, usunięty po teście)

- Diff względem 8a8d6d0ba0 (bez `runs/`): `rust-port/engine/tests/suites/g06.rs` (+2), `rust-port/engine/tests/village_rewards_web_vectors.rs` (nowy), `.../village_rewards_web_vectors/gen.mjs` (nowy), `.../vectors.json` (nowy). Allowlista OK: wszystko w `rust-port/engine/tests/**` i katalog runu. Brak zmian w `gra/`, `src/`, `docs/`, `WERSJE.md`.
- `cargo +1.100.1 test --locked --test suite_g06 village_rewards` — 6 passed, 0 failed, EXIT 0 (kompilacja 4m46s real, 7m13s user).
- `cargo +1.100.1 test --locked --test suite_guard` — 36 passed, 0 failed, EXIT 0.
- `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` — EXIT 0, bez ostrzeżeń.
- `python3 rust-port/engine/tests/suites/generate.py --check` — OK, EXIT 0.
- `git diff --check 8a8d6d0ba0 182a532dd8` (bez runs/) — EXIT 0.
- Potwierdzone odczytem pinu: wagi 0.5/0.3/0.2 (`villageRewards.ts:33-35`), `pickVillageReward` i `shouldExcludeUnitReward` zgodne z kopiami w teście, `findVillageRewardSpawnHex` zgodna z regułą `spawn_reference` (sortowanie: dystans, odkryte, q, r), linie `main.ts:31643, 31794, 31853, 31861, 31916, 31927, 42537, 43644, 43693, 44148`, predykat `main.ts:31764-31770`.
- `gra/data/units.json` w pinie jest bajt-w-bajt identyczny z `rust-port/engine/data/units.json` (cmp).
- Potwierdzone w porcie: `rust-port/engine/src/domain/playable.rs:510` zawiera `villageRewardsEnabled:NOT_IMPLEMENTED`; brak w `rust-port/engine/src` i `tests` (poza nowym plikiem) funkcji `pickVillageReward`, `checkVillageReward`, `VILLAGE_UNIT_BY_ERA`. Różnica port vs web (K2) jest poprawnie opisana.
- Testy wektorowe nie są tautologią względem pinu: generator uruchamia web kod przez esbuild; kopie reguł Rust są opisane jako ręczne. Kopie pokrywają `pickVillageReward`, `shouldExcludeUnitReward` i `findVillageRewardSpawnHex`, a nie gałęzie z `main.ts`.
- Mutacje z obrony r1 i operatora r1 (M1, M2, mutacja spawnu) są zgodne z opisem. Nie powtarzano ich w tej ocenie.

## Kryteria

- K1 (pokrycie wszystkich rodzajów nagród wektorem): NIE SPEŁNIONE (ustalenie 1).
- K2 (różnice port vs web z plik:linia, naprawa poza tematem): SPEŁNIONE.
- K3 (mutacja czerwieni, clippy/fmt 1.100.1, suite_guard, generate --check, git diff --check, check-new-code-en): SPEŁNIONE z zastrzeżeniem nita 3 (fmt na shimie).

## BLOKADY

- Ustalenie 1 blokuje PASS: wymagana poprawka w allowlist albo jawna decyzja orkiestratora o zmianie zakresu K1.
- Naprawa silnika (nagroda z wioski w porcie) poza zakresem, zgłoszona do D6 zgodnie z K2.

## DEPLOY/PUSH: NIE WYKONANO

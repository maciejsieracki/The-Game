# 11 — Evaluator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WIEZE-20261231
GOAL: Wieże na murze przy ustawieniu, po zniszczeniu i w salwie wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

Oceniany commit: `d8fc4a7f8a67119950daf8690e88fd56a42936b2`, baza `53342442cadf835bf1d433ba403a256e7a8931c9`. Pomiary we własnych, świeżych worktree (commit i baza), po pracy usuniętych razem z katalogami budowania. Nie znalazłem wady w zakresie tematu.

## Zakres diffu
- 9 plików: `rust-renderer.yml`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/battle.rs`, pięć plików i README w `tools/web_compare/` (razem z `engine_inputs`), `00-dispatch.md` (commit dispatchu). Wszystko mieści się w allowliście. Przeczytałem cały diff.
- `rust-port/renderer/src`, `gra/`, engine, client: bez zmian.
- Nowe sceny, ROI i plansze dopisane na końcach list.
- Progi porównania bez zmian.

## Kryteria końca (pomiar własny)

| kryterium | wynik |
|---|---|
| 1. sceny z ROI, `run.sh` medium i high | 4 nowe sceny rc 0 / rc 0 |
| 1. każdy ROI czerwienieje po usunięciu części | tak, medium i high |
| 2. test danych | położenia wież i pocisków oraz ukrycie porównane z webem (`towerData`), działa w CI razem ze scenami |
| 3. negatywy | brak wieży, zburzona nieukryta, brak pocisków: czerwone na obrazie i na danych |
| 4. różnice w rendererze | nie ma czego naprawiać: nie znalazłem różnic |
| 5. dotychczasowe klatki | 208 klatek (104 sceny x medium i high), baza i commit: 0 różnic bajtowych |

Metryki scen: medium MAE 0.36-0.37 / SSIM 0.9829-0.9831, najgorszy ROI 0.9542; high 0.17-0.18 / 0.9882-0.9884, najgorszy ROI 0.9492 (`shot@tower:70/tail`). Zgodne z raportem Operatora i README.

Klatki web i Rust (high) obejrzałem obok siebie, z wycinkami muru: wieże, miejsce po zburzonych i dwa oszczepy wyglądają tak samo.

Negatywy (tylko klatka Rust), ten sam wynik w medium i high:

| negatyw | czerwone ROI |
|---|---|
| stone drop `tower@74` / `78` / `82` | 74 + cień / 74, 78 + cienie / 82 |
| palisade drop `tower@78` / `82` | 78 + cień / 82 + cień 78 |
| destroyed drop `tower@74` / `82` | 74 + cień / 82 |
| destroyed `tower-kept` | `gone@78`, `shadow:gone@78`, `tower@74` + cień |
| volley drop `tower@74` / `78` / `82` | wieże i cienie jak wyżej |
| volley drop `shot@tower:70` / `74` / `shot@` | po 3 ROI każdego usuniętego oszczepu |

Każdy ROI z czterech scen jest czerwony w co najmniej jednym negatywie.

Negatywy na danych (`WEB_COMPARE_BATTLE_DATA=1`): `towers[19] visible web true rust false`, `towers[17]/[19] visible web false rust true`, `shots[0]/[1] visible web true rust false`.

Mutacje `src/battle/siege_towers.rs` (cofnięte kopią pliku, `git status` po nich czysty), wszystkie czerwone na danych:
- przesunięcie wieży `0.5` -> `0.4`: 39 różnic;
- start pocisku `4.2` -> `4.4`: 4 różnice;
- zburzona nieukryta: 2 różnice;
- pominięta wieża rzędu 74 w `place_siege_towers` (moja dodatkowa): 45 różnic, `39 in the web, 38 in Rust`.

## Tabela „najpierw”
Sprawdziłem w pinie `07d2fbd72` linie `battleScene.ts` 4136, 4158-4191, 4194-4200, 4208-4268, 5643 i 7648 oraz w porcie `units.rs:828`, `gpu3d/battle.rs`, `siege_lead.rs:403`, `playback.rs` i `client/src/lib.rs` (`playback_opts_of`). Ustalenia Operatora się zgadzają. Silnik emituje `TowerDestroyed` przy wyłomie, więc okno gry chowa wieżę.

## TESTY (bramki, własne)

| bramka | wynik |
|---|---|
| `cargo +1.100.1 test --locked` | 871 ok, 0 fail, 2 ignored |
| `cargo +1.100.1 test --locked --all-targets --features gpu -- --test-threads=1` | 1023 ok, 0 fail, 3 ignored |
| clippy 1.100.1 `-D warnings`, bez cech i z gpu | rc 0 |
| `cargo fmt --check` (renderer, `engine_inputs`) | rc 0 |
| `cargo +1.88 check` (renderer gpu, `engine_inputs`) | rc 0 |
| `run.sh`: 4 nowe + 8 starych scen `battle_*`, medium i high | rc 0 |
| `node tools/bramki-przed-push.mjs` (szybkie) | rc 1: tylko `clean-test-binaries-testy` |
| w tym `actionlint`, `shellcheck-sledzone`, `i18n-kod-en`, `git-diff-check`, `engine-inputs-clippy`, straż listy high | zielone |

- `clean-test-binaries-testy`: 77 ok, 8 FAIL tak samo na bazie, plików testu diff nie dotyka.
- `frontend-v2-*`: nie sprawdzone (brak `node_modules`; diff nie dotyka frontendu). Podwójny import `showHintMessage` na bazie potwierdzam (2 linie importu w `main.ts`).
- Pełnego `run.sh all` (108 scen) nie powtarzałem. Dla starych scen: klatki Rust identyczne bajtowo, a sceny bitewne, których dotyczy zmiana harnessu, przeszły porównanie z webem.
- Bramek `src-tauri gpu3d` i `client` nie uruchamiałem: `src` bez zmian.
- `actionlint` i `shellcheck` były dostępne, więc punkt 3 blokad Operatora (shellcheck niesprawdzony) jest domknięty.

## Uwagi (nie wymagają Obrony)
- Cele i sloty salwy po stronie portu liczy `volley` w `engine_inputs`: powtarza pętlę `plan_tower_shots` z funkcjami silnika (`pick_tower_target`, `TOWER_STAGGER_MS`), nie woła samej pętli. Zmiany w pętli silnika te sceny nie wykryją; to zakres testów silnika.
- `battle_entry.ts` nie obsługuje kroku `tower`, który daje `Order::Tower` użyty wprost w planszy. Dziś żadna plansza go tak nie używa, a użycie skończyłoby się błędem strony, nie cichym PASS. Obsługę ma gałąź wyłomu.
- Integracja: `git merge-tree` z lokalnym `origin/rust-port-wip/civ3-claude-20261220` bez konfliktów; z `claude-wip/d1-bitwa-wylom` konflikty w 8 plikach (CI, listy scen, `battle.rs`, `battle_entry.ts`, `engine_inputs`, `reference.mjs`, `run.sh`, README). Po scaleniu trzeba przeliczyć liczbę scen.
- ROI mają tylko wieże w całości w kadrze; rząd 70 (zburzony) i pozostałe wieże pilnuje test danych.

## ZMIANY/COMMIT
Brak zmian w kodzie i brak commita. Dodany tylko ten raport (niezacommitowany).

BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Final Control (Obrona niepotrzebna).
DEPLOY/PUSH: NIE WYKONANO

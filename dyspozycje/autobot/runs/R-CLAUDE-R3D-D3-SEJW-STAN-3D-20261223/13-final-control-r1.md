STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223
GOAL: wiadomo i pilnuje tego test, że po zapisie i wczytaniu gry okno 3D dostaje z silnika dokładnie to samo, co przed zapisem, a każdy wyjątek jest nazwany i porównany z webem.

## ZMIANY/COMMIT

- Oceniany stan: `68378dd2f7adb0450877c7a2d05c70edd00f5e3f`. Final Control niczego w kodzie nie zmienił i nie commitował.
- Merge-base z dispatchem: `6cc2d97f5`, którego rodzicem jest baza `3f9e5b8eb`.
- Zakres (`git diff --stat 6cc2d97f5...68378dd2f`): `rust-port/engine/tests/r3d_sejw_stan_3d.rs`, `10-operator-r1.md`, `12-obrona-r1.md` w katalogu tematu. Zgodny z allowlistą; źródeł, istniejących testów i `gra/` nie ruszono.

## Orzeczenia

| Zarzut | Orzeczenie | Podstawa |
|---|---|---|
| 1 | NAPRAW: wykonane | Wiersz `battle` ma linie weba dla zapisu i wczytania, a różnica jest kandydatem K6 z DL-SLB-1. Pin potwierdza: `buildSaveGameSnapshot` 37171, Ctrl+S 44013-44017 i `doQuickSave` 37512 nie wołają `isBattleSceneOpen()` (jedyne użycia: 6742, 37805, 37820, 38093, 44285), Ctrl+L 44020-44024 też nie. Port odmawia: playable.rs:2637. |
| 2 | NAPRAW: wykonane | `nieaktualne_wpisy` i asercja są w teście. Własna mutacja `dimmed` = true: czerwony, „units[].dimmed: ma juz wartosc, a lista mowi: stale false”. Własny wpis nieistniejącego liścia: czerwony, „nie ma takiego liscia w ramkach”. |
| 3 | NAPRAW: wykonane | Wiersz `viewer` rozdziela fotel (wraca) i `fogActive` (wartość startowa). Potwierdzone: `save_snapshot` nie zapisuje `fog_on` ani `reveal_all_land`, wczytanie buduje mgłę przez `for_new_game`. Web: `fogOn` 12801 i 13579, brak w `buildSaveGameSnapshot`; `revealAllLand = false` 46412. |

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela wszystkich pól obu DTO, lista z typów | Odczyt struktur w `view-model/src/map.rs:116` i `root.rs:62`: 6 pól `MapViewDto` i 15 pól `RenderLayersDto`. Tabela ma wiersz dla każdego z 21. Destrukturyzacja w teście jest bez `..`. Linie weba sprawdzone wyrywkowo przez `git show 07d2fbd72:gra/src/main.ts`, wszystkie sprawdzone są zgodne | spełnione |
| 2. Round-trip przez most na sesji, w której coś się wydarzyło, pole po polu, każdy fotel ludzki | `cargo test --test r3d_sejw_stan_3d`: 13/13. Odczyt scenariusza: tury, ruch, miasto, marsz, oblężenie, cuda, ulepszenia, 2 fotele ludzkie, 5 stanów UI. Niepustość pól i trzy stany mgły są sprawdzane przed porównaniem | spełnione |
| 3. Jawna lista wyjątków; nowe pole, które nie wraca, czerwieni test | Każdy `Wyjatek` ma pole, powód i linię weba, co wymusza asercja. Różnica spoza listy i martwy wyjątek czerwienią test. Mutacja `dimmed`: czerwony bez zmiany listy. `LISCIE_BEZ_POKRYCIA` ma 30 pozycji, zgodnie z raportem | spełnione |
| 4. Drugi zapis daje taki sam stan | Asercje w teście głównym: obraz po drugim wczytaniu jest równy obrazowi po pierwszym, trzeci zapis równy drugiemu co do bajtu. Zielone | spełnione |
| 5. Co najmniej trzy mutacje zapisu czerwienią test | Sześć własnych mutacji `save_snapshot` (tabela niżej): wszystkie czerwone. Ten sam plik wykonywalny bez mutacji: zielony | spełnione |
| 6. Braki portu opisane jako kandydaci z miejscem i skutkiem, bez naprawy | K1-K6 w raporcie operatora mają dział, miejsce i skutek. Źródeł nie zmieniono | spełnione |

Kryteriów niemierzalnych brak.

Mutacje własne (przełączane zmienną środowiskową w jednym buildzie):

| Mutacja | Co zgłosił test |
|---|---|
| bez mgły | `fog.state[]` |
| bez marszu | `overlays.pathRoute` |
| bez oblężeń | `cities[].besieged`, `sieges` |
| bez cudów | `wonders` |
| bez ulepszeń | `hexState[].coveringImprovement`, `roadMask`, `terraces` |
| bez fortów | `fog.state[]`, `territory`, `overlays.buildHighlight.hexes` |

## TESTY

| Bramka | PRZED (wg raportu operatora) | PO (pomiar FC) |
|---|---|---|
| bridge_contract | 34/34 | 34/34 |
| p4_364_fog_save | 6/6 | 6/6 |
| p4_save_load_bridge | 36/36 | 36/36 |
| view_overlays_siege_wonder_save | 6/6 | 6/6 |
| r3d_sejw_stan_3d | nie istniał | 13/13 |

- `cargo clippy --test r3d_sejw_stan_3d -- -D warnings`: czysto. `rustfmt --check` nowego pliku: czysto. `git diff --check`: czysto.
- `git merge-tree --write-tree` ze świeżo pobranym wip `a9bc8bae0`: bez konfliktów. Od bazy tematu wip nie zmienił w `rust-port` niczego poza ewentualnie `renderer`, który z tego sprawdzenia był wyłączony; silnik i `view-model` są takie same.
- Stanu PRZED nie mierzono osobno: źródła i istniejące testy są identyczne z bazą.

## Uwagi do wiadomości (nie wymagają poprawki)

1. Wyjątek ostatniego bitu HP (K1) to brak portu, nie zachowanie weba. Raport i test mówią to wprost, a naprawa K1 wymusi usunięcie wpisu. Udziału „ok. 15%” ułamków nie mierzono ponownie; test potwierdza sam błąd 1 bitu.
2. Tezy K2 o porcie (próba jednorazowa operatora) nie powtórzono. Odczyt pinu potwierdza stronę webową: `validateActiveSieges()` 18019 i przy wczytaniu.
3. Gałęzie D3 zmieniające DTO (np. `claude-d3-zloza-era-dto-fc`) nie są jeszcze w wip. Jeśli wejdą wcześniej, przed integracją trzeba ponownie uruchomić `r3d_sejw_stan_3d`: nowe pole albo nieaktualny wpis listy celowo zaczerwieni test.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

Worktree kontrolny i `.target` usunięte. Katalogu raportów nie czytano poza `10-operator-r1.md`, którego dotyczą zarzuty.

STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-R3D-D3-CYTATY-WEB-LINIE-20261224 (dział D3 SILNIK-DTO, poz. 35)
GOAL: Każdy cytat weba objęty zleceniem wskazuje w webie dokładnie ten symbol, który nazywa, a czytelnik wie, na którym pinie.
ZMIANY/COMMIT: badany stan b2b85f3e2d01780887d11bdccc7b78ef6ed2b7f2 (gałąź claude-wip/d3-cytaty), rodzic d74d65d3a (dispatch), baza 876b8728846cef7308a0f4f27cb675a925e89fd2 (wip, potomek). Zakres = allowlista: 4 pliki, wyłącznie linie komentarza:
  - rust-port/engine/src/domain/city_panel.rs (nagłówek modułu, linie 10-12)
  - rust-port/engine/src/domain/okolica/auto.rs (linie 10, 62, 130)
  - rust-port/engine/src/domain/order_effects_lane.rs (linie 8, 236, 249)
  - rust-port/view-model/src/city_panel.rs (GAP_KULTURA, linie 41-43)
  Pliki z allowlisty poza tym nie są zmienione. Przy zapisie poza allowlistą: brak.
  Stan użyty do pomiarów: świeży worktree /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-YTATY-WEB-LINIE-20261224-r1 (detached, usunięty po bramkach).
  Pin web: 07d2fbd72 (czytany wyłącznie przez git show / git grep). Pin 4bbef081d użyty do pól "na pinie 4bbef081d".

ZARZUTY I ODPOWIEDZI: brak zarzutów i brak odpowiedzi (nic do rozstrzygnięcia: NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie dotyczy).

## K1: kryteria końca (dispatch r1, bez dopisków rund: plik dispatchu ma 3802 bajty, brak dopisków)

Tabela: kryterium | pomiar (polecenie i wynik) | wynik

| # | kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|---|
| K1.1 | Tabela „NAJPIERW” w raporcie (Operatora) | Nie mierzalne przez FC: raport Operatora leży w katalogu raportów, którego FC nie czyta (zlecenie). Tabela odtworzona niezależnie poniżej (sekcja „Tabela NAJPIERW (pomiar FC)”). | NIE MIERZALNE PRZEZ FC (powód: katalog raportów poza zakresem) |
| K1.2 | order_effects_lane.rs: cytat armyMerge.ts:1192 z pinem 07d2fbd72 w liniach 8, 235, 248 | Numery z kryterium są sprzed zmiany. Po zmianie: `grep -n` daje linie 8, 236, 249. `git show 07d2fbd72:gra/src/game/armyMerge.ts \| sed -n 1192p` = `export function countLawGarrisonOnCityHex(`. Linia 2 nagłówka nadal `pin 4bbef081d`. `git diff -U0` nie zmienia innych cytatów tego pliku. | SPEŁNIONE (numery przesunięte +1 przez dodaną linię w nagłówku) |
| K1.3 | okolica/auto.rs: trzy cytaty okolica.ts z liniami 07d2fbd72 i jawnym pinem | `git show 07d2fbd72:gra/src/game/okolica.ts \| sed -n '371p;415p;482p'` = `assignWorkedTiles`, `resolveWorkedTiles`, `seedReczneFromAuto` (`git grep -n` potwierdza `export function`). W pliku: auto.rs:10 (371), :62 (415), :130 (482), każdy z `@ pin 07d2fbd72`. | SPEŁNIONE |
| K1.4 | U2: cytat `cityPanel.ts:4018` dla `kulturaSkumulowana` poprawiony; opis zgodny z kodem i pinem | `git grep -n kulturaSkumulowana 07d2fbd72 -- gra/src/ui/cityPanel.ts` = 0 trafień (zgodnie z uwagą). `buildKulturaDetailCard` = cityPanel.ts:4018 @07d2fbd72 (poprawnie). `main.ts:2751` @07d2fbd72: `kulturaSkumulowana: (c as { kultura?: number }).kultura ?? 0`. Opis w view-model/src/city_panel.rs:41 pisze „pole budowane z `city.kultura` w `main.ts:2751`”; `git show 07d2fbd72:gra/src/main.ts \| sed -n 2751p \| grep -c 'city.kultura'` = 0. Zmienną jest `c`, nie `city`. | NIESPEŁNIONE w jednym elemencie (fałszywa nazwa symbolu w cytacie: `city.kultura`, właściwie `c.kultura`) |
| K1.5 | U3: nagłówek engine city_panel.rs (linie 10-12) zgodny z DTO i z luką | `GAP_BUDYNKI_BUDOWA` = view-model/src/city_panel.rs:57 (`"budynkiBudowa"`), doc w linii 55-56: brak budowy budynków (`turn_war_inputs.rs:103`, D3-2). `built_building_ids` z `stores.buildings_by_city` (engine city_panel.rs:71-75, bridge.rs). Nagłówek: „budowa budynków (kolejka budowy)”, „lista podaje tylko zbudowane”, „luka dotyczy samej budowy” — zgodne. | SPEŁNIONE |
| K1.6 | Zmiana w kodzie tylko w komentarzach: po usunięciu komentarzy pliki przed i po identyczne | `git diff -U0 876b8728 b2b85f3e2 -- rust-port/ \| grep -E '^[+-][^+-]' \| grep -vE '^[+-][[:space:]]*//'` = pusty wynik. Porównanie `git show <pin>:<plik> \| grep -vE '^\s*//'` przed/po: SAME dla wszystkich 4 plików (city_panel.rs, okolica/auto.rs, order_effects_lane.rs, view-model city_panel.rs). | SPEŁNIONE |
| K1.7 | Inne błędne cytaty: tylko lista w raporcie, bez poprawiania | Commit nie zmienia niczego poza liniami komentarza (K1.6). Lista błędów znalezionych przez FC: patrz sekcja „Inne błędne cytaty (lista, bez poprawiania)”. | SPEŁNIONE |

Bramki:
- `cargo fmt --check` w rust-port/engine: rc=0.
- `cargo fmt --check` w rust-port/view-model: rc=0.
- `cargo check --lib` w rust-port/engine (CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, debug wyłączone): Finished, 0 warnings, 0 errors.
- `cargo test --test city_panel_web_vectors` w rust-port/engine: `test result: ok. 2 passed; 0 failed`.
- `git diff --check b2b85f3e2 vs 876b8728`: rc=0 (brak błędów białych znaków).
- `git merge-tree --write-tree` b2b85f3e2 na 876b8728 (świeży wip): czysto, tree bb6177e4f5faf999c1a39c6fcb5632304b867ea5 = tree commita (brak konfliktów). Baza 876b8728 jest 1003 commitami przed 017eafde0 (stary head rust-port-wip/civ3-claude-20261220); merge-tree na 017eafde0 też czysto.
- Testy pełne: nie uruchamiane (zlecenie).
- Usunięto: target (.target) i worktree fc-YTATY-WEB-LINIE-20261224-r1 (`git worktree list` nie zawiera już wpisu).

## Tabela NAJPIERW (pomiar FC, niezależny od raportu Operatora)

| cytat do poprawy | symbol | 07d2fbd72 | 4bbef081d | przed (b2b85 bazy) | po (b2b85f3e2) |
|---|---|---|---|---|---|
| order_effects_lane.rs:8/236/249 | countLawGarrisonOnCityHex (armyMerge.ts) | 1192 | 991 | `armyMerge.ts:991` bez pinu | `armyMerge.ts:1192` @07d2fbd72; 991 @4bbef081d |
| okolica/auto.rs:10 | assignWorkedTiles (okolica.ts) | 371 | 294 | `okolica.ts:348` bez pinu | `okolica.ts:371` @07d2fbd72 |
| okolica/auto.rs:62 | resolveWorkedTiles (okolica.ts) | 415 | 338 | `okolica.ts:380` bez pinu | `okolica.ts:415` @07d2fbd72 |
| okolica/auto.rs:130 | seedReczneFromAuto (okolica.ts) | 482 | 398 | `okolica.ts:415` (na 07d2fbd72 to resolveWorkedTiles, błąd) | `okolica.ts:482` @07d2fbd72 |
| view-model city_panel.rs:41-43 (U2) | kulturaSkumulowana / buildKulturaDetailCard | main.ts:2751; cityPanel.ts:4018 | - | `cityPanel.ts:4018` dla kulturaSkumulowana (błąd: 0 trafień w cityPanel.ts) | main.ts:2751 + buildKulturaDetailCard cityPanel.ts:4018 @07d2fbd72; `city.kultura` do poprawy (patrz niżej) |
| engine city_panel.rs:10-12 (U3) | GAP_BUDYNKI_BUDOWA / built_building_ids | - | - | „budynki (budowa)” jako brak | „budowa budynków (kolejka budowy)”, lista = zbudowane, luka = sama budowa |

## Ustalenia

1. (NAPRAW, jedna linia komentarza) rust-port/view-model/src/city_panel.rs:41: cytat „pole budowane z `city.kultura` w `main.ts:2751`” wskazuje symbol, którego w webie nie ma (`git show 07d2fbd72:gra/src/main.ts | sed -n 2751p | grep -c 'city.kultura'` = 0). Właściwy zapis w linii 2751: `kulturaSkumulowana: (c as { kultura?: number }).kultura ?? 0`, a zmienną jest `c`. Poprawka: zastąpić `city.kultura` przez `c.kultura` (ewentualnie z rzutowaniem `(c as { kultura?: number }).kultura`). Zmiana tylko w komentarzu, allowlista bez zmian.

## Inne błędne cytaty (lista, bez poprawiania, zgodnie z zleceniem)

- rust-port/view-model/src/city_panel.rs:44 (w bloku GAP_KULTURA, linia nie zmieniona przez commit): `playable.rs:457` jest błędny. Linia 457 to komentarz o `_menuRivals` (`main.ts:44441`). Pole `pub culture: u32` jest w linii 719 struktury `PlayableCity` (struktura od linii 705) w rust-port/engine/src/domain/playable.rs.
- rust-port/view-model/src/city_panel.rs:50 (GAP_RELIGIA, nie zmienione): `stores.religion_by_city` (`playable.rs:1062`) błędne. Linia 1062 to `)]`; pole `religion_by_city` jest w linii 1324.
- Sprawdzone i poprawne (bez zmian): cityPanel.ts:12538 (showCityPanel), main.ts:7195 (openCityPanelForPlayer), main.ts:30814 (getBuiltBuildingIds), main.ts:8924 (getReligionState), okolica.ts:46 (cityRangeForPopulation), armyMerge.ts:1207 (unitsOnCityHexForLaw), cityPanel.ts:1283 (computeView), cityPanel.ts:1822, :3490, :3495, main.ts:6589, :6596, diplomacy.ts:82 i order.ts:162 (pin 4bbef081d).

## Uwagi informacyjne (nie blokują)

- Stopka commita b2b85f3e2 to `Co-Authored-By: Claude <model> <noreply@anthropic.com>` oraz linia `Claude-Session`. Dispatch podaje stopkę bez nazwy modelu. Zgodne z atrybucją sesji, nie jest wadą treści; nie traktuję tego jako ustalenia.
- Kryterium 2 z dispatchu podaje linie 235 i 248 sprzed zmiany. Po zmianie są to 236 i 249.

## Werdykt

FAIL. Zmiana jest czysto komentarzowa, allowlistowa, kompiluje się i testy przechodzą. Poprawiono wszystkie cytaty z zleceń poza jednym elementem U2: `city.kultura` w view-model/src/city_panel.rs:41 jest nazwą symbolu, której w cytowanym miejscu nie ma (właściwie `c.kultura`). To fałszywa teza w poprawianym cytacie, więc wymaga kolejnej rundy. Poprawka jednowierszowa, bez zmian w kodzie.

RUNDY: 1/5
NASTĘPNY KROK: Operator r2 na tej samej gałęzi claude-wip/d3-cytaty i tym samym ID: poprawić view-model/src/city_panel.rs:41 (`city.kultura` → `c.kultura`) i nic więcej. Potem Evaluator r2 i Final Control r2 (ponownie zmierzyć K1.4 i K1.6 oraz bramki).
DEPLOY/PUSH: NIE WYKONANO (brak push, merge, PR; gra/ nietknięte; natywna aplikacja nie uruchamiana).
BLOKADY: brak blokad technicznych. Jedno kryterium (K1.1, tabela w raporcie Operatora) poza zakresem pomiaru FC, zastąpione tabelą FC powyżej.

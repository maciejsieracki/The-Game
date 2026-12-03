# Odczyt FALI 958 przed etapem 9 — 3 grudnia 2026

**Zakres:** tylko koordynacja Rust/Tauri. Odczyt bez uruchamiania Cargo, bez ponownego dispatchu W9 B lub #422, bez integracji i bez publikacji.

## Potwierdzone refs

| Ref | SHA |
|---|---|
| `main` | `dc4149b7037d5f6e1d639f82aeb4b228c5def46c` |
| `codex/rust-port-queue` | `6f7e324fe296912d71951442c7c5ea5cf9a4ba1a` |
| `codex/civ-goal-11-autobot` | `28decbfa8166675511eb22f95835e70548b99e18` |
| `rust-port/parity-v2` | `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70` |
| `codex/taurus-ci-gates-preflight-20261202` przed tym zapisem | `0b75b28142251aedfc7e74c5d94a6aeb93071b54` |

Filtry Actions `queued`, `in_progress`, `requested`, `waiting` i `pending` zwróciły po 0 wykonań. Dla dokładnych SHA FALI 958 (`7b8b5d32`, `ea9546fa`, `4dc485cd`, `dc4149b7`) brak przebiegów Actions. Nie znaleziono zdalnego commita `5e13622a`, nowej gałęzi W9 B ani nowego wyniku W9 B. Jedyny slot 3D nadal należy do W9 B; klient, rollback, restore i pełne bramki pozostają otwarte.

## Delta FALI 958

Przyrost `997c3d643d5af44d75e1057dfd94e9a150154774..dc4149b7037d5f6e1d639f82aeb4b228c5def46c` obejmuje 4 commity i 8 ścieżek. Jedyna zmiana produkcyjna to `gra/src/game/turn-economy.ts` (+9/−2). Brak zmian w `rust-port/**`, `src-tauri/**` i `gra/data/**`.

FALA 958 `7dfc6f7b` wyrównuje pole `wzrostProcent` w prognozie i wyniku tury miast-państw tego samego typu co gracz z neutralną mapą używaną przez rzeczywisty wzrost. `previewCityEconomy` i `advanceCityEconomy` budują mapę przez `growthCivMapForSameTypeRivals`.

Korekta odczytu raportu Obrony: bieżący `main.ts` przekazuje do `advanceCityEconomy` pełne `ownerCivMap`, natomiast neutralne `growthCivMap` przekazuje do `applyPostCentralPopulationGrowth`. Zmiana wpływa więc na raportowany `perCity.wzrostProcent` zwykłej tury, nie jest wyłącznie powtórnym filtrowaniem już neutralnej mapy.

Dowody tematu WEB raportują test modułu 25/0, mutację bazy 19/6, TypeScript bez błędów i pomiar silnika dla ziarna 9191. Pełnej gry w przeglądarce nie zmierzono.

## Wpływ na cztery zakresy Taurus

Niezależny Evaluator i Final Control: **PASS dla statycznego odczytu, BLOCK dla awansu Taurus**.

| Zakres | Werdykt po FALI 958 |
|---|---|
| #417A r2 `ab7071b61` | Historyczne 8/11 PASS zachowuje ważność na swoim SHA. Pin, generator i wektory trybu ręcznego są poza deltą. Etap 9 wymaga pełnej bramki na złożonym drzewie. |
| #417A r3/r4 `c77fe18d` | Historyczne 8/11 PASS zachowuje ważność na swoim SHA. Przypięte oblężenie i kolejka ProdBody są poza deltą. |
| #422 frozen `045f50af` | Natywne Z1 zachowuje PASS wyłącznie dla zamrożonej wersji produktu. Po W9 B nadal wymagane są porównanie pięciu wspólnych ścieżek, pełne bramki i nowe natywne Z1 na złożonym headzie. |
| DYSTANS `a4087f332` | Historyczne 8/11 PASS-WITH-NOTES zachowuje ważność na swoim SHA. Izolowany generator jest poza prognozą i krokiem ekonomii. Pełna regresja musi porównać prognozę z faktycznymi turami oraz zachować pokrycie łańcucha wzrost → żywność/racje → głód armii → wejścia walki. |

## Integralność ROBOCZA

`ROBOCZA-MANIFEST.json` pozostaje niespójny. `sourceSnapshot` wskazuje bazę `997c3d643` i `ea9546fa2`, `bundleBytes=15065333`, a `bundleSha256` zaczyna się od `49162d09`. Pola `wave`, `releaseState`, `source`, `publishPlan`, `releaseScope`, `buildStamp`, `sizeBytes` i `sha256` nadal opisują FALĘ 950.

Potwierdzenie integralności FALI 958 pozostaje **BLOCK** do uzgodnienia metadanych i odczytu zwrotnego artefaktu. Niespójność nie unieważnia historycznych bramek Taurus i nie jest dowodem awarii bundla. Nie poprawiano manifestu — zakres WEB i publikacja wymagają odrębnej autoryzacji.

Odczyt bez testów, Cargo, integracji, ponownego dispatchu i publikacji.

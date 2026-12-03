# Odczyt FALI 950 przed etapem 9 — 3 grudnia 2026

**Zakres:** tylko koordynacja Rust/Tauri. Odczyt bez uruchamiania Cargo, bez ponownego dispatchu W9 B lub #422, bez integracji i bez publikacji.

## Potwierdzone refs

| Ref | SHA |
|---|---|
| `main` | `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4` |
| `codex/rust-port-queue` | `6f7e324fe296912d71951442c7c5ea5cf9a4ba1a` |
| `codex/civ-goal-11-autobot` | `28decbfa8166675511eb22f95835e70548b99e18` |
| `rust-port/parity-v2` | `c8fd76cf77c2ce19911d2d3c6e634190f4c03d70` |
| `codex/taurus-ci-gates-preflight-20261202` przed tym zapisem | `c2e480772141902c1bae7a80f4f3d6c66c0ad96d` |

Filtry Actions `queued`, `in_progress`, `requested`, `waiting` i `pending` zwróciły po 0 wykonań. W aktywnej sesji nie było innego żywego wykonawcy. Nie znaleziono zdalnego commita `5e13622a`, gałęzi W9 B ani świeższego wyniku W9 B. Zdalnie zachowane są dispatch `6e5f7cd6`, kontrakt/czerwony Start `cb786c97` oraz wpis kolejki `6f7e324f` o częściowym wyniku 16/16; klient, rollback, restore i pełne bramki pozostają otwarte. Jedyny slot 3D nadal należy do W9 B.

## Delta `main`

Porównanie `a063997827f7bed2082529a408fa369f571c8442...0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`:

- 14 commitów do przodu, 0 do tyłu, 29 zmienionych ścieżek;
- 0 zmian w `rust-port/**`;
- 0 zmian w `src-tauri/**`;
- zmiana runtime WEB dotyczy progu wojny wymuszonej Kamienia 40→60 i jej opisu/wpięcia w:
  - `gra/data/war-rules-params.json`,
  - `gra/src/game/forced-war-stone.ts`,
  - `gra/src/main.ts`;
- pozostała delta to testy WEB, raporty i publikacja ROBOCZA FALA 950.

## Wpływ na cztery zakresy Taurus

| Zakres | Werdykt po FALI 950 |
|---|---|
| #417A r2 `ab7071b61` | Historyczna bramka 8/11 pozostaje ważna na swoim SHA. Pin `07d2fbd72` nie został zmieniony. Brak awansu; etap 9 nadal wymaga złożonego drzewa i pełnej regresji na aktualnej podstawie. |
| #417A r3/r4 `c77fe18d` | Historyczna bramka 8/11 pozostaje ważna na swoim SHA. Brak bezpośredniego nakładania ścieżek z FALĄ 950. Brak awansu. |
| #422 frozen `045f50af` | Natywne Z1 pozostaje PASS wyłącznie dla zamrożonego kandydata: run [46946936220](https://github.com/maciejsieracki/The-Game/actions/runs/46946936220), Windows/WebView2, realny `engine_command`. FALA 950 nie zmienia frontendu Tauri ani engine. Po W9 B nadal obowiązkowe są pełne bramki i ponowne natywne Z1 na złożonym headzie. |
| DYSTANS-PĘTLA `a4087f332` | Historyczna bramka 8/11 PASS-WITH-NOTES pozostaje ważna na swoim SHA/pinie. `war-rules-params.json` występuje tranzytywnie w grafie WEB, ale generator DYSTANS wywołuje bezpośrednio `resolveCombat` i `fieldPower`, bez kroku tury lub deklaracji wojny. Nie wykazano wpływu progu 40→60 na wynik. Regeneracja F950 byłaby osobnym dowodem dla nowego headu, nie automatycznym unieważnieniem starej bramki. |

## Kontrola końcowa

Niezależna kontrola: **PASS dla zapisu stanu, BLOCK dla awansu**.

- Preflight międzyplatformowy pozostaje zamknięty PASS na runie 821 i kandydacie `e324ea45`; dokumentacyjne zamknięcie to `c2e48077`.
- FALA 950 nie otwiera ponownie defektu infrastruktury CI, ale nie jest objęta bramką złożonego kandydata etapów 9–11.
- Nie wykonano porównania pięciu nakładających się ścieżek W9 B z #422, ponieważ zdalny kandydat W9 B nie został potwierdzony.
- W tej rozmowie oraz w sprawdzonych Goalach/PRZEBIEGU nie ma ECHO dla `R-RUSTPORT-P7-410-TAURI-Z1-INFRA-Q1`. Natywne Z1 #422 nie jest ECHO dla pytania #410. Pytanie nie blokuje niniejszego odczytu ani innych odblokowanych prac.
- Brak zgody na integrację, publikację, produkcyjne wydanie lub pakowanie P11.


## Dodatkowy odczyt `main d6752ee5` — 3 grudnia 2026

Po powyższym raporcie `main` przesunął się z `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4` do `d6752ee5cb59b3f9742c5d161e695f50378ca169` jednym commitem: [Integrate verified #241 manual save evidence](https://github.com/maciejsieracki/The-Game/commit/d6752ee5cb59b3f9742c5d161e695f50378ca169).

Niezależna kontrola: **PASS, bez zmiany werdyktu Taurus**.

- 16 ścieżek, wszystkie w `dyspozycje/**`;
- 0 zmian w `rust-port/**`, `src-tauri/**` i `gra/**`;
- zmiana obejmuje wyłącznie rejestr oraz raporty, obrazy, JSON i odtwarzacz dowodu ręcznego odzyskania zapisu #241;
- blob readbacku FALI 950 jest identyczny przed i po tym commicie (`ff988decccf05815b0504ed14ca330c1680d071b`);
- bramki #417A r2/r3-r4, #422 i DYSTANS zachowują poprzedni status na swoich SHA; żadna nie awansuje;
- stan W9 B bez zmiany: brak zdalnego `5e13622a`, klient/rollback/restore/pełne bramki otwarte, slot 3D nadal zarezerwowany.

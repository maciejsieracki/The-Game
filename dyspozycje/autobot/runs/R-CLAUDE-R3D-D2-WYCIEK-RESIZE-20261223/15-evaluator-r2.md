# Evaluator, runda 2: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WYCIEK-RESIZE-20261223
GOAL: bezpośredni pomiar dowodzi, że zmiana rozmiaru okna, skali DPI i zoomu nie powoduje wycieku zasobów GPU w oknie mapy ani bitwy; znaleziony wyciek jest naprawiony.

## Wynik

- Wycieku nie ma, a test nadal wykrywa celowe wycieki. Skrócenie testu bitwy nie zmieniło pokrycia.
- Czas bitwy spadł z ok. 43 s do ok. 30 s. Kryterium „ok. 30 s” uznaję za spełnione, ale bez zapasu.
- **Do poprawy (Obrona):** test nie używa najmniejszej mapy, choć tak twierdzą kod i raport. Etykieta „Maleńki” nie istnieje w kreatorze i trafia w rozmiar „Mały” (108x74). Najmniejsza mapa to „Malenki”, 76x52.

## ZMIANY/COMMIT

Oceniany commit: `0983901dcab427c7bac11e0d5aac118c7777328b`. Nic nie zmieniłem w kodzie ani nie commitowałem.

Zakres względem dispatchu (`355cea8ed0`) zgodny z allowlistą: nowy `resize_leak_tests.rs`, deklaracja modułu w `mod.rs`, pomocnik pod `cfg(test)` w `runtime.rs`, łatka w katalogu runu. Runda 2 zmienia tylko plik testu i łatkę. Kod produkcyjny bez zmian.

## Ustalenia

1. **`src-tauri/src/gpu3d/resize_leak_tests.rs:426`: zła etykieta rozmiaru mapy.**
   - Przyczyna: `norm_pl_menu_label` (`rust-port/engine/src/domain/mapgen/params.rs:47`) usuwa literę „ń”. „Maleńki” staje się „maleki”, nie pasuje do prefiksu `malen` i wpada w regułę `mal`, czyli „Mały”. Web @ `07d2fbd72` ma te same reguły rozmiaru (`gra/src/map/generator.ts`, `rozmiarFromMenuLabel`), a etykieta w `ui-params.json` to „Malenki”.
   - Pomiar: „Maleńki” daje (108, 74), „Malenki” daje (76, 52).
   - Asercja w `game()` tego nie łapie, bo sprawdza tylko, czy mapa jest inna niż 168x120.
   - Skutek: pomiar wycieku jest poprawny, ale komentarz jest nieprawdziwy, a start testu dłuższy niż trzeba. Z „Malenki” test jest zielony, a wszystkie 20 linii liczników bitwy jest identycznych.
   - Poprawka: użyć „Malenki”, porównywać dokładne wymiary dla obu wariantów (168x120 i 76x52), poprawić komentarz przy `Map::Smallest` (108 x 74, 2 s) i podać zmierzony czas.

## Kryteria końca

| Nr | Ocena | Dowód |
|---|---|---|
| 1 | PRAWDA | 20 zmian na serię; sesja po założeniu miasta z wybraną jednostką; liczniki po każdej zmianie, HAL wypisany jako niedostępny z powodem |
| 2 | PRAWDA | 5 stanów x 4 cykle; cykle 3 i 4 porównywane z cyklem 2 bez tolerancji |
| 3 | PRAWDA | mapa: rozmiary oraz DPI i zoom; bitwa: wszystko naraz; bitwa nad narysowaną mapą na żądanie, zielona |
| 4 | PRAWDA | kopia GPU i droga z `Blitter`; brak pomiaru `Presenter` opisany |
| 5 | PRAWDA | bufor 1687 -> 1692; tekstura 10 -> 15; widok 6 -> 11 |
| 6 | PRAWDA | brak wycieku podany wprost, z tabelą w raporcie rundy 1; mój przebieg to potwierdza |
| 7 | PRAWDA, bez zapasu | czasy niżej; bramki zielone |

### Czas testu bitwy (kryterium 7)

llvmpipe, każdy przebieg osobno. Maszyna była współdzielona z innymi tematami.

| Wariant | Przebiegi | Średnia |
|---|---|---|
| Commit, pierwsza seria (obciążenie 1,5-2,3) | 28,51 / 29,52 / 29,14 / 28,50 / 29,47 s | 29,03 s |
| Commit, druga seria | 33,81 / 29,82 / 30,61 / 33,72 s | 31,99 s |
| „Malenki” (76x52) | 28,12 / 30,63 / 30,18 / 30,76 s | 29,92 s |

- W tabeli nie ma dwóch przebiegów tuż po kompilacji: 37,02 s (commit) i 27,12 s („Malenki”).
- Serie nie szły na przemian, a rozrzut jest duży, więc zysku z „Malenki” nie da się z nich wyliczyć. Może wynieść najwyżej tyle, ile trwa start testu (według Operatora 2,2 s).
- Pozostałe testy: mapa 24,38 s, wykrywanie 17,73 s, cały plik równolegle 31,94 s.

## TESTY

Własny świeży worktree, `REQUIRE_GPU=1`, llvmpipe (Vulkan).

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 148 zielonych, 0 czerwonych, 2 pominięte (`#[ignore]`); 102,06 s; bez SKIPPED |
| test na żądanie `battle_over_a_drawn_map...` | zielony; 163,96 s |
| `clippy --features gpu3d --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |

### Mutacje kodu produkcyjnego (cofnięte)

| Mutacja | Wynik |
|---|---|
| `Blitter::upload` zatrzymuje starą klatkę | czerwone: mapa (textures 8 -> 11), bitwa (4 -> 6) |
| `draw.rs`: bufor uniform zatrzymany co klatkę | czerwona bitwa (buffers 6 -> 11) |
| `World::render` zatrzymuje teksturę klatki (na scaleniu z wip i łatką) | czerwone: mapa (textures 10 -> 15), bitwa (7 -> 12) |

### Scalenie z wip @ `4a8cf38491` (zawiera zmiany D2-5)

- Bez konfliktu; `adaptacja-d2-5.patch` nakłada się czysto, a test woła wtedy prawdziwe `World::render`.
- Pełny `--lib`: 177 zielonych, 0 czerwonych, 3 pominięte (`#[ignore]`); 177,78 s. Clippy z `-D warnings` i fmt czyste. Operator tych bramek na scaleniu nie uruchamiał.
- Próbne scalenia z `claude-d2-klik-lewy-fc` (D2-34) i `claude-d2-gpu-skalowanie-fc` (D2-5): bez konfliktu.

## Uwagi bez wymaganej poprawki

1. Przy integracji trzeba nałożyć `adaptacja-d2-5.patch`. Bez niej test się nie skompiluje, bo używa usuniętego API. Po poprawce ustalenia 1 trzeba sprawdzić, czy łatka nadal się nakłada.
2. Na samej gałęzi tematu test mierzy kopię kroków `World::render`, więc wyciek w `World::render` wykrywa dopiero po scaleniu z łatką.
3. Bitwa nad narysowaną mapą jest `#[ignore]`, więc zwykła bramka jej nie pilnuje.

## NIE_ZMIERZONO

`Presenter` z prawdziwą powierzchnią i swap chain, sprzętowe GPU, DX12, Metal, GL, natywna aplikacja Tauri. Nie powtarzałem pomiaru czasu sprzed zmiany; ok. 43 s pochodzi z raportów Final Control r1 i Operatora r2.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

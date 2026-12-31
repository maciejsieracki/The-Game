# R-CLAUDE-D6-MARSZ-ATAK-HEKS-20261231 (D6-112)

DOMAIN: GAME
Baza: claude-d6-marsz-bitwa-fc@52bbb3d945 (38A+38-B) scalone z wip. Worktree: d6-heks, gałąź claude-wip/d6-marsz-heks.

## GOAL
Marsz z rozkazem ataku kończy się na tym samym heksie co w web (pin 07d2fbd72). Objaw: rozkaz marsz+atak z heksu
sąsiadującego z wrogiem, gdy jednostka ma zapas ruchu, przesuwa atakującego (i stos) na heks wroga (test okna
bitwy: src-tauri/src/gpu3d/field_battle.rs `with_battle` z hexes SCOUT/WARRIOR=130, FOE=131, y=60).

## Kryteria końca
- K1: ustalone z kodu web (gra/src/game/planned-march.ts `isMarchAttackDest`, main.ts marsz i `tryLaunchMarchAttack`,
  rozkaz ataku na sąsiada), gdzie web zostawia atakującego: cytaty plik:linia na pinie i, jeśli się da, pomiar
  uruchomieniem kodu web (esbuild), nie domysł.
- K2: silnik daje to samo dla: start sąsiedni z zapasem ruchu, start dalej z dość dużym zapasem, start dalej bez
  zapasu; widoczny cel. Testy w rust-port/engine/tests; każdy nowy czerwienieje przed poprawką.
- K3: okno bitwy, odwrót (cancel_field_battle) i wynik bitwy stawiają jednostki jak web.
- K4: jeśli web robi dokładnie to samo co port (wejście na heks wroga), brak zmiany kodu; raport z dowodem.
- K5: pełne testy silnika, clippy, bridge_contract, szybkie bramki zielone.

Gdy web nie rozstrzyga: DECISION_REQUIRED z pytaniem A/B/C. Zasad nie wymyślać.

## Allowlista
rust-port/engine/src/domain/{playable_movement.rs,field_battle.rs,playable.rs}, rust-port/engine/tests/**,
rust-port/engine/Cargo.toml (tylko wpisy [[test]] z generate.py), src-tauri/src/gpu3d/field_battle.rs (tylko test),
src-tauri/frontend-v2/src/controller/fixtures/field-battle.json, ten katalog runu.
Zakaz: gra/, DTO/render, mapgen, renderer.

## Dopisek D6 po rundzie 2 (decyzja działu jako autora dispatchu)
K2: przy ścieżce K4 (web = port, brak poprawki) wymóg „każdy nowy test czerwienieje przed poprawką” nie ma zastosowania;
testy charakteryzacyjne wystarczają (opcja A). K3: pozycje w silniku; okno 3D (renderer D2) poza zakresem.
Pliki z merge wip (poza allowlistą) to baza, nie zmiana tematu.

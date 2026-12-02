# Evaluator r3 — R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1
KANDYDAT LOKALNY: e0dc80a6e017e8617b2d4386fe1c96d9c0851c0e
ZDALNY HEAD: b40b59ade423941da2381db1a0336627a50031fd
RUNDY: 3/5

## Zarzut materialny

Lokalny kandydat nie jest potomkiem zdalnego HEAD. Commity `3a1dc9b8...`
i `b40b59ad...` mają identyczne drzewo, lecz równoległą historię od
`c8fd76cf...`. Aktualizacja `e0dc80a6e...` nie byłaby fast-forward.

Wymagana korekta: odtworzyć drzewo r3 w commicie, którego rodzicem jest
dokładnie zdalny `b40b59ad...`, a potem ocenić nowe rzeczywiste SHA przed
przesunięciem refa.

## Pozostałe kontrole

- Diff r3 to jeden poprawnie wcięty komentarz YAML i raport Operatora r3.
- Komentarz nie zmienia semantyki YAML.
- Polecenia, skrypt, filtry, toolchain i kod gry są niezmienione.
- Blob skryptu pozostaje `00e89fb6...`; `git diff --check` przechodzi.
- Brak procesów Cargo i rustc; nie uruchomiono drugiego wykonania.
- Z1, #422 i W9 B pozostają nietknięte.

BLOKADY: lokalny SHA nie jest fast-forward względem zdalnego refa
NASTĘPNY KROK: kandydat z rodzicem b40b59ad, Evaluator r4 i Final Control

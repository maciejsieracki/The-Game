# Obrona r3 — R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1

STATUS: READY
DOMAIN: INFRA
TEMAT: R-RUSTPORT-TAURUS-CI-RUST197-WINDOWS-FMT-Q1
RUNDY: 3/5

## Odpowiedź na zarzut

Zarzut przyjęto. Force-push ani przesunięcie refa do historii równoległej nie
będą wykonywane.

Przez Git Data zostanie utworzony najpierw niepodpięty commit z rodzicem
`b40b59ade423941da2381db1a0336627a50031fd`. Jego drzewo zostanie porównane
z lokalnym zatwierdzonym drzewem. Utworzenie obiektów blob/tree/commit nie
zmienia żadnego refa i nie uruchamia CI.

Dopiero rzeczywisty SHA takiego potomka przejdzie Evaluatora r4 oraz osobny
Final Control. Ref gałęzi może zostać przesunięty wyłącznie zwykłym
fast-forward z lease na oczekiwany `b40b59ad...`.

BLOKADY: brak dla utworzenia niepodpiętego kandydata
NASTĘPNY KROK: utworzyć commit-object, zweryfikować parent/tree, Evaluator r4

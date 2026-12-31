# Decyzja orkiestratora 2026-12-31: wariant B (zostaw jak jest)

Pomiar w 10-operator-r1.md: job Windows 43–70 min (kompilacja ok. 13, binarki testów szeregowo ok. 29, parity i bench ok. 9).
Powód: wariant A (dwa joby) zużywa więcej minut runnera, a o tym koszcie właściciel nie decydował; obecny czas niczego nie blokuje.
Warunek powrotu: po poz. 51, gdy job zacznie zbliżać się do limitu czasu, zgłosić ponownie. Workflow bez zmian.

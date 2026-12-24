# PUBLIKACJA (kierownik działu D3)
WERDYKT FC: PASS-WITH-NOTES, runda 3/5, bez wad do naprawy. Oceniony stan: bb9028e6f. Przed pushem przepisano tylko stopki commitów (drzewo identyczne), a nazwę modelu w raportach zastąpiono znacznikiem; SHA w raportach odnoszą się do commitów sprzed przepisania.
KOLIZJA MUTACJI z 09:10 UTC (wspólny mut.sh, zgłoszona w D3-5): przebieg z rundy 1 nie jest podstawą odbioru. Mutacje wykonali później na nowo Obrona (r2, r3), Evaluator (r2, r3) i FC (r3). Diff źródeł przejrzany przed publikacją: bez pozostałości mutacji.
DLA D2 poz. 8: przepis na podłączenie okna jest w 10-operator-r1.md i client/tests/r3d_bitwa_dto_playback.rs.
DLA D6: (1) łuki trafień liczone z opóźnionego o 160 ms zwrotu atakującego; (2) stan gubi 10 morale, gdy wieża trafi okrążoną jednostkę w trakcie jej aktywacji.
DEPLOY/PUSH: push wyłącznie na rust-port-wip/claude-d3-bitwa-dto-fc; bez merge, PR i deployu.

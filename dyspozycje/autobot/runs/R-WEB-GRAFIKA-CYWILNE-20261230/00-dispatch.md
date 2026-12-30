# R-WEB-GRAFIKA-CYWILNE-20261230 (w kolejce, przed R-WEB-GRAFIKA-BRAZ G4)

Prośba właściciela (2026-12-30): „Dopisz obu” — osadnik i robotnik do poprawy grafik.

GOAL: modele osadnika i robotnika mają jakość co najmniej 5–6/10, w stylu Roblox jak nowe jednostki epoki kamienia z F1041 (commit a3e12ef35).

Kod: gra/src/render/units.ts, gałęzie case 'osadnik' (ok. linii 3856) i case 'robotnik' (ok. 4699). Sprawdź, czy mają warianty per epoka lub cywilizacja, i obejmij je wszystkie.

Sposób pracy i kryteria: najpierw szczegółowy opis, zrzut przed/po, kolor gracza, pomiar draw calli i trójkątów, tsc i testy zielone. Osadnik i robotnik mają wyraźnie różnić się od siebie i od żołnierzy.

Allowlista: te modele w gra/src/render (nowe pliki dozwolone), testy modeli w gra/tools, katalog runu. Zakaz npm run build/dev w gra/, zakaz git add -A. Bez deployu i merge: ocenę robi właściciel; po akceptacji web, potem port Rust.

Model: Sonnet, effort high, wszystkie role.

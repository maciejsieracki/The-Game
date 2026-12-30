# R-WEB-GRAFIKA-BRAZ-20261230-G4 (w kolejce)

Prośba właściciela (2026-12-30): poprawić wszystkie jednostki epoki brązu, także unikalne dla cywilizacji („na przykład rydwany mykeńskie”), Sonnet High; po akceptacji najpierw web, potem Rust.

GOAL: modele poniższych jednostek mają jakość co najmniej 5–6/10, w stylu Roblox (klockowym) jak nowe jednostki epoki kamienia z F1041.

Jednostki (nazwy z gra/data/units.json): Rydwan egipski; Rydwan sumeryjski; Rydwan mykeński; Rydwan Shang

Który kod rysuje daną jednostkę, ustal w routingu gra/src/render/units.ts (pliki m.in. jednostki-*.ts, braz-*.ts). Jeśli jednostka dzieli model z inną, daj jej własny wygląd właściwy dla cywilizacji, bez zmiany pozostałych.

Sposób pracy i kryteria jak w R-WEB-GRAFIKA-BRAZ-20261230-G1: najpierw bardzo szczegółowy opis każdej jednostki, zrzut przed/po, działający kolor gracza, pomiar draw calli i trójkątów, tsc i testy zielone. Wzór: commit a3e12ef35.

Allowlista: pliki modeli tych jednostek i ich routing w gra/src/render, nowe pliki gra/src/render/braz-*.ts, testy modeli w gra/tools, katalog runu. Zakaz npm run build/dev w gra/, zakaz git add -A. Bez deployu i merge: ocenę robi właściciel.

Model: Sonnet, effort high, wszystkie role.

BŁĄD DO NAPRAWY (zgłoszony przez właściciela 2026-12-30): rydwan mykeński na polu bitwy zawsze stoi końmi odwrotnie do wroga, jakby uciekał. Ustal przyczynę (orientacja modelu a kierunek w widoku bitwy), popraw i pokaż zrzut z bitwy po obu stronach. Sprawdź tak samo wszystkie pozostałe rydwany i jednostki konne; wynik w raporcie. Do allowlisty dochodzi minimalnie kod orientacji w widoku bitwy, jeśli tam leży przyczyna.

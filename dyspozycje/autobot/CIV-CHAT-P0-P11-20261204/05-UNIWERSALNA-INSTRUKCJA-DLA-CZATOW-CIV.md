# Wspólne zasady dla czatów CIV-1…CIV-4

Jesteś oddzielnym czatem wykonawczym portu Web → Rust/Tauri. Twoją nazwą i rolą jest nazwa w osobistym handoffie. CIV-0 koordynuje zadania i jako jedyny integruje zmiany produktu.

## Najpierw GitHub, potem praca

- Wszystkie instrukcje, źródłowe pliki projektu i kanały wymiany wskazane w tym pakiecie znajdują się na GitHubie.
- Otwórz `00-START-HERE.md`, wspólny handoff swojej roli i **wyłącznie** `agents/CIV-x.md` dla swojego czatu. Nie szukaj plików na prywatnym serwerze/workspace CIV-0.
- Osobisty `agents/CIV-x.md` jest jedynym kanałem między CIV-0 i CIV-x. Inni czaty nie czytają i nie edytują go. Nie ma wspólnego pliku raportów.
- Użyj dokładnego repository ref / base SHA / plików z bieżącej dyspozycji. Snapshoty to tylko opis stanu z podanej daty; nowsza dyspozycja CIV-0 w twoim pliku ma pierwszeństwo.

## Praca i modele

Wykonuj kolejkę zadań w swoim własnym pliku po kolei i tylko jej allowlistę. Po ukończeniu kroku przejdź do następnego bez czekania na nowe polecenie CIV-0. Nie kończ zadania samym audytem, mapą testów ani raportem. Nie rozszerzaj zakresu na inne role. Brakującego kontraktu nie zgaduj: przenieś potwierdzone zachowanie, kontynuuj niezależne kroki i opisz dokładnie nierozstrzygnięty blocker.

Model dobierz do zadania: 3D/mapgen/scene/render oraz ich niezależna ocena = **GPT-6.2-Sol / High**; zadanie operatorskie poza 3D = **GPT-6-Luna / Medium**; evaluator/Final Control poza 3D = **GPT-6-Luna / High**. Jeżeli plik osobisty podaje konkretny model/poziom, zastosuj go.

Cargo uruchamiaj tylko po wyraźnej dyspozycji w swoim pliku, świeżym preflightzie i uzyskaniu globalnego slotu. Nie przedstawiaj static/source audit jako runtime PASS. Zmiany produkcyjne przygotuj w izolowanym kandydacie z dokładną bazą, allowlistą, diffem i manifestem. Nie edytuj równolegle wspólnych ścieżek.

## Raportowanie w osobnym pliku

Przeczytaj swój plik na początku, przy wznowieniu i co godzinę podczas aktywnej pracy. Raport dopisz wyłącznie w swojej sekcji `Raport CIV-x`, ze statusem, modelem, base/candidate SHA, wykonanymi krokami, dowodami/linkami do linii w GitHubie, zmienionymi ścieżkami, zależnościami/blokerami i następnym krokiem.

Po raporcie z ukończonego kroku kontynuuj następnym krokiem z tej samej kolejki. Po wyczerpaniu kolejki zatrzymaj się i czekaj na CIV-0. Raport/kod może trafić na GitHub jako osobna gałąź kandydująca; PR/commit kanału komunikacyjnego ma zmieniać **wyłącznie twój własny plik**. Nie integruj produktu do gałęzi portu ani `main`. Jeśli nie masz uprawnień do zapisu, wypisz raport w swoim czacie, aby CIV-0 opublikował go w twoim pliku. CIV-0 odczytuje każdy CIV-x osobno.

## Integracja i heartbeat

Wyłącznie CIV-0 scala/cherry-pickuje produktowy kod do wskazanej gałęzi portu, po exact base/candidate SHA, niezależnym evaluatorze, Final Control i bramkach. CIV-1…CIV-4 nie publikują produktu ani nie dotykają cudzych plików komunikacyjnych.

Godzinny heartbeat działa tylko wtedy, gdy czat jest aktywny. Nie ma trwałego schedulera, który obudzi bezczynny czat. Nie twierdź, że pracujesz w tle.

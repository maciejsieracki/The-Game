# REPIN ekonomii · Łodzie rybackie · Rozpoznanie

**TEMAT:** R-RUSTPORT-REPIN-DRYFT-LODZIE-RYBACKIE-ROZP-Q1. **RUNDA:** 1/5. **DATA:** 2026-12-02. **DOMAIN:** INFORMATIONAL. **ŚCIEŻKA:** B, odrębne role Codex. **MODEL + EFFORT:** Operator, Evaluator, Final Control i warunkowa Obrona Operatora — `gpt-6-luna / high`.

## Wyzwalacz

Bieżący odczyt kolejki właściciela, pozycja 9, i przejście #420 do osobnego wykonawcy. Historyczny pomiar `f207ea6b1be33069d2fd2821f3bef774c8834e40` pozostawił otwarte pytanie, które źródło premii łodzi trafia do Rust. To wąski odczyt poza aktywnym tematem 3D i bez kolizji z W7 oraz #310 D6.

## GOAL

Ustalić drogę premii łodzi rybackich od pinu Web do konsumentów Rust i wskazać minimalną aktualizację kontraktu wraz z zależnymi wektorami.

## Kryteria końca

PRAWDA po uzyskaniu wszystkich dowodów: (1) porównanie danych i rzeczywistej funkcji Web dla istniejących i aktualnych przypiętych źródeł, (2) rozpisane wywołania katalogu JSON i sztywnego wariantu Rust, również dla zasięgu produkcyjnego i ścieżki ładowania, (3) wskazanie testów i źródeł wymagających aktualizacji z przykładami różnicy, (4) granica zależności od #304/#310 oraz testowalny plan czerwony → zielony → mutacja. Istniejące bramki kodu będą należeć do późniejszego wdrożenia. Podaj pełne SHA, identyfikatory źródeł, wartości i komendy odtworzenia. FAŁSZ przy braku materiału umożliwiającego odtworzenie wniosku.

## Allowlista i izolacja

Odczyt `rust-port/engine/{data,src,tests}`, wskazanych modułów i danych `gra/`, raportu `REPIN-DRYFT-POMIAR-20261111.md` oraz odpowiednich dokumentów portu. Jedyny możliwy zapis jest ograniczony do raportów i materiałów dowodowych w katalogu runu. Baza Rust `98136c80b643fb256f6fa012386961586722b147`. Pin historyczny WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, dodatkowy odczyt porównawczy `a063997827f7bed2082529a408fa369f571c8442`; odczyt porównawczy sam nie zmienia pinu portu. Izolacja przez odczyt obiektów Git i osobne katalogi ról w scratch, bez zmian indeksów ani istniejących worktree. Bez Cargo i bez build/dev `gra/`.

## Reguła przeciw samooszukiwaniu

Źródło danych lub zielony test funkcji pomocniczej sam nie dowodzi zachowania w działającej turze. Pokaż łańcuch wywołań do rzeczywistego konsumenta; jeśli łańcuch urywa się na funkcji testowej, wskaż dokładną lukę. Statyczny odczyt oddziel od pomiaru wykonania i nie wyprowadzaj efektu całego tyku z wartości premii bez uwzględnienia warunków jej naliczenia.

## Naprawa i granice

Evaluator zgłasza ponumerowany, odtwarzalny defekt. Obrona tylko przy konkretnym zarzucie; po decyzji NAPRAW kolejna runda utrzymuje to samo ID i licznik, maksymalnie 5 rund. Brak zmian gry, zapisów, danych pinu, ustalonych reguł i workflow. Publikacja dokumentacji tylko na gałęzi roboczej.

## Obieg

Operator → niezależny Evaluator → warunkowa Obrona → niezależny Final Control → zapis wyniku na gałęzi kolejki. Po rozpoznaniu odrębny dispatch zmian kodu wymaga potwierdzonego zakresu i miejsca na bramkę silnika.

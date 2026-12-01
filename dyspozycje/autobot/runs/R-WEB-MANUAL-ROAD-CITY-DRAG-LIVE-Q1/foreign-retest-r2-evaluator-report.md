# Niezależny raport — retest ręcznej drogi do obcej Ostii, runda 2

**Werdykt: PASS-WITH-NOTES dla obserwacji UI i salda; nie rozstrzyga przyczyny odmowy.**

**Przedmiot:** artefakty `foreign-retest-r2-*` z commita `9db15680e600bae7c217e3d50c51e41119099e17` (9db15680), run `R-WEB-MANUAL-ROAD-CITY-DRAG-LIVE-Q1`.

## Niezależna weryfikacja

Odczytałem raport, JSON, runner i pięć PNG z commita. Następnie odtworzyłem zachowany runner na `gra-robocza/Gra-ROBOCZA.html` w izolowanym headless Chromium przez lokalny HTTP, bez zmiany kodu gry i bez zapisu/pushowania.

Replay odtworzył scenariusz: Rzym/owner 0 `(29,49)`, Ostia/owner 15 `(31,52)`, tura 1. Przed gestami odczyt runtime `__civTest.state().praca` wyniósł 120, snapshot HUD 120, a widoczny HUD również 120. Panel pokazywał cenę Drogi `30 P`. W obu przeciągnięciach podczas gestu i po puszczeniu runtime oraz HUD pozostały na 120; tura pozostała 1, a owner Ostii 15. Runner zgłosił brak podglądu trasy. Zrzuty otwarcia/podglądu/powrotu są z tym zgodne: oba miasta są widoczne, koszt wynosi 30 P, chip Pracy pokazuje 120, a przy próbie widać toast odmowy. Po puszczeniu nie widać zbudowanej drogi. Dwa żądania `favicon.ico` zakończyły się 404; strona i test przebiegły dalej.

## Ocena granic wniosku

Dowody popierają wniosek, że te konkretne ręczne gesty do obcej Ostii zostały odrzucone przy saldzie wystarczającym na etykietowany koszt 30 P. Rozbieżność wcześniejszego zrzutu z wartością 0 jest usunięta: w tej rundzie obraz, JSON i odtworzony runtime są spójne co do 120.

Nie można przypisać odmowy wyłącznie warunkowi właściciela miasta. Toast mówi, że droga musi łączyć się z miastem lub istniejącą drogą; test nie izoluje reguły „własne miasto jako koniec” od filtra korytarza/terytorium ani innych warunków kwalifikacji trasy. Ponadto runner nie odczytuje bezpośrednio warstw drogi wszystkich heksów: brak budowy jest potwierdzony brakiem widocznej drogi i brakiem zmian obserwowanych przez runner w saldzie, turze i rekordzie właściciela, nie pełnym audytem mapy. Raport nie dowodzi ogólnej reguły dla wszystkich tras ani samej przyczyny odmowy.

## Test i ograniczenia

- Uruchomiono: `node /dev/shm/road-foreign-retest-valid.cjs` na serwowanym lokalnie bundlu, Chromium headless, oddzielny kontekst.
- Wynik: oba gesty bez zmiany salda/HUD (120 → 120), tury i właściciela Ostii; label kosztu 30 P; brak podglądu i brak widocznej budowy.
- Nie uruchamiałem dodatkowych testów jednostkowych/integracyjnych: pytanie dotyczyło dowodu live i jego zakresu. Dwa 404 favicon nie blokowały testu.
- Bez zmian produktu, bez commitowania i bez pushowania.

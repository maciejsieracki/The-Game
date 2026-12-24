# Poprawka działu po CI (poz. 33)

CI 51430166214 na 31f714caa: czerwony krok „Testy frontend-v2” (23 z 388), `fatal: invalid object name '07d2fbd72'`.
Przyczyna: checkout w CI jest płytki, a lista pobieranych pinów weba nie zawierała 07d2fbd72, używanego przez nowe wpisy ledgera i strażnika kompletności. Lokalnie pełna historia to ukryła.
Zmiana: jedna pozycja na liście pinów w .github/workflows/frontend-v2.yml (plik poza allowlistą dispatchu). Bez zmian w testach i narzędziach.
Poprawka powstała po Final Control i nie przeszła osobnej rundy; dowodem jest próba w płytkim klonie i przebieg CI na gałęzi.

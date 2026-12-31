# Pomiar pamięci: src-tauri/frontend-v2/src/main.newgame-error.test.mjs

TEMAT: R-CLAUDE-R3D-D2-TEST-NOWA-GRA-PAMIEC-20261231 · RUNDA 1/10 · baza: bf909463da (gałąź claude-wip/d2-test-pamiec)
Środowisko: Node v22.24.0; domyślny limit sterty tego kontenera = 8240 MB (heap_size_limit), nie 2 GB z dispatchu.
Plik testowy: 21 testów, 54 wywołania `assert`. Liczba testów i asercji po pomiarze: bez zmian (kod nie został zmieniony).

## PRZED: wyniki w tym kontenerze

| Limit sterty | Wynik | Uwagi |
|---|---|---|
| domyślny (8240 MB) | 21/21 ok | 14,6 s |
| 2048 MB | 21/21 ok | 18,7 s |
| 1024 MB | 21/21 ok | |
| 512 MB | 21/21 ok | |
| 384 MB | 21/21 ok | |
| 256 MB | FATAL: heap out of memory | 13 testów ok, przerwanie w 14. |
| 160 MB | FATAL: heap out of memory | 7 testów ok |

Nie udało się odtworzyć przerwania przy 2 GB z dispatchu (18 z 21). Przy 2048 MB plik przechodzi w całości.

## Szczyt pamięci (próbkowanie co 50 ms, domyślny limit)

- heapUsed szczyt: 587,0 MB
- RSS szczyt: 709,0 MB

## Żywy stos po GC po każdym teście (--expose-gc, afterEach w pliku pomocniczym poza zakresem zmian)

Po teście 1: 76,9 MB. Po teście 13: 255,8 MB. Po teście 21: 351,8 MB. Wzrost ok. 14 MB na każdy test, GC tego nie zwalnia, więc to nie są śmieci przejściowe, tylko trzymane referencje.

## Co trzyma pamięć (zmierzone)

1. Każde wywołanie `bootMain` (src/viewRefresh.fixture.mjs:28) buduje świeży bundle (`main.js` + 8 chunków, ok. 2,5 MB źródła, `bundle()` do nowego katalogu mkdtemp) i robi `await import()` nowego URL. Moduły ESM zostają w mapie modułów do końca procesu. W tym pliku jest ok. 22 rozruchów (12 wierszy tabeli + 10 innych testów). To jest główny udział: rzędu 13 MB na rozruch.
2. Okna jsdom: `window.close()` nie zwalnia okna. Osobna sonda (20 zamkniętych `JSDOM`) podniosła żywy stos o ok. 22 MB, czyli ok. 1,1 MB na okno. Fixture nie zamyka okna.
3. Hooki `test.after` wywołane w ciele testu działają per test (sprawdzone sondą), więc nie są przyczyną.
4. Eksperyment: dodanie `app.W.close()` do sprzątania w pliku testowym NIE zmieniło wyniku przy 256 MB (13 testów ok). Eksperyment został cofnięty; drzewo robocze jest czyste.

## Dlaczego nie da się tego naprawić w zakresie allowlisty

- Podniesienie limitu sterty: zakazane przez dispatch, nie wykonano.
- Ponowne użycie bundle między rozruchami: niemożliwe bez utraty świeżego stanu modułów `main.ts`, dlatego fixture buduje za każdym razem od nowa.
- Zamykanie okien i ponowne użycie: wymaga zmiany `src/viewRefresh.fixture.mjs`, a ten plik nie jest w allowliście (allowlista obejmuje `src/**/*.test.mjs` i `tools/test-*`). Samo zamknięcie okna nie wystarcza (punkt 4).
- Podział pliku na 2-3 pliki `src/main.newgame-error-*.test.mjs`: dispatch dopuszcza to jako jedyną drogę, ale wymaga zduplikowania ok. 100 linii pomocników, a każda linia nowego pliku to nowy kod. Reguła kod-EN wymagałaby `i18n-allow` przy każdym polskim literale (np. „Wróć do kreatora”, „Nowa gra”). To duża zmiana wymagająca decyzji właściciela.

## Wniosek

Przyczyną jest zachowanie fixtures: każdy rozruch dokłada ok. 14 MB trzymanej pamięci (moduły ESM bundle i okno jsdom), a GC tego nie zwalnia. Żeby plik przeszedł przy niższym limicie, trzeba albo zmienić fixture (poza allowlistą), albo podzielić plik (wymaga decyzji właściciela). Kryterium 1 (przejście przy 2048 MB) w tym kontenerze jest spełnione już przed zmianą.

## Otwarte kwestie

- Różnica między dispatchem (przerwanie przy 2 GB) a tym kontenerem (przejście przy 384 MB) nie jest wyjaśniona. Przy wzroście 14 MB na test 2 GB wymagałoby ok. 130 rozruchów, a plik ma 22. Może to być inna wersja Node na runnerze CI lub inny limit domyślny.

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D4-PLAN-P6-25-20261223
GOAL: aktualny dokument planu P6.25 dla generatora map: moduły M00-M18 z zakresami linii webu z pinu 07d2fbd72, stanem i miejscem w porcie.

ZMIANY/COMMIT: oceniany `2f7f73952bff78d4178a98cda01ad72648206e6c` wobec bazy `a10691f04`. Kodu nie zmieniałem i nic nie commitowałem.

## Wynik

Zakresy linii są poprawne i odtwarzalne. Wszystkie pięć kryteriów jest spełnionych. Dokument ma dwie nieścisłości w opisie stanu portu (niżej); obie da się poprawić w allowliście, a stany modułów się nie zmieniają.

| Kryterium | Wynik | Mój pomiar |
|---|---|---|
| 1. Wiersz dla każdego modułu | PRAWDA | 26 wierszy, zbiór jak w starej tabeli; wszystkie SHA z `stany.json` leżą w historii, a ich tytuły pasują do modułów |
| 2. Powtarzalny skrypt | PRAWDA | `licz_linie.py`, `porty.py` i `zrob_dokument.py` uruchomione od nowa dają pliki identyczne z commitem; 0 błędów kontroli |
| 3. Funkcje dodane i usunięte | PRAWDA | osobne porównanie list funkcji wyrażeniem regularnym, bez drzewa składni: 31 dodanych, 0 usuniętych, te same nazwy co w dokumencie |
| 4. Pliki historyczne i test | PRAWDA | diff `rust-port/`, `gra/` i runu P6-M00 pusty; `p6_m00_skeleton` 5/5; dokument mówi, co zastępuje i gdzie to leży |
| 5. Losowe funkcje | PRAWDA | 40 losowych wierszy sprawdzonych własnym poleceniem na `git show` pinu: 40 zgodnych; skrypt Operatora: 744/744 |

## Ustalenia

1. `dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md:1077`, sekcja 4 (od linii 214) i wiersz M16 w sekcji 1: dokument nie podaje, że port nie ma `listTypes`.
   - W webie to wewnętrzna funkcja `createImprovementBuildApi` (pin, `improvement-build.ts:1654-1684`). Składa listę ulepszeń panelu budowy z powodem blokady.
   - Port pomija ją świadomie (`improvement_build.rs:1644`, „bez `listTypes`"; raport M16 odłożył ją do rundy 2). W `rust-port/engine/src` i `src-tauri/src` nie ma jej odpowiednika ani `getImprovementLockHint`.
   - Wiersz 1077 pokazuje funkcję jako przeniesioną, bez uwagi, a sekcja 4 pomija ten brak.
   - Oczekiwana poprawka: uwaga przy `createImprovementBuildApi` (w `porty-wyjatki.tsv`), pozycja w sekcji 4 i wzmianka w wierszu M16 (`stany.json`). Stan „częściowy" zostaje.
2. Ten sam plik, wiersz M01 w sekcji 1 (`stany.json`, M01): uwaga „wszystkie funkcje mają port" jest nieprawdziwa.
   - `climateZoneAt` (`gen-helpers.ts:216-221`) nie ma portu, co mówi wiersz 244 tego samego dokumentu. W webie woła ją `render/mapRenderStyle.ts:777`.
   - Legenda w linii 224 określa „nie dotyczy" jako diagnostykę, postęp lub mechanizmy przeglądarki. Nie obejmuje to `climateZoneAt` ani `hexHasRudaDeposit` (funkcja bez wołających).
   - Oczekiwana poprawka: w M01 napisać, że port mają wszystkie funkcje poza `climateZoneAt`, używaną tylko przez render. Legendę uzupełnić o funkcje spoza generatora i funkcje bez wołających. Stan „zrobiony" jest zgodny z definicją dokumentu.

## Sprawdzone bez zastrzeżeń

- Luka stadniny (M16) jest prawdziwa: `is_livestock_unlocked_for_placement_hex` nie ma warunku sąsiedniej stadniny, a pin go ma. Kierownik działu powinien ją zarejestrować; nie ma jej w `ZADANIA-DZIALOW.md`.
- Pozostałe zmiany pinu w M16 i M14, które przeczytałem w kodzie, są w porcie: droga na heksie z ulepszeniem, rzeka u sąsiada, posterunek przy granicy, kandydaci z terytorium fortów, bramka epoki stadniny, pierwszeństwo miast i kolejność fortów.
- Wszystkie 773 wskazania `plik.rs:linia` w dokumencie trafiają w definicję o podanej nazwie.
- M12: poprawka `5bba5e869` istnieje i nie leży w bazie. Raport D4-24 potwierdza zgodność nazw w sesji (10 map, 0 różnic).

TESTY:
- `cargo test --locked --test p6_m00_skeleton`: 5 passed, 0 failed (kompilacja 17 min).
- `git diff --check a10691f04 HEAD`: czysto. Diff = allowlista.
- Testy negatywne: zmiana jednej linii w dokumencie daje 1 niezgodność z 744; nałożony zakres w starej tabeli daje 7 błędów kontroli.
- Clippy i pozostałe testy pominięte zgodnie z dispatchem.
- Wierności funkcji portu nie mierzyłem; dokument mówi, że opiera się tu na STAN-MAPGEN.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

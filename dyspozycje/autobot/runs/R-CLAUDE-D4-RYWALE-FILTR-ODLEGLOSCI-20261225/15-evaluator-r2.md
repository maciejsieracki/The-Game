STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI-20261225
GOAL: Po założeniu pierwszego miasta gracza sesja portu ma te same miasta-państwa typu gracza i te same miasta obcych cywilizacji co web (pin 07d2fbd72); strzeże tego test z wektorami z uruchomionego pinu.

Zachowanie gry jest zgodne z webem na wszystkim, co zmierzyłem. FAIL wynika z jednej rzeczy: bramka KOD-EN, która blokuje CI, jest czerwona na ocenianym commicie c4f54c993. Raport Operatora podaje dla niej 0 trafień.

## Ustalenia do naprawy

1. `rust-port/engine/src/domain/playable/first_city.rs:175`: zmieniona linia komentarza jest po polsku („bez limitu miast i terytorium…”). `check-new-code-en.mjs` z parametrami z dispatchu daje 1 trafienie i exit 1, tak samo w świeżym worktree i w worktree tematu. Oczekiwana poprawka: przepisać komentarz (linie 175-176) po angielsku, zatwierdzić i powtórzyć kontrolę NA commicie; ma dać exit 0. W raporcie rundy sprostować „0 trafień”. Kodu i testów nie trzeba zmieniać.

## Co sprawdziłem sam (świeży worktree z c4f54c993)

- Zakres wobec 3c17d28ee: 18 plików, wszystkie w allowliście. `push_city`, `playable.rs`, `render_frame.rs`, CSV i limity bez zmian. W `src/` nie ma mutacji próbnej.
- Poprawka A zgodna z `cities.ts:1119` i `:1303-1305`. Poprawka B zgodna z `spawnPendingSameTypeRivals` w `main.ts` (`c.startCityState = true` zaraz po `foundCityAt`). Pozostałe wywołania `check_can_found` odpowiadają webowi: obce klastry `foundCityAt(..., isCS)`, miasto bonusowe `(false, true)`.
- Wektory testu wygenerowane ponownie z pinu: identyczne bajt w bajt. Generator wycina funkcje z `main.ts` i ich nie przepisuje.
- 63 mapy z rundy 1 (zapisane dane webu Operatora): 0 różnic.
- 12 WŁASNYCH map spoza zakresu Operatora (seedy 4242 i 90210, ląd 30% i 20%, Malenki i Mały, 4 typy świata, po 4 miejsca założenia, web uruchomiony przeze mnie): 0 różnic w 48 założeniach. W 4 z tych map web odrzuca kandydatów.
- `KNOWN_GAPS` usunięte wraz z obsługą.
- Mutacje, każda kompiluje się i czerwieni test (liczba założeń z różną listą miast): cofnięcie A 7, cofnięcie B 2, pominięte sprawdzenie odległości 14, odwrócona kolejność kandydatów 19.
- `p6_d4_civ_capacity`: test kontrolny liczy progiem zapisanych danych i jest zielony. Walidacja sesji jako ignored na innych seedach (Malenki kontynenty 30%, seedy 4-6): zgodna. Próbkę powtórzyłem dla dwóch komórek nazwanych w dispatchu, liczby jak w raporcie: kontynenty 20% 2704 → 2859 miast i 113 → 129 wierszy; wyspy 20% 2896 → 2950 i 131 → 137.
- Kandydat z `render_frame.rs:1292` potwierdzony w kodzie: `startCityState` nie jest przekazywane. To osobny temat.

ZMIANY/COMMIT: brak zmian kodu; oceniany c4f54c99331ef3ae7a136bd22f51894b5376a797.

TESTY (1.100.1):
- pełne suite_g04: 380 zdanych, 0 błędów, 4 pominięte; suite_g06: 325 zdanych; suite_guard: 7 zdanych;
- clippy `--locked --all-targets -D warnings`: exit 0; `cargo fmt --check`, `git diff --check`, `generate.py` (0 zmian): zielone;
- KOD-EN: 1 trafienie, exit 1, CZERWONE (ustalenie 1); poza tym 1 ostrzeżenie nieblokujące.
- Nie powtarzałem pełnego silnika ani klienta. W logach Operatora: silnik 5827 zdanych, 0 błędów; klient 0 błędów. Pozostałych 7 komórek próbki pojemności też nie liczyłem.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Obrona (jeden komentarz i ponowna kontrola KOD-EN), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

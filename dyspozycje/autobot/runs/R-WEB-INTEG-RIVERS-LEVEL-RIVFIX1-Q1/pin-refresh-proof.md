# pin-refresh-proof — map-lakes-end-test, piny BASE_RIVER (RIVFIX1 r2)

Warunek z dispatchu r2 punkt 2: piny rzek w gra/tools/map-lakes-end-test.cjs wolno odświeżyć tylko z dowodem.

(a) Zmiana pochodzi od kandydata, nie od main F1006–F1010.
Test uruchomiony na SAMYM kandydacie 502f6108b (worktree --detach 502f6108b, bez scalenia z main, z tym samym plikiem testu):
- rzeki: liczba heksów 3725, liczba ścieżek 626, hash b5d4a2e3 (log: /tmp/rivfix1/lakes-cand.log)
- wynik: 22 PASS / 3 FAIL (3 FAIL = tylko trzy piny rzek, stare 3287/497/f43965fd)
Wartości identyczne jak w r1 (scalenie na 269880848): 3725 / 626 / b5d4a2e3. Zatem różnica 3287→3725 jest w kandydacie.

(b) Wszystkie pozostałe asercje jezior zielone: na kandydacie 22 PASS (jednostkowe wąskie, szerokie, determinizm, integracja bez rzek, statyczne).
Po scaleniu z main F1010 i odświeżeniu pinów: 25 PASS / 0 FAIL (log: /tmp/rivfix1/lakes-merged.log, LAKES_EXIT=0).

(c) Zmiana liczby rzek dla tej konfiguracji (Kontynenty 168×120, ziarno 42, rzeki wysokie) jest zamierzona:
river-level-density-test (D1/D2) wymaga ściśle high > medium > low w liczbie pól rzek; kandydat wprowadza poziomy gęstości
Mało < Normalnie < Dużo (komentarze w commit kandydata 502f6108b, gra/src/map/gen-helpers.ts). Stare piny 3287/497 były
zmierzone na bazie sprzed tych poziomów i nie są już właściwą wartością.

Komentarz testu zaktualizowany: piny są teraz względem kandydata 502f6108b, nie względem bazy 118dbc683.

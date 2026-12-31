# 15-evaluator-r2 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: Ocena commita a0ede700ee (gałąź claude-wip/d5-macierz), baza 625e500a. Diff względem bazy: 7 plików. Zmiany kodu: `.github/workflows/tauri-gpu3d.yml` (nowy job `ignorowane-plan`, `needs` i `strategy.matrix` w jobie `ignorowane`), `tools/ignorowane-testy.mjs`, `tools/ignorowane-testy.test.mjs`. Reszta to katalog runu. Commit a0ede700ee dotyczy wyłącznie `14-operator-r2.md`. Ocena w świeżym worktree na a0ede700ee, usunięty po ocenie. Nie zmieniano kodu, nie commitowano. Raport zapisany tylko w worktree tematu (untracked, jak raporty r1).
TESTY:
- `node tools/ignorowane-testy.mjs --straznik` = `ignorowane-testy: OK: 17 #[ignore] w zrodle, 17 wpisow na liscie, wszystkie z powodem`, exit 0.
- `node tools/ignorowane-testy.mjs --grupy` = 5 grup: `src-tauri|gpu3d|lib|dev` (9 testów: T01, T02, T03, T08, T09, T10, T11, T16, T17), `src-tauri|gpu3d|lib|release` (5: T04–T07, T15), `rust-port/renderer|-|test:pick_terrain_accel|release` (T12), `rust-port/renderer|-|test:view_frame_objects|release` (T13), `rust-port/renderer|gpu|test:view_frame_objects|dev` (T14). Suma 9+5+1+1+1 = 17, czyli zbiór pełny i rozłączny.
- Budżet ręcznie: największa grupa = 9×900 + 3600 (budowa) + 3600 (rezerwa konfiguracji) = 15300 s = 255 min ≤ 360 min. Pozostałe grupy mieszczą się z zapasem.
- Mutacja w worktree (timeout-minutes 360 → 200): `--straznik` exit 1, komunikat `group src-tauri|gpu3d|lib|dev: timeout-minutes 200 is too short: tests + build + setup reserve = 15300 s, limit 12000 s`. Przywrócono, `git status` czysty.
- Mutacja run-step (usunięte `--grupa "$GRUPA"`): `--straznik` exit 1, komunikat o wymogu `--uruchom --grupa`. Przywrócono.
- `--uruchom --grupa` bez klucza: exit 2 z komunikatem po angielsku. `--grupa nie-ma`: exit 2 z listą dostępnych grup.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: tests 763, pass 763, fail 0, exit 0.
- `actionlint .github/workflows/tauri-gpu3d.yml`: exit 0.
- `git diff --check 625e500a..a0ede700ee`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base 625e500a`: 0 trafień blokujących, exit 0, ale 11 ostrzeżeń (patrz ustalenie 2).
- Nie uruchamiano Cargo ani testów GPU; nie było potrzeby, bo kod Rust się nie zmienił. Katalog CARGO_TARGET_DIR nie powstał.
BLOKADY: Brak technicznych. Zmierzonych czasów testów nadal brak (lista nie ma pola z czasem, w repo nie ma logów CI). Koszt +30–40 min (5 części, każda z apt i Rust) pozostaje szacunkiem. Pierwszy realny przebieg wymaga ręcznego workflow_dispatch po integracji, decyzja właściciela.
RUNDY: 2/10
NASTĘPNY KROK: Orkiestrator decyduje o ustaleniach 1–2 (rozszerzenie allowlisty albo poprawka nazw). Po ich zamknięciu: Final Control (runda 2) z tym samym ID, potem integracja. READY_FOR_DEPLOY nie wystawiono.
DEPLOY/PUSH: NIE WYKONANO

## Sprawdzenie zgodności raportów z diffem
- Numery linii w `14-operator-r2.md` i `12-obrona-r1.md` zgadzają się: `tauri-gpu3d.yml:278` (ignorowane-plan), `:311` (ignorowane), `:319` (matrix), `tools/ignorowane-testy.mjs:400` i `:601` (komunikaty po angielsku).
- Zarzuty Final Control r1 odpowiednio obsłużone (zarzut 1 przez allowlistę, zarzuty 2–3 zgodnie z kodem).
- Odchylenie trailera commita od dispatchu jest zgłoszone w `12-obrona-r1.md` i zgodne z atrybucją systemową. Nie jest wadą.

## Ustalenia
1. Allowlista rozszerzona poza dispatch. Dispatch: „ALLOWLISTA: .github/workflows/tauri-gpu3d.yml (tylko job ignorowane)”. Commit dodaje nowy job `ignorowane-plan` (timeout 10 min, bez budowy i testów) i zmienia `needs`/`strategy.matrix` w jobie `ignorowane`. Operator uzasadnił to w `14-operator-r2.md`: matrix nie może czytać outputu z tego samego joba. Uzasadnienie techniczne jest poprawne, ale rozszerzenie nie zostało zatwierdzone w dispatchu ani przez orkiestratora. Oczekiwane: albo jawna akceptacja orkiestratora (dopisać do dispatchu), albo wariant w zakresie allowlisty: statyczna lista grup w `strategy.matrix` jobu `ignorowane` plus strażnik sprawdzający równość tej listy z `--grupy` (w `tools/ignorowane-testy.mjs`, `sprawdzBudzety`). Plik: `.github/workflows/tauri-gpu3d.yml:278–319`.
2. Nazwy nowego kodu po polsku (K4: „Nowy kod po angielsku”). Checker KOD-EN daje 11 ostrzeżeń (nie blokują): `tools/ignorowane-testy.mjs:376` (`sprawdzBudzety`), `:603` (`budzety`), `:675` (`wczytajListe`), `:680` (`sprawdzListe`); `tools/ignorowane-testy.test.mjs:34, 496, 498, 501, 503, 509, 511` (nazwy testów i wywołania `sprawdzBudzety`). Oczekiwane: przemianować na angielskie (np. `checkTimeBudgets`, `loadList`, `checkList`) i ponownie uruchomić checker oraz `node --test`. Zgłoszenie 2 z Final Control r1 („KOD-EN ... nie wymagają poprawki”) jest więc w tym miejscu niezgodne z K4, bo K4 mówi o nowym kodzie.
3. Nota: pozostałe polskie komunikaty `blad:` (`tools/ignorowane-testy.mjs:279, 334, 337, 364, 370, 432, 436, 577, 591, 693`) są sprzed tematu, poza diffem. Zgodnie z dispatchem nie są do poprawy w tym temacie.
4. Nota: K2 („zbiór uruchamianych testów identyczny”) jest pokryty testem `planGrup` (partycja: każdy wpis w dokładnie jednej grupie) i `filtrujGrupe`. Brak testu, że union zrzutów matrix jobów = pełna lista, bo matrix jest dynamiczny. Jest to akceptowalne, ale warto wiedzieć.
5. Nota: budżet czasu używa rezerwy 3600 s na konfigurację (szacunek, opisany w kodzie jako szacunek). Strażnik sprawdza więc arytmetykę limitów, nie realny czas.

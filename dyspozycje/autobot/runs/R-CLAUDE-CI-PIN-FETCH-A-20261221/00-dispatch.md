# DISPATCH R-CLAUDE-CI-PIN-FETCH-A-20261221 (część A; B = --no-fail-fast)
GOAL: CI rust-engine.yml przestaje padać na `p6_siege_tactics_loop_body_pin.rs:815` (dir_mutant_selftest_wykrywa_zamiane_kierunkow): obiekt pinu 07d2fbd72 musi być dostępny w checkoucie CI (oba joby, Linux i Windows).
ŹRÓDŁO: raport CI-ODCZYT-3 (run 50755325917): płytki checkout, pin nie jest przodkiem HEAD, leży tylko na gałęziach wip/*.
ALLOWLISTA: `.github/workflows/rust-engine.yml` (tylko). Zakaz zmian w gra/, testach, kodzie.
ZAKRES: po kroku Checkout w obu jobach dodać krok pobrania pinu (np. `git fetch --no-tags --depth=1 origin 07d2fbd72...pełny SHA`; jeśli serwer nie pozwala na fetch po SHA — fetch gałęzi zawierającej pin, ustal którą przez `git branch -r --contains`). Pełny SHA odczytaj `git rev-parse 07d2fbd72`. Zachowaj `working-directory: .` tam, gdzie wymagane (incydent CI-WIN-WORKDIR).
TESTY: lokalnie: `git clone --depth=1` repo do /tmp scratch, wykonaj dodaną komendę i `git cat-file -e <PIN>:gra/src/battle/battleScene.ts` → sukces; YAML poprawny (python yaml.safe_load). Nie pushować — CI potwierdzi orkiestrator.
KOD: nowe nazwy/komentarze po angielsku (ECHO E1).
ZAKAZY: push, PR, merge, deploy.

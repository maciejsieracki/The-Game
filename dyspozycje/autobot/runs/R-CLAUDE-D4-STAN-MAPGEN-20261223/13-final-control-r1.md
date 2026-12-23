STATUS: PASS-WITH-NOTES
DOMAIN: GAME (tylko odczyt)
TEMAT: R-CLAUDE-D4-STAN-MAPGEN-20261223
GOAL: Istnieje aktualny na bazie 5aa0efdb94417e67f092d17a29505f7cdf74b92e dokument STAN-MAPGEN.md, z którego wynika, które funkcje generatora webu są wiernie przeniesione, które faktycznie wykonuje sesja, i jaka jest pełna lista luk z liniami web i port, przypisana do pozycji D4 2-20.
ZMIANY/COMMIT: sprawdzono b012e26ae783501bc902494a9a1cec45ec3903fc w świeżym worktree. Final Control nie zmieniał wytworu.

## Werdykty
1. ODDAL (naprawiony). Własny graf TypeScript po 541 plikach gra/src: 0 wierszy „bez wołających" z wołającym (64 takie wiersze), a wszystkie podane odwołania „web: plik:linia" istnieją.
2. ODDAL (naprawiony). Własny graf z inicjalizatorami stałych: 0 funkcji ścieżki generateMap bez wiersza, 0 rozbieżności ścieżki i zakresu linii. 686 wierszy (646 + yieldMain + self.onmessage + 38). Cztery dodane funkcje wskazują istniejące funkcje portu.
3. ODDAL (naprawiony). Lista zgodna z grep PlayableTerrain:: po engine/src; pominięto tylko fixture i kod testów, co dokument mówi.
4. ODDAL (naprawiony). hex_city_score (ai_turn_core.rs:1067, wołane :1140) i scout_step (:1272, wołane :1601) są w pozycjach 8 i 9 oraz L6 i L7. Korekta linii webu (planScoutExploreStep ai.ts:1371, wołane :4373) jest prawidłowa; build_ai_turn_input nie ma wołającego.
5. ODDAL (naprawiony). Własny pomiar 9 map daje dokładnie liczby z tabeli L8 (10-86 przy opcjach portu, 11-80 przy opcjach webu).

## TESTY
- Baza jest przodkiem: tak. Diff od bazy: 00-dispatch.md i STAN-MAPGEN.md; gra, rust-port i src-tauri bez zmian. git diff --check: czysty.
- Kryterium 1: PRAWDA; tabela obejmuje 11 plików, łańcuch PlayableGame::new do generate sprawdzony w kodzie.
- Kryterium 2: PRAWDA; jak w pkt 1 i 2. 684 wskazania portu trafiają w istniejące linie; różne nazwy odpowiedników przejrzano.
- Kryterium 3: PRAWDA; pozycje 2-20 mają stan, każdy podany SHA integracji jest przodkiem bazy.
- Kryterium 4: PRAWDA; lista zgodna z grep generate_map_opts, generate_map i SESSION_MAP_GENERATOR_LEGACY.
- Kryterium 5: PRAWDA; sekcja 7. Kryterium 6: PRAWDA.
- L1: web z pinu, 9 map; złoża, teren, nazwy złóż, nakładki i wioski identyczne z tabelą sekcji 4. Dodanie samego worldDensity zeruje różnice, ścieżki rzek są równe.
- NIE_ZMIERZONO: testy Rust i generator Rust (temat bez cargo); kolumna „sesja" sprawdzona wyrywkowo, nie wiersz po wierszu.

## Checklista §16b
1 dispatch jest, GOAL bez zmian (zmieniona ścieżka B na A i dopisek, przed rundą 1). 2 to samo ID. 3 każdy zarzut ma odpowiedź i werdykt. 4 uwaga niżej nie dotyczy GOAL ani kryteriów. 5 runda 1/5. 6 patrz uwaga. 7 temat niedzielony. 8 same ODDAL.

## Uwaga (poza kryteriami)
REJESTR-PROSB-I-ZADAN.md nie ma wpisu tego tematu (plik poza allowlistą); wpis należy do orkiestratora.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: kierownik działu dodaje raporty do runs/<ID>/, push na rust-port-wip/claude-d4-stan-mapgen-fc, meldunek do orkiestratora
DEPLOY/PUSH: NIE WYKONANO

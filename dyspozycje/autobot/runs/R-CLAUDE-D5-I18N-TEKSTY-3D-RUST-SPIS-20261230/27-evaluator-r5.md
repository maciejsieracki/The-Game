STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy. Ocena rundy 5 (commit 5defc5bf3b): zakres diffu, zamknięcie trzech ustaleń FC r4, zgodność liczb i dowodów z kodem.
ZMIANY/COMMIT: Oceniany commit 5defc5bf3becf4a6ea2d64b01823a7b9abf43bc9 (gałąź claude-wip/d5-teksty-3d). Zakres względem bazy dbfaf6865a: 2 pliki, oba w katalogu runu (`SPIS.md`, `26-operator-r5.md`). Zgodne z allowlistą. Brak zmian w `gra/` i w kodzie. Evaluator nie zmienił kodu i nie commitował. Worktree oceny (detached, z commita) usunięty. Raport zapisany tylko w worktree tematu jako untracked, bez commita.
TESTY:
- Zakres diffu: `git diff --name-only dbfaf6865a 5defc5bf3b` wskazuje wyłącznie katalog runu. Zgodne z allowlistą.
- `git diff --check dbfaf6865a 5defc5bf3b`: OK.
- Świeży worktree z 5defc5bf3b: liczby §Liczby odtworzone skryptem `buduj-wiersze-r4.py` uruchomionym bez `--zapisz` z katalogu `rust-port/`: DZ_B D3 49, D6 899, D4 34; KLUCZ_RECL 25; NEW 0; MISSING_IN_SCAN 0; WEB_TAK_B 416, WEB_NIE_B 265, WEB_NU_B 301; TST 456/287/301 (B). Zgodne z tekstem SPIS.md. Skrypt nie zapisał żadnego pliku.
- Niezależny przelicznik tabeli B (Python, bez skryptu): 1026 wierszy (w tym 1 wiersz 605 z `\|` w treści, policzony poprawnie); 982 kandydatów + 44 NIE TEKST GRY; widoczność: NIEROZSTRZYGNIĘTE 855, NIEWIDOCZNE OBECNIE 127; „stały” 740, format 241/242 (zgodnie z uwzględnieniem wiersza 605); web tak 416 / nie 265 / nieustalony 301; locales/pl tak 215, podciąg 34. Zgodne z §Liczby.
- Weryfikacja odwołań z ustaleń r5 w `rust-port/`:
  - `engine/src/domain/render_frame.rs:678–684`: wzorzec `match label` z `"Łatwy"|"easy"` na :680, `"Normalny"` na :679, `"Trudny"` na :681; wynik `Ok(1/2/3)`. Zgodne.
  - `render_frame.rs:751` (definicja `BATTLE_EXCLUDED_TYPES`) i `:768` (`.contains`). Zgodne.
  - `siege_surrender.rs:379–381` wzorzec `match` (Normalny/Łatwy/Trudny). Zgodne.
  - `ai_turn_attack.rs:59` (definicja) i `:126` (`.contains`); `siege_battle_adapter_unit.rs:865` (definicja) i `:892` (`.contains`). Zgodne.
  - `diplomacy_truce_flow.rs:167` (wywołanie) i `:24` (import). Zgodne.
  - `siege_battle_session.rs:975` (wywołanie `install_body_inputs`) i `:52` (import). Zgodne.
  - `ZADANIA-DZIALOW.md:239` (poz. 53), `:243` (57), `:244` (58), `:246` (60). Zgodne.
  - `dyspozycje/autobot/workflow/DZIALY.md:7` i `:11`. Zgodne z opisem.
- Weryfikacja wierszy 1025 i 1026: treść, plik i linia zgodne z kodem (`diplomacy.rs:3786` „Traktat handlowy zawarty”; `siege_battle_adapter_body.rs:495` format `strona {s}: cialo {} jednostek, adapter {}`). Klucze proponowane zgodne z tabelą.
- Klucze `ng-level-easy/normal/hard` istnieją w `locales/pl/newgame.ftl` i `locales/en/newgame.ftl`. Zgodne z kolumną klucza dla wierszy 130, 131, 711, 712, 788, 789.
- Wiersze 1025 i 1026 wskazane w SPIS.md pod numerami 1368 i 1369 NIE są wierszami 1025 i 1026. Pod tymi numerami linii leżą wiersze 1017 i 1018. Wiersze 1025 i 1026 są w SPIS.md pod liniami 1376 i 1377 (`grep -n -E '^\| (1025|1026) \|'`).

BLOKADY: brak blokad technicznych. Jedna wada dowodowa w zakresie tematu, opisana w ustaleniach.

USTALENIA (wszystkie w zakresie tematu, defenseNeeded=true):
1. [ważny, poprawka ustalenia FC r4 nieprawidłowa] `SPIS.md:4`, `SPIS.md:66`, `SPIS.md:67`, `SPIS.md:76` oraz `26-operator-r5.md` (sekcja TESTY i BLOKADY): ustalenie 2 z FC r4 (numery wierszy 1025–1026) zostało oznaczone jako „poprawione na 1368–1369”. To nieprawda. Oczekiwana poprawka: zamienić „1368” na „1376” i „1369” na „1377” we wszystkich czterech miejscach SPIS.md (oraz w raporcie operatora r5 i w nagłówku RUNDA). Po poprawce zweryfikować: `grep -n -E '^\| (1025|1026) \|' SPIS.md` daje linie 1376 i 1377 (lub nowe numery po ewentualnej zmianie długości pliku, o ile zmiana nie dodaje linii przed tabelą B).
2. [nit, czytelność dowodów] `SPIS.md:73`, `SPIS.md:74`, `SPIS.md` §Korekty względem rundy 5 oraz BLOKADY w `26-operator-r5.md`: numery wierszy 130, 131, 788, 789 (i pozostałe) są podawane bez oznaczenia tabeli. Numery 1–199 istnieją w tabeli A (renderer, np. wiersz 130 = `renderer/src/models/unit_core/routing.rs:734`) i w tabeli B (silnik, np. wiersz 130 = `siege_surrender.rs:380`). Oczekiwana poprawka: przy każdym odwołaniu w korektach dopisać „tabela B” (albo sam plik:linia).
3. [nit, sformułowanie dowodu] `SPIS.md:73` (Korekty r5, ustalenie 3): zdanie „Dla wszystkich sześciu wierszy wyjście do ekranu idzie przez klucze locales `ng-level-*`” przedstawia jako ustalone to, czego łańcuch do ekranu nie został prześledzony (wszystkie te wiersze mają status NIEROZSTRZYGNIĘTE i „łańcuch do ekranu nie prześledzony”). Klasyfikacja jest zachowawcza i poprawna, ale uzasadnienie powinno mówić: „klucz wskazany w kolumnie klucza”, a nie „wyjście idzie przez”. Oczekiwana poprawka: przeformułować na zdanie o kluczu z kolumny, bez twierdzenia o drodze do ekranu.

OCENA POZOSTAŁYCH KRYTERIÓW:
- K1: każdy wiersz ma plik:linia, treść, widoczność, sposób powstania, klucz lub propozycję i dział. Widoczność potwierdzona: 0. Wiersze ograniczone do jednego skoku są oznaczone NIEROZSTRZYGNIĘTE zgodnie z dopiskiem dispatchu. Dział client → D2 jest oznaczony „do potwierdzenia”. Zgodne.
- K2: metoda jest powtarzalna (skrypty w katalogu runu, odtworzone przez Evaluatora). Testy, logi i atrybuty są wykluczone z uzasadnieniem. Zgodne.
- K3: oznaczenia parytetu web i testów zgodne z liczbami (416/265/301 oraz 456/291/372 dla całości). Zgodne.
- K4: liczby (widoczne 0, niewidoczne 140, nierozstrzygnięte 979, NIE TEKST 106) zgodne z tabelami po przeliczeniu. Zgodne.
- Reguła przeciw samooszukiwaniu: zachowana. Brak trafienia grep nie został użyty jako dowód braku tekstu.

RUNDY: 5/10
NASTĘPNY KROK: Operator r6 poprawia wyłącznie pozycje 1 (i ewentualnie 2–3) w katalogu runu, z zachowaniem allowlisty. Następnie Evaluator r6 (lub Final Control, według obiegu) sprawdza tylko zmienione miejsca i pełny przelicznik z pkt 1.
DEPLOY/PUSH: NIE WYKONANO

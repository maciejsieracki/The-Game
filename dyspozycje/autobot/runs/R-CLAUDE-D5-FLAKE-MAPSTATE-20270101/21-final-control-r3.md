STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność src-tauri/frontend-v2/src/main.mapState.test.mjs z poz. 198 (nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.
ZMIANY/COMMIT: Stan końcowy 2140b97b6be666b323f3b56b4b35fc3e57d40c96 (gałąź claude-wip/d5-flms). Merge-base z bazą 5018a5b10b1cd78d7a332805e673d8b38171631d = 5018a5b10b (przodek stanu końcowego). Zakres base..HEAD: 7 plików, wyłącznie w katalogu runu (00-dispatch, 10, 12, 14, 16, 18, 20), 375 wierszy dodanych. Kod testu (src-tauri/frontend-v2/src/main.mapState.test.mjs) i tools/** NIE zmienione. Zakres = allowlista. FC nie zmienił kodu i niczego nie commitował; worktree weryfikacyjny usunięty.
TESTY:
  Baza i dispatch: `git show 61c74de5c8:.../00-dispatch.md` linia 9 → `BAZA: 5018a5b10b1cd78d7a332805e673d8b38171631d`; `git show claude-wip/d5-flms:.../00-dispatch.md` bez dopisków rund (plik niezmieniony od 61c74de5c8; `git log` pokazuje jeden commit dotykający dispatchu). `git cat-file -t 5018a5b10b` → commit. `git merge-base` = 5018a5b10b.

  Tabela K1 (kryterium K1 z dispatchu: odtworzyć opis i warunki z poz. 198; 20 powtórzeń w tych warunkach i 20 pod obciążeniem). Pomiar na 2140b97b6b, polecenie: `cd src-tauri/frontend-v2 && node --test src/main.mapState.test.mjs` z preloadem zegara (`NODE_OPTIONS=--import .../fc-r3-clock.mjs`, Date startuje od FAKE_BASE_MS i biegnie w realnym tempie; zegar systemowy nie zmieniony), env TZ i LANG jak niżej.
    | Warunki | Przebiegi | Wynik każdego przebiegu | Czas real (s) | Czas user (s) |
    |---|---|---|---|---|
    | kD-FC: TZ=Pacific/Kiritimati, 2027-01-01T12:00Z, LANG=C (ICU en-US) | 20 normal | 20/20: pass=23 fail=0 skipped=1 rc=0 | 14,4–15,1 | 7,8–8,4 |
    | kD-FC, obciążenie: 4 pętle CPU (`sh -c 'while :; do :; done'`), zatrzymane po pomiarze | 20 | 20/20: pass=23 fail=0 skipped=1 rc=0 | 17,4–24,2 | ok. 7,9–8,4 |
    | kD-tdat: TZ=UTC, 2027-01-28T23:59Z, LANG=pl_PL.UTF-8 (ICU pl-PL) | 20 normal | 20/20: pass=23 fail=0 skipped=1 rc=0 | (ten sam zakres co FC normal) | 7,8–8,4 |
    | kD-tdat, obciążenie: 4 pętle CPU | 20 | 20/20: pass=23 fail=0 skipped=1 rc=0 | (ten sam zakres co FC obciążenie) | ok. 7,9–8,4 |
    Razem 80 przebiegów, 0 failów, 0 przebiegów z rc != 0. Pomiar zrobiony przez FC, nie przez Operatora. Log: scratchpad/fc-r3-k1.out (wiersze per przebieg) oraz scratchpad/fc-r3-logs/.
    Ograniczenia pomiaru: (a) pl_PL.UTF-8 nie jest zainstalowane w systemie (`locale -a` bez pl); ICU Node przyjmuje pl-PL z LANG, więc formatowanie liczb i dat w Intl jest pl-PL, ale locale systemowe nie; (b) data testu jest emulowana preloadem, nie zegarem systemu; (c) w pomiarze brak wpisu „skipped=1” jako zmiennej — jeden test w pliku jest pomijany we wszystkich przebiegach (stała wartość 1, niezbadana tutaj).

  Kryteria K2 i K3:
    K2 (poprawka, jeśli odtworzone / analiza niedeterminizmu, jeśli nie): nie odtworzono w 80 przebiegach, więc wariant „jeśli nie” (raport z analizą źródeł niedeterminizmu, bez zmian kodu). Zmiany kodu brak (zgodne). Treść analizy w raporcie Operatora NIE była przez FC zweryfikowana (poza zakresem pomiaru).
    K3a: `git diff --check 5018a5b10b1cd78d7a332805e673d8b38171631d 2140b97b6be666b323f3b56b4b35fc3e57d40c96` → brak wyjścia, rc=0. Spełnione.
    K3b: bramka języka `node tools/i18n/check-new-code-en.mjs --base 5018a5b10b1cd78d7a332805e673d8b38171631d --head 2140b97b6be666b323f3b56b4b35fc3e57d40c96` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 7`, rc=0. Spełnione.

  Bramka języka na zakresie po K3 spełniona; brak npm run build/dev; cargo nie uruchamiano (brak bramek cargo w tym temacie; CARGO_TARGET_DIR nie tworzony).

  Pomiar zarzutów (tezy sprawdzone na stanie):
    Z1: `git show 61c74de5c8:...00-dispatch.md` | sed 9 → BAZA 5018a5b10b; `git grep -c bd15a8edc9` w dispatchu (61c74de5c8 i 2140b97) → 0. `git cat-file -t bd15a8edc9` → commit: commit „D5 flms r2: poprawka ustaleń FC r1”, zmienia 10-operator-r1.md i 14-operator-r2.md, czyli to SHA commitu Operatora r2, nie baza. Teza zarzutu (raporty przypisywały bazie z dispatchu SHA bd15a8edc9) była prawdziwa. W stanie końcowym: fraza „Baza z dispatchu” → 0 trafień w całym katalogu runu; 14-operator-r2.md i 18-operator-r3.md mówią już, że baza 5018a5b10b jest zgodna z dispatchem; 16-obrona-r2.md odpowiedź 2 jest oznaczona jako korekta; żadnej prośby o korektę dispatchu do orkiestratora nie zostało (grep „korekt… dispatchu” trafia tylko w zdania negujące taką prośbę).
    Z2: zarzut dotyczył pomiaru wariantu tdat. Zmierzone powyżej (20/20 normal i 20/20 pod obciążeniem, 0 failów). Warunki z raportu poz. 198 (opis błędu) nie zostały zweryfikowane przez FC, bo nie czytano raportów poz. 198 (zakres tej roli); warunki przyjęte z treści zarzutu.
    Uwaga o zakresie czytania: poza targetowanymi poleceniami (`git grep -c` i `git grep -noE` na konkretnych frazach z zarzutów) FC nie czytał treści katalogu raportów. Pierwsze polecenie `git grep 'BAZA:'` na katalogu runu zwróciło także linie z 14, 16 i 20 (tylko linie zawierające „BAZA:”), co jest ujawnione tutaj.

BLOKADY:
  1. K1 „opis błędu z poz. 198” nie zmierzony przez FC (warunki przyjęte z zarzutu 2; raport 198 nie czytany).
  2. K2 analiza niedeterminizmu (wariant bez odtworzenia) — treść nie zweryfikowana przez FC.
  3. pl_PL.UTF-8 niezainstalowane w systemie; wariant tdat mierzony z LANG=pl_PL.UTF-8 (ICU pl-PL), bez locale systemowego.
  4. Data emulowana preloadem (FAKE_BASE_MS), zegar systemu nie zmieniony.
  5. Jeden test pomijany (skipped=1) w każdym przebiegu — nie zbadany.

RUNDY: 3/10 (FC r3). Limit 10 nieosiągnięty.

NASTĘPNY KROK: Obrona r3 / orkiestrator: (1) dopisać do rekordu K1 tabelę tdat z tego raportu (20 normal + 20 pod obciążeniem, 0 failów) i oznaczyć ograniczenia z BLOKAD 3–4; (2) przy zamknięciu poz. 217 zapisać, że K1 zamknięto dla obu definicji kD (FC i tdat) w pomiarze emulowanym, a opis błędu z poz. 198 nie został porównany; (3) treść K2 (analiza niedeterminizmu) zweryfikować przed integracją. Brak zmian kodu: poz. 217 może pozostać bez poprawki testu (nie odtworzona), pod warunkiem zapisu w rejestrze.

Poszczególne zarzuty (rozstrzygnięcie):
  1. NAPRAW (wykonane w 2140b97b6b). Teza prawdziwa; korekty w 14, 18 i 16 są obecne w stanie końcowym; brak prośby o korektę dispatchu. Nic więcej nie trzeba.
  2. NAPRAW (pomiar wykonany przez FC w tej rundzie: tabela K1 powyżej). Pozostałe ograniczenia wpisane w BLOKADY, a zakres K1 przekazany orkiestratorowi w NASTĘPNY KROK.

DEPLOY/PUSH: NIE WYKONANO

# 29-final-control-r5 — R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230
GOAL: Pełny spis tekstów po polsku w rendererze, kliencie i silniku (etap 1, bez zmian kodu), z którego da się rozpisać zmiany na działy. Final Control r5 bada stan b8e3e3430f4c814c9e97b8408f73e7d1e62b0b0c (gałąź claude-wip/d5-teksty-3d) względem bazy dbfaf6865a01321d0d68dd3917aaf23a618ec077.

## ZAKRES I IZOLACJA

- Worktree FC: `git worktree add --detach` na b8e3e3430f; po weryfikacji usunięty (`git worktree remove --force`, `prune`).
- Merge-base b8e3e34 z bazą = dbfaf6865a (zgodnie z BAZA w dispatchu).
- Allowlista: `git diff --name-only dbfaf6865a… b8e3e34…` zwraca 13 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-3D-RUST-SPIS-20261230/`. Poza katalogiem runu: 0 plików. `git diff --check` czysty. Kod nie został zmieniony.
- Katalogu raportów operatora i obrony (26-, 28-, 24-…) nie czytałam (zakaz z zadania FC). Zarzuty oceniam na stanie SPIS.md i repo.

## PomIAR KRYTERIÓW (K1 + dopiski rund)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każdy wpis ma plik:linia, treść, widoczność, sposób powstania, klucz locales, dział | parsowanie tabel A/B skryptem (11 kolumn we wszystkich wierszach; numeracja ciągła 1–199 i 1–1026; wzorzec `plik:linia` w 1225/1225): A 199, B 1026, razem 1225 | spełnione |
| K1 (dopisek r1): widoczność w etapie 1 = jeden skok, NIEROZSTRZYGNIĘTE gdy ≥1 odwołanie; nie liczyć jako widoczne | kolumna widoczności: NIEROZSTRZYGNIĘTE 979 (A 124, B 855), NIEWIDOCZNE 140 (A 13, B 127), „tak/WIDOCZNE” 0 | spełnione |
| K1: łańcuch do ekranu sprawdzony | nie sprawdzany w etapie 1 (dopisek r1 to dopuszcza); wpisy oznaczone NIEROZSTRZYGNIĘTE z komentarzem „łańcuch do ekranu nie prześledzony” | spełnione zgodnie z dopiskiem |
| K2: metoda powtarzalna | `python3 -I …/skan-teksty.py renderer/src` → 179 wierszy, `client/src` → 1, `engine/src` → 1024 (z katalogu rust-port); zgodne z §Liczby | spełnione |
| K2: metoda obejmuje teksty bez polskich znaków | opis metody: zbiory (d) słowa funkcyjne FW i (e) VOC; `Sektor` nie występuje jako literał w renderer/client/engine poza testami (grep: 0); `Oblezenie` występuje tylko w `eprintln!` (playable.rs:2868), wykluczone jako log z uzasadnieniem | spełnione |
| K2: testy, komentarze, logi wykluczone z uzasadnieniem | §Metoda: komentarze `//`/`///`/`//!`, atrybuty `#[…]` (50), `tests`/`#[cfg(test)]`, logi (2 × eprintln!) — każde z uzasadnieniem; `buduj-wiersze-r4.py` bez `--zapisz` daje identyczne liczby (SCAN_LINES 1204, MISSING_IN_SCAN 0) | spełnione |
| K3: teksty będące częścią parytetu z webem lub fixtures oznaczone | kolumny web (gra/) i testy/fixtures; tekst-only: web tak/nie/- = 477/270/372 (A 61/5/71, B 416/265/301), testy tak/nie/- = 456/291/372 (A 62/4/71, B 394/287/301); sumy po 1119 | spełnione |
| K4: liczby: widoczne / niewidoczne / nierozstrzygnięte | NIE TEKST 106 (A 62, B 44); tekst 1119 (A 137, B 982); NIEWIDOCZNE 140; NIEROZSTRZYGNIĘTE 979; widoczne potwierdzone 0; 140 + 979 = 1119; 106 + 1119 = 1225; wszystkie liczby z §Liczby zgodne z przeliczeniem skryptem | spełnione |
| Liczby §Liczby: format `{…}` 248, stały 871, klucz dokładny 250, podciąg 36, brak 585, placeholdery 248 | skrypt: 242+6 = 248; 740+131 = 871; 215+35 = 250; 34+2 = 36; 491+94 = 585; razem 1119 | spełnione |
| Dział (D1/D2/D3/D4/D6 wg ZADANIA-DZIALOW / DZIALY) | tabela A: D1 136 + D2 1 (tekst); tabela B: D3 49, D4 34, D6 899 (tekst); zgodne z §Liczby; ZADANIA-DZIALOW.md:239, :243, :244 to pozycje 53, 57, 58 (wiersze D3 per DZIALY.md:7 i :11 — to zgodne z obroną r4) | spełnione |
| Przydział client → D2 | w spisie oznaczony DO POTWIERDZENIA; dispatch wymaga potwierdzenia przez orkiestratora | NIE DO ZMIERZENIA W FC: decyzja orkiestratora (patrz NASTĘPNY KROK) |
| Zero zmian kodu / allowlista | `git diff --name-only` poza katalogiem runu: 0; `git diff --check`: czysto | spełnione |

Nie da się zmierzyć osobno: (a) potwierdzenie przydziału client → D2 (decyzja orkiestratora, nie FC); (b) pełny łańcuch do ekranu dla 979 NIEROZSTRZYGNIĘTYCH (odłożony do etapu 2 dopiskiem r1); (c) treść 26-operator-r5.md (poza zakresem FC).

## ROZSTRZYGNIĘCIE ZARZUTÓW

1. (ważny, 1025/1026 w SPIS.md) — ODDAL.
   Teza jest fałszywa na stanie b8e3e34. W SPIS.md nie ma ani jednego wystąpienia `1368` ani `1369` (`grep -c -E '1368|1369'` = 0). Wiersze są już pod liniami 1377 (wiersz 1025) i 1378 (wiersz 1026): `grep -n -E '^\| (1025|1026) \|' SPIS.md`. Cytaty w SPIS.md:4, :66, :67, :77 są zgodne z tym stanem. Proponowana poprawka „1368→1376, 1369→1377” NIE może być zastosowana, bo wprowadziłaby błąd (1376 nie jest wierszem 1025, a 1377 jest wierszem 1025, nie 1026). Część zarzutu dotycząca raportu operatora r5 nie jest tu oceniana, bo katalog raportów nie był czytany.

2. (nit, numery wierszy bez oznaczenia tabeli) — ODDAL.
   §Korekty względem rundy 5 (SPIS.md:72) wprost deklaruje, że numery wierszy 130–131, 413–414, 711–714, 762–763 i 788–789 dotyczą tabeli B, a tabela A ma w tych numerach inne teksty. Linie 73–74 oznaczają wiersze „tabeli B” lub stosują to samo oznaczenie. Zweryfikowane na tabeli B: 130 = siege_surrender.rs:380, 131 = render_frame.rs:680, 711 = :679, 712 = :681, 788 = siege_surrender.rs:379, 789 = :381. Wiersze 413/414 mają obie `ai_turn_attack.rs:59`, zgodnie z tekstem. Część zarzutu dotycząca BLOKAD w 26-operator-r5.md nie jest oceniana (katalog raportów).

3. (nit, „wyjście do ekranu idzie przez klucze ng-level-*”) — ODDAL.
   Zdanie w tej postaci nie występuje w SPIS.md (`grep -c 'idzie przez'` = 0). Linia 73 podaje tylko to, co wynika z kolumny klucza locales: dla wierszy 130, 131, 711, 712, 788, 789 (tabela B) klucz `ng-level-easy` / `ng-level-normal` / `ng-level-hard` istnieje w `locales/pl/newgame.ftl:125–127` (potwierdzone). Tekst wprost stwierdza, że droga od klucza do ekranu nie została prześledzona, a wpisy zostają NIEROZSTRZYGNIĘTE.

Ocena zarzutów: wszystkie trzy są ODDALONE na stanie b8e3e34. Żaden nie wskazuje realnej wady wytworu.

## UWAGI NIEZARZUCONE (nie blokują integracji etapu 1)

- Wiersze PLACEHOLDER (format `{…}`, 248 w sumie) w kolumnie klucza mają proponowany klucz, a §Metoda mówi o `-` tylko dla NIE TEKST GRY. To drobna niespójność opisu, bez wpływu na liczby.
- Przydział client → D2 pozostaje DO POTWIERDZENIA. Decyzja należy do orkiestratora.

## WERDYKT

PASS-WITH-NOTES. defenseNeeded=false. Brak ustaleń do naprawy w SPIS.md przed integracją etapu 1. Nie stosować poprawki z zarzutu 1 (1368→1376 / 1369→1377), bo SPIS.md już ma poprawne numery 1377 i 1378.

BLOKADY: brak blokad technicznych. Nie zmierzono: przydziału client → D2 (decyzja orkiestratora), łańcuchów do ekranu (etap 2 wg dopisku r1), zawartości 26-operator-r5.md (poza zakresem FC).

RUNDY: 5/10 (raport FC r5). Po integracji tego etapu zamknięcie tematu należy do orkiestratora.

NASTĘPNY KROK: orkiestrator potwierdza przydział client → D2 i decyduje o przejściu do etapu 2 lub o integracji etapu 1. Final Control nie integruje.

DEPLOY/PUSH: NIE WYKONANO.

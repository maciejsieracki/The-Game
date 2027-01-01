# 25-final-control-r4 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.

## ZMIANY/COMMIT

Final Control nie zmienił kodu ani nie commitował. Oceniany stan: `dd5de232021f627038bb11744aaabb20c2674fce` (gałąź `claude-wip/d5-flms`). Baza `5018a5b10b1cd78d7a332805e673d8b38171631d` jest przodkiem stanu (merge-base zgodny z dispatchem). Diff względem bazy: 9 plików, wszystkie w katalogu runu (allowlista zachowana; zero zmian w `main.mapState.test.mjs`, `tools/**`, `src/`, `gra/`). Ten raport zapisany jako niezacommitowany plik w worktree tematu. Commit rundy Operatora 4: `f3ab2e05496818bddfb1c08a48d9c3e48e3279af` (istnieje, subject „D5 flms operator r4: …”).

## TESTY

Środowisko: świeży worktree detached na `dd5de23`, `npm ci` w `src-tauri/frontend-v2` (60 pakietów, rc 0). Uruchomienie: `FAKE_NOW_ISO=… TZ=… LANG=… LC_ALL=… node --import <fakedate.mjs z poz. 198> --test src/main.mapState.test.mjs`. Cargo nie uruchamiano, `.target` nie powstał. Artefakty (poza repo): `scratchpad/fc-flms/{kD,tdat,kDload,tdatload}/`.

Pomiar Final Control (K1):

| Wiersz | warunki | przebiegi | wynik (pass / fail / rc) | wall (s) |
|---|---|---|---|---|
| kD | data 2027-01-01T12:00Z, `TZ=Pacific/Kiritimati`, `LANG=C`, bez obciążenia | 20 | 20/20: 23 / 0 / 0 | 14,3–15,2 |
| kD + obciążenie | jw. + 6 pętli obciążających | 20 | 20/20: 23 / 0 / 0 | 20,5–29,6 |
| tdat | data 2027-01-28T23:59Z, `TZ=UTC`, `LANG=C.UTF-8` (pl_PL niezainstalowany), bez obciążenia | 20 | 20/20: 23 / 0 / 0 | 14,3–15,3 |
| tdat + obciążenie | jw. + 6 pętli obciążających | 20 | 20/20: 23 / 0 / 0 | 21,8–32,3 |

Zgodność z wynikami Operatora (`10-operator-r1.md`, tabela K1, wiersze kD, kD+obciążenie, tdat, tdat+obciążenie; `22-operator-r4.md`): zgodne, 0 czerwieni we wszystkich seriach.

Kryteria końca (K1–K3 z dispatchu) zmierzone ponownie na `dd5de23`:

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: odtworzyć opis błędu i warunki z poz. 198 | Warunki: definicje kD i tdat przyjęte w `10-operator-r1.md` (proweniencja z raportów poz. 198 nie została sprawdzona u źródła, patrz „nie zmierzone”). Opis błędu (135/136, rc=1, 14 subtestów zielonych): nie odtworzony w 80 przebiegach FC i w 126 przebiegach Operatora | niespełnione w części: warunki przyjęte, błąd nie odtworzony |
| K1b: ≥20 przebiegów w warunkach poz. 198 | kD 20/20 zielone; tdat 20/20 zielone | spełnione |
| K1c: ≥20 przebiegów pod obciążeniem | kD+obciążenie 20/20; tdat+obciążenie 20/20 | spełnione |
| K1d: tabela wyników | tabela powyżej oraz tabela K1 w `10-operator-r1.md` | spełnione |
| K2 (gałąź „nie odtworzono”): raport z dowodem i analizą źródeł niedeterminizmu, bez zmian kodu | Analiza w `10-operator-r1.md`, sekcja „ANALIZA ŹRÓDEŁ NIEDETERMINIZMU”, 5 punktów. Sprawdzone na pliku testu: `grep -n "Date\|TZ\|locale"` bez trafień (punkt 3); `until()` w liniach 194–200, 400×5 ms (punkt 2); `wait(40)` w linii 205, `wait(20)` w liniach 221, 227 (punkt 1); `test.after` w liniach 17 i 27 (punkt 5). Punkt 4 (czerwień na poziomie pliku) niepotwierdzony | spełnione warunkowo; przyczyna nieustalona |
| K2: brak zmian kodu | `git diff --name-only 5018a5b10b..dd5de23` poza katalogiem runu: brak wyników | spełnione |
| K3a: `git diff --check` czysto | `git diff --check 5018a5b10b..dd5de23` rc 0; `git diff --check` w worktree rc 0 | spełnione |
| K3b: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 5018a5b10b1cd78d7a332805e673d8b38171631d --head HEAD` (z korzenia repo): „0 hit(s) … 0 in-scope added line(s) in 0 file(s)”, rc 0 | spełnione formalnie; zakres pusty (runda zmienia wyłącznie `.md`), więc bramka nie bada kodu |

Kryteria niemierzalne (wymienione osobno):
- K1a, część „opis błędu z poz. 198”: nie porównano z raportem z gałęzi `rust-port-wip/claude-d5-tdat-fc` (katalog raportów poza zakresem tej oceny). Jedyne źródło opisu to zapis Operatora.
- Wariant tdat w locale `pl_PL`: nie da się zmierzyć (locale niezainstalowane). Final Control użył `C.UTF-8`, Operator `C`. Zgodność z prawdziwym `pl_PL` nieustalona.
- CPU (user/sys) dla serii obciążonych: nie jest kryterium dispatchu.

## BLOKADY

- Flake nie został odtworzony: 80 przebiegów FC i 126 przebiegów Operatora w warunkach poz. 198, 0 czerwieni. Przyczyna nieustalona; bez odtworzenia nie ma poprawki testu (K2).
- Ograniczenie środowiskowe: brak locale `pl_PL`; data emulowana preloadem, zegar systemu nieruszony.
- Bramka języka w tym temacie sprawdza zakres pusty (tylko `.md`); „0 trafień” nie dowodzi czystości kodu, ale kodu w zakresie nie ma.
- Poz. 217 nie jest zamknięta w rejestrze (prowadzi orkiestrator).

## ZARZUTY

1. NAPRAW (już wykonane w `dd5de23`, brak dalszej zmiany). `10-operator-r1.md:33` zawiera wyjątek: wiersz „tdat” bez obciążenia to pomiar Obrony r3 (`scratchpad/flms/tdatUTC/`); wiersz tdat pod obciążeniem (linia 42) jest pomiarem Operatora r4. Teza zarzutu o braku wyjątku nieaktualna w tym stanie.
2. NAPRAW (już wykonane). `grep -n "FC r3\|raportu FC" 22-operator-r4.md` nie daje trafień; linie 20 i 26 nie zawierają „potwierdzony z raportu FC r3”. Wiersz tdat pod obciążeniem przypisany do pomiaru Operatora r4 (`scratchpad/flms/tdatUTCload/`). Wartości potwierdzone niezależnie przez FC (20/20 i 20/20).
3. NAPRAW (już wykonane). `22-operator-r4.md` (ZMIANY/COMMIT) zawiera SHA `f3ab2e05496818bddfb1c08a48d9c3e48e3279af`; obiekt istnieje i jest commitem rundy Operatora 4.
4. ODDAL. Czerwień na poziomie pliku przy 14 zielonych subtestach nie jest wyjaśniona, ale nie blokuje K1/K2: warunek „nie odtworzono” jest spełniony, analiza istnieje, a nieustalenie przyczyny jest jawnie zapisane w BLOKADACH. Sprawdzenie `--test-reporter=spec` z zapisem stderr nie jest kryterium dispatchu i nie uzasadnia kolejnej rundy. Zalecenie dla orkiestratora: w wpisie poz. 217 zapisać ryzyko otwarte (czerwień z raportu FC nieodtworzona, przyczyna nieustalona).

## RUNDY

RUNDA 4/10. Bez kolejnej rundy; nie wymagana poprawka kodu ani testu.

## NASTĘPNY KROK

Orkiestrator: wpis poz. 217 w rejestrze zgodnie z wnioskiem (flake nie odtworzony w 206 przebiegach, przyczyna nieustalona, ryzyko otwarte). Bez zmian w kodzie.

DEPLOY/PUSH: NIE WYKONANO

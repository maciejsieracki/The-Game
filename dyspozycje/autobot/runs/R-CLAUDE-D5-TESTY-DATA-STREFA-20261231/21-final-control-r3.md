# 21-final-control-r3 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198 — testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca): pomiar K1 pod sztucznymi datami, strefami i LANG; naprawa testów bez osłabiania asercji (K2); zielone w normalnych warunkach i w kombinacjach, które czerwieniły (K3).
Stan zmierzony: 215f9a5ef69a95b9f89293af04a84582640c1ead (gałąź claude-wip/d5-tdat), baza 910c15ff53.

## Zakres i allowlista

- Merge-base: 910c15ff53 jest przodkiem 215f9a5ef6 (`git merge-base --is-ancestor`: ok).
- Commity tematu (4ceb06b6c5 dispatch .. 215f9a5ef6, 7 commitów) zmieniają wyłącznie `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/` (7 plików, A). Zero zmian w kodzie i testach. Allowlista (pliki testów + katalog runu) nie jest naruszona; `git diff --check` czysty.
- Uwaga o zakresie: `git diff 910c15ff53..HEAD` pokazuje 184 pliki, bo gałąź zawiera scalenia wip z innych tematów. To nie są zmiany tematu i nie są objęte tym werdyktem.
- Czytano: dispatch (`00-dispatch.md` z gałęzi). Dopisków rund w dispatchu nie ma: jedyna wersja pliku to 4ceb06b6c5 i zawiera K1-K3. Katalogu raportów rund (10/12/14/16/18/20) nie czytano, zgodnie z poleceniem.

## Tabela kryteriów końca (pomiar na 215f9a5ef6)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Testy node (tools/** oraz src-tauri/frontend-v2 src+tools: 136 plików *.test.mjs / *.test.sh) pod sztucznymi datami, TZ i LANG; lista czerwonych z plik:linia | Bazowo (bez shimu daty, TZ=UTC, LANG=C, po `npm ci --ignore-scripts` we własnym worktree): 136/136 exit 0. Macierz z shimem daty (`--import fakedate.mjs`, przesunięcie zegara) i `env -i`: **1902 przebiegów, 0 czerwonych** (exit 0). Pokryte kombinacje: daty UTC 2027-01-01T00:00Z, 2026-12-31T23:59Z, 2027-01-28T12:00Z, 2026-12-01T00:00Z, 2027-01-01T10:00Z. Dla 2026-12-31T23:59Z: TZ UTC, Pacific/Kiritimati, America/Adak x LANG C, pl_PL.UTF-8, en_US.UTF-8 (9 kombinacji). Dodatkowo TZ C dla dat 2027-01-01T00:00Z, 2027-01-01T10:00Z (Kiritimati: 134/136, przerwane), 2027-01-28T12:00Z, 2026-12-01T00:00Z. Log: `/tmp/claude-0/s/978716030049/scratchpad/fc-r3-run/matrix2.tsv`, bazowy `base.tsv`. | **niespełnione (CZĘŚCIOWE)**: zmierzone 14 z 45 kombinacji planowanych (1902 z 6120 przebiegów); brak pomiaru dat 2027-01-01T00:00Z, 2027-01-28, 2026-12-01 dla Kiritimati/Adak/pl/en. Czerwonych w zmierzonym zakresie: brak. |
| K2. Naprawa testów (nie produktu), bez osłabiania asercji; mutacja czerwieni | Brak czerwieni w zmierzonym zakresie, więc brak czego naprawiać. Nie wykonano mutacji kontrolnej (patrz NOTE 2). Zmian w testach w tym zakresie brak. | **nie dotyczy w zmierzonym zakresie (brak czerwieni)**; mutacja kontrolna niewykonana |
| K3. Zielone w normalnych warunkach i w kombinacjach, które czerwieniły | Normalne warunki: 136/136 (bazowo). Kombinacje zmierzone: 1902/1902 exit 0. Ponieważ żadna kombinacja nie czerwieniła, warunek „zielone w kombinacjach czerwonych” nie ma wejścia. | **spełnione w zmierzonym zakresie** (z zastrzeżeniem NOTE 2) |

### Kryteria niemierzalne osobno (z powodem)

1. Wymiar LANG jako glibc: `locale -a` zwraca tylko `C`, `C.utf8`, `POSIX`. Locale pl_PL.UTF-8 i en_US.UTF-8 nie są zainstalowane na hoście, więc nie da się zmierzyć ich w sensie libc. Zmierzono tylko warstwę ICU przez zmienną LANG (`node -e` pokazuje `pl-PL` -> `1234,5`, `en-US` -> `1,234.5`). Decyzja właściciela (zarzut 2a).
2. Pełna macierz 136 x 36 (zarzut 2b): nie zmierzona; patrz tabela K1.
3. Pomiar w prawdziwym zegarze dnia 1-9 (bez shimu): nie wykonany. Shim daty to przesunięcie `Date.now()`, nie `faketime`, bo `faketime` nie jest zainstalowany (instalacja na hoście poza zakresem FC).

## Zarzuty (numer = numer zarzutu; brak odpowiedzi, więc każdy liczy się jako PRZYJMUJĘ)

1. Brak ustaleń do naprawy przez Obronę w zakresie rundy 3. **ODDAL.** Zarzut prawdziwy w zakresie kodu: runda 3 nie zmienia kodu ani testów (tylko katalog runu), a w zmierzonym zakresie nie ma czerwieni. Luki pozostające przy K1 są opisane w zarzutach 2a i 2b jako decyzje człowieka, nie jako defekty do naprawy.
2a. Doinstalowanie locale pl_PL.UTF-8 i en_US.UTF-8 (`locale-gen`) na hoście testowym. **DO DECYZJI CZŁOWIEKA.** Teza potwierdzona: `locale -a` pokazuje tylko C/C.utf8/POSIX. Zmiana systemu hosta jest poza allowlistą tematu i wymaga właściciela.
2b. Zakres pełnej macierzy 136 x 36 (K1 pozostaje CZĘŚCIOWE). **DO DECYZJI CZŁOWIEKA.** Teza potwierdzona: zmierzono 14 z 45 planowanych kombinacji (1902 z 6120 przebiegów). Decyzja o zakresie i czasie (pełny bieg to kilka godzin na 4 rdzeniach współdzielonych z innymi tematami) należy do właściciela lub orkiestratora.
3. Rejestracja flake `src-tauri/frontend-v2/src/main.mapState.test.mjs:194-199` jako osobnego tematu. **DO DECYZJI CZŁOWIEKA** (rejestracja po stronie orkiestratora). Teza potwierdzona: `grep -i 'flake|mapState' dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md` nie zwraca trafień, czyli wpisu nie ma. Sam flake nie został odtworzony: linie 194-199 to pętla `until` (400 x 5 ms, czyli 2 s) z asercją timeoutu; w 1902 przebiegach plik był zielony.

## NOTE (nie wymaga poprawki Obrony przed integracją, ale osłabia dowód)

1. Dowód kalibracji testu na dacie jest słaby. Wiersz 72 w `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs` różni się między bazą 910c15ff53 (`\d{2}\.\d{2}\.\d{4}`) a HEAD (`\d{1,2}\.\d{1,2}\.\d{4}`). Poprawka jest więc obecna na HEAD. Kontrola: wersja bazowa tego pliku (przywrócona do worktree pod tymczasową nazwą, po teście usunięta) przeszła pod 2027-01-05T12:00Z i 2027-01-20T12:00Z, UTC, C (exit 0). Czerwień z dni 1-9 nie została więc odtworzona w tym shimie. Wniosek „brak czerwieni” jest prawdziwy dla zmierzonego zakresu, ale nie ma dowodu czułości harnessu (brak dodatniej kontroli). Zalecenie: Operator w następnej rundzie powinien pokazać czerwień na kontroli (np. wersja bazowa pod konkretną datą z wymuszonym `Intl`/`toLocaleDateString`), albo odnotować, dlaczego czerwień nie jest odtwarzalna.
2. Bramka `npm run build`/`dev` nie była uruchamiana. Cargo nie było uruchamiane, więc nie było `CARGO_TARGET_DIR` do usunięcia. Zainstalowane node_modules (`npm ci --ignore-scripts`) były we własnym worktree, który usunięto.
3. Worktree FC (`fc-STY-DATA-STREFA-20261231-r3`) usunięto. Gałąź claude-wip/d5-tdat nie została zmieniona.

## ZMIANY/COMMIT

Brak zmian w kodzie i testach. Ten raport jest jedynym nowym plikiem (untracked) w katalogu runu w głównym checkoutcie. Nie commitowano.

## TESTY

- Bazowo, 136/136 exit 0 (UTC, LANG=C, bez shimu daty).
- Macierz: 1902 przebiegi, 0 czerwonych, log w `/tmp/claude-0/s/978716030049/scratchpad/fc-r3-run/matrix2.tsv`.
- Nie uruchamiano natywnej aplikacji Tauri.

## BLOKADY

1. locale pl_PL.UTF-8 i en_US.UTF-8 niezainstalowane na hoście (decyzja właściciela, zarzut 2a).
2. Pełna macierz 136 x 36 nie zmierzona (decyzja właściciela, zarzut 2b).
3. Rejestracja flake poza zakresem tematu (orkiestrator, zarzut 3).
4. Brak dodatniej kontroli czułości harnessu (NOTE 1).

## RUNDY

3/10. Nie wymaga kolejnej rundy Obrony do integracji. Otwarte pozycje to decyzje człowieka.

## NASTĘPNY KROK

Decyzje właściciela (2a, 2b), rejestracja flake przez orkiestratora (3). Jeżeli właściciel zleci pełną macierz lub locale, wykonać to w następnym obiegu. Dodatnia kontrola (NOTE 1) jest zalecana przed zamknięciem K2.

## DEPLOY/PUSH: NIE WYKONANO

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false: brak ustaleń do naprawy przez Obronę. K1 pozostaje CZĘŚCIOWE (14 z 45 kombinacji, bez locale glibc), K2 bez dowodu czułości, K3 spełnione w zmierzonym zakresie.

# 17-final-control-r2 — R-CLAUDE-D5-TESTY-DATA-STREFA-20261231

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-DATA-STREFA-20261231
GOAL: Poz. 198: testy zależne od daty, strefy czasowej i locale (jak perf-report-pl-en, czerwony w dniach 1-9 miesiąca).
BAZA: gałąź claude-wip/d5-tdat, commit dcdceaccb0 (worktree FC usunięty po weryfikacji)
ZAKRES: allowlista = katalog runu. `git diff --name-only b55d7bb768 dcdceaccb0` = 5 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/` (00-dispatch, 10-operator-r1, 12-obrona-r1, 14-operator-r2, 16-obrona-r2). Merge-base z b55d7bb768 = b55d7bb768 (baza wip zgodna z 14). Brak zmian w `gra/`, brak zmian w testach ani w kodzie.

## ZARZUTY (numer = numer zarzutu z dispatchu)

1. NAPRAW (wykonane w 14 i 16). Flake `src-tauri/frontend-v2/src/main.mapState.test.mjs:194-199` jest w sekcji „LISTA CZERWONYCH / ZGŁOSZEŃ” 14-operator-r2 z plik:linia i statusem „zgłoszony, nieodtworzony w izolacji”. Zweryfikowano artefakty: `tdat/flake-kD.tsv` (5 x rc 0) i `tdat/logs/par-kD-1..5` (5 równoległych przebiegów, każdy `# pass 23 # fail 0`). Rejestracja w rejestrze zostaje po stronie orkiestratora (zgodnie z 14).

2. NAPRAW w 14-operator-r2, NIE DOMKNIĘTE w 10-operator-r1 (patrz ustalenie 1 poniżej). W 14 sekcja TESTY wprost mówi, że locale w kA, kB, kD i w macierzy 5 plików nie zostało zmierzone (`locale -a` = C, C.utf8, POSIX, potwierdzone w tej weryfikacji). Jednak `10-operator-r1.md` (plik w allowlistcie, zatwierdzany w tym samym commicie) nadal podaje etykiety pl_PL/en_US jako pokrycie (L34, L56, L57) i jako „3 locale” (L36).

3. NAPRAW. Sformułowanie w 14 BLOKADY: „K1 jest CZĘŚCIOWE, nie kompletne: zmierzono 136 x 9 (data x strefa, LANG=C) + kA–kD + 5 plików x 36 (wszystkie w locale C). NIE zmierzono 136 x locale, w tym pełnej macierzy 136 x 36.” Zgodne z żądanym brzmieniem. Słowo „kompletne” nie występuje w 14 ani w 16 jako twierdzenie o K1 (grep po dokumentach runu: jedyne wystąpienia to zaprzeczenia).

4. DO DECYZJI CZŁOWIEKA. Instalacja `locale-gen pl_PL.UTF-8 en_US.UTF-8` na hoście testowym: zmiana środowiska (root, poza tematem). Nie rozstrzyga web; nie jest to defekt testu.

## TABELA KRYTERIÓW KOŃCA (K1–K3, z dispatchu; dopisków rund brak poza 14/16)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: inwentarz testów tools/** i frontend-v2 src+tools | `find ... \( -name '*.test.mjs' -o -name '*.test.sh' \) -not -path '*/node_modules/*' \| wc -l` = 136 (1 x `.test.sh`, 135 x `.test.mjs`) | spełnione |
| K1b: daty (dzień 1 i 28, miesiąc 1 i 12, koniec roku, 23:59 i 00:00) x strefy (UTC, Pacific/Kiritimati, America/Adak), LANG=C | Artefakty odczytane i policzone: `tdat/full-matrix.tsv` 1197 wierszy (133 x 9), `tdat/missing3-matrix.tsv` 27 (3 x 9), razem 1224 = 136 x 9; rc != 0: 0. Daty: 2026-12-31T23:59Z, 2027-01-01T00:00Z, 2027-01-28T23:59Z (+ 2026-12-28T00:00Z w dt-matrix). Strefy: po 399+9 wierszy na każdą. Nie uruchamiałem ponownie (koszt). | spełnione (w zakresie data x strefa, LANG=C) |
| K1c: locale pl_PL.UTF-8 i en_US.UTF-8 | `locale -a` = C, C.utf8, POSIX. `tdat/kAkD.tsv` (4 wiersze, rc 0) i `tdat/dt-matrix2.tsv` (180 wierszy, 5 plików x 36, rc 0) oznaczone etykietą locale, ale uruchomione w LANG=C. Brak pomiaru wymiaru locale. | NIESPEŁNIONE (nie zmierzono) |
| K1d: pełna macierz 136 x 36 (data x strefa x locale) | Nie zmierzono (14 i 10 to deklarują). | NIESPEŁNIONE (nie zmierzono; do decyzji człowieka, ustalenie 5 z 14) |
| K1e: lista czerwonych z plik:linia | Jedyna zmierzona czerwień: `src-tauri/frontend-v2/src/i18n/perf-report-pl-en.test.mjs:72` (regex `\d{2}`), zielona po poprawce (patrz K2). Flake `main.mapState.test.mjs:194-199` zgłoszony, nieodtworzony (5/5 zielone). | spełnione (w zmierzonym zakresie) |
| K1f (obserwacja, nie kryterium): granica północy czasu LOKALNEGO | Daty w macierzy są w UTC; przy Kiritimati (UTC+14) 2027-01-01T00:00Z to 14:00 lokalnie, przy Adak 2026-12-31T23:59Z to 13:59 lokalnie. Północ lokalna w tych strefach nie została wprost zadana. Kryterium „23:59 i 00:00” czytam jako czas UTC (zgodnie z metodą operatora); uwaga do doprecyzowania. | nie dotyczy wyniku, nit |
| K2: poprawka testu, nie produktu, bez osłabiania asercji | `git merge-base --is-ancestor 0c0a988037 dcdceaccb0` = tak. Linia 72 zawiera `Data: \d{1,2}\.\d{1,2}\.\d{4}`. Brak zmian w produkcie w tym temacie. | spełnione |
| K2-mutacja: czerwień przy regresji | Odtworzone przez FC w świeżym worktree (kopia pliku, przywrócenie z kopii, `git status` czysty): mutant `\d{2}` przy 2027-01-01T00:00Z UTC → `# pass 3 / # fail 1`; przy 2027-01-28T23:59Z UTC → `# pass 4 / # fail 0`; po przywróceniu 2027-01-01 → `# pass 4 / # fail 0`. | spełnione |
| K3: zielone w normalnych warunkach | `tdat/base.tsv` 133 rc 0 + `tdat/missing3-base.tsv` 3 rc 0 = 136/136 rc 0 | spełnione |
| K3: zielone w kombinacjach, które czerwieniły | `perf-report-pl-en.test.mjs:72` zielony w 9/9 kombinacjach data x strefa (LANG=C); kA–kD zielone. | spełnione (przy LANG=C; locale niezmierzone, patrz K1c) |

Niemierzalne z powodu środowiska: pełny wymiar locale (K1c, K1d). Powód: brak locale pl_PL.UTF-8 i en_US.UTF-8 na hoście, instalacja wymaga roota (ustalenie 4).

Uwaga o K1: temat jest POMIAREM z jawnie określonym zakresem (14 BLOKADY). Kryterium K1 w pełnym brzmieniu z dispatchu nie jest spełnione; w zamkniętym zakresie (data x strefa, LANG=C) spełnione. Zgodnie z wymogiem FC zakres jest opisany w BLOKADACH, więc samo niedomknięcie K1 nie jest tu powodem FAIL.

## USTALENIA

1. FAIL (fałszywa teza w pliku zatwierdzanym w tym commicie): `dyspozycje/autobot/runs/R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/10-operator-r1.md` nadal deklaruje pokrycie locale, którego nie ma:
   - L34: „LANG/LC_ALL: C, pl_PL.UTF-8, en_US.UTF-8”. Należy dopisać, że locale nie są zainstalowane i wymiar locale nie został zmierzony.
   - L36: „Czerwone (9 przebiegów = 3 locale x 3 kombinacje)”. Liczba „3 locale” nie odpowiada realnym przebiegom (LANG=C); zmienić na wynik w LANG=C i zaznaczyć brak pomiaru locale.
   - L56: kA i kB/kD z etykietami pl_PL.UTF-8 i en_US.UTF-8. Dopisać „w LANG=C; locale niezmierzone”.
   - L57: „Macierz 5 plików … z locale: 36 kombinacji x 5 = 180”. Dopisać „wszystkie w LANG=C; wymiar locale niezmierzony”.
   - L68: „Wymiar locale jest więc zweryfikowany tylko częściowo”. Sformułowanie sprzeczne z 14 („NIE zmierzono”); ujednolicić do „NIE zmierzono”.
   - Poprawka: tylko tekst w 10-operator-r1.md, bez zmian testów i kodu.

2. Nieaktualne SHA w rekordach (nit, do oznaczenia jako historyczne w tej samej rundzie): 10-operator-r1.md w sekcji POMIAR PO podaje „HEAD 4ceb06b6c5, wip 3406c5b98d” oraz „rebase na 3406c5b98d”, a 16-obrona-r2.md podaje „BAZA commit 2bf59b164c”. Stan faktyczny gałęzi: HEAD dcdceaccb0, baza b55d7bb768 (potwierdzone `git merge-base`). Dopisać przy tych liniach „stan historyczny; aktualnie dcdceaccb0 / b55d7bb768”.

3. Zarzut 1 i 3 (ustalenia 14 i 16) są zgodne z artefaktami; nie wymagają poprawek poza wyżej wymienionymi liniami w 10.

4. Nit (nie blokuje): kryterium „00:00 / 23:59” w dispatchu można czytać jako lokalny czas strefy; obecna macierz używa UTC. Doprecyzować w 14 (K1f), jeśli operator przyjmie interpretację UTC.

## WERDYKT I DECYZJE

- Zarzut 1: NAPRAW.
- Zarzut 2: NAPRAW w 14; w 10 niedokończone (ustalenie 1). Stąd FAIL.
- Zarzut 3: NAPRAW.
- Zarzut 4: DO DECYZJI CZŁOWIEKA.
- Werdykt ogólny: FAIL (wyłącznie z powodu fałszywych tez w 10-operator-r1.md; stan testów i kodu jest zgodny z deklaracjami). Po poprawce wyłącznie tekstowej w 10 i w 16 (ustalenie 1 i 2) kolejna runda Final Control może wystawić PASS-WITH-NOTES, z zastrzeżeniem, że K1 pozostaje częściowe do decyzji o locale.

## WERYFIKACJA FC

- Worktree świeży, detached na dcdceaccb0, usunięty po pracy (`git worktree list` bez fc-STY). Symlink node_modules z worktree operatora usunięty przed usunięciem worktree; worktree operatora nietknięty.
- Nie uruchomiono ponownie pełnej macierzy 136 x 9 ani 136 x 36; weryfikacja opiera się na policzeniu artefaktów `tdat/*.tsv` i na odtworzeniu mutacji K2 (FC).
- Nie uruchomiono natywnej aplikacji Tauri, nie użyto przeglądarki, nie użyto cargo.

DEPLOY/PUSH: NIE WYKONANO
NASTĘPNY KROK: Operator runda 3: poprawka tekstu w 10-operator-r1.md (ustalenie 1 i 2) i 16-obrona-r2.md (ustalenie 2), commit tylko tych plików; potem Evaluator i Final Control. Decyzje właściciela: (a) locale-gen na hoście testowym (zarzut 4); (b) zakres macierzy 136 x 36 (K1d).
RUNDY: 2/10

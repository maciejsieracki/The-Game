# 13-final-control-r1 — R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101
GOAL: poz. 210 — nieblokujący tryb raportu strażnika języka dla całego drzewa, lista plik:linia wg działu, porównanie z długiem ok. 44 linii, test z kontrolą negatywną, bramki zielone.
ZMIANY/COMMIT: badany stan `dd7f001b560f753b9b74d12cf2b80042344fb243` (gałąź claude-wip/d5-sjca), baza wg dispatchu `505ab8542a820b8c1406a947f7ec3d50a3e32f44`. Zakres zmian względem bazy (5 plików, mieści się w allowliście `tools/**` + katalog runu): `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`, `dyspozycje/autobot/runs/R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101/{00-dispatch.md,10-operator-r1.md,12-obrona-r1.md}`. Nie zmieniano kodu, nie commitowano. `gra/` nietknięte. Worktree Final Control usunięty; nie powstał katalog `.target`; nie uruchamiano cargo ani natywnej aplikacji Tauri.
TESTY: patrz tabela K1–K3 niżej.
BLOKADY: brak blokad technicznych. Pobranie logu CI wymagało `gh api` (repo maciejsieracki/The-Game, job 164462053192), co potwierdziło 44 linie `##[error]`.
RUNDY: 1/10
NASTĘPNY KROK: decyzja orkiestratora w sprawie formy listy plik:linia (zarzut 3). Po tej decyzji integracja przez orkiestratora; Final Control nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## Weryfikacja tez zarzutów i odpowiedzi

Zakres: merge-base z `origin/main` to `a6133784413c`; diff względem bazy dispatchu `505ab854` obejmuje 5 plików (jw.).

### Zarzut 1 — reguła D5 dla testów mapgen — NAPRAW (już zastosowane, zweryfikowane)

- `tools/i18n/check-new-code-en.mjs` linie 1460–1467: reguła `D4 MAPGEN` dla `^rust-port\/engine\/tests\/[^/]*mapgen[^/]*\.rs$` stoi PRZED regułą katalogową D5 (linia 1468 `^rust-port\/engine\/tests\/`). Kolejność pierwszej pasującej reguły jest poprawna.
- `DZIALY.md` wiersz D4 (linia 9) mówi „testy mapgen”, więc przypisanie do D4 ma podstawę w dokumencie.
- Test `D5-210 report: departments follow DZIALY.md…` (`check-new-code-en.test.mjs` ok. linii 1983–2000) sprawdza `mapgen_gen_opts.rs` i `playable_mapgen_d1b.rs` → D4, `p6.rs` → D5 i jest zielony.
- Pomiar: `node tools/i18n/check-new-code-en.mjs --report` → `== D4 MAPGEN: trafienia 11, ostrzezenia 3`, `== D5 CI-NARZEDZIA-I18N: trafienia 22051, ostrzezenia 6955` (zgodne z odpowiedzią).
- Podsumowanie działów w `10-operator-r1.md` (linie 31, 36) zaktualizowane.

### Zarzut 2 — tabela 44 pozycji z logu CI — NAPRAW (już zastosowane, zweryfikowane)

- Pobrałem log jobu 164462053192 (`gh api repos/maciejsieracki/The-Game/actions/jobs/164462053192/logs`): 44 linie `##[error]Polskie…` z pozycją `plik:linia` i słowem (+1 linia `Process completed with exit code 1`, nie pozycja).
- Dopasowanie po `plik:linia` i słowie do `--report` na `dd7f001`: **44/44 trafienia, 0 brakujących**.
- Tabela w `10-operator-r1.md` (punkt 2): 44 wiersze, kolumna „w raporcie” = TAK dla 44/44, kolumna „dział” zgodna z sekcjami `== D… ` raportu dla 44/44 (43 × D5, 1 × D6 — `siege_tactics_pathstep.rs:40`).
- Liczba pozycji Rust/frontend: 10 `.rs` + 34 pozostałe — zgodne z opisem.
- Nit (nieblokujący, bez wymogu zmiany przed integracją): w punkcie 2 podział D5/D6 „wg katalogu” sumuje się do 21 959 z 22 051 trafień D5 (92 trafienia bez wyjaśnienia, brak słowa „pozostałe”); nagłówek „D5 i D6 (29493 trafienia)” obejmuje też D4 (11). Liczby sumują się poprawnie do 29 736 = D1–D3 (243) + D4 (11) + D5 (22 051) + D6 (7 431).

### Zarzut 3 — forma listy plik:linia — DO DECYZJI CZŁOWIEKA

- Teza zarzutu jest prawdziwa: pełna lista nie jest w repo, generuje ją `node tools/i18n/check-new-code-en.mjs --report` (także `--json`). Raport w runie zawiera liczby i przykłady oraz odsyłacz do `/tmp/claude-0/s/978716030049/scratchpad/sjca-report-r1.txt` (6 MB, poza repo, nietrwały).
- K2 dispatchu mówi „lista plik:linia pogrupowana wg działu”; pogrupowanie istnieje w wyjściu komendy (`== D1…D6`), ale w artefakcie runu listy nie ma. Czy wymagać zapisu listy w runie (duży plik, ok. 40 tys. linii), czy uznać komendę za wystarczającą — decyzja orkiestratora. Nie zmieniano formy.

## Kryteria końca (K1) — pomiar na `dd7f001b560f753b9b74d12cf2b80042344fb243`

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: tryb raportu kończy się kodem 0 przy trafieniach | `node tools/i18n/check-new-code-en.mjs --report; echo $?` → trafienia 29736, ostrzeżenia 10423, exit 0; `--report --json` → exitCode 0 | spełnione |
| K1b: tryb raportu obejmuje całe śledzone drzewo w zakresie strażnika | `--report --json`: `files: 2478`, `linesScanned: 964285`; `git ls-tree -r --name-only HEAD` = 22631 plików; reszta wykluczona regułą `outOfScopeReason` (istniejącą, bez zmian) | spełnione (zakres = reguły strażnika) |
| K1c: dotychczasowe tryby i progi bez zmian | `git diff 505ab854 dd7f001 -- tools/ \| grep '^-'` → jedna usunięta linia (lista importów z dopisaniem eksportów); bramka blokująca `--base 505ab854 --head HEAD --mode error` → exit 0 | spełnione |
| K1d: te same reguły wykrywania i dopuszczenia co tryb blokujący | test „the same lines get the same verdicts as the blocking check” w zestawie 938/938 zielonym | spełnione |

## Kryteria końca (K2)

| kryterium | pomiar | wynik |
|---|---|---|
| K2a: liczba linii i lista plik:linia pogrupowana wg działu | nagłówki `== D1…D6` w wyjściu `--report`; lista generowana komendą, nie w runie (zarzut 3) | spełnione (forma listy: DO DECYZJI CZŁOWIEKA) |
| K2b: porównanie z ok. 44 i wyjaśnienie różnicy | `10-operator-r1.md` punkt 1 i tabela punktu 2; weryfikacja 44/44 i dział 44/44 (powyżej) | spełnione |
| K2c: zasada przypisania jawnie oznaczona, gdy niepewna | `DEPARTMENT_RULES` z polem `basis`; heurystyki D3 oznaczone `heurystyka` (test sprawdza 2 takie reguły) | spełnione |
| K2d: test automatyczny z kontrolą negatywną | testy `D5-210 report: control, a clean tree has no findings and exits 0`, `…exits 0 with hits`, `…a dispensation without a reason…exit 2`; `node --test` 938/938 | spełnione |

## Kryteria końca (K3)

| kryterium | pomiar | wynik |
|---|---|---|
| K3a: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` zielone | `# tests 938 / # pass 938 / # fail 0`, exit 0 | spełnione |
| K3b: `git diff --check` czysto | `git diff --check 505ab854 HEAD` → exit 0, brak wyjścia | spełnione |
| K3c: bramka języka 0 trafień we własnych liniach | `node tools/i18n/check-new-code-en.mjs --base 505ab854 --head HEAD --mode error` → `new-code-en: 0 hit(s); 2 warning(s); 283 in-scope added line(s) in 2 file(s)`, exit 0. Dwa ostrzeżenia to polskie literały w fixture testu (`check-new-code-en.test.mjs:1919`, `:1972`), nie trafienia | spełnione |

Kryteriów niemierzalnych: brak. Pomiar czasu CPU nie dotyczy (brak porównań czasów).

## Uwagi do zakresu i procesu

- Pliki w `dyspozycje/autobot/runs/R-CLAUDE-D5-STRAZNIK-JEZYKA-CALOSC-20270101/` z bazy dispatchu są zgodne z allowlistą (katalog runu).
- Worktree `fc-K-JEZYKA-CALOSC-20270101-r1` usunięty (`git worktree remove --force`, `prune`).
- Odsyłacz do `sjca-report-r1.txt` w `10-operator-r1.md` wskazuje na plik poza repo; jeśli ma zostać, warto go przenieść do runu albo usunąć odsyłacz (decyzja przy zarzucie 3).

## Werdykt per zarzut

1. NAPRAW — zastosowane w `287c39d1c2` i zweryfikowane (kolejność reguł, test, pomiar D4 11/3).
2. NAPRAW — zastosowane w `dd7f001b56` i zweryfikowane (44/44 trafień, 44/44 działów). Nit o 92 nierozliczonych trafieniach D5 w podziale katalogowym, bez wymogu zmiany przed integracją.
3. DO DECYZJI CZŁOWIEKA — forma listy plik:linia w artefakcie (patrz wyżej).

## Werdykt ogólny

PASS-WITH-NOTES. Wszystkie kryteria K1–K3 spełnione na `dd7f001b560f753b9b74d12cf2b80042344fb243`. Brak ustaleń wymagających kolejnej rundy (defenseNeeded=false). Otwarte: zarzut 3 (decyzja orkiestratora) oraz nit z punktu 2.

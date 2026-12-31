# 13 — Final Control, runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-NODE24-20261231
GOAL: Żadne `uses:` w `.github/workflows` nie działa na Node 20, a test w `tools/` to pilnuje.
ZMIANY/COMMIT: badany stan 45781594cd01d91c6283a1fabacb3ff99513bc84 (gałąź claude-wip/d5-cache-node24), baza 641d0eda3d26824f9006fe7b95e012e5b2e7188f (merge-base = baza, baza jest przodkiem). Zakres diffu: 7 plików, 313+/2-. Allowlista zachowana: `.github/workflows/tools-testy.yml`, `.github/workflows/frontend-v2.yml` (po 1 linii `uses:`), `tools/workflows-node24.mjs`, `tools/workflows-node24.test.mjs`, katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). `gra/` nietknięte. Nie commitowano niczego w ramach FC (worktree FC usunięty).
TESTY: patrz tabela K1–K4 poniżej.
BLOKADY: brak blokad technicznych. Jedna pozycja do decyzji człowieka (zarzut 3, zmiany łamiące `upload-artifact@v6`) — nie blokuje tej rundy.
RUNDY: 1/10

## Zarzuty

1. ODDAL. Brak wady w zakresie tematu. Pomiary K1–K4 poniżej potwierdzają stan; nie znaleziono wady w kodzie, workflow ani teście.
2. ODDAL (nota, nie wada). Cytowana w zarzucie nazwa testu „every listed entry runs on a non-forbidden runtime except the recorded Node 20 ones" nie istnieje w pliku (`grep` nie znajduje jej; testy w `tools/workflows-node24.test.mjs` to linie 17, 25, 32, 38, 42, 48, 57, 65, 71). Teza merytoryczna jest prawdziwa: test z linii 57 („map snapshot") z definicji tylko utrwala zawartość mapy, a sam komentarz w pliku to mówi. Poprawność wpisów potwierdzono niezależnie przez FC: 8 z 8 wpisów `ACTION_RUNTIMES` zgodnych z `runs.using` w `action.yml` pobranych z raw.githubusercontent.com (K1). Nie wymaga poprawki.
3. DO DECYZJI CZŁOWIEKA. Część tezy jest prawdziwa, część zweryfikowana:
   - Wymóg runnera dla `actions/cache@v5` (≥ 2.327.1) zweryfikowano w README akcji (sekcja v5 i ostrzeżenie „Important changes"). Zmienione joby (`tools-testy.yml` linia 153, `frontend-v2.yml` linia 87) działają na `runs-on: ubuntu-latest` (hostowane, bez self-hosted w `.github/workflows`), więc wymóg jest spełniony przez GitHub; nie wymaga zmiany.
   - Zmiany łamiące `actions/upload-artifact@v6` i jego wymóg runnera NIE są zweryfikowane. README akcji nie ma sekcji v5/v6 z listą zmian; `gh api` do release'ów `actions/upload-artifact` zwraca 403 (brak dostępu repo w tej sesji). Realny przebieg na GitHub Actions poza tematem (brak push) — zgodnie z notą zarzutu.
   - Decyzja dla właściciela: czy przyjąć `upload-artifact@v6` bez spisanej listy zmian łamiących. Nie blokuje integracji tego tematu, ale ustalenie należy odnotować przed `READY_FOR_DEPLOY`.
   - Uwaga pomocnicza: README `actions/cache` wspomina już o `@v6` (migracja na ESM). Dla celu tematu najniższa główna wersja na Node 24 to nadal v5 (v4 = node20), więc nie jest to wada.

## K1–K4: pomiary na 45781594cd01d91c6283a1fabacb3ff99513bc84

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: spis `uses:` z `runs.using` z `action.yml` tagu, czytany przez web | `curl` z raw.githubusercontent.com dla 8 kluczy `ACTION_RUNTIMES`: wszystkie HTTP 200; `actions/cache/v4` = `node20`, `actions/cache/v5` = `node24`, `actions/upload-artifact/v4` = `node20`, `actions/upload-artifact/v6` = `node24`, `actions/checkout/v5` = `node24`, `actions/setup-node/v5` = `node24`, `dtolnay/rust-toolchain/1.88.0` i `1.100.1` = `composite`. Zgodne z mapą. Guard: `node tools/workflows-node24.mjs .` → `OK: 73 uses: reference(s) in 13 workflow file(s), no forbidden runtime`, exit 0. | spełnione |
| K2: `actions/cache` na najniższą wersję główną na Node 24; parametry bez zmian | `actions/cache` v4 = node20, v5 = node24 (K1), więc najniższa na Node 24 to v5. `git diff 641d0eda… HEAD -- .github/`: w `tools-testy.yml` zmieniona tylko linia `uses: actions/cache@v4` → `@v5`, blok `with:` (path, key) bez zmian. | spełnione |
| K2 (cd.): zmiany łamiące wypisane | Brak listy zmian łamiących w plikach repo i w commitach (`8a3cfde3a2` nie ma listy). README cache v5 wymienia tylko Node 24 i wymóg runnera 2.327.1. Lista zmian łamiących w katalogu raportów nie była czytana (zakaz w zleceniu). Dla `upload-artifact@v6` brak weryfikowalnych danych (patrz zarzut 3). | NIE MIERZALNE (osobno, patrz niżej) |
| K3: test w `tools/` czerwony na znaną wersję Node 20 (lista zakazanych z dowodem), mutacja | `node --test tools/workflows-node24.test.mjs` → `# tests 9 # pass 9 # fail 0`. Czerwień na `actions/cache@v4` (linia 25) i `actions/upload-artifact@v4` (linia 32); mutacja fixture cache@v5 zielona (linia 38); mutacja na kopii realnego repo cache@v5 → cache@v4 w `tools-testy.yml` czerwona (linia 71). Lista zakazanych: `FORBIDDEN_RUNTIMES = {node12,node16,node20}` z dowodem `source` per wpis. | spełnione |
| K4a: actionlint zielony | `actionlint .github/workflows/*.yml` w `wt-cache-node24` (HEAD 45781594cd), exit 0, 0 linii wyjścia. | spełnione |
| K4b: node --test zielony | patrz K3: 9/9 pass. | spełnione |
| K4c: `git diff --check` zielony | `git diff --check 641d0eda… HEAD` → bez wyjścia, exit 0. | spełnione |
| K4d: KOD-EN (komentarze po angielsku) | `git diff 641d0eda… HEAD -- tools .github \| grep '^+' \| grep -P '[^\x00-\x7F]'` → brak trafień. Komentarze w `workflows-node24.mjs` i `.test.mjs` po angielsku. | spełnione |

Kryteria niemierzalne w tym FC, wymienione osobno:
- K2 (cd.) „zmiany łamiące wypisane": brak listy w repo; lista w katalogu raportów poza zakresem odczytu FC, a dla `upload-artifact@v6` brak dostępu do release notes (`gh api` 403). Wynik: do decyzji człowieka (zarzut 3).
- Realny przebieg na GitHub Actions: poza tematem (brak push), zgodnie z zleceniem.

## Sprawdzenie tez z zarzutów
- Teza 1 (brak wad): potwierdzona przez K1–K4.
- Teza 2 (test z linii 76 nie dowodzi poprawności wpisów): nazwa cytowanego testu jest błędna, ale merytorycznie prawdziwa dla testu snapshot (linia 57). Poprawność wpisów potwierdzona niezależnie (K1).
- Teza 3 (runner i zmiany łamiące niezweryfikowane): częściowo prawdziwa. Runner dla cache v5 zweryfikowany (hostowany ubuntu-latest). Zmiany łamiące `upload-artifact@v6` nadal niezweryfikowane.

## Sprzątanie
- Worktree FC `/tmp/claude-0/s/978716030049/scratchpad/fc-CI-CACHE-NODE24-20261231-r1` usunięty (`git worktree remove --force`).
- Nie uruchamiano cargo, nie tworzono `.target`, nie wykonywano `npm ci`.
- Plik pomocniczy `/tmp/claude-0/s/978716030049/scratchpad/fc-r1-actionlint.txt` zawiera wynik actionlint (pusty).

## Werdykt
PASS-WITH-NOTES. defenseNeeded=false: nie ma wady wymagającej poprawki w tym temacie. Jedna pozycja (zarzut 3, zmiany łamiące `upload-artifact@v6`) wymaga decyzji właściciela przed `READY_FOR_DEPLOY`.

NASTĘPNY KROK: decyzja właściciela co do `upload-artifact@v6` (zmiany łamiące i wymóg runnera); potem orkiestrator integruje zgodnie z obiegiem. Final Control nie integruje.
DEPLOY/PUSH: NIE WYKONANO

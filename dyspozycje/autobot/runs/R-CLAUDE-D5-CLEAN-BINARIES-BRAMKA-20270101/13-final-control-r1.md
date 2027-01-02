# 13-final-control-r1 — R-CLAUDE-D5-CLEAN-BINARIES-BRAMKA-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-BRAMKA-20270101
GOAL: Poz. 245: tools/clean-test-binaries.test.sh poza lokalną bramką tools-testy-wszystkie. Dodać go do bramki (i do CI, jeśli tam go brak) albo zapisać powód wyłączenia.
ZMIANY/COMMIT: Oceniany stan c6fff9ce95bcb19eafc60247b2c7d6f6847cdb0a (gałąź claude-wip/d5-clbn). Baza d39dbc684a (merge-base potwierdzony). Zakres względem bazy (git diff --name-only): tools/README.md, tools/bramki-przed-push.map.json oraz katalog runu (00-dispatch, 10-operator-r1, 12-obrona-r1). Poza allowlistą: 0 plików. gra/: nietknięte. Commity zakresu: 21f28ca734 (bramka w lokalne tools-testy.yml), d0ac0939f4 (raport Operatora), 71e4df2d6f (spacja w kluczu), c6fff9ce95 (obrona). Worktree Final Control usunięty, katalog cargo usunięty, kopia testu dla użytkownika nobody usunięta.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak. Nie uruchamiano natywnej aplikacji Tauri (zgodnie z dispatchem).
RUNDY: 1/10
NASTĘPNY KROK: integracja decyzją orkiestratora (poprawka identyfikatora w ewidencji, patrz zarzut 1). Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K3) na c6fff9ce95

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: gdzie test jest dziś uruchamiany (CI, bramki) plik:linia | CI: `.github/workflows/tools-testy.yml:170-181` (krok „Test clean-test-binaries.sh (as root; a SKIP fails the step)”, wywołanie `bash tools/clean-test-binaries.test.sh` w linii 179, SKIP=czerwono w 181). Lokalnie: `tools/bramki-przed-push.map.json:88-94` (bramka `clean-test-binaries-testy`), przypisanie do joba CI `tools/bramki-przed-push.map.json:897` (po zmianie), selektor zmian `map:520-522`. Dokumentacja: `tools/README.md:55`. | spełnione |
| K1b: uruchomić test i zmierzyć czas | Jako root (jak w CI): `time bash tools/clean-test-binaries.test.sh` → real 16,9 s, user 9,6 s, sys 3,2 s; wynik „85 ok, 0 FAIL, 0 SKIP”, exit 0. Obciążenie maszyny podczas pomiaru ok. 3,8 na 4 rdzeniach. Komentarz CI (`tools-testy.yml`, ok. linii 160) podaje 14,1 s i 17,2 s — zgodnie z pomiarem. | spełnione |
| K2: lokalna bramka uruchamia test i czerwienieje przy błędzie (kontrola negatywna) | Mutacja skryptu w kopii poza repo (`exit 0` przed pierwszym `set -`), uruchomienie `CLEAN_SCRIPT=<kopia> bash tools/clean-test-binaries.test.sh` → exit 1, „48 ok, 37 FAIL”. | spełnione |
| K2: selekcja bramki w lokalnym przebiegu | `node tools/bramki-przed-push.mjs --plan --base d39dbc684a` nie wybiera bramki (zmiana nie dotyka wzorców `tools/clean-test-binaries*`, `tools/test-sh-uruchomione*`, `.github/workflows/**`). `--plan --wszystkie --bez-dlugich` zawiera ją (1 trafienie). Zachowanie zgodne z mapą. | spełnione (z uwagą) |
| K2: zachowanie jako zwykły użytkownik | Kopia katalogu `tools/` (git archive c6fff9ce) w katalogu czytelnym dla nobody, `setpriv --reuid=65534 --regid=65534`: exit 0, „64 ok, 0 FAIL, 4 SKIP” (T10d: brak cargo w moim czystym env; T12, T12b, T12c: wymagają roota). SKIP udokumentowane w `map:89` (opis bramki) i w polu `tylkoCI` (`map:902`). | spełnione przez kontrolę negatywną; SKIP udokumentowany |
| K3a: `tools/*.test.mjs` i `tools/i18n/*.test.mjs` zielone | `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 955, pass 955, fail 0, skipped 0, exit 0 (102 s). Obejmuje `bramki-przed-push.test.mjs` i `test-sh-uruchomione.test.mjs`. | spełnione |
| K3b: `git diff --check` czysty | `git diff --check d39dbc684a c6fff9ce95` → brak wyjścia, exit 0. | spełnione |
| K3c: bramka języka 0 | `node tools/i18n/check-new-code-en.mjs --mode error --base 0000… --fallback-base origin/main --base-candidate refs/remotes/origin/rust-port-wip/civ3-* --unlinted-ref refs/remotes/origin/rust-port-wip/claude-* --push --check-merged-side` → exit 0, „0 hit(s)”. Uwaga: „0 in-scope added line(s) in 0 file(s) checked”, czyli zmienione pliki (dokumentacja po polsku, JSON) nie weszły w zakres skanu; wynik 0 jest formalnie spełniony, ale nie wynika z przeskanowania zmian. | spełnione (z uwagą) |

Kryteriów niemierzalnych: brak.

Dodatkowo: `node -e JSON.parse(map)` → poprawny; w mapie nie ma już `"tylkoCI":"` (0 trafień).

## Orzeczenie per zarzut

1. **Hash dispatchu — NAPRAW (procesowa).** Teza prawdziwa. `git cat-file -t d0ac0939f4e0f2a7b6b1c5e7b0c1c0b8ad3d3a8f` kończy się błędem (obiekt nie istnieje). Istniejący pełny hash to `d0ac0939f414704064babe3e771f1dbda9d9c805` (commit „D5 clbn: raport Operatora R1 (poz. 245)”). Ten hash był tipem w chwili oceny Operatora; obecny stan oceniany przez FC to `c6fff9ce95bcb19eafc60247b2c7d6f6847cdb0a`. Poprawka: w ewidencji podać istniejący pełny hash i bieżący stan. Nie zmienia wyniku testów.

2. **Tryb zwykłego użytkownika (K2) — ODDAL.** Teza prawdziwa co do kodu: linia 571 (`[ "$FAIL" -eq 0 ]`) nie uwzględnia SKIP; SKIP są liczone w `tools/clean-test-binaries.test.sh:74` i w podsumowaniu `:566`; testy root są warunkowe w `:192-195` i `:491`, `:513`, `:542`. Zweryfikowane empirycznie (punkt K2 w tabeli): jako nobody exit 0 z 4 SKIP. Zachowanie jest celowe i opisane w mapie; wymuszenie SKIP=czerwono robi CI (`tools-testy.yml:182`). Poprawka niewymagana. Uwaga: katalog `/tmp/claude-0` jest niedostępny dla nobody, więc test wykonano na kopii w katalogu czytelnym dla nobody; kopia usunięta.

3. **Spacja po dwukropku w `tylkoCI` (map:902) — NAPRAW (już wykonane).** Na c6fff9ce95 linia 902 ma `"tylkoCI": "…"`, a wzorzec `"tylkoCI":"` ma 0 trafień. Poprawka została wykonana w 71e4df2d6f. Brak dalszych działań.

4. **Komunikat commita 21f28ca734 („tylkoCI” zamiast „tylko CI”) — ODDAL.** W treści komunikatu `tylkoCI` to dokładna nazwa klucza JSON w mapie bramek, a nie literówka. Historii commitów nie przepisujemy.

## Uwagi (nie blokują integracji)

- Bramka `clean-test-binaries-testy` jest wybierana przez zmianę ścieżek z `map:520-522`. Zmiana samej mapy lub README nie uruchamia jej lokalnie; działa to tylko przez `--wszystkie` albo przez zmianę `tools/clean-test-binaries*`, `tools/test-sh-uruchomione*` lub `.github/workflows/**`. Zachowanie zgodne z konstrukcją mapy.
- Lokalne uruchomienie jako zwykły użytkownik daje zielone przy SKIP. Wymuszenie SKIP=czerwono pozostaje w CI. Udokumentowane w mapie.
- Bramka języka nie przeskanowała zmienionych plików (0 in-scope). Wynik 0 trafień jest spełniony formalnie.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Jedyna korekta (zarzut 1) to poprawka identyfikatora w ewidencji, nie wymaga kolejnej rundy kodu. Zakres zmian jest w allowlistcie, testy K1–K3 spełnione, gra/ nietknięte.

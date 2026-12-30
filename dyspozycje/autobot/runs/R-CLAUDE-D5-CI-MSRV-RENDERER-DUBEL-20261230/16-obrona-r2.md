# 16-obrona-r2 — R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230
GOAL: Ustalić z pomiarem, co daje powtórka testów na Rust 1.88, i mieć gotowy wariant skrócony do decyzji właściciela. Zakres CI nie zmieniony. Ta runda: odpowiedź na zarzuty 1–2 Evaluatora z rundy 2 i naprawa zarzutu 1 (białe znaki w diffie V1).
ZMIANY/COMMIT: Tylko katalog runu. Zmieniony: `11-wariant-V1-msrv-no-run.diff` (linie 6 i 24 zamienione z pojedynczej spacji na puste; liczba linii 26 bez zmian; nagłówek hunka `@@ -156,18 +156,11 @@` bez zmian). Nowy: `16-obrona-r2.md` (ten raport). Plik `13-final-control-r1.md` jest nieśledzony i NIE został dodany do commita (nie jest moim wytworem). Brak zmian w `.github/`, `tools/`, `gra/`, kodzie Rust. SHA w polu `commit` (commit zawierający te dwa pliki na `claude-wip/d5-msrv-dubel`).
RUNDA: 2/5

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — `11-wariant-V1-msrv-no-run.diff`: linie 6 i 24 były pojedynczą spacją (` `), czyli kontekstowymi pustymi liniami z prefiksem. Dowód przed poprawką: `awk '/[ \t]$/'` zwrócił dokładnie `6` i `24`. Poprawka: `sed -i -e '6s/^ $//' -e '24s/^ $//'` — obie linie są teraz zupełnie puste (`cat -A` pokazuje `$` bez spacji). Dowód po poprawce:
   - `awk '/[ \t]$/'` nie zwraca żadnej linii (brak białych znaków na końcu w pliku diffa);
   - liczba linii: 26 przed i 26 po (bez zmiany struktury);
   - nagłówek hunka `@@ -156,18 +156,11 @@` bez zmian;
   - `patch -s -p1 --dry-run` na świeżej kopii `.github/workflows/rust-renderer.yml` z `HEAD` (katalog tymczasowy poza worktree): rc=0;
   - `git apply --check` na tym samym pliku: rc=0;
   - `git diff --check` w worktree tematu: rc=0 (pusty wynik).

2. DO DECYZJI CZŁOWIEKA — zarzut dotyczy wyłącznie nazwy joba i komentarzy, których wytwór nie rozstrzyga; nie zmieniam ich w tym temacie, zgodnie z wpisem Evaluatora („nie wymaga zmiany w tym temacie”). Korekta lokalizacji względem zarzutu: nazwa joba to `.github/workflows/rust-renderer.yml:139` (`name: MSRV 1.88 build and tests (feature gpu)`); `:20` to `paths:` w bloku `push`, nie nazwa joba. Komentarz o Mesa w jobach `linux` i `msrv` to `:43–45`; opis przebiegu gpu na `msrv` to `:54–61`. Diff V1 zmienia tylko hunk `@@ -156,18 +156,11 @@` (kroki w joba `msrv`, ok. linii 156–166), więc ani nazwa (`:139`), ani komentarze (`:43–61`) nie są w nim dotknięte. Wpływ na testy: wcześniej stwierdzony (raport 12, pkt 4) — `tools/msrv-spojnosc.mjs` wykrywa job po `/\bMSRV\b/`, a nowa nazwa też zawiera „MSRV”. Decyzja, czy i jak nazwać job oraz zaktualizować komentarze, należy do właściciela.

## TESTY

- `git fetch origin rust-port-wip/civ3-claude-20261220`: wykonane (runda 2 zaczęła się od fetchu).
- `git show claude-wip/d5-msrv-dubel:.../00-dispatch.md`: odczytany.
- Test przed i po poprawce: `awk` (białe znaki na końcu), `wc -l` (26/26), `patch -s -p1 --dry-run` (rc=0), `git apply --check` (rc=0), `git diff --check` (rc=0).
- Odczyt `.github/workflows/rust-renderer.yml` w `HEAD` (`sed -n`, `cat -n`): potwierdzenie numerów linii z pkt 2.
- Brak cargo i brak `npm ci` w tej rundzie (nie zmieniano kodu Rust ani frontendu). Katalog `CARGO_TARGET_DIR` nie został utworzony, nic do usunięcia.
- Pliki tymczasowe poza worktree (kopia diffa sprzed poprawki, kopia pliku workflow do testu łatki) usunięte po sprawdzeniu.

## BLOKADY

Brak twardych blokad. Decyzje wymagane od właściciela (bez zmian w tym temacie): nazwa joba `MSRV 1.88 build and tests (feature gpu)` (`rust-renderer.yml:139`), komentarze o Mesa (`:43–45`, `:54–61`), komentarz „not applied” w diffie (uwaga z raportu 12). Wybór wariantu V0/V1/V3 pozostaje po stronie właściciela.

## RUNDY

2/5. Zarzut 1 naprawiony (PRZYJMUJĘ, dowód wyżej). Zarzut 2 do decyzji właściciela (DO DECYZJI CZŁOWIEKA). Limit rund nieosiągnięty.

## NASTĘPNY KROK

Evaluator weryfikuje poprawkę zarzutu 1 (`awk` bez wyników, `patch --dry-run` rc=0) i odpowiedź na zarzut 2. Po akceptacji właściciel wybiera wariant i decyduje o nazwie joba oraz komentarzach. Zastosowanie diffa wymaga osobnego tematu z allowlistą `.github/workflows/rust-renderer.yml`.

DEPLOY/PUSH: NIE WYKONANO

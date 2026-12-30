# 17-final-control-r2 — R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230
GOAL: Ocena Final Control, runda 2. Stan: c67ea2b260 (gałąź claude-wip/d5-msrv-dubel). Sprawdzam kryteria końca (dispatch + dopiski rund), zarzuty 1–2 i zakres allowlisty. Kodu nie poprawiano, nic nie commitowano.
ZMIANY/COMMIT: Brak zmian w repo. Świeży worktree `fc--RENDERER-DUBEL-20261230-r2` na c67ea2b260 został usunięty. Ten plik to jedyny nowy artefakt (untracked, w worktree tematu, obok `13-final-control-r1.md`). Zakres c67ea2b260 względem bazy fc3ddfba: 6 plików, wszystkie w katalogu runu.
TESTY: patrz tabela K1 poniżej.
BLOKADY: Brak twardych blokad. Jedna decyzja właściciela (zarzut 2).
RUNDY: 2/5. Poprzedni werdykt FC runda 1: FAIL (historia joba 1.87). Operator r2 to naprawił.
NASTĘPNY KROK: Decyzja właściciela o wariancie (V0 / V1 / V3) i o zarzucie 2. Bez wymogu kolejnej rundy operatora dla tego tematu.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (numer = numer zarzutu; brak odpowiedzi, więc każdy liczy się jak PRZYJMUJĘ)

1. NAPRAW (już wykonane w c67ea2b260). Linie 6 i 24 `11-wariant-V1-msrv-no-run.diff` są puste, bez spacji. Pomiar: `awk '/[ \t]$/'` nie zwraca nic; `wc -l` = 26; nagłówek hunka `@@ -156,18 +156,11 @@` bez zmian; `git diff --check fc3ddfba c67ea2b260` rc=0; `patch -p1` na kopii `rust-renderer.yml` z fc3ddfba rc=0, wynik ma 0 linii z końcowymi spacjami; `git apply --check` na c67ea2b260 rc=0. Zarzut nie wymaga dalszej zmiany.

2. DO DECYZJI CZŁOWIEKA. Teza zarzutu jest prawdziwa, lokalizacja w zarzucie jest błędna. Pomiar: `.github/workflows/rust-renderer.yml:20` to linia `paths:` w bloku `push`, nie nazwa joba. Nazwa `MSRV 1.88 build and tests (feature gpu)` jest w linii 139. Komentarz o Mesa dla jobów `linux` i `msrv` jest w liniach 43–45; po V1 dotyczy już tylko `linux`, więc jest nieaktualny dla `msrv`. Opis lavapipe dla `msrv` jest w liniach 54–61. Diff V1 żadnej z tych linii nie zmienia (hunk to linie 156–166). Zmiana nazwy i komentarzy to decyzja właściciela, zgodnie z dispatchem i z `14-operator-r2.md` (Decyzje właściciela). Nie blokuje integracji wyboru wariantu.

## Pomiar kryteriów końca (K1)

Pomiar na stanie c67ea2b260.

| Kryterium (źródło) | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| T1: ustalić krok (msrv.yml czy rust-renderer.yml), co uruchamia | `grep -n 'cargo test\|cargo check' .github/workflows/msrv.yml` → tylko `cargo check` (linie 90, 101, 151, 158, 185). `sed -n 163,166p .github/workflows/rust-renderer.yml` → krok „Tests on MSRV with the committed lock (gpu on lavapipe, serial…)”, `cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`. Dispatch („msrv.yml powtarza”) jest błędny; poprawny jest job `msrv` w `rust-renderer.yml`. | spełnione (z korektą założenia dispatchu) |
| T1: czasy z co najmniej 3 przebiegów CI (gh api, odczyt) | `gh api .../actions/runs/<id>/jobs` (kroki), run 52782181469: msrv test 743 s, linux gpu 426 s; 52791791103: 753 s / 570 s; 52793606651: 960 s / 437 s; 52797489958: 785 s / 431 s. Czasy joba msrv w oknie 100 przebiegów: 588–1078 s. | spełnione (4 przebiegi) |
| T2: co powtórka wykrywa, czego nie wykrywa check na 1.88 i testy na 1.100.1 | Analiza, bez odrębnego pomiaru. Spójna z logiem: `check`/`--no-run` nie uruchamia kodu; job `linux` na 1.100.1 uruchamia te same testy GPU (krok linux 426–570 s). | spełnione (analityczne) |
| T2: historia, czy kiedykolwiek była czerwona z tego powodu (gh api) | Okno 100 ostatnich zakończonych przebiegów `rust-renderer.yml` (gh api, odczyt 2026-12-30): job `MSRV 1.88 build and tests (feature gpu)` 98 jobów: 92 success, 6 cancelled, 0 failure. Pełna historia (126 przebiegów z jobem) i historia joba 1.87 (79 czerwonych) NIE zostały ponownie zmierzone w tej rundzie (koszt i limit). Liczby operatora r2 (91/7/0) dotyczyły innego okna; to przesunięcie okna, nie sprzeczność. | spełnione w oknie 100; pełna historia niezmierzona (patrz „Niezmierzone”) |
| T3: 2–3 warianty z przewidywanym czasem i utratą pokrycia | Warianty V0, V1, V2, V3 z tabelą w `10-operator-r1.md` (sekcja T3) i w `14-operator-r2.md` (T3). Obecne. | spełnione (struktura) |
| T3: rekomendacja | `10-operator-r1.md` i `14-operator-r2.md`: rekomendacja V1, z doprecyzowaniem utraty pokrycia (runtime 1.88). Obecna. | spełnione |
| T3: gotowy diff wariantu w katalogu runu, niezastosowany | `11-wariant-V1-msrv-no-run.diff`: 26 linii. `git apply --check` (c67ea2b260) rc=0. `patch -p1` na kopii pliku z fc3ddfba rc=0, grep końcowych spacji = 0, YAML `safe_load` OK. `git diff --name-only fc3ddfba c67ea2b260 -- .github` → 0 plików (diff nie jest zastosowany). | spełnione |
| T3: przewidywane czasy wariantów | Czasy V1–V3 to przewidywania (oznaczone PRZEWIDYWANE); CI nie może być uruchomione ponownie (zakaz rerunów). | niemierzalne (patrz niżej) |
| T4: żadnych zmian w .github, tools, kodzie | `git diff --name-only fc3ddfba c67ea2b260` → 6 plików, wszystkie w `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230/`. Zmian w `gra/`, `.github/`, `tools/`, `src-tauri/`, `rust-port/`: 0. | spełnione |
| T4: git diff --check zielone | `git diff --check fc3ddfba c67ea2b260` → rc=0, bez wyjścia. | spełnione |
| Allowlista: tylko katalog runu | Jak wyżej: 6 plików, wszystkie w katalogu runu. `git diff --check` zielone. | spełnione |
| Plan testów: cargo niepotrzebne, .target usuwany po bramkach | Brak `.target` w worktree FC (`ls -d .target` → brak). Cargo nie uruchamiano w tej rundzie. Test narzędzia: `node --test tools/msrv-spojnosc.test.mjs` → pass 24, fail 0, rc=0. | spełnione |
| Granice: bez push, merge, PR, deployu, zmian w gra/ | `git branch -r --contains c67ea2b260` → pusto (commit nie jest na żadnej gałęzi zdalnej). `git ls-remote origin refs/heads/claude-wip/d5-msrv-dubel` → pusto. Zmian w gra/: 0. | spełnione |
| Dispatch: `DEPLOY/PUSH: NIE WYKONANO` | Zgodnie z powyższym. | spełnione |
| Zarzut 1: diff bez białych znaków, hunk bez zmian | Patrz zarzut 1 wyżej. | spełnione |

## Niezmierzone (z powodem)

- Przewidywane czasy V1–V3 (ok. 230–260 s, 150–180 s, 430–500 s, itp.): wymagałyby ponownego przebiegu CI (zakaz rerunów przez agentów) lub pełnej kompilacji 1.88 lokalnie. Sprawdzone tylko, że są oznaczone jako przewidywania.
- Pełna historia zakończonych przebiegów (478 przebiegów, joby 1.88 i 1.87): koszt gh api wykracza poza limit tej rundy. Zmierzone jest okno 100 przebiegów (0 failure dla joba 1.88). Liczby 79 czerwonych jobów 1.87 i ich przyczyn (A, B, C) nie były ponownie odczytane z logów.
- Lokalne czasy cargo 1.88 (check 1m13s, test --no-run 2m31s) nie były ponownie mierzone: wymagają toolchaina 1.88 i zajmują zasoby współdzielone.

## Ustalenia do naprawy

Brak. Żadna wada nie wymaga poprawki przed integracją wyboru wariantu.

## Uwagi (bez wymogu poprawki w tym temacie)

- Dispatch zakłada, że krok jest w `msrv.yml`. Operator r1/r2 to skorygował: krok jest w `rust-renderer.yml`, job `msrv`. Potwierdzone. Wpis w rejestrze (poz. 86) pozostaje do poprawy poza allowlistą tego tematu.
- Liczby w rejestrze „ok. 700 s” i „ok. 501 s” nie są czasami joba (job msrv 588–1078 s, krok gpu joba linux 426–570 s). Operator to wskazał, rejestr nie został zmieniony.
- Zarzut 2 wskazuje `:20`; poprawna lokalizacja nazwy joba to `:139`.
- Diff V1 zawiera komentarz „Runtime gate on 1.100.1 stays in the linux job” (linie 14–16 diffa). Po zastosowaniu jest zgodny z CI (krok gpu joba linux, linie 128–132). Słowo „not applied” z rundy 1 zostało usunięte.

## Werdykt

PASS-WITH-NOTES. Zakres, diff, pomiary CI i zapisy w raporcie zgadzają się z faktycznym stanem c67ea2b260. Zarzut 1 jest naprawiony. Zarzut 2 to decyzja właściciela. Jedynymi niezmierzonymi elementami są przewidywania czasów i pełna historia 1.87, opisane wyżej.

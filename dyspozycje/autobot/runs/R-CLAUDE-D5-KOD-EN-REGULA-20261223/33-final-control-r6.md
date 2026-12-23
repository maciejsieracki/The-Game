# 33-final-control-r6: R-CLAUDE-D5-KOD-EN-REGULA-20261223, runda 6

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-REGULA-20261223
GOAL: Lint polskich znaków w nowo dodanych liniach kodu, tryb warn w CI, bez blokowania istniejącego kodu. Oceniane: K1–K8 z dispatchu, zakres rundy 6 (R6-1…R6-4), zarzuty 1–4 z odpowiedziami.
ZMIANY/COMMIT: FC nie zmieniał kodu i nie commitował. Oceniany stan: 263244db7bb7e19f399500d4851d39320d79ef63 (claude-wip/d5-kod-en-regula). Baza 2257fd2940f5 jest przodkiem HEAD, merge-base = 2257fd29. Zmiany base..HEAD mieszczą się w allowliście: tools/i18n/check-new-code-en.mjs (A), tools/i18n/check-new-code-en.test.mjs (A), .github/workflows/code-language.yml (A), katalog runs/ tematu (A). Brak zmian w gra/ i w istniejących workflow (w .github same A).

TESTY:
- node --test tools/i18n/check-new-code-en.test.mjs: 60 pass, 0 fail, 4,2 s (Node 22.24).
- Mutacje skryptu: 10 z 10 czerwieni test; po każdej plik przywrócony z kopii, cmp identyczny (szczegóły sekcja 3).
- actionlint .github/workflows/code-language.yml: exit 0.
- git diff --check 2257fd29 HEAD -- tools/i18n .github/workflows/code-language.yml: exit 0.
- Wywołanie CI-podobne w pełnym klonie origin (sekcja 4).
- Cargo, npm i aplikacja Tauri: nie dotyczy (zgodnie z dispatchem nic nie uruchamiano).

BLOKADY:
- Jedna: zdanie R6-4 w sekcji K8 raportu operatora jest niezgodne z git i nie da się go odtworzyć (ustalenie 1).
- Katalog raportów (runs/) nie był czytany, zgodnie z zadaniem. Tekst korekt w raporcie nie jest oceniany. Oceniane są liczby i tezy, które zarzuty i odpowiedzi podają, oraz pomiar FC.
- Płytki lokalny klon nie nadaje się do odtworzenia CI (granica płytkości w korzeniu wip, brak merge-base z origin/main). Pomiary w sekcjach 4 i 5 wykonano w pełnym klonie origin, a K7 na lokalnym repo (historia wip sięga do wszystkich 20 commitów).

RUNDY: 6/6 (runda 6 jako wyjątek orkiestratora od limitu 5, dopisek 2026-12-23 13:35 UTC). Ostatni werdykt: FAIL. Runda 7 wymaga nowej decyzji orkiestratora.

NASTĘPNY KROK: Korekta zdania R6-4 (ustalenie 1), potem ponowny FC. Kod i testy nie wymagają zmian. DO DECYZJI ORKIESTRATORA: czy otworzyć rundę 7 na korektę jednego zdania.

DEPLOY/PUSH: NIE WYKONANO

---

## 1. Zarzuty

1. NAPRAW (zasadny, liczby zweryfikowane). Wywołanie CI-podobne na 2efcc5f0c daje 1527 linii w 3 plikach, 0 trafień, moved 0, baza = kandydat wip (19 commitów do head, origin/main 3775). Na 1814556a0 daje 1121 linii (wip 17, main 3773), ten sam wynik w obu wersjach skryptu. Na a19e6e684 względem 0fd3614f3, tryb error: 528 linii, moved 78. Względem 2257fd29: 1527, moved 0. Korekta podpisu head jest zgodna z pomiarem. Tekst korekty w raporcie nie oceniany (sekcja BLOKADY).
2. NAPRAW (wykonane, zweryfikowane). Test „R6-1 pathspec” (test.mjs, ok. linii 720–733) asertuje dokładnie [...SCOPE_PATHSPECS, partner], -M, -l20000 i --output. Mutacje: M-A → 2 czerwone, M-B → 1, M-D → 1.
3. NAPRAW (wykonane, zweryfikowane). Zarzut zasadny. Domyślny limit: `git diff -M --name-status a61337844 1814556a0` daje D gra/src/ui/armyStackLabel.ts + A src-tauri/frontend-v2/src/ui/armyStackLabel.ts, stderr „at least 11402”. Z -l20000 daje R052. Kod: RENAME_LIMIT = 20000, pole incomplete i nota „rename detection stopped” w lintRange, test „R6-1 rename limit”, M-C → 1 czerwony. Zestawy trafień a61337844..1814556a0: stary skrypt (2efcc5f0c) 19729 trafień, z tego 9 tylko w starym (armyStackLabel.ts linie 2, 3, 4, 26, 29, 30, 37, 38, 43: niezmienione linie przeniesionego pliku), nowy 19720, tylko w nowym 0. Koszt zmierzony: 24–27 s wall dla wywołania CI bez kandydatów.
4. NAPRAW (wykonane, zweryfikowane). W git() ENOBUFS, ERR_CHILD_PROCESS_STDIO_MAXBUFFER i ERR_BUFFER_TOO_LARGE są sprawdzane przed „cannot run git”. Test „R6-3 buffer” (maxBuffer 8 → LintError „git output exceeded the buffer size…”, bez spawnSync/ENOBUFS, wynik w limicie przechodzi). Mutacja M-E → 1 czerwony. Exit 2 i jedna linia w CLI bez zmian.

## 2. Kryteria końca (dispatch K1–K8, dopisek rundy 6)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 skrypt porównuje dodane linie base..HEAD, zgłasza plik:linia i fragment, komunikaty po angielsku | `node tools/i18n/check-new-code-en.mjs --base 2257fd29 --head 263244db7` → „0 hit(s); 1625 in-scope added line(s) in 3 file(s)”; test trafienia zielony; komunikat „Write new code and comments in English”; `grep -P '[^\x00-\x7F]'` w tools/i18n/*.mjs i w workflow: brak | spełnione |
| K2 zakres i wyłączenia w jednym miejscu z powodem | EXCLUSIONS: 4 wyłączenia ścieżek (outside-port-scope, locales, fixtures-and-vectors, pinned-web-copies), 1 wyłączenie linii (web:), allowMarker i18n-allow; SCOPE_PATHSPECS = 28 (4 katalogi × 7 rozszerzeń); testy „exclusion …” zielone | spełnione |
| K3 tryby warn (exit 0, ::warning) i error (exit 1, ::error); zła baza → czytelny błąd, exit ≠ 0 | `--base deadbeefdeadbeef` → exit 2, „is not a commit in this clone…”; zły head → exit 2; zero base bez fallbacku → exit 2; test „hit: error mode” → exit 1 | spełnione |
| K4 płytki klon, nowa gałąź (zero base), merge, zmiana nazwy, linie tylko przeniesione: zdefiniowane i przetestowane | 60/60 zielone; testy „K4 shallow clone” (exit 2, brak merge-base), „K4 new branch”, „K4 merge …” (PR, push, --default-branch, push na main), „K4 rename …” (bez zmiany, ze zmianą), „K4 moved line …” (między plikami, z usuniętego pliku, z wyłączonego pliku), „R6-1 rename partners” | spełnione |
| K5 test node --test w mkdtemp: trafienie, każde wyłączenie, oba tryby, przypadki K4; ≥3 mutacje czerwienią test | test w tempDir (mkdtempSync); 60/60; 10 mutacji czerwieni (sekcja 3) | spełnione |
| K6 code-language.yml: push i pull_request, warn, contents: read, własna concurrency, timeout 5 min, test z K5; actionlint bez błędów; istniejące workflow bez zmian | plik: on push + pull_request (paths), permissions contents: read, concurrency (push: run_id, PR: cancel), timeout-minutes: 5, krok `node --test …`; actionlint exit 0; `git diff --name-status 2257fd29 HEAD -- .github` tylko A | spełnione (czas w CI nie zmierzony, sekcja 8) |
| K7 wynik lintu dla ostatnich 20 commitów wip zmieniających kod: liczba trafień, 5 przykładów, odsetek fałszywych alarmów z próby 20 | okno: 20 ostatnich nie-scalających commitów origin/rust-port-wip/civ3-claude-20261220 (tip e3130caf2) zmieniających pliki w zakresie; każdy `--base <c>^ --head <c>`: 171 trafień w 8 z 20 commitów, 3915 dodanych linii w zakresie; ręczna próba 20 trafień (równomiernie): 20/20 to realny polski tekst w nowym kodzie, fałszywe alarmy 0/20 (sekcja 5) | spełnione (pomiar FC); zgodność z liczbami w raporcie nieoceniona (sekcja 8) |
| K8 włączenie error i słownik rdzeni: decyzja, nie wdrożenie | tryb domyślny warn (`LANG_LINT_MODE || 'warn'`, workflow `--mode warn`); grep po skrypcie i workflow: brak słownika rdzeni i brak trybu error | spełnione w części mierzalnej; opis kandydatów z liczbami: sekcja 8 |
| R6-1 diff ograniczony pathspecem i czytany strumieniowo; wykrywanie przemianowań jak dotąd | `git diff -M -l20000 --unified=0 … -- <28 pathspecs> <partnerzy> --output=<plik>`; test chunków 1…1024 B zielony; M-A, M-B, M-D, M-J czerwienią | spełnione |
| R6-2 baza dla zerowego base: najbliższy kandydat (fewest commits do head), własna gałąź poza kandydatami, brak kandydatów → domyślna | CI-podobne na 263244db7: wybrany wip (21 commitów do head, origin/main 3777), 0 trafień, 1625 linii; M-F, M-G, M-H, M-I czerwienią; brak kandydatów → fallback: test „K4 new branch … --fallback-base” | spełnione |
| R6-3 błąd rozmiaru, bufora lub git → LintError, exit 2, czytelny komunikat | ERR_STRING_TOO_LONG → „too large”; ENOBUFS → „git output exceeded the buffer size”; błąd tmpdir → jedna linia, exit 2; test „R6-3 errors” i „R6-3 buffer” zielone; M-E czerwieni | spełnione |
| R6-4 jedno zdanie w sekcji K8 raportu: „różnica 725 linii = 246 (04e786472) + 479 (52d419e57), oba to zmiany nazw”, bez ponownych pomiarów historii | 04e786472: A dyspozycje/…/01-operator-r1.md (+52) + R061 tests/bridge_contract.rs → rust-port/engine/tests/bridge_contract.rs; commit razem +187/−3. 52d419e57: A ×4 (04-operator-r3.md, gen-w5-march-vectors.mjs, p6_wire_war_march_adapter.rs, p6_wire_war_march_vectors.rs/.json), M ×1 (P6-WIRE-WAR-MARCH-PLAN.md), R066 (p6_wire_war_march.rs → p6_wire_war_march_core.rs); commit razem +902/−227. Liczb 246 i 479 nie odtworzono: ani z numstat, ani z długości plików (bridge_contract.rs przed 249, po 381; p6_wire_war_march.rs przed 689, core.rs po 578). „Oba to zmiany nazw” nie jest prawdą dosłownie | niespełnione (ustalenie 1) |
| Dowód z dispatchu: błąd CI na starym skrypcie, nowy skrypt: kod 0, czas i pamięć | sekcja 4 | spełnione |

## 3. Mutacje (plik przywracany z kopii, cmp identyczny)

| mutacja | opis | czerwone testy |
|---|---|---|
| M-A | bez SCOPE_PATHSPECS w argumentach diff | 2: „R6-1 rename partners … moved out of scope”, „R6-1 pathspec” |
| M-B | bez -l w range diff | 1: „R6-1 pathspec” |
| M-C | incomplete zawsze false | 1: „R6-1 rename limit” |
| M-D | bez separatora `--` | 1: „R6-1 pathspec” |
| M-E | bez mapowania ENOBUFS w git() | 1: „R6-3 buffer” |
| M-F | remis wygrywa późniejszy kandydat | 1: „R6-2 … on a tie …” |
| M-G | własna gałąź jako kandydat | 1: „R6-2 … never a candidate …” |
| M-H | wybór najdalszej bazy | 3: „R6-2 … fewest commits …”, „R6-2 … fallback wins …”, „R6-2 … never a candidate …” |
| M-I | brak kandydatów (tylko fallback) | 2: „R6-2 … fewest commits …”, „R6-2 … never a candidate …” |
| M-J | strumień gubi niedomkniętą linię | 1: „R6-1 streaming …” |

## 4. Wywołanie CI-podobne

Parametry: `--mode warn --base 0000…0 --fallback-base origin/main --default-branch origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*' --own-branch claude-wip/d5-kod-en-regula`. Pełny klon origin, skrypt z wersji podanej w tabeli.

| head | skrypt | wynik | baza (commity do head: wip / origin/main) |
|---|---|---|---|
| 2efcc5f0c | 2efcc5f0c | 0 trafień, 1527 linii, 3 pliki, moved 0 | wip 19 / main 3775 |
| 1814556a0 | 263244db7 i 2efcc5f0c | 0 trafień, 1121 linii, 3 pliki, moved 0 | wip 17 / main 3773 |
| 263244db7 | 263244db7 | 0 trafień, 1625 linii, 3 pliki, moved 0 | wip 21 / main 3777 |
| a19e6e684 (vs 0fd3614f3, tryb error, bez wip) | 263244db7 | 0 trafień, 528 linii, moved 78 | n/d |
| a19e6e684 (vs 2257fd29) | 263244db7 | 0 trafień, 1527 linii, moved 0 | n/d |

Odtworzenie błędu CI (bez kandydatów, bez --own-branch, którego 1814556a0 nie zna, zerowa baza, fallback origin/main, head 1814556a0):
- skrypt 1814556a0: rc 1, „Cannot create a string longer than 0x1fffffe8 characters” (błąd z CI odtworzony).
- skrypt 263244db7, ta sama komenda: rc 0, 19720 trafień, 787395 linii w 2032 plikach, moved 546, web-citations 4, mode warn. Czas: 24,4 s wall, 23,5 s user, maxRSS 651 MiB.
- Sam diff `git diff --unified=0 a61337844 1814556a0` (bez pathspec) ma 1 244 059 497 bajtów, czyli ponad limit stringa.

Zakres a61337844..1814556a0 (--json, porównanie zestawów trafień): stary 2efcc5f0c 19729, nowy 263244db7 19720, tylko-stare 9 (armyStackLabel.ts), tylko-nowe 0.

## 5. K7: ponowny pomiar (20 commitów wip zmieniających kod)

Okno: 20 ostatnich nie-scalających commitów zmieniających pliki w zakresie, na origin/rust-port-wip/civ3-claude-20261220. Każdy commit mierzony `--base <c>^ --head <c>`.
- Trafienia: łącznie 171. Commity z trafieniami (8 z 20): 2ba4dfb21 69, c8249d2a8 38, b3bf43bb8 20, 09462d7c8 15, c80a2445e 13, f5c8b715e 8, 05482f15f 6, 7a9ea044f 2. Dodane linie w zakresie łącznie: 3915.
- Ręczna próba: 20 trafień wybranych równomiernie z 171 (po fragmencie ±50 znaków). Wszystkie 20 to realny polski tekst w nowym kodzie (komentarze lub literały). Fałszywe alarmy 0/20 (0 %). Ocena po fragmencie, nie po pełnym pliku.
- Pięć przykładów: 09462d7c8 tools/native-harness/gpu3d-proba-lib.mjs:66 (komentarz „Zdarzenie wysłane z okna main…”); b3bf43bb8 src-tauri/frontend-v2/tools/port-web-diff.mjs:11 (komentarz); c8249d2a8 src-tauri/frontend-v2/tools/verify-repin-ui3-copies.test.mjs:322 (literał „M15: klasa odziedziczona…”); 2ba4dfb21 src-tauri/frontend-v2/tools/verify-repin-r4-exclusions.test.mjs:37 (literał „WYŁĄCZENIA-DIFF…”); 05482f15f src-tauri/src/lib.rs:10 (komentarz „(stabilne od 1.95) łamie…”).

## 6. Ustalenia do naprawy

1. R6-4, sekcja K8 raportu operatora R6 (zdanie „różnica 725 linii = 246 (04e786472) + 479 (52d419e57), oba to zmiany nazw”). Zdanie jest niezgodne z git. 52d419e57 nie jest samą zmianą nazwy: zawiera 4 nowe pliki, 1 modyfikację i 1 przemianowanie. 04e786472 też zawiera nowy plik (A) obok przemianowania. Liczb 246 i 479 nie da się odtworzyć z numstat (04e786472: +187/−3; 52d419e57: +902/−227) ani z długości plików. Poprawka: podać komendę, commit i wynik pomiaru, z którego wynika 725, albo usunąć zdanie. Zdanie „oba to zmiany nazw” zastąpić prawdziwym opisem. Runda 7 wymaga decyzji orkiestratora.

## 7. Uwagi (nie blokują)

- Zerowa baza, której najbliższy kandydat zawiera head (np. wip już zawiera head): merge-base = head, zakres pusty, w stdout nota „is ahead of head”. Zgodne z nagłówkiem skryptu. Nie jest to cichy sukces, ale wynik „0 trafień” wymaga przeczytania noty.
- Limit czasu joba (5 min) obejmuje checkout z fetch-depth 0. Pakiet repo ma ok. 2,2 GiB. Czas checkoutu w CI nie był mierzony. Lint (24–27 s) i test (4 s) mieszczą się z zapasem.

## 8. Kryteria, których nie da się zmierzyć w tym przebiegu

- Zgodność liczb i tekstów w raportach operatora i obrony (sekcje 3, 5, TESTY, K7, K8) z pomiarem FC. Katalog raportów jest poza zakresem FC, a pomiary FC są podane powyżej, żeby orkiestrator mógł je porównać.
- Opis kandydatów K8 z liczbami z K7 w raporcie: ta sama przyczyna. Mierzone są tylko tryb domyślny warn i brak słownika lub trybu error w kodzie i workflow.
- Czas i limit 5 min w GitHub Actions: nie zmierzono (sekcja 7).

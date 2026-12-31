# 14-operator-r2 — R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; brak różnic nie tworzy plików; bramki DOM/VEC/ERR/COVER bez zmian; czas kroku bez istotnej zmiany.
ZMIANY/COMMIT: Runda 2 jest wyłącznie dokumentacyjna. Kod nie został zmieniony (kod tematu pozostaje na 75bae73957: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness/png-evidence.mjs` + `png-evidence.test.mjs`, `run-repin-ui2c/ui3b/ui3c/ui3d.mjs`). Dodany tylko ten plik raportu, `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231/14-operator-r2.md`. Commit: patrz pole commit w wyniku strukturalnym. Pliki `11-evaluator-r1.md` i `13-final-control-r1.md` są nieśledzone w worktree, nie są częścią tej rundy i nie zostały dodane do commita. `gra/` nietknięte.
TESTY: wszystkie poniżej w worktree tematu `/tmp/claude-0/s/978716030049/scratchpad/wt-repin-png`, w `src-tauri/frontend-v2` z zainstalowanymi node_modules (npm ci wykonane w r1). Wyniki odczytane w tej rundzie:
- A. dom-harness: `cd src-tauri/frontend-v2 && node --test $(find tools/dom-harness -name '*.test.mjs')`: 11 plików, tests 95, pass 95, fail 0, skipped 0.
- B. frontend-v2/tools: `cd src-tauri/frontend-v2 && node --test $(find tools -name '*.test.mjs')`: 33 pliki, tests 316, pass 311, fail 0, skipped 5.
- C. root tools: `node --test $(find tools -name '*.test.mjs')` w katalogu głównym repo: 16 plików, tests 715, pass 715, fail 0, skipped 0.
- Wcześniejsza liczba „202” (z r1, `node --test tools/*.test.mjs`, czyli tylko pliki bezpośrednio w `tools/`, bez podkatalogów) jest WYCOFANA. Nie odpowiada żadnemu z pełnych zestawów A–C i nie należy jej używać jako dowodu.
- Bez `npm ci` w świeżym worktree zestaw A daje 12 błędów `ERR_MODULE_NOT_FOUND` (i18n-dto-marker), jak zmierzył Final Control w r1. Dowód zielony wymaga `npm ci` w `src-tauri/frontend-v2`. (Ta konkretna liczba 12 pochodzi z pomiaru Final Control r1; nie powtarzałem jej w tej rundzie, bo worktree ma już node_modules.)
- Wcześniej zmierzone w r1 (bez zmiany): actionlint rc 0; check-dom-harness-ci ok (13 plików osiąganych z CI, 58 poza CI z wpisem), jego test 15/15; check-new-code-en 0 trafień; git diff --check rc 0; png-evidence.test.mjs 6/6.
- Cargo: nie uruchamiano (zmiany tylko JS/YAML). Katalog `.target` nie istnieje, nic do usunięcia. Natywnej aplikacji Tauri nie uruchamiano.

BLOKADY:
- Weryfikacja `actions/upload-artifact@v6` (Node 24) i kształtu artefaktu na GitHub runnerze: dopiero pierwszy przebieg CI (commit niewypchnięty).
- Czas kroku na runnerze CI (ubuntu-latest, 2 vCPU, timeout 12 min) nieznany; lokalny pomiar obejmuje maszynę deweloperską.
- Sztuczna różnica w pełnym harnessie end-to-end nie była uruchamiana; K3 pokryte testem jednostkowym helpera (6/6).
- Brak decyzji właściciela wymaganej w tej rundzie.

RUNDY: 2/10 (Operator). Łącznie w temacie: r1 Operator, r1 Evaluator, r1 Final Control, r1 Obrona; r2 Operator (ten raport).

## Odpowiedzi na ustalenia Final Control r1 (numeracja jak w dispatchu)

### 1. Pomiar czasu kroku przed i po (NAPRAWIONE, dokumentacja)

Pomiar ui3b wykonany przez Final Control na tym samym hoście i z tym samym pinem `repin-ui3-9b019a7d8` (`git archive gra/src gra/data`, Chromium 159), dwa przebiegi przed i dwa po:

| harness | przed (5d655ff) r1 [s] | przed (5d655ff) r2 [s] | po (9fbdebac) r1 [s] | po (9fbdebac) r2 [s] |
|---|---:|---:|---:|---:|
| ui3b | 156,8 | 158,7 | 158,9 | 156,1 |

Średnio: przed 157,8 s, po 157,5 s; rozrzut ok. ±1,5 s. Różnica nie jest istotna (zmiana w czasie w granicach szumu).

Uwaga o spójności: w r1 Operator zmierzył ui3b osobno (przed 152,6 / 150,6 s, po 153,4 / 152,3 s; ten sam pomiar czterech harnessów, łącznie krok +5,0 s, +1,6%). Liczby z obu serii są różne, bo maszyna była inaczej obciążona w innych godzinach. Obie serie pokazują ten sam wniosek: brak istotnej zmiany czasu. Surowe logi Final Control: `/tmp/claude-0/s/978716030049/scratchpad/fc-ui3b-{before,after}-{1,2}.log`, zestawienie `/tmp/claude-0/s/978716030049/scratchpad/fc-time-results.txt`. Serie Operatora r1: `scratchpad/timing/summary.txt` (w worktree tematu).

Pomiar czterech harnessów na runnerze CI pozostaje w BLOKADACH.

### 2. Zmiana nazw plików w artefakcie (NAPRAWIONE, nota)

Zmiana wynika ze wspólnego helpera `writePngEvidence` w `png-evidence.mjs`, bez zmiany kodu w tej rundzie:
- ui3c: przed `ui3c-web-<klucz>.png` / `ui3c-port-<klucz>.png`; po `web-ui3c-<klucz>.png` / `port-ui3c-<klucz>.png` (prefiks harnessu z przodu).
- ui3b: zachowuje `@` w nazwie (`evidenceFileStem`, klasa `[\w.@-]`); przed `@` zamieniano na `_`.
- ui3d: zachowuje `@` w nazwie (przed regex bez `@`).
- ui2c: sanityzuje klucz sceny (przed wstawiał surowy klucz).
- Katalogi per harness (`repin-pix/<harness>`) bez zmian, więc kolizje nazw między harnessami nie występują.
Czytelnik starego artefaktu szukający `ui3c-web-*` musi szukać `web-ui3c-*`. Odnotowane tutaj jako świadoma zmiana.

### 3. Zestawy testów (NAPRAWIONE, dokumentacja)

Podane polecenia i liczby (zmierzone w tej rundzie, patrz sekcja TESTY):
- dom-harness: `node --test $(find tools/dom-harness -name '*.test.mjs')` w `src-tauri/frontend-v2`: 95/95 pass, 11 plików.
- frontend-v2/tools: `node --test $(find tools -name '*.test.mjs')` w `src-tauri/frontend-v2`: 316 testów, 311 pass, 0 fail, 5 skip, 33 pliki.
- root tools: `node --test $(find tools -name '*.test.mjs')` w katalogu głównym: 715/715 pass, 16 plików.
- Liczba 202 wycofana (patrz TESTY).

## Stan K1–K4 po rundzie 2
- K1: stan przed opisany i potwierdzony (bez zmian względem r1).
- K2: zapis tylko różniących się par, upload `if: always()` przy zielonym kroku, v6, retencja 7 dni, limit 40 par i 16 MiB na harness. Czas kroku: bez istotnej zmiany (ui3b w dwóch seriach). Realny upload na GitHub nadal w BLOKADACH.
- K3: test helpera 6/6; sztuczna różnica end-to-end nie uruchamiana (BLOKADA).
- K4: zestawy A–C zielone (0 fail); pozostałe bramki z r1 bez zmian.

NASTĘPNY KROK: Evaluator r2 i Final Control r2 z tym samym ID, na commicie tej rundy: sprawdzić uzupełnienia 1–3 i wycofanie liczby 202. Integracja dopiero po ich PASS, przez orkiestratora. Bez push i PR.

DEPLOY/PUSH: NIE WYKONANO

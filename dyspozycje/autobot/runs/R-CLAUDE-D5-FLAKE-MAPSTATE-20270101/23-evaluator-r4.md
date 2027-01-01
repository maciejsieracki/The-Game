# 23-evaluator-r4 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.

## ZMIANY/COMMIT

Oceniany commit: `f3ab2e05496818bddfb1c08a48d9c3e48e3279af` (gałąź `claude-wip/d5-flms`, Operator r4).

- Baza `5018a5b10b1cd78d7a332805e673d8b38171631d` zgodna z dispatchem (linia 9 `00-dispatch.md`).
- Diff względem bazy: 8 plików, +440 linii, wyłącznie w katalogu runu (`00-dispatch.md`, `10-operator-r1.md`, `12-obrona-r1.md`, `14-operator-r2.md`, `16-obrona-r2.md`, `18-operator-r3.md`, `20-obrona-r3.md`, `22-operator-r4.md`). Poza katalogiem runu: 0 plików. Kod testu, `tools/**`, `src-tauri/frontend-v2/src/`, `gra/` nietknięte. Allowlista zachowana.
- Ten raport (23-evaluator-r4) zapisano w katalogu runu w repo `/home/user/The-Game`; nie commitowano, nie pushowano.

## TESTY

Pomiary własne w świeżym worktree `/tmp/claude-0/s/978716030049/scratchpad/eval--FLAKE-MAPSTATE-20270101-r4` (detached, `f3ab2e0549`, `npm ci` w `src-tauri/frontend-v2`: 60 pakietów, rc 0, Node v22.24.0). Preload zegara własny (kopia `fakedate`, `/tmp/claude-0/s/978716030049/scratchpad/eval-flms/fakedate-eval.mjs`), 6 pętli obciążających w seriach „load”. Cargo nieuruchamiany, `CARGO_TARGET_DIR` nie powstał. Artefakty: `/tmp/claude-0/s/978716030049/scratchpad/eval-flms/{kD-base,kD-load,tdat-load}/`.

| warunki (ewaluator, własne przebiegi) | przebiegi | wynik | wall (s) |
|---|---|---|---|
| kD: 2027-01-01T12:00Z, `TZ=Pacific/Kiritimati`, LANG=C, bez obciążenia | 20 | 20/20 rc 0, fail 0, pass 23 | 14,4–14,8 |
| kD + 6 pętli obciążających | 20 | 20/20 rc 0, fail 0, pass 23 | 19,5–31,7 |
| tdat: 2027-01-28T23:59Z, `TZ=UTC`, LANG/LC_ALL=pl_PL.UTF-8 (locale niegenerowany, przebiegi w locale C, zgodnie z raportami), + 6 pętli obciążających | 20 | 20/20 rc 0, fail 0, pass 23 | 20,4–33,1 |

Zgodność z raportami Operatora (potwierdzone na artefaktach, bez ponownego pomiaru):
- `scratchpad/flms/kD/` 20/20 rc 0; `kDload/` 20/20; `kDstress/` (2 równoległe procesy × 20 iteracji) 20 wierszy, `a=0 b=0 fail_a=0 fail_b=0` (40/40).
- `tzKir/`, `tzUTC/`: po 3/3 rc 0.
- `tdatUTC/` (bez obciążenia, Obrona r3): 20 wierszy rc 0 fail 0, `DONE`.
- `tdatUTCload/` (pod obciążeniem, Operator r4): 20 wierszy rc 0 fail 0, `DONE`; log `tdatUTCload.nohup` z ostrzeżeniem `setlocale: cannot change locale (pl_PL.UTF-8)`.
- `mut-delay60.log`: `# pass 7`, `# fail 16` (mutacja diagnostyczna, kopia testu, zgodna z raportem).
- Ponownie zweryfikowane: 126 przebiegów (80 kD/obciążenie/2-procesy, 40 tdat, 6 TZ) to suma artefaktów; 0 czerwieni.

Odniesienie do źródła błędu: w gałęzi `rust-port-wip/claude-d5-tdat-fc` `R-CLAUDE-D5-TESTY-DATA-STREFA-20261231/13-final-control-r1.md` linia 6 potwierdza czerwień kD: `main.mapState.test.mjs` 135/136, 14 subtestów zielonych, rc=1 na poziomie pliku, ponowienie 3/3 zielone. Definicja kD w r4 jest zgodna z tym raportem.

Weryfikacja odwołań liniowych (w worktree f3ab2e05): `until()` linie 193–199 (400 x `wait(5)`); `wait(40)` w `callsOf` linia 205; `wait(20)` w `openList` linia 221 i w `rebuilt` linia 227; `test.after` linie 17 i 27; `main.ts` import w liniach 180–184 i 889, `setTimeout` map3d linia 241. Zgodne z raportami.

Bramki:
- `git diff --check 5018a5b10b..f3ab2e05`: rc 0, czysto.
- Bramka języka `node tools/i18n/check-new-code-en.mjs --base 5018a5b10b1c --head HEAD`: `0 hit(s); 0 in-scope added line(s) in 0 file(s) checked`, rc 0. Wynik prawdziwy, ale pusty: zakres to wyłącznie pliki `.md` runu, bez kodu, więc bramka nie mierzy nic w kodzie.

Niepowtórzone przez ewaluatora (oceniono na podstawie artefaktów i spójności logów): seria 2-procesowa (40), tdat bez obciążenia (20), strefa Kiritimati/UTC 3+3, mutacja 60 ms. Ograniczenia środowiska (brak locale pl_PL/en_US, data emulowana preloadem, nie zegarem systemu) są zgodnie z raportami jawne.

## OCENA KRYTERIÓW DISPATCHU

- K1 (20 powtórzeń w warunkach poz. 198 i 20 pod obciążeniem, tabela): spełnione. Kryterium wykonania zweryfikowane własnym pomiarem: kD 20/20 bez obciążenia, kD 20/20 pod obciążeniem, tdat 20/20 pod obciążeniem. Flake nie odtworzony (0 czerwieni w 126 przebiegach raportowanych przez Operatora, w tym moje 60 przebiegów bez czerwieni).
- K2 (brak odtworzenia → raport z dowodem i analizą niedeterminizmu, bez zmian kodu): spełnione. Analiza pięciu punktów w `10-operator-r1.md` jest oparta o numery linii sprawdzone tutaj. Kod testu nietknięty.
- K3 (`git diff --check` czysto; bramka języka 0 trafień): spełnione formalnie; bramka pusta (0 plików), co operator jawnie zaznaczył.

## USTALENIA

1. `10-operator-r1.md:33` (akapit „Źródło danych”) twierdzi, że „wszystkie wiersze poniżej są pomiarem Operatora w tym temacie”, a wiersz `tdat` bez obciążenia (`10-operator-r1.md:41`, `:44`, `:46`) to pomiar Obrony r3. Oczekiwana poprawka: zmienić zdanie na „wiersze poniżej są pomiarem Operatora, z wyjątkiem wiersza tdat bez obciążenia (pomiar Obrony r3, `scratchpad/flms/tdatUTC/`)”. Tylko opis źródła; dane nie są wadliwe.
2. `22-operator-r4.md:20` i `:26` odwołują się do „raportu FC r3” jako źródła wariantu tdat i jego wyniku „20/20 pod obciążeniem”, przy czym operator sam pisze, że tego raportu nie ma w worktree. `10-operator-r1.md` (akapit od „Seria ‚20 normalnych…’”) wyłącza tę serię z dowodu jako niezweryfikowaną. Oczekiwana poprawka: usunąć sformułowanie „potwierdzony z raportu FC r3” i zapisać, że wiersz tdat pod obciążeniem pochodzi wyłącznie z pomiaru Operatora r4 (`tdatUTCload/`). Dane są poprawne (zweryfikowane tutaj), zmienia się tylko proweniencja.
3. `22-operator-r4.md` w sekcji ZMIANY/COMMIT nie podaje SHA commitu rundy, a kontrakt wymaga „SHA albo brak zmian”. Problem cyklu (raport nie może zawierać własnego SHA); do uzupełnienia w polu odpowiedzi orkiestratora: `f3ab2e05496818bddfb1c08a48d9c3e48e3279af`. Nit.
4. Otwarte zalecenie z analizy K2 (punkt 4 w `10-operator-r1.md`): czerwień na poziomie pliku przy 14 zielonych subtestach nie jest wyjaśniona; najtańsze sprawdzenie (`--test-reporter=spec` i zapis stderr przy czerwieni) nie zostało wykonane. Nie blokuje K1/K2 (brak odtworzenia), ale pozostaje jako zakres następnej rundy lub decyzji Final Control.

## BLOKADY

- Flake nie odtworzony; przyczyna nieustalona; poz. 217 nie zamknięta w rejestrze (prowadzi orkiestrator).
- Locale pl_PL.UTF-8 niezainstalowany w sandboxie: wariant tdat przebiegł w locale C (zgodnie z raportami, nie zweryfikowałem `locale -a` osobno).
- Data emulowana preloadem; zegar systemu nie zmieniany.
- Brak pomiaru CPU (user+sys) dla serii obciążonych.
- Worktree ewaluatora usunięty po pomiarach. Nie uruchomiono cargo. Nie zmieniano kodu ani gałęzi. Procesy obciążające ewaluatora zakończone; inne pętle `while :` na hoście należą do innych sesji i nie były ruszane.

## RUNDY

RUNDY: 4/10 (ewaluacja rundy 4 Operatora r4; brak limitu osiągniętego)

## NASTĘPNY KROK

Obrona r4 (defenseNeeded): poprawić ustalenia 1–2 (źródła w `10-operator-r1.md:33` i `22-operator-r4.md:20,26`) i uzupełnić SHA w odpowiedzi (ustalenie 3). Następnie Final Control: decyzja, czy przyjąć „nie odtworzono w 126 przebiegach, K1 i K2 spełnione” jako zamknięcie tematu, czy zlecić rundę z zapisem stderr przy czerwieni (ustalenie 4). Orkiestrator: wpis poz. 217 w rejestrze po decyzji.

DEPLOY/PUSH: NIE WYKONANO

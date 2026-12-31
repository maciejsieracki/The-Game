# 16-obrona-r2 — R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; brak różnic nie tworzy plików; bramki DOM/VEC/ERR/COVER bez zmian; czas kroku bez istotnej zmiany.
ZMIANY/COMMIT: Baza 5eb4f7189f6d08bd0271f2d6da34fe95c88eed51 (claude-wip/d5-repin-png). Zmieniono dwa pliki w `src-tauri/frontend-v2/tools/dom-harness/`: `png-evidence.mjs` (+1 linia, guard) i `png-evidence.test.mjs` (+1 test). Dodatkowo tylko raport tej rundy w katalogu runu. Commit: patrz pole `commit` wyniku (SHA końcowego commita). `gra/` nietknięte (0 zmian). Pliki 11, 13, 15 w katalogu runu (raporty Evaluatora r1, Final Control r1, Evaluatora r2) pozostają nieścieżkowane, nie są częścią tego commita.
TESTY:
- `node --test tools/dom-harness/png-evidence.test.mjs` (w src-tauri/frontend-v2): tests 7, pass 7, fail 0 (przed zmianą 6/6; nowy test „both PNG undefined”).
- `node --test $(find tools/dom-harness -name '*.test.mjs')`: tests 96, pass 96, fail 0, skipped 0 (przed zmianą 95/95).
- `node tools/check-dom-harness-ci.mjs`: ok; harness files reached from CI: 13; run-*.mjs outside CI with an entry: 58.
- `node --test $(find tools -name '*.test.mjs')` (src-tauri/frontend-v2/tools): tests 317, pass 312, fail 0, skipped 5 (poprzednio 316/311/0/5; +1 nowy test).
- `node tools/i18n/check-new-code-en.mjs --base f24ee15893 --head HEAD`: 0 hit(s), 0 warning(s), mode=error.
- `git diff --check`: rc 0.
- Cargo i natywna aplikacja Tauri: nie uruchamiano (zmiany tylko JS). Katalog `.target` nie powstał.
- Nie uruchamiano harnessów repin end-to-end w tej rundzie (patrz zarzut 1).
BLOKADY:
- Kształt artefaktu i działanie upload-artifact@v6 na runnerze GitHub: dopiero po pierwszym przebiegu CI (commit niewypchnięty).
- Czas kroku na runnerze CI: nieznany (pomiar lokalny n=2, szum ±2 s).
- Pre-existing bug w ui3b/ui3d (zarzut 3): poza zakresem tematu, nie naprawiany w tej rundzie.
RUNDY: 2/10 (Obrona r2). Łącznie w temacie: Operator r1, Evaluator r1, Final Control r1, Obrona r1, Operator r2, Evaluator r2, Obrona r2.
NASTĘPNY KROK: Final Control r2 na nowym SHA (z tym samym ID), potem integracja przez orkiestratora po PASS.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r2

1. PRZYJMUJĘ — zarzut trafny jako notatka, poprawki kodu nie wymaga (Evaluator r2 sam pisze: „brak wymaganej poprawki przed FC”). Dowód wiringu w czterech harnessach (grep `writePngEvidence` poza testem): `run-repin-ui2c.mjs:813` (`writePngEvidence(PNG_DIR, Object.keys(res.web.png).map(...))`), `run-repin-ui3c.mjs:895` (`name: \`ui3c-${key}\``), `run-repin-ui3b.mjs:773` i `run-repin-ui3d.mjs:507` (`webShots.map(...)` z `shots.find(... side === 'port' ...)`). Wszystkie cztery wołają ten sam helper, który jest pokryty testami (7/7). E2E: ui3b uruchomiony przez Operatora r2 (PNG-EVIDENCE written=9, 18 plików, wg 15-evaluator-r2.md). Ui2c, ui3c, ui3d nie były uruchamiane end-to-end; to pozostaje ryzyko do pierwszego przebiegu CI, odnotowane w BLOKADACH. Nie uruchamiałem harnessów lokalnie: wymagają działającej aplikacji/przeglądarki, a dispatch zakazuje uruchamiania natywnej aplikacji Tauri.

2. PRZYJMUJĘ — naprawiono. Dowód: `src-tauri/frontend-v2/tools/dom-harness/png-evidence.mjs:34`:
   `if (web === undefined && port === undefined) continue;`
   (linia przed `const equal`). Nowy test `png-evidence.test.mjs` „both PNG undefined: no file, no directory, not counted as written” sprawdza: `written` = [], `skipped` = 0, brak katalogu (`existsSync(dir) === false`). Wynik: 7/7 pass, 96/96 w dom-harness.

3. DO DECYZJI CZŁOWIEKA — pre-existing, nie wprowadzone tym commitem. Zarzut dotyczy zakresu: czy naprawić w tym temacie (ui3b/ui3d iterują po `webShots`, więc zrzut obecny tylko po stronie port nie trafia do evidence ani do PIX; kod: `run-repin-ui3b.mjs:773`, `run-repin-ui3d.mjs:507`) czy wydzielić osobny temat. Wytwór nie rozstrzyga, czy poprawka wchodzi w GOAL tego tematu (GOAL: „zrzuty obu stron przy różnicy”, a brak strony port w evidence jest właśnie taką sytuacją). Bez zmiany kodu w tej rundzie. Rekomendacja Obrony: osobny temat, bo zmienia logikę parowania PIX w dwóch harnessach.

4. DO DECYZJI CZŁOWIEKA — pomiar czasu. Dane lokalne (n=2, współdzielona maszyna, ±2 s): +5,0 s z 303,8 s (+1,6%). Potwierdzenie na runnerze CI wymaga przebiegu CI, którego nie ma (commit niewypchnięty; push wymaga osobnej autoryzacji). Decyzja, czy akceptować lokalny pomiar jako wystarczający do integracji, należy do właściciela. Kod nie może tego rozstrzygnąć. Bez zmiany kodu.

## Zakres zmian w tej rundzie
- `png-evidence.mjs`: +1 linia (guard na parę bez obu PNG).
- `png-evidence.test.mjs`: +1 test (9 linii).
- Brak zmian w `.github/workflows/frontend-v2.yml`, w harnessach `run-repin-*.mjs` i w `gra/`.
- Commit: `git -c user.name=Claude -c user.email=noreply@anthropic.com commit` z `git add` tylko wymienionych plików (bez `git add -A`).

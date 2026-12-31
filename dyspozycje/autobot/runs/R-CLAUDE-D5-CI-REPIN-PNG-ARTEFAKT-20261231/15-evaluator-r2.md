# 15-evaluator-r2 — R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-PNG-ARTEFAKT-20261231
GOAL: Przy różnicy (także tylko raportowanej PIX) zrzuty obu stron trafiają do artefaktu przebiegu; brak różnic nie tworzy plików; bramki DOM/VEC/ERR/COVER bez zmian; czas kroku bez istotnej zmiany.
ZMIANY/COMMIT: Evaluator nie zmienia kodu i nie commituje. Oceniany commit 5eb4f7189f6d08bd0271f2d6da34fe95c88eed51 (gałąź claude-wip/d5-repin-png). Diff względem bazy 5d655ff9d7, poza katalogiem runu: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness/png-evidence.mjs` (nowy), `png-evidence.test.mjs` (nowy), `run-repin-ui2c.mjs`, `run-repin-ui3b.mjs`, `run-repin-ui3c.mjs`, `run-repin-ui3d.mjs`. Wszystkie w allowliście. `gra/` nietknięte (0 zmian). Dokumentacja runu (dispatch, 10, 12, 14) mieści się w katalogu runu.
TESTY (własny świeży worktree --detach 5eb4f71, `npm ci` w src-tauri/frontend-v2 rc=0, worktree usunięty po ocenie):
- K3 helper: `node --test tools/dom-harness/png-evidence.test.mjs`: tests 6, pass 6, fail 0.
- K4 dom-harness: `node --test $(find tools/dom-harness -name '*.test.mjs')` (w src-tauri/frontend-v2): tests 95, pass 95, fail 0, skipped 0. Zgodne z raportem Operatora r2.
- K4 frontend-v2/tools: `node --test $(find tools -name '*.test.mjs')`: tests 316, pass 311, fail 0, skipped 5. Zgodne z raportem.
- K4 root tools: `node --test $(find tools -name '*.test.mjs')` w katalogu głównym: tests 715, pass 715, fail 0. Zgodne z raportem.
- K4 check-dom-harness-ci: `node tools/check-dom-harness-ci.mjs` w src-tauri/frontend-v2: ok, 13 plików z CI, 58 poza CI z wpisem; `check-dom-harness-ci.test.mjs`: pass 15, fail 0.
- K4 actionlint `.github/workflows/frontend-v2.yml`: rc 0.
- K4 i18n: `node tools/i18n/check-new-code-en.mjs --base f24ee15893 --head HEAD`: 0 trafień, 161 linii w 7 plikach, mode=error.
- K4 `git diff --check 5d655ff9d7 HEAD -- .github src-tauri`: rc 0.
- `node --check` run-repin-ui2c/ui3b/ui3c/ui3d.mjs: OK.
- Upload-artifact v6: `curl` surowego `action.yml` z tagu v6 (raw.githubusercontent.com/actions/upload-artifact/v6/action.yml) zawiera `using: 'node24'`, `main: 'dist/upload/index.js'`. Potwierdza tezę Operatora o Node 24. Dostęp do API GitHub dla tego repo w sesji Evaluatora jest zablokowany (403), więc kształtu artefaktu na runnerze nie zweryfikowano.
- Cargo: nie uruchamiano (zmiany tylko JS/YAML). Katalog `.target` nie powstał. Natywnej aplikacji Tauri nie uruchamiano.

KRYTERIA (własna ocena z kodu):
- K1 (stan przed): zgodnie z raportem Operatora r1. Przed zmianą web-PNG zapisywane były dla wszystkich scen, port-PNG tylko przy różnicy. Potwierdzone diffem `run-repin-*.mjs`.
- K2 (zapis tylko różniących się par, upload przy zielonym kroku, v6, limit, retencja): spełnione. `writePngEvidence` pomija równe pary, limit 40 par i 16 MiB na wywołanie, pominięte są liczone w `skipped`. Upload `if: always()`, `if-no-files-found: ignore` (domyślnie warn), retencja 7 dni (bez zmiany). Pomiar czasu: ui3b w dwóch seriach (Operator r1: 151,6 → 152,9 s; Final Control: 157,8 → 157,5 s); cztery harnessy łącznie +5,0 s (+1,6%) w serii n=2 na maszynie współdzielonej. Mieści się w „bez istotnej zmiany”, z zastrzeżeniem n=2 i szumem ±2 s.
- K3 (sztuczna różnica daje dwa pliki; brak różnic = brak plików): helper pokryty testami jednostkowymi (6/6, w tym „identyczne → brak pliku i brak katalogu”, „różnica → web-/port-”). Ścieżka end-to-end: ui3b uruchomiony przez Operatora (PNG-EVIDENCE written=9, 18 plików). ui2c, ui3c, ui3d nie były uruchamiane end-to-end; ich zmiana jest mechaniczna i wywołuje ten sam helper (sprawdzone `node --check` i odczyt kodu).
- K4: spełnione, patrz TESTY.
- Reguła przeciw samooszukiwaniu: zachowana. Brak pliku w artefakcie nie jest dowodem zgodności, bo `PIX-REPORTED` i PIX w logu nadal pokazują wynik porównania.

Odczyt kodu (sprawdzone wszystkie cztery harnessy):
- run-repin-ui2c.mjs:812-814: pętla porównania kończy się przed blokiem zapisu; zmienione `if (odm === undefined ? !eq : eq)` i `diffs` nie zmieniono.
- run-repin-ui3c.mjs:888-898: `pix` zbierany w pętli, zapis po niej; `eq` z `!!res.port.png[key]` bez zmian.
- run-repin-ui3b.mjs:756-776 i run-repin-ui3d.mjs:492-512: `webShots` i `shots.find(...)` istnieją w zasięgu; logika PIX bez zmian.
- Nazwy plików: ui3c zmieniono z `ui3c-web-<k>` na `web-ui3c-<k>`; ui3b/ui3d zachowują `@`. Odnotowane w raportach, katalogi per harness bez zmian. Zmiana nie łamie kryteriów.

USTALENIA (żadne nie jest wadą blokującą w zakresie tematu):
1. `run-repin-ui2c.mjs`, `run-repin-ui3c.mjs`, `run-repin-ui3d.mjs`: wiring zapisu PNG nie był uruchomiony end-to-end (tylko ui3b). Oczekiwana poprawka: brak wymaganej przed FC; zalecany przebieg CI albo lokalny przebieg jednego harnessu z `--png-dir` i sztuczną różnicą (K3 w pełnej postaci). Pokryte przez helper.
2. `png-evidence.mjs:writePngEvidence`: gdy `web` i `port` są oba `undefined`, pętla tworzy katalog i dopisuje nazwę do `written` bez plików. Nieosiągalne przy obecnych wywołaniach (klucze pochodzą z `web`). Nit: opcjonalnie `if (web === undefined && port === undefined) continue;`.
3. Pre-existing (nie wprowadzone tym commitem): w ui3b i ui3d zrzut obecny tylko po stronie port nie trafia do evidence ani do PIX. Pary są budowane z listy web. Nie zmieniono; poza zakresem K2, ale warto odnotować w ewentualnej kolejnej rundzie.
4. Pomiar czasu: n=2 na współdzielonej maszynie, rozrzut ±2 s, pomiar CI nieznany (timeout 12 min bez zmian). To jest już BLOKADA w raportach i nie blokuje oceny lokalnej K2.

BLOKADY (nadal otwarte, poza zakresem Evaluatora):
- Kształt artefaktu i działanie upload-artifact@v6 na GitHub runnerze: dopiero po pierwszym przebiegu CI (commit niewypchnięty).
- Czas kroku na runnerze CI: nieznany.

RUNDY: 2/10 (Evaluator). Łącznie w temacie: Operator r1, Evaluator r1, Final Control r1, Obrona r1, Operator r2, Evaluator r2.

NASTĘPNY KROK: Final Control r2 na commicie 5eb4f7189f6d08bd0271f2d6da34fe95c88eed51 (z tym samym ID), potem integracja przez orkiestratora po PASS. Brak wymaganej poprawki przed FC; ustalenia 1–2 to notatki.

DEPLOY/PUSH: NIE WYKONANO

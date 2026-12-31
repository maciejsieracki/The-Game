# 10-operator-r1 — R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-IGNOROWANE-MACIERZ-20261231
GOAL: Żaden test nie jest tracony przez limit joba: suma limitów w każdej części mieści się w jej timeout.
ZMIANY/COMMIT: gałąź claude-wip/d5-macierz, commit 83a04c41b8 (kod: .github/workflows/tauri-gpu3d.yml, tools/ignorowane-testy.mjs, tools/ignorowane-testy.test.mjs), ten raport w commicie następnym. Baza 625e500a8d. Allowlista zachowana. Nie dotknięto gra/, nie użyto git add -A.
TESTY:
- PRZED: `node tools/ignorowane-testy.mjs --straznik` = OK (17 #[ignore], 17 wpisów); `node --test tools/*.test.mjs tools/i18n/*.test.mjs` = 756/756; actionlint = 0; git diff --check = 0.
- PO: straznik = OK, budżet grup = zielony; --grupy zwraca 5 grup; `--uruchom --grupa nieznana` i `--uruchom --grupa` (bez klucza) = exit 2; actionlint = 0; git diff --check = 0; `node --test tools/ignorowane-testy.test.mjs` i pełny zestaw node = 763/763 (756 + 7 nowych testów).
- Mutacja K3 (timeout 360 -> 200 w kopii pliku): sprawdzBudzety czerwone, nazwa grupy src-tauri|gpu3d|lib|dev, 15300 s > 12000 s. Mutacja usunięcia `--uruchom --grupa` z kroku: czerwone. Oba w testach node.
- Testów GPU nie uruchamiano (poza runnerem nie wolno; tryb listy nie był potrzebny do bramek).
POMIAR PRZED/PO (K1):
- PRZED: 17 testów, suma limitów 15300 s = 255 min; 5 budów po 3600 s cap = 300 min; razem 555 min > timeout-minutes 360. Job jednym kawałkiem nie gwarantował najgorszego przypadku.
- PO: pięć grup budowy, każda jako osobna instancja joba z macierzy (fail-fast: false). Budżet grupy = suma limitów jej testów + 3600 s budowy + 3600 s rezerwy konfiguracji (szacunek, nie pomiar). Najgorsza grupa src-tauri|gpu3d|lib|dev: 9 testów = 8100 s + 3600 s = 195 min, z rezerwą 255 min < 360. Pozostałe: src-tauri|gpu3d|lib|release 135 min (z rezerwą 195), trzy grupy renderera po 75 min (z rezerwą 135).
- Zbiór testów: każdy z 17 wpisów należy do dokładnie jednej grupy z definicji klucza (planGrup, test sumy rozmiarów = 17).
- Koszt (szacunek, nie pomiar): liczba budów bez zmian (5). Dochodzi konfiguracja (checkout, Node, apt, Rust) x4 oraz job plan (~2 min). Orientacyjnie +30–40 min minut runnera w sumie; czas ścienny spada, bo grupy biegną równolegle.
BLOKADY:
- Pełna weryfikacja w CI (uruchomienie macierzy na runnerze z lavapipe) nie była możliwa lokalnie; potwierdzenie wymaga ręcznego uruchomienia workflow_dispatch z testy_ignorowane=true przez właściciela (bez push z mojej strony).
- Rezerwa 3600 s na konfigurację nie jest zmierzona; GitHub nie nakłada na te kroki limitu, więc straznik opiera się na szacunku.
- Komentarz w workflow o ścieżce z 555 min zastąpiono opisem podziału na grupy.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (K1–K4 wg dispatchu), potem Final Control. Po Final Control integracja orkiestratora; sprawdzić w CI pierwszy realny przebieg macierzy.
DEPLOY/PUSH: NIE WYKONANO

Uwaga o trailerach: commit kodu ma Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> zgodnie z atrybucją systemową (zamiast linii `Claude <noreply@anthropic.com>` z dispatchu) oraz Claude-Session.

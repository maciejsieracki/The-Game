# 12-obrona-r1 — R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225
GOAL: Strona przebiegu na GitHubie pokazuje jedną czytelną tabelę wszystkich scen web_compare z wynikiem medium i high, także gdy krok porównania jest czerwony.
ZMIANY/COMMIT: Gałąź claude-wip/d5-podsumowanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-podsumowanie. Baza oceny 3940e4a1016f3407c688ac3617832be9df4459ea (R1 Operatora). Dwa commity obrony:
  - b45f46c4c: tools/web-compare-podsumowanie.mjs, tools/web-compare-podsumowanie.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225/10-operator-r1.md (korekta liczb w sekcji przykładu);
  - commit raportu tej rundy (ten plik, 12-obrona-r1.md); jego SHA jest w polu commit wyniku końcowego.
  Poza allowlistą: nic. Bez zmian w .github/workflows/rust-renderer.yml, tools/bramki-przed-push.map.json, compare.mjs, run.sh, kodzie renderera i gra/. Plik 11-evaluator-r1.md jest nieśledzony w worktree (zapisany przez Evaluatora) i nie został dodany do commita.
TESTY:
  - `node --test tools/web-compare-podsumowanie.test.mjs`: 18/18 (po R1: 16/16; dodane 2 testy).
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 356/356 (przed obroną 354/354).
  - `node --test tools/check-web-compare-high.test.mjs`: 21/21; `node tools/check-web-compare-high.mjs`: 57 w SCENES, 57 w kroku high, 0 wyjątków, exit 0.
  - `node --test tools/bramki-przed-push.test.mjs`: 63/63.
  - `node tools/i18n/check-new-code-en.mjs --mode error --base bb0db3cbdd55e58ec0e683d7a8e900f264cf788c`: 0 hit(s), 0 warning(s), 566 linii w 3 plikach, exit 0.
  - `git diff --check`: czysto. `actionlint .github/workflows/rust-renderer.yml`: exit 0 (workflow niezmieniony).
  - Mutacja na kopii (HEAD skryptu z R1 podstawiony na czas testu, przywrócony przez `cp` i `cmp`, bez git checkout): 6 testów czerwonych, w tym "a FAIL result directory outside the expected list counts as red" (test 11) i "table headings take the reference name from metrics.json" (test 12). Dowód, że nowe testy łapią obie wady z R1. Po przywróceniu: 18/18.
  - Cargo nie był uruchamiany (zmiany tylko w Node i Markdown); CARGO_TARGET_DIR nie został utworzony; npm ci nie był potrzebny; natywnej aplikacji nie uruchamiano; web_compare nie uruchamiano.
  - Próbka na prawdziwych plikach (14 metrics.json skopiowanych z dyspozycje/autobot/runs/R-CLAUDE-R3D-SCENA-STREFY-20261223 i R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223 do katalogu tymczasowego w scratchpad, skrypt uruchomiony z --target): exit 0, nagłówki `### medium (reference: SwiftShader)` i `### high (reference: llvmpipe)` pochodzą z metrics.json; summary: `medium: 57 scenes, 0 red, 50 no data | high: 57 scenes, 0 red, 50 no data | worst: high/wonders (SSIM 0.9828) | verdict: **INCOMPLETE (not green)**`. Wynik: /tmp/claude-0/s/978716030049/scratchpad/wc-sample-r2/out.md.
BLOKADY: brak techniczny w kodzie. Artefakt CI nadal niedostępny (HTTP 403 z proxy agenta, jak w R1); pierwszy realny przebieg kroku na GitHubie nie był i nie jest wykonywany (zakaz rerunów CI dla agentów).
RUNDY: 1/5
NASTĘPNY KROK: Ponowna ocena Evaluatora (to samo ID, ta sama gałąź), potem Final Control. Bez push, merge, PR i rerunów CI.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (11-evaluator-r1.md)

1. PRZYJMUJĘ — zarzut trafny. Werdykt liczył FAIL tylko w `rows` (oczekiwane sceny), więc katalog spoza listy z pass=false dawał GREEN.
   Poprawka: `tools/web-compare-podsumowanie.mjs:144-150` (extras czytane przez `readScene`, `extras` mają `state`), `:177-181` (`counted(section)` = wiersze oczekiwane + extras z FAIL; `red()` i `worstOverall` z `counted`), `:211-212` (wiersz listy: `ghost (**FAIL**, counted as red)`; PASS poza listą dalej tylko wypisany, "not counted unless FAIL"). Werdykt: `RED` przy FAIL poza listą.
   Dowód: test `tools/web-compare-podsumowanie.test.mjs:226-244` "a FAIL result directory outside the expected list counts as red: verdict RED, named, worst" — `medium: 3 scenes, 1 red, 0 no data`, `worst: medium/ghost (SSIM 0.5000)`, verdict RED; przeciwny test `:215-224` (PASS poza listą, GREEN) nadal zielony. Mutacja z HEAD skryptu: test 11 czerwony. Wynik: `node --test tools/web-compare-podsumowanie.test.mjs` 18/18.

2. PRZYJMUJĘ — zarzut trafny (nit). Tytuły nie są już wpisane na sztywno:
   - `tools/web-compare-podsumowanie.mjs:26-29` QUALITIES mają tylko `label` (`medium`, `high`);
   - `:25` komentarz: nazwa referencji w nagłówku czytana z `reference.expected`;
   - `:90` `readScene` zwraca `reference: json.reference?.expected` (typ string albo null);
   - `:155-158` `collectQuality` buduje `title: "<label> (reference: <nazwy z wierszy>)"`, a przy braku pola `not in metrics.json`.
   Sprawdzenie: `grep -n "SwiftShader\|llvmpipe\|MSAA" tools/web-compare-podsumowanie.mjs` nie zwraca nic. Test `tools/web-compare-podsumowanie.test.mjs` "table headings take the reference name from metrics.json, not from the script" (llvmpipe z pliku → nagłówek `high (reference: llvmpipe)`) zielony. Skutek uboczny: nagłówek high nie zawiera już "MSAA 4x; scenes of the explicit high step"; źródło list opisuje nowa linia w podsumowaniu: `Expected lists: medium = SCENES of rust-port/renderer/tests/gpu_web_compare.rs, high = the explicit list of the high step in the workflow.`

3. PRZYJMUJĘ — zarzut trafny co do sekcji przykładu, ale poprawna liczba to inna niż w zarzucie. Sprawdzone na plikach: w próbce są 14 scen z danymi, po 7 w każdej jakości. Medium ma: city_okolica, culture_religion_range, worker_fields, wonders, wonders_b, wonders_c, wonders_d (Evaluator policzył 4 medium i pominął wonders_b, wonders_c, wonders_d). Stąd medium: 50 no data, a nie 53 (błąd był też w R1 Operatora; zarzut twierdził, że 53 jest poprawne, a nie jest).
   Dowód: `ls $S/wc-sample-r2/web_compare/medium` → 7 katalogów; `ls .../high` → 7 katalogów; wiersz summary z wygenerowanego wyniku: `medium: 57 scenes, 0 red, 50 no data | high: 57 scenes, 0 red, 50 no data`; 14 wierszy PASS w tabeli (lista poniżej).
   Poprawka: `dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225/10-operator-r1.md` sekcja "Przykładowy wynik" — nagłówek "14 z 114 (7 medium + 7 high)", wiersz summary z 50 no data, zdanie korekty, etykieta "Wybrane wiersze ... (6 z 14 ...)" oraz odsyłacz do tej sekcji.

## Pełna lista 14 scen z danymi (S6, wynik po poprawce, metrics.json bez zmian)

Medium (reference: SwiftShader):

| Scene | Status | MAE | BAD% | SSIM | Worst ROI | ROI SSIM |
|---|---|---|---|---|---|---|
| `wonders` | PASS | 0.11 | 0.15 | 0.9913 | wonder@10,10 | 0.9841 |
| `wonders_b` | PASS | 0.12 | 0.16 | 0.9913 | wonder@10,10 | 0.9759 |
| `wonders_c` | PASS | 0.12 | 0.15 | 0.9910 | wonder@12,10 | 0.9775 |
| `wonders_d` | PASS | 0.11 | 0.15 | 0.9912 | wonder@12,5 | 0.9684 |
| `culture_religion_range` | PASS | 0.16 | 0.13 | 0.9928 | culture@10,9 | 0.9792 |
| `city_okolica` | PASS | 0.29 | 0.32 | 0.9899 | okolica@8,10 | 0.9740 |
| `worker_fields` | PASS | 0.14 | 0.20 | 0.9908 | worker@10,9 | 0.9873 |

High (reference: llvmpipe):

| Scene | Status | MAE | BAD% | SSIM | Worst ROI | ROI SSIM |
|---|---|---|---|---|---|---|
| `wonders` | PASS | 0.65 | 0.04 | 0.9828 | wonder@10,10 | 0.9348 |
| `wonders_b` | PASS | 0.61 | 0.04 | 0.9836 | wonder@10,10 | 0.9658 |
| `wonders_c` | PASS | 0.57 | 0.03 | 0.9837 | wonder@15,7 | 0.9506 |
| `wonders_d` | PASS | 0.58 | 0.04 | 0.9834 | wonder@10,10 | 0.9466 |
| `culture_religion_range` | PASS | 0.65 | 0.08 | 0.9861 | religion@13,5 | 0.9708 |
| `city_okolica` | PASS | 0.76 | 0.28 | 0.9846 | okolica@10,8 | 0.9645 |
| `worker_fields` | PASS | 0.58 | 0.06 | 0.9874 | worker@10,8 | 0.9918 |

Uwaga: w próbce nagłówki to `llvmpipe` dla high, bo tak zapisano w plikach `reference.expected` (SwiftShader dla medium). Te wartości są z plików z repo, nie z artefaktu CI.

## Ocena według kryteriów S1–S7

- S1–S6: bez zmian względem R1 poza opisanymi poprawkami; S6 (przykład) uzupełniony o pełną listę 14 scen.
- S2: progi nadal tylko z `thresholds` w metrics.json; nazwy referencji też z metrics.json (nowość w tej rundzie).
- S3: czerwień również z FAIL poza listą; wynik joba nie zmieniany (exit 0 poza błędem użycia).
- S5: 18 testów; mutacja usuwająca oznaczenie brakującej sceny z R1 nadal czerwona.
- S7: bramki wymienione wyżej zielone.

Zakres tej rundy ograniczono do ustaleń 1–3 i do bezpośrednio zależnych testów i nagłówków. Nie zmieniono progów, listy scen ani workflow.

# 10-operator-r1 — R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225
GOAL: Strona przebiegu na GitHubie pokazuje jedną czytelną tabelę wszystkich scen web_compare z wynikiem medium i high, także gdy krok porównania jest czerwony.
ZMIANY/COMMIT: commit 8a213b024d1ea39b84595eba077863f32fe8add8 (gałąź claude-wip/d5-podsumowanie, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-podsumowanie, baza bb0db3cbdd55e58ec0e683d7a8e900f264cf788c). Raport w następnym, osobnym commicie (jego SHA podany w wyniku końcowym).
  Allowlista (4 pliki, bez innych):
  - .github/workflows/rust-renderer.yml (+12): ścieżki wyzwalaczy `tools/web-compare-podsumowanie*.mjs` (pull_request i push) oraz krok "Web compare summary" po kroku high i przed uploadem, `if: success() || failure()`, `working-directory: .`, `node tools/web-compare-podsumowanie.mjs`.
  - tools/web-compare-podsumowanie.mjs (nowy, ok. 240 linii): skrypt bez zależności.
  - tools/web-compare-podsumowanie.test.mjs (nowy): 16 testów na małych próbkach.
  - tools/bramki-przed-push.map.json: bramki `web-compare-podsumowanie-testy` i `web-compare-podsumowanie-skrypt`, reguła dla plików skryptu i workflow, wpis w `lokalne` dla rust-renderer.yml.
  Bez zmian w compare.mjs, run.sh, kodzie renderera, gra/ i bez uruchamiania web_compare.

## Projekt (co robi skrypt)

- Czyta `<CARGO_TARGET_DIR>/web_compare/<medium|high>/<scena>/metrics.json` (domyślnie `rust-port/renderer/target`, jak run.sh). Pisze do `$GITHUB_STEP_SUMMARY` (i na stdout).
- Oczekiwane sceny nie są wpisane ręcznie: medium = SCENES z `rust-port/renderer/tests/gpu_web_compare.rs` (krok medium uruchamia `all`); high = jawna lista kroku "Web compare at quality high". Parsery importowane z `tools/check-web-compare-high.mjs` (bez duplikatu, 57 scen w obu).
- Progi nie są powtórzone w skrypcie: czytane z pola `thresholds` w metrics.json (`maeMax 8, badPctMax 12, ssimMin 0.9`).
- Status z pola `pass` z compare.mjs; powód przy FAIL: `frame`, `ROI xN`, `no ROI`, `reference`, `threshold`.
- Kolumny: Scena | Status | MAE | BAD% | SSIM (masked) | najgorszy ROI | ROI SSIM. Najgorszy ROI = najniższy masked SSIM spośród ROI sceny; SSIM null (brak okna) traktowany jako najgorszy.
- Kolejność: brak danych (`no data`) na górze, potem FAIL (najgorszy SSIM pierwszy), potem PASS.
- Werdykt: `RED` (jest FAIL), `INCOMPLETE (not green)` (brak danych albo nieznana lista oczekiwanych scen), `GREEN` tylko przy kompletnym zestawie bez czerwieni.
- Błędy nie zmieniają wyniku joba: brak katalogu/pliku, JSON nieczytelny, brak listy oczekiwanej to ostrzeżenie `::warning::` i wiersz `no data`. Skrypt kończy się kodem 0 zawsze, poza błędem użycia (kod 2, nieosiągalny z workflow). Wyjątek w `main` jest łapany.
- Limit GitHuba 1 MiB: 100 scen × 2 jakości, wszystkie czerwone z 19 ROI każda: 21 311 bajtów, 200 wierszy (test sprawdza < 1 000 000 B).

## Testy i bramki (S5–S7)

- `node --test tools/web-compare-podsumowanie.test.mjs`: 16/16. Przypadki: komplet zielony; scena czerwona (wiersz FAIL, najgorszy ROI, kolejność, werdykt RED); brak sceny (no data na górze, nie GREEN, ostrzeżenie); brak całego katalogu; uszkodzony JSON i JSON bez masked/pass; scena bez ROI (`no ROI`); brak reference/frame; nieznana lista oczekiwanych; katalog spoza listy (niepoliczony); sortowanie; 100 scen pod limitem 1 MiB; realne pliki repo (57 + 57 wierszy oczekiwanych); CLI (kod 0, ostrzeżenie, zapis do pliku kroku; nieznana opcja kod 2); nieudany zapis nie rzuca; `|` w etykiecie ROI escapowany.
- Mutacja A (werdykt ignoruje brakujące sceny, kopia poza repo): 5 testów czerwonych (4, 5, 6, 9, 13). Mutacja B (brakujący wiersz bez oznaczenia, pokazany jako PASS): 3 testy czerwone (4, 5, 6). Kontrola bez mutacji: 16/16.
- actionlint `-no-color` na całym katalogu `.github/workflows`: exit 0.
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 354/354 (przed zmianą 338/338).
- `node tools/rust-testy-po-lint.mjs`: `jobs=28 test-steps-after-lint=11 violations=0`; test 23/23.
- `node tools/check-web-compare-high.mjs`: 57 scen w SCENES, 57 w kroku high, 0 wyjątków; test 21/21.
- `node --test tools/bramki-przed-push.test.mjs` (mapa bramek): 63/63. Pierwsza próba padła na K2 (lokalna bramka dla nowego polecenia node w workflow); dodano bramkę `web-compare-podsumowanie-skrypt` i test jest zielony.
- `node tools/i18n/check-new-code-en.mjs --mode error --base bb0db3cbdd55e58ec0e683d7a8e900f264cf788c`: `0 hit(s)`, 566 linii w 3 plikach, exit 0.
- `git diff --check bb0db3cb... HEAD`: czysto. Brak polskich znaków w nowych plikach.
- Cargo nie był uruchamiany (zmiany tylko w Node i YAML), więc nie utworzono prywatnego `CARGO_TARGET_DIR`. `npm ci` nie był potrzebny. Natywnej aplikacji nie uruchamiano.

## Pomiar PRZED / PO (te same warunki, cztery rdzenie współdzielone z innymi tematami; czasy real i user)

| Co | PRZED | PO |
|---|---|---|
| `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | real 10,7 s, user 9,4 s, 338 testów | real 21,4 s, user 11,4 s, 354 testy |
| `check-web-compare-high.mjs` | real 0,025 s, user 0,022 s | real 0,064 s, user 0,023 s |
| `web-compare-podsumowanie.mjs` na drzewie bez wyników | - | real 0,067 s, user 0,028 s |
| `web-compare-podsumowanie.mjs` na próbce (7 scen z danymi) | - | real 0,058 s, user 0,033 s |

Wzrost real w całym zestawie wynika głównie z obciążenia przez równoległe tematy; user wzrósł o ok. 2 s (16 nowych testów plus pozostałe).

## Dane: prawdziwe metrics.json (S1, S6, reguła przeciw samooszukiwaniu)

- Artefakt ostatniego przebiegu (run 51696516916, artefakt `web-compare-51696516916`, 34 MB) NIE został pobrany: `gh run download` dostał HTTP 403 z proxy (host `productionresultssa32.blob.core.windows.net` niedozwolony w tej sesji). Nie obchodziłem tej blokady. Zamiast tego użyto prawdziwych plików metrics.json zatrzymanych w repo, zapisanych przez compare.mjs (pełny format: roi, reference, pass, thresholds):
  - `dyspozycje/autobot/runs/R-CLAUDE-R3D-SCENA-STREFY-20261223/web_compare/{medium,high}/{city_okolica,worker_fields,culture_religion_range}/metrics.json`
  - `dyspozycje/autobot/runs/R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223/web_compare/high/{wonders,wonders_b,wonders_c,wonders_d}/metrics.json` oraz `.../medium/wonders/metrics.json`
- Wycinek czytanego pliku (high/city_okolica), pola używane przez skrypt:
  ```
  masked: { mae: 0.76458984375, badPct: 0.276953125, ssim: 0.984576012612094, ... }
  thresholds: { maeMax: 8, badPctMax: 12, ssimMin: 0.9 }
  roi[0]: { label: "okolica@8,8", masked: { ssim: 0.9806308023985812, ... }, pass: true }
  reference: { expected: "llvmpipe", samples: 4, pass: true }
  pass: true
  ```
- Niezależne sprawdzenie w Pythonie na surowym JSON: 4 wiersze PASS z próbki zgadzają się w MAE, BAD%, SSIM i najgorszym ROI (np. medium city_okolica: 0,29 / 0,32 / 0,9899, okolica@8,10 0,9740; high worker_fields: 0,58 / 0,06 / 0,9874, worker@10,8 0,9918).

## Przykładowy wynik (S6, próbka: 14 z 114 oczekiwanych scen ma dane: 7 medium + 7 high)

Podsumowanie (korekta R1, ustalenie 3: poprzednio podano 7 z 114 i 53 no data dla medium; prawidłowo 7 medium z danymi, więc 50 no data):

```
**Summary:** medium: 57 scenes, 0 red, 50 no data | high: 57 scenes, 0 red, 50 no data | worst: high/wonders (SSIM 0.9828) | verdict: **INCOMPLETE (not green)**
Thresholds (metrics.json, masked): MAE <= 8, BAD% <= 12, SSIM >= 0.9
```

Pierwsze 15 wierszy tabeli medium (brakujące na górze, zgodnie z kryterium; po pełnym przebiegu te wiersze znikają):

```
| Scene | Status | MAE | BAD% | SSIM | Worst ROI | ROI SSIM |
|---|---|---|---|---|---|---|
| `terrain` | **no data** (no metrics.json) | - | - | - | - | - |
| `rivers` | **no data** (no metrics.json) | - | - | - | - | - |
| `fog` | **no data** (no metrics.json) | - | - | - | - | - |
| `cities` | **no data** (no metrics.json) | - | - | - | - | - |
| `units` | **no data** (no metrics.json) | - | - | - | - | - |
| `large` | **no data** (no metrics.json) | - | - | - | - | - |
| `improvements` | **no data** (no metrics.json) | - | - | - | - | - |
| `resources` | **no data** (no metrics.json) | - | - | - | - | - |
| `villages` | **no data** (no metrics.json) | - | - | - | - | - |
| `coast` | **no data** (no metrics.json) | - | - | - | - | - |
| `clouds` | **no data** (no metrics.json) | - | - | - | - | - |
| `selection` | **no data** (no metrics.json) | - | - | - | - | - |
| `borders` | **no data** (no metrics.json) | - | - | - | - | - |
| `metals` | **no data** (no metrics.json) | - | - | - | - | - |
| `animals` | **no data** (no metrics.json) | - | - | - | - | - |
```

Wybrane wiersze z prawdziwymi danymi (6 z 14; PASS, wartości maskowane; pełna lista 14 scen z danymi: 12-obrona-r1.md, sekcja ustalenie 3):

```
| `city_okolica` | PASS | 0.29 | 0.32 | 0.9899 | okolica@8,10 | 0.9740 |   (medium)
| `worker_fields` | PASS | 0.14 | 0.20 | 0.9908 | worker@10,9 | 0.9873 |   (medium)
| `culture_religion_range` | PASS | 0.16 | 0.13 | 0.9928 | culture@10,9 | 0.9792 |   (medium)
| `wonders` | PASS | 0.65 | 0.04 | 0.9828 | wonder@10,10 | 0.9348 |   (high)
| `city_okolica` | PASS | 0.76 | 0.28 | 0.9846 | okolica@10,8 | 0.9645 |   (high)
| `worker_fields` | PASS | 0.58 | 0.06 | 0.9874 | worker@10,8 | 0.9918 |   (high)
```

Pełny wynik próbki: `/tmp/claude-0/s/978716030049/scratchpad/wc-sample-r1/out.md`.

## Uwagi (PASS-WITH-NOTES)

1. Dane z artefaktu ostatniego przebiegu nie były dostępne (403 z proxy). Krok w CI będzie czytał świeże pliki z `rust-port/renderer/target/web_compare`. Pierwszego realnego przebiegu na GitHubie nie obserwowano: agenci nie uruchamiają rerunów CI, a wygląd tabeli w Step Summary nie był widziany. Zweryfikowano wynik skryptu w Markdown i zachowanie na prawdziwych plikach.
2. Trailer commita: sesja wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`, a dispatch wymagał `Co-Authored-By: Claude <noreply@anthropic.com>`. Użyto wersji z dyrektywy sesji. `Claude-Session` bez zmian.
3. Tabela pokazuje tylko scenę z oczekiwanej listy. Katalogi spoza listy są wypisane pod tabelą jako "not counted". Sceny z high-exceptions.txt nie są oczekiwane w high (nie są uruchamiane w tym kroku).
4. Próg/limit: nie zmieniano progów compare.mjs ani listy scen. Zmiana progu nie była potrzebna (DECISION_REQUIRED nie wystąpiło).

BLOKADY: brak techniczny po stronie kodu; dostęp do artefaktu ograniczony przez proxy (patrz uwaga 1).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (weryfikacja S1–S7 i mutacji niezależnie od Operatora), potem Final Control, potem integracja orkiestratora. Bez push, merge, PR i rerunów CI.
DEPLOY/PUSH: NIE WYKONANO

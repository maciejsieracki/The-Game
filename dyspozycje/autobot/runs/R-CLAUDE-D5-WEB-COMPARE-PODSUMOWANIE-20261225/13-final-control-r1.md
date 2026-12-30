# 13-final-control-r1 — R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225
GOAL: jedna czytelna tabela wszystkich scen web_compare (medium i high) z wynikiem w Step Summary, także przy czerwonym porównaniu (00-dispatch.md, GOAL).
ZMIANY/COMMIT: Final Control nie zmienia kodu i nie commituje. Badany stan: 2e147e8e4 (gałąź claude-wip/d5-podsumowanie). Jedyny zapis FC: ten plik (untracked, w worktree wt-podsumowanie). Worktree weryfikacyjny fc-RE-PODSUMOWANIE-20261225-r1 (detached, 2e147e8e4) usunięty po pomiarach.

## Zakres

- Merge-base z bazą tematu: bb0db3cbdd55e58ec0e683d7a8e900f264cf788c (baza zawiera poz. 76: 50cd57139 i 340b506f1).
- `git diff --name-only bb0db3cb 2e147e8e4`: 7 plików, +882/-1:
  - .github/workflows/rust-renderer.yml
  - tools/web-compare-podsumowanie.mjs, tools/web-compare-podsumowanie.test.mjs
  - tools/bramki-przed-push.map.json
  - dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-COMPARE-PODSUMOWANIE-20261225/ (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md)
- Wszystkie pliki mieszczą się w allowliście. Brak zmian w gra/, WERSJE.md, compare.mjs, run.sh i kodzie renderera.

## Zarzuty

1. NAPRAW. Zarzut trafny, poprawka w 2e147e8e4 działa.
   - Odtworzenie na skrypcie sprzed poprawki (8a213b024, kopia poza repo): pełna zielona siatka 57 + 57 scen oraz medium/ghost z pass=false → `verdict: GREEN`. Zarzut potwierdzony.
   - Ta sama siatka na 2e147e8e4 → `medium: 57 scenes, 1 red, 0 no data | high: 57 scenes, 0 red, 0 no data | worst: medium/ghost (SSIM 0.5000) | verdict: **RED**`, a linia „Results not in the expected list … ghost (**FAIL**, counted as red)".
   - Kod: `counted()` (tools/web-compare-podsumowanie.mjs:177) dolicza extras z FAIL; `red()`, `worstOverall` i werdykt idą przez `counted`.
   - Test „a FAIL result directory outside the expected list counts as red" (tools/web-compare-podsumowanie.test.mjs:226) łapie cofnięcie poprawki: mutacja kopii (`counted` bez extras) → `not ok`.

2. NAPRAW (nit). Zarzut trafny.
   - `grep -nE 'SwiftShader|llvmpipe|MSAA' tools/web-compare-podsumowanie.mjs` → brak trafień.
   - Nazwa referencji idzie z `json.reference.expected` (linia 90, nagłówek linie 155–158). Test „table headings take the reference name from metrics.json" zielony.
   - Skutek uboczny potwierdzony: nagłówek high nie ma już „MSAA 4x”; linia 199 („Expected lists: …”) opisuje źródło list. Patrz U1.

3. NAPRAW (nit). Zarzut trafnie wskazał błąd w sekcji przykładu, ale jego korekta (11 = 4 medium + 7 high) jest błędna.
   - Odtworzenie: 14 plików metrics.json z repo o nazwach podanych w odpowiedzi (medium i high: city_okolica, culture_religion_range, worker_fields z R-CLAUDE-R3D-SCENA-STREFY-20261223; wonders, wonders_b, wonders_c, wonders_d z R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223).
   - Wynik skryptu na tym zestawie: `medium: 57 scenes, 0 red, 50 no data | high: 57 scenes, 0 red, 50 no data`, obie sekcje z ostrzeżeniem „50 scene(s) without data”.
   - Czyli 7 + 7 = 14 z 114; medium 50 no data (nie 53). Odpowiedź jest zgodna z danymi.
   - Poprawka raportu: commit b45f46c4c zmienia 8 linii w 10-operator-r1.md. Treści raportu FC nie czytał (zakaz czytania katalogu raportów), więc zgodność tekstu z 14/50 nie jest zmierzona. Nie dotyczy kodu.

DO DECYZJI CZŁOWIEKA: brak.

## Pomiar kryteriów końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| STAN: baza zawiera poz. 76 | `git merge-base --is-ancestor 50cd57139 bb0db3cb…` → tak; `340b506f1` → tak | spełnione |
| S1: tabela per scena, medium i high osobno, MAE, BAD%, SSIM, najgorszy ROI (nazwa i SSIM), linia podsumowania | `node tools/web-compare-podsumowanie.mjs --target <drzewo 14 plików>` → dwie sekcje (medium, high), wiersze no data/FAIL na górze, kolumny MAE / BAD% / SSIM / Worst ROI / ROI SSIM, linie Summary i Thresholds | spełnione |
| S1: pola z prawdziwego metrics.json | Pola (masked.mae/badPct/ssim, roi[].label, roi[].masked.ssim, roi[].pass, reference.expected, thresholds, framePass, roiMissing, pass) porównane z zapisem compare.mjs:264 i z realnymi plikami w repo | spełnione częściowo: artefakt wip przez gh api nie był pobierany przez FC |
| S2: progi z compare.mjs albo metrics.json, bez drugiego wpisu | `grep -nE 'SwiftShader\|llvmpipe\|MSAA\|maeMax\|ssimMin\|badPctMax' tools/web-compare-podsumowanie.mjs` → tylko linia 119 (czyta pola `thresholds`) | spełnione |
| S3: krok po `success() \|\| failure()`, wynik joba nie zmieniony, brak danych = „no data” + ostrzeżenie, nie „wszystko zielone” przy brakach | `.github/workflows/rust-renderer.yml:344` → `if: success() \|\| failure()`; skrypt na drzewie bez wyników → exit 0 z ostrzeżeniami; testy „missing scene”, „whole directory missing”, „expected list unavailable” zielone | spełnione |
| S4: ≤ 1 MiB przy 100 scenach | `node --test tools/web-compare-podsumowanie.test.mjs` → test „100 scenes per quality…” ok (asercja < 1000000 B) | spełnione |
| S5: testy komplet zielony, scena czerwona, brak sceny, brak katalogu, uszkodzony JSON, scena bez ROI | `node --test tools/web-compare-podsumowanie.test.mjs` → 18/18 pass; przypadki obecne (testy 99, 113, 136, 151, 162, 178) | spełnione |
| S5: mutacja oznaczenia brakującej sceny | Kopia skryptu, werdykt `'INCOMPLETE (not green)'` → `'GREEN'`: 4 testy not ok (missing scene, whole directory missing, broken JSON, expected list unavailable) | spełnione |
| S5 (dodatkowo): mutacja poprawki zarzutu 1 | Kopia skryptu, `counted` bez extras: test „FAIL result directory outside…” not ok | spełnione |
| S6: przykład na prawdziwych danych (pierwsze 15 wierszy) w raporcie | NIEMIERZALNE — patrz niżej | nie zmierzono |
| S7: actionlint | `actionlint` (repo) → exit 0 | spełnione |
| S7: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` | 356 pass, 0 fail | spełnione |
| S7: rust-testy-po-lint | `node tools/rust-testy-po-lint.mjs` → exit 0 (jego test w zestawie 356) | spełnione |
| S7: check-web-compare-high | `node tools/check-web-compare-high.mjs` → exit 0, 57 w SCENES, 57 w high, 0 excepted; test 21/21 | spełnione |
| S7: mapa bramek | `node tools/bramki-przed-push.mjs --base bb0db3cb… --plan` → exit 0; wybrane bramki web-compare-podsumowanie-skrypt i -testy (pliki rust-renderer.yml, tools/web-compare-podsumowanie*.mjs); `node --test tools/bramki-przed-push.test.mjs` → 63/63 | spełnione |
| S7: KOD-EN z `--base` | `node tools/i18n/check-new-code-en.mjs --base bb0db3cb…` → exit 0, „0 hit(s)” | spełnione |
| S7: `git diff --check` | `git diff --check bb0db3cb… 2e147e8e4` → exit 0 | spełnione |
| Plan testów: web_compare nie uruchamiany | Nie uruchamiano run.sh ani web_compare | spełnione |
| Allowlista | `git diff --name-only` → 7 plików, wszystkie w allowliście | spełnione |
| Granice: gra/, WERSJE.md, compare.mjs, run.sh, kod renderera; brak push/merge/PR; brak cargo | `git diff --name-only … \| grep` → brak trafień; FC nie uruchamiał cargo ani push | spełnione |
| Teksty tabeli i komentarze po angielsku | KOD-EN: 0 hit(s) na dodanych liniach | spełnione |

Kryteria niemierzalne przez FC:
- S6 (przykład 15 wierszy na prawdziwych danych w raporcie): wymaga czytania katalogu raportów, co jest zakazane w tym zadaniu. Liczby z przykładu zweryfikowano niezależnie (zarzut 3), ale tekst raportu nie.
- Fragment prawdziwego metrics.json w raporcie (REGUŁA PRZECIW SAMOOSZUKIWANIU): ta sama przyczyna.

Uwaga do pomiarów: w mutacji zmiany werdyktu test „real repository” (15) też padał, ale wynika to z układu kopii (ścieżki REAL wskazują na katalog nadrzędny kopii), nie z mutacji. Nie liczę go jako wykrycia.

## Uwagi (bez wymogu poprawki przed integracją)

- U1: nagłówek high nie zawiera już „MSAA 4x” (skutek zarzutu 2). Nazwa referencji nadal pochodzi z metrics.json, a warunek MSAA jest w kroku workflow (linia 330). Nie blokuje.
- U2: S6 nie zmierzone przez FC. Przed READY_FOR_DEPLOY orkiestrator powinien sprawdzić, czy wklejone 15 wierszy pochodzi z aktualnej wersji skryptu (nagłówki z metrics.json) i zgadza się z liczbami 7 + 7 / 50 no data.
- U3: FC nie pobierał artefaktu wip przez gh api. Pola sprawdzono względem zapisu compare.mjs i realnych plików w repo.
- U4: przy przekroczeniu 1 MiB skrypt zostawia w Step Summary tylko nagłówek i linię podsumowania. Ostrzeżenie trafia do logu (::warning::), nie do tabeli. Wynik joba nie zmienia się.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Ustalenia do naprawy: brak. Zarzuty 1–3 są zweryfikowane na 2e147e8e4 (NAPRAW).

RUNDY: 1/5
BLOKADY: brak. S6 niemierzalne z przyczyny zakazu czytania katalogu raportów (U2).
NASTĘPNY KROK: integracja przez orkiestratora po sprawdzeniu S6 (U2). READY_FOR_DEPLOY wystawia wyłącznie orkiestrator po integracji.
DEPLOY/PUSH: NIE WYKONANO

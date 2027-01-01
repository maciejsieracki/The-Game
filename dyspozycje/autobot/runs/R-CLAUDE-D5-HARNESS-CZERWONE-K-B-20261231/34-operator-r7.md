# 34-operator-r7 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness wpięte w CI po EXIT 0 z nazwanymi przyczynami każdego przeżytego mutanta. Runda 7 domyka trzy ustalenia Final Control r6: (1) k08c-owned, (2) k08c-praca, (3) k07a ad-format-mp. Ustalenie 4 (Równowaga W) nieblokujące, bez zmian.
ZMIANY/COMMIT: Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-hkb`, gałąź `claude-wip/d5-hkb`, baza HEAD `58dfdb31f4`. Nowy commit na gałęzi (bez przepisywania historii); SHA w polu `commit` StructuredOutput. Pliki (allowlista tematu):
- `.github/workflows/frontend-v2.yml` — krok „K-series harnesses B”: dopisany `run-k08c-owned-purchase-pin.mjs --pin-dir "$pin_dir"` po `run-k08c-praca-pin` (actionlint EXIT 0).
- `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json` — usunięty wpis `run-k08c-owned-purchase-pin.mjs` (harness wpięty w CI bez wyjątku).
- `src-tauri/frontend-v2/tools/dom-harness/run-k08c-owned-purchase-pin.mjs` — nowe sprawdzenie `exec.<scenariusz>.mountClass` (classList kontenera montażu pin vs port), 5 scenariuszy; zabija mutanta `k08b-owned.ts:34`. Baseline 24/24 → 29/29.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-literals.mjs` — (a) pomija linie komentarza `//…` (literał w komentarzu nie zmienia kodu; mutant równoważny, nie mierzymy); (b) czyta `mutate-k08c-przezycia.json` i dopisuje `powod` do każdego przeżycia; (c) `przezylyUzasadnione`; exit 0 tylko gdy każdy mutant zabity albo przeżył z nazwanym powodem.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k08c-przezycia.json` (nowy) — nazwane powody przeżyć per plik:linia dla partii owned (19) i praca (1).
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k07a-units.mjs` — czyta `mutate-k07a-przezycia.json`, dopisuje `powod`, pole `przezyteUzasadnione`.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k07a-przezycia.json` (nowy) — powody dla `ad-format-mp` i `eq-null-return`.
- Katalog runu: ten plik.
- Brak zmian w `gra/`, `src/`, `locales/`, `package.json`, `tools/i18n-web-divergence.json`, `k-odstepstwa.mjs`. Tekstów portu nie zmieniano. Bramki KBLOK nie przepinane. `WERSJE.md` nietknięte.

POWODY PRZEŻYĆ (ustalenia 1–3 FC r6):

1. k08c-owned (ustalenie 1). `mutate-k08c-literals.mjs --batch owned` PRZED: 40 mutantów, 19 zabitych, 21 przeżyło. PO: 39 mutantów (`k08b-owned.ts:37` to komentarz, wyłączony), 20 zabitych, 19 przeżyłych, 19 z nazwanym powodem, 0 nieuzasadnionych, 0 NIE_ZMIERZONO. Zabity: `k08b-owned.ts:34` (classList montażu, nowe sprawdzenie mountClass). Przeżyte z powodem (plik:linia):
   - `k08b-owned.ts:39` — detailSide tylko w gałęzi zbudowanego budynku; wszystkie scenariusze mają built=[]: gałąź nieosiągnięta.
   - `k08b-owned.ts:52` — gałąź compact && built>0 && totalUpkeep>0: nieosiągnięta; dodatkowo ikona res-treasury niewidoczna (patrz niżej).
   - `k08b-owned.ts:64`, `:78`, `:80`, `:85` — gałęzie built>0 (summary, grupy, pusta grupa): nieosiągnięte.
   - `k08b-owned.ts:69`, `:71` — opcje createScrollList przy built>0; przy built=[] funkcja kończy się przez return w linii 60.
   - `k08b-owned.ts:94`, `:95` — gałąź else (built lub data nieobecne); w scenariuszach built=[] i data≠null: nieosiągnięta.
   - `k08b-purchase.ts:40`, `:41` — karta szczegółów rekrutacji budowana leniwie po kliku; harness jej nie wywołuje.
   - `k08b-purchase.ts:51` — `if (!data)` przy data≠null (brak scenariusza data=null).
   - `k08b-purchase.ts:53` — gałąź !isMeCity; w harnessie isMeCity(0)=true.
   - `k08b-purchase.ts:67`, `:73`, `:79` — ikony w appendTabIndicators (scenariusz purchase.w4). PRZYCZYNA USTALONA w tej rundzie: harness zastępuje `import.meta.glob` pustym słownikiem (`run-k08c-owned-purchase-pin.mjs`, plugin `raw-and-glob`, „granica: ikony z katalogu”). `brandIconSvg` zwraca '' po obu stronach, więc `cityPanelChipIcon(id)` nie zależy od identyfikatora i zmiana id nie zmienia HTML. To luka obserwacyjna harnessu (brak renderu ikon marki), nie równoważność. Domknięcie wymaga ładowania SVG w harnessie (poza zakresem tej rundy).
   - `k08b-purchase.ts:76` — cls 'green' przy units>0; w purchase.w4 units=[].
   - `k08b-purchase.ts:82` — cls 'blue' przy rqLen>0; brak kolejki rekrutacji w harnessie (rqLen=0).
   - `k08b-owned.ts:95` (ikona cp-buildings) — gałąź else, jak wyżej.
   Uwaga: ustalenie FC „przyczyna nieustalona dla :67, :73, :79” jest teraz ustalone (luka atrapy ikon). Przyczyny są zapisane w `mutate-k08c-przezycia.json`.

2. k08c-praca (ustalenie 2). `--batch praca` PRZED: 57 mutantów, 55 zabitych, 2 przeżyte. PO: 56 (`k08c-praca.ts:129` to komentarz, wyłączony), 55 zabitych, 1 przeżyty z powodem:
   - `k08c-praca.ts:46` — RÓWNOWAŻNY (CSS). Literał to `summary.style.cssText = 'font-size:0.88em;margin-bottom:0.35em;'`; mutant dopisuje token `~`, który parser CSS odrzuca jako niepoprawną deklarację. Sprawdzone w jsdom: `…0.35em;~` serializuje się identycznie jak `…0.35em;` (`style="font-size: 0.88em; margin-bottom: 0.35em;"`). Korekta ustalenia FC: harness NIE pomija stylu — scenariusz praca.view porównuje outerHTML karty, który zawiera atrybut style; zmiana wartości (font-size/margin) czerwieni harness, zmiana tokenu nie może, bo nie zmienia obliczonego stylu. Nie dodano wektora.
   - `k08c-praca.ts:129` — literał w komentarzu (`// … fontStyle:'normal' …`): mutator pomija linie komentarza (powód równoważności: komentarz nie zmienia kodu).

3. k07a (ustalenie 3). `mutate-k07a-units.mjs --pin-dir` (PO): 67 mutantów, 65 zabitych, 2 przeżyte, 2 z powodem, 0 NIE_ZMIERZONO.
   - `ad-format-mp` — martwy adapter: lokalna funkcja `formatManpower` (`src/ui/cityPanel/k07a-fundament.ts:208-209`) nie jest eksportowana i nie ma wywołania w pliku (poza deklaracją interfejsu :169). Mutacja ciała nie zmienia żadnego wyjścia harnessu. Wywołania w pinie (`gra/src/ui/unitRecruitCard.ts`) leżą poza zakresem K07A.
   - `eq-null-return` — równoważny (`return activeCity;` przy `activeCity === null` = `return null;`), dowód także w `P5-8-K07A.md:92`.
   Powody zapisane w `tools/dom-harness/mutate-k07a-przezycia.json`, NIE w `dyspozycje/rust-port/p5/P5-8-K07A.md`: ten plik leży poza allowlistą tematu (dispatch r7: tools/**, package.json, workflow, katalog runu). Patrz BLOKADY 3.

PRZED / PO (harnessy wpięte w CI, pin 9b019a7d8 = `git archive 9b019a7d8 gra/src gra/data`, katalog poza repo: `/tmp/claude-0/s/978716030049/scratchpad/pin-hkb-r7`):
- Krok B CI: 23 komendy wykonane dokładnie jak w `frontend-v2.yml` (łącznie z run-k08c-owned-purchase-pin): EXIT 0 dla wszystkich 23.
- run-k08c-owned-purchase-pin: PRZED EXIT 0 (24/24, poza CI); PO EXIT 0 (29/29, w CI).
- Pozostałe K-series: bez zmiany zachowania, EXIT 0.

TESTY:
- `npm run check`: EXIT 0 (verify-repin-ui3-copies niezgodnych=0, verify-repin-r4-exclusions niezgodnych=0, verify-port-completeness bez_wpisu=0 wyjątków=1).
- `node tools/check-dom-harness-ci.mjs`: ok; harness files reached from CI: 56; run-*.mjs outside CI with an entry: 25 (było 26).
- `node --test tools/*.test.mjs`: EXIT 0; tests 227, pass 222, fail 0, skipped 5.
- `actionlint .github/workflows/frontend-v2.yml`: EXIT 0.
- `git diff --check`: EXIT 0.
- Cargo: nie używany (brak `.target` do usunięcia). Tauri nie uruchamiano. `npm run build/dev` w `gra/`: nie uruchamiano. `gra/`: bez zmian. `git add` tylko konkretnych plików; `git add -A` nie użyto.

BLOKADY:
1. K2 (dispatch): run-k08c-owned-purchase-pin jest wpięty w CI bez wyjątku. Zgodnie z wariantem FC (a) każde przeżycie ma nazwaną przyczynę plik:linia (19 pozycji). Zabito 1 mutanta (`:34`). Pozostałe 19 to pokrycie harnessu (nieosiągnięte gałęzie i luka atrapy ikon), nie zabite. Domknięcie scenariuszami to osobny temat (pending D5-189 HARNESS-K08C-MUTANTY). Ryzyko: mutacje w tych gałęziach pozostaną niewykryte, dopóki nie powstaną scenariusze.
2. Odstępstwo od ustalenia 2 FC: dla `k08c-praca.ts:46` wybrano powód równoważności zamiast wektora (szczegóły w części POWODY, pkt 2).
3. Odstępstwo od ustalenia 3 FC: uzasadnienie `ad-format-mp` zapisano w `tools/dom-harness/mutate-k07a-przezycia.json` zamiast w `dyspozycje/rust-port/p5/P5-8-K07A.md`, bo ten plik jest poza allowlistą tematu r7. Orkiestrator decyduje, czy przenieść wpis do P5-8-K07A.md w osobnej rundzie.
4. Ustalenie 4 (Równowaga W, do decyzji właściciela, nieblokujące): bez zmian w rejestrze i kodzie. Wpisy `k08d-wealth-rownowaga-w` i wzorzec `word` w `i18n-nazwy-z-kodu-lib.mjs:14` nadal czekają na potwierdzenie właściciela, że etykieta „Równowaga W” (`gra/src/ui/cityPanel.ts:5013`) jest wariantem poz. 44 (`rownowaga(W)`). Nie jest to pytanie o to, jak w webie (web ma tę etykietę), tylko o klasyfikację odstępstwa.
5. Atrybucja commita: dispatch r7 wskazuje `Co-Authored-By: Claude <noreply@anthropic.com>`; atrybucja zadana w sesji to `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano linię sesyjną (jak w r4–r6), `Claude-Session:` bez zmian. Do potwierdzenia przez orkiestratora.
6. Poza zakresem, nieruszane: w worktree leżą nieśledzone `31-evaluator-r6.md` i `33-final-control-r6.md` z poprzedniej rundy. Nie dodano ich do commita tej rundy.

RUNDY: 7/10 (pozostają 3; limit nieosiągnięty)
NASTĘPNY KROK: Evaluator r7 sprawdza: 1) mutate-k08c-przezycia.json i mutate-k07a-przezycia.json (każdy powód plik:linia i zgodność z kodem); 2) nowe sprawdzenie mountClass i wpięcie w krok B (23 komendy EXIT 0); 3) zmianę mutatora (komentarze pominięte, exit 0 tylko z powodami); 4) decyzję w BLOKADACH 2–3. Potem Final Control, następnie integracja przez orkiestrator. READY_FOR_DEPLOY nie wystawiony przez operatora.
DEPLOY/PUSH: NIE WYKONANO

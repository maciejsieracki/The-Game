# 16-obrona-r2 — R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224
GOAL: całe zdanie z interpunkcją w jednym kluczu; w PL gracz widzi ten sam tekst co przed zmianą; w EN pełne angielskie zdania; strażnik nawiasów czerwieni bazę; manifesty i ledgery zgodne (N1–N7 z 00-dispatch oraz dopisek działu r2).
OCENIANY COMMIT (Evaluator r2): d0c823ee1391f394309930ea9225b18bdf3a85ce.
BAZA TEMATU: 305c800a754a2b439a1fb58925d47876b01a94d8 (wip scalone: 5989725d4, merge b3404b48c).

## 0. Wynik obrony

- Zarzut 1 (ucss-ubytekproc-wartosci-bojowej-be): ODRZUCAM. Plik ma jeden znak „=” w wartości klucza; podwójne „= =” to separator Fluent plus ten jeden znak. Renderowany tekst zgadza się z webem znak w znak. Bez zmiany w tym punkcie.
- Zarzut 2 (kolumna osiągalności z main.ts): PRZYJMUJĘ. Kolumna dopisana dla 48 pozycji (38 tak, 10 nie) w 14-operator-r2.md §7.
- Zarzut 3 (hctp-yield-detail, PL „—”): PRZYJMUJĘ. Wpisano wartość z locales/pl/ui-cards.ftl:26.
- Zarzut 4 (Labor split → Labour split w EN): PRZYJMUJĘ. Zmieniono locales/en/ui-panels2.ftl:34 i :52 oraz wiersze §7.
- Przy okazji: sprawdzono programowo całą tabelę §7 względem plików .ftl (78 wierszy): po poprawkach 0 rozbieżności.

Zmieniono wyłącznie: `locales/en/ui-panels2.ftl` (2 wartości EN), `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224/14-operator-r2.md` (§7: kolumna osiągalności, wiersz hctp-yield-detail PL, dwa wiersze EN Labour), ten raport oraz 15-evaluator-r2.md (plik Evaluatora, dotąd nieskomitowany, dołączony jako zapis rundy). Brak zmian w `gra/`, Rust, `tools/`, `src/`.

## 1. Odpowiedzi na zarzuty

### 1. ODRZUCAM — klucz ucss-ubytekproc-wartosci-bojowej-be nie ma podwójnego „=” w tekście widocznym dla gracza

Dowód z wytworu:
- `locales/pl/ui-cards2.ftl:233` (bajty w d0c823ee1, `od -c`): `ucss-ubytekproc-wartosci-bojowej-be`, spacja, `=` (separator składni Fluent), spacja, `=`, spacja, `−`. Wartość klucza to `= −{ $ubytekProc }% wartości bojowej (bez Pancerza; parametr { $param }, mnożnik)`. Jeden znak `=` należy do wartości; drugi to separator. Zarzut czytał separator jako część wartości.
- Port `src-tauri/frontend-v2/src/ui/unitCardStatus.ts:257` składa: `${t('ucss-atak-obrona-hp-bojowe')} ${formatLiczbaPl(opts.statMult, 2)}` + ` ${t('ucss-ubytekproc-wartosci-bojowej-be', …)}`. Składanie daje jedną spację przed wartością, więc wynik to `× 0,50 = −50%`, a nie `× 0,50 = = −50%`.
- Program: `@fluent/bundle` z `src-tauri/frontend-v2/node_modules`, `useIsolating: false` (ta sama konfiguracja co `src/i18n/core.ts:29`), pliki `locales/pl/ui-cards2.ftl` i `locales/en/ui-cards2.ftl` z d0c823ee1, `ubytekProc=50`, `param=<code>X</code>`. Wynik PL: `Atak / Obrona / HP bojowe × 0,50 = −50% wartości bojowej (bez Pancerza; parametr <code>X</code>, mnożnik)`. Wynik EN: `Combat Attack / Defence / HP × 0,50 = −50% combat value (without Armour; parameter <code>X</code>, multiplier)`.
- Web `gra/src/ui/unitCardStatus.ts:256` (git show 9b019a7d8): `` ` = −${ubytekProc}% wartości bojowej (bez Pancerza; parametr ` `` z poprzedzającym `× ${formatLiczbaPl(opts.statMult, 2)}`. Złożony tekst web: `Atak / Obrona / HP bojowe × 0,50 = −50% wartości bojowej (bez Pancerza; parametr <code>X</code>, mnożnik)`. Identyczny z wynikiem Fluent.
- Tabela §7 (14-operator-r2.md:211) podaje wartość `= −{ $ubytekProc }%…`, czyli to samo, co jest w pliku. Nie ma rozbieżności tabeli z plikiem.
- Kontrola `npm run check` po wszystkich zmianach: rc 0, `verify-repin-ui3-copies` niezgodnych=0. Gdyby zmiana tekstu była potrzebna, weryfikator by to pokazał; nie była.

Wniosek: tekst PL przed = po (N2), zgodny z webem. Nic nie zmieniano w `ucss-ubytekproc-wartosci-bojowej-be` (PL ani EN).

### 2. PRZYJMUJĘ — osiągalność z main.ts dopisana dla 48 pozycji

- Metoda: graf importów wartości od `src/main.ts` (TypeScript AST; `import type` i importy złożone wyłącznie z typów pominięte; `import()` z literałem śledzone; ta sama reguła co `tools/i18n-dto-text-fields.mjs`, rozdz. 1). Skrypt pomocniczy poza repo: `scratchpad/reach/reach.cjs`, wynik: `scratchpad/reach/out48.jsonl`. Zbiór osiągalny: 231 plików z 294 niebędących testami.
- Wynik: **38 tak, 10 nie**. Kolumna dodana w 14-operator-r2.md §7 (ścieżki względem `src/`).
- Pozycje „nie” (plik → przyczyna):
  - `amg-arriving-head`, `amg-on-tile-head` → `ui/armyMergePanel.ts` (import tylko z `portLevel1a.ts` i typów z nieosiągalnych `armySplitPanel.ts`, `armyMergePickPanel.ts`);
  - `ccn-show-all-resources` → `ui/cityCaptureNotice.ts` (tylko `portLevel2.ts`);
  - `k04c-porzadek-lub-rozwijaj-administracje-lok` → `ui/cityPanel/k04c-porzadek.ts` (brak importów);
  - `kcs-odejmij-korupcje-dzis-staly`, `kcs-regen-max-parametr-balansu` → `ui/cityPanel/k03-cards.ts` (tylko z nieosiągalnych `k04c-kultura.ts`, `k04c-wyzywienie.ts`, `k04d-zycie.ts`);
  - `pbe-zaleglych-zadan` → `ui/preBattle.ts` (tylko `portCycles.ts`);
  - `pbsy-sklad` → `ui/postBattleSummary.ts` (tylko `portLevel1a.ts`);
  - `sld-existing` → `ui/saveLoadDialog.ts` (tylko `portLevel0.ts`);
  - `urp-no-money` → `ui/unitReplacePicker.ts` (tylko `portLevel2.ts`).
  Barrele `portLevel*.ts` i `portCycles.ts` są modułami harnessu DOM, nie grafem startu aplikacji.
- Tekst tych 10 kluczy jest zmieniony poprawnie i pozostaje w locales; po prostu nie jest ładowany przy starcie. Nie jest to powód do zmiany kodu w tym temacie.

### 3. PRZYJMUJĘ — hctp-yield-detail, kolumna PL

- 14-operator-r2.md §7, wiersz `hctp-yield-detail` (NOWY): PL wpisano `({ $icon } { $label }: { $base }{ $mods } · przy 👤)`.
- Źródło: `locales/pl/ui-cards.ftl:26` (`hctp-yield-detail = ({ $icon } { $label }: { $base }{ $mods } · przy 👤)`). EN bez zmian: `· near 👤`.
- Zgodnie z N3 (tabela PL → EN dla nowych kluczy). Kontrola programowa: 0 rozbieżności tabela ↔ .ftl dla 78 wierszy.

### 4. PRZYJMUJĘ — „Labor split” → „Labour split” w EN

- `locales/en/ui-panels2.ftl:34` (`bmhd-zakres-0-max-ulepszenia`): „the Labor split” → „the Labour split”.
- `locales/en/ui-panels2.ftl:52` (`bmhd-p-praca-ulepszenia-reczny`): „the Labor split” → „the Labour split”.
- Zgodność z resztą EN: `locales/en/ui-city3.ftl:8,48,84,112`, `ui-city.ftl:557` używają „Labour split”; w locales/en nie ma już „Labor split” (`grep -c` = 0).
- PL bez zmian (zmieniono tylko EN).
- Tabela §7 w 14-operator-r2.md: oba wiersze zaktualizowane (EN). Kontrola programowa: 0 rozbieżności.
- Uwaga poza zakresem (nie zmieniano): `bmhd-ile-ze-skumulowanej-puli` (ui-panels2.ftl:32) i `bmhd-lokalny-limit-tego-miasta` (:50) nadal mają „Labor pool” — oba klucze są identyczne w 305c800a7, nie są na liście zmienionych kluczy, więc N3 ich nie obejmuje.

## 2. Zmiany w plikach

| Plik | Zmiana |
|---|---|
| locales/en/ui-panels2.ftl | :34 i :52 „Labor split” → „Labour split” (EN) |
| dyspozycje/.../14-operator-r2.md | §7: nagłówek i separator + kolumna „Osiągalne z main.ts”; hctp-yield-detail PL; 2 wiersze EN Labour; zdanie metodyczne przed tabelą |
| dyspozycje/.../15-evaluator-r2.md | dołączony bez zmian (plik Evaluatora, untracked w worktree) |
| dyspozycje/.../16-obrona-r2.md | ten raport |

Pliki PL i inne EN nie zostały zmienione. `git diff --check`: czysto.

## 3. Bramki (na drzewie po poprawkach, przed commitem)

- `npm run check`: rc 0 (check-no-logic-imports, verify-pin-copies 424/0, verify-repin-ui2-copies 0, verify-repin-ui3-copies 0, verify-repin-r4-exclusions 2296/0, verify-port-completeness).
- `npm run test:i18n`: rc 0.
- `npm run harness:i18n`: WYNIK PASS (brak w en: 0; brak w pl: 0; tylko en=362 zamierzone wg data.ftl).
- `npm run harness:i18n:mutate`: rc 0; wszystkie mutanty CZERWONE zgodnie z oczekiwaniem (32 + podsumowanie).
- `npm run harness:newgame`: rc 0 (1 min 56 s wall, 25,7 s CPU user).
- `node --test` wszystkich 78 plików `*.test.mjs` (src i tools): tests 722, pass 721, fail 0, skipped 1 (pominięcie z pliku bez zmian, `measurement … SKIP on demand`). Wynik identyczny z Evaluatorem r2.
- repin-ui2c: różnic=0 (752 wektory, 8 zrzutów).
- repin-ui3b: różnic=0 (scen 173, kroków 1049, asercji pokrycia 55/55); scenariusz ng-k4 — rozbieżności scenariuszowe 30 zgodnie z BAZA-ODSTEPSTW, jak u Evaluatora.
- repin-ui3c: różnic=0 (przypadków 696, asercji 14/14).
- repin-ui3d: różnic=0 (scen 10×2, kroków 282, asercji 40/40).
- Web referencyjny: `git archive 9b019a7d8 gra/src gra/data` do katalogu poza repo (`scratchpad/reach/web-9b019a7d8`). Harnessy uruchomione z `--web-dir` i `--tmp-dir` (katalogi tymczasowe utworzone w scratchpad).
- Typecheck / typecheck:harness: bez zmian w TS; nie uruchamiano ponownie (zmiany wyłącznie w .ftl i raportach).
- `check-new-code-en --base 5989725d4 --head HEAD --mode error` (z korzenia repo): rc 0, `new-code-en: 0 hit(s)`, 126 dodanych linii w 36 plikach, allowed 7.
- Cargo: nie uruchamiano (brak zmian w Rust); worktree nie usunięty.

## 4. Uwagi (bez zmian w tej rundzie)

- Uwaga a z Evaluatora (samodzielne verify-k06b/k07a/k07b kończą rc 1 także na bazie): poza zarzutami, bez zmian.
- Struktura portu k06b/k07a/k07b (podstawienia 1:1 zamiast jednej linii): decyzja Final Control, zgodnie z rekomendacją Operatora r2 §3.1.
- Odstępstwa PW_EXCHANGE_TOOLTIP / RELATION_DEAL_TOOLTIP oraz uwagi b, c, d, e Evaluatora: bez zmian (zgodnie z dopiskiem działu pkt 4).

## 5. Commit

- Gałąź: claude-wip/d5-nawiasy-src, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-nawiasy-src` (nie usunięty).
- Commit tej rundy: pełny SHA w polu `commit` wyniku (ten raport jest jego częścią; nie podaje własnego SHA).
- Trailery: zastosowano atrybucję z instrukcji systemowej sesji (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`), a nie wariant `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Ta sama decyzja co w r1 i w 14-operator-r2.md §3.3.
- Dodano wyłącznie pliki: `locales/en/ui-panels2.ftl`, `dyspozycje/.../14-operator-r2.md`, `dyspozycje/.../15-evaluator-r2.md`, `dyspozycje/.../16-obrona-r2.md`.

## 6. Podsumowanie dla Final Control

- Zarzut 1 odrzucony z dowodem (Fluent + web); tekst PL bez zmian, zgodny z webem.
- Zarzuty 2–4 przyjęte i naprawione; tabela §7 zweryfikowana programowo (78/78).
- Wszystkie bramki z dispatchu zielone (patrz §3), bez pushu i bez PR.

RUNDY: 2/5 (Obrona r2; wcześniej Operator r1, Evaluator r1, Obrona r1, Operator r2, Evaluator r2).
NASTĘPNY KROK: Evaluator r3 (lub Final Control, według decyzji orkiestratora) w tej samej gałęzi i z tym samym ID; bez integracji i pushu na tym etapie.
DEPLOY/PUSH: NIE WYKONANO

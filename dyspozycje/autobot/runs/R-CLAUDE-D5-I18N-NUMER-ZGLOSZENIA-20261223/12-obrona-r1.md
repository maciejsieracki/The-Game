# 12-obrona-r1 — R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223, runda 1/5

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223
GOAL: żaden tekst widoczny dla gracza nie zawiera wewnętrznego numeru zgłoszenia; reszta zdania bez zmian i poprawna językowo.
ZMIANY/COMMIT: commit `c8d6a2e5c3416e01abe7216611d8fe85505351dd` na gałęzi `claude-wip/d5-numer-zgl` (rodzic `55a3c87a9` Operatora). Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-numer-zgl` (nie usunięty). Zmienione 3 pliki (`git add` po nazwach):
- `src-tauri/frontend-v2/tools/i18n-overlay.mjs`: nowa eksportowana funkcja `expandDivergence(text, entries)` (+23 linie).
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2e.mjs`: `k4Expand` używa `expandDivergence` (zamiast `split(d.value)`).
- `src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs`: import `expandDivergence` i nowy test rozwinięcia DOM (+13 linii).
Bez zmian w `locales/`, `src/`, `gra/`, `frontend-v2.yml`. Raport tej rundy nie jest w commicie (jak raporty Operatora i Evaluatora).

## 1. Odpowiedzi na zarzuty Evaluatora

1. DO DECYZJI CZŁOWIEKA — zarzut trafny co do faktu: `i18n-overlay.mjs` i `run-repin-ui2e.mjs` są poza dosłowną allowlistą dispatchu. Zakres nie został zawężony, bo mechanizm K4 musi leżeć w tych plikach: `pinnedBytes` (i18n-overlay.mjs, funkcja `webPolishMessages`, od linii 54) ma rozwijać `t()` do `webValue` w tym samym module, który liczy bajty. Uzasadnienie z commita `55a3c87a9` (bramki bajtowe webu dla 6 kluczy bez tej zmiany) jest tekstowe i nie zostało odtworzone w tej rundzie. Akceptacja zakresu należy do Final Control albo właściciela.
2. DO DECYZJI CZŁOWIEKA — zarzut trafny. `i18n-visible-text.allow.json` wyjątkuje tekst per plik i per literał, więc przyszły widoczny literał dokładnie `praca` w jednym z plików z nowymi wpisami przejdzie detektor. Wpisy `praca` (i `ulepszenia`, `data-praca-*`, `data-ulepszenia-*`) są dodane w `55a3c87a9` (23 linie `+`). Ta sama klasa luki istnieje dla wpisów wcześniejszych (np. `nauka`, `skarbiec` w `k01b-f.ts`), więc nowe jest tylko słowo. Naprawa wymaga zmiany detektora (`i18n-visible-text.test.mjs`, reguła dla literałów w `key:`, `id:`, `resourceTextClass(...)`), a ten plik jest poza allowlistą dispatchu. Nie wykonano. Ryzyko zapisane w BLOKADACH pkt 4. Decyzja: zaakceptować ryzyko albo osobna runda na detektorze.
3. DO DECYZJI CZŁOWIEKA — zarzut trafny i potwierdzony w tej rundzie: `.github/workflows/frontend-v2.yml` linie 60-71 (lista `node --test`) nie zawiera `tools/i18n-ticket-number.test.mjs`. Naprawa jest zakazana dispatchem (poz. 28: „nie dotykaj”), więc nie wykonano. Odroczenie zapisane w BLOKADACH pkt 2 jako decyzja do odnotowania: dopisać po zamknięciu poz. 28 albo za zgodą właściciela. Do tego czasu K3 działa tylko lokalnie.
4. PRZYJMUJĘ — naprawiono w `c8d6a2e5c`. Dowód:
   - `i18n-overlay.mjs`: funkcja `expandDivergence` dopasowuje `value` z wzorcem `{ $X }` do dowolnego tekstu (`(.+?)`) i przepisuje wartość zmiennej do `webValue` (`replaceAll(..., () => m[1 + i])`).
   - `run-repin-ui2e.mjs`: `const k4Expand = (html) => expandDivergence(html, K4_DIVERGENCE);` (stary `out.split(d.value)` usunięty).
   - `node --test tools/i18n-ticket-number.test.mjs` → 5/5 pass, w tym nowy test „K4 w DOM …”: DOM `Zakres 0–50% (własny, niezależny` zamieniany na `Zakres 0–50% (P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: własny, niezależny`, n=2 dla obu kluczy `bmhd-*`; kontrolny tekst bez dopasowania daje n=0.
   - `node --check tools/dom-harness/run-repin-ui2e.mjs` → OK.
5. DO DECYZJI CZŁOWIEKA — nie zmieniano (zgodnie z raportem Operatora). Dowód z wytworu: `gra/src/ui/power-labels.ts:5`: „Nowa metryka obiektywna (P-A): PL „Moc”, EN „Power””. `P-A` ma jeden segment po prefiksie, więc wzorzec K3 go nie łapie (test „kanon P‑A” w self-teście jest jawnie negatywny). Miejsca wg raportów Operatora i Evaluatora: `pow-subtitle` w `locales/{pl,en}/ui-panels.ftl:27` i `edpl-pkt-kanon-p-a` w `locales/{pl,en}/ui-empire.ftl:483`. Decyzja właściciela: zostawić jako nazwę metryki, czy usunąć (wtedy zmiana 4 linii plus ewentualna korekta self-testu).

## 2. TESTY (runda Obrony, na `c8d6a2e5c`; bez cargo, bez Tauri, bez push)

| bramka | wynik |
|---|---|
| `npm run typecheck` | rc 0 |
| `npm run test:i18n` | rc 0 |
| `npm run check` | rc 0 (verify-pin-copies, verify-repin-ui3: niezgodnych=0, verify-repin-r4: niezgodnych=0) |
| `node --test` lista CI (`frontend-v2.yml` 60-71) + `tools/i18n-ticket-number.test.mjs` | 46/46 pass |
| `npm run harness:i18n` | rc 0 |
| `node --test tools/*.test.mjs tools/*/*.test.mjs` | 81/81 pass |
| `node --check tools/dom-harness/run-repin-ui2e.mjs` | OK |
| `git diff --check` | OK |

Nie uruchamiano w tej rundzie: `harness:newgame` (134 s, Chromium) i `run-repin-ui2e` (wymaga drzewa webu). Ścieżka `pinnedBytes` nie została zmieniona, więc wynik `harness:newgame` z `55a3c87a9` (127 oczekiwanych, 0 nieoczekiwanych) pozostaje obowiązujący. Operator nie mierzył go po nowej `expandDivergence`, bo funkcja nie jest wołana z `pinnedBytes`. Jej użycie w `run-repin-ui2e` wymaga ponownego przebiegu tego harnessu przy następnej bramce z przeglądarką.

## 3. BLOKADY

1. K5 (przebieg CI na gałęzi): NIE WYKONANO. Po pushu przez dział.
2. K3 nie jest w CI (zarzut 3): `.github/workflows/frontend-v2.yml` linie 60-71 bez `tools/i18n-ticket-number.test.mjs`. Odroczenie do decyzji właściciela (po poz. 28 albo zgoda).
3. Zakres gate code (zarzut 1): `i18n-overlay.mjs` i `run-repin-ui2e.mjs` poza literalną allowlistą. Do akceptacji przez Final Control lub właściciela.
4. Luka detektora (zarzut 2): wyjątki `praca` / `ulepszenia` / `data-praca-*` w `i18n-visible-text.allow.json` przepuszczają przyszły widoczny literał o tym samym tekście w tym samym pliku. Naprawa wymaga zmiany detektora poza allowlistą dispatchu.
5. P-A (zarzut 5): decyzja właściciela, czy `(P-A)` w `ui-panels.ftl:27` i `ui-empire.ftl:483` zostaje.
6. Zakres K4 „tylko dla tych kluczy” (BLOKADA 4 Operatora): odstępstwo obejmuje 6 kluczy pl (2 z K1 + 4 z K2). Final Control do potwierdzenia interpretacji.
7. Atrybucja commita: `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z reminderem systemowym, a nie literalna linia z dispatchu `Claude <noreply@anthropic.com>`. Ten sam wybór co Operator.
8. Raporty `10-operator-r1.md`, `11-evaluator-r1.md`, `12-obrona-r1.md` są nieśledzone w worktree. Nie dodawano ich do commita.

RUNDY: 1/5.
NASTĘPNY KROK: Final Control dla `c8d6a2e5c` z decyzjami: zakres gate code (zarzut 1), luka detektora (zarzut 2), odroczenie K3 w CI (zarzut 3), P-A (zarzut 5, właściciel). Potem ponowny przebieg `harness:newgame`/`run-repin-ui2e` przy bramce z przeglądarką. Integracja należy do orkiestratora.
DEPLOY/PUSH: NIE WYKONANO (bez push, PR, merge; agenci nie pushują i nie uruchamiają rerunów CI).

# 10-operator-r1 — R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223
GOAL: żaden tekst widoczny dla gracza nie zawiera wewnętrznego numeru zgłoszenia; reszta zdania bez zmian i poprawna językowo.
ZMIANY/COMMIT: commit `55a3c87a960daef2f193ac5534c911e5b8986fcd` na gałęzi `claude-wip/d5-numer-zgl` (baza `6b62ac7ba`, dispatch). Worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-numer-zgl` (nie usunięty). Allowlista commita (16 plików, `git add` po nazwach, bez `-A`):
- `locales/pl/{newgame,ui-city,ui-city3,ui-diplomacy,ui-panels2}.ftl`, `locales/en/{te same}.ftl`: 12 linii, usunięty tylko numer (bez zmian interpunkcji i wielkości liter, bo każdy numer stał w środku zdania).
- `src-tauri/frontend-v2/tools/i18n-ticket-number.test.mjs` (nowy): test K3 i K4, 4 testy.
- `src-tauri/frontend-v2/tools/i18n-web-divergence.json` (nowy): jawna lista odstępstw od webu, 6 wpisów pl.
- `src-tauri/frontend-v2/tools/i18n-overlay.mjs`: `pinnedBytes` rozwija `t()` do `webValue` tylko dla wpisów z listy. `loadMessages` bez zmian.
- `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2e.mjs`: przed porównaniem DOM zamiana `value` na `webValue` z tej samej listy, z licznikiem.
- `src-tauri/frontend-v2/tools/dom-harness/expected-newgame-diffs.json`: kategoria `NUMER_ZGLOSZENIA_USUNIETY` i 3 wpisy (etykieta fotela 2).
- `src-tauri/frontend-v2/tools/i18n-visible-text.allow.json`: 23 wpisy (patrz BLOKADY, pkt 4).
Nie zmieniono `src/` ani `gra/`. Nie dotknięto `frontend-v2.yml` (poz. 28).

## 1. PRZED (recon, K1 i K2)

Pełna treść kluczy na BAZIE (PL i EN) i miejsca użycia:

| klucz | PL przed | EN przed | miejsce użycia |
|---|---|---|---|
| bmhd-zakres-0-max-ulepszenia | `Zakres 0–{ $MAX_ULEPSZENIA_P }% (P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: własny,` | `Range 0–{ $MAX_ULEPSZENIA_P }% (P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: its own,` | `src-tauri/frontend-v2/src/ui/buildModeHud.ts:607` (panel imperium, suwak automatu) |
| bmhd-p-praca-ulepszenia-reczny | `(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: własny, niezależny zakres tego pola, także w trybie` | `(P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1: its own, independent range for this field, also in` | `buildModeHud.ts:672` (panel miasta) |
| ng-seat2-distance (K2) | `Odległość heksu startowego fotela 2 (ABC-Q4)` | `Distance of the seat 2 starting hex (ABC-Q4)` | `src/ui/newGameFlow.ts:1685` (kreator nowej gry) |
| k04c-porzadek-10-licznik-grace-brak (K2) | `…pod rebeliantów (B2-Q12).` | `…the rebels (B2-Q12).` | `src/ui/cityPanel/k04c-porzadek.ts:155` |
| k08e-karty-b-10-licznik-grace-brak (K2) | jw. | jw. | `src/ui/cityPanel/k08e-karty-b.ts:239` |
| dtbt-oddajesz-mniej-niz-fair (K2) | `…partner może odrzucić (W4-A).` | `…the partner may refuse (W4-A).` | `src/ui/diplomacyTradeBasket.ts:2091` (koszyk handlu) |

Inne wewnętrzne oznaczenia (K2):
- W locales wszystkie trafienia numerów zgłoszeń to powyższe 6 kluczy, łącznie 12 linii (pl 6, en 6). Usunięte tą samą metodą.
- `(P-A)` w `pow-subtitle` (pl/en `ui-panels.ftl:27`) i `edpl-pkt-kanon-p-a` (en `ui-empire.ftl:483`): NIE usunięto. P-A to nazwa metryki kanonu (obiektywna Moc, `gra/src/ui/power-labels.ts`), a nie numer zgłoszenia. DO DECYZJI WŁAŚCICIELA.
- Komentarze `.ftl` z `R-CLAUDE-…` (np. `pl/common.ftl:9`) nie są widoczne dla gracza, zostawione.
- W `src/` numery zgłoszeń (np. `R-CIVPEDIA-…-Q1`, `P-UI-ZOOM-…`, `ABC-Q3`, `R-WEB-…`) występują tylko w komentarzach kodu, np. `src/ui/techDiscoveryNotice.ts:783`, `src/ui/newGameFlow.ts:1628`, `src/ui/cityPanel/k05a-fundament.ts:34`. Heurystyczny skan literałów nie znalazł numeru w tekście wyświetlanym. Nic w `src/` nie zmieniano (zakaz z dispatchu). Ta lista jest tylko wypisana.

Bramki porównujące z webem, które dotykają tych tekstów:
- nakładka bajtowa (`i18n-overlay.mjs`, `pinnedBytes`) i `verify-repin-ui3-copies` (overlayDomPorts: 287 wyłączeń przed i po), `verify-repin-r4-exclusions` (946 wyłączeń przed i po),
- `harness:newgame` (baza ui2f: 124 oczekiwane przed, 127 po),
- `run-repin-ui2e` (wektory web z fixture, nie ma w CI).

## 2. Zmiany (rozwiązanie)

- K1: usunięty numer z 4 linii pl+en dla dwóch kluczy `bmhd-*`. Treść merytoryczna bez zmian, zdanie poprawne (np. „Zakres 0–50% (własny, niezależny zakres…”).
- K2: ten sam zabieg dla 4 kluczy: `ng-seat2-distance`, 2× licznik grace, `dtbt-oddajesz-mniej-niz-fair`.
- K3: `i18n-ticket-number.test.mjs`. Wzorzec: `-Qn` (np. ABC-Q4, B2-Q12, P-PRACA-…-Q1), prefiks `P-`/`R-` z co najmniej dwoma segmentami, `X9-Y` (W4-A), `C-031`, `T1.2`. Skanowane są tylko wartości komunikatów, nie komentarze. Self-test trafień i zwykłych tekstów gry (np. `AUTO-ULEPSZENIA`, `kanon P-A`, `pkt/turę`) oraz mutacja kopii locales.
- K4: odstępstwo jest jawne i ograniczone do listy `i18n-web-divergence.json`. Dla 6 kluczy pl bramki bajtowe i DOM rozwijają tekst do `webValue`, czyli tekstu webowego. Reszta pliku jest nadal porównywana bajt w bajt. Test K4 sprawdza, że `locales/pl` zawiera dokładnie `value`, że `webValue` ma numer, a `value` nie, i że zmienne są te same.
- Dlaczego `loadMessages` nie zmieniono: pierwsza wersja rozwijała `loadMessages('pl')`. Wtedy detektor PL w `i18n-visible-text.test.mjs` widział słowa z numerów (`praca`, `ulepszenia`). Poprawka: rozwijanie tylko w `pinnedBytes`.

## 3. TESTY (PRZED → PO; CPU = user; czasy z równoległym obciążeniem rdzeni, porównywać razem z CPU)

| bramka | PRZED | PO (commit 55a3c87a9) |
|---|---|---|
| `typecheck` | rc 0, real 7.6 s, user 6.9 s | rc 0, real 5.6 s, user 5.8 s |
| `check` (w tym verify-repin-ui3/r4, verify-pin-copies) | rc 0, real 21.0 s, user 16.4 s | rc 0, real 21.0 s, user 15.6 s |
| `test:i18n` | rc 0 | rc 0 |
| CI node --test (lista z `frontend-v2.yml`, 41 testów) | 41/41 | 41/41 |
| node --test tools i18n/r4/ui3/parity (+ nowy test K3/K4) | 47/47 | 51/51 (+4 nowe) |
| node --test `cameraFocus` | 16/16 | 16/16 |
| `harness:i18n` | rc 0 | rc 0 |
| `typecheck:harness` | rc 0 | rc 0 |
| `harness:i18n:mutate` | rc 0 | rc 0 |
| `harness:newgame` | rc 0; oczekiwane 124, known_bug 6, nieoczekiwane 0 | rc 0; oczekiwane 127, known_bug 6, nieoczekiwane 0 |
| `harness:mapa-duza` (CI) | nie mierzono | rc 0 |
| `run-repin-ui2e` (nie w CI, ręcznie `--web-dir` z `git archive 86d510c66`) | po zmianie locales bez K4: różnice 6 scen, wszystkie `(W4-A)` | różnic 0, K4 zastosowane 6 |
| `git diff --check` | OK | OK |

Test K3/K4 na BAZIE (przed zmianą locales): K3 czerwony, 12 trafień (`ABC-Q4`, `B2-Q12` ×2 na pl i en, `W4-A`, `P-PRACA-…` ×2); K4 czerwony, 6 rozbieżności. Po zmianie: 4/4 zielone.

Zmiana w `expected-newgame-diffs.json` zrobiona procedurą z README (`--raw --dump-diffs`, przegląd rekordów, dopisanie z kategorią). Dump: 133 rekordy = 124 + 6 znanych + 3 nowe. Nowe 3 to wyłącznie etykieta fotela 2 (`k4-fotel2-ekran`, `getCivs1-fotel2-niegotowy`, `k4-fotel2-wybor`). Plik zmieniony tylko przez dopisanie (41 wstawień, 0 usunięć).

Wpisy `i18n-visible-text.allow.json`: 23 dopisane przez `I18N_VISIBLE_WRITE=1` poza CI (wypisane na stderr). Wszystkie to identyfikatory danych, klucze wyliczeń, `praca`/`ulepszenia` jako klucze i atrybuty DOM `data-praca-*`, `data-ulepszenia-*`. Nie są to teksty widoczne. Wykrywacz zaczął je widzieć, bo numer zgłoszenia dawniej dawał te słowa także po stronie en.

## 4. BLOKADY

1. K5 (przebieg CI na gałęzi): NIE WYKONANO. Po pushu przez dział.
2. Nowy test `tools/i18n-ticket-number.test.mjs` nie jest jeszcze w liście `node --test` w `.github/workflows/frontend-v2.yml`. Plik poz. 28 (I18N-PARITY-CI) zakazany dla tego tematu. Bez dopisania CI nie wymusza K3. Dopisać po zakończeniu poz. 28 albo przez właściciela.
3. Zakres allowlisty: dwa pliki kodu bramek są poza literalną allowlistą (`i18n-overlay.mjs`, `run-repin-ui2e.mjs`). To mechanizm odczytujący listę K4, zmiana minimalna. Wymagana akceptacja Final Control.
4. Zakres K4: dispatch mówi „tylko dla tych kluczy”. Odstępstwo obejmuje 6 kluczy: 2 z K1 i 4 z K2 (ta sama metoda). Interpretacja: „tych kluczy” to zbiór z K1+K2. Final Control do potwierdzenia.
5. DO DECYZJI WŁAŚCICIELA: `(P-A)` i `kanon P-A` w `pow-subtitle` i `edpl-pkt-kanon-p-a`. Nie są numerem zgłoszenia (nazwa metryki), więc zostawione.
6. Atrybucja: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`, a reminder systemowy wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji systemowej plus `Claude-Session`. Reminder systemowy ma pierwszeństwo nad tekstem obliczonym przez workflow.
7. Raport zapisany jako plik nieśledzony (untracked) w worktree. Nie dodawano go do commita, żeby nie było commita tylko z raportem. Evaluator decyduje, czy go dołączyć.

RUNDY: 1/5. Brak FAIL, brak poprawek.
NASTĘPNY KROK: Evaluator dla R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223, potem Final Control. Punkty do sprawdzenia: pkt 3 i 4 z BLOKADY, decyzja w pkt 5, dopisanie testu do `frontend-v2.yml` po poz. 28. Integracja i push należą do orkiestratora, nie do Operatora.
DEPLOY/PUSH: NIE WYKONANO (bez push, PR, merge; agenci nie pushują i nie uruchamiają rerunów CI).

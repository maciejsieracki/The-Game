# 11-evaluator-r1 — R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223
GOAL: żaden tekst widoczny dla gracza nie zawiera wewnętrznego numeru zgłoszenia; reszta zdania bez zmian i poprawna językowo.
ZMIANY/COMMIT: ocenany commit `55a3c87a960daef2f193ac5534c911e5b8986fcd` (gałąź `claude-wip/d5-numer-zgl`, rodzic `6b62ac7ba` = commit dispatchu, baza z dispatchu `b25625455`). Evaluator nie zmienia kodu i nie commituje. Zakres diffu: 16 plików (locales pl/en x5 = 10 plików, 6 kluczy, 12 linii; `i18n-ticket-number.test.mjs` nowy; `i18n-web-divergence.json` nowy; `i18n-overlay.mjs`; `dom-harness/run-repin-ui2e.mjs`; `dom-harness/expected-newgame-diffs.json`; `i18n-visible-text.allow.json`). Potwierdzone: brak zmian w `gra/`, `src/`, `frontend-v2.yml` (poz. 28), brak zmian kluczy poza 6 wymienionymi (poz. 12 nietknięta). Commit ma trailery `Co-Authored-By: Claude Haiku 5.5` i `Claude-Session` zgodnie z reminderem systemowym. Diff względem allowlisty: patrz BLOKADY pkt 1-2 (trzy pliki poza dosłowną allowlistą).

## 1. Kryteria końca (zmierzone przez Evaluatora)

- K1 (PASS): zmierzone w `git show 55a3c87a9 -- locales/`. Sześć kluczy: `bmhd-zakres-0-max-ulepszenia`, `bmhd-p-praca-ulepszenia-reczny` (PL i EN) usunęły tylko numer `P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1`; zdania poprawne (np. PL `Zakres 0–{ $MAX_ULEPSZENIA_P }% (własny,`; EN `(its own,`). Pozostałe: `ng-seat2-distance`, `k04c-porzadek-10-licznik-grace-brak`, `k08e-karty-b-10-licznik-grace-brak`, `dtbt-oddajesz-mniej-niz-fair` — usunięty numer w nawiasie, kropka na końcu, bez zmian treści.
- K2 (PASS z decyzją otwartą, patrz finding 5): skan locales pl/en wzorcami numerów (`-Qn`, `P-/R-` z dwoma segmentami, `X9-Y`, `C-nnn`, `Tn.n`, `Qn`, `poz. n`) daje po zmianie tylko `(P-A)` w `pow-subtitle` (pl/en `ui-panels.ftl:27`) i `edpl-pkt-kanon-p-a` (pl/en `ui-empire.ftl:483`). Skan `src/**/*.ts` (43 trafienia): wszystkie trafienia w komentarzach (`//`, `*`); w `gra/`-zależnym pliku JSON `src/ui/icons/brand/resources-map-icon-map.json` numer jest w polu `note` (metadane, nie tekst gry). Żadnego numeru w literale wyświetlanym z `src/`.
- K3 (PASS): test `tools/i18n-ticket-number.test.mjs` na commicie: 4/4 zielone. Na BAZIE (`b25625455` locales + ten sam test, wykonane w kopii tymczasowej): K3 czerwony, 12 trafień (ABC-Q4 x2, B2-Q12 x4, W4-A x2, P-PRACA-…-Q1 x4), dokładnie jak w raporcie Operatora. Wzorzec nie łapie zwykłych tekstów gry (self-test: `AUTO-ULEPSZENIA`, `kanon P‑A`, `pkt/turę`, `Labour ×0.95` itd.).
- K4 (PASS z notą, patrz finding 4): odstępstwo jawne w `i18n-web-divergence.json` (6 wpisów pl, każdy z `reason`); test K4 zielony (wartość w locales = `value`, `webValue` zawiera numer, zmienne zgodne). Bramki bajtowe webu: `check` zielony (verify-pin-copies, verify-repin-ui3/r4) i `harness:newgame` zielony z pinem 86d510c66.
- K5 (NIE WYKONANO, zgodnie z dispatchem): przebieg CI na gałęzi po pushu przez dział. Evaluator nie pushował i nie uruchamiał CI.

Reguła przeciw samooszukiwaniu: Evaluator nie oparł się na samym pliku `.ftl`; trafienia w src zweryfikowane w kodzie źródłowym, a wpisy allowlisty sprawdzone w kontekście źródła (patrz pkt 2 TESTY).

## 2. TESTY (świeży worktree Evaluatora na `55a3c87a9`, usunięty po ocenie)

`npm ci` w `src-tauri/frontend-v2` w worktree Evaluatora (53 pakiety). Czasy: real / user z równoległym obciążeniem rdzeni.

| bramka | wynik | real / user |
|---|---|---|
| `npm run typecheck` | rc 0 | 10.3 s / 9.3 s |
| `npm run check` (self-test, verify-pin-copies, verify-repin-ui2/ui3/r4) | rc 0 | 27.5 s / 20.4 s |
| `npm run test:i18n` | rc 0 | 1.0 s / 0.6 s |
| `node --test` lista CI (8 plików, i18n/visible-text/data-coverage/overlay/viewErrors/i18nValues/languageSetting/localizedError/main.language) | rc 0 | 12.6 s / 12.0 s |
| `node --test src/controller/cameraFocus.test.mjs` | rc 0 | 2.7 s / 1.9 s |
| `node --test tools/i18n-ticket-number.test.mjs` (nowy) | rc 0, 4/4 | 0.3 s / 0.1 s |
| `node --test` wszystkie `*.test.mjs`/`*.test.ts` w `src` i `tools` (39 plików) | rc 0, 287/287 | — |
| `npm run harness:i18n` | rc 0 | 4.1 s / 2.7 s |
| `npm run typecheck:harness` | rc 0 | 4.4 s / 3.5 s |
| `npm run harness:i18n:mutate` (dowód czerwieni) | rc 0 | 32.7 s / 17.8 s |
| `npm run harness:newgame` (Chromium, pin 86d510c66 z obiektu w repo) | rc 0; oczekiwane 127, known_bug 6, nieoczekiwane 0, nieaktualne 0 | 134.8 s / 27.2 s |
| `git diff --check b25625455 55a3c87a9` | OK | — |

Nie uruchomiono (poza zakresem bramek z dispatchu): `run-repin-ui2e` (wymaga drzewa webu z `git archive`, nie w CI; wynik Operatora 0 różnic po K4 przyjmuję bez powtórki), `harness:mapa-duza` (w CI, nie w dispatchu). Liczby Operatora (typecheck, check, harness:newgame 124→127, K3 czerwony na bazie 12 trafień) zgodne z moimi pomiarami.

Weryfikacja wpisów allowlisty `i18n-visible-text.allow.json` (23 nowe, sprawdzone w źródle):
- `buildModeHud.ts`: 5 fragmentów HTML z atrybutami `data-ulepszenia-*` (atrybuty DOM, nie tekst).
- `empireDetailPanel.ts`: 3 fragmenty z `data-praca-empire-split-*` (atrybuty DOM).
- `praca` (słowo jako klucz): `case 'praca'`, `key: 'praca'`, `resourceTextClass('praca')`, `id: 'praca'`, `type … 'praca'` — identyfikatory zasobów i klas CSS, nie tekst gry (widoczny tekst idzie przez `t('…-praca')`).
- `improvementAdapter.ts:275`: `civpediaLink: { folder: 'ulepszenia', … }` — nazwa folderu, nie tekst.
Substancjalnie wpisy są poprawne; zastrzeżenia są formalne, patrz BLOKADY pkt 2.

## 3. Mechanika ustalona w kodzie

- Dlaczego detektor zaczął łapać `praca`/`ulepszenia`: `i18n-visible-text.test.mjs` buduje słownik `wordsOf('en')` z `\p{L}{3,}`. Stary numer `P-PRACA-ULEPSZENIA-RECZNY-CAP-BUG-Q1` w EN dawał słowa `praca`, `ulepszenia`, a więc były „angielskie”. Po usunięciu numeru z EN wchodzą do `POLISH_WORDS`. Opis Operatora jest zgodny z kodem.
- Pinned bytes: `i18n-overlay.mjs:55-58` (`webPolishMessages`) i `:127-128` (`pinnedBytes`) zamieniają `value` na `webValue` tylko dla wpisów z `i18n-web-divergence.json`; `loadMessages` i detektor nadal widzą `value`. Uzasadnienie w komentarzu jest poprawne.

## 4. BLOKADY i ustalenia

1. SCOPE (allowlista dispatchu): `src-tauri/frontend-v2/tools/i18n-overlay.mjs` i `src-tauri/frontend-v2/tools/dom-harness/run-repin-ui2e.mjs` to kod bramek, a dispatch dopuszcza w tym obszarze tylko „nowy test”, „listy świadomych różnic bramek w granicach K4” i raporty. Zmiana jest mechanizmem K4 (bez niej bajtowe bramki webu dla 6 kluczy nie zgadzają się z webem; tego nie odtwarzałem, opieram się na uzasadnieniu w commicie i testach Operatora), więc jest zasadna, ale wymaga jawnej akceptacji zakresu przez Final Control albo właściciela. Nie jest to cicha zmiana: Operator to zadeklarował (BLOKADA 3).
2. SCOPE (allowlista dispatchu): `i18n-visible-text.allow.json` — 23 nowe wpisy wyjątków detektora. Dispatch dopuszcza „listy różnic bramek w granicach K4”, a K4 dotyczy wyłącznie odstępstw od webu, nie wyjątków detektora widoczności. Wpisy są poprawne merytorycznie (pkt 2 TESTY), ale są dokładnym dopasowaniem tekstu per plik: przyszły widoczny literał `praca` w tych 20 plikach przejdzie bez alarmu. Wymagana akceptacja zakresu albo przeniesienie tej luki do słownika detektora z uzasadnieniem.
3. K3 NIE JEST EGZEKWOWANY W CI: `.github/workflows/frontend-v2.yml` lista `node --test` (linie 60-71) nie zawiera `tools/i18n-ticket-number.test.mjs`. Test chroni tylko wtedy, gdy ktoś go uruchomi ręcznie. Operator zgłosił to samo. Dopisanie wymaga dotknięcia pliku poz. 28 (zakazane dla tego tematu), więc to decyzja: dopisać po zamknięciu poz. 28 albo za zgodą właściciela. Nie blokuje K1-K4 lokalnie, ale K3 „pilnujący” działa dopiero po wpięciu w CI.
4. K4 w `run-repin-ui2e.mjs:48` (`out.split(d.value)`): dwa z sześciu kluczy (`bmhd-zakres-0-max-ulepszenia`, `bmhd-p-praca-ulepszenia-reczny`) mają w `value` placeholder `{ $MAX_ULEPSZENIA_P }`, który w renderowanym DOM nie występuje (jest tam liczba). Rozwinięcie tych dwóch kluczy w tej ścieżce nigdy nie zadziała. Obecne 6 zastosowań to wyłącznie klucze `dtbt-…` w scenach, więc nie fałszuje wyniku dzisiaj. Kolejny zrzut z tymi tekstami da fałszywą różnicę. Poprawka: rozwijać przez wzorzec Fluent z podstawionymi zmiennymi albo wykluczać klucze ze zmiennymi z listy i pilnować tego asercją. Severity: nit, nie blokuje.
5. DECYZJA WŁAŚCICIELA (nie błąd commita): `(P-A)` w `pow-subtitle` (pl i en `ui-panels.ftl:27`) i `edpl-pkt-kanon-p-a` (pl i en `ui-empire.ftl:483`). Wzorce dispatchu wymieniają `P-…`, ale `P-A` ma jeden segment po prefiksie, więc test K3 go nie łapie. Web nazywa to metryką kodu: `gra/src/ui/power-labels.ts:5` „Nowa metryka obiektywna (P-A): PL „Moc”, EN „Power””. Czy to numer zgłoszenia widoczny dla gracza, czy nazwa metryki — decyzja właściciela (DECISION_REQUIRED w tej sprawie). Operator słusznie nie usunął.
6. Uwaga formalna: baza z dispatchu to `b25625455`, ale rodzicem commita jest `6b62ac7ba` (commit dispatchu). Stat commita 55a3c87a9 nie zawiera pliku dispatchu, więc to nie wpływa na zakres. Diff `b25625455..55a3c87a9` pokazuje też `00-dispatch.md` z commita dispatchu.
7. Raport Operatora `10-operator-r1.md` jest nieśledzony w worktree, nie jest w commicie (zgodnie z decyzją Operatora). Ten raport też nie jest commitowany.
8. Atrybucja: dispatch prosił o `Co-Authored-By: Claude <noreply@anthropic.com>`; commit ma `Claude Haiku 5.5` zgodnie z reminderem systemowym, co jest zgodne z regułami sesji.

RUNDY: 1/5. Brak FAIL. Ustalenia 1-2 (scope) wymagają obrony albo akceptacji przed Final Control, ustalenie 3 wymaga decyzji o wpięciu w CI, 4 to poprawka nit, 5 to decyzja właściciela.
NASTĘPNY KROK: Obrona (Operator) — przed FC: (a) opisać w raporcie jawnie rozszerzenie allowlisty o `i18n-overlay.mjs`, `run-repin-ui2e.mjs` i `i18n-visible-text.allow.json` z uzasadnieniem albo je zawęzić; (b) dopisać ryzyko luki „praca” w allowlisty do BLOKADY; (c) poprawka pkt 4 jest opcjonalna w tej rundzie. Potem Final Control. Decyzja właściciela w pkt 5 i wpięcie K3 w CI (pkt 3) — przed READY_FOR_DEPLOY albo jako jawna decyzja odroczenia. Integracja i push należą do orkiestratora, nie do Evaluatora.
DEPLOY/PUSH: NIE WYKONANO (Evaluator nie pushował, nie tworzył PR, nie mergował i nie uruchamiał CI; `gra/` i `src/` nietknięte; worktree Evaluatora usunięty).

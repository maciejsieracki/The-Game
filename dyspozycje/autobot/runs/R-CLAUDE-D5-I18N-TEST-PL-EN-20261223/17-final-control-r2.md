# 17 — Final Control r2: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL → EN → PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku. Harness działa w jsdom (wprost: nie w natywnej aplikacji Tauri ani w przeglądarce; wygląd nie jest przedmiotem tematu).
ZMIANY/COMMIT: 0287526b186b2b422b5d9bd75b3efc2a40bbdb88 (claude-wip/d5-i18n-test-pl-en). Baza 37787fad27d6fdc2a56a4b2d52eccaaa57c665c4 jest przodkiem (merge-base potwierdzony). Zakres względem bazy (git diff --name-only):
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels.mjs (nowy)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts (nowy)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels-catalog.ts (nowy)
- src-tauri/frontend-v2/tools/dom-harness/i18n-panels.exceptions.json (nowy)
- src-tauri/frontend-v2/tools/dom-harness/mutate-i18n-panels.mjs (nowy)
- src-tauri/frontend-v2/tools/dom-harness/tsconfig.json (nowy)
- src-tauri/frontend-v2/package.json (dodane 3 skrypty: harness:i18n, harness:i18n:mutate, typecheck:harness)
- dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEST-PL-EN-20261223/ (dokumenty rund)
Poza allowlistą: 0 plików. Brak zmian w src/, locales/, gra/, .github/, WERSJE.md. git diff --check (baza..HEAD): czysto. Skrypt typecheck:harness nie figuruje w tekście allowlisty z dispatchu (tam tylko harness:i18n i ewentualnie harness:i18n:mutate); został dodany na wskazanie zarzutu 3 i orkiestrator powinien to odnotować jako rozszerzenie allowlisty.

TESTY (pomiary na świeżym worktree FC, detached 0287526b1; npm ci OK; Cargo nie uruchamiany, bo diff nie zawiera Rust):

Tabela kryteriów końca (dispatch, K1–K7; dopisków rund w 00-dispatch.md nie znaleziono, plik nadal nosi „RUNDA: 1/5”, więc kryteria są zmierzone w wersji z dispatchu):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 harness w tools/dom-harness, skrypt harness:i18n, prawdziwe moduły paneli, co najmniej ekran startowy/nowa gra, HUD, panel miasta, panel ogólny; lista objętych i nieobjętych w raporcie | `grep "^import" tools/dom-harness/i18n-panels-entry.ts`: importy z ../../src/ui/* i ../../src/controller/* (brak kopii). `npm run -s harness:i18n`: 11 scen. Ekran startowy: start-language-switch, found-first-city. Sesja: session-settings. Panel ogólny: rivals. HUD: hud-bottom-bar, city-list. Panel miasta: city-exit-footer, city-section-title, city-build-list, city-build-list-rival. Nowa gra: new-game-flow. Lista objętych/nieobjętych – sekcja ZAKRES niżej | spełnione |
| K2 po EN i z powrotem na PL: zero braków klucza z translatora, zero surowych id w DOM; teksty Fluent się zmieniają | Harness: w każdej scenie „zmienione EN” > 0 (1, 2, 3, 3, 7, 16, 3, 2, 4, 4, 9). Brak FAIL „PL → EN → PL”, „znacznik braku klucza”, „surowy identyfikator”, „ostrzeżenia translatora”. Translator (src/i18n/core.ts:32, 57, 82–84) loguje `[i18n]` i zwraca `[klucz]`; harness filtruje `[i18n]` (i18n-panels.mjs:156) | spełnione |
| K3 polskie teksty po EN wykryte i wypisane; istniejące na jawnej liście wyjątków z powodem; nowe czerwienią; lista nie rośnie po cichu | Wyjątki: stale 43 (7 scen), untranslated 0. „wyjątki użyte: 43” (wszystkie). Braki uzasadnienia (<20 znaków): 0. Duplikaty: 0 (`node -e` na pliku). Probe STALE_REFRESH_PROBES (i18n-panels.mjs:211–225) dormant na bieżącym main.ts. Mutacja M7 czerwona z komunikatem probe | spełnione (ograniczenia w NOTATKACH N1, N2) |
| K4 różnice pl/en wypisane, w tym data.ftl; klucz używany w src/ bez tłumaczenia = czerwony | `npm run -s harness:i18n`: „klucze: en=4707 pl=4603; tylko en=104 (wszystkie w data.ftl), tylko pl=0”; „brak w en: 0; brak w pl (bez data-*): 0”. Nagłówek locales/en/data.ftl (linie 1–5) potwierdza brak pl/data.ftl zamierzony. Mutacja M1 (usunięty klucz en) czerwona | spełnione |
| K5 co najmniej 3 mutacje czerwienią harness (usunięty klucz en, przełącznik bez odświeżenia, tekst na sztywno po polsku) | `npm run -s harness:i18n:mutate`: exit 0; 7/7 „CZERWONY (oczekiwane)”: M1 usunięty klucz en; M2 refresh() bez podpisu; M3 „Załóż miasto” na sztywno; M4 i M5 wpięcia main.ts usunięte; M6 stopka cityPanel „Wróć na mapę” na sztywno; M7 wpięcie odświeżania przy wyjątkach stale | spełnione (wymagane ≥3) |
| K6 typecheck, check, test:i18n i node --test zielone; liczby przed i po | Przed (37787fad, worktree fc-…-r2-base): typecheck exit 0; check exit 0; test:i18n 7/7 pass; `node --test $(find src tools -name '*.test.mjs')` 209/209 pass. Po (0287526b): typecheck exit 0; check exit 0; test:i18n 7/7 pass; node --test 209/209 pass; typecheck:harness (nowy) exit 0, 0 błędów | spełnione |
| K7 czas harnessu do 60 s; decyzja o CI zostaje kandydatem (.github poza allowlistą) | `time npm run -s harness:i18n`: wall 1907 ms, CPU user+sys 2187 ms, budżet 60000 ms. Całość z mutacjami: ok. 21 s wall. `git diff --name-only` zawiera 0 plików z .github/ | spełnione |

Kryteria niemierzalne osobno: brak. Ograniczenie metody (nie błąd pomiaru): wpięcia aplikacji (main.ts) sprawdzane są statycznie w tekście źródła, nie w runtime; harness nie uruchamia main.ts.

Logi: /tmp/claude-0/s/978716030049/scratchpad/fc-harness-r2.log, fc-mutate-r2.log, fc-after-typecheck.log, fc-after-typecheck-harness.log, fc-after-check.log, fc-after-test-i18n.log, fc-after-nodetest.log, fc-before-typecheck.log, fc-before-check.log, fc-before-test-i18n.log, fc-before-nodetest.log.

ZARZUTY (rozstrzygnięcie):

1. NAPRAW. Dowód: i18n-panels-entry.ts:260 i :272 renderują prawdziwe renderBuildList (src/ui/cityPanel/k06b-kolejki.ts:339), zależności przez setK06bDeps (entry :77–98; K06B_FN_NAMES/K06B_VALUE_NAMES w k06b-deps.ts:54, :57). Scena nowej gry: entry :108 i :284–293, showNewGameFlow z src/ui/newGameFlow.ts, zapytania createMockNewGameQueries (src/controller/newGameQueries.ts:221). Pomiar harnessu: city-build-list 4/4 zmienione, city-build-list-rival 4/4, new-game-flow 9/17 zmienione, untranslated 0. Zarzut wskazał renderBuildList jako przykład głównego widoku (K1a), więc przyjęte. Renderuje on jedną listę panelu miasta, a nie cały panel: renderProd (k07b-p1.ts:400) pozostaje nieobjęty, co jest jawnie wypisane. Potwierdzone, że renderBuildList czyści mount (k06b-kolejki.ts:346 `mount.innerHTML = ''`), więc redraw jest idempotentny.

2. NAPRAW. Dowód: i18n-panels.mjs:211–225 (probe w REFRESH_TRANSLATED z main.ts), :200–203 (duplikaty wyjątków = FAIL), mutate-i18n-panels.mjs:81–86 (M7) → czerwony z komunikatem „main.ts odświeża moduł w refreshTranslatedViews, a wyjątki „stale” nadal istnieją”. Bez mutacji probe dormant, 43/43 wyjątków użytych. Ograniczenie (tylko main.ts, nie hud.ts) jawnie opisane w kodzie i w odpowiedzi; zostaje jako notatka N2.

3. NAPRAW (z zastrzeżeniem). Dowód: tools/dom-harness/tsconfig.json (extends ../../tsconfig.json, include: entry, catalog, ../../src/vite-env.d.ts) i package.json:66 „typecheck:harness”. npm run -s typecheck:harness: exit 0, 0 błędów. Kontrola: ten sam tsconfig bez vite-env.d.ts daje 9 błędów (typy ?raw, ?url, import.meta.glob w src/i18n/index.ts, src/ui/brandTokenVars.ts, src/ui/icons/brandAssets.ts, src/ui/icons/scienceOwlIcon.ts, src/ui/newGameFlow.ts). Odpowiedź na zarzut podaje „5 błędów”, co jest nieprawidłową liczbą; poprawka działa, a korekta liczby to zmiana w tekście obrony, bez kolejnej rundy. Zakres: patrz uwaga o allowlist w sekcji ZMIANY.

ZAKRES K1 (objęte / nieobjęte, do raportu):
- Objęte: start-language-switch, found-first-city (ekran startowy); session-settings (ustawienia sesji); rivals (panel ogólny); hud-bottom-bar, city-list (HUD: pasek dolny i lista miast); city-exit-footer, city-section-title, city-build-list (miasto gracza), city-build-list-rival (miasto rywala) z k08b-rail.ts, k08b-title.ts, k06b-kolejki.ts; new-game-flow (ekran nowej gry, newGameFlow.ts).
- Nieobjęte (jawnie): start-shell main.ts:151–159 (tytuł, status, przycisk Nowa gra), pozycje listy budowy (appendBuildableItemRow, appendCatalogBuildingRow, podgląd epoki), renderProd (k07b-p1.ts:400), k08c-podzial, k08e-magazyn, górny HUD, mapViewToggle (src/ui/mapViewToggle.ts), saveLoadPanel (src/ui/saveLoadPanel.ts).

NOTATKI (nie blokują integracji; kandydaci do poz. 12/13 lub do osobnego tematu):
- N1 Detektor PL (i18n-panels.mjs:79–96). Polskie słowo, które występuje też jako zwykłe słowo w katalogu EN, bez diakrytyki, nie jest wykrywane. Harness wypisuje pokrycie: niewykryte = 82 fragmenty katalogu pl. Ograniczenie opisane w komentarzu kodu (linie 90–91), ale nie w raporcie rundy 2, więc wpisuję je tutaj.
- N2 Wiring sprawdzany tekstowo (main.ts), nie w runtime. W scenach „wired” harness sam podpina m.redraw() pod onLanguageChange (i18n-panels.mjs:253), więc dowodzi to odświeżania modułu, a nie wpięcia aplikacji. Probe z zarzutu 2 obejmuje tylko main.ts; wpięcia w hud.ts nie widzi (np. hud-bottom-bar i city-list nie są odświeżane przez onLanguageChange; uzasadnienia wyjątków są zgodne z kodem: subskrypcja występuje tylko w main.ts:192).
- N3 Wyjątek data-* w sprawdzeniu pl (i18n-panels.mjs:329). Zgodny z nagłówkiem data.ftl, ale literalne t('data-…') bez klucza w pl nie zostanie wykryte statycznie; wykryje je dopiero scena, która go renderuje (translator i [i18n]).
- N4 Napis „zamierzone” dla data.ftl jest na sztywno w harnessie (i18n-panels.mjs:352), niezależnie od stanu plików.
- N5 00-dispatch.md na gałęzi nadal ma „RUNDA: 1/5” i nie zawiera dopisków rund. Nie zmieniono kryteriów K1–K7.
- N6 Wpięcie do CI (frontend-v2.yml) pozostaje kandydatem, zgodnie z dispatchem.
- N7 Korekta w odpowiedzi na zarzut 3: liczba „5 błędów” do poprawy na 9 (patrz zarzut 3).

BLOKADY: brak. Nie uruchamiano natywnej aplikacji Tauri, nie tworzono PR, nie pushowano, gra/ nie zmieniano.
RUNDY: 2/5. Ostatni werdykt: ten raport (FC r2).
NASTĘPNY KROK: integracja orkiestratora (bez pusha z tego etapu); READY_FOR_DEPLOY dopiero po integracji. Kandydaci do poz. 12/13 z wpisów stale (HUD, lista miast, panel miasta, kreator nowej gry) i N1–N4 do rejestru.
DEPLOY/PUSH: NIE WYKONANO

Sprzątanie: worktree FC (fc-I18N-TEST-PL-EN-20261223-r2) i worktree bazy (fc-I18N-TEST-PL-EN-20261223-r2-base) usuwane po zapisie raportu. Worktree tematu wt-i18n-test-pl-en nietknięte poza tym plikiem raportu.

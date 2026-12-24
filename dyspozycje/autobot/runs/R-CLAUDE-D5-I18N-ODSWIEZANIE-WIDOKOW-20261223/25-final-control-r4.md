> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 25-final-control-r4 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: po zmianie języka każdy widoczny w aplikacji widok natychmiast pokazuje teksty w nowym języku, bez utraty stanu; lista wyjątków zawiera tylko widoki, których aplikacja nie montuje (dispatch, GOAL).
ZMIANY/COMMIT: stan 4e269cb5b54c3bbc4de3c2bcb3af36967bb7f922 (claude-wip/d5-odswiezanie); merge-base z 31f714caa potwierdzony. Zmienione pliki poza runs/: src-tauri/frontend-v2/src/main.ts, src/viewRefresh.ts (+ viewRefresh.test.mjs, viewRefresh.fixture.mjs), src/main.viewRefresh.test.mjs, src/main.viewRefresh.error.test.mjs, tools/dom-harness/i18n-panels-entry.ts, i18n-panels.exceptions.json, i18n-panels.mjs, mutate-i18n-panels.mjs. Wszystkie na allowliście. Puste diffy względem bazy: gra/, src/ui/**, locales/**, src-tauri/src/**, .github/**, tools/i18n-*.json, repin-r4-exclusions.json. Brak zmian w Rust i workflow. git diff --check: czysto.
TESTY: patrz sekcja „Bramki” i tabela K1–K8 niżej.
BLOKADY: K8 (CI na gałęzi) nie mierzalne tutaj, bo wymaga pusha przez dział. K7 mierzalne tylko częściowo (sekcja K7).
RUNDY: 4/5 (Final Control, runda 4). Limit nieprzekroczony.
NASTĘPNY KROK: decyzja orkiestratora w sprawie trailerów (zarzut 2), potem integracja po bieżącej bazie; push i CI przez dział (K8).
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

1. NAPRAW (zweryfikowane). Uzasadnienia wpisów stale 60–62 w i18n-panels.exceptions.json wskazują teraz scenę army-list-status-badges (i18n-panels-entry.ts, scena wpięta po army-list-autoexplore) na prawdziwym createArmyListHud, z ARMY_STATUS_BADGE w armyListHud.ts:29–34. Scena army-list-autoexplore nadal mierzy tylko wiersz auto-eksploracja. Dowód: harness:i18n PASS, scena army-list-status-badges: 21 tekstów, 14 zmienionych EN, PL po EN 0. Mutacja M28 (armyListHud.ts:30, plakietka „w garnizonie” jako literał) i M29 (armyListHud.ts:187, title „uśpiona”) czerwone z nazwą sceny. M9 i M12 nadal czerwone. mutate 29/29 czerwone. Liczba wyjątków: stale 79 (17 scen; N 71, R 8), bez zmian względem r3. Odpowiedź zgodna ze stanem repo.

2. DO DECYZJI CZŁOWIEKA. Fakty zweryfikowane przez git log -1 --format=%B:
   - Claude <noreply@anthropic.com> + Claude-Session: 19b9a82fb (dispatch), 0d97c4cab, c3f0f7dff, 8bd3b1cf9, 4e269cb5b.
   - Claude Haiku 5.5 <noreply@anthropic.com> + Claude-Session: 4fa96357b, 2aa7b7ea0, 0222a4928, 2ba8c0597, cc90be210.
   Dispatch (D4) mówi o trailerach bez nazwy modelu, a dispatch w bramkach mówi „wyłącznie Co-Authored-By”, czyli linia Claude-Session nie jest w dispatchu. Przypomnienie o atrybucji w sesji wskazuje wariant z Haiku 5.5 i Claude-Session. Konflikt jest między instrukcjami, nie w kodzie. Odpowiedź rundy wymienia tylko część commitów (brak 19b9a82fb, 4fa96357b, 2aa7b7ea0, 0222a4928); nie jest to nieprawdziwe, tylko niepełne. Historii nie przepisywać.

## Kryteria końca (K1–K8) — pomiar na 4e269cb5b

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 sceny M odświeżają się pl→en→pl; wpisy stale usunięte; appWiring zgodny z WIRING | `npm run harness:i18n` → WYNIK PASS, EXIT 0. Sceny z app odświeża „tak”: start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore, army-list-status-badges; PL po EN = 0 we wszystkich. Żadna ze scen M nie ma wpisu stale (79 wpisów w 17 scenach). Round-trip PL→EN→PL sprawdzany w i18n-panels.mjs:353–356. Wpięcia main.ts sprawdzone statycznie 8/8 (WIRING). | spełnione |
| K2 sceny N i R na liście z konkretnym powodem; guard przy wpięciu | Wyjątki: 79 = N 71 + R 8, 17 scen. Powody N nazywają moduł i symbol, R wskazuje kontrakt main.ts:491. Guard SCENE_MOUNT (i18n-panels.mjs:234–306): mutacja M22 (import createBottomBarHud w main.ts) czerwona z nazwą sceny hud-bottom-bar. | spełnione |
| K3 odświeżenie nie gubi stanu (zaznaczenie, zakładka, przewinięcie, tekst, rozwinięcia) | node --test: 402/402 testów, 48 plików. Testy K3 w src/main.viewRefresh.test.mjs:16–86 (fokus na przełączniku, fokus „Załóż miasto”, przewinięcie i fokus listy armii, zaznaczenie i odświeżona plakietka), :64–73 (otwarte ustawienia sesji), src/viewRefresh.test.mjs (keepViewState). Kreator (klasa R) nie jest odświeżany w miejscu; blokada ekranu startowego (main.viewRefresh.test.mjs:34) uniemożliwia zmianę języka przy otwartym kreatorze. | spełnione (stan kreatora zabezpieczony blokadą, nie testem stanu) |
| K4 brak komend do silnika i brak zdublowanych nasłuchów (10 przełączeń) | Test „K4: ten switches invoke only the language save…” (main.viewRefresh.test.mjs:133) przechodzi w node --test. Mutacje M26 (narastanie nasłuchów) i M27 (dodatkowe invoke) czerwone. Pomiar pośredni przyjęty w dopisku D5 (D5). | spełnione wg D5 |
| K5 usunięcie wpięcia → harness czerwony z nazwą sceny | M4 (start-language-switch), M5 (session-settings), M21 (army-list-autoexplore) czerwone z nazwą sceny. mutate 29/29 czerwone, EXIT 0. | spełnione |
| K6 piny weba bez zmian; wpięcie w main.ts lub module portu | Puste diffy względem bazy dla src/ui/**, locales/**, tools/i18n-*.json, repin-r4-exclusions.json, gra/. Wpięcie w src/main.ts:38, 160–204, 345–350 oraz nowy moduł src/viewRefresh.ts. npm run check EXIT 0 (verify-pin-copies, verify-repin-ui2/ui3/r4, verify-port-completeness). | spełnione |
| K7 dowód wizualny: Chromium, ≥3 widoki z M, zrzut przed i po przełączeniu, obejrzane | Katalog /tmp/claude-0/s/978716030049/scratchpad/fc-k7/vis: 5 scen (start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore) × PL / EN / PL-powrót. md5 PL = PL-powrót w 5 z 5 par. Obejrzany found-first-city-2-en.png: EN („You have no city yet…”, „Found city”). | NIE W PEŁNI MIERZALNE TUTAJ (zob. niżej) |
| K8 przebieg CI na gałęzi | Wymaga pusha przez dział; dispatch: NIE WYKONANO. Nie pushowano. | nie mierzalne tutaj (poza zakresem) |

Nie mierzalne tutaj, z powodem:
- K7: nie odtwarzałem zrzutów (wymagałoby uruchomienia Chromium na 4e269cb5b). Brak manifestu wiążącego pliki z SHA; znaczniki czasu 21:37–21:38, 2026-12-23. Dowód przyjęty przez D5. Należy go traktować jako przyjęty, nie jako zmierzony na tym SHA.
- K8: CI wymaga pusha; wykonuje dział po integracji.

## Bramki (frontend-v2.yml, po kolei, w świeżym worktree na 4e269cb5b)

- npm ci: EXIT 0.
- Piny weba 86d510c, 9b019a7d, dde5e903, edb8fb56: obiekty obecne lokalnie (cat-file OK). Nie dociągano z sieci.
- node --test (wszystkie *.test.mjs w src/ i tools/, 48 plików): pass 402, fail 0.
- npm run check: EXIT 0.
- npm run harness:i18n: WYNIK PASS, EXIT 0. Liczby: 79 wyjątków użytych, klucze en=4721 pl=4617, czas wall 3071 ms.
- npm run typecheck:harness: EXIT 0. npm run typecheck: EXIT 0. npm run test:i18n: EXIT 0.
- npm run harness:i18n:mutate: EXIT 0, 29/29 mutacji czerwonych.
- npm run harness:newgame (Chromium 1.63.0 z /opt/node-tools, przeglądarka z /opt/pw-browsers): EXIT 0, tylko oczekiwane różnice i known_bug.
- npm run harness:mapa-duza (Chromium): EXIT 0, clickMismatches 0, decodeEqualsFull true.
- git diff --check: czysto.
- Cargo: nie uruchamiany. Brak zmian w Rust i brak kroku cargo w frontend-v2.yml. Nie tworzono CARGO_TARGET_DIR, więc nie było czego usuwać.

## Uwagi (nie wymagają poprawki przed integracją)

- Redakcja: w armyListHud.ts reason wpisu army-list-status-badges cytuje viewmodel/types.ts:1333, które leży w komentarzu; typ ArmyUnitStatusDto jest w :1336. Drobna nieścisłość, bez wpływu na wynik.
- Zarzut 2: zob. wyżej; decyzja należy do orkiestratora, nie do Obrony.
- Worktree /tmp/claude-0/s/978716030049/scratchpad/fc-IEZANIE-WIDOKOW-20261223-r4 usunięty. Logi zostawione w scratchpad (fc-*.log). Nie zapisano pliku raportu .md, bo instrukcja agenta tego zabrania.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Zarzut 1: NAPRAW (zweryfikowane). Zarzut 2: DO DECYZJI CZŁOWIEKA. Żadna wada wymagająca kolejnej rundy nie została znaleziona. Push, deploy i zmiany w gra/ nie były wykonywane.

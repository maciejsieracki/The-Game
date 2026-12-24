> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 21-final-control-r3 — R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-ODSWIEZANIE-WIDOKOW-20261223
GOAL: Po zmianie języka każdy widoczny w aplikacji widok natychmiast pokazuje teksty w nowym języku, bez utraty stanu, a lista wyjątków zawiera tylko widoki, których aplikacja nie montuje.
ZMIANY/COMMIT: Stan badany: c3f0f7dffc257c1aaf52b76f29f8370ac49f6f7e (claude-wip/d5-odswiezanie). Baza 31f714caa60edc9f2f87f9176c55519b09a726bf = merge-base. Zakres diffu mieści się w allowlisty: src-tauri/frontend-v2/src/main.ts; nowe src/viewRefresh.ts; testy src/viewRefresh.test.mjs, src/main.viewRefresh.test.mjs, src/main.viewRefresh.error.test.mjs, src/viewRefresh.fixture.mjs; tools/dom-harness/i18n-panels-entry.ts, i18n-panels.exceptions.json, i18n-panels.mjs, mutate-i18n-panels.mjs; runs/<ID>/. Poza allowlistą: nic. Bez zmian: gra/, locales/, src/ui/**, pin manifests, repin-r4-exclusions.json, tools/i18n-*.json. git diff --check: czysto. Nowe commity r3: 0d97c4cab, cc90be210, 2ba8c0597, c3f0f7dff. FC nie commitował, nie pushował, nie mergował.
TESTY: patrz tabela gate i tabela kryteriów.
BLOKADY: (1) Zarzut 3 (trailery commitów) wymaga decyzji orkiestratora. (2) K8 (przebieg CI na gałęzi) po pushu przez dział, nie mierzony tutaj.
RUNDY: 3/5
NASTĘPNY KROK: Decyzja orkiestratora w sprawie trailerów (zarzut 3). Wariant (a): Obrona przepisuje trailery nieopublikowanych commitów r3, a FC ponownie mierzy wyłącznie trailery. Wariant (b): wyjątek potwierdzony, integracja po tym werdykcie.
DEPLOY/PUSH: NIE WYKONANO

## Gate (polecenia na c3f0f7dff, worktree wyłącznie FC, usunięty po pomiarach)

| Bramka | Wynik |
|---|---|
| npm ci (src-tauri/frontend-v2) | exit 0 |
| Obiekty pinów weba 86d510c, 9b019a7d, dde5e903, edb8fb56 | obecne |
| node --test: 48 plików *.test.mjs (src/ i tools/) | 402 pass, 0 fail, exit 0 |
| npm run check | exit 0 (verify-pin-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0) |
| npm run typecheck | exit 0 |
| npm run typecheck:harness | exit 0 |
| npm run harness:i18n | WYNIK PASS, exit 0, 79 wyjątków użytych |
| npm run harness:i18n:mutate | exit 0; 27/27 mutacji CZERWONY (oczekiwane) |
| npm run harness:newgame (Chromium 1243, Playwright 1.63.0 = pin CI) | exit 0; nieoczekiwane=0 |
| npm run harness:mapa-duza (Chromium) | exit 0; clickMismatches=0; outsideEvents=0 |
| git diff --check | czysto |
| Cargo | poza zakresem (brak zmian w Rust) |

Uwaga: zamiast kroku CI „Instalacja Playwright” użyto zainstalowanego w środowisku Playwright 1.63.0 (ta sama wersja pinowana w workflow).

## Kryteria końca (K1–K8 z dispatchu, pomiar na c3f0f7d)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: sceny grupy M odświeżają się po setLanguage w obie strony, wpisy stale usunięte, appWiring niepusty i zgodny z WIRING | harness:i18n PASS. Sceny M (start-language-switch, session-settings, found-first-city, rivals, army-list-autoexplore): „app odświeża = tak”, zmienione EN > 0, PL po EN = 0, PL → EN → PL bez różnic. WIRING 8/8 statycznie. Wpisy stale dla scen M = 0 (army-list-autoexplore: 7 → 0). | spełnione |
| K2: sceny N i R na liście z konkretnym powodem; test czerwieni, gdy N zostanie wpięte | 17 scen w exceptions: N = 16 scen / 71 wpisów, R = new-game-flow / 8 wpisów; każdy powód ma KLASA i plik:linia. Import-closure od src/main.ts (78 plików) nie zawiera modułów N. Mutacja M22 (import createBottomBarHud w main.ts) → CZERWONY: „hud-bottom-bar: … widok jest montowany”. | spełnione |
| K3: odświeżenie nie gubi stanu; test dla każdego widoku M ze stanem | node --test main.viewRefresh.test.mjs: fokus przełącznika, fokus „Załóż miasto”, otwarte ustawienia, przewinięcie i fokus listy armii, zaznaczenie i badge PL ↔ EN, blokada inert i anulowanie. M25 → CZERWONY. Rivals: brak stanu interaktywnego w rivalsPanel.ts. Kreator (R): zarzut 2. | spełnione z zastrzeżeniem: testy w jsdom (inert nie jest egzekwowane); zachowania w Chromium nie mierzono |
| K4: 10 przełączeń = tylko zapis języka, jeden zestaw nasłuchów, zero dodatkowych invoke | Test „K4: ten switches…” pass: calls = ['set_language_setting'] po każdym przełączeniu, liczba zmian DOM stała. M26 i M27 → CZERWONY. | spełnione (pośrednio; liczba nasłuchów nie jest mierzona bezpośrednio) |
| K5: usunięcie wpięcia jednego widoku w main.ts → harness czerwony z nazwą sceny | M21 → „army-list-autoexplore: brak wpięcia aplikacji w src/main.ts…”. M4 → „start-language-switch: …”. 27/27 CZERWONY. | spełnione |
| K6: piny weba bez zmian | git diff: brak zmian w src/ui/**, locales/**, tools/i18n-*.json, repin-r4-exclusions.json, manifestach pinów. main.ts nie figuruje jako kopia pinowana. npm run check exit 0. | spełnione |
| K7: dowód wizualny, Chromium, ≥3 widoki M, przed/po/powrót | Ponowny pomiar na c3f0f7dff: visual-fcr3.mjs. 5 scen × 3 zrzuty = 15 PNG w /tmp/claude-0/s/978716030049/scratchpad/fcr3-k7/vis. plChanged = true, backToPl = true. Obejrzano army-list-autoexplore-1-pl.png („ARMIE … auto-eksploracja … Heks (3, 4)”) i -2-en.png („ARMIES … auto-exploring … Hex (3, 4)”). Zastrzeżenia: skrypt montuje moduły scen, zmianę języka wywołuje window.__lang, nie kliknięciem; wiring main.ts nie jest tu wykonywany w przeglądarce. Starsze zrzuty fc-k7/vis (21:37) pochodzą z drzewa r2. | spełnione z zastrzeżeniem (zgodnie z przyjęciem D5 dla K7) |
| K8: przebieg CI na gałęzi | Nie mierzone przez FC: po pushu przez dział. | NIE WYKONANO (poza zakresem FC; nie jest powodem DECISION_REQUIRED wg D5) |

## Zarzuty

1. NAPRAW (wykonane w c3f0f7d, zweryfikowane). viewRefresh.fixture.mjs:51 ustawia selectedUnitId: 11. main.viewRefresh.test.mjs:105–128 sprawdza jeden wiersz .selected przed i po zmianie oraz badge ZAZNACZONA → SELECTED. Źródło: cameraFocusPanels.ts:242. Zarzut dotyczył stanu sprzed c3f0f7d.
2. NAPRAW (kod wykonany w c3f0f7d, zweryfikowane). Komentarz main.viewRefresh.test.mjs:29–33: kreator klasy R, bez własnego przełącznika języka (newGameFlow.ts nie zawiera setLanguage ani onLanguageChange), nakładka .civ-newgame (fixed, inset 0, z-index 500, newGameFlow.ts:945), ekran startowy inert. Uzasadnienie zgodne z kodem. Część „w raporcie Obrony” nie zweryfikowana: katalogu raportów nie czytałem zgodnie z zakresem.
3. DO DECYZJI CZŁOWIEKA. Fakt potwierdzony, zarzut niepełny. 2ba8c0597 i cc90be210 (nowe w r3) mają „Co-Authored-By: Claude Haiku 5.5”, sprzecznie z D4. Wszystkie 8 commitów tematu mają „Claude-Session:”, a dispatch wymaga trailera wyłącznie „Co-Authored-By: Claude <noreply@anthropic.com>”. Zarzut wskazał tylko 0d97c4ca. Instrukcja atrybucji sesji wymaga linii z Haiku 5.5 i Claude-Session, więc konflikt jest rzeczywisty. Decyzja orkiestratora przed integracją: (a) przepisanie trailerów nieopublikowanych commitów r3 (2ba8c0597, cc90be210, 0d97c4cab, c3f0f7dff) albo (b) potwierdzenie wyjątku.
4. NAPRAW (wykonane w c3f0f7d, zweryfikowane). Powody new-game-flow zawierają src/main.ts:491 (flow = await import('./ui/newGameFlow')) i src/ui/newGameFlow.ts:2716 (export function showNewGameFlow). Sprawdzono grepem.
5. NAPRAW (wykonane w c3f0f7d, zweryfikowane). Komentarz sceny army-list-autoexplore (i18n-panels-entry.ts:391–396) zapisuje ograniczenie: mierzony jest tylko wiersz auto-eksploracja. Numery linii armyListHud.ts (30–32, 184–191, 209) zgadzają się z kodem.

## Uwagi (nity, bez wpływu na werdykt)

- new-game-flow pokazuje 9 wystąpień polskiego tekstu przy 8 wpisach. Harness liczy wystąpienia, a wyjątek dopasowuje po tekście (i18n-panels.mjs:360–366), więc jeden tekst występuje dwa razy. Nie defekt. 79 wpisów zgadza się z D3.
- 86 w bazie, 79 w głowie. Usunięte 7 wpisów to wszystkie wpisy army-list-autoexplore (scena jest teraz klasy M). Pozostałe sceny mają te same liczby co w bazie.
- Scena army-list-autoexplore zmieniła dane wejściowe (hexLabel „Hex 3,4” → „(3, 4)”). To dane sceny, nie logika odświeżania.
- Nie czytałem katalogu raportów Operatora ani Obrony (zakaz zakresu FC).

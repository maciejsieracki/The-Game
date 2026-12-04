STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1
GOAL: zamienić surowy systemowy checkbox „Korzystaj z zapasów” (sekcja „Domyślne wyżywienie” w panelu imperium, pod przyciskiem „Włącz Auto-Żywienie”) na kafelek-przełącznik w stylu brandbooka. Zachowanie bez zmian: nadal przełącznik, stan z getOwnerAutoRationsStockpile / onOwnerAutoRationsStockpileChange, klawiatura Space, tooltip `title`, etykieta po polsku.
BAZA: e3463095e16619133f7e09ba83816f4103404f39 (origin/main, FALA 961). Dispatch wskazuje w DODATKU bazę f3379986c (FALA 960); baza z zadania (e3463095e) jest nadzbiorem, użyta zgodnie z BAZA/KANDYDAT zadania.

ZMIANY/COMMIT:
- gra/src/ui/empireDetailPanel.ts: markup elementu (label.civ-emp-stock > input[data-autofeed-stockpile].civ-emp-stock-input + ikona SVG brandu res-food + nazwa + opis z aria-describedby + pigułka .civ-emp-stock-pill); nowy blok CSS .civ-emp-stock* obok .civ-emp-autofeed-btn. Logika (wireDefaultPoziomRacjiInputs, getter/setter) NIETKNIĘTA.
- gra/tools/empire-stockpile-toggle-style-test.cjs (nowy): 23 asercje (statyczne, live w Chromium, mutacja CSS).
- dyspozycje/autobot/runs/R-WEB-UI-STOCKPILE-TOGGLE-BRANDBOOK-STYLE-Q1/evidence/: 8 zrzutów PNG (szerokość 606 i 380 px, stany wyl / wl / hover / focus; deviceScaleFactor 2).
- Brak zmian w gra/src/game/**, gra/data, WERSJE.md, gra-robocza/, rust-port/. Brak zmian w tokenach ani w ikonach (użyto istniejącego res-food z manifestu).
- Commit: SHA w polu sha wyniku (czubek brancha operatora).

OPIS ZMIAN WIZUALNYCH (zrzuty szer606-wl.png, szer606-wyl.png, szer380-wyl.png, *-hover.png, *-focus.png):
- Stan WŁ: nazwa „Korzystaj z zapasów” złotym kolorem (#e8d88a), pigułka zielona (gradient #4e9a3f→#78c95a) z jasnym kołem po prawej i złotym obrysem, ikona spichlerza/zboża pełna.
- Stan WYŁ: nazwa wygaszona (#9aa4b2), pigułka ciemna z kołem po lewej, obrys przerywany, ikona wygaszona (opacity .55).
- Hover: ramka i tło jak u przycisku Auto-Żywienie (#4e9a3f, rgba zieleni .14).
- Fokus klawiaturowy: złoty obrys 2px z przesunięciem (:has(:focus-visible)).
- Szerokość 380 px: opis zawija się w dwie linie, kafelek nie łamie układu.
- Ocena wzrokowa: do potwierdzenia przez Evaluatora (zrzut właściciela PRZED nie był w repo, patrz BLOKADY).

TESTY:
- npx tsc --noEmit (gra/): EXIT 0.
- node gra/tools/autowyzywienie-stan-przycisku-test.cjs: EXIT 0, OK pass 93 fail 0 (istniejący test panelu Auto-Żywienia; wcześniej w przebiegu z błędem klikania — naprawione hit-area, patrz notatka).
- node gra/tools/empire-stockpile-toggle-style-test.cjs --shots .../evidence: EXIT 0, OK pass 23 fail 0. Obejmuje: nazwę dostępności checkboxa „Korzystaj z zapasów”; klik w etykietę zmienia stan i wywołuje onOwnerAutoRationsStockpileChange(7, true); Space przełącza w obie strony; stan po re-renderze zgodny z getterem; tooltip zachowany; pigułka WŁ inna niż WYŁ (tło i poświata); nazwa WŁ w złocie; kontrast nazwy i opisu >= 4,5:1 (WCAG AA); hover zmienia ramkę; Tab ustawia fokus i pokazuje obrys; brak błędów JS; mutacja (M) bez reguł CSS pigułki: WŁ i WYŁ identyczne (test nietautologiczny).
- Czerwono na bazie: (S) asercje oparte na markupie i CSS nowego elementu nie przechodzą na e3463095e (brak klas .civ-emp-stock-*). NIE URUCHOMIONO na bazie w tej rundzie (czas); do potwierdzenia przez Evaluatora: node gra/tools/empire-stockpile-toggle-style-test.cjs --panel <plik z git show e3463095e:gra/src/ui/empireDetailPanel.ts>.
- Istniejące testy panelu imperium: empire-autofeed-btn-label-real-render-test EXIT 0 (25 PASS, 0 FAIL); empire-panel-sliders-always-visible-test, empire-panel-split-test, empire-panel-econ-slider-visibility-test, empire-panel-drobiazgi-runda2-test, empire-panel-moc-scroll-preserve-test, hint-toast-zindex-empire-panel-test: EXIT 0 (format wyjścia bez linii PASS/FAIL; zaliczone po kodzie wyjścia).
- Vite build (poza repo): NIE WYKONANO — polecenie `npx vite build --outDir <poza repo>` zostało odrzucone przez klasyfikator uprawnień środowiska (nie obchodzono). Do wykonania przez orkiestratora / FC.
- Bramki wymienione w dispatchu (logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-test 297/0): NIE URUCHOMIONO — zmiana dotyka wyłącznie warstwy UI panelu imperium (brak zmian w logice gry); do potwierdzenia przez FC.
- git diff --check: czysto.

BLOKADY:
- Zrzut właściciela PRZED (runs/…/evidence/zrzut-wlasciciela-przed.png) NIE istnieje w gałęzi — nie porównano z oryginałem; zrzut PRZED z żywej gry (?playtest=mapa&civTest=1) NIE wykonany w tej rundzie (czas, brak pełnego uruchomienia harnessu). Zamiast tego zrzuty PO w izolowanym renderze panelu z tym samym kodem CSS i tokenami.
- Vite build odrzucony przez uprawnienia (patrz TESTY).
- Zmiana z hit-area: niewidoczny checkbox pokrywa etykietę (opacity 0, z-index 1), więc klik w dowolny fragment kafelka trafia w input. W teście klik w tekst wymaga force:true (Playwright widzi input jako przechwytującego zdarzenie — to zamierzone).
- Nie wdrożono na ROBOCZĄ (zgodnie z dispatchem: po zgodzie właściciela, osobna FALA).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) ma OBEJRZEĆ zrzuty PNG (Read) i ocenić, czy kafelek jest w stylu brandbooka względem przycisku Auto-Żywienie i suwaka; uruchomić test (S) na bazie (--panel) dla potwierdzenia czerwono-zielonego; Final Control: vite build poza repo + bramki z dispatchu.
UWAGI-DLA-ORKIESTRATORA: brak zewnętrznych sesji/zadań utworzonych; nie użyto spawn_task/create_session/create_trigger/send_later. Zainstalowano node_modules w gra/ (npm ci, lockfile) — katalog ignorowany przez git. Zrzuty testu zapisane w evidence/ (8 PNG, ok. 0,6 MB).

DEPLOY/PUSH: NIE WYKONANO

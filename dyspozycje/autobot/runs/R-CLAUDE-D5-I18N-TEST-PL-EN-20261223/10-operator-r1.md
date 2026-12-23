STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT:
- Nowe pliki (allowlista src-tauri/frontend-v2/tools/dom-harness/**):
  - i18n-panels.mjs — runner: jsdom + esbuild (build.mjs), przełączanie PL→EN→PL, K2/K3/K4/K7;
  - i18n-panels-entry.ts — wejście: renderuje PRAWDZIWE moduły src/ui (languageSwitch, foundFirstCityPanel, rivalsPanel, bottomBarHud, cityListHud) i prawdziwy src/i18n/index.ts (locales/*.ftl);
  - i18n-panels.exceptions.json — jawna lista 22 wyjątków („stale”), każdy z polem reason;
  - mutate-i18n-panels.mjs — 3 mutacje na kopii drzewa w katalogu tymczasowym (oryginał nietknięty).
- Zmieniony plik: src-tauri/frontend-v2/package.json — dopisane skrypty „harness:i18n” i „harness:i18n:mutate” (plus przecinek w sąsiedniej linii).
- Ten raport: runs/R-CLAUDE-D5-I18N-TEST-PL-EN-20261223/10-operator-r1.md.
- Nie zmieniano: src/, locales/, .github/, gra/, WERSJE.md, parity-v2. Nie użyto git add -A.
- Commit: SHA w polu „commit” wyniku (gałąź claude-wip/d5-i18n-test-pl-en, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-i18n-test-pl-en).
- Uwaga do commita: użyto linii Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> (zgodnie z atrybucją systemową), a nie „Claude <noreply@anthropic.com>” z dispatchu.

TESTY:
Przed zmianami (baza 37787fad2 + dispatch 229347380):
- npm run typecheck: exit 0 (tsc --noEmit czysto, ok. 5,6 s)
- npm run check: exit 0
- npm run test:i18n: 7/7 pass
- node --test $(find src tools -name '*.test.mjs'): 209 tests, 209 pass, 0 fail (12,8 s wall, 17,9 s CPU)
- harness:i18n: nie istniał

Po zmianach:
- npm run typecheck: exit 0
- npm run check: exit 0
- npm run test:i18n: 7/7 pass
- node --test (ta sama komenda): 209/209 pass, 0 fail
- npm run harness:i18n: exit 0, WYNIK: PASS, wyjątki użyte 22/22, czas wall 405 ms / CPU 535 ms (budżet 60 s)
- npm run harness:i18n:mutate: M1, M2, M3 — wszystkie CZERWONE (exit 1), zgodnie z oczekiwaniem

Pomiar katalogów (K4): locales/en 4707 kluczy, locales/pl 4603. Tylko w en: 104 — wszystkie w locales/en/data.ftl (zamierzone: nagłówek data.ftl mówi „no pl/data.ftl”, PL pokazuje dane bez zmian). Tylko w pl: 0. Klucze użyte literalnie w src/ (t/tryT/tx/i18nT, bez testów): 4463; brak w en: 0; brak w pl (poza data-*): 0.

Mierzone sceny (PL → EN → PL, jsdom):
| scena | grupa | aplikacja odświeża po zmianie języka | teksty PL | zmienione w EN | PL po EN bez odczytu | wynik |
| start-language-switch | ekran startowy | tak (main.ts refreshTranslatedViews) | 3 | 1 | 0 | OK |
| session-settings | sesja: ustawienia | tak (refreshSessionView) | 4 | 2 | 0 | OK |
| found-first-city | ekran startowy | tak (registerRedraw → refreshSessionView) | 3 | 3 | 0 | OK |
| rivals | panel ogólny | tak (redraws → replaceWith) | 5 | 3 | 0 | OK |
| hud-bottom-bar | HUD | NIE | 12 | 7 | 7 | OK (wyjątki stale) |
| city-list | panel miasta | NIE | 26 | 16 | 15 | OK (wyjątki stale) |

Kryteria K1–K7:
- K1 (CZĘŚCIOWO): objęte — ekran startowy (przełącznik języka, zakładanie stolicy), ustawienia sesji, panel ogólny (rywale), HUD (pasek dolny), panel miasta (lista miast). Nieobjęte — patrz BLOKADY.
- K2 (SPEŁNIONE): zero „[klucz]” i zero „missing key” z translatora, zero surowych id (wykrywanie aktywne: 4463 klucze użyte, 4707 w en), teksty Fluent zmieniają się we wszystkich 6 scenach, PL → EN → PL wraca do identycznych tekstów.
- K3 (SPEŁNIONE z zastrzeżeniem): każdy polski tekst po EN jest wykrywany i wypisywany. Dziś: 22 teksty w scenach bez odświeżenia (HUD i lista miast) — wpisane jako wyjątki „stale” z uzasadnieniem. Wpis, który przestanie pasować, czerwieni harness (lista nie gnije). Żaden polski tekst w EN po odczycie modułu nie występuje (brak wyjątków „untranslated”).
- K4 (SPEŁNIONE): różnice pl/en wypisane, data.ftl zidentyfikowane jako zamierzone; brak użytego klucza = czerwień (0 braków).
- K5 (SPEŁNIONE): 3 mutacje czerwienią harness:
  - M1 usunięty klucz en `language-label` → „[language-label]” w EN (start-language-switch);
  - M2 przełącznik bez odświeżenia (languageSwitch.ts: refresh nie czyta podpisu) → „po przełączeniu na EN żaden tekst się nie zmienił” (start-language-switch);
  - M3 tekst na sztywno „Załóż miasto” w foundFirstCityPanel.ts → „aplikacja odświeża widok, a po EN nadal polski tekst” (found-first-city).
- K6 (SPEŁNIONE): typecheck, check, test:i18n i node --test zielone przed i po (liczby w sekcji TESTY).
- K7 (SPEŁNIONE): czas 0,4 s wall / 0,5 s CPU przy budżecie 60 s; zaimplementowano asercję czasu. Wpięcie do CI (frontend-v2.yml) NIE wykonane — poza allowlistą; kandydat.

Harness działa w jsdom (nie w przeglądarce, nie w natywnym Tauri); wygląd nie był przedmiotem.

Znalezione braki (kandydaci do poz. 12 i 13, bez zmian w src/ w tym temacie):
- HUD: pasek dolny (createBottomBarHud, ui/bottomBarHud.ts) nie jest odświeżany po zmianie języka — 7 tekstów zostaje po polsku do następnego updateHud(), np. „Zakończ turę”, „Pokaż →”, „Blokują zakończenie tury”, „Nie możesz zakończyć tury: … czekają na decyzję.”.
- Panel miasta: lista miast (createCityListHud, ui/cityListHud.ts) — 15 tekstów po polsku po EN, np. „Kliknij miasto, aby wejść…”, tytuły „Zamknij listę (Esc)”, „Wejdź do miasta …”, aria-label „Zamknij listę miast”.
- Żadne brakujące klucze, żadne surowe id, żadne teksty na sztywno w objętych scenach.

BLOKADY:
- Nieobjęte paneli (K1 wymaga „nowa gra” — tu NIE objęte): nowa gra (ui/newGameFlow.ts — wymaga pełnego katalogu z Rust; istniejący run-newgame.mjs ma pełnego dostawcę, kandydat do przeniesienia); ekran startowy w main.ts (napisy start-title/start-new-game są w kodzie main.ts, nie w module); menu główne (ui/mainMenu.ts) i menu pauzy (ui/gamePauseMenu.ts); HUD w całości (hud.ts, minimapa, panel boczny, pasek jednostki, mapToolbar); karty jednostek (unitInfoCard.ts, unitRecruitCard.ts); panel imperium (empireDetailPanel.ts); dyplomacja; ekran zwycięstwa (victoryScreen.ts); zapis/odczyt (saveLoadDialog.ts); Civpedia (wikiHubHud.ts); panel miasta złożony (ui/cityPanel/**, cityUxFrame.ts — bez treści); pozostałe moduły z `t()`.
- CI: wpięcie do frontend-v2.yml poza allowlistą — decyzja zostaje kandydatem (K7).
- Nie uruchamiano cargo (harness TS/jsdom), więc nic do usunięcia z CARGO_TARGET_DIR.
- Brak blokad dla samego harnessu.

RUNDY: 1/5 — PASS-WITH-NOTES, bez kolejnych rund.

NASTĘPNY KROK: Evaluator (r1) na commicie tematu; decyzja, czy 22 wyjątki „stale” są akceptowalne do poz. 12/13 (wiring odświeżania paska HUD i listy miast), oraz czy rozszerzyć zakres o nową grę i menu główne.

DEPLOY/PUSH: NIE WYKONANO

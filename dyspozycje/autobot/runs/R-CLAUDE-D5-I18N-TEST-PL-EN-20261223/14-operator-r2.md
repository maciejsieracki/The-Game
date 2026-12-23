STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEST-PL-EN-20261223
GOAL: Harness DOM przełącza język PL→EN→PL na prawdziwych panelach frontendu i czerwieni się, gdy panel pokaże brakujący klucz, surowy identyfikator albo tekst w poprzednim języku.
ZMIANY/COMMIT:
- Poprawka K1 (ustalenie FC r1, pkt 1): w `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts` dopisano dwie sceny z PRAWDZIWYCH modułów `src/ui/cityPanel/`:
  - `city-exit-footer` — `ui/cityPanel/k08b-rail.ts` (`renderCityExitFooter`), appWiring `[]`;
  - `city-section-title` — `ui/cityPanel/k08b-title.ts` (`appendSectionTitleWithDetails`), appWiring `[]`.
  appWiring `[]` jest zgodny z `src/main.ts`: poza `foundFirstCityPanel` główny plik nie odświeża żadnego modułu cityPanel po zmianie języka (grep `cityPanel|renderCity` w main.ts: tylko `renderFoundFirstCityPanel`).
- Nowy plik `tools/dom-harness/i18n-panels-catalog.ts`: pierwszy import wejścia instaluje `StaticCatalogDto.uiParams` z `rust-port/engine/data/ui-params.json` (tylko odczyt; ten sam plik, z którego Rust wypełnia katalog: `rust-port/engine/src/bridge.rs`, `include_str!`). Bez tego moduł cityPanel czyta `staticCatalog()` przy ewaluacji i rzuca błąd (ZAŁOŻENIE P5.2-Z1, `src/controller/staticCatalog.ts`). Zależność od ścieżki `../../../../rust-port/...` jest jawna w nagłówku pliku.
- `i18n-panels.exceptions.json`: +5 wpisów `stale` (scena `city-exit-footer`: „Wróć na mapę”, „Esc — szybkie zamknięcie”, „title: Wróć na mapę świata (Esc)”; scena `city-section-title`: „i szczegóły”, „aria-label: Pokaż szczegóły sekcji”), każdy z polem `reason`. Razem 27, wszystkie użyte w biegu.
- `i18n-panels.mjs`: nowa funkcja `detectorCoverage()` (pomiar pokrycia detektora, definicja w komentarzu) i linia „detektor PL …” w każdym biegu; opcja `--niewykryte-lista`. Logika asercji nie zmieniona.
- `mutate-i18n-panels.mjs`: kopia mutacji zawiera katalog statyczny i `rust-port/engine/data/ui-params.json`; nowa mutacja M6 (tekst na sztywno „Wróć na mapę” w prawdziwym module `k08b-rail.ts`).
- Nie zmieniano: `src/`, `locales/`, `.github/`, `gra/`, `package.json` (skrypty z r1 bez zmian), `WERSJE.md`, `parity-v2`. Pliki cudze `11-evaluator-r1.md` i `13-final-control-r1.md` (untracked) nie są dodane do commita.
- Commit: ostatni commit gałęzi `claude-wip/d5-i18n-test-pl-en` (pełny SHA w polu `commit` wyniku). Zawiera kod harnessu, pliki wyjątków/mutacji i ten raport.

K1 — SPEŁNIONE (zakres zmierzony, lista poniżej). Wszystkie sceny renderują prawdziwe moduły `src/ui` / `src/ui/cityPanel` (bez kopii), przełącznik PL→EN→PL w jsdom.

Objęte (8 scen):
| scena | grupa | moduł | app odświeża po zmianie języka (main.ts, statycznie) |
| start-language-switch | ekran startowy | ui/languageSwitch.ts (createLanguageSwitch) | tak |
| session-settings | sesja: ustawienia | ui/languageSwitch.ts (createSettingsPanel) | tak |
| found-first-city | ekran startowy | ui/foundFirstCityPanel.ts | tak |
| rivals | panel ogólny | ui/rivalsPanel.ts | tak |
| hud-bottom-bar | pasek dolny HUD | ui/bottomBarHud.ts | NIE |
| city-list | lista miast (HUD) | ui/cityListHud.ts | NIE |
| city-exit-footer | panel miasta: stopka wyjścia | ui/cityPanel/k08b-rail.ts | NIE |
| city-section-title | panel miasta: nagłówek sekcji | ui/cityPanel/k08b-title.ts | NIE |

Nieobjęte (wypisane jawnie): nowa gra (`ui/newGameFlow.ts`; wymaga pełnego katalogu nowej gry z Rust — kandydat do kolejnej partii); napisy ekranu startowego w `main.ts` (start-title, start-new-game); menu główne (`ui/mainMenu.ts`); menu pauzy (`ui/gamePauseMenu.ts`); HUD w całości (`hud.ts`, minimapa, panel boczny, pasek jednostki, mapToolbar); karty jednostek (`unitInfoCard.ts`, `unitRecruitCard.ts`); panel imperium (`empireDetailPanel.ts`); dyplomacja; ekran zwycięstwa (`victoryScreen.ts`); zapis/odczyt (`saveLoadDialog.ts`); Civpedia (`wikiHubHud.ts`); pozostałe moduły `src/ui/cityPanel/**` poza `k08b-rail` i `k08b-title`, w tym `renderBuildList` (k06b-kolejki.ts), `renderProd` (k07b-p1.ts), `renderPodzialPracy` (k08c-podzial.ts), `renderMagazyn` (k08e-magazyn.ts). Te wymagają zależności z kontrolera (`setK06bDeps`, `cfg`, `getProd`) i są kandydatami do kolejnych partii.

Sposób liczenia detektora (pkt 4 ustaleń FC, zastępuje liczby 5020/181/221 z r1, które były liczone poza repo i nie są odtwarzalne):
- Komenda (z `src-tauri/frontend-v2/`): `npm run harness:i18n` — linia „detektor PL …”. Lista niewykrytych: `node tools/dom-harness/i18n-panels.mjs --niewykryte-lista`.
- Definicja (funkcja `detectorCoverage()` w `i18n-panels.mjs`): fragment = każdy niepusty (po trim) ciąg wzorca wartości wiadomości w `locales/pl/*.ftl` (atrybuty Fluent pominięte); fragment bez ciągu ≥3 liter (np. „→”, „%”, „12”) nie jest oceniany przez detektor; fragment z ciągiem ≥3 liter jest „wykryty”, gdy `isPolish(fragment)`.
- Wynik: niepuste = 5262; bez słowa ≥3 liter = 341; z słowem = 4921; wykryte = 4839; niewykryte = 82.
- Uzgodnienie z FC: 5262 = niepuste (zgodne z FC); 423 niewykrytych wg FC = 82 (z słowem) + 341 (bez słowa), czyli FC liczył także fragmenty bez słów. Wariant FC bez IDENT_TOKEN (463) nie jest odtwarzany w repo i nie podajemy go jako wyniku.
- Te 82 fragmenty to słowa wspólne z katalogiem en lub identyczne w obu językach (np. „Fort”, „Start”, „Intro”, „Polski”, „Max”, „Limit”, „Auto”, „ETA”, „Prod.”). Detektor porównuje słowa z katalogiem en, więc nie rozróżni ich z definicji. To ograniczenie jest opisane w komentarzu runnera.

Wyjątki (K3): 27 wpisów `stale`, wszystkie użyte; `untranslated`: 0. Scena z pustym appWiring nie zmienia się po naprawie wiringu w `main.ts` (ograniczenie w polu `_opis` pliku wyjątków; ręczna zmiana appWiring w entry).

TESTY:
- Przed (r1, baza 37787fad2 / 866161a6d): typecheck 0; check 0; test:i18n 7/7; `node --test $(find src tools -name '*.test.mjs')` 209/209.
- Po (runda 2, przed commitem raportu):
  - `npm run typecheck`: EXIT 0.
  - `npm run check`: EXIT 0.
  - `npm run test:i18n`: 7/7 pass.
  - `node --test $(find src tools -name '*.test.mjs')`: 209 tests, 209 pass, 0 fail (nowe pliki nie są `*.test.mjs`, więc liczba bez zmian).
  - `npm run harness:i18n`: WYNIK PASS, EXIT 0; 8 scen; wiring main.ts 7/7 (statycznie, tekst źródła); wyjątki użyte 27/27; klucze en=4707, pl=4603; tylko en=104 (wszystkie w `data.ftl`, zamierzone wg nagłówka pliku), tylko pl=0; klucze użyte literalnie w src/: 4463, brak w en: 0, brak w pl (bez data-*): 0.
  - Czas (K7, budżet 60 000 ms): bieg 1 wall 638 ms / CPU 793 ms; bieg 2 wall 549 ms / CPU 685 ms; bieg 3 wall 529 ms / CPU 589 ms. Maszyna współdzielona z innymi tematami.
  - `npm run harness:i18n:mutate`: M1, M2, M3, M4, M5 CZERWONE (bez zmian względem r1/obrony); M6 CZERWONY (nowe: „city-exit-footer: polski tekst w EN po odczycie modułu, bez wyjątku: „Wróć na mapę””). EXIT 0 (wszystkie mutacje dały oczekiwany wynik).
  - `git diff --check` (zmiany śledzone): EXIT 0. Nowy plik `i18n-panels-catalog.ts`: 0 linii z końcowymi spacjami.
- cargo: nie uruchamiano (harness TS/jsdom, bez natywnej aplikacji Tauri). Prywatny CARGO_TARGET_DIR nie powstał, nic do usunięcia.

BLOKADY: brak blokad technicznych.
Uwagi (nie blokują):
- Nowa gra (`newGameFlow.ts`) nie jest objęta; „ekran startowy” jest objęty (dwie sceny), więc pozycja K1 „ekran startowy/nowa gra” jest spełniona częściowo po stronie nowej gry — wpisana jako nieobjęta.
- Wpięcie do CI (`frontend-v2.yml`) poza allowlistą — kandydat (K7).
- Atrybucja commita: dispatch wymaga linii `Co-Authored-By: Claude <noreply@anthropic.com>`, a atrybucja systemowa tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji systemowej (jak w r1); decyzja orkiestratora.

RUNDY: 2/5 (ta runda; r1 = 1/5). Po niej Evaluator r2 i Final Control, ten sam TEMAT.

NASTĘPNY KROK: Evaluator r2 (ten sam TEMAT, ta sama gałąź): weryfikacja K1 (dwie nowe sceny cityPanel, mutacja M6), pkt 4 (komenda `npm run harness:i18n` i liczby 5262 / 341 / 4921 / 4839 / 82, zgodne z 423 FC) oraz wyjątków `city-*`. Następnie Final Control.

DEPLOY/PUSH: NIE WYKONANO

ODPOWIEDZI NA USTALENIA FC r1:
1. PRZYJMUJĘ — K1 objęty: dwa moduły `src/ui/cityPanel/` (k08b-rail `renderCityExitFooter`, k08b-title `appendSectionTitleWithDetails`), appWiring `[]` zgodnie z main.ts. Dowód: `i18n-panels-entry.ts` (sceny `city-exit-footer`, `city-section-title`), wynik biegu (obie OK), mutacja M6 czerwona.
2. PRZYJMUJĘ — podano sposób liczenia powtarzalny w repo (`npm run harness:i18n`, linia „detektor PL”, `detectorCoverage()`), liczby 5262 / 341 / 4921 / 4839 / 82; 423 = 82 + 341. Liczby 5020/181/221 wycofane. Dowód: wynik komendy w sekcji TESTY.
Ustalenia 3, 5, 6 pozostają zamknięte (bez zmian w kodzie tej rundy). Ustalenie 3 (luka K1 dla panelu miasta) zamknięte dla stopki i nagłówka sekcji; `renderBuildList`/`renderProd` nieobjęte, wypisane w sekcji nieobjętych.

KOMUNIKATY DO ORKIESTRATORA:
- Atrybucja commita (patrz BLOKADY): użyto linii systemowych, nie dosłownych z dispatchu.
- Pliki cudze `11-evaluator-r1.md` i `13-final-control-r1.md` pozostają untracked; nie dodano ich do commita.

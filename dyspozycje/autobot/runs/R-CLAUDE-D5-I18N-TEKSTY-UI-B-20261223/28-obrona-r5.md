# 28-obrona-r5 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
RUNDA: 5/5 (ostatnia). Obrona na zarzut 1 z dispatchu rundy 5 (czerwone CI frontend-v2 51396561984 na 064368d22, krok „Typecheck harnessu i18n”).
GOAL: W trybie EN na ekranach sprawdzonych w harnessie `harness:i18n` nie ma widocznych polskich tekstów interfejsu poza pozycją 23 („stale”); w trybie PL każdy tekst bajt w bajt jak przed zmianą. Ta runda nie zmienia zakresu tekstów: naprawia wyłącznie typy w harnessie, tak aby `typecheck:harness` był zielony.
Baza: commit 064368d227969529e9881a2ca78d4ee3f67370c5 (HEAD gałęzi `claude-wip/d5-teksty-ui-b` przed tą obroną).

## ZMIANY/COMMIT

- Allowlista: `src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts` (+14 / −3). Nic poza tym plikiem w kodzie. `src/`, `locales/`, `gra/`, Rust, `WERSJE.md`, `tools/pin-manifest.json` bez zmian.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/28-obrona-r5.md` — ten raport (nadpisuje poprzednią wersję; poprzednia, obrona na noty 1–8 z `27-evaluator-r5.md`, jest w historii pod commitem `e91ee58f1`).
- Commit: w polu `commit` wyniku (raport nie zawiera własnego SHA). Dodane konkretne pliki, bez `git add -A`.
- Zmiany w kodzie harnessu (wszystkie w `i18n-panels-entry.ts`):
  - `:148–152` nowy helper `stockLabelDto(key: string): string`: odczyt `STOCK_LABELS_DTO[key]` z jawnym `throw` przy `undefined` (zamiast cichego pominięcia). Naprawia (536,29) i (536,58).
  - `:545` `resourceLabels: { braz: stockLabelDto('braz'), zelazo: stockLabelDto('zelazo') }` (wcześniej `STOCK_LABELS_DTO.braz` / `.zelazo`, typ `string | undefined`). Naprawia TS2322 w linii 536.
  - `:522–525` scena `stock-resource-empire`: `const last = pool[pool.length - 1]; if (!last) throw new Error('stock-resource-empire: brak <b> z magazynem …'); root.append(last);` (wcześniej `root.append(pool[pool.length - 1])`). Naprawia (516,21) TS2345.
  - `:553–555` scena `stock-resource-building-card`: `const last = rows[rows.length - 1]; if (!last) throw new Error(…); root.textContent = last.value;` (wcześniej `rows[rows.length - 1].value`). Naprawia (544,28) TS2532.
- Bez `any`, bez `!`, bez `@ts-ignore`. Komunikaty błędów w stylu istniejących `throw` w tym pliku (`if (!el) throw new Error('found-first-city: …')`, linie 196, 210, 323, 336).

## TESTY

Reprodukcja przed poprawką (worktree `claude-wip/d5-teksty-ui-b` = 064368d22): `npm run typecheck:harness` → RC 2, cztery błędy jak w zarzucie: `i18n-panels-entry.ts(516,21) TS2345`, `(536,29) TS2322`, `(536,58) TS2322`, `(544,28) TS2532`.

Po poprawce, w kolejności kroków z `.github/workflows/frontend-v2.yml`, w worktree `src-tauri/frontend-v2` (`npm ci` własny, RC 0). Logi: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r5-bramki.log`.

| krok (workflow) | polecenie | wynik |
|---|---|---|
| instalacja zależności | `npm ci` | RC 0 |
| testy i18n | `npm run test:i18n` | RC 0 (7/7 pass) |
| node --test, lista z workflow (8 plików) | `node --test src/controller/languageSetting.test.mjs src/main.language.test.mjs src/controller/localizedError.test.mjs tools/i18n-data-coverage.test.mjs tools/i18n-overlay.test.mjs tools/i18n-visible-text.test.mjs src/ui/viewErrors.test.mjs src/ui/i18nValues.test.mjs` | RC 0 |
| fokus kamery | `node --test src/controller/cameraFocus.test.mjs` | RC 0 |
| harness i18n | `npm run harness:i18n` | RC 0; `WYNIK: PASS`; wyjątki użyte 86 (stale 86, untranslated 0) |
| typecheck harnessu | `npm run typecheck:harness` | RC 0 (przed: RC 2, 4 błędy) |
| mutacje harnessu i18n | `npm run harness:i18n:mutate` | RC 0; 20/20 CZERWONE (M1–M20, każda z oczekiwanym komunikatem) |
| typecheck | `npm run typecheck` | RC 0 |
| harness mapy 168x120 | `npm run harness:mapa-duza` | RC 0; `clickMismatches 0`, `consoleErrors 0`, `decodeEqualsFull true` |
| harness nowej gry | `npm run harness:newgame` | RC 0; oczekiwane=124, known_bug=6, nieoczekiwane=0 |
| dodatkowo: bramki repo | `npm run check` | RC 0 (wyłączeń 948, niezgodnych 0) |
| dodatkowo: whitespace | `git diff --check` | RC 0 |

Uwagi do kroków:
- Krok „Instalacja Playwright” z workflow pominięto: nic nie instalowano. Harness `mapa-duza` i `newgame` uruchomiono z domyślnym `PLAYWRIGHT_DIR` (`/opt/node-tools`) i przeglądarką z `/opt/pw-browsers`, jak w komentarzu workflow dla środowiska lokalnego.
- Krok „Fetch web pin object (newgame)” nie był potrzebny: `git cat-file -e 86d510c667268880414d693532ca012c9310589e:gra/src/ui/newGameFlow.ts` → obiekt obecny lokalnie.
- Krok „Typecheck” i testy są zielone tylko lokalnie; wynik CI na gałęzi wymaga pushu przez dział (K7).
- Pełne `node --test` na 39 plikach (z poprzedniej rundy) nie było ponownie uruchamiane, bo zmiana dotyczy wyłącznie `tools/dom-harness/i18n-panels-entry.ts`, a lista z workflow powyżej jest wykonana w całości.

## BLOKADY

- K7 (przebieg CI na gałęzi po pushu, rerun): NIE WYKONANO. Push i rerun CI wyłącznie przez dział.
- Trailer commita (konflikt, DO DECYZJI CZŁOWIEKA): dispatch rundy 5 podaje `Co-Authored-By: Claude <noreply@anthropic.com>`; reguła atrybucji sesji podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Ten commit ma wersję z reguły atrybucji sesji (Haiku 5.5) oraz linię `Claude-Session`. Który wariant obowiązuje temat, rozstrzyga dział; zmiana trailera nie wpływa na kod.
- Poza zakresem tej rundy, bez zmian: pełny przegląd pól DTO i zdarzeń silnika (D5-43), pozycja 23 (86 wyjątków „stale”, D5-23) i dowód PNG poza `runs/` (DECYZJA-6).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zarzut trafny. Reprodukcja: `npm run typecheck:harness` daje RC 2 i cztery błędy w `tools/dom-harness/i18n-panels-entry.ts` (516,21), (536,29), (536,58), (544,28). Naprawiono jawnym błędem sceny, bez `any`, `!` i `@ts-ignore`:
   - (516,21) TS2345 → `i18n-panels-entry.ts:522–525`: `const last = pool[pool.length - 1]; if (!last) throw new Error('stock-resource-empire: brak <b> z magazynem w renderMassRecruitmentSection'); root.append(last);`.
   - (536,29) i (536,58) TS2322 → helper `stockLabelDto` z `throw` przy `undefined` (`:148–152`), użyty w `:545`: `resourceLabels: { braz: stockLabelDto('braz'), zelazo: stockLabelDto('zelazo') }`.
   - (544,28) TS2532 → `i18n-panels-entry.ts:553–555`: `const last = rows[rows.length - 1]; if (!last) throw new Error('stock-resource-building-card: brak wiersza „Koszt budowy” w sekcji cost-build'); root.textContent = last.value;`.
   - Dowód: `npm run typecheck:harness` po poprawce → RC 0. Wszystkie kroki workflow w tabeli TESTY są zielone (RC 0), w tym `harness:i18n` (PASS, 86 wyjątków stale, 0 untranslated), `harness:i18n:mutate` (20/20 czerwone), `harness:mapa-duza` (RC 0) i `harness:newgame` (nieoczekiwane=0).
   - Zakres: `src/` i `locales/` nietknięte (`git status`: jedna zmodyfikowana ścieżka, `i18n-panels-entry.ts`).

Brak innych zarzutów w dispatchu rundy 5. Noty z `29-final-control-r5.md` nie są zarzutami tej rundy, ale wnoszę poprawki do tekstu zgodnie z ich wskazaniami:
- Nota 1.4 / nota 2 FC (lista zmienionych modułów nieosiągalnych z `src/main.ts`, wykrywanie regexem, nie kompilatorem TS): zmienione i nieosiągalne są `ui/cityPanel/k05a-fundament.ts`, `ui/empireDetailPanel.ts`, `ui/entityCards/buildingAdapter.ts`, `ui/cityPanel/k04-stock.ts`, `ui/cityPanel/k04b-stock.ts`, `ui/cityPanel/k04b-queue.ts`, `ui/diplomacyPanel.ts`. Dziś niewidoczne w aplikacji. Wykaz podano wg pomiaru FC, nie przeliczono ponownie w tej rundzie.
- Nota 1.8 FC: `dyspozycje/…/25-final-control-r4.md` jest śledzony w repo (`git ls-files`), zapis „nieśledzony” w `26-operator-r5.md` był błędny. Plik 26 zostaje bez zmian jako raport historyczny.
- Nota 1.3 Evaluatora (czarny kwadrat 56×56 px w zrzucie) i nota 1.1 (brak CSS w zrzutach) pozostają aktualne i nie zmieniają kodu.

## NASTĘPNY KROK

Dział: push gałęzi i rerun CI `frontend-v2` (K7), decyzja w sprawie trailera commita, dołączenie PNG do `runs/` (DECYZJA-6). Ponowna ocena Evaluatora tylko na zarzut 1 (czerwony krok `typecheck:harness`), po czym integracja przez orkiestratora. Bez pushu, PR i merge w tym etapie.

DEPLOY/PUSH: NIE WYKONANO

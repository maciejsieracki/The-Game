# 19-evaluator-r3 — R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224, runda 3/5

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224
GOAL: Gracz nie widzi w polskiej ani angielskiej wersji żadnej nazwy funkcji, pola, pliku ani stałej z kodu; zdania są zrozumiałe i mówią to samo co dotąd.
OCENIANY COMMIT: c7839ebf0ee22970f4758e3e5b9f08b3821f84f1 (gałąź claude-wip/d5-nazwy-z-kodu), baza e7d23dacae672655e25ebf5355700eb9c9a2d12c
WORKTREE OCENY: świeży detached worktree na c7839ebf0 (usunięty po ocenie); nic nie zmieniono w kodzie ani nie scommitowano.

## ZMIANY/COMMIT

- Diff względem bazy: 59 plików, wszystkie w `locales/{pl,en}/*.ftl`, `src-tauri/frontend-v2/**` i `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224/`. Brak zmian w `gra/`, Rust, `.github/`, `WERSJE.md`.
- `src/**` zmieniony tylko w: `controller/{fieldPower,foundFirstCity,saveLoad}.ts` (teksty i argumenty `where`), `rendering/visibleMapSvg.ts` (aria-label) — mieści się w B3 (`controller/*`, `visibleMapSvg.ts`, `$where` w `fieldPower.ts`). Testy `*.test.mjs` w `src/` zaktualizowane do nowych tekstów.
- `git diff --check` czysty.
- Trailer commitu: `Co-Authored-By: Claude <noreply@anthropic.com>` — zgodny z dispatchem (rozstrzygnięte przez dział).

## TESTY (wykonane samodzielnie w świeżym worktree, npm ci --ignore-scripts, Node v22.24.0)

- `node --test` wszystkich 58 plików `*.test.mjs` z `src/` i `tools/`: **480/480 PASS**, RC 0.
- `npm run check`: RC 0.
- `npm run harness:i18n`: RC 0. `npm run harness:i18n:mutate`: RC 0.
- `npm run typecheck`: RC 0. `npm run typecheck:harness`: RC 0.
- K2 strażnik (`tools/i18n-nazwy-z-kodu.test.mjs`, funkcja `nazwyViolations`): na HEAD **0 naruszeń** (5 wyjątków z uzasadnieniem, każdy z trafieniem). Na BAZIE e7d23da (locales z `git archive`): **282 naruszenia** → czerwony na bazie, zgodnie z K2.
- K1 (`10b-k1-tabela-przed-po-r1.md`): 152 wiersze, 152 zmienione klucze PL i EN, 9 wyłączeń z powodem. Porównałem wszystkie kolumny PRZED i PO z plikami `locales` (baza i HEAD) skryptem; po normalizacji reprezentacji (`⏎`, `\*`, `\``, `&lt;`) zgodność 152/152. Tabela jest wiarygodna.
- K3 (`tools/i18n-web-divergence.json`): 60 wpisów bazowych zachowanych; zmieniły się tylko `value` i `reason` dwóch wpisów `plural` (`kcs-trasy-handlowe-z-budynkiem`, `k08d-handel-trasy-handlowe-z-budynkiem`), `webValue` bez zmian, rodzaj `plural` zachowany. Dodano 87 wpisów `nazwa-z-kodu`; każdy ma `reason` odsyłający do decyzji właściciela 2026-12-23 (poz. 44). Brak zmian SHA weba.
- K4 `harness:newgame` (HEAD): **oczekiwane=141 known_bug=6 nieoczekiwane=0 nieaktualne=0**, RC 0 (zgodnie z raportem operatora).
- K4 `harness:repin-ui3d` (HEAD, `--web-dir` pin 9b019a7d8): **różnic=0, PIX_różnych=0, asercji 40/40**, RC 0. Operator tego nie podał; zmierzone.
- K4 `harness:repin-ui3c` (HEAD): **różnic=0, PIX_różnych=0, asercji 14/14**, RC 0.
- K4 `harness:repin-ui3b`: HEAD **różnic=37, PIX_różnych=6**; baza e7d23da tym samym harnessem **różnic=37, PIX_różnych=6, ten sam webVectorsSha256**. Liczby jak na bazie; wszystkie różnice w sekcji `ng` (ng-k4-*), sceny siege@360x640 z PIX_TEXT_DIVERGENCE nie są liczone. RC 1 na obu (harness kończy się kodem 1 przy niezerowej liczbie różnic, także na bazie).
- K4 `harness:repin-ui2c`: HEAD **różnic=557**, odtworzone dwukrotnie. Baza z tym samym harnessem i bazowym `src` także 557. Nie udało się odtworzyć bazy 560 (Final Control) — pełne drzewo bazy nie uruchomiło się (błąd esbuild). Wpływ −3 jako „jawne wpisy” jest niezweryfikowany; nie blokuje, ale wymaga potwierdzenia w raporcie integracji.
- K5: `CASES` w `tools/i18n-nazwy-z-kodu-tekst.test.mjs`: 30 ręcznie wpisanych tekstów (≥15 wymagane), PL i EN, z różnych rodzin, przez `@fluent/bundle` — PASS (w 480/480).
- K6 (zrzuty przed/po): NIE WYKONANO — dopisek działu B1 mówi, że brak zrzutów nie blokuje. Nie liczone jako błąd.
- K7 (CI po pushu): NIE WYKONANO — poza zakresem agentów.

## USTALENIA

1. [important] EN `err-field-power-fields` (locales/en/ui-errors.ftl:4) — amerykańska pisownia „defense” i nazwy pól z DTO („attack, defense, total”) widoczne dla gracza. Dispatch rozstrzyga pisownię brytyjską w tekstach EN bez pytania do właściciela („Teksty EN w pisowni brytyjskiej”), a PL już tłumaczy te pola na „atak, obrona, suma”. Ta sama treść w EN łamie GOAL (nazwa pola z kodu widoczna dla gracza). Oczekiwana poprawka: `err-field-power-fields = Field power: unit no. { $where } must have exactly three values: attack, defence and total.` albo odpowiednik zwykłymi słowami jak w PL; w raporcie operatora jako decyzję działu proszę nie zostawiać pisowni.

2. [important] Widoczne nazwy techniczne poza zakresem skanu B (K2 ich nie łapie, GOAL — tak). Wszystkie trzy grupy są w ścieżkach renderowania gracza:
   a. `boot-rust-unavailable-text`: locales/pl/session.ftl:8 („Uruchom aplikację Tauri. Tryb MOCK nie zastępuje zwykłego startu.”) i locales/en/session.ftl:6 („Run the Tauri application. MOCK mode does not replace a normal start.”). Wyświetla `src/main.ts:125`. Oczekiwana poprawka: PL „Uruchom aplikację desktopową. Tryb testowy nie zastępuje zwykłego startu.”, EN „Run the desktop application. Test mode does not replace a normal start.”
   b. `mlo-unknown-error`: locales/pl/ui-panels.ftl:91 („odrzucone null/undefined”) i locales/en/ui-panels.ftl:91 („rejected with null/undefined”). Wyświetla `src/ui/mapLoadingOverlay.ts:140`. Oczekiwana poprawka: PL „nieznany błąd (brak wartości błędu)”, EN „unknown error (no error value)”.
   c. żargon „hook”: `k06b-garnizon-brak-hooka-silnika` (locales/pl/ui-city2.ftl:229 „(brak hooka silnika)”, locales/en/ui-city2.ftl:227 „(no engine hook)”) i `k09a-tabs-podzial-pracy-niedostepny-brak` (locales/pl/ui-city3.ftl:641, locales/en/ui-city3.ftl:629). Wyświetlają `src/ui/cityPanel/k06b-garnizon.ts:133`, `src/ui/cityPanel/k09a-tabs.ts:101`. Oczekiwana poprawka: np. „(silnik jeszcze tego nie obsługuje)” / „(the engine does not support this yet)”; PL „Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).”, EN „Labour split unavailable (the engine does not support this yet).”
   Dodatkowo rozszerzyć `PATTERNS.word` w `tools/i18n-nazwy-z-kodu-lib.mjs` o `Tauri`, `MOCK`, `null`, `undefined`, `hook` (albo wpisy wyjątków z uzasadnieniem), tak aby strażnik K2 łapał je przy ponownym przebiegu. Wszystkie trzy klucze są poza listą 10b-k4 (tablekeys), więc K1 ich nie obejmuje.

3. [nit, decyzja działu do zapisania] Zmienione w tym diffie komunikaty logów w `src/` pozostają po polsku: `controller/fieldPower.ts:53,58,64,74,77,81,85,86,93,97,100,101,129`, `controller/saveLoad.ts:91,104,108,113`, `controller/foundFirstCity.ts:107,111,116`. Dispatch: „Nowy kod i komentarze po angielsku”. Są to log-only `message` (gracz widzi tekst z locales), więc to nie wada GOAL; ale linie są nowe w diffie. Oczekiwana poprawka: angielskie komunikaty logów w tych liniach albo jawny wpis działu w raporcie integracji (operator wskazał to jako decyzję działu; nie blokuje samo w sobie).

## BLOKADY

- Brak blokad technicznych; wszystkie bramki z dispatchu zielone lub zgodne z bazą.
- Blokada merytoryczna: ustalenia 1 i 2 (GOAL nie jest spełniony dla EN `err-field-power-fields` i trzech grup kluczy z ustalenia 2).

## RUNDY

3/5 (zużyte: 3; pozostałe: rundy 4 i 5). Po rundzie 5 bez PASS: LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Operator rundy 4 na tym samym ID i gałęzi: poprawić ustalenia 1–2 (plik:linia jak wyżej), zaktualizować K1 (tabela PO dla zmienionych kluczy), K2 (rozszerzony wzorzec) i raport; ustalenie 3 zamknąć wpisem działu. Następnie Evaluator i Final Control rundy 4 z tym samym ID. Integracja i READY_FOR_DEPLOY dopiero po PASS.

DEPLOY/PUSH: NIE WYKONANO

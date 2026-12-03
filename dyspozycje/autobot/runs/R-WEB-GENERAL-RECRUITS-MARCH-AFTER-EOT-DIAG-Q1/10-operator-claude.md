# R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1 — Operator, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; werdykt: ARTEFAKT TESTU, zero zmian kodu gry)
TEMAT: R-WEB-GENERAL-RECRUITS-MARCH-AFTER-EOT-DIAG-Q1
GOAL: ustalić, czy rekruci zakupieni z panelu w paczce (3 jednostki) po końcu tury dostają marsz do wodza; rozstrzygnąć błąd gry vs artefakt testu.
BAZA: origin/main dc4149b70 (detached, worktree wf_3707f13f-ee2-1)

## Wynik

Werdykt: ARTEFAKT TESTU (trzy niezależne usterki fixture/harnessu) + zgodne z projektem zachowanie gry. Nie znaleziono błędu gry. Kod gry (`gra/src/`) NIE zmieniony.

Stan po EOT zmierzony na żywo w Chromium (build testowy, `?civTest`-probe, realna pętla tury):
- Przed poprawką fixture (run z zapisaną wadą origin, Wojownik już podmieniony): 3/3 rekrutów po EOT stoi w swoich miastach (`march: null`). Ten objaw odpowiada FAIL z dispatchu, ale przyczyną była wada fixture (origin `'city'`, patrz punkt 3), nie flush.
- Po poprawce fixture: 3/3 rekrutów ma `march.generalTargetId == general.id` zaraz po EOT, pozycja = miasto (marsz wstrzymany), a po KOLEJNYM końcu tury gracza wszystkie 3 ruszają z miast (bez teleportu).

## Trzy przyczyny artefaktu (co zmieniono w teście)

1. Harness nie ładował strony: `generals-purchase-runtime-test.cjs` serwował `os.tmpdir()/civ-general-purchase-runtime-<TMPDIR_RUN_ID>`, a `vite.config` buduje do `/tmp/civ-general-purchase-runtime` (bez sufiksu). Serwer zwracał 404, `window.__generalRuntime` nigdy nie powstawał -> `TimeoutError` na 30 s (przed jakąkolwiek mechaniką). Poprawka: test buduje do `DIST` (`--outDir DIST --emptyOutDir`).
2. Fixture kupował `Taran`: to Typ `Siege` (machina oblężnicza). `purchaseRecruitmentUnit` odrzuca Siege poza aktywnym oblężeniem (`gra/src/main.ts`, gałąź `Typ === 'Siege'`) -> wszystkie 3 zakupy `accepted:false`. Poprawka: `Wojownik` (Typ Swordsman, Tech `-`, koszt 5) w `prepareRoutableRecruitmentCities` i `queueArmyPanelBatchAcrossCities`.
3. Fixture wołał `purchaseRecruitmentUnit` bez `origin`, czyli `origin` = `'city'`. Wg `gra/src/game/production.ts:162` `recruitFollowGeneralForOrder('city', ...)` = `false` zawsze (decyzja R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1). Realny callback panelu Armii (`gra/src/main.ts` ~5393) przekazuje `origin: 'army'` i wtedy `followGeneral` = globalny przełącznik (`true`). Poprawka: probe przekazuje `{ origin: 'army' }` (jak realny callback).
4. Oczekiwanie "ruszają od razu po EOT" było sprzeczne z decyzją właściciela (R-WEB-MARCH-END-OF-TURN-ONLY-Q1, `dyspozycje/autobot/runs/R-WEB-MARCH-END-OF-TURN-ONLY-Q1/`): zaplanowany marsz wykonuje się na KOŃCU tury gracza, nie na początku nowej i nie w tej samej fazie EOT, w której jednostka powstała. Test: dodano asercję "marsze wstrzymane, jednostki w miastach" po pierwszym EOT, potem `completeProductionTurn()` (kolejny koniec tury) i dopiero wtedy stara asercja ruchu (timeout 60 s -> 180 s dla pełnego EOT z AI).

## Pliki zmienione (allowlista)

- `gra/tools/generals-purchase-runtime-test.cjs` (naprawy 1, 2, 4)
- `gra/tools/generals-purchase-runtime.vite.config.ts` (naprawa 3, probe `queueArmyPanelBatchAcrossCities`). UWAGA allowlisty: dispatch wymienia `gra/tools/generals-*.cjs`; plik `.ts` jest konfiguracją tego samego harnessu i jest jedynym miejscem, gdzie probe może przekazać origin. Orkiestrator decyduje, czy to akceptować.

Nie zmieniano: `gra/src/**`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

## Testy (surowe wyniki)

- `node tools/generals-purchase-runtime-test.cjs` na dc4149b70 + poprawki testu: **14 pass, 0 fail**, exit 0.
  - PASS real game initialized and capital city founded
  - PASS runtime exposes an actual best-unit General offer
  - PASS real purchase transaction rejects non-capital with no resource or queue mutation
  - PASS real capital purchase succeeds and queues exactly one General
  - PASS real purchase deducts the quoted treasury amount and required stock/Manpower
  - PASS real purchase transaction rejects a second General at the era cap
  - PASS queued General spawns through the live end-turn recruitment pipeline
  - PASS runtime post-spawn hook assigns a new recruit to the General live position
  - PASS real map has three separated recruitment cities with routable multi-turn paths to the General
  - PASS Army-panel purchase callback queues one paid unit at each of three cities
  - PASS real end-turn recruitment completed all three queues and deferred flush assigned every march
  - PASS recruits hold their deferred marches at their cities until the next player end-turn
  - PASS all three recruits actually begin moving from their cities without teleporting
  - PASS browser completed the real purchase/spawn scenario without page errors
- Bramki tsc / logic 213 / tech-tree 20 / research 33 / unit-replace / combat / unit-power / iron-commander-stack-wait / generals-limit-invariant: NIE URUCHOMIONO. Powód: zero zmian w `gra/src`, więc nie ma kodu gry do regresji; zmiana dotyczy tylko `gra/tools`.

## Ograniczenia pomiaru (NIE_ZMIERZONO tam, gdzie nie zmierzono)

- Ręczne klikanie w panelu miasta w Chromium (ścieżka "panel miasta", krok 2 dispatchu) NIE zostało wykonane. Pomiar idzie przez probe realnych funkcji gry (ta sama `purchaseRecruitmentUnit` i realna pętla EOT), a nie przez klik.
- Scenariusz panelu miasta (origin `'city'`) daje `followGeneral: false` z założenia projektu; nie zweryfikowano osobno callbacku panelu miasta (wiadomo tylko, że brak `origin` = `'city'`, `main.ts:5133`).
- Poziom maksymalny: helper `generals-max-level.cjs` nie istnieje w bazie dc4149b70 (ani w refs/keep/GENTESTDEBT-fc). Test używa ustawień domyślnych probe (`kosztJednostekPace ?? 'niski'`, trudność z `_menuDifficulty`). Maksimum (Trudny, koszty ×4, rivers=Dużo, civTypesCount=14) NIE zostało ustawione; wynik mechaniki marszu nie zależy od kosztu (treasury/manpower ustawiane przez probe), ale formalnie nie spełnia zasady testowania przy maksimum.

## UWAGI-DLA-ORKIESTRATORA

- Pytanie do właściciela (kandydat ABC, NIE rozstrzygam): czy rekruci kupieni z PANELU MIASTA (origin `'city'`) mają domyślnie iść do wodza? Obecny projekt: nie (R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1). To decyzja gameplay, nie inżynierska. Gdyby właściciel chciał zmiany, to osobny temat z ABC.
- Ten sam wzorzec błędu (fixture z Siege / origin / oczekiwanie ruchu przed końcem tury) może dotykać innych testów z `purchaseRecruitmentUnit` bez origin. Nie sprawdzano poza tym tematem.
- Wpisy `refs/keep/GENTESTDEBT-fc` (69ab52d2b) nie zawierają zmian kodu testów, tylko dokument FC; poprawki są w tej gałęzi roboczej.
- Pozostałe artefakty: `gra/node_modules` (npm ci --ignore-scripts) i `/tmp/civ-general-purchase-runtime` (usunięty) — do sprzątania po FC.

NASTĘPNY KROK: Evaluator (SONNET) weryfikuje, że poprawki testu nie osłabiają asercji (każda stara asercja zachowana; dodana tylko "wstrzymanie" i kolejny EOT) i że werdykt artefakt jest poparty surowym logiem; Final Control (SONNET) potwierdza zgodność z decyzjami R-WEB-MARCH-END-OF-TURN-ONLY-Q1 i R-WEB-RECRUIT-FOLLOW-GENERAL-BY-ORIGIN-Q1.
DEPLOY/PUSH: NIE WYKONANO

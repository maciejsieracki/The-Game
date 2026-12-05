# R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1
GOAL: naprawić normalizację etykiet PL w `normQualityLabel` (ż/ź/ś/ć/ń), aby „Dużo" → high, „Duży" → duży/ogromny itd.
BAZA: a806667b23b931eae230a6a28a1aa6697ec0bbe7 (origin/main, FALA 962)

## Werdykt wpływu na gracza (na górze, zgodnie z dispatchem)

**BŁĄD GRY WPŁYWAJĄCY NA GRACZA — potwierdzony ścieżką kodu (statycznie), nie pomiarem na żywo.**

Dispatch zakładał, że kreator nie woła `densityTierFromLabel`. To założenie jest BŁĘDNE. Ścieżka kreatora:

1. `gra/src/ui/newGameFlow.ts:2219–2225` — `densityLabels` bierze etykiety wprost z `settingValue('resources_density' | 'rivers_density' | 'desert_density' | 'forest_density' | 'relief_density')`. `settingValue` (newGameFlow.ts:2206–2209) zwraca `s.opts[s.idx]`, czyli etykietę tekstową z `gra/data/ui-params.json:201–230` (opcje „Mało" / „Normalnie" / „Dużo").
2. `gra/src/ui/newGameFlow.ts:2226` — `worldGenerationPresetFromLabels(densityLabels)`.
3. `gra/src/map/newGameMapDefaults.ts:234–240` — każdy tier wchodzi przez `densityTierFromLabel`.
4. `densityTierFromLabel` (newGameMapDefaults.ts:197–201) przed poprawką: `normQualityLabel('Dużo')` = `'duo'` ≠ `'duzo'` → zwraca `'medium'`.

Skutek przed poprawką: gracz w kreatorze, który wybrał „Dużo" dla surowców, rzek, pustyni, lasu lub rzeźby, dostawał tier `medium` (Normalnie) zamiast `high`. Dotyczy to 5 suwaków gęstości świata. Wpływ na mapę w żywej grze: NIE ZMIERZONO (nie uruchamiano partii w przeglądarce). Dotyczy też `?playtest=mapa` (playtestMapaSwiata.ts:53,56).

Uwaga: `isLargeMapMenuLabel` (`Duży`) nie ma wywołań poza definicją w `gra/src` (grep), więc jego usterka NIE ma wpływu na gracza w obecnym kodzie.

## Zmiana

- `gra/src/map/newGameMapDefaults.ts` (`normQualityLabel`, +4 linie): dodano `ż|ź → z`, `ś → s`, `ć → c`, `ń → n` przed usunięciem niealfanumerycznych znaków. Zero zmian w generatorze map, danych, balansie, progach ani innych plikach `gra/src`.
- `gra/tools/map-density-label-normalization-test.cjs` (nowy): bundluje PRAWDZIWY `newGameMapDefaults.ts` przez esbuild (bez regexu na źródle) i sprawdza wszystkie etykiety `DENSITY_MENU_LABELS`, `QUALITY_MENU_LABELS`, `isLargeMapMenuLabel('Duży'|'Ogromny'|'Mały'|'Standardowy')` oraz `worldGenerationPresetFromLabels` z etykietami „Dużo"/„Mało". Plik pomocniczy w `/tmp` jest usuwany po teście.

## Tabela etykieta → wynik (przed / po)

Źródło: uruchomienia testu na bazie (wynik 15 PASS / 5 FAIL) i po poprawce (20 PASS / 0 FAIL).

| Funkcja | Etykieta | Przed (baza) | Po (poprawka) | Oczekiwane |
|---|---|---|---|---|
| densityTierFromLabel | Mało | low | low | low |
| densityTierFromLabel | Normalnie | medium | medium | medium |
| densityTierFromLabel | **Dużo** | **medium (BŁĄD)** | **high** | high |
| qualityTierFromLabel | Niska | low | low | low |
| qualityTierFromLabel | Średnia | medium (przypadkowo poprawnie: „rednia" → fallthrough) | medium | medium |
| qualityTierFromLabel | Wysoka | high | high | high |
| isLargeMapMenuLabel | **Duży** | **false (BŁĄD)** | **true** | true |
| isLargeMapMenuLabel | Ogromny | true | true | true |
| isLargeMapMenuLabel | Mały | false | false | false |
| isLargeMapMenuLabel | Standardowy | false | false | false |
| worldGenerationPresetFromLabels | resources/forest/relief „Dużo" | medium (BŁĄD) | high | high |
| worldGenerationPresetFromLabels | rivers „Mało" | low | low | low |

## Test czerwony → zielony i mutacja

- Baza (przed zmianą): `map-density-label-normalization-test.cjs` → 15 PASS / 5 FAIL (czerwony).
- Po poprawce: 20 PASS / 0 FAIL (zielony).
- Mutacja (cofnięcie `ź→z`, zostawiony tylko `ż`): 15 PASS / 5 FAIL (czerwony) — test wykrywa regresję.
- Po mutacji plik przywrócony z kopii; końcowy stan zweryfikowany: 20 PASS / 0 FAIL.

Zapis o incydencie w worktree: podczas mutacji użyłem `git checkout --` na pliku źródłowym, co na chwilę cofnęło całą poprawkę (nie tylko mutację). Poprawkę ponownie nałożono i zweryfikowano zielony wynik przed dalszymi bramkami. Stan końcowy: `git diff` na `newGameMapDefaults.ts` = +4 linie.

## Przegląd miejsc mapowania etykiet (punkt 3 dispatchu)

- `normQualityLabel` (newGameMapDefaults.ts) — jedyny lokalny normalizator z usterką; obsługuje etykiety jakości, gęstości i wielkości. Naprawiony.
- `normPlMenuLabel` (`gra/src/util/norm-pl-label.ts`) — używany przez `typSwiataFromMenuLabel` (newGameMapDefaults.ts:57), `generator.ts:823`, `e-start-params-loader.ts:52`. Obsługuje `ł ó ą ę ż ź`, ale NIE `ś ć ń`. Aktualne etykiety tych wywołań (Kontynenty, Pangea, Wyspy, Ziemia, Malenki, Mały, Standardowy, Duży, Ogromny, Super Huge) nie zawierają `ś ć ń`, więc brak wpływu obecnie. Latentna luka — NIE naprawiana (poza allowlistą; plik wspólny dla wielu modułów). Do rozważenia osobno.
- Etykiety z `ui-params.json` zawierające `ś/ć/ń` w `opts` (np. „Średnia") obsługuje `normQualityLabel` po poprawce.

## Bramki

| Bramka | Wynik |
|---|---|
| `npx tsc --noEmit` (gra/) | exit 0, 0 linii wyjścia |
| logic-test.cjs | LOGIC OK (213/213) |
| tech-tree-test.cjs | 20 pass, 0 fail |
| research-test.cjs | PASSED 33 / FAILED 0 |
| unit-replace-test.cjs | WSZYSTKIE TESTY ZIELONE (21/21) |
| combat-test.cjs | COMBAT TEST: 6/6 pass |
| unit-power-test.cjs | 6 pass, 0 fail |
| river-density-test.cjs | 2 passed, 0 failed |
| wiki-rules-text-guard-test.cjs | 18 fraz PASS, 3 zakazane nieobecne PASS, 0 FAIL |
| newgame-defaults-test.cjs | 62 pass, 0 fail |
| map-density-label-normalization-test.cjs (nowy) | 20 PASS, 0 FAIL |
| world-density-test.cjs | 29 pass, **2 fail** — **przedistniejące**: identyczne 2 FAIL na bazie (`rzeki sum low=600 med=570 high=583`, `pustynia sum low=504 med=503 high=503`) po podmianie pliku na wersję bazową; nie wynika z tej zmiany |
| newgame-adv-apply-btn-test.cjs | **NIE ZMIERZONO** — błąd środowiskowy: brak przeglądarki Playwright (`Executable doesn't exist at /opt/pw-browsers/...chrome-headless-shell`); to nie jest asercja gry. Do powtórzenia po `npx playwright install` |
| map-continents-rivers-test.cjs | **NIE ZAKOŃCZONO** — przekroczony czas (>560 s, test długi); wynik NIE ZMIERZONO |

## Efekty uboczne w worktree (usunięte)

Testy `newgame-adv-apply-btn-test`/`world-density-test` nadpisały dwa śledzone pliki PNG w `dyspozycje/autobot/runs/R-WEB-NEWGAME-DEFAULTS-Q1/evidence/` (`krok4-ustawienia-domyslne.png`, `zaawansowane-domyslne.png`). Przywrócone `git checkout --` przed commitem, nie są w commicie.

## Pliki w commicie

- `gra/src/map/newGameMapDefaults.ts` (+4 linie)
- `gra/tools/map-density-label-normalization-test.cjs` (nowy)
- `dyspozycje/autobot/runs/R-WEB-MAP-DENSITY-LABEL-DUZO-NORMALIZATION-Q1/10-operator-claude.md` (ten raport)

Nie zmieniano: gen-helpers.ts, clusters.ts, rzek, danych (`gra/data`), progów istniejących testów, WERSJE.md, gra-robocza/, rust-port/. Brak `git add -A`. Brak deployu, brak push na main.

## BLOKADY

- newgame-adv-apply-btn-test: brak przeglądarki Playwright w środowisku (INFRA, nie błąd gry).
- map-continents-rivers-test: nie zakończył się w czasie (>560 s).
- world-density-test: 2 przedistniejące FAIL (rzeki/pustynia sumy), potwierdzone na bazie.
- Latentna luka `normPlMenuLabel` bez `ś ć ń` — poza allowlistą, nie naprawiana.

## RUNDY

1/5 (runda 1, PASS-WITH-NOTES).

## NASTĘPNY KROK

Evaluator (Sonnet): weryfikacja czerwony→zielony na bazie i po poprawce, weryfikacja mutacji, weryfikacja werdyktu wpływu na gracza (ścieżka newGameFlow.ts:2219–2226 → newGameMapDefaults.ts:197–240) oraz decyzja, czy world-density FAIL to przedistniejące. Po PASS: Final Control. Deploy/push tylko przez orkiestratora po zgodzie właściciela na FALĘ.

DEPLOY/PUSH: NIE WYKONANO

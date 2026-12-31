# 25 — Final Control, runda 4/10 — R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-I18N-PANELE-MONTAZ-20261231
GOAL: W grze EN zamontowany panel miasta nie pokazuje polskich tekstów (pomiar znacznikiem); teksty na kluczach; test PL/EN, mutacja, bramki zielone.
ZMIANY/COMMIT: badany stan 76b7c39a9faef783d81cb8ef6a23390323b5efae (gałąź claude-wip/d5-panel-miasta). merge-base z bazą 45642ad8c9acbe0afa4d58f06ee129507a2dde03 = baza (OK). Zakres diffu = allowlista: `locales/en/ui-city.ftl` (2 wartości EN), `locales/en/ui-city2.ftl` (1 wartość EN), `src-tauri/frontend-v2/src/main.cityPanel.test.mjs` (+121/−15), katalog runu (pliki 00, 10, 14, 18, 19, 20, 21, 22, 23). Poza allowlistą: brak. Zmiany w `gra/`: brak. Nie zmieniano kodu ani nie commitowano przez FC.
TESTY: patrz tabela K1 poniżej. `git diff --check` baza..HEAD: czysto.
BLOKADY: brak blokad technicznych. Uwagi do decyzji właściciela i luk pomiaru: patrz NASTĘPNY KROK.
RUNDY: 4/10
NASTĘPNY KROK: (1) uzupełnić w K1 spis zamontowanych paneli z plik:linia dla imperium, nauki i dyplomacji (w tej rundzie zmierzono tylko panel miasta i placeholder dyplomacji); (2) rozszerzyć pomiar EN o stan z budynkiem konwertera, żeby objąć `k01b-r-prod` (EN `Output:`); (3) decyzja właściciela o tłumaczeniu nazw z silnika (`Rzym`, `Wojownik`, `Zwiadowca`, `stolarnia`) pozostaje otwarta. Następnie kolejna bramka: Evaluator/Operator wg obiegu, nie integracja.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
Brak zarzutów do rozstrzygnięcia w tej rundzie. Brak odpowiedzi na zarzuty.

## Kryteria końca (K1) — pomiar na 76b7c39a9faef783d81cb8ef6a23390323b5efae

Kryteria z dispatchu (00-dispatch.md, wersja na gałęzi claude-wip/d5-panel-miasta, runda 2 dopisek; brak dopisków rund 3–4 w dispatchu).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: pomiar znacznikiem panelu miasta EN i PL, liczby i lista tekstów | `D5_DUMP_FILE=<scratchpad>/fc4-dump.json node --test --test-name-pattern=dump src/main.cityPanel.test.mjs` → pass 1. Wynik: PL 9 zakładek / 1183 tekstów; EN 9 zakładek / 1183 tekstów; podejrzanych wspólnych tekstów PL w EN po wyjątkach: 0 | spełnione (stan z jedną pozycją: CITY_WITH_UNITS, bez budynków z konwerterem, bez kolejki) |
| K1a-PRZED: pomiar sprzed zmian (liczby z rundy 1) | Nie powtórzono. Dump PRZED jest w katalogu runu i nie był czytany przez FC zgodnie z zakresem zadania | nie zmierzono ponownie (powód: zakres FC) |
| K1b: spis zamontowanych paneli (imperium, dyplomacja, nauka, miasto) z plik:linia | Miasto: `src/main.ts:365` `createCityPanelHost`, otwarcie `src/main.ts:325`. Dyplomacja: harness i18n `diplomacy-placeholder` = „NIE” (niezamontowany, podgląd bez haka). `src/main.ts:161`: „Other panels stay unmounted”. Imperium i nauka: w `src/main.ts` nie znaleziono montażu (grep po nazwach), ale spisu z plik:linia nie wykonano w pełni | niespełnione w części (imperium, nauka bez pełnego spisu plik:linia) |
| K2: teksty frontendu na kluczach (PL dosłownie z weba) | `npm run harness:i18n` → WYNIK: PASS; `brak w en: 0`; `brak w pl (bez data-*): 0`; `klucze użyte w src: 4547`. Klucze `k01b-r-prod` i `k07b-p2-prod` są w `k01b-r.ts:301` i `k07b-p2.ts:116,139` przez `t()`. Diff tej rundy nie zawiera zmian w `src/ui/` (kod był już na kluczach w bazie) | spełnione (stan bazy + harness) |
| K2: teksty silnika spisane z plik:linia dla właściciela | Opis w komentarzu `src/main.cityPanel.test.mjs` (blok nad `ENGINE_NAMES`): `Rzym` ← `rust-port/engine/data/city-names-pools.json:120`, `Wojownik` ← `units.json:3`, `Zwiadowca` ← `units.json:299`, `stolarnia` ← `buildings.json:3` | spełnione (plik:linia podane; decyzja właściciela otwarta) |
| K3: test PL/EN | `node --test src/main.cityPanel.test.mjs` → tests 28, pass 27, skipped 1 (dump bez D5_DUMP_FILE), fail 0. Test „the EN panel repeats no Polish text …” zielony | spełnione |
| K3: mutacja czerwieni | `npm run harness:i18n:mutate` → exit 0; mutacje M22, M24–M32 czerwone zgodnie z oczekiwaniem (M28/M29: przywrócone literały PL w produkcyjnym armyListHud, czerwone; M32: brak redraw panelu miasta, czerwone) | spełnione |
| K3: npm typecheck | `npm run typecheck` → exit 0 | spełnione |
| K3: npm check | `npm run check` → exit 0 (verify-port-completeness: wyjątków=1, bez_wpisu=0) | spełnione |
| K3: harness:i18n | `npm run harness:i18n` → WYNIK: PASS, exit 0 | spełnione |
| K3: harness:newgame | `npm run harness:newgame` → exit 0; oczekiwane 140, known_bug 6 (istniejące KNOWN_BUG_Q27), nieoczekiwane 0, nieaktualne 0 | spełnione |
| K3: node --test tools | każdy plik `find tools -name "*.test.mjs"` w src-tauri/frontend-v2: 30 z 30 pass; `tools/i18n/check-new-code-en.test.mjs`: pass 122, fail 0 | spełnione |
| K3: KOD-EN | `node tools/i18n/check-new-code-en.mjs --base 45642ad8c9acbe0afa4d58f06ee129507a2dde03` → 0 hit, 0 warning, 109 dodanych linii w 1 pliku, mode=error, exit 0 | spełnione |
| K3: git diff --check | `git diff --check 45642ad8… HEAD` → bez wyjścia | spełnione |

Nie zmierzono: Cargo (nie wymagany w tym temacie, zakaz natywnej aplikacji Tauri zachowany); K1a-PRZED (patrz tabela).

## Ustalenia

1. K1b niepełny: spis zamontowanych paneli imperium i nauki z plik:linia nie jest w tej rundzie zmierzony. Wymagane przed integracją: dopisać spis z plik:linia dla czterech paneli do raportu operatora (`src/main.ts` i importy).
2. Zakres testu EN nie obejmuje `k01b-r-prod` (EN `Output:`, PL `Prod.:`): renderowany tylko przy budynku z konwerterem (`src/ui/cityPanel/k01b-r.ts:301`). Test to sam przyznaje w komentarzu „SCOPE NOTE (round 4)”. Nie blokuje integracji tej rundy, bo zmiana jest zgodna z kluczem w locales i jest jawnie wypisana jako luka; do domknięcia w kolejnej rundzie.
3. Nazwy silnika (`Rzym`, `Wojownik`, `Zwiadowca`, `stolarnia`) są w EN po polsku. Udokumentowane jako otwarta decyzja właściciela, nie błąd tej rundy.

## Werdykt

PASS-WITH-NOTES. Bramki techniczne (typecheck, check, harness:i18n, harness:newgame, node --test tools, KOD-EN, diff --check, test PL/EN, mutacja) są zielone na badanym stanie. Pozostaje jedna realna luka w K1 (spis paneli imperium i nauki z plik:linia), dlatego defenseNeeded=true: obrona powinna ją uzupełnić przed kolejnym przeglądem FC.

# R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1 — raport Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES (runda 2: usterka FC r1 usunięta; teksty bez zmian względem r1)
DOMAIN: GAME (teksty dla gracza w poradniku i encyklopedii; zero zmian w logice gra/src i gra/data)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-FIXES-P1P2-Q1
GOAL: poprawić teksty dla gracza wskazane w audycie R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1 (P1: R08, R19; P2: R01, R02, R04, R07, R10, R14, R15, R17, R24, R27, R28), każdy zgodny z regułą w kodzie kandydata f6ba2c06b (origin/main dc4149b70).
BAZA: f6ba2c06b0731bad03494814077c2c5c17ae175f (detached worktree wf_bccdcdcc-a13-1).
ZMIANY/COMMIT: allowlista: docs/PORADNIK-GRACZA (17, 12, 10), docs/encyklopedia/pojecia/zaufanie.md, gra/src/data/wikiBundle.json (tylko regeneracja), gra/tools/wiki-rules-text-guard-test.cjs (nowy), katalog runu. SHA: patrz pole sha.
TESTY: sekcja 4 (surowe wyniki).
BLOKADY: brak blokad technicznych. Nieobjęte zmianą: R03, R16, R26, R29, R30 (NIE ZWERYFIKOWANO, sekcja 3). Część R14 dotycząca hintów UI (gra/src/ui/newGameFlow.ts:804, 1821-1822) wymaga zmiany poza allowlistą — NIE ZMIENIONO.
RUNDY: 1/5
NASTĘPNY KROK: przegląd Evaluatorem (zgodność tekstów z kodem wg sekcji 2); potem Final Control; hinty UI (R14) jako osobny temat z allowlistą gra/src/ui.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zmienione pliki

| Plik | Zmiana |
|---|---|
| docs/PORADNIK-GRACZA/17-zaawansowane.md | §100.1 (R08, R06): wyjątek ataku AI, komunikat blokady w trakcie bitwy i podsumowania; §100.2 (R28): wpis „Autozapis” zamiast „Status v1 — verify”; nowy §100.5 (R27): klawisz F w trybie testowym |
| docs/PORADNIK-GRACZA/12-dyplomacja.md | §75.2 (R14/R15): wzrost miast-państw bez premii cywilizacyjnych; §79.1 (R01/R02): limit wojen komputera, rozejm liczy się; §79.2 (R19): zerowe zaufanie 5 tur vs wojna 3–7 tur; §81.2 (R04): limit 2 sojuszy komputera |
| docs/PORADNIK-GRACZA/10-walka.md | nowy §61 (R17): komunikaty pełnego pola stolicy i opłaconego generała |
| docs/encyklopedia/pojecia/zaufanie.md | tabela sąsiedztwa (R24): wiersz „Długie sąsiedztwo bez paktu i sojuszu”; lista Minus (R19): zerowe zaufanie 5 tur |
| gra/src/data/wikiBundle.json | zregenerowany WYŁĄCZNIE skryptem `node gra/tools/bundle-wiki-for-game.cjs` (diff: 1 linia, JSON jednoliniowy) |
| gra/tools/wiki-rules-text-guard-test.cjs | NOWY strażnik (sekcja 4) |

## 2. Pozycje: reguła z kodu (ścieżka:linia, kandydat f6ba2c06b) → tekst przed → po

- **R08 (P1)** — reguła: `gra/src/main.ts:43302-43303` `isSaveBlockedByAiAttackWindow` (aiTurnAwaitingBattle || aiCmdResume), blokada zapisu w oknie ataku AI `main.ts:43335`. Przed: „Na ekranie przed bitwą … możesz użyć szybkiego zapisu” bez wyjątku. Po: dopisany wyjątek — gdy to komputer zaatakował i tura AI czeka na rozstrzygnięcie bitwy, zapis jest zablokowany; komunikat „Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy”.
- **R19 (P1)** — reguła: `gra/data/diplomacy-zero-trust-params.json` (`zeroZaufaniaProgTur: 5`, `zeroZaufaniaAktywna: true`) i `gra/src/game/diplomacy-zero-trust.ts` (licznik zaufania ≤0; zrywane handel i NAP; sojusz i pokój nietknięte). Osobny hamulec wojny 3–7 tur: `docs/encyklopedia/pojecia/wypowiedzenie-wojny.md:79`. Przed: brak tekstu. Po (12 §79.2 i zaufanie.md, Minus): „gdy zaufanie … wynosi 0 przez 5 kolejnych tur, komputer zrywa z tobą umowę handlową i pakt o nieagresji; sojusz i pokój zostają. Osobno … wojna po 3–7 turach”. Dwa liczniki opisane osobno.
- **R01 / R02 (P2)** — reguła: `gra/data/diplomacy-war-limit-params.json` (`limitWojenAktywny: true`, `maxWojenEpoki: 1`, `maxWojenNaturalnych: 1`, osobno napastnik i obrońca); `gra/src/game/diplomacy-war-limit.ts:75-77` `isWarForLimit` (rozejm liczy się); limit dotyczy AI (rejestr #279). Wojna epoki = wymuszona przez epokę, od tury 40 (`wypowiedzenie-wojny.md:48`). Przed: brak tekstu. Po (12 §79.1): „komputer prowadzi naraz najwyżej 1 wojnę wymuszoną przez epokę … i najwyżej 1 zwykłą (naturalną) wojnę … Rozejm liczy się do limitu … twoje wypowiedzenie wojny nie jest limitowane.”
- **R04 (P2)** — reguła: `gra/data/ai-ai-treaty-params.json` `maxSojuszyNaCywilizacje: 2`, `gra/src/game/ai-ai-alliance-limit.ts:43-70`. Przed: brak tekstu. Po (12 §81.2): „komputer może mieć najwyżej 2 sojusze z innymi komputerami naraz.”
- **R07 (P2)** — reguła i komunikat: `gra/src/main.ts:43303` / `43335` (`AI_ATTACK_SAVE_NOTE`). Po: cytat komunikatu w 17 §100.1.
- **R10 (P2)** — reguła: `gra/src/main.ts:43277-43278` `isSaveBlockedByBattle` = scena bitwy lub `isPostBattleSummaryOpen()`; komunikat „Zapis niedostępny w trakcie bitwy” (`main.ts:43281`). Po: 17 §100.1 — zapis niedostępny w trakcie bitwy, także na ekranie podsumowania.
- **R14 / R15 (P2)** — reguła: `gra/src/game/population-growth-v85.ts:159-165` `growthCivMapForSameTypeRivals` (wzrost i limit ludności bez premii dla miasta-państwa tej samej cywilizacji co gracz; wartości neutralne, decyzja Q52=A, FALA 956). Po (12 §75.2): „miasto-państwo, którego cywilizacja jest taka sama jak twoja, rośnie i ma limit ludności bez premii cywilizacyjnych (wartości neutralne).” Hinty UI (`newGameFlow.ts:804` opis „Łatwy”; hint miast-państw `newGameFlow.ts:1821-1822`) NIE zmienione — poza allowlistą (gra/src/ui).
- **R17 (P2)** — reguła: `gra/src/game/generals.ts:174` (`generalStackFullReason`), `:184` (`generalStackWarningToast`), `generalStackWaitNote`. Po (10 §61): trzy komunikaty z warunkami (zakup odrzucany przed opłatą; czekanie na miejsce; ostrzeżenie przy co najwyżej jednym wolnym miejscu).
- **R24 (P2)** — reguła: `gra/src/game/diplomacy-harder.ts:56-64` `napieciePenaltyZaTure` (floor(tenure/10) × 1), `:109-117` `karaGranicaZNapieciem` (suma z karą za epokę, cap −6; działa tylko gdy kara bazowa < 0, czyli poza karencją), `gra/data/diplomacy-harder-params.json` (`granicaOkresTur: 10`, `granicaPrzyrost: 1`, `granicaMax: 6`), `main.ts:25151`. Po (zaufanie.md, wiersz tabeli): „Długie sąsiedztwo bez paktu i sojuszu: −1 za każde pełne 10 tur; łącznie z karą za epokę nie więcej niż −6; w karencji wstrzymane.” Propozycja rundy 1 („kara rośnie o 1 co 10 tur, najwyżej do −6”) doprecyzowana o łączny cap i karencję.
- **R27 (P2)** — reguła: `gra/src/game/fog-reveal-key-f.ts:28` (`isFogRevealKeyFActive`: klawisz działa tylko przy true), opcja `gra/src/ui/newGameFlow.ts:188` (`fogRevealKeyFEnabled`, domyślnie wyłączona). Po (17 §100.5): opcja „Odkrywanie mapy klawiszem F (tryb testowy)”, domyślnie wyłączona; klawisz F przełącza mgłę wojny.
- **R28 (P2)** — reguła: autozapis co turę domyślnie (`gra/src/main.ts:44240-44241` `turn % getAutosaveFrequency() === 0`, `getAutosaveFrequency` domyślnie 1, `main.ts:43439-43444`), częstotliwość zmienialna w ustawieniach (`main.ts:29453`), rotacja 10 slotów (`gra/src/game/fsa-autosave.ts:126`). Przed: „Status v1 — verify w buildzie”. Po: „Co **1** turę (domyślnie); częstotliwość zmienisz w ustawieniach gry. Zachowanych jest **10** ostatnich autozapisów”. Propozycja rundy 1 („Według ustawień gry”) nie użyta — wycofana w 30-obrona.
- **R06 (P3, zakres dodany)** — reguła: `gra/src/main.ts:43277-43278` blokada bezwarunkowa; wiki mówiło „zwykle nie jest dostępny”. Poprawione przy przepisywaniu akapitu R08 (17 §100.1).

## 3. Pozycje NIE ZMIENIONE

- R03 (wojna wymuszona z ochrony rebeliantów): `gra/src/main.ts:26610-26618` to gałąź dołączania sojusznika, nie ochrony rebeliantów. Ścieżki rebeli nie wskazano w jednym odczycie — NIE ZWERYFIKOWANO (kandydat do osobnej rundy).
- R16 (opis wzrostu w panelu imperium): NIE ZWERYFIKOWANO.
- R26 (nazwy terenów #201): NIE ZWERYFIKOWANO.
- R29 (zdanie „Slot quick zwykle nadpisuje” w 17 §100.1): NIE ZWERYFIKOWANO — zdanie celowo nietknięte.
- R30 (komunikat przy podsumowaniu bitwy): NIE ZWERYFIKOWANO w tej rundzie.
- R12, R13, R18, R23, R25: poza zakresem P1/P2 — bez zmian.
- R11 (wczytanie działa zawsze): bez zmian.

## 4. Testy (surowe wyniki)

- Przed zmianą (nowy strażnik na bazowym bundlu f6ba2c06b): `RED: 19 FAIL` (nowe frazy nieobecne; 2 zakazane obecne).
- `node gra/tools/wiki-rules-text-guard-test.cjs` po zmianie: `GREEN: wiki-rules-text-guard-test: 17 fraz PASS, 2 zakazanych nieobecnych PASS, 0 FAIL` (exit 0).
- civpedia-glod-karencja-tekst-guard-test: `GREEN … 8 PASS, 0 FAIL`.
- civpedia-okno-laski-zapis-tekst-guard-test: `GREEN … 10 PASS, 0 FAIL`.
- polish-language-audit-q1-guard-test (po `npm ci --ignore-scripts` w gra/): `7623 ok, 0 fail`; `(runda 2, UI): 5456 ok, 0 fail`.
- diplo-trust-war-n6-cleanup-test: `17 pass / 0 fail`.
- tsc --noEmit: exit 0.
- Bramki referencyjne: logic-test `LOGIC OK (213/213)`; tech-tree-test `20 pass, 0 fail`; research-test `ALL GREEN`; unit-replace-test `WSZYSTKIE TESTY ZIELONE (21/21)`; combat-test `All sanity checks passed.`; unit-power-test `6 pass, 0 fail`.
- Bundle spójny ze źródłami: `node gra/tools/bundle-wiki-for-game.cjs` na bazie daje zero różnic (deterministyczny); po zmianie `git diff --stat` pokazuje tylko `gra/src/data/wikiBundle.json` (1 linia).
- `git diff --check`: czysto.
- Pomiary w grze: NIE WYKONANO (zmiana tekstowa, bez zmian reguł; żaden pomiar nie był potrzebny, więc zasada poziomu maksymalnego nie miała zastosowania).

## 5. Uwagi dla orkiestratora

- Zero zmian w logice gra/src i gra/data; jedyna zmiana w gra/src to regeneracja wikiBundle.json.
- Teksty opisują stan z dc4149b70 / f6ba2c06b. Zmiany w toku (Q57 zbiórka generała, Q55/Q56 rzeki, Q58 zerowe zaufanie w zapisie, Q60 garnizon) NIE są opisane jako obowiązujące.
- Poza tym tematem (wymaga allowlisty gra/src/ui): hinty „Trudność miast-państw” i opis „Łatwy” (newGameFlow.ts:804, 1821-1822) — część R14.
- Commit zwykłą ścieżką podpisu; nie użyto --no-gpg-sign.

## 6. RUNDA 2/5 — usterka FC r1 (strażnik czerwony na kandydacie 0675cdcd2)

- Przyczyna: strażnik `gra/tools/wiki-rules-text-guard-test.cjs` wymagał starej frazy R04 „najwyżej **2** sojusze z innymi komputerami”; obrona zmieniła tekst na „najwyżej **2** sojusze naraz z innymi stronami” (limit liczy też sojusz z graczem; miasta-państwa poza limitem), zgodnie z `docs/PORADNIK-GRACZA/12-dyplomacja.md:358` i bundlem.
- Zmiana: jedna fraza w strażniku (pozycja R04 w WYMAGANE) oraz komentarz nagłówkowy (R04). Pozostałe 16 fraz i 2 zakazane bez zmian.
- Commit z poprawką strażnika: `5485e392b652663eee8168a22e9d8ef27ec39bd2` (na bazie 0675cdcd2; tylko `gra/tools/wiki-rules-text-guard-test.cjs`, 2 linie). Podpis zwykłą ścieżką; nie użyto --no-gpg-sign.

### Surowe wyniki r2 (po `npm ci --ignore-scripts` w gra/, exit 0)

- Strażnik na kandydacie z poprawką: `GREEN: wiki-rules-text-guard-test: 17 fraz PASS, 2 zakazanych nieobecnych PASS, 0 FAIL` (exit 0).
- Strażnik RED na bazie f6ba2c06b (bundle z `git show f6ba2c06b:gra/src/data/wikiBundle.json`, podany jako argument): `RED: 19 FAIL` (exit 1).
- civpedia-glod-karencja-tekst-guard-test: `GREEN: … 8 PASS, 0 FAIL`.
- civpedia-okno-laski-zapis-tekst-guard-test: `GREEN: … 10 PASS, 0 FAIL`.
- polish-language-audit-q1-guard-test: `(runda 2, UI): 5456 ok, 0 fail`; `7623 ok, 0 fail`.
- diplo-trust-war-n6-cleanup-test: `17 pass / 0 fail`.
- tsc --noEmit: exit 0.
- logic-test: `LOGIC OK (213/213)`; tech-tree-test: `20 pass, 0 fail`; research-test: `PASSED: 33 / FAILED: 0 / TOTAL: 33`; unit-replace-test: `(21/21)`; combat-test: `COMBAT TEST: 6/6 pass`; unit-power-test: `6 pass, 0 fail`.
- Bundle vs źródła: `node gra/tools/bundle-wiki-for-game.cjs --output <plik tymczasowy>` (bez zapisu do repo) + `cmp` z `gra/src/data/wikiBundle.json`: IDENTICAL.

### Stan blokad i pozycji

- Pozycje R03, R16, R26, R29, R30 nadal NIE ZWERYFIKOWANO (bez zmian względem r1, sekcja 3).
- Hinty UI R14 (`gra/src/ui/newGameFlow.ts:804, 1821-1822`) poza allowlistą — nadal NIE ZMIENIONO.

RUNDY: 2/5
NASTĘPNY KROK: przegląd Final Control (strażnik zielony na 5485e392b, czerwony na bazie f6ba2c06b, bundle IDENTICAL).
DEPLOY/PUSH: NIE WYKONANO

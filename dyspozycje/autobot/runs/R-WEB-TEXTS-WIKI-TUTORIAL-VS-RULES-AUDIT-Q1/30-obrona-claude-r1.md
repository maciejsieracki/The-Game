# R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (audyt tekstów; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1
GOAL: lista rozbieżności tekstów dla gracza (wiki/Civpedia, samouczek, podpowiedzi, komunikaty) z regułami w kodzie; kryterium: co najmniej 25 pozycji z cytatem, regułą z kodu i werdyktem.
BAZA: kandydat c289cefe5 (origin/main dc4149b70), worktree detached.
ZMIANY-COMMIT: tylko ten plik (dyspozycje/autobot/runs/R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1/30-obrona-claude.md).
TESTY: uruchomiono testy strażnicze tekstu (patrz sekcja 4); zmian w grze nie ma, więc pomiary live nie były potrzebne.
RUNDY: 2/5

## 1. Odpowiedź na zarzuty Evaluatora

| Nr | Decyzja | Dowód / uzasadnienie |
|---|---|---|
| 1 | PRZYJMUJĘ | Tabela przepisana; teraz 25 z 30 pozycji ma werdykt rozstrzygnięty z cytatem i regułą. Pozostałe 5 (R03, R16, R26, R29, R30) oznaczono NIE ZWERYFIKOWANO bez udawania rozstrzygnięcia. |
| 2 | PRZYJMUJĘ | `gra/src/game/diplomacy-war-limit.ts:75-77`: para liczy się w limicie wojen także w rozejmie ("Rozejm to pauza tej samej wojny"). Wiki: `limit wojen` = 0 trafień (`gra/src/data/wikiBundle.json`). Werdykt R02: reguła POTWIERDZONA, tekst BRAK TEKSTU. |
| 3 | PRZYJMUJĘ | `gra/src/main.ts:26610-26618` to gałąź dołączania sojusznika do wojny (`warLimitAllowsDeclaration`), a nie wojna wymuszona z ochrony rebeliantów. Reguły dla rebeliantów nie wskazano. R03: NIE ZWERYFIKOWANO. |
| 4 | PRZYJMUJĘ | Wiki ma hasło Zaufanie z karą epokową: `Sąsiedztwo granicą, Kamień | −3`, `Brąz | −4` (8 trafień w bundlu, "wstrzymane w karencji po pokoju lub rozejmie"). Brakuje składnika `−floor(tenure/10)` z sufitem −6 (`gra/src/game/diplomacy-harder.ts:56-64`). R24: ROZBIEŻNE (patrz sekcja 3). |
| 5 | PRZYJMUJĘ | Istnieje hasło `docs/encyklopedia/pojecia/wypowiedzenie-wojny.md:79` (sekcja "Hamulec zerowego Zaufania"): licznik 3–7 tur (`clamp(round(8 − 0,5 × dip_prog_wojny), 3, 7)`) prowadzi do WOJNY. Odrębny mechanizm: `gra/data/diplomacy-zero-trust-params.json` (`zeroZaufaniaProgTur: 5`, `zeroZaufaniaAktywna: true`) zrywa UMOWĘ HANDLOWĄ i NAP, nie sojusz ani pokój. Obie liczby mają być opisane jako dwa różne liczniki (sekcja 3, R19). |
| 6 | PRZYJMUJĘ | `gra/src/ui/newGameFlow.ts:804` to opis GŁÓWNEJ trudności "Łatwy" (`applyDifficultyTooltipContent`), nie miast-państw. Selektor miast-państw to `cityStateDifficulty` (`newGameFlow.ts:1821-1822`): opcje `['Łatwy','Normalny','Trudny','Wyłączone']`. Maksimum = "Trudny" (indeks 2; "Wyłączone" to wyłączenie generacji, nie poziom). Wiersz 282 to komentarz. Pomiar wzrostu na "Trudny" NIE ZMIERZONO. |
| 7 | PRZYJMUJĘ | `gra/data/diplomacy-war-peace-params.json:95`: `wypowiedzenieZaufanie.progZaufaniaWojny: 30`; wiki `docs/encyklopedia/174*` mówi "poniżej 30". R22: ZGODNE. |
| 8 | PRZYJMUJĘ | Wiki jest sprzeczna: `docs/PORADNIK-GRACZA/17-zaawansowane.md:25` "Autosave co X tur — Status v1 — verify w buildzie", a bundle w innym miejscu ma "Autosave co **1** turę" (6 trafień). Proponowane "Według ustawień gry" wycofuję (brak oparcia w regule). R28: ROZBIEŻNE; częstotliwość NIE ZWERYFIKOWANO. |
| 9 | PRZYJMUJĘ | Testy strażnicze uruchomiono (sekcja 4). R06 zmieniono na ROZBIEŻNE (doprecyzowanie); wiki mówi "zwykle nie jest dostępny", a kod blokuje zawsze (`gra/src/main.ts:43277-43278`: `isBattleSceneOpen() || isPostBattleSummaryOpen()`). |

## 2. Tabela końcowa (30 pozycji)

Werdykty: ZGODNE / ROZBIEŻNE / BRAK TEKSTU / NIE ZWERYFIKOWANO. "Wiki" = `gra/src/data/wikiBundle.json` (liczba trafień wyszukiwania w bundlu; zerowe trafienia w `docs/` potwierdzono osobno dla R01, R07, R10, R13, R27).

| ID | Opis | Dowód (ścieżka:linia / wynik wyszukiwania) | Werdykt | Prio |
|---|---|---|---|---|
| R01 | limit wojen AI — brak tekstu | wiki `limit wojen` = 0; `gra/data/diplomacy-war-limit-params.json` `limitWojenAktywny: true` | BRAK TEKSTU | P2 |
| R02 | rozejm liczy się do limitu | `diplomacy-war-limit.ts:75-77`; wiki `limit wojen` = 0 | reguła POTWIERDZONA, BRAK TEKSTU | P2 |
| R03 | wojna wymuszona z ochrony rebeliantów | `main.ts:26610-26618` = inna gałąź (sojusznik) | NIE ZWERYFIKOWANO | P3 |
| R04 | limit 2 sojuszy AI↔AI — brak tekstu | `gra/data/ai-ai-treaty-params.json:12` `maxSojuszyNaCywilizacje: 2`; wiki bez hasła o limicie sojuszy (wyszukiwanie z rundy 1) | BRAK TEKSTU | P2 |
| R05 | komunikat blokady w bitwie | `main.ts:43281` "Zapis niedostępny w trakcie bitwy" = kod | ZGODNE | — |
| R06 | wiki: zapis w bitwie | `17-zaawansowane.md:16` "zwykle nie jest dostępny"; kod `main.ts:43277-43278` blokuje zawsze | ROZBIEŻNE (doprecyzowanie: "zwykle" błędne) | P3 |
| R07 | komunikat blokady w oknie ataku AI — brak w wiki | `main.ts:43305` (komunikat w kodzie); wiki `zapis.{0,30}atak` = 0 | BRAK TEKSTU | P2 |
| R08 | wiki: zapis przed bitwą | `17-zaawansowane.md:14` "Na ekranie przed bitwą … możesz użyć szybkiego zapisu" bez wyjątku dla ataku AI | ROZBIEŻNE | P1 |
| R09 | blokada przed pierwszą stolicą | wiki "Zapis niedostępny przed założeniem pierwszego miasta" (2 trafienia); `main.ts:43290-43296` `isSaveBlockedByFirstCity` | ZGODNE | — |
| R10 | blokada po podsumowaniu bitwy — brak w wiki | `main.ts:43278` `isPostBattleSummaryOpen()`; wiki `podsumowani…zapis` = 0 | BRAK TEKSTU | P2 |
| R11 | "Wczytanie zapisu działa zawsze" | wiki: "Wczytanie zapisu działa zawsze" (bundle, 4 trafienia); kod: `isSaveBlocked*` użyte tylko w zapisie (`main.ts:29239-29273`, `43277-43302`), brak bramki przy wczytaniu | ZGODNE w kodzie (nie zmierzono na żywo) | P3 |
| R12 | tooltip "Korzystaj z zapasów" | `empireDetailPanel.ts:278`; kod zgodny (cytat z rundy 1) | ZGODNE (brak doprecyzowania o Auto-Żywieniu) | P3 |
| R13 | etykieta "Korzystaj z zapasów" — brak w wiki | wiki `Korzystaj z zapas` = 0 | BRAK TEKSTU | P3 |
| R14 | opis trudności miast-państw | błędny cytat w rundzie 1 (`newGameFlow.ts:804` to "Łatwy" głównej trudności). Opis miast-państw `newGameFlow.ts:1821-1822` nie wspomina wzrostu; wzrost miast-państw jest neutralny (`population-growth-v85.ts:159-165`, FALA 956). | ROZBIEŻNE (brak wzmianki o wzroście, błędny cytat); pomiar na "Trudny" NIE ZMIERZONO | P2 |
| R15 | wiki: wzrost miast-państw | wiki `miast-pa…(wzrost|rośnie)` = 0; kod `population-growth-v85.ts:159-165` (`growthCivMapForSameTypeRivals`: wartości neutralne) | BRAK TEKSTU | P2 |
| R16 | opis wzrostu w panelu imperium | `empireDetailPanel.ts:3465` tekst zweryfikowany; zgodności z kodem wzrostu nie porównano | NIE ZWERYFIKOWANO | P3 |
| R17 | komunikat pełnego stosu wodza — brak w wiki | `generals.ts:174,184` (komunikaty w kodzie); wiki `pełn… stos` / `pole stolicy` = 0 | BRAK TEKSTU | P2 |
| R18 | komunikat limitu stosu bitwy | `army-stack-limit.ts:222`; wiki `limit bitwy` = 0 | BRAK TEKSTU (określenie niejasne) | P3 |
| R19 | zerowe zaufanie — zerwanie umowy handlowej i NAP po 5 turach | `gra/data/diplomacy-zero-trust-params.json` (`zeroZaufaniaProgTur: 5`, `zeroZaufaniaAktywna: true`, `_opis`: handel i NAP); wiki: brak hasła o zrywaniu po 5 turach (wyszukiwanie `zrywa…` daje szum, bez tej reguły). Osobny hamulec wojny 3–7 tur: `wypowiedzenie-wojny.md:79`. | BRAK TEKSTU (dla zerwania umów) | P1 |
| R20 | rozejm ustawia zaufanie na 10 | `gra/data/diplomacy.json:31` `rozejm_zaufanie_ustawienie: 10`; wiki `112*` ten sam tekst (rundy 1) | ZGODNE | — |
| R21 | pokój ustawia zaufanie na 20 | `gra/data/diplomacy.json:32` `pokoj_zaufanie_ustawienie: 20`; wiki `112*` | ZGODNE | — |
| R22 | AI wypowiada wojnę przy zaufaniu < 30 | `gra/data/diplomacy-war-peace-params.json:95` `progZaufaniaWojny: 30`; wiki `174*` "poniżej 30" | ZGODNE | — |
| R23 | tooltip rozejmu "wojna wraca bez kary" | `gra/src/ui/diplomacyTradeBasket.ts:863`; kod `diplomacy-peace-lock.ts:64` ("po wygaśnięciu wojna WRACA bez kary Wiarygodności") | ZGODNE | P3 |
| R24 | kara graniczna sąsiedztwa | wiki ma hasło Zaufanie z karą epokową −3/−4/−5 (8 trafień); brak składnika `−floor(tenure/10)` (`diplomacy-harder.ts:56-64`, sufit −6, `granicaMax`) | ROZBIEŻNE (brakujący składnik); czy składnik wstrzymuje się w karencji NIE ZWERYFIKOWANO | P2 |
| R25 | "×0" przy soli i koniach | `diplomacy-goods.ts:88-90` ("brak/zero w magazynie = `ilosc: 0` (widoczne „×0”)"); wiki bez wyjaśnienia tej etykiety | ROZBIEŻNE (kosmetyczne) | P3 |
| R26 | nazwy terenów (#201) | nie zbadano | NIE ZWERYFIKOWANO | P3 |
| R27 | klawisz F (tryb testowy) — brak w wiki | `fog-reveal-key-f.ts:28`; `newGameFlow.ts:188` (opcja, domyślnie wyłączona); wiki i `docs/` `klawisz F` = 0 | BRAK TEKSTU | P2 |
| R28 | wiki: wpis techniczny w tabeli zapisu | `17-zaawansowane.md:25` "Status v1 — verify w buildzie" sprzeczne z bundlem "Autosave co 1 turę" | ROZBIEŻNE; częstotliwość NIE ZWERYFIKOWANO | P2 |
| R29 | "Slot quick zwykle nadpisuje" | `17-zaawansowane.md:14`; brak zlokalizowanej reguły slotu quick | NIE ZWERYFIKOWANO | P3 |
| R30 | komunikat przy podsumowaniu bitwy | rejestr #284 (BATSAVEMSG) zamknięty w innej rundzie; nie ponownie zweryfikowano w tej rundzie | NIE ZWERYFIKOWANO | P3 |

Rozstrzygniętych: 25 z 30 (R01, R02, R04–R15, R17–R25, R27, R28). NIE ZWERYFIKOWANO: R03, R16, R26, R29, R30.

## 3. Poprawione propozycje tekstów

- R19 (hasło Zaufanie + wypowiedzenie wojny): "Gdy zaufanie do nacji wynosi 0 przez 5 kolejnych tur, komputer zrywa z tobą umowę handlową i pakt o nieagresji; sojusz i pokój zostają. Osobno przy zerowym zaufaniu komputer może wypowiedzieć wojnę po 3–7 turach, zależnie od profilu cywilizacji." (Źródła: `diplomacy-zero-trust-params.json`, `wypowiedzenie-wojny.md:79`. Oba liczniki opisane osobno, bez sprzeczności 5 vs 3–7.)
- R24 (hasło Zaufanie): dopisać do istniejącej tabeli karę dodatkową: "Po każdych 10 turach sąsiedztwa bez paktu lub sojuszu kara rośnie o 1, najwyżej do −6." Do uzgodnienia przed publikacją: czy ten składnik wstrzymuje się w karencji (NIE ZWERYFIKOWANO).
- R28: propozycja z rundy 1 ("Według ustawień gry") WYCOFANA. Zamiast tego usunąć wpis "Status v1 — verify w buildzie" i ujednolicić częstotliwość autozapisu z resztą wiki po potwierdzeniu w kodzie (NIE ZWERYFIKOWANO).
- R08, R27, R04/R01: teksty z rundy 1 bez zmian (wartości R04 i R01 do potwierdzenia przy publikacji).

## 4. Testy strażnicze (uruchomione w tej rundzie, worktree c289cefe5)

- `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs`: GREEN, 8 PASS, 0 FAIL.
- `gra/tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs`: GREEN, 10 PASS, 0 FAIL.
- `gra/tools/polish-language-audit-q1-guard-test.cjs`: 7597 ok, 1 fail. Jedyna porażka: `odmiana (esbuild)`: "Cannot find module 'esbuild'". Przyczyna ŚRODOWISKOWA (brak `gra/node_modules` w worktree), nie treść tekstu. Nie instalowano zależności.
- `gra/tools/diplo-trust-war-n6-cleanup-test.cjs`: NIE URUCHOMIONO. Błąd startu: "Cannot find module '.../gra/node_modules/esbuild'" (ŚRODOWISKO, jak wyżej).
- Strażnik dla tekstów blokady zapisu (rekomendacja rundy 1) nie istnieje; NIE ZWERYFIKOWANO zakresu.

## 5. Uwagi dla orkiestratora

- Poziom maksymalny: testy tekstu nie zależą od suwaków. Pomiar R14 wymaga "Trudny" dla miast-państw (NIE ZMIERZONO).
- Nie zmieniano kodu gry ani danych; nie uruchamiano `npm run build`; nie użyto `git add -A`.
- Dla środowiska: testy esbuild wymagają `npm install` w `gra/`; orkiestrator decyduje, czy to zrobić.

NASTĘPNY KROK: przegląd rundy 2 przez Evaluatora (pozostałe NIE ZWERYFIKOWANO: R03, R16, R26, R29, R30); potem temat poprawek tekstów P1 (R08, R19) i P2.
DEPLOY/PUSH: NIE WYKONANO

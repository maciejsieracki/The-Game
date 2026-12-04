# R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (audyt tekstów; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1
GOAL: lista rozbieżności między tekstami dla gracza (Civpedia/wiki, samouczek, podpowiedzi, komunikaty) a regułami w kodzie dla mechanik z fal 950–958 i kluczowych liczb; z priorytetami i proponowanymi tekstami.
BAZA: origin/main dc4149b7037d5f6e1d639f82aeb4b228c5def46c (FALA 958), worktree detached.
ZMIANY-COMMIT: tylko ten raport (dyspozycje/autobot/runs/R-WEB-TEXTS-WIKI-TUTORIAL-VS-RULES-AUDIT-Q1/10-operator-claude.md).
TESTY: NIE URUCHAMIANO (audyt czytany ze źródeł; brak zmian kodu, brak pomiarów live). Wszystkie cytaty i numery linii odczytane z plików w tym worktree na dc4149b70.
RUNDY: 1/5

## 1. Inwentarz tekstów dla gracza

| Rodzaj tekstu | Gdzie żyje (ścieżka) | Uwagi |
|---|---|---|
| Civpedia / wiki (dane) | `gra/src/data/wikiBundle.json` (generowany przez `gra/tools/bundle-wiki-for-game.cjs` z `docs/PORADNIK-GRACZA/*.md` i `docs/encyklopedia/**`) | Źródło do edycji: pliki `.md` w `docs/`, potem regeneracja bundla. |
| Samouczek / civ-intro | `gra/data/civ-intro-texts.json`, `gra/src/game/` (teksty intro) | Nie zbadano w tej rundzie szczegółowo; brak samodzielnego pliku „samouczek” w `src/ui`. |
| Podpowiedzi i komunikaty blokad zapisu | `gra/src/main.ts` ok. 43270–43310 (`notifySaveBlockedBy*`, `AI_ATTACK_SAVE_NOTE`) | Komunikaty w kodzie, nie w JSON. |
| Podgląd notatki przed bitwą | `gra/src/ui/preBattle.ts` (`saveBlockedNote`, pb-note) | |
| Panel dyplomacji i koszyk | `gra/src/ui/diplomacyTradeBasket.ts` (tooltipy rozejmu, ok. 860–870), `gra/src/ui/diplomacyAudience.ts` | |
| Panel imperium (Auto-Żywienie, Korzystaj z zapasów) | `gra/src/ui/empireDetailPanel.ts` ok. 270–300, 3465 | |
| Generał i stos | `gra/src/game/generals.ts` ok. 165–186; `gra/src/game/army-stack-limit.ts` ok. 221–223 | Teksty toastów i notatek. |
| Opcje nowej gry | `gra/src/ui/newGameFlow.ts` (opis trudności ok. 804, 1913; komentarz opcji F ok. 188) | |
| Mgła / klawisz F | `gra/src/game/fog-reveal-key-f.ts`, `gra/src/main.ts` 10989, 43073, 51428 | |
| Nazwy terenów i ×0 przy surowcach | `gra/src/game/diplomacy-goods.ts` ok. 84–96 | |

Bezpieczna edycja (do użycia w temacie poprawek, NIE uruchomione tutaj): tekst wiki edytować w `docs/PORADNIK-GRACZA/*.md` lub `docs/encyklopedia/**`, a następnie wygenerować bundle skryptem `node gra/tools/bundle-wiki-for-game.cjs` (nie `npm run build`, nie `export-data`). Teksty UI — bezpośrednio w `gra/src/ui/*.ts` lub `gra/src/main.ts`.

Testy strażnicze istniejące w repo (do wskazania w poprawkach):
- `gra/tools/polish-language-audit-q1-guard-test.cjs` — pilnuje fraz w źródłach i w `wikiBundle.json`.
- `gra/tools/diplo-trust-war-n6-cleanup-test.cjs` — sprawdza, że tekst jest w bundlu Civpedii.
- `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` oraz `gra/tools/civpedia-okno-laski-zapis-tekst-guard-test.cjs` — wzorce strażników tekstu Civpedii (do rozszerzenia o zapis i zero zaufania).

## 2. Tabela rozbieżności (30 pozycji)

Werdykty: ZGODNE / ROZBIEŻNE / BRAK TEKSTU / NIE ZWERYFIKOWANO (w tej rundzie nie sprawdzono w kodzie lub nie zmierzono).

| ID | Obszar | Tekst gracza (dosłownie, ścieżka:linia) | Reguła w kodzie (ścieżka:linia) | Werdykt | Prio |
|---|---|---|---|---|---|
| R01 | (a) limit wojen AI | Wiki: brak hasła o limicie wojen (przeszukano cały bundle) | `gra/data/diplomacy-war-limit-params.json`: `limitWojenAktywny=true`, `maxWojenEpoki=1`, `maxWojenNaturalnych=1`; `gra/src/main.ts:26455` (tylko `console.debug`) | BRAK TEKSTU | P2 |
| R02 | (a) rozejm liczy się do limitu | Brak tekstu | NIE SPRAWDZONO w tej rundzie | NIE ZWERYFIKOWANO | P3 |
| R03 | (a) wojna wymuszona z ochrony rebeliantów respektuje limit | Brak tekstu w wiki | Wg rejestru #269 (WARRESPECT) zamknięte; `gra/src/main.ts:26615` dotyczy innego przypadku (dołączenie sojusznika) — NIE ZWERYFIKOWANO w tej rundzie | NIE ZWERYFIKOWANO + BRAK TEKSTU | P3 |
| R04 | (a) limit 2 sojuszy AI↔AI | Brak w wiki (przeszukano „sojusz” + „2/dwa/limit”) | `gra/data/ai-ai-treaty-params.json:12` `maxSojuszyNaCywilizacje: 2`; `gra/src/game/ai-ai-alliance-limit.ts:62` | BRAK TEKSTU | P2 |
| R05 | (b) komunikat blokady w bitwie | `Zapis niedostępny w trakcie bitwy` (`gra/src/main.ts:43281`) | `isSaveBlockedByBattle` (`gra/src/main.ts` 43277–43281) | ZGODNE (dosłownie) | — |
| R06 | (b) wiki: zapis w bitwie | `docs/PORADNIK-GRACZA/17-zaawansowane.md:16`: „Zapis **w środku** bitwy 3D zwykle **nie jest** dostępny” | Blokada jest zawsze (scena bitwy i podsumowanie), nie „zwykle” | ZGODNE co do faktu, NIEJASNE słowo „zwykle” | P3 |
| R07 | (b) komunikat blokady w ataku AI | `Zapis niedostępny w trakcie ataku — zapisz po rozstrzygnięciu bitwy` (`gra/src/main.ts:43305`) | `isSaveBlockedByAiAttackWindow` (`gra/src/main.ts` 43302–43306) | ZGODNE w kodzie; BRAK w wiki | P2 |
| R08 | (b) wiki: zapis z preBattle | `docs/PORADNIK-GRACZA/17-zaawansowane.md:14`: „Na **ekranie przed bitwą** … możesz użyć **szybkiego zapisu** przed ryzykowną walką ręczną.” | `preBattleSaveBlockedNote` (`gra/src/main.ts` 43310–43313) zwraca komunikat w oknie ataku AI, a `gra/src/ui/preBattle.ts:883–908` wyszarza Zapisz | ROZBIEŻNE: tekst nie mówi o wyjątku przy ataku AI | P1 |
| R09 | (b) blokada przed pierwszą stolicą | wiki `17-zaawansowane.md:29`: „Zapis niedostępny przed założeniem pierwszego miasta” | `gra/src/main.ts:43293` ten sam tekst | ZGODNE (dosłownie) | — |
| R10 | (b) blokada po podsumowaniu bitwy | Brak w wiki | `isSaveBlockedByBattle` obejmuje `isPostBattleSummaryOpen()` (`gra/src/main.ts:43277`) | BRAK TEKSTU | P2 |
| R11 | (b) „Wczytanie zapisu działa zawsze” | wiki `17-zaawansowane.md`: „Wczytanie zapisu działa zawsze.” | Komentarz `gra/src/main.ts:43283–43290`: wczytywanie nie jest blokowane (kod potwierdza tylko dla blokady stolicy) | NIE ZWERYFIKOWANO dla bitwy i okna ataku | P3 |
| R12 | (c) „Korzystaj z zapasów” — tooltip | `gra/src/ui/empireDetailPanel.ts:278`: „Auto-Żywienie może pokryć niedobór tej tury z zapasów Spichlerza.” | `gra/src/main.ts:23617`, `23649`: `allowStockpile = autoRationsStockpileOwners.has(owner) && city.autoWyzywienie === true` | ZGODNE; tooltip nie mówi, że dotyczy tylko miast z włączonym Auto-Żywieniem | P3 |
| R13 | (c) etykieta „Korzystaj z zapasów” | Brak w wiki/samouczku | j.w. | BRAK TEKSTU (wiki) | P3 |
| R14 | (d) opis trudności miast-państw | `gra/src/ui/newGameFlow.ts:804`: „rośnie normalnie (AI ×2 wolniej)” | FALA 956/958 (`#272`, `#273`): neutralna mapa wzrostu — nie zmierzono w tej rundzie (T30 NIE ZMIERZONO wg rejestru) | NIE ZWERYFIKOWANO; sformułowanie wewnętrznie niejasne | P2 |
| R15 | (d) wiki: wzrost miast-państw | Brak hasła o wzroście ludności miast-państw (przeszukano wiki) | `gra/src/game/population-growth-v85.ts:159` (miasta bez premii = wartości neutralne) | BRAK TEKSTU | P2 |
| R16 | (d) opis wzrostu w panelu imperium | `gra/src/ui/empireDetailPanel.ts:3465`: „Wzrost ludności zależy od racji i bonusów lokalnych — nie z nadwyżki centralnej.” | Nie zweryfikowano w tej rundzie | NIE ZWERYFIKOWANO | P3 |
| R17 | (e) komunikat pełnego stosu wodza | `gra/src/game/generals.ts:174`: „Pole stolicy jest pełne (N jednostek) — zakup generała możliwy, gdy zwolni się miejsce w stosie” oraz `:184` toast „Generał zamówiony. Jeśli stos w stolicy się zapełni…” | `generalStackFullReason`, `generalStackWarningToast` (ta sama logika) | ZGODNE w kodzie; BRAK w wiki | P2 |
| R18 | (e) komunikat limitu stosu bitwy | `gra/src/game/army-stack-limit.ts:222`: „Armia nie może mieć więcej niż N jednostek (limit bitwy).” | Limit jednostek w stosie | BRAK TEKSTU w wiki; określenie „(limit bitwy)” niejasne dla gracza | P3 |
| R19 | (f) zerowe zaufanie AI — konsekwencja | Wiki: BRAK (przeszukano „zrywa”, „zerw”, „zaufanie 0”) | `gra/data/diplomacy-zero-trust-params.json`: `zeroZaufaniaAktywna=true`, `zeroZaufaniaProgTur=5`; `gra/src/game/diplomacy-zero-trust.ts:103`: zrywane są handel i NAP (sojusz, pokój, wasal nietknięte) | BRAK TEKSTU (gracz nie wie, że umowy handlowe i pakt znikają) | P1 |
| R20 | (f) rozejm ustawia zaufanie na 10 | wiki `docs/encyklopedia/112*` (`rozejm`): „Zawarcie rozejmu ustawia Zaufanie pary na **10**” | `gra/data/diplomacy.json:31` `rozejm_zaufanie_ustawienie: 10` | ZGODNE | — |
| R21 | (f) pokój ustawia zaufanie na 20 | wiki `docs/encyklopedia/112*`: „Zawarcie pokoju ustawia Zaufanie pary na **20**” | `gra/data/diplomacy.json:32` `pokoj_zaufanie_ustawienie: 20` | ZGODNE | — |
| R22 | (f) AI wypowiada wojnę przy zaufaniu < 30 | wiki `docs/encyklopedia/174*`: „Zaufanie pary spadło poniżej **30**” | Klucz `wypowiedzenieZaufanie.progZaufaniaWojny` (wartość 30 nie odczytana w tej rundzie) | NIE ZWERYFIKOWANO (wartość) | P3 |
| R23 | (f) rozejm — tooltip w koszyku | `gra/src/ui/diplomacyTradeBasket.ts:863`: „Rozejm: po wygaśnięciu wojna wraca bez kary.” | Wiki `112*`: po rozejmie propozycja pokoju; brak zgody = wznowienie wojny | ZGODNE (kara: brak w kodzie tej rundy, NIE ZWERYFIKOWANO) | P3 |
| R24 | (g) kara graniczna sąsiedztwa | Wiki: BRAK (przeszukano „sąsiad”, „pogran”, „tenure”) | `gra/data/diplomacy-harder-params.json`: `granicaOkresTur=10`, `granicaPrzyrost=1`, `granicaMax=6`; `gra/src/game/diplomacy-harder.ts:56–64`: kara = floor(tenure/10) × 1, ucięta do −6 | BRAK TEKSTU; ROZBIEŻNOŚĆ z formułą dispatchu: kara jest ograniczona do −6 (granicaMax) | P2 |
| R25 | (h) „×0” przy soli i koniach | Brak w wiki. UI: `gra/src/game/diplomacy-goods.ts:88–90`: „brak/zero w magazynie = `ilosc: 0` (widoczne „×0”)” | Wartość `ilosc` = stan magazynu, nie dostęp | ROZBIEŻNE kosmetycznie: ×0 czyta się jak „dostęp = 0” | P3 |
| R26 | (h) nazwy terenów (#201) | Brak danych w tej rundzie | NIE SPRAWDZONO | NIE ZWERYFIKOWANO | P3 |
| R27 | (i) klawisz F (tryb testowy) | Wiki: BRAK (przeszukano „klawisz F”, „odkryw”) | `gra/src/game/fog-reveal-key-f.ts:28`: „Klawisz F działa tylko przy true”; opcja w `gra/src/ui/newGameFlow.ts:188`, domyślnie wyłączona | BRAK TEKSTU w samouczku/wiki (opcja jest testowa) | P2 |
| R28 | wiki: wpis techniczny w tabeli zapisu | `docs/PORADNIK-GRACZA/17-zaawansowane.md:25`: „**Autosave co X tur** \| Status v1 — verify w buildzie” | Autozapis istnieje (`gra/src/game/fsa-autosave.ts`); częstotliwość nieweryfikowana | ROZBIEŻNE (notatka deweloperska widoczna dla gracza) | P2 |
| R29 | wiki: „zwykle” w opisie szybkiego zapisu | `17-zaawansowane.md:14` „Slot quick zwykle nadpisuje ostatni szybki zapis” | Zachowanie slotu nie zweryfikowane | NIE ZWERYFIKOWANO | P3 |
| R30 | (b) komunikat przy podsumowaniu bitwy | Wg rejestru #284 (BATSAVEMSG) zamknięte w innej rundzie | Nie zweryfikowano w tej rundzie | NIE ZWERYFIKOWANO | P3 |

## 3. Priorytety

- P1 (wprowadza gracza w błąd o regule):
  - R08: wiki każe zapisać przed bitwą, a przy ataku AI zapis jest zablokowany do rozstrzygnięcia.
  - R19: brak tekstu o tym, że 5 tur zaufania 0 zrywa umowę handlową i pakt.
- P2 (niejasne lub brak tekstu przy działającej regule):
  - R01, R04 (limit wojen i limit 2 sojuszy AI — brak tekstu dla gracza).
  - R07, R10 (komunikaty i blokada zapisu w ataku AI i po bitwie — brak w wiki).
  - R14, R15 (wzrost miast-państw — opis niejasny lub brak; wymaga pomiaru przy najwyższej trudności miast-państw, którą w grze jest „Trudny”, `newGameFlow.ts:282` — NIE ZMIERZONO).
  - R17 (komunikat pełnego stosu wodza — brak w wiki).
  - R24 (kara graniczna — brak w wiki, a kara ma sufit −6).
  - R27 (klawisz F — brak w wiki, opcja testowa).
  - R28 (notatka „Status v1 — verify w buildzie” widoczna w wiki).
- P3 (kosmetyka i doprecyzowanie): R02, R03, R06, R11, R12, R13, R16, R18, R22, R23, R25, R26, R29, R30.

## 4. Proponowane nowe teksty (krótkie, dla gracza)

- R08 (wiki `17-zaawansowane.md`, sekcja 100.1): „Na ekranie przed bitwą możesz zapisać grę. Wyjątek: gdy bitwę rozpoczął atak komputera, zapis jest niedostępny do rozstrzygnięcia bitwy.”
- R19 (wiki `encyklopedia` hasło Zaufanie, także podpowiedź): „Gdy zaufanie nacji wynosi 0 przez 5 tur, komputer zrywa z tobą umowę handlową i pakt o nieagresji. Sojusz i pokój zostają.” (Uwaga do potwierdzenia przed publikacją: reguła liczy „5 tur” jako licznik zerowego zaufania — `diplomacy-zero-trust.ts:50–73`.)
- R24 (wiki, Dyplomacja/sąsiedztwo): „Długie sąsiedztwo bez paktu lub sojuszu obniża relację: kara rośnie o 1 co 10 tur, najwyżej do −6.”
- R28 (wiki `17-zaawansowane.md:25`): zamienić „Status v1 — verify w buildzie” na „Według ustawień gry (szczegóły w ustawieniach)”. Wymaga potwierdzenia częstotliwości autozapisu.
- R25 (UI `diplomacy-goods.ts`, etykieta): zamiast „×0” pokazywać „brak w magazynie”. Decyzja, czy to zmiana tekstu, czy zachowania, należy do właściciela (kosmetyka).
- R27 (encyklopedia, sekcja testowa): „Tryb testowy: klawisz F odkrywa mapę. Działa tylko, gdy opcja „Odkrywanie mapy klawiszem F” była włączona przy starcie gry.”
- R04 / R01 (wiki, dyplomacja): „Komputer może mieć najwyżej 2 sojusze z innymi komputerami. Liczba wojen komputera jest ograniczona na epokę i naturalnie (po 1).” — do potwierdzenia wartości przed publikacją.

## 5. Testy strażnicze do wskazania w temacie poprawek

- Zmiany w `docs/PORADNIK-GRACZA` i `docs/encyklopedia` → `gra/tools/polish-language-audit-q1-guard-test.cjs`, `gra/tools/diplo-trust-war-n6-cleanup-test.cjs`, `gra/tools/civpedia-glod-karencja-tekst-guard-test.cjs` (wzorzec).
- Zmiany w tekstach blokady zapisu (`gra/src/main.ts`) → brak dedykowanego strażnika tekstu; zalecany nowy `gra/tools/civpedia-zapis-blokada-tekst-guard-test.cjs` (poza allowlistą tego audytu).

## 6. Uwagi dla orkiestratora

- Audyt wykonano na źródłach (bez uruchamiania gry). Pozycje oznaczone NIE ZWERYFIKOWANO wymagają pomiaru lub odczytu w następnej rundzie; nie wpływają na werdykty ZGODNE/ROZBIEŻNE podane wyżej.
- Zakres był szerszy niż ostatnie tematy: `#252` (nazwy terenów, R26) nie został zbadany głębiej.
- Zasada testowania (maksymalny poziom): R14 wymaga pomiaru przy najwyższej trudności miast-państw („Trudny”, `newGameFlow.ts:282`) — zapisano jako warunek, nie wykonano.
- Brak zmian w `gra/src` i `gra/data`. Brak `npm run build`. Brak `git add -A`.
- Nie tworzono żadnych zadań ani sesji (zakaz z dispatchu).

NASTĘPNY KROK: przegląd listy przez orkiestratora; następnie temat poprawek tekstów (P1: R08, R19; P2 wg sekcji 3) jako osobna runda Operatora z allowlistą `docs/PORADNIK-GRACZA`, `docs/encyklopedia`, `gra/src/ui`, `gra/src/main.ts` (teksty komunikatów), z regeneracją bundla skryptem, a nie `npm run`.
DEPLOY/PUSH: NIE WYKONANO

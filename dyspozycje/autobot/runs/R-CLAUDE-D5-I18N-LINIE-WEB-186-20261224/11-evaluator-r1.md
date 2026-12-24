STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224
GOAL: Każda ze 186 linii ma ustalony status z dowodem, a brakujące funkcje są opisane tak, żeby właściwy dział mógł je przejąć bez ponownego szukania.
ZMIANY/COMMIT: Oceniany commit 39401f9882b4e7e032a29b8ec608c791db80a1eb (claude-wip/d5-linie-web). Zakres względem bazy 9a2e8b73cd03d50b38c13df4c2ea441468566e12 (f87e6bb58 dispatch + 39401f988 operator): 3 pliki, wszystkie w runs/R-CLAUDE-D5-I18N-LINIE-WEB-186-20261224/ (00-dispatch.md, 10-operator-r1.md, tabela-186.tsv). Allowlista zachowana, poza runs/ zero zmian, gra/ nietknięte. Ten raport (11-evaluator-r1.md) zapisany jako plik untracked w worktree wt-linie-web, nie zcommitowany.
TESTY:
- git diff --check 9a2e8b73..39401f988: RC=0.
- Liczby z tabela-186.tsv (świeży worktree, detach 39401f988): PRZENIESIONE 48, ZBĘDNE 30, ODSTĘPSTWO 20, NIEUSTALONE 86, BRAK 2; suma 186 (zgodnie z raportem operatora).
- Unikalne trójki (plik, linia_web, pin): 176, nie 186 (patrz F3).
- Treść względem źródła: git show <pin>:gra/<plik> dla 186 wierszy. Dosłownie zgodnych 168, niedosłownych 18 (patrz F1, F2).
- Mapa importów od src-tauri/frontend-v2/src/main.ts (f87e6bb58): 90 modułów; z 16 plików osiągalny tylko ui/icons/brandAssets.ts. Zgodne z raportem operatora.
- Brak uruchomień cargo/npm: zmian w kodzie nie ma, a bramka tematu tego nie wymaga. CARGO_TARGET_DIR nie utworzono.
- Świeży worktree eval-1-LINIE-WEB-186-20261224-r1 usunięty po ocenie.
BLOKADY: brak. Wszystkie ustalenia poniżej mieszczą się w zakresie tematu i da się je naprawić bez decyzji właściciela (nie ma decyzji produktowej ani zmiany progu).
RUNDY: 1/5. Werdykt: FAIL. Poprawki wracają do Operatora (ten sam ID), potem Evaluator, Obrona i Final Control.
NASTĘPNY KROK: Operator r2 (14-operator-r2.md) usuwa F1-F9. Potem Evaluator r2 (15-evaluator-r2.md), Obrona, Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Potwierdzone (zgodne z raportem operatora)
- Liczby statusów z pliku (48/20/30/2/86, suma 186) i brak wierszy poza zakresem K4 (bez unitMiniPreview.ts).
- Wszystkie 186 wierszy ma pin zgodny z K4 (k4-kandydaci.txt, PIN-RESZTA-20261223). Pliki w tabeli to 16 (dispatch mówi 17; rozbieżność nazwana w raporcie operatora, bez wpływu na wynik).
- P-1: tech.json. Nazwy 32/32 zgodne. Różnią się 7 technologii: Garncarstwo, Gospodarka wodna, Koło, Brązownictwo, Hutnictwo żelaza, Obróbka żelaza, Sztuka wojenna. Kopia Rust ma dodatkowy klucz id.
- P-2: installDiplomacyQueries występuje tylko w tools/dom-harness oraz w definicji i reeksporcie (controller/diplomacyQueries.ts:57, :67; controller/index.ts:26).
- P-3: web ui/diplomacyTradeBasket.ts:1125 `?? 100`; port :1534 `?? 0` w innej funkcji.
- P-4: web :200-201 i :2771-2772 przekazują proposerOwnerId/playerOwnerId = 0.
- P-5: port :225-227 twierdzi, że Rust liczy wycenę miasta. Rust diplomacy_basket.rs:69-70 oznacza miasto jako NIE_ZMIERZONO, a BasketItemKind nie ma wariantu miasta. Wiersze 30 i 36 jako BRAK są poprawne.
- P-6: ProposalPnOptions (rust-port/engine/src/domain/diplomacy.rs:2104-2114) nie ma pola tempa.
- G-C i G-E: grep po rust-port/engine, rust-port/view-model i src-tauri/src dla bonus_chip/bonusChip/chip_text oraz tree_epoch/treeEpoch/effective_cost/effectiveCost/hub_entries/hubEntries daje 0 trafień, zgodnie z raportem.
- ZBĘDNE: wiersze 38-48 to martwy kod (defaultUnitOptions, defaultZlozeOptions, defaultResourceOptions występują tylko jako definicje w 9b019a7d8). Pozostałe wiersze ZBĘDNE to składnia lub nawiasy. Klasyfikacja poprawna.
- Wzór fair_give (wiersz 77): web diplomacy-value-catalog.ts:652-655 i Rust diplomacy.rs:1252-1254 dają ceil(max(0,recv)*(100/max(1,rel))). Wiersz 88: gift = trade(give,0,100) zgodnie z diplomacy.rs:1299-1305 i web :721-727.
- Druga kontrola z raportu (15 wierszy): dokładna treść zgodna nie w 15/15, patrz F1 i F2. Wiersze 6, 105 i 160 z tej próby mają niedosłowną treść.
- Brak zmian poza runs/ (git diff --name-only: 3 pliki w runs/).

## Ustalenia (FAIL)
1. tabela-186.tsv:186 (wiersz 185, src/ui/power-labels.ts:19, pin 07d2fbd72): treść to `return loadPowerOpcje().hudEtykietaPl // MOC_LABEL_PL;`. W webie jest `return loadPowerOpcje().hudEtykietaPl || MOC_LABEL_PL;` (git show 07d2fbd72:gra/src/ui/power-labels.ts:19). Zamiana `||` na `//` robi z operatora logicznego komentarz i zmienia znaczenie wiersza. Poprawka: wpisać treść dosłownie, z `||`. Dowód PRZENIESIONE opisać jako fallback `|| MOC_LABEL_PL` względem `staticCatalog().labels.powerHudLabelPl` w port power-labels.ts:21.
2. tabela-186.tsv, kolumna tresc, 17 wierszy niedosłownie (treść nie jest linią weba). Pięć różnych błędów:
   a) `|` zamienione na `/` (typy unii, wiersze 6, 7, 18, 121, 122, 156): diplomacyTradeBasket.ts:193, :194, :187; preBattle.ts:611 (dwa wiersze); sciencePicker.ts:1176.
   b) Ucięte do 100 znaków bez oznaczenia (wiersze 64, 85, 87, 105, 107, 109, 131, 154, 155, 160, 183): diplomacyTradeBasket.ts:1142, :2111, :2114; improvementAdapter.ts:72; technologyAdapter.ts:100, :135; preBattle.ts:725; sciencePicker.ts:1078, :1117; techDiscoveryNotice.ts:129; perfReport.ts:101. Przy 1078 ucięte jest 120 z 220 znaków.
   c) Wiersz 185 - patrz F1.
   Poprawka: wypełnić kolumnę tresc z `git show <pin>:gra/<plik>` dosłownie (bez skracania, bez zamiany `|`), a następnie sprawdzić skryptem, że każda treść jest równa linii źródła po normalizacji białych znaków. Zgłoszenie L3 „treść zgodna 15/15” poprawić, bo wiersze 6, 105 i 160 z próby nie są zgodne dosłownie.
3. tabela-186.tsv, wiersze zduplikowane (ten sam plik, linia, pin, treść i status): 1 i 2 (diplomacyTradeBasket.ts:55), 3 i 4 (:86), 9 i 10 (:461), 12, 13 i 14 (:230), 53 i 54 (:1125), 66 i 67 (:1358), 121 i 122 (preBattle.ts:611), 170 i 171 (cityUxFrame.ts:220), 172 i 173 (cityUxFrame.ts:221). To 10 nadmiarowych wierszy. Unikalnych linii weba jest 176, nie 186. Źródło: k4-kandydaci.txt (PIN-RESZTA-20261223) ma te same wpisy powtórzone, a operator ich nie zdeduplikował ani nie nazwał. Poprawka: zdeduplikować do 176 wierszy (albo oznaczyć duplikaty jako wpisy źródła K4), przeliczyć liczby i L5 i napisać wprost w raporcie, że „186” to liczba wpisów K4, a liczba unikalnych linii to 176.
4. tabela-186.tsv, 18 wierszy PRZENIESIONE, których dowód to funkcje Rust lub wywołania DiplomacyQueriesProvider, a ścieżki działającej w produkcji nie ma: wiersze 5, 6, 7, 8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34, 72, 77, 78, 88. Podstawy:
   a) grep po src-tauri/src daje zero odwołań do sum_basket_pn*, fair_give_pn, trade_trust_from_deal, gift_trust_from_pn ani basket*. Rust używa tych funkcji tylko wewnętrznie (diplomacy.rs:1347, :2189, :2195).
   b) DiplomacyQueriesProvider nie jest instalowany w produkcji. diplomacyQueries() rzuca wyjątek (controller/diplomacyQueries.ts:67). Port wywołuje go w diplomacyTradeBasket.ts :34-43, :227, :1108, :2045, :2757, :3049. Wiersze 16 i 31 same to przyznają („instalacja providera otwarta”), ale nadal mają PRZENIESIONE.
   c) P5-6-PORT-CYKLE.md:230 mówi, że bonusChips/DiplomacyQueriesProvider są „dziś tylko harness i atrapa MOCK”.
   d) Port nie wywołuje diplomacyFairGivePn, diplomacyTradeTrustFromDeal ani diplomacyGiftTrustFromPn (grep: 0 w diplomacyTradeBasket.ts). Wartości przychodzą z DTO basketSummary od providera.
   Definicja z dispatchu („ta sama logika w porcie lub w Rust”) dopuszcza Rust, ale kolumna ma mówić, co port robi dla gracza, a BRAK to „port tego nie robi”. Poprawka: przeklasyfikować te wiersze na NIEUSTALONE z adnotacją „Rust-only, niepodłączone do UI/providera”, albo jawnie dopisać w raporcie i w L5 osobną kategorię „Rust-only, niepodłączone” i przeliczyć liczby.
5. tabela-186.tsv, wiersze 42, 108, 140, 163, 164, 165, 179 (PRZENIESIONE, dane tech.json różne, patrz P-1). Gracz widzi inne wymagania lub koszty dla 7 technologii, więc status PRZENIESIONE wprowadza w błąd. Poprawka: ODSTĘPSTWO z odniesieniem do P-1 i działu danych (albo NIEUSTALONE do rozstrzygnięcia). Dowód P-1 już jest w kolumnie dowod, więc zmiana to tylko status.
6. tabela-186.tsv, wiersze 111 (unitAdapter.ts:46, counters), 176 (civBrandDisplay.ts:33, civs), 177 (registry.ts:34, buildings), 180 (registry.ts:104, units), 181 (registry.ts:180, wonders), 186 (techUnlockParse.ts:49, units). Każdy ma PRZENIESIONE i w dowodzie „parzystość … nie sprawdzona”. To sprzeczne z L3 („podobna nazwa nie wystarcza”, „zachowanie potwierdzone odczytem obu miejsc”). Poprawka: NIEUSTALONE z podaniem, co porównać, albo porównanie danych przed nadaniem statusu. Wiersze 105, 107, 109, 110, 160-162 oparte są tylko na konstrukcji (katalog zamiast importu); tam również wpisać, co zostało porównane, a czego nie.
7. tabela-186.tsv, 29 wierszy nie należy do żadnej grupy G-A…G-J (L2: „linie połączone w grupy według funkcji”). Wśród nich 7 wierszy NIEUSTALONE: 18, 19, 27, 33, 35 (tempo gry w wycenie koszyka, P-6) oraz 24, 25 (proposerOwnerId/playerOwnerId, P-4). Pozostałe ungrouped to PRZENIESIONE: 5-8, 16, 20, 22, 23, 26, 28, 29, 31, 32, 34, 37, 51, 68, 80-82, 88, 118. Grupa „tempo i identyfikatory właściciela” nie pojawia się w L5. Poprawka: dodać grupy (np. G-K tempo, G-L identyfikatory właściciela) z polami L2 (co gracz widzi, pliki, dane z silnika, dział, rozmiar) i uwzględnić je w podsumowaniu L5.
8. 10-operator-r1.md, sekcja „Limity i bramki” i całość raportu: brak pól kontraktu TESTY i BLOKADY (kontrakt: STATUS / DOMAIN / TEMAT / GOAL / ZMIANY/COMMIT / TESTY / BLOKADY / RUNDY / NASTĘPNY KROK / DEPLOY/PUSH). Bramka „liczba wierszy i suma statusów sprawdzona poleceniem podanym w raporcie” nie ma polecenia w raporcie (raport odsyła do „sekcji PO”, a tam go nie ma). Poprawka: dodać pola TESTY i BLOKADY i wkleić polecenie, którym sprawdzono liczby.
9. (nit) 00-dispatch.md mówi „186 linii w 17 plikach”, a tabela ma 16 plików. Operator to nazwał. W raporcie r2 wpisać to jako rozbieżność dispatchu, nie jako błąd tabeli.

## Ocena kryteriów końca
- L1 (tabela 186 wierszy, statusy, suma): FAIL. Suma jest zgodna, ale wiersze są zduplikowane (F3), treść jest niedosłowna w 18 wierszach (F1, F2), a statusy PRZENIESIONE w 31 wierszach nie spełniają definicji (F4, F5, F6).
- L2 (grupy BRAK z polami): częściowo. G-A ma wszystkie pola. Brakuje grup dla 7 NIEUSTALONE (F7).
- L3 (dowód PRZENIESIONE, próba 15): FAIL. Dowody istnieją, ale część nie porównuje zachowania (F6), część to Rust-only (F4), a próba nie jest dosłowna (F2).
- L4 (stan bieżącego kodu): nie zweryfikowano niezależnie poza f87e6bb58. Ustalenia P-1..P-6 sprawdzono na tym pinie.
- L5 (podsumowanie): FAIL. Liczby się nie zgadzają po poprawkach F3-F6, a grupa tempa i identyfikatorów właściciela jest pominięta (F7).
- L6 (brak zmian w kodzie): PASS.

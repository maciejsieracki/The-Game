# Setup pomiaru r3 (czysty gracz aktywny) — wszystko w KOPII poza repo, gra/ nietknięte

Baza: `3c9f209c8` (kod gry = main 567814d09). Kopia: `<scratchpad>/ga/kopia/gra-p` (łańcuch: `node gra/tools/egypt-growth-audit-patch.cjs`, potem `patch-dump.py`, `patch-extra.py` z `pomiary/narzedzia/`; migawka `main.ts.post2`).

Wariant C (gracz aktywny, CZYSTY) = migawka post2 + `patch-active.py` (hak `setStockpile`: „Korzystaj z zapasów”) + `patch-clean.py`:
- USUNIĘTE fixture'y haków `foundPlayerCity` (pula Pracy = 1 000 000 oraz population >= 10 dla miast gracza) — założenie miasta idzie realną ścieżką `tryFoundPlayerCityAt` (koszt Pracy + 1 ludności z miasta-źródła, `evaluateFoundCityAffordance`);
- dodany tylko hak odczytu `__growthAudit.unitsOf(oid)` (lista jednostek, do realnego rozwiązania jednostki przy blokadzie skarbca).
- BEZ `patch-build.py ctrl` (r2 miał wyłączony klamp Racji i bilans z przepływu — tu gra jest w stanie realnym), BEZ `giveBuildings`, BEZ dopisywania skarbca.

Harness: `narzedzia/run4.cjs` (z run3.cjs). Scenariusz gracza aktywnego (flaga `--active 1`):
1. „Korzystaj z zapasów” włączone od startu (`setStockpile(0,true)`), Racja 6, Praca na ulepszenia 100%, podatki domyślne.
2. Co turę próba założenia kolejnego miasta (do 3) zwykłą ścieżką, gdy tylko gra pozwala (Praca >= koszt, miasto-źródło >= 2 ludności); kandydat w odległości 4–6 od istniejących miast (`foundCandidates`).
3. Każde miasto: kolejka budowy zwykłym kosztem (`__workPoolTestDebug.enqueueBuildings`): spichlerz, studnia, garncarnia, stela, stolarnia, kamieniarski, targowisko, cegielnia, biblioteka, akwedukt; przy pustej kolejce dopisywane kolejne (koszary, mennica, magazyn, odlewnia_brazu, port, kuznia, spichlerz_ii). Budynki dopisane do kolejki NIE są dawane za darmo — płacone Pracą miasta i utrzymaniem ze skarbca.
4. Garnizon: 1 jednostka wojskowa na miasto (`__civTest.addUnit`, bez rozkazów = stoi). ODSTĘPSTWO: jednostka powstaje bez kosztu werbunku (klon szablonu), utrzymanie płatne normalnie.
5. Decyzje jak gracz przez UI: karta „Produkcja: …” (pusta kolejka) -> dopisanie budynków; „Bunt” -> przycisk „Zignoruj — bunt potrwa dalej”; karta dyplomatyczna -> „✕” (ukrycie do końca tury); blokada skarbca -> „Zwiększ podatek do X%”, a gdy gra pisze, że nawet maksymalny podatek nie wystarczy -> realne rozwiązanie jednostki (`disbandPlayerUnit`; nigdy garnizonów dodanych scenariuszem).

Ustawienia (zasada testowania = maksimum): trudność gry `hard`; Racja 6; Praca na ulepszenia 100%; barbarzyńcy/kultura+religia `trudny`; tempo wzrostu `wysoki` (faktyczne x1,5, wpisane na stałe przez patch-extra). ODSTĘPSTWO od maksimum: koszt jednostek `normalny` (jak w diag/r1/r2 — przy `wysoki` gracz w części ziaren nie kończy tury od T17–22). Poziom „maksymalny” trudności = `hard` (Trudny).

## Uzupełnienie po przebiegach (stan końcowy)
- patch-clean.py dodatkowo: hak odczytu `__growthAudit.unitsOf` oraz odsłonięcie `__dealsLiveDebug` bez `?playtest` (tylko kopia), użyte do odrzucania ofert handlowych AI blokujących turę.
- Blokada skarbca: najpierw „Zwiększ podatek”, a gdy `canEnd` = false lub komunikat „rozwiąż jednostki”: realne `disbandPlayerUnit` (jednostki startowe najpierw; garnizony scenariusza dopiero w ostateczności) + odświeżenie prognozy (`enqueueBuildings(cityId, [])`).
- Lista budynków: pełna (domyślnie) albo `--blist spichlerz,studnia,stela,akwedukt` (lean; przy pustej kolejce dopisywane garncarnia, stolarnia, kamieniarski, targowisko, spichlerz II). Seria C = ziarna 7, 123, 42 pełna lista + 4242 lean (pełna lista na 4242 bankrutuje w T16–T17); seria L = 7, 123, 4242 lean; seria N = trudność gry `normal`, ziarna 7 i 123, pełna lista.
- Polecenie przebiegu: `node narzedzia/run4.cjs --pw <node_modules> --dist <dist> --out <katalog> --civ egipt --seed <S> --turns 40 --pace normalny --diff hard|normal --upace normalny --active 1 [--blist ...]`.
- Analiza: `narzedzia/analyze3.py <wyjscie.md> B=<katalog> C=<katalog> ...` (katalog z `run-egipt-<ziarno>-normalny.json[.gz]`), `phase.py`, `szlines.py`, `slope.py`, `facts.py`. Surowe dane w `surowe-*` mają nazwy `run-egipt-<ziarno>-<hard|normal>[...].json.gz` — do analizy trzeba je rozpakować i nazwać `run-egipt-<ziarno>-normalny.json`.

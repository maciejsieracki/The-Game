# 10-operator-claude — R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2 (runda 1/5, Operator)

STATUS: NIE_ODTWORZONO (strona narodzin na żywo: wszystkie zmierzone warianty rodzą generała; jeden wariant — oblężenie — zmierzony tylko częściowo, patrz NIE_ZMIERZONO)
DOMAIN: GAME (diagnostyka na żywej grze, bez zmian kodu gry)
TEMAT: R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2
GOAL: zmierzyć na żywo stronę narodzin drugiego generała w Żelazie (zamówiony generał → pojawienie się na mapie po turach) i znaleźć scenariusz, w którym drugi generał się nie pojawia; przy braku takiego scenariusza — NIE_ODTWORZONO z tabelą.
BAZA: 108246343613a9e4519b89226d21f4dd3304b286 (origin/main, FALA 952), checkout --detach.

## Wynik binarny

Dla żadnego zmierzonego wariantu zamówiony generał (2. lub 3. przy limicie 3) nie przepadł: każdy zamówiony generał pojawił się na mapie jako generał (`isGeneral=true`, liczba żywych generałów wzrosła) w kolejnej turze albo w kolejnej turze po poprzedniej narodzinie (rekrutacja: 1 jednostka na miasto na turę). Czwarte zamówienie przy 3/3 (żywi + kolejka) jest odrzucane przez przycisk UI — zgodnie z limitem.

Surowe dane: `dyspozycje/autobot/runs/R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2/live-results.json` (JSON z Chromium, checkpoint po wariantach). Harness: `gra/tools/iron-commander-birth-live-measure.cjs`.

## Tabela wariantów (żywa gra: vite build → Chromium headless, `?playtest=mapa&civTest=1`, era 3, stolica z Koszarami)

Zakup we wszystkich wariantach REALNĄ ścieżką UI (panel Armia → karta generała → „Rekrutuj”), poza c1.

| Wariant | Oferta / przycisk | Zakup | Narodziny (tura) | Wynik |
|---|---|---|---|---|
| a1 stos 30 PRZED zakupem, 1 żywy | „Wódz: 1 / 3 · w kolejce 0”, aktywny | PRZYJĘTY (kolejka 0→1) | tura+1 (t2): nowy generał, żywi 1→2 | rodzi się jako generał |
| a2 stos 30 PO zakupie (addUnit, 30/30 dodanych), 1 żywy | aktywny | PRZYJĘTY | tura+1 (t2): nowy generał, żywi 2; stos 34→36 jednostek | rodzi się jako generał |
| b1 oblężenie PO zakupie | aktywny | PRZYJĘTY | kolejka wstrzymana w tej turze (q=1, brak „gotowa”); po zdjęciu hooka — narodziny w następnej turze | ograniczona ważność, patrz NIE_ZMIERZONO |
| b2 oblężona stolica PRZED zakupem | aktywny | ODRZUCONY — toast „Miasto jest oblężone — rekrutacja zablokowana” | — | zgodne z bramką |
| d1 zapis PO zakupie → tura → wczytanie w kolejce → tury | aktywny | PRZYJĘTY; zapis OK | przed wczytaniem: t2 generał; po wczytaniu stan wraca do żywi 1 / kolejka 1 (zachowany), potem t2 po wczytaniu: żywi 2 | stan kolejki przeżywa wczytanie; narodziny działają |
| e1 2 zamówione naraz przy 1 żywym | 1/3 → kolejka 1 → kolejka 2 | #2 PRZYJĘTY, #3 PRZYJĘTY, #4 ODRZUCONY (przycisk wyłączony) | t2: żywi 2; t3: żywi 3 (oba jako generałowie) | limit 3 (żywi + kolejka) działa; oba rodzą się |
| g1 2 żywych + 1 zamówiony | 2/3 → kolejka 1 | #3 PRZYJĘTY, #4 ODRZUCONY (przycisk wyłączony) | t2: żywi 3 | zgodne z limitem |
| f1 zabity 1. generał, potem 2 zamówienia | 0/3 → kolejka 1 → kolejka 2 | PRZYJĘTY ×2 | t2: żywi 1; t3: żywi 2 | po zabiciu obie narodziny jako generałowie |
| c1 generał zamówiony w innym mieście | — | — | — | NIE_ZMIERZONO (kod, patrz niżej) |

Liczby z surowego wyjścia (`live-results.json`, pola `steps[].accepted`, `steps[].after.queued`, `steps[].aliveGenerals`, `steps[].queuedInCapital`): a1 t2 gens=2 q=0; a2 t2 gens=2 q=0 units 34→36; e1 t2 gens=2 q=1, t3 gens=3 q=0; g1 t2 gens=3 q=0; f1 t2 gens=1 q=1, t3 gens=2 q=0; d1 po wczytaniu t1 gens=1 q=1, t2 gens=2 q=0.

Zakupione generały to jednostka „Konnica” (rekrutacja Testpolis, 176 zł, −4000 MP per log).

## Poziomy ustawień (zasada testowania: maksimum)

- Era: 3 (Żelazo) — `__buildRequestTestDebug.setPlayerEra(3)`, etykieta „/ 3” na karcie.
- Praca na ulepszenia: `setPraca(100)` (maksimum suwaka przyjęte jak w Q1; wartości 100% nie potwierdzono wizualnie).
- Zasoby: 1 000 000 złota i ludzi (`setResources`), 1 000 000 w skarbcu przez adminSetup.
- Trudność „Trudny”, koszty jednostek „Wysoki x4”, rzeki i liczba cywilizacji: NIE_ZMIERZONO — ustawiane w kreatorze nowej gry; playtest startuje na domyślnym poziomie; brak hooka w biegu.

## Zmiany w repo (allowlista)

- NOWE: `gra/tools/iron-commander-birth-live-measure.cjs` (harness; allowlista: nowy plik `gra/tools/iron-commander-birth-live-*.cjs`).
- NOWE: `dyspozycje/autobot/runs/R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2/live-results.json` i ten raport.
- BEZ zmian w `gra/src`, `gra/data`, `civ-test-hooks.ts`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.
- Build: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/iron-birth-dist --emptyOutDir` (bez `npm run build/dev`); `npm ci --ignore-scripts` w worktree.

## Ograniczenia harnessu i uczciwość pomiaru

1. Mapa playtest kończy grę zwycięstwem moc/dominacja w pierwszym EOT. Harness wywołuje ISTNIEJĄCY hak testowy `window.__truceTestDebug.suppressVictoryForTest()` (pomija tylko ten warunek; logika tur bez zmian).
2. Ekran odłożonej bitwy AI („Zakończ ekran bitwy”) i panel łączenia armii („Zamknij panel łączenia armii”) blokują „Zakończ turę”. Harness zamyka je realnymi przyciskami (`.pb-btn[data-act="auto"]`, `.civ-amp-btn[data-act="sep"]`) i hakiem `__aiTradeWiringTestDebug.flushBattles/closeBattleSummary`.
3. Hak `__frozenTestDebug.spawn` kopiuje pole `isGeneral` z szablonu (wodza). W pierwszym przebiegu a2 (stos dodany PO wyznaczeniu wodza) dało to „31 żywych generałów” — ARTEFAKT harnessu, nie gry. Stos w a2 dodawany hakiem `__civTest.addUnit(…, 'Hastati')` (zwykłe jednostki, `isGeneral=false`); wynik 30/30. Stos w a1 ustawiany przed wyznaczeniem wodza (jak w Q1).
4. Hak oblężenia `__frozenTestDebug.setCityBesieged` ustawia flagę `oblegane`, ale zdejmuje ją sama gra (`endMapSiege`, brak realnych oblegających). W b1 flaga trzymała się tylko na turę zablokowania (q=1 w tej turze), potem kolejka ruszyła. Pomiar „narodzin w trakcie oblężenia” jest więc NIEWIARYGODNY (patrz NIE_ZMIERZONO).
5. Brak zrzutów ekranu w tej rundzie (nie uruchomiono `--shot`). ZRZUTY: NIE_ZMIERZONO.

## Ocena kodu (dla wniosku)

- Zakup: `attemptGeneralPurchase` (gra/src/game/generals.ts l. 87–93) przyjmuje wyłącznie `cityId === capitalCityId` → generał zamówiony w innym mieście nie istnieje w grze (c1 — NIE_ZMIERZONO bez zmiany kodu).
- Limit zakupu: `canRecruitGeneral` = `alive + queued < generalLimitForEra(epoka)`, epoka z `empireEpochForOwner` (main.ts l. 8416, 8425, 8483, 8616). Limit narodzin: `canSpawnQueuedGeneral(empireEpochForOwner, alive)` przez `generalMaySpawnForOwner` (main.ts l. 8398–8400). Ta sama funkcja epoki w obu miejscach → brak rozjazdu „/ 3” vs narodziny w kodzie; NIE zweryfikowano przy zmianie epoki właściciela w biegu.
- Narodziny z kolejki rekrutacji: main.ts ~l. 45849 (`rec.isGeneral === true && generalMaySpawnForOwner`), bramki oblężenia (`isCityUnderSiege`, l. 45870 ok.), stosu (`recStackFree <= 0`) i Manpower (`advanceRecruitmentGated`). Tempo: `unitRecruitmentCapacityPerTurn` = 1 jednostka na miasto na turę (stąd e1/g1: drugi generał rodzi się turę po pierwszym).
- Generał, który przekroczy limit przy narodzinach, degraduje się do zwykłej jednostki (`generalMaySpawnForOwner` = false) — NIE wystąpiło w żadnym wariancie, bo zakup blokuje limit wcześniej.

## NIE_ZMIERZONO

- c1 (generał w innym mieście): brak możliwości zakupu poza stolicą (kod, patrz wyżej).
- b1 jako pomiar „narodzin w trakcie oblężenia” — hak oblężenia nie utrzymuje flagi (gra zdejmuje ją po turze); potrzebny realny oblegający, co wymaga zmiany scenariusza, nie jest to zrobione.
- Poziomy trudności i kosztów jednostek, rzek, cywilizacji (kreator nowej gry); maksimum suwaka Pracy nie potwierdzone wizualnie.
- Zrzuty ekranu (brak `--shot`).
- Zmiana epoki właściciela w biegu i wariant hotseat.

## Warunek wznowienia (zgłoszenie właściciela nie odtworzone)

Przypadek właściciela („nie da się zwerbować drugiego generała w Żelazie”) NIE został odtworzony w żadnym zmierzonym wariancie. Wznowienie wymaga: zapisu gry z chwili tuż przed nieudanym zakupem (plik slotu) albo pełnego zrzutu stanu: era, miasta i ich produkcja/rekrutacja (`rekrutacja` z `id`, `isGeneral`, `rallyGeneralId`), liczba żywych generałów (`isGeneral`) i właściciel jednostek, stan oblężenia (`oblegane`, `oblegajacyOwnerId`) i stos na heksie stolicy, zasoby (złoto, ludzie, surowce) i dokładny tekst oraz stan przycisku w karcie. Z takim stanem ten sam przebieg da się odtworzyć w harnessie.

## Bramki

- `git diff --check`: uruchomione przed commitem (wynik w sekcji TESTY poniżej po commicie).
- Build: vite build do `/tmp/iron-birth-dist` — EXIT 0 (16,83 s).
- Chromium: `/opt/pw-browsers/chromium` (headless), zero `pageerror` we wszystkich wariantach (`errs` = 0).

## TESTY

- Harness live: a1, a2, b1, b2, d1, e1, g1, f1 uruchomione w Chromium (wyniki JSON w `live-results.json`); c1 NIE_ZMIERZONO.
- Pliki: JSON i harness wygenerowane przez realny przebieg; brak zrzutów.

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

1. Hak `__frozenTestDebug.spawn` kopiuje `isGeneral` z wodza. Każdy przyszły test stosu po wyznaczeniu wodza da fałszywe „nadmiarowe generały”. Kandydat poprawki testowej (nie gry): dodać w haku opcję `isGeneral:false` albo spawnować przed wyznaczeniem wodza — NIE naprawiane tutaj (poza allowlistą).
2. Hak oblężenia (`setCityBesieged`) nie daje trwałego oblężenia: gra zdejmuje flagę po turze, bo nie ma realnego oblegającego. Do pomiaru oblężenia narodzin potrzebny scenariusz z jednostką wroga przy stolicy — osobny temat testowy.
3. Stale toasty: po zabiciu generała toast „Generał rekrutujący zginął…” pokazuje się przy kolejnym zakupie (potwierdzone również tu, f1). Obserwacja, nie zarzut.
4. Playtest mapa: blokada „Zakończ ekran bitwy” i „Zamknij panel łączenia armii” oraz zwycięstwo dominacją w pierwszym EOT — harness obchodzi je realnymi przyciskami i istniejącym hakiem; to dług harnessu playtestu, nie błąd gry.
5. Stan zgłoszenia właściciela pozostaje otwarty: potrzebny zapis z chwili błędu (patrz warunek wznowienia).

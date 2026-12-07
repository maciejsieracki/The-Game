STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat planistyczny; zero zmian kodu, danych, narzędzi i WERSJE.md)
TEMAT: R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1
GOAL: jednolity model walki: dystansowi strzelają do pierwszego ciosu wręcz, od niego są związani walką do śmierci lub rozbicia (bez odskoku), walczą wręcz parametrami wręcz bez zużycia pocisków; odskok po ciosie tylko dla Hastati i jednostek rzymskich; piechota z oszczepami jak Hastati.
BAZA: f3239c6ea1af3acd271f3b07b4a454f13c18e458 (origin/main; kandydat 300b0790b = raport r1)
ZMIANY/COMMIT: tylko ten plik (30-obrona-claude.md) i pomiary/ w allowliście runs/R-WEB-BATTLE-RANGED-ENGAGEMENT-LOCK-UNIFIED-MODEL-PLAN-Q1/**. Zero zmian w gra/src, gra/data, gra/tools, WERSJE.md. Commit: patrz sekcja 9.
TESTY: (1) harness pomiarowy battle-after-strike-test.cjs uruchomiony na BAZIE (AS_MANUAL=0, domyślny zestaw 3 scenariusze × 3 ziarna) — OK, 9/9 bitew zakończonych bez timeoutu, surowe dane pomiary/afterstrike-base-m0.json, log pomiary/afterstrike-base-m0.log, agregat pomiary/afterstrike-base-m0-agregat.md. (2) Pomiar bitew z zatrzaskiem wrogiego strzelca (kroki po ataku wręcz, udział w zwarciu, wynik) NIE ZMIERZONO — sonda nie rejestruje zachowania strzelca zaatakowanego wręcz (pomiary/NIE-ZMIERZONO.md, pozycja aktualizowana). (3) Walidacja danych units.json skryptem node (odczyt), bez zapisu.
BLOKADY: brak techniczny. Pełnego pomiaru (a)(b)(c) nie zrobiono — wymaga nowej sondy (osobny temat, zakres w sekcji 2.2).
RUNDY: 2/5 (runda 1 = 300b0790b; runda 2 = ten raport; obrona na zarzuty 1-8 Evaluatora 9c2fa5dca)
NASTĘPNY KROK: Evaluator r2 (weryfikacja poprawek i dowodów); potem turniej C-018 dla decyzji z sekcji 4 (po zatwierdzeniu planu).
DEPLOY/PUSH: NIE WYKONANO

---

## 0. Odpowiedź na zarzuty Evaluatora (9c2fa5dca)

| Nr | Decyzja | Krótko |
|---|---|---|
| 1 | PRZYJMUJĘ (częściowo wykonane) | Harnessy istnieją i działają: `npm ci --ignore-scripts` (71 pakietów) i `battle-after-strike-test.cjs` zrobione. Pomiar (a)(b)(c) dla strzelca zaatakowanego wręcz nadal NIE ZMIERZONO — dla tej metryki potrzebna nowa sonda (sekcja 2.2). |
| 2 | PRZYJMUJĘ | Rydwan/konnica: sprawdzone w kodzie (sekcja 1.5). Pominięte pliki (unit-power, ai, auto-battle, siegeDefenders, city-towers) przeczytane w sekcji 1.7. Q70/morale opisane w 1.3. |
| 3 | PRZYJMUJĘ | Medżaj: zasięg 2, Atak dystansowy 3, pociski 6 (units.json). Brak pocisków „—” ma czterech dystansowych (sekcja 1.4) — i to jest błąd większy niż zarzut: w kodzie pusta wartość pocisków = pocisków NIESKOŃCZONA (sekcja 1.4a). |
| 4 | PRZYJMUJĘ | Sprzeczność 3.1 vs 3.2 pkt 3 usunięta: jedna reguła w sekcji 3.1a (strzał do przylegającego tylko przed pierwszym ciosem wręcz). |
| 5 | PRZYJMUJĘ | Dopisek (i): sekcja 3.5 (ONE_STRIKE, _strikeOnArrival, _resumeFullMoveAfterPlan, PURSUIT_REPLAN, zbiór engaged, zatrzask globalny, ile jednostek wiąże jedną). |
| 6 | PRZYJMUJĘ | Dopisek (ii)-(iv): sekcje 3.6 (zmiana celu, flankowanie, łucznicy za linią, tryb ręczny/AI/auto), 3.7 (wyjątek rzymski), 3.8 (wpływ na kandydata INTEG967). |
| 7 | PRZYJMUJĘ | Decyzje w sekcji 4 przepisane: warianty z konsekwencją, lista jednostek rzymskich, liczba wiązanych, wpływ na długość bitew z propozycją pomiaru przed/po. Decyzja 1 (wariant A/B) ujednoznaczniona. |
| 8 | PRZYJMUJĘ | Nazwy testów sprawdzone w gra/tools (sekcja 6). Dodano battle-neverrout-hold-test.cjs i battle-pursuit-ally-claim-test.cjs. Konkretne scenariusze czerwony→zielony i mutacje z markerami sekcja 6. Plik 30-obrona-claude.md z HYBRIDPLAN NIE ISTNIEJE w gałęzi — w katalogu R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1 jest tylko 00-dispatch.md; integracja w sekcji 3.4 opiera się na tym dispatchu. |

---

## 1. Stan obecny (plik:linia, baza f3239c6ea)

Źródło: gra/src/battle/battleScene.ts (21876 linii) jeśli nie podano inaczej.

### 1.1 Wybór akcji dystansowej
- `_rangedAction` (l. 6996). Kolejność: (1) KITE, gdy wróg wręcz jest w odległości <= MELEE_SAFE_GAP (l. 989 = 2) i `ru.primaryRanged && ru.rangedKite !== false` (l. 7017-7019); krok wstecz z `_bestKiteShotStep` (l. 7307); gdy kroku brak — strzela z miejsca. (2) SHOOT, gdy cel jest w zasięgu (`_rangedTargetInRange`, l. 7389; dystans >= 1, więc strzał do przylegającego wroga jest dozwolony bez kary). (3) APPROACH (l. 7134-7153).
- `primaryRanged` = `isPrimaryRanged` (l. 1508-1516): kategorie lucznik, procarz, oszczepnik. Rydwan, konnica i kategorie piechoty są wykluczone (l. 1512-1514), więc NIE kitują.
- `canShoot` = `rangedBase && ammoLeft > 0` (l. 1491-1493).
- `rangedBase` = `_attackRangeFor(bu) >= 2` (l. 4658) (katapulta: zawsze, l. 4817).

### 1.2 Zwarcie: zatrzask, brak związania
- `_meleeLatched` (pole sceny, l. 2781): ustawiany przy pierwszym kontakcie wręcz (l. 8561, 8572); reset l. 3660, 11392. Zatrzask NIE jest blokadą ruchu i NIE jest przypisany do jednostki.
- Brak pojęcia strefy kontroli i brak statusu „związany”. Zbiór `engaged` (`private engaged = new Set<string>()`, l. 2791) jest używany do pierwszego ciosu (l. 9592-9594, 9829-9835), nie do ruchu.
- Reguła po ciosie: `_doAttack` (l. 9311) — gdy `_fullMoveRuleActive` (l. 9337-9344), ustawia `struckRound` (ONE_STRIKE, l. 9325) i owija `done` w `_continueAfterStrike` (l. 9363, marker CONT_MOVE l. 9364).
- `_fullMoveRuleActive` (l. 9337-9344): wymaga `_meleeLatched` (marker FULLMOVE_LATCH, l. 9338), braku oblężenia (`siegeWallCol`), braku `routed`, i wyłącza się dla ręcznego rozkazu gracza (l. 9340-9341).
- `_strikeOnArrival` (l. 9347-9349): cios na dojściu po zatrzasku.
- `_resumeFullMoveAfterPlan` (l. 6203; marker RESUME_AFTER_PLAN l. 6204) — wznowienie ruchu po planie.
- Pościg: `PURSUIT_REPLAN` (l. 5930) dotyczy wyłącznie celu z `routed` (l. 2066; ustawienie l. 10500).

### 1.3 Strzelec zaatakowany wręcz
- Brak zakazu odskoku dla strzelca. KITE (l. 7008-7040) uruchamia się przy `dist <= 2` dla jednostek `primaryRanged`, więc piechur-strzelec zaatakowany wręcz może cofnąć się o jedno pole, jeśli istnieje wsteczny kafel z zasięgiem (l. 7307). Jeśli nie — strzela z miejsca.
- Strzelec z pociskami po ataku wręcz STRZELA dalej (SHOOT, l. 7389+, `_doAttack` → `canShoot` → `_doRangedAttack`, l. 9332). Ta ścieżka nie rozróżnia „zaatakowany wręcz”.
- Komentarz l. 9311-9315: cios nie jest kontrowany w tej samej akcji; atakowany oddaje cios przy własnej aktywacji.
- Morale i ucieczka: `routed` (l. 2066, 10477-10500). Zasada ręcznej bitwy z Q70=A (tylko ruchy gracza i ucieczka) NIE jest wydzielona w kodzie jako osobna reguła — NIE USTALONO, gdzie dokładnie jest egzekwowana.

### 1.4 Parametry dystansowych (units.json, odczyt 2026-12-07)

Kolumny: dyst = „Atak dystansowy”, zas = „Zasięg ataku (hex)”, poc = „Ilość pocisków”, wr = meleeAttack/weaponDamage.

| Jednostka | Kultura | Rola | dyst | zas | poc | wr |
|---|---|---|---|---|---|---|
| Procarz | — | Dystans | 4 | 4 | 15 | 1/0 |
| Oszczepnik | — | Dystans | 4 | 2 | 6 | 1/0 |
| Łucznik | — | Dystans | 4 | 3 | 12 | 2/2 |
| Oszczepnik Zulu | Zulusi | Dystans | 5 | 2 | 10 | 1/0 |
| Procarz (Huaracoc) | Inkowie | Dystans | 4 | 5 | 15 | 1/0 |
| Oszczepnik (Estólica) | Inkowie | Dystans | 5 | 2 | 6 | 1/0 |
| Łucznik egipski | Egipt | Dystans | 5 | 4 | 12 | 1/0 |
| Łucznik nubijski | Egipt | Dystans | 6 | 5 | 16 | 1/0 |
| Łucznik sumeryjski | Sumerowie | Dystans | 4 | 4 | 14 | 1/0 |
| Łucznik akadyjski | Sumerowie | Dystans | 5 | 4 | 14 | 1/0 |
| Łucznik asyryjski | Asyria | Dystans | 4 | 4 | 14 | 2/2 |
| Rydwan egipski | Egipt | Flanka | 10 | 3 | 14 | 12/10 |
| Konnica łucznicza asyryjska | Asyria | Flanka | 12 | 2 | 20 | 8/6 |
| Jeździec z oszczepami | Słowianie | Flanka | 14 | 2 | 5 | 12/10 |
| Katapulta | — | Oblężnicza | 4 | 6 | 10 | 0/0 |
| Hastati | Rzymska | Wręcz | 4 | 2 | 2 | 7/7 |
| Wojownik germański | Germanie | Wręcz | 4 | 2 | 4 | 6/5 |
| Medżaj (Gwardia Faraona) | Egipt | Wręcz | 3 | 2 | 6 | 10/10 |
| Thorakites | Grecja | Wręcz | 6 | 2 | — | 5/4 |
| Drużynnik | Słowianie | Wręcz | 7 | 2 | — | 7/6 |
| Evocati | Rzymianie | Wręcz | 6 | 2 | — | 8/8 |
| Gwardzista z champi | Inkowie | Wręcz | 5 | 2 | — | 7/6 |
| Triari | Rzymska | Wręcz | 0 | — | — | 8/10 |
| Wojownik tyrreński | Rzymska | Wręcz | 0 | — | — | 7/5 |
| Gaesatae | Celtowie | — | 0 | — | — | 7/5 |

Uwagi do danych (zarzut 3 przyjęty):
- Medżaj: zasięg 2 (nie 3); Atak dystansowy 3; pociski 6. Poprzedni raport błędnie podał zasięg 3.
- Dystansowi bez liczby pocisków (pole „—”) z Atakiem dystansowym > 0: Thorakites, Drużynnik, Evocati, Gwardzista z champi. Gaesatae, Triari, Wojownik tyrreński: Atak dystansowy 0 (brak strzału). Poprzedni raport pominął czterech pierwszych.
- Łucznicy, procarze, oszczepnicy (wszystkie kultury) mają wręcz 1-2 i wd 0-2.

### 1.4a Pusta liczba pocisków = pocisków nieskończenie wiele (NOWE, ustalone w kodzie)
- `ammoCount` (battleScene.ts, komentarz l. 1460-1476): pusta lub nienumeryczna wartość „Ilość pocisków” → `Infinity` (nieograniczona liczba strzałów). Skończona wartość → ta liczba rzutów, potem walka wręcz.
- Skutek: Thorakites, Drużynnik, Evocati i Gwardzista z champi (Atak dystansowy > 0, pociski „—”) strzelają dziś W NIESKOŃCZONOŚĆ (rangedBase = zasięg >= 2, l. 4658). Jednostki z liczbą w danych (np. Łucznik 12, Procarz 15) mają skończoną liczbę rzutów.
- Gaesatae, Triari, Wojownik tyrreński: `rangedBase` = false (dyst 0, zasięg „—”), walczą tylko wręcz. Gaesatae ma dyst 0 (poprzedni raport: błędnie tylko Thorakites jako brak pocisków).
- Wniosek: dispatch zakładał „brak pocisków = brak rzutów”. Wg kodu te jednostki są dziś najtrwalszymi strzelcami w armii. To zmienia zakres salwy „jak Hastati” (sekcja 3.3).

### 1.5 Rydwany i konnica łucznicza (ODPOWIEDŹ NA ZARZUT 2)
- `_cavalryAction` (l. 6694). Krok 1 (l. 6703-6704): jeśli przylega wróg niebędący włócznią (`_cavAdjacentNonSpear`, l. 6673), wywołuje `_doAttack(ru, adjGood, done)`.
- `_doAttack` (l. 9311-9335): przy `canShoot(attacker)` (l. 9332) wywołuje `_doRangedAttack` (l. 9877), który zużywa pocisk (`ammoLeft -= 1`, l. 9887-9891) i strzela do przylegającego wroga.
- Wniosek (potwierdzony kodem): rydwan egipski (14 pocisków, zasięg 3), konnica łucznicza (20, zasięg 2) i jeździec z oszczepami (5, zasięg 2) STRZELAJĄ DO PRZYLEGAJĄCEGO WROGA, dopóki mają pociski, zamiast walczyć wręcz. Nie kitują (wykluczone z `primaryRanged`, l. 1512-1514), więc po wyczerpaniu pocisków wracają do walki wręcz.
- Zatrzask i reguła po ciosie działają dla konnicy tak samo (`_strikeOnArrival` l. 6770-6771, 6830-6831; `_continueAfterStrike` przez `_doAttack`).
- NIE USTALONO: pełne zachowanie konnicy po ataku wręcz (czy w `_cavalryAction` ścieżki ucieczki/rozdzielenia istnieją poza l. 6694-6831) — wymaga czytania całej funkcji, nie zrobiono w tej rundzie.

### 1.6 AI i tryb ręczny
- Jednostki bez rozkazu / AUTO: `_rangedAction` z `ru.rangedKite` (domyślnie true, l. 4679, 4827, 5601).
- Tryb ręczny: `_fullMoveRuleActive` wyłącza regułę po ciosie dla jednostek sterowanych ręcznie (l. 9340-9341). Zachowanie komputera w ręcznym — Q71=B (TaskList #375).

### 1.7 Pliki wskazane w dispatchu (ODPOWIEDŹ NA ZARZUT 2, część „pominięto”)
- unit-power.ts, auto-battle-power.ts: NIE odwołują się do `primaryRanged/rangedKite/canShoot/isRanged` (grep = 0). Siła jednostki dystansowej liczy się z danych, bez rozróżnienia zwarcia. Wpływ zmiany na siłę: do ustalenia przy paczce danych (P1).
- ai.ts: 2 trafienia — `isRanged` (l. 3593) i przypadek „dystans <= 3 od miasta” (l. 4862). Decyzja AI o kiting NIE jest w ai.ts; jest w battleScene.ts (sekcja 1.6).
- combat.ts: `isRangedUnit` (l. 816) i mnożnik 1.5 dla strzelców/kawalerii (l. 686-689), atak dystansowy vs obrona (l. 1039-1040). Ten mnożnik to balans walki, nie zachowanie ruchu — zmiana zwarcia go nie rusza.
- siegeDefenders.ts: 0 odwołań do strzałów; obrońcy oblężenia nie kitują tą ścieżką.
- city-towers.ts: `strongestRangedUnitForEra` (l. 96-105) wybiera najmocniejszą jednostkę „Dystans” do wieży. Wpływ zwarcia na łuczników na murach/w wieżach: NIE USTALONO (zob. decyzja 9).

---

## 2. Pomiar stanu obecnego

### 2.1 Co zmierzono (ten przebieg, na BAZIE f3239c6ea)
- Harness: gra/tools/battle-after-strike-test.cjs (AS_MANUAL=0, domyślne scenariusze bitwa_duza_pole, konnica, rzym_grecja; ziarna 1,2,3). Wszystkie 9 bitew zakończone bez timeoutu. Log i JSON w pomiary/.
- Sonda rejestruje każdą KONTYNUACJĘ PO CIOSIE (`_continueAfterStrike`): stronę, flagę ranged, flagę mounted, kroki i kąty.
- Wynik (suma z logu, zgodna z sumą agregatów): atk 2791 kontynuacji (201 z ruchem, 437 kroków), def 3724 (176, 406).
- Podział (agregat w pomiary/afterstrike-base-m0-agregat.md):
  - strzelcy (flaga ranged), atk: 1721 kontynuacji, z krokami 129, kroków 248; def: 1018 / 10 / 12;
  - konnica (mounted, nie ranged), atk: 550 / 64 / 173; def: 370 / 68 / 202;
  - piechota wręcz, atk: 520 / 8 / 16; def: 2336 / 98 / 192.

### 2.2 Czego NIE zmierzono (zgodnie z zarzutem 1)
- Sonda NIE rejestruje, czy strzelec ZAATAKOWANY wręcz (a) odskakuje (KITE), (b) strzela dalej, czy (c) walczy wręcz. Kontynuacje to ruch po własnym ciosie, nie reakcja na cios.
- Udział czasu strzelców w zwarciu, skutek na wynik (łucznicy vs piechota, konnica łucznicza vs piechota, rydwany): NIE ZMIERZONO.
- Flaga `ranged` w sondzie: jej dokładna definicja NIE USTALONO (sonda czyta ru.ranged; nie czytałem jego przypisania).
- Plan nowej sondy (osobny temat, nie w tej rundzie): zdarzenie „cios wręcz w strzelca” w `_doMeleeAttack` i `_doAttack` (dla celu z `primaryRanged`) z zapisem: następna akcja strzelca (KITE / SHOOT / melee) i liczba kroków odskoku; plus udział tur w zwarciu i długość bitwy. Zakres: 3 scenariusze × 5 ziaren, na BAZIE, bez zmian gry.

Uwaga: wynik 2.1 mierzy ruch PO CIOSIE, nie reakcję strzelca na cios. Nie wolno go używać jako dowodu na (a)(b)(c).

---

## 3. Plan zmiany (jednolity model)

### 3.1a Reguła jednolita (rozstrzyga sprzeczność 3.1 vs 3.2 pkt 3; zarzut 4)
Dla każdej jednostki dystansowej (rangedBase = true, w tym rydwan, konnica łucznicza, jeździec z oszczepami, Medżaj):
1. Przed pierwszym ciosem wręcz w tę jednostkę: strzela do wroga w zasięgu, także do PRZYLEGAJĄCEGO (wymaganie właściciela); zużywa pocisk; KITE jak dziś dla `primaryRanged`.
2. Od chwili pierwszego ciosu wręcz w tę jednostkę ("zaatakowana wręcz") jest ZWIĄZANA: nie strzela, nie kituje, nie odskakuje; walczy wręcz parametrami meleeAttack/weaponDamage z zasięgiem 1, bez zużycia pocisków.
3. Po wyczerpaniu pocisków: jak 2, bez warunku ataku.
4. Przełącznik jest jeden: pierwszy cios WRĘCZ wroga (nie strzał) przechodzi strzelca na walkę wręcz. Strzał przylegającego wroga, który nie zadał jeszcze ciosu wręcz, pozostaje strzałem (pkt 1). Ten zapis rozstrzyga zarzut 4: sekcja 3.2 pkt 3 w r1 („strzał do przylegającego, jeśli są pociski”) jest zastąpiona tym punktem.
Przeciwieństwo „związany” = sekcja 3.2.

### 3.2 Definicje
- ZWARCIE (związanie): dwie wrogie jednostki, z których jedna zadała cios wręcz drugiej, są związane wzajemnie (`engagedWith`, zbiór par; zob. 3.5 pkt 1). Związanie trwa do śmierci lub rozbicia (routed) jednego z nich (zob. decyzja 2 — zmiana zwarcia przy odejściu atakującego).
- Związana jednostka: nie wykonuje ruchu poza polami sąsiadującymi z tym wrogiem; nie odskakuje (chyba że wyjątek rzymski, 3.7); może walczyć wręcz z wiążącym.
- Związanie NIE wiąże jednostek trzecich: jednostka zaatakowana strzałem (nie wręcz) nie jest związana (decyzja 4).
- Zmiana celu: związana jednostka atakuje WIĄŻĄCEGO; może zostać zaatakowana przez trzeciego wroga, o ile ten przylega (decyzja 10); flankowanie działa dalej (wróg może stanąć na boku, bo to pole sąsiadujące z wiążącym).

### 3.3 Dane (units.json) — P1, bez kodu
- Łucznicy, procarze, oszczepnicy (wszystkie kultury): meleeAttack i weaponDamage podnieść do wartości uzgodnionych w balansie (wartości NIE USTALONE; zob. sekcja 5, pomiar). Dziś 1-2 i 0-2.
- Dystansowi bez pocisków z dodatnim Atakiem dystansowym (Thorakites, Drużynnik, Evocati, Gwardzista z champi): ustawić jawną liczbę pocisków (wybór = decyzja 7) albo jawne 0 — bo dziś są nieskończone (sekcja 1.4a). Bez tej zmiany „salwa do wyczerpania” nie istnieje.
- Medżaj: klasyfikacja (decyzja 6). Dane: zasięg 2, dyst 3, pociski 6, rola Wręcz.
- Piechota z oszczepami „jak Hastati” (decyzja 7): salwa z zasięgu 1 do wyczerpania pocisków, potem wręcz. Hastati: pociski 2; Wojownik germański: 4; Thorakites: — (do ustawienia, sekcja 1.4a).

### 3.4 Integracja z HYBRIDPLAN (R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1)
- Istnieje tylko 00-dispatch.md w tym katalogu; 30-obrona-claude.md z tamtej rundy NIE istnieje w gałęzi (zarzut 8 przyjęty). Integracja opiera się na dispatchu.
- Zakres HYBRIDPLAN zostaje: salwa do wyczerpania pocisków, potem wręcz; dochodzi reguła zwarcia z 3.1a/3.2, która zastępuje odskok „pod lepszy kąt” (Q64) dla nie-wyjątków.
- Jeden model: HYBRIDPLAN = część „po wyczerpaniu” jednolitego modelu; nie ma osobnej logiki odskoku ani osobnego zatrzasku.

### 3.5 Zmiany w battleScene.ts (kolejność: po integracji bitwy, przed HYBRIDPLAN; SEKWENCYJNIE z Q71=B)
Konkretne miejsca:
1. Pole `engagedWith` (zbiór par id) na RuntimeBattleUnit. Ustawiane w `_doAttack` (l. 9311) przy ciosie wręcz (nie przy strzale) po obu stronach pary. Relacja do istniejącego `engaged` (l. 2791): `engaged` zostaje jako zbiór „w kontakcie” dla pierwszego ciosu; `engagedWith` to nowy, per para, i tylko on wiąże ruch. Nie łączyć ich.
2. `_continueAfterStrike` (l. 9363) i `_fullMoveRuleActive` (l. 9337): wyjątek odskoku tylko dla jednostek z listy rzymskiej (3.7). Dla pozostałych po ciosie: stoją (`done()` bez ruchu, marker CONT_MOVE).
3. `_rangedAction` (l. 6996): jeśli `engagedWith` niepuste i wiążący żyje — nie wybieraj KITE (l. 7008-7040) ani SHOOT do przylegającego; walka wręcz (`_doMeleeAttack`). Gdy pocisków brak — to samo.
4. `_bestKiteShotStep` (l. 7307): wyłączony dla związanych (lub nie wywoływany).
5. `_cavalryAction` (l. 6694, krok 1 l. 6703-6704): dla związanej konnicy przy przylegającym wiążącym — `_doMeleeAttack`, nie `_doAttack` (który strzela).
6. Kolejność `_doAttack` (l. 9332): `canShoot` tylko dla niezwiązanych; dla związanych `_doMeleeAttack`.
7. `_strikeOnArrival` (l. 9347): cios na dojściu zachowuje się jak dziś dla nie-związanych; dla związanych nie dotyczy (już stoją).
8. `_resumeFullMoveAfterPlan` (l. 6203): po planie związany nie wznawia ruchu poza wiązaniem.
9. `PURSUIT_REPLAN` (l. 5930): bez zmian (dotyczy tylko routed).
10. Zatrzask `_meleeLatched` (l. 2781): zostaje globalny (pole sceny). Nie jest źródłem wiązania; wiązanie jest per para (`engagedWith`). Zmiana globalnego zatrzasku NIE jest w zakresie.

Ile jednostek może wiązać jedną: decyzja 11 (dodana; zob. sekcja 4). Bez odpowiedzi: wariant A = jedna (domyślnie).

### 3.6 Tryby i odbiorcy (ODPOWIEDŹ NA ZARZUT 6 (ii))
- Tryb AUTO: jak 3.5.
- Tryb ręczny gracza: rozkaz klikiem zostaje bez zmian (`_fullMoveRuleActive` l. 9340-9341), ale zwarcie wiąże także w ręcznym: strzelec gracza zaatakowany wręcz nie odskoczy. To ograniczenie wynika z zasady właściciela; zakres pytania → decyzja 12 (dodana).
- Komputer w ręcznym: Q71=B (osobny temat #375).
- AI (AUTO bez rozkazu): ta sama reguła (zasada właściciela: ta sama dla gracza i AI).
- Łucznicy za linią (niezwarci): strzelają normalnie; KITE nie dotyczy, bo nie mają przylegającego wroga.
- Łucznicy na murach i w wieżach (siegeWall, city-towers): NIE USTALONO; decyzja 9.

### 3.7 Wyjątek rzymski (ODPOWIEDŹ NA ZARZUT 6 (iii), 7)
- Jednostki z wyjątkiem (lista z units.json, po NAZWIE, nie po polu „Kultura”, bo Evocati mają kulturę „Rzymianie”, a Hastati/Triari/Wojownik tyrreński „Rzymska”): Hastati, Triari, Wojownik tyrreński, Evocati.
- Ich efekt: po ciosie wręcz mogą odskoczyć na korzystniejszy kąt (Q64 zachowane) — tylko gdy NIE są związani. Pytanie, czy wyjątek działa, gdy są związani: decyzja 13.
- Balans: wyjątek daje przewagę manewrową; kierunek do zmierzenia (sekcja 5).

### 3.8 Wpływ na kandydata INTEG967 (ODPOWIEDŹ NA ZARZUT 6 (iv))
- Kandydat: refs/keep/INTEG967-r1-cand (f3239c6ea) = baza tego tematu.
- Fragmenty do wycofania/zmiany: `_continueAfterStrike` (l. 9363-…) „ruch do lepszego kąta” dla nie-wyjątków; `_fullMoveRuleActive` (l. 9337-9344) bez warunku związania; `_rangedAction` KITE (l. 7008-7040) bez warunku związania.
- Fragmenty do zostawienia: PURSUIT_REPLAN (l. 5930, pościg za routed — Q67=A), ONE_STRIKE (l. 9325), zatrzask (l. 2781).
- Czy cała paczka do przeprojektowania: TAK — reguła po ciosie została oparta na Q64, które ta decyzja zastępuje dla nie-wyjątków. Wdrożenie INTEG967 w obecnym kształcie: NIE.
- Kolejność: (1) zatwierdzenie planu i decyzji 1-13 → (2) nowy kandydat (P2) z pełnym zestawem testów z sekcji 6 → (3) dopiero potem integracja. INTEG967 nie jest blokowany, ale nie wchodzi bez P2.

### 3.9 Kolejność paczek (kryteria binarne)
- P1 dane units.json: melee/wd i liczby pocisków dla dystansowych; kryterium: test danych zielony (wartości z decyzji), zero zmian kodu.
- P2 zwarcie + blokada odskoku (battleScene.ts): kryterium: testy z sekcji 6 zielone; mutacje wykryte.
- P3 salwa „jak Hastati” (cały model przeszedł przez P2): kryterium: salwa z zasięgu 1 zużywa pociski, potem wręcz.
- P4 UI i teksty: podpowiedzi zasięgu, encyklopedia, poradnik (wiki zgodnie z TXTFIX); kryterium: strażnik tekstów zielony.
- P2 i Q71=B: SEKWENCYJNIE (ten sam plik).

### 3.10 Ryzyka
- NIE ZMIERZONO: długość bitew, skutek na wynik, AI (KITE w AI), tryb ręczny.
- Zmiana pustych pocisków (1.4a) zmienia siłę wszystkich czterech jednostek; dziś są bez limitu.

---

## 4. Decyzje do właściciela (język gry; warianty z konsekwencją)

Każda decyzja: wariant A/B, skutek dla gry, konsekwencja implementacyjna. Szczegóły techniczne są w szczegółach, nie w pytaniu.

1. Czy związana jednostka może uciec przy niskim morale? A: nie — zwarcie kończy tylko śmierć lub rozbicie. B: tak, ale tylko przy rozbiciu. Konsekwencja: A — wyłącza ucieczkę z morale dla związanych (P2); B — dodaje warunek rozbicia do ścieżki ucieczki.
2. Czy zwarcie ustaje, gdy atakujący zginie lub ucieknie? A: tak — obie strony wolne. B: nie — związana jednostka zostaje związana z następnym wrogiem, który do niej przylega. Konsekwencja: A — prosta reguła; B — wymaga kolejki wiążących.
3. Czy strzał do przylegającego wroga (zanim zada on cios wręcz) ma karę? A: bez kary (jak dziś). B: kara trafienia. Konsekwencja: A — bez zmiany; B — modyfikator w `_doRangedAttack`.
4. Czy jednostka zaatakowana strzałem (nie wręcz) też jest związana? A: nie — związanie tylko przez cios wręcz. B: tak — każdy cios wiąże. Konsekwencja: B rozszerza `engagedWith` o strzały; testy P2 zmieniają się.
5. Czy rydwany i konnica mogą oderwać się po ataku wręcz? A: nie — jak piechota. B: tak — jako jedyne. Konsekwencja: B wprowadza wyjątek mounted w `_cavalryAction`.
6. Czy Medżaj jest dystansowy (zasięg 2, dystans 3, pociski 6) czy wręczowy (rola Wręcz, wr 10/10)? A: dystansowy — strzela do pocisków. B: wręczowy — strzał z dystansu usunięty. Konsekwencja: A — brak zmian w klasyfikacji; B — zmiana danych roli i testów.
7. Które jednostki mają salwę „jak Hastati” (z zasięgu 1, potem wręcz)? Lista do zatwierdzenia: Hastati, Wojownik germański (już 2 i 4 pociski), Thorakites (dziś bez pocisków, dyst 6 — wymaga ustawienia pocisków), Drużynnik, Evocati, Gwardzista z champi (dziś nieskończone strzały). Warianty: A — tylko Hastati i Wojownik germański (reszta bez zmian); B — cała lista z liczbą pocisków dla każdej (wybór liczby wg balansu). Konsekwencja: B wymaga danych dla czterech jednostek; Gaesatae i Triari bez strzału zostają wręcz.
8. Czy związanie obejmuje oblężnicze i katapulty? A: nie — katapulta (wr 0) nie wiąże się. B: tak. Konsekwencja: B wymaga definicji wiązania dla oblężenia (siegeWall).
9. Wpływ na łuczników na murach i w wieżach. A: zwarcie nie dotyczy murów i wież (łucznicy strzelają). B: dotyczy. Konsekwencja: A — wyjątek w city-towers.ts; B — pełna reguła także tam.
10. Czy jednostka zaatakowana przez drugiego wroga może zmienić cel? A: nie — wiąże się z pierwszym wrogiem do końca zwarcia. B: tak — może przejść na drugiego. Konsekwencja: B zmienia wybór celu w `_rangedAction` i `_cavalryAction`.
11. Ile jednostek może związać jedną? A: jedną (domyślnie). B: do dwóch (flankowanie dwóch). Konsekwencja: B wymaga licznika wiążących w `engagedWith`.
12. Czy związany strzelec w ręcznym trybie gracza może odskoczyć na rozkaz? A: nie — zasada zwarcia obowiązuje także ręcznie. B: tak — rozkaz gracza nadpisuje zwarcie. Konsekwencja: B wyłącza wiązanie w ręcznym (`_fullMoveRuleActive`).
13. Czy wyjątek rzymski (Hastati, Triari, Wojownik tyrreński, Evocati) działa, gdy są związani? A: nie — związany nie odskakuje nawet Rzymianin. B: tak — tylko Rzymianie odskakują mimo związania. Konsekwencja: B daje przewagę Rzymianom w zwarciu; wymaga pomiaru balansu przed/po.

Wpływ na długość bitew (zarzut 7): zwarcie może wydłużyć bitwę (dłużej w zwarciu, mniej ucieczek). Propozycja: pomiar przed/po na tych samych ziarnach (sekcja 5), bez wymyślonych liczb.

---

## 5. Balans i pomiar przed/po (kierunek; bez wymyślonych liczb)
- Łucznicy tracą KITE: spodziewany skutek — łatwiej je dopaść. Zmierzyć: udział kontaktów wręcz strzelców, długość bitwy, udział wygranych (pomiar nowej sondy, sekcja 2.2).
- Konnica łucznicza i rydwany: dziś strzelają w zwarciu; zmiana odbiera im strzał w zwarciu. Zmierzyć skutek na wynik vs piechota.
- Wyjątek rzymski (decyzje 13): zmierzyć przewagę manewrową przed/po.
- Dystansowi z nieskończonymi pociskami (1.4a): po ustawieniu liczby pocisków zmierzyć zużycie.

---

## 6. Testy (ODPOWIEDŹ NA ZARZUT 8)

Istniejące, sprawdzone w gra/tools:
- battle-pursuit-move-behavior-test.cjs — markery ONE_STRIKE, RESUME_AFTER_PLAN (l. 6204).
- battle-neverrout-hold-test.cjs — neverRout/zwykli uciekinierzy; dotyka ucieczki z morale (decyzja 1).
- battle-pursuit-ally-claim-test.cjs — pościg/claim sojusznika; dotyka zmiany celu (decyzja 10).
- battle-after-strike-test.cjs — ruch po ciosie (CONT_MOVE l. 9364); wymaga zmiany asercji A1 dla nie-wyjątków (stoi).
- battle-melee-attack-doctrine-test.cjs — doktryna ataku wręcz.

Nowe scenariusze (czerwony → zielony), każdy z asercją:
- S1 „związany nie odskakuje”: łucznik przylegający do piechoty, cios wręcz → w następnej akcji 0 kroków odskoku i brak KITE. Czerwony dziś (KITE l. 7008-7040 się uruchamia), zielony po P2.
- S2 „dystansowy zaatakowany wręcz nie zużywa pocisków”: łucznik z 12 pociskami po ciosie wręcz → licznik pocisków bez zmiany po następnych N aktywacjach.
- S3 „przed ciosem wręcz strzela do przylegającego”: łucznik bez zwarcia przy wrogu → strzał zużywa pocisk (potwierdza decyzję 3 wariant A).
- S4 „konnica łucznicza zwarta walczy wręcz”: konnica przylegająca do wrogiego wiążącego → brak `_doRangedAttack` w logu.
- S5 „wyjątek rzymski”: Hastati zaatakowany wręcz i nie związany → może odskoczyć (Q64 zachowane). Zielony po P2.
- S6 „wiązanie per para”: dwie piechoty, jedna związana z jedną wrogą → druga może ruszyć (asercja: brak wiązania trzeciego).
Mutacje (wykrycie = czerwony):
- M1: usunąć /*ONE_STRIKE*/ (l. 9325) → test ONE_STRIKE czerwony.
- M2: usunąć /*FULLMOVE_LATCH*/ (l. 9338) → S1 czerwony.
- M3: usunąć /*CONT_MOVE*/ (l. 9364) → S5 czerwony (ruch zwarty).
- M4: pominąć warunek `engagedWith` w `_rangedAction` → S1 czerwony.

---

## 7. Dotychczasowe uwagi (nie-zarzuty)
- Plik 10-operator-claude.md (runda 1) zostaje bez zmian; ten raport go zastępuje w sprawach wskazanych przez Evaluatora.
- pomiary/NIE-ZMIERZONO.md zaktualizowany: pomiar (a)(b)(c) nadal NIE ZMIERZONO (sekcja 2.2).

---

## 8. NIE ZMIERZONO (zbiorczo)
- Udział czasu w zwarciu strzelców; skutek na wynik; zachowanie strzelca zaatakowanego wręcz (kroki, strzał, walka): NIE ZMIERZONO.
- Pełne zachowanie `_cavalryAction` po ataku wręcz: NIE USTALONO.
- Łucznicy na murach i w wieżach: NIE USTALONO.
- Definicja flagi `ranged` w sondzie: NIE USTALONO.
- Długość bitew przed/po: NIE ZMIERZONO.

---

## 9. Commit
Zapis raportu i pomiarów w tym katalogu; commit tylko ścieżek allowlisty (bez `git add -A`), z podpisem zgodnie z konfiguracją repo.

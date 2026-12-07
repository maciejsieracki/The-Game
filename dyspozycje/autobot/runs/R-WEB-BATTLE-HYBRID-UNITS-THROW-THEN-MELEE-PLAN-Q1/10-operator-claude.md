# R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat planistyczny — zero zmian kodu i danych)
TEMAT: R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1
GOAL: plan zmiany dla jednostek hybrydowych (zwarcie + pociski/rzut): zasięg wręcz 1 oraz osobny zasięg dystansowy; rzuty w liczbie równej zapasowi pocisków, po wyczerpaniu atak wręcz według wspólnych reguł zwarcia; porównanie W1/W2 z rekomendacją.
BAZA: f3239c6ea1af3acd271f3b07b4a454f13c18e458 (origin/main, = refs/keep/INTEG967-r1-cand)
ZMIANY-COMMIT: tylko ten plik raportu (brak zmian gra/src, gra/data, gra/tools).
RUNDY: 1/5

Uwaga o wejściu: w gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0` brak pliku `00-dispatch-DODATEK-claude.md` dla tego tematu. Pracowałem według sekcji ZADANIE z `00-dispatch.md` (pkt 1–5). Lukę rozstrzygam założeniem: pomiary sceny bitwy wykonano tylko w zakresie odczytu kodu (patrz pkt 3).

---

## 1. Spis jednostek (z gra/data/units.json, 75 wpisów)

Wszystkie jednostki z `Ilość pocisków` liczbową > 0 lub `Zasięg ataku (hex)` ≥ 2 lub `Atak dystansowy` > 0.

### 1a. Jednostki hybrydowe (rola Wręcz lub Flanka, z pociskami)

| Jednostka | Rola | Atak (wręcz) | Uderzenie | Atak dystansowy | Zasięg | Pociski | Ruch w bitwie | Uwagi (skrót) |
|---|---|---|---|---|---|---|---|---|
| Hastati | Wręcz | 6 | 6 | 4 | 2 | 2 | 3 | pilum — 2 rzuty przed zwarciem |
| Medżaj (Gwardia Faraona) | Wręcz | 10 | 8 | 3 | 2 | 6 | 4 | elitarna, max 1 |
| Wojownik germański | Wręcz | 6 | 7 | 4 | 2 | 4 | 4 | frama do pchnięcia i rzutu |
| Rydwan egipski | Flanka | 8 | 12 | 10 | 3 | 14 | 6 | rydwan-łucznicy |
| Konnica łucznicza asyryjska | Flanka | 14 | 10 | 12 | 2 | 20 | 6 | silny ostrzał przed zwarciem |
| Jeździec z oszczepami | Flanka | 14 | 12 | 14 | 2 | 5 | 6 | lekka konnica leśna |

Każda z tych jednostek ma osobną wartość ataku wręcz (`Atak`, `Uderzenie`) i dystansowego (`Atak dystansowy`). Uwaga: wartości `Atak dystansowy` w tabeli są z units.json (dane, które czyta gra). W komentarzach kodu część wartości jest inna — patrz pkt 6, rozbieżności.

### 1b. Jednostki zwarcia z `Atak dystansowy` > 0 i BEZ pocisków (rola Wręcz)

Te jednostki mają `Zasięg ataku (hex)` = 2 i `Atak dystansowy` > 0, ale `Ilość pocisków` = „—” (puste). Patrz pkt 2 — w kodzie oznacza to amunicję nieograniczoną.

| Jednostka | Atak | Uderzenie | Atak dystansowy | Zasięg | Pociski |
|---|---|---|---|---|---|
| Drużynnik (Słowianie) | 8 | 7 | 7 | 2 | — |
| Thorakites | 7 | 6 | 6 | 2 | — |
| Evocati | 9 | 8 | 6 | 2 | — |
| Gwardzista z champi (Inkowie) | 8 | 7 | 5 | 2 | — |

### 1c. Czysto dystansowe (rola Dystans)

Procarz, Oszczepnik, Łucznik, Oszczepnik Zulu (Izijula), Procarz (Huaracoc), Oszczepnik (Estólica), Łucznik egipski, Łucznik nubijski, Łucznik sumeryjski, Łucznik akadyjski, Łucznik asyryjski. Wszystkie z `Ilość pocisków` > 0 i `Zasięg ataku (hex)` 2–5. Nie są przedmiotem zmiany; dla łuczników `Atak` (wręcz) = 4–5, więc walka wręcz jest słaba.

### 1d. Oblężnicze

Katapulta — rola Oblężnicza, `Atak` 1, `Uderzenie` 0, `Atak dystansowy` 4, `Zasięg` 6, `Pociski` 10. Obsługiwana osobną ścieżką (`_isCatapult`, `_siegeMachineRange`); poza zakresem, ale trzeba ją wykluczyć z każdej zmiany semantyki zasięgu.

### 1e. Jednostki spoza tabel, sprawdzone
Gaesatae, Berserker, Konnica lancowa asyryjska, Wojownik (`Atak dystansowy` 0, `Zasięg —`). Ich komentarze w render/*.ts mówią o `Atak dystansowy` 0 — zgodnie z danymi. Nie są hybrydami.

---

## 2. Stan obecny w kodzie (gra/src/battle/battleScene.ts po INTEG967)

### 2a. Zasięg bazowy
- `attackRange(bu)` (battleScene.ts:1444–1452): jeśli `Zasięg ataku (hex)` ≥ 2 → zasięg = ta wartość. Jeśli `Atak dystansowy` > 0 → zasięg = max(2, zasięg). Inaczej 0 (sąsiedztwo).
- `isRanged(bu)` (1454): zasięg ≥ 2.
- `_attackRangeFor(bu)` (7881–7886): zasięg × mnożnik cywilizacji (`civAttackRangeMultiplier`), min 1.
- `rangedBase` ustawiane z `_attackRangeFor(bu) >= 2` (battleScene.ts:4658, 4817, 18288) oraz `isRanged(bu)` (5576). Pole jest STATYCZNE — nie zmienia się, gdy pociski się skończą.
- `range` (runtime) to zasięg bazowy (5573–5574 `range`, `rangeBase`).

### 2b. Amunicja
- `ammoCount(bu)` (1476–1487): czyta `Ilość pocisków` (lub ASCII). Puste/„—” → **Infinity** (nieograniczona). Liczba → floor.
- `ammoLeft` startuje z `ammo0` (4660, 4819, 5578, 18290). Pasek amunicji: 10363–10372.
- Zużycie: `_doRangedAttack` (battleScene.ts:9889–9891): `ammoLeft -= 1` przy każdym rzucie (tylko gdy finite).
- `canShoot(ru)` (1491) = `rangedBase && ammoLeft > 0`. To jest DYNAMICZNE przełączenie na zwarcie.

### 2c. Wybór ataku (dispatch)
- `_doAttack` (9311–9333): jeśli `_fullMoveRuleActive` → ustawia `struckRound`, zawija `done` w `_continueAfterStrike`; następnie `canShoot` → `_doRangedAttack`, inaczej `_doMeleeAttack`. Jeden cios na jednostkę na rundę po zatrzasku (`ONE_STRIKE`, 9318).
- Zasięg w zależności od amunicji: `reach = canShoot(ru) ? ru.range : 1` (8959, 8977, 9013). Po wyczerpaniu pocisków zasięg spada do 1 — to już działa.
- Decyzja aktywacji: `_rangedAction` (6996+) dla `canShoot` (19050–19100, 6458, 6548, 6563): KITE (cofnięcie przy `primaryRanged` i zwarciu wroga w odległości ≤ 2) → SHOOT (stój, strzel) → APPROACH (idź do zasięgu). Jedna akcja na aktywację.
- `isPrimaryRanged` (1509–1531): tylko kategorie łucznik/procarz/oszczepnik (i nazwy). Hastati, Medżaj, Wojownik germański, Rydwan, Konnica, Jeździec: `primaryRanged = false`.

### 2d. Rozpoznanie zwarcia (kluczowe dla reguły po ciosie Q72/Q64)
- `_meleeContactNow()` (8551–8555): zwarcie = żywa, nierozbita jednostka z `!u.rangedBase` (pole statyczne), która może atakować z pola. Hybryda z `rangedBase = true` NIGDY nie liczy się do zwarcia, nawet bez pocisków.
- `_meleeLatched` ustawiane tylko przez kontakt (8561, 8572). Reguła „pełny ruch, cios, ruch dalej” (`_fullMoveRuleActive`, 9318+) wymaga zatrzasku → hybryda może nie wejść w regułę po ciosie.
- Lista linii: `meleeLine` (7128) też filtruje `!u.rangedBase`. `_rangedFiringStepStaysBehindMelee` (8667) i `_isWallCrownShooter` (7817) używają `rangedBase` jako statycznej cechy strzelca.
- **Wniosek z kodu (NIE ZMIERZONO):** po wyczerpaniu pocisków Hastati wykonuje ciosy wręcz z zasięgiem 1 (reach 1, `_doMeleeAttack`), ale dla reszty bitwy jest traktowany jako strzelec (`rangedBase`). To jest przyczyna, dla której reguła zwarcia nie „łapie” hybrydy. To jest hipoteza z kodu, do potwierdzenia pomiarem (pkt 3).

### 2e. Rzuty w turze
- Jedna akcja aktywacji = jeden cios (komentarz 9303–9306, „ONE BLOW per action”). Rzut nie jest wielokrotny w jednej aktywacji. Pilum Hastati: 2 pociski = 2 aktywacje (2 rundy), nie 2 rzuty w tej samej turze.
- Odnowienie amunicji: NIE USTALONO (nie znaleziono w odczycie kodu; sprawdzić `ammoLeft =` poza inicjalizacją — brak trafień w grep poza 9890).

### 2f. AI, auto-bitwa, tryb ręczny
- AI: ta sama ścieżka `_rangedAction` / `_doAttack`, bo rozgrywa ją ta sama scena. Osobnych gałęzi AI dla pocisków nie znaleziono w `ai.ts` (brak `missileAttack`/`ammo` w ai.ts — grep).
- Tryb ręczny (`_manualMode`, `shootingEnabled`): `shootingEnabled === false` wymusza zwarcie (6183, 19020). Reguła po ciosie dla graczy ręcznych jest wyłączona dla jednostek bez trybu AUTO (`_fullMoveRuleActive`, 9318–9322). Szczegóły ręcznego UI: NIE USTALONO w tym przebiegu.

### 2g. Gdzie `Zasięg ataku (hex)` i `Atak dystansowy` są czytane (grep gra/src)
| Plik:linia | Użycie | Dotknięte zmianą semantyki? |
|---|---|---|
| battleScene.ts:1426, 1446–1447, 7857, 7901 | zasięg bazowy, strzał | TAK — rdzeń zmiany |
| battleScene.ts:7817, 7839, 8290, 8316, 8452, 8552–8615, 8667–8670 | `rangedBase` / `primaryRanged` / `!rangedBase` | TAK — zwarcie i zatrzask |
| game/combat.ts:124–130, 225–226 | mapowanie pól do modelu walki | TAK (nazewnictwo, typy) |
| game/unit-power.ts:122, 169 | `missileAttack` w sile jednostki (`fieldPower`) | TAK — siła liczy `Atak dystansowy` niezależnie od liczby pocisków |
| game/city-towers.ts:77, 82 | wieże miast (zasięg w kaflach) | NIE — wieże dotyczą jednostek strzelających z miasta; zmiana zasięgu wręcz nie powinna ich dotknąć, ale trzeba sprawdzić, czy wieża bierze `Zasięg ataku (hex)` hybrydy |
| ui/cityPanel.ts:8319–8324, ui/unitInfoCard.ts:301–302, ui/entityCards/unitAdapter.ts:250–261, ui/hexContextTooltip.ts:908 | wyświetlanie „Zasięg” i „Pociski” | TAK — trzeba pokazać dwa zasięgi |
| data/loader.ts:61–63 | typ wiersza jednostki | TAK — nowe pola |
| ai.ts, auto-bitwa | brak bezpośredniego użycia pól | NIE (działa przez scenę) |

---

## 3. Pomiar stanu obecnego (tylko odczyt)

| Pomiar | Wynik |
|---|---|
| Lustrzana bitwa 10 vs 10 z Hastati (narzędzia SIDESYM-r1-fc, refs/keep/SIDESYM-r1-fc de618fa90) | NIE ZMIERZONO — w worktree brak `node_modules`; instalacja i headless run nie wykonane w tej rundzie |
| Liczba rzutów Hastati w turze i na bitwę | NIE ZMIERZONO (z kodu: 1 rzut na aktywację, 2 aktywacje na 2 pila) |
| Kroki po ciosie po wyczerpaniu pocisków | NIE ZMIERZONO |
| Wojownik germański (ten sam scenariusz) | NIE ZMIERZONO |
| Hipoteza „zwarcie nie łapie hybrydy” (2d) | NIE ZMIERZONO — do potwierdzenia testem skryptowym (`battle-full-move-strike-test.cjs` lub nowym skryptem odczytu) |

Pomiar wymaga `npm ci --ignore-scripts` w worktree (ok. 0,6–1 GB) i uruchomienia harnessu. Zalecam wykonać go jako osobny temat pomiarowy przed decyzją, nie w tej rundzie (temat planistyczny).

---

## 4. Plan zmiany

### 4a. Dane
- Nowe pola w units.json: `Zasięg wręcz (hex)` (domyślnie 1) i `Zasięg dystansowy (hex)` (dla hybryd = dotychczasowy `Zasięg ataku (hex)`, dla czysto dystansowych bez zmiany).
- Migracja 76 wpisów (75 jednostek + ewentualny duplikat): wartości istniejące przechodzą bez zmiany; hybrydy: wręcz = 1.
- Pole `Atak dystansowy` i `Ilość pocisków` bez zmiany semantyki.
- Eksport danych: NIE uruchamiać `npm run export-data` ani `build` w gra/ (zakaz z dispatchu). Zmiana wymaga skryptu eksportu wykonanego przez osobną bramkę.
- typy: gra/src/types/unit.ts, gra/src/data/loader.ts:61–63, gra/src/game/combat.ts:124–130 — dodać pola i mapowanie.

### 4b. Bitwa (battleScene.ts)
- `attackRange` → rozdzielić na `meleeRange(bu)` (1 dla hybryd) i `rangedRange(bu)` (dotychczasowy). `rangedBase` zamienić na dynamiczne `canShoot` przy wszystkich miejscach zwarcia (`meleeLine` 7128, `_meleeContactNow` 8552, 8608/8615, 8667–8670). To usuwa błąd z pkt 2d.
- Wariant W1 (dwa zasięgi): rzut dopóki `ammoLeft > 0` i cel w `rangedRange`; po wyczerpaniu → zwarcie zasięg 1 z regułą po ciosie.
- Wariant W2 (zasięg 1, podwójne uderzenie): w jednej aktywacji wszystkie rzuty (`ammoLeft` razy), potem jeden cios wręcz. Wymaga zmiany `ONE_STRIKE` (9318) na „ile rzutów + 1”, zmiany `_doAttack` (9311) i `_rangedAction` (6996) — najbardziej inwazyjny wariant.
- Licznik pocisków: bez zmian (`_doRangedAttack` 9889).
- Reguła po ciosie (`_continueAfterStrike` 9363): dla hybryd po zatrzasku — po ostatnim uderzeniu, zgodnie z Q64=A.
- AI i auto-bitwa: korzystają z tych samych ścieżek; test regresji dla AUTO i dla trybu ręcznego (`shootingEnabled`).
- Tryb ręczny: rozkazy gracza nie zmieniają się (Q70=A): jednostka wykonuje tylko ruchy wskazane przez gracza, poza ucieczką.

### 4c. Ocena siły, ekonomia, AI, teksty
- unit-power.ts:122 liczy `missileAttack` niezależnie od liczby pocisków. Dla W1 trzeba rozdzielić: wartość wręcz = `Atak`/`Uderzenie`, dystansowa = `Atak dystansowy` × min(1, pociski / k). Decyzja o wzorze: pytanie do właściciela (pkt 5).
- Teksty: wiki/poradnik (`gra/src/game/wiki*`, opisy jednostek), unitInfographic, unitInfoCard.ts:301, cityPanel.ts:8323, unitAdapter.ts:250. Dodać pokazanie dwóch zasięgów.

### 4d. Balans (kierunek, bez wymyślonych liczb)
- W1: hybrydy zachowują inicjatywę z dystansu (ryzyko: za silne przy dużej liczbie pocisków — Konnica łucznicza 20 pocisków, Medżaj 6).
- W2: hybryda traci przewagę dystansu, zyskuje przewidywalną salwę przed zwarciem; najmniej zmian w silniku, ale zmienia pozycjonowanie.
- Co zmierzyć przed/po: liczba rzutów na bitwę, straty w pierwszej rundzie, czas bitwy 10 vs 10, udział zwycięstw hybryd vs czysto wręcz.

### 4e. Testy do zmiany/dodania (istniejące w gra/tools)
- battle-full-move-strike-test.cjs (ONE_STRIKE, CONT_MOVE, CONT_REATTACK)
- battle-full-move-gaps-measure.cjs (pomiar kroków po ciosie)
- battle-pursuit-move-behavior-test.cjs, battle-pursuit-ally-claim-test.cjs
- battle-deploy-cavalry-flanks-test.cjs (oszczepnik/łucznik z `Zasięg ataku` 2 i 4)
- zelazo-jezdziec-oszczepami-real-render-test.cjs (Jeździec z oszczepami: 5 drzewc = Ilość pocisków)
- battle-large-mixed-doctrine-matrix-test.cjs (zasięg w matrycy doktryn)
- Nowe: test czerwony→zielony dla `meleeRange` = 1 dla hybryd; test W2 „wszystkie rzuty przed ciosem”; test mutacyjny `_meleeContactNow` z `rangedBase` zamiast `canShoot`.

### 4f. Kolejność prac i paczki
1. Paczka A (dane + typy + loader + UI tekst): bez zmiany zachowania; osobny temat, może równolegle z dokumentacją.
2. Paczka B (bitwa: zwarcie dynamiczne `canShoot` zamiast `rangedBase`, zasięg wręcz 1 po wyczerpaniu): sekwencyjnie po integracji bieżących zmian battleScene.ts (Q71=B, #375, i INTEG967 — oba w tym samym pliku).
3. Paczka C (W1 lub W2 — wybór właściciela): zależna od B.
4. Paczka D (siła, AI, auto-bitwa, testy mutacyjne): po C.
Kryteria binarne każdej paczki: testy z 4e zielone, bramki budowy w gra/ (poza zakazem `npm run build` w gra/ przy pomiarze), brak zmian poza allowlistą tematu.

### 4g. Ryzyka i NIE ZMIERZONO
- Pkt 2d (hybryda nie łapie zwarcia) to hipoteza z kodu — NIE ZMIERZONO.
- Liczba rzutów i kroków po ciosie — NIE ZMIERZONO.
- Odnowienie amunicji — NIE USTALONO (brak w kodzie).
- Drużynnik, Thorakites, Evocati, Gwardzista z champi: `Zasięg ataku` 2 i `Atak dystansowy` > 0, bez pocisków — z kodu (pkt 2b) amunicja nieograniczona, więc zasięg 2 jest stały. Do potwierdzenia pomiarem i do decyzji właściciela (pkt 5).
- Ryzyko regresji dla Katapulty (`_isCatapult`) i muru (`_isWallCrownShooter`).

---

## 5. Rozbieżności danych (do wyjaśnienia przed zmianą)

Komentarze w kodzie podają inne wartości niż units.json:
- Jeździec z oszczepami: komentarz `zelazo-jezdziec-oszczepami-opus5.ts:6` mówi `Atak dystansowy: 2`; units.json ma 14.
- Konnica łucznicza asyryjska: `zelazo-konnica-asyryjska-opus5.ts:96` mówi `Atak dystansowy: 6`; units.json ma 12.
- Rydwan egipski: `braz-rydwan-konny-opus5.ts:85` mówi `Atak dystansowy 6, Pociski 14`; units.json ma dystans 10, pociski 14.
Gra czyta units.json. Komentarze są nieaktualne albo dotyczą starszej wersji — do poprawy w osobnej paczce tekstów, nie w tej zmianie.

---

## 6. Decyzje do właściciela (w języku gry; bez pytań ABC — redakcja po turnieju C-018)

1. Czy rzut hybrydy ma zasięg 2 (W1: najpierw rzuty z dystansu, potem zwarcie), czy zasięg 1 z podwójnym uderzeniem (W2)? Rekomendacja Operatora: W1, bo zmienia najmniej zachowania i pasuje do obecnego zamiaru gry; W2 jest prostszy w kodzie, ale zabiera hybrydom dystans. (Uwaga: wg właściciela W2 jest „najrozsądniejsza” — decyzja należy do właściciela.)
2. W W2: ile rzutów na turę? Zgodnie ze zgłoszeniem — tyle, ile zapasu pocisków (2 pila = 2 rzuty przed ciosem).
3. Czy jeździec z oszczepami i konnica łucznicza też mają tę regułę (pociski w jednej turze)?
4. Czy siła rzutu zależy od `Atak dystansowy` niezależnie od liczby pocisków (obecnie tak — unit-power.ts:122)?
5. Czy po rzutach jednostka ma pozostały ruch w tej samej turze?
6. Czy pociski się odnawiają (obecnie: nie ustalono w kodzie, brak odnowienia)?
7. Jednostki z zasięgiem 2 bez pocisków (Drużynnik, Thorakites, Evocati, Gwardzista z champi): czy mają mieć nieograniczony ostrzał z dystansu, czy zostać zwarciem?
8. Wpływ na siłę Hastati i Medżaja oraz koszt — wymaga pomiaru po zmianie, nie decyzji teraz.

---

## 7. Czego NIE ZMIERZONO (jawnie)
- Wszystkie pomiary stanu obecnego (pkt 3): NIE ZMIERZONO (brak node_modules; nie uruchomiono harnessu).
- Odnowienie amunicji: NIE USTALONO.
- Ręczne UI rozkazów dla hybryd: NIE USTALONO w tym przebiegu.
- Zachowanie AI przy hybrydach poza ścieżką sceny: NIE USTALONO.

DEPLOY/PUSH: NIE WYKONANO
NASTĘPNY KROK: pomiar stanu obecnego (osobny temat, harness SIDESYM) i decyzje 1–7 od właściciela; po decyzjach paczka A i B.

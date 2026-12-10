# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — raport Operatora, runda 3/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/ w repo, zero zmian w testach)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalić przyczynę zastoju oblężenia na B7 (ebfb05805: remis po 150 rundach, atakujący 28 / obrońca 27) i rozstrzygnąć (a) zamierzone wg M1/M2, (b) błąd, (c) pułapka dla gracza.
BAZA: ebfb05805 (B7); poprzedni etap `refs/keep/SIEGESTALL-r2-fc` fd526f00d. Kopie robocze POZA repo: `/home/user/vb-siege-r3` (B7 + mutacje + tracer), `/home/user/vb-siege-base` (886a4736a + ten sam harness). Po pracy kopie do usunięcia (patrz BLOKADY/sprzątanie).
ZMIERZONE NA POZIOMIE MAKSYMALNYM (zasada testowania): atkhp=1 (100% HP atakującego), defhp=0.04, siege=1, mur zbudowany (`builtBuildingIds: mury`), preset oblezenie_duze (największy dostępny), tryb skip. Poziomy niższych HP atakującego nie mierzone (zbędne wg zasady).
ZMIANY/COMMIT: wyłącznie katalog `runs/R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1/` (ten raport + `pomiary/r3/`). Zero zmian w `gra/`.

## 0. Wynik w jednym akapicie (język skutku dla gry)

Przy szturmie na miasto z murem **bez machin oblężniczych** atakujący na B7 nie rozstrzyga bitwy, bo (1) piechota z oszczepami (Hastati) po zmianach B3 jest „piechotą wręcz” i zgodnie z M1/M2 nie wolno jej bić obrońców na murze — to **zamierzone**; ale (2) **łucznicy atakującego, których M2 w ogóle nie dotyczy, też stoją bez ruchu**, bo reguła „strzelec czeka za linią piechoty” (`_rangedFiringStepStaysBehindMelee`) bierze za „linię” piechotę, która właśnie jest unieruchomiona przez M2 — to **błąd/skutek uboczny (kandydat (b))**. Efekt zmierzony: w całej bitwie (150 rund) padły **tylko 4 strzały** (jeden łucznik w rundach 39–42, zabity 1 obrońca), a **połowa armii atakującego (5 Hastati + 7 łuczników) nie ruszyła się z pola startowego ani o jedną kratkę**. Po obejściu tej reguły (patch P1, tylko kopia) bitwa kończy się zwycięstwem atakującego w 27 rundach na ziarnach 3 i 5; na ziarnie 1 nadal remis, bo łucznicy atakującego (zasięg 3) giną od łuczników na murze (zasięg 6) — to już zgodne z regułami muru. Z machinami (katapulta + taran + wieże) bitwa rozstrzyga się zarówno na bazie, jak i na B7. Poprzednia „obalona” hipoteza z r2 (mutacja A) była **błędnie zbudowana** (patrz pkt 1.3) — gate łuczników NIE został obalony, tylko źle wyłączony.

## 1. Mechanizm — dokładna ścieżka decyzji (pkt 1 zadania)

Metoda: tracer w kopii (`pomiary/r3/src/r3-siege-entry.ts`) owija na instancji sceny metody `_activateUnit`, `_engagedLockStep`, `_executeGroupDoctrineStep`, `_rangedAction`, `_rangedForwardStep`, `_bestForwardStep`, `_rangedFiringStepStaysBehindMelee`, `_compactAttackAllowsStep`, `_firstStepAlongPathToAttack`, `_doMove`, `_doAttack`, `_siegeMoveRefused`, `_fullMoveRuleActive` i loguje argumenty/wynik dla wskazanych jednostek. Surowe logi: `pomiary/r3/json/tr1-seed1.json` (atk10/11/12, r. 28–50), `tr2-seed1.json`, `tr3-seed1.json` (atk5/atk13, r. 1–3), `trA-seed1.json`.

### 1.1 Łucznik atk10 (zasięg 3), ziarno 1, runda 45 (powtarza się w każdej rundzie 33–150)

Numery linii z `battleScene.ts` @ ebfb05805:
1. `_activateUnit` (l. 6418) → `_engagedLockStep` = false → `_executeGroupDoctrineStep` (l. 19242). Gałąź doktryny „steady” + `canShoot` (l. 19290–19293) wywołuje `_rangedAction(ru, done)`; brak celu w zasięgu → `_rangedForwardStep` (l. 7172).
2. `_bestForwardStep` (l. 7226) zwraca poprawny krok na wolne pole **37,74** (stąd cel def8@40,74 jest w odległości 3 = w zasięgu).
3. **`stepAllowed(col)` (l. 7185–7187)**: `meleeLine && doctrine==='steady' ? this._rangedFiringStepStaysBehindMelee(ru, col) : this._compactAttackAllowsStep(ru, col)` → woła **`_rangedFiringStepStaysBehindMelee` (l. 8722–8736), który zwraca `false`**.
4. Przez to `stepKey = null` (l. 7186), fallback BFS `_fullMoveRuleActive` = false (l. 7188), więc **`if (!stepKey) { done(); return; }` (l. 7197)** — jednostka kończy aktywację bez kroku i bez strzału. Doktryna zwraca `true` (l. 19290–19293), nic więcej się nie dzieje.

Dlaczego gate zwraca false (log funkcji w `tr2-seed1.json`, r. 45): „sojusznicza linia wręcz” = `allies` (l. 8725–8727: żywi, nie konni, `!rangedBase`, nie machiny) = Hastati atk0@37,72 atk1@37,73 atk2@38,72 atk3@36,75 atk4@37,75 atk5–9@10,78..81. Najbliższy rząd (|Δrząd|=1: atk1, atk3, atk4) ma najmniej zaawansowaną jednostkę w kolumnie **36 (atk3)**; kandydat 37 > 36 → `progress(candidateCol) <= meleeLaneProgress` (l. 8735) = false. Te Hastati stoją, bo:
- `_siegeApproachRestricted` (l. 8369–8378): po B3 Hastati nie spełnia „strzelec” (`canShoot` false dla hybrydy, l. 1497) → jest „piechotą wręcz” → M2 blokuje podejście, a `_doMove`→`_siegeMoveRefused` (l. 8381, wołane z `_doMove`, l. 9292) odmawia kroku w strefę ostrzału obrońców;
- `_meleeBlockedByWall` (l. 8962–8973) wycina obrońców na murze z celów piechoty (`_makeCanAttackFromTest` l. 9059) — BFS `_firstStepAlongPathToAttack` (l. 9168) nie znajduje celu i zwraca null, więc zostaje tylko zachłanny `_stepToward` (l. 9016, wołany l. 8814).

### 1.2 Tył armii nigdy nie rusza (nowe ustalenie r3)

Trace `tr3-seed1.json`, runda 1 i 2 (identycznie do 150): **atk5** (Hastati, 10,78): `_firstStepAlongPathToAttack` → null (brak celu, jw.), `_stepToward` nie ma wolnego pola bliżej (wschód 11,78 zajęte przez atk6, południe zajęte), `_compactAttackAllowsStep(col 9)` = false. **atk13** (łucznik, 12,77): ten sam gate zwraca false w rundzie 1, bo najbliższa wręcz w rzędzie to atk5@10,78 (kolumna 10 < 13). Koniec stanu: atk5–9 stoją na 10–11,78–81, atk13–19 na 11–12,77–80 przez cały przebieg (`tr2-seed1.json` → `extra.atk`). To znaczy, że zamrożenie piechoty M2 + gate „za linią” blokuje **całą tylną połowę atakującego od rundy 1**, a nie tylko trzech łuczników z przodu.

### 1.3 Dlaczego r1/r2 „obaliły” hipotezę błędnie

Mutacja A z r2 (`pomiary/r2/mutA.cjs`) zamieniała `meleeLine && doctrine === 'steady' ? gate : compact` na `(col === col) || meleeLine && doctrine === 'steady' ? gate : compact`. Priorytet operatorów: `||` wiąże silniej niż `?:`, więc warunek stał się **zawsze prawdziwy → zawsze wołany gate** (odwrotnie niż zamierzone). Potwierdzone powtórzeniem: przy mojej kopii błędnej wersji (`!!MUT.A || ...`) trace nadal pokazywał wywołania gate i brak ruchu (`trA-seed1.json`). Po poprawnej mutacji (`MUT.A ? true : <oryginał>`) wynik się zmienia (pkt 3).

## 2. Zdarzenie śmierci def5 (pkt 2 zadania)

Z logu `_doAttack` (kopia, `tr2-seed1.json` → `attacks`, wszystkie ataki całej bitwy = **4**): `rn 39–42: atk11 (łucznik, 37,71) → def5 (falanga na murze 40,71, HP 2, odległość 3)`, amunicja atk11 12→9. Po 4 trafieniach def5 pada (HP 2). **To jedyne zdarzenie ataku w 150 rundach.** Po nim następny obrońca (def4@40,70) jest w odległości 4 > zasięg 3, a krok na kolumnę 38 blokuje ten sam gate (log atk11 r. 45: `_rangedFiringStepStaysBehindMelee(col 38) = false`). Brak jakichkolwiek ataków wręcz (zgodnie z M1/M2) i brak strzałów obrońców (żaden atakujący nie wchodzi w ich zasięg 6).

## 3. Mutacje i izolacja B3 (pkt 4 zadania) — ziarna 1 / 3 / 5

Wszystkie mutacje wyłącznie w kopii (`pomiary/r3/src/battleScene-mutacje-kopia.diff`), surowe wyniki `pomiary/r3/json/<label>-seedN.json`, log zbiorczy `pomiary/r3/json/iso.log`. Wynik = zwycięzca / rundy / (atakujący na mapie, obrońca na mapie).

| wariant | ziarno 1 | ziarno 3 | ziarno 5 |
|---|---|---|---|
| **B7 bez zmian (kontrola)** | remis 150 (28/27) | remis 150 (28/27) | remis 150 (28/27) |
| baza 886a4736a (kontrola, to samo pole `rounds` z harnessu r3) | atakujący 34 (28/0) | atakujący 34 (28/0) | atakujący 34 (28/0) |
| CS: `canShoot` ignoruje hybrydę (cofnięcie B3 fragment 1, l. 1497) | remis 150 (28/27) | remis 150 (28/27) | remis 150 (28/27) |
| UC: `_unitCanRangedAttack` bez wyłączenia (l. 12404) | remis 150 (28/27) | remis 150 (28/27) | remis 150 (28/27) |
| CS+UC | remis 150 (28/27) | remis 150 (28/27) | remis 150 (28/27) |
| SALVO: wyłączenie salwy w `_doAttack` (l. 9427) | remis 150 (28/27) | remis 150 (28/27) | remis 150 (28/27) |
| M2H: hybryda zwolniona z blokady M2 | remis 150 (27/26) | remis 150 (26/25) | remis 150 (27/26) |
| CS+UC+M2H | remis 150 (27/26) | remis 150 (26/25) | remis 150 (27/26) |
| RNG: `attackRange` bez `return 1` dla hybrydy (l. 1450, dodane w 424f23802) | remis 150 (28/28) | remis 150 (28/28) | remis 150 (28/28) |
| **CS+RNG** (hybryda znów strzela z zasięgu danych) | **atakujący 34 (28/0)** | **atakujący 34 (28/0)** | **atakujący 34 (28/0)** |
| CS+UC+RNG | atakujący 34 (28/0) | atakujący 34 (28/0) | atakujący 34 (28/0) |
| **A (poprawna): wyłączony gate „za linią” dla strzelców (l. 7185)** | remis 150 (23/25) | **atakujący 27 (28/0)** | **atakujący 27 (28/0)** |
| **P1 (patch do wglądu): gate pomija piechotę zamrożoną przez M2** | remis 150 (23/25) | **atakujący 27 (28/0)** | **atakujący 27 (28/0)** |

Wnioski:
- Żaden pojedynczy fragment B3 (`canShoot`, `_unitCanRangedAttack`, salwa) nie usuwa zastoju. Kontrola bazy i warianty CS+RNG pokazują, że **zmiana, która go wywołuje, to para: wyłączenie strzału hybrydy z dystansu (B3, l. 1497) razem z zasięgiem 1 dla hybrydy (`attackRange`, commit 424f23802, l. 1450)** — razem zmieniają Hastati ze strzelca zasięgu 3 w piechotę wręcz objętą M2. Przy takiej piechocie reszta armii (łucznicy) trafia w gate z pkt 1.
- Wejście w bisekcji r1 na 18519ecfa (B3) jest zgodne: przed B3 hybryda była strzelcem.
- Pole `rounds` dla bazy 886a4736a: 34 na ziarnach 1, 3, 5 (zmierzone harnessem r3 w kopii bazy). Dla commitów pośrednich (1052e6551, 17743c20e, 18519ecfa…) NIE MIERZONO ponownie w r3 (wyniki z r1: bez pola rounds).

## 4. K4 — oblężenie Z MACHINAMI (pkt 3 zadania)

Scenariusz zbudowany w kopii (nowy preset `oblezenie_machiny` w `testBattle.ts` — kopia, poza repo): atakujący 10 Hastati + 10 Łuczników + 8 Konnicy + **3 Katapulty + 1 Taran + 2 Wieże oblężnicze**; obrońca jak w oblezenie_duze (10 Falang + 10 Łuczników + 8 Konnicy na murze). Maks. parametry: atkhp=1, defhp=0.04, siege=1.

| wersja | ziarno 1 | ziarno 3 | ziarno 5 |
|---|---|---|---|
| baza 886a4736a | atakujący 48 rund (32/0) | atakujący 46 (33/0) | atakujący 59 (33/0) |
| B7 ebfb05805 | atakujący 62 (34/0) | atakujący 62 (34/0) | atakujący 62 (34/0) |

Wniosek K4: na B7 szturm z machinami się rozstrzyga (wygrywa atakujący, 62 rundy), więc **brak rozstrzygnięcia bez machin jest zgodny z M2 po stronie piechoty wręcz**. Nie jest to jednak tłumaczeniem całego zastoju: patrz pkt 1.2 i 3 (łucznicy).

## 5. Tryb AUTO vs skip

Spróbowano w tle (nohup, 1 Chromium, `DRV_TO=1700000`): `mode=auto`, ziarno 1, B7 bez zmian — **bez wyniku po 1707 s** (`timedOut: true`, `AUTOctl-seed1.json`); drugi przebieg AUTO (ziarno 3, mutacja P1) przerwał się błędem „browser has been closed” (`auto.log`). **Wniosek: AUTO vs skip NIE ZMIERZONO.** Argument z kodu (nie pomiar): `_roundCapVerdict` jest wspólnym kryterium dla skip, AUTO i ręcznej (komentarz l. 10318–10320, wywołania l. 10305/11179), a ścieżka decyzji jednostek (`_activateUnit` → doktryna) jest ta sama; zatem zastój dotyczy też AUTO, ale czas jego dojścia do remisu w headless nie został zmierzony.

## 6. K5 — co robi gra przy zastoju (kod @ ebfb05805)

- Werdykt sufitu: `_roundCapVerdict` (l. 10330–10336) — mur stoi i brak wyłomu → `siegeNoBreachMaxRounds` (l. 2621, 150 rund, `combat-params.json`) → REMIS „SZTURM ODPARTY”. Wołane z przewijania (`_runFastForward` l. 10305), z `_checkEnd` w AUTO i ręcznej (l. 11179) → `_finishDraw` (l. 10349–10361): obie strony zachowują ocalałych, ekran wyniku „remis”.
- Skutek na mapie (`main.ts` ~l. 43048–43060, komentarz R-OBLEZENIE-REMIS-MASZYNY-Q2=A): komunikat „Szturm: remis — wojska odepchnięte od murów, oblężenie zniesione”, `endMapSiege(city.id)`; miasto zostaje przy obrońcy; `applyPostBattleMap` przy remisie nie przyznaje strat ani nagród (`post-battle-map.ts` l. 609).
- Skutek dla gracza: czeka do 150 rund (w skip natychmiast, w AUTO długo), bez strat po żadnej stronie; musi wrócić z machinami lub czekać na głód. Skutek dla AI: ta sama ścieżka, oblężenie jest zdejmowane po remisie, więc **twarde zawieszenie kampanii AI nie wynika z kodu**; ponawianie szturmu bez machin w kolejnych turach NIE ZMIERZONO na poziomie kampanii (tylko harness bitwy).

## 7. KLASYFIKACJA (po dowodzie)

- **(a) zamierzone wg M1/M2:** piechota wręcz (Hastati po B3) bez machin nie bije obrońców na murze; z machinami szturm się rozstrzyga (pkt 4).
- **(b) BŁĄD / skutek uboczny:** gate „strzelec czeka za linią piechoty” (l. 7185 + 8722) traktuje piechotę unieruchomioną przez M2 jako linię natarcia. Skutek: cała tylna połowa armii atakującego nie rusza od rundy 1 (pkt 1.2), strzelcy nie biorą udziału, 4 strzały w 150 rundach. M2 nie dotyczy strzelców (l. 8372) — to więc nie jest reguła właściciela, tylko interakcja dwóch reguł.
- **(c) pułapka dla gracza:** częściowo — gracz bez machin i z samymi strzelcami za piechotą czeka 150 rund na remis bez żadnej wskazówki; AUTO daje ten sam skutek.

Ocena: klasyfikacja **(a)+(b)**. Poprawka (b) nie przywraca zwycięstwa bazowego: nawet z P1 na ziarnie 1 nie ma rozstrzygnięcia, bo łucznicy atakującego (zasięg 3) giną od łuczników na murze (zasięg 6; koniec bitwy: `MA-seed1.json` → `extra`: atk12–19 martwi lub w rozbiciu, def10–19 ze zdrowiem 1, 12 strzał). To zgodne z regułą „mur chroni obrońców przed krótkim zasięgiem”.

## 8. Proponowana minimalna poprawka (do wglądu, NIE w repo) i test czerwony→zielony

Patch: `pomiary/r3/src/patch-P1.diff` (1 funkcja `_rangedFiringStepStaysBehindMelee`): przy oblężeniu pomiń w „linii wręcz” jednostki z `_siegeApproachRestricted(u)`; gdy nie ma ruchomej linii — gate przepuszcza strzelców atakującego.

Test (czerwony → zielony, harness `r3-siege-entry`, siege=1, atkhp=1, defhp=0.04, skip): B7 = remis 150 rund na ziarnach 3 i 5 (**czerwony**), z P1 = zwycięstwo atakującego w 27 rundach, 28/0 (**zielony**). Ziarno 1: remis w obu wersjach (nierozstrzygnięte regułami muru, patrz pkt 7) — asercję należy ograniczyć do „strzelcy atakującego wykonują co najmniej N strzałów i wszystkie jednostki opuszczają pole startu”, a nie do wyniku bitwy. Test w repo nie zmieniany.

## 9. Pytanie do właściciela (propozycja, wymaga turnieju C-018 przed zadaniem; bez żargonu)

Sytuacja w grze: atakujesz miasto z murem, masz piechotę z oszczepami i łuczników, ale **bez katapult, taranu i wież**. Piechota stoi pod murem (zgodnie z Twoją zasadą). Teraz łucznicy też stoją z tyłu i nic nie robią, więc po 150 rundach jest remis i oblężenie się kończy, bez strat.

- A (Rekomendowane): **łucznicy idą naprzód i strzelają do obrońców na murze, choć piechota stoi.** Gracz zobaczy, że szturm bez machin kończy się albo szybkim zwycięstwem (obrońcy mają słabe zdrowie), albo stratą łuczników od łuczników na murze (mają dłuższy zasięg). Za: nikt nie czeka bez sensu; łucznicy mają sens w oblężeniu. Przeciw: bez machin da się czasem zdobyć miasto samymi łucznikami; łucznicy giną. Pracy: jedna reguła w bitwie + 1 test.
- B: **zostawić jak jest, ale skrócić czekanie** (np. remis po 30 rundach bez żadnego trafienia). Za: mniej nudy; nic nie zmienia w walce. Przeciw: łucznicy dalej bezczynni, co wygląda jak błąd.
- C: **zostawić jak jest.** Za: zero pracy. Przeciw: gracz widzi 150 rund bezczynności; połowa armii stoi na starcie.
Rekomendacja: A.

## 10. Czego NIE zmierzono (jawnie)

- Pole `rounds` dla commitów pośrednich między bazą a B7 w r3 (tylko baza i B7).
- Kampania AI na poziomie całej gry (ponawianie szturmu bez machin).
- Inne ziarna niż 1, 3, 5 i inne układy (np. mur z bramą, wyłomem).
- Tryb AUTO (real-time): wynik nie uzyskany (pkt 5).
- Zachowanie po stronie obrońcy konnicy (def20–27): stoi za murem w odległości 4–6 od konnicy atakującej (konnica atakująca jest związana M2 — `_siegeApproachRestricted`, gałąź konnicy l. 8373–8376); nie badane głębiej.

## BLOKADY

Brak blokad technicznych. Maks. 1 Chromium naraz zachowane. Podpis commitów: standardowy (bez obejść).

## RUNDY

3/5 (zużyte 3; zostają 2). Zrealizowane: pkt 1 (mechanizm, plik:linia), pkt 2 (def5), pkt 3 (K4), pkt 4 (izolacja B3), K5, K6/klasyfikacja, patch do wglądu.

## NASTĘPNY KROK

Evaluator / Final Control r3. Jeśli klasyfikacja (a)+(b) przyjęta: temat naprawczy (nowy ID, GAME) z patchem P1 + test i pytanie ABC (pkt 9) przez turniej C-018.

## UWAGI-DLA-ORKIESTRATORA

- Mutacja A z r2 była błędna (priorytet `||`/`?:`) — wnioski r2 „hipoteza gate obalona” należy uznać za nieważne.
- Zaobserwowano, że bez machin tylna połowa atakujących nie opuszcza pola startu (pkt 1.2) — niezależnie od wyniku bitwy to wada widoczna dla gracza.

DEPLOY/PUSH: NIE WYKONANO

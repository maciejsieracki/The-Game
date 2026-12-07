# R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (temat planistyczny — zero zmian kodu i danych gry)
TEMAT: R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1
GOAL: plan zmiany jednostek hybrydowych (zwarcie + rzut pociskami): zasięg wręcz 1 oraz osobny zasięg dystansowy; rzuty w liczbie zapasu pocisków, po wyczerpaniu atak wręcz według wspólnych reguł zwarcia; porównanie W1/W2 z rekomendacją zgodną z wypowiedzią właściciela.
BAZA: f3239c6ea1af3acd271f3b07b4a454f13c18e458 (origin/main); kandydat rundy 1: e74abb9b1 (czubek tej pracy: patrz pole sha w odpowiedzi).
ZMIANY-COMMIT: tylko pliki raportu w `dyspozycje/autobot/runs/R-WEB-BATTLE-HYBRID-UNITS-THROW-THEN-MELEE-PLAN-Q1/`: `30-obrona-claude.md` (nowy) oraz `evidence/measure-gaps-5seeds-current.json` i `.log` (wynik pomiaru). Brak zmian w gra/src, gra/data, gra/tools.
RUNDY: 2/5 (ostatni werdykt Evaluatora: FAIL, 7 zarzutów; decyzja wymagana: nie)

---

## 0. Odpowiedzi na zarzuty Evaluatora (073a3a04651872d2ec2aba2ea4d4f695ad760432)

| Nr | Zarzut (skrót) | Decyzja | Dowód / zmiana w planie |
|---|---|---|---|
| 1 | Pomiar stanu obecnego niewykonany | PRZYJMUJĘ, wykonane | `npm ci --ignore-scripts` w `gra/` (71 pakietów, 134 MB, exit 0). Pomiar istniejącym narzędziem `gra/tools/battle-full-move-gaps-measure.cjs` (sonda AUTO w Chromium, 5 ziaren × 5 składów, 25 przebiegów, exit 0). Wyniki w §3 i w `evidence/`. Hipoteza zwarcia (zarzut 2) potwierdzona częściowo, patrz §3. |
| 2 | Błędny opis mechanizmu zatrzasku w §2d | PRZYJMUJĘ | Sprawdzone w `battleScene.ts:8551–8580` i `:9318–9342`. `_meleeLatched` jest globalny dla bitwy. `_fullMoveRuleActive(ru)` sprawdza tylko zatrzask, `siegeWallCol`, `routed` i tryb ręczny; NIE sprawdza `rangedBase`. Zatem jednostka z `rangedBase` (Hastati, łucznicy) PODLEGA regule po ciosie i `ONE_STRIKE`, gdy zatrzask zapali inna jednostka. Błąd dotyczy tylko bitwy, w której nie ma żadnej jednostki bez `rangedBase` (zatrzask się nie zapala, reguła się nie włącza wcale). Poprawiony opis w §2d i §4b. |
| 3 | Tabela 1a czyta kolumnę `Atak`, silnik czyta `meleeAttack`/`missileAttack` | PRZYJMUJĘ | Silnik: `combat.ts:210` (`meleeAttack`), `combat.ts:224` (`missileAttack`), `battleScene.ts:9644` (`cuA.meleeAttack` w ciosie wręcz), `unit-power.ts:122` (`missileAttack`). Kolumna `Atak` NIE jest czytana w ścieżce walki; `battleScene.ts:7859` i `:7903` używają `weaponDamage`, a `Atak` tylko jako zapas awaryjny. Tabela poprawiona w §1a (cztery kolumny). |
| 4 | Rekomendacja W1 sprzeczna z treścią i §4b/§4d/§6 | PRZYJMUJĘ | Właściciel napisał, że wariant „zasięg 1 z podwójnym uderzeniem” jest „najrozsądniejszy”. Rekomendacja zmieniona na **W2**. Analiza wpływu na KITE i `primaryRanged` dodana w §4b.1. |
| 5 | Grep „Zasięg ataku” niekompletny | PRZYJMUJĘ | Pełny przegląd w §2g (poprawiony): `grep -rn -E "Zasięg ataku|Zasieg ataku" gra/src` (lista w §2g), a `gra/tools` 33 pliki (w tym testy). Dodane: `main.ts:38322`, `game/siegeDefenders.ts:158`, `render/units.ts:121,3263`, `render/jednostki-z3-plemiona.ts`, `render/braz-konnica-opus5.ts:82`, `render/zelazo-jezdziec-oszczepami-opus5.ts:6,65`, `render/zelazo-konnica-asyryjska-opus5.ts:96,1007`, `battleScene.ts:25,970,1436,1447,7888,12181`, `ui/hexContextTooltip.ts:677`. Wpływ oceniony w każdej pozycji (kolumna „zmiana semantyki”). |
| 6 | Odnowienie amunicji i ręczne UI „NIE USTALONO” | PRZYJMUJĘ | Odnowienie: `ammoLeft` jest przypisywane tylko przy starcie (`battleScene.ts:4660, 4819, 5578, 18290`; `ammo0` liczone z danych w `:4619, 4788, 5532, 18248`) i zmniejszane tylko w `:9890`. Brak jakiegokolwiek zwiększenia w bitwie: **odnowienia w bitwie NIE MA** (ustalone z odczytu kodu). Ręczne UI: `_unitCanRangedAttack` (`:12177–12186`) NIE sprawdza `ammoLeft`, a wywoływane jest tylko przy kursorze (`:12420`, `:12428`): kursor łuku pokaże się także przy zerowym zapasie. Ścieżka faktycznego rozkazu ręcznego: NIE ZMIERZONO. |
| 7 | Drobne: 76 vs 75; odsyłacz „pkt 6”; braz-rydwan 0 vs 6 | PRZYJMUJĘ | `units.json`: 75 wpisów (poprawione). Odsyłacz: rozbieżności danych są w §5 (poprawione). `gra/src/render/braz-rydwan-konny-opus5.ts:5` mówi „Atak dystansowy=0”, `:85` mówi „Atak dystansowy 6, Pociski 14”, a `units.json` ma 10. Dopisane do §5. |

---

## 1. Spis jednostek (z `gra/data/units.json`, 75 wpisów)

Wartości odczytane programowo z pliku (node). Kolumny: `Atak`/`Uderzenie`/`Atak dystansowy`/`Zasięg ataku (hex)`/`Ilość pocisków` to kolumny tabeli danych; `meleeAttack`, `weaponDamage`, `missileAttack` to kolumny, które czyta silnik walki (zarzut 3).

### 1a. Jednostki hybrydowe (rola Wręcz lub Flanka, z pociskami)

| Jednostka | Rola | Atak | Uderzenie | Atak dyst. | Zasięg | Pociski | meleeAttack (silnik) | weaponDamage | missileAttack (silnik) |
|---|---|---|---|---|---|---|---|---|---|
| Hastati | Wręcz | 6 | 6 | 4 | 2 | 2 | 7 | 7 | 4 |
| Medżaj (Gwardia Faraona) | Wręcz | 10 | 8 | 3 | 2 | 6 | 10 | 10 | 3 |
| Wojownik germański | Wręcz | 6 | 7 | 4 | 2 | 4 | 6 | 5 | 4 |
| Rydwan egipski | Flanka | 8 | 12 | 10 | 3 | 14 | 12 | 10 | 10 |
| Konnica łucznicza asyryjska | Flanka | 14 | 10 | 12 | 2 | 20 | 8 | 6 | 12 |
| Jeździec z oszczepami | Flanka | 14 | 12 | 14 | 2 | 5 | 12 | 10 | 14 |

Uwaga: „Atak” z danych (kolumna tabeli) różni się od `meleeAttack` używanego w walce (np. Hastati 6 vs 7, Konnica łucznicza 14 vs 8, Rydwan 8 vs 12). Plan siły (`unit-power.ts`) i wymiana ciosów (`battleScene.ts:9644`) operują na `meleeAttack`/`missileAttack`. Która rodzina jest „prawdą” dla decyzji balansowych — do rozstrzygnięcia przed pracami nad siłą (pytanie 4 w §6).

### 1b. Jednostki zwarcia z `Atak dystansowy` > 0 i BEZ pocisków (rola Wręcz)

Mają `Zasięg ataku (hex)` = 2, `Atak dystansowy` > 0, `Ilość pocisków` = „—” (puste). `ammoCount` (`battleScene.ts:1476–1487`) zwraca dla pustego pola `Infinity` (amunicja nieograniczona), więc zasięg 2 jest u nich stały.

| Jednostka | Atak | Uderzenie | Atak dyst. | Zasięg | meleeAttack | missileAttack |
|---|---|---|---|---|---|---|
| Drużynnik (Słowianie) | 8 | 7 | 7 | 2 | 7 | 7 |
| Thorakites | 7 | 6 | 6 | 2 | 5 | 6 |
| Evocati | 9 | 8 | 6 | 2 | 8 | 6 |
| Gwardzista z champi (Inkowie) | 8 | 7 | 5 | 2 | 7 | 5 |

### 1c. Czysto dystansowe (rola Dystans)
Procarz, Oszczepnik, Łucznik, Oszczepnik Zulu (Izijula), Procarz (Huaracoc), Oszczepnik (Estólica), Łucznik egipski, Łucznik nubijski, Łucznik sumeryjski, Łucznik akadyjski, Łucznik asyryjski. Wszystkie z pociskami > 0 i zasięgiem 2–5. Nie są przedmiotem zmiany.

### 1d. Oblężnicze
Katapulta: rola Oblężnicza, `Zasięg` 6, `Pociski` 10. Osobna ścieżka (`_isCatapult`, `_siegeMachineRange`); wykluczyć z każdej zmiany semantyki zasięgu.

### 1e. Jednostki spoza tabel, sprawdzone
Gaesatae, Berserker, Konnica lancowa asyryjska, Wojownik: `Atak dystansowy` 0, `Zasięg —`. Nie są hybrydami.

---

## 2. Stan obecny w kodzie (`gra/src/battle/battleScene.ts`, baza f3239c6ea)

### 2a. Zasięg bazowy
- `attackRange(bu)` (`battleScene.ts:1444–1452`): zasięg = `Zasieg ataku (hex)`; jeśli `Atak dystansowy` > 0, zasięg = max(2, zasięg); inaczej 0.
- `isRanged(bu)` (`:1454`): zasięg ≥ 2.
- `_attackRangeFor(bu)` (`:7881–7886`): zasięg × mnożnik cywilizacji, min 1.
- `rangedBase` ustawiane z `_attackRangeFor(bu) >= 2` (`:4658, 4817, 18288`) lub `isRanged(bu)` (`:5576`). Pole statyczne; nie zmienia się po wyczerpaniu pocisków.
- `range` (runtime) = zasięg bazowy (`:5573–5574`).

### 2b. Amunicja
- `ammoCount(bu)` (`:1476–1487`): pusta wartość → `Infinity`; liczba → `floor`.
- `ammoLeft` startuje z `ammo0` przy starcie każdej bitwy (`:4660, 4819, 5578, 18290`).
- Zużycie: `_doRangedAttack` (`:9889–9891`): `ammoLeft -= 1` przy każdym rzucie (tylko gdy skończona liczba).
- **Odnowienia w bitwie nie ma** (zarzut 6): jedyne przypisania to inicjalizacja i dekrement.
- `canShoot(ru)` (`:1491`) = `rangedBase && ammoLeft > 0`. Dynamiczne przełączenie na walkę wręcz.

### 2c. Wybór ataku (dispatch)
- `_doAttack` (`:9311–9333`): najpierw, jeśli `_fullMoveRuleActive` → `struckRound`, `done` zawijany w `_continueAfterStrike`; potem `canShoot` → `_doRangedAttack`, inaczej `_doMeleeAttack`.
- Reguła `ONE_STRIKE` (`:9318–9320`): `if (attacker.struckRound === this.roundNo) { done(); return; }` działa **przed** wyborem rodzaju ataku. Oznacza to: **po zatrzasku jednostka z pociskami (hybryda) też wykonuje co najwyżej jeden cios na turę, w tym rzut.** To ważne dla W1 (patrz §4b.2).
- Zasięg w zależności od amunicji: `reach = canShoot(ru) ? ru.range : 1` (`:8959, 8977, 9013`).
- Decyzja aktywacji `_rangedAction` (`:6996+`) dla `canShoot`: KITE (cofnięcie, gdy `primaryRanged` i wróg w odległości ≤ 2) → SHOOT (stój i strzelaj) → APPROACH (idź do zasięgu). Jedna akcja na aktywację.
- `isPrimaryRanged` (`:1509–1531`): tylko łucznik/procarz/oszczepnik (kategorie i nazwy). Hastati, Medżaj, Wojownik germański, Rydwan, Konnica, Jeździec: `primaryRanged = false`.

### 2d. Rozpoznanie zwarcia (poprawione wg zarzutu 2)
- `_meleeContactNow()` (`:8551–8555`): zwarcie = żywa, nierozbita jednostka z `!u.rangedBase` (pole statyczne), która może atakować z pola. **Hybryda z `rangedBase = true` nigdy nie liczy się do zwarcia**, nawet gdy nie ma pocisków.
- `_refreshMeleeLatch` (`:8561`, `:8572`): zatrzask `_meleeLatched` ustawiany przez kontakt dowolnej jednostki bez `rangedBase` i trwa do końca bitwy.
- `_fullMoveRuleActive(ru)` (`:9336–9342`): wymaga zatrzasku; NIE sprawdza `rangedBase`. Hybryda podlega regule po zatrzasku wywołanym przez kogoś innego.
- Konsekwencja: w bitwie, w której **wszystkie** jednostki mają `rangedBase` (np. składy Hastati + łucznicy), zatrzask nigdy się nie zapala i reguła po ciosie nie działa wcale. Potwierdzone pomiarem (§3, skład 1: 0 zderzeń w 5/5 przebiegów).
- Lista linii `meleeLine` (`:7128`), `_rangedFiringStepStaysBehindMelee` (`:8667`) i `_isWallCrownShooter` (`:7817`) używają `rangedBase` jako statycznej cechy strzelca.

### 2e. Rzuty w turze
- Z kodu: jedna aktywacja = jeden cios (komentarz `:9303–9306`, „ONE BLOW per action”). Po zatrzasku dochodzi `ONE_STRIKE` (§2c). Wniosek: **przy obecnym kodzie hybryda po zatrzasku wykonuje najwyżej 1 rzut na turę.** Zmierzone liczby rzutów na jednostkę NIE ZMIERZONO (§3).
- Pilum Hastati (2 pociski) = 2 tury z rzutem, nie 2 rzuty w jednej turze (przy obecnym kodzie).

### 2f. AI, auto-bitwa, tryb ręczny
- AI: ta sama ścieżka `_rangedAction`/`_doAttack`. W `ai.ts` brak `missileAttack`/`ammo` (grep).
- Tryb ręczny: `shootingEnabled === false` wymusza zwarcie (`:6183, 19020`). Reguła po ciosie jest wyłączona dla jednostek sterowanych ręcznie bez trybu AUTO (`_fullMoveRuleActive`, `:9336–9338`).
- Kursor w ręcznym UI: `_unitCanRangedAttack` (`:12177–12186`) sprawdza `rangedBase`/`primaryRanged` i zasięg `max(2, Zasieg ataku)`, ale NIE `ammoLeft`. Wywoływane tylko przy wyborze kursora (`:12420`, `:12428`). Ścieżka faktycznego rozkazu: NIE ZMIERZONO.

### 2g. Pełny przegląd użyć `Zasięg ataku (hex)` / `Atak dystansowy` (poprawiony wg zarzutu 5)
Polecenie: `grep -rn -E "Zasięg ataku|Zasieg ataku" gra/src` (lista poniżej; zweryfikowane numery linii), `gra/tools` (33 pliki). Osobno: `rangedBase` w `battleScene.ts` — 26 trafień (linie 1492, 2044, 4658, 4817, 5576, 7128, 7817, 7828, 7839, 8552, 8608, 8615, 8667, 8670, 12178–12179, 12839, 12928, 18288, 18537, 18708, 18852, 18870, 18981, 19139, 19581).

| Plik:linia | Użycie | Zmiana semantyki dotyczy? |
|---|---|---|
| `battleScene.ts:1436, 1447` (+ `attackRange` ok. 1444–1452) | komentarz i odczyt zasięgu bazowego | TAK — rdzeń |
| `battleScene.ts:25, 970` | komentarz nagłówkowy i stała `DEFAULT_RANGED_REACH = 2` | TAK — opis i domyślna wartość |
| `battleScene.ts:7859, 7888, 7903` | `weaponDamage`/`Atak` jako zapas; zasięg machiny oblężniczej vs mur | TAK — sprawdzić (mur, katapulta) |
| `battleScene.ts:12181` | `_unitCanRangedAttack` (zasięg ręcznego strzału, `max(2, …)`) | TAK — w W2 zasięg strzału = 1 |
| `battleScene.ts` linie `rangedBase` (lista wyżej), zwłaszcza 7128, 7817, 8552, 8608, 8615, 8667, 8670, 12178 | zwarcie, zatrzask, kursor | TAK — zwarcie i zatrzask |
| `game/combat.ts:126–127, 225` | mapowanie pól do modelu walki (`meleeAttack` z 210, `missileAttack` z 224) | TAK — nazewnictwo i typy |
| `game/unit-power.ts:122` | `missileAttack` w sile jednostki | TAK — siła niezależna od liczby pocisków |
| `game/city-towers.ts:80, 82` | zasięg wież miejskich (`num(u['Zasięg ataku (hex)'])`) | NIE dla zmiany wręcz; SPRAWDZIĆ, czy wieża czyta zasięg hybrydy |
| `game/siegeDefenders.ts:158` | pole `Zasieg ataku` = null dla obrońców oblężenia | NIE — dane syntetyczne |
| `main.ts:38322` | pole `Zasieg ataku` = null dla syntetycznej jednostki | NIE — dane syntetyczne; sprawdzić czy nie koliduje z W2 |
| `data/loader.ts:61–63` | typ wiersza (`Zasięg ataku (hex)`) | TAK — nowe pola |
| `ui/cityPanel.ts:8323` (`fight('Zasięg', …)`) | wyświetlanie | TAK — dwa zasięgi |
| `ui/unitInfoCard.ts:301` | wyświetlanie | TAK — dwa zasięgi |
| `ui/entityCards/unitAdapter.ts:250` | wyświetlanie „N hex” | TAK — dwa zasięgi |
| `ui/hexContextTooltip.ts:677` | tooltip zasięgu (komentarz i pole) | TAK — dwa zasięgi |
| `render/units.ts:121, 3263` | komentarze i przykłady | NIE (tylko komentarze); do poprawy w paczce tekstów |
| `render/jednostki-z3-plemiona.ts:533, 830, 1311` | komentarze | NIE (komentarze, nieaktualne) |
| `render/braz-konnica-opus5.ts:82` | komentarz (`—` dla czystej jednostki zwarcia) | NIE (komentarz) |
| `render/braz-rydwan-konny-opus5.ts:5, 85` | komentarze (sprzeczne: 0 vs 6 dystansu) | NIE (komentarz) — patrz §5 |
| `render/zelazo-jezdziec-oszczepami-opus5.ts:6, 65` | komentarz (`Atak dystansowy: 2`, dane: 14) | NIE (komentarz) — patrz §5 |
| `render/zelazo-konnica-asyryjska-opus5.ts:96, 1007` | komentarz (`Atak dystansowy: 6`, dane: 12) | NIE (komentarz) — patrz §5 |
| `render/zelazo-*` (pozostałe) | komentarze | NIE |
| `gra/tools/*` (33 pliki, m.in. `battle-large-mixed-doctrine-matrix-test.cjs`, `battle-deploy-cavalry-flanks-test.cjs`, `zelazo-jezdziec-oszczepami-real-render-test.cjs`, `rydwan-konnica-x2-test.cjs`, `combat-test.cjs`, `fortify-pole-test.cjs`, `structure-defense-bonus-test.cjs`, `battle-initial-placement-runtime-test.cjs`, `ranged-health-card-align-test.cjs`, `city-militia-no-defenders-test.cjs`, …) | fixture'y i asercje zasięgu | TAK — każdy test z asercją zasięgu do przeglądu w paczce testów (§4e) |

---

## 3. Pomiar stanu obecnego (wykonany w rundzie 2)

Narzędzie: `gra/tools/battle-full-move-gaps-measure.cjs` (`BFG_PART=measure`), bez zmian kodu. Sonda AUTO w Chromium (playwright, `/opt/pw-browsers/chromium-1228`), tryb pomiń, pełna bitwa 3D. Ziarna 1–5, składy 0–4 (indeksy z `COMPS`). Poziomy suwaków: NIE USTALONO — sonda używa ustawień domyślnych harnessu; zasada maksimum (dyspozycja, pkt testowy) nie została w tym przebiegu spełniona i jest to zaznaczone jako luka. Surowe dane: `evidence/measure-gaps-5seeds-current.json`, log: `evidence/measure-gaps-5seeds-current.log`.

Składy (z `COMPS` w narzędziu, atakujący vs obrońca):
- skład 0: Hastati 8 + Łucznik 6 + Konnica 4 vs Hastati 14
- skład 1: Łucznik 10 + Hastati 6 vs Hastati 10 + Łucznik 4
- skład 2: Łucznik 8 + Konnica 6 vs Hastati 8 + Konnica 4
- skład 3: Konnica 8 + Hastati 6 vs Hastati 8 + Łucznik 6
- skład 4: Hastati 12 + Łucznik 4 vs Hastati 10 + Konnica 4

| Skład | Przebiegi | Z zderzeniem wręcz | Aktywacje strzelców po zderzeniu | Zmarnowany ruch (szeroko) | Podwójny cios | Zwycięzca |
|---|---|---|---|---|---|---|
| 0 | 5 | 5/5 | 181–262 (łącznie w grupie) | 68,3% (wg składu) | 0 | atakujący 5/5 |
| 1 | 5 | **0/5** | 0 | — | 0 | obrońca 5/5, 32–35 rund |
| 2 | 5 | 5/5 | 61–128 | NIE ZMIERZONO w tym zestawieniu | 0 | mieszany |
| 3 | 5 | 5/5 | 64–74 | NIE ZMIERZONO w tym zestawieniu | 0 | atakujący 5/5 |
| 4 | 5 | 5/5 | 167–265 | NIE ZMIERZONO w tym zestawieniu | 0 | obrońca 5/5 |

Podsumowanie (wg `TOTALS`): 25 przebiegów, 20 z zderzeniem wręcz; 2909 aktywacji strzelców po zderzeniu; pula ruchu 8727; pozostało 5519 (**63,2% zmarnowane szeroko**, 8,1% „niewyjaśnione” przy wąskiej definicji). Podwójny cios: **0** we wszystkich 25 przebiegach (mechaniczny niezmiennik `≤1 cios na aktywację` trzyma). Ruch po ciosie u doktryn wyłączonych z reguły: 0.

Co to znaczy dla hipotez:
- **Hipoteza „zatrzask nie łapie hybryd” (§2d): potwierdzona w wariancie skrajnym.** Skład 1 (same jednostki z `rangedBase`, poza brakiem zderzenia) nie daje ani jednego zderzenia wręcz w 5/5 przebiegów, a bitwa kończy się zwycięstwem obrońcy po 32–35 rundach. To jest efekt zatrzasku niezapalanego przez jednostki z `rangedBase` (potwierdzone kodem §2d). Sonda raportuje brak zderzenia przez `firstContact` (nie czyta `_meleeLatched` bezpośrednio); stąd „potwierdzona w wariancie skrajnym”, nie pełne.
- **Liczba rzutów Hastati na turę i na bitwę: NIE ZMIERZONO.** Narzędzie mierzy zmarnowany ruch strzelców, a nie liczbę rzutów na jednostkę. Z kodu (§2c): po zatrzasku co najwyżej 1 cios/rzut na turę dla każdej jednostki (`ONE_STRIKE`). Potwierdzenie wymaga osobnego pomiaru liczby zdarzeń `_doRangedAttack` na jednostkę.
- **Kroki po ciosie po wyczerpaniu pocisków (Hastati): NIE ZMIERZONO w osobnym scenariuszu.** Ogólny wynik „63% zmarnowane” dotyczy wszystkich strzelców, nie tylko hybryd.
- **Wojownik germański: NIE ZMIERZONO.**
- **Ręczny rozkaz hybrydy: NIE ZMIERZONO** (sonda pracuje w AUTO).

---

## 4. Plan zmiany (poprawiony)

### 4a. Dane
- Nowe pola w `units.json`: `Zasięg wręcz (hex)` (domyślnie 1) i `Zasięg dystansowy (hex)` (dla hybryd = dotychczasowy `Zasieg ataku (hex)`; dla czysto dystansowych bez zmiany).
- Migracja: 75 wpisów (nie 76). Wartości istniejące przechodzą bez zmiany; hybrydy: wręcz = 1.
- `Atak dystansowy` i `Ilość pocisków` bez zmiany semantyki danych; zmiana dotyczy odczytu.
- Pola siły (`meleeAttack`, `missileAttack`, `weaponDamage`) — decyzja, które są źródłem prawdy dla siły hybryd, przed Paczką D (pytanie 4 w §6).
- Eksport danych: nie uruchamiać `npm run export-data`/`build` w `gra/` (zakaz z dispatchu).
- Typy: `gra/src/types/unit.ts`, `gra/src/data/loader.ts:61–63`, `gra/src/game/combat.ts:124–130`.

### 4b. Bitwa (`battleScene.ts`)

**Wspólne ustalenia z §2 (dotyczą obu wariantów):**
1. Zatrzask `_meleeContactNow`/`_refreshMeleeLatch` musi liczyć jednostkę zwarciową wg bieżącej zdolności do walki wręcz (`canShoot` przy zasięgu 1 albo brak `rangedBase`), a nie wg statycznego `rangedBase`. Bez tego bitwa Hastati + łucznicy nie zapala zatrzasku (§3, skład 1).
2. `_fullMoveRuleActive` i `ONE_STRIKE` (`:9318–9320`) muszą być przeprojektowane dla hybryd: obecnie hybryda po zatrzasku ma 1 rzut na turę, co wyklucza wariant W1 bez zmiany tej reguły.
3. Tryb ręczny (`shootingEnabled`) i kursor (`:12177–12186`) muszą uwzględniać `ammoLeft` i nowy zasięg.

**W1 (dwa zasięgi):** rzut dopóki `ammoLeft > 0` i cel w `Zasięg dystansowy`; po wyczerpaniu zwarcie z zasięgiem 1. Wymaga zmiany `ONE_STRIKE` dla hybryd (rzut nie może być ograniczony do jednego na turę), co łamie zasadę „jeden cios na turę” dla wszystkich.

**W2 (zasięg 1, salwa i potem cios; rekomendowany — patrz §4b.1):** w jednej aktywacji wszystkie rzuty, każdy z zasięgu 1, zgodnie z zapasem pocisków, a po wyczerpaniu jeden cios wręcz.

### 4b.1 Porównanie W1/W2 z rekomendacją (poprawione wg zarzutu 4)

Rekomendacja: **W2** — zgodnie z wypowiedzią właściciela („zasięg jeden, ale podwójne uderzenie… najpierw uderzenie oszczepami… po wyrzuceniu wszystkich oszczepów dopiero przechodzi do ataku wręcz… z dystansu wtedy zawsze z jeden… to byłoby najrozsądniejsze”). Operator nie wybiera wariantu za właściciela; jest to rekomendacja zgodna z jego słowami.

| | W1 (zasięg 2 i wręcz 1) | W2 (zasięg 1, salwa + cios) |
|---|---|---|
| Co zobaczy gracz | Hybryda strzela z dystansu, potem idzie do zwarcia | Hybryda podchodzi do wroga, rzuca wszystkie oszczepy i bije raz |
| Zmiana gry | Zachowuje inicjatywę z dystansu; ryzyko przy 20 pociskach (konnica łucznicza) | Traci przewagę dystansu, zyskuje przewidywalną salwę przed zwarciem |
| Implementacja | `attackRange` rozdzielone; `ONE_STRIKE` dla hybryd zmienione; `_rangedAction` z dwoma zasięgami; zatrzask wg `canShoot` | `reach` = 1 dla hybryd; pętla rzutów w aktywacji; `ONE_STRIKE` liczy osobno rzuty i cios; `_rangedAction` SHOOT zmienia się na „stój przy wrogu i rzucaj”; zatrzask wg zasięgu 1 |
| Testy | `battle-full-move-strike-test.cjs` (asercja „max 1 cios na aktywację” dla hybryd); `battle-ranged-approach-regression-test.cjs`; nowe testy zasięgu | jak wyżej + osobna asercja „salwa przed ciosem”; `battle-deploy-cavalry-flanks-test.cjs` (oszczepnik/łucznik zasięg 2 i 4) |

**Wpływ W2 na KITE i `primaryRanged` (dodane wg zarzutu 4):**
- **KITE** (`_rangedAction`, `:6996+`) dotyczy wyłącznie `primaryRanged`. Hybrydy mają `primaryRanged = false` (`isPrimaryRanged`, `:1509–1531`), więc KITE NIE zmienia się dla hybryd przy W2. Zmienia się natomiast gałąź SHOOT: przy W2 „strzał” oznacza stanie przy wrogu (zasięg 1), nie strzał z odległości.
- **`primaryRanged`** pozostaje bez zmian (łucznicy, procarze, oszczepnicy nie są objęci W2). Trzeba jednak sprawdzić, czy `_rangedFiringStepStaysBehindMelee` (`:8667`) i `_isWallCrownShooter` (`:7817`) nie zakładają zasięgu ≥ 2 dla `rangedBase`. Dla W2 hybryda w murze ma zasięg 1, więc test muru musi przejść.
- **Teren i ścieżka do strzału** (`_firstStepTowardMoveDestination`, `:12190+`, zbiór `firingTiles`): dla hybryd przy W2 zbiór staje się zbiorem sąsiadów wroga. Zmiana jest prosta, ale trzeba ją zrobić, inaczej pierwszy krok do celu będzie liczony z zasięgiem 2–3.
- **Zużycie pocisków:** W2 zużywa cały zapas w jednej aktywacji (Konnica łucznicza: do 20 rzutów w jednej turze). To główne ryzyko balansu; wymaga pomiaru przed/po (§4d).

### 4c. Ocena siły, ekonomia, AI, teksty
- `unit-power.ts:122` liczy `missileAttack` niezależnie od liczby pocisków. Dla W1 i W2 trzeba rozdzielić: wartość wręcz (`meleeAttack`) i dystansowa (`missileAttack` × min(1, pociski / k)). Wzór: decyzja (pytanie 4, §6); nie wymyślam liczb.
- Teksty: wiki/poradnik (`gra/src/game/wiki*`, opisy jednostek), `unitInfographic`, `unitInfoCard.ts:301`, `cityPanel.ts:8323`, `unitAdapter.ts:250`, `hexContextTooltip.ts:677, 908`. Dodać pokazanie dwóch zasięgów.

### 4d. Balans (kierunek, bez wymyślonych liczb)
- W1: hybrydy zachowują inicjatywę z dystansu (ryzyko: za silne przy dużej liczbie pocisków — konnica łucznicza 20, Medżaj 6).
- W2: hybryda traci przewagę dystansu, zyskuje salwę przed zwarciem; ryzyko: cały zapas w jednej turze.
- Co zmierzyć przed/po: liczba rzutów na jednostkę na turę (NOWY pomiar — brak dziś), straty w pierwszej rundzie, czas bitwy 10 vs 10, udział zwycięstw hybryd vs czysto wręcz. Pomiar przed decyzją: skład 1 i skład 0 z §3 jako punkt wyjścia.

### 4e. Testy do zmiany/dodania
- Istniejące: `battle-full-move-strike-test.cjs` (ONE_STRIKE; w W2 asercja „≤1 cios” trzeba rozdzielić na rzuty i cios), `battle-full-move-gaps-measure.cjs`, `battle-pursuit-move-behavior-test.cjs`, `battle-pursuit-ally-claim-test.cjs`, `battle-deploy-cavalry-flanks-test.cjs`, `zelazo-jezdziec-oszczepami-real-render-test.cjs`, `battle-large-mixed-doctrine-matrix-test.cjs`, `battle-ranged-approach-regression-test.cjs`, `combat-test.cjs`, `rydwan-konnica-x2-test.cjs`.
- Nowe: test czerwony→zielony dla `meleeRange` = 1 dla hybryd; test W2 „wszystkie rzuty przed ciosem”; test mutacyjny `_meleeContactNow` z `rangedBase` zamiast `canShoot` (skład 1 z §3 jako dowód); test, że kursor nie pokazuje łuku przy `ammoLeft = 0` (zarzut 6).

### 4f. Kolejność prac i paczki
1. Paczka A (dane + typy + loader + teksty UI): bez zmiany zachowania.
2. Paczka B (bitwa: zatrzask wg `canShoot`, zasięg wręcz 1 po wyczerpaniu, kursor z `ammoLeft`): sekwencyjnie po integracji bieżących zmian `battleScene.ts`.
3. Paczka C (W2 — zgodnie z rekomendacją, lub W1 — wybór właściciela): zależna od B.
4. Paczka D (siła, AI, auto-bitwa, testy mutacyjne): po C.
Kryteria: testy z §4e zielone, bramki budowy w `gra/` (bez `npm run build` przy pomiarze), brak zmian poza allowlistą.

### 4g. Ryzyka i luki
- Hipoteza „zatrzask nie łapie hybryd” — potwierdzona w wariancie skrajnym (§3); pełny mechanizm przez `_meleeLatched` nie zmierzony bezpośrednio.
- Liczba rzutów na turę i kroki po ciosie: NIE ZMIERZONO (per jednostka).
- Odnowienie amunicji w bitwie: NIE MA (z kodu, §2b).
- Ręczne UI rozkazu dla hybryd: NIE USTALONO (tylko kursor zbadany, §2f).
- Drużynnik, Thorakites, Evocati, Gwardzista z champi: zasięg 2 bez pocisków, z kodu (`ammoCount` → `Infinity`) — stały ostrzał z dystansu. Do decyzji właściciela (pytanie 7).
- Ryzyko regresji dla Katapulty (`_isCatapult`) i muru (`_isWallCrownShooter`).
- Poziomy suwaków przy pomiarze: NIE USTALONO (zasada maksimum nie spełniona w tej rundzie).

---

## 5. Rozbieżności danych (do wyjaśnienia przed zmianą)

Komentarze w kodzie podają inne wartości niż `units.json` (gra czyta `units.json`):
- Jeździec z oszczepami: `gra/src/render/zelazo-jezdziec-oszczepami-opus5.ts:6` mówi `Atak dystansowy: 2`; dane: 14.
- Konnica łucznicza asyryjska: `gra/src/render/zelazo-konnica-asyryjska-opus5.ts:96` mówi `Atak dystansowy: 6`; dane: 12.
- Rydwan egipski: `gra/src/render/braz-rydwan-konny-opus5.ts:85` mówi `Atak dystansowy 6, Pociski 14`; dane: 10 i 14. Wewnętrzna sprzeczność tego samego pliku: `:5` mówi `Atak dystansowy=0`, a `:85` mówi 6 (zarzut 7).

Komentarze są nieaktualne albo dotyczą starszej wersji — do poprawy w osobnej paczce tekstów, nie w tej zmianie.

---

## 6. Decyzje do właściciela (w języku gry; bez pytań ABC — redakcja po turnieju C-018)

1. Czy hybryda rzuca z zasięgu 2 i bije z 1 (W1), czy podchodzi na 1, rzuca wszystkie oszczepy i bije raz (W2)? Rekomendacja Operatora: **W2** (zgodnie z Pana słowami „najrozsądniejsze”); W1 zostawia rzut z dystansu, ale wymaga przebudowy reguły „jeden cios na turę” dla hybryd.
2. W W2: liczba rzutów = zapas pocisków w danej turze (2 pila = 2 rzuty przed ciosem). Czy cały zapas może zostać zużyty w jednej turze (konnica łucznicza: do 20)?
3. Czy jeździec z oszczepami i konnica łucznicza też mają tę regułę?
4. Czy siła rzutu zależy od `Atak dystansowy`/`missileAttack` niezależnie od liczby pocisków (obecnie tak — `unit-power.ts:122`)? Czy wartość wręcz liczy się z `Atak` czy z `meleeAttack` (różnią się, §1a)?
5. Czy po rzutach jednostka ma pozostały ruch w tej samej turze?
6. Pociski: czy mają się odnawiać? Obecnie NIE (§2b), amunicja zużywa się do końca bitwy.
7. Jednostki z zasięgiem 2 bez pocisków (Drużynnik, Thorakites, Evocati, Gwardzista z champi): nieograniczony ostrzał z dystansu, czy zwarcie?
8. Wpływ na siłę Hastati i Medżaja oraz koszt — wymaga pomiaru po zmianie, nie decyzji teraz.

---

## 7. Czego NIE ZMIERZONO (jawnie)
- Liczba rzutów na jednostkę na turę (Hastati, hybrydy): NIE ZMIERZONO (narzędzie mierzy ruch strzelców, nie rzuty).
- Kroki po ciosie po wyczerpaniu pocisków dla Hastati i Wojownika germańskiego: NIE ZMIERZONO w osobnym scenariuszu.
- Zatrzask `_meleeLatched` bezpośrednio: NIE ZMIERZONO (sonda raportuje `firstContact`).
- Poziomy suwaków przy pomiarze (zasada maksimum): NIE USTALONO; pomiar wykonano na domyślnych ustawieniach harnessu.
- Ręczne UI rozkazów dla hybryd (ścieżka rozkazu, nie kursor): NIE USTALONO.
- Zachowanie AI przy hybrydach poza ścieżką sceny: NIE USTALONO.
- Wpływ W2 na wieże miejskie (`city-towers.ts`): NIE USTALONO.

DEPLOY/PUSH: NIE WYKONANO
NASTĘPNY KROK: decyzje 1–7 od właściciela (rekomendacja: 1 = W2); po decyzjach paczka A i B; pomiar liczby rzutów na jednostkę (nowe narzędzie, osobny temat) przed decyzją o balansie.

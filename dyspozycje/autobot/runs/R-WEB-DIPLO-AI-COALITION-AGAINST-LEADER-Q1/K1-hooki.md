# K1 — tabela punktów zaczepienia (R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1, runda 2)

Baza: 5ffa5c13f (origin/main + K2 z 3abef2ccb). Numery linii wg stanu bazy 5ffa5c13f, `gra/src/main.ts` chyba że podano inaczej.
Wszystkie wskazania sprawdzone grep/sed w tej rundzie.

## A. Moduł K2 (gotowy, czysty)
| Element | Miejsce |
|---|---|
| `decideCoalition`, `isCoalitionCandidate`, `playerIsClearLeader`, `coalitionMemberBreaks`, `coalitionWarningDue`, `coalitionParticipantLimit`, `isCoalitionEnabled` | `gra/src/game/diplomacy-coalition.ts` |
| Parametry (aktywna, poziomy, limity epok stone/bronze/iron, progSumySilProc=80, ostrzezenieTur=3, oknoWojenTur=40) | `gra/data/diplomacy-coalition-params.json` |

Uwaga: moduł używa epok tekstowych `'stone'|'bronze'|'iron'`, a silnik trzyma epokę jako liczbę (`empireEpochForOwner`, main.ts:2710). Mapowanie liczba→epoka NIE ZLOKALIZOWANE w tej rundzie (do ustalenia w K3).

## B. Warunki zerowego Zaufania i ocena siły (wejście do kandydatów)
| Punkt | Miejsce |
|---|---|
| Relacja AI↔gracz (zaufanie, respekt, status) | `getDiploRelation(a,b)` main.ts:11339; typ `Relation` `gra/src/game/diplomacy.ts:58-72` |
| Siła militarna strony (sila, armiaPkt) | `diploMilitarySideOf(ownerId, otherId)` main.ts:12600 |
| Hamulec: wybór silniejszej strony i `mayDeclare` | `diploMilitaryBrakeOutcome(a,b)` main.ts:12648 (używa `militaryBrakeOutcome`) |
| Lista właścicieli AI do hamulca | `diploAiOwnersEligible()` main.ts:12785; `diploOwnerEligibleForBrake` main.ts:12774 |
| Liczenie kryzysu zerowego Zaufania (licznik tur) | `diploBrakeCrisisStep(a,b)` main.ts:12762; parametry progu/tur `diploBrakeWarParams` main.ts:12750 |
| Krok kryzysu dla wszystkich par AI↔gracz (raz na turę) | main.ts:27590–27598 (`diploBrakeCrisisStep(ME(), oid)` po `tickDiploAiAiPairsWithBrake()`) |
| Główny wzorzec „stan AI wobec gracza” (pokój: `isPeaceLockedBetween`) | `isPeaceLockedBetween` (używany main.ts:14905, 12917) |
| Główny rejestr „kto jest AI” | `isMajorAiCivForForcedPeace(ownerId)` main.ts:41793 |
| Epoka właściciela | `empireEpochForOwner` main.ts:2710 (liczba) |
| Zerowe stosunki / sojusznicy gracza | pola `status` ('sojusz'/'pokoj'), `Relation` diplomacy.ts:58 — brak gotowego predykatu „sojusznik gracza”, do zbudowania z `activeDeals` (`isAllianceDealKind`, main.ts:26540-26620 kontekst) |

## C. Tworzenie sojuszu AI↔AI (warunek f: pominięcie progu Zaufanie≥90 / Relacja≥130 TYLKO dla sojuszu koalicyjnego)
| Punkt | Miejsce |
|---|---|
| Krok sojuszy AI↔AI (tick) | `tickAiAiAllianceRequests()` main.ts:26721; plan `planAiAiAllianceTickFull` main.ts:26761 → `gra/src/game/ai-ai-alliance-tick.ts:162` |
| Ocena oferty sojuszu (rdzeń: Zaufanie/Relacja) | `allianceCoreMet(...)` wołane w `gra/src/game/ai-ai-treaty-evaluate.ts:240` (`params.progSojuszRelacja`, `progSojuszZaufanie`) |
| Progi | `gra/src/game/diplomacy.ts:188-199` (`progSojuszZaufanie: 90`, `progSojuszRelacja: 130`); typ `gra/src/types/diplomacy.ts:122,132` |
| Progi sojuszu AI→gracz (ocena skłonności) | `gra/src/game/ai.ts:7896, 7905` |
| Rdzeń sojuszu na czas wspólnej wojny | `gra/src/game/diplomacy-shared-war-proposal.ts:200-205` |
| Limit sojuszy AI↔AI | `aiAiAllianceLimitPozwala` main.ts:~26640; `aiAiAllianceLimitInput` main.ts:~26630 |
| Istniejąca koalicja antylidera (INNY mechanizm, B4) | `gra/src/game/ai-ai-coalition.ts`, flaga `koalicjaAntyLiderAktywna` (`ai-ai-treaty-params.json`), stan `liderKoalicjiStan` main.ts:26521, aktualizacja 26738–26741 — NIE ruszać, tylko premia w wyborze celu |

## D. Wypowiedzenie wojny AI→gracz (koalicyjna)
| Punkt | Miejsce |
|---|---|
| Najniższy wspólny punkt deklaracji (skutki: traktaty, obowiązki sojuszników, relacja, zarejestrowanie, UI) | `ownerDeclareWarOn(attackerId, defenderId, force, cause)` main.ts:14892 |
| Ścieżka „wojna z progu zaufania” (wzorzec do naśladowania: bezKary, przyczyna 'hamulec', opis zdarzenia) | `processDiploCrisisQueue()` main.ts:12864; ustawienie typu wojny `withWarTyp(…,'naturalna')` ok. main.ts:12935; `breakTreatiesOnWar(…,{bezKary:true})` ok. 12938; `setDiploRelation(…'wojna_wypowiedziana')` ok. 12940; `zarejestrujWypowiedzenie(declarer, turn, 'hamulec')` ok. 12948; `recordWarDeclarationEvent` ok. 12951 |
| Bramki wojen: R1 (tura 40) i R2 (limit 1 wojny w Kamieniu) | `diploCrisisWarGateBlocked(declarer, victim)` main.ts:12816 → `warLimitAllowsDeclaration` main.ts:26974 (`typ`: `'epoki'|'naturalna'|'wspolna'`, `gra/src/game/diplomacy-war-limit.ts:16`) oraz `evaluateInterCivWarGate` (`isWarRulesMultiwarEnabled`) |
| Typ wojny koalicyjnej | `TypWojny` `'wspolna'` już istnieje (`diplomacy-war-limit.ts:16`) — ALE jego gate ALLYCAP (Q124=C) jest w `diplomacy-shared-war-proposal.ts` i w sufitach ALLYCAP/ALLYLIMIT; wybór typu do zrobienia w K3 |
| Komunikat/ostrzeżenie gracza (istniejący wzorzec) | `diploZeroTrustWarned` main.ts:10874 + `showHintMessage` ok. main.ts:12900–12906; dziennik: `warEventLog.unshift` (wzorzec w `tickZeroTrustTreaties` main.ts:26610–26620) |

## E. Ticki i kolejność tury
| Punkt | Miejsce |
|---|---|
| Zerwanie umów po zerowym Zaufaniu (wzorzec ticka) | `tickZeroTrustTreaties()` main.ts:26590; wywołanie w fazie AI main.ts:50111 |
| Sojusze AI↔AI | wywołanie main.ts:50117 (po `tickZeroTrustTreaties`) |
| Kolejka wojen z progu (miejsce na tick koalicji: po `diploBrakeCrisisStep`, przed/po `processDiploCrisisQueue`) | main.ts:27590–27598 |

Proponowane miejsce hooka koalicji: `tickDiploCoalition()` tuż po `processDiploCrisisQueue()` (main.ts:27598) albo w fazie AI po `tickAiAiAllianceRequests()` (main.ts:50117). Decyzja w K3 wg kolejności zmiany zaufania (tick zaufania AI→gracz musi być już przeliczony).

## F. Zapis / wczytanie (K3, stan koalicji)
| Punkt | Miejsce |
|---|---|
| Zapis liczników zerowego Zaufania (wzorzec pola meta) | `zeroTrustCountersForSave()` main.ts:26562; wpis do `meta` main.ts:43649 |
| Odczyt z zapisu (stare zapisy = brak pola) | `restoreZeroTrustCountersFromSave` main.ts:~26585 (wołane w `restoreGameFromSave` ok. main.ts:54528) |
| Reset sesji | `resetZeroTrustSession()` main.ts:2904, 10671 |
| Serializer silnika (round-trip) | `gra/src/game/save.ts` (nie czytany w tej rundzie — do sprawdzenia w K3) |

## G. Otwarte punkty (NIE ZMIERZONO / do rozstrzygnięcia w K3)
1. Getter poziomu trudności gry dla silnika (w kodzie widać tylko `_menuDifficulty` main.ts:33470 i `gameDifficulty` w harnessie main.ts:33410). Nie zlokalizowano źródła prawdy dla `difficulty: 'easy'|'normal'|'hard'` w czasie tury.
2. Mapowanie epoki liczbowej (`empireEpochForOwner`) na `'stone'|'bronze'|'iron'` modułu K2.
3. Predykat „sojusznik gracza” i „zerowe stosunki” z `activeDeals`/`Relation`.
4. Gate typu `'wspolna'` vs ALLYCAP/limit wojen (wpływ na R1/R2).
5. Serializer silnika (`save.ts`) — pole stanu koalicji.

Brak zmian w kodzie gry w tym kroku (K1 = wyłącznie mapa).

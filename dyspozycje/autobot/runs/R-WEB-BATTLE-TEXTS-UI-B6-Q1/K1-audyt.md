# K1 audyt — zasięg / zwarcie / hybrydy / machiny / Medżaj / Evocati w gra/src/ui/** (runda 2)

Zakres: wszystkie trafienia w gra/src/ui/** (grep: zwarci, zblokow, hybryd, rzut, pocisk, Medż, super-jednost, odskok, machin, taran, katapult). Ocena względem USTALEŃ (runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md, plik na gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0) i danych units.json.

| Plik:linia | Tekst / element | Ocena | Działanie |
|---|---|---|---|
| src/ui/unitInfoCard.ts:351-355 | Panel jednostki: „Zasięg wręcz” (1), „Rzut (siła)”, „Rzut: pociski … po wyczerpaniu walka wręcz” dla hybryd | zgodne z H2/D2 i danymi (siła 6/4, pociski 2/4) | ZMIENIONE w r2 (rubryki) |
| src/ui/unitInfoCard.ts:352 | „Zasięg” dla jednostek nie-hybrydowych | zgodne | bez zmian |
| src/ui/entityCards/unitAdapter.ts:~250-265 | karta jednostki: „Zasięg wręcz N hex” + „Rzut (siła)” dla hybryd | NIEZGODNE (r2) → zgodne | ZMIENIONE w r3: rola z `isHybridThrower` (wspólny helper w unitEngineStats.ts, czyta tylko „Rola (linia)” i „Ilość pocisków”; test canon nie zabrania tych kluczy) |
| src/ui/hexContextTooltip.ts:913-915 | tooltip bitwy: „Zasięg wręcz” + „Rzut (siła): siła N; M pocisków, po wyczerpaniu walka wręcz” (pole `rzut` w UnitContextTooltipInput) | NIEZGODNE (r2) → zgodne | ZMIENIONE w r3: pole `rzut` wypełnia main.ts (buildUnitContextTooltipForUnit) z danych; odmiana przez formatPociski |
| src/ui/hexContextTooltip.ts:909 | „×N obrażeń pocisku” (łucznicy, mnożnik klasy strzelca) | zgodne | bez zmian |
| src/ui/cityPanel.ts:8333–8345 | panel miasta (rekrutacja): „Atak w zwarciu”, „Zasięg”, „Pociski” | „Zasięg” dla hybryd niejednoznaczny → zgodne po zmianie | ZMIENIONE w r3: hybryda → „Zasięg wręcz” + „Rzut (siła)”; „Pociski” bez zmian |
| src/ui/entityCards/unitAdapter.ts:261 | „Pociski” = Ilość pocisków | zgodne | bez zmian |
| src/ui/unitInfoCard.ts:291–302 | odznaka „Super-jednostka” | zgodne z danymi (9 jednostek Super=TAK); brak tekstu „jedyna super-jednostka” | bez zmian |
| src/ui/unitRecruitCard.ts:86, unitMiniPreview.ts:86, unitInfographic.ts:98, icons/brandAssets.ts:183, cityPanel.ts:8321/8699, entityCards/unitAdapter.ts:165/338 | logika/etykiety Super (flaga TAK) | zgodne (bez tekstu reguł) | bez zmian |
| src/ui/siegeMapPanel.ts:247–347, cityAttackChoice.ts:217–222 | machiny oblężnicze: „Taran”, „Wieża”, „Potrzebne machiny oblężnicze” | zgodne z M1–M2 w zakresie nazw; brak opisu zasady zwarcia machin w UI | bez zmian (zasada zwarcia machin jest w encyklopedii) |
| src/ui/techDiscoveryNotice.ts:676 | „Taran … tylko podczas aktywnego oblężenia” | zgodne z M1 (taran działa w oblężeniu) | bez zmian |
| src/ui/preBattle.ts:600, postBattleSummary.ts:66 | klasyfikacja tekstu jednostki jako „siege” (mur/machin/katapult) | techniczne, zgodne | bez zmian |
| src/ui/newGameFlow.ts:2112 | „Pewne — każde uderzenie w bitwie trafia” (ustawienie losowości) | nie dotyczy zasięgu/zwarcia | bez zmian |
| src/ui/** (Medżaj, Evocati „jedyna”, Thorakites) | brak trafień tekstu | NIE DOTYCZY w UI | — |

Wnioski K1:
- Zmieniono 1 miejsce (unitInfoCard.ts) — rubryki hybryd.
- Pozostałe niejednoznaczne etykiety „Zasięg” dla hybryd (unitAdapter.ts, hexContextTooltip.ts:913, cityPanel.ts:8333–8344) są NIEZGODNE z dwurubrykowym opisem i NIE zostały zmienione w tej rundzie (powody w tabeli). Do decyzji/kolejnej rundy.
- Nie przeglądano pełnej zawartości plików UI poza trafieniami słów kluczowych (zakres tekstów o zasięgu i zwarciu = te trafienia).

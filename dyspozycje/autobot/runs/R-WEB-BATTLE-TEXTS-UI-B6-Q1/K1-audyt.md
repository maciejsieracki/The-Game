# K1 audyt — zasięg / zwarcie / hybrydy / machiny / Medżaj / Evocati w gra/src/ui/** (runda 2)

Zakres: wszystkie trafienia w gra/src/ui/** (grep: zwarci, zblokow, hybryd, rzut, pocisk, Medż, super-jednost, odskok, machin, taran, katapult). Ocena względem USTALEŃ (runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md, plik na gałęzi claude/sprawdzenie-funkcjonalnosci-ek4ra0) i danych units.json.

| Plik:linia | Tekst / element | Ocena | Działanie |
|---|---|---|---|
| src/ui/unitInfoCard.ts:351-355 | Panel jednostki: „Zasięg wręcz” (1), „Rzut (siła)”, „Rzut: pociski … po wyczerpaniu walka wręcz” dla hybryd | zgodne z H2/D2 i danymi (siła 6/4, pociski 2/4) | ZMIENIONE w r2 (rubryki) |
| src/ui/unitInfoCard.ts:352 | „Zasięg” dla jednostek nie-hybrydowych | zgodne | bez zmian |
| src/ui/entityCards/unitAdapter.ts:~250 | karta jednostki (encyklopedia/entity card): „Zasięg N hex” dla hybryd pokazuje 1 bez rozróżnienia wręcz/rzut | NIEZGODNE (niejednoznaczne) dla hybryd | NIE ZMIENIONE: test unit-card-stats-engine-canon zakazuje odczytu kolumn PL w unitAdapter.ts; poprawka wymaga pola roli z silnika (kandydat do osobnego tematu) |
| src/ui/hexContextTooltip.ts:913 | tooltip bitwy: „Zasięg N” (u.zasieg) | NIEZGODNE (niejednoznaczne) dla hybryd: nie rozróżnia zasięgu wręcz od rzutu | NIE ZMIENIONE: obiekt combat nie zawiera roli; brak tekstu rzutu vs wręcz w tooltipie (K2 pkt 2 niewykonane) |
| src/ui/hexContextTooltip.ts:909 | „×N obrażeń pocisku” (łucznicy, mnożnik klasy strzelca) | zgodne | bez zmian |
| src/ui/cityPanel.ts:8333–8344 | panel miasta (rekrutacja): „Atak w zwarciu”, „Zasięg”, „Pociski” | „Zasięg” dla hybryd niejednoznaczny (jak wyżej); „Pociski” zgodne | bez zmian (do decyzji w osobnym temacie) |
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

# 30-obrona-claude — R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 (runda 1, obrona Operatora)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnostyka, bez zmian kodu gry)
TEMAT: R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1
GOAL: odpowiedzieć na zarzuty Evaluatora (dff423e6d) do raportu 10-operator-claude.md; przy każdym zarzucie PRZYJĘTE albo ODRZUCONE z dowodem.
BAZA/KANDYDAT: b123a1482 (checkout detach), zmiany tylko w runs/.../30-obrona-claude.md. Kod gry nietknięty.

## Odpowiedzi na zarzuty

1. **V7 (generał w kolejce innego miasta) — PRZYJĘTE, NIE POPRAWIONE.** Brak hooka: oferta generała istnieje tylko w stolicy (`generalRecruitmentOfferForCity`, main.ts ok. 8405, `city.id !== capitalCityIdForOwner` → null). Hook zamawiający generała w innym mieście wymaga zmiany w `gra/src`, a allowlista tej rundy tego zabrania. Nie zmierzono. Wymaga osobnego tematu z hakiem testowym (decyzja orkiestratora).

2. **Poziom maksymalny ustawień — PRZYJĘTE, NIE POPRAWIONE.** Trudność jest ustawiana tylko w handlerze kreatora (`_menuDifficulty = diff`, main.ts ok. 50770); nie ma hooka `window.__*` do zmiany w biegu. Koszty jednostek (Wysoki x4, `production.ts` ok. 552) i pozostałe poziomy również bez hooka. Ten sam blokers co V7. Nie zmierzono na maksimum. Dla raportu: maksimum uznaję za Trudny / koszty Wysoki x4 / barbarzyńcy Trudny / rzeki 9 / cywilizacje 14 — ale żaden z nich nie jest ustawiony w pomiarach.

3. **Era Żelaza niezweryfikowana w harnessie (meEra null) — PRZYJĘTE, NIE POPRAWIONE.** Era w pomiarze potwierdzona wyłącznie etykietą „/ 3” na karcie generała. Harness nie odczytuje `meEra` (zwraca null). Poprawka wymaga zmiany w harnessie i ponownego biegu; nie wykonano w tej obronie.

4. **Narodziny generała przy pełnym stosie stolicy — PRZYJĘTE jako niezmierzone; WYJAŚNIENIE Z KODU (bez pomiaru na żywo).** Ścieżka narodzin (`main.ts`, produkcja jednostki z kolejki miasta):
   - ok. 4799: `isCityUnderSiege` → jednostka się nie rodzi, kolejka wstrzymana (dotyczy V3).
   - ok. 4808: `hexHasRoomFor(... armyStackLimit())` → przy pełnym stosie jednostka się nie rodzi, kolejka wstrzymana, komunikat `stackLimitBlockMessage` (R-WEB-ARMY-STACK-LIMIT-Q1). To jest bramka, która blokuje narodziny przy pełnym stosie, a nie limit generałów.
   - ok. 4859: `isGeneral: completed.isGeneral === true && generalMaySpawnForOwner(...)` → limit generałów NIE blokuje narodzin; przy przekroczeniu jednostka rodzi się jako zwykła (degradacja, bez blokady).
   Wniosek z kodu: pełny stos stolicy opóźnia narodziny (kolejka trzyma generała), a nie odrzuca go przez limit 3. Pomiar na żywo (stan „pełny stos + generał w kolejce + tura”) NIE wykonany — zarzut „główny niezbadany kandydat” pozostaje do pomiaru. Playtest `?playtest=mapa` blokuje `endTurn` bitwą po 2. turze (ograniczenie z 10-operator, pkt 1).

5. **Brak Koszar (V5) nie pokrywa „brak jednostki w odblokowanych”; bramki siły roboczej i zapasu nieznane — CZĘŚCIOWO ODRZUCONE, CZĘŚCIOWO PRZYJĘTE.**
   - ODRZUCONE w części „brak jednostki”: bez Koszar stolica nie ma żadnej odblokowanej jednostki wojskowej, a `bestGeneralUnitForOwner` (main.ts ok. 8380) korzysta z listy produkcji, która już stosuje bramki technologii, Koszar, ery i zapasu. Brak Koszar = brak `offer.item` = brak karty. Dowód: `live-results.json` → V5 `hint` „Dowódca jest rekrutowany w stolicy, gdy dostępna jest jednostka do werbunku.”, brak przycisku.
   - PRZYJĘTE w części siły roboczej i zapasu: NIE zbadane osobno (wariant z zerową siłą roboczą i zerowym zapasem nie był w harnessie).

6. **`git diff --check` bez wyniku — PRZYJĘTE i wykonane.** Wynik na HEAD (b123a1482) względem d6752ee5c: pusty wynik, kod wyjścia 0 (czysto). Zakres: 4 pliki, 624 wstawienia, zero zmian w `gra/src` i `gra/data`.

## Tabela decyzji

| Zarzut | Decyzja | Zmiana w tej rundzie |
|---|---|---|
| 1 V7 | PRZYJĘTE | brak (wymaga hooka w gra/src) |
| 2 poziomy maksymalne | PRZYJĘTE | brak (wymaga hooka w gra/src) |
| 3 era null | PRZYJĘTE | brak (wymaga zmiany harnessu i reruna) |
| 4 narodziny przy pełnym stosie | PRZYJĘTE (niezmierzone; wyjaśnione z kodu) | brak pomiaru |
| 5 V5 vs brak jednostki | ODRZUCONE w części „brak jednostki” (dowód: kod + V5); PRZYJĘTE w części siły roboczej/zapasu | brak pomiaru |
| 6 diff --check | PRZYJĘTE i wykonane (czysto) | wynik podany wyżej |

## Co to daje w grze

Nic nowego ponad 10-operator: NIE_ODTWORZONO pozostaje dla zmierzonych wariantów. Zarzuty 1–4 wskazują, że część przestrzeni nie jest zbadana; brak hooków w `gra/src` to dług testowy, nie dowód błędu.

## Warunek wznowienia

- Hak testowy w `gra/src` (zamówienie generała w dowolnym mieście, ustawienie trudności/kosztów w biegu, odczyt `meEra`) — osobny temat z własną allowlistą.
- Pomiar birth-side: „pełny stos + generał w kolejce stolicy + tura” z hakiem obejścia bitwy po 2. turze.
- Wariant „zerowa siła robocza” i „zerowy zapas”.

## Bramki

- `git diff --check` (d6752ee5c..b123a1482): czysto, kod wyjścia 0.
- Brak `npm ci`/build/Chromium w tej obronie (zmiany dotyczą tylko dokumentu i opisu kodu; pomiary nie były powtarzane).

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Zarzuty 1, 2, 3 wymagają zmian w `gra/src` (hak testowy). Poza allowlistą tej rundy — decyzja orkiestratora, czy otworzyć osobny temat.
- Kandydat na błąd gry do zbadania NIE jest potwierdzony: narodziny przy pełnym stosie blokują bramka stosu (main.ts ok. 4808), nie limit generałów. Jeśli zgłoszenie właściciela dotyczy „generał nie pojawia się w kolejce przy pełnym stosie”, to zachowanie zgodne z kodem (R-WEB-ARMY-STACK-LIMIT-Q1), ale brak komunikatu o generale w kolejce warto ocenić jako UI.

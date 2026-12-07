# FAKTY 7 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · sześć jednostek bez wpisanej kary obrony z flanki

**Status gotowości: GOTOWE DO TURNIEJU** — skutek ustalony w kodzie (nie w bitwie). Pomiar w bitwie nie został wykonany.

## Co się dzieje dziś
- W danych gry jest 75 jednostek. 69 ma wpisaną karę obrony z flanki.
- 6 jednostek ma w danych wartość „—” (brak wpisu): Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza.
- Kod wstawia za brakujący wpis wartość zapasową 50%. Przy odczycie kary z flanki (`gra/src/game/combat.ts`, odczyt pola z normalizacją zapasową 50) te sześć jednostek dostaje dziś 50% kary obrony z flanki, tak jak pozostałe, których wpis ma wartość 50%. Ustalenie statyczne, nie z bitwy.
- Czy wpis „—” jest zamierzony, czy przeoczony: NIE USTALONO.

## Czego NIE zmierzono
- Strata w bitwie przy ataku z flanki na każdą z sześciu jednostek: NIE ZMIERZONO.
- Czy atak z flanki na katapultę lub taran zmienia wynik bitwy: NIE ZMIERZONO.

## Warianty (skutek dla gracza)
- A. Sześć jednostek dostaje 50% kary z flanki, jak dziś, ale wartość jest zapisana jawnie w danych. Skutek: bitwy wyglądają tak samo; zmienia się tylko czytelność danych.
- B. Sześć jednostek nie dostaje kary z flanki (0%). Skutek: atak z flanki na zwiadowcę, galerę, tarany, katapultę i wieżę oblężniczą nie osłabia obrony tych jednostek; zmiana wyraźna w bitwie.
- C. Kara zależy od rodzaju: jednostki oblężnicze bez kary, zwiadowca i galera z karą 50%. Skutek: wyraźniejsze role jednostek, ale największa zmiana danych.

## Co obejmuje decyzja
Które jednostki mają karę z flanki i jaką wartość przyjmuje gra dla jednostek oblężniczych, zwiadowcy i okrętów.

## Pomiar, którego brakuje
Atak z flanki na każdą z sześciu jednostek w bitwie (po jednym przebiegu na jednostkę) i porównanie strat z jednostką, która ma wpisaną karę.

Źródła: dane jednostek w `gra/data/units.json` (pole „Kara obrony z flanki (%)”, policzone w tym temacie: 75 jednostek, 6 z „—”); `gra/src/game/combat.ts` (normalizacja zapasowa 50 i odczyt kary); rejestr: wpis o karach z flanki/tyłu w tabeli jednostek.

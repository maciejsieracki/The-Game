# R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (ekonomia / handel) — tylko plan, bez zmiany kodu gry
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1 (Q122=B)
GOAL: poprawiony PLAN (dokument) po zarzutach Evaluatora z commita 68ad436b5: wyjaśnienie, które ścieżki handlu już działają dla Soli/Konia/Żelaza, korekta wariantów i kryteriów PASS.
BAZA/KANDYDAT: 217cde9f6 (detached). Zmiany gra/: BRAK. Zmieniony tylko ten plik.
ZMIANY/COMMIT: `dyspozycje/autobot/runs/R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1/30-obrona-claude.md` (nowy plik; `10-operator-claude.md` nietknięty).
TESTY: NIE URUCHAMIANO (plan dokumentacyjny; dysk 6,3 GB wolnego). Odczyty kodu z numerami linii na bazie 217cde9f6. Pomiary w grze: NIE ZMIERZONO.
BLOKADY: brak technicznych. Decyzje dla właściciela: patrz sekcja K3 (poprawiona).
RUNDY: 2/5 (obrona po FAIL Evaluatora, runda 1 = 10-operator-claude.md)
NASTĘPNY KROK: ponowna ocena Evaluatora (SONNET) tego pliku.
DEPLOY/PUSH: NIE WYKONANO

---

## Odpowiedzi na zarzuty

### Zarzut 1 (rozstrzygalna statycznie niewiadoma; paczka P1/B3 bezprzedmiotowa) — PRZYJMUJĘ, z rozstrzygnięciem

Dowody z kodu (217cde9f6):
- `gra/src/main.ts:3954-3967` `quantityTradableGoodOptions` bierze klucze z `diplomacyHandelSurowceCatalog()` (`diplomacy-value-catalog.ts:526-532`), a `sol`, `kon`, `zelazo` mają wpis w `HANDEL_SUROWCE_CENA_ROW` (`diplomacy-value-catalog.ts:271`, `:274`, `:275`) z niepustą ceną (`diplomacyHandelSurowiecCenaZaBlok`, l. 471-476). `maxQty = floor(ilosc)`, filtr `maxQty > 0`. Czyli oferta ilościowa do wysokości zapasu JUŻ ISTNIEJE dla tych trzech.
- `gra/src/main.ts:29055-29062`: UI dostaje OBA źródła naraz: `resourceOptions: priceableTradableGoodOptions(ME())` (wariant boolean, katalog dostępu) oraz `giveQuantityResourceOptions` / `receiveQuantityResourceOptions` z `quantityTradableGoodOptions`. Ta sama para występuje w `computeQuickDealBasket` (`main.ts:22157-22161`).
- `gra/src/game/diplomacy-goods.ts:96-121`: jedynym kluczem bez liczenia sztuk jest `ceramika` (`NO_COUNT_KEYS`). Sól, Koń i Żelazo dostają `ilosc` (`floor(citySurowceSum[key])`), więc karta dóbr już pokazuje „×N” dla nich, gdy etykieta jest aktywna.

Konsekwencja dla planu: wpis z dispatchu „dziś dostępowe (masz albo nie)” jest w części NIEPRAWDZIWY. Luka nie leży w braku oferty ilościowej, tylko w DUPLIKACIE: ten sam surowiec jest oferowany jako boolean (`priceableTradableGoodOptions`) i jako ilość (`quantityTradableGoodOptions`). Rozstrzygnięte statycznie: obie ścieżki są podawane do UI. NIE ZMIERZONO, który z dwóch wpisów gracz widzi w przeglądarce (zostaje do P0).

Korekta P1: NIE „przepinać na `surowiec_ilosc`” (już tam jest), lecz usunąć wpis boolean dla `sol`/`kon`/`zelazo` z ofert handlu, o ile ilościowy jest dostępny. To zmienia to, co gracz widzi i sprzedaje; nie zmienia produkcji ani zużycia.

### Zarzut 2 (brak nazwanych elementów; nieaktualny komentarz; brak testu sol/kon/zelazo jako ilościowych) — PRZYJMUJĘ

- Nieaktualny komentarz: `gra/src/game/diplomacy-goods.ts:44-45` („czysty dostęp boolean — brąk/żelazo/koń/owce/lama/trzoda/sól — bez sztuk”) jest sprzeczny z kodem (`NO_COUNT_KEYS = {'ceramika'}`, l. 96-121). Do poprawki w P1 (w tej samej paczce co zmiana kodu, nie osobno).
- Testy: istnieje `gra/tools/surowce-dostep-test.cjs` (potwierdzone `ls`). NIE ZMIERZONO, które przypadki w nim pokrywają `sol`/`kon`/`zelazo` jako ilościowe. Dopisanie testu ilościowego dla tych trzech = krok P1 (nazwa do ustalenia w P1; plan nie zakłada nazwy, której nie sprawdzono).

### Zarzut 3 (pominięte elementy: save.ts, resources*.json, źródło Konia, szlaki handlowe, Spichlerz) — PRZYJMUJĘ częściowo

- Szlaki handlowe: PRZYJMUJĘ, potwierdzone: `gra/src/game/trade-routes.ts:1848` `TradeRouteResourceKey = 'braz' | 'zelazo' | 'kon' | 'cegla' | 'zloto'`. Szlak z Żelazem i Koniem wchodzi w zakres każdego wariantu, który zmienia handel.
- Koń — źródło i koszt: produkcja z `terrYield.kon` (`turn-economy.ts`, ok. l. 1673 i 2016, wg raportu Operatora — NIE ZMIERZONO ponownie). Stadnina: `gra/src/game/livestock-unlock.ts:136` `STADNINA_HORSE_COST = 50`; l. 163 — w epokach 1–2 stadnina wymaga złoża konia, a koszt 50 z magazynu imperium pojawia się jako alternatywa. Wpis dodany do K1.
- Sól — Spichlerz: `gra/data/buildings.json` (wpis Spichlerza I, uwagi) mówi „Wymaga ceramiki i soli” i potwierdza bramkę Soli. Zdanie „Spichlerz jest JEDYNYM budynkiem wymagającym Soli” — NIE ZWERYFIKOWANO (nie przeszukano wszystkich wpisów); usuwam je z planu.
- `resources*.json`: istnieje `gra/data/resources.json` (i `citizen-resource-upkeep.json`). NIE ZMIERZONO, czy wpisy `sol`/`kon`/`zelazo` są tam zapisane (do P0).
- `save.ts`: NIE ZNALEZIONO pliku o tej nazwie w `gra/src/game/save*.ts`. Zapis zasobów miast (`City.surowce`) — NIE ZMIERZONO, gdzie dokładnie jest serializowany; do P0 (wymagane dla wariantów zmieniających semantykę zapasu, czyli B2).

### Zarzut 4 (krok handlu zależy od epoki; K3 pkt 3–4 i ryzyko B3 prawdziwe tylko w jednej epoce) — PRZYJMUJĘ

Dowód: `gra/src/game/diplomacy-value-catalog.ts:368-370` mapuje epokę na `krok_blok_kamien` (1), `krok_blok_braz` (2), `krok_blok_zelazo` (3); `diplomacyHandelKrokBlokEpoki` (l. 375) zwraca krok bieżącej epoki; `diplomacyHandelSurowiecKrok` (l. ~411) stosuje go do wszystkich kluczy z `HANDEL_SUROWCE_BLOK` (w tym `sol`, `kon`, `zelazo`). Wartości z `gra/data/econ-params.json` (l. 792-806, `krok_blok_*`) i komentarza: Kamień 10, Brąz 50, Żelazo 100 szt. na blok.

Korekta:
- „Sól, krok 10” jest wartością tylko dla epoki Kamienia. W epoce Żelaza krok Soli, Konia i Żelaza = 100 szt.
- Ryzyko B3 „cena_zelazo 20 PN na 100 szt.” jest prawdziwe tylko w epoce Żelaza. W innych epokach ta sama cena PN dotyczy innej liczby sztuk.
- Wniosek dla właściciela: przy zmianie epoki zmienia się PN za sztukę, nie tylko krok. Pytanie o cenę (K3 pkt 4) trzeba zadać z podaną epoką.

### Zarzut 5 (B1 i B3 nie różnią się skutkiem; B1(d) „wycena blokowa Soli” już istnieje; K3 pkt 3 rozstrzygnięte kodem) — PRZYJMUJĘ

Dowód: `cena_sol` jest w `HANDEL_SUROWCE_CENA_ROW` (`diplomacy-value-catalog.ts:271`) i `sol` jest w `HANDEL_SUROWCE_BLOK` (l. 315). Wycena blokowa Soli istnieje; B1(d) jest bezprzedmiotowe.

Korekta wariantów (zastępuje K2):
- **H — handel ilościowy bez zmiany produkcji i zużycia** (dawne B1 i B3 połączone; różnica między nimi była tylko w opisie): usunąć boolean-duplikat dla `sol`/`kon`/`zelazo` z ofert handlu, ujednolicić ×N w karcie, dopisać test ilościowy (zarzut 2), poprawić komentarz (zarzut 2). Skutek dla gracza: w handlu widzi jedną pozycję w sztukach, ograniczoną do zapasu; w grze bez zmian. Ryzyko: zmiana wartości ofert AI (do zmierzenia w K4). Testy: `surowce-dostep-test.cjs` i testy `diplomacy-*`.
- **B2 — ilość = liczba obsadzonych złóż, bez zużycia** (bez zmian względem Operatora r1; nadal odradzane bez osobnej decyzji o balansie armii).
- Sprawa Soli w K3 pkt 3 (ilość czy dostęp) jest rozstrzygnięta na poziomie kodu tylko w tym sensie, że oba wpisy istnieją. Właściciel decyduje, czy w handlu zostaje jeden wpis (H) — to nadal decyzja gry, nie techniczna.

### Zarzut 6 (K4 bez kryteriów PASS, bez nazw testów, bez weryfikacji maksimum, bez pomiaru odniesienia) — PRZYJMUJĘ

Weryfikacja „maksimum” (ZASADA TESTOWANIA):
- Poziom trudności `hard`: istnieje jako typ (`gra/src/game/ai-difficulty-bonus.ts:144`, `'easy' | 'normal' | 'hard'`; `ai-cs-absorption.ts:110,140`). Potwierdzone.
- „HIGHCOST / koszt wysoki” z raportu r1: NIE ZNALEZIONO w `gra/src` (`grep -rln HIGHCOST gra/src` — brak wyniku). Pozycję USUWAM z maksimum, dopóki nie wskazano źródła.
- Rozmiar mapy „Duży”, 60 tur, 4 ziarna, suwak puli Pracy 100%: NIE ZWERYFIKOWANO w kreatorze gry (nie odczytano kreatora). Do P0 jako pierwszy krok: odczytać kreator i potwierdzić nazwy opcji.

Kryteria PASS (nowe):
- P0 (przed zmianą, baza 217cde9f6): suma ×N w karcie dóbr = suma `City.surowce` per imperium dla `sol`/`kon`/`zelazo` — zapisać liczby z surowego wyjścia testu. Test: `gra/tools/surowce-dostep-test.cjs` (uruchomić; wynik zapisać dosłownie). Zrzut ofert handlu: które wpisy (boolean/ilość) pojawiają się dla tych trzech — NIE ZMIERZONO, do wykonania.
- P1 (wariant H): PASS, gdy jednocześnie: (a) `tsc --noEmit` bez błędów; (b) `node gra/tools/surowce-dostep-test.cjs` bez regresji względem P0; (c) nowy test ilościowy dla `sol`/`kon`/`zelazo` przechodzi; (d) w symulacji AUTO 60 tur na 4 ziarnach (ustawienia z listy wyżej, po weryfikacji) zapas Żelaza, Konia i Soli oraz liczba rekrutów Żelaza/Konia są takie same jak w P0 — dla H oczekiwana zmiana to zero poza handlem.
- Odniesienie (pomiar przed zmianą): NIE ZMIERZONO. Plan nie podaje liczb wyniku, których nie zmierzono.

---

## K1 — poprawiona tabela (zmiany względem r1 w nawiasach)

| Surowiec | Zapas | Dostęp | Zużycie | Handel (oba wpisy) |
|---|---|---|---|---|
| Sól | Warzelnia (wybrzeże/złoże `sol`); `turn-economy.ts` `credit('sol', …)` | `resource-access.ts` ~l. 200–202 | Spichlerz I wymaga Soli (`buildings.json`, nie wykluczono innych budynków — NIE ZWERYFIKOWANO) | boolean (`priceableTradableGoodOptions`) + ilość (`quantityTradableGoodOptions`, ×N, krok wg epoki) |
| Koń | `terrYield.kon`; stadnina na złożu lub koszt 50 z magazynu imperium (`livestock-unlock.ts:136,163`) | odblokowanie imperialne | rekrut Mount +25 Koni × skala epoki (`building-stock-cost.ts`) | boolean + ilość |
| Żelazo | Odlewnia (`converters.ts` 107–110) | `zelazo-access.ts` (kopalnia na złożu + odlewnia w mieście) | rekrut 25/38 szt. (`units.json`, `unitStockCost`) | boolean + ilość; szlak handlowy `trade-routes.ts:1848` |

---

## K3 — decyzje dla właściciela (poprawione; jednoznacznie ABC przy zadawaniu)

1. **Wariant H (handel ilościowy, bez zmiany produkcji/zużycia) czy pozostawić obecny podwójny wpis (boolean + ilość)?** Skutek: gracz widzi jedną pozycję w sztukach (H) czy dwie (obecnie).
2. **Wariant B2 (zużycie Konia/Żelaza przy rekrucie znika, zostaje liczba złóż):** tak/nie. Skutek: koszt armii; wymaga nowej tabeli kosztów i migracji zapisów. Rekomendacja Operatora: nie bez osobnej decyzji.
3. **Cena Żelaza i Soli w handlu przy zmianie epoki:** czy PN za sztukę ma rosnąć z epoką (stan obecny: krok bloku 10/50/100 szt., cena za blok stała), czy być stała za sztukę. Skutek: opłacalność handlu w każdej epoce (zarzut 4 — dane tylko dla epoki Żelaza w r1, NIE ZMIERZONO dla pozostałych).
4. **Ruda żelaza vs Żelazo:** bez zmian (zachować RUDASPLIT, Q121=B) — pytanie tylko, gdy wariant B2.
5. **Zapisy starych gier:** tylko przy B2 (przeliczenie zapasu przy wczytaniu).

---

## Podsumowanie zmian w planie

- Usunięte z planu: „przepięcie na `surowiec_ilosc`” (już istnieje), „wycena blokowa Soli” (już istnieje), „Spichlerz jedynym budynkiem z Solą”, „HIGHCOST” jako maksimum, „Sól krok 10” jako stała.
- Dodane: wpis boolean-duplikat jako główna luka; epoka jako zmienna ceny; szlak handlowy; stadnina 50; komentarz w `diplomacy-goods.ts:44-45` do poprawy; kryteria PASS dla P1; kroki weryfikacji maksimum.
- Dalej NIE ZMIERZONO: karta w przeglądarce, który wpis gracz widzi, rzeczywiste zapasy, pomiar AUTO 60 tur, kreator (nazwy opcji), miejsce zapisu `City.surowce`.

# R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (ekonomia / handel)
TEMAT: R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1 (Q122=B)
GOAL: PLAN (dokument, bez zmiany kodu gry): jak Sól, Koń i Żelazo mają być liczone jak towary sztukowe (prawdziwa ilość w zapasie, „×N", oferty tylko tyle, ile gracz ma) — pomiar stanu obecnego, warianty modelu ilości, lista decyzji, plan implementacji.
BAZA: b3275e04b (origin/main, detached). Zmiany gra/: BRAK (zgodnie z dispatchem).
ZMIANY/COMMIT: tylko ten plik (`dyspozycje/autobot/runs/R-WEB-ECON-SALT-HORSE-IRON-QUANTITY-STOCK-PLAN-Q1/10-operator-claude.md`).
TESTY: NIE URUCHAMIANO (plan dokumentacyjny, bez buildu; dysk przy starcie 3,8 GB wolnego). Wszystkie liczby poniżej pochodzą z odczytu kodu i danych JSON na bazie b3275e04b, nie z pomiaru w grze. Pomiary na żywo i na maksimum ustawień: NIE ZMIERZONO (patrz K4).
BLOKADY: brak blokad technicznych. Punkty wymagające decyzji właściciela: patrz K3.
RUNDY: 1/5
NASTĘPNY KROK: zatwierdzenie wariantu (K3) przez orkiestratora; potem K4 pomiar przed/po na maksimum.
DEPLOY/PUSH: NIE WYKONANO

---

## K1 — ZMIERZONE: skąd dziś biorą się Sól / Koń / Żelazo

Tabela: miejsce | obecny model | co wymaga zmiany (dla wariantu quantity)

| Surowiec | Skąd bierze się zapas (stock) | Dostęp („masz / nie masz”) | Kto go zużywa | Handel dziś | Co wymaga zmiany |
|---|---|---|---|---|---|
| **Sól** (`sol`) | Warzelnia soli (wybrzeże lub złoże `sol`) → `turn-economy.ts` `credit('sol', terrYield.sol)` (ok. l. 1671, 2014); magazyn państwa, klucz `sol`. Warzelnia 50/t (econ-params/opis). | `resource-access.ts` l. 200–202: `warzelnia_soli` na wybrzeżu LUB złoże `sol`. Etykieta „Sól” w `SUROWIEC_KEY_LABEL`. | Spichlerz: zużycie `solII` z puli co turę (`turn-economy.ts` l. 1710–1712; `building-resource-gate.ts` l. 441–444). | Katalog PN dostępu (`diplomacy-value-catalog.ts` `_resourceAccessPn`) + wycena ilościowa `cena_sol` 2 PN/blok (krok Kamień 10 szt.). | Sól już ma zapas liczbowy; trzeba: (a) pokazywać ×N w karcie i ofertach jako dobro ilościowe, (b) przypisać ofertę do `surowiec_ilosc` zamiast `surowiec_boolean` (patrz K1-uwaga). |
| **Koń** (`kon`) | Terenowy yield `terrYield.kon` (`turn-economy.ts` l. 1673, 2016); stadnina na złożu konia. | Odblokowanie imperialne (`livestock-unlock.ts`, `computeEmpireLivestockUnlocks`) — stadnina na złożu lub jednorazowy koszt w `kon` z magazynu imperium. | Jednostki `Typ: Mount` (poza „Rydwan (woły)”): **+25 Koni** × skala epoki przy rekrucie (`building-stock-cost.ts` `MOUNT_UNIT_HORSE_STOCK_COST`, l. ~394–440); koszt stadniny (livestock-unlock l. 132–145). | Wycena ilościowa `cena_kon` 5 PN/blok (`HANDEL_SUROWCE_CENA_ROW`); katalog boolean dostępu. | Zapas już jest; trzeba: ×N i oferty ilościowe, a także spójność z kosztem stadniny (liczba sztuk ≠ 0/1). |
| **Żelazo** (`zelazo`) | Odlewnia żelaza / Wielka odlewnia: `ruda_zelaza + drewno → zelazo` (`converters.ts` l. 107–110), agregowane do `City.surowce` i sumowane po miastach (`sumCitySurowce`). | `zelazo-access.ts`: kopalnia żelaza na złożu żelaza GDZIEKOLWIEK w imperium AND odlewnia w TYM mieście; `hasZelazoAccess` = stock>0 AND odlewnia. | 25 jednostek z `Surowiec = Żelazo` (`units.json`; `Surowiec (ilość)` 25 lub 38, skala epoki): zużycie z puli państwa (`building-stock-cost.ts` `unitStockCost`, JEDNOSTKI-SUROWIEC-01). Bramka: `production.ts` l. 1286 i 1420 (`empireStockHas(...,'zelazo')`). | Wycena `cena_zelazo` 20 PN/blok (krok 100 szt. w Żelazie); `ruda_zelaza` osobny klucz (RUDASPLIT, Q121=B). | Żelazo już ma zapas liczbowy i zużycie ilościowe przy rekrucie. Brak ×N w ofertach boolean. Główna luka: KONSEKWENCJA (dostęp boolean vs. zużycie ilościowe). |

**Uwagi / pułapki znalezione przy pomiarze:**

1. **Zapas liczbowy już istnieje dla wszystkich trzech.** Sól, Koń i Żelazo mają klucze ASCII w `City.surowce` / magazynie państwa i są konsumowane ilościowo (Spichlerz, rekrut Mount, rekrut jednostek Żelaza). Dziś „dostępowe” dotyczy głównie PREZENTACJI handlu i BRAMEK, nie samego magazynu.
2. **Karta dóbr już formatuje ×N dla aktywnych surowców.** `diplomacy-goods.ts` `tradableGoodsForOwner`: dla każdej etykiety z `activeResourceLabels` ustawia `ilosc = floor(citySurowceSum[key])` (0 gdy brak), a `formatTradeGoodDisplayLabel` dopisuje „ ×N”. Oznacza to, że ×N dla Soli/Konia/Żelaza może już być widoczne w karcie, o ile etykieta jest aktywna. **NIE ZMIERZONO w przeglądarce** — do potwierdzenia w K4.
3. **Który typ pozycji koszyka jest używany — NIE ROZSTRZYGNIĘTO statycznie.** W `diplomacy-value-catalog.ts` dla kluczy `sol`, `kon`, `zelazo` istnieją OBA mapowania: boolean dostępu (`_resourceAccessPn`, `diplomacyPnSurowiecBoolean`) oraz ilościowe (`HANDEL_SUROWCE_CENA_ROW` → `cena_sol`/`cena_kon`/`cena_zelazo`, `diplomacyPnSurowiecIlosc`). Która ścieżka jest wybierana przez UI (`diplomacyTradeBasket`, `diplomacyResourceTradePick`), wymaga odczytu wywołań w `main.ts` — **do zrobienia w K2/K4** (oznaczone jako luka).
4. **Dwa niezgodne źródła w econ-params:** `krok_blok_zelazo` = 100 szt. na blok, ale `cena_zelazo` = 20 PN/blok; `krok_blok_kamien` = 10. Komentarz w `econ-params.json` mówi „Kamień 10 / Brąz 50 / Żelazo 100”. Zgodne z kodem (`diplomacyHandelSurowiecKrok`).
5. **Sól bez kroku blokowego w katalogu dostępu:** `_resourceAccessPn` nie zawiera ilości; wycena `cena_sol` jest tylko w ścieżce ilościowej. Zapas soli nie jest konsumowany przez koszyk handlu (`trade-routes.ts` l. 1846: „Sól w magazynie państwa — szlak nie przesuwa zapasów”).
6. **Testy dotknięte** (grep po `tools/*.cjs`, liczba plików): `surowiec_boolean` 3, `surowiec_ilosc` 45, `'sol'/"sol"` 38, `'kon'/"kon"` 43, `'zelazo'/"zelazo"` 83. Zmiana modelu ilości dotknie głównie testów handlu ilościowego i dostępu (K2/K4).

Sprawdzone pliki (odczyt): `gra/src/types/resources.ts`, `gra/src/game/resource-access.ts`, `gra/src/game/zelazo-access.ts`, `gra/src/game/livestock-unlock.ts`, `gra/src/game/building-stock-cost.ts`, `gra/src/game/production.ts` (l. 1255–1300, 1405–1425), `gra/src/game/diplomacy-goods.ts`, `gra/src/game/diplomacy-value-catalog.ts` (l. 93, 233–240, 263–277, 314–317, 471–523, 618–640), `gra/src/game/converters.ts`, `gra/data/econ-params.json` (`handel_surowce`), `gra/data/units.json`, `gra/data/buildings.json`.

---

## K2 — PROJEKT: warianty modelu ilości

Wspólne: zapas per imperium (sumowany z miast) zostaje; ilość rośnie z kafla/złoża/budynku; sprzedaż i kupno tylko w granicach posiadanego zapasu (`ilosc: 0` nie jest oferowalne, jak w `diplomacy-goods.ts`).

### B1 — stały strumień z kafla/złoża jak inne surowce ilościowe, zużycie przy budowie/rekrucie
- **Co zobaczy gracz:** Sól, Koń i Żelazo w karcie dóbr jako „Sól ×N”, „Koń ×N”, „Żelazo ×N”; oferty w liczbie sztuk; zużycie przy rekrucie widoczne jako liczba.
- **Co trzeba napisać:** (a) potwierdzić, że `citySurowceSum` zawiera te klucze (już tak, z magazynu miast); (b) przepiąć wybór typu pozycji koszyka dla `sol/kon/zelazo` na `surowiec_ilosc` (`diplomacy-value-catalog.ts`, miejsce wyboru typu w `main.ts`/UI); (c) dla Żelaza i Konia: zachować obecne zużycie (już ilościowe), dodać ×N do bramki rekrutacji (już jest stock>0); (d) dla Soli: dodać wycenę blokową do katalogu oferty. Szacunek: mały–średni (paczka danych + 1–2 przepięcia UI/katalogu).
- **Ryzyko balansu:** AI i handel: przy wycenie blokowej (Żelazo 100 szt./blok) mała ilość = niska cena PN; AI może masowo kupować Żelazo za PN. Przy B1 AI handluje ilościowo — wpływ na AI do zmierzenia (K4, maksimum).
- **Zapis gry:** magazyn już w save (`City.surowce`, zapas państwa); brak zmiany schematu.
- **Testy:** zmienią się testy typu pozycji (ilosc vs boolean) w `tools/` (grupy `surowiec_*`, `diplomacy-*`); test rekrutacji Żelaza/Konia bez zmian wyniku.
- **Teksty/wiki:** karta dóbr, poradnik (sekcja handlu), wiki „Sól/Koń/Żelazo” — zmiana formy „dostęp” na „zapas ×N”.

### B2 — ilość = liczba obsadzonych złóż, bez zużycia
- **Co zobaczy gracz:** ×N = liczba aktywnych złóż/budynków danego surowca; rekrut Konia i Żelaza NIE zużywa zapasu (zapas to „moc”, nie towar).
- **Co trzeba napisać:** zmiana `citySurowceSum` dla tych trzech kluczy na liczenie obsadzonych złóż (nowa funkcja w `resource-access.ts`); usunąć zużycie w `building-stock-cost.ts` (`unitStockCost` dla Żelaza i Konia) i w `building-resource-gate.ts`; przepięcie handlu. Szacunek: średni–duży (zmiana semantyki zapasu, nowe źródło liczby).
- **Ryzyko balansu:** duże — rekrut Żelaza/Konia staje się darmowy po zbudowaniu złoża (obecnie 25–38 Żelaza i 25 Koni na jednostkę); wymaga nowej tabeli kosztów. Silna zmiana balansu armii.
- **Zapis gry:** zapisy starych gier: zapas liczbowy zmienia znaczenie → migracja (przeliczenie z liczby złóż przy wczytaniu) — wymaga wersji save.
- **Testy:** szeroko (rekrut, bramki, zapis, AI).
- **Teksty:** wszystkie opisy kosztów jednostek.

### B3 — inny: pozostaje zapas i zużycie (stan obecny), zmienia się tylko handel
- **Co zobaczy gracz:** tylko w handlu — Sól/Koń/Żelazo jako ×N i oferty w sztukach; w grze bez zmian (rekrut zużywa, Spichlerz zużywa).
- **Co trzeba napisać:** wyłącznie przepięcie typu pozycji koszyka i karty (krok 2 z B1), bez zmian w produkcji i zużyciu. Najmniejszy zakres; najmniejsze ryzyko balansu. Szacunek: mały.
- **Ryzyko:** rozjazd między ceną handlu w PN a realną wartością zapasu (cena_zelazo 20 PN/100 szt. vs. kosztu rekrutu 25–38 szt.). Do ustalenia cen w econ-params.
- **Zapis gry:** brak zmian.
- **Testy:** zmienią się tylko testy handlu ilościowego/boolean.

**Rekomendacja orkiestratora (do decyzji):** B3 jako pierwszy krok (zgodny z Q122=B: „prawdziwa ilość w zapasie, ×N, oferty tylko tyle ile gracz ma”), a B1 jako kolejna paczka po pomiarze wpływu na AI. B2 odradzam bez osobnej decyzji o balansie armii.

---

## K3 — LISTA DECYZJI WPŁYWAJĄCYCH NA GRĘ (do pytań ABC; subagent nie pyta)

DECISION_REQUIRED (jedno zdanie konfliktu per wariant):

1. **Model ilości (B1 / B2 / B3):** B1 zmienia handel i zachowuje zużycie; B2 zmienia zużycie rekrutacji (koszt jednostek znika lub staje się liczbą złóż); B3 zmienia tylko handel. Konflikt: prostota i zgodność z Q122=B (B1/B3) kontra spójność „zapas = towar” (B2 znosi zużycie).
2. **Zużycie Konia i Żelaza przy rekrucie:** zostaje (stan obecny, 25–38 Żelaza / 25 Koni na jednostkę) czy znika (B2). Konflikt: koszt armii kontra „liczba złóż”.
3. **Sól w handlu:** czy Sól ma być oferowana ilościowo (×N, krok blokowy 10 szt.) czy nadal jako dostęp (boolean). Konflikt: pełna wymiana soli (rośnie zapas kupowany) kontra dostęp jako stała zdolność.
4. **Blok ceny Żelaza:** `krok_blok_zelazo` 100 szt. = 1 blok przy 20 PN — czy zostawić (mała cena za sztukę) czy przeliczyć na niższy krok (większa aktywność handlu żelazem). Konflikt: opłacalność handlu kontra wartość żelaza w rekrucie.
5. **Ruda żelaza a Żelazo:** czy zużycie Rudy żelaza w odlewni pozostaje takie samo przy zmianie modelu (RUDASPLIT, Q121=B). Konflikt: prostota kontra spójność łańcucha.
6. **Zapisy starych gier:** czy zmiana znaczenia zapasu (B2) wymaga przeliczenia przy wczytaniu, czy nowe gry tylko (B1/B3 bez migracji).

---

## K4 — PLAN IMPLEMENTACJI (kroki, bramki, pomiary)

Zasada pomiarów (ZASADA TESTOWANIA, właściciel 2026-11-26): wszystkie pomiary przy MAKSYMALNYM poziomie. Dla tego tematu maksimum rozumiem jako: suwak puli Pracy na ulepszenia 100% (nie 33%), trudność AI najwyższa (**hard**), koszt jednostek najwyższy (w grze: jest koszt „wysoki” z HIGHCOST — najwyższy dostępny), rozmiar mapy Duży, 60 tur. Jeżeli maksimum jest niejednoznaczne przy którejś opcji — zapisać w raporcie wykonania.

Paczki:
- **P0 (pomiar przed):** `gra/tools/`: skrypt zliczający w grze ×N dla sol/kon/zelazo (karta dóbr, koszyk); zrzut rekrutacji Żelaza/Konia przed zmianą; pomiar ilości w zapasie po 60 turach na 4 ziarnach (maksimum). Bramki: `tsc --noEmit`, `node tools/*-test.cjs` (wybrane: surowce, handel, dostęp).
- **P1 (B3, kolejność 1):** przepięcie typu pozycji koszyka dla `sol/kon/zelazo` na `surowiec_ilosc` i ×N w karcie; bez zmiany produkcji i zużycia. Testy: `tools/surowce-dostep-test.cjs`, testy `diplomacy-*` z `surowiec_ilosc`. Bramki: tsc + testy handlu.
- **P2 (B1 — opcjonalnie):** wycena blokowa Soli w katalogu oferty; sprawdzenie AI (`ai-trade-proposal.ts` używa `surowiec_ilosc`, już tak). Pomiar AI na maksimum: przed/po w 4 ziarnach × 60 tur.
- **P3 (B2 — tylko na osobną decyzję):** semantyka zapasu z liczby złóż; migracja save; nowa tabela kosztów rekrutacji. Wymaga zgody na zmianę balansu armii.
- **Dokumentacja:** wiki/poradnik (sekcje handlu i kosztów jednostek) — w tej samej paczce co odpowiedni krok, nie osobno.

Ryzyko regresji ekonomii: partie AUTO (60 tur, 4 ziarna, maksimum) przed i po każdej paczce; kryterium: różnica zasobów Żelaza/Konia/Soli w turze 60 oraz liczba rekrutów Żelaza/Konia. Dla B3 oczekiwana zmiana = 0 w grze (poza handlem), co zweryfikuje pomiar.

Ograniczenia tej rundy:
- Brak buildu i brak pomiaru na żywo (dysk 3,8 GB wolnego; dispatch zakazuje `npm run build` w `gra/`). **NIE ZMIERZONO:** realne wartości zapasów w grze, ×N w przeglądarce, który typ pozycji wybiera UI.
- Nie rozstrzygnięto statycznie, czy UI wysyła `surowiec_boolean` czy `surowiec_ilosc` dla `sol/kon/zelazo` (K1 pkt 3) — to pierwszy punkt K4/P0.

---

## UWAGI-DLA-ORKIESTRATORA

- W `CLAUDE.md` i w liście zadań (#453) temat jest opisany jako „plan”; nie wprowadzono zmian w `gra/`.
- Dispatch wspomina o pliku `00-dispatch.md` na gałęzi `claude/sprawdzenie-funkcjonalnosci-ek4ra0`; odczytano go przez `git show origin/...` (poprawny). W worktree nie utworzono plików dispatchu.
- Rozbieżność do wyjaśnienia przed decyzją: dispatch mówi „dziś dostępowe (masz albo nie)”, a kod karty dóbr już dopisuje ×N dla aktywnych surowców (K1 pkt 2). Plan zakłada, że prawdziwa różnica leży w typie pozycji koszyka, nie w samej karcie.

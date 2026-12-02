# #310 D3 · Operator r1/5 · trwałe ustawienia miasta i wejścia tyku

Rozpoznanie wykonane, gotowe do niezależnego Evaluatora. Dispatch `17b1734ce2f5859307d8065bfd12764aa12250b1`. Pin WEB `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, drzewo `gra` `fc04ed4b1b54ce6e6fc388acb0c68a022885a760`. Baza Rust `b6f6a999bd1983dd638644f68e1479c56cbb9539`, drzewo `rust-port/engine/src` `910b87341b37115b2548be56a883891b82bb26e2`. Node v24.22.3 i TypeScript 5.9.3 użyły 121 plików pinu o łącznej sumie wejść `dc3413466a23dc35f258d15f7bf0c5deb303c9e2b219a663485cce2c83df68f3`. Bez Cargo i zmian w źródłach.

## Wykonane przejście zapis → przywrócenie → tyk

Sonda tworzy dwa miasta gracza 0, każde o populacji 3, z jednakową Stellą, na dwóch symetrycznych obszarach tej samej mapy. Używa rzeczywistego `loadGameData`, wycinków AST `buildSaveGameSnapshot` (`main.ts:37238,37267–37278`), `serializeGame` i `deserializeGame` (`save.ts:533–536,679–743`), pętli miast `main.ts:46290–46336` z `ensureCitySaveDefaults` i produkcyjnego tyku `advanceCityEconomy`. W przywróceniu sonda wykonuje także wycinki map właściciela, ich migracje, `migrateCityRationsFromSave` i przywrócenie polityki ulepszeń (`main.ts:46894,46905–46980`). Odczyty polityk i plonów zostały zmierzone po rzeczywistym przywróceniu tych pól.

| N | Pomiar po przywróceniu | Granica stanu |
| --- | --- | --- |
| N4 · żywność miasta | Zapisany starszy obiekt `{aktualny: 8.5, pojemnosc: 100}` i skalar `2.5` przywracają się jako 8.5 i 2.5. Autentyczna gałąź oblężenia przy populacji 3 i garnizonie 1 zapisuje 4.5 i 0 oraz daje głód false/true. Przy tym samym wejściu bez oblężenia oba zapasy pozostają, a raport tyku pokazuje osobny bufor wzrostu 0.375. | Lokalny zapas miasta i lokalny ułamek wzrostu mają odrębne znaczenie. Centralna żywność ma oddzielne wpisy właścicieli `meta.empireFoodStates`. |
| N5 · Praca i Handel | Oba zapisy zawierają 100% Pracy na budynki i Handel 0/100/0 [Nauka, Pieniądz, Zamożność]. A ma override true, B false. Globalnie ustawiono odpowiednio 50% i 35/45/20. Przy 8 Pracy na miasto A daje 8/0 [budynki, pula], B daje 4/4. Rzeczywiste [Nauka, Pieniądz brutto, Luksus] to 0/3/0 i 1/1/0. | Flaga i aktywny wybór są lokalne. Mapa domyślna jest per owner. Efektywny rozdział i kwoty bierze się z tyku. |
| N6 · racje | Celowo rozbieżny snapshot po przywróceniu ma 5 na obu miastach, true/false i globalne 2.5. Resolver używany przez panel daje 5/2.5. Natychmiastowy `advanceCityEconomy` czyta 5/5, koszt 30/30. Po rzeczywistym broadcast do miast bez override tyk czyta 5/2.5, koszt 30/15. | Miasto ma zapisaną rację i flagę oraz osobne ustawienia migracji i autożywienia. Domyślna racja jest per owner. Silnik czyta materializowaną wartość miasta, a koszt i bilans wylicza. |
| N7 · Okolica | Na płaskiej mapie zachowany tryb ręczny z pracą na `4,3` daje [Praca, Żywność] 4/4, automat z tą samą populacją daje 8/8. Po realnym broadcast fokusu do miast bez override na osobnej symetrycznej próbce składającej się ze wzgórz i łąk, automatyczny fokus produkcji daje 11/5, a fokus żywności 5/11. | Tryb i ręczne przydziały są lokalne. Fokus ma flagę i owner default, a żywa wartość w mieście jest synchronizowana przez broadcast. Zbiory przydziałów i plony są wyliczane dla tyku. |
| N7 · Budowa | Po przywróceniu aktywny fokus A oraz celowo niespójny B nadal mają lokalną kopię `produkcja/priorytet`. Resolver B pokazuje `zrownowazone/reczny`. Realny predykat `isAutoBudowaTryb` użyty na produkcyjnym polu jest true/true przed broadcast i true/false po nim. Kolejność typów i lista obu miast przeszły przez restore. | Profil lokalny i override są odrębne od profilu właściciela. Listy i priorytety typów są lokalne także przy braku override. Predykat trybu jest jedną z bramek faktycznego automatu. |
| N7 · Ulepszenia | W obu miastach pola lokalne zapisują `surowce/auto/70`. Przypięty resolver użyty w pętli produkcyjnej zwraca dla A z true te pola, dla B z false odtworzoną politykę `zywnosc/reczny/25`. | Override i jego dane są lokalne. Polityka `ulepszeniaEmpireByOwner` jest zapisywana osobno. Kwalifikujące się miasta, budżety kwotowe i wybrane roboty powstają podczas tyku. |

Legacy bez pól lokalnych i bez wartości w mapach właściciela przechodzi ten sam parser, pętlę odtworzenia i tyk. W obu miastach przywrócone flagi Pracy, Handlu i racji to false, magazyn 0, budowa ręczna, racje 4 i koszt 24. Domyślna Praca 70% daje 6/2 z 8. Polityka ulepszeń przywraca `zrownowazone/reczny/33`. To pomiar pustego starszego kształtu JSON w obsługiwanej wersji 3. Reguła migracji, gdy brakuje nowszej mapy, ale pozostały wartości miast, wybiera pierwsze miasto właściciela i zachowuje różne istniejące wartości jako override. Zadany kontrast tej sytuacji pochodzi z odczytu helperów, bez osobnego wykonania tej kombinacji.

Mutacja podmienia zapisywaną lokalną Pracę A z 100 na domyślną wartość ownera 50, pozostawiając aktywną flagę. A otrzymuje 4/4, a B nadal 4/4. Asercja faktycznego rozdziału tyku daje w czystej wersji `D3-LOCAL-WORK-PARITY-PASS` / `EXIT=0`, a w mutancie `D3-LOCAL-WORK-PARITY-FAIL` / `EXIT=1`. W obu przebiegach pozostałe asercje i wszystkie bloby źródłowe są te same.

## Ślad WEB według N4–N7

- **N4** `cities.ts:789–791,809` oraz `economy-upkeep.ts:140–152` normalizują lokalny magazyn. `turn-economy.ts:1088–1095,2807–2825` czyta ten magazyn i odejmuje koszt podczas oblężenia, podczas gdy `:2914,2943` zwykłym tokiem używa ułamka wzrostu. `main.ts:37265,38569–38579` zapisuje i używa osobnego stanu centralnego właściciela. Sonda uruchomiła oba rozgałęzienia tyku miasta.
- **N5** `cities.ts:706–718,891–901` trzyma flagi i ustawienia. `empire-handel-split.ts:21–78` oraz `empire-city-defaults.ts:69–83,123–180` rozstrzygają dziedziczenie i migracje. `main.ts:38356–38391` podaje obie mapy do silnika, `turn-economy.ts:1039–1042,2673–2682` robi efektywny wybór i `:2804–2805` dzieli Pracę. Osobną migrację historycznej mapy `ownerDefaultPracaSplit` przy kolizji z nowszą mapą odczytano w `main.ts:46914–46928`.
- **N6** `cities.ts:905–922` i `population-growth-v85.ts:185–216,398–416` rozdzielają wartość miasta, jej migrację i koszt. `main.ts:6551–6570,8859–8866,27187–27194` rozdziela resolver, dawną migrację i normalny broadcast. `empire-city-defaults.ts:479–501,522–550` odtwarza mapę właściciela, ale w gałęzi obecnej mapy nie nadpisuje istniejącej kopii pola miasta. `turn-economy.ts:1669–1691,2672` tę kopię czyta. Koszt w sprawdzonej epoce 1 wynosi dwa razy poziom na mieszkańca. Rozbieżny snapshot został celowo złożony na potrzeby sprawdzenia kompatybilności. Zwykła zmiana działała osobno przez przypięty broadcast.
- **N7 · Okolica** zapisane pola `cities.ts:928–942`, migracja i broadcast `empire-city-defaults.ts:192–246`, bezpośredni dobór przepracowanych pól `turn-economy.ts:668–707,2643–2653` i `okolica.ts:415–450`. Pętla odtwarzania zachowuje ręczny tryb gracza 0, a przed tykiem może poddać ręczne wpisy osobnym regułom zgodności terytorialnej.
- **N7 · Budowa** `cities.ts:174–177,729–760,943–955` przechowuje i migruje tryb, profil, listy i priorytety. `empire-city-defaults.ts:270–342` robi wybór i broadcast. `main.ts:9894–9916,39723–39726,39795` czyta rzeczywisty `city.budowaTryb` i korzysta z bramek automatu. Sonda wykonała predykat trybu i dziedziczenie. Globalny przełącznik, administrator, dostępność materiałów i wybór kolejnego budynku były poza uruchomionym przypadkiem.
- **N7 · Ulepszenia** `cities.ts:348–369,769–788,956–968` oraz `main.ts:6476–6483,46951–46980` odtwarzają politykę miasta i właściciela. Dalsza produkcja w `main.ts:40081–40089,40127–40152` czyta tryb, fokus, procent i bieżące przepracowane pola. Wykonano odczyt selektora polityki, bez generowania lub wykonywania robót przez pełną pętlę świata.

## Rust na bazie wskazanej przez dispatch

| N | Istniejące typy i konsumenci odczytani w Rust |
| --- | --- |
| N4 | Domenowy `City.magazyn_zywnosci: Option<FoodBuffer>` z postacią liczbową i legacy w `state.rs:2085–2103`; normalizacja `:2982–2986` i `turn_economy.rs:1151`; odjęcie populacji i garnizonu w `turn_economy_loop.rs:859–869`. Istnieje **trwały** odpowiednik do oblężenia w produkcyjnej sesji `PlayableState.siege_city[id].magazyn_zywnosci: Option<f64>` (`playable.rs:723–727`, `siege_surrender.rs:246–285,508–539`). Zapis klonuje to pole w `playable.state.siegeCity`, odczyt klonuje ciało sesji (`playable.rs:2053–2089,2112–2129`); osobna projekcja `SavedCitySiege` ma flagę i gotowe machiny (`save_load.rs:326–336`). Produkcyjny tyk oblężenia czyta zapas. W badanym źródle arytmetyczny ubytek `City.magazyn_zywnosci` występuje w osobnej pętli ekonomii. Centralna żywność jest odrębnym typem domeny w `city_growth.rs:1917,2246`. |
| N5 | `state.rs:2105–2108,3376–3488` przechowuje opcjonalne dane i flagi oraz ma helpery Pracy. `turn_economy_inputs_podzial.rs:38–101` buduje i uzupełnia obie mapy właściciela. `turn_economy_loop.rs:125–134,298–324,633–644,854` dostaje mapy, rozstrzyga override i dzieli wyliczony plon. |
| N6 | `state.rs:2109–2115,3762–3820` ma racje, flagę, stany pomocnicze, resolver, broadcast i migrację. `city_growth.rs:1154,1211` oraz `turn_economy_loop.rs:626,769–776` używają wartości miasta i przeliczają koszt w pętli domenowej. |
| N7 | `state.rs:1888–2048,2116–2135` zawiera typy fokusów, tryby, ręczne przydziały, listy i stan ulepszeń. `turn_economy_territory.rs:77–88` konwertuje widok miasta, `turn_economy_loop.rs:419–430` uruchamia dobór pól. Helpery `is_auto_budowa_tryb`, `resolve_effective_ulepszenia`, `resolve_city_okolica_focus` i `resolve_city_budowa_profil` są w `state.rs:2519,2666,3495,3589`. Dostępne są też broadcast i migracje profili. |

`PlayableCity` w `playable.rs:365–382` ma podstawowe pola miasta. `PlayableReplaceEconomy` w `:533–553` niesie m.in. skarbiec, pule pracy właścicieli, logistyczne zapasy surowców i stan jednostek. Reprezentuje to inne fakty niż lokalne ustawienia N5–N7 i odpowiadające im domyślne mapy. Przypięte `advance_city_economy` przyjmuje już domenowe `&mut [City]`, obliczeniowe dodatki, mapy i resolvery (`turn_economy_tick.rs:270–282`). `PlayableGame::advance_turn` na tej bazie odrębnie uruchamia oblężenie w fazie Economy (`playable.rs:1754–1800`), a wywołania zwykłego tyku ekonomii miasta w tej ścieżce nie stwierdzono.

## Zakres rezultatu

Zapisane miasto i polityka właściciela dostarczają odrębne dane do tyku. Wynik wyboru, pule z bieżącego plonu, koszt racji, ocena heksów oraz kwotowy budżet automatu powstają w produkcyjnych obliczeniach. Zachowana lokalna kopia przy wyłączonej fladze może być prawidłowo ignorowana przez jeden resolver i nadal czytana przez inny etap do czasu broadcastu lub normalizacji. Dowody rozpoznania pozostawiają otwarty wybór reprezentacji i wpięcia #304.

Uruchomiono wskazany podzbiór zapisu, restore i zwykły tyk WEB w Node. Poza wykonanym zakresem są pełna sesja przeglądarkowa i cała kolejność reszty przywrócenia świata, m.in. profile AI i dodatkowe etapy spójności save/load, rzeczywiste wykonywanie kolejki Budowy i automatycznych Ulepszeń, ścieżki innych właścicieli, integracja Rust oraz test jego serde. Pomiary skupiają się na człowieku 0, którego polityki wybrano świadomie.

## Powtórzenie i sumy

```sh
export TYPESCRIPT_JS=/ścieżka/typescript/lib/typescript.js
export GIT_NO_LAZY_FETCH=1
node probe-d3.cjs /ścieżka/The-Game
node probe-d3.cjs /ścieżka/The-Game --mutant-erase-local-work
```

Sumy SHA-256 artefaktów pomiaru

- `probe-d3.cjs` · `d1a4750792b3aa98a2b30189ed24109971c19a0e29867fdc3b7c945ce004f726`

- `d3-clean.log` · `b978206e8eeb95a4abcfd3b1d7282aa64a39b2002bf1b323f990604651a00ffc`

- `d3-mutant.log` · `3bd664d7eaaebb58a12fbb31f8e00f54131edc5654feb36a52d8fabcf0e67757`

- `d3-rust-readback.log` · `9d63e234006ac67d251b9b4996948954aa34b54a3ff49d7e287004d754067589`

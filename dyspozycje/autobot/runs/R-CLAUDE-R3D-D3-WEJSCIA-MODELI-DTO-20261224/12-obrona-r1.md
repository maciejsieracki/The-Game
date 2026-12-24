STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224 (D3 poz. 12, 13, 14), OBRONA
GOAL: dla każdej jednostki, miasta i drogi w sesji DTO niesie wszystkie wejścia, z których web wybiera model 3D, z wartością weba; potwierdza to test, a czego silnik nie zna, jest nazwane.

## Wynik

Oba zarzuty przyjęte i naprawione. Zmieniły się tylko opisy w `render_frame.rs` i werdykt w tabeli; działanie kodu jest takie samo. Przy poprawianiu trzeciego opisu wyszła druga rozbieżność z webem, której nikt wcześniej nie nazwał: port wskazuje mniej heksów pod nowe miasto obok miast-państw. Obie rozbieżności są teraz opisane w kodzie i zgłoszone niżej jako osobne pozycje.

## Odpowiedzi

1. PRZYJMUJĘ. Trzy opisy w `rust-port/engine/src/domain/render_frame.rs` poprawione:
   - wpis `stacks.vitalsByRepId` (od linii 341) nazywa rozbieżność: „miasta-panstwa sa w start_plan, ale difficulty_combat_mult ich nie czyta (…) web daje im mnoznik 1 (difficultyCombatMultForOwner, main.ts:9523-9527)”;
   - opis `difficulty_combat_mult` (:700) mówi to samo i odsyła do tego wpisu;
   - opis `econ_cities_of` (:1271-1277) nie twierdzi już, że stan nie ma miast-państw ani znacznika założenia, i nazywa dwie rozbieżności (niżej, pozycje 2 i 3);
   - nagłówek `RENDER_FRAME_STATE_DEFAULTS` (:303-306) wymienia oba wyjątki od zdania „to nie są rozbieżności”, a wpis `overlays.buildHighlight` (:360) dostał rozbieżność odstępu.

   Pomiar potwierdza skutek: ta sama jednostka z mocą bazową 27,0, przypisana miastu-państwu, ma w DTO 26,6 na poziomie łatwym i 27,4 na trudnym; web liczyłby 27,0.
2. PRZYJMUJĘ. Wiersz tabeli i uwaga 5 operatora dostają treść z sekcji „Poprawka tabeli”. Obie mutacje powtórzyłem sam: zapasowa cywilizacja `"rzym"` i przesunięta paleta zapasowa czerwienią po dwa testy, `wielu_wlascicieli_mgla_zgodne_z_pinem` i `przeniesiona_stolica_obce_jednostki_paleta_zgodne_z_pinem`. Kod `city_view.rs` bez zmian.

## Poprawka tabeli (zastępuje wiersz „brak lub nieznana cywilizacja” w 10-operator-r1.md)

| Wejście | Web | DTO | Źródło w silniku | Port czyta | Werdykt i dowód |
|---|---|---|---|---|---|
| nieznana cywilizacja | bronzeCity.ts:38-40 (`ikonaIdToBronzeCiv`, `?? 'grecja'`); kolor zapasowy civ-visual.ts:59-70 | owners[].bronzeCiv, owners[].color | `players[].civilization` | tak | ZGODNE: `view_city_pin_vectors.rs`, dwa testy z odpowiedzi 2 (gracze `player-4`, `player-6`, `player-7`) |
| właściciel bez wpisu | main.ts:4046 (`?? 'grecy'`) | brak ramki | `players[]` | nie dotyczy | Świadoma różnica: port zwraca jawny błąd `UnknownOwner` zamiast wartości zapasowej (`wlasciciel_spoza_players_to_blad`). Gracz w stanie zawsze ma pole cywilizacji |

Uwaga 5 operatora: reguła zapasowa modelu i koloru jest objęta testami, a w zdaniu o braku testu był błąd. Pozostaje prawdą, że numer właściciela w porcie jest o 1 większy niż w webie, więc zapasowy kolor nieznanej cywilizacji różni się w sesji z komendy testowej `add_player`.

## Do zgłoszenia jako osobne pozycje (poza tym tematem, nienaprawione)

1. Bonus trudności miast-państw. `stacks.vitalsByRepId.fieldPowerM` jak wyżej. Tę samą regułę bez wyjątku dla miast-państw mają też `bridge.rs:1104-1120` (zapytanie o moc) i `siege_battle_apply.rs:837` (bitwa oblężnicza), więc na poziomie łatwym i trudnym może to zmieniać wynik walki, nie tylko liczbę na tabliczce. Te dwa miejsca odczytałem z kodu, walki nie mierzyłem.
2. Podświetlenie „załóż miasto”. Web wymaga 3 heksów od miasta-państwa (`cities.ts:1303-1305`), ramka portu 5. Pomiar po założeniu pierwszego miasta: seed 11, 24 heksy zamiast 30; seed 42, 23 zamiast 27. Przy stolicy z ludnością 10: 161 zamiast 196 i 170 zamiast 197. Liczby „zamiast” dała tymczasowa zmiana w porcie (flaga miasta-państwa ze `start_plan`), nie uruchomienie weba. Sama komenda pierwszego miasta zna regułę 3 heksów (`playable/first_city.rs:193-201`).
3. Limit miast. Miasto zdobyte na pełnej cywilizacji liczy się w ramce do limitu zakładania, w webie nie (`main.ts:17721`, `cities.ts:1122-1124`). Odczytane z kodu, niemierzone.

ZMIANY/COMMIT: 19578ec14cb0c38f03d13bdad6f5590d905003fe, tylko `rust-port/engine/src/domain/render_frame.rs` (opisy, +21/-9). W następnym commicie ten raport i niezmieniony raport Evaluatora `11-evaluator-r1.md`, który nie był jeszcze zapisany w Git.

TESTY (stan PRZED z raportu Evaluatora, PO mierzone teraz):

| Bramka | PRZED | PO |
|---|---|---|
| wejscia_modeli_dto | 6 | 6 |
| engine --lib | 243 | 243 |
| p4_364_render_frame | 68 | 68 |
| p4_364_dto_bridge | 5 | 5 |
| bridge_contract | 57 | 57 |
| r3d_sejw_stan_3d | 33 | 33 |
| view_city_pin_vectors | 12 | 12 |
| view-model cargo test | zielone | zielone |
| clippy --all-targets -D warnings i fmt --check, engine i view-model | czyste | czyste |
| git diff --check | czyste | czyste |

`git merge-tree` z lokalnie znanym wip (c102d6819, bez nowego pobrania): bez konfliktu; testów na scalonym drzewie nie uruchamiałem. Client i renderer pominięte, bo schemat DTO się nie zmienił. Tymczasowy test pomiarowy, mutacje i `.target` usunięte.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control; orkiestrator rejestruje trzy pozycje z listy wyżej.
DEPLOY/PUSH: NIE WYKONANO

# FINAL CONTROL r1: R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224
GOAL: DTO niesie wszystkie wejścia, z których web wybiera model 3D miasta, jednostki i drogi, z tą samą wartością co web; potwierdza to test, a czego silnik nie zna, jest nazwane.

ZMIANY/COMMIT: stan 665d93e98d5fbee27ba58ae23d8c52d61d03886e, merge-base z b1627a550 = b1627a550 (4 commity). Zmienione: `rust-port/engine/src/domain/render_frame.rs`, `rust-port/engine/tests/wejscia_modeli_dto.rs`, `rust-port/engine/tests/wejscia_modeli_vectors/{gen_wejscia_modeli.mjs,web.json}` i 3 raporty w runDir. Wszystko w allowliście. `gra/`, `view-model`, `client`, `renderer`, `src-tauri`, `bridge*` bez zmian. FC nie zmienił kodu i nie commitował.

## Orzeczenia per zarzut

1. **ODDAL (naprawione w 19578ec14, bez dalszej pracy).** Zarzut był słuszny. Dziś trzy teksty (`stacks.vitalsByRepId`, opis `difficulty_combat_mult`, opis `econ_cities_of`) mówią, że miasta-państwa są w `start_plan`, i nazywają rozbieżność; nagłówek `RENDER_FRAME_STATE_DEFAULTS` wymienia wyjątki.
   - Kod: `difficulty_combat_mult` nie czyta `start_plan`. Web zwraca 1 (`main.ts:9523-9527`).
   - Własny pomiar (tymczasowy test, usunięty; seed 11, Wojownik miasta-państwa): `fieldPowerM` 26,6 / 27,0 / 27,4 na łatwym / normalnym / trudnym. Zgodne z odpowiedzią.
   - Druga rozbieżność (odstęp 5 zamiast 3 heksów) potwierdzona odczytem: web `cities.ts:1303-1305`, stała 3; `econ_cities_of` zostawia `startCityState` puste. Skutku na liczbie heksów nie mierzyłem.
2. **ODDAL (teza odpowiedzi potwierdzona w kodzie, bez zmian w kodzie).** Zarzut był słuszny co do dowodu i cytatu.
   - Cytaty na pinie: `main.ts:4046` ma `?? 'grecy'`, `bronzeCity.ts:39` (w `ikonaIdToBronzeCiv`) ma `?? 'grecja'`.
   - Mutacja zapasowej cywilizacji (`rzym`) i osobno zapasowego koloru (indeks + 1): za każdym razem czerwone dokładnie `wielu_wlascicieli_mgla_zgodne_z_pinem` i `przeniesiona_stolica_obce_jednostki_paleta_zgodne_z_pinem`.
   - Właściciel spoza `players` daje `UnknownOwner`, test `wlasciciel_spoza_players_to_blad` zielony.
   - Samego brzmienia poprawki w `12-obrona-r1.md` nie sprawdzałem: zlecenie zakazuje czytania katalogu raportów.

Do decyzji człowieka: nic.

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela wejść, każde ZGODNE z dowodem | Obecności i treści tabeli w raporcie nie mierzę (zakaz czytania raportów). Dowody odtworzone niezależnie, niżej | część merytoryczna spełniona; obecność tabeli niezmierzona |
| 2. Test silnik → DTO na stanie z publicznego API | `cargo test --test wejscia_modeli_dto`: 6/6. Ludność 0-40 (w tym 1, 10, 11, 40), 3 rodzaje muru, 3 epoki startu, wszystkie cywilizacje z `civs.json`, miasta-państwa na 2 seedach, każdy typ z `units.json`; drogi: łata, węzeł, 6 ramion, droga pod farmą | spełnione; zaokrętowania, generała i barbarzyńców stan nie zna, test pilnuje kluczy stanu i wartości `false` |
| 3. Oczekiwane wartości z weba na pinie | `node gen_wejscia_modeli.mjs --check` (Node 22.24): „web.json matches the pin”. Generator uruchamia wycięty kod weba czytany przez `git show` | spełnione |
| 4. BRAK POLA / ZŁA WARTOŚĆ naprawione addytywnie | `isCityState` z `start_plan` (`city_state_facts`); powrót do pustych zbiorów czerwieni `city_states_are_marked_like_in_the_web`. `git diff --name-only`: wspólne wzorce `render-session-*.json` i `render_payload` nietknięte | spełnione |
| 5. Bez drugiej kopii reguł; trzy mutacje | Diff nie dodaje reguł, tylko odczyt zbiorów. Poziom (limit 9): `cities_carry_the_web_visual_key` czerwony (9 wobec 10). Zgubiony mur: ten sam test czerwony (`none` wobec `stone`). Zgubione ramię 5: `roads_carry_the_web_arms_and_layers` czerwony | spełnione |
| 6. Bez pól „na zapas” | `git diff --name-only b1627a550 HEAD -- rust-port/view-model`: pusto | spełnione |

### Wejścia modelu odtworzone przez FC (do kryterium 1)

| Wejście weba | Pole DTO | Dowód |
|---|---|---|
| miasto: era, civ, level, wallKind (`cities.ts:524`), kolor | `owners[].era / bronzeCiv / color`, `cities[].level / wallKind` | `cities_carry_the_web_visual_key`, `every_civilization_maps_to_the_web_model_and_colour`; mutacje poziomu i muru |
| miasto: nieznana cywilizacja i zapasowy kolor | `bronzeCiv`, `color` | dwa testy z zarzutu 2, dwie mutacje |
| jednostka: `cat`, `typeId`, kolor (`units.ts:6109-6158`) | `units[].category / typeId`, `owners[].color` | `units_carry_type_category_and_owner_colour` |
| jednostka: `embarked`, `isGeneral`, przyciemnienie, barbarzyńca | pola są, wartość stała | brak stanu w silniku: `PlayableUnit` ma 7 kluczy, `unit_state_has_no_embarked_general_or_barbarian_fact` |
| droga: warstwy i `computeRoadMask` (`main.ts:17080-17084`) | `hexState[].ulepszenie / ulepszenia / roadMask` | `roads_carry_the_web_arms_and_layers`, mutacja ramienia |

TESTY (stan 665d93e98): engine `--lib` 243/243, `bridge_contract` 57/57, `p4_364_dto_bridge` 5/5, `p4_364_render_frame` 68/68, `r3d_sejw_stan_3d` 33/33, `view_city_pin_vectors` 12/12, `wejscia_modeli_dto` 6/6. view-model `cargo test`: wszystkie zielone. `clippy --all-targets -D warnings` i `cargo fmt --check` w engine i view-model: czyste. `git diff --check`: czysto. `git merge-tree` z origin/rust-port-wip/civ3-claude-20261220 (bb4ca534e): bez konfliktu.
Pominięte: client `cargo check` i renderer `--no-run`; dispatch wymaga ich tylko przy zmianie DTO, a typy DTO się nie zmieniły. Stanu PRZED nie mierzyłem ponownie. Testów na drzewie po scaleniu z wip nie uruchamiałem.

BLOKADY: brak.

Uwagi, bez poprawki przed integracją:
- Osobna pozycja: `fieldPowerM` miast-państw z bonusem trudności (web: mnożnik 1).
- Osobna pozycja: odstęp 5 zamiast 3 heksów od miasta-państwa w podświetleniu zakładania miasta.
- Osobna pozycja: miasto zdobyte na pełnej cywilizacji liczy się w porcie do limitu zakładania, w webie nie (`main.ts:17721`); nazwane w opisie `econ_cities_of`.
- Integrator: potwierdzić obecność tabeli w `10-operator-r1.md` i jej poprawki w `12-obrona-r1.md`, bo FC ich nie czytał.

RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora, bramki na scalonym stanie.
DEPLOY/PUSH: NIE WYKONANO

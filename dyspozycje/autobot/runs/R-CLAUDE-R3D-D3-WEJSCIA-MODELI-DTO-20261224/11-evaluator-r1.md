STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224 (D3 poz. 12, 13, 14), EVALUATOR
GOAL: dla każdej jednostki, miasta i drogi w sesji DTO niesie wszystkie wejścia, z których web wybiera model 3D, z wartością weba; potwierdza to test, a czego silnik nie zna, jest nazwane.

## Wynik

Cel jest osiągnięty: testy przechodzą, wartości oczekiwane pochodzą z wykonanego kodu weba, a mutacje czerwienią właściwe testy. Zostały dwie poprawki tekstu, obie do zrobienia przed Final Control: nieprawdziwe opisy w `render_frame.rs` i jeden wiersz tabeli w raporcie operatora.

## Ustalenia

1. `rust-port/engine/src/domain/render_frame.rs:341-344`, `:692`, `:1264`: teksty nadal mówią, że stan nie ma miast-państw. Ten sam commit czyta je ze `start_plan` i poprawił tylko sąsiedni wpis (`:317-320`).
   - Skutek: `RENDER_FRAME_STATE_DEFAULTS` zapewnia, że jego pozycje nie są rozbieżnościami z webem, a `stacks.vitalsByRepId.fieldPowerM` nią jest. Web daje miastu-państwu mnożnik 1 (`main.ts:9523-9527`), port daje bonus trudności: 0,95 na poziomie łatwym, 1,05 na trudnym (`ai-params.json`), a na normalnym 1, czyli bez różnicy.
   - Oczekiwana poprawka: trzy teksty zgodne z prawdą, z nazwaną rozbieżnością `fieldPowerM`. Samej wartości ten temat nie musi naprawiać, bo to liczba na tabliczce, a nie wejście modelu; operator zgłosił ją w uwadze 3 i powinna trafić do osobnej pozycji.
2. `10-operator-r1.md`, wiersz „brak lub nieznana cywilizacja” i uwaga 5: brak jednoznacznego werdyktu, a zdanie „bez testu” jest nieprawdziwe.
   - Dowód istnieje: po zmianie `_ => "grecja"` na `"rzym"` oraz po przesunięciu palety zapasowej koloru czerwienieją `wielu_wlascicieli_mgla_zgodne_z_pinem` i `przeniesiona_stolica_obce_jednostki_paleta_zgodne_z_pinem` (`view_city_pin_vectors.rs`). Nowy test tych dwóch mutacji nie łapie.
   - Cytat jest pomylony: `main.ts:4031` to początek `civTypeForOwner`. Brak wpisu daje tam `'grecy'` (`:4046`), a `?? 'grecja'` jest w `bronzeCity.ts` (`ikonaIdToBronzeCiv`).
   - Oczekiwana poprawka: w raporcie obrony wpisać werdykt ZGODNE dla modelu z tymi testami i poprawić cytat. Kodu nie trzeba zmieniać.

## Kryteria końca

| Kryterium | Ocena | Podstawa |
|---|---|---|
| 1. Tabela, każde ZGODNE z dowodem | PRAWDA z uwagą | Jeden wiersz bez werdyktu, dowód istnieje (ustalenie 2). |
| 2. Test silnik → DTO | PRAWDA z nazwanym wyjątkiem | Zaokrętowania, generała, barbarzyńców i różnych epok w jednej sesji nie da się zbudować. Potwierdziłem w kodzie: `PlayableUnit` nie ma tych pól, `render_frame` wstawia stałe, `owner_era_facts` daje epokę startu. |
| 3. Wartości z weba | PRAWDA | Generator czyta pin przez `git show` i uruchamia wycięty kod; `--check`: `web.json matches the pin`. |
| 4. Naprawa addytywna | PRAWDA | Trzy zbiory miast-państw idą ze `start_plan`; schemat DTO bez zmian, `render_payload` i wzorce nietknięte. |
| 5. Bez kopii reguł, mutacje | PRAWDA | Reguła zostaje w `city_view`; wyniki mutacji niżej. |
| 6. Bez pól na zapas | PRAWDA | Żadnego nowego pola. |

Zakres diffu względem a8b9e267f: 6 plików, wszystkie z allowlisty. Przeczytałem cały kod, test i generator; `web.json` sprawdziłem przez `--check`.

Klucz modelu miasta (`cities.ts:524`) i budowę żetonu (`units.ts:6109-6158`) odczytałem na pinie sam. Tabela operatora nie pomija żadnego wejścia wyboru modelu. Web usuwa wyeliminowanego właściciela ze zbiorów miast-państw (`main.ts:35387-35392`), a port nie; taki właściciel nie ma już miast ani jednostek, więc nie wpływa to na rysowane modele.

ZMIANY/COMMIT: oceniany 16cfacfba354ec0eca4bf26cdf2a75f8aa740bf9 (kod w 172469f92). Evaluator nie zmieniał kodu i nie commitował.

TESTY (własny świeży worktree):

| Bramka | Wynik |
|---|---|
| wejscia_modeli_dto | 6 z 6 |
| engine --lib | 243 z 243 |
| p4_364_render_frame / p4_364_dto_bridge | 68 / 5, zielone |
| bridge_contract / r3d_sejw_stan_3d | 57 / 33, zielone |
| view_city_pin_vectors | 12 z 12 |
| view-model cargo test | zielone |
| clippy -D warnings i fmt --check, engine i view-model | czyste |
| git diff --check | czyste |
| git merge-tree z wip 8044a2b96 | bez konfliktu; testów na scalonym drzewie nie uruchamiałem |

| Mutacja | Czerwony test |
|---|---|
| poziom miasta przycięty do 9 | cities_carry_the_web_visual_key |
| zgubiona palisada | cities_carry_the_web_visual_key |
| zgubione jedno ramię drogi | roads_carry_the_web_arms_and_layers |
| puste zbiory miast-państw (stan PRZED) | city_states_are_marked_like_in_the_web |
| zapasowa cywilizacja, zapasowy kolor | po 2 testy w view_city_pin_vectors; nowy test zielony |

Nie powtarzałem: stanu PRZED dla bramek, pomiaru „24 z 34”, pozostałych mutacji operatora oraz p4_371_reselect, p4_save_load_bridge i r3d_podswietlenie_budowy. Client i renderer pominięte zgodnie z dispatchem, bo schemat DTO się nie zmienił.

Uwaga 1 operatora (okno 3D nie podpina koloru właściciela jednostki) zgadza się z kodem: poza definicjami w `map_units/mod.rs:179-189` nie znalazłem wywołań setterów w `renderer`, `client` ani `src-tauri/src`. To sprawa D1, poza allowlistą.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2, tylko teksty), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-TERENY-8-20261223
GOAL: Stan sesji przechowuje 8 terenów webu oraz las jako osobną nakładkę, a ruch, bitwa, AI, render i zapis gry używają tych danych tak jak web; stare zapisy nadal się wczytują.

Zakres rundy 2 jest wykonany. Pełny silnik ma jeden czerwony test, `bridge_contract::tauri_shell_wires_the_same_command_and_event_contract`. Pada tak samo na czystym wip 09ee50f8a i nie zależy od terenu (uwaga 1).

ZMIANY/COMMIT: a4ea02398b6f1c3929ac1371fcd991c40b00f21c (kod i testy; raport w następnym commicie). Zakres liczony wobec wip 09ee50f8a.

## Punkty rundy 2

1. Kompilacja po scaleniu: wykonane. Usuniętego wariantu `Forest` używały `r3d_sejw_stan_3d.rs:677` oraz `client/tests/decor_hidden_improvements.rs:54`.
2. `r3d_podswietlenie_budowy`: rzutowanie na 4 tereny usunięte, `web.json` wygenerowany od nowa z uruchomionego pinu. Port zgadza się z webem poza luką pozycji 21, opisaną niżej.
3. Nowy kod z wip: żaden kod produkcyjny nie zakłada 4 terenów. Poprawiony opis luki w `render_frame.rs:344`. Scalenie `improvement_build_state` z `build_terrain(tile)` przeczytane, bez zastrzeżeń. Cztery testy okna 3D liczyły na płaski teren (niżej).
4. Kontrakt mostu: odpowiedź nie ma nowych pól. `r3d_ruch_sciezka_kontrakt` zielony (35/35), `RESPONSE_KEYS` bez zmian.
5. Bramki: sekcja TESTY.

## Podświetlenie budowy

Dispatch podaje „118 w porcie, 72 w webie”. Jest odwrotnie: 118 to web na pełnym terenie, 72 to port i web na terenie zrzutowanym.

Te same miasta co w starym wektorze, przypadek „brak”. „Przed” to web na 4 terenach, zgodny wtedy z portem. „Po” to web na pełnym terenie bez złóż w nakładce; na starych miastach portu nie uruchamiałem.

| Mapa, ulepszenie | Przed | Po | Web, pełna mapa |
|---|---|---|---|
| Standardowy 42, glinianka | 72 | 72 | 118 |
| Standardowy 42, warzelnia soli | 10 | 72 | 72 |
| Standardowy 42, kamieniołom | 79 | 130 | 130 |
| Standardowy 42, kopalnia miedzi | 9 | 30 | 30 |
| Standardowy 42, owce | 79 | 25 | 20 |
| Standardowy 42, stadnina | 0 | 0 | 3 |
| Malenki 1234, glinianka | 20 | 21 | 45 |
| Malenki 1234, warzelnia soli | 6 | 134 | 134 |
| Malenki 1234, owce | 39 | 14 | 13 |

Nowy wektor ma inne miasta, bo generator wybiera je na prawdziwym terenie regułą `canFoundCity` z pinu. Dla nich zmierzono port:

| Mapa, ulepszenie | Port | Web |
|---|---|---|
| Standardowy 42, glinianka | 65 | 99 |
| Standardowy 42, stadnina | 0 | 3 |
| Standardowy 42, owce | 15 | 12 |
| Malenki 1234, glinianka | 20 | 37 |
| Malenki 1234, owce | 14 | 12 |

Pozostałe ulepszenia są równe w każdym przypadku, także co do kolejności heksów. Wyjątkiem jest znana wcześniej luka reguły stadniny (epoka żelaza, co najmniej 50 koni).

Przyczyna różnicy to pozycja 21. Web trzyma część gliny i konie w nakładce heksu (`zloze_gliny`: 590 heksów na mapie Standardowej i 129 na Malenkiej; `zloze_konia`: 47 i 12), a stan sesji zna tylko las. Dowód: web uruchomiony na tej samej mapie z usuniętymi nakładkami złóż daje dokładnie wynik portu.
- `web.json` zawiera oba wyniki: `wynik` (prawdziwy web) i `bezNakladekZloz` (tylko tam, gdzie się różnią).
- Test `luka_zloz_w_nakladce_ma_zmierzony_zakres` pilnuje granic: glinianki brakuje tylko na heksach z gliną w nakładce, stadniny tylko na heksach z końmi, a nadmiar owiec leży tylko na heksach ze złożem w nakładce.
- Po zamknięciu pozycji 21 główne porównanie zrobi się czerwone i trzeba będzie usunąć `bezNakladekZloz`.

Nowy test `mapa_sesji_ma_teren_zloza_i_rzeki_weba` porównuje teren i las każdego kafla obu map z uruchomionym webem.

## Zmienione testy i asercje

1. `r3d_podswietlenie_budowy.rs`: nowe wektory; las zdjęty spod miast wstawianych wprost (web: `clearForestUnderCity`); ląd w `late_state` pomija też płytkie morze.
2. `r3d_sejw_stan_3d.rs`: wycięcie lasu to teraz `forest = false`, a nie zmiana terenu. Asercje bez zmian.
3. `decor_hidden_improvements.rs`: „Forest” to Równina z lasem. Asercje bez zmian.
4. `session_map_features.rs`: tylko nieaktualny komentarz.
5. `src-tauri/src/gpu3d/scene.rs` (testy): edycja kafla w zapisie zeruje też las; dwa komentarze. Asercja „brak lasu na heksie miasta” nie sprawdza już ukrywania dekoru, bo silnik usuwa ten las przy wczytaniu.
6. `src-tauri/src/gpu3d/map_click.rs` (testy): cztery testy padły, bo heksy obok stolicy są teraz pustynią (koszt 2, jak w webie).
   - Zapis testowy zamienia pustynię na Równinę; asercje dwóch testów (`click_on_a_hex...`, `click_on_a_foreign_unit...`) bez zmian.
   - `click_on_the_new_capital...` i `testdata/state-event.json` (test `every_order...`): cel marszu (127, 62) zamiast (128, 62). To pustynia o koszcie 2, czyli tyle, ile wcześniej kosztowała cała droga.

TESTY
- Silnik, pełny przebieg: 617 zestawów, 5342 zielone, 1 porażka, 4 ignorowane. Porażka: uwaga 1. Po przebiegu zmieniły się tylko testy w `src-tauri`.
- `p6_d4_terrain8_state` 13/13, `r3d_podswietlenie_budowy` zielony (2 ignorowane, jak wcześniej).
- Client: 239/239.
- src-tauri: 44/44; z funkcją `gpu3d` 221 zielonych, 5 ignorowanych. Wymagało to doinstalowania w kontenerze sterownika Vulkan CPU (`mesa-vulkan-drivers`). Bez niego 21 testów renderu padało na błędzie shadera, niezwiązanym z tematem.
- Frontend, dwa testy czytające zmienione dane (`main.mapState`, `cityPick`): 43 zielone, 1 pominięty.
- Mutacja: Góry jako Wzgórza w `build_terrain` czerwienią oba testy podświetlenia. Plik przywrócony z kopii.
- `cargo fmt --check` (engine, client, src-tauri): czyste. Clippy silnika `--all-targets -D warnings`: czysty. `git diff --check`: czyste.
- NIE_ZMIERZONO: clippy klienta i src-tauri, testy crate'a renderer (nie używa typów terenu sesji), rozmiar `render_session` po scaleniu.

UWAGI
1. `bridge_contract.rs:1623` wymaga, by treść `engine_command` zawierała `.handle(`, a wip przeniosło to wywołanie do `handle_request` w `src-tauri/src/lib.rs:198`. Ten sam test uruchomiony na czystym 09ee50f8a pada identycznie. Aktualne wip ma tę samą asercję i ten sam układ kodu. Nie poprawiałem, bo to poza allowlistą. Kandydat na osobną poprawkę, przed integracją do rozstrzygnięcia przez kierownika działu.
2. Poza listą plików dispatchu, wymagane zmianą typu lub terenu: `decor_hidden_improvements.rs`, `session_map_features.rs`, `gpu3d/scene.rs`, `gpu3d/map_click.rs`, `gpu3d/testdata/state-event.json`.
3. Bieżące wip jest już nowsze niż 09ee50f8a (m.in. D3-27). Tych zmian nie dołączałem.
4. Katalog `.target` usunięty.

BLOKADY: brak po stronie tematu; czerwony test z uwagi 1 pochodzi z wip
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO

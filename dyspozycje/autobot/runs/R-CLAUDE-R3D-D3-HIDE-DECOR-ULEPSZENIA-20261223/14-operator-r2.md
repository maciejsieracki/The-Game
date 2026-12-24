STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-HIDE-DECOR-ULEPSZENIA-20261223
GOAL: na wip z D1-22 zbiór ukrytych heksów (miasta, cuda, ulepszenia wg main.ts:16877-16946) liczy jedna funkcja i jest aktualny po `apply` oraz `set_map_object_rules`, w dowolnej kolejności
ZMIANY/COMMIT: 1f46d505cf31f06278bb6b0fcaaea0d7083ce06e (gałąź claude-wip/d3-hidedecor, rodzic e20880bad). 10 plików, wszystkie z allowlisty. Ten raport nie jest zacommitowany.

## Kryteria
1. Przeniesienie: `cherry-pick -n 988c6a09b`, jeden konflikt w session_map/objects.rs. Strona wip chowała tam wydmy i oazy (DEKOR-PARYTET) pod miastami i cudami. Zachowane, ale biorą teraz wspólny zbiór, jak w webie (scene.ts, `hideDecorAtHex`: duneMesh, oasis*).
2. Jedna funkcja: `view::decor_hide::solid_hidden_hexes` (decor_hide.rs:113), używana przez FrameInputs/MapScene, SessionObjects i map_hexes. `covering_improvement` nie steruje chowaniem; pilnuje tego osobny test. Wyjątek poza allowlistą: uwaga 2.
3. `set_map_object_rules` NIE wymaga przeliczania, wskazówka D1 się nie potwierdziła:
   - zbiór powstaje w `FrameInputs::from_dto_cached` (frame.rs:469) z terenu, nakładki, ulepszeń, miast i cudów; reguł tam nie ma;
   - w frame.rs ustawia go tylko `apply` (frame.rs:578);
   - `set_map_object_rules` (frame.rs:622) woła `sync_map_objects` (:608), które zmienia tylko modele ulepszeń, złóż i wiosek;
   - `preserves_hill_relief` z reguł dotyczy osadzenia modelu; dla zbioru ten warunek liczony jest z warstw heksu.
   Test `map_object_rules_do_not_change_the_hidden_set`: apply→reguły, reguły→apply, zmiana reguł i kolejna klatka dają teren równy świeżej scenie.
4. Silnik→DTO→renderer: taras i droga na wzgórzu zerują bryłę, farma na lesie chowa kępę, sąsiedzi bez zmian, tartak zostawia las. Plac budowy: uwaga 1.
5. Heks wypadający ze zbioru odzyskuje bryłę i las, a po tej rundzie także wydmę lub oazę (wcześniej zostawały ukryte na stałe). Różnica wobec weba jak w rundzie 1: web w trwającej sesji zostawia goły heks do wczytania zapisu.
6. Mutacje: niżej.

TESTY (PRZED na e20880bad -> PO; zero FAIL):
| bramka | PRZED | PO |
|---|---|---|
| renderer bez gpu | 818 (2 ign) | 820 (2 ign) |
| renderer --features gpu | 935 (4 ign) | 937 (4 ign) |
| client | 104 | 110 |
| src-tauri --features gpu3d --lib | 133 (1 ign) | 133 (1 ign) |
| clippy -D warnings, renderer bez/z gpu | OK/OK | OK/OK |
| fmt renderer | OK | OK |
| fmt client | błąd w istniejących plikach | te same pliki, nowy test czysty |
| git diff --check | - | OK |

Mutacje (cofane z kopii, sumy plików po serii zgodne; próba kontrolna bez zmiany znaczenia zielona):
| mutacja | czerwone testy |
|---|---|
| gałąź tarasów wyłączona | 1 (`hide_predicate_matches_engine_rules`) |
| gałąź lasu wyłączona | 5 |
| gałąź wzniesień wyłączona | 3 |
| `covering_improvement` dodane do zbioru | 9 |
| reguły zmieniają zbiór w `set_map_object_rules` | 1 (test kolejności) |
| heksy z podświetlenia budowy cudu dodane do zbioru | 1 (`wonder_site_keeps_the_hill_until_completed`) |
| zbiór tylko rośnie | 2 |
| wydmy nieodtwarzane / niechowane | 1 / 1 |

Nie uruchamiano: testów silnika i bridge_contract (engine/src i DTO bez zmian, nie ma ich w bramkach rundy 2), frontendu, natywnej aplikacji. Efektu na ekranie nie sprawdzono.

## Uwagi
1. Plac budowy: silnik nie przechowuje budów cudów w toku (render_frame.rs: `building_wonder_hexes: &[]`). Test sprawdza więc heks dozwolony pod cud, podświetlony w trybie stawiania (wzgórze stoi), i ten sam heks po ukończeniu (wzgórze schowane). Prawdziwy plac budowy da się sprawdzić dopiero po CUDA-PLAC-BUDOWY-DTO.
2. Do zmiany poza allowlistą: `ForestPlacement::from_dto` (decor/placement/mod.rs) sam chowa las tylko pod miastami i cudami. SessionObjects z niej nie korzysta, okno 3D w src-tauri też nie. Nieaktualny jest też komentarz w renderer/src/terrain/mod.rs:724 („cities and placed wonders”).
3. Tarasy na wzgórzu chowa także gałąź wzniesień, więc wyłączenie gałęzi tarasów wykrywa tylko test predykatu (teren płaski i las), nie test bryły.
4. Odtworzenie wydm wykracza poza literę kryterium 5 („bryły”). Dodane, bo inaczej jeden zbiór dawałby różny wynik dla lasu i wydm. Wydmy są układane ponownie tylko wtedy, gdy heks wypada ze zbioru.
5. Stopka commita: zlecenie podało `Co-Authored-By: Claude`, konfiguracja sesji wymaga `Claude <model>`. Użyto wersji z konfiguracji, jak w rundzie 1.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator r2
DEPLOY/PUSH: NIE WYKONANO

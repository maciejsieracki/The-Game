# OPERATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223
GOAL: bryły, brzeg, las, wydmy i oazy znikają w porcie z jednego, wspólnego zbioru o takiej trwałości jak w webie: heks raz ukryty zostaje ukryty do przebudowy sceny, także po zniszczeniu miasta i usunięciu ulepszenia.

**Do rozstrzygnięcia przed integracją:** trzy testy w `rust-port/client/tests/decor_hidden_improvements.rs` są po tej zmianie CZERWONE. Zapisują stare zachowanie („wzgórza wracają po usunięciu ulepszenia”), czyli dokładnie to, co temat ma zmienić. Plik jest poza allowlistą, więc go nie ruszyłem. Gotowa łatka jest na końcu raportu; w kopii drzewa daje 6/6. Potrzebne jest rozszerzenie allowlisty o ten jeden plik.

## STAN PRZED

### (a) Miejsca, które liczyły, trzymały lub podawały zbiór (baza 4e45d283, `rust-port/renderer/src`)

| miejsce | rola PRZED |
|---|---|
| `view/decor_hide.rs:113` `solid_hidden_hexes` | warunek z jednej klatki (miasta, cuda, ulepszenia) |
| `view/frame.rs:477`, `:350` `FrameInputs::decor_hidden` | wynik dla klatki |
| `view/frame.rs:589` → `terrain/mod.rs:730` | bryły i brzeg dostają zbiór KLATKI; heks spoza zbioru wraca |
| `decor/placement/sync.rs` `DecorSync::hidden` | drugi, trwały zbiór: zbiory klatek oraz własne wykrywanie wyrębu |
| `decor/placement/mod.rs:229-232` `ForestPlacement::from_dto` | trzecie wyliczenie: tylko miasta i cuda, bez ulepszeń |
| `session_map/objects.rs:252-267` | zbiór klatki; pustynia stawiana od nowa, gdy heks wypadł ze zbioru |
| `gpu/session_map.rs:254` | podaje zbiór z `SessionObjects` do brył i brzegu |
| `view/terrain.rs:173` `map_hexes` | zbiór jednej klatki dla listy kursora; używają go tylko testy |
| `src-tauri/src/gpu3d/scene.rs` `PickCache` | nie znał zbioru: kluczem była sama mgła |

### (b) Zdarzenia (web = pin 07d2fbd72)

W webie `hideDecorAtHex` (`scene.ts:3172-3216`) ukrywa bryłę, brzeg, las i pustynię razem. Nic nie usuwa klucza z `decorHiddenHexKeys` (`scene.ts:3145`). Scenę przebudowuje tylko `runBuildSceneWithOverlay` (`main.ts:44769`), wołane w pięciu miejscach: wczytanie (`:44855`), nowa gra (`:44978`), trzy playtesty (`:45345`, `:45594`, `:45819`). Żadne zdarzenie w trakcie gry jej nie przebudowuje.

| zdarzenie | web | okno (`MapScene`) PRZED: bryła i brzeg / las i pustynia | `SessionObjects` PRZED | PO (obie drogi) |
|---|---|---|---|---|
| ulepszenie usunięte | cofnięcie budowy `:16573` → `spawnImprovementMesh` kończy się na `:17067-17071`, nic nie wraca | WRACA / ukryte | wszystko wraca | jak web |
| miasto zniszczone | nie ma takiego zdarzenia: miasta nie znikają w trakcie gry (`:43517`, zdobycie zmienia właściciela). Gdyby znikło, zbiór zostaje | WRACA / ukryte | wszystko wraca | ukryte |
| cud w ruinie | to cecha epoki (`wonderIsRuin` `:4199`); cud zostaje w `placedWorldWonders`, heks ukryty (`:4312`) | ukryte / ukryte | ukryte | ukryte |
| las wycięty na płaskim | `:16801`, `:17014`, `:42967`: cały heks z brzegiem | brzeg ZOSTAJE / las znika | brzeg zostaje | jak web |
| las wycięty na wzgórzu lub górze | jak wyżej: bryła znika z lasem | bryła ZOSTAJE / las znika | bryła zostaje | jak web |
| wczytanie, nowa gra, inny seed lub mapa | nowa scena, pusty zbiór, ponowne ukrycie ze stanu (`:46138-46141`) | nowa scena | nowy obiekt | bez zmiany, pusty zbiór |

## ZMIANY/COMMIT

Commit `d244ebec28e02670e407c838b854eada4af72768` (gałąź `claude-wip/d1-hide-decor-zrodlo`), 12 plików, wszystkie z allowlisty. `gra/`, silnik i DTO bez zmian.

- `view/decor_hide.rs`: nowy typ `DecorHiddenHexes` (`:169`), jedyny trwały zbiór sceny. `advance` (`:183`) dokłada zbiór klatki i heksy, które straciły `Nakladka.Las`. Nie ma metody, która coś z niego usuwa. Warunek klatki nadal liczy tylko `solid_hidden_hexes` (`:126`).
- `view/frame.rs`: `MapScene` trzyma jeden taki zbiór i podaje go bryłom z brzegiem (`:600`) oraz dekorowi (`:649`).
- `decor/placement/sync.rs`: `DecorSync` stracił własny zbiór i własne wykrywanie wyrębu. Przyjmuje typ `DecorHiddenHexes`, więc zbioru jednej klatki nie da się mu podać.
- `session_map/objects.rs`: ten sam typ i ta sama metoda; `gpu/session_map.rs` podaje jego zbiór bryłom (plik bez zmian). Stawianie pustyni od nowa usunięte.
- `ForestPlacement::from_dto`: korzysta z `solid_hidden_hexes`, więc uwzględnia też ulepszenia.
- `src-tauri/src/gpu3d/scene.rs`: lista kursora odświeża się także po zmianie zbioru. Wcześniej przy tej samej mgle kursor trafiał w bryłę, której już nie widać.

## KRYTERIA

1. Spełnione: jeden warunek, jeden typ trwałego zbioru, jedna instancja na scenę. `map_hexes` liczy zbiór jednej klatki celowo (stan tuż po wczytaniu) i ma tylko odbiorców w testach.
2. Spełnione.
   - `hidden_hex_stays_bare_when_the_cause_is_gone`: miasto i ulepszenie na wzgórzu, górze, brzegu z lasem, wydmie i oazie, po 5 klatek przez `MapScene::apply`. Sprawdza bryłę, brzeg, las i pustynię na tym heksie oraz to, że reszta mapy się nie zmienia.
   - `window_hides_the_hill_under_a_founded_city`: prawdziwe polecenia `FoundFirstCity`, `AdvanceTurn` ×2, `LoadGame`, `CreateSession`.
   - Luka silnika: nie ma polecenia, które burzy miasto, usuwa ulepszenie lub wycina las. Usunięcie ulepszenia w oknie idzie przez edycję zapisu w tej samej sesji. Zniknięcie miasta i wyrąb idą przez DTO (`window_keeps_hill_and_forest_hidden_when_the_city_is_gone`).
   - Silnik nie zna też lasu na wzgórzu (`Forest` = równina z lasem, `render_frame.rs:390`), dlatego bryła i las na jednym heksie są sprawdzone na DTO.
3. Spełnione: `cut_forest_takes_the_relief_with_it` obejmuje wzgórze, górę i brzeg, a także kopalnię postawioną z wyrębem i tartak tracony z lasem. W pinie każde usunięcie lasu w trakcie gry idzie z `hideDecorAtHex` (`:16800`, `:17011`, `:42965`, pod miastem `:16157`, `:16196`), więc utrata `Las` między klatkami wystarcza. Nie do odróżnienia z DTO:
   - przyczyna, która pojawiła się i znikła między dwiema klatkami (ulepszenie postawione i cofnięte przed następną klatką): web ukrywa, port tego nie widzi;
   - `finalizeHexClearing` na heksie, który już nie ma lasu: web ukrywa bezwarunkowo (`:17014`), w klatce nic się nie zmienia.
4. Spełnione: `new_scene_starts_from_the_state_of_its_first_frame` (inny seed). W teście okna scena po `LoadGame` ma teren i las równe scenie z silnika, który tych zdarzeń nie widział. Nowa gra zaczyna z pustym zbiorem.
5. Spełnione, mutacje (cofnięte przez kopię pliku, sumy kontrolne zgodne):

| mutacja | czerwone testy renderera / okna |
|---|---|
| zbiór z każdej klatki od nowa | 5 / 3 |
| bryły ze zbioru klatki, las z trwałego | 2 / 2 |
| las ze zbioru klatki, bryły z trwałego | 1 / 2 |
| bez wykrywania wyrębu | 3 / 2 |
| `SessionObjects` liczy zbiór od nowa | 1 / nie dotyczy |
| lista kursora bez zbioru w kluczu | nie dotyczy / 1 |

6. Spełnione dla bramek z dispatchu: 42/42 klatki Rust w medium identyczne bajtowo z bazą, a koszt klatki bez zmiany nie rośnie.

### Koszt na mapie 168x120

Release, test `window_decor_cost_168x120`, 12 par uruchomień na przemian z odwracaną kolejnością; mediana z 12 median (najmniejsza):

| pomiar | PRZED ms | PO ms |
|---|---|---|
| dekor, ta sama klatka | 0,064 (0,064) | 0,061 (0,059) |
| `apply`, ta sama klatka | 6,84 (6,48) | 6,79 (6,55) |
| lista, ta sama klatka | 16,67 (15,77) | 16,73 (16,32) |
| `apply`, jeden heks wycięty | 6,79 (6,36) | 6,87 (6,72) |
| dekor, jeden heks wycięty | 0,497 (0,456) | 0,596 (0,545) |

Ostatni wiersz nie jest porównaniem jeden do jednego: PO obejmuje też budowę zbioru sceny od zera. Wcześniejsza seria 5 par pokazała PO wolniejsze o 20-30%, ale tak samo w wierszach bez zmienionego kodu, przy obciążeniu 5-7 na 4 rdzeniach. Uznałem ją za szum i powtórzyłem pomiar.

## TESTY

| bramka | wynik |
|---|---|
| renderer `fmt --check`, clippy `-D warnings` bez cech i z gpu | czyste |
| renderer `cargo test --all-targets` | 842 zielone, 0 czerwonych, 2 pominięte (ignored) |
| renderer z gpu, `--test-threads=1` | 965 zielonych, 0 czerwonych, 3 pominięte (ignored), 0 SKIPPED |
| `run.sh` all medium | 42/42 sceny PASS; klatki Rust identyczne z bazą 42/42 |
| src-tauri `fmt --check`, clippy `-D warnings` | czyste |
| src-tauri `cargo test --locked --features gpu3d --lib` | 188 zielonych, 0 czerwonych, 3 pominięte (ignored) |
| `git diff --check` | czysto |
| klient `cargo test` (poza listą bramek) | 170 zielonych, **3 CZERWONE**, patrz BLOKADY |

Pierwsze podejście do bramek przerwał brak miejsca na wspólnym dysku. Powyższe liczby są z pełnego powtórzenia, z czyszczeniem `.target` między bramkami. Po bramkach kod się nie zmieniał. Zmienione stare testy: `view_frame_decor.rs` (test zapisujący powrót brył zastąpiony nowymi) i dwa testy w `gpu_session_objects_cpu.rs`.

## BLOKADY

1. **Allowlista:** `rust-port/client/tests/decor_hidden_improvements.rs`. Czerwone: `engine_improvements_hide_solids_of_their_hex_only`, `map_object_rules_do_not_change_the_hidden_set`, `engine_farm_hides_the_forest_clump`. Bez łatki integracja wprowadzi czerwone testy klienta.

## UWAGI

- Zmiana jakości mapy w trakcie sesji (`SessionScene::set_quality`) buduje w porcie nową scenę, więc zbiór zaczyna od stanu klatki i np. wzgórze po usuniętej drodze wraca. W webie jakość zmienia się tylko przy nowej grze lub wczytaniu (`main.ts:44504`), więc nie ma wzorca. Zostawiłem zgodnie z regułą „do przebudowy sceny”.

RUNDY: 1/5
NASTĘPNY KROK: orkiestrator rozszerza allowlistę o plik testu klienta (łatka niżej), potem Evaluator.
DEPLOY/PUSH: NIE WYKONANO

## ŁATKA testu klienta (niezastosowana; w kopii drzewa 6/6 zielonych)

```diff
--- a/rust-port/client/tests/decor_hidden_improvements.rs
+++ b/rust-port/client/tests/decor_hidden_improvements.rs
@@ -152,9 +152,13 @@
     }
     assert_eq!(solids(scene.terrain(), GOLE).len(), 1);
 
-    // Improvements gone: every hill as built (state, not events).
+    // Improvements gone: the hills stay hidden until the scene is built again.
+    let hidden = scene.terrain().clone();
     scene.apply(&first).expect("apply");
-    assert_eq!(scene.terrain(), &bare);
+    assert_eq!(scene.terrain(), &hidden);
+    let mut loaded = MapScene::new(&statik, &first, MapDetailQuality::High);
+    loaded.apply(&first).expect("apply");
+    assert_eq!(loaded.terrain(), &bare);
 }
 
 /// `ExternalInputs` with every flag of every hex equal to `on`.
@@ -219,7 +223,8 @@
         // The next frame without the improvements, then new rules.
         s.apply(&bare).expect("apply");
         s.set_map_object_rules(rules(&bare, true));
-        assert_eq!(s.terrain(), fresh(&bare).terrain(), "hills are back");
+        // The hides last until the scene is built again (`scene.ts:3145`).
+        assert_eq!(s.terrain(), want.terrain(), "hills stay hidden");
     }
 }
 
@@ -263,10 +268,12 @@
 }
 
 /// The forest clump of the engine state: gone under the farm, kept under the
-/// sawmill, back when the farm is gone; the same set as the 3D window.
+/// sawmill, not back when the farm is gone (`decorHiddenHexKeys` only
+/// grows); the same set as the 3D window.
 #[test]
 fn engine_farm_hides_the_forest_clump() {
-    let sync = |o: &mut SessionObjects, state: PlayableState| {
+    let mut window = None;
+    let mut sync = |o: &mut SessionObjects, state: PlayableState| {
         let (map, layers) = dto_of(state, &RenderUiParams::default());
         let statik = MapStatic::from_dto(&map).expect("static map");
         let f = FrameInputs::from_dto(&statik, &layers, &MapUiState::WEB_INITIAL, false)
@@ -278,7 +285,9 @@
             ..SessionObjectsFrame::default()
         };
         o.sync(&frame, &rules(&f, false), &f.fog).expect("sync");
-        assert_eq!(o.decor_hidden, f.decor_hidden, "one set");
+        let w = window.get_or_insert_with(|| MapScene::new(&statik, &f, MapDetailQuality::High));
+        w.apply(&f).expect("apply");
+        assert_eq!(o.decor_hidden, *w.decor_hidden(), "one set");
     };
     // (clumps of the hex, hidden)
     let clump = |o: &SessionObjects, (q, r): (i32, i32)| {
@@ -291,7 +300,7 @@
     for (state, farm_hidden) in [
         (state_with_hills(), false),
         (improved_state(), true),
-        (state_with_hills(), false),
+        (state_with_hills(), true),
     ] {
         sync(&mut o, state);
         assert_eq!(clump(&o, FARMA_LAS), (1, farm_hidden));
```

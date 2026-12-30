# OPERATOR, runda 2: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Scalony kod działa: okno pokazuje puls oblężenia, tryb budowy i kolory właścicieli jak na gałęzi D1-52 (16b19a200), a niezmienione partie nadal nie są kopiowane.

Wynik: kod po scaleniu kompiluje się i spełnia kryteria R2-1 do R2-7. Klatki web_compare są identyczne bajtowo z 16b19a200 w 57 scenach medium i 57 high. Czasy są takie jak w rundzie 1, w granicach szumu.

## ZMIANY/COMMIT

Commit 2c0ff2329ef3d29ee7b42f6764887a1241030703 na claude-wip/d1-okno-lista, bez push. Cztery pliki, wszystkie w allowliście:

- `src-tauri/src/gpu3d/scene.rs`: puls oblężenia działa na `SharedBatch`. Nowe partie dostają tylko pierścień i miecze (`Arc::make_mut`), a partie w pamięci podręcznej się nie zmieniają. Do tego nowy test zmian właściciela i ostrzejszy test zmiany relacji.
- `src-tauri/src/gpu3d/build_ghost.rs`: duch i warstwa kopalni są trzymane jako `SharedBatch` i trafiają do klatki bez kopiowania.
- `src-tauri/src/gpu3d/runtime.rs`: typ w funkcji testowej i test pulsu na gęstej mapie.
- `rust-port/renderer/tests/web_compare_marks/mod.rs`: dostosowanie do typu. Ta scena celowo robi własne kopie, bo testy negatywne zmieniają w nich kolory.

`list_cache.rs`, client i `engine_inputs` nie wymagały zmian. Warunki testów D1-51 i D1-52 są bez zmian, zmieniły się tylko typy.

## Kryteria

| Nr | Wynik | Dowód |
|---|---|---|
| R2-1 | spełnione | Wszystkie crate'y się kompilują, testy zielone (sekcja TESTY). |
| R2-2 | spełnione | `window_billboards_share_batches_and_textures`: przy dwóch oblężeniach kolejna klatka daje dokładnie 2 pierścienie i 2 sprite'y. Dyski, obozy i pozostałe billboardy to te same partie. Bez oblężenia nie powstaje żadna nowa partia. |
| R2-3 | spełnione | `mine_mode_replaces_the_discs_with_the_layer`: w następnej klatce duch i warstwa to te same partie. Po ruchu kursora warstwa zostaje, a powrót na heks daje nowego ducha. |
| R2-4 | spełnione | `window_owner_changes_make_only_the_batches_of_their_units`: kolejno relacja, kolor, medalion, przyciemnienie i jego zdjęcie. Po każdej zmianie lista równa się zwykłym eksportom, a nowe są tylko partie jednostek tego właściciela. `window_unit_ring_follows_a_change_of_relation` sprawdza to samo dla relacji w sesji silnika. |
| R2-5 | spełnione | Ten sam test sprawdza, że tabliczki mają oświetlenie i normalne, a cała lista równa się eksportom. |
| R2-6 | spełnione | `run.sh all`: medium rc=0, high rc=0. `rust.png`, `scene.json` i `map.json`: 171 z 171 plików identycznych w medium i 171 z 171 w high. |
| R2-7 | spełnione | Tabela pomiaru. |

### Klucz żetonu (R2-4)

- Model żetonu jest porównywany w całości, razem z materiałami. Obejmuje to kolor modelu, obwódkę właściciela, obwódkę wojny i przyciemnienie.
- Klucz tabliczki to położenie, dane medalionu (cywilizacja, era, państwo-miasto, barbarzyńca, kolor obwódki) oraz wartości pasków z kolorem właściciela.
- Zmiana samego koloru właściciela dociera tylko do tabliczki, a model i obwódka zostają. Tak działa web: `gra/src/render/units.ts:6120-6151` na pinie 07d2fbd72 przebudowuje żeton przy zmianie relacji albo właściciela, nie koloru.

### Mutacje

Każda osobno, cofnięta z kopii pliku. Kod bez mutacji jest zielony, wszystkie siedem mutacji daje czerwony test:

| Mutacja | Co wykrył test |
|---|---|
| kopia całego znacznika przy każdym składaniu | `siege:4#1~-- made again` |
| kopia całego znacznika tylko w pulsie | `siege:4#1~-- does not pulse` |
| kopia ducha i warstwy kopalni | `mine-eligible:… copied` |
| warstwa kopalni robiona od nowa w każdej klatce | `mine-eligible:… copied` |
| nieaktualny żeton (porównanie samej liczby węzłów) | lista różna od eksportów |
| nieaktualna tabliczka (klucz z samym położeniem) | `colour: list == exports` |
| żetony eksportowane od nowa w każdej klatce | czerwone 4 testy |

### Pomiar (R2-7)

Release, 8 serii na przemian (runda 1 = 3ba124eae, potem runda 2), po 15 powtórzeń. Mediana z median serii w ms, w nawiasie zakres. Maszyna była obciążona innymi tematami.

| Scenariusz | Runda 1 | Runda 2 | Alokacje R1 → R2, kB |
|---|---|---|---|
| lista: zmiana ulepszenia | 33,68 (27,46-41,59) | 33,34 (26,71-41,13) | 1792 → 1780 |
| lista: najechanie | 3,25 (2,58-3,35) | 3,09 (2,44-3,93) | 709 → 707 |
| lista: poziom zoomu | 2,53 (2,10-2,77) | 2,61 (2,04-3,23) | 566 → 564 |
| lista: mgła jednego heksa | 45,66 (36,15-49,67) | 44,00 (36,79-68,56) | 3597 → 3595 |
| lista: klatka ruchu | 2,65 (2,32-3,01) | 2,78 (2,22-3,49) | 1319 → 1309 |
| 400 ikon, kamera stoi | 0,14 (0,11-0,18) | 0,15 (0,11-0,25) | 20 → 20 |
| 400 ikon, kamera w ruchu | 0,52 (0,45-0,67) | 0,60 (0,44-1,02) | 273 → 273 |
| `apply`: zmiana ulepszenia | 26,54 (19,71-32,96) | 25,10 (18,82-47,97) | 10221 → 10227 |
| `apply`: najechanie | 22,89 (16,94-29,99) | 22,83 (15,75-43,96) | 6298 → 6304 |
| `apply`: mgła | 26,87 (18,36-29,08) | 25,73 (18,29-52,26) | 9899 → 9905 |

- Zakresy nakładają się w każdym wierszu. Największa różnica mediany (kamera w ruchu, 0,08 ms) mieści się w rozrzucie serii, a alokacje są tam równe.
- Żywa pamięć po złożeniu listy: 207,3 MB w rundzie 1, 207,2 MB teraz.

## TESTY

Clippy, fmt i testy na cargo +1.100.1, na kodzie z commita.

| Bramka | Wynik |
|---|---|
| renderer: fmt, clippy bez cech i z gpu | rc=0 |
| renderer: test z gpu, `--test-threads=1` | 996 zielonych, 0 czerwonych, 3 ignorowane |
| renderer: test bez cech | 853 zielone, 0 czerwonych, 2 ignorowane |
| engine_inputs: check | rc=0 |
| src-tauri: fmt, clippy z gpu3d i bez | rc=0 |
| src-tauri: test --lib z gpu3d | 312 zielonych, 0 czerwonych, 11 ignorowanych |
| client: clippy i test | rc=0, 293 zielone |
| cargo +1.88 check: renderer i src-tauri | rc=0 |
| run.sh all medium i high | rc=0, rc=0 |
| bramki-przed-push: --plan i szybkie | rc=0, 5 z 5 zielonych (w tym i18n-kod-en i git diff --check) |

Pierwszy przebieg szybkich bramek dał rc=2, bo brakowało node_modules frontendu. Po `npm ci` wszystkie są zielone. Bramek długich tego skryptu i „tylko CI” (Windows, tauri-gpu3d) nie uruchamiałem; clippy i testy crate'ów wykonałem osobno, jak w tabeli.

## UWAGI

1. Pierścień i miecze powstają co klatkę jako całe partie, razem z małą geometrią. Tekstura mieczy jest współdzielona. Uniknięcie kopii geometrii pierścienia wymagałoby zmiany pól `MeshBatch`.
2. Zmiana samego medalionu tworzy tabliczkę od nowa, choć okno medalionu jeszcze nie rysuje. Zostawiłem go w kluczu, żeby po dodaniu medalionu do okna nie zostawał stary obraz.
3. Pomiar nie ma osobnego scenariusza dla klatki z oblężeniem ani z duchem budowy, bo dispatch wymagał tych samych scenariuszy co w rundzie 1.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator, runda 2
DEPLOY/PUSH: NIE WYKONANO

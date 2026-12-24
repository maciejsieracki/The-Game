# OPERATOR r1: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (poz. 28 z poz. 31 SCENA-GENERAL-PIERSCIEN)
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.

Port rysuje teraz wszystkie pięć znaków. Trzy nowe sceny przechodzą w medium i high przy niezmienionych progach, a 68 dotychczasowych klatek (34 sceny w dwóch jakościach) jest bajtowo identycznych z bazą. **Gracz jeszcze tego nie zobaczy:** okno (`src-tauri`) nie woła nowych funkcji, a części danych nie ma w stanie sesji (lista niżej).

## Stan PRZED

Drzewa znaków i tekstury były już przeniesione na CPU (`units/overlay`, `map_units/general_ring.rs`), a `MapUnitRenderer::sync` trzymał ich stan. Żadna funkcja w `renderer/src/gpu` ich nie rysowała: `plate_texture` zwracało `None` dla medalionu i odznak, a siatka gwiazdy, jako nieindeksowana, byłaby pominięta w `overlay_batches`.

Pin `07d2fbd72`, ścieżki `gra/src/render/`. Wymiary w promieniach heksu.

| Znak | Kiedy (web) | Geometria i położenie | Kolor, krycie | renderOrder, głębia | Zoom |
|---|---|---|---|---|---|
| Gwiazdki weterana, `unitVeteranBadges.ts:153-265` | 0-3 = wygrane bitwy; 0 = brak | gwiazda r 0,072, grubość 0,020, rozstaw 0,158, y 1,27, odchylenie 52°; obwódka ×1,30, z -0,012 | `ffd24a`, emissive 45%, metal 0,85, szorstkość 0,28; obwódka `241703` | 0; test i zapis głębi | `SmallPartLod` chowa części poniżej 3 px |
| Gwiazda dowódcy, `:275-301` | `vitals ? hasCommander : isGeneral` (`units.ts:6208`) | jak wyżej ×1,6, y 1,52; obwódka ×2,08 | te same materiały | jak wyżej | jak wyżej |
| Koszary (lewo) i Kuźnia (prawo), `unitUpgradeBadges.ts:311-429` | poziom ścieżki 1-3; 0 = brak | kwadrat 0,24; x = ±(szerokość gwiazdek + 0,05 + 0,12), z 0,03 | brąz `b9762e`, srebro `d6e2ee`, złoto `f2a81c` na ciemnej płytce | 13; bez głębi | stały |
| Medalion właściciela, `unitStatPlate.ts:476-482`, `:803-810` | resolver zwraca kontekst | kwadrat 0,80; x -0,701, y 0,869, z 0,008 | pierścień: barwa cywilizacji lub mosiądz, miasto-państwo `b9c8d8`, barbarzyńcy `c84040` | 14; bez głębi | stały |
| Obwódka generała, `generalHexRing.ts`, `units.ts:6915-6932` | jak gwiazda dowódcy | obrys 7 heksów, odstęp 0,05, wysokość = najwyższy z 7 heksów + 0,05 | kolor właściciela, krycie 0,9 | 13; test głębi bez zapisu | szerokość = max(0,12; 4 px) |

Mgła wojny działa w webie przez listę jednostek i `visibleIds`: niewidoczny żeton nie ma żadnego znaku ani obwódki. Mgła sceny obejmuje wszystkie pięć znaków. Żaden nie rzuca ani nie przyjmuje cienia. Własna i obca jednostka są traktowane tak samo.

Obraz PRZED (nowe sceny bez znaków): wszystkie 6 przebiegów FAIL. W `token_signs` SSIM znaków wynosił 0,20-0,80, a pasa w `general_ring` od 0,02.

## ZMIANY/COMMIT

Commit `50e01b62d943a0d8d8e1204fde1d2c2c52f17c31`, gałąź lokalna `claude-wip/d1-zeton-znaczki`, 23 pliki, wszystkie z allowlisty.

- `gpu/token_signs.rs` (nowy): `unit_sign_batches` (gwiazdki, dowódca, odznaki, medalion, opcjonalny próg LOD) i `general_ring_batches`.
- `gpu/plates.rs`: `overlay_batches` rysuje siatki nieindeksowane i materiał oświetlony.
- `gpu/draw.rs`, `terrain.wgsl`: wariant `Shading::EmissiveMap`. Web używa tu czarnego materiału z obrazem w `emissiveMap`, więc światło lekko rozjaśnia ciemną płytkę. Zmierzony piksel odznaki: web 31,34,39; port z wariantem 31,34,39; bez niego 22,27,34.
- `units/overlay/bundled.rs` i trzy pliki SVG z pinu: źródło portretów i ikon.
- `gpu/effects.rs`: dwa wpisy tabeli cieni (gwiazdy bez cienia).
- Sceny `token_signs`, `general_ring`, `general_ring_far`, dopisane na końcu list; lista high w CI ma 34 z 37 scen; README.

Stan w scenie web ustawiają surowe pola jednostki (`battlesSurvived`, `pancerzBonusProc`, `parametryBonusProc`, `isGeneral`) i `vitalsByRepId`, a poziomy liczy kod weba. `entry.ts` odrzuca scenę, gdy różni się zbiór znaków, ramka ekranowa któregoś (ponad 0,02 px) albo liczba części schowanych przez LOD. Największa zmierzona różnica ramki: 0,0003 px.

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo fmt --check`, clippy `-D warnings` bez cech i z `gpu` | rc=0 |
| `cargo test --all-targets` | rc=0; 825 zaliczonych, 0 błędów, 2 pominięte |
| to samo z `gpu`, seryjnie | rc=0; 952 zaliczone, 0 błędów, 4 pominięte, brak `SKIPPED` z braku adaptera |
| `run.sh all` medium | rc=0, 37 z 37 |
| high, lista z CI | rc=0, 34 z 34 |
| high poza listą | `fog_edge` PASS; `clouds_low` i `clouds_medium` FAIL (znany stan, poz. 36) |
| 68 klatek Rust dotychczasowych scen względem bazy | 68 identycznych bajtowo |
| `check-reference.sh`, actionlint, `git diff --check` | rc=0 |

Po pełnym przebiegu testów dopisałem do `token_signs_web.rs` sprawdzenie żetonu przyciemnionego. Powtórzyłem potem ten plik (7 z 7), clippy i fmt, nie cały zestaw.

Nowe sceny, MAE / BAD% / SSIM:

| Scena | Jakość | Klatka | Najsłabszy ROI |
|---|---|---|---|
| `token_signs` (28 ROI) | medium | 0,39 / 0,15 / 0,9924 | stars:302, SSIM 0,9682 |
| | high | 0,78 / 0,10 / 0,9885 | stars:301, 0,9614 |
| `general_ring` (42 ROI) | medium | 0,20 / 0,21 / 0,9918 | krawędź pasa, 0,9682 |
| | high | 0,75 / 0,09 / 0,9863 | commander:311, 0,9204 |
| `general_ring_far` (42 ROI) | medium | 0,20 / 0,23 / 0,9926 | owner:313, 0,9679 |
| | high | 0,73 / 0,10 / 0,9870 | commander:311, 0,9431 |

Negatywy: każdy daje rc=1 w każdej scenie, w której był uruchomiony, w obu jakościach. SSIM czerwonych ROI (próg 0,90), medium / high:

| Negatyw | Wynik |
|---|---|
| brak gwiazdek (`token_signs`) | 4 z 4; najwyżej 0,470 / 0,477 |
| brak gwiazdy dowódcy | `token_signs` 0,598 / 0,605; `general_ring` 2 z 2; `general_ring_far` 2 z 2 w medium, 1 z 2 w high |
| brak Koszar | 4 z 4; najwyżej 0,677 / 0,671 |
| brak Kuźni | 4 z 4; najwyżej 0,427 / 0,422 |
| brak medalionu | wszystkie, w każdej scenie |
| brak pasa | 4 z 8, 34 z 36, 36 z 36 krawędzi |
| zły poziom gwiazdek i odznak | wszystkie; najwyżej 0,509 / 0,496 |
| zły medalion | wszystkie |
| zły kolor pasa lub brak poszerzenia z zoomem | 8 z 8, 35 z 36, 29 / 31 z 36 |

`tests/token_signs_web.rs` (7 testów) porównuje geometrię, kolor, położenie, materiał, kolejność i warunki z liczbami wypisanymi z kodu weba. Na 29 mutacji 28 dało czerwień. Jedna była równoważna (zbędny filtr widoczności pasa, bo eksport i tak pomija ukryty węzeł); filtr usunąłem.

**Czego obraz nie wykrywa, a pilnuje test liczbowy lub kontrola w `entry.ts`:**
- pojedynczych krawędzi pasa o słabym kontraście z podłożem, w `token_signs` także za medalionem;
- gwiazdy dowódcy jednostki 311 w `general_ring_far` w high (0,9095, przechodzi mimo braku);
- gwiazdek weterana w scenach `general_ring*`. Mają tam najwyżej 9 px i z poprawnymi gwiazdkami SSIM w high wynosił 0,905, więc celowo nie mają ROI; zbiór i ramki są porównywane dokładnie, obraz mierzy `token_signs`;
- samej mgły wojny: sceny mają ukrytego generała, ale nie mają mgły. Regułę sprawdza test.

## Do podpięcia w oknie (poz. 27 i D3; niczego tu nie zmieniałem)

1. `src-tauri/src/gpu3d/scene.rs`, `unit_object_batches`: dołożyć `unit_sign_batches` z `BundledTokenAssets` i trwałym `TokenSignTextures` oraz `general_ring_batches`.
2. Co klatkę wołać `apply_general_ring_lod(dist, fov, wysokość)` i podawać `small_part_cutoff`. Okno nie używa dziś LOD drobnych części także dla modeli.
3. Ustawić `set_owner_emblem_resolver` (gotowe `view::cities::owner_emblem_context` z `OwnerViewDto`), `set_owner_color_fn` i `set_ring_stance_resolver`. `MapScene` ich nie ustawia, więc medalion się nie pojawi, a pas dostanie kolor z palety domyślnej.

Braki w danych. Pola DTO istnieją, ale stan sesji nie ma dla nich źródła (`engine/src/domain/render_frame.rs`):
- `isGeneral` jest zawsze `false`, a `hasCommander` nie ma z czego powstać: brak gwiazdy dowódcy i obwódki;
- `pancerzBonusProc` nie istnieje w stanie: odznaka Kuźni zawsze na poziomie 0.

Gwiazdki, Koszary i dane właściciela mają źródło.

## UWAGI

1. Istniejąca plakietka (tło, paski, ramka mocy) nadal nie ma jasnego odcienia od światła, który ma web. Nie poprawiałem jej, bo zmieniłoby to stare sceny.
2. W `general_ring_far` przy lewej krawędzi kadru web rysuje bryłę wzgórza, a port tylko płaski heks (z rzutowania około 5,3). To różnica terenu sprzed tego tematu, poza zakresem; warto ją zgłosić osobno.
3. MSRV 1.87 i kroku CI na GitHubie nie uruchamiałem. W high obie strony rysuje Mesa, więc zgodność nie dowodzi niczego o fizycznej karcie.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

Katalogi `.target` i `tmp-zeton` usunięte; worktree tematu zostaje.

# OPERATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224
GOAL: Znacznik i obóz oblężenia oraz podświetlenie heksów do budowy (z heksami pod kopalnię i duchem budowli) mają w web_compare dowód zgodności z webem na poziomie ROI w medium i high.

## Wynik

Są dwie nowe sceny na końcu list, `siege` i `build_highlight`. Obie przechodzą w medium i high przy niezmienionych progach. `run.sh all` ma rc 0 w obu jakościach (49 scen). Klatki dotychczasowych 47 scen są bajtowo takie jak w bazie. Sceny ujawniły dwie wady portu (miecze ⚔ za cienkie, brak ducha budowli), obie naprawione z testem.

Trzy braki zostają w oknie natywnym (poza allowlistą, patrz „Braki okna”): pulsowanie znaczników, warstwa kopalni i duchy.

## Stan PRZED

Web, pin 07d2fbd72. Żaden z tych znaków nie ma reguły zoomu ani mgły: `siegeMarker.ts` i `setHighlight` nie znają mgły, a pętla klatki (`main.ts:44270-44304`) woła dla oblężenia tylko `pulse`. Wysokość liczona jest od `topYAt`, tak samo na płaskim i na wzgórzu (bryła wzgórza się nie dolicza, poza warstwą kopalni i duchem kopalni).

| znak | warunek w webie | geometria, materiał, krycie | renderOrder | wysokość | port przed | okno |
|---|---|---|---|---|---|---|
| dysk oblężenia | `city.oblegane` (`main.ts:17493`) | walec 0,88; `0xe74c3c`, 0,42, bez testu głębi | grupa 80, 81 | 0,14 | jest | rysuje |
| pierścień | jak dysk | 0,78-1,05; `0xff1744`, 0,88; skala pulsuje 0,56-1,00 | 82 | 0,16 | jest | rysuje, bez pulsu |
| ⚔ | jak dysk | 1,35 x 1,35, czarny; krycie pulsuje 0,64-1,00 | 90 | 1,35 | jest, za cienki | rysuje, bez pulsu |
| obóz | wrogi oddział obok miasta (`main.ts:17501-17508`) | model x 0,42, nieprzezroczysty, 13 siatek rzuca cień (obóz z taranem) | 85 na grupie, bez skutku | 0,07 | jest | rysuje |
| heksy ulepszenia | tryb budowy (`main.ts:16374-16395`) | dysk `0x66ccff`, 0,42 | 0 | 0,005 | jest | rysuje |
| heksy miasta i cudu | `main.ts:16352-16367` | ten sam dysk, 0,35 | 0 | 0,005 | jest | rysuje |
| warstwa kopalni | jedna z 4 kopalń złoża (`main.ts:16386-16390`) | płachta na bryle `0x66ccff`, 0,36, i linia `0x99ddff`, 0,9 | 8 i 9 | 0,06 + bryła + 0,012 | jest (`mine_eligible_group`) | NIE rysuje |
| duch ulepszenia | kursor na dozwolonym heksie (`main.ts:15816-15844`) | model, krycie 0,52, emissive `0x224422`, bez rzucania cienia | 0 | 0,01 | brak funkcji | NIE rysuje |
| duch miasta | kursor w odsłoniętym starcie (`main.ts:15846-15863`) | osada poz. 1; dozwolone 0,52 / `0x224422`, niedozwolone 0,32 / `0x552222` | 0 | 0,01 | były tylko modele | NIE rysuje |

- Podświetlenie obejmuje tylko heksy dozwolone. Niedozwolony heks różni się brakiem znaku, a przy zakładaniu miasta wyglądem ducha.
- Nie dotyczy: cud nie ma ducha (tylko dymek HTML). Dymek i napis „OBLĘŻENIE” to HTML, nie obraz mapy.
- Okno używa: `siege_inputs` → `SiegeMarkerRenderer` → `SiegeBatchCache::batches` oraz `UnitOverlayInputs` → `unit_overlay_batches`. Sceny idą tymi samymi funkcjami.

## ZMIANY/COMMIT

Commit `92b4ad5a17d96ea2c018ac0bfa430cde7619bfb4`, gałąź lokalna claude-wip/d1-sceny-nakladki. 15 plików, wszystkie z allowlisty.

- `tests/web_compare_marks/mod.rs` (nowy) i wpięcie w `tests/gpu_web_compare.rs`: obie sceny i negatywy.
- `tools/web_compare/entry.ts`: web rysuje klasami i funkcjami z pinu (`SiegeMarkerRenderer`, `siegeCampSync`, `setHighlight`, `buildRangeOverlayGroup`, `buildSettlementModel`, `buildImprovementSectored`). Funkcje zamknięte w `main.ts` (`refreshSiegeMarkers`, `applyGhostMaterial`, `showGhost*`) są przepisane 1:1, jak w dotychczasowych scenach.
- `src/gpu/sprites.rs`: naprawa ⚔.
- `src/improvements/ghost.rs`, `ghost_batches` w `src/gpu/objects.rs` i wiersz `ghost:` w `src/gpu/effects.rs`: duchy.
- Testy `tests/build_ghost.rs` (nowy), `gpu_sprites.rs`, `gpu_shadow_flags.rs`.
- `run.sh`, README i yml: listy, liczby (49), komentarze.

### Wady znalezione i naprawione

1. **⚔ za cienki.** Przeglądarka bierze znak ze zwykłej czcionki zastępczej i sama go pogrubia. Port brał DejaVuSans-Bold, w której ten znak ma kontur zwykły: 1041 zamiast 1700 px pokrycia. Port był w progu, ale na styku (`sprite:2` w pierwszym układzie sceny: SSIM 0,9114 medium, 0,9091 high). Teraz 0,9985 i 0,9955. Regułę potwierdza pomiar w Chromium: wypełnienie z obrysem 3 px daje ten sam obraz z różnicą 0,42 px.
2. **Brak ducha budowli.** Port miał modele, ale nie miał funkcji, która je składa i nadaje im wygląd ducha.

## Pomiar PO

Wartości to MAE / BAD% / SSIM. „Px weba” to liczba pikseli w ROI, które znak zmienia w klatce weba (ta sama strona bez znaku), medium / high.

### siege

Klatka: 0,29 / 0,11 / 0,9885 medium; 0,50 / 0,05 / 0,9906 high.

| ROI | px weba | medium | high | bez znaku, medium | bez znaku, high |
|---|---|---|---|---|---|
| disc:1 (płasko) | 10627 / 10760 | 0,51 / 0,29 / 0,9893 | 1,10 / 0,00 / 0,9845 | 15,08 / 36,09 / 0,8702 FAIL | 15,32 / 35,15 / 0,8694 FAIL |
| disc:2 (wzgórze) | 6844 / 6947 | 0,16 / 0,05 / 0,9972 | 0,61 / 0,00 / 0,9882 | 15,73 / 36,46 / 0,9176 FAIL | 15,59 / 33,67 / 0,9108 FAIL |
| ring:1 | 2112 / 2252 | 0,14 / 0,04 / 0,9982 | 0,58 / 0,00 / 0,9934 | 16,38 / 25,01 / 0,9338 FAIL | 16,78 / 26,06 / 0,9410 FAIL |
| ring:2 | 1298 / 1520 | 0,21 / 0,03 / 0,9982 | 0,74 / 0,00 / 0,9871 | 14,01 / 21,81 / 0,6880 FAIL | 15,03 / 23,52 / 0,6914 FAIL |
| sprite:1 (na tabliczce) | 2204 / 2205 | 0,80 / 0,04 / 0,9955 | 1,30 / 0,00 / 0,9890 | 5,25 / 3,58 / 0,9067 przechodzi | 5,74 / 3,52 / 0,8997 FAIL |
| sprite:2 | 1840 / 1866 | 0,11 / 0,02 / 0,9985 | 0,36 / 0,00 / 0,9955 | 5,44 / 8,63 / 0,8206 FAIL | 5,67 / 8,64 / 0,8168 FAIL |
| camp:16,10 | 128 / 962 (z cieniem) | 0,36 / 0,45 / 0,9897 | 0,45 / 0,00 / 0,9894 | 4,94 / 11,41 / 0,5773 FAIL | 7,33 / 10,52 / 0,5989 FAIL |
| camp:18,9 | 88 / 601 (z cieniem) | 0,11 / 0,27 / 0,9949 | 1,00 / 0,00 / 0,9607 | 4,64 / 10,85 / 0,4450 FAIL | 6,85 / 9,07 / 0,4910 FAIL |
| camp:14,11 (pod oddziałem) | 67 / 89 | 0,18 / 0,13 / 0,9896 | 1,16 / 0,00 / 0,9716 | 1,51 / 3,09 / 0,8908 FAIL | 2,30 / 2,43 / 0,9013 przechodzi |
| camp:15,9 (wzgórze) | 0 / 0 | 0,66 / 0,00 / 0,9962 | 0,82 / 0,00 / 0,9968 | bez zmian, przechodzi | bez zmian, przechodzi |

Cień obozu w high (warstwa cienia z D1-9):

| ROI | px w cieniu, web / Rust | wynik | bez cieni |
|---|---|---|---|
| shadow:camp@16,10 | 429 / 433 | 0,57 / 0,00 / 0,9905 | 46,40 / 55,86 / 0,3055 FAIL |
| shadow:camp@18,9 | 232 / 232 | 1,49 / 0,00 / 0,9726 | 50,26 / 60,42 / 0,1921 FAIL |

### build_highlight

Klatka: 0,21 / 0,14 / 0,9905 medium; 0,70 / 0,20 / 0,9840 high.

| ROI | px weba | medium | high | bez znaku, SSIM medium / high |
|---|---|---|---|---|
| build@14,10 | 4831 / 4923 | 0,16 / 0,07 / 0,9901 | 0,50 / 0,00 / 0,9856 | 0,7386 / 0,7394 FAIL |
| build@15,10 | 4830 / 4922 | 0,18 / 0,10 / 0,9919 | 0,52 / 0,00 / 0,9899 | 0,8155 / 0,8219 FAIL |
| build@15,8 (wzgórze) | 985 / 1060 | 0,22 / 0,04 / 0,9942 | 1,02 / 0,00 / 0,9784 | 0,7635 / 0,7446 FAIL |
| found@16,10 | 4830 / 4928 | 0,12 / 0,05 / 0,9941 | 0,42 / 0,00 / 0,9909 | 0,8134 / 0,8191 FAIL |
| found@15,11 | 7080 / 7189 | 0,47 / 0,23 / 0,9849 | 0,79 / 0,05 / 0,9837 | 0,8497 / 0,8526 FAIL |
| found@16,8 (wzgórze) | 563 / 674 | 0,21 / 0,21 / 0,9954 | 1,26 / 0,00 / 0,9811 | 0,8918 / 0,8855 FAIL |
| mine-tint, 3 heksy (2 wzgórza, góra) | 14132-15168 | SSIM co najmniej 0,9811 | SSIM co najmniej 0,9666 | najwyżej 0,8723 / 0,8831 FAIL |
| mine-border, 14 krawędzi | 67-192 | SSIM co najmniej 0,9629 | SSIM co najmniej 0,9428 | najwyżej 0,8695 / 0,8667, każda FAIL |
| ghost-farma@15,10 | 214 / 254 | 0,23 / 0,16 / 0,9850 | 0,96 / 0,00 / 0,9874 | 0,8611 / 0,8802 FAIL |
| ghost-kopalnia_miedzi@14,12 | 247 / 287 | 0,63 / 0,51 / 0,9841 | 1,90 / 0,67 / 0,9715 | 0,8391 / 0,8242 FAIL |
| ghost-city-ok@15,11 | 268 / 293 | 0,39 / 0,09 / 0,9922 | 0,26 / 0,00 / 0,9944 | 0,8433 / 0,8789 FAIL |
| ghost-city-no@14,11 | 269 / 289 | 0,22 / 0,00 / 0,9941 | 0,18 / 0,00 / 0,9966 | 0,8149 / 0,8226 FAIL |
| none@13,11 (heks niedozwolony) | 0 / 0 | 0,21 / 0,13 / 0,9891 | 0,65 / 0,82 / 0,9796 | z podświetleniem: 0,8645 / 0,8598 FAIL |

Najwęższe zapasy negatywu do progu 0,90 wśród ROI liczonych jako dowód: `found@16,8` 0,0082 w medium i 0,0145 w high; `sprite:1` w high tylko 0,0003 (dowodem braku ⚔ jest `sprite:2`, zapas 0,08).

Pozostałe negatywy, rc 1 w obu jakościach: zły kolor (siege: dyski i pierścienie; build: warstwy i duchy), brak pulsu (pierścienie i sprite'y), dodatkowy heks. Brak cienia: rc 1 w high.

`checkDrawOrder` w obu scenach i jakościach: 47 i 344 nakładające się pary, `wrong` 0, `webOnly` 0. We wszystkich 49 scenach `wrong` i `webOnly` też wynoszą 0.

### Zoom (kryterium 4)

Strona doprowadza kamerę gry z pinu do obu granic i porównuje ramki dysku, pierścienia, ⚔ i obozu z ramkami Rust (tolerancja 0,02 px). Największa różnica: 0,0006 px przy najbliższym zoomie (⚔ ma 466,8 px) i 0,000003 px przy najdalszym (⚔ ma 1,8 px, obóz 0,4 px). Mutacja skali ⚔ 1,35 → 1,30 przerywa scenę błędem.

### Kryterium 6

Porównane sumy md5 plików Rust z binarki bazy i binarki tematu, 47 scen w medium i high: 106 plików PNG oraz map.json i scene.json identyczne.

## Czego obraz nie wykrywa i co tego pilnuje

- Krycie 0,42 / 0,35 / 0,36: zamiana przechodzi (MAE najwyżej 6,5). Pilnują `repin3d_b1.rs` i `overlays_units_q6.rs`.
- Kolor właściciela obozu (z innym kolorem SSIM co najmniej 0,9338) i rodzaj machin: `misc_web_parity.rs`, `view_adapter_overlays.rs`.
- Obóz na wzgórzu jest w webie całkiem schowany w bryle (0 px). ROI sprawdza tylko, że port też go chowa.
- Obóz pod oddziałem: brak wykryty tylko w medium.
- Zły kolor `found@16,8` i zamieniony wygląd `ghost-city-no` przechodzą. Te same wady łapią inne ROI tego rodzaju, a dokładne wartości duchów ma `build_ghost.rs`.
- Cień obozu zależy od miejsca: części obozu są zwykle cieńsze niż punkt mapy cieni (0,137). W 1260 sprawdzonych ustawieniach (liczone w Rust) cień ma co najmniej 20 px w 268, a w 853 nie ma go wcale. Obozy sceny stoją w miejscach, gdzie cień jest; web to potwierdza (429 i 232 px). Flagi każdej siatki pilnuje `gpu_shadow_flags.rs`.
- Odbieranie cienia przez ducha sprawdza tylko test flag: w scenie żaden cień na ducha nie jest mierzony.

## TESTY

- `cargo test --locked --all-targets`: 846 zdanych, 0 błędów.
- To samo z cechą gpu i `--test-threads=1`: 983 zdane, 0 błędów, 0 pominięć z braku adaptera.
- clippy `-D warnings` bez cech i z gpu: rc 0; `fmt --check`: rc 0.
- Rust 1.88: kompilacja wszystkich celów z gpu rc 0 (testy na 1.88 nie były uruchamiane).
- `run.sh` all medium rc 0, all high rc 0; `check-reference.sh` rc 0; `reference.test.mjs` rc 0; actionlint rc 0; `git diff --check` czysty.
- src-tauri `cargo test --locked --features gpu3d --lib`: 238 zdanych, 0 błędów, 6 ignorowanych.
- Po przebiegach `run.sh` zmieniły się tylko komentarze i dokumentacja (README, yml, `run.sh`, jeden komentarz w module scen).
- Mutacje, każda dała czerwony test: bez pogrubienia ⚔; krycie ducha 0,55; zamiana emissive; duch bez odbierania cienia; jasność podświetlenia 1,0; zły właściciel obozu; namiot bez rzucania cienia; skala ⚔ 1,30 (scena).

## Braki okna (do osobnego tematu, bez zmian tutaj)

1. Okno nie woła `SiegeMarkerRenderer::pulse`: pierścień i ⚔ stoją w pełnej skali i kryciu, w webie pulsują. Różnica jest widoczna: negatyw bez pulsu nie przechodzi.
2. Okno nie rysuje warstwy kopalni: `mine_eligible_group` jest liczona w klatce, ale nie trafia do listy rysowania.
3. Okno nie rysuje duchów budowli. Funkcje są teraz w rendererze, brakuje podpięcia pod kursor.

## Uwagi dla Evaluatora

- Allowlista dopuszcza `src/**` tylko do naprawy wady wykrytej przez scenę. Brak ducha potraktowałem jako taką wadę, bo web rysuje go na mapie i GOAL go wymienia. ⚔ naprawiłem mimo wyniku w progu, bo różnica grubości była widoczna, a zapas wynosił 0,009.
- Kształt ⚔ w webie zależy od czcionek maszyny (tu DejaVu Sans). Na CI z inną czcionką zastępczą ROI `sprite:*` zmierzą różnicę czcionek; samego CI nie uruchamiałem.
- `build_highlight` pokazuje naraz warstwy, które w grze występują pojedynczo.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 1
DEPLOY/PUSH: NIE WYKONANO

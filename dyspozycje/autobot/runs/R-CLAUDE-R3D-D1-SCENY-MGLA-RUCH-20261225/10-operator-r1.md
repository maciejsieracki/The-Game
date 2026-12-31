# 10 — Operator, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225
GOAL: obiekty przy mgle oraz jednostki po ruchu stosu, zaokrętowaniu i wejściu do miasta wyglądają w porcie jak w webie i pilnują tego stałe sceny.

## ZMIANY/COMMIT

Commit `b61b83fca74bd3164c4dcfc75d6d9977e7f2323f` na `claude-wip/d1-sceny-mgla-ruch` (baza df08a153c + dispatch b0428540b). 28 plików, wszystkie z allowlisty; bez `gra/`, engine, view-model i client.

- Cztery nowe sceny (70 zamiast 66): `fog_sight`, `stack_moved`, `unit_embarked`, `city_entered`. Moduł `tests/gpu_web_compare/session_move.rs`, strona webowa `tools/web_compare/session_move.ts`, reguły portu `engine_inputs/src/session_move.rs`.
- Dwie naprawy renderera w `src/gpu` (niżej).
- Nowy test danych `tests/fog_object_states.rs`; nowe asercje w `label_zoom_web.rs`, `gpu_materials.rs` i `draw.rs`.
- README web_compare, `run.sh`, lista high i opis w `rust-renderer.yml`.

Wejściem scen jest tylko stan sprzed rozkazu. Mgłę, reprezentanta stosu, wartości tabliczki, trasę, zaokrętowanie i zasięg każda strona liczy swoimi regułami; strona webowa porównuje wyniki z portem i kończy błędem przy każdej różnicy. Klatka portu idzie przez `FrameInputs` i `MapScene`: klatka przed ruchem, przejazd stosu, klatka po ruchu.

## NAJPIERW (a): co rysuje web (pin 07d2fbd72, gra/src)

Liczba to jasność, „nie" znaczy: nierysowany.

| obiekt | widoczny | odkryty | nieznany | źródło |
|---|---|---|---|---|
| las, dżungla | 1 | 0,175 | nie | render/scene.ts:3307-3329, render/fogDim.ts:16-26 |
| miasto własne, obwódka, plakietka | 1 | 1 | 1 | render/cities.ts:740-748 |
| miasto obce, obwódka, plakietka | 1 | nie | nie | render/cities.ts:749-762, main.ts:13082-13086 |
| cud własny i obcy | 1 | nie | nie | render/wonderRenderer.ts:114-123 |
| jednostka własna, garnizon własny | 1 | 1 | 1 | game/visibility.ts:327-336 |
| jednostka obca | 1 | nie | nie | game/visibility.ts:334 |
| garnizon obcy | nie | nie | nie | game/visibility.ts:333 |
| tabliczka, medalion, ×N | jak żeton | | | dzieci żetonu, render/units.ts:6228-6307 |
| cień miasta i cudu | jak model | | | niewidoczna grupa nie rzuca cienia |

Własne miasto i własna jednostka zawsze widzą swój heks, więc ich dwie ostatnie kolumny nie wystąpią w grze. Pokrywa je test danych.

## NAJPIERW (b): co web rysuje po ruchu (main.ts:44084-44194)

- **Stos:** zostaje jeden żeton, najsilniejsza jednostka bojowa, niezależnie od tego, która dostała rozkaz (game/stack-leader.ts:26-41). Na nim wisi ×N i tabliczka całego stosu; reszta jest ukryta (units.ts:6266-6307). Pas wodza idzie na nowy heks (units.ts:6915-6932).
- **Las:** znika pod widoczną jednostką i wraca na opuszczonym heksie (main.ts:14554-14562, scene.ts:3164-3170).
- **Zaokrętowanie:** żeton budowany od nowa, figurka ×0,78 i wyżej o 0,10, pod nią łódka (units.ts:5709-5757, :6120-6151).
- **Miasto:** żeton ×1,22, wyżej o 0,28 i 0,38 przed środkiem heksu; `renderOrder = 55` na grupie żetonu (units.ts:5982-6002). Pierścienie i ×N rysują się więc po wszystkim innym przezroczystym, także po plakietce miasta i własnej tabliczce.
- **Zaznaczenie:** pierścień na heksie docelowym, pola zasięgu, jeśli został ruch.

## NAJPIERW (c): czego nie łapała żadna scena

Lasu, dżungli, cudu, miasta i jednostki we mgle; stosu po ruchu i reprezentanta innego niż jednostka z rozkazem; lasu znikającego i wracającego; łódki; żetonu na heksie miasta; pasa wodza po ruchu.

## ZNALEZIONE I NAPRAWIONE RÓŻNICE

1. **Kolejność grup.** three porównuje `groupOrder` przed `renderOrder`; port znał tylko `renderOrder`. Nowe pole `MeshBatch::group_order`. W webie mapy ustawiają je żetony na heksie miasta oraz znacznik oblężenia z obozami (siegeMarker.ts:107, :208).
2. **Zapis głębi bez testu głębi.** WebGL przy wyłączonym `DEPTH_TEST` nie zapisuje głębi, wgpu zapisywało. Plakietka miasta zasłaniała przez to pierścień także po naprawie kolejności. Tę różnicę znalazłem dopiero, oglądając klatki; ROI były wtedy zielone, więc zwęziłem ROI `ring_on_badge`.

Pomiar `city_entered`:

| | przed | po |
|---|---|---|
| pary w złej kolejności | 25 | 0 |
| ROI `ring_on_badge@11,7`, SSIM medium | 0,8755 | 0,9933 |
| ROI `ring_on_badge@11,7`, SSIM high | 0,9383 | 0,9978 |
| cała klatka, MAE medium / high | 0,65 / 0,54 | 0,57 / 0,47 |

Wartości ROI „przed" pochodzą z trybu `flat-order` (kolejność bez grup) na kodzie z naprawioną głębią, na zwężonym ROI. Pary i MAE medium zmierzyłem też na kodzie sprzed obu napraw, z tym samym wynikiem.

W trakcie pracy pierwsza wersja naprawy 1 zmieniła klatkę `siege` (napis znacznika nie dostał kolejności grupy). Wykryło to porównanie bajtów; poprawione w `siege_cache.rs`.

## WYNIKI NOWYCH SCEN

MAE / BAD% / SSIM, progi bez zmian, `run.sh` rc 0:

| scena | medium | najgorszy ROI | high | najgorszy ROI |
|---|---|---|---|---|
| fog_sight | 0,12 / 0,07 / 0,9944 | unit@11,6 0,9619 | 0,16 / 0,02 / 0,9961 | unit@12,7 0,9703 |
| stack_moved | 0,28 / 0,25 / 0,9852 | plate@12,7 0,9185 | 0,30 / 0,11 / 0,9882 | stack@12,7 0,9449 |
| unit_embarked | 0,35 / 0,18 / 0,9926 | stack@13,7 0,9542 | 0,28 / 0,07 / 0,9937 | stack@13,7 0,9459 |
| city_entered | 0,57 / 0,28 / 0,9863 | stack@11,7 0,9325 | 0,46 / 0,15 / 0,9871 | stack@11,7 0,9295 |

Klatki obu stron obejrzane w high dla czterech scen: zgodne. Różni się krój cyfr (Moc, ×N), znany z README „Fonts".

## NEGATYWY (medium / high, wszystkie rc 1)

| negatyw | czerwienieje |
|---|---|
| brak przyciemnienia (`undimmed`) | las 0,7854 / 0,7930; dżungla 0,7329 / 0,7277 |
| widoczny mimo mgły (`fogless`) | każdy ROI `:hidden`, 0,03-0,62 |
| brak obiektu (`DROP_LABEL`) | ROI tego obiektu, najsłabiej miasto za jednostką 0,8848 / 0,8889 |
| brak łódki (`no-boat`) | 0,4210 / 0,4381 |
| stos bez ×N | 0,37-0,46 |
| żeton za miastem (`behind`) | jednostka 0,4352 / 0,4501; miasto 0,3091 / 0,3176 |
| zła jednostka stosu (`mover`) | 0,5848 / 0,6015 |
| las pod jednostką (`forest-kept`) | 0,7824 / 0,7587 |
| bez kolejności grup (`flat-order`) | kontrola kolejności: 25 złych par |

Gdzie obraz nie łapie:
- obwódka miasta (linia 1 px): kontrola kolejności rysowania zgłasza obiekt webowy bez odpowiednika;
- kolejność grup w high: ta sama kontrola oraz `label_zoom_web.rs` i `draw.rs`;
- zapis głębi: `no_depth_test_writes_no_depth` w `gpu_materials.rs`;
- własne miasto i jednostka na heksie odkrytym lub nieznanym, garnizony: `fog_object_states.rs`.

Pięć mutacji kodu (miasto własne, cud, zbiór odkrytych, kolejność ×N, kolejność pierścienia) czerwieni testy danych.

## TESTY

| bramka | wynik |
|---|---|
| 66 dotychczasowych scen, medium i high | 132 z 132 klatek portu identyczne bajtowo z bazą |
| `run.sh all` medium / high (70 scen) | rc 0 / rc 0 |
| renderer cargo test bez cech / z gpu | 856 / 1001 zaliczonych, 0 błędów, 0 pominięć GPU |
| renderer fmt, clippy 1.100.1 (oba) i engine_inputs | rc 0 |
| cargo +1.88 check: renderer (gpu), src-tauri (gpu3d) | rc 0 / rc 0 |
| src-tauri gpu3d: clippy, test --lib | rc 0; 310 zaliczonych, 0 błędów, 10 ignorowanych |
| rust-port/client cargo test, także z `--all-features` | rc 0; 293 zaliczone |
| actionlint, check-web-compare-high.mjs (70 scen), git diff --check | rc 0 |
| `bramki-przed-push.mjs` szybkie | 9 zielonych (w tym i18n-kod-en), 1 czerwona (uwaga 1), frontend-v2 niesprawdzony (brak node_modules) |

Nie uruchomiono: `bramki-przed-push.mjs --pelne` jako całości (kroki Rust tego tematu poszły osobno). Natywnej aplikacji nie uruchamiano.

## BLOKADY

Brak blokad dla tematu. Uwagi:

1. **Czerwona bramka zastana, plik poza allowlistą.** `tools/check-web-compare-high.test.mjs:183` wymaga, by lista high kończyła się na `owner_colors`. W bazie df08a153c też się tak nie kończy (0 trafień), bo dopisano po niej sceny bitwy i mapy. Do poprawy w teście.
2. **Okno nie rysuje jeszcze** medalionów, znaczków ×N i pasa wodza (`src-tauri/src/gpu3d/scene.rs`, `unit_object_batches`; poz. D1-27). Sceny biorą je z tych samych funkcji `gpu`, więc nie dowodzą, że są w oknie.
3. **Różnica poza allowlistą, nienaprawiona.** Gdy marsz odsłoni obce miasto, web pokazuje jego plakietkę dopiero przy następnym `syncStatChips`, bo `syncUnitsRender` działa przed `applyFogVisibility` (main.ts:13502-13503, cities.ts:643-656). Port pokazuje ją od razu (`CityStatChips`, wołane z `src-tauri/src/gpu3d/scene.rs`). Wynika to z lektury kodu, nie z pomiaru; sceny nie mają takiego miasta. Wygląda na niedopatrzenie weba, więc czy je odtwarzać, zostawiam orkiestratorowi.
4. **Uproszczenia scen, takie same po obu stronach:** bez premii cywilizacji do ruchu, umów, fortów i LOD małych części.
5. **Styk z D1-26:** `MeshBatch` i `SpriteDraw` mają nowe pole `group_order`; przy scaleniu trzeba je dopisać w nowych literałach.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

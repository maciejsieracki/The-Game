# OPERATOR, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-TEREN-20261224
GOAL: pusta plansza bitwy (bez oddziałów) z kamerą bitwy weba wygląda w porcie tak jak w webie, i pilnują tego stałe sceny web_compare.

Wynik: plansza była zgodna co do danych (kafle, obiekty, światła, kamera, kolejność rysowania). Znalazłem trzy różnice. Jedną naprawiłem w całości (brak wygładzania poniżej jakości high), drugą w części renderera (mur z cegły), trzecia leży w kodzie D2 (rozdzielczość bufora bitwy).

## Najpierw (a): jak działa prawdziwa scena weba

`tools/web_compare/battle_entry.ts` wywołuje `new BattleScene(opts)` z pinu, z dwiema pustymi armiami. Kod klasy nie jest kopiowany ani podmieniany. Strona zastępuje tylko przeglądarkę:

- `requestAnimationFrame` odkłada wywołania, więc `_startLoop` (battleScene.ts:9245) wykonuje dokładnie tyle klatek, ile trzeba, z czasem 0. Porównywany obraz to ostatnia klatka tej pętli;
- kamerę ruszają prawdziwe zdarzenia `wheel` i `keydown`. Port dostaje te same przez `BattleView`, klatka po klatce. Klatki ruchu pomijają tylko `renderer.render`;
- `import.meta.glob` (ikony interfejsu HTML, funkcja Vite) to pusta tabela w osobnym pakiecie `battle.js`. Dźwięk startuje dopiero po geście, więc wcale.

Port idzie drogą okna: `civ-engine` (nowe zapytanie `battle` w engine_inputs) → `BattleSetupDto` → `battle_view_inputs` → `build_battle_scene_with_units_fort` → `render_battle_field`.

## Najpierw (b): ustawienia

| ustawienie | web (battleScene.ts) | port | okno |
|---|---|---|---|
| tło | 0x05070b (3423) | to samo | to samo |
| mgła | FogExp2 0.012, zastąpiona przez 0.005 (3424, 3468) | 0.005 | to samo |
| światła | ambient 0.45, hemi 0.35, słońce 1.15, fill 0.30 (3448-3466) | to samo | to samo |
| cień | zawsze, PCFSoft, 2048, ±0.6 / ±0.7 pola | to samo, przy każdej jakości | to samo |
| ton | ACESFilmic, 1.05 | to samo | to samo |
| kamera | 48°, dystans playSpan * 0.92 | to samo, 0 px różnicy | ta sama `BattleCamera` |
| wygładzanie | `antialias: true` zawsze (3413) | PRZED: MSAA z jakości mapy (brak w low i medium); PO: zawsze 4x | PRZED i PO jak port |
| rozdzielczość | `setPixelRatio(devicePixelRatio)` (3414) | nie dotyczy (rozmiar podaje okno) | RÓŻNICA: limit z jakości i zoomu mapy, patrz Uwagi 2 |

Jakości mapy bitwa weba nie czyta wcale. Klatki portu w medium i high mają teraz ten sam skrót sha256 we wszystkich czterech scenach.

## Najpierw (c): elementy

Każdy rysowany obiekt weba ma odpowiednik w porcie: 10 623 (battle_field i battle_field_near), 10 621 (battle_desert), 14 135 (battle_siege). Strona porównuje je po kolei: liczba wierzchołków i instancji, flagi cienia, renderOrder, materiał, kolor, krycie, depthWrite oraz skrót macierzy i kolorów instancji. Elementy z ROI: kafle (równina, las, skały, rzeka, bród), korony i pnie, wzgórza i krzewy, woda, skały, trawa, kamyki, krzaczki, margines, złota ramka, grunt, tło, mur, brama, wieże, domy, dach dwuspadowy i płaski, strefa gracza, strefa wroga, linia podziału. Na pustyni lasu nie ma (`noForest`), rzeki w strefie gry też nie. Funkcje weba, które budują planszę, zabudowę i strefę, są w pinie identyczne z wersją edb8fb56, z której port powstał (porównane automatycznie).

## ZMIANY/COMMIT

Commit d8083bfd0f56f100852e816badeb75d4efaf0910 (gałąź lokalna claude-wip/d1-scena-bitwa-teren), 17 plików, wszystkie z allowlisty.

- `src/gpu/battle.rs`, `src/gpu/context.rs`: `GpuContext::antialiased` i jedna wspólna funkcja. `render_battle_field` to odczyt z `render_battle_field_texture`, a tę woła okno (`src-tauri/src/gpu3d/battle.rs:412`). Plik context.rs zmieniłem, bo liczba próbek leży w kontekście.
- `src/battle/siege_wall.rs`: `brick_red` (web siegeWall.ts:1218-1224).
- `src/gpu.rs`: poprawione nieaktualne słowo „unlit” w wierszu 30.
- web_compare: cztery sceny, osobny pakiet weba, `draw_order.ts` wydzielony z `entry.ts` (wspólny), referencja 4 próbek dla bitwy w obu jakościach, README, lista high i opis w yml (61 scen).

## TESTY

Progi bez zmian. Cała klatka, MAE / BAD% / SSIM. „Przed” to ta sama scena bez MSAA (`WEB_COMPARE_BATTLE=aliased`). W high port miał już MSAA, więc „przed” w high pokazuje tylko, co daje samo wygładzanie.

| scena | medium przed | medium po | high przed | high po | ROI |
|---|---|---|---|---|---|
| battle_field | 0.64 / 0.12 / 0.9470 | 0.40 / 0.00 / 0.9715 | 0.46 / 0.11 / 0.9604 | 0.18 / 0.00 / 0.9895 | 13 |
| battle_desert | 0.95 / 0.20 / 0.9205 | 0.47 / 0.01 / 0.9732 | 0.75 / 0.29 / 0.9156 | 0.21 / 0.01 / 0.9824 | 9 |
| battle_siege | 1.12 / 0.24 / 0.9462 | 0.69 / 0.03 / 0.9785 | 0.78 / 0.24 / 0.9502 | 0.28 / 0.02 / 0.9858 | 21 |
| battle_field_near | 0.70 / 0.14 / 0.9497 | 0.30 / 0.01 / 0.9901 | 0.61 / 0.14 / 0.9428 | 0.17 / 0.01 / 0.9913 | 10 |

Pierwszy pomiar, z jeszcze niedostrojonymi kamerami i ROI, był czerwony: battle_field, battle_desert i battle_siege w medium, battle_field i battle_desert w high. Po naprawie zmieniałem też kamerę, rozmiar klatki i dobór ROI, dlatego tabela porównuje przed i po na tej samej, końcowej scenie.

1. Kryterium 1: rc 0 w medium i high. Wszystkie 10 608 kafli równe: generator weba kontra silnik portu.
2. Kryterium 2: 8 punktów, w kadrze startowym i po skrypcie kamery, największa różnica 0 px.
3. Kryterium 3, negatywy w obu jakościach (pełne tabele w README „Battle board”): brak elementu czerwieni ROI dla każdego rodzaju oprócz podłoża rzeki i brodu w high; zła paleta we wszystkich 4 scenach; brak cienia w 3 scenach (battle_field nie ma ROI cienia); brak mgły w battle_field; zły kolor tła w battle_field; brak tonowania we wszystkich.
   Obraz NIE łapie:
   - wyłączonego światła fill: klatka zmienia się średnio o 0.19-0.81 poziomu. Łapie to porównanie ustawień na stronie (sprawdzone, rc 1) i `battle_lights_match_the_web_battle_scene`;
   - braku mgły z bliska. Łapie porównanie ustawień (sprawdzone, rc 1);
   - podłoża rzeki i brodu w high, bo zakrywa je woda. Porównanie obiektów obejmuje te kafle, ale tego negatywu osobno nie uruchamiałem w trybie danych (sprawdzone tak: pień i kafle strefy).
4. Kryterium 4: jedna funkcja, wskazana wyżej. Test `battle_is_antialiased_whatever_the_map_quality` sprawdza, że jakość mapy nie zmienia ani bajtu bitwy.
5. Kryterium 5: checkDrawOrder: 0 złych par, 0 obiektów tylko w webie. Liczba obiektów web = port.
6. Kryterium 6: 57 dotychczasowych scen identycznych bajtowo z bazą: 114 klatek w medium i 146 w high, web i port.

Klatki obu stron obejrzałem: wszystkie cztery sceny w medium przed naprawą wygładzania, a po naprawie battle_desert i battle_siege w high. Na końcowych nie widzę różnic.

Bramki: renderer cargo test 854/0; z gpu 997/0; clippy 1.100.1 bez cech i z gpu czysto; fmt czysto (także engine_inputs); cargo +1.88 check z gpu rc 0; src-tauri gpu3d clippy --all-targets rc 0 i test --lib 272/0 (8 pominiętych); client cargo test 293/0; reference.test.mjs 6/0; actionlint czysto (bez shellcheck, nie ma go tutaj); szybkie bramki bramki-przed-push zielone; git diff --check czysto. Pełny przebieg testów gpu był przed ostatnimi poprawkami pliku `tests/gpu_web_compare/battle.rs`; po nich ponowiłem clippy, fmt i cztery sceny bitwy w obu jakościach.

## UWAGI (różnice poza allowlistą)

1. Mur z cegły. Miasto z budynkiem `mury` ma w webie mur w kolorze 0x8b3a2a (battleScene.ts:2742, 4090). Okno rysuje kamienny. Builder portu już to umie, a jego kolory są porównane z webem w battle_siege. Brakuje pola w `BattleFortDto` (rust-port/view-model/src/battle.rs:68), jego wypełnienia (rust-port/engine/src/domain/siege_battle_apply.rs:1480) i przekazania przez `battle_fort` (rust-port/renderer/src/view/battle.rs:174) oraz `FortDto` do `place_siege_wall_fort`.
2. Rozdzielczość bufora. Okno liczy rozmiar klatki bitwy z limitu mapy (src-tauri/src/gpu3d/runtime.rs:1372-1376, `frame_pixel_ratio`): low najwyżej 1.0, a przy oddalonej mapie mnożnik schodzi do 0.35 (nie niżej niż 0.75). Bitwa otwarta nad oddaloną mapą jest więc mniej ostra niż w webie. Poprawka: gdy bitwa jest otwarta, brać `rig.scale()`. Wniosek z kodu, nie zmierzony obrazem. To kod D2.
3. Diagnostyczne `CIV_GPU3D_MSAA=0` nie wyłącza już wygładzania bitwy.
4. Bitwa kosztuje teraz MSAA także w low i medium, jak w webie. Czasu klatki w oknie nie mierzyłem.
5. `MAX_PER_SIDE` w `src/battle/field.rs` ma 120, a web 500. Zależą od niego tylko pomocnicze funkcje używane w testach (`deploy_clear_ranks_for`, `battle_safe_cols`); kafle okna liczy silnik. Nie ruszałem.
6. Macierze skał i kamyków różnią się od Chromium o rząd 1e-17 (ostatni bit sinusa); porównanie traktuje wartości poniżej 1e-12 jako 0.
7. Najwęższy margines: tile-river w battle_field, medium, SSIM 0.9135 przy progu 0.90 (w high co najmniej 0.95); to referencja SwiftShader.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230
GOAL: Port upraszcza dekor i rzeki przy tych samych progach liczby heksów co web i pilnuje tego stała kontrola.

## Wynik w skrócie

Port upraszcza przy tych samych progach co web. W uproszczeniach nie ma różnic, więc `rust-port/renderer/src` jest bez zmian. Dodałem stałą kontrolę: 6 scen porównawczych (medium i high) oraz test danych bit w bit z wektorami z `buildScene` webu.

## (a) Uproszczenia webu i ich odpowiedniki w porcie

Web: pin 07d2fbd72, `gra/src/render`. Port: `rust-port/renderer/src`.

| Uproszczenie | Web (plik:linia) | Próg | Port | To samo |
|---|---|---|---|---|
| `robloxLite` przy `mapDetail=medium` | mapRenderStyle.ts:50, 122-123 | `> 3000` | terrain/mod.rs:76, 216-226, 495 | tak |
| `robloxLite` przy każdym detalu | mapRenderStyle.ts:52, 126 | `> 8000` | terrain/mod.rs:78, 222-224 | tak |
| brzeg lite: bez `waterEdge` i języka delty, cieńsze paski | mapRenderStyle.ts:1490-1517, 1524-1654; scene.ts:2525-2538, 2754 | z `robloxLite` | terrain/coast.rs:317, 361, 452 | tak |
| chmury 14 zamiast 36 | robloxCity.ts:278; scene.ts:3075 | z `robloxLite` | models/misc/sky.rs:17; gpu/session_map.rs:273-278; gpu/quality.rs:175 | tak |
| szybki tor rzek: paczki 128, decymacja `R*0.10`, ujścia w jednym meshu na warstwę, dedup `R*0.045` | mapRenderStyle.ts:54, 57-64; scene.ts:2905-2922 | `>= 32000` | core/map_style.rs:152, 178; session_map/rivers.rs:72-73; rivers/mod.rs:256, 282-288 | tak |
| `ribbonSegments` 3/4 | scene.ts:2909, 2920 | `>= 32000` | brak w porcie | bez skutku: wstęgi są `sharp`, parametr jest ignorowany (`buildRibbonGeometry`) |
| gęsty ląd włącza szybki tor niezależnie od liczby heksów (120 lub 80 tras i ląd > 50%) | mapRenderStyle.ts:75-86 | liczba tras | core/map_style.rs:165 | tak (wektory core) |
| tylko harmonogram lub scalanie, bez skutku w obrazie | scene.ts:2219 (porcje, > 20000), 2801, 2802, 2974-2976 | | session_map/mod.rs:327 (porcje) | nie dotyczy |

Uwaga o dekorze: w stylu roblox web NIE upraszcza lasów, gór ani wzgórz progiem. Są instancjonowane niezależnie od `robloxLite` (`styledTerrain`); parametr `lite` w scene.ts:2376, 2436, 2484 dotyczy toru nie-roblox. Pustynia i oazy też od niego nie zależą.

## (b) Pomiar po obu stronach progu (PRZED; `src` bez zmian, więc PO jest takie samo)

Ta sama mapa różniąca się o JEDEN heks. Liczby z `buildScene` webu; port jest identyczny bit w bit (macierze brzegu, wysokości pasków, pozycje i indeksy rzek).

| heksy / detal | pool | edge | lagoon | tongue | sand | wys. pool / sand | kule chmur | meshe rzek | trójkąty rzek |
|---|---|---|---|---|---|---|---|---|---|
| 3000 medium | 202 | 422 | 6 | 6 | 406 | 0.0437 / 0.013 | 180 | 8 | 544 |
| 3001 medium | 202 | 0 | 6 | 0 | 406 | 0.0322 / 0.010 | 70 | 8 | 544 |
| 8000 high | 342 | 702 | 6 | 6 | 686 | 0.0437 / 0.013 | 180 | 8 | 904 |
| 8001 high | 342 | 0 | 6 | 0 | 686 | 0.0322 / 0.010 | 70 | 8 | 904 |
| 31999 high | 702 | 0 | 6 | 0 | 1406 | 0.0322 / 0.010 | 70 | 8 | 1864 |
| 32000 high | 702 | 0 | 6 | 0 | 1406 | 0.0322 / 0.010 | 70 | 5 | 1864 |

Przy 32000 zmienia się tylko liczba meshy rzek (8 na 5), trójkąty te same. Decymacja niczego tu nie usuwa: najmniejszy odstęp punktów na mapach testowych to 0.26 R, a próg to 0.065-0.10 R. To obserwacja na tych mapach, nie dowód dla każdej.

## Sceny (run.sh, web i Rust, progi compare.mjs bez zmian, wszystkie rc 0)

| scena | heksy | trójkąty web = Rust | medium MAE / SSIM | high MAE / SSIM | najgorszy ROI (medium / high) |
|---|---|---|---|---|---|
| lite_medium_at | 3000 | 124818 | 0.06 / 0.9949 | 0.32 / 0.9936 | 0.9939 / 0.9854 |
| lite_medium_above | 3002 | 118150 | 0.16 / 0.9911 | 0.34 / 0.9936 | 0.9783 / 0.9860 |
| lite_large_at | 8000 | 318054 | 0.08 / 0.9947 | 0.34 / 0.9936 | 0.9950 / 0.9873 |
| lite_large_above | 8001 | 307324 | 0.07 / 0.9946 | 0.37 / 0.9930 | 0.9970 / 0.9876 |
| river_fast_below | 31992 | 1276274 | 0.08 / 0.9946 | 0.39 / 0.9922 | 0.9899 / 0.9824 |
| river_fast_at | 32000 | 1271042 | 0.09 / 0.9945 | 0.39 / 0.9931 | 0.9950 / 0.9814 |

- `scene.json` ma pole `simplify`, a `checkSimplify` w entry.ts porównuje z grafem sceny webu liczbę instancji i wysokość każdej warstwy brzegu, kule chmur, meshe i trójkąty rzek. Cieńszy pasek i scalanie rzek nie zmieniają pikseli ponad próg, więc bez tego sprawdzenia sceny by ich nie widziały.
- Klatki medium obejrzane (web obok Rust, 6 scen): poniżej progu widać trójkątne krawędzie morskie, powyżej znikają, tak samo po obu stronach. Sceny `river_fast_*` wyglądają tak samo (oba są lite, różnią się tylko meshami rzek).
- Wybór: sceny na wszystkich trzech progach, bo render jest tani (lokalnie 5-19 s na scenę, także 32000). Test danych dodatkowo, bo 3001 to liczba pierwsza, a 31999 nie jest sensownym prostokątem.

## Negatywy (mutacje `src`, każda cofnięta z kopii; `git diff src` pusty)

| mutacja | test danych | 6 scen (medium) |
|---|---|---|
| 8000 → 8001 | czerwony (high_8001) | czerwona lite_large_above |
| 8000 → 7999 | czerwony (high_8000) | czerwona lite_large_at |
| 3000 → 3001 | czerwony (medium_3001) | zielone (scena ma 3002) |
| 3000 → 2999 | czerwony (medium_3000) | czerwona lite_medium_at |
| 32000 → 32001 | czerwony (high_32000) | czerwona river_fast_at |
| 32000 → 31999 | czerwony (high_31999) | zielone (scena ma 31992) |
| `robloxLite` wyłączone | czerwony (3001, 8001, 31999, 32000) | czerwone 4 sceny |
| tylko wysokość paska lite jak pełna | czerwony | czerwone 4 sceny (przez `simplify`) |
| szybki tor rzek wyłączony | czerwony (high_32000) | czerwona river_fast_at (`riverMeshes web 5 rust 8`) |

## Różnica znaleziona poza zakresem uproszczeń (nienaprawiona)

Kolejność rysowania nieprzezroczystych meshy tego samego materiału:
- web sortuje je od przodu do tyłu (three `painterSortStable`, `pooledMaterialOpaqueSort`, scene.ts:1626-1628),
- port zachowuje kolejność dodania (`rust-port/renderer/src/gpu/draw.rs:1280-1283`, `draw_order_by`).

`checkDrawOrder` zgłosił to na nowych mapach: `web draws river:water#1 before river:water#0`. Piksele od tego nie zależą (test głębi, ten sam materiał), a progi mapy nie mają z tym związku. Allowlista ogranicza `src` do różnic uproszczeń, więc renderera nie ruszałem. W fixture (`tests/fixtures/large_maps/mod.rs`) bliższa rzeka główna jest wpisana pierwsza, co jest opisane w komentarzu i w README. To obejście w danych testu; osobny temat może naprawić sortowanie.

ZMIANY/COMMIT: 966145de9f8eb4c750857ba46c9b4a7d79bf29c6 (gałąź claude-wip/d1-mapa-duza, na dispatchu 4e8577030).
- `rust-port/renderer/tests/large_map_simplify.rs` i `tests/fixtures/large_maps/` (mapa, generator, README, vectors.json)
- `tests/gpu_web_compare.rs` i `tests/gpu_web_compare/large_maps.rs`; sceny dopisane na końcu `SCENES`
- `tools/web_compare/entry.ts`, `run.sh` (koniec `ROI_SCENES`), `README.md`
- `.github/workflows/rust-renderer.yml`: 6 scen na końcu listy high, liczba 61 → 67, komentarz
- `00-dispatch.md`: usunięta pusta linia na końcu (`git diff --check` względem bazy był przez nią czerwony)

TESTY (lokalnie, 4 rdzenie dzielone, lavapipe):
- `cargo test --locked --all-targets`: rc 0, 856 testów, 249 s.
- `cargo test --locked --all-targets --features gpu -- --test-threads=1`: rc 0, 1000 testów, 0 SKIPPED, 515 s.
- `cargo +1.100.1 clippy -D warnings` (bez cech i z gpu), `fmt --check`: zielone.
- `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `run.sh all`: medium rc 0 (416 s), high rc 0 (479 s), 67 scen.
- Kryterium 5: 61 dotychczasowych scen, klatki `rust.png` identyczne bajtowo z bazą (medium 61/61, high 61/61).
- Czas CI: 6 nowych scen lokalnie, pojedynczo, to 60 s medium i 61 s high (razem około 2 min; limit joba 45 min). Test danych około 1 s plus kompilacja. Czasu na runnerze CI nie mierzyłem.
- `actionlint` rc 0; `check-web-compare-high.mjs` rc 0 (67/67); `i18n-kod-en` 0 trafień (2 ostrzeżenia nieblokujące o nazwie wariantu `Brak` w large_map_simplify.rs); `git diff --check` rc 0.
- `bramki-przed-push.mjs` (szybkie, przed commitem): wszystkie uruchomione zielone poza `git-diff-check` (dispatch, naprawione i sprawdzone ponownie) i `actionlint` (brak w PATH, uruchomiony osobno). Objęły też szybkie bramki frontend-v2.
- Po ostatniej poprawce (komentarze, nazwa kroku CI) powtórzone: fmt, test i clippy `large_map_simplify`, actionlint, straże i testy web_compare, i18n, diff-check.
- Nie uruchomione: src-tauri (clippy, test --lib) i client, bo `src` i client bez zmian; długie bramki `--pelne`; CI; natywna aplikacja (zakaz).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator. Do decyzji orkiestratora: czy założyć osobny temat na kolejność nieprzezroczystych meshy (draw.rs:1280-1283).
DEPLOY/PUSH: NIE WYKONANO

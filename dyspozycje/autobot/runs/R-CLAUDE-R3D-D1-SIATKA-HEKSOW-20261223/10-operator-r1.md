STATUS: PASS-WITH-NOTES (wynik: nie dotyczy, bez zmian w kodzie)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SIATKA-HEKSOW-20261223
GOAL: Siatka heksów na mapie 3D w porcie odpowiada webowi; jeśli web jej w 3D nie rysuje, powstaje raport „nie dotyczy" bez kodu.

## ODPOWIEDŹ
**NIE** – web w pinie 07d2fbd72f758705f8e1d59cc4968027ffbafe75 nie rysuje na mapie 3D siatki heksów: ani liniami, ani w materiale/shaderze, ani w teksturze, ani za przełącznikiem.

**Zastrzeżenie (do oceny Evaluatora):** na heksach `plytkie_morze` widać w webie ciemniejsze szwy w układzie heksów. To szczelina między taflami wody `waterPool`, a nie siatka mapy. Port ma ją już 1:1, więc nawet przy czytaniu dispatchu „szczelina = siatka" zmiana kodu nie jest potrzebna (kryterium 2 opisane niżej).

## CO SPRAWDZONO W WEBIE (pin, gra/src)
| Miejsce | Wynik |
|---|---|
| render/scene.ts:1778-1793 – pryzmy terenu | promień `R*1.008` w stylu roblox, komentarz w :1777: overlap zamyka szczeliny. Szczelina `R*0.998` dotyczy tylko stylów civ/minecraft |
| render/mapRenderStyle.ts:40, main.ts:2077-2084 | gra używa stylu `roblox`; opcje z zapisu zmieniają tylko jakość |
| scene.ts – wszystkie `scene.add` (:1402-3076) | brak obiektów linii; światła, pryzmy, dekoracje, brzeg, rzeki, ocean, ramka świata |
| scene.ts:2315-2331 | kolor per heks (odcienie, jitter HSL): granice heksów czyta się z różnicy barw, nie z linii |
| mapRenderStyle.ts:1509 i :1524-1556, scene.ts:2524-2533, :2784 | `waterPool` `R*0.91/0.93` nad pryzmem `R*1.008` = szew na płytkim morzu; jedyny taki przypadek w terenie |
| `scene.add` w main.ts (:3226-17098) i render/* | złoża, wioski, obozy, ulepszenia, granice, zasięgi, trasy, duchy budowy, miasta, jednostki; żaden nie obejmuje siatką całej mapy |
| rangeOverlay.ts:85-133, cityOkolicaOverlay.ts:3 („siatka zasięgu") | linia tylko na zewnętrznym obrysie zbioru (`!hexKeys.has(sąsiad)`); warstwa okolicy tylko przy otwartym panelu miasta (main.ts:6644-6669) |
| rangeOverlay.ts:57 | krążki tint `0.97R` dają szpary wewnątrz zasięgu kultury/religii/okolicy/kopalni; warstwy chwilowe, nie siatka mapy |
| cityMapOutline.ts, tradeRoutesOverlay.ts | obrys heksu miasta i łuki tras |
| gamePauseMenu.ts, mainMenu.ts, parametry URL i localStorage w main.ts/scene.ts, skróty G/H | brak przełącznika siatki |

Wzorce szukania w gra/src: `LineSegments|LineLoop|LineBasic|LineDashed|THREE.Line|Line2|LineMaterial|EdgesGeometry|WireframeGeometry|wireframe|GridHelper|PolarGrid|OutlinePass|EffectComposer|ShaderMaterial|onBeforeCompile|ShaderChunk|postprocess`. W render/, ui/, main.ts i index.html dodatkowo: `siatk*|hexgrid|gridline|showgrid|togglegrid|gridoverlay|kratk|obrys/kontur heks|hex border/outline/edge`. W render/ i main.ts: `CanvasTexture|TextureLoader|DataTexture|map:|normalMap|RepeatWrapping` (tylko tabliczki, etykiety i ikona buntu).

## DOWÓD Z KLATEK (świeży przebieg na commicie dispatchu)
- **Inwentarz sceny web** (traverse po `buildScene`, sceny terrain i coast): same Mesh/InstancedMesh z MeshLambertMaterial; 0 linii, 0 map, 0 wireframe, 0 `onBeforeCompile`. Klatka z inwentarzem identyczna bajtowo z klatką web_compare.
- **Spadek luminancji na krawędzi dwóch heksów tego samego terenu**, scena coast, mediana:

| teren (n próbek) | web medium | Rust medium | web medium bez waterPool | web high SwiftShader | web high llvmpipe | Rust high |
|---|---|---|---|---|---|---|
| plytkie_morze (6) | 43.4 | 43.4 | 0.0 | 48.2 | 43.4 | 43.4 |
| morze (300) | 0.0 | 0.0 | 0.0 | 1.8 | 0.0 | 0.0 |
| laka (189) | 0.0 | 0.0 | 0.0 | 1.0 | 0.0 | 0.0 |
| pustynia (86) | 0.0 | 0.0 | 0.0 | 2.7 | 1.0 | 1.0 |
| polarny (18) | 0.0 | 0.0 | 0.0 | 5.4 | 2.0 | 2.0 |

  Maksima bywają duże (do ok. 114), także tam, gdzie mediana wynosi 0, i są zbliżone w webie i porcie; nie rozpisywałem ich na przyczyny. Dla płytkiego morza próbek jest tylko 6.
- **Kropkowane szwy w web high:** referencja high (SwiftShader, MSAA) pokazuje słabe, przerywane kreski na stykach pryzmów. Ta sama strona na Mesa llvmpipe ich nie ma i zgadza się z portem, więc to artefakt SwiftShadera, a nie funkcja gry. Nie przenosić do portu.

## PORT
- src/terrain/mod.rs:464 i :490-530 – pryzmy `1.008R`, jak web; brak linii siatki. Topologia Lines w GPU służy obrysowi miasta (LineLoop) i nakładkom stref (gpu/territory.rs).
- src/terrain/coast.rs:322 i :378 – `waterPool` `0.91/0.93R`, jak web.

ZMIANY/COMMIT: brak zmian w kodzie; commit końcowy = commit dispatchu a8ac7221919cfb4862e3df015d414529a1d12111. Worktree czysty.

TESTY:
- PRZED = PO (kod bez zmian). web_compare, sceny `terrain coast`: medium rc=0 (SSIM 0.9942 / 0.9933), high rc=0 (0.9818 / 0.9829); ROI coast 3/3 PASS w obu.
- terrain_web_parity 5/5, gpu_terrain 7/7.
- Mutacja (usunięcie waterPool w porcie, cofnięta z kopii, zgodność sprawdzona `cmp`): `terrain_build_matches_web` FAILED, czyli istniejący test pilnuje szwu. gpu_terrain i web_compare coast pozostały zielone (medium SSIM 0.9844, high 0.9738).
- git diff --check: rc=0.
- Pominięte: pełne cargo test, clippy, fmt i run.sh all – zgodnie z poleceniem przy „nie dotyczy" bez zmian w kodzie.

BLOKADY: brak

UWAGI (poza zakresem, bez działań):
1. Bramka obrazu coast nie wykrywa zniknięcia całej warstwy waterPool; łapie to tylko test parytetu CPU. Możliwe wzmocnienie: ROI na płytkim morzu, w plikach zablokowanych dla tego tematu.
2. `overlay_layers` (zasięg kultury/religii, okolica, kopalnia) w src/view/overlays.rs nie ma wywołań w rust-port poza testami; wygląda na to, że warstwy zasięgu nie trafiają do klatki GPU. Ustalone samym grepem; do sprawdzenia przy poz. 15.
3. Szwy SwiftShadera w high podnoszą różnicę względem portu; materiał do poz. 21 (referencja llvmpipe).

Dowody: /tmp/claude-0/s/218333677448/scratchpad/run-siatka-heksow/dowody/ – porównanie coast (web / Rust / web bez waterPool), szwy high (od góry: SwiftShader, llvmpipe, Rust high, web medium; kontrast podbity), inwentarze sceny, profil.txt i prof.py (ścieżki wejściowe prof.py usunięte razem z .target; wymaga ponownego przebiegu web_compare).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

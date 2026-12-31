# Tabela LOD: okno map3d a web (pin 07d2fbd72)

## Poziomy i flagi

- Poziom z `t = clamp((dist - min) / (max - min))`: progi 0,20 / 0,40 / 0,60 / 0,80 (`gra/src/render/zoomLod.ts:42-48`), flagi `zoomLod.ts:50-115`.
- Brak histerezy: `setZoomLod` wraca od razu, gdy poziom się nie zmienił (`gra/src/render/scene.ts:3516-3523`); wywołanie co klatkę z `gra/src/main.ts:44286-44289`.
- Styl gry to `roblox` (`mapRenderStyle.ts:40`), więc `useStyledDecor` i `styledTerrain` są prawdziwe (`scene.ts:1610, 1707`).
- Port liczy to samymi funkcjami `civ_renderer::core::zoom_lod` (`zoom_flags_at`, `src-tauri/src/gpu3d/scene.rs`), bez drugiej kopii progów; warstwy terenu wycina ta sama funkcja co poza oknem, `retain_terrain_at_zoom` (`rust-port/renderer/src/gpu/session_map.rs`).

## Flagi i to, co każda chowa

| flaga (poziomy, na których włączona) | co chowa w web | czy ma skutek w stylu gry |
|---|---|---|
| `styledDecor` (0-1) | `goraInst`, `wzgorzeInst`, `lasInst`, `djunglaInst`, `coastInstMeshes`, grupy `styledOverlays` (wydmy, oazy) | tak |
| `forestInst` (0-2) | `forestMesh` | nie: 0 instancji (`scene.ts:1804`), nie dodany do sceny |
| `forestTrunkInst` (0) | `forestTrunkMesh` | nie: 0 instancji (`scene.ts:1813`) |
| `terrainDetailInst` (0-1) | `snowMesh`, `shrubMesh`, `peakMesh`, `hillBumpMesh`, `dekorGroup` | nie: 0 instancji (`scene.ts:1822-1851`), `DEKOR_ENABLED = false` (`scene.ts:1909, 1922`) |
| `coastDecorInst` (0-2) | `beachMesh`, `duneMesh`, `oasisPool/Trunk/FrondMesh` | nie: 0 instancji (`scene.ts:1940-1982`); wydmy i oazy gry to `styledOverlays`, czyli `styledDecor` |
| `rivers` (0-3) | wstęgi rzek | tak |
| `shadows` (0, o ile preset) | cienie kierunkowe | tak |
| `pixelRatioMul` (1 / 0,85 / 0,65 / 0,5 / 0,35) | rozdzielczość rysowania | tak |
| `decorDensity` | nieużywana przez `scene.ts` | nie |

Dispatch wskazywał `beachMesh` i `duneMesh` przy `coastDecorInst`; te siatki istnieją w kodzie, lecz w stylu gry są puste (styl `civ`).

## Warstwy

Kolumny "web", "przed", "po": poziomy, na których warstwa jest rysowana.

| warstwa | flaga, `scene.ts` | web | port przed | port po | ocena |
|---|---|---|---|---|---|
| graniastosłupy terenu | brak (mgła `setFog`) | 0-4 | 0-4 | 0-4 | ZROBIONE (bez zmian) |
| tafla oceanu i ramka świata | brak (`showOceanBackdrop`, `:3642-3650`) | 0-4 | 0-4 | 0-4 | ZROBIONE (bez zmian) |
| bryły gór `goraInst` | `styledDecor`, `:3375-3376` | 0-1 | 0-4 | 0-1 | ZROBIONE |
| bryły wzgórz `wzgorzeInst` | `styledDecor`, `:3377-3378` | 0-1 | 0-4 | 0-1 | ZROBIONE |
| brzeg `coastInstMeshes` (woda, piasek) | `styledDecor`, `:3390-3395` | 0-1 | 0-4 | 0-1 | ZROBIONE |
| las `lasInst` | `styledDecor`, `:3381-3384` | 0-1 | 0-1 | 0-1 | ZROBIONE (bez zmian) |
| dżungla `djunglaInst` | `styledDecor`, `:3385-3388` | 0-1 | 0-1 | 0-1 | ZROBIONE (bez zmian) |
| wydmy (`styledOverlays`) | `styledDecor`, `:3508-3512` | 0-1 | 0-1 | 0-1 | ZROBIONE (bez zmian) |
| oazy (`styledOverlays`) | `styledDecor`, `:3508-3512` | 0-1 | 0-1 | 0-1 | ZROBIONE (bez zmian) |
| `forestMesh`, `forestTrunkMesh` | `forestInst`, `forestTrunkInst`, `:3349-3353` | nigdy (puste) | nigdy | nigdy | ZROBIONE (nic do pokazania) |
| śnieg, krzewy, szczyty, kopce | `terrainDetailInst`, `:3355-3365` | nigdy (puste) | nigdy | nigdy | ZROBIONE (nic do pokazania) |
| mikrodekor łąk i równin `dekorGroup` | `terrainDetailInst`, `:3371` | nigdy (`DEKOR_ENABLED=false`) | nigdy | nigdy | ZROBIONE (nic do pokazania) |
| `beachMesh`, `duneMesh`, basen i palmy oazy | `coastDecorInst`, `:3397-3410` | nigdy (puste) | nigdy | nigdy | ZROBIONE (nic do pokazania) |
| rzeki | `rivers`, `:3431-3506` | 0-3 | 0-3 | 0-3 | ZROBIONE (bez zmian) |
| cienie | `shadows`, `:3241-3249` | 0 | 0 | 0 | ZROBIONE (bez zmian) |
| pixel ratio | `pixelRatioMul`, `:3243` | wg poziomu | wg poziomu | wg poziomu | ZROBIONE (bez zmian) |
| chmury | brak | 0-4 | 0-4 | 0-4 | ZROBIONE (bez zmian) |
| ulepszenia, złoża, wioski, cuda, miasta, jednostki, granice | brak (nie dotyka ich `applyZoomLodDecor`) | 0-4 | 0-4 | 0-4 | poza zakresem, bez zmian |
| pick terenu (klik, podgląd trasy) | niewidoczne bryły pomijane (`input/picker.ts:199-212`) | bryły 0-1 | bryły 0-4 | bryły 0-1 | ZROBIONE |

`BRAK W PORCIE`: żadna warstwa, którą web faktycznie rysuje.

## Pomiar liczbowy (ta sama mapa, mgła i kamera po obu stronach)

Mapa sesji 168x120 z domalowanymi górami, wzgórzami, brzegiem, pustynią i dżunglą, mgła: widoczne / odkryte / nieznane. Liczone są instancje z niezerową macierzą; suma obejmuje teren, rzeki, dekor i chmury (bez miast, jednostek, granic).

| poziom | web, trójkąty | port przed | port po | bryły i las w web / przed / po (instancje) | brzeg w web / przed / po |
|---|---|---|---|---|---|
| 0 | 444704 | 444704 | 444704 | 2256 / 2256 / 2256 | 1355 / 1355 / 1355 |
| 1 | 444704 | 444704 | 444704 | 2256 / 2256 / 2256 | 1355 / 1355 / 1355 |
| 2 | 112136 | 305348 | 112136 | 0 / 1614 / 0 | 0 / 1355 / 0 |
| 3 | 112136 | 305348 | 112136 | 0 / 1614 / 0 | 0 / 1355 / 0 |
| 4 | 108338 | 301550 | 108338 | 0 / 1614 / 0 | 0 / 1355 / 0 |

## Zrzuty

`lod-przed-po-web.png`: poziomy 1, 2, 4; kolumny okno przed / okno po / web; pod każdym kadrem środek powiększony 4x. Okno: offscreen listą okna (`SessionScene::render`), 1280x800 razy `pixelRatio`. Web: Chromium (SwiftShader), `buildScene` + `setFog` + `setZoomLod` pinu.

Średni błąd względem web (MAE / % pikseli z różnicą kanału powyżej 48):

| poziom | przed | po |
|---|---|---|
| 1 | 0,189 / 0,201 | 0,189 / 0,201 |
| 2 | 2,900 / 3,698 | 0,029 / 0,030 |
| 4 | 0,886 / 1,131 | 0,019 / 0,019 |

Różnice, które zostają po zmianie: pojedyncze piksele na krawędziach (dwa różne rasteryzatory); przy progu 16 największe spójne skupisko ma 5 px na poziomach 1 i 2 oraz 2 px na poziomie 4. Różnic warstw brak. Zrzuty pomijają miasta, jednostki, granice i plakietki po obu stronach (strona pomiarowa web ich nie tworzy).

# OBRONA, runda 1: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Okno map3d składa listę rysowania bez kopiowania danych partii, które się nie zmieniły, a obraz pozostaje taki sam.

Wynik: przyjmuję wszystkie cztery zarzuty. Testy okna obejmują teraz cuda, bunt, oblężenie, zmianę jednego szlaku i klatkę ruchu na GPU. Mutacje, które u Evaluatora były zielone, dają czerwony test. Kod produkcyjny się nie zmienił.

## ZMIANY/COMMIT

Commit 3ba124eaeafe6596b033b3826bc29675b900b524 na claude-wip/d1-okno-lista (baza cacded38f, bez push). Tylko kod testowy w `src-tauri/src/gpu3d/runtime.rs` i `src-tauri/src/gpu3d/scene.rs`.

Cuda, bunt i oblężenie dodaje osobna funkcja `DenseFrames::add_wonders_and_alerts` (scene.rs:1432), a nie `DenseFrames::new`. Dzięki temu mapa pomiaru `window_list_cost_168x120` jest taka sama jak w raportach rundy 1.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Mapa testu ma dwa cuda, a lista wymaganych części obejmuje `wonder:piramidy@` i `wonder:stonehenge@` (runtime.rs:2467). Po równej klatce żadna partia nie może być nowa. Gdy drugi cud staje się ruiną (runtime.rs:2517), nowe mogą być tylko partie `wonder:stonehenge@`.
2. PRZYJMUJĘ. Klatka ma miasto z buntem i oblężenie z obozem, a wymagane części obejmują `revolt:` i `siege:` (runtime.rs:2569). Kamera stoi: wszystkie partie są te same. Kamera w ruchu: te same są modele oblężenia i tekstury glifów. Dodatkowo drugie oblężenie nie może zrobić od nowa modeli pierwszego (runtime.rs:2601).
3. PRZYJMUJĘ. Ostatni z 40 szlaków dostaje inny koniec (runtime.rs:2524). Nowa może być dokładnie jedna partia. Partia równa poprzedniej, ale niebędąca tą samą, przerywa test (runtime.rs:2444). Granice korzystają z tej samej funkcji `OverlayGroupCache::batches`, więc osobnej zmiany granicy nie dodawałem.
4. PRZYJMUJĘ. Test GPU ma klatkę ruchu: `0 < przesłania <= nowe partie` (runtime.rs:2665).

## Mutacje

Każda osobno, na trzech testach: `window_list_shares`, `window_billboards`, `window_gpu_cache`. Kod bez mutacji: rc=0. Pliki przywracane z kopii.

| Mutacja | Wynik | Komunikat |
|---|---|---|
| kopia partii cudów przy składaniu listy | czerwony | `equal frame: wonder:piramidy@45,53#1~c- copied` |
| eksport cudów od nowa przy zmianie stanu | czerwony | `wonder: wonder:piramidy@45,53#1~c- copied` |
| kopia modeli oblężenia w każdej klatce | czerwony | `siege:4#1~-- made again` |
| eksport modeli oblężenia od nowa przy zmianie oblężeń | czerwony | `siege:4#1~-- made again` |
| billboard buntu od nowa w każdej klatce | czerwony | `revolt:3/sprite#1 made again` |
| glif buntu malowany od nowa | czerwony | `revolt:3/sprite#1 copied` |
| cała grupa nakładek od nowa | czerwony | `trade route: trade-route@0 copied` |
| pamięć GPU nie używa partii ponownie od klatki ruchu | czerwony | `glide: 3273 uploads for 96 new batches` |

## TESTY

| Bramka | Wynik |
|---|---|
| src-tauri: fmt --check | rc=0 |
| src-tauri gpu3d: clippy `--all-targets -D warnings` | rc=0 |
| src-tauri gpu3d: test --lib | 264 zielone, 0 czerwonych, 8 ignorowanych |
| cargo +1.88 check: src-tauri gpu3d | rc=0 |
| git diff --check | rc=0 |
| bramki-przed-push: --plan i szybkie | rc=0 |

Nie powtarzałem testów renderera i client ani klatek web_compare. Źródła tych crate'ów są identyczne z commitem cacded38f, na którym Evaluator miał je zielone, a zmiana w src-tauri jest tylko w kodzie testowym. Bramek „tylko CI” (Windows, tauri-gpu3d) nie uruchamiałem.

## UWAGI

- Pełny `test --lib` w src-tauri trwał 804 s na współdzielonej maszynie. Trzy testy okna razem to 36 s.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 2
DEPLOY/PUSH: NIE WYKONANO

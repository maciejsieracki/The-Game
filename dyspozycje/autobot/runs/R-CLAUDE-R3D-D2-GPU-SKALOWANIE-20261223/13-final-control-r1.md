# FINAL CONTROL r1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223
GOAL: Klatka mniejsza od okna oraz klatka na powierzchni Bgra8* trafia na ekran bez odczytu do RAM, rozciągnięta na GPU, z wyglądem jak w web.

## ZMIANY/COMMIT

Stan 264e7117354b2657c30ca1d54bc759b8e5a4a9cc (commity 3df9dbab66, 62ca49d9c2, 264e711735). Merge-base z bazą: 1d80974c802a58833656c36d11159462c781c32a, zgodna z dispatchem. Zmienione pliki: present.rs, runtime.rs, battle.rs (tylko render/render_texture i importy) oraz 00-dispatch.md. Wszystkie są w allowliście; gra/, frontend, engine i renderer bez zmian. Final Control nie zmieniał kodu.

## ORZECZENIA

1. **ODDAL** (zarzut był zasadny, wada jest już naprawiona, nic nie zostaje do zrobienia). Test `next_frame_replaces_the_shown_one` istnieje i pokazuje dwie klatki na jednym `WindowFrame`. Po usunięciu `self.bind_group = None;` czerwienieje tylko on: „Bgra8Unorm (64, 40) second frame: max difference 255”. Po zawężeniu testu do klatki 32x20 (ta sama mutacja): „Rgba8Unorm (32, 20) second frame: max difference 255”. Bez mutacji jest zielony. Teza odpowiedzi jest prawdziwa.

## KRYTERIA KOŃCA (K1)

Pomiary w świeżym worktree na 264e711735. „Zestaw okna” = `cargo test --features gpu3d --lib -- --nocapture gpu3d::present window_frames` (7 testów).

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Mapa i bitwa z mniejszym buforem bez odczytu GPU → RAM na klatkę | `window_frames_reach_the_screen_without_leaving_the_gpu` zielony; przechodzi przez `World::render` i `WindowFrame::draw`. Niezależny licznik dopisany przy jedynym `map_async` w offscreen.rs renderera: 95 odczytów w zestawie okna, tyle ile wynika z jawnych odczytów w testach (2+8+12+32+41), czyli 0 z drogi klatki. Mutacje przywracające odczyt, osobno dla bitwy i mapy: test czerwony w obu, „frame read back to RAM”. | spełnione |
| 2. Bgra8Unorm i Bgra8UnormSrgb, także przy równym rozmiarze; kolory zgodne | Ten sam test oraz `equal_size_keeps_the_bytes_on_every_surface_format`: cztery formaty, różnica 0 przy równym rozmiarze, czyli bajty klatki bez zmian. Między formatami w pętli najwyżej 1/255. Mutacja `fs_srgb` → `fs_main`: 4 testy czerwone, różnica 73. Wzorcem są bajty klatki, a nie obraz z uruchomionego starego kodu. | spełnione |
| 3. Filtr jak w web, test przy 0,5 i proporcji niecałkowitej, zmiana opisana | `git show`/`git grep` na 07d2fbd72: canvas mapy gra/src/main.ts:2114-2121 i bitwy gra/src/battle/battleScene.ts:2860-2867 bez `image-rendering`; brak `image-rendering`, `pixelated` i `crisp-edges` w gra/. Działa więc filtr domyślny przeglądarki, przyjęty jako dwuliniowy. `smaller_frame_is_stretched_like_the_web_canvas` (32x20 na 64x40, 48x30, 53x31; cztery formaty) zielony, najwyżej 2/255. Mutacja Linear → Nearest: czerwony, różnica 96. Zmiana wyglądu: dotąd był Nearest (present.rs:183-184 w bazie), teraz obraz przy mniejszym buforze jest wygładzony zamiast schodkowego. | spełnione |
| 4. Równy rozmiar i Rgba8: kopia 1:1 | `gpu_copy_reproduces_the_offscreen_bytes` i `equal_size_…` zielone (różnica 0, ścieżka `GpuCopy`); w pętli okna bajty równe. | spełnione |
| 5. Droga przez RAM tylko tam, gdzie potrzebna; autopilot i `last_image` działają | `grep` po src-tauri/src/gpu3d, poza testami dwa miejsca: runtime.rs:513 (wysłanie jednolitej klatki przed sesją, RAM → GPU) i runtime.rs:580 (`last_image`, wołane z runtime.rs:1034 dla raportu autopilota). Test sprawdza `last_image` dla mapy, bitwy i klatki przed sesją: rozmiar, niepusty obraz, jeden odczyt na żądanie. Cały autopilot w natywnym oknie: NIE_ZMIERZONO (patrz niżej). | spełnione |
| 6. 20 zmian rozmiaru, skali i zoomu bez wzrostu zasobów | `window_frames_do_not_accumulate_gpu_resources` zielony. Liczniki wgpu przez 24 kroki: 3 tekstury, 1771 lub 1777 buforów (zależnie od stanu), 25 bind group; powtarzają się bez wzrostu. Mutacja z wyciekiem tekstury: czerwony (3, 4, 5, …). | spełnione |
| 7. Pomiar czasu PRZED i PO tą samą metodą | `cargo test --release … --ignored perf_window_frame_handoff`, po 4 przebiegi, tabela niżej. Karta: llvmpipe (LLVM 20.1.2), Mesa 25.2.8, czyli procesor. To nie jest karta gracza. | spełnione, z uwagą 1 |
| 8. Nowe testy czerwienieją po cofnięciu; bramki zielone | Mutacje wyżej: każda daje czerwony wynik. Bramki w sekcji TESTY. | spełnione |

Nie da się tu zmierzyć: wyglądu i działania w natywnym oknie oraz pełnego przebiegu autopilota (dispatch zakazuje uruchamiania aplikacji) i czasu na karcie gracza (brak karty w kontenerze).

### Czasy (ms, zakres median z 4 przebiegów)

PRZED odtworzono na tym samym kodzie: odczyt klatki do RAM, ponowne wysłanie i filtr Nearest. Nie jest to uruchomienie commita bazowego. Okno 1920x1080.

| Powierzchnia, bufor | Co | PRZED | PO |
|---|---|---|---|
| Rgba8UnormSrgb, 960x540 | mapa, render i oddanie | 33,0-36,0 | 31,0-34,1 |
| Bgra8UnormSrgb, 960x540 | mapa, render i oddanie | 33,2-40,3 | 33,3-37,3 |
| Bgra8UnormSrgb, 960x540 | samo oddanie | 6,6-8,3 | 6,2-7,6 |
| Bgra8UnormSrgb, 1920x1080 | mapa, render i oddanie | 40,0-47,0 | 34,8-39,8 |
| Bgra8UnormSrgb, 1920x1080 | samo oddanie | 13,4-18,7 | 5,9-8,1 |
| Bgra8UnormSrgb, 1920x1080 | bitwa, render i oddanie | **433-546** | **642-702** |

## TESTY

- `cargo test --features gpu3d --lib`: 136 passed, 0 failed, 2 ignored (pomiary na żądanie), 0 SKIPPED; testy GPU się wykonały.
- `cargo clippy --features gpu3d --all-targets`: kod 0, bez ostrzeżeń.
- `cargo fmt --check`: kod 0. `git diff --check` względem bazy: czysto.

## UWAGI (bez poprawki przed integracją)

1. **Bitwa Bgra8 1920x1080 w teście czasu jest PO wolniejsza we wszystkich 4 przebiegach** (642-702 ms wobec 433-546 ms), choć samo oddanie klatki jest szybsze. Sprawdzone osobnym testem w jednym procesie, warianty na przemian: 508-522 ms na nowej drodze, 505-545 ms z odczytem do RAM, 492-529 ms za sam render bitwy bez oddawania. Różnica więc się tam nie powtarza, a czas zajmuje render sceny bitwy. Test został przerwany limitem czasu po dwóch z trzech rund. Dokładna przyczyna różnicy między procesami jest nieustalona; możliwy jest wpływ pamięci llvmpipe, ale tego nie wykazano. Nie wolno na tej podstawie twierdzić, że bitwa przyspieszyła. Warto zmierzyć na prawdziwej karcie.
2. Zysk na llvmpipe przy mniejszym buforze jest mały, blisko rozrzutu pomiaru. Wyraźny jest przy pełnym rozmiarze Bgra8.
3. Próbne scalenie (`git merge-tree`) wykazuje konflikty do rozwiązania przy integracji: z d2-kamera-bitwy (503978e93d) w battle.rs; z d2-klik-lewy (5080847f11) i d2-klawisze-skoku (f967bdc0cc) w battle.rs i runtime.rs. Po scaleniu trzeba powtórzyć bramki. Dla kamery i klawiszy skoku użyto gałęzi zdalnych `-fc`, bo lokalnych już nie ma.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push na rust-port-wip/claude-d2-gpu-skalowanie-fc i integracja przez orkiestratora, z rozwiązaniem konfliktów z uwagi 3
DEPLOY/PUSH: NIE WYKONANO

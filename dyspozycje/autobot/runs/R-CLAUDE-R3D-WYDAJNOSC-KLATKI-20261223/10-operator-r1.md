# 10-operator-r1 — R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (3D, renderer)
TEMAT: R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223
GOAL: zmierzony profil czasu klatki renderera 168×120 (medium/high) z podziałem na fazy; usunięcie gorącego punktu CPU > 20% klatki, jeśli wyraźny i bez zmiany obrazu.

## Krok 1 — web (pin 07d2fbd72)
- `gra/src/render/scene.ts:1788-1789`, `:1804-1805`, `:1813-1814`: InstancedMesh na typ, `frustumCulled = false` (brak cullingu per obiekt — jedna instancjowana siatka na typ).
- `scene.ts:1652-1655`: `shadowMap.autoUpdate = false`, `needsUpdate` tylko przy zmianie; `:3245-3249` cienie wyłączane zoom LOD.
- `scene.ts:1454-1466`, `:2212-2219`: C3 — budowa sceny w porcjach (14 ms / 1200 heksów, 2000 dla > 20000) — dotyczy tylko budowy, nie klatki.
- `scene.ts:1589-1590`: markery `civ-culling-b06`, `civ-zoom-lod-a1a4`; `scene.ts:3375-3377`: LOD `styledDecor` ukrywa bryły gór/wzgórz.
- `scene.ts:1630` + `mapRenderStyle.ts:129-160`: `pixelRatioMax` 1.0/2.0, `shadowMapSize` 512/1024, antialias tylko high.
- `robloxCity.ts`: brak cache/LOD (grep cache/Map/shared — 0 trafień).
Port ma już odpowiedniki: instancing per typ, `GpuFrameCache` (bufory per treść), cache mapy cieni, cache sfer instancji.

## Krok 2 — pomiar (nowy test `rust-port/renderer/tests/gpu_frame_profile.rs`)
Fixture sesji 168×120 z obiektami pod mgłą, klatka 1280×800, ścieżka okna (`render_batches_persistent_target` + `GpuFrameCache`), mediana 7 klatek po 1 rozgrzewce, `--release`, llvmpipe (LLVM 20.1.2, Vulkan, CPU). Fazy klatki z nowego `FrameCpuTimes` (`GpuFrameCache::cpu_times()`, tylko diagnostyka). Test sprawdza, że klatka = klatka nieskeszowana `render_batches_with` (bajt w bajt). Wynik: `dyspozycje/autobot/runs/R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223/profil-przed.md` (`FRAME_PROFILE_OUT`).

### K1 — PRZED, medium (MSAA 1x, cienie off, 673 batchy/draws)
| faza | ms | % |
|---|---:|---:|
| lista: mgła (apply_fog_of_war) | 10.05 | 4.2 |
| lista: teren+woda+bryły+wybrzeże | 0.75 | 0.3 |
| lista: rzeki | 4.20 | 1.7 |
| lista: dekor (las/pustynia) | 0.58 | 0.2 |
| lista: obiekty (ulepszenia/cuda/miasta/jednostki) | 3.46 | 1.4 |
| lista: chmury | 0.59 | 0.2 |
| klatka: setup/uniformy | 0.22 | 0.1 |
| klatka: kolejność rysowania | 0.03 | 0.0 |
| klatka: klucze siatek/upload | 2.21 | 0.9 |
| klatka: klucz sceny cieni | 0.00 | 0.0 |
| klatka: enkodowanie+submit (cienie, MSAA) | 1.52 | 0.6 |
| GPU: oczekiwanie+odczyt (llvmpipe) | 218.40 | 90.2 |
| SUMA | 242.03 | 100 |

### K1 — PRZED, high (MSAA 4x, cienie on 1024, 673 batchy/draws)
| faza | ms | % |
|---|---:|---:|
| lista: mgła | 11.29 | 2.4 |
| lista: teren+woda+bryły+wybrzeże | 0.96 | 0.2 |
| lista: rzeki | 7.85 | 1.7 |
| lista: dekor | 0.78 | 0.2 |
| lista: obiekty | 2.89 | 0.6 |
| lista: chmury | 0.78 | 0.2 |
| klatka: setup | 0.32 | 0.1 |
| klatka: kolejność | 0.04 | 0.0 |
| klatka: klucze siatek/upload | 2.29 | 0.5 |
| klatka: klucz sceny cieni | 3.00 | 0.6 |
| klatka: enkodowanie+submit | 2.57 | 0.5 |
| GPU: oczekiwanie+odczyt (llvmpipe) | 438.19 | 93.0 |
| SUMA | 470.96 | 100 |

Etykiety: nie są częścią ścieżki świata 3D (osobny HUD/sprite'y) — NIE_ZMIERZONO w tym teście. MSAA/cienie: zawarte w „enkodowanie+submit” (CPU) i w czasie GPU (high vs medium: GPU 438 vs 218 ms).

## K2 — decyzja: BEZ optymalizacji (uzasadnienie liczbami)
- Żadna faza CPU nie przekracza 20% klatki: największa to mgła 4.2% (medium) / 2.4% (high). 90–93% to rasteryzacja GPU na llvmpipe (programowy rasteryzator CPU, nie reprezentatywny dla realnego GPU; real-GPU NIE_ZMIERZONO).
- Faktyczny koszt CPU na klatkę okna (fazy „klatka:*”, lista nie jest przebudowywana co klatkę) to ~4.0 ms medium / ~8.2 ms high; największa pojedyncza: klucz sceny cieni 3.0 ms (0.6%) i klucze siatek 2.2–2.3 ms (≤ 0.9%).
- Nawet licząc samo CPU (lista + klatka, ~23.6 ms medium), mgła = 42% CPU, ale to koszt przebudowy listy przy zmianie mgły, nie każdej klatki (web też liczy `setFog` tylko przy zmianie, `scene.ts:3659`). Próg dispatchu (20% czasu klatki) niespełniony → zgodnie z krokiem 3 brak zmian w renderowaniu.
- Kandydaci na przyszłość (bez zmiany obrazu): `shadow_scene_key` (SipHash + `format!` per caster, effects.rs:605-635) oraz `mesh_key` hash całej treści co klatkę (draw.rs) — razem ≤ 1.5% klatki.
- Tabela PO = PRZED (brak optymalizacji; instrumentacja była obecna już przy pomiarze PRZED, koszt `Instant::now` pomijalny).

## ZMIANY/COMMIT
- `rust-port/renderer/src/gpu/draw.rs`: `FrameCpuTimes` + `GpuFrameCache::cpu_times()`, pomiar czasu faz w `render_batches_persistent_target` (bez wpływu na piksele).
- `rust-port/renderer/src/gpu.rs`: eksport `FrameCpuTimes`.
- `rust-port/renderer/tests/gpu_frame_profile.rs`: nowy test profilu (skip bez adaptera jak gpu_offscreen).
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223/profil-przed.md`, `10-operator-r1.md`.
- SCENES/ROI_SCENES nietknięte. Commit: patrz SHA w strukturze zwrotnej.

## TESTY (K3/K4)
- `cargo fmt --check`: OK. `cargo clippy --all-targets -D warnings`: OK; z `--features gpu`: OK.
- `cargo test` (bez gpu): 817 passed, 0 failed (121 binarek/doc). `cargo test --features gpu`: 934 passed, 0 failed (w tym nowy `frame_profile_168x120_medium_high`, `gpu_web_compare` część Rust); ignored jak przed (istniejące).
- `git diff --check`: OK.
- K3: brak zmian w ścieżce rysowania; test profilu dowodzi bajtowej identyczności klatki z nieskeszowaną dla medium i high. Pełny pipeline `tools/web_compare/run.sh` (Chromium + npm) NIE uruchomiony — nie wymagany bez optymalizacji (krok 3 dispatchu), NIE_ZMIERZONO.
- CARGO_TARGET_DIR (worktree/.target) usunięty po bramkach.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (OPUS/low)
DEPLOY/PUSH: NIE WYKONANO

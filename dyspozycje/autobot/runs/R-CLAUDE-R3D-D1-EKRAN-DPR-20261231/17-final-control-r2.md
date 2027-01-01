# FINAL CONTROL, runda 2 - R-CLAUDE-R3D-D1-EKRAN-DPR-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-EKRAN-DPR-20261231 (D1 RENDERER, poz. 63 EKRAN-SKALOWANIE-DPR)
GOAL: przy skali ekranu 1,25, 1,5 i 2 obraz portu ma te same rozmiary linii, etykiet i ikon co web i pilnuje tego stała kontrola.

## ZMIANY/COMMIT

- Stan oceniany: `5d6d6f5c666d1040298b2a57d15b066568512f87` (`claude-wip/d1-ekran-dpr`).
- Merge-base z bazą: `311ac2a5ce2e6240a85ed876df369a7ec3831a3d`, równy bazie z dispatchu. Commity: `13f1d03bb` (dispatch), `bb8e98296`, `5d6d6f5c6`.
- Zakres (8 plików, +817/-21) mieści się w allowliście: `rust-renderer.yml`, `00-dispatch.md`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/hidpi.rs`, `tools/web_compare/{README.md,entry.ts,render-web.mjs,run.sh}`.
- `rust-port/renderer/src`, `src-tauri`, `gra/`, engine i client bez zmian. Progi `compare.mjs` bez zmian (MAE 8, BAD% 12, SSIM 0,9). Nowe sceny dopisane na końcu list.

## Orzeczenia per zarzut

Zarzutów w tej rundzie nie ma, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: brak).

## Kryteria końca (pomiar własny na 5d6d6f5c6, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: sceny przy 1,25, 1,5 i 2 porównane z webem, medium i high, rc 0, progi bez zmian, ROI na linię, etykietę i ikonę | `run.sh` z `WEB_COMPARE_SCENES=all`, medium i high: 77/77 scen, rc 0. Klatki web i Rust mają 800x500, 960x600 i 1280x800. Po 17 ROI w scenie, wszystkie PASS: linie `line:*` (4), etykiety `badge/name/plate/yield`, ikony `stack/starving/gold/worker/medal`. Medium: pełna klatka SSIM 0,9906-0,9937, najgorsze ROI 0,9082 (`line:7#0`, skala 2). High (llvmpipe, 4 próbki): 0,9901-0,9917, najgorsze ROI 0,9329 (skala 1,5). Obejrzałem klatki obok siebie dla skali 1,25 i 2: układ i rozmiary zgodne. | spełnione |
| K2: test danych rozmiaru celu renderowania i płócien etykiet dla każdej skali, także z limitem pixelRatioMax | Log strony: bufor i płótna klatki zgodne, do tego "90 buffer sizes and 18 badge tables equal" w każdej z 3 scen (skale 1, 1,25, 1,5, 1,75, 2, 3; low z limitem 1,0, medium i high z limitem 2,0; 5 poziomów zoom). Mutacje produkcyjnego `src` na `hidpi_half`, każda cofnięta: brak `pixel_ratio_max` w `zoom_pixel_ratio` - rc 1; pominięty `pixel_ratio_mul` - rc 1; `BADGE_MAX_TOTAL_SCALE` 4 na 9 - rc 1. | spełnione |
| K3: negatywy czerwone, skala zignorowana po stronie portu | `WEB_COMPARE_HIDPI=canvas\|frame\|no-lines`, 3 sceny, medium i high: wszystkie rc 1. Porównanie obrazu uruchomione ręcznie na dobrej klatce web: `canvas` - padają `name@7` i `name@12` (SSIM 0,87-0,97, obie jakości); `frame` - pada 16/17 ROI (medium) i 14-15/17 (high); `no-lines` - padają 4/4 ROI linii (SSIM 0,07-0,78). `canvas` i `frame` padają też na porównaniu rozmiarów (np. web 218x60, Rust 174x48). | spełnione |
| K4: różnice w rendererze naprawione z pomiarem przed i po; różnice w oknie opisane z miejscem | Renderer: `src` bez zmian, a porównanie przy 3 skalach przechodzi, więc w mierzonym zakresie nie ma różnicy do naprawy i pomiar przed/po poprawce nie ma zastosowania. Okno: README "Difference in the window". Sprawdziłem wskazane miejsca: `scene.rs:408`, `:649`, `:1547` (`None` jako skala), `gpu3d/mod.rs:893`, `runtime.rs:285-303`, `stat_chips.rs:137`, `keys.rs:181`; web `cityMapStatChip.ts:149-152`, `:183-185`. Wszystkie się zgadzają. Rozmiary 174x48 wobec 218x60 itd. potwierdza negatyw `canvas`. | spełnione |
| K5: dotychczasowe sceny przy skali 1 identyczne bajtowo z bazą; czas CI podany | Osobny worktree bazy `311ac2a5c`, `run.sh` medium i high dla 74 scen, potem `cmp` z HEAD dla `rust.png`, `web.png`, `scene.json`, `map.json`: 74/74 medium i 74/74 high, 0 różnic. Czas CI podany w README (około +27 s medium, +35 s high). Mój pomiar lokalny całego przebiegu: medium z 515 s do 547 s, high z 730 s do 762 s (po +32 s, przy obciążonej maszynie). | spełnione |

Nie dało się zmierzyć: czasu na runnerze CI (brak uruchomienia CI, tylko pomiar lokalny). Sekcji "NAJPIERW" (tabela miejsc i pomiar przed zmianą) nie oceniałem: nie jest kryterium końca, a katalogu raportów nie czytam.

## Sprawdzenie uzasadnień projektu testu

Oba uzasadnienia z README odtworzyłem na kopii, którą potem cofnąłem.

- Bez przesunięcia kamery (`TARGET_DZ = 0`) przy skali 1,5: medium pada na `plate:101` (SSIM 0,624), a high (llvmpipe) przechodzi z tą samą klatką Rust (0,979 i 0,983). To różnica rasteryzatora odniesienia, nie portu.
- Bez `holdLineWidth` w high przy skali 2: 3 z 4 ROI linii padają (SSIM 0,78-0,87). Cel bundla to `msi` i `nsis`, więc trzymanie 1 px jak na D3D11 jest zgodne z celem gry.

## TESTY

- `cargo test --locked` (bez cech): 856 passed, 0 failed, 2 ignored.
- `cargo test --locked --features gpu -- --test-threads=1` (`REQUIRE_GPU=1`): 1003 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy --all-targets -- -D warnings`, bez cech i z `gpu`: czysto. `fmt --check`: rc 0.
- `cargo +1.88 check --locked --all-targets`, bez cech i z `gpu`: czysto.
- `run.sh all` medium i high: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0 (77/77, 0 wyjątków).
- `node tools/bramki-przed-push.mjs`: bramki szybkie zielone, czerwonych brak. Wynik NIEPEŁNY, bo brak `node_modules` frontend-v2 (temat go nie dotyka).
- `actionlint` na `rust-renderer.yml` (z `actionlint-py`, bez shellcheck): rc 0.
- `git diff --check`: rc 0.
- `src-tauri` i client nie uruchamiane: dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił.

## Uwagi (nie wymagają poprawki przed integracją)

1. Integracja: `origin/rust-port-wip/civ3-claude-20261220` (`be6aa18bd`) jest 129 commitów przed bazą i próbne scalenie (`git merge-tree`) daje konflikty w `rust-renderer.yml`, `gpu_web_compare.rs`, `web_compare/README.md`, `entry.ts` i `run.sh`. Po rozwiązaniu trzeba poprawić liczbę "77 scenes" w komentarzu i nazwie kroku oraz powtórzyć bramki na scalonym stanie. Numery linii `src-tauri` w README odnoszą się do bazy.
2. Okno `src-tauri` nadal maluje płótna plakietek miast w skali 1 (rozmyte nazwy przy 1,25, 1,5 i 2), a `render_target_size` może różnić się od weba o 1 px. To poza allowlistą i opisane w README. Gracz zobaczy poprawkę dopiero po osobnym temacie, który orkiestrator powinien zarejestrować.
3. Zaokrąglenie `floor(css * ratio)` w teście danych liczy `hidpi.rs`, nie kod produkcyjny. Z produkcji pochodzi mnożnik `zoom_pixel_ratio` i płótna plakietek. README mówi otwarcie, że `render_target_size` nie jest objęty.
4. Sceny `hidpi_*` obejmują mapę świata, nie bitwę.

BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: integracja przez orkiestratora (z rozwiązaniem konfliktów i powtórką bramek) oraz rejestracja tematu okna `src-tauri`.
DEPLOY/PUSH: NIE WYKONANO

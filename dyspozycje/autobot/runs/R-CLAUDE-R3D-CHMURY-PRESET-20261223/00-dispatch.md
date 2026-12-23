# 00-dispatch — R-CLAUDE-R3D-CHMURY-PRESET-20261223

TEMAT: R-CLAUDE-R3D-CHMURY-PRESET-20261223 (lokalny orkiestratora; przejęta pozycja D1-12)
DOMAIN: GAME (3D, renderer). MODEL: OPUS/low na wszystkich etapach.

GOAL: chmury na mapie 3D w trzech ustawieniach jakości (low / medium / high) wyglądają i włączają się jak w webie (pin 07d2fbd72).

Kroki:
1. NAJPIERW web: `git grep -n -i cloud 07d2fbd72 -- gra/src` (m.in. `gra/src/render/robloxCity.ts:271-286`) i miejsca, gdzie preset jakości (robloxLite, cienie, chmury) włącza/wyłącza chmury, ich liczbę, wysokość, materiał, ruch. Podaj plik:linia.
2. Porównaj z rendererem Rust (`rust-port/renderer/src/**`: quality/presety, chmury).
3. Usuń różnice 1:1 z webem.
4. web_compare: scena `clouds` × 3 presety (gdzie web ma chmury wyłączone, sprawdź brak), ROI na chmurach; negatyw (chmury w złym presecie albo zła wysokość = FAIL). Sceny dopisuj NA KOŃCU list SCENES/ROI_SCENES (równolegle PIXELRATIO i MIASTA-ROZMIAR też edytują te pliki).

Kryteria końca:
- K1: test jednostkowy mapy preset → parametry chmur z wartościami z webu (plik:linia w komentarzu).
- K2: sceny chmur w każdym presecie PASS; negatyw czerwony.
- K3: pozostałe sceny bez regresji (medium wszystkie PASS, high wszystkie poza znanym animals).
- K4: cargo test renderera z/bez `--features gpu`, fmt, clippy, `git diff --check` czyste.

Allowlista: `rust-port/renderer/**`, `dyspozycje/autobot/runs/R-CLAUDE-R3D-CHMURY-PRESET-20261223/**`.
Zakazy: `gra/`, `src-tauri/`, engine, push/merge, `git add -A`.
Środowisko: `CARGO_TARGET_DIR` w worktree, `CARGO_INCREMENTAL=0`, usuń target po bramce.

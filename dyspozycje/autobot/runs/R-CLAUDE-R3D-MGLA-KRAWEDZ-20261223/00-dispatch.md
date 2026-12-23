# 00-dispatch — R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223

TEMAT: R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223 (lokalny orkiestratora; przejęta pozycja D1-10)
DOMAIN: GAME (3D, renderer). MODEL: OPUS/low na wszystkich etapach.

GOAL: przejście mgła wojny ↔ odkryte heksy (krawędź, wygaszanie, kolor mgły nad odkrytym-niewidocznym) na mapie 3D wygląda jak w webie (pin 07d2fbd72).

Kroki:
1. NAJPIERW web: `git show 07d2fbd72:gra/src/...` — jak three.js rysuje mgłę wojny (materiał/shader, krawędź, dim odkrytych-niewidocznych, wysokość, kolor). Podaj plik:linia.
2. Porównaj z rendererem Rust (`rust-port/renderer/src/**` mgła/fog of war).
3. Usuń różnice 1:1 z webem.
4. web_compare: scena(y) `fog_edge` (granica mgła/odkryte/widoczne w jednym kadrze), medium i high, ROI na pasie krawędzi; negatyw (wyłączona mgła albo zła wartość dim = FAIL). Sceny dopisuj NA KOŃCU list (równolegle MIASTA-ROZMIAR r2 też dopisuje).

Kryteria końca:
- K1: test jednostkowy parametrów mgły (kolor/alfa/szerokość krawędzi) z wartościami z webu (plik:linia w komentarzu).
- K2: sceny fog_edge medium i high PASS; negatyw czerwony.
- K3: pozostałe sceny bez regresji (medium wszystkie PASS, high wszystkie poza znanym animals).
- K4: cargo test renderera z/bez `--features gpu`, fmt, clippy, `git diff --check` czyste.

Allowlista: `rust-port/renderer/**`, `dyspozycje/autobot/runs/R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223/**`.
Zakazy: `gra/`, `src-tauri/`, engine, push/merge, `git add -A`.
Środowisko: `CARGO_TARGET_DIR` w worktree, `CARGO_INCREMENTAL=0`, usuń target po bramce.

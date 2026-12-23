# 00-dispatch — R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223

TEMAT: R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223 (lokalny orkiestratora; przejęta pozycja D1-17)
DOMAIN: GAME (3D, renderer)
MODEL: OPUS/low na wszystkich etapach.

GOAL: modele miast na mapie 3D zmieniają wygląd w zależności od populacji i ery tak jak w webie (pin 07d2fbd72). Porównanie web_compare ma scenę `cities-size` z ROI na każde miasto.

Kroki:
1. NAJPIERW przeczytaj web: `git show 07d2fbd72:gra/src/...` (modele miast w scene/three: jak rozmiar/populacja/era wybiera wariant, skalę i liczbę budynków). Podaj plik:linia.
2. Porównaj z portem `rust-port/renderer/src/models/**` (miasta) i sposobem doboru wariantu z DTO (`hexState`/miasta w render_session).
3. Uzupełnij brakujące warianty/regułę doboru 1:1 z webem. Danych, których DTO nie niesie, nie wymyślaj: zapisz jako kandydat dla D3 (DTO).
4. Dodaj scenę web_compare `cities-size` (kilka miast o różnej populacji i erze) z ROI per miasto, w medium i high, oraz negatyw (zły wariant musi spaść pod próg).

Kryteria końca:
- K1: test jednostkowy doboru wariantu miasta wg populacji/ery zgodny z tabelą z webu (plik:linia w komentarzu).
- K2: scena cities-size medium i high przechodzi progi; negatyw czerwony.
- K3: pozostałe sceny web_compare bez regresji (medium 17/17, high 16/17 z animals jak dziś).
- K4: `cargo test` renderera z i bez `--features gpu`, fmt, clippy, `git diff --check` czyste.

Allowlista: `rust-port/renderer/**`, `rust-port/renderer/tools/web_compare/**`, `dyspozycje/autobot/runs/R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223/**`.
Zakazy: `gra/`, `src-tauri/`, engine, push/merge, `git add -A`.
Środowisko: `CARGO_TARGET_DIR` w worktree, `CARGO_INCREMENTAL=0`, usuń target po bramce.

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

## RUNDA 2 — konflikt integracji + uwagi FC (orkiestrator, 2026-12-23)
BAZA: rust-port-wip/civ3-claude-20261220@544e2203c656cbd798121590657ab9c52c24db82. FC r1 PASS-WITH-NOTES na 722dcd0f8 (-fc: rust-port-wip/claude-r3d-miasta-fc).
1. W worktree tematu `git merge 544e2203c656cbd798121590657ab9c52c24db82` (nie rebase). Rozwiąż konflikty w tests/gpu_web_compare.rs i tools/web_compare/run.sh, zachowując wszystkie sceny z obu stron (na wip doszły sceny cudów wonders..wonders_d i zmiany MALE-OBIEKTY).
2. Uwaga FC 1: build_settlement_model_for_style ma korzystać z city_variant (jedno źródło reguły), żeby test K1 pilnował kodu, który rysuje.
3. Uwaga FC 3: dopisz cities-size do kroku high w .github/workflows/rust-renderer.yml (allowlista rozszerzona o ten plik; tylko lista scen).
Bramki jak w r1 + run.sh all medium i high po scaleniu (oczekiwane: wszystko PASS poza znanym animals/high).

## RUNDA 3 (orkiestrator, 2026-12-23)
BAZA: kod tematu 56115cfed (FC r2 PASS; -fc: rust-port-wip/claude-r3d-miasta-fc). Wip 3d7702958987ef831aa3a0db8b83b7f2f103acd5.
Przy integracji wystąpiły konflikty w rust-port/renderer/tests/gpu_web_compare.rs (SCENES) i tools/web_compare/run.sh (ROI_SCENES), bo na wip doszły sceny units_era (JEDNOSTKI-ERA).
Zadanie: git merge 3d7702958987ef831aa3a0db8b83b7f2f103acd5 do claude-wip/r3d-miasta (bez rebase). Zachowaj wszystkie sceny obu stron (units_era_* oraz cities-size), city_variant bez zmian. Bramki: cargo test renderera z gpu i bez, web_compare medium i high dla cities-size i units_era, fmt, clippy, diff --check.

## RUNDA 4 (2026-12-23, orkiestrator)

BAZA: FC r3 `db2d7f45f366fed4838beb57bf042d1a386bef27` (gałąź claude-wip/r3d-miasta, -fc rust-port-wip/claude-r3d-miasta-fc). Wip: `9f332393ed15477d50c5b99f6a61f72a0f6fce1a`.
Powód: merge FC do wip ponownie konfliktuje w `rust-port/renderer/tests/gpu_web_compare.rs` i `rust-port/renderer/tools/web_compare/run.sh` (na wip doszły sceny fog_edge z MGLA-KRAWEDZ i zmiany PIXELRATIO).
Zadanie: `git merge 9f332393ed15477d50c5b99f6a61f72a0f6fce1a` do gałęzi tematu (nie rebase), zachować WSZYSTKIE sceny obu stron (cities-size, units_era*, wonders*, fog_edge* i wszystkie inne z wip), bramki jak w K1–K4, web_compare dla cities-size + fog_edge + units_era medium/high.
Allowlista bez zmian.

## RUNDA 5 (OSTATNIA, 2026-12-23, orkiestrator)

BAZA: FC r4 `14f7b0f50016241308201c87c47eff444e67329c` (-fc rust-port-wip/claude-r3d-miasta-fc). Wip: `8367eca488e24840384e0e0460785fdb8d61e2f1`.
Powód: merge do wip znowu konfliktuje w gpu_web_compare.rs i run.sh. Na wip doszły: chmury clouds_low/clouds_medium, D1-21 referencja high na llvmpipe (lista high w rust-renderer.yml, animals wróciło), WYDAJNOSC (draw.rs pomiary faz).
Zadanie: `git merge 8367eca488e24840384e0e0460785fdb8d61e2f1` do gałęzi tematu, zachować WSZYSTKIE sceny z obu stron; cities-size dopisać też do listy high, jeśli D1-21 jej wymaga. Bramki K1–K4; web_compare cities-size + clouds_low + clouds_medium + fog_edge + units_era w medium i high (high na llvmpipe wg D1-21). To ostatnia runda: bez nowych zmian funkcjonalnych.

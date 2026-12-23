# 00-dispatch — R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223

TEMAT: R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223 (lokalny orkiestratora; przejęta pozycja D1-16)
DOMAIN: GAME (3D, renderer)
MODEL: OPUS/low na wszystkich etapach.

GOAL: modele jednostek na mapie 3D zależą od typu, ery i cywilizacji tak jak w webie (pin 07d2fbd72). web_compare ma scenę(y) `units-era` z ROI na każdą jednostkę.

Kroki:
1. NAJPIERW web: `git show 07d2fbd72:gra/src/...` — jak wybierany jest model/wariant jednostki (typ, era, cywilizacja, kolor właściciela). Podaj plik:linia.
2. Porównaj z `rust-port/renderer/src/models/**` (jednostki) i doborem z DTO.
3. Uzupełnij brakujące warianty/regułę 1:1 z webem. Danych, których DTO nie niesie, nie wymyślaj — zapisz kandydata dla D3 (pozycja D3-12 JEDNOSTKI-ERA-DTO).
4. Sceny web_compare units-era (medium i high), ROI per jednostka, negatyw (usunięta jednostka = FAIL). Jeśli kadr za ciasny — kilka scen (jak przy cudach).

Kryteria końca:
- K1: test jednostkowy doboru wariantu wg typu/ery zgodny z tabelą webu (plik:linia w komentarzu).
- K2: sceny units-era medium i high PASS; negatyw czerwony.
- K3: pozostałe sceny bez regresji (dziś medium 21/21+, high wszystko poza znanym animals).
- K4: cargo test renderera z i bez `--features gpu`, fmt, clippy, `git diff --check` czyste.

Uwaga kolizji: równolegle lokalny temat MIASTA-ROZMIAR dopisuje sceny do `tests/gpu_web_compare.rs`, `tools/web_compare/{entry.ts,run.sh,README.md}` — dopisuj na końcu list, nie przestawiaj istniejących.
Allowlista: `rust-port/renderer/**`, `dyspozycje/autobot/runs/R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223/**`.
Zakazy: `gra/`, `src-tauri/`, engine, push/merge, `git add -A`.
Środowisko: `CARGO_TARGET_DIR` w worktree, `CARGO_INCREMENTAL=0`, usuń target po bramce.

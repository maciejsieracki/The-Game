# R-RUST-MODELE-KAMIEN-20261230 — dział D1 (renderer), PRIORYTET

Prośba właściciela (2026-12-30): „Przenieś te modele epoki kamienia do Rust 1:1”.

GOAL: modele jednostek epoki kamienia w `rust-port/renderer` wyglądają 1:1 jak nowe modele webowe z F1041.

Źródło (web, obowiązuje ta wersja zamiast pina 07d2fbd72 dla tych jednostek): commit `a3e12ef35` na `main`
(`git show a3e12ef35`), pliki `gra/src/render/`: kamien-bazowe-opus5.ts, kamien-lucznicy-opus5.ts, kamien-inka-opus5.ts,
kamien-zulu-taran-opus5.ts, kamien-roblox-g1.ts, kamien-avatar-g2.ts, kamien-ksztalty-g3.ts, braz-rydwan-woly-opus5.ts.
Opisy i zrzuty: katalog runu R-WEB-GRAFIKA-KAMIEN na main (opisy-jednostek.md, zrzuty/).

Allowlista: rust-port/renderer/** (bez src-tauri), tools/web_compare, ten katalog runu. `gra/**` tylko do odczytu.

Kryteria końca: wszystkie jednostki zmienione w a3e12ef35 (11 wg rejestru F1041) przeportowane; kolory gracza działają;
testy renderera i sceny web_compare jednostek zielone względem webu z a3e12ef35 (bez obniżania progów); zrzuty web/Rust
obok siebie dla każdej jednostki; raport AutoBot ze statusem.

Model: Sonnet 5.6, effort HIGH (wszystkie role), bardzo szczegółowe opisy i zrzuty referencyjne. Praca w częściach
A (bazowe: wojownik, łucznik, oszczepnik, zwiadowca) i B (reszta).

## Uzupełnienie D1 (2026-12-30, zgoda orkiestratora)
RUNDA: 1/10. Allowlista dodatkowo: .github/scripts/web-pins.tsv (wyłącznie wiersz pinu a3e12ef35), .github/workflows/rust-renderer.yml (tylko to, czego wymagają sceny i pin), dyspozycje/autobot/runs/R-RUST-MODELE-KAMIEN-20261230/.
IZOLACJA: worktree tematu, gałąź claude-wip/d1-modele-kamien, baza 68d4d78ca921455de2336afb5902b250852baab0 (D1-54 scalone z wip, 71 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK. Mutacje cofaj przez kopię pliku.
D1-54 (baza) pilnuje wszystkich jednostek względem pinu 07d2fbd72: tests/unit_catalog.rs, fixtures/unit_catalog (gen.ts, build.mjs, README) i sceny unit_set_*. Dla jednostek zmienionych w a3e12ef35 przestaw dane i sceny na a3e12ef35; pozostałe jednostki zostają na 07d2fbd72 i bez zmian bajtowych. Żadna jednostka nie może wypaść z kontroli.
NAJPIERW: (a) tabela 11 jednostek (rejestr F1041 i git show a3e12ef35): funkcja weba z plik:linia, kto ją woła, odpowiednik w porcie; (b) przeczytaj opisy-jednostek.md i obejrzyj zrzuty z katalogu R-WEB-GRAFIKA-KAMIEN na a3e12ef35, a potem porównuj własne zrzuty web/Rust z bliska (model powiększony) dla każdej jednostki.
Kryterium dowodowe: test danych (geometria, macierze, materiały, kolory gracza) równy webowi z a3e12ef35 bez ręcznie przepisanych liczb; negatyw „stary model zamiast nowego” czerwony dla każdej jednostki. Zrzuty web/Rust obok siebie zapisz w dyspozycje/autobot/runs/R-RUST-MODELE-KAMIEN-20261230/zrzuty/.
Liczba elementów modelu nie może być uproszczona: 1:1 oznacza każdą część.
Bramki: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check, run.sh all medium i high, cargo +1.88 check, po zmianie src także src-tauri --features gpu3d i rust-port/client, node tools/check-web-compare-high.mjs, node tools/bramki-przed-push.mjs, git diff --check.
Reguła KOD-EN: komentarze i nazwy testów po angielsku. Bez push, merge, PR i deployu; gra/ tylko do odczytu; progi bez zmian.
Pliki robocze: /tmp/claude-0/s/218333677448/scratchpad/tmp-kamien, CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0, duże katalogi usuń po użyciu (4 rdzenie dzielone).

## DOPISEK RUNDY 2 (zgoda orkiestratora 2026-12-30, rozszerzenie allowlisty)
Runda 1: Operator BLOCK (commit 6411794c3, raport 10-operator-r1.md); Evaluator i Final Control jeszcze nie pracowali.
Allowlista rozszerzona o JEDNĄ asercję w src-tauri/src/gpu3d/runtime.rs (test large_map_draw_list_is_cached_and_frames_match): zakres partii 150..=600, z komentarzem po angielsku z powodem (jak w webie meshe jednostek są scalane; zmierzone 211 partii). Reszta pliku bez zmian.
Zadanie rundy: wprowadzić tę poprawkę, wpisać ją do raportu, powtórzyć bramki (w tym src-tauri --features gpu3d). Potem Evaluator i Final Control normalnie dla całego tematu.
Uwaga: CI na bazie ma czerwony map_flat (zloze_sol@16,7#1); naprawia go osobny temat, nie ten.

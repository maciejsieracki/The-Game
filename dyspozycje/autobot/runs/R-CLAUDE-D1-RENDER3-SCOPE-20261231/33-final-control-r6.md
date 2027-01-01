# FINAL CONTROL r6: R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
RUNDY: 6/10

## Zarzuty
Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA. defenseNeeded = false.

## Stan i zakres (pomiar własny, świeży worktree na 90900388cd8b883307b2a27c21d9165fabb2fd8a)
- `git merge-base HEAD c519f10448675be0ef6efc1eb8738c4c7de50f7f` daje c519f10448675be0ef6efc1eb8738c4c7de50f7f, czyli bazę z dispatchu.
- `git diff --stat baza..HEAD`: verify-repin-render3-scope.mjs, repin-render3-scope.json i 17 plików katalogu runu. Całość mieści się w allowliście. Brak zmian w gra/, plikach .rs i .github.
- `git diff --check baza..HEAD`: rc 0.
- Dispatch w HEAD jest identyczny z 8bb18211bb; w historii 00-dispatch.md jest tylko ten commit, więc osobnych dopisków z kryteriami rund nie ma.

## Kryteria końca
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: dowód (plik:linia), czy błąd jest w strażniku, czy w komentarzach; poprawiona właściwa strona | Strażnik i manifest z bazy uruchomione na tym drzewie: rc 1, FAIL C3 L3 dla part_lod.rs i token_signs.rs. `grep -nE "smallPartLod\|small_part_lod" -r rust-port/renderer/src`: trafienia wyłącznie w komentarzach, gpu/part_lod.rs:1, :8, :25, :31 i gpu/token_signs.rs:174. Błąd był w strażniku (liczył komentarze). Poprawiony strażnik i manifest, komentarze bez zmian. | spełnione |
| K2: `node tools/verify-repin-render3-scope.mjs` kończy się kodem 0 | W src-tauri/frontend-v2: "OK (9 plików webu, 3 kotwic Rust)", rc 0, bez SKIP C2. | spełnione |
| K3: kontrola niewyłączona i nieosłabiona, negatyw czerwony | Mutacje na prawdziwych plikach (cofnięte): A `pub fn apply_small_part_lod` w core/merge_decor.rs: rc 1. B wywołanie `unit_batches_lod` w core/merge_decor.rs: rc 1. C wywołanie `city_batches_lod` w nowym src-tauri/src/zz_probe.rs: rc 1. D regres L1 (pixel_ratio_max 1.5 w map_style.rs): rc 1. E sam komentarz z nazwami: rc 0. `--self-test`: 30/30 mutacji zabitych, negatywy 6/6, rc 0. | spełnione |
| K4: przy zmianie komentarzy w rendererze brak zmian kodu, fmt i clippy zielone | Diff nie zawiera żadnego pliku rust-port, więc warunek nie zachodzi. Dodatkowo `cargo fmt --check` w rust-port/renderer: rc 0. Clippy nie uruchomiony (brak zmian .rs). | spełnione (nie dotyczy) |
| Bramka: `node tools/bramki-przed-push.mjs` (szybkie) | Po `npm ci` zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Czerwone: brak. Nie sprawdzono: brak. | spełnione |
| Bramka: `git diff --check` | rc 0. | spełnione |

Niezmierzone: treści raportów rund 1-6 (w tym zapisu dowodu K1 w raporcie operatora) nie czytałem, bo zakazuje tego zadanie. K1 oceniłem na kodzie i przez odtworzenie błędu; dowód plik:linia jest w tabeli wyżej. Bramki długie i tylko-CI (m.in. --pelne, gpu3d, msrv) nie były uruchamiane.

Reguła "web rozstrzyga": w pinie 07d2fbd72f LOD jest wołany w klatce (gra/src/main.ts:44291 i :44294). W Rust port istnieje (gpu/part_lod.rs:34, :140, :151), a odwołania produkcyjne to tylko re-eksport gpu.rs:128; wywołania są w rust-port/renderer/tests. Status L3 ODLOZONA odpowiada stanowi repo.

## Uwagi (bez poprawki przed integracją)
1. Kontrola podpięcia jest leksykalna i skanuje tylko wiringDirs; ograniczenia (makra, inne crate'y) są opisane w nagłówku strażnika.
2. Wpięcie w CI (dla D5, poza allowlistą): w .github/workflows/frontend-v2.yml, w katalogu src-tauri/frontend-v2, kroki `node tools/verify-repin-render3-scope.mjs` i `node tools/verify-repin-render3-scope.mjs --self-test`. Job musi mieć oba piny weba: 86d510c667268880414d693532ca012c9310589e i 9b019a7d89090c7491a4c2ad75278a7a60d42a90 (oba są w .github/scripts/web-pins.tsv dla frontend-v2). Bez nich tryb zwykły daje "C2 SKIP" z rc 0, a --self-test kończy się rc 2.
3. Podpięcie LOD małych części w klatce (L3) pozostaje do zrobienia poza tym tematem.

ZMIANY/COMMIT: stan 90900388cd8b883307b2a27c21d9165fabb2fd8a; Final Control nie commitował i nie zmieniał kodu (ten plik jest niezacommitowany).
TESTY: jak w tabeli.
BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora; osobno wpięcie w CI (D5).
DEPLOY/PUSH: NIE WYKONANO

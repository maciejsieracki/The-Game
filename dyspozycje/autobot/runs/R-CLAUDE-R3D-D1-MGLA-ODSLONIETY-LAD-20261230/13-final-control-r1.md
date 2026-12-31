# Final Control r1: R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230
GOAL: W stanie "cały ląd odkryty" i przy odsłoniętych rzekach klatka portu zgadza się z webem (ocean, rzeki, mgła) i pilnuje tego stała scena.

Wszystkie trzy zarzuty były zasadne. Ich poprawki są w d3bd32ae6 i zostały zweryfikowane. Uwagi na końcu nie wymagają kolejnej rundy.

## ZMIANY/COMMIT

- Stan: `d3bd32ae6f6087fa1553b272a2e574d42bd955b7` (`claude-wip/d1-mgla-lad`). Commity tematu: `981b6df81`, `9b11965c8`, `d3bd32ae6`.
- `git merge-base d3bd32ae6 cc01c6d46` daje `cc01c6d46`, czyli bazę z dispatchu.
- Zakres `cc01c6d46..d3bd32ae6` to 7 plików: `rust-renderer.yml`, `00-dispatch.md`, `tests/gpu_web_compare.rs`, `tests/gpu_web_compare/reveal.rs`, `web_compare/{README.md,entry.ts,run.sh}`. Wszystkie mieszczą się w allowliście.
- Nie ma zmian w `src/**`, `src-tauri`, `gra/` ani w progach (`compare.mjs`).
- FC nie zmieniał kodu i nie commitował. Sondy były w osobnym worktree, który usunąłem.

## Orzeczenia

**1. NAPRAW (zasadny, naprawione, brak dalszej pracy).**
- `ribbon_data` emituje teraz całą tablicę indeksów, a `checkRevealData` porównuje ją element po elemencie.
- Sonda: indeksy wstęgi `river:water#0` w `reveal_rivers` przesunięte o 2 przy tej samej liczbie (120 i 120).
  - Kod z d3bd32ae6: rc 1, `index 0 is web 20, Rust 22`.
  - Kod porównujący samą liczbę (`reveal.rs` i `entry.ts` z 9b11965c8), ta sama sonda: porównanie danych przeszło (`wrong: 0`). Scenę zatrzymało dopiero ROI.
- Bez sondy obie sceny przechodzą w medium i high z `wrong: 0` (408 i 120 indeksów).
- Sonda cofnięta.

**2. NAPRAW (zasadny, naprawione).**
- `run.sh --list-scenes` zwraca 68 scen.
- README ma "68" w wierszach 181, 432 i 1350, obie sceny są na liście (wiersz 189), sekcja "Fog reveal scenes" zaczyna się w wierszu 2176.
- Komentarz w yml:282 też mówi 68.
- `grep` po `66 scen` w `rust-port`, `.github`, `tools` i `src-tauri/src` nic nie zwraca.
- Tabele sekcji zgadzają się z moim pomiarem: metryki medium i high, negatywy 13/18, 2/18, 4/18, 13/18, 6/18, różnice 219, 1, 3, 8, 1, `no-plane` PASS na ROI, `ocean@*` MAE 6,0-6,7.

**3. NAPRAW (zasadny, naprawione).**
- Komentarz przy `check_reference` mówi, że asercje działają w kroku Rust w `run.sh`, a zwykłe `cargo test` je pomija.
- Zgadza się to z kodem: `run.sh:155` ustawia `WEB_COMPARE_SCENE` przed renderem webowym, a kroki `cargo test` w CI tej zmiennej nie ustawiają.

## Kryteria końca (pomiar na d3bd32ae6)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1. Sceny z ROI na oceanie, rzece i granicy mgły: medium i high rc 0, progi bez zmian | `WEB_COMPARE_SCENES="reveal_land reveal_rivers" run.sh`, medium i high (`WEB_COMPARE_QUALITY=high`): rc 0 i 0, 18/18 ROI PASS w każdej scenie. MAE całej klatki: medium 0,12 i 0,06, high 0,30 i 0,10. Najgorszy SSIM ROI: medium 0,9751, high 0,9635. `compare.mjs` poza diffem | spełnione |
| K2. Test danych bit w bit z webem | `revealInfo` w obu jakościach: teren 240 i 19, wstęgi 8, indeksy 408 i 120, `wrong: 0`. Porównywane: instancje terenu per heks, liczba siatek tła, kolor tła, obecność mgły sceny, tablice indeksów (patrz uwaga 1) | spełnione |
| K3. Negatywy czerwone | medium i high, identyczne wyniki. `REVEAL=off`: rc 1, ROI FAIL 13 i 2. `REVEAL=no-ocean`: rc 1, ROI FAIL 4. `NO_RIVERS=1`: rc 1, ROI FAIL 13 i 6. Z `REVEAL_DATA=1`: różnice 219 i 1, 3, 8 i 1. Dodatkowy `no-plane`: ROI PASS, dane czerwone (`backdrop meshes: web 5, Rust 4`) | spełnione |
| K4. Różnice naprawione w rendererze z pomiarem przed i po, a poza allowlistą opisane z miejscem | Brak różnic do naprawy: dane `wrong: 0`, ROI PASS, `src/**` bez zmian. Okno idzie tymi samymi funkcjami (`src-tauri/src/gpu3d/scene.rs:1175,1369,1500-1503,1529`), `reveal` przekazuje `render_payload.rs:366,435` (odczyt kodu) | spełnione (nic do naprawy) |
| K5. Dotychczasowe klatki bez zmian | 66 starych scen, baza `gpu_web_compare.rs` z cc01c6d46 kontra d3bd32ae6, medium i high: `rust.png`, `map.json`, `scene.json` i pozostałe pliki wyjściowe identyczne (sha256), 66/66 i 66/66. Żaden stary `scene.json` nie ma kluczy `reveal`, więc nowa gałąź `entry.ts` ich nie dotyczy. `run.sh` medium dla wszystkich 68 scen: 68/68 PASS | spełnione |
| Reguła przeciw samooszukiwaniu: w kadrze heksy nieznane i odsłonięte | `check_reference` przechodzi w obu scenach. Obejrzałem web, Rust i diff w medium i high | spełnione |
| KOD-EN i lista high | `i18n-kod-en` zielone. `node tools/check-web-compare-high.mjs`: rc 0, 68/68. Nowe sceny dopisane na końcu list | spełnione |

Dopisków rund do dispatchu nie ma.

Czego nie mierzyłem jako kryterium:
- NAJPIERW (a) i (b), czyli tabela web kontra port i pomiar PRZED. To treść raportów, których FC nie czyta.
- Natywne okno (zakaz uruchamiania) i CI na GitHubie.
- Pełny `run.sh` high dla 66 starych scen. Ich klatki Rust i wejścia są identyczne z bazą, w high renderowałem przez web tylko dwie nowe sceny.

## TESTY

- `cargo fmt --check`: rc 0.
- `cargo +1.100.1 clippy -D warnings`, bez cech i z `gpu`: rc 0.
- `cargo test --all-targets`: 854 passed, 0 failed, 2 ignored.
- `REQUIRE_GPU=1 cargo test --features gpu --test-threads=1`: 999 passed, 0 failed, 3 ignored.
- `cargo +1.88 check --all-targets`: rc 0.
- Pierwsze przebiegi testów gpu i MSRV przerwał brak pamięci we wspólnym cgroup. Powtórki przeszły.
- `actionlint`: rc 0 (bez shellcheck). `git diff --check`: rc 0.
- `bramki-przed-push.mjs` (szybkie, po `npm ci`): wszystkie zielone, w tym `frontend-v2-szybkie`. Jedyne "NIE SPRAWDZONO" to bramkowy `actionlint` (brak shellcheck), więc skrypt zwraca rc 2 (NIEPELNY).
- Pominięte: `src-tauri --features gpu3d` i testy `rust-port/client`, bo `src/**` się nie zmienił.

## Uwagi (bez wymogu poprawki przed integracją)

1. **Dekor lasu i pustyni nie jest w `revealData`.** Ocenia go tylko klatka i ROI.
   - Sonda: `forest_batches` i `desert_batches` z `None` zamiast `Some(fog)`.
   - `reveal_rivers` to łapie (3 ROI FAIL). `reveal_land` przechodzi (MAE 0,73 zamiast 0,12).
   - Te same funkcje i ta sama ścieżka mgły są więc pilnowane przez `reveal_rivers`. W `reveal_land` przygaszenia dekoru na odkrytym lądzie nic nie ocenia. Można to dołożyć w osobnym temacie.
2. **Integracja będzie miała konflikty.** `git merge-tree` z `origin/rust-port-wip/civ3-claude-20261220` (8634842ed) zgłasza konflikty w `rust-renderer.yml`, `gpu_web_compare.rs`, `README.md` i `run.sh`. Wip ma już 74 sceny, więc po scaleniu będzie ich 76. Liczbę "68" (README 3 razy, yml 2 razy) trzeba wtedy poprawić i ponowić bramki na scalonym stanie.
3. Raporty `10`-`13` w katalogu runu są nieśledzone i nie ma ich w commicie.

## BLOKADY

Brak.

## RUNDY

1/10.

## NASTĘPNY KROK

Integracja przez orkiestratora: rozwiązać konflikty (dopisać sceny na końcu list), poprawić liczbę scen, ponowić bramki.

## DEPLOY/PUSH: NIE WYKONANO

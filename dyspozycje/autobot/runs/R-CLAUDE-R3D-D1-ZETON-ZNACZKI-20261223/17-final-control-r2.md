# FINAL CONTROL runda 2: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.
ZMIANY/COMMIT: oceniany stan dc9ace25e1920fad1b9d3f92adaa8b397a012678 (świeży worktree, usunięty po pracy). Final Control nic nie zmienił ani nie commitował.

## Zakres

- `git merge-base 9a61c77d HEAD` = 9a61c77d216502cf71d0fcac2eff4284156df3c3, czyli baza rundy 2.
- Runda 2 zmienia 6 plików: rust-renderer.yml, 00-dispatch.md, tests/gpu_web_compare.rs, tests/token_signs_web.rs, web_compare/README.md i run.sh. Kod `src/` w rundzie 2 bez zmian.
- Cały temat względem c9aae11a (wip bez tematu): 27 plików, wszystkie w allowliście; nic w `src/view/**`, `src/improvements/**`, `gra/`, `src-tauri/` ani w silniku. `compare.mjs` (progi) bez zmian.

## Rozstrzygnięcie zarzutów

1. **NAPRAW, wykonane w dc9ace25, nic nie zostało.** Zarzut był prawdziwy. Własny pomiar `WEB_COMPARE_DROP_LABEL=stars:` daje rc=1 w obu jakościach:

   | scena | jakość | commander:311 | commander:314 | owner:313 |
   |---|---|---|---|---|
   | general_ring | medium | 0,7870 FAIL | 0,8356 FAIL | 0,9975 PASS |
   | general_ring | high | 0,7838 FAIL | 0,8049 FAIL | 0,9979 PASS |
   | general_ring_far | medium | 0,8449 FAIL | 0,8861 FAIL | 0,9597 PASS |
   | general_ring_far | high | 0,7492 FAIL | 0,8547 FAIL | 0,9880 PASS |

   README (wstęp negatywów, wiersz „no `stars:`”, akapit „What the image does not catch”) i komentarz run.sh podają teraz dokładnie ten stan. Uściślenie z odpowiedzi też się zgadza: gwiazdka 313 zmienia w prostokącie `owner:313` 0, 4, 2 i 8 pikseli (medium bliska i daleka, high bliska i daleka), czyli 2-8 px w 3 z 4 przebiegów, a ROI przechodzi.
2. **NAPRAW, wykonane w dc9ace25, nic nie zostało.** `WEB_COMPARE_WRONG_SIGNS=1`, token_signs, forge:305: medium SSIM 0,8907, high 0,8915. To najwyższe wartości spośród czterech ROI Kuźni. README podaje 0.891 / 0.892. W medium MAE 14,62 i BAD% 17,22 także przekraczają progi, zgodnie z opisem.

DO DECYZJI CZŁOWIEKA: brak.

## Kryteria końca

Polecenia z `rust-port/renderer`, pomiar na dc9ace25.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Pięć znaków rysowanych ze stanu MapUnitRenderer; test liczbowy czerwienieje po mutacji | Kod: `unit_sign_batches` i `general_ring_batches` w `src/gpu/token_signs.rs` czytają `MapUnitRenderer`. Stałe testu porównane z kodem pinu przez `git show`. `cargo test --features gpu --test token_signs_web`: zielony; 9 z 9 mutacji daje rc=101 (rozstaw gwiazdek, kolor gwiazdki, wysokość gwiazdy dowódcy, kolor odznaki, zamiana Koszary/Kuźnia, brak medalionu, rysowanie ukrytych, minimum px obwódki, krycie obwódki) | spełnione |
| 2. Warunki brzegowe jak w webie | Testy token_signs_web, wszystkie zielone: poziom 0 i liczba gwiazdek 1-3, wszystkie 64 układy poziomów, własny i obcy właściciel, generał z sąsiadami, szerokość obwódki dla 5 odległości, jednostka ukryta i mgła. Mutacje „ukryte” i „minimum px” czerwienią | spełnione |
| 3. Sceny z ROI na każdy znak, PASS w medium i high, progi bez zmian, lista high CI | `run.sh` all medium i high: rc=0. token_signs 28 ROI, najniższy SSIM 0,9682 / 0,9614; general_ring 42 ROI, 0,9682 / 0,9204; general_ring_far 42 ROI, 0,9679 / 0,9431. `git diff` compare.mjs pusty. Trzy sceny są na końcu listy high w yml | spełnione |
| 4. Negatywy: brak każdego znaku i zły poziom czerwienią ROI; jawnie, czego obraz nie wykrywa | 16 przebiegów (6 rodzajów znaku, DROP_OBJECT i WRONG_SIGNS, dwie jakości), każdy rc=1 z ROI. Zakresy SSIM i liczby ROI zgodne z tabelą README. Nie wykrywa: gwiazda dowódcy 311 w general_ring_far high, gwiazdka 313, pojedyncze krawędzie obwódki; README mówi to wprost, a pilnuje ich checkSigns i token_signs_web | spełnione |
| 5. Dotychczasowe sceny identyczne bajtowo albo bliżej weba | `cmp` klatek Rust z c9aae11a (wip bez tematu) i dc9ace25: 43 sceny × 2 jakości, 86 z 86 identycznych | spełnione |
| R2-1. Trzy sceny z checkDrawOrder | medium i high tak samo: webOnly 0, wrong 0; obiekty 50 / 29 / 42, pary 204 / 98 / 162, ambiguous 4 / 2 / 2, zgodnie z README, gdzie są opisane. Punkty sortowania odznak, medalionu i obwódki przypięte w token_signs_web | spełnione |
| R2-2. Negatywy z ROI; usuwające z webOnlyAllowed, pozostałe z pełną kontrolą | DROP_OBJECT i DROP_LABEL mają `webOnlyAllowed` (DROP_OBJECT: webOnly 4 / 2 / 2). WRONG_SIGNS nie ma go i daje webOnly 0, wrong 0. Wszystkie FAIL z ROI | spełnione |
| R2-3. README, yml, nagłówki testu i run.sh zgodne ze stanem, 46 scen | `--list-scenes` i lista high: po 46 scen. `git grep "43 scen"` w rendererze i yml: brak trafień. Metryki trzech scen, zakresy negatywów i tabela kolejności zgodne z pomiarem | spełnione |
| R2-4. Bez regresji | all medium rc=0 i all high rc=0, po 46 scen, webOnly 0 i wrong 0 w każdej; check-reference.sh rc=0; komplet bramek niżej; `src-tauri` `cargo test --locked --features gpu3d --lib`: 186 zdanych, 0 błędów, 3 pominięte (ignored) | spełnione |

### Kryterium niezmierzone

- **6 (raport wymienia podpięcia w oknie i braki w DTO).** Dotyczy treści raportu, a zlecenie zabrania czytania katalogu raportów, więc nie orzekam o nim. Stan kodu sprawdzony niezależnie:
  - `src-tauri` nie woła `unit_sign_batches`, `general_ring_batches`, `apply_general_ring_lod` ani `set_owner_emblem_resolver`; rysuje tylko `unit_plate_batches` (`src-tauri/src/gpu3d/scene.rs:1102`). Znaki nie są więc jeszcze widoczne w oknie gry; podpięcie jest poza zakresem tematu (poz. 27, dział D3).
  - Pola poziomów, `is_general` i `has_commander` są w `UnitViewDto` i `StackVitalsDto`; `civ_id`, `is_city_state` i `is_barbarian` są w DTO właściciela (`rust-port/view-model/src/owners.rs`). Kompletności danych wypełnianych przez sesję nie badałem.

TESTY:
- `cargo fmt --all -- --check` rc=0; `cargo clippy --locked --all-targets -- -D warnings` rc=0, także z `--features gpu`.
- `cargo test --locked --all-targets`: 840 zdanych, 0 błędów, 2 pominięte (ignored).
- To samo z `--features gpu -- --test-threads=1`: 970 zdanych, 0 błędów, 3 pominięte (ignored), brak komunikatu SKIPPED.
- actionlint rust-renderer.yml rc=0; `git diff --check` czysty.
- Aplikacji Tauri nie uruchamiano.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

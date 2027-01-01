# FINAL CONTROL r2: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: Faza rozstawiania wygląda w porcie jak w webie (pin 07d2fbd72) i pilnuje tego stała kontrola.
ZMIANY/COMMIT: stan oceniony 2d5585c78f6270501f0453768e8a6a26e02304c0 (gałąź claude-wip/d1-bitwa-rozstaw). FC nie zmieniał kodu i nie commitował.
RUNDY: 2/10
DEPLOY/PUSH: NIE WYKONANO

## Zarzut 1: NAPRAW (zasadny, naprawa już wykonana i sprawdzona; nic nie zostaje)

- W pinie `07d2fbd72` linia 16846 pliku `gra/src/battle/battleScene.ts` to `private _refreshDeployGhostsAt(col: number, row: number): void {`.
- `rust-port/renderer/tools/web_compare/README.md:3149` ma teraz `:16846`.
- Commit `ed4aab647c` zmienia jedną linię w jednym pliku. `git diff --check` rc 0, `node tools/check-web-compare-high.mjs` rc 0.
- Pozostałe numery w tym akapicie zgadzają się z pinem: 12462, 16750, 18876.
- Odpowiedź PRZYJMUJĘ jest prawdziwa we wszystkich tezach.

## Zakres i baza

- `git merge-base 57f90fa57b 2d5585c78f` = `57f90fa57b` (baza z dispatchu jest przodkiem).
- Gałąź ma dwa scalenia: wip `500b84059c` i D1-69 `1b23de88aa` (oba są dziś w wip).
- Pliki własne tematu: `rust-renderer.yml`, katalog runu, `renderer/src/gpu.rs`, `src/gpu/battle.rs`, `src/gpu/objects.rs`, `renderer/tests/**`, `tools/web_compare/**`. Wszystko w allowliście. `list_cache.rs`, `compare.mjs`, `gra/`, engine, view-model i client bez zmian tematu.
- Próbne `git merge-tree` z bieżącym wip (`b82ed483fa`): rc 0.

## Kryteria końca (pomiar na 2d5585c78f)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a. Sceny rozstawiania, `run.sh` medium i high rc 0, progi bez zmian | `run.sh` z `WEB_COMPARE_SCENES` = wszystkie 27 scen `battle_*`, medium i high: rc 0 i rc 0. 5 scen `battle_deploy*`: medium klatka MAE 0.41-0.50, SSIM 0.9952-0.9955; high MAE 0.13-0.17, SSIM 0.9961-0.9969; ROI 30/36/36/41/36, 0 nieudanych. `compare.mjs` nie ma zmian tematu. | spełnione |
| K1b. ROI na każdy element rozstawiania, czerwienieje po usunięciu | `WEB_COMPARE_DROP_LABEL` dla każdego rodzaju, 5 scen, medium i high. Czerwone pod własnym usunięciem: wszystkie ROI stref (`zone-light`, `zone-tiles`, `zone-enemy-dark`, `zone-enemy-grey`), 3 linii, `ring@`, `ghost-disc`, `ghost-ring`, `ghost-anchor`, każdej krawędzi `outline`, `unit@`, `bars@`, `flag@`. SSIM całej klatki przy usunięciu stref, linii, pierścieni, duchów i obrysów to co najmniej 0.96 (próg 0.9). | spełnione |
| K1c. Dosłownie „każdy ROI” (także dziedziczone ROI tła planszy) | Ten sam pomiar: 176 ze 179 ROI w każdej jakości. Nie czerwienieją w `battle_deploy_drag`: `tile-plains` (SSIM 0.9939 → 0.9292, MAE 6.31, w progu), `grass` (0.9972 → 0.9561), `pebble` (0.9963 → 0.9964, usunięcie praktycznie nic w nim nie zmienia). | niespełnione dla 3/179 (uwaga N1) |
| K2. Test danych: położenie, kolor, kolejność rysowania | Strona porównuje obiekty (typ, kolor, opacity, depthWrite, kreski, lineDistance, macierz) i kolejność: 10/10 przebiegów (5 scen, 2 jakości) `webOnly 0, wrong 0, ambiguous 0`. Testy `battle3d_deploy_lines` 3/3. | spełnione |
| K3. Negatywy czerwone: brak elementu, zły kolor, złe położenie | `WEB_COMPARE_BATTLE=ghost-colour, ghost-shift, zone-shift, edge-swap, dash-solid`: czerwone ROI w każdej scenie, której dotyczą, medium i high. Z `WEB_COMPARE_BATTLE_DATA=1` (medium) porównanie danych w stronie pada 17/17 (12 usunięć, 5 trybów). | spełnione |
| K4. Różnice naprawione w rendererze, pomiar przed i po | Mutacja: usunięte `out.extend(battle_line_batches(field))` (osobny worktree). Przed: 4 sceny z duchem czerwone, po 4 krawędzie ROI, SSIM medium 0.64-0.88, high 0.64-0.89; kolejność w stronie `webOnly 1`; cała klatka PASS; `battle_deploy` bez ducha przechodzi. Po: te same sceny rc 0, `webOnly 0`. Zgodne z tezą README. | spełnione |
| K5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Klatki Rust, 124 sceny × medium i high, `cmp`: 376 plików PNG identycznych, 0 różnych, 0 brakujących. Baza: `1b23de88aa` (stan scalonych rodziców bez D1-70). | spełnione |
| GOAL: stała kontrola | CI: krok medium ma `WEB_COMPARE_SCENES: all`, krok high ma 5 nowych scen; `check-web-compare-high`: 129/129, 0 wyjątków, rc 0. | spełnione |

Nie do zmierzenia: żadne z kryteriów 1-5. Uwaga do K5: wobec bazy z dispatchu `57f90fa57b` nie porównywałem, bo gałąź zawiera scalone D1-67, 68 i 69.

Klatki obejrzane (high, web obok Rust): `battle_deploy_drag`, `battle_deploy_hover`, `battle_deploy_blocked`. Pierścienie, krążki, obrysy, kotwica i linie wyglądają tak samo.

## Uwagi (bez poprawki przed integracją)

- **N1 (K1c).** Trzy ROI tła w `battle_deploy_drag` nic tam nie pilnują. Pochodzą ze wspólnego generatora `rois()`, nie z `deploy_rois`. To cecha sprzed tematu: w `battle_units_move` i `battle_shots` `grass` i `pebble` też zostają zielone po usunięciu (SSIM 0.9626 i 0.9922, medium). Każdy z tych rodzajów ma scenę referencyjną w tabeli README. Propozycja: osobny wpis w rejestrze o martwych ROI tła w scenach bitwy. Podobnie pojedyncze paski w `bars@` (np. `hp` jednostki 13) nie zawsze czerwienią ROI, choć usunięcie `frame@` czerwieni go zawsze.
- **N2.** Okno gry nadal nie uruchamia fazy rozstawiania (README, akapit „Window”). Jest to zapisane w `ZADANIA-DZIALOW.md` (pozycje 100 i 84 o rozstawianiu), poza allowlistą tematu. Ramki grup należą do D1-71.

## TESTY

| bramka | wynik |
|---|---|
| `cargo test -- --test-threads=1` (renderer) | 878 ok, 0 błędów, 2 ignorowane |
| `cargo test --features gpu -- --test-threads=1` | 1036 ok, 0 błędów, 3 ignorowane |
| `cargo +1.100.1 clippy --all-targets -D warnings`, bez cech i z `gpu` | rc 0, rc 0 |
| `cargo fmt --check` | rc 0 |
| `cargo +1.88 check --all-targets --features gpu` | rc 0 |
| src-tauri `clippy --features gpu3d -D warnings`; `test --features gpu3d --lib` | rc 0; 486 ok, 14 ignorowanych |
| rust-port/client `cargo test` | 305 ok, 0 błędów |
| `actionlint` (`rust-renderer.yml`) | rc 0 |
| `i18n` `check-new-code-en` (tryb error) | 0 trafień, 3 ostrzeżenia (słowo „BITW” z ID tematu) |
| `node --test tools/web-compare-pin.test.mjs` | 3/3 |
| `node tools/check-web-compare-high.mjs` | rc 0 |
| `git diff --check` | rc 0 |

Pominięte: `run.sh` dla 102 scen spoza bitwy. Ich klatki Rust są bajtowo identyczne z bazą, a temat nie zmienia strony web dla tych scen (`entry.ts`, `compare.mjs`, `render-web.mjs` bez zmian). Do kompilacji src-tauri użyłem zastępczego `frontend-v2/dist/index.html` w jednorazowym worktree. Aplikacji natywnej nie uruchamiałem.

Worktree FC (`fc-WA-ROZSTAWIANIE-20270101-r2` oraz pomocnicze `-base` i `-mut`) i katalogi cargo usunięte.

BLOKADY: brak.
NASTĘPNY KROK: integracja przez orkiestratora; opcjonalnie wpis w rejestrze z uwagi N1.

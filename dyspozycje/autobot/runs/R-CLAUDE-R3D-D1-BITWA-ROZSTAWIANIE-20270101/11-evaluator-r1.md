# Evaluator r1: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101 (D1 poz. 70)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.
Oceniany commit: `7bb2010a3f7df3d751ceb7cfff35f2a96a849e3f`, baza `57f90fa57`, pin web `07d2fbd72`.

## Werdykt

Wszystkie kryteria końca 1-5 potwierdziłem własnym pomiarem w świeżym worktree. Kodu nie poprawiałem. Jedno drobne ustalenie dotyczy wyłącznie dokumentacji (liczby w README web_compare).

## Zakres diffu

12 plików: `00-dispatch.md`, `.github/workflows/rust-renderer.yml`, `rust-port/renderer/{src,tests,tools/web_compare}`. Wszystko w allowliście; `list_cache.rs`, `gra/`, engine, client i `src-tauri` bez zmian. W workflow i listach scen nowe nazwy są dopisane na końcu. Progi bez zmian. `git diff --check` czysty.

Porównałem z pinem: `_buildDeployZone` (`battleScene.ts:12462`), `_appendDeployCellOutline` (`:16160`), `_refreshDeployGhosts` / `_refreshDeployGhostsAt` (`:16750`, `:16847`), `_addSelectionRing` (`:18876`) i `deployGhosts.renderOrder = 500`. Nie znalazłem elementu 3D fazy rozstawiania pominiętego poza ramkami i numerami grup (poz. 71).

## Kryteria końca

| nr | kryterium | mój wynik |
|---|---|---|
| 1 | sceny z ROI, medium i high, rc 0 | `run.sh all` medium rc 0, 120/120 PASS; high rc 0, 120/120 PASS. ROI w scenach deploy: 30 / 36 / 36 / 41 / 36 |
| 1 | każdy ROI czerwienieje po usunięciu części | Usunąłem każdą część w każdej z 5 scen (także 7 części strefy w hover, blocked, drag i def, czego Operator nie pokazał): 50 przebiegów medium i 50 high, każdy ROI usuniętej części FAIL, zero pominięć |
| 2 | dane: położenie, kolor, kolejność | obiekty i kolejność rysowania zgodne: `webOnly: 0`, `wrong: 0`. `rustOnly` 2397-2509 to obcinanie do kadru po stronie weba (`draw_order.ts:13-14`) |
| 3 | negatywy czerwone | `WEB_COMPARE_BATTLE_DATA=1` medium: `zone-shift`, `edge-swap`, `ghost-colour`, `ghost-shift`, `dash-solid` (11 przebiegów) padają w porównaniu danych i w ROI |
| 4 | pomiar przed i po | Stary renderer (src z bazy) na końcowych ROI: `battle_deploy` PASS i klatka identyczna z nową; 4 sceny z duchami: cała klatka PASS, wszystkie krawędzie obrysów FAIL (SSIM 0,636-0,879), klatki bajtowo równe negatywowi `outline`. Po zmianie PASS |
| 5 | dotychczasowe klatki identyczne z bazą | 115/115 medium i 115/115 high identyczne (`cmp`) |

Klatki `battle_deploy_drag`, `_hover` i `_def` (web i Rust) obejrzałem: strefy, pierścienie, duchy i obrysy pokrywają się.

Zapasy ROI: medium `zone-line-red` 0,918 i `outline@4/edge0` (drag) 0,911, high co najmniej 0,944. Zgadza się z raportem Operatora.

## TESTY

- renderer `cargo test`: 874 passed, 0 failed, 2 ignored; `--features gpu --test-threads=1`: 1031 passed, 0 failed, 3 ignored. Zgodne z Operatorem.
- `cargo +1.100.1 fmt --check`, clippy `-D warnings` (bez i z `gpu`), `cargo +1.88 check` (bez i z `gpu`): rc 0.
- `src-tauri --features gpu3d`: clippy `-D warnings` rc 0, `cargo test --lib battle` 83 passed, 4 ignored.
- `actionlint` (rust-renderer.yml), `check-web-compare-high` (120/120) z testami, `web-compare-pin`, `cargo-locked-check`, `ignorowane-testy --straznik`, `rust-testy-po-lint`, `rust-lint-coverage`, `msrv-spojnosc`: rc 0. `check-new-code-en`: 0 trafień (3 ostrzeżenia, nie blokują).

Uwagi do metody: testy renderera, przebieg high i negatywy budowałem z `opt-level=2` (debug assertions włączone), żeby skrócić czas. Klatki high z tego buildu są identyczne z debugową bazą. Medium `run.sh` był zwykłym buildem debug.

Nie uruchamiałem: pełnego `src-tauri test --lib` (tylko filtr `battle`), `rust-port/client cargo test` (klient bierze renderer bez `gpu`, a zmieniony kod jest w całości za `#[cfg(feature = "gpu")]`), testu frontendu. Czerwony `perf-report-pl-en.test.mjs:72` opisany przez Operatora jest spoza tematu: diff nie dotyka `src-tauri`, a dziś `pl-PL` daje „1.01.2027” wobec `\d{2}`.

## Ustalenia

1. `rust-port/renderer/tools/web_compare/README.md:3044` (drobne, tylko dokumentacja): „every edge ROI (SSIM 0.60–0.87)” to liczby sprzed przesunięcia ROI. Na zacommitowanych ROI stary renderer daje 0,64-0,88 (medium 0,636-0,879). Poprawka: wpisać aktualny zakres; kodu i scen nie trzeba ruszać.

## Obserwacje (bez żądania poprawki)

- Kolor obrysu łapie głównie porównanie danych: w `_hover` przy `ghost-colour` ROI obrysu zostają zielone, czerwienieją dysk i pierścień. Porównanie danych działa w każdym zwykłym przebiegu.
- Zły kolor płaszczyzn strefy i złotej linii nie ma osobnego negatywu; chroni go porównanie kolorów obiektów.
- Złotego pierścienia jednostki w grupie (0xffd700) nie ma w żadnej scenie rozstawiania; należy do poz. 71.
- Okno gry nadal nie pokazuje tej fazy (`open_siege` zeruje `setup.deploy`, `src-tauri/src/gpu3d/battle.rs:203`; brak wyboru jednostek). To poza allowlistą i wymaga osobnego tematu w rejestrze D1/okna, inaczej gracz nie zobaczy efektu.

## ZMIANY/COMMIT
Brak zmian w kodzie i brak commitów. Jedyny nowy plik to ten raport. Worktree oceny i katalogi robocze oraz `.target` usunięte.

## BLOKADY
Brak.

## RUNDY
1/10.

## NASTĘPNY KROK
Obrona: poprawka liczby w README (ustalenie 1), potem Final Control.

## DEPLOY/PUSH: NIE WYKONANO

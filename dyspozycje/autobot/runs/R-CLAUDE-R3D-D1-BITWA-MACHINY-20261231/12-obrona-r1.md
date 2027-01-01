STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231
GOAL: Taran w uderzeniu i katapulta z głazem w locie w ustalonych chwilach wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — grot taranu 15 był pusty w obu scenach. Poprawka w `rust-port/renderer/tests/gpu_web_compare/battle_machines.rs`: tarany w `(38,76)` i `(38,77)` (:28-29), nowa kamera `-1800`, `KeyD` 28, `KeyS` 8 (:50-52). Dodane asercje: taran bez części `head@` (:135) i katapulta bez `arm@` (:145) wywracają test. `DROP_LABEL=head@11` i `head@15` dają FAIL w każdej scenie, w medium i high (8 przebiegów, SSIM tego ROI 0.33-0.48).
2. PRZYJMUJĘ — `stone@12` i jego cień były puste w `recoil`. Start głazu 12 to teraz 64 ms (:36), postęp w `recoil` 0.87 zamiast 0.96. `DROP_LABEL=stone@12/13/14` i `arm@12/13/14` dają FAIL w każdej scenie osobno, w medium i high (24 przebiegi).
3. PRZYJMUJĘ — twierdzenia były niezgodne z pomiarem. Głaz 13 ma teraz ROI cienia w obu scenach (było 39 ROI z cieniami 12 i 14, jest 41 z cieniami 12, 13 i 14). Cień poza kadrem nie jest już pomijany po cichu, tylko wywraca test (:204). README (sekcja "Siege machines in motion") i `10-operator-r1.md` opisują zmierzony stan, z negatywami dla każdej sceny, w tym `head@`.
4. PRZYJMUJĘ — tabela w `10-operator-r1.md` (wiersze 13-15) ma teraz strzał katapulty w jednostki (`_doRangedAttack` :9179, `projectileKind` :1661 daje `arrow`; port `Shot`, `playback.rs:958`, silnik `siege_tactics_loop.rs:5757`), wypad wręcz (`_doMeleeAttack` :9096; `Melee`, :815 i :3597) i marsz (`_doMove` :8685; `Move`, :914 i :3317). Te trzy ruchy nie mają w tym temacie sceny z machinami.

## Uwaga do oceny

- Tarany na obrazie stoją w kolumnie 38, a gra atakuje bramę z kolumny 39 (`_siegeRamTowerStep`, `battleScene.ts:8027-8028`). Z kolumny 39 taran 15 wsuwa grot w bramę. Przeszukałem kółko i przesunięcie kamery (przybliżony raster głębi na CPU, nie obraz GPU) i nie znalazłem położenia z oboma grotami w obu scenach. Obie strony (web i Rust) dostają te same kafle i wołają `_attackGate` / `Ram`.
- Położenia z gry `(39,76)` i `(39,77)` porównuje nadal tylko test danych `battle_machines_web` (`battle_machines_gen.mjs:184`), bez obrazu.
- Renderer (`rust-port/renderer/src`) bez zmian. Różnic web / Rust nie znalazłem.

## Pomiary po poprawce

| scena (masked MAE / BAD% / SSIM) | medium | high | najgorszy SSIM ROI machiny (medium / high) |
|---|---|---|---|
| `battle_machines_strike` | 0.30 / 0.03 / 0.9909 | 0.14 / 0.03 / 0.9945 | 0.968 / 0.970 |
| `battle_machines_recoil` | 0.30 / 0.03 / 0.9908 | 0.14 / 0.03 / 0.9945 | 0.968 / 0.970 |

Ruch po obu stronach (high, piksele ponad 48 między strike a recoil, web / Rust): taran 11 2288 / 2296, taran 15 1834 / 1839, głaz 13 25488 / 25478, cała klatka 43176 / 43178; obrońca i ramię katapulty 0 / 0. Klatki i wycinki taranów obejrzałem, zestawienia w `dowody/` są wygenerowane na nowo.

## ZMIANY/COMMIT

- `28ade1d5eff0781c6ceb3689a942b078f0a89982`: `tests/gpu_web_compare/battle_machines.rs`, `tools/web_compare/README.md`.
- Osobny commit po nim: `10-operator-r1.md`, `dowody/*.png`, ten raport.
- `11-evaluator-r1.md` zostaje nieśledzony.

## TESTY

PRZED (commit 0cabb4a79, high): obie sceny PASS, ale po usunięciu części `head@15` w obu scenach i `stone@12` w `recoil` obraz GPU i raster CPU nie zmieniały się lub zmieniały o pojedyncze piksele (zgodnie z zarzutami 1 i 2).

PO:
- `run.sh all` medium i high: rc 0, 103/103 PASS, zero SKIPPED, progi bez zmian.
- Klatki Rusta 101 dotychczasowych scen: identyczne z bazą, medium 101/101, high 101/101 (SHA-256 bazy 68d0f354f z pomiaru Operatora).
- Negatywy: 44 przebiegi (11 negatywów x 2 sceny x medium i high), wszystkie rc 1, ramka PASS, ROI czerwone. `other-moment`, `ram-still` i `stone-still` czerwone w obu scenach. Z `WEB_COMPARE_BATTLE_DATA=1` czerwone porównanie danych (strike, medium, trzy tryby).
- `cargo test --locked --all-targets`: 872 passed, 0 failed, 2 ignored; z `--features gpu -- --test-threads=1`: 1023 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy -D warnings` (bez cech i z gpu), `fmt --check`, `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `check-web-compare-high.mjs` rc 0 (103/103); `actionlint` z shellcheck na `rust-renderer.yml` rc 0; `git diff --check` czysto.
- `bramki-przed-push.mjs`: 17 szybkich zielonych; `actionlint` w skrypcie NIE SPRAWDZONO (brak w PATH), uruchomiony osobno jak wyżej.
- `check-new-code-en.mjs --base 68d0f354f`: 0 trafień, 5 ostrzeżeń (identyfikator tematu w komentarzach).
- Po przebiegach zmieniły się jeszcze tylko komentarz w `battle_machines.rs` i tekst README (opis kolumny 38); po tym `fmt --check` i `check-new-code-en` czyste.

Nie uruchomione: src-tauri `--features gpu3d` i `rust-port/client` (`renderer/src` bez zmian), długie i tylko-CI bramki z planu. Natywnej aplikacji nie uruchamiałem.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ponowna ocena)
DEPLOY/PUSH: NIE WYKONANO

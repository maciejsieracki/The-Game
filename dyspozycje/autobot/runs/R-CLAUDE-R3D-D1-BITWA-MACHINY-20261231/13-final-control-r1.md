STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231
GOAL: Taran w uderzeniu i katapulta z głazem w locie w ustalonych chwilach wyglądają w porcie jak w webie i pilnuje tego stała kontrola.

## Werdykt

Wszystkie cztery zarzuty były zasadne i na stanie `a9c544409d` są naprawione. Kryteria końca 1-5 są spełnione w moim własnym pomiarze. Zostają uwagi, które nie wymagają kolejnej rundy (niżej). defenseNeeded = false.

## Zakres i stan

- Stan: `a9c544409d9a98ec8ede03a22cb4a55b9a191f87`, świeży worktree (po kontroli usunięty).
- `git merge-base 68d0f354f a9c544409d` = `68d0f354f3d3f621e5a2b37c0d7e3ea162c9a923` (baza z dispatchu).
- 17 plików, wszystkie w allowliście: `rust-renderer.yml`, `rust-port/renderer/tests/**`, `tools/web_compare/**`, katalog runu. `renderer/src`, `gra/`, engine, client, `src-tauri` i `compare.mjs` bez zmian.
- Sceny dopisane na końcu list (`SCENES`, `ROI_SCENES`, lista kroku high).
- `git diff --check`: rc 0.

## Zarzuty

Tezy zarzutów 1-3 sprawdziłem dodatkowo na stanie sprzed obrony (`0cabb4a795`).

| nr | orzeczenie | pomiar |
|---|---|---|
| 1 | NAPRAW (zasadny, naprawa wykonana) | Przed: `DROP_LABEL=head@15` daje PASS w strike i recoil, medium i high; zmienia 5 px (strike, 0 ponad 48) i 0 px (recoil). Po: `head@11` i `head@15` dają FAIL 8/8, SSIM 0.33-0.48. Asercje `battle_machines.rs:135` (head@) i `:145` (arm@) są. Oba groty widać na wycinkach web i Rust w obu scenach. |
| 2 | NAPRAW (zasadny, naprawa wykonana) | Przed: `DROP_LABEL=stone@12` w recoil daje PASS (medium i high), zmienia 0 px. Po: start 64 ms (`:36`), `stone@12/13/14` i `arm@12/13/14` dają FAIL 24/24 w każdej scenie osobno. |
| 3 | NAPRAW (zasadny, naprawa wykonana) | Przed: 39 ROI, brak `shadow:stone@13`. Po: 41 ROI z trzema cieniami, cień poza kadrem wywraca test (`:204`). Liczby z README zgadzają się z pomiarem: klatki, najgorsze ROI 0.968 / 0.970 (`arm@13`), różnice chwil 2288/2296, 1834/1839, 25488/25478, 0/0 i 44 negatywy. |
| 4 | NAPRAW (zasadny, naprawa wykonana) | Trzy wiersze dopisane. Linie web (:9179, :1661 daje `arrow`, :9096, :8685, :8795-8796), port (`playback.rs:958/815/914`, `dynamics.rs:142`) i silnik (`siege_tactics_loop.rs:5757/3597/3317/8127/8202`) zgadzają się. |

Żadnego zarzutu nie oddalam i żaden nie wymaga decyzji człowieka.

## Kryteria końca (dispatch; dopisków rund w nim nie ma)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Sceny w co najmniej dwóch chwilach taranu i strzału, ROI na taran, ramię i głaz; run.sh medium i high rc 0, progi bez zmian | `WEB_COMPARE_QUALITY=medium/high WEB_COMPARE_SCENES=all run.sh`: rc 0 / rc 0, 103/103 PASS w obu, 0 SKIPPED. `battle_machines_strike` / `_recoil`: medium 0.30/0.03/0.9909 i 0.9908, high 0.14/0.03/0.9945. 41 ROI na scenę, w tym `head@11/15`, `arm@12/13/14`, `stone@12/13/14` i cienie. Progi MAE 8 / BAD% 12 / SSIM 0.9, `compare.mjs` bez diffu. | spełnione |
| 2. Test danych: położenie i obrót części ruchomych zgodne z webem w kilku chwilach | `cargo test --locked --test battle_machines_web`: 3/3 PASS. `battle_machines_gen.mjs --check`: zgodne z pinem, rc 0. Dwa mutanty (`RAM_REACH` 0.2, `BOULDER_ARC` 3.4) czerwone, plik przywrócony z kopii. | spełnione |
| 3. Negatywy czerwone: inna chwila, brak ruchu, brak głazu | 11 negatywów x 2 sceny x medium i high: 44/44 rc 1, ramka PASS, ROI czerwone zgodnie z tabelą README (`other-moment`, `ram-still`, `stone-still`, `DROP_LABEL`). Z `WEB_COMPARE_BATTLE_DATA=1` (strike, medium) 3/3 padają na porównaniu danych w stronie. | spełnione |
| 4. Różnice naprawione w rendererze z pomiarem przed i po | `git diff 68d0f354f HEAD -- rust-port/renderer/src`: pusty. Nie znalazłem różnic do naprawy: sceny przechodzą, dane zgodne bit w bit, w ROI `head@`, `stone@` i `shadow:` 0-15 px ponad 48 między web a Rust (high). | spełnione (bezprzedmiotowe) |
| 5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | SHA-256 `rust.png` z osobnego worktree bazy i z HEAD: medium 101/101 identyczne, high 101/101 identyczne; nowe tylko dwie sceny machin. | spełnione |

Czego nie da się zmierzyć: części "pomiar przed i po" z kryterium 4, bo żadnej naprawy w rendererze nie było.

## TESTY (bramki dispatchu)

- `cargo test --locked --all-targets`: 872 passed, 0 failed, 2 ignored. Z `--features gpu -- --test-threads=1`: 1023 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy -D warnings` (bez cech i z gpu): rc 0. `cargo +1.88 check --all-targets --features gpu`: rc 0. `fmt --check` (renderer, engine_inputs): rc 0.
- `actionlint` z shellcheck: rc 0. `check-web-compare-high.mjs`: rc 0 (103/103).
- `bramki-przed-push.mjs`: 18 szybkich zielonych, 0 czerwonych (po `npm ci`, `node_modules` potem usunięte). Długich i tylko-CI ten skrypt nie uruchamiał.
- `src-tauri` i `rust-port/client`: nie uruchamiałem, dispatch wymaga ich po zmianie `src`, a `src` bez zmian.
- Natywnej aplikacji nie uruchamiałem. Katalogi `.target` i robocze usunięte.

## Uwagi (bez kolejnej rundy)

1. `.github/workflows/rust-renderer.yml:403-404`: komentarz ma liczby sprzed obrony ("0.13 / 0.9954 in high (medium 0.27 / 0.9927)"). Zmierzone: high 0.14 / 0.9945, medium 0.30 / 0.9909 (strike) i 0.9908 (recoil). Poprawić przy integracji, bo ten plik i tak ma konflikt.
2. Tabela w `10-operator-r1.md` nadal nie ma zaniku po śmierci (`_startFade` :9927, `_tickFades` :9344-9365), który dotyczy też taranu i katapulty. Nie należy to do kryteriów końca ani do zarzutu 4.
3. Sceny obrazowe stawiają tarany w kolumnie 38, a gra atakuje z 39. Obraz z kafla gry nie jest więc porównany, porównują go tylko dane. Jest to jawnie opisane w README, kodzie i raporcie Operatora. Twierdzenia, że żadne położenie kamery nie pokazało obu grotów z kolumny 39, nie sprawdzałem.
4. Integracja: próbne scalenie z `origin/rust-port-wip/civ3-claude-20261220` (`8a8d6d0ba0`) daje konflikty list w `rust-renderer.yml`, `gpu_web_compare.rs`, `README.md` i `run.sh`. Po scaleniu licznik w nazwie kroku to 106 scen (wip ma 104 i te 2). Gałąź poz. 65 ma ten sam `Order::Stone`, przy jej scalaniu musi zostać jedna kopia.

## ZMIANY/COMMIT

Kodu nie zmieniałem i nie commitowałem. Zapisałem tylko ten raport (niezacommitowany). W worktree tematu niezacommitowany jest też `11-evaluator-r1.md`; nie czytałem go.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (konflikty list i komentarz z uwagi 1), potem READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

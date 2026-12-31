# FINAL CONTROL r1: R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230

STATUS: PASS-WITH-NOTES (defenseNeeded=false, brak ustaleń do naprawy)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230
GOAL: Ruina każdego cudu wygląda na mapie portu jak w webie i pilnuje tego stała scena.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

## Orzeczenia per zarzut

1. NAPRAW: zarzut zasadny. Naprawa jest już w a1b3949bf i ją potwierdziłem, nic więcej do poprawy.
   - Stan przed naprawą (ruins.rs z 24ec95c3a plus mutacja `builders.rs:972` `mat(c, false)`), medium i high: czerwone tylko `banner:wyrocznia`, `banner:petra`, `accent:osada_aschaffenburg`, `accent:koloseum`, `accent:brama_narodow`. 14 z 19 cudów przechodziło. `KEEP_INTACT` czerwienił 16 cudów wyłącznie banerem.
   - Stan po naprawie: `ACCENTS` ma 18 cudów (wszystkie poza hamonga). `KEEP_BODY=all` daje w obu jakościach 20 z 56 czerwonych ROI (18 `accent:`, 2 `banner:`), hamonga zielona.
   - Mutacja `mat(c, false)` daje klatki identyczne bajtowo z `KEEP_BODY=all` (3 sceny, medium i high), więc negatyw odpowiada realnej wadzie renderera. Tę mutację czerwieni też `ruins_are_bit_identical_to_web` (1767 różnic).
   - Poprawne klatki są zielone, także `accent:palac_weiyang` i `accent:posag_peruna`. Progi bez zmian (`compare.mjs` poza diffem).
   - Hamonga: największe okno 8x8 w pudełku `ruin:hamonga` przy niezszarzonym korpusie ma MAE 4.05 (medium) i 3.85 (high) przy progu 8. Opis w README i w doc modułu jest zgodny z pomiarem.
   - README, `run.sh` i komentarz w `rust-renderer.yml` są zaktualizowane. Aktualizacji raportu Operatora nie sprawdzałem (katalogu raportów nie czytam).
2. NAPRAW: zarzut zasadny. Naprawa wykonana i potwierdzona: `tests/gpu_web_compare.rs:75-79` to sama lista `wonders*`, `:81-83` to osobny akapit z ID tego tematu.

## ZMIANY/COMMIT

- Baza 91c8e5ac489e48d5f99ebbeaef3ee4b87573635e; `git merge-base` baza a1b3949bf zwraca bazę.
- Commity: bc5c5f842 (dispatch), 24ec95c3a (sceny i test danych), a1b3949bf (Obrona r1).
- 14 plików: `.github/workflows/rust-renderer.yml`, `00-dispatch.md`, `rust-port/renderer/tests/**`, `rust-port/renderer/tools/web_compare/**`. Wszystko w allowliście; brak zmian w `src/`, `gra/`, engine, view-model, client.
- Nowe pozycje w `SCENES`, `ROI_SCENES` i liście high są dopisane na końcu.
- Niczego nie commitowałem. Mutacje robiłem tylko we własnym worktree i cofnąłem z kopii (`git status` czysty).

## Kryteria końca (stan a1b3949bf)

Dispatch nie ma dopisków rund; jest 5 kryteriów.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: najwyżej 3 nowe sceny, medium i high, rc 0, progi bez zmian, stan z silnika, ruiny wszystkich modeli | `run.sh` dla `wonder_ruins wonder_ruins_b wonder_ruins_c`, medium i high: rc 0 / rc 0. Ramka MAE/SSIM: medium 0.13-0.15 / 0.9847-0.9864, high 0.18-0.23 / 0.9909-0.9928; najgorszy SSIM ROI w high 0.9427 (`accent:koloseum`). `ruin` i `wonders[]` z `wonder_views_with_era` (assert w scenie). 7+6+6 = 19 cudów; test danych wymaga, by każdy był w dokładnie jednej scenie. Obejrzałem klatki web, Rust i negatywu w high | spełnione |
| K2: test danych geometrii, macierzy, kolorów i materiałów ruiny równych webowi z pinu, bez ręcznych liczb | `cargo test --test wonders_web_parity` zielony (w pełnym przebiegu), czerwony przy mutacji `mat(c,false)`. Regeneracja `build-web.sh` + `fixtures/wonder_ruins/build.mjs` z pinu daje `ruins.json` identyczny bajtowo (`cmp`) z commitowanym | spełnione |
| K3: ROI na każdy model i negatywy czerwone w obu jakościach: brak ruiny, cud cały, inny model | Binarka testu plus `compare.mjs` (to samo polecenie co w `run.sh`) wobec `web.png`. `DROP_LABEL=all`: 19/19 cudów czerwonych. `KEEP_INTACT=all`: 19/19 (`accent:` 18, `banner:` 16). `SWAP_LABEL=all=next`: 19/19. Identycznie w medium i high. Dodatkowo `KEEP_BODY=all`: 18/19 (bez hamonga) | spełnione |
| K4: różnice portu naprawione z pomiarem przed i po, różnice poza allowlistą opisane | Różnic nie znaleziono: test danych bit w bit zielony, sceny w progach, web szarzy tylko kolory (`wonderModels.ts:17-26`), `wonderIsRuin` (`main.ts:4199-4203`) zgodne z `wonder_is_ruin` silnika. Nie ma więc czego naprawiać ani mierzyć przed i po | spełnione (brak różnic) |
| K5: dotychczasowe 71 scen: klatki identyczne bajtowo z bazą, medium i high | Binarki testu z bazy 91c8e5ac i z a1b3949bf, 71 scen, sha256 `rust*.png`, `map.json`, `scene.json`: medium 221 linii, high 237 linii, `diff` pusty, po 71 `rust.png`, 0 błędów; high z `msaa samples=4` | spełnione |

Kryteria niemierzalne: brak.

## TESTY (bramki)

- `cargo test --locked -- --test-threads=1` (renderer): rc 0, 859 passed, 0 failed, 2 ignored.
- To samo z `--features gpu`: rc 0, 1003 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: bez cech i z `gpu` rc 0; `engine_inputs` rc 0.
- `cargo fmt --check` (renderer, `engine_inputs`, `rustfmt --check` nowych modułów): rc 0.
- `cargo +1.88 check --locked --all-targets` (bez cech i z `gpu`): rc 0.
- `run.sh` z `WEB_COMPARE_SCENES=all` na a1b3949bf: medium 74/74 PASS rc 0, high 74/74 PASS rc 0.
- `actionlint`, `git diff --check`, `check-web-compare-high.mjs` (74/74, 0 wyjątków) i jego testy, `check-new-code-en.mjs --mode error` (0 trafień, 2 ostrzeżenia nieblokujące na literałach z ID cudów), `cargo-locked-check`, `msrv-spojnosc`, `rust-lint-coverage`, `rust-testy-po-lint`, `web-compare-pin`, `web-compare-podsumowanie` i testy, testy `web-compare-lokalnie`: rc 0.
- Nie uruchamiałem: `src-tauri` i `rust-port/client` (dispatch wymaga ich po zmianie `src`, a `src` bez zmian), bramek `frontend-v2` z planu `bramki-przed-push` (planowane tylko przez zmianę pliku workflow; kodu frontendu temat nie rusza), `check-reference.sh`.

## Uwagi (bez poprawki przed integracją)

- Zapas części ROI `accent:` jest mały: `yerkapi` MAE 8.67 / 8.65 (okno 8x9 px), `koloseum` 8.81 / 9.91, `ziggurat` 9.25 / 9.02 przy progu 8. Klatki są deterministyczne i README to opisuje. CI nie uruchamia negatywów, więc po zmianie kamery, terenu lub rozmieszczenia scen te negatywy trzeba powtórzyć.
- Korpus hamonga pilnuje tylko test danych (scena pilnuje obecności, modelu i banera). Jest to opisane w README.
- Ruina jest dziś nieosiągalna w rozgrywce (era 7 ustawiona w scenie), tak samo w webie; README to mówi.

## BLOKADY

Brak.

## NASTĘPNY KROK

Integracja przez orkiestratora.

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZSTAWIANIE-20270101
GOAL: Faza rozstawiania wygląda w porcie jak w webie i pilnuje tego stała kontrola.
RUNDY: 1/10

# Final Control r1

## ZMIANY/COMMIT
- Stan końcowy `412c0f486092b0c325c0beb803885fcdf231a645`. Merge-base z bazą to `57f90fa57b876e9c80d4ec58cd8ce292977ac930`, zgodnie z dispatchem.
- Trzy commity: dispatch `2e67d8a5ed`, implementacja `7bb2010a3f`, README `412c0f4860`.
- 12 plików, wszystkie w allowliście: `rust-renderer.yml`, `00-dispatch.md`, `renderer/src/{gpu.rs,gpu/battle.rs,gpu/objects.rs}`, `renderer/tests/**`, `renderer/tools/web_compare/**`. `gra/`, `src-tauri`, engine, client i `gpu/list_cache.rs` nietknięte.
- Kodu nie poprawiałem i nie commitowałem.

## Zarzuty

**1. NAPRAW. Zarzut zasadny, poprawka jest już w `412c0f4860`, nic więcej do zrobienia.**

Pomiar własny: `src` z `57f90fa57` z testami i zacommitowanymi ROI z `412c0f486`.

| jakość | krawędzie czerwone | zakres SSIM | README teraz |
|---|---|---|---|
| medium | 16 z 16 (4 sceny po 4) | 0,636 do 0,879 | 0.64–0.88 |
| high | 16 z 16 | 0,644 do 0,887 | 0.64–0.89 |

- Dawne „0.60–0.87” było fałszywe. Obecne liczby są prawdziwe.
- Odpowiedź ma rację, że w high zakres 0,64-0,88 byłby za wąski (maksimum 0,887, `battle_deploy_blocked`, `outline@1/edge2`).
- Sąsiednie tezy tego akapitu też się zgadzają. Cała klatka ma PASS, czerwone są tylko ROI krawędzi, a strona dla `battle_deploy_hover` pada na kolejności rysowania z `webOnly: 1`.

## Kryteria końca (K1), pomiar na 412c0f486

Dispatch z `2e67d8a5ed` nie ma dopisków rund (jeden commit pliku). Kryteriów jest pięć.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1a. Sceny rozstawiania z ROI na każdy element, `run.sh` medium i high, rc 0, progi bez zmian | `run.sh` z 5 scenami `battle_deploy*`, medium i `WEB_COMPARE_QUALITY=high`: rc 0 i rc 0. ROI w scenach: 30, 36, 36, 41, 36, w tym części rozstawiania 7, 13, 13, 18, 13. Czerwonych 0. `compare.mjs` poza diffem, progi `maeMax 8, badPctMax 12, ssimMin 0.9` | spełnione |
| 1b. Każdy ROI czerwienieje po usunięciu mierzonej części | `WEB_COMPARE_DROP_LABEL` dla każdej części (strefy, 3 linie, każdy `ring@id`, `ghost-disc`, `ghost-ring`, `ghost-anchor`, `outline`), potem `compare.mjs` z czystą klatką web i tymi samymi ROI. W medium i high każdy ROI usuniętej części ma FAIL, żaden nie został zielony | spełnione |
| 2. Test danych: położenie, kolor i kolejność zgodne z webem | Strona w `run.sh` porównuje ustawienia, obiekty i kolejność rysowania: 5 scen razy 2 jakości, `webOnly 0, wrong 0`. `cargo test --features gpu --test battle3d_deploy_lines --test battle3d_field`: 3/3 i 5/5 | spełnione |
| 3. Negatywy czerwone: brak elementu, zły kolor, złe położenie | Obraz: 71 przypadków w medium i 71 w high (usunięcia, `ghost-colour`, `edge-swap`, `ghost-shift`, `zone-shift`, `dash-solid`), wszystkie rc 1 z czerwonym ROI rozstawiania. Dane (`WEB_COMPARE_BATTLE_DATA=1`, medium): 10/10 czerwonych w stronie, w tym kolor, położenie, przerywanie i brak obrysu, dysku i kotwicy | spełnione |
| 4. Różnice naprawione w rendererze, pomiar przed i po | Przed (stary `src`): 16/16 ROI krawędzi FAIL w każdej jakości, SSIM jak w tabeli wyżej, `webOnly 1`. Po: wszystkie PASS, SSIM krawędzi medium 0,911 do 0,999, high 0,951 do 1,000, `webOnly 0` | spełnione |
| 5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Binarki testu z bazy i z HEAD, 115 starych scen razy 2 jakości, SHA-256 plików wyjściowych: `rust.png` 230/230 identyczne, `map.json` 230/230, klatki `rust_lit`, `rust_dark`, `rust_before` identyczne. Bez błędów i pominięć GPU | spełnione |

Kryteriów niemierzalnych nie ma.

**Reguła przeciw samooszukiwaniu.** Przy usuwaniu cienkich i półprzezroczystych części cała klatka zwykle ma PASS (czerwieni ją tylko brak `zone-enemy-dark`, i nie w scenie `drag`). Wykrywają to ROI. Obejrzałem pary web i Rust dla `drag`, `hover`, `blocked` i `def`: dyski, pierścienie, kotwica, obrysy pełny i przerywany są w tych samych miejscach i kolorach.

## Uwagi (nie wymagają poprawki przed integracją)

- **Okno gry nie pokazuje fazy rozstawiania.** `open_siege` ustawia `setup.deploy = None`, a `src-tauri` nie wywołuje `handle_deploy_unit_pick` ani `update_deploy_placement_preview`. README to opisuje. Podpięcie leży poza allowlistą, więc potrzebuje osobnej pozycji, jeśli jeszcze jej nie ma.
- **Ramki grup i numery.** Sceny ich celowo nie mają. To zakres pozycji 71 SCENA-BITWA-ZNAKI.
- `battle_siege`: `scene.json` różni się od bazy o jedno pole, `battle.opts.deployPlayerSide: "atk"`. Klatki Rust są identyczne, a `run.sh battle_siege battle_field` ma PASS w medium i high.
- `rust-renderer.yml`: nazwa kroku high i komentarz nadal mówią „115 scenes”, a scen jest 120. Kosmetyka. Równoległe tematy i tak dopisują sceny.
- README web_compare: `_refreshDeployGhostsAt` podane jako `:16847`, w pinie jest `:16846`.

## TESTY
- K1: jak w tabeli.
- Dodatkowo: `git diff --check` czysto; `node tools/check-web-compare-high.mjs` rc 0 (120/120); `cargo +1.100.1 fmt --check` czysto; `cargo +1.100.1 clippy --features gpu --all-targets -- -D warnings` czysto; `check-new-code-en.mjs --base 57f90fa57` 0 trafień (3 ostrzeżenia nieblokujące).
- Pominięte, bo nie są kryteriami K1: pełny `run.sh all` przeciw webowi (stare sceny sprawdzone bajtowo po stronie Rust), pełny `cargo test` renderera, clippy bez cech, bramki `src-tauri` i `client`, `cargo +1.88 check`, `actionlint`, `bramki-przed-push.mjs`.

## BLOKADY
Brak.

## NASTĘPNY KROK
Integracja przez orkiestratora. Obrona w tej rundzie nie ma nic do naprawienia.

## DEPLOY/PUSH: NIE WYKONANO
Worktree Final Control i katalogi robocze usunięte.

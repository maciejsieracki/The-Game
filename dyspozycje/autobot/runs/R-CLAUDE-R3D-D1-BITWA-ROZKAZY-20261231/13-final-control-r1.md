# FINAL CONTROL r1 — R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231
GOAL: strzałki rozkazów w porcie mają ten sam kształt, kolor i kolejność rysowania co w webie i pilnuje tego stała kontrola.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

FC niczego nie poprawiał i nie commitował. Oceniany stan: 931570d21fd3173bcfec2d2f37cbaa62854f13b9 (świeży worktree `--detach`, usunięty po pracy).

- merge-base z bazą a26134d5affa8e49a1000907a136f173d960b1f2 = a26134d5af.
- Commity: 8b7e824894 (dispatch), d72c62e4ef, 931570d21f.
- 15 plików, wszystkie w allowliście (workflow, renderer/src, renderer/tests, tools/web_compare, katalog runu). `gra/` bez zmian, `compare.mjs` (progi) bez zmian.
- `git diff --check`: rc 0.

## Orzeczenia per zarzut

„ODDAL” znaczy tu: w ocenianym stanie nie zostaje nic do naprawy. Wszystkie trzy zarzuty były zasadne, a poprawki z 931570d21f sprawdziłem pomiarem.

### 1. Warunek zależny od wyniku portu — ODDAL (zasadny, naprawiony)

- Wada odtworzona: dawny warunek `!arrows.is_empty()`, bez asercji, wyłączony `refresh_queued_order_visuals`, scena `battle_orders` medium: 30 ROI, zero ROI strzałek, frame=PASS roi=PASS.
- Kod teraz: `has_orders = !b.commands.list.is_empty()` oraz asercja liczby strzałek (`list.len()` plus `selected.len()` przy `hover`) w `tests/gpu_web_compare/battle.rs`.
- Wyłączony refresh: czerwone rc 101, 0/7, 3/6, 3/5.
- Wyłączony podgląd: `preview` 3/6, `target` 2/5 (rc 101). `battle_orders` przechodzi, bo nie ma podglądu (zgodne z oczekiwaniem).
- Wyłączone oba: 0/7, 0/6, 0/5.
- Wyłączone oba, bez asercji (sam nowy warunek): porównanie strony czerwone, `draw order` webOnly 14 / 15 / 10.
- Liczby z odpowiedzi zgadzają się co do sztuki. Mutacje mierzyłem binarką testu, nie przez `run.sh`.

### 2. Brak przypadku dwóch kolejnych podglądów — ODDAL (zasadny, naprawiony)

- `preview-moved` jest w `gen_orders.ts`, `orders.json` i README, a test oczekuje 6 przypadków.
- `orders.json` wygenerowałem ponownie z pinu 07d2fbd72 według README (three@0.169.0, esbuild@0.24.0): plik identyczny bajtowo, sha256 645cba81…4882. `sha256sum -c MANIFEST.sha256`: 3/3 OK.
- Usunięte `clear_order_preview` przed ponownym rysowaniem: oba testy `battle_order_arrows` czerwone (`preview-moved: 16 arrows, 12 in the web`, `preview-moved: draw order`). `battle3d_units` 9/9 i `repin3d_a1` 6/6 zielone, więc łapie to tylko nowy przypadek. Po przywróceniu kodu 2/2.

### 3. Liczby w README „Equal depth” — ODDAL (zasadny, naprawiony)

Z wyłączonym `order_by_creation`, medium i high:
- `battle_orders_preview`: 4 różnice `arrowDraw`, ROI `order@11:shaft` i `preview@11:shaft` MAE 14.67.
- `battle_orders_target`: kontrola kolejności `wrong: 2`.

README (sekcja „Battle order arrows”) podaje dokładnie te wartości.

## Kryteria końca (pomiar na 931570d21f)

Dispatch ma jeden zestaw kryteriów (runda 1). Dopisków kolejnych rund nie ma.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1.1a Sceny z każdym rodzajem strzałki i ROI na każdą; run.sh medium i high rc 0, progi bez zmian | `WEB_COMPARE_SCENES="battle_orders battle_orders_preview battle_orders_target" WEB_COMPARE_QUALITY=medium\|high tools/web_compare/run.sh`: rc 0 i rc 0, 6× frame=PASS roi=PASS reference=PASS. Strzałek 7 / 6 / 5, ROI strzałek 14 / 10 / 5, każda strzałka ma co najmniej `:shaft`. Rodzaje: ruch, atak, atak-marszem (każdy też zakolejkowany), krótka (jedno pole), podgląd ruchu, podgląd ataku. `compare.mjs` poza diffem | spełnione |
| K1.1b Każdy ROI czerwienieje po usunięciu strzałki | `WEB_COMPARE_DROP_LABEL=order@N\|preview@N` po jednej strzałce, 18 strzałek × 2 jakości = 36 przebiegów, klatka Rust przeciw `web.png` przez `compare.mjs`: 36/36 rc 1 roi=FAIL; ROI usuniętej strzałki czerwone 58/58 (frame=PASS w każdym, więc sama klatka braku nie widzi) | spełnione |
| K1.2 Test danych: geometria, kolor, kolejność zgodne z webem | `cargo test --features gpu --test battle_order_arrows --test battle3d_units --test repin3d_a1 -- --test-threads=1`: 2/2, 9/9, 6/6. Wektory odtworzone z pinu bajt w bajt | spełnione |
| K1.3 Negatywy czerwone: brak strzałki | 36/36 przebiegów `DROP_LABEL` czerwonych; z `WEB_COMPARE_BATTLE_DATA=1` (preview, `order@12`) strona: `draw order` webOnly 2; negatyw wbudowany w test danych zielony (czyli wykrywa) | spełnione |
| K1.3 Negatywy czerwone: zły kolor | `WEB_COMPARE_BATTLE=order-color`, 3 sceny × 2 jakości: 6/6 roi=FAIL; z DATA=1: `objects: 12 difference(s)`; negatyw w teście danych | spełnione |
| K1.3 Negatywy czerwone: zła kolejność | `WEB_COMPARE_BATTLE=order-reversed`, preview × 2 jakości: `order@11:shaft`, `preview@11:shaft` FAIL; z DATA=1: `order arrows: 4 difference(s)`; test danych ma negatyw odwróconej kolejności i kolejności drzewa | spełnione |
| K1.4 Różnice naprawione w rendererze z pomiarem przed i po | Przed (`order_by_creation` wyłączony): 4 różnice `arrowDraw`, MAE 14.67, `target` wrong 2. Po: run.sh PASS, ROI `order@11:shaft` MAE 0.00 | spełnione |
| K1.5 Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | Binarki `gpu_web_compare` zbudowane z a26134d5af i 931570d21f, 104 sceny × medium i high, `cmp` plików `rust.png`, `rust_lit.png`, `rust_dark.png`, `scene.json`, `map.json`: 208/208 bez żadnej różnicy. Mierzone klatki Rust, nie przez `run.sh` | spełnione |

Kryteriów niemierzalnych brak.

Reguła przeciw samooszukiwaniu: obejrzałem zestawienia web/Rust trzech scen (medium); strzałki widoczne po obu stronach, bez różnic na oko.

## TESTY (poza tabelą)

- `cargo test` renderera bez cech, `--test-threads=1`: 872 passed, 0 failed, 2 ignored.
- `cargo test --features gpu`, `--test-threads=1`: 1025 passed, 0 failed, 3 ignored, rc 0.
- `cargo +1.100.1 clippy --all-targets -D warnings`, bez cech i z `gpu`: rc 0. `fmt --check`: rc 0.
- `cargo +1.88 check --all-targets --features gpu`: rc 0.
- `actionlint` na `rust-renderer.yml`: rc 0.
- `node tools/check-web-compare-high.mjs`: 107 scen, 107 w kroku high, 0 wyjątków.
- `check-new-code-en` od bazy: 0 trafień, 4 ostrzeżenia nieblokujące. `web-compare-pin.test.mjs`: 3/3.

Nieuruchomione (bramki z dispatchu, nie kryteria końca): `run.sh all` z porównaniem webowym 107 scen, `src-tauri --features gpu3d` (clippy, test), `rust-port/client cargo test`, pełny przebieg `bramki-przed-push.mjs`. Zmiana w `src` to prywatne funkcje w `gpu/battle.rs` i komentarz w `orders.rs`, bez zmiany publicznego API.

## Uwagi (nie wymagają poprawki przed integracją)

1. Bieżący `origin/rust-port-wip/civ3-claude-20261220` (b55d7bb768) jest 399 commitów przed bazą. Próbne `git merge-tree` daje konflikty w 7 plikach: `rust-renderer.yml`, `gpu_web_compare.rs`, `gpu_web_compare/battle.rs`, `web_compare/README.md`, `battle_entry.ts`, `reference.mjs`, `run.sh`. Integrator musi je rozwiązać (listy scen: obie strony) i powtórzyć bramki na scalonym stanie; ten werdykt dotyczy stanu sprzed scalenia.
2. Okno gry nie wywołuje `refresh_queued_order_visuals` ani `update_order_preview` (port nie prowadzi bitwy ręcznej, `SessionError::ManualModeNotPorted`). Opisane w kodzie i README, poza allowlistą tematu.
3. Groty pod wspólnym czubkiem nie mają ROI (2 strzałki w `preview`, 5 w `target`). Usunięcie całej strzałki i tak czerwieni jej trzon; brak samego grotu w funkcji portu łapie test danych (liczba części). W `preview` ROI `order@11:shaft` i `preview@11:shaft` to ten sam prostokąt.

## BLOKADY

Brak.

Środowisko: w trakcie FC jądro zabiło co najmniej jeden proces z braku pamięci. Moje równoległe przebiegi uruchomiły kilka kompilacji `civ-engine` naraz. Zatrzymałem swoje zadanie, przełączyłem przebiegi na wspólny katalog kompilacji i powtórzyłem brakujące pomiary. Nie da się ustalić, czy zabity proces był mój; równoległe tematy na tej maszynie mogą mieć przerwany przebieg.

## NASTĘPNY KROK

Integracja przez orkiestratora (rozwiązanie konfliktów z bieżącym wip, bramki na scalonym stanie). Obrona: nic do naprawy.

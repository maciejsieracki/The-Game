# FINAL CONTROL r1: R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230
GOAL: miasto z palisadą i z murem wygląda na mapie portu jak w webie w obu epokach modeli i pilnują tego stałe sceny.

## ZMIANY/COMMIT

- Stan oceniany: `26499d23428a85e5f2474118bb24b81c45b9cf6b` (świeży worktree `--detach`).
- Baza: `8ba21a0e18c26bea82debd3bebf6605f584b7008`; `git merge-base` daje dokładnie tę bazę.
- Commity nad bazą: `b0e22f511` (dispatch), `72a5fb6a9` (sceny i test), `26499d234` (liczba scen w README).
- Zakres: 11 plików (`.github/workflows/rust-renderer.yml`, dispatch, `rust-port/renderer/tests/**`,
  `rust-port/renderer/tools/web_compare/**`). Wszystko w allowliście. Brak zmian w `src/`, `gra/`, engine,
  view-model, client. `compare.mjs` (progi) bez zmian. Nowe sceny dopisane na końcu list.
- Final Control nie zmieniał kodu i nie commitował.

## Zarzuty

1. **ODDAL (bez dalszych czynności).** Zarzut był zasadny wobec `72a5fb6a9`
   (`git show 72a5fb6a9:.../web_compare/README.md`, wiersz 431: "all 66 scenes"). Na `26499d234` wada jest
   usunięta i nie ma nic do naprawy.
   - Teza "README.md:431 brzmi teraz 69": potwierdzona.
   - Teza "README.md:1349 też poprawione, `webOnly` = 0 we wszystkich 69 scenach": potwierdzona własnym
     pełnym przebiegiem. W logu medium jest 69 wpisów `"webOnly":0`, w high 69, żadnych innych wartości.
   - Teza "`grep -rnE '\b66 scen|all 66\b' rust-port/renderer .github tools` bez trafień": potwierdzona (rc 1).
   - Teza "check-web-compare-high rc 0 (69 w SCENES, 69 w kroku high)": potwierdzona (69 / 69 / 0 wyjątków).

## Kryteria końca

Kryteria z dispatchu `b0e22f511` (1-5). Dopisków rund z dodatkowymi kryteriami nie ma.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Najwyżej 3 nowe sceny w medium i high, rc 0, progi bez zmian, z danych DTO, pokazują każdą różną kombinację modelu | `run.sh` z `WEB_COMPARE_SCENES=all`, medium i high: rc 0, po 69 scen. Nowe: `walls_stone_age`, `walls_greek`, `walls_rome`. `compare.mjs` nie ma w diffie. Klatka Rust idzie przez `owners[]`/`cities[]` i `view::CityInputs::from_dto` (`walls.rs`, `renderer_of`). Warianty z murem: kamień (jeden model), brąz grecki stone i palisada, rzymski stone i palisada. Warianty bez muru są w `cities` i `cities-size` (`CITIES_SIZE`). Era 3: jedno miasto w `walls_rome` | spełnione |
| 2. Test danych: geometria, macierze, kolory, materiały równe modelowi weba z pinu, co najmniej 2 kolory, bez liczb przepisanych ręcznie | `cargo test --test city_walls_web_parity`: 2/2 ok (540 modeli). Fixture wygenerowałem na nowo z `git archive 07d2fbd72` (`three@0.169.0`, `esbuild@0.28.2`): sha256 `b5f3841a...3f35`, identyczne z plikiem w repo. Mutacje kopii `models/cities/renderer.rs` dają czerwony test: mur epoki kamienia tylko dla stone 60/540, brak palisady brązu 120/540, kolor właściciela zmieniony o 1 bit 504/540. Plik przywrócony, `git status` czysty | spełnione |
| 3. ROI na każde miasto i negatywy czerwone w obu jakościach: brak muru, mur zamiast palisady, zła era, zły kolor | 24 przebiegi `WEB_COMPARE_WALLS=...` (tabela niżej). Każda z 4 wad daje rc 1 w medium i high. `city@` i `wall@` dla każdego z 6 miast na scenę | spełnione (z uwagami 1 i 2) |
| 4. Różnice portu naprawione w rendererze; spoza allowlisty opisane | Brak różnic: 540/540 modeli równych webowi, sceny w progach, brak zmian w `src/`. Reguła wyboru portu (`renderer.rs` `city_variant`, `build_settlement_model_for_style`) zgodna z `cities.ts:232-250` pinu. `wall_kind` silnika (`city_view.rs`) zgodny z `main.ts` `getWallKind` i `city-fortification.ts` | spełnione (nie było czego naprawiać) |
| 5. 66 dotychczasowych scen: klatki identyczne bajtowo z bazą, medium i high | Osobny worktree bazy, pełne przebiegi bazy i stanu końcowego. `cmp` na `rust.png` i `web.png`: medium 132 porównania, 0 różnic; high 132 porównania, 0 różnic | spełnione |

Kryteriów niemierzalnych brak. Natywnej aplikacji Tauri nie uruchamiałem (zakaz), więc "na mapie portu"
zmierzone jest rendererem offscreen przez `web_compare`.

### Negatywy (ROI niezaliczone / wszystkie; w nawiasie trafione miasta z 6)

| wada | scena | medium | high |
|---|---|---|---|
| missing | walls_stone_age | 27/30 (6) | 32/36 (6) |
| missing | walls_greek | 26/30 (6) | 32/36 (6) |
| missing | walls_rome | 25/30 (6) | 32/36 (6) |
| stone_for_palisade | walls_stone_age | 0/30 (0) | 0/36 (0) |
| stone_for_palisade | walls_greek | 14/30 (3) | 17/36 (3) |
| stone_for_palisade | walls_rome | 13/30 (3) | 16/36 (3) |
| era | walls_stone_age | 30/30 (6) | 36/36 (6) |
| era | walls_greek | 30/30 (6) | 35/36 (6) |
| era | walls_rome | 30/30 (6) | 36/36 (6) |
| colour | walls_stone_age | 5/30 (4) | 5/36 (4) |
| colour | walls_greek | 6/30 (6) | 6/36 (6) |
| colour | walls_rome | 6/30 (6) | 5/36 (5) |

Wyniki zgadzają się z tabelą w README web_compare. Obejrzałem klatki high obu stron dla trzech scen:
mury i palisady są widoczne i zgodne.

## Uwagi (nie wymagają poprawki przed integracją)

1. `stone_for_palisade` w `walls_stone_age` pozostaje zielony, bo web ma w erze 1 jeden model dla obu
   wartości (`cities.ts:250`, `mur: withWalls`). Obowiązuje reguła "web rozstrzyga"; wada jest wykrywana
   w `walls_greek` i `walls_rome`.
2. Zły kolor właściciela: 2 z 6 miast w `walls_stone_age` i 1 z 6 w `walls_rome` (high) mieszczą się w
   progach. Scena i tak jest czerwona, a test danych porównuje kolor każdego modelu. Opisane w README.
3. Dla integratora: przy scalaniu z równoległymi tematami trzeba przeliczyć liczbę scen (README web_compare
   wiersze 181, 431, 1349; `rust-renderer.yml` komentarz i nazwa kroku high). Próbny `git merge-tree` z
   `origin/rust-port-wip/civ3-claude-20261220` (`93e2e7736`) nie pokazał konfliktów (69 scen w wyniku);
   bramek na drzewie po scaleniu nie uruchamiałem.

## TESTY

- `cargo test --locked` (renderer): 856 passed, 0 failed, 2 ignored.
- `cargo test --locked --features gpu -- --test-threads=1`: 1000 passed, 0 failed, 3 ignored.
- `cargo +1.100.1 clippy --locked --all-targets -D warnings`, bez cech i z `gpu`: rc 0.
- `cargo fmt --check`: rc 0. `cargo +1.88 check --locked --all-targets` (renderer): rc 0.
- `run.sh` all, medium i high, na stanie końcowym i na bazie: rc 0.
- `node tools/check-web-compare-high.mjs`: rc 0. `actionlint` na `rust-renderer.yml`: rc 0.
  `git diff --check 8ba21a0e1..HEAD`: rc 0.
- `node tools/bramki-przed-push.mjs` (szybkie): czerwonych brak, w tym `i18n-kod-en` zielona. Wynik
  NIEPEŁNY (rc 2): `frontend-v2-*` bez `node_modules`, a `actionlint` nie był dostępny dla skryptu
  (uruchomiony osobno). Temat nie zmienia frontendu.
- Nie uruchamiałem: `check-reference.sh`, testów `src-tauri` i `rust-port/client` (brak zmian w `src/`).

BLOKADY: brak.
RUNDY: 1/5.
NASTĘPNY KROK: integracja przez orkiestratora (uwaga 3).
DEPLOY/PUSH: NIE WYKONANO.

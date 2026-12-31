# FINAL CONTROL, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230
GOAL: Każda jednostka z units.json ma na mapie portu ten sam model co w webie, i pilnują tego stałe sceny.

ZMIANY/COMMIT: oceniony stan 2ecb906e21b8c67092c3aa377898044187b7b5d1. Merge-base z bazą = 8ba21a0e18c26bea82debd3bebf6605f584b7008. 12 plików, wszystkie na allowliście: rust-renderer.yml, 00-dispatch.md, renderer/tests/**, tools/web_compare/README.md i run.sh. Bez zmian w src/, gra/, engine, view-model, client i progach. Final Control nie zmienił kodu i nie commitował.

## Zarzuty

Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: brak pozycji).

## Kryteria końca (pomiar własny, świeży worktree)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1a. Najwyżej 5 nowych scen, medium i high, rc 0, progi bez zmian | `run.sh` z `WEB_COMPARE_SCENES=all`: medium rc 0, high rc 0, po 71 scen. Nowe: unit_set_a do unit_set_e. `compare.mjs` bez zmian w diffie. Najgorszy SSIM ROI: medium 0.9254 (Wojownik z mieczem i tarczą), high 0.9249 (Łucznik nubijski); próg 0.90 | spełnione |
| 1b. Sceny pokazują każdy różny model | 77 modeli (75 wierszy units.json oraz Osadnik i Robotnik), każdy raz w jednej scenie; pilnuje tego `cargo test --test unit_catalog` (4/4). Klatki obu stron obejrzane dla high: bez widocznych różnic | spełnione |
| 1c. Lista pochodzi z units.json, nowa jednostka = czerwony test | Mutacja: dopisany wiersz w engine/data/units.json, test czerwony (unit_catalog.rs:185). Mutacja: Impi usunięty z UNIT_SETS, test czerwony (unit_catalog.rs:199). engine/data/units.json bajtowo równy gra/data/units.json z pinu | spełnione |
| 2. Test danych: geometria, macierze, kolory, materiały; co najmniej 2 kolory właściciela; bez ręcznych liczb | `node tests/fixtures/unit_catalog/build.mjs` na webie z pinu: 77 jednostek, 4477 części, wynik identyczny bajtowo z plikiem w repo. Test porównuje skróty wierzchołków i macierzy (f64) oraz materiały dla właścicieli 0 i 1. Mutacje portu: Impi jako Thorakites w tabeli modeli, szerokość tułowia 0.180 na 0.181, kolor c2cad2 na c2cad3; każda czerwona z nazwą jednostki | spełnione |
| 3a. Negatyw: brak jednostki | `WEB_COMPARE_DROP_LABEL`, 77 przypadków pojedynczo: medium 77/77, high 77/77 czerwone, zawsze czerwienieje tylko ROI tej jednostki | spełnione |
| 3b. Negatyw: inny model tej samej kategorii | `WEB_COMPARE_SWAP_LABEL`, wszystkie 672 pary w obrębie kategorii i 5 par dla jednostek bez pary (Falanga/Hastati w obie strony, Zwiadowca jako Wojownik, Osadnik/Robotnik w obie strony): 677/677 w medium i w high. Galera nie ma innego statku, chroni ją brak modelu i test danych | spełnione |
| 3c. Negatyw: zamiana kultury | Web nie ma dla jednostek gry wariantów „ten sam model, inna kultura"; najbliższe są rydwany mykeński i Shang (ta sama geometria, inne materiały). Ich zamiana w obie strony czerwienieje w obu jakościach. Nakładki kultur łapie test `a_wrong_unit_owner_or_culture_is_a_difference` | spełnione |
| 3d. Negatyw: zły kolor właściciela | `WEB_COMPARE_OWNER_LABEL`, 7 obcych kolorów na jednostkę: medium 538/539, high 503/539. Na jednostkę co najmniej 6 z 7 (medium) i 3 z 7 (high). Pozostałe 1 i 36 łapie test danych, który dla każdej jednostki porównuje wzorzec właściciela 0 z modelami 7 pozostałych właścicieli (zielony, czyli każdy z nich jest różnicą) | spełnione |
| 4. Różnice portu naprawione | Test danych na 77 modelach i 2 właścicielach: 0 różnic; `git diff baza..HEAD -- rust-port/renderer/src` pusty. Nie było czego naprawiać | spełnione |
| 5. 66 dotychczasowych scen identycznych bajtowo | Testy bazy i stanu końcowego uruchomione osobno, `cmp` rust.png, map.json i scene.json: medium 66/66, high 66/66 | spełnione |

Kryteria, których nie dało się zmierzyć: brak.

TESTY:
- `cargo test --all-targets` bez cech: 129 zestawów, 858 testów, 0 błędów; z `gpu` (`--test-threads=1`): 129 zestawów, 1002 testy, 0 błędów, 0 pominięć z braku adaptera.
- `cargo +1.100.1 fmt --check`, clippy `-D warnings` bez cech i z gpu, `cargo +1.88 check --features gpu`: rc 0.
- `check-web-compare-high.mjs`: 71 scen, 71 w kroku high, rc 0. `actionlint` 1.7.12 na rust-renderer.yml: rc 0 (bez shellcheck, którego tu nie ma).
- `bramki-przed-push.mjs`, bramki szybkie: czerwonych 0, i18n-kod-en 0 trafień. Wynik narzędzia: NIEPEŁNY, bo nie sprawdzono actionlint (brak shellcheck) oraz frontend-v2-szybkie i frontend-v2-newgame-rust-path (brak node_modules). `git diff --check`: rc 0.
- src-tauri i rust-port/client nie były uruchamiane: dispatch wymaga ich po zmianie src, a src się nie zmienił.
- Czas nowych scen na tej maszynie, pod obciążeniem innych tematów: medium 41 s, high 53 s, razem około 1,6 min; w CI nie zmierzono.

Uwaga metodyczna: pierwsza mutacja routingu (reguła `named_rule`, routing.rs:380) nie zaczerwieniła testu. Mapa z niej nie korzysta: `model_for` czyta tabelę nazw (Impi w routing.rs:727). Mutacja tej tabeli daje czerwony test, więc nie jest to luka tematu.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora, potem CI (frontend-v2, actionlint z shellcheck).
DEPLOY/PUSH: NIE WYKONANO

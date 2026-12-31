# FINAL CONTROL — runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225
GOAL: Oddziały na planszy bitwy wyglądają w porcie tak jak w webie w spoczynku, w ruchu i w ataku, i pilnują tego stałe sceny web_compare.

ZMIANY/COMMIT: oceniony stan 16d0115e86e304e542220cb93368f4a70d0fee6d. Final Control nic nie zmienił i nie commitował.
- merge-base z bazą = 6e8f97f651d5d7ae91a10bcf2c33ec78ed8b9aa5 (dokładnie baza z dispatchu).
- 9 plików, wszystkie na allowliście: workflow rust-renderer.yml, 00-dispatch.md, tests/gpu_web_compare.rs, tests/gpu_web_compare/battle.rs oraz w tools/web_compare: README.md, battle_entry.ts, engine_inputs/src/main.rs, reference.mjs, run.sh.
- gra/, src-tauri, engine, client i rust-port/renderer/src bez zmian. Nowe sceny dopisane na końcu list.

## Orzeczenie per zarzut

1. **NAPRAW — już naprawione w 16d0115e8**, nic więcej nie trzeba. README.md:181 brzmi „All 65 scenes of `run.sh --list-scenes` are on the high list of CI.” `run.sh --list-scenes` zwraca 65 nazw, a ich zbiór jest równy liście WEB_COMPARE_SCENES kroku high (diff po sortowaniu pusty). Wyszukanie „61 scen/scenes” w rust-port/renderer, .github i tools nie daje trafień. Odpowiedź jest prawdziwa.

## Kryteria końca (K1)

Dispatch nie ma dopisków kolejnych rund; kryteriów jest pięć.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. Najwyżej 4 nowe sceny, medium i high, rc 0, progi bez zmian; spoczynek, mur, ruch, atak | `WEB_COMPARE_SCENES=all run.sh` w medium i w high: rc 0 i rc 0, po 65 scen. Nowe są 4: battle_units, _siege, _move, _attack. Powtórzone osobno: rc 0 w obu jakościach. `git diff baza..HEAD -- compare.mjs` pusty, więc progi bez zmian. battle_units: 12 typów, obie strony, paski od 5 % do pełnych, łucznik z amunicją 0. _move: chwila 592 ms, _attack: 864 ms | spełnione |
| 2. Dane przed obrazem: liczba obiektów, macierze, materiały, kolory; położenie w ruchu i ataku do 1e-6 | Strona porównuje dane i przerywa scenę przy różnicy. Obiekty równe: 11629 / 12614 / 11170 / 11041. Największa różnica wartości oddziałów 6,9e-18 we wszystkich 4 scenach i obu jakościach (granica 1e-6). webOnly 0, zła kolejność 0 | spełnione |
| 3. ROI na oddział i paski; negatywy czerwienieją w obu jakościach | 36 / 16 / 21 / 18 ROI oddziałów (unit, bars, flag). Wszystkie negatywy rc 1 w medium i high, tabela niżej. Kolor właściciela modelu obraz łapie o włos (0,888 przy progu 0,90); README to mówi i wskazuje test danych, który potwierdziłem (`objects`: 33 różnice) | spełnione |
| 4. Różnice portu naprawione w kodzie renderera używanym przez okno; droga okna plik:linia; różnice poza allowlistą opisane | Dane i obraz nie wykazują różnicy portu, a rust-port/renderer/src jest bez zmian, więc nie było czego naprawiać. Droga okna w src-tauri/src/gpu3d/battle.rs: budowa sceny :165, BattlePlayback :166, play_until :107, billboard_all :411, rysowanie :446. Harness woła te same funkcje; rysuje przez render_battle_field, a okno przez wariant render_battle_field_texture | spełnione |
| 5. Dotychczasowe 61 scen: klatki bajtowo identyczne z bazą, medium i high | Osobny worktree bazy 6e8f97f65, `cmp` plików rust.png: 61/61 w medium i 61/61 w high. Pakiet strony bundle.js identyczny. web.png scen terrain i czterech plansz bez oddziałów identyczne | spełnione |

Kryteriów niemierzalnych nie ma.

### Negatywy (liczba czerwonych ROI, najniższe SSIM; medium / high)

| negatyw | battle_units | _siege | _move | _attack |
|---|---|---|---|---|
| brak oddziału | 21: 2, 0,624 / 0,624; 11: 2, 0,657 / 0,658; 16: 1, 0,402 / 0,401 | 25: 3, 0,533 / 0,533 | | |
| zła strona | 25, 0,948 / 0,948 | 11, 0,959 / 0,960 | 14, 0,924 / 0,933 | 14, 0,933 / 0,967 |
| zły zwrot | 26, 0,215 / 0,212 | 12, 0,285 / 0,285 | 16, 0,380 / 0,382 | 15, 0,300 / 0,304 |
| paski nieobrócone | 32, -0,009 / -0,008 | 14, 0,023 / 0,021 | 17, 0,165 / 0,166 | 15, 0,145 / 0,144 |
| inna chwila (48 ms) | | | 16, -0,096 / -0,103 | 12, -0,056 / -0,053 |
| złe HP | 11, 0,833 / 0,835 | 4, 0,860 / 0,860 | | |
| złe morale | 11, 0,801 / 0,800 | | | |
| zła amunicja | 6, 0,830 / 0,829 | | | |
| zły kolor właściciela | 1, 0,888 / 0,888 | | | |

Zła strona ma wysokie SSIM, bo zmienia kolor, nie kształt; ROI czerwienieją tam od MAE i BAD%. Z WEB_COMPARE_BATTLE_DATA=1 (medium) porównanie danych odrzuciło wszystkie 10 sprawdzonych negatywów.

### Oględziny

Obejrzałem klatki web i Rust wszystkich 4 scen w high. Modele, zwroty, paski, chorągwie i położenie w ruchu oraz ataku są takie same. Oddziały są na tyle blisko, że widać ich uzbrojenie i wypełnienie pasków.

Sprawdzone w pinie 07d2fbd72: rzut na trafienie (`Math.random`) jest w battleScene.ts:8960, pozostałe wywołania Math.random to dźwięk (:11030 i dalej), a do `fadingUnits` nic nie dopisuje, więc `_tickFades` niczego nie przygasza.

TESTY:
- renderer: fmt 0, clippy 0, clippy gpu 0; test 854 / 0 / 2 pominięte; test gpu 997 / 0 / 3 pominięte; reference.test.mjs 0; cargo +1.88 check 0.
- engine_inputs: clippy 0, fmt 0, cargo +1.88 check 0.
- src-tauri gpu3d: clippy --all-targets 0; test --lib 310 / 0 / 10 pominiętych.
- client: 293 / 0 / 0.
- actionlint 0; rust-testy-po-lint 0; git diff --check 0.
- bramki-przed-push: --plan 0. Bramki szybkie w dwóch przebiegach, czerwonych brak. Oba przebiegi mają rc 2 (NIEPEŁNY): w pierwszym brakowało node_modules frontendu, w drugim (po npm ci) actionlint na PATH. Każda bramka szybka jest zielona w co najmniej jednym z nich.

## Uwagi (nie wymagają poprawki przed integracją)

U1. rust-port/renderer/tools/web_compare/README.md:2043 i :2045: dwie liczby w tabeli negatywów nie zgadzają się z jej opisem „the lowest SSIM among them”.
   - wrong-facing w _attack: jest 0.45, zmierzone 0.30 (flag@22).
   - other-moment w _move: jest 0.13, zmierzone -0.10 (ROI pebble); 0.13 to najniższa wartość samych oddziałów.
   Liczby zaniżają siłę negatywów, więc wniosek i bramki się nie zmieniają. Do poprawienia przy najbliższej zmianie tego README.

U2. battle_units_siege: w kadrze mieści się w całości tylko część z 12 oddziałów (16 ROI), a na koronie muru z ROI jest jeden, łucznik 25. Pozostałe oddziały pilnuje porównanie danych. Kryterium jest spełnione.

U3. W głównym katalogu repo leży nieśledzony plik catalog.rs. Nie należy do tego commita; nie ruszałem go.

Zastrzeżenie do przebiegu: sesja została przerwana i katalog roboczy Final Control zniknął. Pełny przebieg 65 scen i porównanie z bazą (kryterium 5) zakończyły się przed przerwą, ich wyniki mam z tamtych poleceń, ale klatek już nie ma. Cztery nowe sceny, negatywy i bramki zmierzyłem po przerwie od nowa na tym samym SHA.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora
DEPLOY/PUSH: NIE WYKONANO

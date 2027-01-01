# FINAL CONTROL r1 — R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231
GOAL: Każdy rodzaj terenu ma w porcie ROI barwy i wysokości zgodne z webem.

Werdykt w skrócie: zarzuty 1-3 są zasadne i w ce9ab004e naprawione, odpowiedzi prawdziwe. Poza nimi
znalazłem jedną realną wadę: ROI barwy polarnego przepuszcza widocznie złą barwę na części heksa
(pełny run.sh rc 0, medium i high). Wymaga kolejnej rundy.

## Orzeczenia per zarzut

1. NAPRAW (zasadny; poprawka jest w ce9ab004e i zweryfikowana, w tym punkcie nic do zrobienia).
   - Stan przed poprawką: w 57fddb700 nie ma `solid@` ani porównania brył w entry.ts.
   - Własna mutacja źródła (nie harnessu): palety `PAL_GOR` s,d i `PAL_WZGORZ` wall,wall_dk
     w `src/decor/relief.rs` x0.75, cofnięta. `color@gory` PASS (MAE 0.03 / 0.35), `color@wzgorza`
     PASS (0.00 / 0.18), cała klatka PASS; czerwone tylko `solid@gory` (MAE 17.86 / 18.37) i
     `solid@wzgorza` (13.02 / 13.30), medium / high.
   - Negatywy `solid:` 0.5, 0.3/0.6/0.2, 0.85, góra i wzgórze, medium i high: rc 1, FRAME PASS,
     czerwone `solid@<rodzaj>` (wzgórze także `height@wzgorza`).
   - 0.99 bez ROI_ONLY: "solid colors ... 0.4784 / 0.4736" (góry), "0.1216 / 0.1204" (wzgórza).
2. NAPRAW (zasadny; naprawiony). rust-renderer.yml:303 i :392 mówią 90 scen;
   `node tools/check-web-compare-high.mjs`: "90 scenes in SCENES, 90 in the high step, 0 excepted", rc 0.
3. NAPRAW (zasadny; naprawiony opisem). Mutacja, w której `height:` rusza tylko pryzm (cofnięta),
   `height:wzgorza` -0.04, +0.04, -0.1, medium i high: czerwony tylko `color@wzgorza`,
   `height@wzgorza` i `solid@wzgorza` PASS. Opis w terrain_kinds.rs:14-20, :365-368 i README:2622-2630
   zgadza się z tym.

## Ustalenie własne (do naprawy)

`compare.mjs` uznaje za chmurę piksel, który w webie jest jasnoszary (min >= 170, max-min <= 30),
a w Ruscie nie (compare.mjs:85-105). Polarny (0xeef2f8) spełnia ten warunek w całości. Każdy ciemny
błąd w Ruscie na polarnym jest więc wycinany z pomiaru, a ROI ocenia tylko piksele poprawne.

- Próba na poziomie renderera (tymczasowa, cofnięta): daleki pryzm morza przeniesiony na wierzch
  testowego heksa, czyli ciemna "dziura" w środku.
  - polarny, skala 0.35 i 0.45, medium i high: `run.sh` rc 0, "all scenes within the thresholds",
    z włączonym dokładnym porównaniem. `color@polarny` PASS, MAE 0.00 / 0.59 i 0.00 / 0.25,
    px 824 / 787 i 405 / 369 z 1624.
  - ta sama łata na pustyni, łące i równinie: rc 1, `color@<rodzaj>` FAIL (MAE 24-61).
  - klatki obejrzane: dziura w heksie polarnym jest wyraźnie widoczna.
- Próba na poziomie obrazu: 85 procent `color@polarny` zamalowane ciemną czerwienią w rust.png:
  PASS, MAE 0.00, px 252. To samo na `color@laka`: FAIL.
- Skutek uboczny: negatywy `color:polarny=...` są czerwone tylko dlatego, że zostaje px=0
  ("no SSIM window"), a nie dzięki zmierzonej różnicy. `swap:polarny=pustynia` w medium (para spoza
  9 udokumentowanych) zostawia `height@polarny` zielone z tego samego powodu.
- Poprawka sprawdzona próbnie na kopii compare.mjs: ROI scen terenu mierzone bez maski chmur
  (`metrics(false, r)`). Łata na polarnym: FAIL, MAE 107.95 / 108.06. Trzy sceny bez mutacji,
  medium i high: rc 0.

Maska istniała przed tematem, ale to ten temat postawił na niej ROI polarnego, który miał domknąć
wyzwalacz. `scene()` już sprawdza, że żadna chmura nie zasłania ROI, więc maska nie jest tam potrzebna.

## Kryteria końca (pomiar na ce9ab004e206a6349134649fd6ace15bf45e489a)

Dispatch w a110e4a22 nie ma dopisków rund.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: każdy rodzaj, z polarnym, ma scenę i ROI porównane z webem (run.sh medium i high, rc 0, progi bez zmian) | `WEB_COMPARE_SCENES="terrain_flat terrain_relief terrain_water" run.sh` medium (SwiftShader) rc 0 i high (llvmpipe, 4 próbki) rc 0; 8+6+4 ROI PASS, `terrainKinds` 8; compare.mjs i progi poza diffem | spełnione |
| K2: rodzaj bez ROI daje czerwony wynik | usunięty heks polarny z layoutu: `cargo test --features gpu --test gpu_web_compare -- terrain_kind` rc 101 ("terrain kinds without ROI: [\"polarny\"]", 2 FAILED); `drop:polarny` medium i high rc 1 | spełnione |
| K3: negatywy czerwone: zła barwa i zła wysokość, w tym polarnego | 78 przebiegów run.sh (color, swap, solid, height ±0.04, drop), medium i high: 78 razy rc 1. `height:` ±0.02 (8 rodzajów): czerwone poza pustynią w high, zgodnie z README. `height:polarny` -0.06 do -0.34: FAIL. Błąd barwy na części heksa polarnego: rc 0 (wyżej) | niespełnione dla częściowo złej barwy polarnego; spełnione dla błędu całej ściany i wysokości |
| K4: różnice naprawione w rendererze z pomiarem przed i po | `git diff --stat fde9d47a6..ce9ab004e`: brak `src/`; dokładne porównanie (1e-5) 8 pryzmów i 2 brył przechodzi, więc nie ma różnicy do pomiaru | spełnione (brak różnic) |
| K5: dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | binarki testu z fde9d47a6 i ce9ab004e, `cmp` rust.png: medium 87 porównanych, 0 różnych; high 87 porównanych, 0 różnych; 0 nieudanych renderów | spełnione |

Kryteriów niemierzalnych brak.

## Stan repo

- merge-base z bazą: fde9d47a6f8ef753cdb5c066e990c4266b1dbe52 (równy bazie z dispatchu).
- Commity: a110e4a22, 57fddb700, ce9ab004e. 7 plików, wszystkie na allowliście; brak `gra/`, `src/`
  i `list_cache.rs`. Listy scen dopisane na końcu.
- `git diff --check`: rc 0. Worktree tematu: tylko nieśledzone raporty; kodu nie zmieniałem.

## ZMIANY/COMMIT

Brak. Final Control nie poprawia kodu i nie commituje. Zapisany tylko ten raport.
Mutacje robiłem w osobnym worktree i cofałem przez kopię pliku.

## TESTY (rust-port/renderer, ce9ab004e)

- `cargo test --locked --all-targets`: rc 0, 866 passed, 0 failed.
- to samo z `--features gpu -- --test-threads=1`: rc 0, 1017 passed, 0 failed, 0 pominięć adaptera.
- `cargo +1.100.1 clippy -D warnings` bez cech i z gpu: rc 0; `cargo fmt --check`: rc 0.
- `cargo +1.88 check --locked --all-targets --features gpu`: rc 0.
- `actionlint` na rust-renderer.yml: rc 0 (bez shellcheck).
- `node tools/bramki-przed-push.mjs`: czerwonych brak, i18n-kod-en zielone; NIE SPRAWDZONO:
  actionlint (brak shellcheck), dwie bramki frontend-v2 (brak node_modules; frontend poza diffem),
  więc wynik bramek jest niepełny.
- Nie uruchomione: pełne `run.sh all` (klatki Rust dotychczasowych scen są identyczne z bazą),
  src-tauri i client (brak zmian w src), CI.

## BLOKADY

Brak.

## RUNDY

1/10.

## NASTĘPNY KROK

Obrona:

1. rust-port/renderer/tools/web_compare/compare.mjs:239 (maska z :85-105) i
   rust-port/renderer/tests/gpu_web_compare/terrain_kinds.rs:457-465 (`roi`): ROI scen terenu mierzyć
   bez maski chmur, np. flaga w ROI ustawiana tylko przez terrain_kinds i `metrics(false, r)` w
   compare.mjs. Progi i pozostałe sceny bez zmian. Dodać negatyw z częściową złą barwą polarnego
   (ciemna łata zakrywająca część ściany), czerwony w medium i high; poprawić opis negatywów w README.

Potem ponownie Evaluator i Final Control.

DEPLOY/PUSH: NIE WYKONANO

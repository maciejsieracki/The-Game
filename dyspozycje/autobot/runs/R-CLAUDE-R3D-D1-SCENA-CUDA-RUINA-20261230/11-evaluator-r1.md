STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230
GOAL: Ruina każdego cudu wygląda na mapie portu jak w webie i pilnuje tego stała scena.

## ZMIANY/COMMIT

Oceniany commit `24ec95c3a703b43697bd0b918a21fcc48100b0f3` (rodzic `bc5c5f842`, baza `91c8e5ac4`). Niczego nie poprawiałem ani nie commitowałem. Dodałem tylko ten raport.

Zakres diffu jest zgodny z allowlistą: `.github/workflows/rust-renderer.yml`, `rust-port/renderer/tests/**`, `rust-port/renderer/tools/web_compare/**` i katalog runu. `src/`, `gra/`, engine, view-model i client bez zmian. Sceny dopisane na końcu list, progi bez zmian.

## Werdykt

Port rysuje ruiny tak jak web. Test danych, sceny i bramki odtworzyłem i są zielone. FAIL wynika z jednej wady strażnika: stała scena nie wykrywa niezszarzonego korpusu cudu dla 14 z 19 modeli.

## USTALENIA

1. `rust-port/renderer/tests/gpu_web_compare/ruins.rs:54-65` (`ACCENTS`) i `:264-265` (ROI `ruin:` / `banner:`): ROI nie pilnują szarzenia korpusu.
   - Mutacja (cofnięta przez kopię pliku): `src/models/wonders/builders.rs:972` `mat(c, ruin)` zmienione na `mat(c, false)`. Korpusy wszystkich cudów zostają w pełnym kolorze, baner nadal szarzeje.
   - Wynik w medium i high: czerwone tylko `banner:wyrocznia`, `banner:petra`, `accent:osada_aschaffenburg`, `accent:koloseum`, `accent:brama_narodow`.
   - Pozostałe 14 cudów przechodzi: piramidy, wielka_stela, wiszace_ogrody, roquepertuse, stupa_sanchi, hamonga, kolos, ziggurat, mundo_perdido, terakotowa_armia, dur_sharrukin, palac_weiyang, yerkapi, posag_peruna.
   - Negatyw `WEB_COMPARE_KEEP_INTACT=all` czerwieni 16 z 19 cudów wyłącznie przez baner (19 czerwonych ROI, `ruin:` zawsze zielone). Dowodzi więc szarzenia banera, a nie modelu. To przypadek, przed którym ostrzega reguła przeciw samooszukiwaniu z dispatchu.
   - Uzasadnienie z raportu Operatora („szary kamień prawie się nie zmienia”) jest prawdziwe tylko dla części materiałów. W tej samej mutacji, w pudełku `ruin:<id>`, istnieje okno 10x10 px z MAE (medium): stupa 25.9, mundo_perdido 25.7, wielka_stela 21.2, kolos 20.3, wiszace_ogrody 17.3, roquepertuse 16.6, piramidy 16.5, terakotowa 12.5, dur_sharrukin 9.8, ziggurat 9.4, yerkapi 8.8. Poprawna klatka w tych oknach ma MAE najwyżej 0.8.
   - Dla palac_weiyang i posag_peruna najlepsze okno ma w medium szum poprawnej klatki (8.3 i 5.1), więc wycinek trzeba dobrać. Mutacja daje w nich 28.4 i 12.0.
   - Wyjątek: hamonga (sam `stone`) ma najwyżej MAE 4.0, poniżej progu 8.
   - Oczekiwana poprawka (tylko testy, progi bez zmian):
     - dodać ROI `accent:` na barwnym materiale dla każdego cudu poza hamonga (piasek, złoto, cegła/liść/woda, ziemia/strzecha/drewno, skała, brąz, błoto, glina, czerwień), w razie potrzeby z wycinkiem `part` jak dla koloseum;
     - dodać negatyw „korpus niezszarzony, baner szary” (np. `WEB_COMPARE_KEEP_BODY=<id|all>`: partie korpusu z renderera cudu stojącego, baner z ruiny) i pokazać czerwień dla 18 cudów w medium i high;
     - opisać w README, że hamonga pilnuje tylko test danych (i baner);
     - poprawić opisy w `tools/web_compare/README.md`, komentarzu kroku high w `.github/workflows/rust-renderer.yml` i w raporcie Operatora.

2. `rust-port/renderer/tests/gpu_web_compare.rs:75-77`: wpis o `wonder_ruins*` wstawiono pod nagłówkiem „Scenes of R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223”, przed jego listą.
   - Oczekiwana poprawka: osobny akapit z ID tego tematu po liście `wonders*`.

## Kryteria końca (pomiar własny)

| kryterium | wynik |
|---|---|
| 1. sceny ruin (3, medium i high) | spełnione: rc 0, progi 8 / 12 / 0.9; referencje SwiftShader (0 próbek) i llvmpipe (4 próbki) |
| 2. test danych | spełnione: `ruins_are_bit_identical_to_web` 33 488 liczb, 0 różnic |
| 3. ROI i negatywy | formalnie czerwone dla każdego cudu, merytorycznie niespełnione dla korpusu (ustalenie 1) |
| 4. różnice portu | brak różnic; `src/` bez zmian |
| 5. 71 klatek bajtowo | spełnione: 71/71 medium i 71/71 high wobec `91c8e5ac4` |

Sceny ruin, MAE / BAD% / SSIM (zgodne z raportem Operatora):

| scena | medium | high |
|---|---|---|
| wonder_ruins | 0.13 / 0.02 / 0.9864 | 0.23 / 0.00 / 0.9909 |
| wonder_ruins_b | 0.15 / 0.01 / 0.9847 | 0.18 / 0.00 / 0.9928 |
| wonder_ruins_c | 0.15 / 0.02 / 0.9849 | 0.20 / 0.00 / 0.9924 |

Negatywy z commitu, każdy w medium i high, rc 1:

| negatyw (`all`) | czerwone ROI | cudy bez czerwonego ROI |
|---|---|---|
| brak ruiny | 41/41 | 0 |
| cud cały | 19/41 (`banner:` 16, `accent:` 3) | 0 |
| inny model (`all=next`) | 41/41 | 0 |

- Fixture `ruins.json` wygenerowałem na nowo z weba pinu 07d2fbd72: identyczna bajtowo.
- Web przeczytany z pinu: `wonderModels.ts:17-30`, `:420-482`, `wonderRenderer.ts:71-112`, `main.ts:4199-4210`, `:4315-4318`. Opis Operatora się zgadza. `wonderModels.ts` i `wonderRenderer.ts` są identyczne między `edb8fb56` a pinem.
- `tech.json` pinu ma trzy epoki, a `absolut` 19 cudów = 6. Ruiny nie da się dziś osiągnąć w grze, więc jawna epoka w scenie jest uzasadniona.
- Klatki weba i portu (ruina) oraz portu z cudem całym obejrzałem w medium. Web i port wyglądają tak samo, a cud cały ma wyraźnie inny kolor korpusu.

## TESTY

| bramka | wynik |
|---|---|
| `cargo test` bez cech | rc 0; 859 zaliczonych, 0 błędów, 2 pominięte |
| `cargo test --features gpu --test-threads=1` | rc 0; 1003 / 0 / 3 |
| clippy 1.100.1 `-D warnings`, bez cech i gpu | rc 0 |
| `cargo +1.88 check` (renderer gpu, engine_inputs) | rc 0 |
| `cargo fmt --check` (renderer, engine_inputs) | rc 0 |
| `run.sh all` medium i high | rc 0; po 74 sceny, 0 pominięć (435 s i 577 s) |
| actionlint, `check-web-compare-high.mjs` (74/74), `git diff --check` | rc 0 |
| `check-new-code-en.mjs --base 91c8e5ac4` | rc 0; 1 ostrzeżenie na identyfikatorze danych `terakotowa_armia` |
| `bramki-przed-push.mjs --base 91c8e5ac4` | rc 2; uruchomione zielone (w tym i18n-kod-en i engine-inputs-clippy), czerwonych brak |

Niesprawdzone:
- `frontend-v2-szybkie` i `frontend-v2-newgame-rust-path` (brak `node_modules`; frontendu diff nie dotyka);
- długie bramki client, src-tauri i bridge-contract (`src/` bez zmian, dispatch wymaga ich po zmianie `src`);
- mutacji Operatora „cache partii bez `visual_key`” i „1862 różnice” nie powtarzałem.

Mój worktree oceny, katalog roboczy i `.target` usunąłem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1 i 2), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

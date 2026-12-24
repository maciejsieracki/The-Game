# OBRONA r2: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (poz. 28 z poz. 31)
GOAL: Port rysuje gwiazdki weterana i dowódcy, odznaki Koszar i Kuźni, ikonę właściciela na plakietce i obwódkę generała tak jak web.

Oba zarzuty Evaluatora są trafne i naprawione. Zmieniły się tylko opisy: README i komentarz w `run.sh`. Liczby zmierzyłem ponownie sam, zanim je wpisałem.

## ODPOWIEDZI

1. PRZYJMUJĘ. Własny pomiar `WEB_COMPARE_DROP_LABEL=stars:` daje rc=1 i FAIL z ROI w obu scenach i obu jakościach. Czerwone są dokładnie dwa ROI:

   | Scena | medium, SSIM 311 / 314 | high, SSIM 311 / 314 |
   |---|---|---|
   | `general_ring` | 0,787 / 0,836 | 0,784 / 0,805 |
   | `general_ring_far` | 0,845 / 0,886 | 0,749 / 0,855 |

   Poprawki w `rust-port/renderer/tools/web_compare/`:
   - `README.md:1009-1012`: wniosek „works in `token_signs` only” usunięty; jest opis wykrywania przez `commander:311` i `commander:314`.
   - `README.md:1016`: wiersz „no `stars:`” ma zakresy SSIM tych ROI.
   - `README.md:1051-1059`: akapit „What the image does not catch” wymienia gwiazdkę 313, której pilnuje tylko porównanie ramek (`checkSigns`) i `tests/token_signs_web.rs`.
   - `run.sh:28-30`: to samo w komentarzu.

   Uściślenie: gwiazdka 313 nie leży całkiem poza ROI. Porównanie klatek Rust z gwiazdkami i bez nich pokazuje, że w trzech z czterech przebiegów zmienia 2-8 pikseli na brzegu `owner:313`, a ten ROI i tak przechodzi. README opisuje to w ten sposób.
2. PRZYJMUJĘ. Własny pomiar `WEB_COMPARE_WRONG_SIGNS=1`, `token_signs`, forge:305: high 0,89152, medium 0,89066. `README.md:1024` podaje teraz 0.891 w medium i 0.892 w high.

## ZMIANY/COMMIT

Commit `dc9ace25e1920fad1b9d3f92adaa8b397a012678`, gałąź lokalna `claude-wip/d1-zeton-znaczki`, rodzic `d60760def15e9b1cb2e5c34bcdc2e094c1dbbc86`. Dwa pliki: `README.md` i `run.sh` (tylko komentarz). Kod renderera, testy, progi i `gra/` bez zmian.

## TESTY

| Sprawdzenie | Wynik |
|---|---|
| `general_ring`, `general_ring_far` bez negatywu, medium i high | rc=0, PASS; najniższe SSIM ROI takie jak w tabeli README |
| `WEB_COMPARE_DROP_LABEL=stars:`, te same sceny, medium i high | rc=1, FAIL z ROI (tabela wyżej) |
| `WEB_COMPARE_WRONG_SIGNS=1`, trzy sceny, medium i high | rc=1, FAIL z ROI; liczby czerwonych ROI i maksima SSIM podane w README zgodne |
| `webOnly` i `wrong` we wszystkich 14 przebiegach scen | 0 i 0 |
| `bash -n run.sh`, `run.sh --list-scenes`, `git diff --check` | rc=0, 46 scen, rc=0 |

Pomiary wykonałem na `d60760def`, przed zmianą opisów. Pełnych bramek (46 scen, fmt, clippy, `cargo test`, `src-tauri`) nie powtarzałem, bo żaden kod się nie zmienił; ostatni ich wynik jest w `15-evaluator-r2.md`.

## UWAGI

Uwaga 2 w `14-operator-r2.md` („obraz nie wykrywa gwiazdek w `general_ring*`”) jest błędna z tego samego powodu co zarzut 1. Raportu nie przepisuję; obowiązuje README po tej poprawce.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

`.target` i pliki robocze usunięte; worktree tematu zostaje. Raporty 14, 15 i 16 leżą w worktree poza commitem.

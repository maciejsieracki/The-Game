STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223
GOAL: Rzeki i tabliczki w high są porównane z webem na poziomie ROI, każda różnica ponad próg ma dowiedzioną przyczynę, a bramka wykrywa brak rzek bez zmiany progów.

# Raport Obrony, runda 1

Jedyny zarzut Evaluatora przyjęty i naprawiony. Obiekt weba bez odpowiednika w porcie (`webOnly > 0`) jest teraz błędem sceny, a mutacja usuwająca `sort_center` czerwieni `run.sh`.

## Odpowiedź na zarzut

1. PRZYJMUJĘ. Porównanie kolejności pomijało pary obiektów, których nie umiało dopasować.

Poprawka:

- `tools/web_compare/entry.ts:431-438`: `webOnly > 0` kończy scenę błędem i wypisuje do 5 brakujących obiektów (rodzaj, `renderOrder`, punkt sortowania). `rustOnly` zostaje licznikiem.
- `tests/gpu_web_compare.rs:1432-1442` i `2263-2268`: celowe negatywy wpisują do `scene.json` pole `webOnlyAllowed` z nazwą zmiennej. Zwalnia ono tylko z błędu `webOnly`; zła kolejność pary nadal jest błędem.
- Do trzech negatywów z zarzutu dodałem `WEB_COMPARE_LABEL_SCALE` i `WEB_COMPARE_WRONG_CLOUDS`. Też zmieniają obiekty portu (`webOnly` 3 i 75), więc bez zwolnienia czerwieniałyby z innego powodu niż ROI.
- Poprawione: README („Draw order”), komentarz nad funkcją, opis w `run.sh`.

Mutacja: `sort_center: None` w `src/gpu/plates.rs` i `src/gpu/rivers.rs`, cofnięta przez kopię pliku.

| scena | webOnly medium / high | przed poprawką (pomiar Evaluatora) | po poprawce |
|---|---|---|---|
| rivers | 5 / 5 | zielona | czerwona w medium i high |
| units | 8 / 8 | zielona | czerwona w medium i high |
| labels_min_icons | 3 / 3 | zielona | czerwona w medium i high |

`run.sh` daje rc=1 w obu jakościach. Przykład komunikatu: `no Rust object for river renderOrder 50 at 25.6955,0.6000,20.4526`.

## ZMIANY/COMMIT

Commit `d3aa26c73a576e171b971c05cb9d655220d711da`, baza `08b7c271773aaf18d39aa7f8d86a6fcfd8ae2627`. Cztery pliki, wszystkie w allowliście:

- `rust-port/renderer/tests/gpu_web_compare.rs`
- `rust-port/renderer/tools/web_compare/entry.ts`
- `rust-port/renderer/tools/web_compare/run.sh`
- `rust-port/renderer/tools/web_compare/README.md`

Kod w `src/` i progi bez zmian. W README poprawiłem też listę scen z obiektami `ambiguous`: to `units`, `units_era*` i `labels_max` (uwaga Evaluatora).

## TESTY

| bramka | wynik |
|---|---|
| `run.sh all` medium | rc=0, 35 scen, `webOnly` 0 i `wrong` 0 w każdej |
| high, lista z `rust-renderer.yml` | rc=0, 31 scen, `webOnly` 0 i `wrong` 0 w każdej |
| `WEB_COMPARE_NO_RIVERS=1` medium i high | rc=1 (oczekiwane), 10 z 14 ROI czerwonych |
| `WEB_COMPARE_DROP_OBJECT=1`, 31 scen medium i 27 high | każda scena czerwona przez ROI |
| `WEB_COMPARE_DROP_LABEL=plate:`, 3 sceny `labels_*`, medium i high | każda czerwona przez ROI |
| `WEB_COMPARE_LABEL_SCALE=1.25`, 2 sceny `labels_*`, medium i high | każda czerwona przez ROI |
| `WEB_COMPARE_WRONG_CLOUDS=1`, `clouds`, medium i high | czerwona przez ROI |
| `WEB_COMPARE_RIVER_OVERLAY=1` (diagnostyka) | `webOnly` 0 i `wrong` 0; high rc=0, medium rc=1 (znana różnica SwiftShadera w river@8,10) |
| `cargo test --locked` bez cech | rc=0, 829 zaliczonych |
| `cargo test --locked --all-targets --features gpu`, szeregowo | rc=0, 951 zaliczonych, 0 pominięć z braku adaptera |
| clippy `-D warnings`, oba warianty; `cargo fmt --check` | rc=0 |
| `check-reference.sh`, actionlint, `git diff --check` | rc=0 |

W żadnym z negatywów strona weba nie zgłosiła błędu kolejności, więc o wyniku decydowały ROI. Po bramkach zmieniło się tylko jedno zdanie README o `ambiguous`; actionlint i `git diff --check` są z wersji końcowej. `.target` i pliki robocze usunięte.

## Uwagi

1. W negatywach ze zwolnieniem pary obiektu bez odpowiednika nadal nie są porównywane. To zamierzone: tam rozstrzygają ROI.
2. Sprostowanie do raportu Operatora: przy mutacji „przezroczyste przed nieprzezroczystymi” scena `rivers` ma według pomiaru Evaluatora 10 złych par, nie 45. Liczba 45 dotyczy wariantu z nakładkami. Sam tej mutacji nie powtarzałem.
3. Kolejność pierścienia i trasy na płaskim lądzie pozostaje otwarta, na osobny temat (uwaga 1 Operatora). Nie dotyczy rzek ani tabliczek.
4. Testów `src-tauri` nie uruchamiałem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 2
DEPLOY/PUSH: NIE WYKONANO

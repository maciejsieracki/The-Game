STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224
GOAL: Każdy model złoża i ulepszenia, który gracz może zobaczyć na mapie, ma dowód obrazowy zgodności z webem, a brak dowolnego z nich czerwieni bramkę.

## Werdykt

Cztery nowe sceny działają, a sprawdzone przeze mnie liczby Operatora się zgadzają. Kryterium 1 nie jest jednak spełnione: tabela (a) pomija złoża pod lasem, a to zwykły stan nowej mapy. Glina pod lasem ma osobny klucz (`zloze = 'glina'`), którego nie pokazuje żadna z 61 scen. Usunięcie tego modelu z portu nie czerwieni ani jednej sceny ze złożami.

Kod portu jest w tym miejscu zgodny z webem. Brakuje wierszy tabeli i ROI, nie poprawki w `src/`.

## Ustalenia

1. Brak złóż pod lasem w tabeli i w scenach (`rust-port/renderer/tests/gpu_web_compare/catalog.rs:100-120`, `:141-158`; README, sekcja „Deposits and improvements").
   - Web: las nie blokuje złoża. `applyDepositToHex` (`gra/src/map/gen-helpers.ts:12329-12338`) zostawia `Nakladka.Las` i wpisuje `hex.zloze = rule.id`. Rysuje to `buildStyledResourceOverlayBase`, `case 'glina'` (`gra/src/render/styleResources.ts:495`).
   - Pomiar generatorem weba z pinu, 3 mapy 60x40 (ziarna 1, 2, 3), liczba heksów:

   | złoże | pod lasem | bez lasu |
   |---|---|---|
   | glina | 159 (klucz `zloze = 'glina'`) | 193 (nakładka `zloze_gliny`) |
   | miedź | 79 | 47 |
   | sól | 31 | 62 |
   | cyna | 15 | 43 |
   | złoto | 6 | 6 |

   - Mutacja: w `rust-port/renderer/src/models/improvements/zasoby.rs:604` ramię `"glina"` zwraca `None`. Sceny `map_flat`, `map_flattened`, `map_hills`, `map_mountains`, `resources`, `small_objects` zostają zielone w medium i high. W danych map pozostałych scen `zloze = 'glina'` nie występuje. Łapie to tylko test danych `models_are_bit_identical_to_web`.
   - Raport wymienia pod lasem tylko konia i nie podaje lasu wśród wariantów niepokazywanych.
   - Próba: podstawiłem na chwilę glinę pod lasem, glinę pod lasem z `glinianka`, sól pod lasem na równinie, miedź pod lasem na wzgórzu i `kopalnia_miedzi` na zalesionym wzgórzu. Wszystkie ROI przeszły w obu jakościach bez zmiany progów, więc uzupełnienie nie wymaga zmian w `src/`.
2. Brak dwóch kluczy ze starych zapisów: `zloze = 'owce'` i `zloze = 'bydlo'` (`styleResources.ts:500`, `:503`; port `zasoby.rs:609-610`). Web i port rysują je jako znacznik złoża, inną ścieżką niż nakładki `ZlozeOwiec` i `ZlozeBydla` (te idą warstwą ulepszenia). Operator uwzględnił stary zapis z koniem pod lasem, więc te dwa klucze też wymagają ROI albo powodu z plik:linia.
3. Pominięte warianty terenu osiągalne w grze. Surowa sól stoi także na wzgórzu i górze (9 i 16 heksów w tym samym pomiarze), a scena ma ją tylko na płaskim (`catalog.rs:111`). `droga_brukowana` może stać na każdym lądzie, także na wzgórzu i górze (`improvement-build.ts:1076`), a `roads` pokazuje ją tylko na płaskim. Tabela ma dla obu kluczy tylko jeden wariant, bez podania powodu.

## Co sprawdziłem i się zgadza

- Zakres: 7 plików commita mieści się w allowliście; diff od bazy zawiera poza nimi tylko dispatch. `src/`, progi i `gra/` bez zmian. Przeczytałem cały diff.
- `entry.ts`: `syncImprovementDecorForHex` odpowiada `main.ts:16877-16946`.
- Negatywy braku: 62 z 62 czerwone w medium i w high, za każdym razem na ROI usuniętego obiektu.
- Zamiany: 62 z 66 czerwonych w każdej jakości (kopalnie, cztery metale, zwierzęta, fort i posterunek). Cztery zielone to kopalnia miedzi i żelaza, w webie ten sam model. Złóż lamy i konia zamienionych na owce lub bydło nie powtarzałem, stąd 66, a nie 72.
- Tabela README: kolumna SSIM poprawnej sceny zgodna z moim pomiarem dla wszystkich 62 obiektów w obu jakościach.
- Poz. 45: `hills` bez farmy ma 0,6765 / 0,6623, czerwone. Brak owiec w `hills` nadal przechodzi (0,9749 / 0,9656), łapie go `map_hills` owce@15,8 w obu jakościach.
- Stare sceny: porównałem 57 scen bazy z nową wersją w obu jakościach. Klatki weba i portu różnią się tylko w `hills`; `scene.json` jest identyczny we wszystkich.
- Klatki obu stron czterech nowych scen obejrzałem w high: bez widocznych różnic.
- Uwaga Operatora o znaczniku trwającej wycinki jest słuszna: web go rysuje (`main.ts:16958-16973`), port nie, a pole w DTO leży poza allowlistą. To osobny temat, nie wada tej rundy.

ZMIANY/COMMIT: brak zmian; oceniany commit 2fd3147c237d7f73bcd132e07fa6881e4a1e7057

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium i high (61 scen) | OK / OK |
| fmt --check (1.100.1) | OK |
| clippy -D warnings bez cech i z gpu (1.100.1) | OK / OK |
| cargo test bez cech | 853 passed, 0 failed |
| cargo test z gpu, --test-threads=1 | 996 passed, 0 failed, bez pominięć z powodu braku adaptera |
| cargo +1.88 check z gpu | OK |
| actionlint (rust-renderer.yml), git diff --check | OK / OK |
| i18n-kod-en | 0 trafień, 2 ostrzeżenia (`Nakladka::Brak`) |

Nie uruchomiłem: src-tauri i `rust-port/client` (`src/` bez zmian) oraz bramek frontendu z planu. Przyrostu czasu z raportu nie mierzyłem osobno.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem ponowny Evaluator
DEPLOY/PUSH: NIE WYKONANO

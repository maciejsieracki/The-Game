# EVALUATOR r4: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: gałąź tematu połączona ze świeżym wip kompiluje się i ma zielone testy w całości.

Cel rundy nie jest spełniony na dzisiejszym wip. W trakcie oceny do wip wszedł nowy test renderera `view_frame_decor.rs` bez pola `zloze_ukryte`, więc po scaleniu testy renderera znowu się nie kompilują. Potrzebny jest jeden wiersz. Sama praca Operatora jest poprawna: na jego gałęzi wszystko jest zielone, a tego pliku w chwili jego pomiaru nie było.

## Ustalenia do naprawy

1. `rust-port/renderer/tests/view_frame_decor.rs:206` (plik z wip, commit 936803d9b, dział D1). Na scaleniu 11ba87d4c z wip 4ef5487d8: `error[E0063]: missing field zloze_ukryte in initializer of HexDynDto`, wiersz 194, bez gpu i z gpu.
   - Poprawka: scalić najnowszy wip do gałęzi tematu, po `zloze: None,` dopisać `zloze_ukryte: None,` i powtórzyć bramki.
   - Sprawdzone: z tym wierszem renderer ma 839 zielonych i 2 pominięte bez gpu oraz 962 zielone i 3 pominięte z gpu.
   - Git nie zgłasza tu konfliktu.

To drugi taki przypadek w tym temacie. Każdy nowy test z literałem `HexDynDto` w wip zepsuje scalenie od nowa, dlatego Final Control i integracja powinny nastąpić zaraz po poprawce, z ponowną kompilacją testów renderera na aktualnym wip.

## Kryteria rundy

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Pole w `view_frame_objects.rs` i w każdym innym literale | Na gałęzi: tak, wszystko się kompiluje. Po scaleniu z wip 4ef5487d8: brakuje w `view_frame_decor.rs` | PRAWDA na gałęzi, FAŁSZ po scaleniu |
| 2. PRZED błąd, PO zielone | Na bazie 2bc54a471 powtórzony E0063 w `view_frame_objects.rs:59`; PO zielone | PRAWDA |
| 3. Diff rundy | Cały przeczytany: `view_frame_objects.rs` (1 wiersz), jeden test w `scene.rs`, dispatch, raport 22. Kod produkcyjny i `gra/` bez zmian | PRAWDA |
| 4. `r3d_sejw_stan_3d` | 22/22, test bez zmian | PRAWDA |
| 5. merge-tree bez konfliktów | wip f033250f095abce7369dc54a5021abd9a3a3c5f6: kod 0, drzewo c3a4fba23a5b883309bdb58c020f300e0b84c1f0 | PRAWDA |

Baza rundy to czyste scalenie: jej drzewo jest identyczne z `git merge-tree` dla 44ef1afbc i 889af5088.

## Zmiana w src-tauri/src/gpu3d/scene.rs

Zasadna i mieści się w kryterium 3 rundy.

- Na bazie rundy test `window_map_object_rules_come_from_the_engine` jest czerwony w wierszu 2970, tak jak podał Operator.
- Test nie został osłabiony: nadal sprawdza, że okno nie rysuje węgla, i dodatkowo, że ukrywa go ramka silnika.

| Mutacja (cofnięta) | Wynik |
|---|---|
| Surowe `zloze` w `build_hex_dyn_for_era` | 2 czerwone: test okna oraz limit rozmiaru w `render_payload_fog_tests.rs:265` |
| Usunięte dopisywanie do `zloze_hidden` w `map_object_rules` | wszystko zielone, 178/178 |

Druga mutacja pokazuje, że liczenie `zloze_hidden` w oknie nie ma już wpływu na żaden test. Patrz uwaga 1.

## ZMIANY/COMMIT

Oceniany commit: 11ba87d4c49bf3d307505603d0a7fb044378e59d. Evaluator nie zmienia kodu i nie commituje; ten raport jest nieśledzony w worktree tematu.

## TESTY

| Bramka | Gałąź 11ba87d4c | Scalona z wip 2c643c075 | Scalona z wip 4ef5487d8 |
|---|---|---|---|
| renderer bez gpu | 834 | 834 | **nie kompiluje się** |
| renderer z gpu | 955 | 957 | **nie kompiluje się** |
| engine: cztery wskazane pliki testów | 139 | 139 | 139 |
| view-model | 130 | 130 | nie uruchamiano |
| client | 189 | 189 | 189 |
| src-tauri --lib | 33 | 33 | 33 |
| src-tauri --features gpu3d --lib | 178 | 178 | 186 |
| front `*.test.mjs` | 365 | 412 | 426 |
| tsc, `npm run check` | czyste | czyste | czyste |

Poza dwiema zaznaczonymi pozycjami zero czerwonych. Wyniki gałęzi zgadzają się z raportem 22. Najnowszy wip f033250f0 różni się od 4ef5487d8 tylko dwoma plikami w `dyspozycje/`, więc ostatnia kolumna go opisuje.

Na gałęzi czyste są też: clippy `-D warnings` i fmt dla renderera (z gpu) i src-tauri (z gpu3d) oraz `git diff --check`.

Nie uruchomiono: aplikacji Tauri (zakaz), harnessów DOM, clippy i fmt dla engine, view-model i client oraz na drzewach scalonych.

## UWAGI (nie dla Obrony)

1. `map_object_rules` w scene.rs liczy ukrycie złóż z epoki patrzącego, a ramka z epoki fotela głównego. Potwierdzam uwagę Operatora: dziś bez skutku, ale po D3-30 okno może ukryć złoże, które web pokazuje. Runda 4 nie pozwala zmieniać kodu produkcyjnego, więc to osobna pozycja dla D1/D2: usunąć liczenie `zloze_hidden` w oknie.
2. Zapas rozmiaru DTO jest mały tylko w sztucznym teście mgły: 494 005 B przy limicie 500 000 B. Zwykła odpowiedź startowa ma 350 756 B.
3. Stopki dwóch commitów Operatora zawierają nazwę modelu wbrew dispatchowi. Operator to zgłosił i podał powód (ustawienie sesji). Do rozstrzygnięcia przed publikacją przez orkiestratora.

BLOKADY: ustalenie 1
RUNDY: 4/5
NASTĘPNY KROK: Obrona (scalenie najnowszego wip, jeden wiersz, bramki), potem od razu Final Control
DEPLOY/PUSH: NIE WYKONANO

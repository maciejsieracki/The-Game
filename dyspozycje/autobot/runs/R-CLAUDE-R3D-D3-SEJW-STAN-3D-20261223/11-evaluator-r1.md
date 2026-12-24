STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SEJW-STAN-3D-20261223
GOAL: wiadomo i pilnuje tego test, że po zapisie i wczytaniu gry okno 3D dostaje z silnika dokładnie to samo, co przed zapisem, a każdy wyjątek jest nazwany i porównany z webem.

## Wynik

Test działa i łapie zgubione dane. Do poprawy przed Final Control są trzy rzeczy: jeden niesprawdzony wiersz tabeli, jedna luka w pilnowaniu listy i jedno niepełne zdanie w raporcie. Źródeł gry nie dotyczą.

## ZMIANY/COMMIT

- Oceniany commit: 39cf35707c62220b9dd98b49042a7d4a9ce406d2.
- Zakres względem 6cc2d97f5 (dispatch): tylko `rust-port/engine/tests/r3d_sejw_stan_3d.rs` i `10-operator-r1.md`. Zgodny z allowlistą.
- Evaluator niczego nie zmienił w kodzie i nie commitował.

## Kryteria końca

| Nr | Ocena | Dowód |
|---|---|---|
| 1 tabela pól | PRAWIE | wszystkie pola obu DTO są (rozpisanie bez `..` w teście); wiersz `battle` ma w kolumnie web „nie sprawdzano” (ustalenie 1) |
| 2 round-trip | PRAWDA | gra z generatora, 4 tury, marsz, oblężenie, cuda, ulepszenia, dwa fotele, wczytanie do innej sesji; niepustość pól sprawdzana przed porównaniem |
| 3 jawne wyjątki | PRAWDA, z luką | różnica spoza listy, martwy wyjątek i nowy niewypełniony liść czerwienią test (zmierzone); lista `LISCIE_BEZ_POKRYCIA` nie jest pilnowana (ustalenie 2) |
| 4 stabilność | PRAWDA | trzeci zapis równy drugiemu co do bajtu; różnica zapisu 1 i 2 ograniczona do planów marszu |
| 5 mutacje | PRAWDA | zmierzone niżej |
| 6 kandydaci | PRAWDA | K1 i K2 potwierdzone własną próbą, K3 odczytem `render_frame.rs:442` i `main.ts:16281` |

## TESTY (własny świeży worktree)

| Bramka | Wynik |
|---|---|
| r3d_sejw_stan_3d | 13/13 |
| p4_364_fog_save | 6/6 |
| p4_save_load_bridge | 36/36 |
| view_overlays_siege_wonder_save | 6/6 |
| bridge_contract | 34/34 |
| clippy nowego testu `-D warnings` | czysto |
| rustfmt nowego pliku, `git diff --check` | czysto |

Stanu PRZED nie mierzyłem osobno; commit nie zmienia źródeł ani istniejących testów.

Mutacje i próby własne:

| Zmiana | Wynik |
|---|---|
| zapis bez mgły | czerwony: `fog.state[]`, `territory` |
| zapis bez planów marszu | czerwony: `overlays.pathRoute` |
| zapis bez oblężeń i cudów | czerwony: `sieges`, `wonders`, `cities[].besieged` |
| zapis bez fortów i `siege_city` | czerwony: `territory`, `fog`, `buildHighlight` |
| `dimmed` zasilone zaznaczeniem, którego zapis nie niesie | czerwony: `units[].dimmed` |
| usunięty wpis `units[].dimmed` z listy bez pokrycia (symulacja nowego, pustego pola) | czerwony |
| `dimmed` zmienione ze stałej na wartość ze stanu, równą `true` | ZIELONY, choć lista nadal mówi „stale false” (ustalenie 2) |
| `serde_json` z `float_roundtrip` | czerwony „martwy wyjatek units[].hp”, czyli K1 ma trafną przyczynę |
| oblężenie bez wojsk przy murach, zapis i wczytanie | nadal 1 oblężenie, czyli K2 potwierdzone |

Linie weba z listy wyjątków sprawdzone w pinie 07d2fbd72 i zgodne: main.ts 13074-13080, 46283, 46368-46371, 47031, 37237, 46412, 47326, 47328; `game/planned-march.ts:462`; `game/save.ts:682`. Liczby „29 649 z 199 999” z K1 nie powtarzałem.

## USTALENIA

1. `10-operator-r1.md`, wiersz `battle` tabeli RenderLayersDto: kolumna web mówi „nie sprawdzano”, a kryterium 1 wymaga linii weba dla każdego pola. Z odczytu pinu: `buildSaveGameSnapshot` (main.ts:37171) nie ma odmowy zapisu w trakcie bitwy, a obsługa Ctrl+S (main.ts:44013-44017, `doQuickSave` 37512) nie sprawdza `isBattleSceneOpen()`. Port odmawia (`SiegeBattleInProgress`, playable.rs:2637, decyzja DL-SLB-1). To wygląda na różnicę portu wobec weba, której raport nie nazywa. Oczekiwane: uzupełnić wiersz liniami weba (zapis i wczytanie) i dopisać różnicę do kandydatów, z odwołaniem do DL-SLB-1.
2. `rust-port/engine/tests/r3d_sejw_stan_3d.rs`, `LISCIE_BEZ_POKRYCIA` i `sprawdz_ze_jest_co_zgubic`: wpis, który przestał być prawdziwy, nie jest wykrywany. Zmierzone: `units[].dimmed` zmienione ze stałej na wartość ze stanu, test 13/13 zielony. Lista wyjątków ma kontrolę martwych wpisów, ta nie ma. Oczekiwane: asercja, że każda pozycja listy istnieje wśród liści ramek i nadal ma wszędzie wartość domyślną; inaczej test każe usunąć wpis. Do tego mutacja potwierdzająca.
3. `10-operator-r1.md`, wiersz `viewer`: „wraca” dotyczy tylko fotela. `viewer.fogActive` powstaje z `PlayableFogSession.fog_on` i `reveal_all_land` (playable.rs:1457, render_frame.rs:952 i 1019), których zapis nie niesie; po wczytaniu zawsze jest wartość startowa z `for_new_game`. Dziś niewidoczne, bo to przełączniki deweloperskie bez komendy mostu. Web też nie zapisuje `fogOn` (main.ts:12801, 13579). Oczekiwane: jedno zdanie w tabeli z tym wyjaśnieniem.

BLOKADY: brak

## Uwagi

- `git merge-tree` ze świeżym wip nadal nie był uruchomiony; jest wymagany przed Final Control.
- Worktree ewaluacji i `.target` usunięte. Natywnej aplikacji nie uruchamiano.

RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenia 1-3), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

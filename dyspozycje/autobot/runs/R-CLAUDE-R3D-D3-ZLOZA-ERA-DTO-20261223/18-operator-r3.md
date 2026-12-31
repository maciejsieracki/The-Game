# OPERATOR r3: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ZLOZA-ERA-DTO-20261223
GOAL: DTO render_session ujawnia na mapie dokładnie te złoża, które web pokazuje na mapie, czyli według epoki fotela głównego.

Wszystkie cztery ustalenia są wykonane. Jedna rzecz musi się zdarzyć przy integracji: scalenie z wip przechodzi bez konfliktów, ale test renderera `view_frame_objects.rs` przestaje się kompilować. Wystarczy jeden wiersz (niżej, „Scalenie z wip").

## Ustalenia

1. **Dopisek „RUNDA 3/5": wykonany.**
2. **Panel kafla: zrobione.** `hexInfoPanel.ts` pokazuje `zlozeUkryte`, gdy nie ma `zloze`. Nowy test sprawdza cztery przypadki: ukryte złoże daje tekst z silnika, pełna mgła nic, widoczne złoże zwykłą nazwę, brak złoża nic.
3. **Hot-seat: zrobione.** `zloze` i `zlozeUkryte` liczą się razem, z epoki fotela głównego, tak samo dla każdego patrzącego.
4. **Lama: bez zmian w kodzie**, bo przypadek nie występuje (niżej). `merge-tree` wykonany.

## Fotel główny w silniku

- **Wskazanie:** stała `HUMAN_OWNER_ID = 1` (turn_war_inputs.rs:82), odpowiednik `HUMAN_PLAYER_ID` (playable.rs:48) i webowego ownera 0. Tak samo liczone są już limit miast i podświetlenie budowy (render_frame.rs, `player_era`).
- **Web:** nakładka czyta `overlayDepositEra`, czyli `player.era` (main.ts:13713, :13771). Tooltip dostaje `currentEra: player.era` (:6815). `switchActiveHuman` (:13896) tej epoki nie zmienia.
- **Fotel główny odpadł** (bez miast i jednostek): wpis zostaje w `state.players`, więc nadal decyduje jego epoka. W webie obiekt `player` też istnieje zawsze.
- **Brak gracza 1 w stanie:** epoka startu gry, nie epoka patrzącego. Kod produkcyjny nie usuwa wpisów z `state.players`. Web nie ma odpowiednika tego przypadku.

Oba przypadki brzegowe sprawdza test `zloza_gdy_fotel_glowny_odpadl_albo_go_nie_ma`.

## Lama

Heks z nakładką lamy nie może mieć zarazem ukrytego metalu:

- web dosiewa lamę tylko na heksach bez `zloze` (inca-llama-seed.ts, `if (hex.zloze) continue`), a na pinie nikt w `gra/src` tej funkcji nie woła;
- port ma ten sam warunek (start_position.rs, `seed_inca_llama_deposits`) i też jej nie woła;
- ramka sesji zna tylko nakładki `brak` i `las` (render_frame.rs:379, `terrain_labels`).

Gdyby stan zaczął nieść lamy, reguła „ukryj dla cywilizacji spoza Andów" wymaga osobnej obsługi. Dziś jest to luka G3 renderera.

## ZMIANY/COMMIT

Commit kodu: 95a17c4fa71458c590983422d8f4db3df8b7f7e2 (gałąź lokalna claude-wip/d3-zloza-era). Raport jest w następnym commicie.

- `engine/src/domain/render_frame.rs`: `viewer_hex_state` zastąpione prywatnym `hex_state_of`, bez parametru patrzącego. Nowe publiczne `build_render_frame_with_deposit_facts` przyjmuje epoki jako argument; `build_render_frame` woła je z epokami ze stanu. Powód: stan nie niesie różnych epok foteli, a test ma sprawdzać pełną ramkę.
- `engine/tests/p4_364_render_frame.rs`: test dwóch foteli przerobiony (cztery pary epok, oba fotele), do tego test przypadków brzegowych.
- `frontend-v2/src/ui/hexInfoPanel.ts` i `hexInfoPanel.test.mjs`: wiersz podpowiedzi i test.
- `map_view.rs`, `view-model/src/map.rs`, `renderer/src/improvements/sync/mod.rs`, `client/tests/zloza_era_session.rs`: tylko komentarze.

Kształt DTO bez zmian od r2. `gra/` nietknięte.

## Kryteria końca

1. PRAWDA (tabela w r1, uzupełnienie w r2).
2. PRAWDA. Jedna reguła, `is_deposit_visible`.
3. PRAWDA w nowym brzmieniu: przy epokach foteli 1/3, 2/3, 3/1 i 3/2 oba widzą zestaw z epoki fotela głównego.
4. PRAWDA. Panel pokazuje podpowiedź.
5. PRAWDA, bez zmian od r2.
6. PRAWDA. Compact 341 817 B przy limicie 500 000 B.

## TESTY

PRZED (r2): p4_364_render_frame 51/51, hexInfoPanel i renderPayload razem 17/17, compact 341 817 B.

PO, na gałęzi:

| Bramka | Wynik |
|---|---|
| engine --lib | 241/241 |
| bridge_contract | 34/34 |
| p4_1b_map_view / p4_364_dto_bridge / p4_364_render_frame | 12/12, 5/5, 52/52 |
| view-model, client, renderer (bez gpu) | wszystkie zielone |
| src-tauri --lib | 22/22 |
| front: hexInfoPanel + renderPayload | 18/18 |
| front: pełny zestaw `*.test.mjs` | 218/218 |
| tsc, `npm run check` | czyste |
| clippy `-D warnings`: engine, view-model, renderer (bez gpu i z gpu) | czyste |
| clippy client | czerwony poza zmianą: engine/src/bridge.rs:34 (MSRV), engine_bridge_renderer.rs:23 (nieużyty import) |

`rustfmt` uruchomiony na render_frame.rs i p4_364_render_frame.rs; w pozostałych plikach Rust zmieniły się tylko komentarze. `git diff --check` dla zmian r3: czysto. Dla całej gałęzi wskazuje jedną spację w cytowanej łatce w raporcie 14 (wiersz 86), nie w kodzie.

Mutacje (wszystkie cofnięte z kopii pliku):

| Mutacja | Wynik |
|---|---|
| M1 powrót do epoki patrzącego | 2 czerwone: test dwóch foteli i test przypadków brzegowych |
| M2 panel bez wiersza podpowiedzi | 1 czerwony |
| M3 panel bez blokady pełnej mgły | 2 czerwone |

Nie uruchomiono: testów renderera z cechą gpu (tylko kompilacja w clippy), aplikacji Tauri (zakaz), harnessów DOM.

## Scalenie z wip

- `git merge-tree --write-tree HEAD FETCH_HEAD`, wip 5c099ece1b76c6379bf15ec06b8afeb79b3f9130: kod 0, brak konfliktów, drzewo 7fb8331b9e5c396ee133e6e9cad1e2d0fb9f9f40 (HEAD = 95a17c4fa).
- **Błąd kompilacji po scaleniu.** Wip dodał `rust-port/renderer/tests/view_frame_objects.rs`, który buduje `HexDynDto` bez nowego pola: `error[E0063]: missing field zloze_ukryte` (wiersz 59). Tego pliku nie ma na gałęzi, więc bez scalenia nie mogę go poprawić. Poprawka przy integracji, po `zloze: None,`:

```diff
                 zloze: None,
+                zloze_ukryte: None,
```

- Próba na tymczasowym drzewie scalonym z wcześniejszym wip 903b4da27, z tą poprawką (drzewo już usunięte):
  - view_frame_objects: 1 zielony, 1 pominięty;
  - clippy renderera z gpu: czyste;
  - p4_364_render_frame 52/52, bridge_contract 34/34;
  - src-tauri --lib 24/24, compact 341 817 B;
  - front 284/284, tsc i `npm run check` czyste.
- Między 903b4da27 a 5c099ece1 wip zmienił jeszcze 29 plików w rust-port i src-tauri. Dla nowszego wip sprawdziłem tylko konflikty i listę plików z literałem `HexDynDto`; pola brakuje nadal wyłącznie w `view_frame_objects.rs`.

## UWAGI

- Epoka w silniku jest nadal stała przez całą partię (U2 z r1), więc różnica między fotelami jest dziś widoczna tylko w teście.
- Okno 3D nie rysuje jeszcze złóż (U4 z r1).
- Stopka commita r3 jest zgodna ze zleceniem.

BLOKADY: brak; przy integracji konieczny jeden wiersz w view_frame_objects.rs
RUNDY: 3/5
NASTĘPNY KROK: Evaluator, potem Final Control z własnym pomiarem merge-tree
DEPLOY/PUSH: NIE WYKONANO

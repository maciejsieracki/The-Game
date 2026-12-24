STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223
GOAL: podświetlenie heksów pod budowę ulepszenia w GetRenderFrame wskazuje dokładnie te heksy, które wskazałby web dla tej samej mapy ze złożami i rzekami.

Etap: Obrona, runda 1. Data: 2026-12-23. Baza: 5b00246570aba1b7ad911fd9757861651ebdcbf8. Pin web: 07d2fbd72.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Wpis „overlays.buildHighlight zrodla spoza stanu” (`rust-port/engine/src/domain/render_frame.rs:345-353`) opisuje teraz oba braki:
   - `produced`: „nakladka tylko Brak / Las (nakladki zloz zawsze puste); teren tylko z 4 rodzajow PlayableTerrain”.
   - `reason`: „Rozbieznosc z webem: stan nie ma zloz zapisanych w nakladce (Nakladka.Zloze*, D4-21 i D3-29) ani pelnego terenu (plytkie morze = woda, gory = wzgorza, las zakrywa wzgorze; D4-7)”, z przykładem glinianki (118 zamiast 72) i warzelni soli (72 zamiast 10).

   Zgodność opisu z kodem: `build_terrain` (ten sam plik) zwraca tylko `Overlay::Brak` i `Overlay::Las`, a `playable_terrain_of` (`playable_map_gen.rs:543`) sprowadza teren do 4 rodzajów właśnie w ten sposób. Liczby heksów pochodzą z raportów Operatora i Evaluatora; w tej rundzie ich nie przeliczałem.

   Odesłania sprawdziłem w ZADANIA-DZIALOW.md na wip: D3-29 NAKLADKI-ZLOZ-DTO, D4-21 ZLOZA-NAKLADKA-STAN, D4-7 TERENY-8.

## ZMIANY/COMMIT

Commit poprawki: fa6127f2125f2e2883cac136aa4af7856a4bc7f7. Raport jest w następnym commicie tej samej gałęzi `claude-wip/d3-podsw`.

Zmieniony jest tylko `render_frame.rs`: teksty wpisu i jedno zdanie komentarza nad `RENDER_FRAME_STATE_DEFAULTS`. Komentarz mówił, że żadna pozycja tej listy nie jest rozbieżnością z webem, co po uzupełnieniu wpisu byłoby nieprawdą, więc nazywa teraz ten wyjątek. Logika bez zmian. Klucz `field` bez zmian, bo przypina go `p4_364_render_frame`.

Raport Evaluatora (`11-evaluator-r1.md`) leży w worktree niezacommitowany; nie ruszałem go.

## TESTY

PRZED to wyniki Operatora i Evaluatora na commicie bazowym, PO to własne uruchomienie.

| Bramka | PRZED | PO |
|---|---|---|
| r3d_podswietlenie_budowy | 10 zielonych, 1 pominięty (pomiar) | 10 zielonych, 1 pominięty (pomiar) |
| p4_364_render_frame | 48 | 48 |
| p4_364_dto_bridge | 5 | 5 |
| bridge_contract | 34 | 34 |
| --lib | 241 | 241 |

0 czerwonych. Clippy `--lib` z `-D warnings`, format pliku i `git diff --check`: czysto. Clippy testów nie powtarzałem, bo żaden test się nie zmienił.

`git merge-tree` bez konfliktów z lokalnie pobranymi wip (c733f8c68) i `claude-d3-zloza-era-dto-fc` (44ef1afbc).

Nie powtarzałem testów modułu budowy ulepszeń (`p4_1q6_2`, `view_overlays_build`, `improvements`, `p6_*`), `session_map_features`, mutacji ani pomiaru czasu, bo zmiana dotyczy samych opisów. Katalog `.target` usunięty.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO

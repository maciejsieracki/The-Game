# 11 EVALUATOR, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223
GOAL: DTO render_session niesie dokładnie te stany ulepszeń w toku, które web rysuje na mapie; nic ponad web.

## WERDYKT
Raport Operatora jest prawdziwy: web rysuje trwającą wycinkę lasu, a silnik Rust nie ma jej stanu ani komend, więc pole nie miałoby źródła. Etap kończy się opisem luki, jak nakazuje dispatch. GOAL pozostaje NIEOSIĄGNIĘTY: ten PASS nie znaczy, że DTO niesie wycinkę.

## ZMIANY/COMMIT
Oceniany efa1577904a8e2138a76b7b2b52d799562d74f32. Diff względem d2d838efc: dispatch i raport 10-operator-r1.md, oba w allowliście. Zero zmian w kodzie, `git diff --check` czysty.

## KRYTERIA (sprawdzone samodzielnie)
1. Tabela web -> DTO: PRAWDA. Odczytane w pinie 07d2fbd72:
   - `spawnClearingMesh` 16958-16974 dostaje sam klucz heksa, więc `turnsLeft` nie wpływa na obraz;
   - zwykłe ulepszenie powstaje od razu (16803-16816); filtr `pending` działa na podświetlenie (16374-16378) i ducha (15822-15826);
   - AI usuwa las od razu (42922 i dalej); cuda rysowane tylko ukończone (4205-4210, 4315-4318).
2. Pole i test silnik->DTO: NIE DOTYCZY, brak mechaniki. Potwierdzone:
   - `EngineCommand` (bridge.rs:47-183) nie ma budowy, wycinki ani cofnięcia;
   - `map.improvements` nie ma w kodzie produkcyjnym żadnego zapisu, tylko odczyty i pusta inicjalizacja (playable_map_gen.rs:484, 760);
   - `clearing_hex_keys` i `pending_undo_keys` są w render_frame.rs zawsze puste (1534-1535; `undo` 1083-1084).
3. Zapis/odczyt: NIE DOTYCZY. Sesja Rust odtwarza `PlayableState` (save_load.rs:209), który nie ma tych stanów.
4. Rozmiar DTO i bridge_contract: PRAWDA, zmierzone niżej.

## TESTY (własny świeży worktree, usunięty po pomiarze)
| Zestaw | Wynik |
|---|---|
| bridge_contract | 34/34 |
| p4_364_render_frame | 48/48 |
| p4_1q6_2_build_highlight | 5/5 |
| p6_8a_pending_improvements | 7/7 |
| save_load | 6/6 |
| view_overlays_siege_wonder_save | 6/6 |
| src-tauri --lib compact_render_session (168x120) | 1/1; pełny 5 073 783 B, kompaktowy 323 868 B |

Zgodne z raportem Operatora; testu rozmiaru Operator nie uruchamiał (napisał to jawnie).
Pominięte: clippy, fmt, front, view-model, client, reszta src-tauri --lib, bo kod się nie zmienił.

## UWAGI (nie wymagają Obrony)
- N1. Tabela nie wymienia w wierszu wycinki dwóch zdarzeń kończących ją wcześniej: założenie miasta na heksie (main.ts:16172-16173) i usuwanie lasu pod miastem (16199-16200). Są w surowym załączniku. Temat z mechaniką wycinki musi je objąć.
- N2. lasy-modele.ts:72-74 opisuje podmianę lasu na wariant "przetrzebiony" na czas wycinki. To instrukcja wpięcia, nie działający kod: `spawnClearingMesh` stawia tylko model `wyrab` na lesie. Nie portować z komentarza.
- N3. Kandydat 3 Operatora potwierdzony w kodzie: `BuildMap::new(hexes, Vec::new())` (render_frame.rs:1516) i `zloze: None` (1473), mimo że `snapshot_map_of` czyta rzeki i złoża z `map.features` (439-453). Opis luki (render_frame.rs:343-346) jest w tej części nieaktualny. Wada istniała przed tematem i nie dotyczy ulepszeń w toku; osobny temat. Skutku nie mierzyłem testem.

BLOKADY: brak dla etapu. GOAL czeka na mechanikę budowy i wycinki (osobny temat D6 + D3).
RUNDY: 1/5
NASTĘPNY KROK: Final Control; orkiestrator zakłada temat mechaniki i nie oznacza GOAL jako osiągniętego.
DEPLOY/PUSH: NIE WYKONANO

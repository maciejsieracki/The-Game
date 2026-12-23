STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223
GOAL: Test złotych map dowodzi, że dla 5 seedów i 3 rozmiarów (76x52, 108x74, 168x120) hash pełnej mapy z generatora portu jest równy hashowi mapy z webu przy tych samych genOpts.
ZMIANY/COMMIT: brak zmian Final Control. Oceniany stan: cee041baa16191a6cd5e98825245c259edb2a7af (scalenie ddb69fc0e, raport Obrony cee041baa).

## Orzeczenie per zarzut
1. NAPRAW, wykonane w ddb69fc0e; nic nie zostaje do poprawki. Zarzut był słuszny, a tezy odpowiedzi potwierdziły się w pomiarach poniżej.

## Baza i zakres
- merge-base z 552b823b9 = 552b823b9d92d103be55ad707cffc6b2e64d33fe. Rodzice ddb69fc0e: 69fe76cc8 i 552b823b9, zwykły commit scalający; raporty rundy 1 (198771230) są nadal w historii.
- `git diff --stat 552b823b9 cee041baa`: 13 plików, tylko testy złotych map, ich wektory i katalog runu. Zgodne z allowlistą rundy 2.
- Próbne scalenie z origin/rust-port-wip/civ3-claude-20261220 (b44aa32c2, nowszy niż 552b823b9) przez `git merge-tree`: bez konfliktów.

## Tabela kryteriów: runda 1
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R1-1. 15 przypadków, hash portu = hash webu, 4 typy w każdym rozmiarze, domyślne genOpts, inne seedy | `cargo test --locked --test <plik>`: 76x52 6/6, 108x74 5/5, 168x120 5/5. Wektory: seedy 17, 4711, 86420, 314159, 765432, każdy z 4 typów w każdym rozmiarze. Seedy w wektorach p6_m18_*: 1234 i 987654. genOpts pochodzą z uruchomionego kreatora webu; linie z main.ts są powtórzone w skrypcie i sprawdzane względem pinu | spełnione |
| R1-2. Zakres hasha, opis serializacji, hashe składowych | Odczyt golden.rs i gen_d4_golden_maps.mjs: 9 tych samych składowych w tej samej kolejności (keys, terrain, overlay, rivers, deposits, villages, riverPaths z rodzajem, starts, randCalls) oraz hash pełny; opis w obu plikach | spełnione |
| R1-3. Generator .mjs w repo, pin, powtarzalny wynik | Uruchomiony na `git archive 07d2fbd72 gra/src gra/data`. 76x52: cały plik identyczny (`cmp`). 108x74 wyspy/4711 i kontynenty/314159 oraz 168x120 ziemia/4711: linie identyczne z wektorami. Pozostałych 7 map nie generowano ponownie | spełnione (co najmniej 1 mapa każdego rozmiaru) |
| R1-4. Test woła generate z jawnymi opcjami | golden.rs woła `generate(..., Some(&options))`; grep `session_gen_opts` w testach tematu: 0 | spełnione |
| R1-5. Mutacja czerwieni test | Mutacja z R2-5: 2 z 5 map 108x74 czerwone. To mutacja przełącznika generatora, nie stałej liczbowej; mutacji stałej z rundy 1 nie powtarzano | spełnione |
| R1-6. Czas, bez #[ignore], podział według rozmiaru | grep `ignore` w trzech plikach testów: 0; podział na 3 pliki jest. Czas testów w profilu dev (`[optimized]`), maszyna mocno obciążona: 23,75 s, 104,93 s, 750,99 s | spełnione w części mierzalnej; reszta pod tabelą |
| R1-7. Rozbieżność wyjaśniona, hash nie dopasowany do portu | Przyczyna opisana w commicie e42cc4a57: skasowany znacznik złoża, a nazwa zostawała w DepositMeta. Naprawa jest w drzewie (generate.rs:992 i 1109). Hashe odtworzone z uruchomionego webu, także dla obu map, które ta naprawa zmienia | spełnione |

## Tabela kryteriów: runda 2
| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| R2-1. Scalenie 552b823b9, generate.rs i deposits.rs identyczne | `git diff 552b823b9 cee041baa -- rust-port/engine/src gra`: pusty; warunek `if b.sync_deleted_deposits` w generate.rs:992 i 1109 | spełnione |
| R2-2. Testy i bramki na połączonym drzewie | golden 76x52 6/6, 108x74 5/5, 168x120 5/5, genopts_session 11/11, m18_a 4/4, m18_b 5/5, m00 5/5; `cargo fmt --check` 0; `cargo clippy --locked --all-targets -- -D warnings` 0; `git diff --check` 0 | spełnione |
| R2-3. Wektory bez zmian wobec 198771230 | `git diff 198771230 cee041baa -- rust-port/engine/tests/p6_d4_golden_maps*`: pusty | spełnione |
| R2-4. Diff wobec 552b823b9 = pliki tematu | 13 plików, wszystkie z allowlisty | spełnione |
| R2-5. Wyłączenie sync_deleted_deposits czerwieni dwie mapy | generate.rs:791 `true` na `false`, test 108x74: 3 zielone, 2 czerwone: kontynenty/314159 (deposits, randCalls) i wyspy/4711 (deposits). Cofnięte przez kopię pliku, `git status` czysty | spełnione |

## Niezmierzone
- R1-1 i R1-6, treść raportu Operatora (tabela genOpts, czasy, opcje przy przekroczeniu 3 minut): zlecenie zabrania czytania katalogu raportów. Same genOpts i czasy zmierzono bezpośrednio.

## Uwagi, bez poprawki przed integracją
1. Test 168x120 trwał 751 s przy obciążeniu maszyny około 10, czyli dłużej niż 3 minuty z kryterium 6. Pojedyncze mapy trwały od 173 do 751 s. Zbioru nie wolno zmniejszać, a podział według rozmiaru jest zrobiony. Skrócenie czasu należy do osobnego tematu wydajności generatora. Pomiar pod obciążeniem nie jest miarą czasu na wolnej maszynie.
2. Wip ma już nowsze commity niż 552b823b9. Bramki uruchomiono na cee041baa, nie na drzewie scalonym z b44aa32c2.

TESTY: jak w tabelach; wszystkie wymagane bramki zielone.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

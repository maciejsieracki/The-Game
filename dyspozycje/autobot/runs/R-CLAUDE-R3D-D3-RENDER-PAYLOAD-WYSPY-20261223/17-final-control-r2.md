# FINAL CONTROL r2: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223

STATUS: PASS-WITH-NOTES (jedna poprawka przed integracją)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: Scalona gałąź D3-8 r4 + D3-24 ma zielone bramki tematu i kroki frontend-v2.yml dające się uruchomić w kontenerze, a limit 500 000 B jest dotrzymany.
STAN: 4fa4fcf316a8d1628367181d535ff4bc6428bb2f

## Najważniejsze

1. Trzy zarzuty są naprawione, a poprawione komentarze zgadzają się z moim pomiarem co do bajta.
2. Wszystkie kryteria tematu i rundy są spełnione na ocenianym stanie.
3. **Do naprawy przed integracją:** po scaleniu ze świeżym wip (402fcac45) clippy `-D warnings` w src-tauri jest czerwone przez dwie linie tego tematu. Wip podniósł `rust-version` do 1.88, co włączyło lint `manual_is_multiple_of`. Git nie zgłasza konfliktu, a workflow `rust-lint.yml` uruchamia to samo polecenie z `--all-targets`.

## Zarzuty

| Nr | Orzeczenie | Sprawdzenie |
|---|---|---|
| 1 | NAPRAW: zasadny, już naprawiony | Kontynenty 7, stan syntetyczny: hexState 181 248 B dla rzeźby "high", 173 868 B dla "low". Komentarz mówi teraz "relief high". Limit 230 000 bez zmian. |
| 2 | NAPRAW: zasadny, już naprawiony | Komentarz wskazuje `12-obrona-r1.md`. Plik istnieje, ma przegląd ustawień i największe wartości części. |
| 3 | NAPRAW: zasadny, już naprawiony | 49 miast we wszystkich 10 przebiegach domyślnych, 64 w 4 przebiegach `dense_wizard()`, 62 w `dense_wizard_earth()`. |

Pozostałe liczby w komentarzach też się potwierdziły: rzeki 68 127 B, `riverEdges` 46 004 B, `territory` 63 704 B, cztery pary "low" / "high" przy `dense_wizard()` oraz 61 miast na Ziemi z rzeźbą "low".

## Ustalenie do naprawy

1. `src-tauri/src/render_payload.rs:454` (`map.river_edges.hexes.len() % 2 != 0`) i `:564` (`frame.hex_state.hexes.len() % 3 != 0`): numery linii ze scalonego drzewa. Clippy zgłasza dwa błędy "manual implementation of `.is_multiple_of()`".
   - Sprawdzona poprawka: `!map.river_edges.hexes.chunks_exact(2).remainder().is_empty()` i `!frame.hex_state.hexes.chunks_exact(3).remainder().is_empty()`. Po niej clippy `--locked --all-targets -- -D warnings` jest zielone bez cech i z `gpu3d`, a fmt czysty (scalone drzewo). Testów po tej poprawce nie uruchamiałem.
   - Druga droga: najpierw scalić wip, potem użyć `is_multiple_of`, jak wip w sąsiednich liniach.
   - Zachowanie dekodera się nie zmienia. Po poprawce powtórzyć clippy na drzewie scalonym z aktualnym wip.

## Kryteria końca, część pierwsza

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. Koder i oba dekodery w nowym układzie, numer podniesiony, czytelne błędy | `WIRE_FORMAT` = 3 w Rust i we froncie. Testy nieznanego formatu i indeksów spoza zakresu przechodzą w `cargo test --lib` i `node --test`. | spełnione |
| 2. Bezstratność | Porównanie pełnych DTO po JSON w każdym stanie testów limitu i mojego przeglądu; front dekoduje wspólny wzorzec do pełnego JSON. | spełnione |
| 3. Limit 500 000 B: Kontynenty i Wyspy, 4 seedy, start i późna gra; pozostałe światy | `cargo test --lib`: 48/48. `cargo test --lib payload_limit -- --ignored --nocapture`: 13/13. Seedy 13732, 99, 7, 2026; Pangea i Ziemia seed 13732. | spełnione |
| 4. Uczciwa późna gra i zapas | 60 tur z komend silnika, mgła wyłączona, 49 do 64 miast; stan z ulepszeniami oznaczony jako SYNTHETIC. Największy stan z komend: 272 971 B. Największy syntetyczny: 446 226 B, zapas 53 774 B. | spełnione |
| 5. Przekroczenie = DECISION_REQUIRED | Żaden zmierzony stan nie przekracza limitu; stała 500 000 bez zmian. | spełnione (warunek nie zaszedł) |
| 6. Mutacje | Bez słownika: test limitu czerwony (Kontynenty syntetyczne 1 095 562 B). Bez indeksów heksów: czerwony (rzeki 97 970 B > 90 000 B). Błąd w jednym wpisie słownika: czerwony, "frame changed by encode/decode". | spełnione |
| 7. Czas | Wyspy 13732, start, mediana z 15 przebiegów, przed (60227c2c4) i po: kodowanie 23,6 i 14,6 ms, dekodowanie 18,8 i 9,4 ms, rozmiar 613 057 i 183 405 B. Testy `--lib`: 75,2 s (24 testy) i 112,0 s (48 testów), czyli 1,49 raza. Maszyna była współdzielona, więc czasy są orientacyjne. | spełnione |
| 8. Pełne DTO i komendy mostu bez zmian | `git diff` obu rund dla view-model, engine, renderer/src, gpu3d i gra/: pusty. | spełnione |

## Kryteria rundy 2

| Kryterium | Pomiar | Wynik |
|---|---|---|
| 1. `harness:mapa-duza` | Po: rc=0, 82 682 B, dekoder równy pełnemu DTO. Przed (plik z f40834f20): rc=2, "unsupported format 2, expected 3". Mutacja (dekoder bez `zlozeUkryte`): rc=1, czerwona równość z pełnym DTO. | spełnione |
| 2. Kroki frontend-v2.yml | `npm ci`, `node --test` (505 zielonych, 1 pominięty, 0 błędów), `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `typecheck`, `harness:mapa-duza`, `harness:newgame`: wszystkie rc=0. | spełnione |
| 3. `dense_wizard()` z rzeźbą "low" | Kontynenty 99: 446 226 B, zapas 53 774 B. Limit i asercje bez zmian. Ziemia używa rzeźby "high", bo z "low" ma 61 miast i nie przechodzi asercji liczby miast. | spełnione |
| 4. Odbiorcy czytają układ 3 | Wyszukanie `render_session` i `decodeRenderSession`: `main.ts` (4 wywołania z `format: 2`), `foundFirstCity.ts`, `saveLoad.ts`; wszystkie przez `decodeRenderSession`. Własną atrapę kompaktową buduje tylko `run-mapa-duza.mjs`. | spełnione |
| 5. Koder, dekodery i drut bez zmian względem r1 | `git diff --stat f40834f20 4fa4fcf31` dla `render_payload.rs`, `lib.rs` i `frontend-v2/src`: pusty. | spełnione |
| 6. merge-tree i kompilacja renderera z gpu | merge-tree z wip 402fcac45 bez konfliktów; `cargo test --features gpu --no-run` na scalonym drzewie rc=0. | spełnione |

Niezmierzone:
- kroki CI pobierania pinów i instalacji Playwright: użyłem obiektów Git i Playwright 1.63.0 już obecnych w kontenerze (wersja zgodna z CI);
- krok dowodu zrzutu: działa tylko po porażce harnessu.

## TESTY

| Bramka | Wynik |
|---|---|
| src-tauri `--features gpu3d --lib` | 205 zielonych, 17 pominiętych |
| renderer `view_frame_objects` | 1 zielony, 1 pominięty |
| renderer bez gpu / z gpu | 839 / 962 zielonych, 0 błędów |
| engine: `r3d_sejw_stan_3d`, `bridge_contract`, `p4_364_render_frame` | 162 zielone |
| client `cargo test` | 266 zielonych |
| clippy src-tauri `--lib --tests` | bez ostrzeżeń |
| fmt src-tauri i renderer, `git diff --check` | czysto |
| Scalone z wip 402fcac45: front | 590 zielonych, 1 pominięty; `check`, `typecheck` i `harness:mapa-duza` rc=0 |
| Scalone z wcześniejszym wip (sprzed ostatnich zmian D2): src-tauri `--lib` | 54 zielone, 13 pominiętych |
| Scalone z wip 402fcac45: clippy src-tauri | **czerwone, 2 błędy** (ustalenie 1) |

ZAKRES: merge-base z bazą rundy = f40834f20. Zmienione pliki: `run-mapa-duza.mjs`, `render_payload_limit_tests.rs` i raporty tematu; wszystkie na allowliście. Stopki commitów zgodne z dispatchem.
ZMIANY/COMMIT: brak zmian w kodzie, brak commita. Mutacje i przegląd ustawień wykonane w osobnych worktree, usuniętych po pracy.
BLOKADY: ustalenie 1 przed integracją.
RUNDY: 2/5
NASTĘPNY KROK: Obrona poprawia dwie linie z ustalenia 1 i powtarza clippy na drzewie scalonym z aktualnym wip.
DEPLOY/PUSH: NIE WYKONANO

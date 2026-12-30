# EVALUATOR r2: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224
GOAL: Jedno odświeżenie widoku na największej mapie jest wielokrotnie szybsze i nie zatrzymuje wątku głównego powłoki, a front dostaje dokładnie te same dane co dziś.
ZMIANY/COMMIT: oceniany ce1957d0cbb65ddab97e4744385d36ae1f0c139a. Evaluator nie zmieniał kodu i nie commitował.
TESTY: 900 z 900 odpowiedzi równych bajt w bajt; bramki zielone; wymagane mutacje czerwone.
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
```

## Wynik

Wszystkie sześć kryteriów rundy 2 jest spełnione. Nie znalazłem wady, którą trzeba naprawić przed Final Control.

PRZED zbudowałem sam: 23969a049 (wspólna gałąź D3) scalone z wip aeb0006e2, bez tego tematu. To dokładnie druga strona ostatniego scalenia, świeższa niż PRZED Operatora. Stany gry wygenerowałem na innym ziarnie (777 zamiast 13732).

| 672x476, mediany z 2 par po 3 powtórzenia | render_session PRZED | PO | get_state PRZED | PO |
|---|---:|---:|---:|---:|
| start | 1804 ms | 73 ms (25x) | 345 ms | 2,8 ms |
| gra, 20 tur | 1692 ms | 81 ms (21x) | 340 ms | 4,6 ms |
| rozkazy budowy i wycinki | 2245 ms | 79 ms (28x) | 445 ms | 4,5 ms |
| trwająca wycinka | 1938 ms | 75 ms (26x) | 399 ms | 4,3 ms |
| późna syntetyczna | nie mierzono | 178 ms | nie mierzono | 243 ms |

- Bez mgły przyspieszenie wynosi 27-31 razy. Pierwsza odpowiedź sesji jest szybsza co najmniej 12,5 raza.
- Późna gra: pojedyncza ramka w trybach budowy trwała PRZED 46-129 s.
- Obciążenie 1 min: 5,6-11,5 na 4 rdzeniach, bo obok pracowali inni agenci. PRZED i PO szły na zmianę.

## Kryteria końca

| # | Ocena | Dowód własny |
|---|---|---|
| 1 | PRAWDA | Porównanie wierszy bazy af2b2fdca, drugiej strony i wyniku: w `render_frame.rs` nie zginął żaden wiersz, w `lib.rs` tylko `.invoke_handler(guarded_commands(...`, zastąpiony przez `shell_commands`. Znaczników konfliktu nie ma, `generate.py --check` zgodny |
| 2 | PRAWDA | 876 par (28 stanów 168x120 i 4 stany 672x476, z mgłą i bez) oraz 24 pary późnej gry 672x476: 0 różnic. Obejmuje get_state, oba formaty render_session i tryby budowy |
| 3 | PRAWDA | 672x476: 21-31 razy. 168x120, 56 wariantów: render_session 4,7-27 razy, get_state 1,8-40 razy szybciej; żaden stan nie jest wolniejszy |
| 4 | PRAWDA | podwójna ramka, podwójna mapa, zgubiona droga i rozkazy poza wątkiem: każda czerwieni test |
| 5 | PRAWDA | payload_limit 13/13; gpu3d 378 zielonych, 0 czerwonych. `render_payload.rs` i testów limitu ten temat nie zmienia |
| 6 | PRAWDA | `check-new-code-en`: 0 trafień; zob. uwaga 1 |

Przy kryterium 3: ponad 5 % wolniejsze bywały tylko kroki trwające 0,04-6 ms (klony i zwalnianie DTO, koder, „get_state: silnik”), największe 0,41 → 0,59 ms i 4,2 → 6,0 ms. Kodu tych kroków temat nie zmienia, a odchylenia idą w obie strony. Całe odpowiedzi są szybsze w każdym stanie.

## Zakres diffu

Względem PRZED zmienione są tylko: `render_frame.rs`, `roads.rs`, dwa testy `odswiezanie_*`, `tests/suites/*`, `src-tauri/src/lib.rs`, dwa pliki testów w `src-tauri/src` i raporty tematu. Wszystko w allowliście. `bridge.rs`, view-model, client, frontend, `gpu3d/**`, renderer, `render_payload.rs`, `gra/` i `WERSJE.md` bez zmian z tego tematu. Stopki commitów zgodne z ustaleniem.

Przeczytałem cały diff `render_frame.rs`, `roads.rs` i `lib.rs`:
- `HexLook` zawiera wszystko, co czyta `hex_dyn_with`, w tym nowe `zloze_ukryte` (zależy od złoża i jego epoki).
- `turn_keys`, `city_states`, `deposit_facts` i `worker_fields` dochodzą do ramki jak po drugiej stronie.
- Blokady: pamięć mapy, potem silnik. `after_main_thread` czeka już bez blokady silnika. `siege_answer` i `notify_state_changed` tylko przekazują dane i nie czekają na wątek główny.
- Straż strony panelu działa przed wątkiem silnika, na wątku głównym. Komendy `save_slots` nie używają silnika i zostają na wątku głównym.

## Bramki (własny worktree, ce1957d0c)

| Bramka | Wynik |
|---|---|
| silnik `cargo test --no-fail-fast` | 5904 / 0 / 8 pominiętych |
| src-tauri `--lib` | 99 / 0 / 15 |
| src-tauri `--lib --features gpu3d` | 378 / 0 / 26 |
| `payload_limit -- --ignored` | 13 / 0 |
| view-model, client, renderer | 162 / 0, 329 / 0, 854 / 0 |
| `node tests/bridge_contract.cjs`, pełny | zielony |
| clippy 1.100.1 `-D warnings`: silnik, src-tauri z gpu3d i bez; fmt | zielone |
| `+1.88.0 check --locked`: silnik, src-tauri | zielone |
| front: `npm ci`, `tsc --noEmit`, `npm run check` | zielone |
| front: `node --test` | 813 / 0 / 5 pominiętych |
| `node tools/bramki-przed-push.mjs` | kod 0, nic czerwonego ani niesprawdzonego; długie bramki uruchomione osobno, jak wyżej |

Wyniki zgadzają się z raportem Operatora.

## Własne mutacje

| Mutacja | Wynik |
|---|---|
| podwójna ramka, podwójna mapa, rozkazy we własnych wątkach, zgubiona droga | czerwone |
| zgubiona straż panelu; straż przeniesiona za wątek silnika | czerwone (test czyta źródło) |
| promień terytorium o 1 mniejszy | czerwona |
| pamięć mapy bez sprawdzenia generacji | zielona, bez skutku: ten sam teren daje tę samą mapę, a starą sesję odrzuca silnik |
| rzeka pominięta w `render_map` | zielona, bez skutku: ścieżki rzek nie czytają `river_present` |
| epoka złoża poza `HexLook` | **zielona**, uwaga 2 |
| awaria rozkazu bez odpowiedzi do frontu | **zielona**, uwaga 3 |

Pozostałych mutacji Operatora (M4-M11, M13-M16) nie powtarzałem: na obciążonej maszynie jedna mutacja silnika trwała ok. 10 minut. Jedną własną (porównanie sąsiednich wyglądów) przerwałem z tego samego powodu.

## Uwagi, bez wymogu naprawy

1. `render_frame.rs`, opis `build_render_frame_with`: dwa przepisane wiersze polskiego akapitu dalej mają polskie słowa („filtr”, „tylko przy aktywnej mgle, inaczej”). Bramka szuka polskich znaków, więc ich nie widzi. Warto przetłumaczyć cały akapit przy najbliższej zmianie.
2. Żaden test nie pilnuje, że epoka złoża jest częścią `HexLook`. Kod jest poprawny. Różnicę dałyby dopiero dwa heksy o tym samym wyglądzie i złożu, ale z inną epoką.
3. Żaden test nie pilnuje, że po awarii rozkazu front dostaje błąd (`with_engine_thread`). Test sprawdza tylko, że następne rozkazy działają.
4. Kolejność „zdarzenie przed odpowiedzią” na żywej stronie nadal potwierdza tylko kod i test czytający źródło. Do sprawdzenia przy próbie natywnej.

## Dla integracji

`merge-tree` ze świeżym wip fa4c965b5 daje konflikty tylko w `tests/suites` (README, g04-g12). Rozwiązuje je `generate.py`. W kodzie konfliktów nie ma. Tego nowszego wip nie testowałem.

## Czego nie sprawdziłem

Uruchomionej aplikacji (zakaz) i zachowania kolejki zdarzeń na żywym Tauri. Opisu podpięcia postępu dla D2-33 nie weryfikowałem w kodzie tauri; sam test kolejności postępu jest zielony.

Moje worktree, binarki, stany i `.target` są usunięte.

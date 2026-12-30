# EVALUATOR r1: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224
GOAL: Jedno odświeżenie widoku na największej mapie jest wielokrotnie szybsze i nie zatrzymuje wątku głównego powłoki, a front dostaje dokładnie te same dane co dziś.
ZMIANY/COMMIT: oceniany e7088cc50 (kod 4a9abcb89), baza af2b2fdca. Evaluator nie zmieniał kodu i nie commitował.
TESTY: własny pomiar i porównanie bajtów, pełny zestaw silnika zielony, 9 z 10 własnych mutacji czerwonych; 6 testów src-tauri czerwonych tak samo na bazie.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
```

## Wynik

Nie znalazłem wady, którą Obrona musi naprawić przed Final Control. Przyspieszenie i równość danych potwierdziłem własnym pomiarem, na innym ziarnie niż Operator (4242 zamiast 13732), z binariami zbudowanymi przeze mnie z bazy i z ocenianego commitu.

Mapa 672x476, release, PRZED i PO na zmianę (mediany z 2 przebiegów po 3 powtórzenia; „późna” to jedno powtórzenie):

| Stan | render_session PRZED | PO | pierwsza w sesji PO | get_state PRZED | PO |
|---|---:|---:|---:|---:|---:|
| start | 1527 ms | 73 ms (21x) | ok. 203 ms | 315 ms | 4,8 ms |
| gra, 20 tur | 1628 ms | 74 ms (22x) | ok. 204 ms | 325 ms | 6,1 ms |
| późna, mgła | 50 549 ms | 269 ms (pierwsza w sesji) | 271 ms | 711 ms | 232 ms |
| późna, bez mgły | 48 543 ms | 270 ms (pierwsza w sesji) | 263 ms | 497 ms | 169 ms |

- Obciążenie 1 min podczas pomiaru: 2,6-3,8 na 4 rdzeniach.
- **Bajty:** 60 z 60 odpowiedzi PRZED i PO równych (`cmp`): 4 typy świata na 168x120 i kontynenty na 672x476; get_state i oba formaty render_session; start, gra, późna; z mgłą i bez.

## Zakres diffu

Zgodny z allowlistą. Zmienione są: `render_frame.rs`, `roads.rs`, dwa nowe testy `odswiezanie_*`, `tests/suites/*` (`generate.py --check` zielony), `src-tauri/src/lib.rs`, dwa nowe pliki testów w `src-tauri/src` i raport. `bridge.rs`, view-model, frontend, `gpu3d/**`, renderer i `gra/` bez zmian. `git diff --check` czysty.

## Kryteria końca

| # | Ocena | Dowód własny |
|---|---|---|
| 1 | PRAWDA | tabele są w raporcie; całe odpowiedzi zmierzyłem sam. Rozbicia PRZED na kroki (scena, `build_map_view` itd.) nie powtarzałem |
| 2 | PRAWDA | 21-22x; pierwsza odpowiedź sesji ok. 7,5-8x |
| 3 | PRAWDA dla odpowiedzi, z uwagą | 168x120, 16 stanów, 3 pary po 5: render_session 5,3-23x, get_state 2,2-34x szybciej. Ponad 5 % wolniejsze wyszły tylko drobne kroki: klony i zwolnienia DTO (0,03-0,6 ms, produkcja klonów nie robi) oraz w dwóch stanach ledwo „get_state: silnik” (1,22 → 1,28 i 1,08 → 1,17 ms), którego kod się nie zmienił |
| 4 | PRAWDA | 60/60 plików równych |
| 5 | PRAWDA | test losowy i test kosztu zielone; mutacje „zgubiona droga” i „znów kwadratowo” czerwone |
| 6 | PRAWDA w teście i odczycie kodu | patrz niżej; bez próby natywnej |
| 7 | PRAWDA | licznik składań (1,1) przy pierwszej odpowiedzi i (0,1) przy odświeżeniu; mutacja czerwona |
| 8 | PRAWDA | trzy wymagane mutacje czerwone |

### Kryterium 6: odczyt

- Obie komendy idą do jednej kolejki FIFO i jednego wątku; wątek główny tylko dopisuje zadanie.
- `siege_answer` działa pod blokadą silnika, ale tylko wkłada odpowiedź do skrzynki i nie czeka na wątek główny. `notify_state_changed` to wysłanie do kanału.
- `after_main_thread` czeka już po zwolnieniu blokady silnika. W kodzie okna 3D wątek główny bierze blokadę silnika tylko przy starcie autopilota. Nie widzę drogi do zakleszczenia.
- tauri-runtime-wry 2.11.4: `eval_script` i `run_on_main_thread` wołane spoza wątku głównego idą przez ten sam `proxy.send_event` (`src/lib.rs:235-255`), więc zdarzenie jest obsłużone przed końcem oczekiwania.
- `set_map_view`, `focus_map3d` i `gpu3d_input` zostały na wątku głównym i mogą teraz wyprzedzić trwający rozkaz silnika. Nie czytają silnika, więc wynik się nie zmienia.

## Web (pin 07d2fbd72)

Potwierdzone: `buildScene` w `gra/src/main.ts:2173` i `:44769`, `refreshFog` od `:13475`, `collectRoadKeys` zwraca `Set` (`gra/src/map/improvement-build.ts:1745`).

## Bramki (własny worktree)

| Bramka | Wynik |
|---|---|
| src-tauri `cargo test --lib` | 65 zielonych, 15 pominiętych |
| src-tauri `payload_limit -- --ignored` | 12 zielonych, 1 czerwony (`..._seed_99`: 518 220 B przy limicie 500 000 B) |
| src-tauri `--lib --features gpu3d` | 277 zielonych, 5 czerwonych, 22 pominięte |
| src-tauri clippy bez i z `gpu3d`, fmt, `+1.88.0 check --locked` | zielone |
| silnik `--lib` | 266 zielonych |
| silnik `cargo test --no-fail-fast`, pełny zestaw | zielony, kod 0 (Operator go nie uruchomił) |
| silnik clippy, fmt, `+1.88.0 check --locked`, `generate.py --check` | zielone |
| klient `cargo test`, clippy | zielone |

Wszystkie 6 czerwonych testów uruchomiłem na bazie af2b2fdca: te same nazwy są tam również czerwone. Nie są skutkiem tej zmiany.

## Własne mutacje

| Mutacja | Wynik |
|---|---|
| druga ramka przy odświeżeniu | czerwona |
| każdy rozkaz we własnym wątku | czerwona |
| `invoke_handler` bez wątku silnika | czerwona (test czyta źródło) |
| brak oczekiwania po zdarzeniach | czerwona (test czyta źródło) |
| zgubiona droga | czerwona |
| `collect_road_keys` znów kwadratowe | czerwona |
| `HexLook` bez miasta na wiosce | czerwona |
| promień terytorium o 1 mniejszy | czerwona |
| pominięte odsłonięcie rzek na starcie | czerwona |
| `movement_map_of`: ostatni zamiast pierwszego wpisu ulepszeń | **zielona**, patrz uwaga 1 |

## Uwagi, bez wymogu naprawy

1. `render_frame.rs`, `movement_map_of`: przepisywania ulepszeń nie pilnuje żaden test. Jedyny odbiorca, `can_found_city` (`state.rs:3066`), czyta z mapy tylko teren, więc wyniku to nie zmienia. Wystarczyłoby `sight_map_of`, a `movement_map_of` można usunąć przy okazji.
2. Zmiana przy błędzie, zgłoszona przez Operatora: ramka wewnętrznie sprzeczna trafi do frontu, zamiast dać błąd komendy. Dla poprawnych ramek dane są te same.
3. Kolejność „zdarzenie przed odpowiedzią” na drodze do strony potwierdza tylko odczyt kodu i test czytający źródło. Do sprawdzenia przy najbliższej próbie natywnej.
4. Zgłoszenia poza allowlistą są zasadne: `playable_movement.rs:94` (`ruch_mapa_from_state`) nadal szuka ulepszeń liniowo dla każdego kafla. Warto naprawić przed komendami budowy ulepszeń.

## Dla integracji

Po świeżym fetchu `merge-tree` z `origin/rust-port-wip/civ3-claude-20261220` pokazuje więcej konfliktów niż w raporcie Operatora: `render_frame.rs`, `src-tauri/src/lib.rs` i `tests/suites/*` (README, g01-g08, g11, g12). Sama baza ma konflikt w `render_frame.rs` i README. `lib.rs` i `render_frame.rs` trzeba scalić ręcznie i potem powtórzyć testy `odswiezanie`; `tests/suites/*` wygenerować przez `generate.py`.

## Czego nie sprawdziłem

Uruchomionej aplikacji (zakaz), `bridge_contract.cjs`, testów frontendu (bez zmian w diffie) i `bramki-przed-push.mjs`.

Worktree kontrolne, binaria, stany i `.target` usunięte.

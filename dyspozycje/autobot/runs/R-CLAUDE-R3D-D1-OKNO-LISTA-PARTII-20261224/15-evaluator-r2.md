# EVALUATOR, runda 2: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224
GOAL: Scalony kod działa: okno pokazuje puls oblężenia, tryb budowy i kolory właścicieli jak na gałęzi D1-52 (16b19a200), a niezmienione partie nadal nie są kopiowane.

Wynik: wszystkie kryteria R2-1 do R2-7 są spełnione i nie znalazłem wady do naprawy. Klatki są identyczne bajtowo z 16b19a200, a siedem z siedmiu moich mutacji daje czerwony test.

## ZMIANY/COMMIT

Oceniany commit: 2c0ff2329ef3d29ee7b42f6764887a1241030703. Evaluator nie zmienił kodu i nie commitował.

- Diff względem bazy rundy (119a97603): 4 pliki, wszystkie w allowliście: `src-tauri/src/gpu3d/scene.rs`, `build_ghost.rs`, `runtime.rs` i `rust-port/renderer/tests/web_compare_marks/mod.rs`. Przeczytany w całości.
- Diff całego tematu względem 16b19a200: bez zmian w gra/, engine, view-model i client. `git diff --check` bez uwag.
- W testach D1-51 i D1-52 zmieniły się tylko typy oraz doszły nowe warunki. Żaden warunek nie został osłabiony ani usunięty.

## Kryteria

| Nr | Wynik | Pomiar własny |
|---|---|---|
| R2-1 | spełnione | renderer (z gpu i bez), src-tauri (z gpu3d i bez), client i engine_inputs kompilują się; testy zielone (sekcja TESTY) |
| R2-2 | spełnione | `pulse_siege_batches` (scene.rs:1377) woła `Arc::make_mut` tylko dla pierścienia i sprite'a, a bez oblężenia kończy od razu. Test sprawdza tożsamość partii i wymaga dokładnie 2 pierścieni i 2 sprite'ów |
| R2-3 | spełnione | `BuildView::batches` (build_ghost.rs:297) zwraca te same `Arc`; test porównuje kolejne klatki przez `Arc::ptr_eq` |
| R2-4 | spełnione | klucz tabliczki obejmuje położenie, medalion i paski z kolorem właściciela, a model żetonu jest porównywany w całości z materiałami. Relacja i przyciemnienie są w modelu. Test okna porównuje listę ze zwykłym eksportem po każdej z 5 zmian |
| R2-5 | spełnione | ten sam test wymaga tabliczek oświetlonych z normalnymi i równości z eksportem |
| R2-6 | spełnione | `run.sh all`: medium rc=0, high rc=0. Porównanie `cmp` plików rust.png, map.json i scene.json z klatkami zrobionymi osobno z 16b19a200: 171/171 w medium i 171/171 w high (57 scen) |
| R2-7 | spełnione | tabela niżej: zakresy obu rund nakładają się w każdym scenariuszu |

Zachowanie „zmiana samego koloru dociera do tabliczki, a nie do modelu” sprawdziłem w webie: `gra/src/render/units.ts` na pinie 07d2fbd72, funkcja `sync`, przebudowuje żeton przy zmianie kategorii, typu, relacji, właściciela lub zaokrętowania. Koloru nie ma w tym warunku. Port robi tak samo.

### Mutacje własne

Każda osobno, cofnięta z kopii pliku; po serii `git status` był czysty.

| Mutacja | Wynik |
|---|---|
| kopia całego znacznika w pulsie | czerwony: `siege:4#1~-- does not pulse` |
| kopia samego ducha | czerwony: `ghost:kopalnia_miedzi@128,63#4~-- copied` |
| kopia samej warstwy kopalni | czerwony: `mine-eligible:range-overlay-relief-drape copied` |
| klucz tabliczki bez medalionu | czerwony: `medallion shows` |
| klucz tabliczki bez pasków i koloru | czerwony: `colour: list == exports` |
| porównanie żetonu bez materiałów | czerwony: `dimmed: list == exports` oraz `wonder: list == exports` |
| brak pulsu | czerwone 3 testy, w tym obraz okna |

### Pomiar (R2-7)

Release, 8 serii na przemian (runda 1 = 3ba124eae, potem runda 2), po 15 powtórzeń w serii. Mediana z median w ms, w nawiasie zakres.

| Scenariusz | Runda 1 | Runda 2 |
|---|---|---|
| `apply`: zmiana ulepszenia | 23,86 (18,81-29,83) | 22,93 (19,09-23,92) |
| lista: zmiana ulepszenia | 33,96 (28,05-39,07) | 32,61 (28,43-35,36) |
| `apply`: najechanie | 20,32 (16,81-24,65) | 19,48 (16,62-21,34) |
| lista: najechanie | 2,71 (2,61-2,73) | 2,62 (2,50-4,34) |
| lista: poziom zoomu | 2,19 (2,15-2,26) | 2,18 (2,12-2,31) |
| `apply`: mgła jednego heksa | 22,11 (17,09-26,65) | 20,69 (17,59-22,48) |
| lista: mgła jednego heksa | 43,77 (36,22-50,49) | 42,36 (35,73-45,91) |
| lista: klatka ruchu | 2,29 (2,23-2,42) | 2,31 (2,22-2,64) |
| 400 ikon, kamera stoi | 0,11 (0,11-0,12) | 0,11 (0,11-0,13) |
| 400 ikon, kamera w ruchu | 0,38 (0,37-0,39) | 0,38 (0,36-0,44) |

Różnica 0,08 ms przy kamerze w ruchu z raportu Operatora nie powtórzyła się. Alokacji i żywej pamięci nie mierzyłem; liczby Operatora (207,3 i 207,2 MB) są niepotwierdzone przeze mnie.

## TESTY

Świeży worktree na 2c0ff2329, clippy, fmt i testy na cargo +1.100.1.

| Bramka | Wynik |
|---|---|
| renderer: fmt, clippy bez cech i z gpu | rc=0 |
| renderer: test z gpu, `--test-threads=1` | 996 zielonych, 0 czerwonych, 3 ignorowane |
| renderer: test bez cech | 853 zielone, 0 czerwonych, 2 ignorowane |
| engine_inputs: check | rc=0 |
| src-tauri: fmt, clippy z gpu3d i bez | rc=0 |
| src-tauri: test --lib z gpu3d | 312 zielonych, 0 czerwonych, 11 ignorowanych, 0 wpisów SKIPPED |
| client: clippy i test | rc=0, 293 zielone |
| cargo +1.88 check: renderer i src-tauri | rc=0 |
| bramki-przed-push: szybkie | 5 z 5 zielonych, w tym i18n-kod-en i git-diff-check |

Liczby zgadzają się z raportem Operatora. Bramek długich skryptu i bramek „tylko CI” (Windows, tauri-gpu3d) nie uruchamiałem. Restart maszyny przerwał ocenę po bramkach powyżej; klatki stanu ocenianego, mutacje i pomiar wykonałem po nim na tym samym worktree.

## UWAGI (bez działania w tym temacie)

- Pierścień i miecze w pulsie kopiują co klatkę także swoją małą geometrię. R2-2 dopuszcza to wprost.
- Pomiar nie ma scenariusza klatki z oblężeniem ani z duchem budowy. Kryterium wymagało tych samych scenariuszy co w rundzie 1.

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control, runda 2
DEPLOY/PUSH: NIE WYKONANO

Worktree Evaluatora, katalog target i klatki usunięto.

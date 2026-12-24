STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224
GOAL: Dla skrajnych udziałów lądu i skrajnych gęstości świata mapa portu jest identyczna z mapą webu, a strzeże tego test z wektorami z uruchomionego pinu.
ETAP: Final Control, runda 1. Stan badany: dec31f2ce6c9dc8e2c3efb95097b0c010d60d1a3, świeży worktree (usunięty po pracy).

## ZMIANY/COMMIT
Merge-base z bazą = 07653f29fb85bab810c0cd27042e18257eb3e05e (baza jest przodkiem). Diff wobec bazy: 8 plików, 1044 dodane wiersze, wszystkie w allowliście: `tests/p6_d4_land_modes.rs`, `tests/p6_d4_land_modes_vectors/**` (4 pliki), katalog runu (3 pliki). Zero zmian w `rust-port/engine/src` i w `gra/`. Final Control nie zmieniał kodu i nie commitował.

## ZARZUTY
Brak zarzutów i odpowiedzi, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## KRYTERIA KOŃCA (pomiar własny)
Generator = `gen_land_modes.mjs` uruchomiony na `git archive` pinu 07d2fbd72. Własna sonda (plik tymczasowy, niecommitowany) porównywała mapę portu z mapą webu funkcją `compare::differences`.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Zbiór wartości kreatora i granice | `git show`/`git grep` na pinie: ląd 80,70,60,50,40,30,20% (`newGameMapDefaults.ts:460`; suwak ukryty dla Ziemi, `newGameFlow.ts:1645`); typy Kontynenty, Pangea, Wyspy, Ziemia (`newGameMapDefaults.ts:42`, `ui-params.json:124`); pięć osi Mało/Normalnie/Dużo (`ui-params.json:204,219,234,264,279`; `newGameFlow.ts:2113-2120`); granice 0,15 i 0,85 (`newGameMapDefaults.ts:481`, `gen-helpers.ts:3453,3714,3860,3947,5240`) | fakty potwierdzone; obecność w raporcie: patrz „Niezmierzone” |
| 2. Test `resolve_land_fraction` | tryb `resolve` na pinie, `cmp` z `web-resolve-land.json`: identyczne bajt w bajt; 96 wierszy = 4 typy × 24 wejścia (poniżej, na i powyżej granic, brak opcji, brak wartości, NaN, nieskończoności); `resolve_land_fraction_equals_web` ok | spełnione |
| 3. Co najmniej 40 konfiguracji heks po heksie | 125 zmierzonych map, 125 identycznych, 0 różnic (teren, nakładka, rzeki, krawędzie, złoża, wioski, starty, liczba losowań): 28 z wektorów testu, 97 na nowych seedach. Malenki 106, Mały 19. 15/20/80/85% dla każdego typu na obu rozmiarach; każda oś low i high oraz wszystkie osie naraz dla każdego typu (Malenki); co najmniej 2 seedy na typ | spełnione |
| 4. Limit 10 min | limit 600 s: jeden TIMEOUT, Malenki/kontynenty/seed 31031/80% = NIE_ZMIERZONO, poza liczbą 125; zastępczo zmierzone 70% (seed 31032), a 80% na seedzie 21002; oba zgodne | spełnione |
| 5. Rozbieżności | w 125 mapach 0 rozbieżności; brak zmian w `src`, nic do naprawy. Najwięcej losowań w mapie: 2 040 239, czyli poniżej progu ok. 4,9 mln z pozycji 25 | spełnione (brak przypadków) |
| 6. Nowy test | 7 testów ok, 0 ignored, 49,06 s w profilu testowym używanym przez CI (limit 3 min); wszystkie typy, oba skraje lądu, oba skraje każdej osi (`vectors_cover_every_extreme`). 28/28 wektorów odtworzonych z pinu identycznie. Lista konfiguracji: plik `konfiguracje.tsv`, 142 wiersze wg `git diff --stat` | spełnione dla testu; treść listy: patrz „Niezmierzone” |
| 7. Co najmniej 3 mutacje | M1 `params.rs` min + 0,01: 4 testy czerwone (resolve, pangea, kontynenty, wyspy). M2 `params.rs` próg lasu bez odjęcia: `density_numbers_equal_web` czerwony. M3 `masks.rs` `cluster_radius` pangei + 0,05: `pangea_maps_match_web` czerwony. Cofnięte z kopii pliku | spełnione |
| 8. Zielone testy | `p6_d4_land_modes` 7/7, `p6_d4_golden_maps` 6/6, `p6_d4_golden_maps_108x74` 5/5, `p6_d4_genopts_session` 11/11, `mapgen_gen_opts` 6/6 | spełnione |

### Niezmierzone
Polecenie dla Final Control zakazuje czytania katalogu raportów, dlatego nie sprawdzono dwóch rzeczy:
- czy raport Operatora zawiera zestawienie z kryterium 1 (same fakty ustalono niezależnie, wyżej);
- treści `konfiguracje.tsv` z kryterium 6 (potwierdzono tylko istnienie i liczbę wierszy). Zgodność map oparto na własnych pomiarach, nie na tej liście.

## TESTY
Pięć testów z kryterium 8: zielone. `cargo fmt --check`: 0. `cargo clippy --locked --all-targets -- -D warnings`: 0. `git diff --check`: 0.

## UWAGI (nie wymagają poprawki)
1. Mutacja M2 nie zmieniła żadnej mapy testu: próg szumu lasu, tak jak próg pustyni, chroni tylko `density_numbers_equal_web`. Sama oś lasu wpływa na mapę (Ziemia, las high wobec domyślnego: 96 heksów nakładki). Oś pustyni nie zmieniła tam żadnego heksa, zgodnie z komentarzem w teście.
2. Dla Ziemi udział lądu nie zmienia mapy webu (15% = 20% = 85% na seedzie 24001), więc te przypadki nie rozróżniają udziałów. To zachowanie webu, port je odtwarza.
3. Na Małym kontynenty 80% i 85% zmierzono na jednym seedzie (483 s i 535 s w webie). Osie gęstości mierzono tylko na Malenkim.

## BLOKADY
brak

## RUNDY
1/5

## NASTĘPNY KROK
Push -fc przez kierownika działu, potem integracja orkiestratora.

DEPLOY/PUSH: NIE WYKONANO

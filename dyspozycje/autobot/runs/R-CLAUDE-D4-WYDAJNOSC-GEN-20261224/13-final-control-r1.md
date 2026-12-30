STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-WYDAJNOSC-GEN-20261224
GOAL: Wiadomo, która faza i która pętla odpowiada za skok czasu generacji przy 60-80% lądu, czy web robi tę samą pracę, i port nie robi więcej pracy niż web ani nie jest od niego wolniejszy w tej fazie.

# Wynik

- Rozstrzygnięcie PARYTET potwierdzone moimi przebiegami portu i webu. Wszystkie 5 zarzutów jest naprawionych w 7b403f566, nic nie zostaje do poprawy przed integracją.
- 10 z 10 map: ta sama mapa w porcie i w webie, a w fazie `riversFill` port zużywa wielokrotnie mniej CPU.
- `m-60-2` (LIMIT_CZASU): web znów nie skończył w 30 min, więc zgodność całej mapy pozostaje NIE_ZMIERZONO. Mój web doszedł do 65 mln heksów A* (38% pracy portu) i miał do tego miejsca te same liczniki co port.

Sposób: świeży worktree na 7b403f566, własna kopia silnika i pinu webu (`git archive` 07d2fbd72), narzędzia pomiaru z commitu. Kopia portu do pomiaru bez instrumentacji różniła się od commitu tylko modułem `wprof`, przykładem `gen_measure` i widocznością `gen_options` w `canon.rs`.

# Orzeczenia per zarzut

„ODDAL” oznacza tu: zarzut był zasadny, poprawka jest w commicie i ją sprawdziłem, dalsza naprawa niepotrzebna.

1. **ODDAL (naprawione).** Port na m-60-2, mój przebieg: 578,5 s CPU, `riversFill` 577,9 s, 1 833 nieudane wymuszenia, 42 914 źródeł, skrót 323235a11085e2a3. Wszystkie liczniki równe tym z commitu. Prototyp: 250,5 s i ten sam skrót. Web: przerwany po 1800 s (rc=137), 13 z 13 zapisów postępu równych portowi.
2. **ODDAL (naprawione).** Raport podaje koszt jako liczbę prób razy heksy A* na próbę. Iloczyn sprawdzony na moich licznikach: 9 722 981 / 10 420 = 933 i 172 372 019 / 42 914 = 4 017.
3. **ODDAL (naprawione).** Kod potwierdzony: port `trib_trace.rs:88` ma `Vec<String>` z liniowym `contains` i `remove`, web `gen-helpers.ts:8324` ma `Set`, ale też przegląda cały zbiór przy wyborze minimum. Liczby narzutu odtworzone co do jednostki na m-80-17, m-80-18 i m-60-2 (na m-60-2 `contains` 2 963 185 452, wybór minimum 3 098 692 567). Uzasadnienie PARYTETU trzyma się: przy 40 mln heksów web 754,1 s CPU, port 127,6 s.
4. **ODDAL (naprawione).** `pomiar/surowe/gates.txt` jest w commicie, kończy się wierszem GATES_DONE, wszystkie `rc=0`. Ścieżka w `10-operator-r1.md:181` jest poprawna.
5. **ODDAL (naprawione).** Stara liczba usunięta. Nowa (1 716 wywołań, 2,473 z 8,950 s zegara) zgadza się z `port-time-m-80-17.txt`. U mnie też 1 716 wywołań, 5,6 z 17,5 s zegara na bardziej obciążonej maszynie (podobny udział).

# Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Identyczne wejście; 6 map 60-80% (3 wolne, 2 szybkie z CSV), 2 kontrolne, 2 mapy 168x120; limit 30 min | `web-one.mjs count …` i `gen_measure <przypadek> 2`: `genopts_equal=1`, `map=EQUAL` i jeden skrót na 10/10 map. W CSV: m-80-17 20,6 s, m-80-3 45,6 s, m-80-18 95,5 s (wolne); m-60-17, m-70-20, m-80-8 2,1-3,5 s (szybkie); m-60-2 LIMIT_CZASU. Kontrolne m-20-1 i m-40-1, duże s-kont-1 i s-pang-1 | spełnione |
| 2. CPU i zegar obu stron, fazy, liczniki | Tabele raportu porównane z plikami surowymi; własny pomiar niżej. Liczniki identyczne z commitem na 10/10 map | spełnione (web m-60-2: NIE_ZMIERZONO) |
| 3. Przyczyna: faza, funkcja, plik:linia, wielkość wejścia, dowód | `git show 07d2fbd72:gra/src/map/gen-helpers.ts` i pliki `mapgen/` portu: podane linie wskazują właściwe funkcje. Licznik: m-80-8 ma 0 nieudanych wymuszeń i 73 źródła, m-80-18 ma 264 i 10 420, m-60-2 ma 1 833 i 42 914 | spełnione |
| 4. Rozstrzygnięcie dla każdej mapy | Różnią się najwyżej 3 liczniki z 50 na mapę, zawsze na korzyść portu; `riversFill` w porcie tańszy na 10/10 map. m-60-2: PARYTET w części zmierzonej, reszta NIE_ZMIERZONO | spełnione |
| 5. Przy PARYTECIE: kod bez zmian, kandydat na przyspieszenie z prototypem i ryzykiem | `git diff --stat d9025d09 HEAD -- rust-port gra`: pusto. `PROTO=1 gen_measure`: te same skróty na 10/10 map i na m-60-2; m-80-18 77,3 → 49,8 s, m-60-2 578,5 → 250,5 s | spełnione |
| 6. Znacznik 1 na co najmniej 3 mapach 168x120 | `gen_measure <g168-…> 1` i `2` na kontynentach 86420, wyspach 17, ziemi 4711: liczniki obu znaczników identyczne. CPU bez liczników, znacznik 1 / 2: 35,1 / 46,2, 93,0 / 115,0 i 17,8 / 18,6 s | spełnione, patrz uwaga 1 |
| 7. Strażnik bez zegara | Kod się nie zmienił, więc test nie jest wymagany | nie dotyczy (warunek spełniony) |
| 8. Zielone testy | `cargo test --locked`, toolchain 1.100.1: golden_maps 16/16, relief_seeds 24/24, biome_stats 17/17, genopts_session 11/11, suite_guard 7/7 | spełnione |

Niemierzalne: zgodność całej mapy m-60-2 z webem, bo web przekracza limit 30 min. Dispatch przewiduje na to zapis NIE_ZMIERZONO i raport go podaje.

## Mój pomiar map (CPU w sekundach)

Obie strony z przebiegu z licznikami; „port bez” to port bez instrumentacji.

| Mapa | web | port bez | web `riversFill` | port `riversFill` |
|---|---|---|---|---|
| m-20-1 | 11,1 | 1,5 | 7,0 | 0,6 |
| m-40-1 | 27,5 | 2,2 | 16,9 | 1,6 |
| m-60-17 | 50,4 | 1,7 | 20,1 | 1,1 |
| m-70-20 | 44,2 | 4,1 | 25,6 | 2,5 |
| m-80-8 | 75,0 | 4,7 | 29,8 | 2,7 |
| m-80-17 | 177,8 | 18,2 | 141,7 | 11,9 |
| m-80-3 | 574,9 | 40,0 | 559,9 | 34,0 |
| m-80-18 | 1184,2 | 77,3 | 1177,8 | 67,9 |
| s-kont-1 | 276,6 | 44,0 | 188,9 | 35,7 |
| s-pang-1 | 36,1 | 10,0 | 4,3 | 2,9 |

# Uwagi (nie wymagają poprawki przed integracją)

1. Czasy CPU mocno zależą od obciążenia maszyny. W moich przebiegach bez liczników znacznik 2 wyszedł wolniejszy na kontynentach 86420 i wyspach 17. Z licznikami na kontynentach nadal był wolniejszy (35,4 / 40,9 s), a na wyspach szybszy (116,0 / 102,7 s). Liczniki pracy są identyczne, więc wniosek „regresji nie ma” opiera się na licznikach, nie na czasie.
2. Raport podaje, że na wolnych mapach `riversFill` jest w porcie 14-21 razy tańszy. U mnie było 12-17 razy. Kierunek ten sam, dokładna krotność to szum.
3. Faza `forest` bywa w porcie wolniejsza niż w webie (s-pang-1 u mnie 0,34 s wobec 0,14 s). Raport to ujawnia w uwadze 2. To ułamek sekundy i nie jest to faza skoku.
4. Z 27 map LIMIT_CZASU zmierzono jedną. Ta sama przyczyna na pozostałych 26 to wniosek, co raport mówi wprost.

ZMIANY/COMMIT: sprawdzony 7b403f566a73efbf5566b65e754e495b2e445903; merge-base z bazą = d9025d09dce3d4c3ded16518d02fde42beaeaedd. Wszystkie zmienione pliki leżą w `dyspozycje/autobot/runs/R-CLAUDE-D4-WYDAJNOSC-GEN-20261224/**`, czyli w allowliście. Final Control nie zmieniał kodu i nie commitował; ten raport jest niezacommitowany.

TESTY: poza kryterium 8 — `cargo fmt --check` rc=0; `cargo clippy --locked --all-targets -- -D warnings` rc=0; `git diff --check` czysto; KOD-EN 0 trafień. Katalog CARGO_TARGET_DIR, worktree kontrolny i kopie pomiarowe usunięte.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO

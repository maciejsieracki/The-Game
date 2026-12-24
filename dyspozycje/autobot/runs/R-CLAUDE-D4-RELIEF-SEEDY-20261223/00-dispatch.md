TEMAT: R-CLAUDE-D4-RELIEF-SEEDY-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT per rola: haiku/high dla Operatora, Evaluatora, Obrony i Final Control (przydział orkiestratora dla tej pozycji)

## WYZWALACZ
Pozycja 25 sekcji D4 w ZADANIA-DZIALOW.md, z uwagi Final Control pozycji 11 (R-CLAUDE-D4-START-HEX-20261223).

## KONTEKST
Operator i Evaluator pozycji 11 zmierzyli, że mapa portu różni się od webu kilkoma heksami reliefu: Malenki/wyspy/555001/40% lądu/relief high (2 heksy), Standardowy/wyspy/1/20% lądu (6 heksów). Według Operatora: relief high na 3 z 7 seedów, medium w 1 z 11 konfiguracji. Pomiar był na bazie 20d43dc10, PRZED naprawą złóż z pozycji 6 (sync_deleted w mapgen/deposits.rs i generate.rs). Hipoteza kierownika działu, niesprawdzona: przyczyna mogła być ta sama, bo relief chroni heksy ze złożami, a dane skasowanych złóż były nieaktualne. Pozycja 24 zmierzyła też różnice 2-10 heksów sesji przy gęstościach medium (Malenki/wyspy/42, Mały/wyspy/808, Mały/ziemia/4242, Standardowy/kontynenty/1234, 30% lądu), przypisane brakowi worldDensity, naprawionemu w pozycji 6.
Port: rust-port/engine/src/domain/mapgen/{generate.rs,relief.rs,coverage.rs,deposits.rs,landsea.rs,coast.rs}. Web (pin 07d2fbd72): gra/src/map/generator.ts, gen-helpers.ts. Gotowe wzorce generatorów wektorów i porównania pełnej mapy: rust-port/engine/tests/p6_d4_golden_maps_vectors/, p6_d4_genopts_vectors/, p6_d4_start_hex_vectors/.

## GOAL
Dla tych samych genOpts i seeda mapa portu jest identyczna z mapą webu także na seedach zgłoszonych jako rozbieżne, a dowodzi tego test z tymi seedami.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Pomiar PRZED na bazie tego tematu: wszystkie konfiguracje wymienione w KONTEKŚCIE porównane z webem heks po heksie (teren, nakładka, rzeki, złoża, wioski, starty). Raport podaje liczbę i rodzaj różnic; brak różnic też jest wynikiem.
2. Przegląd: co najmniej 40 dodatkowych konfiguracji Malenki i Mały, 4 typy świata, udziały lądu 20, 30, 40, 60, 80, relief low, medium i high. Lista konfiguracji i wyników w katalogu runu. Każda rozbieżność ma ustaloną fazę generatora, w której powstaje.
3. Każda znaleziona rozbieżność jest naprawiona w kodzie portu tak jak robi to web, z podaniem linii pinu; albo temat kończy się BLOCK z dokładnym opisem, jeśli naprawa wymaga pliku spoza allowlisty.
4. NOWY test tests/p6_d4_relief_seeds.rs z wektorami z uruchomionego webu obejmuje oba zgłoszone seedy i każdą konfigurację, która przed naprawą była rozbieżna. Czas testu podany; mapa Standardowa dozwolona, bez #[ignore].
5. Przyczyna pierwotnego zgłoszenia jest udowodniona: jeśli różnice zniknęły po pozycji 6, pokaż to przez wyłączenie synchronizacji skasowanych złóż (mutacja cofnięta przez kopię pliku) i podaj, które seedy znów czerwienieją. Jeżeli nie czerwienieją, wskaż prawdziwą przyczynę.
6. Zielone: nowy test, p6_d4_golden_maps, p6_d4_golden_maps_108x74, p6_d4_genopts_session, p6_m18_a_generate, p6_m18_b_generate, p6_m05*, p6_m00_skeleton. Zapisy ze znacznikami generatora 0 i 1 zachowują dawne mapy (testy w p6_d4_genopts_session); jeśli naprawa zmienia mapy znacznika 1, zatrzymaj się z BLOCK i opisz to.

## ALLOWLISTA
rust-port/engine/tests/p6_d4_relief_seeds.rs, rust-port/engine/tests/p6_d4_relief_seeds_vectors/**; tylko przy udowodnionej rozbieżności: rust-port/engine/src/domain/mapgen/{relief.rs,coverage.rs,deposits.rs,landsea.rs,coast.rs,generate.rs,terrain_class.rs,masks.rs}; dyspozycje/autobot/runs/R-CLAUDE-D4-RELIEF-SEEDY-20261223/**
Plików playable*.rs NIE zmieniasz (zmienia je równoległa pozycja 7).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Wektory pochodzą wyłącznie z uruchomionego kodu pinu. Najpierw sprawdź, czy wejście jest identyczne (te same genOpts, etykieta rozmiaru, liczby cywilizacji), a dopiero potem algorytm. Zniknięcie różnicy bez wskazanej przyczyny nie jest naprawą.

## IZOLACJA
worktree /tmp/claude-0/s/130721666475/scratchpad/wt-relief-seedy, gałąź claude-wip/d4-relief-seedy, baza 950d8474dafc33a80ecbfe284117951b3def4178 (wip połączone z gałęzią -fc pozycji 14). Równolegle działają inne tematy D4 w osobnych worktree; nie dotykaj ich. Procesy zatrzymuj wyłącznie po własnym PID; żadnego pkill ani killall po wzorcu.

## BRAMKI
CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0; ciężkie testy po jednym, przegląd dziel na niezależne części (najwyżej 2 procesy naraz). Testy z kryterium 6; cargo fmt --check; cargo clippy --locked --all-targets -- -D warnings (w rust-port/engine); git diff --check; diff wobec bazy = allowlista. esbuild instaluj we własnym katalogu roboczym, nie w gra/.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator: ponumerowane zarzuty (plik:linia, oczekiwana poprawka). Obrona: PRZYJMUJĘ/ODRZUCAM z dowodem, poprawki na tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Kod nowy po angielsku. Bez zmian gra/, bez merge do wip, PR, push, parity-v2, deployu. Osłabienie, #[ignore] lub zmiana istniejących asercji tylko wtedy, gdy stara wartość jest udowodnionym odstępstwem od webu; wymień każdą w raporcie.

## OBIEG
Operator → Evaluator → Obrona (gdy są zarzuty) → Final Control → push -fc przez kierownika działu → integracja orkiestratora.

## RUNDA 2 (2026-12-23, kierownik działu)
Do gałęzi dołączono wip 560406ac5. Seedy zgłoszone w pozycji 11 są zgodne po pozycji 6 i strzeże ich test. Zostaje jedna rozbieżna mapa: Malenki/kontynenty/1548/80%/medium.
1. Znajdź pierwszą fazę generatora, po której port i web różnią się na tej mapie: w kopiach w scratch dodaj po każdej fazie skrót stanu (teren, overlay, złoża) i licznik wywołań rand, po obu stronach te same punkty. Zatrzymaj przebieg webu na pierwszej różnicy, zamiast czekać na całą mapę (45-60 min). Potem w tej fazie znajdź pierwszy różny heks albo pierwsze różne wywołanie rand.
2. Hipotezy do sprawdzenia, nie wnioski: kolejność przeglądania zbiorów i map, stabilność sortowania i remisy rankingu, funkcje zmiennoprzecinkowe (Math.hypot, sin, pow, exp) różniące się ostatnim bitem, limity liczby powtórzeń pętli.
3. Napraw przyczynę w porcie, jeśli leży w porcie; allowlista z rundy 1 obowiązuje. Jeżeli przyczyną jest różnica funkcji Math w silniku JS, opisz ją z dowodem (wejście i oba wyniki) i podaj koszt wiernej implementacji.
4. Dodaj tę konfigurację do testu (wektor webu jest już w katalogu runu). Jeżeli mapa liczy się w teście ponad 5 min, dodaj szybki test samej naprawionej fazy, a całą mapę jako #[ignore] z uzasadnieniem.
5. Po naprawie dołóż przegląd co najmniej 6 kolejnych konfiguracji kontynenty 60-80% lądu, z limitem 30 min na mapę webu; mapy ponad limit oznacz NIE_ZMIERZONO.
Zapisz w raporcie czasy web i port dla tych samych map: to wejście do pozycji 15.

## RUNDA 3 (2026-12-24, kierownik działu)
Do gałęzi dołączono wip 7f1d495c7. Przyczyna z rundy 2 (licznik losowy webu trzymany jako double, po ok. 4,9 mln wywołań gubi bity) i jej naprawa przyjęte do oceny.
1. Punkt 5 rundy 2 (przegląd 6 map kontynenty 60-80% i czasy webu) przeniesiony do pozycji 15 WYDAJNOSC-GEN, która i tak mierzy web na tych ustawieniach. W tym temacie nie jest już kryterium i nie blokuje.
2. Znacznik generatora 1 (generate_keeping_deleted_deposits) jest zamrożony: zapisane sesje muszą odtworzyć tę samą mapę. Naprawa zmienia mu strumień losowy po ok. 4,9 mln wywołań. Zachowaj dla znacznika 1 dawny strumień (dokładne u32), a WebMulberry32 zostaw dla znacznika 2. Sprawdź też, czy znacznik 0 nie korzysta z GenRng. Dowód: test, który dla obu wariantów porównuje strumień przed i po progu (bez liczenia całej mapy).
3. Dodaj szybki test strumienia: wartości webu z r2-evidence wokół wywołania 4917759 (przed, w punkcie i po) wobec WebMulberry32.
4. Sprawdź, czy inne miejsca portu zastępujące mulberry32 webu mogą przekroczyć próg (np. klastry, starty). Tylko raport: miejsce i oszacowana liczba wywołań.
Zakres zmian w src: tylko generate.rs.

## ROZSTRZYGNIĘCIE KIEROWNIKA DZIAŁU PO FC RUNDY 4 (2026-12-24)
Zarzut 2 (kryterium 2, faza generatora dla 16 rozbieżności sprzed pozycji 6): wariant (a). Wystarcza przyczyna dowiedziona mutacją: bez synchronizacji skasowanych złóż czerwienieje dokładnie te 16 map, z nią wszystkie są zgodne. Fazy nie zmierzono i kryterium w tym punkcie pozostaje dosłownie niespełnione; nie wpływa to na kod ani na test. Zmiana deposits.rs to same komentarze i mieści się w allowliście rundy 1.
Po FC dołączono aktualne wip i wygenerowano grupy testów (tests/suites/generate.py, wymóg wip). Allowlista rozszerzona o rust-port/engine/tests/suites/** i rust-port/engine/Cargo.toml, wyłącznie jako wynik tego generatora.

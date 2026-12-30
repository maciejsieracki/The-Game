STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KLASTRY-GALEZIE-TEST-20261225
GOAL: Każda osiągalna gałąź wyboru środka klastra gracza ma wektor z uruchomionego pinu, zgodny w porcie, a zepsucie tej gałęzi czerwieni test.
ROLA: Operator, runda 1/5 (wznowienie po limicie użycia)

## WYNIK
- Port zgadza się z pinem 07d2fbd72 na wszystkich 31 wektorach: 23 przebiegi `computeClusters` i 8 bezpośrednich wywołań funkcji. Różnic nie ma, więc `src/` jest bez zmian (równe wip e5fad4d3f).
- Trzy mutacje, które przeżyły w pozycji 29, czerwienią teraz test. Razem czerwienią 34 z 38 mutacji. Pozostałe 4 psują wyłącznie gałęzie nieosiągalne (dowody niżej).

## ZMIANY/COMMIT
Kod: 7adb2d487 (na e89775672, praca poprzedniego Operatora). Ten raport jest w następnym commicie.

Sprawdzone po poprzednim Operatorze:
- w `src/` nie ma rusztowania `mutx`, a diff `src/` i `Cargo.toml` wobec wip jest pusty;
- kopia pinu, z której korzystał, jest identyczna z nowym `git archive` pinu;
- jego wektory odtworzyły się co do bajtu.

Dodane w tej sesji:
- znaczniki faz, które przy braku heksu gracza oddają indeks 0 obcemu środkowi (`place.otherFirst.1/2/5/5b`), oraz 2 mapy syntetyczne dla faz 2 i 5;
- 2 mapy z prawdziwego generatora webu. W generatorze wektorów został po nich pusty znacznik `//REAL`, a nagłówek testu już się na nie powoływał;
- ostrzejszy test pokrycia: poprzedni filtr przepuszczał każdy nieopisany znacznik `place.*`;
- w nagłówku testu dowód nieosiągalności dla `:3615`.

Pliki wobec wip: test, generator, wektory, `tests/suites/{README.md,g04..g12.rs}` (wynik generate.py), katalog runu. Wszystko w allowliście. Widoczności funkcji nie zmieniałem.

## KRYTERIUM 1: GAŁĘZIE
„Dziś” oznacza stan sprzed tematu (testy pozycji 29). Port: mass = cluster_mass.rs, layout = cluster_layout.rs, compute = cluster_compute.rs.

| Web clusters.ts | Gałąź | Port | Dziś | Teraz |
|---|---|---|---|---|
| :762-766 | lista strict, losowanie w remisie | mass:1665 | pokryta częściowo (pominięcie listy przeżywało) | pokryta |
| :762-766 | lista strict, jeden kandydat, bez losowania | mass:1665 | niepokryta | pokryta |
| :768-779 | awaryjna pusta, odrzuca bramka masy | mass:1665 | niepokryta | pokryta |
| :768-779 | awaryjna pusta, odrzuca bramka morza | mass:1665 | pokryta | pokryta |
| :779 | awaryjna zwraca heks | mass:1665 | – | nieosiągalna (N1) |
| :1263 | środek jest / nie ma środka | mass:2454 | pokryta | pokryta |
| :1276, :1298, :1348, :1364 | bez heksu gracza indeks 0 dostaje obcy środek z fazy 1 / 2 / 5 / 5b | mass:2478, 2528, 2638, 2668 | faza 1 wykonywana, reszta niepokryta | pokryte |
| :1332 | wyrównanie przesuwa środek gracza | mass:2128 | nieoceniana osobno | pokryta |
| :1341 | ćwiartki przesuwają środek gracza | mass:2242 | niepokryta | pokryta |
| :2584 | dominacja: heks | layout:1435 | niepokryta | pokryta tylko wywołaniem bezpośrednim (N5) |
| :2584 | dominacja: brak heksu | layout:1435 | niepokryta | pokryta |
| :2660 | drugi wymuszony: brak heksu | layout:1564 | niepokryta | pokryta |
| :2661 | drugi wymuszony: heks | layout:1564 | – | nieosiągalna (N2) |
| :2738 | układ: ponowienie w regionie | layout:1645 | wykonywana | pokryta |
| :2740-2747 | układ: ponowienie na masie | layout:1645 | niepokryta | pokryta |
| :2748 / po pętli | układ: brak innego środka / 5 nieudanych prób | layout:1645 | druga wykonywana | pokryte |
| :3615 | dopełnienie z bramką gracza | compute:613 | – | nieosiągalna (N3) |
| :3784-3786 | układ przyjęty, także z innym środkiem i bez miast | compute:775 | częściowo | pokryta |
| :3788-3796 | wymuszony środek ze stolicą | compute:778 | niepokryta | pokryta |
| :3788-3801 | brak wymuszonego, pusty klaster | compute:778 | pokryta | pokryta |
| :3842 | poprawka stolicy: heks / brak | compute:820 | niepokryta | pokryta |
| :3846-3859 | naprawa morza: brak heksu | compute:826 | wykonywana | pokryta |
| :3859-3905 | naprawa morza: heks | compute:826 | – | nieosiągalna (N4) |
| :3907 | separacja stolicy gracza | compute:891 | – | nieosiągalna (N6) |
| repack państw dodaje stolicę pustemu klastrowi | playerRepack | compute:925 | wykonywana | pokryta |
| :2808, :3163 | naprawy separacji na klastrze gracza | layout:1861, 2265 | – | nieosiągalna (N7) |
| :3448 | ćwiartki przesuwają gotowy klaster gracza | layout:2486 | niepokryta | pokryta |
| druga próba w tej samej funkcji (`requireLocalLand: false`) dla gracza | enforceQuarterSpreadOnKlastry | layout:2486 | – | nigdy nie daje heksu (N8) |

„Wykonywana” oznacza, że mapa Standardowy/wyspy, której używa test pozycji 29, wchodzi w tę gałąź według śladu; czułości tamtego testu na jej zepsucie nie mierzyłem.

### Dowody nieosiągalności (z kodu pinu)
- N1 `:779`: bramka gracza wymaga masy co najmniej 25 heksów, więc heks należy do którejś masy, a lista strict przegląda wszystkie masy z tą samą bramką morza. Taki heks byłby już w strict.
- N2 `:2661`: `:2584` pytał o to samo na tych samych danych. Gdy zwrócił heks, bramka jest spełniona. Gdy nie zwrócił, drugi raz też nie zwróci.
- N3 `:3615`: przy niepustym lądzie faza 5b zawsze stawia pierwszy środek (margines i lokalny ląd wyłączone), więc lista nie jest pusta. Brak lądu kończy funkcję wcześniej.
- N4 `:3859`: stolica nie spełnia bramki morza tylko wtedy, gdy układ się nie udał i `:3788` nie znalazł heksu. Naprawa szuka tymi samymi bramkami w węższej puli (bez Polarnych).
- N5 `:2584` z heksem: wyrównanie i ćwiartki przesuwają środek gracza tylko na heksy z lokalnym lądem, z masy co najmniej 90 heksów albo z jedynej masy, na której gracz już stoi. Bramka gracza jest wtedy spełniona. Gdy żadna z wielu mas nie ma 90 heksów, przed fazą 3 jest tylko jeden środek i nic się nie przesuwa.
- N6 `:3907`: lista wcześniejszych stolic jest pusta.
- N7 `:2808`, `:3163`: przesuwany jest zawsze klaster o wyższym indeksie, a gracz ma 0.
- N8: `requirePlayerMassGate` zawiera bramkę lokalnego lądu, więc zniesienie `requireLocalLand` nic nie zmienia.

Potwierdzenie pomiarem: znaczniki heksu dla N1, N2, N4, N5 oraz wejścia dla N6 i N7 mają 0 trafień w 14 206 przebiegach map losowych (część przypadków się powtarza) i 390 przebiegach map gry. Znaczniki N3 dodałem w tej sesji: 0 trafień w 6365 przebiegach losowych i 64 na mapach Standardowy. N8 wynika tylko z kodu.

## KRYTERIUM 2: MAPY
- Z gry (`generujSwiat` pinu): Malenki/ziemia/30%/seed 1 (4 s) i Standardowy/wyspy/20%/seed 1 z miastami-państwami (50 s, limit 10 min zachowany). Skrót terenu drugiej mapy, b44949b86b23e479, jest równy wektorowi pozycji 29.
- Syntetyczne: 21 map w `compute` i wszystkie bezpośrednie wywołania. Opis w nagłówku testu: syntetyczna jest każda mapa bez przedrostka `game-`.
- Dlaczego syntetyczne: na 195 mapach gry (163 Malenki/Mały i 32 Standardowy, każda z miastami-państwami i bez) web wchodzi tylko w: strict z remisem, wyrównanie, zwykły układ oraz ścieżkę „brak heksu gracza” na wyspach Standardowy. Te mapy do przeszukania zrobił generator portu (binarka z 25.12), a klastry liczył web. To rozpoznanie, nie wektory. Nie dowodzi, że żadna mapa gry nie wejdzie w pozostałe gałęzie; większych rozmiarów niż Standardowy nie sprawdzałem.

## KRYTERIUM 3: PORÓWNANIE
Heksy mapy są częścią wektora, więc wejście jest identyczne. Test porównuje w każdym miejscu wyboru heks i liczbę losowań, a potem cały układ klastrów: typ, środek, miasta, stolice, sloty, miejsce wzrostu. Ślad nie zmienia wyniku webu: generator porównuje przebieg zwykły ze śledzonym i przerywa przy różnicy.

## KRYTERIUM 5: MUTACJE
Wykonane w osobnej kopii repo (usuniętej), na końcowej wersji testu i wektorów. Bez mutacji: 4/4 zielone. W worktree tematu `src/` nie było zmieniane, więc nie było czego cofać.

| Mutacje z pozycji 29 | Wynik |
|---|---|
| awaryjna bez bramki masy lądu (`fallback-no-mass-gate`) | czerwony |
| pominięta lista strict (`skip-strict`) | czerwony, 3 testy |
| wymuszony środek nie tworzy stolicy (`forced-no-capital`) | czerwony |

Pozostałe czerwone (31): awaryjna bez bramki morza; strict bez bramki masy / morza; pierwszy zamiast losowania; losowanie przy jednym kandydacie; brak progu 25 heksów; wyrównanie i oba wymuszenia ćwiartek omijają gracza (3); brak heksu wstawia ląd; pominięta faza 1 / 2 / 5 / 5b dla pierwszego obcego (4); dominacja ignoruje heks / bierze masę przy braku / drugi wymuszony bierze masę (3); układ: jedna próba, bez regionu, bez masy, zostaje pierwszy środek, zostaje układ przy braku środka (5); pusty układ jako porażka; wymuszony zostawia stary środek / dodatkowe losowanie / dodaje stolicę przy braku (3); poprawka stolicy: pominięta, bez bramki masy, bez obu bramek (3); miękka naprawa morza; repack wymaga stolicy.

Zielone (4), tylko nieosiągalne: awaryjna zawsze pusta (N1), pominięty drugi wymuszony (N2), dopełnienie bez bramki gracza (N3), pominięty heks z naprawy morza (N4).

Pierwszy wektor fazy 2 nie wykrywał pominięcia tej fazy (faza 5 dawała to samo). Zamieniłem go na przypadek 3123, który wykrywa.

## TESTY
RUSTUP_TOOLCHAIN=1.100.1, na końcowych plikach testu (7adb2d487):
- pełny `suite_g04`: 331 passed, 0 failed, 4 ignored (wszystkie z wcześniejszego p6_d4_civ_capacity), 330 s. Zawiera nowy test (4/4) oraz p6_d4_player_cluster, p6_d4_start_hex i p6_d4_genopts_session, wszystkie zielone;
- nowy test osobno: 0,4 s, bez `#[ignore]`;
- pełny `suite_g06` (z p6_m00_skeleton): 330 passed, 0 failed;
- `suite_guard`: 7 passed;
- `cargo clippy --locked --all-targets -- -D warnings`: 0; `cargo fmt --check`: czysto;
- `tests/suites/generate.py`: „zapisano 0 plik(ów)”;
- `git diff --check` wobec e5fad4d3f: czysto;
- KOD-EN: 0 trafień, 1 ostrzeżenie nieblokujące (`.miasta`, nazwa istniejącego pola struktury).

Istniejących asercji nie zmieniałem. `.target` usunięty, procesów w tle brak.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

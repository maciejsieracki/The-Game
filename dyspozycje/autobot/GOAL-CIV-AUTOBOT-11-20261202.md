# Goal Civ AutoBot — 11/11 dla dziewięciu zadań

Doprowadzić każdy zakres z raportu z 2 grudnia 2026 do etapu 11/11 zgodnie ze [skalą AutoBot](runs/README.md). Utrzymywać cztery aktywne tematy łącznie, gdy są cztery kwalifikujące się zadania i dostępne sloty. W ramach jednego tematu role pracują kolejno. W kolejce Rust pierwszeństwo ma kwalifikujące się zadanie 3D. Jeden aktywny temat 3D naraz.

Ten plik przypina zadania do celu. Bieżące dowody, aktywność i decyzje zapisywać w istniejących runach oraz [wspólnej kolejce](KOLEJKA-PRZEJECIA-20261130.md). Przed uruchomieniem potwierdzić stan obu koordynatorów, bieżący ref i wolny slot. Zabezpieczyć sprawdzonym pushem wynik przed usunięciem zakończonego worktree, potwierdzić zdalny odczyt i zwolnić slot dla następnego kwalifikującego się tematu. Zapisy częściowe przechowywać na odrębnej gałęzi WIP.

## Zadania

| Zadanie | Ostatni etap i dowód | Najbliższa czynność |
|---|---|---|
| #422 / #417B — ręczny szturm Tauri | 8/11 FAIL r2. Operator r3 4/11, poprawka fortyfikacji [83daf486](https://github.com/maciejsieracki/The-Game/commit/83daf486b). Natywny test Z1 BLOCK/INFRA. | Niezależny Evaluator r3 po kontroli slotu. Z1 na działającym, uprawnionym środowisku GUI. |
| #417A r2 — tryb ręczny | 8/11 PASS w zakresie kontroli, commit [ab7071b61](https://github.com/maciejsieracki/The-Game/commit/ab7071b61) na gałęzi integracyjnej Rust. | Ustalić dowód etapu 9 dla ścieżki integracji portu, zweryfikować pełną bramkę i zakres publikacji. |
| #417A r3 — oblężenie i kolejka | 8/11 PASS w rundzie 4, [c77fe18d](https://github.com/maciejsieracki/The-Game/commit/c77fe18d) na gałęzi integracyjnej Rust. | Zweryfikować dowód integracji i aktualny wynik CI. W publikacji uwzględnić zależność od #422. |
| DYSTANS-PĘTLA | 8/11 PASS-WITH-NOTES, [a4087f332](https://github.com/maciejsieracki/The-Game/commit/a4087f332) na gałęzi integracyjnej Rust. | Pełny test po integracji Rust potwierdzony w rejestrze. Ustalić podstawę integracji na `main`. Podłączenie resolvera pozostaje odrębnym zakresem. |
| #241 — ręczny zapis | 8/11 PASS-WITH-NOTES dla T3/T10, [4148bf45](https://github.com/maciejsieracki/The-Game/commit/4148bf45). | Zweryfikować integrację narzędzi i raportów. Osobno odtworzyć pomiary głodu i zdrowia wojska T16–T30 oraz pozostałe dowody interfejsu. |
| SAVESTATEFIX — dalsza weryfikacja | 8/11 PASS-WITH-NOTES, [3e99b98c](https://github.com/maciejsieracki/The-Game/commit/3e99b98c). Sześć tur po wczytaniu zgodnych. | Odtworzyć naturalny zapis po bitwie z oczekującym wznowieniem AI. Zintegrować zweryfikowane artefakty w zakresie kontroli. |
| Wojna Kamienia od 60. tury | 8/11 PASS-WITH-NOTES, [3938b289](https://github.com/maciejsieracki/The-Game/commit/3938b289). Kandydat utrwalony jako patch. | Zastosować patch do świeżego main, sprawdzić diff oraz bramki T59/T60, Brązu i Żelaza. Po pozytywnej integracji przejść do publikacji. |
| Drugi generał w epoce Żelaza | 8/11 PASS-WITH-NOTES dla diagnostyki, [14b3f04c](https://github.com/maciejsieracki/The-Game/commit/14b3f04c). Przypadek zgłoszony pozostaje nieodtworzony. | Zintegrować dowody w zweryfikowanym zakresie. Reprodukcja wymaga zapisu sprzed odmowy albo pełnego stanu i komunikatu odmowy. |
| Znikanie zabitych jednostek Q2 | 8/11 PASS-WITH-NOTES dla kontroli, [f65ccad2](https://github.com/maciejsieracki/The-Game/commit/f65ccad2). Przypadek zgłoszony pozostaje nieodtworzony. | Potwierdzić zdalny stan istniejących artefaktów. Reprodukcja wymaga zapisu lub kroków. Pełne AUTO oblężenia pozostaje niezmierzone. |

## Ochrona pracy innych agentów

Stosować [reguły Git obu agentów](REGULY-GIT-DWA-AGENTY.md), w tym bramkę publikacji kolejnej FALI. Przed przygotowaniem FALI odczytać z jednego zdalnego SHA: main, numer poprzedniej FALI, WERSJE, START, manifest i sumę pakietu. Tuż przed pushem odczytać ponownie SHA bazy i celu oraz poprzednią FALĘ. Przy rozbieżności zachować lokalną pracę, wstrzymać push, sprawdzić nowe zmiany i ustalić numer ponownie. Zmiana wejść buildu wymaga przebudowy i ponownej weryfikacji. Wysyłać z jawnym celem zwykłym pushem, bez wymuszania, z potwierdzonym zdalnym HEAD jako rodzicem commita publikacji. Po wysłaniu ponownie odczytać SHA i sumy opublikowanych plików. Wspólne pliki zachowują najnowsze wpisy drugiego agenta.

## Sprawdzenia po rejestracji

### Wojna Kamienia od 60. tury

Etap 8/11 PASS-WITH-NOTES. Weryfikacja przed integracją, 2 grudnia 2026.

- Baza zdalna main: a063997827f7bed2082529a408fa369f571c8442.
- Final Control i patch: 3938b2896b7a1b6fbd4ff37155335dcc9636f379.
- SHA-256 patcha: 9262188193a5cb35f0d1cc281816458dd05a33bcc5d89f322b90c76f724050bc.
- Patch nakłada się czysto na bazę. git diff --check PASS.
- Siedem zestawów: stone-war-turn-60 17/17, era-war-delays 56/56, era-war-start-at-entry 35/35, era-war-bronze-player-target 45/45, wojna-wymuszona-prog-tury-gracza 15/15, forced-war-stone 34/34, forced-war-reguly-multi-turn-simulation 53/53. Razem 255/255. TypeScript noEmit PASS.
- Obie szersze bramki niewykonane w starszym sparse checkout przeszły na tej bazie.
- Kandydat przed integracją. Przed zapisem do main sprawdzić aktualną bazę, poprzednią FALĘ i brak nakładania się pracy koordynatorów.

### #422 r3

Niezależna ocena rundy 3 zapisana przez koordynatora Rust w [55b41a3b](https://github.com/maciejsieracki/The-Game/commit/55b41a3b). Etap rundy 5/11, natywne okno Z1 nadal BLOCK/INFRA. Bieżące przejście prowadzi istniejący koordynator. Odczyt tego wyniku nie uruchamia drugiego procesu na tym temacie.

### Odczyt integracji Taurus/Tauri–Rust — 2 grudnia 2026

Przypięte refy: `main a063997827f7bed2082529a408fa369f571c8442`, `rust-port/parity-v2 b6f6a999bd1983dd638644f68e1479c56cbb9539`, `codex/rust-422-wip 045f50afbc6c5c2653392d3acac340f864d161f3`. Odczyt `merge-base --is-ancestor` potwierdza pierwsze dwa zakresy #417A i DYSTANS-PĘTLA w bieżącym `parity-v2`; żaden z czterech kandydatów nie jest przodkiem tego `main`. GitHub Actions nie zwrócił przebiegów dla kandydatów #417A r2/r4, #422 ani aktualnego parity. Poniższe wyniki pochodzą z raportów i logów repozytorium.

| Zakres i runda | Potwierdzona bramka i dowód | Blokada i następny krok |
|---|---|---|
| #417A r2 | 8/11 PASS w skali Civ, z dowodem integracji Rust. [Raport integracji 8c349a63](https://github.com/maciejsieracki/The-Game/commit/8c349a630507d2b5ee4f07ce3fd99ab31f6f57a6) dokumentuje fast-forward do `ab7071b61`, fmt i Clippy EXIT 0, pełny engine 4 432 PASS, 0 FAIL, 1 pominięty oraz niezależne 43/43. | Etap 9 Civ wymaga integracji zatwierdzonego zakresu do `main` i testów na tym drzewie. Ustalić zależności portu przed przeniesieniem kodu: sam `ab7071b61` dodaje dowody i testy, a kod r2 jest w jego przodkach. |
| #417A r3, domknięte w r4 | 8/11 PASS. `c15cd724` jest w historii [Final Control c77fe18d](https://github.com/maciejsieracki/The-Game/commit/c77fe18d4d091815ccdefce060122fd2ce8ba542) i bieżącego `parity-v2`. Pełny engine 4 436 PASS, 0 FAIL, 1 pominięty, fmt i Clippy EXIT 0. Niezależny Evaluator 5/5 i 42/42, bez zarzutów, Final Control PASS. | Integrację Rust potwierdzono zdalnie. Do etapu 9 Civ potrzebny zatwierdzony zakres na `main` i jego bramka, a produkcyjne wydanie ścieżki ręcznego szturmu nadal zależy od #422/Z1. |
| #422 r3 | Final Control 8/11 BLOCK/INFRA, GAME PASS w [b3d66a0a](https://github.com/maciejsieracki/The-Game/commit/b3d66a0a17a58647e28598b0a103e989e1fbdae0). Z4, Z5 i Z7 potwierdzone na rzeczywistym mostku silnika. [Odczyt 045f50af](https://github.com/maciejsieracki/The-Game/commit/045f50afbc6c5c2653392d3acac340f864d161f3): 563 gotowe binarki, 4 442 PASS, 0 FAIL, 1 pominięty, zweryfikowano SHA-256 logu. | W tym wykonawcy `AF_UNIX` ponownie zwrócił `EPERM`, brak Xvfb, GTK 3 i WebKitGTK 4.1. Istniejący workflow Windows pakuje MSI i NSIS; nie uruchamia scenariusza Z1. Następny dowód: natywne okno Tauri z produkcyjnym żądaniem `engine_command` i wynikiem ręcznego szturmu. Kandydat poza `parity-v2`. |
| DYSTANS-PĘTLA r1 | 8/11 PASS-WITH-NOTES i integracja `a4087f332` w `parity-v2`. Na aktualnym drzewie silnika `2a8dbe80c165399e5abe7c90e02739c84eb9bb62` pełna bramka potomka dała fmt/Clippy/test EXIT 0 i 4 438 PASS, 0 FAIL, 1 pominięty. W [pełnym logu 50aaf1a0](https://github.com/maciejsieracki/The-Game/blob/50aaf1a047ea45be129c74446394e2806dbeb4e3/dyspozycje/autobot/runs/R-RUSTPORT-P6-W7-QUOTE-TOFIXED-Q1/full.log) trzy zestawy DYSTANS mają 1/1, 8/8 i 3/3. SHA-256 logu `62b37d2c78a6376c67de0b8971ea2f907c7e22238a87f059f522cb289ed62a5d`. | Pełny przebieg na dokładnym `a4087f332` potwierdzony w [rejestrze Rust, audyt 2026-11-11](https://github.com/maciejsieracki/The-Game/blob/b440b595e686a4f6a7cf84143df1b026ee02747c/dyspozycje/rust-port/REJESTR-RUST.md#L39-L65): 359 binarek, 2 609 PASS, 0 FAIL, 1 pominięty. Odczyt odnotowuje, że test skończył się po fast-forward. Następna bramka Civ to integracja na `main`; wpięcie resolvera pozostaje odrębnym zakresem. |

W chwili odczytu kolejki Rust występowały cztery niezakończone wykonania z bieżącymi artefaktami: #420 A (Operator i aktywny test klienta), #310 D2 (Evaluator), aktywa płatności W7 (Evaluator) i plon łodzi REPIN (wynik Operatora przed kolejną rolą). Sprawdzono także wspólną kolejkę; brak potwierdzonego wolnego slotu. Nie uruchomiono drugiego wykonania żadnego tematu ani Cargo. Etapy 9–11 Civ pozostają otwarte. Ponowny odczyt obu kolejek i artefaktów ma poprzedzać każdą zmianę ról.

### DYSTANS-PĘTLA i sprawdzenie integracji na main — 2 grudnia 2026

**DYSTANS-PĘTLA r1.** Odczyt [rejestrze Rust, audyt 2026-11-11](https://github.com/maciejsieracki/The-Game/blob/b440b595e686a4f6a7cf84143df1b026ee02747c/dyspozycje/rust-port/REJESTR-RUST.md#L39-L65) wiąże commit `a4087f332` z końcowym wynikiem Cargo: 359 binarek, 2 609 zaliczone, 0 błędów, 1 historycznie pominięty. Git potwierdza drzewo silnika `d73b814a36912794607c02db6e0c394a9dca774e`. Rejestr podaje też fmt i Clippy EXIT 0, lib 28/28 i celowane 12/12. Fast-forward poprzedził zakończenie pełnego testu, co rejestr zapisuje jako odchylenie kolejności. Odczytano raport z wynikiem końcowym, bez ponownego testu i bez surowego logu historycznego. Bramka po integracji Rust potwierdzona. `parity-v2` przesunęło się do `dc287e5411a1547a474e63bb9e00416fd304275d`, zmieniając wyłącznie test klienta #420 A; drzewo engine zachowało `2a8dbe80c165399e5abe7c90e02739c84eb9bb62`.

**Etap 9 Civ.** Na tymczasowym indeksie zdalnego `main a063997827f7bed2082529a408fa369f571c8442` wykonano `git diff --binary <baza> <kandydat> -- rust-port src-tauri | git apply --cached --check`. Każde sprawdzenie zakończyło się EXIT 1:

| Zakres | Przypięty diff | Dowód brakującej podstawy |
|---|---|---|
| #417A r2 | `617185ba8..ab7071b61` | `siege_tactics_loop.rs` i generator Wiring A nie istnieją na `main`; kontekst `domain/mod.rs` różni się. |
| #417A r3/r4 | `ab7071b61..c77fe18d` | Brak `siege_prod_manual.rs`, `siege_tactics_loop.rs` i zestawów testów z r2. |
| #422 r3 | `98136c80..045f50afbc` | Brak m.in. `bridge.rs`, `siege_battle_session.rs` oraz natywnego frontu Tauri. Z1 osobno nadal BLOCK/INFRA, potwierdzony brak GTK/WebKit i `AF_UNIX EPERM`. |
| DYSTANS-PĘTLA r1 | `a4087f332^1..a4087f332` | Brak `unit_power.rs`; kontekst `combat.rs` różni się. |

Następny krok dla etapu 9 to wyznaczyć i zweryfikować zestaw zależności portu dla tych czterech zakresów na świeżej bazie. Pełne scalenie gałęzi obejmowałoby inne tematy Rust (2 742 commity po stronie `parity-v2` od wspólnej historii). Dla #422 najpierw potrzebny jest odczyt Z1 z rzeczywistego okna. Brak zmian kodu i publikacji po tej próbie.

Zdalna kolejka Rust odnotowała zamknięcie pomiaru REPIN łodzi A w [b440b595](https://github.com/maciejsieracki/The-Game/commit/b440b595e686a4f6a7cf84143df1b026ee02747c). #424 A ma potwierdzony bieżący pomiar i zajmuje slot 3D. #310 D3 i adapter aktywów W7 mają bieżące artefakty. Wspólny wolny slot pozostaje niepotwierdzony w obu rejestrach. Żadna z czterech pozycji nie wymaga powtórzenia roli po samym odczycie, a przed kolejnym uruchomieniem należy odświeżyć stan obu koordynatorów.

### Zależności portu na main i kolizja z W9 A — 2 grudnia 2026

Odczyt `main a063997827f7bed2082529a408fa369f571c8442`, `parity-v2 dc287e5411a1547a474e63bb9e00416fd304275d`, `codex/rust-422-wip 045f50afbc6c5c2653392d3acac340f864d161f3`. Ancestry nadal potwierdza #417A r2, #417A r3/r4 i DYSTANS-PĘTLA w parity oraz #422 poza parity. Etapy Civ 9–11 otwarte.

- **#417A r2 i r3/r4, 8/11 PASS.** Dwa moduły produkcyjne `siege_prod_manual.rs` i `siege_tactics_loop.rs` z `ab7071b61` importują wprost 44 różne moduły domeny nieobecne w drzewie main. Liczba obejmuje nowy `siege_prod_manual`, który należy do samej rundy r2. Pozostałe moduły obejmują m.in. zlecenia gracza, doktrynę i przebieg oblężenia. Na main nie ma też crate `rust-port/view-model`, od którego zależy silnik kandydata. Testy r3/r4 wymagają podstawy r2. Zanim powstanie kandydat integracyjny, wydzielić zatwierdzoną podstawę oblężenia i jej zależności oraz zweryfikować pełną bramkę na złożonym drzewie.
- **DYSTANS-PĘTLA r1, 8/11 PASS-WITH-NOTES.** `unit_power` na `a4087f332` korzysta z `data::units_combat::{parse_combat_params, RangedDamageMultParams}`; modułu danych i loadera brak na main. Dodatkowo `terrain_defense_multiplier` ma na main jeden argument, a w podstawie portu dwa, z rozróżnieniem atakującego dystansowego lub kawaleryjskiego. Następny wykonalny krok po potwierdzeniu slotu to wydzielenie zakresu formuł i ich danych, sprawdzenie zgodności z aktualnym API `combat.rs` i regresji istniejącego `resolve_combat`. Zatwierdzony zakres nie obejmuje wpięcia `ranged_phase` do produkcyjnej walki.
- **#422 r3, 8/11 BLOCK/INFRA, GAME PASS.** Z1 nadal potrzebuje rzeczywistego okna. Ponowny odczyt Actions dla `045f50afbc` nie wykazał uruchomień, a dostępny Linux zwraca `AF_UNIX EPERM` i nie ma wymaganych GTK/WebKit. Dodatkowo W9 A zmienia `siege_battle_apply.rs` i `p6_k5loop_wiring_b.rs`, które obejmuje też zamrożony diff #422. Przed przeniesieniem #422 na aktualną bazę sprawdzić wynik W9 i powtórzyć bramkę na połączonym kodzie po Z1.

Rejestr Rust na `afb1ef5cd` dokumentuje, że slot 3D przejął W9 A po #424 A. W bieżącym wykonawcy odczytano aktywny log pełnej bramki W9 oraz osobne artefakty #310 D4. Wspólna kolejka na `9368dda63` dokumentuje 11/11 ręcznego audytu AI. Brak uzgodnionego potwierdzenia liczby wolnych slotów obu koordynatorów. Odczyt zależności był bez uruchamiania roli i Cargo.

### Ponowienie próby W9 A i zakres danych DYSTANS — 2 grudnia 2026

**#422 r3, 8/11 BLOCK/INFRA, GAME PASS.** Na aktualnym kandydacie W9 A r2 `eb038e48ca78d9882454f73165bdce1ac6c2f2ea` i zamrożonym #422 `045f50afbc6c5c2653392d3acac340f864d161f3` polecenie `git merge-tree --write-tree --name-only` dało EXIT 1. Tymczasowe drzewo `bd5dbb6e5161aebf95c2711bea84038623312f57` zawiera jeden konflikt w bloku importów `siege_battle_apply.rs`. `p6_k5loop_wiring_b.rs` scala się tekstowo. W scalonym tekście zarówno Start, jak i odtworzenie ramki używają `collect_siege_rosters_for_play` z #422, a nowa gałąź `NoDefenders` wywołuje pomocnika W9 korzystającego z `collect_atk_roster_near_city`. Oba importy pozostają potrzebne, poza nieużywaną nazwą `collect_siege_rosters`. Producent #422 używa tego samego wyboru atakujących przed dołączeniem machin Ready. Po zatwierdzeniu W9 i Z1 ponowić próbę z bieżącymi SHA i zweryfikować zarówno ręczny szturm z dowódcą, jak i kwalifikację w pustym mieście z machiną w Ready, w składzie ataku oraz poza składem. W tej próbie nie rozwiązywano konfliktu w kodzie i nie uruchamiano scenariuszy.

**DYSTANS-PĘTLA r1, 8/11 PASS-WITH-NOTES.** `combat::ranged_phase` na `a4087f332` bezpośrednio korzysta z trzech funkcji `unit_power`: `hit_chance_tw`, `ranged_shot_accuracy` i `ranged_shot_damage`. `unit_power` odczytuje z przypiętego `rust-port/engine/data/combat-params.json` sekcje mapowane na `ranged_damage_mult`, `tw_v3` i `unit_power`. SHA-256 źródła to `e11ef40441a5d3c1b2d017978caddb35654ad8f518ce7710387df061920d8d03`. Pełny loader `units_combat` osadza sześć katalogów danych, a `main` nie ma tego drzewa danych. Najwęższy kandydat dla etapu 9 może zachować dokładną zawartość przypiętego katalogu parametrów oraz zaczytać trzy potrzebne sekcje, z `serde_json` jako zależnością produkcyjną. Zakres weryfikacji obejmie trzy zestawy DYSTANS i regresję zastanego `resolve_combat` na main. Wpięcie fazy dystansowej do produkcyjnej walki należy do osobnej decyzji. Granica jest rozpoznana źródłowo; nie skompilowano kandydata na main.

**Stan uruchomień.** `main a0639978` i `parity-v2 dc287e5411` pozostają na tej samej bazie; #417A r2, r3/r4 i DYSTANS nie zmieniły bramek. Rejestr Rust [91b2e770](https://github.com/maciejsieracki/The-Game/commit/91b2e77030ec52fd2e4ef488c54ddd01e9419e59) potwierdza utratę kontaktu z wykonawcą W9 A w czasie pełnej bramki. Ostatnie potwierdzone wyniki są cząstkowe. Na dostępnym wykonawcy nie ma procesu ani logu tego worktree. Utrata transportu nie jest dowodem zakończenia procesu ani zwolnienia slotu. D4 zakończono niezależnym Final Control w `424a31597`; wspólny wolny slot pozostaje niepotwierdzony. Nadal `AF_UNIX EPERM` i brak środowiska Z1. Nie rozpoczęto nowej roli ani Cargo.

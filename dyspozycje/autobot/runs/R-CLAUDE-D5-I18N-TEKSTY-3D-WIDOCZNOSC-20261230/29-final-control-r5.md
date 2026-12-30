# 29 — Final Control, runda 5 — R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-3D-WIDOCZNOSC-20261230
GOAL: Ocenić zarzuty 1–3 Evaluatora rundy 5 i odpowiedzi obrony oraz zmierzyć kryteria końca dispatchu (K1–K5 + dopiski rund 2 i 3) na stanie 724b44692d0721bbf155e775e77dec92e3dc60b0.
ZMIANY/COMMIT: brak zmian (Final Control nie commituje). Badany stan: 724b44692d0721bbf155e775e77dec92e3dc60b0 (gałąź claude-wip/d5-widocznosc), świeży worktree `/tmp/claude-0/s/978716030049/scratchpad/fc-Y-3D-WIDOCZNOSC-20261230-r5`, usunięty po pomiarach. Merge-base z bazą d0c741083a0cb4ffd7f662121c3cddd9062d40dd. Zakres względem bazy: 19 plików, wszystkie w katalogu runu; `gra/` nietknięte; `git diff --check` czysty.
TESTY: patrz tabela K poniżej; dodatkowo: ponowne uruchomienie `graf-osiagalnosci-r2.py --repo <worktree>` (tylko odczyt, `git status` czysty po uruchomieniu) odtwarza liczby z WERDYKTY-R2.md (ND A 87, B 752 = 839; NIEWIDOCZNY A 37, B 103 = 140).
BLOKADY: brak blokad technicznych. Zarzut 3 wymaga decyzji właściciela (patrz niżej).
RUNDY: 5/10
NASTĘPNY KROK: decyzja właściciela w sprawie zarzutu 3 (runda 6 z analizą frontendu grupami albo zamknięcie tematu z 765 NIE DA SIĘ USTALIĆ); korekta SPIS.md 372–373 i 724–725 po stronie właściciela (poza allowlistą runu).
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcie zarzutów

1. NAPRAW (wykonane w 724b44692d). Zarzut trafny i poprawka zweryfikowana.
   - `grep -rn "declare_war: wiring stanu" rust-port` = 0 trafień; to samo w commitach b0ebd7cd i e07bc3c7fa (`git grep`).
   - `sed -n '2145p;2426p' rust-port/engine/src/bridge.rs` = `                .game` oraz `                })?;`, zgodnie z zarzutem.
   - WERDYKTY-R2.md wiersze 372–373 (linie 439–440) i CZESC-D3.md wiersze 372–373 (linie 23–24): usunięto twierdzenie o osiągalności przez `execute`; werdykt NIE DA SIĘ USTALIĆ z jawnym „łańcuch osiągalności NIE USTALONY”. Brak twierdzeń o osiągalności bez dowodu w całym runie (grep po `przez fn execute` i `declare_war`).
   - Uwaga (nit): wiersz podaje dwa różne commity jako źródło braku literału (b0ebd7cd w treści, e07bc3c7fa w „UWAGA r4”). Oba istnieją i literał jest nieobecny w obu, ale odwołania należy ujednolicić przy korekcie SPIS.
   - Korekta SPIS.md 372–373 / 724–725 nie była wykonana (poza allowlistą); pozostaje do właściciela.

2. NAPRAW (wykonane w 724b44692d). Zarzut trafny i poprawka zweryfikowana.
   - `grep -rn '\.propose(' rust-port --include=*.rs | grep -v /tests/` = 0 trafień; `grep -rnw propose` bez testów = tylko definicja (diplomacy_truce_flow.rs:163) i komentarz (:65). Także `src-tauri` nie zawiera `propose`, `evaluate_proposal`, `evaluate_proposal_with_params` ani `TruceDiplomacy` w wywołaniu propozycji.
   - Wywołania `s.propose(` istnieją tylko w rust-port/engine/tests/p6_repin_rozejm_silnik.rs (linie 48, 64, 73 potwierdzone).
   - WERDYKTY-R3.md: 74 wiersze (ID z zakresu diplomacy.rs 3286–3977) mają nowe zdanie „koniec łańcucha: TruceDiplomacy::propose (…diplomacy_truce_flow.rs:163) BEZ wywołań produkcyjnych”. Stare zdanie o „jedynym wywołującym” zniknęło. Werdykt NIEWIDOCZNY pozostaje poparty.
   - Nagłówek R3 (linia 4) o trafieniach `diplomacy.rs:3260` i `diplomacy_truce_flow.rs:167` jest zgodny z kodem (te wywołania są w tej samej ścieżce).

3. DO DECYZJI CZŁOWIEKA. Defekt przyjęty przez obronę jest realny i jest zgodny z danymi.
   - Krok 3(a)–(c) dopisku rundy 3 (frontend, pola DTO, przypisanie wpisów do pól) nie został wykonany w rundzie 5: WIDOCZNE = 0 (zmierzone), NIE DA SIĘ USTALIĆ = 765.
   - Liczby per grupa zweryfikowane po przeliczeniu tabel (klucz: tabela+ID; R3 nadpisuje 74 wiersze R2): D1 87, D3 40, D4 29, D6 609, razem 765. Różnica względem prostego zliczenia wynika z dwóch parserowych artefaktów: wiersz B-605 ma `\|x\|` w tekście (kolumny przesunięte) i wiersze B-372/373 nie mają kolumny działu w tej samej pozycji. Oba są ND, co daje 765.
   - Powód ND per grupa jest jednorodny („łańcuch od ujścia nie prześledzony”). Dispatch dopuszcza to przy PASS-WITH-NOTES z liczbami, ale nie daje per-grupowego uzasadnienia merytorycznego. To jest decyzja właściciela: runda 6 (frontend grupami) albo zamknięcie tematu z 765 ND.
   - Spór 145 vs 167 plików (22-operator-r4): nie rozstrzygnięty tutaj. Zmierzone: 107 różnych plików źródłowych w wierszach ND CZESC (potwierdza obronę); 124 różnych plików w całym zbiorze 979 wierszy (kolumna lokalizacji WERDYKTY-R2). Raportu 22-operator-r4 nie czytano; liczby 145 i 167 nie są zweryfikowane.

## Pomiar kryteriów końca (K) na 724b44692d

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 — metoda z kodu, powtarzalna, grupowanie po DTO/funkcjach | `python3 -I graf-osiagalnosci-r2.py --repo <worktree>` odtwarza ND 839 (A 87, B 752) i NIEWIDOCZNY 140 (A 37, B 103); `git status` czysty. Grupowanie po funkcjach w łańcuchach tak; grupowanie po polach DTO nie wykonane | częściowo spełnione |
| K2 — WIDOCZNY wymaga łańcucha do ekranu EN; NIEWIDOCZNY wymaga końca łańcucha | WIDOCZNY = 0 (sumy po WERDYKTY-R2 + R3). Spot-check 4 wierszy NIEWIDOCZNY: siege_sortie.rs:139 (`plan_last_stand_sortie` tylko w komentarzu doc); registry.rs:158 (`IMPROVEMENTS` bez użycia poza modułem); economy_city_terrain.rs:31 (`terrain_enum_key` → `build_terrain_yields` wołane tylko z `#[cfg(test)]` od linii 201); diplomacy.rs:3286 (`propose` bez wywołań produkcyjnych). Wszystkie cztery zgodne z kodem | spełnione |
| K3 — CZESC: tylko widoczne i osobno ND, z plik:linia | CZESC-D1..D6 zawierają 0 wpisów WIDOCZNE; 765 wierszy ND z plik:linia; zbiór kluczy CZESC = zbiór kluczy ND (765 = 765, różnica 0). CZESC-D2 pusty (0 ND) | spełnione (dla WIDOCZNE: nie dotyczy, 0) |
| K4 — suma = nierozstrzygnięte z SPIS; reszta spisu bez zmian | NIEWIDOCZNY 214 (140 + 74 z R3) + ND 765 = 979 = SPIS (NIEROZSTRZYGNIĘTE 979). Diff poza runem: 0 plików. Uwaga: podział A/B NIEWIDOCZNE w SPIS.md linia 51 (A 13, B 127) różni się od tabeli i skryptu (A 37, B 103); sumy zgodne | spełnione (nit w SPIS) |
| K5 — tylko katalog runu; git diff --check czysty | `git diff --name-only d0c741083a..724b44692d` = 19 plików, wszystkie w katalogu runu; `git diff --check` = pusto | spełnione |
| R2 krok 1–2 — ujścia i graf osiągalności skryptem | skrypt uruchomiony i odtwarza wynik (patrz K1) | spełnione |
| R2 krok 3 / R3 (a)–(c) — pola DTO, tłumaczenie, przypisanie do pól frontendu | WIDOCZNE = 0; brak grup od strony frontendu; ND = 765 | niespełnione (dopuszczone PASS-WITH-NOTES z liczbami; decyzja właściciela) |
| R2 — ND z powodem per grupa; „zakończ gdy grupy się skończą” | D1 87, D3 40, D4 29, D6 609 z jednorodnym powodem „łańcuch nie prześledzony” | częściowo spełnione |
| Reguła przeciw samooszukiwaniu (brak werdyktu = ND, nie NIEWIDOCZNE) | WIDOCZNE 0; wpisy osiągalne oznaczone ND, nie NIEWIDOCZNE | spełnione |
| Granice (gra/, bez commit/push/PR, bez cargo/npm w FC) | `git diff --name-only` poza runem = pusto; FC nie uruchamiał kompilacji ani testów cargo; worktree bez `target/` | spełnione |
| Plan testów: losowa próba Evaluatora (po 10 na werdykt i dział) | próba Evaluatora nie została tu odtworzona w pełni; FC wykonał próbę 7 wierszy (4 NIEWIDOCZNY, 3 ND) | nie mierzono w całości (FC: próba częściowa) |

## Uwagi (nie blokują integracji)

- SPIS.md linia 51: podział NIEWIDOCZNE (A 13, B 127) nie zgadza się z WERDYKTY-R2 i wynikiem skryptu (A 37, B 103). Suma 140 zgodna. Korekta po stronie właściciela.
- WERDYKTY-R2.md wiersz B-605: `\|x\|` w tekście komórki przesuwa kolumny w prostym parserze; werdykt ND poprawny. Nit formatowy.
- Najbliższe realne wywołanie `declare_war` w kodzie to rust-port/engine/src/bridge.rs:2190 (`self.game.declare_war(declarer, target)?;`). Czy to właściwy cel korekty wpisów SPIS 372–373, rozstrzyga właściciel; ten raport nie przypisuje wpisom tego wywołania.
- Nie czytano katalogu raportów poza plikami wskazanymi w zarzutach; trafienia grep w innych plikach runu (24, 26, 28) nie są użyte jako dowód.

## Orzeczenie

- Zarzut 1: NAPRAW (w 724b44692d, zweryfikowane).
- Zarzut 2: NAPRAW (w 724b44692d, zweryfikowane).
- Zarzut 3: DO DECYZJI CZŁOWIEKA (liczby zweryfikowane: ND 765 = D1 87 + D3 40 + D4 29 + D6 609; WIDOCZNE 0).
- Werdykt końcowy: PASS-WITH-NOTES. Brak ustaleń do naprawy przed integracją; defenseNeeded = false.

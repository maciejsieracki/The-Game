STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101
GOAL: Final Control rundy 2 na stanie 619eda56134d84045bd10f1df536e70dc4259603 (gałąź claude-wip/d5-jddz): rozstrzygnięcie zarzutów 1–3 i pomiar kryteriów K1–K3 z dispatchu oraz dopisków rund.
ZMIANY/COMMIT: brak zmian w kodzie i brak commita (zgodnie z dispatchem). Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc-ZYK-DLUG-DZIALY-20270101-r2 (detached, usunięty na końcu). Ten raport zapisany poza gałęzią, w worktree tematu, jako untracked plik runu.
TESTY: patrz tabela K1 w sekcji 1 (polecenia i wyniki). Skrót: d5-dzialy.sh rc 0, CHECK OK x2; gate --base b2830a7fef --head HEAD rc 0, 0 hit; git diff --check rc 0; poza katalogiem runu 0 zmienionych plików.
BLOKADY: brak blokad technicznych. Wada merytoryczna: fałszywa teza uzasadnienia 1392 trafień (zarzut 1), patrz sekcja 2.
RUNDY: 2/10
NASTĘPNY KROK: Operator rundy 3 (ten sam TEMAT) naprawia ustalenia 1–3 z sekcji 2 (plik:linia, poprawka), potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 1. Pomiar kryteriów (K1 z dispatchu i dopisków rund) na 619eda5613

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 skrypt odtwarzalny w katalogu runu | `bash dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh` w świeżym worktree na 619eda5613: rc 0 | spełnione |
| K1.2 suma po działach = suma wyjściowa | skrypt: `CHECK OK: sum of departments = gate total`; niezależnie z `--report`: D1 142, D2 8, D3 93, D4 11, D5 21897, D6 7431 = 29582; po podziale D1 142, D2 14, D3 590, D4 25, D5 15617, D6 13194 = 29582 | spełnione |
| K1.3 każdy przypisany katalog ma uzasadnienie (DZIALY.md albo treść, plik:linia) | audyt reguł `dept_of`: rozstrzygnięcie zarzutu 1 opiera się na fałszywej przesłance (sekcja 2, ustalenie 1); uzasadnienie „not tools, CI or i18n” dla controller/viewmodel/src/rendering/battlePanels jest sprzeczne z treścią trafień (controller/audio.ts:2,4,5,7,9 to polskie komentarze) | niespełnione |
| K1.4 sporne oznaczone jako sporne, nie zgadywane | skrypt: disputed 7938 (D2 6, D3 303, D5 1866, D6 5763); heurystyka 208; katalog/DZIALY 19; default rule 13732; suma 21897 | spełnione |
| K2 U09 rozbite na rozłączne części po maks. 400, suma 851 | skrypt `U09 split`: U09-a linie 3–1645 (284), U09-b 1657–3160 (284), U09-c 3161–4432 (283), SUM 851, `CHECK OK: parts are disjoint line ranges, each <= max` | spełnione |
| K3.1 zmiany tylko w katalogu runu | `git diff --name-only b2830a7fef 619eda5613 \| grep -v '^dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/' \| wc -l` = 0 | spełnione |
| K3.2 `git diff --check` czysty | `git diff --check b2830a7fef 619eda5613`: rc 0 | spełnione |
| K3.3 bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base b2830a7fef --head HEAD --mode error`: `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)`, rc 0 (zakres pusty, bo zmiany leżą w dyspozycje/) | spełnione formalnie |
| K3.4 skrypt i komentarze po angielsku | polskie znaki diakrytyczne w `d5-dzialy.sh`: 0 trafień; komentarze po angielsku. Residuum na wyjściu skryptu: identyfikatory działów z DZIALY.md, nazwa `uruchom-mape.sh` oraz fraza „i18n frontu” w printf linii 61 | spełnione z uwagą (nit, sekcja 2 ustalenie 2) |
| Zadanie: podział reguły domyślnej (ok. 8348) | 10-operator-r1 sekcja 3: 303 + 3 + 6 + 1392 + 6644 = 8348 (arytmetyka zgodna; 6644 zmierzone: dom-harness 5334, tools 909, native-harness 118, tools/** 137, .github 69, src-tauri/frontend 67, i18n 8, rust-port/i18n 2) | spełnione liczbowo; uzasadnienie grupy 1392 niespełnione (ustalenie 1) |
| Zadanie: tylko raport, gra/ nietknięte | `git diff --name-only` poza katalogiem runu = 0; brak zmian w gra/ | spełnione |
| Zadanie: przed DECISION_REQUIRED sprawdzić web (pin 07d2fbd72) | pin istnieje w repo; w 10-operator-r1 ani 14/16 nie ma zapisu tej kontroli dla dwóch pozycji oddanych właścicielowi (5763 testów silnika; 7 plików 3D) | niemierzalne z repo w całości, wymienione osobno (sekcja 3) |
| Zadanie: cargo/CARGO_TARGET_DIR usunięty po bramce | cargo nie uruchamiano; brak katalogu .target w worktree operatora | nie dotyczy |

## 2. Ustalenia i werdykt per zarzut

1. [important] Zarzut 1 — NAPRAW (poprawka struktury wykonana, teza uzasadnienia fałszywa).
   Pliki: `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/10-operator-r1.md:60` (Wniosek), `:27` (sekcja 1, punkt 11), `:81` (sekcja 5, punkt 6) oraz `16-obrona-r2.md` (odpowiedź 1). Twierdzenia „1392 trafień to kod aplikacji frontu … nie są narzędziami, CI ani i18n” i „DZIALY nie przypisuje ich D5 ani innemu działowi” są nieprawdziwe. Dowód: trafienia w `controller/` (np. `src-tauri/frontend-v2/src/controller/audio.ts:2,4,5,7,9`) to polskie komentarze, czyli dokładnie dług językowy; `DZIALY.md:10` przypisuje D5 „i18n frontu” bez wskazywania katalogu. Ta sama podstawa jest użyta dla `ui/**` w zdaniu o zostawieniu 7377 w D5, więc rozumowanie jest niespójne. Poprawka: przepisać Wniosek, punkt 11 i punkt 6 sekcji 5 tak, by 1392 trafień oznaczyć jako polskie komentarze i literały frontu, czyli i18n frontu (DZIALY.md:10, D5), a otwartym pytaniem uczynić wyłącznie to, czy kod frontu (controller, viewmodel, rendering, battlePanels, pliki src/) ma iść do D2/D3 wg katalogu kodu (status sporne zostaje). Analogicznie poprawić odpowiedź 1 w `16-obrona-r2.md`.
   Zarzut 1 w części dotyczącej zakresu (reguły dept_of, liczby 948/216/196/25/7, oznaczenie sporne, opisanie w sekcji 5) jest wykonany i zweryfikowany skryptem (sekcja 1, K1.2 i K1.4).

2. [important] Zarzut 1, kod skryptu — NAPRAW (ta sama wada w etykietach).
   `dyspozycje/autobot/runs/R-CLAUDE-D5-JEZYK-DLUG-DZIALY-20270101/d5-dzialy.sh:30` („app code, not tools, CI or i18n”), `:57` i `:59` (ten sam fałszywy opis). Zmienić opisy na zgodne z treścią: frontend i18n (polskie komentarze, DZIALY D5 line 10) z adnotacją, że dział kodu frontu jest sporny. Nie zmieniać statusu `disputed` ani liczb. Wynik po zmianie: te same liczby (sekcja 1 K1.2 i K1.4) — zmiana tylko w tekście.
   Przy tej okazji `d5-dzialy.sh:61` wyprowadza na wyjście frazę „i18n frontu” (po polsku). Zastąpić „frontend i18n” (to jest residuum K3.4, nie blokuje samo w sobie).

3. [nit] Zarzut 2 — NAPRAW (wykonano i zweryfikowano).
   Skrypt oznacza 7 plików 3D jako disputed: `files 7, hits 529`. Lista z `10-operator-r1.md` sekcja 5 pkt 1 zgadza się z tym, co wypisuje skrypt (ui/entityCards/renderer.ts 289; controller: bridgeTypes 114, turnEvents 46, siegeEnd.test 34, commands 31, cityAttack.test 14, cityPick.test 1). Arytmetyka: default rule 15413 → 14884 (−529) przed pkt 1, po pkt 1 13732; disputed 6257 → 6786 → 7938.

4. [nit] Zarzut 3 — ODDAL (bez poprawki kryterium; K3 formalnie spełnione).
   Bramka języka daje 0 trafień i 0 plików w zakresie (sekcja 1, K3.3). Residuum nazw działów i `uruchom-mape.sh` zostaje, zgodnie z odpowiedzią 3. Wyjątek „i18n frontu” na wyjściu jest objęty ustaleniem 2.

5. [nit] Spójność zapisów r2 — do poprawki w rundzie 3.
   `14-operator-r2.md` (zcommitowany) nadal podaje liczby sprzed poprawki (sporne 6257, reguła domyślna 15413, sekcja 3 z liczbami 8036/8348 w starym podziale). Obrona r2 to zapowiada, ale raport rundy 3 ma wprost wskazać, że zastępuje te liczby (lub je poprawić), by nie zostawały dwie wersje wyniku.

## 3. Rzeczy do decyzji człowieka (nie są zarzutami)

- Przypisanie 5763 trafień `rust-port/engine/tests/*` do D5 czy D6 (status sporne). DZIALY.md nie rozstrzyga tego wprost (D6 wymienia `rust-port/engine/src`, D5 wymienia testy silnika jako infrastrukturę). Decyzja orkiestratora/właściciela.
- 7 plików frontu z identyfikatorami 3D (529 trafień, status sporne): czy to „wywołania 3D” z DZIALY D2 — rozstrzyga właściciel per plik.
- Operator nie zapisał kontroli web (pin 07d2fbd72) dla tych dwóch pozycji, choć dispatch tego wymaga przed DECISION_REQUIRED. Część 5763 to testy Rust poza gra/, więc web prawdopodobnie nie rozstrzyga, ale ten wniosek powinien być zapisany w raporcie rundy 3.

## 4. Ślad Final Control

- Worktree: `git worktree add --detach /tmp/claude-0/s/978716030049/scratchpad/fc-ZYK-DLUG-DZIALY-20270101-r2 619eda56134d84045bd10f1df536e70dc4259603`, merge-base z b2830a7fef potwierdzony (b2830a7fef), zakres 6 plików w katalogu runu.
- Skrypt uruchomiony w FC worktree, wyniki zgodne z raportami (29582, 7938, 13732, 851, 529/7).
- Worktree FC usunięty po zakończeniu.
- Żadnego push, merge, PR ani zmiany w gra/.

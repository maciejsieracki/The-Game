# DISPATCH R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225 (dział D1 RENDERER, poz. 42 SCENA-BITWA-JEDNOSTKI)
## WYZWALACZ
Pusta plansza bitwy ma już dowód zgodności z webem (D1-41), ale oddziałów na niej nikt z webem nie porównał: modeli, pasków, chorągwi ani ruchu i ataku. Zależności spełnione: D1-41 w bazie, D2-39 (paski do kamery) na wip.
## MODEL
Operator / Evaluator / Obrona / Final Control: OPUS, effort LOW (praca 3D). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/5.
## KONTEKST
Web (pin 07d2fbd72), gra/src/battle/battleScene.ts: _placeUnits 5276 (makeUnitBars 5422, przy murach 4514 i 4682), aktualizacja pasków 9636 / 9652 / 9671 (HP, morale, amunicja), _updateFacing 8334, kolor strony sideColor i _playerControlSide, obrót pasków do kamery 9258 i 9289, pętla ruchu i ataku 9245-9293, _tickFades 9344.
Port: rust-port/renderer/src/battle/units.rs (spawn_unit, make_unit_bars, update_*_bar), dynamics.rs (MoveAnim, MeleeLunge, billboard_all, set_facing), playback.rs; okno: src-tauri/src/gpu3d/battle.rs.
Gotowy harness: README web_compare „Battle board” i tools/web_compare/battle_entry.ts uruchamiają PRAWDZIWĄ klasę BattleScene z pinu, porównują dane (kafle, obiekty, ustawienia, kamerę, kolejność) i obraz; testy tests/gpu_web_compare/battle.rs. Rozszerz go, nie buduj drugiego.
## NAJPIERW
(a) Jak dać obu stronom te same armie: te same jednostki, miejsca, zwrot, HP, morale, amunicja; ustal, które losowania weba (Math.random, 8960) dotykają obrazu i jak je zatrzymać bez zmiany kodu weba. (b) Jak zatrzymać obie strony w tej samej chwili ruchu i ataku (czas z requestAnimationFrame jest już pod kontrolą harnessu). (c) Tabela elementów oddziału: model, zwrot, trzy paski z ramką, chorągiew lub znak strony, oznaczenie wodza, przygaszenie, ukrycie; dla każdego web plik:linia i port plik:linia.
## GOAL
Oddziały na planszy bitwy wyglądają w porcie tak jak w webie w spoczynku, w ruchu i w ataku, i pilnują tego stałe sceny web_compare.
## KRYTERIA KOŃCA
1. Nowe sceny (jak najmniej, najwyżej 4) w medium i high, rc 0, progi bez zmian: oddziały w spoczynku z bliska (różne kategorie, obie strony, różne wartości trzech pasków, w tym prawie puste i pełne oraz jednostka bez amunicji), oddziały przy murze (oblężenie), klatka ruchu i klatka ataku w ustalonych chwilach.
2. Porównanie danych przed obrazem: ta sama liczba obiektów, macierze, materiały i kolory części oddziałów po obu stronach; położenie w klatce ruchu i ataku zgodne co do 1e-6.
3. ROI na oddział i na jego paski; negatywy czerwienieją w obu jakościach: brak oddziału, zła strona (kolor), zła wartość paska, zły zwrot, paski nieobrócone do kamery, klatka ruchu z innej chwili. Gdzie obraz nie łapie, powiedz to i wskaż test danych.
4. Znalezione różnice portu naprawione w kodzie renderera, którego używa okno; droga okna (gpu3d/battle.rs) wskazana plik:linia. Różnice poza allowlistą opisane z dokładnym miejscem.
5. Wszystkie dotychczasowe 61 scen: klatki identyczne bajtowo z bazą w medium i high.
## REGUŁA PRZECIW SAMOOSZUKIWANIU
Oddział z daleka ma kilkanaście pikseli i przejdzie próg nawet jako inny model: kamera ma być na tyle blisko, żeby negatywy czerwieniały wyraźnie, a nie o włos. Nie przepisuj logiki weba w harnessie. Obejrzyj klatki obu stron.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
## ALLOWLISTA
rust-port/renderer/src/battle/**, src/gpu/battle.rs i inne pliki gpu potrzebne do znalezionej różnicy (z uzasadnieniem), rust-port/renderer/tests/** (sceny i testy tematu), rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml (lista high i opis), dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-SCENA-BITWA-JEDNOSTKI-20261225/.
Kod src-tauri/src/gpu3d prowadzi D2: tylko czytaj. Równolegle D1-43+44+45 dodaje sceny do tych samych list: dopisuj WYŁĄCZNIE NA KOŃCU. Pociski, machiny, wieże, rozkazy, zaznaczenie i obrażenia to osobne pozycje 65-72.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-scena-bitwa-jednostki, baza 6e8f97f651d5d7ae91a10bcf2c33ec78ed8b9aa5 (wip + D1-41, 61 scen). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md w katalogu runs/<ID>/ i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku, nie przez git checkout.
## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check (wersja z CI); run.sh all medium i all high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle (klatka portu leży w $CARGO_TARGET_DIR/web_compare); src-tauri --features gpu3d: clippy --all-targets i test --lib; rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; kolejna runda na tym samym ID i gałęzi, najwyżej 5 rund, potem LIMIT-5-EXCEEDED.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model i client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
Równolegle działają inne tematy na tych samych 4 rdzeniach: pliki robocze i WORK_DIR trzymaj we własnym podkatalogu /tmp/claude-0/s/218333677448/scratchpad/tmp-bjedn, nie zmieniaj cudzych katalogów ani procesów. Ustaw CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0; duże katalogi (target, node_modules, klatki) usuń po użyciu.

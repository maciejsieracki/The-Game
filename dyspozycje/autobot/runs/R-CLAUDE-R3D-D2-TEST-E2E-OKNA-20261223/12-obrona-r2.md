STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TEST-E2E-OKNA-20261223
GOAL: jeden test nowa gra → zaznaczenie → ruch → koniec tury → klatki, potwierdzający poprawny obraz stanu na każdym etapie, bez natywnego okna.
ZMIANY/COMMIT: 413f2027a54153b2dedb95873282008288aaf374 (baza 977f2b4e4), tylko src-tauri/src/gpu3d/e2e_tests.rs. Kod produkcyjny bez zmian.

## Naprawa ustaleń
Nowa kontrola assert_drawn: klatka okna jest porównywana z tą samą klatką i kamerą, narysowaną bez paczek o danej etykiecie. Przy heksie obiektu musi być co najmniej jeden wyraźnie inny piksel. Gdy paczek brakuje na liście rysowania, oba obrazy są takie same i test jest czerwony.
- U1 naprawione. Model miasta gracza i jego obrys są sprawdzane osobno: po założeniu miasta i po obu końcach tury. Komunikat dawnego wiersza 382 brzmi teraz „the picture did not change after the first city".
- U2 naprawione. Model jednostki jest sprawdzany po zaznaczeniu, w każdej klatce między heksami, na celu i po obu końcach tury.

## Mutacje scene.rs (po każdej plik przywrócony, git diff --quiet rc 0)
| Mutacja | Wynik |
|---|---|
| U1 bez city_batches i city_outline_batches | czerwony: city:1# is not drawn at its place |
| U1a bez samego city_batches | czerwony: city:1# is not drawn at its place |
| U1b bez samego city_outline_batches | czerwony: outline:1# is not drawn at its place |
| U2 unit_batches → pusta lista | czerwony: unit:2# is not drawn at its place |
Mutacji M1-M8 z rundy 1 nie powtarzano; ich asercje pozostały bez zmian (M1 dawała czerwień na asercji, w której zmienił się tylko komunikat).

TESTY:
- PRZED (baza, raport 11): 97 passed, 0 failed, 1 ignored; test tematu ok. 22 s.
- PO: cargo test --features gpu3d --lib: 97 passed, 0 failed, 1 ignored (perf, sprzed tematu); 41,73 s.
- Stabilność 5/5 zielonych: 36,40 / 35,66 / 35,98 / 36,69 / 35,59 s (cel < 60 s). Wzrost to dodatkowe rendery porównawcze.
- clippy --features gpu3d --all-targets: rc 0, tylko znane incompatible_msrv bridge.rs:34.
- cargo fmt --check i git diff --check: czysto.
- Logi: r2.log, r2-po.log, r2-clippy.log; skrypt mutacji r2.py.

## Uwagi
A. Zaznaczona jednostka 1 stoi w stosie z jednostką 2, a mapa pokazuje jeden model na stos (visible_ids). Test sprawdza więc widoczny model stosu i to, że stoi dokładnie tam, gdzie zaznaczona jednostka.
B. Model miasta jest w klatce 480x300 mały: 7 px po założeniu miasta, 19 px po końcu tury. Stąd wymóg „co najmniej jeden wyraźnie inny piksel" zamiast progu. Zmiana wielkości modeli lub kamery, po której miasto zniknie za innym obiektem, da czerwony test. Obrys zajmuje 144-154 px, model jednostki 52-129 px.
C. Stopka commita: zlecenie żądało „Co-Authored-By: Claude" bez nazwy modelu. Instrukcja systemowa sesji każe podać „Claude Opus 5.6", a ustąpić może tylko regule samego użytkownika; w CLAUDE.md i R-PROC-AUTOBOT.md takiej reguły nie znalazłem, więc zastosowałem stopkę sesji. To odstępstwo od zlecenia; jeśli reguła właściciela istnieje, orkiestrator może poprawić stopkę przez amend (zmieni SHA).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator (ponowna ocena)
DEPLOY/PUSH: NIE WYKONANO

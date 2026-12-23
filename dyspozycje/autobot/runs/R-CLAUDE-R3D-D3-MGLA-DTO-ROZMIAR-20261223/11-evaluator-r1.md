# EVALUATOR r1: R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223
GOAL: Rozmiar danych mgły w render_session przy 168x120 jest zmierzony na realistycznych i najgorszych stanach i pilnowany testem z limitem.

Wszystkie pięć kryteriów spełnione. Poprawki przed Final Control nie są potrzebne. Do decyzji orkiestratora zostaje potwierdzone przekroczenie 500 000 B przez całą odpowiedź na świecie "Wyspy"; nie powoduje go mgła.

## ZMIANY/COMMIT

Oceniany `e261b06f7298f816ceebcd47e2b22f7958476aae`, kod w `cb809e899`. Diff względem bazy `ec43520e9` przeczytany w całości: `00-dispatch.md`, `10-operator-r1.md`, `src-tauri/src/lib.rs` (+3, `#[cfg(test)] mod`), nowy `src-tauri/src/render_payload_fog_tests.rs` (294 linie). Zgodny z allowlistą. `render_payload.rs` i istniejący limit bez zmian. Evaluator nie zmienił kodu i nie commitował.

## Kryteria końca

1. PRAWDA. Wszystkie 12 wierszy tabeli odtworzone co do bajta. Układy syntetyczne są oznaczone w raporcie i w wydruku testu. Przełączniki F/M to w webie funkcje "Dev/playtest" (`main.ts`, pin `07d2fbd72`), a ustawienie flag wprost jest w teście jawnie opisane.
2. PRAWDA. Limity 8 000 B i 20 000 B mają podany pomiar i zapas. `measure()` dla każdego stanu z tabeli przechodzi przez tekst JSON i dekoder oraz porównuje całą mapę i klatkę. Granica 80 641 B jest poprawna: para kosztuje 3 + liczba cyfr n, czyli najwyżej 4n.
3. PRAWDA. Limit 500 000 B bez zmian. Kontynenty: najgorszy układ mgły 466 938 B, złożenie z wyłączoną mgłą 493 023 B. Wyspy przekraczają limit już przy wyłączonej mgle (546 972 B).
4. PRAWDA. Mutacje niżej.
5. PRAWDA. Format bez zmian, warianty kodowania i koszt opisane jako decyzja.

## TESTY (własny worktree)

- `cargo test --lib`: 23/23, 66,81 s.
- Mutacja RLE wyłączone: oba nowe testy czerwone (84 156 B i 85 980 B > 8 000 B).
- Mutacja `reveal: None` w koderze i dekoderze: oba czerwone.
- Mutacja własna, odcinki RLE najwyżej po 4 heksy: oba czerwone (23 728 B i 25 556 B), więc test wykrywa też częściowe pogorszenie.
- Próba własna, usunięta po pomiarze: start gry, "Łatwy", 4 typy świata x 4 seedy (13732, 99, 7, 4242), zwykła mgła i revealAllLand. Wszystkie 32 stany bezstratne i w limitach. Największa mgła bez F/M: 5 911 B; z revealAllLand: 14 508 B.
- Całość na Wyspach w tej próbie (zwykła mgła): 525 344 do 552 551 B, każdy z 4 seedów ponad limitem. Części dla seeda 13732 (`hexState` 217 281, `riverEdges` 134 001, `rivers` 104 599, `riverRenderPaths` 65 083 B) zgodne z raportem Operatora.
- `cargo fmt --check` i `git diff --check`: czysto.
- Clippy `-D warnings`: jedyny błąd to znany `incompatible_msrv` w `rust-port/engine/src/bridge.rs:34`; z `-A clippy::incompatible_msrv` czysto.
- Nie odtwarzano: rozmiarów V1/V2, pomiaru 600 tur i wyniku PRZED (21/21).

## Uwagi nieblokujące

1. Zdanie Operatora, że mgła bez F/M zajmuje "najwyżej 5 579 B", jest prawdziwe tylko dla stanów z tabeli. Przy innych seedach jest to 5 911 B, więc faktyczny zapas limitu 8 000 B wynosi 2 089 B (35 %), nie 43 %. Limit nadal wystarcza. Komentarz `render_payload_fog_tests.rs:17-19` można doprecyzować przy najbliższej zmianie pliku.
2. Raport Operatora nie podaje całości dla Wysp z najgorszym układem mgły. Z wyliczenia (nie z pomiaru): 561 480 - 9 170 + 80 641 = 632 951 B, układ syntetyczny.
3. Nowe testy wydłużają bramkę `src-tauri` do około 67 s (Operator: 85-115 s, przed zmianą 35 s).

## Do decyzji orkiestratora

Czy limit 500 000 B całej odpowiedzi ma obowiązywać dla każdego typu świata? Dziś test mierzy tylko Kontynenty, a Wyspy go przekraczają. To osobny temat, poza zakresem mgły.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

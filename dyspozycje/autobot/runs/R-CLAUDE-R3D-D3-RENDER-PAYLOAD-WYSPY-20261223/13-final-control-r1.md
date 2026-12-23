STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej dokładnie te same dane.
ZMIANY/COMMIT: ocena stanu d57a79a72a4b93b96b62468ba821dd5b86ee079c; Final Control nie zmienia kodu i nie commituje.

## Orzeczenia

**Zarzut 1: NAPRAW. Zasadny, naprawiony w d57a79a72; dalsza poprawka nie jest wymagana.**

- Maksimum kreatora dla mapy Standardowy to 8 cywilizacji (`e-start-params.json`, Brąz i Żelazo) i 7 miast-państw, razem 64 miasta. W pinie web `MIASTA_PANSTWA_MENU_BY_TIER` daje dla tej mapy `max: 7`. Sufit 9 dotyczy większych map. Największy udział lądu w kreatorze to 80 %.
- `dense_wizard()` używa teraz 8 x 7. Testy zmierzyły 64 miasta, na Ziemi 62.
- Liczby zarzutu powtórzyłem co do bajta (Kontynenty 13732, Żelazo, las "high"): późna gra 274 703 B, syntetyczna 410 640 B.
- Odstępstwo Obrony jest uzasadnione pomiarem na tym samym seedzie (stan syntetyczny): Brąz i las "high" 411 864 B, Żelazo i las "low" 420 520 B, Brąz i las "low" 421 744 B. Brąz z lasem "low" na seedzie 99 daje 436 730 B.
- Treści poprawek w raportach 10 i 10a nie sprawdzałem, bo zadanie zakazuje czytania katalogu raportów. Dotyczy to też wycofania tezy o najgorszej mgle (517 362 B).

## Uwagi (bez poprawki przed integracją)

1. `src-tauri/src/render_payload_limit_tests.rs`, komentarz nad `dense_wizard()`: "The wizard settings of the largest response" nie jest ścisłe. Ustawienie `relief: "low"` zamiast "high" (Kontynenty, seed 99, stan syntetyczny) daje 446 226 B, a nie 436 730 B. Najmniejszy zapas, jaki zmierzyłem, to 53 774 B, a nie 63 270 B. Limit jest dotrzymany, a sam komentarz zastrzega, że przegląd nie objął wszystkich kombinacji. Przy następnej zmianie pliku warto ustawić `relief: "low"` albo poprawić to zdanie.
2. Raport Evaluatora `11-evaluator-r1.md` jest w worktree nieśledzony. Trzeba go dołączyć przy integracji.

## Kryteria końca

Wszystkie przebiegi na świeżym worktree d57a79a72, z CARGO_TARGET_DIR wskazanym w zadaniu.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Koder i oba dekodery, numer formatu, czytelne błędy | `cargo test --lib`: 28/28, w tym `unknown_format_and_bad_indices_are_named_errors` (format 2 i 4, indeksy rzek, ścieżek, terytorium, słowników, maska dróg). `node --test` na wszystkich `*.test.mjs`: 318/318, w tym odrzucenie formatów 2, 4, "3" i null. `WIRE_FORMAT` = 3 w Rust i we froncie | spełnione |
| 2. Bezstratność | `measure()` porównuje pełne DTO po przejściu przez tekst JSON w każdym mierzonym stanie: 15 testów limitu bez błędu, do tego 90 gier z mojego przeglądu. Wspólny wzorzec: `frontend_fixtures_match_encoder` w Rust i `deepStrictEqual` we froncie zielone | spełnione |
| 3. Limit: Kontynenty i Wyspy, start i późna gra, 4 seedy; pozostałe typy | `cargo test --lib` oraz `cargo test --lib payload_limit -- --ignored --nocapture`: 13/13, seedy 13732, 99, 7, 2026. Pangea i Ziemia zmierzone na seedzie 13732. Największe wartości w tabeli niżej | spełnione |
| 4. Uczciwa późna gra i zapas | Stan z komend `found_first_city` i 60 x `advance_turn`, mgła wyłączona, 49 miast (gęsty kreator 62-64). Stan z ulepszeniami i drogami oznaczony SYNTHETIC, 1717-4692 różnych heksów. Kontrola z 600 turami na Wyspach 13732: 379 942 B wobec 379 941 B. Zapas: 63 270 B w testach tematu, 53 774 B w moim przeglądzie | spełnione |
| 5. Przekroczenie limitu daje DECISION_REQUIRED | Żaden zmierzony stan nie przekracza 500 000 B. `TOTAL_LIMIT` = 500 000 bez zmian. Warunek nie zaszedł | spełnione |
| 6. Mutacje | Słownik wyłączony: oba testy limitu czerwone (Wyspy, stan syntetyczny 1 772 993 B). Indeksy heksów wyłączone (rzeki i terytorium mają wspólny koder): oba testy czerwone, rzeki 169 682 B przy limicie 90 000 B, więc same rzeki wystarczają. Zgubione `zloze_ukryte` we wpisie słownika: 4 testy bezstratności czerwone. Plik przywracany z kopii | spełnione |
| 7. Czasy | Wyspy 13732, start, build testowy: kodowanie 23,9 ms przed i 14,4 ms po; dekodowanie 19,6 ms przed i 10,1 ms po. `--lib`: 87,4 s przed; po zmianie 128,4 s i 158,1 s (równolegle działały inne testy), czyli 1,5-1,8 raza. Ciężkie seedy mają `#[ignore]` z komendą i zostały uruchomione (414,7 s) | spełnione |
| 8. Pełne DTO i komendy mostu bez zmian | `git diff --name-only 261c8e653 d57a79a72`: brak zmian w `rust-port/view-model` i `rust-port/engine`; w `lib.rs` tylko testy i deklaracja modułu testowego; argument komendy nadal `format: 2` | spełnione |

Nie dało się zmierzyć: obecności tabeli PRZED/PO, czasów i pomiarów pozostałych światów w treści raportu Operatora (kryteria 3, 4 i 7 oraz krok "NAJPIERW" 2), bo katalogu raportów nie wolno mi czytać. Same wielkości zmierzyłem ponownie.

Największe odpowiedzi (B):

| Stan | Start | Późna gra | Późna gra, stan syntetyczny |
|---|---|---|---|
| Wyspy 13732, domyślne | 183 405 (przed zmianą 613 057) | 245 116 | 379 941 |
| Kontynenty 13732, domyślne | 109 463 | 171 738 | 268 925 |
| Pangea 13732, domyślne | 107 483 | 169 519 | 285 649 |
| Ziemia 13732, domyślne | 47 474 | 109 138 | 189 039 |
| Wyspy 13732, gęsty kreator | 136 698 | 217 443 | 387 816 |
| Pangea 13732, gęsty kreator | 137 141 | 218 406 | 381 266 |
| Ziemia 13732, gęsty kreator | 49 578 | 127 565 | 214 375 |
| Kontynenty 13732, gęsty kreator | 167 263 | 248 337 | 421 744 |
| Kontynenty 99, gęsty kreator | 180 651 | 261 482 | 436 730 |
| Kontynenty 99, gęsty kreator z `relief: low` (przegląd FC) | 191 936 | 272 971 | 446 226 |

Przegląd FC: Kontynenty, Wyspy i Pangea x 5 seedów (99, 7, 2026, 1, 123456) x 6 zestawów gęstości = 90 gier przy 64 miastach i 80 % lądu. Żadna nie przekroczyła limitu całości ani limitów części.

TESTY:
- src-tauri: `cargo test --lib` 28/28 (baza 24/24); `payload_limit -- --ignored` 13/13; `cargo clippy --tests` bez ostrzeżeń; `cargo fmt --check` czysty.
- renderer: `cargo test --test view_frame_objects` 1 zaliczony, 1 ignorowany.
- frontend-v2: `node --test` 318/318; `tsc --noEmit` 0; `npm run check` bez niezgodności.
- Zakres: merge-base = 261c8e653; 12 zmienionych plików, wszystkie na allowliście; `git diff --check` czysty; stopki commitów bez nazwy modelu.
- Scalenie ze świeżym wip 1b4e5bbe2: bez konfliktów; testy src-tauri i renderera kompilują się na scalonym drzewie. Pełnych testów na scalonym drzewie nie uruchamiałem.
- Worktree kontroli i katalog `.target` usunięte.

BLOKADY: brak. Zależność do integracji: baza zawiera D3-8 (44ef1afbc), którego w chwili kontroli nie było w wip 1b4e5bbe2.
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora, po D3-8 albo razem z nim, i bramki na scalonym drzewie.
DEPLOY/PUSH: NIE WYKONANO

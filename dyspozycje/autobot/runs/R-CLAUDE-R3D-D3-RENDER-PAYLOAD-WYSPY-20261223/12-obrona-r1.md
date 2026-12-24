# OBRONA r1: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: Odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej dokładnie te same dane co przed zmianą.

## Najważniejsze

1. Zarzut przyjęty i naprawiony. Limit nadal dotrzymany we wszystkich zmierzonych stanach.
2. Najgorszy zmierzony stan jest większy, niż podał Evaluator: **436 730 B, zapas 63 270 B (13 % limitu)**, a nie 410 640 B i 89 360 B. To stan syntetyczny: Kontynenty, seed 99. Największy stan z komend silnika ma 284 027 B, zapas 215 973 B.
3. **Obliczenie z najgorszą teoretyczną mgłą przekracza limit: 517 362 B.** Teza raportu operatora, że nawet wtedy odpowiedź się mieści, jest wycofana. Taka mgła zmienia się na każdym heksie i nie powstaje w grze: największa zmierzona ma 5 579 B, a z odkryciem całego lądu 14 508 B (D3-6). Z limitem mgły pilnowanym testem (20 000 B) wychodzi najwyżej 456 721 B. To obliczenia, nie pomiary.

## Odpowiedź na zarzut 1: PRZYJMUJĘ

`dense_wizard()` ma teraz 8 cywilizacji i 7 miast-państw, czyli 64 miasta (Ziemia 62, bo generator nie znajduje miejsca dla dwóch).

**Odstępstwo od wskazanej poprawki:** zamiast Żelaza i lasu "high" jest Brąz i las "low", bo te ustawienia dają większą odpowiedź. Proponowany zestaw zmierzyłem najpierw i dostałem liczby Evaluatora co do bajta (274 703 B i 410 640 B). Potem porównałem inne ustawienia. Stan syntetyczny, 8 x 7:

| Świat, seed | ląd | epoka | las | rzeźba | całość |
|---|---|---|---|---|---|
| Kontynenty 13732 | 80 % | Żelazo | high | high | 410 640 B |
| Kontynenty 13732 | 80 % | Brąz | high | high | 411 864 B |
| Kontynenty 13732 | 80 % | Brąz | medium | high | 416 277 B |
| Kontynenty 13732 | 80 % | Brąz | low | high | 421 744 B |
| Kontynenty 13732 | 70 % | Brąz | low | high | 429 123 B |
| Kontynenty 7 | 80 % | Brąz | low | high | 429 338 B |
| Kontynenty 2026 | 80 % | Brąz | low | high | 419 070 B |
| **Kontynenty 99** | 80 % | Brąz | low | high | **436 730 B** |
| Wyspy 13732 | 80 % | Brąz | low | low | 411 612 B |
| Pangea 13732 | 80 % | Brąz | low | high | 381 266 B |

- Mniej lasu to więcej równin i wzgórz z różnymi ulepszeniami, więc słownik `hexState` rośnie. Brąz jest większy od Żelaza na wszystkich czterech światach.
- Dla samych stanów z komend silnika większy jest las "high". Ich maksimum (284 027 B) to Kontynenty 13732, ląd 80 %, Brąz, las "high", rzeźba "low". Nie pilnuje go osobny test, bo zapas wynosi 215 973 B.
- **Granica pomiaru:** przeszukałem ok. 50 zestawów, nie wszystkie kombinacje i seedy. 436 730 B to największy zmierzony stan, a nie dowiedzione maksimum. Sam seed zmieniał wynik o ok. 17 700 B.

Co zmieniłem:
- `src-tauri/src/render_payload_limit_tests.rs`: `dense_wizard()`; nowy test `payload_limit_continents_dense_wizard_seed_99` pilnujący najgorszego stanu; test sprawdza też liczbę miast (oczekiwana, z tolerancją 2), więc cofnięcie do mniejszych ustawień miast nie przejdzie po cichu; komentarze o liczbie miast.
- Największe zmierzone części w komentarzach przy limitach: `hexState` 181 248 / 230 000 B, rzeki 68 127 / 90 000 B, `riverEdges` 46 004 / 60 000 B, `territory` 63 704 / 70 000 B. Limity bez zmian.
- `10-operator-r1.md` i `10a-pomiary-i-latka.md`: wiersze "kreator maks." zmierzone ponownie ("przed" koderem z bazy, "po" ostatecznym kodem), trzy nowe wiersze dla seeda 99, poprawiony zapas, definicje i obliczenie z mgłą; sprostowania oznaczone.

ZMIANY/COMMIT: testy i raporty; koder, oba dekodery, silnik i `gra/` bez zmian. SHA podany w wyniku etapu.

## TESTY

| Bramka | przed tą rundą | po |
|---|---|---|
| src-tauri `cargo test --lib` | 28/28, 12 pominiętych | 28/28, 13 pominiętych, 143,5 s i 125,5 s |
| `cargo test --lib payload_limit -- --ignored --nocapture` | 12/12 | 13/13, 415 s |
| clippy `--lib --tests -D warnings`, `cargo fmt --check`, `git diff --check` | czysto | czysto |

- Po przebiegu 13 testów zmieniły się tylko komentarze; `--lib`, clippy i fmt uruchomiłem po nich ponownie.
- Porównanie ustawień: tymczasowy kod testowy, usunięty przed commitem. Jeden z przebiegów przerwał limit czasu; jego brakujące zestawy (średnia rzeźba, złoża i rzeki "medium") nie są zmierzone, poza jednym (ląd 70 %, las "low", rzeźba "medium": 417 071 B).
- Frontu i renderera nie uruchamiałem ponownie: ta runda ich nie dotyka.

BLOKADY: brak dla kryteriów tematu. Przed integracją nadal czeka czerwony krok CI `harness:mapa-duza` (poza allowlistą, poprawka w `10a-pomiary-i-latka.md`).
RUNDY: 1/5
NASTĘPNY KROK: ponowna ocena Evaluatora, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

# OPERATOR r1: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: Odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej dokładnie te same dane co przed zmianą.

## Najważniejsze

1. Cel osiągnięty we wszystkich zmierzonych stanach. Największy ma 436 730 B (stan syntetyczny, Kontynenty 99, kreator maks.), zapas 63 270 B (13 % limitu). Największy stan z komend silnika ma 284 027 B, zapas 215 973 B. (Sprostowane w Obronie r1; wcześniej podano 383 427 B i 252 046 B dla kreatora poniżej jego maksimum. Szczegóły w `12-obrona-r1.md`.)
2. Sam wariant V2 nie wystarczał. Mieścił stany z gry (najwięcej 369 289 B), ale nie stan syntetyczny z ulepszeniami i drogami: Wyspy / 13732 miały 1 047 818 B, bo słownik urósł do ok. 3 500 wpisów. Dlatego układ idzie dalej niż V2 (niżej).
3. **Do zrobienia przed integracją, poza moją allowlistą:** krok CI `harness:mapa-duza` jest czerwony. Był czerwony już na bazie (po D3-8), a po tej zmianie kończy się błędem formatu. Sprawdzona poprawka jest w `10a-pomiary-i-latka.md`.

## ZMIANY/COMMIT

- `03d9db7d4d7e04f9c0dd4647e95171a8c5a471ac`: jeden wiersz `zloze_ukryte: None` w `rust-port/renderer/tests/view_frame_objects.rs`.
- `ea0489ce89c6a1f1b2d7459e880aeb78a4925201`: układ 3, oba dekodery, wspólne wzorce, testy.
- Raport i załącznik są w następnym commicie. Produkcyjny kod `lib.rs`, pełne DTO i komendy mostu bez zmian.

Układ 3 (`format: 3` w odpowiedzi):

| Pole | Było | Jest |
|---|---|---|
| `rivers`, `riverRenderPaths` | `{q, r}` | indeks heksa (V2) |
| `hexState` | lista `{i, ...pola}` | słownik wzorców + `[pominięte, wzorzec, maska dróg]` (V2, ale maska dróg poza słownikiem) |
| `riverEdges` | `[indeks, [krawędzie]]` | słownik + `[pominięte, wzorzec]` (ponad V2) |
| `territory.byOwner[].hexes` | `{q, r}` | indeks heksa (ponad V2) |

- "Pominięte" to liczba heksów opuszczonych od poprzedniego wpisu, więc kolejność i brak powtórzeń wynikają z samego zapisu.
- Heks rzeki lub terytorium spoza mapy nie ma indeksu i zostaje jako `{q, r}`. W zmierzonych mapach (seed 13732, cztery światy, dwa ustawienia) rzeki nie miały takich heksów; koder obsługuje je, żeby nie gubić danych.
- **Argument komendy zostaje `format: 2`.** Znaczy "poproszę kompaktową", a numer układu podaje odpowiedź. Front wysyła `format: 2` z `main.ts`, a `lib.rs` sprawdza argument; oba miejsca są poza allowlistą. W Rust są więc dwie stałe: `COMPACT_FORMAT = 2` (argument) i `WIRE_FORMAT = 3` (odpowiedź).
- Front: brak `format` albo `format: 1` to pełne DTO, bez zmian. Każdy inny numer niż 3 to błąd; wcześniej nieznany numer przechodził po cichu.

## Pomiary (bajty JSON, 168x120)

Pełna tabela 42 stanów z podziałem na pola jest w `10a-pomiary-i-latka.md`. Całość odpowiedzi, seed 13732:

| Świat | start | późna gra | późna SYNTETYCZNA |
|---|---|---|---|
| Wyspy | 613 057 → 183 405 | 700 874 → 245 116 | 2 155 292 → 379 941 |
| Kontynenty | 350 756 → 109 463 | 439 263 → 171 738 | 1 347 588 → 268 925 |
| Pangea | 407 910 → 107 483 | 495 993 → 169 519 | 2 098 025 → 285 649 |
| Ziemia | 141 558 → 47 474 | 229 672 → 109 138 | 774 882 → 189 039 |
| Wyspy, kreator maks. | 439 594 → 136 698 | 553 843 → 217 443 | 2 761 776 → 387 816 |
| Kontynenty, kreator maks. | 533 443 → 167 263 | 648 095 → 248 337 | 2 864 351 → 421 744 |
| Pangea, kreator maks. | 454 346 → 137 141 | 569 305 → 218 406 | 2 771 203 → 381 266 |
| Ziemia, kreator maks. | 122 620 → 49 578 | 231 819 → 127 565 | 788 061 → 214 375 |

Seedy 7, 99 i 2026 z ustawieniami domyślnymi, największa wartość po zmianie: Wyspy 367 879 B, Kontynenty 267 979 B (oba syntetyczne).

Pola, Wyspy / 13732, późna gra: `hexState` 279 653 → 42 197, `rivers` 104 599 → 43 516, `riverEdges` 134 001 → 45 655, `riverRenderPaths` 65 083 → 22 316, `territory` 40 111 → 14 005, reszta 77 427 bez zmian.

Definicje stanów:
- **Późna gra:** `found_first_city`, 60 razy `advance_turn`, mgła wyłączona, 48-49 miast (62-64 w kreatorze maks.). Miasta, jednostki i tury są z komend silnika. Mgłę wyłącza test przez publiczne API sesji, bo most nie ma takiej komendy. 60 tur wystarcza: w osobnym pomiarze starym koderem na ośmiu mapach różnica między turą 50 a 600 wynosiła najwyżej 2 B.
- **Późna SYNTETYCZNA, nie z gry:** poprzedni stan plus ulepszenie na każdym lądowym heksie, drogi na około 3/4 z nich, łodzie rybackie i miasta o ludności 30 (największy promień terytorium). Pole `improvementKey` test dopisuje w DTO, bo silnik go jeszcze nie wypełnia. Silnik nie ma dziś komend budowy ulepszeń ani wzrostu miast. Powstaje 1 717 do 4 692 różnych heksów.
- **Kreator maks.:** ląd 80 %, rzeki, złoża i rzeźba na "high", las na "low", epoka Brąz, 8 cywilizacji i 7 miast-państw. Uzasadnienie wyboru w `12-obrona-r1.md`.

Obliczenie, nie pomiar: najgorsza teoretyczna mgła (80 641 B) dodana do największego stanu daje 517 362 B, czyli **ponad limit** (wcześniejsze 464 059 B było zaniżone). Taki stan nie powstaje: ta mgła zmienia się na każdym heksie. Największa zmierzona mgła ma 5 579 B w grze i 14 508 B z odkryciem całego lądu.

Czas, Wyspy / 13732, ten sam test bez innych obciążeń, kompilacja testowa (koder i JSON / JSON i dekoder):

| Stan | przed | po |
|---|---|---|
| start | 24,0 / 19,0 ms | 16,5 / 10,1 ms |
| późna | 25,9 / 20,2 ms | 16,4 / 10,3 ms |
| syntetyczna | 66,2 / 45,9 ms | 28,6 / 16,1 ms |

## Kryteria końca

1. PRAWDA: koder i oba dekodery na układzie 3. Zły format i indeks spoza zakresu (rzeki, krawędzie, terytorium, `hexState`, słowniki) dają nazwany błąd w Rust i we froncie.
2. PRAWDA: każdy z 42 stanów przechodzi koder, tekst JSON i dekoder i równa się pełnym DTO. Front dekoduje wspólny wzorzec do pełnego JSON. Dodatkowo jednorazowo front odtworzył 6 prawdziwych odpowiedzi 168x120 (Wyspy i Kontynenty, po 3 stany) równo z pełnym DTO.
3. PRAWDA: Wyspy i Kontynenty z 4 seedami, Pangea i Ziemia z jednym. W bramce jest seed 13732; pozostałe testy mają `#[ignore]` i zostały uruchomione (12/12).
4. PRAWDA: definicje i zapasy wyżej.
5. NIE DOTYCZY: żaden stan nie przekracza limitu. Limit bez zmian.
6. PRAWDA: patrz mutacje.
7. PRAWDA: `--lib` 83,18 s przed, 131,11 s i 148,42 s po (1,6 do 1,8 raza).
8. PRAWDA: `rust-port/engine`, `rust-port/view-model` i kod komend bez zmian.

## TESTY

| Bramka | przed | po |
|---|---|---|
| src-tauri `cargo test --lib` | 24/24 | 28/28, 12 pominiętych |
| te 12: `cargo test --lib payload_limit -- --ignored --nocapture` | brak | 12/12, 524 s |
| front `node --test` | 240/240 | 242/242 |
| `tsc --noEmit`, `npm run check` | czysto | czysto |
| renderer `--test view_frame_objects` | nie kompilował się (wg dispatchu; sam nie uruchamiałem) | 1/1, 1 pominięty |
| `cargo fmt --check`, `git diff --check` | nie mierzono | czysto |
| clippy `--lib --tests -D warnings` | nie mierzono | rc=0; znany dług `incompatible_msrv` się nie pojawił |
| `harness:mapa-duza` | czerwony (1 asercja) | czerwony (błąd formatu) |

- Przebieg 12 testów poprzedził ostatnią poprawkę małego wzorca testowego (usunięta pusta ścieżka rzeki). Koder i testy limitu się po nim nie zmieniły.
- Ta poprawka była potrzebna: pierwszy wzorzec miał 2 rzeki i 3 ścieżki, przez co 37 testów frontu było czerwonych.
- `git merge-tree` z `rust-port-wip/civ3-claude-20261220` @ `6382db052`: bez konfliktów. Scalonego drzewa nie testowałem.

Mutacje (cofnięte z kopii pliku):

| Mutacja | Wynik |
|---|---|
| słownik `hexState` wyłączony | test limitu czerwony: całość 1 049 864 B, `hexState` 870 199 B |
| indeksy rzek wyłączone | test limitu czerwony: rzeki 169 682 B > 90 000 B |
| błąd w jednym wpisie słownika | test bezstratności czerwony |
| dekoder Rust gubi jeden bit maski dróg | test bezstratności czerwony |
| front: przesunięte indeksy, zgubiona maska, przepuszczony nieznany format | testy frontu czerwone, każda osobno |

Indeksy rzek łapie limit części, nie limit całości: bez nich Wyspy syntetyczne miałyby ok. 484 kB (wyliczenie), czyli wciąż poniżej 500 000 B. Dlatego test ma też limity części: `hexState` 230 000, rzeki 90 000, `riverEdges` 60 000, `territory` 70 000 B.

## Uwagi

1. `src-tauri/frontend-v2/tools/dom-harness/run-mapa-duza.mjs` ma własny koder formatu 2. Na bazie oblewał porównanie z pełnym DTO, bo brakowało mu pola `zlozeUkryte`. Poprawka z załącznika, uruchomiona na kopii, daje komplet OK. Potrzebne jest rozszerzenie allowlisty o ten plik albo osobny temat.
2. Nieaktualne komentarze poza allowlistą: `main.ts` przy `create_session` ("odpowiedź bez formatu 2 przechodzi bez zmian") i nagłówek `rust-port/renderer/src/session_map/mod.rs`. Działania nie zmieniają.
3. Sprostowanie do D3-6: tamte pomiary Wysp opisano jako "ląd 30 %". Silnik traktuje 30 bez `landFractionCustom` jako nietknięty suwak i bierze wartość typu świata, dla Wysp 50 %.
4. Decyzja mówiła o V2. Rozszerzenia (maska dróg osobno, słownik `riverEdges`, indeksy terytorium) są moją decyzją w ramach GOAL; proszę o ocenę Evaluatora.

BLOKADY: brak dla kryteriów tematu; przed integracją trzeba rozstrzygnąć uwagę 1 (krok CI).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

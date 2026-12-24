# EVALUATOR r1: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: Odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, a front i Rust odtwarzają z niej dokładnie te same dane co przed zmianą.

## Werdykt

Cel jest spełniony, a kod kodera i obu dekoderów jest poprawny. Jest jedna wada do naprawy przed Final Control: stan nazwany "kreator maks." nie używa maksymalnych ustawień kreatora. Największy osiągalny stan jest o 27 213 B większy, niż podaje raport, i żaden test go nie pilnuje. Nadal mieści się w limicie.

## Ustalenia

1. `src-tauri/src/render_payload_limit_tests.rs`, `dense_wizard()` oraz `10-operator-r1.md` (definicja "Kreator maks.", punkt 1): ustawienia maksymalne obejmują ląd, rzeki, złoża, las i rzeźbę, ale liczba cywilizacji i miast-państw zostaje 7 i 6 (48-49 miast), a epoka to Kamień.
   Dla mapy "Standardowy" kreator dopuszcza 8 typów cywilizacji (Brąz i Żelazo, `rust-port/engine/data/e-start-params.json`) i 7 miast-państw (`miasta_panstwa_triple`: 6 + 1). Miast jest typy x (1 + miasta-państwa), czyli 64.

   | Kreator 8 x 7, Żelazo, seed 13732 (mój pomiar) | start | późna | późna SYNTETYCZNA |
   |---|---|---|---|
   | Kontynenty, gęsty | 193 629 B | 274 703 B | 410 640 B |
   | Wyspy, gęsty | 163 352 B | 244 104 B | 375 192 B |

   Zapas wynosi więc 89 360 B, a nie 116 573 B. Największy stan z komend silnika ma 274 703 B, a nie 252 046 B. Obliczenie z najgorszą mgłą daje ok. 491 kB zamiast 464 kB, czyli prawie bez rezerwy.
   Poprawka: dodać do `dense_wizard()` `civTypesCount: 8`, `cityStatesCount: 7` i epokę Żelazo, uruchomić testy `dense_wizard` ponownie, poprawić liczby w raporcie i załączniku oraz komentarze "48-49 cities" i wartości "Largest measured" przy limitach części (`territory` to teraz 63 322 B przy limicie 70 000 B).

## Warunek integracji (dla orkiestratora, poza allowlistą)

- Krok CI `harness:mapa-duza` jest czerwony na tym commicie: `unsupported format 2, expected 3`. Z dekoderem z bazy też jest czerwony (1 asercja, brak `zlozeUkryte`), więc usterka jest starsza niż temat, ale zmieniła postać. Poprawka z `10a-pomiary-i-latka.md` nakłada się czysto i na kopii daje komplet OK. Trzeba rozszerzyć allowlistę o `src-tauri/frontend-v2/tools/dom-harness/run-mapa-duza.mjs` albo założyć osobny temat przed integracją.

## Kryteria końca (sprawdzone samodzielnie)

1. PRAWDA. Układ 3 po obu stronach. Zły format oraz indeksy rzek, krawędzi, terytorium, `hexState` i słowników spoza zakresu dają nazwany błąd w Rust i we froncie.
2. PRAWDA. Wszystkie 42 stany przechodzą koder, tekst JSON i dekoder bez różnic. Dodatkowo front odtworzył 3 pełne odpowiedzi 168x120 (Kontynenty, 168 miast) równo z pełnym DTO.
3. PRAWDA. Wyspy i Kontynenty z 4 seedami, Pangea i Ziemia z jednym. Rozmiary po zmianie zgadzają się z tabelą operatora co do bajta. To wszystkie typy świata z generatora.
4. PRAWDA z uwagą 1. Stan syntetyczny jest jawnie oznaczony, ale podany zapas nie dotyczy najgorszego osiągalnego stanu.
5. NIE DOTYCZY. Żaden stan osiągalny z kreatora nie przekracza limitu, a limit się nie zmienił.
6. PRAWDA. Mutacje niżej.
7. PRAWDA. Testy `--lib`: 79,81 s na bazie, 126,29 s po zmianie, czyli 1,58 raza. Czasy kodowania i dekodowania po zmianie są zgodne z raportem; czasów sprzed zmiany nie powtarzałem.
8. PRAWDA. Silnik, view-model i produkcyjny kod `lib.rs` bez zmian.

Zakres: 12 plików względem 60227c2c4, wszystkie z allowlisty; `gra/` nietknięte; stopki commitów bez nazwy modelu.

Rozszerzenia ponad V2 (maska dróg poza słownikiem, słownik `riverEdges`, indeksy terytorium): oceniam jako uzasadnione. Według pomiaru operatora samo V2 dawało 1 047 818 B dla Wysp syntetycznych (tego nie powtarzałem); mój pomiar bez słownika `hexState` daje 1 689 898 B. Zostawienie argumentu `format: 2` jest wymuszone allowlistą i opisane w kodzie.

## TESTY

| Bramka | Wynik |
|---|---|
| src-tauri `cargo test --lib` | 28/28, 12 pominiętych |
| `payload_limit -- --ignored` | 12/12, 188,94 s |
| clippy `--lib --tests -D warnings`, `cargo fmt --check` | czysto |
| renderer `--test view_frame_objects` | 1/1, 1 pominięty |
| front `node --test` w `src` | 242/242 |
| front razem z `tools` | 318/318 |
| `tsc --noEmit`, `npm run check`, `git diff --check` | czysto |
| `harness:mapa-duza` | czerwony (warunek integracji wyżej) |
| `git merge-tree` z wip `f42fce472` | bez konfliktów; scalonego drzewa nie testowałem |

| Mutacja | Wynik |
|---|---|
| słownik `hexState` wyłączony | test limitu czerwony: Wyspy syntetyczne 1 689 898 B, Kontynenty 1 049 864 B |
| indeksy rzek wyłączone | test limitu czerwony: 169 682 B > 90 000 B (limit części, nie całości) |
| błąd w jednym wpisie słownika | testy bezstratności czerwone |

Obserwacja bez wymogu poprawki: silnik nie ogranicza liczby cywilizacji i miast-państw, a kreator tak. Przy ustawieniu 20 x 20 (168 miast), którego kreator nie oferuje, stan z komend ma 423 015 B, a syntetyczny 570 834 B, czyli ponad limit.

ZMIANY/COMMIT: oceniony 8c0a3f6ee6307fa7aa1957cd4864cc65d6d29b91; kodu nie zmieniałem i nic nie commitowałem. Własny worktree i katalog Cargo usunięte.
BLOKADY: brak dla tematu; przed integracją krok CI `harness:mapa-duza`.
RUNDY: 1/5
NASTĘPNY KROK: Obrona (ustalenie 1), potem ponowna ocena i Final Control
DEPLOY/PUSH: NIE WYKONANO

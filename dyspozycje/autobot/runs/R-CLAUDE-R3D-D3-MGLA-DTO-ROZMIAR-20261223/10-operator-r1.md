# OPERATOR r1: R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-MGLA-DTO-ROZMIAR-20261223
GOAL: Rozmiar danych mgły w render_session przy 168x120 jest zmierzony na realistycznych i najgorszych stanach i pilnowany testem z limitem.

## Najważniejsze

1. Mgła nie jest problemem. W grze bez przełączników F/M zajmuje najwyżej 5 579 B, z `revealAllLand` najwyżej 14 508 B.
2. **Uwaga, wymaga decyzji:** na świecie "Wyspy" CAŁA odpowiedź przekracza 500 000 B już na starcie gry (537 590 do 552 551 B, zależnie od seeda i trudności). Przy wyłączonej mgle nadal jest 546 972 B, więc przyczyną są rzeki i `hexState`, nie mgła. Istniejący test tego nie widzi, bo mierzy tylko "Kontynenty", seed 13732. Szczegóły w sekcji DECISION_REQUIRED.

## ZMIANY/COMMIT

Commit kodu: `cb809e89908fee29c0a91193068573154492f501` (ten raport jest w następnym commicie).

- `src-tauri/src/render_payload_fog_tests.rs` (nowy, 294 linie): dwa testy, limity, pomiar.
- `src-tauri/src/lib.rs` (+3 linie): `#[cfg(test)] mod render_payload_fog_tests;`.
- `render_payload.rs`, format drutu i limit 500 000 B bez zmian.

## Tabela bajtów (168x120, seed 13732, ląd 30 %)

Bajty to długość JSON wartości pól `frame.fog` i `frame.reveal`. Udział = (fog + reveal) / całość.

| Stan | fog | reveal | całość | udział | odcinki RLE |
|---|---|---|---|---|---|
| Kontynenty, start, Normalny | 194 | 3 515 | 323 868 | 1,14 % | 35 |
| Kontynenty, zwiad 60 tur / 60 ruchów | 513 | 46 | 354 047 | 0,15 % | 104 |
| Kontynenty, zwiad 120 / 120 | 794 | 46 | 355 625 | 0,23 % | 156 |
| Kontynenty, zwiad 180 / 180 | 842 | 46 | 355 673 | 0,24 % | 165 |
| Kontynenty, po zwiadzie, mgła wyłączona | 9 | 0 | 412 391 | 0,00 % | 1 |
| Kontynenty, po zwiadzie, revealAllLand | 2 615 | 45 | 388 912 | 0,68 % | 567 |
| Wyspy, start, Łatwy (promień 10) | 240 | 5 339 | **552 551** | 1,00 % | 43 |
| Wyspy, start, Łatwy, mgła wyłączona | 9 | 0 | **546 972** | 0,00 % | 1 |
| Wyspy, start, Łatwy, revealAllLand | 9 170 | 5 338 | **561 480** | 2,58 % | 2 125 |
| SYNTETYCZNY: szachownica 2 stanów | 80 165 | 45 | 466 462 | 17,19 % | 20 041 |
| SYNTETYCZNY: szachownica 3 stanów | 80 641 | 45 | 466 938 | 17,27 % | 20 160 |
| SYNTETYCZNY: 3 stany na klatce z wyłączoną mgłą | 80 641 | 0 | 493 023 | 16,35 % | 20 160 |

Skąd są stany:
- Zwiad to komendy silnika (`found_first_city`, `select_unit`, `move_unit`, `advance_turn`), z odczytem mgły po każdym kroku. Cele wybiera kod testu (najbliższy heks na skraju odkrytego obszaru), nie automat z gry.
- Mgła wyłączona i revealAllLand: most nie ma komendy dla przełączników F/M z webu (`main.ts:13580-13600`). Test wczytuje zapis tej samej gry i ustawia flagi sesji `fog_on` / `reveal_all_land` wprost.
- Układy syntetyczne nie pochodzą z gry. Wiersz "3 stany na klatce z wyłączoną mgłą" łączy dane, które nie występują razem. Jest tylko drukowany, bez asercji.

Jak rośnie mgła: w osobnym pomiarze jednorazowym (600 tur) zwiad wyczerpał dostępny ląd przed turą 240. Odczyty co 60 tur dały najwyżej 842 B, a od tury 240 stale 826 B. Na Wyspach zwiad utknął na małej wyspie przy 309 B.

## Limity testu

| Limit | Wartość | Największy pomiar | Zapas |
|---|---|---|---|
| fog + reveal w grze bez F/M | 8 000 B | 5 579 B | 2 421 B (43 % pomiaru) |
| fog + reveal z revealAllLand | 20 000 B | 14 508 B | 5 492 B (37 % pomiaru) |
| fog, dowolny układ | dokładnie 80 641 B | 80 641 B | 0 (granica teoretyczna) |

Granica teoretyczna: odcinek o długości n kosztuje 3 + liczba cyfr n bajtów, czyli najwyżej 4n, z równością tylko dla n = 1. Najgorsze są więc same odcinki jednoheksowe: 4 x 20 160 + 1 = 80 641 B. Szachownica 3 stanów osiąga tę wartość.

## Kryteria końca

1. PRAWDA: tabela wyżej, układy syntetyczne oznaczone.
2. PRAWDA: osobne limity z zapasem. Każdy stan z tabeli przechodzi przez tekst JSON i dekoder; mapa i klatka są równe pełnym DTO.
3. PRAWDA: limit 500 000 B bez zmian. Na Kontynentach najgorszy układ mgły go nie przekracza (466 938 B; najostrożniejsze złożenie 493 023 B, zapas 6 977 B). Na Wyspach limit jest przekroczony niezależnie od mgły.
4. PRAWDA: patrz mutacje.
5. PRAWDA: format bez zmian; przekroczenie całości opisane niżej.

## TESTY

- PRZED: `cargo test --lib` 21/21, czas testów 35,40 s. Całość 323 868 B, pełne DTO 5 073 783 B.
- PO: `cargo test --lib` 23/23, czas testów 84,87 s (w innym przebiegu 114,66 s). Nowe testy wydłużają bramkę o około 50-80 s, głównie przez generator mapy Wysp i 180 tur zwiadu.
- Mutacja 1, wyłączone RLE: oba nowe testy czerwone (84 156 B > 8 000 B; 85 980 B > 8 000 B).
- Mutacja 2, `reveal: None` w koderze i dekoderze: oba czerwone (`start: reveal`, `islands easy start: reveal`).
- Mutacje cofnięte przed końcowym przebiegiem.
- `cargo fmt --check` i `git diff --check`: czysto.
- `cargo clippy --lib --tests -- -D warnings`: rc=101, jedyny błąd to znany dług `incompatible_msrv` w `rust-port/engine/src/bridge.rs:34` (poz. 16, nie naprawiane). Z `-A clippy::incompatible_msrv`: czysto.
- Client i frontend nie były dotknięte, ich testów nie uruchamiano.

## DECISION_REQUIRED (całość odpowiedzi, poza mgłą)

Fakt: `render_session` format 2 na starcie gry, 168x120, ląd 30 % (pomiar jednorazowy, poza zestawem testów):

| Świat / seed | Teraz | V1 | V2 |
|---|---|---|---|
| Kontynenty / 13732 | 323 868 | 263 312 | 163 384 |
| Kontynenty / 99 | 313 655 | 255 851 | 157 350 |
| Pangea / 13732 | 362 303 | 325 066 | 146 244 |
| Ziemia / 13732 | 123 128 | 108 056 | 59 340 |
| Wyspy / 13732 | **550 681** | 446 831 | 280 155 |
| Wyspy / 99 | **537 590** | 436 256 | 270 053 |

Po założeniu miast i 600 turach Wyspy / 13732 mają 578 069 B, a z wyłączoną mgłą 638 499 B. Największe części na starcie Wysp / 13732: `hexState` 217 281 B, `riverEdges` 134 001 B, `rivers` 104 599 B, `riverRenderPaths` 65 083 B.

- **V1:** heksy w `rivers` i `riverRenderPaths` jako indeksy zamiast obiektów `{q, r}`. Na starcie mieści się w limicie. Oszczędność na Wyspach / 13732 to 103 850 B, więc szacunkowo późna gra z wyłączoną mgłą dalej by go przekraczała (638 499 - 103 850 = 534 649 B).
- **V2:** V1 plus `hexState` jako słownik powtarzających się wpisów (15-18 wzorców na starcie) i pary indeks-wzorzec. Oszczędność 270 526 B, szacunkowo 367 973 B w późnej grze z wyłączoną mgłą. Słownik urośnie, gdy pojawią się ulepszenia i drogi; tego nie zmierzono.
- **V3:** bez zmiany formatu, świadome podniesienie limitu lub osobny limit dla Wysp.

Koszt V1 i V2: zmiana formatu drutu (koder i dekoder Rust, dekoder frontendu, wspólne pliki wzorcowe, numer formatu), czyli osobny temat z udziałem frontendu. V1 i V2 to rozmiary policzone na przekształconym JSON; nie ma implementacji ani testu bezstratności.

Pytanie do orkiestratora/właściciela: czy limit 500 000 B ma obowiązywać dla każdego typu świata? Jeśli tak, rekomenduję V2 jako osobny temat. Mgły nie trzeba przekodowywać w żadnym wariancie.

## Uwagi poza zakresem

- W pomiarze `advance_turn` nie kontynuował zaplanowanych marszów: plan zostawał w stanie, a jednostka stała. Test wydaje rozkaz co turę. Nie sprawdzałem, czy to znana luka portu.
- Zmierzone Wyspy mają ląd 30 %. Kreator może podpowiadać dla nich inną wartość; nie mierzono.

BLOKADY: brak dla tego tematu. Decyzja o całości odpowiedzi nie blokuje mgły.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

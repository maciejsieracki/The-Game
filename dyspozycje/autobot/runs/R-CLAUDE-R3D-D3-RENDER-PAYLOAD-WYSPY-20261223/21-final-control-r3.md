# FINAL CONTROL r3: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223
GOAL: odpowiedź render_session przy 168x120 mieści się w 500 000 B dla każdego typu świata, na starcie i w późnej grze, bez utraty danych; scalona gałąź D3-8 r4 + D3-24 ma zielone bramki tematu i kroki frontend-v2.yml.
ZMIANY/COMMIT: oceniany stan 1053feb2566e3c8e5031abb1872ce354b5492f98; Final Control nie zmienia kodu i nie commituje.

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## Baza i zakres
- `git merge-base f40834f20 HEAD` = f40834f20 (baza rundy 2); `git merge-base 60227c2c4 HEAD` = 60227c2c4 (baza tematu).
- Rundy 2 i 3 (`git diff --stat f40834f20 HEAD`): katalog runu, `run-mapa-duza.mjs`, `render_payload.rs`, `render_payload_limit_tests.rs`. Runda 1 (`git diff --stat 60227c2c4 a4b95aec3`): te same pliki Rust, `lib.rs` (deklaracja modułu i testy), `render_payload_fog_tests.rs`, `renderPayload.ts` i test, dwa wzorce JSON, jeden wiersz w `view_frame_objects.rs`, katalog runu. Wszystko w allowliście; `rust-port/engine`, `rust-port/view-model`, `gra/`, `WERSJE.md` bez zmian z tego tematu.
- `git diff --check` czysty. Stopka commitów `Co-Authored-By: Claude <noreply@anthropic.com>`, bez nazwy modelu.

## K1: kryteria końca, część pierwsza dispatchu

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| NAJPIERW 1: `zloze_ukryte: None` w view_frame_objects.rs, osobny commit | commit 94bae8400, jeden wiersz; renderer `cargo test --locked`: 839 zielonych, 0 czerwonych | spełnione |
| NAJPIERW 2: stan PRZED | baza 60227c2c4, własny pomiar Wyspy 13732 start: 613 057 B (hexState 279 653, rivers 104 599, riverRenderPaths 65 083). Pełnej tabeli PRZED nie odtwarzałem | spełnione w zakresie zmierzonym |
| 1. Koder i dwa dekodery, numer formatu podniesiony, czytelne błędy | `WIRE_FORMAT` = 3 w Rust i we froncie. Własny skrypt na dekoderze frontu, 12 uszkodzeń: format 2, 4 i null, indeks spoza zakresu w hexState, riverEdges, rivers, riverRenderPaths, territory, indeks słownika hexState i riverEdges, maska drogi 256, stary układ hexState. Każde daje nazwany błąd. Rust: `unknown_format_and_bad_indices_are_named_errors` i `compact_decoder_rejects_malformed_payloads` zielone | spełnione |
| 2. Bezstratność | `measure()` porównuje mapę i ramkę po encode, tekście JSON i decode dla wszystkich 45 stanów: bez różnic. `node --test renderPayload.test.mjs`: 7/7, w tym wspólny wzorzec równy pełnemu JSON | spełnione |
| 3. Limit 500 000 B: Kontynenty i Wyspy, start i późna gra, 4 seedy; pozostałe typy | `cargo test --locked --lib` i `cargo test --locked --lib payload_limit -- --ignored --nocapture`: 2 + 13 testów zielonych. Seedy 13732, 99, 7, 2026; Pangea i Ziemia seed 13732. Generator zna dokładnie te 4 typy świata (`map_generator.rs:24-30`) | spełnione |
| 4. Uczciwa „późna gra”, zapas liczbowo | `late` = found_first_city + 60 x advance_turn przez most, mgła wyłączona, 49 miast (64 w gęstym kreatorze, 62 na Ziemi); stan z ulepszeniami i drogami oznaczony `late SYNTHETIC` w kodzie i w wydruku. Największa odpowiedź 446 226 B, zapas 53 774 B | spełnione |
| 5. Przekroczenie = DECISION_REQUIRED | żaden z 45 stanów nie przekracza limitu; `TOTAL_LIMIT` = 500 000 | spełnione (warunek nie zaszedł) |
| 6. Mutacje | bez słowników: oba testy limitu czerwone (Wyspy synthetic 1 772 993 B, hexState 1 453 353 B). Indeksy heksów jako `{q, r}`: oba czerwone (Wyspy rzeki 169 682 B > 90 000 B, całość 578 115 B). Zmiana jednego wpisu słownika w dekoderze: 6 testów czerwonych („frame changed by encode/decode”). Zmiana jednego wpisu we wspólnym wzorcu: czerwony test frontu | spełnione |
| 7. Czas | Wyspy 13732 start: kodowanie PRZED 23,8-25,7 ms, PO 14,9 ms; dekodowanie PRZED 32,8-38,3 ms, PO 9,4 ms. `--lib`: PRZED 138,6 s (24 testy), PO 139,9 s (48 testów; stan PO zawiera też scalony wip). Ciężkie przebiegi `#[ignore]`: 567 s, uruchomione. Maszyna była współdzielona, więc czasy są orientacyjne | spełnione |
| 8. Pełne DTO i komendy mostu bez zmian | `git diff --stat 60227c2c4 a4b95aec3 -- rust-port/engine rust-port/view-model` oraz `f40834f20 HEAD -- rust-port` puste; engine `bridge_contract`, `p4_364_render_frame`, `r3d_sejw_stan_3d`: 162 zielone | spełnione |

## K1: kryteria rundy 2 (obowiązują w rundzie 3)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| 1. harness:mapa-duza | PO: rc 0, 11 x OK. PRZED (plik z f40834f20): rc 2, „unsupported format 2, expected 3”. Mutacja (dekoder gubi `zlozeUkryte`): rc 1, „FAIL decodeRenderSession(format 3) == pełne DTO”. Zgodność atrapy z koderem Rust: własny tymczasowy test wczytał pełną odpowiedź harnessu, zakodował ją w Rust i porównał z atrapą; treść identyczna, 82 684 B wobec 82 682 B | spełnione |
| 2. Pozostałe kroki frontend-v2.yml | `npm ci`; `node --test` 506 testów: 505 zielonych, 0 czerwonych, 1 pominięty; `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`, `typecheck`, `harness:mapa-duza`, `harness:newgame` (nieoczekiwane 0): wszystkie rc 0. Instalacji Playwright nie uruchamiałem: użyta przeglądarka obecna w kontenerze. Pobierania pinów osobno nie uruchamiałem: testy i `check` odczytały piny z lokalnego repo | spełnione |
| 3. `dense_wizard()` z `relief: "low"` | w kodzie jest; Kontynenty 99 synthetic 446 226 B. Limit i asercje bez zmian w diffie. Wartości „low” z komentarza odtworzone: 446 226, 411 615, 417 577, 360 347. Ziemia używa „high” (62 miasta) z opisanym powodem. Najmniejszy zapas 53 774 B | spełnione |
| 4. Odbiorcy render_session czytają układ 3 | `git grep render_session` na drzewie scalonym z wip 934fe170b: cztery wywołania w `main.ts`, wszystkie dekodowane przez `decodeRenderSession`: dwa w `main.ts` (283, 615; wynik pierwszego dostają `cameraFocusPanels` i `mapWindowKeys`), dwa w kontrolerach (`foundFirstCity.ts:114`, `saveLoad.ts:111`); `viewRefresh.fixture.mjs` i testy zielone. `native-harness/run-newgame.mjs` sprawdziłem tylko wyszukaniem, bo wymaga natywnej aplikacji | spełnione |
| 5. Bez zmian kodera, dekoderów i drutu | jedyna zmiana w `render_payload.rs`: dwa warunki długości przez `chunks_exact(n).remainder()`, równoważne poprzednim; powód: clippy na scalonym drzewie. Clippy obu wariantów po scaleniu rc 0 | spełnione |
| 6. merge-tree i kompilacja ze świeżym wip | wip 934fe170b i nowszy 9c04f5d79: `git merge-tree` bez konfliktów; renderer `cargo test --features gpu --no-run` rc 0 na obu scaleniach | spełnione |

### Czego nie zmierzono
- Kroków CI instalacji Playwright i pobierania pinów oraz `native-harness` (powody w tabeli).
- Liczb z komentarzy testu limitu, które pochodzą z wcześniejszego przeglądu ustawień kreatora: wartości „high” poza Ziemią oraz maksima części 181 248, 68 127, 46 004 i 63 704 B. Pilnują ich asercje z zapasem, nie wpływają na werdykt.

## Rozmiary odpowiedzi (B)

| świat | start | late | late SYNTHETIC |
|---|---|---|---|
| Wyspy 13732 / 99 / 7 / 2026 | 183 405 / 178 361 / 172 917 / 176 549 | 245 116 / 240 506 / 235 038 / 238 692 | 379 941 / 366 746 / 367 054 / 367 879 |
| Kontynenty 13732 / 99 / 7 / 2026 | 109 463 / 107 247 / 104 936 / 109 099 | 171 738 / 169 064 / 166 802 / 171 051 | 268 925 / 267 979 / 264 442 / 265 861 |
| Pangea 13732 | 107 483 | 169 519 | 285 649 |
| Ziemia 13732 | 47 474 | 109 138 | 189 039 |
| Wyspy 13732, gęsty kreator | 158 995 | 240 569 | 411 615 |
| Kontynenty 13732 / 99, gęsty kreator | 168 638 / 191 936 | 249 769 / 272 971 | 417 577 / 446 226 |
| Pangea 13732, gęsty kreator | 120 411 | 201 543 | 360 347 |
| Ziemia 13732, gęsty kreator | 49 578 | 127 565 | 214 375 |

TESTY:
- Stan 1053feb25, src-tauri: fmt rc 0; `--lib` 48 zielonych, 13 ignorowanych; `payload_limit -- --ignored` 13/13; `--features gpu3d --lib` 205 zielonych, 17 ignorowanych; clippy `-D warnings` bez gpu3d i z gpu3d rc 0.
- Stan 1053feb25, pozostałe crate'y: engine (3 cele) 162 zielone, fmt rc 0; client 266 zielonych; renderer 839 bez gpu i 962 z gpu, fmt rc 0. Czerwonych: 0.
- Scalenie z wip 934fe170b: `--lib` 57 zielonych; `payload_limit -- --ignored` 13/13 (największa odpowiedź 445 924 B); clippy w obu wariantach i fmt rc 0; kompilacja testów engine i renderera rc 0; front 656 testów: 655 zielonych, 0 czerwonych, 1 pominięty; `check`, `typecheck`, `harness:i18n`, `harness:mapa-duza`, `harness:newgame` i nowy krok `harness:newgame-rust-path` rc 0.
- Scalenie z nowszym wip 9c04f5d79 (wip przesunął się w trakcie kontroli), zakres skrócony: kompilacja testów renderera z gpu i src-tauri `--lib` rc 0; `harness:mapa-duza` i `typecheck` rc 0; 112 testów `src/*.test.mjs` i `src/rendering/*.test.mjs` zielonych.

## Uwagi bez poprawki
1. Opis commita 55ce8b5f2 mówi, że atrapa harnessu jest zgodna z koderem Rust „co do bajta”. Dokładnie: treść jest identyczna, różni się zapis `seed` (`1` wobec `1.0`, 2 bajty) i kolejność kluczy w `frame`. Harness porównuje dane po dekodowaniu, więc nie ma to skutku.
2. Komentarz w `main.ts` (scalony wip, linia 614) mówi, że odpowiedź bez formatu 2 przechodzi bez zmian. Od układu 3 tak przechodzi tylko pełne DTO bez `format` albo z `format: 1`. Plik jest poza allowlistą, a kod działa poprawnie.

BLOKADY: brak.
RUNDY: 3/5.
NASTĘPNY KROK: integracja przez orkiestratora razem z D3-8 r4; przed pushem ponowne `git merge-tree`, jeśli wip znów się przesunie.
DEPLOY/PUSH: NIE WYKONANO.

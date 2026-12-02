# Uzupełnienie Final Control r1 — readback orkiestratora

**Zakres:** uzupełnia, nie zastępuje, [03-final-control-r1.md](03-final-control-r1.md). Ponowny odczyt wyłącznie Git; brak zmian w repo i brak Cargo/build/dev.

## Weryfikacja nowych dowodów

- Historia q4/q4c w bazie Rust wskazuje najnowszą regenerację w `33a8128b4ddb831a3c6eee557b716f9b5fe15839`; commit obejmuje zmiany fixture’ów, a jego opis wprost nazywa źródło `hybrid2 = 331ef699b + terrain-improvements.ts z 247f1ef2a`. Towarzyszące `mk-hybrid2-r5.sh` pokazuje konstrukcję: tree z `331ef699b`, podmiana wyłącznie `gra/src/game/terrain-improvements.ts` blobem z `247f1ef2a`, następnie commit-tree z rodzicem `331ef699b`; skrypt zwraca referencję `refs/ekonf/hybrid2`. R5 wrapper regeneracji przyjmuje `PINREF` jako źródło, a `cmp-vectors-all-r5.mjs` porównuje wynik q4 z regeneracją `vec-regen-h2/q4/q4.json`. Q4 fixture przechowuje pełny syntetyczny identyfikator `f873221eeb497dc8351716f4dd882fd5506731af`.
- To wyjaśnia, dlaczego `f873…` nie rozwiązuje się jako zdalny commit i dlaczego poprzednie wymaganie znalezienia go w zdalnym object store było błędne. Pochodzenie jest udokumentowane jako syntetyczny pin z określonych wejść, nie jako samodzielny publiczny Web commit. Dostępny lokalny checkout nie zawiera obiektu syntetycznego ani bazowych Web commitów, więc nie da się tu niezależnie odtworzyć pełnego commit object; ten brak nie obala dowodu pochodzenia widocznego w commicie regenerującym, generatorze i polu fixture. D2 `91dc998a5f1b51ad29e0f4785edfd45655445c53` pozostaje odrębnym, historycznym pinem; Q4 `4bbef081dc3ee4f29d24a42479cb280a5876354e` identyfikował wcześniejszą generację, zastąpioną później przez hybrid2.
- W planie `EKONOMIA-STAN-PLAN.md` (`codex/rust-port-queue` readback) #304 jest wyraźnie opisany jako wpięcie `advance_city_economy` po etapach stanu 0–3; faza `TurnPhase::Economy` ma event, lecz raport odnotowuje, że ekonomia nie jest wpięta. Niezależny odczyt kodu z pinu `98136c80b643fb256f6fa012386961586722b147` potwierdza wąski fakt: `turn_economy_wire.rs` definiuje `run_economy_tick_for_game`, ale wyszukiwanie wywołań w `rust-port/engine/src` znajduje tylko definicję i delegację do wariantu `with_food`; pozostałe wywołania zlokalizowane są w testach. Nie ma więc bieżącego production caller w `src`.
- Rozpoznanie łodzi dotyczy danych i funkcji plonów katalogu w ekonomicznym helperze/loopie; nie zmienia `PlayableState`, `advance_turn` ani adaptera #304. Może legalnie poprzedzić osobny dispatch implementacyjny, zachowując oddzielny zakres i testy na `advance_city_economy_loop`. Wpięcie pełnego ticka do gry należy do #304 po etapach 0–3, zgodnie z planem. #310 nie jest zależnością kodową tego read-only rozpoznania.

## Zaktualizowane werdykty

1. **ODDAL** — nadal. Obrona dostarczyła poprawione, sprawdzone macierze; sonda Node pozostaje prognozą helpera Web, nie czerwonym testem Rust.
2. **ODDAL** — zarzut o pochodzenie Q4 oddalam po korekcie dowodowej. `f873…` jest syntetycznym pinu; historia i tooling identyfikują jego wejścia. Nie należy żądać zdalnego commitu ani przedstawiać tego jako niezgodnych metadanych. Pełne źródła są mieszanką Web bazowego `331ef699b` i blobu `terrain-improvements.ts` z `247f1ef2a`, a nie jednym Web SHA.
3. **ODDAL** — wcześniejsza niepewność o kolizji z #304/#310 nie wymaga decyzji właściciela. #304 ma odrębną fazę wpięcia po etapach 0–3; brak production caller jest potwierdzony, a zakres rozpoznania nie narusza adaptera.

**Agregat po uzupełnieniu: PASS** dla informacyjnego GOAL (wszystkie trzy punkty ODDAL). Usuwa się wcześniejszy `DECISION_REQUIRED`; nie jest to zgoda na integrację/deploy. Legalny następnik to odrębny dispatch implementacji łodzi, z kontraktem Web i testami Rust wskazanymi w raporcie r1; nie dołączać zmian do #304 ani #310. Pełne wpięcie fazy ekonomii w grze pozostaje własnym #304 po spełnieniu jego zależności.

## Zwięzłe ślady

- Historia: `git log --oneline 98136c80b64 -- rust-port/engine/tests/p6_adv_q4_vectors/q4.json` — top `33a8128b4dd`.
- Regeneracja: `git show 33a8128b4dd:dyspozycje/autobot/runs/R-RUSTPORT-REPIN-EKONOMII-JEDNA-WERSJA-Q1/tools/mk-hybrid2-r5.sh`; `regen-vectors-hybrid2-r5.sh`; `cmp-vectors-all-r5.mjs`.
- Kolejka #304: `dyspozycje/rust-port/p6/EKONOMIA-STAN-PLAN.md`, węzły §1 i §4 (linie 53 i 133 w readbacku).
- Brak wołającego: `git grep -n 'run_economy_tick_for_game(' 98136c80b643fb256f6fa012386961586722b147 -- rust-port/engine/src rust-port/engine/tests` — w `src` jedynie definicja `turn_economy_wire.rs:234`; pozostałe trafienia to testy.
- Repo po odczycie: `rust-port/parity-v2...origin/rust-port/parity-v2 [behind 10]`, bez zmian.

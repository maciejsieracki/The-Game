# Final Control r1 — rozpoznanie łodzi rybackich

**Temat:** `R-RUSTPORT-REPIN-DRYFT-LODZIE-RYBACKIE-ROZP-Q1` · runda 1/5  
**Baza źródeł:** dispatch `d4b392b02f3b1760e713388b1aa1f9924848eb4b`; Rust `98136c80b643fb256f6fa012386961586722b147`.  
**Zakres kontroli:** niezależny odczyt Git i własna sonda Node na wyciętych funkcjach Web; tylko odczyt repo. Bez Cargo/build/dev.

## Werdykty

1. **ODDAL — błąd szeregu w planie red został skorygowany w obronie.** Źródło Rust ma bazę `2/3/3`; `improvement_yield_for_era` dodaje `era−1` do każdego dodatniego kanału w erach 2 i 3. Zatem macierz Rust to: era 1 `2/3/3`, era 2 `3/4/4`, era 3 `4/5/5` (żywność/praca/handel). Własna sonda exact-source daje Web pin `07d2…`: `6/6/6`, `7/7/7`, `8/8/8`; Web `a063…` domyślnie: `6/6/6` we wszystkich erach, a przy wyłączonym rebalansie: `6/6/6`, `7/7/7`, `8/8/8`. Obiekcja była merytorycznie trafna wobec pierwotnego planu, lecz obrona ją jawnie przyjęła i podała poprawione, rozdzielone macierze oraz plan red odtwarzalny. Sonda Node potwierdza prognozę przed poprawką jako złą liczbowo; to nie jest wynik czerwonego Rust testu: Rust/Cargo nie uruchomiono, a test czerwony dopiero trzeba zbudować w następnym dispatchu.

2. **DO DECYZJI CZŁOWIEKA — pełne piny podano, ale faktyczne pochodzenie zestawu Q4 nie jest dowiedzione.** D2 fixture i test deklarują `91dc998a`, które rozwiązuje się do `91dc998a5f1b51ad29e0f4785edfd45655445c53`. Test i generator Q4 deklarują `4bbef081d`, rozwiązujące się do `4bbef081dc3ee4f29d24a42479cb280a5876354e`. Jednak `q4.json` i `q4c.json` utrwalają pin `f873221eeb497dc8351716f4dd882fd5506731af`, który nie rozwiązuje się jako lokalny commit i nie ma wykazanego źródłowego commitu. Dowiedzione jest więc, co test/generator *deklarują* jako Q4 źródło, nie że stare Q4 pliki faktycznie z tego Web commitu wygenerowano. Obrona poprawnie ujawnia konflikt i nie uznaje `f873…` za zweryfikowany commit. Właściciel powinien rozstrzygnąć, czy wystarczy jawne oznaczenie niepewności w rozpoznaniu, czy przyszła regeneracja Q4 ma być warunkiem implementacji.

3. **DO DECYZJI CZŁOWIEKA — granica #304/#310 i następny krok.** W źródle Rust ścieżka produkcyjna dla premii pola idzie przez osadzony katalog JSON (`TERRAIN_IMPROVEMENTS_JSON` → parser/`ImprovementCatalog` → `apply_improvement_bonuses_era` → `tile_yield_full`/`hex_tile_yield` → `city_yield_per_turn_from_worked_imp` → `advance_city_economy_loop`). `production_for(FishingBoats)` jest równoległym enum/API, nie konsumentem tej pętli; jego wyrównanie nie zastąpi zmiany katalogu ani obsługi reguły Web. Nie znalazłem symbolu łodzi w #310; #310 D1 dotyczy wpływu poprzedniego stanu tras na tick, a #310 D6 dotyczy obciążenia utrzymania. Materiał #304 nie jest dostępny w checkoutie/artefaktach odczytanych na tej rundzie, więc nie dowodzę braku kolizji z jego adapterem. Wspólny punkt potencjalnego styku to produkcyjny adapter/pętla gospodarki i worked tiles. Legalny następnik według dispatchu: **nowy, odrębny dispatch zmian kodu** po decyzji właściciela o docelowym kontrakcie i potwierdzeniu zakresu/bramki silnika; powinien objąć JSON oraz tryb epoki/flagę w Rust, osobno enum API, oraz test helpera i test produkcyjnego ticka. W dispatchu należy wymagać odtworzenia/red→green→mutacji na dokładnych Web pinach i jawnie rozstrzygnąć Q4. Nie uruchamiać pustej Obrony ani bezpośrednio integrować ten raport.

## Kompletność i status

- `00-dispatch.md` istnieje; ID i GOAL spójne między dispatch, Operator, Evaluator i Obrona; runda 1/5.
- Dwa zarzuty Evaluatora mają odpowiedzi Obrony i powyższe rozstrzygnięcia. Pełne SHA źródeł D2/Q4 podano, z zastrzeżeniem dowodowym Q4 opisanym wyżej.
- Raporty są informacyjne; nie ma dowodu wykonania testu Rust, pełnej ścieżki Web ticku w sondzie ani weryfikacji adaptera #304. Pozostają do osobnego dispatchu.
- Repo pozostało bez zmian: `rust-port/parity-v2...origin/rust-port/parity-v2 [behind 10]`.

**Status terminalny:** `DECISION_REQUIRED` — rozpoznanie zamknięte jako odczyt, ale decyzja właściciela potrzebna przed przyjęciem pochodzenia Q4 i dispatchowaniem implementacji z uwzględnieniem #304. Brak `READY_FOR_DEPLOY`.

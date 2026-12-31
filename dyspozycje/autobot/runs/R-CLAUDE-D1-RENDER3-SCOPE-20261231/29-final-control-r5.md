# 29 FINAL CONTROL r5 — R-CLAUDE-D1-RENDER3-SCOPE-20261231

STATUS: FAIL
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony, a nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: brak zmian przez FC (kontrola tylko do odczytu). Stan badany: 9272ee079eb666911401a35c70839312ea0414b3 (gałąź claude-wip/d1-render3-scope). Baza c519f10448675be0ef6efc1eb8738c4c7de50f7f jest przodkiem HEAD (merge-base = baza). Zakres diff vs baza: 16 plików, wszystkie w allowliście: `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs`, `src-tauri/frontend-v2/tools/repin-render3-scope.json`, `dyspozycje/autobot/runs/R-CLAUDE-D1-RENDER3-SCOPE-20261231/` (14 plików). Poza allowlistą: 0. `gra/`: 0 zmian. `rust-port/renderer/src/gpu/part_lod.rs` i `token_signs.rs`: 0 zmian. Pin: `07d2fbd72f` istnieje lokalnie; manifest używa innego zakresu webu (patrz uwaga N-3).
TESTY: patrz tabela K1 niżej.
BLOKADY: zarzut 1 (błędna baza błędu w raportach) jest zasadny i nie został naprawiony w pełni; wymaga korekty w r6. Nie ma blokady środowiskowej dla samego strażnika (rc 0).
RUNDY: 5/10 (ta kontrola: runda 5). Wynik: FAIL, defenseNeeded=true.
NASTĘPNY KROK: Obrona r6 (lub Operator r6) wykonuje korektę z ustaleń 1-2 poniżej; potem ponowna kontrola Evaluatora i Final Control na tym samym ID. Decyzja 3 (zarzut 2, nit) należy do orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## Ograniczenie metodologiczne
Zgodnie z dispatchem tej kontroli katalogu raportów nie czytałem. Teza zarzutu 1 została zweryfikowana na kodzie (plik:linia w stanie 9272ee079e), a nie na treści 22/23/24/28. Stąd kryterium "raport z dowodem" i kryteria z dopisków rund są w tabeli K1 wymienione osobno jako niemierzalne.

## Weryfikacja tez zarzutów (na stanie 9272ee079e)

Dla kontroli wykonano: `grep -nE 'small_part_lod|smallPartLod|apply_small_part_lod'` po `rust-port/renderer/src`, `grep` na `small_part_cutoff|unit_batches_lod|city_batches_lod` w `token_signs.rs`, oraz pełny przebieg strażnika.

Trafienia surowego wzorca absentPatterns w rust-port/renderer/src:
- `gpu/token_signs.rs:174` — `/// Whether SmallPartLod leaves ...` (komentarz dokumentacyjny `///`).
- `gpu/part_lod.rs:1`, `:8`, `:25`, `:31` — komentarze `//!` i `///` (cytaty smallPartLod.ts).

Trafienia wiringCalls w token_signs.rs:
- `gpu/token_signs.rs:182` — `/// ... lod_cutoff = [super::small_part_cutoff] ...` (komentarz `///`, nie wywołanie).

Po filtrze `codeOnly` (linie zaczynające się od `//` są pomijane) żadna z powyższych linii nie daje trafienia: licznik C3 = 0. Wszystkie wymienione linie są komentarzami, więc strażnik ich nie liczy, a jego wynik jest zgodny z intencją.

## Odpowiedzi na zarzuty

### Zarzut 1 — baza błędu w raportach 22 / 23 / 24 (tabela kryteriów, wiersz 5)
Werdykt: NAPRAW (w r6, bez zmiany kodu).

Ustalenia:
- Teza "trafienie wzorca absentPatterns jest TYLKO w token_signs.rs:174" jest FAŁSZYWA w części "tylko". Surowe trafienia wzorca są także w `gpu/part_lod.rs:1, 8, 25, 31`. Dispatch (sekcja WYZWALACZ) wprost wskazuje, że pierwotny błąd pochodził z komentarzy w `gpu/part_lod.rs` i `gpu/token_signs.rs`.
- Część "token_signs.rs:182 jest bazą" jest FAŁSZYWA: :182 zawiera wyłącznie nazwę `small_part_cutoff` z wiringCalls w komentarzu `///`, a nie trafienie wzorca. Zarzut ma w tym punkcie rację.
- Odnotowanie: :174 też jest komentarzem `///` odfiltrowanym przez codeOnly, więc "trafienie" w sensie strażnika wynosi 0 dla wszystkich linii. Raport powinien to mówić wprost.
- Commit 9272ee079 (28-obrona-r5) ma w temacie "korekta bazy błędu :182 -> :174". To korekta częściowa: nie dodaje part_lod.rs i nie opisuje :182 jako wiringCall.

Wymagana korekta (r6), w 22-operator-r4, 23-evaluator-r4, 24-obrona-r4 oraz sprawdzenie w 28-obrona-r5:
1. Wskazać jako bazę wzorca: `token_signs.rs:174` ORAZ `part_lod.rs:1, 8, 25, 31` (wszystkie komentarze).
2. Opisać `token_signs.rs:182` jako komentarz `///` z wiringCall `small_part_cutoff`, nie jako trafienie wzorca.
3. Dopisać, że codeOnly odfiltrowuje wszystkie te linie i licznik C3 = 0.
4. Pomiar do dołączenia: `grep -nE 'small_part_lod|smallPartLod|apply_small_part_lod' rust-port/renderer/src/gpu/part_lod.rs rust-port/renderer/src/gpu/token_signs.rs` oraz `grep -nE 'small_part_cutoff|unit_batches_lod|city_batches_lod' rust-port/renderer/src/gpu/token_signs.rs`.

Uwaga o odmowie Operatora r5: powołanie się na zakaz czytania katalogu raportów nie jest podstawą do odmowy korekty. Operator musi odczytać plik, żeby go zmienić; zakaz dotyczy tej kontroli Final Control, nie Operatora. Korekta jest w zakresie allowlisty (katalog runs tego tematu).

### Zarzut 2 — nit: polskie literały w komunikatach strażnika
Werdykt: DO DECYZJI CZŁOWIEKA (orkiestrator). Nie blokuje.

Ustalenia:
- Polskie słowa są w `verify-repin-render3-scope.mjs`: linie 151, 176, 180, 181 (komunikaty `luka podjęta`, `zaktualizuj`, `regres zamkniętej luki`, `nadal zawiera`), 304 (`PRZEŻYŁ`), 306 (`zabitych`), 322 (komunikat końcowy), 265-266 (nazwy przypadków self-testu `base SHA zmieniony`, `target SHA zmieniony`).
- Linie 151, 176, 180, 181, 265, 266, 304, 322 pochodzą z commita bazowego d531e5e5 (blame), czyli nie są nowe w tym temacie. Linia 306 pochodzi z d371e518 (własny commit tematu), ale zawiera tylko słowo bez polskich znaków.
- `tools/i18n/check-new-code-en.mjs --base c519f10...`: `0 hit(s); 0 warning(s); 154 in-scope added line(s) in 1 file(s) checked`, rc 0. Bramka liczy tylko nowe linie i diakrytyki; słowa bez diakrytyk to poziom `warn`. Teza zarzutu, że bramka je przepuszcza, jest prawdziwa, ale dlatego, że linie są stare lub bez diakrytyk, a nie z luki w bramce.
- Reguła KOD-EN w dispatchu dotyczy komentarzy i nazw testów, a komunikaty wyjścia nie są w niej wprost wymienione. Decyzja, czy sprzątać stare literały, należy do orkiestratora.

### Zarzut 3 (ustalenie własne FC, nie z listy) — N-3: zakres webu w manifeście a pin
Werdykt: NOTATKA do potwierdzenia przez orkiestratora. Nie jest wadą kodu.
- Manifest używa `webBase 86d510c66`, `webTarget 9b019a7d8`. Oba są przodkami z osobnych linii (żaden nie jest przodkiem `07d2fbd72f`).
- `.github/scripts/web-pins.tsv`: `9b019a7d8` to rejestrowany pin `repin-ui3-9b019a7d`, `07d2fbd72f` to pin `repin-r4-07d2fbd7`. Oba są uzasadnione dla innych repinów.
- Pin podany w zleceniu Final Control (`07d2fbd72f`) nie pokrywa się z zakresem RENDER3 w manifeście. Orkiestrator powinien potwierdzić, który pin jest źródłem prawdy dla RENDER3. Dispatch w git nie podaje pinu.

## Tabela K1 (kryteria końca na stanie 9272ee079e)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1.1 Raport z dowodem plik:linia; strona błędu poprawiona | Kod: trafienia surowe w part_lod.rs:1,8,25,31 i token_signs.rs:174 (komentarze), :182 (wiringCall w komentarzu), licznik C3 = 0. Treść raportów 22/23/24/28 nie czytana (instrukcja kontroli). | NIESPEŁNIONE w zakresie bazy (zarzut 1 potwierdzony w części); pozostałe części niemierzalne (patrz sekcja niemierzalne) |
| K1.2 `node tools/verify-repin-render3-scope.mjs` kończy się kodem 0 | `cd src-tauri/frontend-v2 && node tools/verify-repin-render3-scope.mjs` → `verify-repin-render3-scope: OK (9 plików webu, 3 kotwic Rust)`, rc=0 | SPEŁNIONE |
| K1.3 Kontrola nie wyłączona ani osłabiona; negatyw daje czerwony wynik, pokazać | `--self-test`: negatywy 6/6 OK (brak FAIL), mutacje 30/30 zabite, rc=0. Realny negatyw w drzewie (tymczasowo, cofnięty przez git checkout): wywołanie `unit_batches_lod` w merge_decor.rs → FAIL (1), rc=1; wstawienie `apply_small_part_lod` → FAIL (2), rc=1; po cofnięciu → OK, rc=0 | SPEŁNIONE |
| K1.4 Komentarze w rendererze bez zmian kodu; cargo fmt i clippy zielone, jeśli zmieniono komentarze | `git diff --stat c519f10..HEAD -- rust-port` → brak zmian; cargo nie uruchamiane (warunek nie zachodzi) | SPEŁNIONE (brak zmian kodu); fmt/clippy: NIE DOTYCZY |
| BRAMKI git diff --check | `git diff --check c519f10..HEAD` → rc 0 | SPEŁNIONE |
| BRAMKI node tools/bramki-przed-push.mjs (szybkie; czerwone porównać z bazą) | `--base c519f10...` → rc 2, WYNIK NIEPELNY. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-ci-sciezki-testy. Czerwone: brak. Nie sprawdzono: frontend-v2-szybkie i frontend-v2-newgame-rust-path (brak node_modules; brakujące piny przez git fetch). | NIESPEŁNIONE w pełni (środowiskowo; patrz niemierzalne). Strażnik nie jest wpięty w żaden test ani bramkę tego repo (grep), więc brak tych bramek nie mówi nic o wyniku strażnika |
| ALLOWLISTA: zakres = allowlista | 16 zmienionych plików, wszystkie w allowliście; gra/ 0 zmian; part_lod.rs i token_signs.rs bez zmian | SPEŁNIONE |
| IZOLACJA: gałąź i baza | claude-wip/d1-render3-scope = 9272ee079e; merge-base HEAD c519f10 = baza | SPEŁNIONE |
| GRANICE: bez push, merge, PR, deploy, zmian w gra/ | Nie wykonywano; `git status` tymczasowego worktree: czysty; gra/ bez zmian | SPEŁNIONE |

## Kryteria niemierzalne (wymienione osobno)
1. Treść raportów 22/23/24/26/28 oraz 10-20 wraz z ich dopiskami rund: nie czytana (instrukcja kontroli: katalog raportów poza zakresem). Kryteria z dopisków rund nie zostały więc zmierzone i nie są w tabeli.
2. Bramka frontend-v2-szybkie i frontend-v2-newgame-rust-path: brak node_modules w tym środowisku oraz brakujące piny (`git fetch --no-tags --depth=1 origin <sha>`); nie uruchomiono `npm ci`. Do zrobienia przez CI lub orkiestratora.
3. Pełne `node tools/bramki-przed-push.mjs --pelne` (gpu3d, bridge-contract, msrv): tylko CI, nie uruchamiano.

## Ustalenia do naprawy (dla Obrony r6)
1. Korekta bazy błędu w 22-operator-r4 (ok. linia 41, wiersz 5), 23-evaluator-r4, 24-obrona-r4 i sprawdzenie 28-obrona-r5: baza wzorca = token_signs.rs:174 oraz part_lod.rs:1, 8, 25, 31 (komentarze); token_signs.rs:182 to komentarz z wiringCall small_part_cutoff, nie trafienie; licznik C3 = 0 po codeOnly. Dołączyć polecenia pomiaru z sekcji zarzutu 1.
2. Usunąć z uzasadnienia odmowy Operatora powołanie na zakaz czytania katalogu raportów; odmowa edycji nie jest uzasadniona w zakresie allowlisty.
3. Orkiestrator: decyzja w sprawie zarzutu 2 (nit, polskie literały w komunikatach) i potwierdzenie źródła prawdy webu dla RENDER3 (N-3).
4. Orkiestrator: uruchomienie frontend-v2-szybkie (npm ci w src-tauri/frontend-v2 własnego worktree, piny z .github/scripts/web-pins.tsv) przed integracją, bo bramka nie jest zielona.

## Werdykt per zarzut
- Zarzut 1: NAPRAW
- Zarzut 2: DO DECYZJI CZŁOWIEKA (orkiestrator; nit, nie blokuje)
- Werdykt ogólny: FAIL (zarzut 1 to realna, choć wąska, wada raportu; kod strażnika jest poprawny)

# FINAL CONTROL R-CLAUDE-D1-RENDER3-SCOPE-20261231, runda 3/10

STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D1-RENDER3-SCOPE-20261231
GOAL: Strażnik verify-repin-render3-scope jest zielony i nadal wykrywa to, co ma wykrywać.
ZMIANY/COMMIT: stan badany ce9f943cf9f350e334f06b657abc5edcd847c306 (gałąź claude-wip/d1-render3-scope, HEAD zgodny z dispatchem). Merge-base z c519f10448 potwierdzony. Zmiany względem bazy: 13 plików, poza allowlistą żaden (gra/: 0 plików; rust-port/: 0; .github/: 0; WERSJE.md: brak). Kod strażnika: src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs; konfiguracja: src-tauri/frontend-v2/tools/repin-render3-scope.json (zmienione tylko klasy i klucze wiringu; webBase, webTarget i SHA bez zmian). Od 5048531652 do ce9f943 zmienia się wyłącznie raport 20-obrona-r3.md (+44). Świeży worktree FC: /tmp/claude-0/s/218333677448/scratchpad/fc-1-RENDER3-SCOPE-20261231-r3 (usunięty po przeglądzie).

## Rozstrzygnięcia zarzutów

1. NAPRAW. isTestPath zawężony do /^(rust-port\/renderer|src-tauri)\/tests\//, mjs:64-67. Sonda rust-port/renderer/src/tests/probe_A.rs z unit_batches_lod: rc=1, FAIL. Sonda src-tauri/src/probe_tests.rs z city_batches_lod: rc=1, FAIL. Sondy w rust-port/renderer/tests/ i src-tauri/tests/ dają rc=0 (wyjątek działa tylko poza skanem).
2. NAPRAW w zakresie zarzutu (wywołanie, alias, use ... as). isWired mjs:74-82, mutacje alias zabite. Sonda let f = crate::gpu::part_lod::unit_batches_lod; f(&u, 1.0): rc=1, FAIL. Zwykły pub use gpu.rs:128 (bez as) nie jest liczony (potwierdzone grep). Zostają dwa ustalenia do poprawy w następnej rundzie: zakres skanu (ustalenie 1) i opis multi-line use (ustalenie 2).
3. NAPRAW. Nagłówek mjs:19-28 i opisy negatywów mjs:234-243 zaktualizowane, bez wyjątku nazwowego dla src. Opis zwykłego use jest nieprecyzyjny (ustalenie 2).
4. ODDAL (z notatką, ustalenie 3). Bramka i18n-kod-en: rc=0, 0 trafień blokujących, liczy tylko dodane linie. Stare literały nie są w zakresie dodanych linii. Jednak nowa linia mjs:145 („brak katalogu”) dostaje ostrzeżenie checkera „Nowy kod po polsku”. Ostrzeżenie nie blokuje. Odpowiedź 4 twierdzi, że nowe linie nie mają polskich znaków; to prawda tylko dla diakrytyków.
5. NAPRAW. Wskazania plik:linia zweryfikowane w kodzie: codeOnly mjs:57-62 (w d371e518a2 mjs:40-46), isWired mjs:74-82, kontrola wiringu mjs:147-151. Strona rozstrzygnięcia (strażnik, nie komentarze) jest prawidłowa: komentarze // są już ignorowane przez codeOnly, a wadą było liczenie wzorców w komentarzach cytujących web.
6. NAPRAW (pomiary potwierdzone). verify rc=0; --self-test 29/29 zabitych, negatywy 6/6, rc=0; negatyw merge_decor.rs rc=1; sondy A, B, D rc=1; sonda E (renderer/tests) rc=0. Wszystkie liczby zgodne z odpowiedzią.

## Ustalenia do naprawy (round 4)

1. (wymagane, defenseNeeded) Zakres skanu wiringu jest ograniczony do wiringDirs = [rust-port/renderer/src, src-tauri/src] (repin-render3-scope.json, kotwica L3). Crate'y zależne od renderera (rust-port/client, rust-port/view-model, rust-port/i18n, rust-port/spike-gpu-embed, Cargo.toml) nie są skanowane. Wywołanie portu w rust-port/client/src przeszłoby zielono. Dispatch wymaga w takim przypadku jawnego zapisu ograniczenia w nagłówku mjs i w raporcie; nagłówek mjs:19-28 tego nie zawiera. Poprawka: dodać do wiringDirs produkcyjne katalogi src zależnych crate'ów (po sprawdzeniu, że nie zawierają testów pod src), albo dopisać w nagłówku mjs i w raporcie zdanie „wiring skanuje tylko wiringDirs”.
2. (nit, nie blokuje) Nagłówek mjs:22-23 mówi, że zwykły use lub pub use bez as nie jest liczony. Wielowierszowy blok use x::{\n    unit_batches_lod,\n}; jest liczony (sonda F: rc=1, FAIL). To over-strict, nie bypass. Poprawka: doprecyzować opis albo logikę.
3. (nit) mjs:145 „brak katalogu” w nowej linii: zmienić literał na angielski, np. „missing directory”. Checker KOD-EN zgłasza to jako ostrzeżenie.

## Tabela kryteriów końca (K1)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K2: verify kończy się rc=0 | `node src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs` z roota: "OK (9 plików webu, 3 kotwic Rust)", bez SKIP, rc=0. `npm run verify:repin-render3` w src-tauri/frontend-v2: rc=0 | spełnione |
| K3: negatyw daje czerwony wynik, pokazany | merge_decor.rs z wywołaniem unit_batches_lod: rc=1. Sonda A (renderer src/tests/probe_A.rs): rc=1, "FAIL C3: L3 ODLOZONA, but rust-port/renderer/src/tests/probe_A.rs references "unit_batches_lod" outside its definition and import". Sonda B (src-tauri/src/probe_tests.rs): rc=1. Sonda D (let f = ...): rc=1. Sonda F (wielowierszowy use): rc=1 | spełnione |
| K3b: kontrola nie osłabiona (self-test) | `node ...verify-repin-render3-scope.mjs --self-test`: "self-test: 29/29 zabitych, negatywy 6/6", rc=0. `npm run verify:repin-render3:mutate`: rc=0 | spełnione |
| K3c: kontrola nie osłabiona względem bazy | diff manifestu i strażnika: wyjątki nazwowe dla src usunięte, wiring dodany; absentPatterns, SHA, lista plików bez zmian | spełnione |
| K4: zmiana komentarzy w rendererze wymaga cargo fmt i clippy zielonych | w gałęzi nie zmieniono żadnego pliku rust-port (git diff --name-only c519..ce9f943 bez rust-port). Warunek nie zachodzi | N/A (warunek niespełniony, brak zmiany) |
| Allowlista | git diff --name-only c519..ce9f943 minus allowlista: pusto | spełnione |
| gra/ nietknięte | git diff --name-only c519..ce9f943 -- gra: 0 plików | spełnione |
| git diff --check | rc=0 (wszystkie ścieżki i tools/rust-port) | spełnione |
| Bramka i18n-kod-en (code-language) | `node tools/i18n/check-new-code-en.mjs --mode error --base c519f10448 ...`: rc=0, 0 trafień blokujących, 1 ostrzeżenie (ustalenie 3). Testy check-new-code-en: 122/122 | spełnione (z ostrzeżeniem) |
| Testy bramek przed push | `node --test tools/bramki-przed-push.test.mjs`: 69/69 | spełnione |
| Bramka szybka bramki-przed-push.mjs | rc=2, WYNIK NIEPELNY. Zielone: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-ci-sciezki-testy. Czerwone: brak. Nie sprawdzono w skrypcie: frontend-v2-szybkie (brak node_modules) i frontend-v2-newgame-rust-path (brak node_modules, pin edb8fb56 dostępny lokalnie) | niespełnione literalnie (NIEPELNY), brak czerwieni |
| Komendy frontend-v2-szybkie (uzupełnienie po npm ci w worktree, rc=0) | typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate: wszystkie rc=0 | spełnione |
| frontend-v2-newgame-rust-path | nie uruchomiono; diff nie dotyka gra/src, gra/data ani frontendu z pinu edb8fb56 | nie zmierzono (wyjaśnione) |
| Brak wpięcia strażnika w CI (granica D5) | grep -rn verify-repin-render3 .github: pusto | spełnione |
| Brak push, merge, PR, deployu | nie wykonano | spełnione |

## Kryteria niemierzalne bezpośrednio (osobno)

- K1 pkt 1 (raport zawiera dowód plik:linia i rozstrzygnięcie): nie zmierzono w samym raporcie 20-obrona-r3.md, bo katalog raportów nie jest czytany zgodnie z zadaniem FC. Wskazania z odpowiedzi 5 zweryfikowano w kodzie (mjs:57-62, 74-82, 147-151; d371e518a2 mjs:40-46).
- Cargo fmt i clippy: nie uruchomiono, bo warunek K4 nie zachodzi (brak zmian w rendererze).
- frontend-v2-newgame-rust-path: nie uruchomiono (patrz wyżej).

## Uwagi bez wpływu na werdykt

- Pin web 07d2fbd7 z dispatchu nie jest refem strażnika. Strażnik sprawdza zakres repinu 86d510c66 -> 9b019a7d (manifest, bez zmian w tej gałęzi). To zakres definicyjny, nie pin roboczy; nie jest to wada tego tematu.
- Strażnik nie jest wpięty w żaden workflow CI, co jest zgodne z dispatchem (wpięcie należy do D5).

## Werdykt

PASS-WITH-NOTES. Wszystkie kryteria końca mierzalne na ce9f943 są spełnione. Zarzuty 1, 2, 3, 5, 6 są naprawione i zweryfikowane. Zarzut 4 oddalony z notatką. Przed integracją wymagane jest domknięcie ustalenia 1 (zakres skanu wiringu albo jawne ograniczenie w nagłówku i raporcie). Ustalenia 2 i 3 to nity, można je zebrać w r4.

NASTĘPNY KROK: Operator r4 (ten sam ID) domyka ustalenie 1 (wiringDirs albo jawne ograniczenie), poprawia nagłówek (ustalenie 2) i literał mjs:145 (ustalenie 3), powtarza verify, --self-test, negatyw merge_decor.rs, sondy A, B, D, F i sprawdzenie w rust-port/client. Potem Evaluator i Final Control.

RUNDY: 3/10. Ostatni werdykt: PASS-WITH-NOTES (defenseNeeded=true, ustalenie 1).
DEPLOY/PUSH: NIE WYKONANO

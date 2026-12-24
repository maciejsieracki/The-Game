# 16 Obrona r2 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (linie wniesione scaleniem i linie z gałęzi kandydata nie są liczone autorowi scalenia).
ZMIANY/COMMIT:
- kod: `711de6f1f` na gałęzi `claude-wip/d5-kod-en-blokada` (worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-kod-en-blokada`). Pliki: `tools/i18n/check-new-code-en.mjs`, `tools/i18n/check-new-code-en.test.mjs`. Bez zmian w `gra/`, `DZIALY.md`, `WERSJE.md`, kodzie działów, workflow i mapie.
- raport: osobny commit po kodzie (SHA w polu `commit`).
- Plik `15-evaluator-r2.md` pozostaje nieśledzony w worktree; nie został dodany tą rundą.
- Trailer `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z instrukcją atrybucji sesji, a nie `Claude <noreply@anthropic.com>` z dispatchu (tak samo jak w r1 i r2). `Claude-Session` zgodnie z dispatchem.

## Odpowiedzi na zarzuty Ewaluatora r2

1. PRZYJMUJĘ. Wyjątek `web:` zdejmuje tylko cytat, reszta linii jest oceniana.
   - Poprawka: `tools/i18n/check-new-code-en.mjs`, `EXCLUSIONS.lines` (web-citation): `pattern` wykrywa `web:` z cytatem w odwróconych apostrofach, `span` to sam cytat po znaczniku `web:` (lookbehind). W `lintRange` zamieniany jest wyłącznie `span` na spacje, długość zachowana; znacznik komentarza zostaje, więc reszta komentarza jest komentarzem.
   - Dowód: test `line exclusion: only the quoted web name is exempt; prose after web: still blocks` przechodzi. `// web: \`Wloczkarz\` brak danych w silniku` daje trafienie `comment`/`brak`; `// web: Obs\u0142uga gracza` bez cytatu daje trafienie `comment`/`Obsługa`; `let q = 1; // web: brak danych w silniku` daje trafienie `comment`/`brak`. Wynik: `webSkipped` 1.
   - Skutek w historii: wyłączeń `web:` jest 6 (r2: 23). 17 linii bez cytatu, dawniej zwolnionych, jest teraz ocenianych; 6 z nich blokuje (polska proza po `web:`), np. `rust-port/engine/src/domain/brake_war_effects.rs:480` `// web: gracz (isMe) trafia do kolejki decyzji`. Pozostałe 11 nie daje blokady.

2. PRZYJMUJĘ. Komentarz za kodem jest oceniany jak komentarz.
   - Poprawka: nowe funkcje `splitTrailingComment(text, file)` i `judgeAddedLine(file, text)`. Komentarz to `//` lub `/*` poza literałem w plikach kodu oraz `#` po spacji w `.sh` i `.yml` (w Rust `#[` nie jest komentarzem, a `#` nie dzieli linii). Linia jest oceniana w dwóch częściach: komentarz jako `comment` (blokuje, bez dopuszczenia), kod wg `hitKind`. Wynik to najsilniejsze trafienie: blok komentarza > blok kodu > ostrzeżenie > cytat.
   - Dowody (testy zielone): `let n = 3; // brak danych` daje BLOK `comment`/`brak` (r2: tylko ostrzeżenie). `let w = 1; // Włócznik jest jednostką // i18n-allow: powod` daje BLOK `comment`, `allowed` 0. `let v = 2; // see \`Włócznik\` in the data` daje cytat (`quotedSkipped` 1), nie trafienie `literal`. Testy `splitTrailingComment` pokazują, że znacznik w literale (`"a // b"`, `'a // b'`), znak `'/'` w Rust i czas życia `'a` nie są komentarzem.
   - Poza zarzutem: `/*` po kodzie też jest komentarzem (spójnie z B2). W historii 41 trafień przeszło z `code` do `comment` na tych samych liniach; nadal blokują.

3. PRZYJMUJĘ. Komunikat dla `comment` i `test-name` nie podaje dopuszczenia, którego tam nie ma.
   - Poprawka: `hitMessage` dla `comment` i `test-name` mówi: „Jak poprawić: komentarze i nazwy testów nie mają dopuszczenia: napisz po angielsku.” Bez `i18n-allow` i bez wpisu TSV.
   - Testy: `B3 message: ...` zaktualizowany (wymaga zdania o braku dopuszczenia, `doesNotMatch` dla `i18n-allow` i `kod-en-dopuszczenia.tsv`). Nowy `B3 message: a Polish literal names the inline marker and the list...` pilnuje, że literał nadal ma drogę dopuszczenia. `B2 comments and test names are never dispensed` bez zmian, zielony.

4. PRZYJMUJĘ. `Armistice` i pokrewne nie są trafieniami.
   - Poprawka: `tools/i18n/check-new-code-en.mjs`, stem `(?<!line)armi(?!es|k|stic|n|ger|llar|tage)`.
   - Dowód: test `B5 English words Armistice, Armin, Armitage and armillary are not hits`: `// Armistice was signed in turn 40.` daje `null`; `// Armii jest wiele` nadal blokuje.
   - Próg B5 policzony ponownie na zbiorze blokującym po zmianie (sekcja „Pomiar" niżej): 0/120 pomyłek, górna granica 2,5 % < 5 %.
   - Pozostałe stemy: 24 różne słowa w zbiorze blokującym bez diakrytyków przejrzane ręcznie, wszystkie polskie (`brak`, `miast`, `jednostk`, `kolejn`, `gracz`, `nie ma`, `zmien`, `wiersz`, `sprawdz`, `bitw`, `ustaw`, `zasieg`, `usun`, `armi`, `wersj`, `poprzedn`, `nastepn`, `bledu`, `wyjatk`, `potwierdz`, `dodaj`, `zapisz`, `anuluj`, `prosze`).
   - Ograniczenie: w sandboksie nie ma słownika angielskiego (`/usr/share/dict` bez listy słów), więc sprawdzenie „czy to angielskie” jest ręczne na zmierzonym zbiorze, a nie wyczerpujące.

5. PRZYJMUJĘ. Linia `fn` z polskim literałem w pliku testu nie jest już nazwą testu.
   - Poprawka: `hitKind` sprawdza literał przed `test-name` dla linii bez wywołania `test(`, `it(` lub `describe(`. Taka linia to `literal`. Tytuł `test('...')` nadal jest `test-name`.
   - Dowód: test `hit kind: a fn line with a Polish literal in a test file is a literal, not a test name`. Test `hit kind: a fn line with a Polish literal reports the literal as a block, dispensable with a reason`: `fn nazwa() -> &'static str { "Włócznik" }` daje BLOK `literal`, a z `i18n-allow: game data unit name` jest dopuszczona (`allowed` 1).

Sprostowanie z r2 (pkt 4 dopisku): zdanie „160/160 polskie, 0 pomyłek” z r1 jest wycofane w `14-operator-r2.md`. Próbka 120 z r2 nie obejmowała angielskich stemów (pkt 4 Ewaluatora), więc ta runda mierzy ponownie (sekcja niżej).

## Pomiar po zmianie (kod `711de6f1f`)

Narzędzie: checker z commita `711de6f1f` (kopia zweryfikowana bajt w bajt), `--mode warn --json` dla pojedynczych pushów, `--mode error` z flagami CI dla zakresów NAJPIERW. Repozytorium `/home/user/The-Game`, listy commitów i piny z rundy r2.

NAJPIERW (bez zmian względem r2):

| Zakres | Zakresów | Blokujące | Ostrzeżenia | Uwagi |
|---|---|---|---|---|
| 20 ostatnich scaleń wip (M^1 → M) | 20 | 0 | 0 | 0 linii w zakresie netto |
| 10 gałęzi -fc, baza = wip | 10 | 0 | 0 | 0 linii w zakresie netto |
| 10 gałęzi -fc, baza = main | 10 | 0 | 0 | 0 linii w zakresie netto |

Zerowa baza lokalna nie była powtarzana tą rundą. Test B7 (`tools/bramki-przed-push.test.mjs`) przechodzi 46/46.

Pojedyncze pushe, 1267 commitów z listy, 1266 zmierzonych. Jeden commit główny (root) daje exit 2 z „awaria kontroli, to nie wina kodu” (B6), tak jak w r2.

| Miara | r3 (`711de6f1f`) | r2 (`8bdc4f8a5`) |
|---|---|---|
| Blokujące, razem | 16 087 | 16 037 |
| — z polskimi znakami | 10 906 | 10 903 |
| — bez znaków (zbiór progu B5) | 5 181 | 5 134 |
| Ostrzeżenia | 5 874 | 5 903 |
| Cytat (`quoted`) | 62 | 62 |
| Przeniesione (`moved`) | 4 180 | 4 180 |
| Wyłączenia `web:` z cytatem | 6 | 23 |

Rodzaje blokujących trafień r3: komentarz 12 808; literał 2 314; komunikat 552; nazwa testu 286; kod 127.

Różnica blokad względem r2:
- +50 nowych trafień, wszystkie w komentarzach: 47 bez diakrytyków i 3 z diakrytykami. Przegląd ręczny: wszystkie polskie. Diakrytyki: `rust-port/engine/tests/p6_oblezenie_wypad.rs:127` („brak oblegających”), `:255` („niższe id”), `:276` („zaokrętowana”), komentarze po kodzie. Bez diakrytyków: m.in. `rust-port/engine/src/domain/siege_tactics_ranged_forward.rs:142` („wiersz”), `rust-port/engine/src/domain/siege_tactics_ranged_forward.rs:241` („zasiegu”), `rust-port/engine/tests/p6_oblezenie_wejscie.rs:191` („miasto puste”, linia `web:`).
- Z tych 50: 6 to linie `web:` bez cytatu (zob. pkt 1).
- 41 trafień zmieniło rodzaj z `code` na `comment` (te same linie, nadal blokują).
- Żadne dawne trafienie nie zniknęło (0 utraconych).

Próg B5 (zbiór blokujący bez diakrytyków: 5 181 trafień, 24 różne formy słów):
- Próbka 120 trafień, wylosowana z puli 5 181 (ziarno 20261224), każdy fragment oceniony ręcznie.
- Wynik: 120/120 polskie, 0 pomyłek. Przykłady: `rust-port/engine/src/domain/playable.rs:366` („miasto bez budynków”), `rust-port/engine/src/domain/siege_tactics_activate.rs:27` („nie ma wołającego”), `rust-port/engine/src/domain/turn_war_epoch.rs:103` („brak badań = brak awansu”). Przykład z rodziną `armi` w `rust-port/engine/tests/p6_siege_tactics_inputs_unit_gen.mjs:265` („glod armii”), polskie.
- Górna granica 95 % dla 0/120 to ok. 2,5 % (3/120), poniżej progu 5 % (1/20). Próg B5 spełniony dla zbioru blokującego.
- Nazwy testów bez diakrytyków (7 trafień): 7/7 polskie (`test('brak lub pusty kolor = brak deklaracji')`, `test('K2 mutacja: szablon zamiast liczby...')`, `test('M2: zmieniony polski tekst...')`).

Sprawdzenie na tych samych zakresach NAJPIERW: zero fałszywych blokad. Historia pushów: wszystkie 50 nowych blokad jest prawdziwymi polskimi komentarzami; 16 087 blokad w historii to w większości prawdziwe polskie komentarze (zob. sekcja „Blokady i uwagi dla orkiestratora”).

## Testy i bramki (worktree, commit `711de6f1f`)

- `node --test tools/i18n/check-new-code-en.test.mjs`: 84/84 (r2: 77; +7 testów: web, trailing comment, splitTrailingComment, fn literal, Armistice, B3 literal).
- `node --test tools/bramki-przed-push.test.mjs`: 46/46.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18.
- `git diff --check bc92dd600 HEAD`: rc=0.
- Samokontrola w trybie blokującym (`--base bc92dd600 --head HEAD --mode error`): rc=0, 0 trafień, 12 ostrzeżeń (literały w fikstury testów), 205 linii w zakresie, 1 commit własny.
- actionlint nie uruchamiano ponownie: workflow `code-language.yml` i mapa `tools/bramki-przed-push.map.json` bez zmian w tej rundzie.
- Cargo: nie kompilowano (zmiany nie dotykają Rust); prywatny `CARGO_TARGET_DIR` nie powstał, nie ma czego usuwać.

## Propozycja dla działów (B8, zaktualizowana po poprawkach 1–2)

1. Od tej zmiany blokada KOD-EN czerwieni push lub PR, który dodaje polskie słowo w komentarzu (także za kodem w tej samej linii) albo w nazwie testu, z polskimi znakami lub bez nich (np. „brak”, „miasto”), oraz polskie znaki w kodzie i literałach; liczy tylko linie Twoich własnych commitów, bez linii wniesionych scaleniem z innej gałęzi.
2. Komentarze i nazwy testów piszesz po angielsku (znacznik `i18n-allow` tu nie działa); polskie nazwy w kodzie i literałach bez polskich znaków dają tylko ostrzeżenie, a dane gry z polskimi znakami cytujesz w odwróconych apostrofach w komentarzu (cytat z wersji web: `web:` i nazwa w apostrofach), albo dopuszczasz z powodem znacznikiem `i18n-allow: <powód>` na tej linii lub wpisem w `tools/i18n/kod-en-dopuszczenia.tsv`.
3. Lokalnie `tools/bramki-przed-push.mjs` (krok i18n-kod-en) daje ten sam kod wyjścia co CI dla nowej gałęzi, ale liczy wszystkie własne commity gałęzi, także już wypchnięte, więc stare linie mogą czerwienić lokalnie, zanim CI je sprawdzi.

## Blokady i uwagi dla orkiestratora

- Brak blokad technicznych.
- Zmiana formy cytatu `web:` (pkt 1) to zmiana reguły dla działów: nazwa z wersji web w komentarzu bez apostrofów blokuje. Wpisane w propozycję B8.
- Decyzja poza tą rundą: wdrożenie etapowe (r1 pkt 5.1) i sposób włączenia na wip, bo historia ma 16 087 prawdziwych blokad (głównie komentarze). Nie jest to DECISION_REQUIRED dla tematu, tylko decyzja wdrożeniowa orkiestratora.
- B9 NIE WYKONANO (bez pushu i bez przebiegu CI), zgodnie z dispatchem.

RUNDA: 2/5 (Obrona r2; kod w `711de6f1f`).
NASTĘPNY KROK: Evaluator r3 (ten sam ID, gałąź `claude-wip/d5-kod-en-blokada`) na commicie `711de6f1f` i tym raporcie, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

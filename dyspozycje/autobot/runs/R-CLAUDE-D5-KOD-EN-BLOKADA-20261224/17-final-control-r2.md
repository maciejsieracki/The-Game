> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 17-final-control-r2 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: Nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad (kryteria B1–B9 z dispatchu i dopisku D5 r2).
ZMIANY/COMMIT: Stan mierzony: b39de68dc83e1987d9993806a65a25289b5a9069 (gałąź claude-wip/d5-kod-en-blokada). Zakres zmian względem bazy 847785fa1e6cbad20c8649ee865178090e9454c8 (merge-base zgodny): tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, tools/i18n/kod-en-dopuszczenia.tsv, .github/workflows/code-language.yml, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs. Nie poprawiałem kodu, nie commitowałem, nie pushowałem. Worktree tymczasowy usunięty.
DOWOD (zarzut 1–5 i tezy odpowiedzi): patrz sekcja „Ustalenia” i tabela per zarzut.

## 1. Testy i bramki na b39de68 (pomiar ponowny)

| Bramka | Polecenie | Wynik |
|---|---|---|
| Testy skryptu i18n | `node --test tools/i18n/check-new-code-en.test.mjs` | 84/84 pass, rc 0 |
| Testy mapy bramek | `node --test tools/bramki-przed-push.test.mjs` | 46/46 pass, rc 0 |
| Składnia workflow | `actionlint .github/workflows/code-language.yml` | rc 0 |
| Cargo lock | `node tools/cargo-locked-check.mjs` | naruszeń=0, rc 0 |
| Białe znaki | `git diff --check 847785fa…HEAD -- tools .github` | rc 0 |
| Własna kontrola (tryb blokujący, zakres tematu) | `node tools/i18n/check-new-code-en.mjs --mode error --base 847785fa… --head HEAD` | 0 hits, 39 warnings (dane testowe), rc 0 |
| Bramka mapy `i18n-kod-en` | `… --base 000… --fallback-base origin/main --base-candidate 'refs/remotes/origin/rust-port-wip/civ3-*'` | rc 0 |

Brak `cargo` i natywnej aplikacji: nie uruchamiano (zgodnie z zleceniem); cargo-locked-check nie buduje crate.

## 2. Tabela kryteriów końca (K1)

Kryteria: B1–B9 z dispatchu oraz punkty dopisku D5 r2 (1–4). Pomiar na b39de68.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| B1: code-language.yml blokujący (`--mode error`), tylko linie własnych commitów, bez sprawdzania istniejącego kodu | Diff workflow: `--mode error`, flaga `--default-branch` usunięta, atrybucja przez `git blame` do własnych commitów. Temp repo: commit z `let n = 3; // brak danych` → exit 1 | spełnione |
| B1: przypadki scalenia (dev wciąga wip; orkiestrator scala do wip) na repo tymczasowym | Testy „B1 dev merges wip…” (l. 391) i „B1 orchestrator merges…” (l. 418) oraz „K4 merge, PR base…” (l. 374): pass | spełnione |
| B2: komentarze i nazwy testów blokują; literały/komunikaty dopuszczane w linii lub w pliku listy z powodem; dopuszczenie bez powodu czerwieni | Testy l. 257, 269, 454, 468, 480, 654, 681: pass. Probe: `let w = 1; // Włócznik … // i18n-allow: powod` → block/comment, nie dopuszczony | spełnione w testach; **niespełnione** dla komentarza z cytatem w backtickach i zwykłym słowem poza nim (ustalenie 1) |
| B3: komunikat: plik, linia, słowo, jak poprawić, jak dopuścić, po polsku | Testy l. 489, 504: pass. Wynik CLI dla `// brak danych`: „…w tools/…:1. Jak poprawić: komentarze i nazwy testów nie mają dopuszczenia: napisz po angielsku.” | spełnione (dla komentarza „jak dopuścić” = wprost brak dopuszczenia, patrz N1) |
| B4: zero fałszywych blokad na zakresach; każda prawdziwa opisana liczbą | Sweep `git rev-list --no-merges --first-parent -n1000 civ3-claude-20261220` (1000 własnych commitów, baza = rodzic): 72267 linii w zakresie; 2906 blokad: comment/diakrytyki 1861, comment/zwykłe słowo 617, literal/diakrytyki 365, message/diakrytyki 61, code/diakrytyki 2; ostrzeżeń 825; quoted 14; allowed 0. Ręczna ocena próbki 92 blokad (60 z 617 zwykłych słów w komentarzach, 20 komentarzy z diakrytykami, 12 literałów): 0 fałszywych. Fałszywe negatywy: patrz ustalenie 1. Zakresy z tabeli Operatora (20 scaleń + 10 gałęzi -fc) nie odtworzone w całości (N4) | częściowo: zero fałszywych blokad potwierdzone próbką; tabela Operatora nie mierzalna w całości |
| B5: zwykłe słowa bez diakrytyków blokują tylko w komentarzach i nazwach testów; próg: mniej niż 1 pomyłka na 20 trafień w zbiorze blokującym | Ręczna próbka 60 z 617 zwykłych słów-blokad w komentarzach (21 różnych słów: brak 99, jednostk 92, kolejn 73, miast 67, gracz 53…; `armi` 2 = „armii”): 0 pomyłek. Probe: `// Armistice was signed in turn 40.` → null; `// Armin and Armitage and armillary` → null; `// Armii jest wiele` → block. Próg liczony wyłącznie na próbce obrony (120/120) — nie odtworzone (N3) | spełnione (ocena ręczna, bez słownika angielskiego); wniosek opiera się na 180 próbkach łącznie z zastrzeżeniem N3 |
| B6: awaria kontroli (brak obiektu/bazy) osobny komunikat, nie wina kodu | Test l. 515: pass. CLI z nieistniejącym base: rc 2, „error: awaria kontroli, to nie wina kodu: base … is not a commit in this clone …” | spełnione |
| B7: mapa i jej test zgodne ze zmienionym krokiem; lokalne polecenie = CI | Testy l. 746 (flagi jak w CI), 783 (gałąź od main: kod wyjścia lokalny = CI): pass; `bramki-przed-push` 46/46; bramka i18n-kod-en rc 0. Rozbieżność (lokalnie liczone są też już wypchnięte commity) opisana w mapie | spełnione z udokumentowaną rozbieżnością (N2) |
| B8: propozycja 3 zdań dla działów w raporcie | Nie mierzalne tutaj: wymaga treści raportu Operatora r2, którego nie czytam (zlecenie: katalogu raportów nie czytam) | nie mierzalne tutaj (wymienione osobno) |
| B9: przebieg CI po pushu | NIE WYKONANO (zgodnie z zleceniem: agenci nie pushują, nie uruchamiają CI); nie jest powodem DECISION_REQUIRED | nie mierzalne tutaj (wymienione osobno) |
| Dopisek r2 p.1: B7 zerowa baza z fallbackiem i kandydatami; test dev2; opis rozbieżności poprawiony | Test l. 746, 783 pass; opis w mapie zawiera rozbieżność (CI sprawdza nowe commity, lokalnie cała gałąź) | spełnione |
| Dopisek r2 p.2: zwykłe słowa w kodzie, literałach, komunikatach = ostrzeżenie (rc bez zmian); w komentarzach i nazwach testów blokują; diakrytyki blokują jak dotąd, z wyjątkiem cytatu w backtickach | Testy l. 559–645 pass. Probe: `const s = "wiersz"` → warn/literal; `let jednostka = 1; // zwykly…` → warn/code. Ale: `// Jednostka \`Włócznik\` z danych gry` → quoted (nie blokuje), mimo że „Jednostka” jest zwykłym słowem poza cytatem | **niespełnione** (ustalenie 1) |
| Dopisek r2 p.3: powtórzony pomiar NAJPIERW; próbka 1266 pushów; ≥60 blokad zwykłych słów z oceną ręczną | Własna próbka: 60 blokad zwykłych słów oceniona ręcznie, 0 pomyłek (przykłady w sekcji 4). Próbka 1266 pushów nie odtworzona | częściowo |
| Dopisek r2 p.4: sprostowanie zdania „160/160 polskie, 0 pomyłek” w raporcie r2; aktualizacja propozycji B8 | Wymaga raportu Operatora r2 (nie czytany) | nie mierzalne tutaj (wymienione osobno) |

Kryteria niemierzalne tutaj, wymienione osobno z powodem: B8 (propozycja 3 zdań), B9 (CI po pushu, NIE WYKONANO), dopisek r2 p.4 (sprostowanie w raporcie Operatora), próbka 1266 pushów z dopisku p.3 i tabela Operatora dla 20 scaleń i 10 gałęzi -fc (w pełnej postaci). Powód: raporty w katalogu runs nie są czytane w tej roli, a pełny zestaw pushów nie jest w klonie.

## 3. Ustalenia (wymagają poprawki w obronie r3)

1. **F1 (ważne), tools/i18n/check-new-code-en.mjs:215 i :219, funkcja judgeLine.** Gdy komentarz zawiera diakrytyki tylko w cytacie w backtickach, funkcja zwraca `quoted` jeszcze przed sprawdzeniem zwykłych słów bez diakrytyków poza cytatem (linia 219). Skutek: zwykłe słowo poza cytatem nie blokuje, mimo reguły „w komentarzach zwykłe słowa blokują”.
   - Reprodukcja (funkcje judgeAddedLine i pełny CLI na repo tymczasowym, `--mode error`, rc 0, 0 hits): `// jednostka \`Włócznik\` ma dane` → quoted; `// zob. \`Włócznik\`; brak danych` → quoted; `// Jednostka \`Włócznik\` z danych gry` → quoted; `// \`Włócznik\` jest w danych, nie ma wpisu` → quoted.
   - Zasięg w historii: w próbce git log (ścieżki zakresu, 1000 commitów) 12 z 75 linii z diakrytykami w backtickach ukrywa zwykłe słowo poza cytatem (np. `rust-port/engine/src/domain/city_towers.rs`: „brak”; `dde5e90348c6` `diplomacy.rs`: „jednostki”; `mapgen/params.rs`: „usuniecie”).
   - Test l. 593–605 (`B5 r2: diacritics quoted in backticks…`) utrwala błąd: oczekuje, że linia 2 `// Jednostka \`Włócznik\` z danych gry` nie jest trafieniem. Poprawny wynik to block/comment/„Jednostk”.
   - Poprawka: w judgeLine najpierw sprawdzić zwykłe słowa w `blankQuoted(scope.text)` (blok), dopiero potem zwrócić `quoted` dla samych diakrytyków w backtickach, a w pozostałych przypadkach `warn`. Zmienić oczekiwanie testu l. 593–605 (linia 2 → hit comment „Jednostk”). Dodać testy: `// jednostka \`Włócznik\` ma dane` → block; `// zob. \`Włócznik\`; brak danych` → block; `// see \`Włócznik\` in the data` → quoted (bez zmiany); `// web: \`Włócznik\` brak danych` → block (po zdjęciu cytatu). Po poprawce: node --test obu plików, sweep 1000 commitów (liczby sekcji 2 do aktualizacji), bramki z sekcji 1.

2. (Nit, bez wpływu na werdykt) tools/i18n/check-new-code-en.test.mjs: test 593 i ustalenie 1 pokazują, że pokrycie testów B5 nie obejmuje przypadku cytat + zwykłe słowo; dodać test, jak wyżej.

## 4. Próbka ręczna (dowód dla B4/B5)

Zwykłe słowa-blokady w komentarzach (losowo, 60 z 617): „brak” (`ec\`: jawny tag \`tryb-reczny\`, brak ruchu…`), „jednostk” („klasyfikacja jednostki”, „Inna jednostka strony przeciwnej gracza”), „ustaw” („Doktryna ustawiana przed `play()`”), „bitw” („x1 do konca bitwy”), „zasieg” („Zasiegi terytorium widziane przez fotel”), „kolejn” („kolejnosc ladowania”), „NIE ma” („riverRevealKeys NIE ma skip_serializing_if”). Wszystkie 60 to polskie zwykłe słowa, 0 pomyłek. Pozostałe próbki (20 komentarzy z diakrytykami, 12 literałów) również polskie.

Probe jednostkowy zarzutów (judgeAddedLine): `let n = 3; // brak danych` → block/comment/brak; `let w = 1; // Włócznik jest jednostką // i18n-allow: powod` → block/comment/Włócznik; `let v = 2; // see \`Włócznik\` in the data` → quoted; `// web: brak danych w silniku, sprawdz to` → block/comment/brak; `let q = 1; // web: brak danych w silniku` → block/comment/brak; `// web: Obsługa gracza` → block/comment/Obsługa; `fn nazwa() -> &'static str { "Włócznik" }` → block/literal/Włócznik; z `// i18n-allow: nazwa gry z danych` na tej samej linii pozostaje do dopuszczenia (test 681); `// Armistice was signed in turn 40.` → null.

## 5. Werdykt per zarzut

1. NAPRAW. Wyjątek web: zdejmuje tylko cytat (span), reszta linii oceniana. Potwierdzone: `// web: brak danych…` i `let q = 1; // web: brak danych…` blokują; test „only the quoted web name is exempt” pass.
2. NAPRAW (poprawka niepełna, patrz ustalenie 1). splitTrailingComment działa: `let n = 3; // brak danych` → block/comment; marker w komentarzu nie dopuszcza; `see \`Włócznik\`` → quoted. Brak poprawki: komentarz za kodem z cytatem i zwykłym słowem nadal przepuszczony (ustalenie 1).
3. NAPRAW. Komunikat dla comment/test-name: „komentarze i nazwy testów nie mają dopuszczenia: napisz po angielsku”, bez i18n-allow i bez wpisu TSV. Testy 489 i 504 pass; `// brak danych i18n-allow: powod` z wpisem TSV → nadal block.
4. NAPRAW. `armi(?!es|k|stic|n|ger|llar|tage)`: Armistice, Armin, Armitage, armillary nie są trafieniami; „Armii” nadal blokuje. Próg B5: patrz sekcja 2 (N3).
5. NAPRAW. Linia `fn nazwa() -> &'static str { "Włócznik" }` w pliku testowym jest literałem: block/literal, dopuszczalna znacznikiem z powodem (testy 675, 681 pass).

## 6. Notatki (bez wpływu na werdykt)

- N1. B3 dla komentarzy: „jak dopuścić” brzmi „nie mają dopuszczenia”. To zamierzona reguła (zgodna z opisem w nagłówku skryptu). Ocena: przyjęte.
- N2. B7: lokalna bramka liczy wszystkie własne commity gałęzi, także już wypchnięte; CI sprawdza tylko nowe. Rozbieżność jest opisana w mapie i w dopisku r2 p.1. Nie wymaga decyzji człowieka.
- N3. Próg B5 (mniej niż 1 na 20): moja próbka 60 bez pomyłek daje samodzielnie górną granicę 95 % = 3/60 = 5 %, czyli tyle, co próg. Wniosek opiera się na próbce obrony (120/120, górna granica 2,5 %), której nie odtworzyłem. Obrona r3 powinna dołączyć listę 120 trafień z oceną (plik i linia) do raportu.
- N4. Gałęzie -fc: w klonie jest 716 refów `refs/remotes/origin/*-fc`. Próba 10 (co 70.) z bazą CI: 9 ma 0–2 własne commity (już w wip, wykluczone jako kandydaci), 2 (`web-wip/LIVEMEAS-fc`, `web-wip/YIELDLIVE-fc`) kończy się exit 2 „no merge base” (komunikat B6 poprawny; warto sprawdzić, czy to brak historii w klonie). Tabela Operatora dla 10 gałęzi nie jest odtworzona.
- N5. Sweep: 1000 commitów pierwszej linii (`--no-merges --first-parent`) bez commitów-korzeni; commit korzeniowy jest pomijany przez mój skrypt (nie przez checker).
- N6. Ocena ręczna bez słownika angielskiego w sandboksie; zastrzeżenie jak w odpowiedzi obrony.

## 7. Decyzja człowieka

Brak. Żadna pozycja nie wymaga decyzji produktowej. Poprawka ustalenia 1 jest techniczna.

BLOKADY: ustalenie 1 (judgeLine: quoted przed zwykłymi słowami; test 593 utrwala błąd). Brak innych blokad. Wynik B8/B9 i sprostowania r2 poza zasięgiem tej roli.
TESTY: node --test checker 84/84; bramki-przed-push 46/46; actionlint rc 0; cargo-locked-check 0 naruszeń; git diff --check rc 0; własna kontrola tryb error: 0 hits; sweep 1000 commitów: 2906 blokad, 0 fałszywych w próbce 92, 12/75 fałszywych negatywów w próbce quoted (ustalenie 1).
RUNDY: 2/5. Ta runda: Final Control r2.
NASTĘPNY KROK: Obrona r3 (ten sam ID, ta sama gałąź): naprawić judgeLine (ustalenie 1), zaktualizować test l. 593–605, dodać testy z sekcji 3 pkt 1, dołączyć listę 120 trafień B5 (N3), ponowić bramki i sweep. Potem Evaluator i Final Control r3.
DEPLOY/PUSH: NIE WYKONANO

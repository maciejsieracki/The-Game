> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# FINAL CONTROL r3: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: Nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad.
ZMIANY/COMMIT: brak zmian przez FC. Badany stan: f6f29e83fe89103a66dbb31a28d93396463be745 (claude-wip/d5-kod-en-blokada). Baza 847785fa1e6cbad20c8649ee865178090e9454c8 jest przodkiem głowy, merge-base = baza. Zakres poza runs/: 6 plików, wszystkie w allowliście (.github/workflows/code-language.yml, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs, tools/i18n/check-new-code-en.mjs, tools/i18n/check-new-code-en.test.mjs, tools/i18n/kod-en-dopuszczenia.tsv). gra/: 0 zmian. runs/: 10 plików. Worktree FC (fc--KOD-EN-BLOKADA-20261224-r3) usunięty po badaniu.
RUNDA: 3/5 (wg dispatchu; commity nazywają ten etap "runda 4", do uzgodnienia w raporcie Obrony)

## 1. Bramki (na f6f29e83f)
- node --test tools/i18n/check-new-code-en.test.mjs: 94/94 pass.
- node --test tools/bramki-przed-push.test.mjs: 47/47 pass.
- node --test tools/cargo-locked-check.test.mjs: 18/18 pass; node tools/cargo-locked-check.mjs: exit 0 (workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0).
- actionlint -no-color: exit 0.
- git diff --check 847785fa..HEAD (bez runs/): exit 0.
- Własna kontrola w trybie blokującym (base zerowa, fallback origin/main, kandydaci refs/remotes/origin/rust-port-wip/civ3-*, --own-branch claude-wip/d5-kod-en-blokada, --push): exit 0, 0 trafień, 68 ostrzeżeń, 1410 linii w zakresie, 14 commitów własnych. Ta sama kontrola w trybie PR od bazy 847785fa: exit 0.
- Cargo nie był uruchamiany; brak katalogu .target w worktree.

## 2. Kryteria końca (K1)
Kryterium | pomiar (polecenie i wynik) | wynik
- B1 blokujący tryb: grep "--mode error" w .github/workflows/code-language.yml znajduje krok; testy 94/94 | spełnione
- B1 istniejący kod nie sprawdzany: testy K4 "rename without content change", "net diff", "moved line" w 94/94; repro push z linią sprzed zakresu: exit 0 | spełnione
- B1 scalenia innej gałęzi: testy l.391 (dev scala wip) i l.418 (orkiestrator scala feature do wip), tymczasowe repo, w 94/94 | spełnione
- B1 rebase na nowszy main (zarzut 2): test l.1121 w 94/94; repro: stary skrypt exit 1 (2 trafienia tools/m.mjs), nowy z --push exit 0, 0 trafień | spełnione
- B2 komentarze i nazwy testów nie dopuszczane, literały i komunikaty dopuszczane z powodem, dopuszczenie bez powodu czerwieni: testy l.696, 454, 468, 481, 257, 269 w 94/94. Lista dopuszczeń kod-en-dopuszczenia.tsv nie ma żadnego wpisu (tylko komentarze), allowed=0 we wszystkich zakresach | spełnione
- B3 komunikat (plik, linia, słowo, jak poprawić, jak dopuścić, po polsku): testy l.490 i l.505 w 94/94. Przykład: "::error file=tools/a.mjs,line=1 ... Polskie słowo bez znaków diakrytycznych (komentarz) w nowej linii: "gracz" w tools/a.mjs:1. Jak poprawić: komentarze i nazwy testów nie mają dopuszczenia: napisz po angielsku." | spełnione
- B4 zero fałszywych blokad w tabeli, prawdziwe opisane liczbą: odczytałem wszystkie 299 trafień z 20 scaleń (M^1..M^2, --push, bez kandydatów) i 46 gałęzi claude-d5-*-fc (base zerowa, fallback origin/main, kandydaci wip, --push). 0 fałszywych: 281 z diakrytykami i 18 bez, wszystkie prawdziwe. Rodzaje: komentarz 174, nazwa testu 17, komunikat 19, literał 84, kod 5 (zgodne z odpowiedzią). Wynik per zakres: 6 zakresów z trafieniami (65620fab 222, eda8c285 38, a0c04c31 6, 8c850dee 5, cd967468 1, fc claude-d5-lista-armii-fc 27). Kryterium "zero fałszywych" spełnione. Liczby zakresów i linii nie zgadzają się z odpowiedzią: patrz F1 | spełnione co do fałszywych, dowód liczbowy niespełniony (F1)
- B5 próg 1/20 dla słów bez diakrytyków: w sweepie 1136 pojedynczych pushów (base=C^1, --push) daje 3534 blokujących trafień, z tego 853 bez diakrytyków, wszystkie w komentarzach. Losowa próbka 90 (LCG, seed 12345): 0 pomyłek. Górna granica 95% dla 0/90 ok. 3,3% < 5%. Przykłady prawdziwe: siege_starvation.rs:21 "brak startu"; p6_victory_gen.mjs:164 "kolejnosci"; p4_364_render_frame.rs:1720 "Miasto gracza"; p6_cred_wojna_gen_r2.mjs:18 "nie ma skrzynki" | spełnione (decyzja); dowód z raportu (18 trafień zamiast >= 60) niespełniony (F2)
- B6 awaria bez winy kodu: testy l.516, 773, 787 w 94/94; repro: nieistniejący base daje exit 2 i "error: awaria kontroli, to nie wina kodu: ... nie jest commitem w tym klonie ... force-push" | spełnione
- B7 mapa i lokalna bramka jak CI: testy bramki l.746 (te same flagi, fallback i kandydaci co CI), l.785 (CI przekazuje --push, lokalna bramka też), l.793 (ten sam kod wyjścia dla gałęzi od main i nowej gałęzi) w 47/47. Rozbieżności (brak --own-branch lokalnie, zakres zerowy) opisane w mapie | spełnione
- B8 propozycja 3 zdań dla działów: treść jest w raporcie Obrony, którego ten etap nie czyta | nie mierzone (powód: zakaz czytania katalogu raportów)
- B9 przebieg CI po pushu przez dział: push nie był dozwolony, status NIE WYKONANO | nie mierzone; NIE WYKONANO nie jest powodem DECISION_REQUIRED
- Dopisek r2 pkt 1 (B7, baza zerowa, opis rozbieżności): testy l.746 i l.793 w 47/47; opis w mapie zgodny ze stanem | spełnione
- Dopisek r2 pkt 2 (B5, polskie nazwy bez diakrytyków): judgeLine daje ostrzeżenie w kodzie i literałach, blokadę w komentarzach i nazwach testów (testy l.525-634 w 94/94); w sweepie wszystkie 853 blokady bez diakrytyków to komentarze | spełnione
- Dopisek r2 pkt 3 (powtórzony pomiar, 1266 pushów, próbka >= 60): pomiar powtórzony, próbka 90 wylosowana przez FC; liczba 1266 nie odtwarzam (populacje 1137, 1290, 1696, 235 nie dają 1266); próbka w dowodzie 18 | niespełnione (F1, F2)
- Dopisek r2 pkt 4 (sprostowanie "160/160 polskie, 0 pomyłek" w raporcie r2 i propozycja B8): dotyczy raportów | nie mierzone (powód: zakaz czytania katalogu raportów)
- Granice R-PROC-AUTOBOT §9: allowlista OK, gra/ 0 zmian, brak push, PR, merge i Tauri, brak .target | spełnione

## 3. Zarzuty (werdykt per numer)
1. NAPRAW częściowo. Pomiar wykonany na 20 scaleniach i 46 gałęziach -fc, zero fałszywych potwierdzone. Liczby 15 niepustych zakresów, 16187 linii i 16093 blokad w 1266 pushach nie odtwarzają się: F1.
2. NAPRAW. fallbackSha wyłączony z ownCommits (kod l.973-981). Repro: stary skrypt exit 1, 2 trafienia tools/m.mjs; nowy z --push exit 0, 0 trafień, mergedIn 1. Testy l.1121, 1150, 1160.
3. NAPRAW. diffFrom = push && !zeroBase ? base : mergeBase (kod l.959). Repro: stary exit 1 (2 trafienia z C1, już na czubku), nowy z --push exit 0; drugi push z angielskim C2 exit 0; PR bez --push exit 1, zgodnie z deklaracją. Test l.1172.
4. NAPRAW. COMMENT_LINE = ...\*(?=[\s/]|$)... i --(?=\s|$). Klasyfikacja: "  *brak = 3;" to warn/code; " * brak danych" to block/comment. Test l.1194.
5. NAPRAW. regexLiteralEnd dla JS/TS. "const re = /'/; // brak danych" to block/comment, a "const re = /'/; // ok" nie daje trafienia. Limit "return /x/" udokumentowany w komentarzu. Test l.1215.
6. NAPRAW. it('ok', () => f('Włóczynik')) to block/literal, dopuszczalny znacznikiem i powodem (test end-to-end l.723). Nazwa testu blokuje tylko bez polskiego literału w ciele lub z polskim tytułem. Test l.1230.
7. NAPRAW. Komunikaty błędów, konfiguracji i użycia są po polsku (resolveCommit, listCandidateRefs, chooseZeroBase, ownCommits, blameLines, renamePartnerPathspecs, makeWorkDir, git(), toLintError, parseExceptionList z podpowiedzią dla wpisu bez powodu, lintRange, parseArgs, describeFailure). Zostają po angielsku wyłącznie linie "note:" i podsumowanie "new-code-en:". To informacja, nie komunikat błędu; zgodnie z dispatchem B3 nie blokuje.
8. NAPRAW. 15-evaluator-r2.md jest w f6f29e83f (dodany tym commitem). Treści nie oceniałem, zgodnie z zleceniem.

## 4. Ustalenia do naprawy (bez zmian w kodzie)
F1 (zarzut 1, dowód B4): skorygować liczby w 21-pomiar-r4.tsv i w raporcie Obrony na wartości z pomiaru: 24 zakresy z commitami własnymi (23 z liniami w zakresie), 16099 linii w zakresie (addedLines 16721), 183 commity i 299 trafień bez zmian. Dla "1266 pushów / 16093 blokad" albo podać definicję populacji i polecenie, które je dają, albo usunąć te liczby. Moja próba: 1136 pushów, 3534 blokady.
F2 (dopisek r2 pkt 3, B5): dołączyć do dowodu próbkę co najmniej 60 blokujących trafień bez diakrytyków z oceną ręczną i przykładami linii, albo opis populacji i losowania. Próbka FC (90 z 853, 0 pomyłek) jest do wykorzystania.

## 5. Uwagi bez wpływu na werdykt
- PR bez --push nadal zgłasza linie z poprzedniego czubka po rebase. To zamierzone (zakres PR od merge-base), warto to napisać w dokumentacji mapy.
- Lista dopuszczeń jest pusta. Wszystkie 299 trafień w tabeli to prawdziwe literały danych gry, komunikaty i komentarze, więc zakres claude-d5-lista-armii-fc (27 trafień) nadal czerwieni. Działy muszą je dopuścić z powodem. To zgodne z B2, ale ważne dla propozycji B8.
- Znany brak (udokumentowany w kodzie): linie pisane ręcznie przy rozwiązywaniu konfliktu w merge nie są sprawdzane.
- W /home/user/The-Game są nieśledzone katalogi dyspozycje/autobot/runs/R-CLAUDE-D5-* z innych tematów. Nie dotykałem ich.

## 6. Zakres niezmierzony (z powodem)
- B8, B9 i dopisek r2 pkt 4: wymagają czytania raportów lub przebiegu CI po pushu, których ten etap nie wykonuje.

BLOKADY: F1 i F2 (dowód). Brak blokad technicznych. Brak decyzji wymagającej człowieka: zmiana progu B5 nie jest potrzebna, bo próg jest spełniony.
NASTĘPNY KROK: Obrona r4 w tym samym ID i gałęzi koryguje liczby (F1) i dołącza próbkę >= 60 (F2). Bez zmian w kodzie. Potem Evaluator i Final Control.
DEPLOY/PUSH: NIE WYKONANO

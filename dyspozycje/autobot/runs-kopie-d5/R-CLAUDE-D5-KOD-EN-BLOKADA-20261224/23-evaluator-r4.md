# 23 Evaluator r4 — R-CLAUDE-D5-KOD-EN-BLOKADA-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-KOD-EN-BLOKADA-20261224
GOAL: nowa linia kodu lub komentarza po polsku czerwieni CI, a działy nie dostają fałszywych blokad. Ocena rundy 4: commit 6f5be679491163d91f86ed190eb9edbe16bf8953 (poprawka zarzutów F1 i F2 Final Control r3, bez zmian kodu).

ZMIANY/COMMIT:
- Oceniany commit: 6f5be679491163d91f86ed190eb9edbe16bf8953 (gałąź claude-wip/d5-kod-en-blokada, rodzic f6f29e83f). Commit dotyka tylko trzech plików w runs/: 21-pomiar-r4.tsv (zmieniony), 22-operator-r4.md (nowy), 23-proba-b5-r4.tsv (nowy). Kod i testy nie zmienione w tej rundzie.
- Zakres względem bazy 847785fa1e6cbad20c8649ee865178090e9454c8 (dispatch): 18 plików, wszystkie w allowliście tematu: .github/workflows/code-language.yml; tools/i18n/check-new-code-en.mjs; tools/i18n/check-new-code-en.test.mjs; tools/i18n/kod-en-dopuszczenia.tsv (lista dopuszczeń obok checkera); tools/bramki-przed-push.map.json; tools/bramki-przed-push.test.mjs (jego test); runs/R-CLAUDE-D5-KOD-EN-BLOKADA-20261224/* (raporty). Poza zakresem: brak zmian w gra/, DZIALY.md, WERSJE.md, kodzie działów, docs/. Przeczytałem cały diff checkera (904 linie) i testów oraz workflow i mapę.
- git diff --check 847785fa..6f5be67: rc 0.

TESTY (własny świeży worktree --detach 6f5be67, usunięty na końcu):
- node --test tools/i18n/check-new-code-en.test.mjs: 94/94 pass.
- node --test tools/bramki-przed-push.test.mjs: 47/47 pass.
- node tools/cargo-locked-check.mjs: naruszeń=0. Cargo nie kompilowano (brak zmian w Rust); CARGO_TARGET_DIR nie powstał.
- actionlint -no-color .github/workflows/code-language.yml: rc 0.
- Samokontrola blokująca na całym zakresie gałęzi (--base 847785fa --head 6f5be67, --mode error): exit 0, 0 trafień, 68 ostrzeżeń, 15 commitów własnych, 1410 linii dodanych w zakresie, 6 cytatów web, 31 przeniesionych.
- NAJPIERW (F1), odtworzone na świeżo, 66 zakresów: 20 scaleń (M^1..M^2, bez --push, fallback origin/main) i 46 gałęzi -fc (baza pin f0cbb6f40, bez --push). Wyniki zgodne z 21-pomiar-r4.tsv i §1.2 raportu operatora: commity własne 184; zakresy z commitami własnymi 24; z liniami w zakresie 15; linie w zakresie 16 187; linie dodane 16 809; trafienia 299 (komentarz 174, nazwa testu 17, komunikat 19, literał 84, kod 5); ostrzeżenia 136; scalone nie liczone 82; pominięte scalenia 28. Wariant scaleń z --push: linie w zakresie 16 099 (14 089 + 2 010), dodane 16 721 (14 711 + 2 010), zgodnie z raportem.
- Populacja pojedynczych pushów (F1), odtworzona na 1266 commitach (pula 1267 z git rev-list --no-merges 1edc369d -- rust-port/ src-tauri/ tools/ .github/; root dde5e90348c6 daje exit 2 "awaria kontroli, to nie wina kodu", zgodnie z B6): blokujące trafienia 16 093 (komentarz 12 814; literał 2 314 = 1 483 w pliku testu + 831 poza testem; komunikat 552; nazwa testu 286; kod 127); pushe z blokadą 843; ostrzeżenia 5 876 (komentarz 659; literał 2 613; kod 1 648; komunikat 635; nazwa testu 321); blokujące z diakrytykami 10 906; bez diakrytyków 5 187 (komentarz 5 180, nazwa testu 7). Wszystkie liczby zgodne z raportem operatora r4.
- Próbka B5 (F2): 90 losowych i 7 nazw testów z 23-proba-b5-r4.tsv. Sprawdziłem: każdy z 90 wierszy to rzeczywiste blokujące trafienie bez diakrytyków z mojej odtworzonej populacji 5 187 (zgodność commit + plik + linia + słowo: 90/90). Przeczytałem wszystkie 97 wierszy z tekstem linii: każde słowo jest polskie (np. "brak", "kolejnosc", "miast" w "zamiast", "zmien" w "brzmienie", "wiersz", "armii"). Nie odtworzyłem samego losowania (operator użył listy zapisanej w pickle; nie otwierałem jej), sprawdziłem przynależność i ocenę.
- Pin..tip: git rev-list --count 1edc369d..59b222ed9 = 102 (zgodne z raportem). Obecny czubek origin/rust-port-wip/civ3-claude-20261220 to już 71741f4c6 (inny commit wszedł w międzyczasie), dla niego liczba wynosi 103. Populacja z tym czubkiem: 1290 (zgodnie z zarzutem FC).
- Test ręczny w tymczasowym repozytorium (B2, B3): literał "Włócznik" bez znacznika blokuje z komunikatem po polsku (plik, linia, słowo, jak poprawić, jak dopuścić); komentarz "// Sprawdź" i "// brak danych" blokują bez dopuszczenia; "i18n-allow:" bez powodu nie dopuszcza (linia dalej blokuje, exit 1); tryb zerowej bazy z --push daje ten sam kod wyjścia co tryb z bazą.

KRYTERIA KOŃCA (ocena Evaluatora):
- B1: spełnione. Workflow w trybie error (code-language.yml); checker liczy linie wlasnych commitow z blame na czubku; scalone linie (M^2, kandydaci, fallback) nie są liczone autorowi scalenia. Testy na tymczasowych repozytoriach: "B1 dev merges wip into own branch", "B1 orchestrator merges a feature branch into wip", "B1 rebase onto a newer default branch", "B1 push to the default branch" (zielone).
- B2: spełnione. Komentarze i nazwy testów blokują bez dopuszczenia (test "B2 comments and test names are never dispensed"). Literały, komunikaty i kod: znacznik i18n-allow z powodem na tej linii albo wpis w kod-en-dopuszczenia.tsv z powodem; wpis bez powodu lub zła liczba pól = exit 2 (czerwono).
- B3: spełnione. Komunikat ::error po polsku, z plikiem, linią, słowem, sposobem poprawy i dopuszczenia (sprawdzone ręcznie). Uwaga: linie "note:" i podsumowanie "new-code-en:" oraz etykiety rodzajów (comment, literal) pozostają po angielsku. To nie są komunikaty błędu, więc nie blokuje (patrz ustalenie nr 3 w notatkach).
- B4: spełnione wg pomiaru. Zakresy NAJPIERW i 1266 pushów odtworzone liczbowo (zgodnie z raportem). Zero fałszywych blokad w 299 trafieniach NAJPIERW: r3 przeczytał każde, r4 nie zmienił kodu i nie czytał ich ponownie; sprawdziłem wybrane zakresy (merge 09, 10, 11, 17, 19 i fc-lista-armii) wedle słów trafień: wszystkie polskie. Prawdziwe trafienia opisane liczbami per rodzaj.
- B5: spełnione. Próbka 97 (90 losowych + 7 nazw testów) bez pomyłek; górna granica 95 % częstości pomyłek = 1 - 0,05^(1/90) = 3,3 % < 5 % (próg 1 na 20). Populacja zgodna z tabelą. Wszystkie 24 słowa trafień bez diakrytyków w populacji 1266 pushów są polskimi rdzeniami (brak, miast, jednostk, kolejn, gracz, nie ma, zmien, wiersz, sprawdz, bitw, ustaw, zasieg, usun, armi, wersj, poprzedn, nastepn, dodaj, wyjatk, bledu, potwierdz, anuluj, zapisz, prosze); "bitwise", "brake", "armies" i pokrewne są wykluczone lookaheadem. Nie znalazłem angielskiego trafienia w tej liście.
- B6: spełnione. Błąd bazy/obiektu daje "awaria kontroli, to nie wina kodu" (exit 2), zweryfikowane w stderr przy zerowym commicie.
- B7: spełnione. Mapa i krok CI mają te same flagi (--mode error, baza zerowa, --fallback-base origin/main, --base-candidate, --push); test "dev2" (gałąź od main) daje ten sam kod wyjścia lokalnie i w symulacji CI. Różnica (lokalnie liczone są wszystkie własne commity gałęzi, CI tylko nowe) jest opisana w mapie zgodnie z decyzją r2.
- B8: częściowo. Propozycja dla działów jest w 18-operator-r3.md (§Blokady, pkt 1-3). Treść poprawna co do zasad, ale ma sześć zdań zamiast trzech (ustalenie nr 2). r4 jej nie powtarza, co jest dopuszczalne, bo r4 nie zmienia zasad.
- B9: NIE WYKONANO (bez pusha, bez przebiegu CI). Zgodnie z dispatchem nie jest to DECISION_REQUIRED.

BLOKADY:
- Brak blokad technicznych. Wszystkie bramki zielone, zakres allowlisty zachowany, sweep odtworzony.
- Ustalenia do poprawki w Obronie r4 (nie blokują werdyktu, ale dispatch je wymaga): nr 1 i 2 poniżej.

Ustalenia (numerowane):
1. 21-pomiar-r4.tsv i 22-operator-r4.md §1.2: brak kategorii "cytat z weba" wymaganej w dispatchu (Tabela: zakres, liczba trafień, komentarz, nazwa testu, komunikat, literał danych w teście, cytat z weba, inne). Web-cytaty są wyłączone z trafień, więc nie ma ich w kolumnach. Pomiar z JSON checkera: webSkipped = 6 dla 1266 pushów (mój pomiar; wartości dla zakresów NAJPIERW nie podano). Poprawka: dodać do 21-pomiar-r4.tsv kolumnę web_cytat (webSkipped) dla każdego zakresu i populacji oraz jedno zdanie w §1.3 22-operator-r4.md z sumą 6 dla 1266 pushów.
2. 18-operator-r3.md §Blokady (pkt "Propozycja dla działów (B8)"): dispatch prosi o propozycję 3 zdań, a tekst ma trzy punkty z sześcioma zdaniami (pkt 1: dwa, pkt 2: trzy, pkt 3: jedno). Poprawka: skrócić do trzech zdań (po jednym na punkt) w raporcie r4, z wskazaniem, że r4 ją potwierdza bez zmian zasad.

Uwagi (nie są ustaleniami do poprawki):
- Lista dopuszczeń (tools/i18n/kod-en-dopuszczenia.tsv) i znacznik i18n-allow są czytane z rewizji gałęzi, która je zmienia. PR może więc dodać własne dopuszczenie w tym samym zmianie. Kontrolą jest przegląd, a nie bramka. To konsekwencja projektu, bez wpływu na kryteria; warto ją podać działom.
- Wyjście checkera zawiera linie po angielsku (note:, new-code-en:, etykiety comment/literal). Komunikat błędu jest po polsku, więc B3 jest spełnione. Kosmetyka na później.
- Operator nie odtworzył z mojej strony zbioru "identyczny z listą r3" (kod-en-r3/scope-commits.txt); nie sprawdzałem tego twierdzenia.
- Liczba 102 (pin..tip) dotyczy czubka 59b222ed9. Origin ma już inny czubek; wynik do aktualizacji tylko, jeśli wykorzystuje go dalsza rozmowa.

RUNDY: 4/5 (Evaluator r4). Poprzedni werdykt: Evaluator r2 FAIL; Obrona r3 i Final Control r3 z zarzutami F1 i F2, które ta runda zamyka liczbowo.
NASTĘPNY KROK: Obrona r4 na poprawki nr 1 i 2 (tylko raporty i TSV, bez zmian kodu), potem Final Control r4. Bez zmian kodu nie trzeba ponownie uruchamiać testów.
DEPLOY/PUSH: NIE WYKONANO

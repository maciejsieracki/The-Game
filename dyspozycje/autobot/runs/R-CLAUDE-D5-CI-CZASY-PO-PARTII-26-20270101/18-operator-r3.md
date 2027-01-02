STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101
GOAL: Poz. 247: po partii 26 zmierzyć czasy jobów CI z 10 zakończonych przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt) i porównać z poz. 211. Tylko raport, bez rerunów i zmian kodu.
ZMIANY/COMMIT: allowlista = katalog runu. Zmienione: 14-operator-r2.md (poprawki 1, 2 z ustaleń Final Control rundy 2). Nowy: 18-operator-r3.md (ten raport). Bez zmian w gra/, workflowach, tools/ i poza katalogiem runu. Baza gałęzi claude-wip/d5-czp26: 7a85311651 (pełny SHA 7a853116515f1c5642a2309964ea972379fca15d). SHA commita tej rundy podaje pole commit wyniku, nie ten plik (commit nie może zawierać własnego SHA).
TESTY: git diff --check (katalog runu): rc=0, bez wyjścia. Bramka języka: `node tools/i18n/check-new-code-en.mjs --base 079d297445 --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s)`. Cargo: nie uruchamiano (brak zmian kodu), CARGO_TARGET_DIR nie powstał, npm ci nie wykonywano. Pomiar CI: gh run list --limit 100 i gh api .../actions/runs/<id>/jobs, tylko odczyt, bez rerunów.

## Odpowiedzi na ustalenia Final Control (runda 2)

1. (zarzut 1) NAPRAWIONE w 14-operator-r2.md. Sekcja „Pomiar PRZED/PO” ma czas migawki (PRZED ok. 00:13 UTC, PO ok. 00:15 UTC), zbiór K1 oznaczony jako migawka (linia 11). Dopisano sekcję „Aktualizacja zbioru K1 na 00:21 UTC”: wszedł 53221830318 (c9b33756fd, start 00:17:50, zakończony 00:20:23, failure, Tools 141 s, Fixture 149 s), wypadły 53212446937 i 53212329633. Wynik na 00:21 UTC: Tools tests mediana 141,5 s, max 150 s; Fixture generators mediana 151,5 s, max 172 s. Wariant z 53221333391 bez 53221830318 (Tools 141,5/150; Fixture 155/172) oznaczony jako niebędący bieżącym zbiorem.
2. (zarzut 5) NAPRAWIONE w 14-operator-r2.md, linia 54. Usunięto twierdzenie, że wpis claude-d5-fcfx jest w rejestrze zakończony. Zapisano: `git grep -i fcfx 9f100424b7 -- dyspozycje` zwraca tylko linie 54 i 83 raportu operatora; wpis nie został znaleziony w drzewie dyspozycje/ na 9f100424b7; weryfikacja wymaga wskazania właściwego pliku rejestru przez orkiestratora. Uwaga dla orkiestratora: w lokalnym zbiorze zadań wpis „D5 PILNE: Fixture generators czerwone przy trafieniu cache pinów (claude-d5-fcfx)” ma status completed, ale to nie jest dowód z rejestru w repo.
3. (zarzut 2) DO DECYZJI CZŁOWIEKA. Czas CPU (user) nie jest mierzalny: gh API nie podaje pola CPU, log joba 164808552634 nie zawiera wyjścia `time`, workflow tools-testy.yml nie mierzy CPU. Właściciel decyduje: (a) akceptacja braku danych CPU, albo (b) zmiana workflow (poza allowlistą tego tematu, osobny temat).
4. (zarzut 3) ODDALONY jako nieaktualny. 14-operator-r2.md linia 5 zawiera „Oceniany commit: 9f100424b7e242286fb8949ae95c50855169da7b” i „SHA commita zawierającego ten plik jest poza plikiem”. Ciąg „pole commit” występuje 0 razy w tym pliku (sprawdzone grep -c).
5. (zarzut 4) ODDALONY jako nieaktualny. Zweryfikowano na 9f100424b7: krok „Reproduce every fixture generator” w linii 280 pliku .github/workflows/tools-testy.yml, `run:` w linii 286 (`node tools/fixtures-generatory.mjs`). Zakres 280–286 w raporcie jest poprawny.
6. (do skorygowania przez orkiestratora) Potwierdzono: pełny SHA z dispatchu 7a85311651e1b1b2e2fd0c1f8ad8a0d6b2c4f5a3 nie istnieje w repo (`git rev-parse` i `git grep` bez trafień). Właściwy HEAD to 7a853116515f1c5642a2309964ea972379fca15d. Poprawki nie wykonuję w plikach poza katalogiem runu.

## Stan CI na 00:24 UTC (kontrola dodatkowa)

- Przebieg 53221978199 (a9ef152328, Tools tests, start 00:19:15, zakończony 00:21:46, failure; Tools 149 s, Fixture 94 s) zakończył się po migawce 00:21:00. Nie jest w tabeli 00:21. Jeśli zbiór wziąć po jego zakończeniu (wypada 53214977581): Tools mediana 142 s, max 150 s; Fixture mediana 151,5 s, min 94 s.
- HEAD gałęzi rust-port-wip/civ3-claude-20261220 to 1dd1d335bc; przebieg 53222456876 in_progress (start 00:23:34). Nie wchodzi do pomiaru.
- Wniosek o wydajności z tego nie wynika. Przy n=10 mediany są stabilne w granicach kilku sekund, ale zbiór się przesuwa.

## Wyniki (K1 na 00:21 UTC, K2)

Zbiór K1 (10 przebiegów, wszystkie failure na poziomie przebiegu; Tools tests zielony we wszystkich; Fixture generators czerwony we wszystkich):
53221830318, 53221333391, 53220144083, 53219744230, 53218710277, 53217917132, 53217854386, 53217512592, 53216509342, 53214977581.

- Tools tests na 00:21: mediana 141,5 s, max 150 s. Poz. 211: mediana 129 s, max 141 s (n=8). Różnica mediany +12,5 s.
- Fixture generators na 00:21: mediana 151,5 s, max 172 s. Poz. 211: mediana 218,5 s, max 450 s (outlier 53132027561). Różnica mediany −67 s; outlier nieobecny.
- Czerwone przebiegi: workflow „Tools tests (node --test, every tools/**/*.test.mjs)”, job „Fixture generators (byte for byte, CI + LOCAL + REPIN)”, krok „Reproduce every fixture generator” (tools-testy.yml:280–286). Przyczyna prawdopodobna (log i kod, bez rerunu nie potwierdzona): recepty BROWSER kończą się `fatal: invalid object name 'edb8fb56'` przy trafieniu cache pinów, który pomija git fetch (tools/fixtures-repro.mjs:415–419 vs 422–426). Szczegóły w 14-operator-r2.md.
- Bridge contract: porównanie orientacyjne (n=1, podział jobów zmieniony), bez mediany.
- Czas CPU (user): niedostępny (patrz pkt 3).

## RUNDY

3/10 (runda 1: BLOCK; runda 2: PASS-WITH-NOTES z ustaleniami Final Control; runda 3: poprawki 1, 2 wykonane, 3 przekazana właścicielowi, 4–5 oddalone, 6 do orkiestratora)

## BLOKADY

- Czas CPU (user) niemierzalny z obecnych źródeł (gh API, log, workflow). Kryterium dispatchu „podaj też czas CPU” nie jest spełnione. Decyzja właściciela (pkt 3).
- Przyczyna czerwonych Fixture generators nie jest potwierdzona rerunem (rerun zakazany dispatchem).
- Wpis claude-d5-fcfx: status w rejestrze nie zweryfikowany (brak pliku rejestru w drzewie dyspozycje/ na 9f100424b7).

## DECYZJA WYMAGANA

Właściciel: (a) zaakceptować brak czasu CPU (user) w poz. 247, albo (b) zlecić osobny temat na zmianę workflow tools-testy.yml, który mierzy CPU. Właściciel (lub orkiestrator) też: wskazać plik rejestru, w którym ma być sprawdzony wpis claude-d5-fcfx.

## NASTĘPNY KROK

Orkiestrator: (a) decyzja właściciela w pkt 3 (CPU); (b) wskazanie pliku rejestru dla wpisu claude-d5-fcfx; (c) korekta SHA w dispatchu (pkt 6); (d) zamknięcie poz. 247 na podstawie K1 (00:21) i K2, jeśli właściciel zaakceptuje brak CPU. Naprawa cache pinów, jeśli zlecona, to nowy temat z własnym ID.

DEPLOY/PUSH: NIE WYKONANO

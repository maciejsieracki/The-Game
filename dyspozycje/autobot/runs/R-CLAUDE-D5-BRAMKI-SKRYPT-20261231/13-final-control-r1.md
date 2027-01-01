STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-20261231
GOAL: Poz. 175: jeden skrypt w tools/ uruchamiający wszystkie lokalne bramki integracji, z czytelnym podsumowaniem i kodem wyjścia (K1–K3).
ZMIANY/COMMIT: Stan oceniany: 05701fb24e8b24a80e16233bcb5f4fc68f837849 (gałąź claude-wip/d5-bskr). Merge-base z e96b2cb3ee (baza partii 10) potwierdzony (ancestor). Zakres = allowlista: tools/bramki-przed-push.mjs, tools/bramki-przed-push.test.mjs, katalog runu R-CLAUDE-D5-BRAMKI-SKRYPT-20261231. Zero zmian w gra/. git diff --check czysty. Brak zmian w worktree po mutacji (przywrócono kopię pliku).

TESTY:
- node --test tools/bramki-przed-push.test.mjs: 77/77 zielone.
- find tools -name '*.test.mjs' (25 plików): 876 testów, 0 fail.
- Mutacja (kopia pliku, nie git checkout): tools/bramki-przed-push.mjs:493 status 'NIE SPRAWDZONO' -> 'ZIELONA' daje 4 czerwone testy (24, 64, 65, 73). Plik przywrócony z kopii.
- Pełny bieg: node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich (worktree FC, npm ci w src-tauri/frontend-v2 wykonane, log: /tmp/claude-0/s/978716030049/scratchpad/fc-bskr-logs/wszystkie-bez-dlugich.log): rc=1 po 561 s. Wynik: 37 bramek szybkich, 36 ZIELONA, 1 CZERWONA (i18n-kod-en), 0 NIE SPRAWDZONO, 14 POMINIĘTE (flaga --bez-dlugich). WYNIK: CZERWONA.
- Plan: node tools/bramki-przed-push.mjs --wszystkie --bez-dlugich --plan: 51 bramek (37 szybkie, 14 długie).

TABELA K1 (kryteria końca z dispatchu, pomiar na 05701fb24e):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: jedno polecenie uruchamia wszystkie bramki, szybkie i długie | `--wszystkie --plan`: 14 długich z "uruchomi (--wszystkie)"; `--wszystkie --bez-dlugich --plan`: 51 bramek (37+14) | spełnione (mechanizm planu); pełny bieg bez --bez-dlugich nieuruchomiony, patrz sekcja NIEZMIERZONE |
| K1b: pominięcie długich tylko jawną flagą, widoczne jako POMINIĘTE | `--wszystkie --bez-dlugich` w biegu: 14 wpisów [POMINIĘTE] z powodem "flaga --bez-dlugich"; test l.256 i l.302 | spełnione |
| K2a: podsumowanie per bramka, status i czas | log biegu: 51 linii "[STATUS] nazwa" z czasem real/user/sys; blok "Bramki (status, real)" | spełnione |
| K2b: kod wyjścia != 0 przy czerwieni | pełny bieg: CZERWONA i18n-kod-en, rc=1 | spełnione (kod działa; czerwień jest prawdziwa, patrz ustalenie 1) |
| K2c: kod wyjścia != 0 przy braku narzędzia | testy l.340, l.985, l.997; mutacja z TESTY (4 czerwone); NIE SPRAWDZONO -> exit 2 | spełnione |
| K2d: kod wyjścia != 0 przy nieuruchomieniu | --wszystkie z pustym wynikiem: summarize -> exit 2 (zmierzone); POMINIĘTE -> exit 2 (test l.274); tryb domyślny z NIE URUCHOMIONO i zielonymi: summarize -> exit 0 (zmierzone) | częściowo: w --wszystkie spełnione; w trybie domyślnym do decyzji (ustalenie 2) |
| K3a: testy skryptu z mutacjami (czerwona, brak narzędzia, pominięcie) | tools/bramki-przed-push.test.mjs 77/77; mutacja NIE SPRAWDZONO->ZIELONA daje 4 czerwone | spełnione |
| K3b: tools/**/*.test.mjs zielone | 25 plików, 876 testów, 0 fail | spełnione |

NIEZMIERZONE:
- Pełny bieg `--wszystkie` bez `--bez-dlugich` (14 długich bramek: clippy, testy engine/client/renderer/i18n, web-compare, gpu3d, src-tauri-clippy). Powód: koszt czasu i dysku (7,9 GB wolne); mechanizm sprawdzony planem. Nie jest to blokada tej rundy, bo K1 jest już niespełnione przez ustalenie 1.
- Komendy dla 14 długich bramek nie były wykonane; ich zielony wynik nie jest tu dowodzony.

USTALENIA PER ZARZUT:

1. Zarzut 1 (summarize, gałąź results.length === 0, exit 0): DO DECYZJI CZŁOWIEKA.
   Teza faktyczna jest prawdziwa dla trybu domyślnego: summarize([]) -> exit 0, komunikat "brak bramek dla tych zmian". Zachowanie jest zamierzone i utrwalone testem l.263 ("exit 0 for a change with no gates"). Dla --wszystkie pusty wynik daje exit 2 (zmierzone). Korekta raportu Operatora została już zrobiona w commicie 05701fb24e (zgodnie z message commita; katalogu raportów nie czytałem, więc treści raportu nie weryfikuję).
   Powiązane, pre-existing z bazy e96b2cb3ee (nie regresja): tryb domyślny z NIE URUCHOMIONO i zielonymi daje exit 0 (linia ok. 316 "szybkie bramki zielone; dlugie ... NIE URUCHOMIONO"). Dosłownie K2 wymaga != 0 przy nieuruchomieniu. To jest decyzja właściciela (czy dłuższe bramki lokalnie w trybie domyślnym są nieuruchomieniem, czy świadomym pominięciem). Latentnie: w --wszystkie ta sama gałąź dałaby exit 0, jeśli pojawi się wpis "Tylko CI" (obecnie plan ma 0 takich wpisów).

2. Zarzut 2 (zapis w TESTY, pozycja M2 w raporcie Operatora): NAPRAW (nit, bez zmiany kodu).
   Teza prawdziwa: mutacja NIE SPRAWDZONO->ZIELONA w runGate daje 4 czerwone testy. Poprawka: przeformułować wpis w raporcie Operatora tak, żeby mutacja i wynik były jednoznaczne.

3. Zarzut 3 (pełny bieg --wszystkie --bez-dlugich nie był powtórzony, przyjęty na podstawie logiki): NAPRAW. Teza jest FAŁSZYWA.
   Pełny bieg na 05701fb24e: rc=1, nie rc=2. Wynik: 36 ZIELONA, 1 CZERWONA (i18n-kod-en), 14 POMINIĘTE, 0 NIE SPRAWDZONO (u Operatora 5 NIE SPRAWDZONO wynikało ze środowiska; tu npm ci wykonano w worktree). Bramka i18n-kod-en zgłasza 11 błędów "Nowy kod po polsku" w liniach dodanych w commitach 96572b556c i 05701fb24e:
   - tools/bramki-przed-push.mjs:20 (komentarz "POMINIĘTE"), :303, :609, :668 (literały POMINIĘTE)
   - tools/bramki-przed-push.test.mjs:277, :287, :295, :299, :302, :306, :318
   Przyczyna wyniku Operatora (0 czerwonych) nie jest ustalona. Pomiar na tym SHA jest deterministyczny w tym worktree (gate wybiera bazę-kandydata origin/rust-port-wip/civ3-claude-20261220, 3 commity od merge-base).
   Poprawka (wybór należy do autora, zgodnie z zasadą KOD-EN): zamienić literał POMINIĘTE na angielski stan w kodzie i mapować na polską etykietę dopiero przy wypisywaniu, albo dopisać na każdej linii marker "i18n-allow: <powód>", albo dodać wpisy do tools/i18n/kod-en-dopuszczenia.tsv. Następnie ponowny pełny bieg --wszystkie --bez-dlugich do 0 czerwonych i rc=2 (bo POMINIĘTE), oraz node --test dla tools/ dalej zielony.

4. Zarzut 4 (residual N2: kroki frontend-v2 bez --pin-dir nie są strażowane przez K2): ODDAL (poza zakresem).
   Teza prawdziwa (map l. 708–711 i kroki CI harnesu K-serii bez pinu), ale dotyczy zakresu innego niż poz. 175 (allowlista tools/**, katalog runu). Nie blokuje K1–K3. Do ewentualnego osobnego tematu.

WERDYKT: FAIL. Realna wada: pełny bieg bramek na wskazanym SHA jest czerwony przez nowy kod niezgodny z regułą KOD-EN, a zarzut 3 twierdził inaczej. Integracja nie może przejść przy czerwonej bramce.

BLOKADY: brak blokad technicznych. Nie mierzono pełnego biegu długich bramek (patrz NIEZMIERZONE). Worktree FC usunięty na końcu; logi w /tmp/claude-0/s/978716030049/scratchpad/fc-bskr-logs/.
RUNDY: 1/10
NASTĘPNY KROK: Obrona r2 (to samo ID i gałąź): naprawić i18n-kod-en (ustalenie 3), przeformułować wpis M2 (ustalenie 2), zdecydować o ustaleniu 1 (tryb domyślny exit 0 przy NIE URUCHOMIONO). Potem Operator -> Evaluator -> Final Control z pełnym biegiem --wszystkie --bez-dlugich.
DEPLOY/PUSH: NIE WYKONANO

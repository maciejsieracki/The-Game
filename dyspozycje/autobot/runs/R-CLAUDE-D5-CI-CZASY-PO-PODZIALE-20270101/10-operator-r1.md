STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PODZIALE-20270101
GOAL: Poz. 219: po podziale workflow Bridge contract (poz. 214, partia 22, wip b818d9cfa5) zmierzyć czasy jobów bridge-contract i bridge-probe oraz trafienia cache i porównać z 993 s (job) / 905 s (krok testu) z przebiegu 53128574614. Tylko raport, bez zmian w kodzie.

ZMIANY/COMMIT: Allowlista = katalog runu. Zmieniony jest wyłącznie ten plik raportu (dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PODZIALE-20270101/10-operator-r1.md). Brak zmian w kodzie i w gra/. Brak rerunów i anulowań CI (tylko odczyt przez gh api / gh run list). Brak pushu, merge, PR.

TESTY:
K1 (dane z gh api, tylko odczyt):
- Przebiegi Bridge contract na wip od b818d9cfa5: jeden, run 53151472125 (head b818d9cfa5, created 14:24:59, completed 14:33:43, conclusion success). Żaden przebieg tego workflow dla 505b8c6fd0 (aktualny head tematu wip) nie został jeszcze uruchomiony; na 505b8c6fd0 widać tylko Tools tests w toku (53155331541). Nie było przebiegu w toku do czekania, więc nie czekano.
- Job "bridge contract (handler list, engine test, frontend contract)" (164591411815): 14:25:04 -> 14:28:38 = 214 s. Krok "Bridge contract (node tests/bridge_contract.cjs --contract-only)": 14:25:52 -> 14:28:36 = 164 s. Cache: brak (job nie ma kroku restore).
- Job "bridge contract (handler list, Tauri shell probe)" (164591412247): 14:25:01 -> 14:33:43 = 522 s. Krok "Bridge contract (node tests/bridge_contract.cjs --probe-only)": 14:26:12 -> 14:33:35 = 443 s.
- Cache probe: krok "Restore Tauri probe cargo target cache", klucz bridge-probe-Linux-rust-1.100.1-2b79ad7abf1284746790b87df7edd64334f9ce1955986a7a337feed588f58de7, restore-keys bridge-probe-Linux-rust-1.100.1-. Log: "Cache not found for input keys" -> MISS (pierwszy przebieg z tym kluczem). Po przebiegu: "Cache saved with key: bridge-probe-...2b79ad7..." (14:33:40). Rozmiar cache nie wystąpił w logu (nie udało się go odczytać). Kompilacja string_cache i string_cache_codegen w logu 14:26:45-14:26:54, czyli pełna kompilacja zależności bez cache.
- Ścieżka kontraktowa nie ma cache. Cache z kluczem probe jest tylko w przebiegu 53151472125 (miss, zapis). Kolejnych przebiegów z trafieniem cache nie ma, więc nie ma pomiaru "z cache".

K2 (porównanie):
- PRZED, baseline, run 53128574614 (head 570ef9bed5, jeden job "bridge contract (handler list, engine test, Tauri shell probe)"): job 10:56:16 -> 11:12:49 = 993 s; krok "Bridge contract (node tests/bridge_contract.cjs)" 10:57:39 -> 11:12:44 = 905 s. Zgodne z dispatchem.
- PO, run 53151472125 (head b818d9cfa5): czas do zielonego całego workflow = max(jobów) = 522 s (8 min 42 s), created 14:24:59 -> completed 14:33:43 (524 s od utworzenia). Ścieżka contract: 214 s, ścieżka probe: 522 s (wąskie gardło).
- Różnica (probe job vs baseline job): 993 s -> 522 s, -471 s (-47,4%). Krok testu probe: 905 s -> 443 s, -462 s (-51,0%). Kontrakt jest krótszy niż probe o 308 s.
- Uczciwość porównania: to pierwszy przebieg z nowym kluczem cache (miss). Ten pomiar nie wyizolowuje efektu cache ani podziału jobów. Obserwacja: job probe trwał 522 s, a job contract (który nie kompiluje shella i nie ma kroku cache) 214 s; układ jest zgodny z podziałem jobów, ale pomiar nie potwierdza go jako przyczyny, bo commity (570ef9bed5 vs b818d9cfa5) i runnery GitHub są różne. Obie strony porównania (baseline 53128574614 i przebieg 53151472125) to pierwszy przebieg bez trafienia cache. Po trafieniu cache czas probe może być niższy; nie zmierzono.
- Czas CPU (user/sys) nie jest dostępny z logów GitHub Actions. Nie podano go. Porównanie wykonuje się na różnych runnerach (GitHub Actions 1000013835 / 1000013851 vs baseline), więc różnica może zawierać szum runnera. Równoległe tematy lokalne (4 rdzenie) nie są częścią pomiaru CI; nie zbadano, czy wpływały na runner GitHub.
- Czerwień: brak. Wszystkie joby i kroki success (poza pominiętym "Test logs (only on failure)").

K3:
- git diff --check (worktree claude-wip/d5-cpp): rc 0, czysto.
- Bramka języka: node tools/i18n/check-new-code-en.mjs --base 505b8c6fd01dcab5e81a40b5e778269ab1589c80 --head HEAD -> "new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; ... mode=error", rc 0. Ten raport ma być po polsku, więc bramka nie obejmuje go (tylko kod i komentarze).
- Cargo: nie uruchamiano (pomiar czasów z CI, bez kompilacji lokalnej). Nie utworzono CARGO_TARGET_DIR, nic do usunięcia. npm ci: nie uruchamiano. Natywna aplikacja Tauri: nie uruchamiana.

BLOKADY:
- NIEZREALIZOWANE K1 (rozmiar cache): nie podano rozmiaru cache bridge-probe. Powód: `gh api repos/maciejsieracki/The-Game/actions/caches?key=...` zwraca HTTP 403 ("Access to this GitHub Actions path is not permitted through this proxy"), sprawdzone ponownie w Obronie R1. Rozmiar nie jest dostępny z logów jobu.
- NIEZREALIZOWANE (czas CPU user/sys): dispatch wymaga czasu CPU, którego nie ma w logach GitHub Actions (logi zawierają tylko czas ścienny kroków). Punkt nie został wykonany; nie zastąpiono go szacunkiem.
- Ograniczenia pomiaru (nie blokady): (1) jeden przebieg po podziale, cache miss; (2) brak przebiegu na 505b8c6fd0 dla Bridge contract; (3) brak pomiaru z trafieniem cache.

RUNDY: 1/10 (Operator). Brak zmian kodu, więc brak rundy FAIL.

NASTĘPNY KROK: Evaluator R1 sprawdza dane z runu 53151472125 i dwa joby oraz kwestię cache miss. Po pierwszym przebiegu Bridge contract z trafieniem cache na nowszym commicie zebrać drugi pomiar (czas probe z "Cache restored"). Nie wymaga to zmian w kodzie.

DEPLOY/PUSH: NIE WYKONANO

Źródła (odczyt): gh api repos/maciejsieracki/The-Game/actions/runs/53151472125/jobs, .../actions/jobs/{164591411815,164591412247}/logs, .../actions/runs/53128574614/jobs, gh run list --workflow "Bridge contract (engine test, Tauri shell probe, frontend contract)".

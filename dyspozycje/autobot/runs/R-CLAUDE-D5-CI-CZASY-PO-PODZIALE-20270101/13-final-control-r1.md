STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PODZIALE-20270101
GOAL: Poz. 219: czasy jobów bridge-contract i bridge-probe po podziale workflow (wip b818d9cfa5) oraz trafienia cache, porównanie z 993 s (job) / 905 s (krok) z przebiegu 53128574614. Ocena Final Control R1 zarzutów 1-3 i kryteriów K1-K3 na stanie f6d6f88ff25cd0fbffcc09d1e8ee122332e48597.

ZMIANY/COMMIT: Brak zmian w kodzie i w gra/. Ten raport jest jedynym nowym plikiem (nieskomitowany). Zakres f6d6f88ff2 względem bazy 505b8c6fd0 (merge-base = baza, baza jest przodkiem HEAD): 3 pliki, wszystkie w katalogu runu (00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md); zero trafień w gra/. Zakres per commit: 163871052d 1 plik (00-dispatch), a4d177caae 1 plik (10-operator), f6d6f88ff2 2 pliki (10-operator, 12-obrona). Allowlista zachowana.

TESTY:
Kryteria końca K1-K3 zmierzone ponownie na f6d6f88ff2:

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: wszystkie zakończone przebiegi bridge contract na wip od b818d9cfa5 | `gh run list -R maciejsieracki/The-Game --workflow "Bridge contract (engine test, Tauri shell probe, frontend contract)"`: na headSha b818d9cfa5 jest tylko run 53151472125 (completed, success, created 14:24:59Z). Żaden późniejszy run; na 505b8c6fd0 brak runu bridge. | spełnione |
| K1b: czasy obu jobów i kroków | `gh api repos/.../actions/runs/53151472125/jobs`: job contract 164591411815 14:25:04 -> 14:28:38 = 214 s, krok contract 14:25:52 -> 14:28:36 = 164 s; job probe 164591412247 14:25:01 -> 14:33:43 = 522 s, krok probe 14:26:12 -> 14:33:35 = 443 s. Zgodne z raportem Operatora. | spełnione |
| K1c: trafienie / brak cache z logów | `gh run view 53151472125 --log`: "Restore Tauri probe cargo target cache": "Cache not found for input keys: bridge-probe-Linux-rust-1.100.1-2b79ad7..." (MISS); "Post Restore...": "Cache saved with key: bridge-probe-...2b79ad7..." (14:33:40). Job contract nie ma kroku cache (potwierdzone w listingu kroków). | spełnione |
| K1d: rozmiar cache | `gh api repos/maciejsieracki/The-Game/actions/caches?key=bridge-probe-...` oraz `.../actions/caches`: HTTP 403 "Access to this GitHub Actions path is not permitted through this proxy". W logu brak linii z rozmiarem cache. | niespełnione (niemierzalne, patrz niżej) |
| K1e: czekanie do 20 min na przebieg w toku | `status` runu 53151472125 = completed; nie było przebiegu w toku. | nie dotyczy |
| K2a: pierwszy przebieg bez cache osobno od kolejnych | Probe 53151472125 = MISS (pierwszy zapis klucza). Baseline 53128574614 (570ef9bed5) nie ma kroku cache. Kolejnych przebiegów po b818 brak. | spełnione |
| K2b: czas do zielonego całego workflow = max z jobów | max(214 s, 522 s) = 522 s (8 min 42 s). Baseline: job 164519668869 10:56:16 -> 11:12:49 = 993 s; krok 10:57:39 -> 11:12:44 = 905 s. Różnica -471 s (job), -462 s (krok). Arytmetyka zgodna z raportem Operatora. | spełnione |
| K2c: czerwień = przyczyna plik:linia | Brak czerwieni: wszystkie joby i kroki success; jedyny skipped to "Test logs (only on failure)". | spełnione |
| K3a: git diff --check | `git diff --check 505b8c6fd0..HEAD`: rc 0, bez wyjścia. | spełnione |
| K3b: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 505b8c6fd01dcab5e81a40b5e778269ab1589c80 --head HEAD`: "new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s)", rc 0. | spełnione |

Kryteria niemierzalne osobno:
- Rozmiar cache bridge-probe (K1d): API cache zwraca 403 przez proxy, log go nie podaje. Powód: ograniczenie dostępu, nie błąd raportu.
- Czas CPU user/sys z dispatchu: GitHub Actions nie podaje CPU w logach (przeszukany pełny log 53151472125: brak linii z user/sys CPU; trafienia "user" to wyłącznie ssh-user i ścieżki). Powód: brak danych w źródle, nie zaniedbanie Operatora.

Uwagi weryfikacyjne (nieblokujące):
- Pre-podziałowe przebiegi jednojobowe na commitach będących przodkami b818d9cfa5 nie były w tabeli Operatora: 1648002572 (run 53136601541, job 12:12:07 -> 12:28:10 = 963 s) i 319f33ba49 (run 53143813822, job 13:17:37 -> 13:33:53 = 976 s). Razem z 570ef9bed5 (993 s) daje to zakres przed podziałem 963-993 s. Kierunek wniosku (probe 522 s) nie zmienia się, ale "przed" jest szeregiem, nie jednym punktem.
- Zarzut 3 podaje "Diff = 2 pliki". Zakres względem bazy to 3 pliki (00-dispatch, 10-operator, 12-obrona); 2 pliki dotyczą tylko commitu obrony f6d6f88ff2. Nie ma to wpływu na allowlistę ani na wynik.

BLOKADY: brak blokad procesu. Niemierzalne: rozmiar cache (403 proxy) i czas CPU (brak w logach CI), jak wyżej.

RUNDY: 1/10 (Final Control R1).

ORZECZENIA PER ZARZUT (brak odpowiedzi na zarzuty, więc każdy liczy się jak PRZYJMUJĘ; poniżej ocena treści w f6d6f88ff2):
1. NAPRAW (już wprowadzone w f6d6f88ff2, bez dalszej zmiany): sekcja BLOKADY w 10-operator-r1.md zawiera "NIEZREALIZOWANE K1 (rozmiar cache)" z przyczyną (403 z API cache, potwierdzone ponownie przez Final Control). Nie jest to już tylko notka w treści K1.
2. NAPRAW (już wprowadzone w f6d6f88ff2, bez dalszej zmiany): BLOKADY zawiera "NIEZREALIZOWANE (czas CPU user/sys)" jako niezrealizowany punkt, nie tylko ograniczenie. Teza o braku CPU w logach CI potwierdzona.
3. NAPRAW (już wprowadzone w f6d6f88ff2, bez dalszej zmiany): K2 nie przypisuje już spadku do "efektu podziału jobów". Tekst mówi: układ jest zgodny z podziałem, ale pomiar nie potwierdza go jako przyczyny; różnią się commity (570ef9bed5 vs b818d9cfa5) i runnery; obie strony bez trafienia cache; brak pomiaru wyizolowanego. Liczba "2 pliki" z zarzutu jest nieprecyzyjna (patrz uwagi wyżej), bez wpływu na wynik.

NASTĘPNY KROK: Brak poprawek wymaganych przed integracją. Opcjonalnie (nie blokuje): w kolejnym pomiarze z trafieniem cache dopisać do tabeli K2 dwa przedpodziałowe przebiegi (963 s, 976 s). Po integracji, jeśli potrzebny rozmiar cache lub CPU, wymaga to dostępu poza proxy, decyzja właściciela.

DEPLOY/PUSH: NIE WYKONANO

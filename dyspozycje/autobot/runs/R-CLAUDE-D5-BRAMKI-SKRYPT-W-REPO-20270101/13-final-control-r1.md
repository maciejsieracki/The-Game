STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO-20270101
GOAL: Poz. 209: jeden skrypt w repo uruchamiający lokalnie bramki CI (tools/), z inwentarzem job CI -> bramka lokalna i opisem w tools/README.md; test K2 czerwieni nowy krok testowy CI bez odpowiednika.
ZMIANY/COMMIT: Stan oceniany: 997b5a8fcb (claude-wip/d5-bsr). Baza 06de08b323c26c2fd6643027e11b2d6b63054866 jest przodkiem (merge-base zgodny). Zakres zmian = allowlista: tools/README.md, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs (+ katalog runu). Poza allowlistą: brak zmian w gra/, .github/, src-tauri/. Nic nie commitowano i nie pushowano.
TESTY:
Pomiary K1-K3 (stan 997b5a8fcb, świeży worktree detached, usunięty po pomiarze):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: inwentarz i tabela CI -> bramki lokalne z powodami | `ls .github/workflows/*.yml` = 14 plików; wiersze tabeli w tools/README.md = 14; zbiory identyczne (diff pusty). Mapa: 14 wpisów workflowy, brak różnic względem plików; każdy wpis ma `lokalne` albo `tylkoCI`. Tabela jest na poziomie workflowu (kolumny: bramki lokalne, liczba rozbieżności, część tylko CI); szczegóły jobów są w mapie (`lokalne`, `rozbieznosci` z `powod`, `tylkoCI`). | spełnione (z uwagą: tabela nie rozbija na joby, rozbicie jest w mapie) |
| K2: test czerwieni krok CI bez odpowiednika (kontrola negatywna) | `node --test tools/bramki-przed-push.test.mjs`: 88/88 pass. Mutacja w kopii worktree: na początku `k2Problems` dodano `return []` (przy MUT_K2=1) -> `K2 tools-testy (negative control)` = not ok (pass 0 fail 1). Plik przywrócony z kopii, `git diff --stat` czysty. | spełnione |
| K3a: `node --test tools/*.test.mjs` zielone | 27 plików `tools/**/*.test.mjs` uruchomionych pojedynczo: suma 932 pass, 0 fail, 0 skipped, 0 todo, 0 plików FAILFILE. | spełnione |
| K3b: `git diff --check` czysto | `git diff --check 06de08b323c2 997b5a8fcb` bez wyjścia, kod 0. | spełnione |
| K3c: bramka języka 0 trafień | `node tools/i18n/check-new-code-en.mjs --base 06de08b323c2 --head 997b5a8fcb` -> `new-code-en: 0 hit(s); 0 warning(s); 50 in-scope added line(s) in 1 file(s) checked`, exit 0. Uwaga: skanowane są tylko pliki kodu (pliki .md poza zakresem skanu). | spełnione |
| Dispatch: bez zmiany progów i bez zmian .github | `git diff --name-only 06de08b323c2 997b5a8fcb` = tylko tools/README.md, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs oraz 00-dispatch.md. | spełnione |
| Dispatch: długich buildów nie uruchamiać, jeśli wolnego < 8 GB | Nie uruchomiono żadnego długiego builda ani cargo. Stanu wolnego miejsca nie mierzono, bo nie było czego mierzyć (nic nie zbudowano). | nie mierzono (brak powodu do pomiaru: nie uruchomiono buildów) |
| Dispatch: poz. 209 i zakres CI | Pomiar K1-K3 wyżej. Pełne wykonanie kroków CI (cargo, Chromium, Playwright) poza zakresem zadania i nie wykonano. | nie mierzono (poza zakresem dispatchu) |

Ustalenia zarzutów (weryfikacja tez na 997b5a8fcb):
- Zarzut 2: teza "bramka robi to samo co krok CI" jest już nieprawdziwa w stanie 997b5a8fcb. Mapa (`tools-testy-wszystkie`) i tools/README.md (sekcja "Testy tego katalogu") mówią, że bramka odrzuca plik bez testów, a liczniki pominiętych/todo i zgodność z indeksem git robi tylko CI. Sprawdzone ręcznie: pusty plik `*.test.mjs` daje n=1 i `ok 1 - <plik>`, więc bramka go odrzuca (FAIL), zgodnie z CI (`tools-testy.yml` linia 140-144).
- Zarzut 3: krok `Test clean-test-binaries.sh (as root...)` jest już w `tylkoCI` wpisu `tools-testy.yml` w mapie oraz w wierszu tabeli README (kolumna "Część tylko CI").
- Zarzut 1: test "K2 tools-testy (negative control)" wywołuje tę samą funkcję `k2Problems`, którą używa test rzeczywistego workflowu; mutacja `return []` czerwieni kontrolę (patrz tabela K2).
- Zarzut 4: w tools/README.md przy "ok. 45 s" jest już dopisek "zależnie od obciążenia hosta" oraz pomiar pod obciążeniem 62,6 s. Nota spełniona.

Nowe ustalenie (nie zgłoszone w zarzutach, potwierdzone pomiarem): tools/README.md:63 podaje "806 testów w `tools/`", a pomiar dał 932 testy (pass 932, fail 0) w 27 plikach. Liczba jest nieaktualna.

BLOKADY: brak blokad technicznych. Worktree usunięty (`git worktree list` bez wpisu fc-I-SKRYPT). Nie zmieniano kodu ani katalogów poza raportem.
RUNDY: 1/10
NASTĘPNY KROK: Jedna drobna poprawka w tools/README.md:63 ("806 testów" -> aktualna liczba 932 albo zapis bez liczby), potem ponowny pomiar `node --test` po plikach. Nie wymaga decyzji człowieka.
DEPLOY/PUSH: NIE WYKONANO

WERDYKT ZARZUTÓW:
1. ODDAL: zarzut nieaktualny. Test K2 negative control używa wspólnej funkcji `k2Problems`; mutacja czerwieni kontrolę.
2. ODDAL: zarzut nieaktualny. README i mapa opisują już zakres bramki zgodnie z CI; plik bez testów jest odrzucany.
3. ODDAL: zarzut nieaktualny. Krok clean-test-binaries jest w `tylkoCI` mapy i w wierszu tabeli README.
4. ODDAL: nota spełniona; dopisek o obciążeniu hosta już jest w tools/README.md:62-63.
5. NAPRAW (nowe ustalenie, drobne): tools/README.md:63 "806 testów w `tools/`" zmienić na aktualną liczbę (932 w pomiarze) albo usunąć liczbę.

DEFENSE: potrzebna jedna drobna poprawka (punkt 5) przed integracją. Wada nie zmienia wyniku K1-K3, więc werdykt PASS-WITH-NOTES, nie FAIL.

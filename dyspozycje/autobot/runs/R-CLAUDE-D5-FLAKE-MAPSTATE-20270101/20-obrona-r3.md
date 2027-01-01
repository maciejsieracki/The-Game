# 20-obrona-r3 — R-CLAUDE-D5-FLAKE-MAPSTATE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FLAKE-MAPSTATE-20270101
GOAL: Poz. 217: niestabilność `src-tauri/frontend-v2/src/main.mapState.test.mjs` (z poz. 198, nie odtworzona): 20 powtórzeń, przyczyna albo zapis w rejestrze.

## ZMIANY/COMMIT

Obrona r3: naprawa zarzutów 1 i 2 Evaluatora r3. Bez zmian w kodzie testu, `tools/**`, `src-tauri/frontend-v2/src/`, `gra/` i bez zmiany brancha poza allowlistą.

Zmienione pliki (allowlista: katalog runu; `git add` po nazwie, bez `git add -A`):
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/10-operator-r1.md`: zarzut 2 (pomiar wariantu tdat, wiersz tabeli K1, proweniencja, BLOKADY, zakres K1 obejmujący obie definicje kD).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/14-operator-r2.md`: zarzut 1 (zdanie o bazie) i aktualizacja statusu wariantu tdat.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/16-obrona-r2.md`: zarzut 1 (SHA obrony) i odpowiedź 2 (skorygowana).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/18-operator-r3.md`: zarzut 1 (zdanie o bazie, usunięta prośba o korektę dispatchu) i punkt 4 (stan wariantu tdat).
- `dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/20-obrona-r3.md`: ten raport.

Commit tej rundy: w polu `commit` odpowiedzi (w treści raportu SHA nie jest wpisany, bo to cykl).

## TESTY

- Zarzut 2, nowy pomiar (wariant tdat): `TZ=UTC`, `FAKE_NOW_ISO=2027-01-28T23:59:00Z`, `LANG=pl_PL.UTF-8`, `LC_ALL=pl_PL.UTF-8`, bez obciążenia, `bash /tmp/claude-0/s/978716030049/scratchpad/flms/run.sh tdatUTC 20 0` (preload poza repo, ten sam co w r1). Wynik: 20/20 przebiegów rc 0, `# fail 0`, `# pass 23` w `run20.log`; wall 14,5–15,2 s; artefakty `/tmp/claude-0/s/978716030049/scratchpad/flms/tdatUTC/` (`summary.txt`, 20 wierszy, `DONE`).
- Ograniczenie: `setlocale: cannot change locale (pl_PL.UTF-8)`; locale pl_PL nie jest zainstalowany w sandboxie (`locale -a` bez pl). Przebiegi wykonano w locale C. To jedyne odstępstwo od warunków wariantu tdat.
- Zarzut 1: weryfikacja bazy: `git show 61c74de5c8:dyspozycje/autobot/runs/R-CLAUDE-D5-FLAKE-MAPSTATE-20270101/00-dispatch.md` linia 9 → `BAZA: 5018a5b10b1cd78d7a332805e673d8b38171631d`; `grep -c bd15a8edc9` w tym pliku → 0; `git cat-file -t 5018a5b10b1cd78d7a332805e673d8b38171631d` → `commit`; `git merge-base --is-ancestor 5018a5b10b 82a4230780` → przodek (rc 0).
- `grep -nE 'bd15a8edc9e1|korekt.*dispatch|Korekt dispatchu' ...` w katalogu runu: jedyne trafienie to odpowiedź 2 w `16-obrona-r2.md`, gdzie zdanie opisuje i koryguje błąd; żadnej prośby o korektę dispatchu do orkiestratora nie pozostało.
- `git diff --check`: czysto (rc 0).
- Bramka języka, zakres z dispatchu (`node tools/i18n/check-new-code-en.mjs --base 5018a5b10b --head HEAD`): `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked`, rc 0. Zakres to wyłącznie pliki `.md` runu; wynik nie dowodzi czystości kodu (zastrzeżenie z rund 2 i 3 bez zmian, szerszy zakres w `14-operator-r2.md`).
- Cargo: nie uruchamiano; katalog `.target` nie powstał, nic do usunięcia.

## ODPOWIEDZI NA ZARZUTY EWALUATORA

1. PRZYJMUJĘ. Zarzut trafny: w `14-operator-r2.md` (ZMIANY/COMMIT), `16-obrona-r2.md` (odpowiedź 2) i `18-operator-r3.md` (KOREKTY punkt 3 oraz NASTĘPNY KROK) twierdzono, że dispatch podawał bazę `bd15a8edc9`. Naprawa:
   - `14-operator-r2.md`: zdanie o nieistniejącej bazie zastąpione stwierdzeniem, że baza `5018a5b10b1cd78d7a332805e673d8b38171631d` jest zgodna z dispatchem (linia 18); `bd15a8edc9` to skrócony SHA commitu Operatora r2. Usunięto też błędne `b996f673b7/a9325c4561`.
   - `18-operator-r3.md`: punkt 3 przepisany (baza zgodna z dispatchem, „Dispatch nie wymaga korekty”); w NASTĘPNYM KROKU usunięto „korekta bazy w dispatchu”.
   - `16-obrona-r2.md`: odpowiedź 2 skorygowana na PRZYJMUJĘ z uzasadnieniem (dowód: linia 9 dispatchu, `grep -c` → 0).
   Dowód: `grep -n 'bd15a8edc9' .../14-operator-r2.md .../18-operator-r3.md` → tylko linia wyjaśniająca prefiks SHA, bez twierdzenia o bazie.

2. PRZYJMUJĘ. Zarzut trafny: K1 zmierzono tylko dla definicji FC. Naprawa: zmierzono wariant tdat (20 przebiegów, 20/20 zielone, patrz TESTY) i dopisano go do tabeli K1 w `10-operator-r1.md` (wiersz „tdat”, proweniencja: artefakty `scratchpad/flms/tdatUTC/`). Ograniczenie (locale pl_PL niezainstalowany) zapisano w tabeli i w BLOKADACH. Zakres K1 w BLOKADACH: obie definicje kD. Poz. 217 nie zamknięto jako zbadanej pod wszystkimi warunkami poz. 198; zapisano, że zamknięcie zależy od rejestru (orkiestrator) i od decyzji o przyjęciu 106 przebiegów bez odtworzenia (80 kD/obciążenie, 20 tdat, 6 stref TZ). Dowód: `10-operator-r1.md` linie 41, 43, 70, 72–73; `14-operator-r2.md` punkt 1 (wariant tdat, aktualizacja); `18-operator-r3.md` punkt 4 i BLOKADY.

## BLOKADY

- Flake NIE został odtworzony: 106 przebiegów w warunkach poz. 198 (80 kD i pod obciążeniem, 20 tdat, 6 stref TZ), 0 czerwieni. Czerwień FC (135/136, rc=1 na poziomie pliku) nie została odtworzona. Przyczyna nie ustalona; bez odtworzenia nie ma poprawki testu (K2).
- Wariant tdat przebiegł w locale C (pl_PL niezainstalowany w sandboxie); to jedyne ograniczenie K1.
- Poz. 217 nie zamknięta w rejestrze (prowadzi orkiestrator).
- Brak pomiaru CPU (user+sys) dla serii obciążonych, poza jednym pomiarem bazowym.
- Trailer commita: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`; obowiązujące wytyczne atrybucji sesji wymagają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano wytyczne sesji (jak w rundzie 2); drugi wiersz `Claude-Session` zgodny z dispatchem.

## RUNDY

RUNDY: 3/10 (runda 3 wg dispatchu; obrona r3 na zarzuty Evaluatora r3 do Operatora r3)

## NASTĘPNY KROK

Evaluator: sprawdzić odpowiedzi 1–2, wiersz „tdat” i proweniencję w `10-operator-r1.md`, oraz korekty bazy w `14-operator-r2.md`, `16-obrona-r2.md` (odpowiedź 2) i `18-operator-r3.md`. Final Control: zdecydować, czy przyjąć „nie odtworzono w 106 przebiegach, zakres K1 obejmuje kD FC i tdat (tdat w locale C)” jako zamknięcie K1/K2, czy zlecić rundę z zapisem stderr przy czerwieni. Orkiestrator: decyzja o wpisie poz. 217 w rejestrze.

DEPLOY/PUSH: NIE WYKONANO

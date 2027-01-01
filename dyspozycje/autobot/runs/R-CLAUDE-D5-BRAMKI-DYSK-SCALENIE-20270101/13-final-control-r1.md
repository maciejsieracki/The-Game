# 13-final-control-r1 — R-CLAUDE-D5-BRAMKI-DYSK-SCALENIE-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-DYSK-SCALENIE-20270101
GOAL: Scalić wip claude-wip/d5-bdsm (3e8faf5f73) do gałęzi poz. 199 (7a0cea910f) bez rebase; konflikt w tools/bramki-przed-push.test.mjs rozwiązany jako suma obu stron; K2 zielone; K3 czysto.
ZMIANY/COMMIT: Stan badany: 8c11bf2e7699d11552b63bd92c5793edcc9360ed (gałąź claude-wip/d5-bdsm). Merge f5c78fc7583f (parenty 990361abf0 i 3e8faf5f73, bez rebase). Obrona: 8c11bf2e76 (tylko runs/…-SCALENIE…/12-obrona-r1.md, +56 linii). Zakres względem bazy 7a0cea910f: 78 plików (tools/: 2; katalog tego runu: 3; poza tym: 73). Przy 73: 15 plików kodu/konfiguracji (.github/workflows, rust-port/**, src-tauri/frontend-v2/**, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md) identycznych z wip, 58 plików runów innych tematów pochodzących z bazy (nie z wip). gra/: 0 zmian. Wynik względem wip: tylko tools/ oraz katalogi runów. Mapa bramek identyczna z wip.

## Kroki i weryfikacja (świeży worktree detached na 8c11bf2e76, usunięty na końcu)

Merge-base z bazą: 7a0cea910f (potwierdzone). Baza nie jest przodkiem wip; wspólny przodek wip i bazy to 8169b5f0f6 (baza ma 10 commitów spoza wip, wip ma 60 spoza bazy).

## TABELA K1 (kryteria z dispatchu; dopisków rund brak, runda 1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1a: git merge 3e8faf5f73 bez rebase | `git log --format='%H %P' -4`: f5c78fc7583f ma parenty 990361abf0 i 3e8faf5f73; brak rebase (wip nie jest przodkiem zmienionego łańcucha) | spełnione |
| K1b: konflikt jako suma obu stron | `git merge-tree --write-tree 990361abf0 3e8faf5f73`: jedyny konflikt to tools/bramki-przed-push.test.mjs. Nazwy testów (grep `^test(`): baza 85, wip 87, wynik 88, unikalne 88 (brak duplikatów). Nazwy bazy brakujące w wyniku: 0. Nazwy wip brakujące w wyniku: 0. Unia baza+wip = 88 = wynik | spełnione |
| K1c: wszystkie testy obu stron zostają | Z tabeli K1b: wynik = unia nazw obu stron. Wip nie ma testu „main: SIGTERM during a cargo gate…”, bo jego linia rozgałęzienia nie zawiera commitu 341215ae22 z bazy; wynik go zachowuje jako test bazy. Wip ma 3 testy nieobecne w bazie (K-SJSC, K2 slow, K2 slow mutation), wszystkie w wyniku | spełnione |
| K2a: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` zielone | tests 942, pass 942, fail 0, skipped 0, exit 0 (real 2m37s, user 1m42s, sys 28s) | spełnione |
| K2b: cofnięcie sprzątania nadal czerwieni | Mutacja w kopii: `cleanup()` w tools/sprzatanie-biegu.mjs:57 zwraca [] (no-op). `node --test tools/sprzatanie-biegu.test.mjs tools/bramki-przed-push.test.mjs`: tests 96, pass 89, fail 7 (cargo target cleanup; SIGTERM cargo gate; cleanup removes only…; reserve registers…; adopt registers…; abort SIGTERM runs cleanup; abort normal exit runs cleanup). Plik przywrócony z kopii, cmp OK | spełnione (ograniczenie: mutacja to no-op cleanup, nie cofnięcie całego commitu; commit sprzątania nie był wskazany w dispatchu) |
| K3a: git diff --check czysto | `git diff --check 7a0cea910f HEAD`: rc 0; `git diff --check 3e8faf5f73 HEAD`: rc 0 | spełnione |
| K3b: bramka języka 0 trafień w liniach własnych | Polecenie z mapy (i18n-kod-en, --push --check-merged-side, base-candidate origin/rust-port-wip/civ3-*): exit 0; „new-code-en: 0 hit(s); 0 warning(s); 449 in-scope added line(s) in 9 file(s) checked; own commits 12; merges not linted 1”. Linie z wip nie przepisane: wip→HEAD w tools/ to różnice w testach i base-side moduły; usunięte linie wip w pliku testów (5) to reindent bloku try/finally pochodzący z bazy, nie przepisanie linii wip | spełnione |

Kryteria niemierzalne: brak.

## TABELA ZARZUTÓW (brak odpowiedzi w tekście zadania = zarzut liczony jako PRZYJMUJĘ; Obrona r1 odpowiedziała w commicie 8c11bf2e76)

1. Nagłówek „brak ustaleń” (nie zarzut). Żadnego ustalenia do naprawy nie znalazłem. Rozstrzygnięcie: nie dotyczy.

2. Zakres scalenia poza allowlistą — ODDAL (zaakceptowane świadomie przez FC, bez zmiany kodu).
   Zweryfikowane: zakres 78 plików (nie 76 jak w zarzucie); 73 poza tools/ i katalogiem runu. Z tego 15 to kod/konfiguracja identyczne z wip (HEAD vs wip poza tools/ i runami: bez różnic), a 58 to pliki runów innych tematów pochodzące z bazy 7a0cea910f, a nie z wip (zarzut przypisuje je wip — drobna nieprecyzyjność). Dispatch wprost wymaga „Treść z wip wchodzi scaleniem”, więc zakres jest zgodny z celem, ale pozostaje sprzeczny z samym zdaniem ALLOWLISTA (tools/**, katalog runu). Akceptacja FC dotyczy tej sprzeczności.

3. Deadline tools/bramki-przed-push.test.mjs:1579 120000 → 600000 ms — ODDAL (zmiana uzasadniona pomiarem).
   Zweryfikowane: przy 120000 ms test „main: SIGTERM during a cargo gate…” pada (pass 0, fail 1; komunikat: „the run made its temporary cargo target before the deadline”, czas 120 s). Przy 600000 ms przechodzi. Asercje bez zmian (diff: tylko linia deadline i komentarz). Zmiana wyłącznie czasowa, konieczna dla zielonego K2 na tej maszynie.

4. Niezależne odtworzenie merge — ODDAL (zarzut prawdziwy, potwierdzony).
   Zweryfikowane: odtworzenie `git merge-tree` różni się od f5c78fc tylko w pliku konfliktu (wersja ze znacznikami) i w runs/…/10-operator-r1.md. Tyle samo co w zarzucie. Puste bloby: 21 w bazie, 21 w wip, 21 w HEAD, ten sam zbiór ścieżek w bazie i HEAD — są sprzed tego scalenia, nie z git add --intent-to-add. Obrona r1 poprawnie przyjęła tezę; w commicie Obrony zdanie „21 pustych blobów w HEAD i wip” jest prawdziwe, ale nie wynika z tego scalenia.

## Uwagi (bez wymogu poprawki przed integracją)

- Zarzut 2 liczy 76 plików; zmienionych jest 78 (tools 2 + run 3 + poza tym 73). Liczba 73 jest poprawna.
- K2b jest mutacją no-op cleanup(), nie cofnięciem konkretnego commitu sprzątania. Wynik czerwony jest jednoznaczny (7 testów).
- Wpływ zarzutu 3 na czas: bramki przed cargo (w tym i18n-kod-en) na obciążonej maszynie przekraczają 120 s; to dotyczy testu, nie bramek produktu.

## TESTY (podsumowanie)

- node --test (K2a): 942/942 zielone, exit 0.
- Mutacja cleanup (K2b): 7 czerwonych z 96, plik przywrócony.
- Test SIGTERM przy 120000 ms: czerwony (potwierdza konieczność zarzutu 3).
- Bramka języka (K3b): 0 trafień, exit 0.
- git diff --check (K3a): czysto.
- Zero plików w gra/.
- Brak npm/cargo w tej rundzie (testy node; brak cargo target, brak pozostałości bramki-cargo-* w /tmp ani w scratchpadzie).

## BLOKADY

Brak blokad technicznych. Sprzeczność allowlisty z celem scalenia (zarzut 2) jest świadomie zaakceptowana przez FC; nie wymaga decyzji człowieka, bo dispatch ją przewiduje.

## RUNDY

1/10. Werdykt tej rundy: PASS-WITH-NOTES, defenseNeeded=false.

## NASTĘPNY KROK

Integracja orkiestratora i READY_FOR_DEPLOY zgodnie z obiegiem (poza zakresem FC). Żadnych pushów, merge'y, PR ani deployu nie wykonano.

DEPLOY/PUSH: NIE WYKONANO

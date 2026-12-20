STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-HARNESS-NEWGAME-B-20261220
GOAL: harness:newgame rc=0 przy samych oczekiwanych różnicach, rc!=0 przy nowej.
ZMIANY/COMMIT: 66570c4fc (merge-base z d80caffd8 = d80caffd8; 6 plików w allowliście; autor Claude, stopka Claude-Session).
TESTY (FC, ponownie): harness:newgame --no-png rc=0 oczekiwane=120 known_bug=6 nieoczekiwane=0 nieaktualne=0; npm run check rc=0; node --test 61/61; git diff --check czysto; mutacje M01-M03, M14, M33 WYKRYTE (nieoczekiwane>0), błędów 0. Pełne 34/34 nie powtórzone (czas); wynik operatora spójny z próbką.
BLOKADY: dysk 100% (9,6 MB) — świeży worktree niemożliwy; użyto czystego worktree operatora (HEAD=66570c4fc, status czysty), TMPDIR=/dev/shm.
UWAGI: ASYNC_QUERY_DEFAULT (2 wpisy) z komentarza kodu, nie z pomiaru natywnego; KNOWN_BUG_Q27 osobno (rc=0, --fail-on-known-bug rc=3).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (zwolnić dysk).
DEPLOY/PUSH: NIE WYKONANO

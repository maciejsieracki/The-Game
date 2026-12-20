STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-HARNESS-NEWGAME-B-20261220
GOAL: harness:newgame rc=0 przy samych oczekiwanych różnicach, rc!=0 przy nowej.
ZMIANY/COMMIT: oceniono 66570c4fc (diff vs d80caffd8: 6 plików, wszystkie w allowliście tools/dom-harness/** + README frontend-v2; brak kodu produktu/gra/Rust). Autor Claude, stopka Claude-Session OK.
TESTY (własne; świeży worktree niemożliwy: dysk 100% / 11 MB wolnego, `git worktree add` ENOSPC; użyto worktree operatora op-hb-wt, czysty, HEAD=66570c4fc):
 - harness:newgame --no-png: rc=0, oczekiwane=120 known_bug=6 nieoczekiwane=0 nieaktualne=0 (zgodne z raportem; 124 vs 120 = PIX_DERIVED 4 pominięte przez --no-png).
 - baza minus 1 wpis: rc=1, nieoczekiwane=1. Baza bez KNOWN_BUG_Q27: rc=1, nieoczekiwane=6. --fail-on-known-bug: rc=3.
 - node --test: 61/61. git diff --check: czysto.
 - NIE ZMIERZONO ponownie z powodu ENOSPC: `npm run check` (mój bieg rc=1 tylko przez ENOSPC w git archive; raport operatora rc=0, check.log niezgodnych=0) oraz mutate (błąd zapisu entry-web.js ENOSPC). Raport operatora mutate-all.txt: 34/34 WYKRYTA, 0 błędów — spójny z kodem (wykryta = rc 1 i nieoczekiwane>0).
 - Przegląd kodu: dopasowanie ścisłe (scenario+kind+part+hash pełnej treści), brak wildcardów, COVER/ERR/ASSERT/MISSING nigdy do bazy, viewport spoza wpisu = nieoczekiwane, stale = rc 1.
BLOKADY: brak w kodzie; środowiskowo dysk pełny.
UWAGI: (1) ASYNC_QUERY_DEFAULT (2 wpisy) wpisane jako oczekiwane na podstawie komentarza w kodzie, nie pomiaru w natywnym biegu — do potwierdzenia, nie wada zakresu. (2) KNOWN_BUG_Q27 jako osobna kategoria bug:true z rc=0 — uzasadnione w raporcie, zgodne z dispatchem. (3) PIX nie sprawdzany w mutate (jak dotąd). (4) Rekomendacja dla orkiestratora: przed FC zwolnić dysk i powtórzyć `npm run check` + mutate.
RUNDY: 1/5
NASTĘPNY KROK: Final Control (po zwolnieniu dysku).
DEPLOY/PUSH: NIE WYKONANO

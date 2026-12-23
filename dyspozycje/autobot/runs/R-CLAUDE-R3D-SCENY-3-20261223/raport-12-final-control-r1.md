STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SCENY-3-20261223
GOAL: nowe sceny web_compare (metale wg ery, zwierzęta, obóz barbarzyńców, ulepszenia na wzgórzach), frame+ROI, negatyw DROP_OBJECT rc=1, medium/high, progi bez zmian.
ZMIANY/COMMIT: 525615d5c; baza 8feebfe6f jest przodkiem (merge-base OK). 45 plików, wszystkie w allowliście (tests/gpu_web_compare.rs, tools/web_compare/**, rust-renderer.yml lista high +metals camps hills, runs/<ID>/). Brak zmian renderer/src, src-tauri, gra/.
TESTY (świeży worktree FC, własny target, usunięty):
- cargo test --features gpu --test gpu_web_compare rc=0.
- run.sh metals animals camps hills medium rc=0 (4/4 PASS).
- ten sam zestaw high rc=1: FAIL tylko animals ROI animal@10,8 20x19 SSIM 0.8597 (frame PASS) — teza raportów potwierdzona co do liczby.
- negatywy DROP_OBJECT high: metals rc=1, camps rc=1.
- actionlint rc=0; git diff --check rc=0.
Tez raportów nie podważono. Sceny poprzednie (13) nie przemierzane ponownie przez FC — zmierzone przez Operatora i Evaluatora.
BLOKADY/UWAGI: bramka dosłowna „run.sh all high rc=0” niespełniona przez animals; zgodnie z dispatchem raportowane bez naprawy renderera/progów, animals poza listą high CI z komentarzem — decyzja orkiestratora (ew. ABC #183). Mały margines negatywu metals; camps bez ścieżki runtime DTO (osobny temat).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

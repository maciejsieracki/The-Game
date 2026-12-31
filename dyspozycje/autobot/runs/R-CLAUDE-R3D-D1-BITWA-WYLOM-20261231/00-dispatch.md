# DISPATCH R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231 (dział D1 RENDERER, poz. 66 SCENA-BITWA-WYLOM)
## WYZWALACZ
Wyłom w murze i rozbita brama (gruz, ukryte panele, brakujący odcinek) nie mają sceny porównanej z webem.

## MODEL
Operator / Evaluator / Obrona / Final Control: SONNET, effort HIGH (praca 3D, decyzja właściciela 2026-12-30). ŚCIEŻKA: A (Workflow). DOMAIN: GAME. RUNDA: 1/10.
## KONTEKST
Web (pin 07d2fbd72): gra/src/battle/battleScene.ts `_breachWallTile` (ok. 7638), `_breachGate` (ok. 7757), `_destroyTowerAtRow` i wszystko, co wołają.
Port: rust-port/renderer/src/battle/dynamics.rs (`breach_wall_tile`, `breach_gate`, `breach_wall_tile_fort`), sceny bitewne w tests/gpu_web_compare.rs, tools/web_compare, rust-renderer.yml. Istnieją sceny oblężenia (poz. 29, 41) — użyj ich wzorca.

## NAJPIERW
Tabela: każda zmiana sceny przy wyłomie i rozbiciu bramy w webie (plik:linia) i czy port ją robi i czy okno gry ją wywołuje.

## GOAL
Stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.

## KRYTERIA KOŃCA
1. Sceny po wyłomie i po rozbitej bramie z ROI na gruz, brakujący odcinek, ukrytą bramę i zniszczoną wieżyczkę (run.sh medium i high, rc 0, progi bez zmian).
2. Test danych: gruz (liczba, położenie, obrót, kolor) i ukryte elementy zgodne z webem.
3. Negatywy czerwone: brak gruzu, segment muru nieukryty, brama nieukryta, inne ziarno gruzu.
4. Różnice naprawione w rendererze z pomiarem przed i po.
5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Scena, w której web i port nie wykonały wyłomu, przejdzie porównanie: pokaż różnicę między klatką przed i po wyłomie po obu stronach i obejrzyj klatki.

## REGUŁA WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24, zasada 13 w CLAUDE.md na claude/rust-sivvrn)
Jeśli masz pytanie, najpierw sprawdź w kodzie gry webowej (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, git show i git grep w gra/src), czy nie ma rozwiązania i konkretnego sposobu działania. Jeśli jest, przyjmij je tak jak w wersji webowej, bez pytania, i zapisz w raporcie z plik:linia. Pytanie (DECISION_REQUIRED) zgłoś dopiero, gdy widzisz konflikt, nierozwiązany problem albo coś w webie nie jest przedstawione, lub gdy sprawa jest spoza gry (allowlista, limit rund, uprawnienia, środowisko). Dotyczy to też uwag Final Control oznaczonych jako decyzja człowieka.

## REGUŁA KOD-EN (od wip 25752064e, blokuje CI: code-language.yml)
Komentarze i nazwy testów w kodzie po angielsku, bez polskich znaków. Dane gry w kodzie oznacz `i18n-allow: <powód>` albo wpisem w tools/i18n/kod-en-dopuszczenia.tsv (wpis tylko, gdy plik jest na allowliście). Sprawdź krokiem i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty i commity zostają po polsku.
Piny weba (od wip 36fc9e5e6): używaj wyłącznie pinu z dispatchu. Nowy pin wymaga wiersza w .github/scripts/web-pins.tsv, a dla frontend-v2 także wpisu w tools/bramki-przed-push.map.json i FRONTEND_CI_PINS w jego teście; to pliki poza zwykłą allowlistą, więc zgłoś BLOCK.
CI (od wip 3a3faac48): każdy NOWY krok cargo test po fmt/Clippy w tym samym jobie ma ten sam warunek `if:` co pozostałe (strażnik tools/rust-testy-po-lint.mjs).
CI (od wip efeaf1f8a): po zmianie w rust-port/client uruchom node tools/bramki-przed-push.mjs --pelne; nowy crate z testami wymaga kroku cargo test w CI.
Sceny (od wip 8cc05aa95): każda scena z SCENES musi być w kroku high w rust-renderer.yml albo w tools/web_compare/high-exceptions.txt z powodem; nazwy scen tylko [a-z_-]. Sprawdź: node tools/check-web-compare-high.mjs (rc 0; plik jest dopiero na wip).
## ALLOWLISTA
rust-port/renderer/src/** poza src/gpu/list_cache.rs (tylko wyłom i brama), rust-port/renderer/tests/**, rust-port/renderer/tools/web_compare/**, .github/workflows/rust-renderer.yml, dyspozycje/autobot/runs/R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231/.
Równolegle inne tematy dopisują sceny do tych samych list: dopisuj WYŁĄCZNIE NA KOŃCU.
## IZOLACJA
Jeden worktree tematu, gałąź claude-wip/d1-bitwa-wylom, baza ea830e90812dad0d618f6cfe6c821a3c3ff6fa00 (świeży wip). Przed pracą git log -1 i git status --short; rozbieżność = BLOCK (nieśledzone raporty NN-*.md i .target są oczekiwane, nie commituj ich). Mutacje cofaj przez kopię pliku.

## BRAMKI
Z rust-port/renderer: cargo test bez cech i z gpu (--test-threads=1), cargo +1.100.1 clippy -D warnings (oba) i fmt --check; run.sh all medium i high z OSOBNYMI CARGO_TARGET_DIR, jeśli równolegle; po zmianie src także src-tauri --features gpu3d (clippy, test --lib) i rust-port/client cargo test; cargo +1.88 check; actionlint; node tools/check-web-compare-high.mjs; node tools/bramki-przed-push.mjs --plan i bramki szybkie; git diff --check.
## PROCEDURA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia) i poprawkę; najwyżej 10 rund.
## GRANICE
R-PROC-AUTOBOT.md §9; progi bez zmian; bez gra/ (web tylko z pinu), engine, view-model, client; bez push, merge, PR, deployu i natywnego uruchamiania aplikacji. Zmiana progu lub decyzja produktowa = DECISION_REQUIRED.
## ŚRODOWISKO
4 rdzenie dzielone: pliki robocze w /tmp/claude-0/s/218333677448/scratchpad/tmp-wylom, CARGO_PROFILE_DEV_DEBUG=0 i CARGO_PROFILE_TEST_DEBUG=0, duże katalogi usuń po użyciu.

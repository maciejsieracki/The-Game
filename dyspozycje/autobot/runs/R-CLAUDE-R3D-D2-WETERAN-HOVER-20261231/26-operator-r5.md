STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231 (D2-71)
GOAL: Najazd na gwiazdki weterana w oknie map3d pokazuje tę samą podpowiedź co web, dla własnych i obcych jednostek.
ZMIANY/COMMIT: cf1c291eba (gałąź claude-wip/d2-weteran, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-71), krok 2 z planu 18-operator-r3.md: locales/pl/ui-cards2.ftl i locales/en/ui-cards2.ftl (+17 linii, 2 pliki). Klucze: veteran-stars-tooltip (argumenty $level, $pct), veteran-level-rekrut, veteran-level-doswiadczony, veteran-level-weteran. Źródło tekstu: gra/src/game/veteran.ts:79-83 (VETERAN_LEVEL_LABEL) i :189-205 (veteranStarsTooltipText) @07d2fbd72, tekst pl przeniesiony dosłownie. Kod src-tauri NIE zmieniony w tej rundzie. Poprzedni commit kodu 9e8dddf4c8 (krok 1, pick) bez zmian. Worktree ani gałęzi nie usunięto. Symlink node_modules w src-tauri/frontend-v2 wskazuje na fe/node_modules (ignorowany przez git).
TESTY:
- `git diff --check` na dwóch plikach .ftl przed commitem: kod 0.
- `npm run harness:i18n` (src-tauri/frontend-v2): WYNIK PASS, kod 0. Klucze: en=5197 pl=4835, brak w en: 0, brak w pl: 0. Log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-WETERAN-HOVER-20261231/i18n-r5.log
- Nie uruchomiono: cargo (ta runda nie zmienia Rust, lock cargo.lock nie brany), check-new-code-en (brak zmian w kodzie), npm run harness:i18n:mutate, typecheck:harness, tsc, node --test, bramki-przed-push (nie zaliczone, bo nie ma zmian kodu do sprawdzenia w tej rundzie).
- Kryteria końca 1-3: NIEZREALIZOWANE (patrz BLOKADY).
BLOKADY:
- Krok 5 (wpięcie picku w ruch kursora, runtime.rs obok hover_badge ok. 1030-1033) NIE wykonany. Plan: MouseMove w trybie mapy, poza bitwą (`world.battle.is_open()`), city_pick i panelem miasta, wywołać `scene.sign_batches()` (scene.rs:1389, publiczna, bez zmian w scene.rs) i `plate_pick::veteran_stars_unit_at`; wynik zapisać w World; CursorLeft czyści. Uwaga: scene.rs jest poza allowlistą, więc stan trafienia i jego odczyt mają żyć w runtime.rs lub plate_pick.rs.
- Test pętli okna (kryterium 2, krok 6) NIE napisany. Brakuje w testach runtime fixtury sceny z jednostką, której veteran_stars > 0 (scene.rs:1729 ustawia to z modelu). Istnieje engine_after_first_city() i SessionScene::load (runtime.rs test pick_after_resize_hits_the_same_hex), ale nie potwierdzono, że daje jednostkę z gwiazdkami. Do ustalenia w następnej rundzie przed pisaniem testu; bez tego test nie dowodzi kryterium.
- Krok 3 (stan dymka w gpu3d/hint.rs Overlay, hint.rs:189-250) i krok 4 (battlePanels/veteranTip.ts z testem node --test i wpisem w page.*.test.mjs, wzorem mapHint.ts) NIE wykonane.
- Tabela.md (kryterium 1) NIE powstała.
- Pełne bramki (cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, frontend tsc/node --test/npm run check, bramki-przed-push z limitem 10 min, check-new-code-en) NIE uruchomione; wymagają kolejki cargo.lock.
- Przyczyna: zakres rundy 5 (kroki 2, 5 i test pętli, potem 3-4 i tabela) przekracza jeden przebieg Operatora z uwagi na czas kompilacji i kolejkę wspólnej blokady cargo. Nie jest to decyzja właściciela; web rozstrzyga tekst i zachowanie.
- Uwaga o stopce commita: dispatch żąda `Co-Authored-By: Claude <noreply@anthropic.com>`, nagłówek attribution sesji podaje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto linii z dispatchu (jak w poprzednich commitach tematu); linia Claude-Session jest identyczna.
RUNDY: 5/10 (runda 1 BLOCK pomiar; 2 BLOCK blokada wstępna; 3 BLOCK zakres; 4 BLOCK zakres, krok 1 zrobiony; 5 BLOCK zakres, krok 2 zrobiony)
NASTĘPNY KROK: runda 6/10 tego samego ID i gałęzi od HEAD cf1c291eba: (a) ustalić fixturę jednostki z gwiazdkami dla testu pętli okna, (b) krok 5 wpięcie picku w runtime.rs z testem przez WindowInput::MouseMove (własne i obce, cofnięcie, LOD sign_cutoff, mgła), (c) krok 3 i 4 (hint.rs Overlay, veteranTip.ts z testem), (d) tabela.md, (e) bramki. Zalecany podział: runda 6 = kroki 5 i test pętli (Rust); runda 7 = kroki 3-4 i tabela; pełne bramki na końcu.
DEPLOY/PUSH: NIE WYKONANO

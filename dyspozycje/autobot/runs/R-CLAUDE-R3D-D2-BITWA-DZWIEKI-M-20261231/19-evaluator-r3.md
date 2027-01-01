STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.
ZMIANY/COMMIT: ocena commita 4a1a4c65a326c9017d637fbfc45a214daecdf1f9 (gałąź claude-wip/d2-bitwa-dzwieki; kod 8a13d82d67, raport operatora 4a1a4c65a3). Baza ede04721a5185f54ba7d32edd94ec5be208996b1. Zakres diffu: 19 plików, wszystkie w allowliście runy (frontend-v2/**, gpu3d/** bez scene.rs, runs/**). Brak zmian w gra/, rust-port/**, Cargo.toml, lib.rs, scene.rs, .github/, locales/. git diff --check czysto. Ocena bez zmian w kodzie i bez commitów; worktree oceny (eval-BITWA-DZWIEKI-M-20261231-r3) usunięty, .target usunięty.

TESTY (świeży worktree na 4a1a4c65a3, cargo pod flock, RUSTUP_TOOLCHAIN=1.100.1; logi w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/):
- cargo test --features gpu3d --lib: 404 passed, 0 failed, 14 ignored, rc 0 (cargo-test.log).
- cargo clippy --features gpu3d --lib --tests -- -D warnings: rc 0 (clippy-feat.log).
- cargo clippy --lib --tests -- -D warnings (bez cechy): rc 0 (clippy-nofeat.log).
- cargo fmt --check: rc 0.
- node --test src/battlePanels/battleAudio.test.mjs src/controller/battleAudio.test.mjs src/main.cameraKeys.test.mjs: 36 pass, 0 fail.
- tsc --noEmit (frontend-v2): rc 0.
- npm run check: rc 0 (WYNIK wszystkich kroków zielony, w tym verify-port-completeness).
- npm run harness:i18n: WYNIK PASS, rc 0. npm run typecheck:harness: rc 0. npm run harness:i18n:mutate: rc 0.
- node tools/i18n/check-new-code-en.mjs --base ede04721a5185f54ba7d32edd94ec5be208996b1 --head HEAD: rc 0, 0 błędów, 5 ostrzeżeń (patrz ustalenie 4).
- Nie uruchomiono: pełnego node tools/bramki-przed-push.mjs i pełnej listy 43 plików node --test (operator podał wyniki; nie weryfikowano ponownie). Odsłuch i natywna aplikacja: NIE_ZMIERZONO.

MUTACJE (ocena, cofnięte przez kopię pliku, wynik porównany cmp):
- JS: usunięcie `audio?.teardown()` w controller/battleAudio.ts -> node --test controller/battleAudio.test.mjs: 9 pass, 1 fail (czerwone).
- Rust: usunięcie wpięcia zdarzeń w runtime.rs tick_frame (`.extend(sounds...)`) -> cargo test battle_end_reaches_main_as_a_sound: FAILED (czerwone).

KRYTERIA DISPATCHU (ocena niezależna):
1. Tabela: plik istnieje, 14 wierszy, kolumna „port po” wypełniona. Statusy w wierszach 6, 9, 13 niezgodne z definicją (ustalenie 1).
2. Parametry syntezy: sprawdzone na próbce względem web @07d2fbd72 (_sfxDeath :11116-11133, _sfxRout :11134, _sfxMelee :11043 i _singleBlow :8812/bramka 40 ms, speedMul>=16). Zgodne. Pozostałe z rundy 2, nie zmieniane.
3. M w oknie main i 3D: main = controller/battleAudio.ts (isMuteKeyPress, pomija edytowalne pola, Ctrl/Meta/Alt, event.repeat); 3D = input.js isMuteKey -> battleKey -> runtime.rs map_input -> MainEvent::BattleAudio(Mute) tylko przy otwartej bitwie. isGameKey nie przechwytuje M. Zgodne z web.
4. Koniec bitwy i brak dubli: teardown przy map3d://battle false, nowy BattleAudio przy kolejnym true; audio_seen zeruje się w ActiveBattle; sync przy tym samym setup nic nie zmienia. Web gasi audio w destroy (:3787), a nie w _showEndScreen, więc port zgodny z webem.
5. Test przez prawdziwy kod frontu z atrapą AudioContext: tak (esbuild bundle battleAudio.ts, fake transport, fake context). Czerwienieje po cofnięciu (mutacje powyżej).

USTALENIA:
1. Tabela: dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/tabela-dzwieki.md, wiersze 6, 9, 13 (kolumna Status). Dispatch wymaga statusów ZROBIONE / RÓŻNICA (dlaczego) / BRAK ŹRÓDŁA. Wiersz 6 (melee: port jeden LungeStart na wypad, web _singleBlow na każdy cios niedystansowy) = RÓŻNICA albo BRAK ŹRÓDŁA, nie „ZROBIONE z różnicą”. Wiersz 9 (rout: brak strażnika _autoBatchPlanning, web :9801) = RÓŻNICA, nie „ZROBIONE z zastrzeżeniem”. Wiersz 13 (tło wg terenu) = BRAK ŹRÓDŁA, nie „ZROBIONE z BRAK ŹRÓDŁA”. Poprawka: ustawić dokładne etykiety i zostawić w komórce uzasadnienie.
2. Komentarz mylący co do zachowania: src-tauri/frontend-v2/src/battlePanels/battleAudio.ts:386 mówi „The caller skips it while the clone planning runs (:9801)”. Żaden wywołujący nie pomija dźwięku: src-tauri/src/gpu3d/battle_audio.rs:67 mapuje SceneCall::RoutSfx bezwarunkowo, a w rust-port/renderer/src/battle/playback.rs:990 RoutSfx jest pushowany przy każdej akcji Rout. Poprawka: albo zmienić komentarz na „port nie ma planowania klonów; każdy Rout gra” (zgodnie z tabelą), albo dodać strażnik (wymagałoby zmiany poza allowlistą, więc raczej komentarz).
3. Stopka atrybucji (process, do decyzji Final Control): commity 8a13d82d67 i 4a1a4c65a3 mają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Dispatch (runda 2 i 3) wymaga dokładnie `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu, a wcześniejsze commity tematu tę formę mają. Operator zgłosił konflikt w BLOKADACH 3. Nie blokuje kodu; rozstrzygnięcie Final Control.
4. Ostrzeżenia kod-EN (nie blokują, ale reguła dispatchu wymaga angielskich komentarzy w nowych liniach): check-new-code-en zgłosił 5 ostrzeżeń „BITW” w komentarzach nowych plików; potwierdzone grepem: src-tauri/frontend-v2/src/controller/battleAudio.ts:3, src-tauri/frontend-v2/src/controller/battleAudio.test.mjs:1, src-tauri/frontend-v2/src/battlePanels/battleAudio.ts:3, src-tauri/frontend-v2/src/battlePanels/battleAudio.test.mjs:1, src-tauri/src/gpu3d/battle_audio.rs:1. Operator celowo zostawił ID tematu. Nit: przepisać na ID bez polskiego słowa albo po angielsku, np. „round 3 topic R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231”.
5. Zmienione istniejące testy (raport operatora, sekcja ZMIANY W ISTNIEJĄCYCH TESTACH; do decyzji FC): (a) src-tauri/src/gpu3d/battle_camera.rs ok. :1266-1275 filtruje BattleAudio przed `assert_eq!(told, [])` — zawęża asercję istniejącego testu, ale asercje o zdarzeniach kamery zostają; (b) src-tauri/src/gpu3d/siege_tests.rs:273-280 pomija BattleAudio w `told`; (c) src-tauri/frontend-v2/src/main.cameraKeys.test.mjs:60-64 mock listen woła wszystkie nasłuchy (poprawka wierności Tauri, nie osłabienie). Nie ma usuniętych asercji; (a) warto rozważyć jako nit.
6. Nit w raporcie operatora (18-operator-r3.md, BLOKADY 2): wskazany SHA 8848e85f6e jest obiektem typu tree, nie commitem; aktualny tip claude-wip/d2-klawisze-zapisu to 4b056650c3. Sam konflikt jest prawdziwy: próbne git merge-tree z 4a1a4c65a3 daje CONFLICT w src-tauri/frontend-v2/src/main.ts; z origin/rust-port-wip/claude-d2-podpowiedzi-fc scalenie czyste.
7. Procedura oceny: w pierwszym kroku operator wskazał `git worktree` d2-81 jako miejsce bramek; ocena wykonana w osobnym worktree, zgodnie z dispatchem.

BLOKADY:
- Odsłuch na sprzęcie i natywna aplikacja: NIE_ZMIERZONO (zgodnie z dispatchem).
- Brak dźwięku gestu z okna 3D (AudioContext powstaje dopiero w main) i brak nazwy terenu w porcie (wiersz 13): opisane przez operatora jako BRAK ŹRÓDŁA/ograniczenie, nie blokują oceny.
- Wiersz 2 tabeli (przełącznik Muzyka/Efekty i tekst HUD „Dzwiek: WYL/WL (M)” w zębatce): NIEZROBIONE. Poza GOAL rundy (GOAL dotyczy M), ale kriterium 1 wymaga wierszy 1–14 wypełnionych; status uczciwie opisany.

RUNDY: 3/10 (ocena rundy 3; bez decyzji właściciela).
NASTĘPNY KROK: Operator poprawia ustalenia 1-2 (tabela i komentarz w battleAudio.ts:386), opcjonalnie 3-5; potem ponowna ocena i Final Control. Konflikt main.ts z klawiszami zapisu rozstrzyga integracja.
DEPLOY/PUSH: NIE WYKONANO

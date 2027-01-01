STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.
ZMIANY/COMMIT: gałąź claude-wip/d2-bitwa-dzwieki, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-81, commit kodu i raportu: SHA w polu commit raportu strukturalnego (commit po `git add` konkretnych plików).
Dodane pliki (allowlista frontend-v2/**):
- src-tauri/frontend-v2/src/battlePanels/battleAudio.ts: moduł syntezy 1:1 z webem (klasa BattleAudio, isMuteKeyPress, ambientFlavour, stałe MASTER_GAIN 0.25 i AMBIENT_GAIN 0.05). Wstrzyknięty kontekst audio, zegar i losowość.
- src-tauri/frontend-v2/src/battlePanels/battleAudio.test.mjs: 17 testów na atrapie AudioContext zapisującej węzły, parametry, czasy startu i zatrzymania.
Nie zmieniono: gpu3d/**, rust-port/**, src-tauri/src/**, locales/**, Cargo.toml, gra/. Symlink node_modules w worktree tylko lokalnie, nie w commicie.

TESTY:
- node --test src-tauri/frontend-v2/src/battlePanels/battleAudio.test.mjs: 17/17 PASS (po poprawkach testów; log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/audio-test-3.log).
- Mutacja (MASTER_GAIN 0.25→0.3 oraz przesunięcie częstotliwości partiali taranu o +1 Hz): 2 testy czerwone (15/17), po cofnięciu 17/17. Plik przywrócony, cmp zgodny.
- npx tsc --noEmit (frontend-v2): kod 0.
- node tools/check-no-logic-imports.mjs src: kod 0, 361 plików, 0 trafień.
- Skan polskich znaków w nowych plikach: 0 trafień (reguła KOD-EN).
- NIE WYKONANO (brak zmian w Rust): cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, bridge_contract, node tools/bramki-przed-push.mjs, npm run check w całości, harness i18n, tools/i18n/check-new-code-en.mjs (skrypt nieobecny w tym worktree). Powód: runda 2 nie dotyka lib.rs ani gpu3d; bramki zostaną uruchomione po wdrożeniu łącznika w rundzie 3.
- Odsłuch na sprzęcie: NIE_ZMIERZONO.

BLOKADY (jawna lista, kryteria dispatchu):
1. Kryterium 1 (tabela): tabela-dzwieki.md z rundy 1 nie została zaktualizowana o kolumnę „port po” i o numery linii z odczytu :7366-7390, :7608-7625, :9933, :10673. Parametry obwiedni taranu i katapulty są już w module (1:1 z web), ale tabela tego nie odzwierciedla.
2. Kryterium 2 (parametry identyczne): spełnione dla modułu syntezy (wszystkie 9 dźwięków i tło, także taran i katapulta). Nie spełnione end-to-end, bo żaden dźwięk nie jest jeszcze wywoływany przez zdarzenia bitwy (punkt 3).
3. BRAK ŹRÓDŁA (łącznik zdarzeń): playback w rust-port/renderer/src/battle/playback.rs emituje SceneCall::LungeStart, UnitProjectile, TowerProjectile, KillUnit, RoutSfx, RamStart, BoulderLaunch, WallHit. Nic z tego nie dociera do frontu jako zdarzenie dźwiękowe. Łącznik (kanał map3d://… z gpu3d/battle_layer.rs lub nowe zdarzenie w gpu3d) nie został napisany w tej rundzie: wymaga zmian w src-tauri/src/gpu3d/** i mod.rs oraz bramek cargo, których nie uruchomiono. Dodatkowo rust-port/** jest poza allowlistą, więc czego playback nie wystawia, trzeba zapisać jako BRAK ŹRÓDŁA, nie dopisywać.
4. Zwycięstwo (wiersz 12): źródło końca bitwy po stronie portu nie zostało zweryfikowane. Web wywołuje _sfxVictory w :10673; port nie ma odpowiednika zdarzenia w frontendzie.
5. Kryterium 3 (M w oknie main i w oknie 3D): moduł ma logikę klawisza (isMuteKeyPress, handleKey), ale nie jest podłączony do żadnego okna. Okno 3D przekazuje klawisze przez gpu3d/window_keys.rs (mapowanie m/KeyM w mod.rs:1389 trafia do battleKey bez handlera audio). Podłączenie wymaga zmian w Rust (allowlista tylko klawisz M w gpu3d) i w controller/cameraKeys.ts lub battlePanels/page.ts. Nie zrobiono.
6. Kryterium 4 (koniec bitwy, brak dubli): teardown() zamyka kontekst, czyści timery i węzły; przetestowane na atrapie. Brak podłączenia do cyklu życia bitwy w porcie, więc w realnym przebiegu jeszcze nie działa.
7. Kryterium 5 (test przez prawdziwy kod frontu): test uruchamia moduł z frontend-v2 przez esbuild, ale NIE przez prawdziwy kod frontu bitwy (main.ts/page.ts), bo tam nie ma jeszcze wywołań. Test pokrywa moduł, nie przepływ zdarzeń.
8. Atrybucja commita (konflikt do potwierdzenia przez Final Control): dispatch wymaga stopki `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Nadrzędna reguła atrybucji sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano regułę sesji (Haiku 5.5), `Claude-Session` bez zmian. Ta sama decyzja co w rundzie 1.
9. Interfejs: tekst HUD „Dzwiek: WYL (M)” / „WL (M)” (web `_applyAudioGains`, :10975-10989) i przełączniki w zębatce nie są przeniesione; moduł ma tylko stan i bramki dźwięku.

RUNDY: 2/10 (zużyto 2; ostatni werdykt 1: BLOCK, przyczyna: brak łącznika zdarzeń i brak podłączenia M, opisane wyżej; bez decyzji właściciela).
NASTĘPNY KROK: runda 3 na tym samym ID i gałęzi: (a) łącznik zdarzeń bitwy z gpu3d do frontu (wzór: state_event.rs, battle_layer.rs, BATTLE_EVENT w window_keys.rs), z kanałem dla 9 dźwięków; (b) podłączenie BattleAudio do page.ts (cykl życia bitwy: start przy pierwszym geście, teardown przy końcu) i handleKey dla M w oknie main i 3D (allowlista gpu3d tylko klawisz M); (c) tabela-dzwieki.md z kolumną „port po” i liniami web; (d) bramki: cargo test --features gpu3d --lib, clippy z cechą i bez, cargo fmt --check, bridge_contract (lib.rs), node tools/bramki-przed-push.mjs, npm run check, harness i18n, tools/i18n/check-new-code-en.mjs; wszystkie cargo pod flock i RUSTUP_TOOLCHAIN=1.100.1.
DEPLOY/PUSH: NIE WYKONANO

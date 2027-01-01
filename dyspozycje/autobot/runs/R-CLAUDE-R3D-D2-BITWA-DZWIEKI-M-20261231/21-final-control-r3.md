STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231
GOAL: W bitwie w porcie słychać te same dźwięki i tło co w web, w tych samych momentach, a M wycisza i włącza jak w web.
ZMIANY/COMMIT: przegląd stanu 2a32f9ec97c29a1e5174c8a02388e2a312314f6e (gałąź claude-wip/d2-bitwa-dzwieki), baza ede04721a5185f54ba7d32edd94ec5be208996b1, merge-base zgodny. Zakres zmian = allowlista (frontend-v2/**, gpu3d/** bez scene.rs, runs/**); brak zmian w gra/, rust-port/**, Cargo.toml, .github/, lib.rs, locales/. Final Control nie poprawia kodu i nie commituje. Worktree FC usunięty po pomiarach; target cargo (d2-81/.target) usunięty.
TESTY: patrz tabela K1 i zarzuty poniżej.
BLOKADY: patrz sekcja "Ustalenia do naprawy" (pkt 1-4) oraz "DO DECYZJI CZŁOWIEKA" (pkt 3).
RUNDY: 3/10 (werdykt FC: PASS-WITH-NOTES, defenseNeeded=true; naprawy są tekstowe, bez zmiany zachowania).
NASTĘPNY KROK: Obrona (runda 4 na tym samym ID) wykonuje pkt 1-4 poniżej; po nich ponowny Final Control tylko na zmienionych plikach; decyzja człowieka w pkt 3 przed integracją.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zakres i izolacja

- merge-base 2a32f9ec97 z ede04721a5 = ede04721a5 (zgodnie z IZOLACJĄ dispatchu).
- Zmienione pliki (git diff --name-status): dyspozycje/.../runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/** (6 plików), src-tauri/frontend-v2/public/map3d/input.js, src-tauri/frontend-v2/src/battlePanels/battleAudio.ts (+test), src-tauri/frontend-v2/src/controller/battleAudio.ts (+test), src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/main.cameraKeys.test.mjs, src-tauri/src/gpu3d/{battle.rs, battle_audio.rs (nowy), battle_camera.rs, mod.rs, runtime.rs, siege_tests.rs, state_event.rs}. Wszystko w allowliście. scene.rs, lib.rs, Cargo.toml, rust-port/**, gra/ nietknięte.
- Zgodność z web (pin 07d2fbd72, tylko git show): zweryfikowane wywołania _sfx*: :4260, :7324, :7598, :8812, :9220, :9801 (`if (!this._autoBatchPlanning)`), :9933, :10673; warunek :9928; _startAmbient :11176 (wariant wg terenu :11185-11195). Brak wywołania dźwięku przy starcie kamienia katapulty (potwierdzone: jedyny _sfxCatapultImpact to :7598). Nowe testy nie czytają web (tylko komentarze z pinem); pin 07d2fbd72 jest w .github/scripts/web-pins.tsv (wiersz repin-r4-07d2fbd7).
- Pin/allowlista/merge: patrz zarzut 6.

## 2. Tabela kryteriów końca (K1)

Kryteria zebrane z dispatchu (KRYTERIA KOŃCA 1-5), dopisku rundy 2 (wdrożenie 1-4) i dopisku rundy 3 (podłączenie 1-4). Pomiar na 2a32f9ec97.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| D1. tabela-dzwieki.md: każdy dźwięk ma web (plik:linia), port przed i po, status ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA | Odczyt tabeli: 14 wierszy, kolumny web/port przed/port po/status obecne. Wiersz 2 (przełączniki Muzyka/Efekty w zębatce, HUD) ma status NIEZROBIONE, czyli etykietę spoza zbioru z dispatchu. Pozostałe wiersze mają jedną z trzech etykiet. | niespełnione (formalnie, wiersz 2; patrz ustalenie 2) |
| D2. Parametry syntezy identyczne z web | Porównanie literałów (liczby częstotliwości, obwiedni, wzmocnień, progów) web vs port dla: melee (2100/3100/4500, 0.18-0.30 s, 0.18, 40 ms), shot (1900→650, 2300→1500 Q=3, 0.14, 0.30, 50 ms), death (150-180→55, 0.8, 0.22 s), rout (280-310→90, lowpass 900, 0.45, 0.5 s), ram (60→28, 820, 2200, 0.85, 0.5 s, 0.28 szum), catapult (90→40, 1800, 0.75, 0.4 s), victory (392/523/659, 0.5, 0.13 s), MASTER 0.25, AMBIENT 0.05, progi THIN 16 i szum 0.4 s: zgodne. Tło (_startAmbient) nie porównane literał po literale w tej rundzie. | spełnione dla zmierzonych syntez; część tła NIEZMIERZONE |
| D3. M w oknie main i 3D, raz na naciśnięcie, warunki weba (pola tekstowe, Ctrl/Meta/Alt) | node --test controller/battleAudio.test.mjs: testy "M in the window toggles ... once per press" i "M is not taken with Ctrl, Meta or Alt, nor in a text field" zielone. Rust: test mute_key_of_the_map_window_reaches_main zielony (404 passed). input.js: isMuteKey odrzuca Ctrl/Meta/Alt i e.repeat; brak sprawdzenia pól tekstowych po stronie okna 3D (main ma editableTarget). | spełnione (z uwagą: pola tekstowe w oknie 3D nie są sprawdzane, czy okno ma takie pola - nie zweryfikowano) |
| D4. Po końcu bitwy tło i dźwięki milkną; kolejna bitwa nie dubluje źródeł | node: "the end of the battle tears the context down; the next battle starts a new one" zielony; "the sounds of a battle that is not open are ignored" zielony. | spełnione |
| D5. Test przez prawdziwy kod frontu z atrapą AudioContext zapisującą węzły; czerwieje po cofnięciu. Istniejące testy nie usunięte ani nie osłabione | node --test (jawna lista 43 plików): tests 499, pass 493, fail 0, skipped 6. Mutacje: dowód operatora w logach (mut-js.log: teardown test "not ok 8"; mut-rs.log: battle_end_reaches_main_as_a_sound FAILED). Nie odtwarzałem mutacji. Osłabienia istniejących testów: patrz zarzut 5 (zawężenie filtrem, bez usunięcia asercji). | spełnione (mutacje: dowód operatora, nieodtworzony przez FC); osłabienia - patrz zarzut 5 |
| D6. Bramki zielone z dispatchu | cargo test --features gpu3d --lib: 404 passed, 0 failed, 14 ignored (RUSTUP_TOOLCHAIN=1.100.1, pod flock). cargo clippy --features gpu3d --lib --tests -D warnings: exit 0. cargo clippy --lib --tests -D warnings: exit 0. cargo fmt --check: exit 0. git diff --check ede04721a5..HEAD: exit 0. npm run typecheck (tsc --noEmit): exit 0. npm run check: exit 0 (WYNIK wszystkich weryfikacji zielony). npm run harness:i18n: WYNIK PASS, exit 0. npm run typecheck:harness: exit 0. npm run harness:i18n:mutate: exit 0 (mutanty czerwone zgodnie z oczekiwaniem). tools/check-no-logic-imports.mjs src: trafień 0. node tools/i18n/check-new-code-en.mjs --base ede04721a5 --head HEAD: exit 0, 0 trafień, 5 ostrzeżeń (patrz zarzut 4). node tools/bramki-przed-push.mjs: szybkie bramki ZIELONE (git-diff-check, i18n-kod-en, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy), exit 0. | spełnione, z wyjątkiem bramek długich nieuruchomionych przez bramkę domyślną: gpu3d-lokalnie (zastąpione przez cargo test), frontend-v2-testy-node (zastąpione przez node --test na jawnej liście), src-tauri-clippy (zastąpione przez clippy), bridge-contract-cjs (NIE WYMAGANE: lib.rs nie zmieniony), rust-port/engine generate.py (NIE WYMAGANE: brak zmian tests/*.rs w rust-port/engine), testdata-gen registry (NIE WYMAGANE: brak nowych *.json/gen-* w gpu3d/testdata). |
| R2-1. Doczytanie web: obwiednie taranu i katapulty, koniec bitwy, pozostałe _sfx | Zweryfikowane: :7366-7390 (ram), :7608-7625 (catapult), :10673 (victory), wywołania _sfx* wymienione w sekcji 1. | spełnione |
| R2-2. Łącznik zdarzeń bitwy z gpu3d do frontu, rust-port tylko czytany | BattleOverlay::take_audio (battle.rs:352) → runtime.rs (wpięcie do to_main, :1457) → MainEvent::BattleAudio → map3d://battle-audio (state_event.rs). rust-port nie zmieniony (git diff). | spełnione |
| R2-3. Moduł syntezy 1:1, klawisz M w main i 3D, sprzątanie po bitwie, testy na atrapie | Patrz D2-D5. Moduł: battlePanels/battleAudio.ts; kontroler: controller/battleAudio.ts; podpięcie: main.ts:24 i :352 (attachBattleAudio). | spełnione |
| R2-4. Wszystkie bramki z dispatchu, commit kodu i raportu | Patrz D6. | spełnione z wyjątkiem bramek długich opisanych w D6 |
| R3-1. Kanał zdarzeń dźwiękowych z okna 3D dla: LungeStart, UnitProjectile, TowerProjectile, KillUnit, RoutSfx, RamStart, BoulderLaunch, WallHit, koniec bitwy | battle_audio.rs sound_of: LungeStart→Melee, UnitProjectile/TowerProjectile→Shot, KillUnit{removed:true}→Death, RoutSfx→Rout, RamStart→RamImpact, WallHit→CatapultImpact, Finished→Victory. BoulderLaunch: brak mapowania, zgodnie z web (brak dźwięku startu kamienia; komentarz battle_audio.rs:22). Test battle_end_reaches_main_as_a_sound zielony. | spełnione (BoulderLaunch świadomie bez dźwięku, bo web go nie ma; dispatch wymieniał go na liście - rozbieżność z listą uzasadniona zasadą "web rozstrzyga") |
| R3-2. Odbiór w prawdziwym kodzie frontu (page.ts albo main.ts), start przy geście, teardown; M w main i 3D | main.ts:352 attachBattleAudio(tauriTransport); start przy pointerdown/keydown (capture); teardown przy map3d://battle false; testy kontrolera zielone. | spełnione |
| R3-3. Test przez prawdziwą pętlę okna (zdarzenie bitwy → send) i przez prawdziwy odbiór frontu; oba czerwieją po cofnięciu | Rust: battle_end_reaches_main_as_a_sound, mute_key_of_the_map_window_reaches_main (zielone). Front: controller/battleAudio.test.mjs (10 testów zielone). Czerwienienie po cofnięciu: dowód operatora (mut-rs.log), nieodtworzony przez FC. | spełnione (czerwienienie: dowód operatora) |
| R3-4. Tabela "port po" zaktualizowana; wszystkie bramki z dispatchu (cargo także); check-new-code-en istnieje | Tabela: kolumna "port po" wypełniona dla 1-14. tools/i18n/check-new-code-en.mjs istnieje i zwraca exit 0. Cargo: patrz D6. | spełnione z wyjątkiem ustalenia 2 (etykieta wiersza 2) |
| Odsłuch na sprzęcie (kryterium 5, dispatch) | Nie wykonano; nie da się zmierzyć w tym kontenerze. | NIE_ZMIERZONO (niemierzalne) |
| Natywne uruchomienie aplikacji Tauri | Zakazane dispatchem; nie wykonano. | NIE_ZMIERZONO (niemierzalne) |

## 3. Orzeczenia per zarzut

1. Etykiety w tabela-dzwieki.md, wiersze 6, 9, 13: NAPRAW (już wprowadzone w 2a32f9ec97). Wiersz 6 = RÓŻNICA (liczba wywołań melee), wiersz 9 = RÓŻNICA (strażnik _autoBatchPlanning), wiersz 13 = BRAK ŹRÓDŁA (nazwa terenu). Uzasadnienia w komórkach. Zweryfikowane: BattleSetupDto (rust-port/view-model/src/battle.rs:121) ma desert_palette, nie ma nazwy terenu.
2. Komentarz battleAudio.ts (sfxRout, ok. :387-390): NAPRAW (już wprowadzone). Fraza "The caller skips it while the clone planning runs" nie występuje w repo. Nowy komentarz zgodny z kodem: battle_audio.rs sound_of mapuje RoutSfx bezwarunkowo; rust-port/renderer/src/battle/playback.rs:990 pushuje RoutSfx przy każdym Rout.
3. Stopka atrybucji: DO DECYZJI CZŁOWIEKA. Dispatch (runda 2 i 3) wymaga dokładnie "Co-Authored-By: Claude <noreply@anthropic.com>". Reguła atrybucji tej sesji wymaga "Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>" i Claude-Session. Commity 8a13d82d67, 4a1a4c65a3 i 2a32f9ec97 mają footer Haiku 5.5 (sprawdzone git log; zarzut wymieniał dwa, trzeci też). Nie blokuje kodu. Rozstrzygnięcie zmiany footera to amend, nie zmiana kodu, i należy do człowieka, bo dwie instrukcje są sprzeczne.
4. Słowo "BITW" w nagłówkach nowych plików: NAPRAW (nit, nie blokuje integracji). Potwierdzone: controller/battleAudio.ts:3, controller/battleAudio.test.mjs:1, battlePanels/battleAudio.ts:3, battlePanels/battleAudio.test.mjs:1, gpu3d/battle_audio.rs:1 (check-new-code-en: 5 ostrzeżeń, 0 trafień). Uwaga: ID tematu z "BITWA" jest w repo konwencją (wiele istniejących plików), więc przepisanie to kosmetyka. Przepisać tekst nagłówka bez polskiego słowa.
5. Zmienione istniejące testy:
   5a. battle_camera.rs (mouse_moves_the_battle_camera_like_the_web, ok. :1266-1275): ODDAL. Asercja to_main==[] zawężona filtrem BattleAudio. Nie usunięto żadnej asercji. Scenariusz zawiera krok "finish" (koniec bitwy), który legalnie daje zdarzenie zwycięstwa. Asercja o zdarzeniach gry pozostaje dokładna. Zwycięstwo testuje osobno battle_end_reaches_main_as_a_sound. Zalecenie opcjonalne (nie blokuje): zamiast filtra asercja na konkretne Victory.
   5b. siege_tests.rs (send_to_main, ok. :273-280): ODDAL. names nadal rejestruje BattleAudio; told pomija je tylko przy budowie listy zmian gry; assert_told bez zmian.
   5c. main.cameraKeys.test.mjs (mock listen, :60-64): ODDAL. Zmiana tylko wiernościowa (mock woła wszystkie nasłuchy zdarzenia, jak Tauri). Asercje nie zmienione; bez tej zmiany nowy nasłuch zasłania nasłuch cameraKeys.
6. Nit w 18-operator-r3.md (BLOKADY 2): NAPRAW (nit). Sprawdzone: 8848e85f6e to obiekt typu tree (nie commit); ad0db33b46 to też tree (nie commit); tip lokalnej gałęzi claude-wip/d2-klawisze-zapisu = 10ec7a763975e90a99caadd5e872f142310f3e81 (nie 4b056650c3); konflikt main.ts potwierdzony git merge-tree względem 10ec7a7639 (CONFLICT w src-tauri/frontend-v2/src/main.ts). Scalenie z origin/rust-port-wip/claude-d2-podpowiedzi-fc (tip d050e5928c, commit) czyste: merge-tree exit 0. Treść raportu: poprawić SHA, wniosek o konflikcie i czystym scaleniu pozostaje.

## 4. Ustalenia do naprawy (nowe, tekstowe, przed integracją)

1. src-tauri/frontend-v2/src/battlePanels/battleAudio.ts:14 (nagłówek modułu): zdanie "the Rust side has no bridge to the page yet" jest nieprawdziwe od rundy 3 (łącznik istnieje: controller/battleAudio.ts, main.ts:352). Poprawka: opisać stan faktyczny, np. "events of the battle that call the sounds arrive through controller/battleAudio.ts". NAPRAW.
2. dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/tabela-dzwieki.md, wiersz 2: status "NIEZROBIONE" jest poza zbiorem dispatchu (ZROBIONE / RÓŻNICA / BRAK ŹRÓDŁA). Poprawka: "RÓŻNICA (zębatka i HUD ustawień nie są przeniesione; M działa, patrz wiersz 1)". NAPRAW.
3. Zarzut 6: poprawić SHA w 18-operator-r3.md (patrz pkt 6 sekcji 3). NAPRAW (nit).
4. Nagłówki z "BITW" w pięciu nowych plikach (patrz zarzut 4). NAPRAW (nit, nie blokuje).

Obrona nie zmienia zachowania kodu: pkt 1, 2 i 4 to tekst; pkt 3 to tekst raportu.

## 5. Uwagi nieblokujące

- Bramki długie: gpu3d-lokalnie, frontend-v2-testy-node, src-tauri-clippy zastąpione przez zestaw FC opisany w D6. Jeśli wymagany jest pełny `--pelne`, uruchomić osobno.
- Mutacje (czerwienienie po cofnięciu) pochodzą z logów operatora; FC ich nie odtwarzał.
- Odsłuch i natywna aplikacja: NIE_ZMIERZONO.
- Okno 3D nie sprawdza pól tekstowych przed wysłaniem battleKey (main sprawdza). Nie zweryfikowano, czy okno 3D ma takie pola.
- Wiersz 6 (melee) i wiersz 9 (rout): różnice opisane przez operatora. Liczba wywołań ciosów w web (_singleBlow) a LungeStart w porcie nie została zweryfikowana w rust-port (poza allowlistą); FC tego nie rozstrzygał.

## 6. Podsumowanie werdyktu

PASS-WITH-NOTES, defenseNeeded=true. Kod (moduł, łącznik, klawisz M, teardown, testy) działa zgodnie z dispatchem i bramkami: cargo test 404/0, clippy obie wersje, fmt, tsc, check, harness i18n i mutate, node --test 493/0, bramki szybkie zielone. Do naprawy w rundzie 4: pkt 1-4 z sekcji 4 (tekst). Do decyzji człowieka: stopka atrybucji (zarzut 3). Odsłuch i natywna aplikacja: NIE_ZMIERZONO.

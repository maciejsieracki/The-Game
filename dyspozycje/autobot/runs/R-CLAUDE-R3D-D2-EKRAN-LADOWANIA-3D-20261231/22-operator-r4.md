STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17, runda 4/10)
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi planszę ładowania jak w web („Tworzenie świata” / „Wczytywanie zapisu”, pasek, licznik), a nie puste albo śmieciowe okno. Decyzja właściciela (runda 3, A): plansza w GŁÓWNYM oknie do pierwszej klatki sesji 3D.
ZMIANY/COMMIT: ae7ed4b8edd895aee19f9e5c7896e39b064e1333 (gałąź claude-wip/d2-ladowanie, worktree /tmp/claude-0/s/463370339795/scratchpad/d2-17). Allowlista zachowana. Pliki commitu: src-tauri/frontend-v2/src/main.map3dBoard.test.mjs (+51), dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/tabela.md. Brak zmian w main.ts, gpu3d/**, lib.rs, gra/, rust-port/. Raport 22-operator-r4.md jest untracked (jak raporty rund 1-3).
Poprawki do ustaleń Final Control rundy 3:
- Ustalenie 3 (limit 90 s bez testu): NAPRAWIONE. Dwa testy w main.map3dBoard.test.mjs: „the 90 s limit takes the board down when no first frame comes” i „the first frame clears the pending 90 s limit”. Timery window.setTimeout są rejestrowane, nie uruchamiane (limit wywoływany na żądanie).
- Ustalenie 2 (tabela, sekcje rundy 2): NAPRAWIONE. Nagłówek pliku wskazuje aktualny port (main.ts, gpu3d); sekcje „Pomiar PRZED / PO”, „Elementy ekranu web” (rundy 2) i „Zastrzeżenia” (rundy 2) oznaczone jako HISTORYCZNE, z odesłaniem do sekcji „Stan po rundzie 3” i „Runda 4”.
- Ustalenie 1 (widoczność planszy względem okna 3D): NIE ZAMKNIĘTE KODEM. Przedstawione właścicielowi jako decyzja, zob. BLOKADY.
- Ustalenie 4 (clippy bez cechy): NAPRAWIONE. Wynik niżej.
- Ustalenie 5 (zarzut 4, kontrakt tekstowy runtime.rs:1942): ODDALONE, bez zmian (nit, nie blokuje, wg FC).
- Ustalenie 6 (zarzuty 1 i 3): potwierdzone w bbf0044, bez zmian w tej rundzie.
TESTY:
- Mutacja limitu 90 s: w main.ts:198 wywołanie hideMap3dBoard w timerze zastąpione pustą funkcją (sed) → node --test src/main.map3dBoard.test.mjs: „not ok 7 - the 90 s limit takes the board down when no first frame comes” (log: /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231/node-r4-mut.log). Plik main.ts przywrócony z kopii (cmp OK, git diff main.ts puste). Uwaga: po mutacji proces node nie zakończył się sam (wisiał po czerwonym teście); zabity przez operatora (PID 5801/5802, własne procesy).
- Po commicie: node --test src/main.map3dBoard.test.mjs src/main.mapView.test.mjs → 16/16 pass, rc=0 (log: .../node-r4-final.log). Wcześniej przed zmianą: map3dBoard 8/8 pass (log: .../node-r4-a.log).
- Bramka clippy bez cechy (ustalenie 4): cd src-tauri && RUSTUP_TOOLCHAIN=1.100.1 flock cargo.lock timeout -k 10 900 cargo clippy --lib -- -D warnings → rc=0, 0 ostrzeżeń, 0 błędów (Finished dev profile, 1m57s; log: .../clippy-nofeat-r4.log). Uwaga: pierwsza próba w tle, uruchomiona w podpowłoce z &, zakończyła się pustym logiem bez RC (proces zabity przy zamknięciu wywołania); ponowiona jako zadanie w tle z logiem RC=0.
- git diff --check: rc=0 (przed commitem).
- i18n kod-EN: node tools/i18n/check-new-code-en.mjs --base aaf2a4626157f954a0d7cc0e1433c4363a0e5d79 --head HEAD → 0 trafień, 470 dodanych linii w 6 plikach, rc=0. Nowe linie testu tylko po angielsku, bez polskich znaków (sprawdzone grepem).
- Niepowtarzane w tej rundzie (kod Rust i pozostałe frontowe bramki nie zmieniły się od rundy 3, poza testem i tabelą): cargo test --features gpu3d --lib (402 pass, rc=0, runda 3), clippy z cechą (rc=0, runda 3), npm run check / typecheck / harness:i18n (rc=0, runda 3), bramki-przed-push (rc=0, runda 3).
- Usunięto .target (CARGO_TARGET_DIR tematu) po bramce; worktree tematu NIE usunięto.
BLOKADY:
- WIDOCZNOŚĆ PLANSZY (blokada READY_FOR_DEPLOY, DECYZJA WŁAŚCICIELA). Stan kodu (statyczny, bez natywnego uruchomienia):
  - Plansza jest w oknie main; pierwsza klatka sesji rysuje się w oknie map3d, osobnym oknie natywnym bez parent, tworzonym z visible(false) (gpu3d/mod.rs:309-311).
  - Powierzchnia wgpu powstaje tylko na pokazanym oknie: surface.rs:50-51 (wants_attempt(window_visible)), mod.rs:485. Ukrycie okna 3D do pierwszej klatki jest więc niewykonalne.
  - Okno 3D jest pokazywane i dostaje fokus przy apply_view(ThreeD) (mod.rs:686-700), a raise() (mod.rs:557-569) robi to samo. Nic w kodzie nie podnosi main ani nie zmienia z-order w fazie oczekiwania na pierwszą klatkę. Wniosek: do pierwszej klatki plansza w main może być zasłonięta przez okno 3D. Natywnie: NIE_ZMIERZONO (zakaz uruchamiania Tauri).
  - Warianty do wyboru przez właściciela (opisane w tabela.md, sekcja „Runda 4”):
    - V1 (zmiana kodu, nie zweryfikowana natywnie): w apply_view(ThreeD) i raise() dopóki nie przyszedł map3d://first-frame, ponownie pokazać i sfokusować main po pokazaniu okna 3D. Ryzyko: fokus klawiatury wraca do main, a sterowanie kamerą w 3D wymaga fokusu okna 3D.
    - V2 (bez zmiany kodu): przyjąć, że plansza do pierwszej klatki jest pod oknem 3D; akceptacja wyglądu wymaga natywnej weryfikacji.
    - V3 (weryfikacja natywna): po zgodzie właściciela na uruchomienie aplikacji Tauri (Windows i Linux): zrzut okna w fazie oczekiwania. Wynik decyduje między V1 a V2.
  - Rekomendacja Operatora: V3, potem V1 lub V2. Operator nie wybiera wariantu sam, bo wybór zmienia wejście klawiatury.
- Kryterium 2 z dispatchu („test przez prawdziwą pętlę okna”) nadal NIE JEST SPEŁNIONE w sensie dosłownym: pętla renderu wymaga GPU. Pokrycie: test main.ts (jsdom, czerwieni po mutacji) i kontrakt tekstowy w runtime.rs (first_frame_hook_is_called_from_the_render_loop). Zgodnie z dispatchem oznaczone NIE_ZMIERZONO w tabeli.
- Zachowanie przy minimalizacji okna 3D: NIE_ZMIERZONO (ochroną jest limit 90 s, teraz przetestowany).
- Tryb load i stan błędu (wiersze 4, 5, 11 tabeli): tryb load zrobiony; stan błędu (poz. 18/86) poza zakresem tematu, zapisane w tabeli.
- Attribution commitu: użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją sesji, a nie `Claude <noreply@anthropic.com>` z zadania. Stopka Claude-Session jest dokładnie taka, jak w zadaniu.
RUNDY: 4/10 (limit 10 na ID, bez eskalacji).
NASTĘPNY KROK: Właściciel wybiera wariant widoczności planszy (V1, V2 lub V3). Przy V3 zgoda na natywną weryfikację poza tym procesem. Po wyborze: Evaluator i Final Control na ID R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 na commicie ae7ed4b8ed (ewentualnie nowa runda, jeśli wybrany V1, z testem fokusu).
DEPLOY/PUSH: NIE WYKONANO

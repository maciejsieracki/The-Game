STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-AUDIO-FIRST-CONTACT-INTRO-STOP-ON-AUDIENCE-Q1
GOAL: Przy przejściu z ekranu poznania nowej cywilizacji do audiencji utwór przywitania ma się zatrzymać (fade-out), a gra utwór negocjacji tej samej cywilizacji; bez dubli i bez nakładania.
ZMIANY/COMMIT: baza e3463095e (origin/main, FALA 961). Zmienione: gra/src/audio/filePlayer.ts (playlista-następczyni przywitania per cywilizacja, eksport civGreetingFollowUp), gra/src/audio/muzyka-antyczna.ts (startDiplomacyMusic: przywitanie -> negocjacje z stop + fade-in zamiast no-op), gra/tools/audio-welcome-audience-overlap-test.cjs (asercja W2 przepisana na nowe oczekiwanie). SHA: czubek gałęzi wf_88d002ce-b4e-1 (commit tego raportu).

PRZYCZYNA (zmierzona, live headless Chromium, realny bundle Vite):
- Ekran poznania startuje startDiplomacyMusic(civ) -> playlista civ (przywitanie + negocjacje) gra.
- Klik „Audiencja”: showDiplomacyAudience -> startDiplomacyMusic(civ) dostaje TĘ SAMĄ playlistę (diplomacyPlaylistForCiv), więc warunek overlayActive===pl zwraca no-op. Przekazanie „przywitanie -> audiencja” (prev.stop + start następnej) nie uruchamia się dla tej samej cywilizacji. Przywitanie gra dalej do końca utworu.
- Dowód PRZED (baseline e3463095e, asercja W2b): po kliknięciu „Audiencja” w t=3,82 s gra nadal src=grecy_przywitanie-*.mp3, music=false, n=1 (FAIL).

POPRAWKA:
- filePlayer.ts: przy tworzeniu playlisty przywitania powstaje jej następczyni (negocjacje, bez przywitania), zapisana w WeakMap; civGreetingFollowUp(pl, civId) zwraca ją tylko dla tej samej cywilizacji.
- muzyka-antyczna.ts: startDiplomacyMusic najpierw sprawdza follow-up aktywnej nakładki; jeśli jest — ustawia diplomacyOverlayPlaylist/overlayActive na negocjacje i robi greet.stop(cb) -> cb: startWithFadeIn(3 s). Nie wybiera ponownie przywitania (bez dodatkowej rotacji listy przywitań).
- Ścieżki: szybkie kliknięcie (stop kasuje fade-in przywitania); zamknięcie bez audiencji (stopDiplomacyMusic -> stopOverlay przywitania -> wraca muzyka gry); zamknięcie audiencji (stopDiplomacyMusic stopuje negocjacje, wraca muzyka gry); wiele cywilizacji (follow-up wiązany z civId).
- Wyłączona muzyka: startOverlay/stopOverlay bez zmian (bramka playing); handoff działa tylko gdy nakładka już gra.

TESTY:
- Live (realny Chromium, harness overlap, próbkowanie 3 s po kliknięciu):
  PRZED (baseline, nowa W2b): 7 OK, 1 FAIL (W2b: przywitanie gra dalej, t=3,82 s, music=false, n=1).
  PO (poprawka): 8 OK, 0 FAIL (W1a-d, W2a-b, W3a, W5 zielone; W2b: po przejściu przywitanie zatrzymane, gra negocjacje grecy, tBefore=0,79).
- Istniejące testy: civ-music-test 100/0; civ-welcome-screen-test OK 480 asercji; diplomacy-audience-close-flush-test 57/0.
- tsc: w worktree zainstalowano zależności (npm ci --ignore-scripts w gra/, katalog ignorowany przez git). `npx tsc --noEmit` zgłasza 177 błędów w import.meta.glob i brakującym module 'three' — NIE ZMIERZONO jako zero błędów; grep wykazał brak błędów w zmienionych zakresach filePlayer.ts (713–760) i muzyka-antyczna.ts (1829–1850).
- NIE ZMIERZONO: logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, ai-test 297/0, vite build — nie uruchamiano w tej rundzie.
- NIE ZROBIONO: nowy plik gra/tools/audio-first-contact-handoff-test.cjs z mutacjami (usunięcie stop, brak callbacku, brak startu następnej). Pokrycie na razie: live W2b + dowód PRZED/PO.

BLOKADY: brak odsłuchu (zgodnie z dispatchem: dowód = oś zdarzeń start/stop w instrumentacji).
KONFLIKT Z WCZEŚNIEJSZYM TEMATEM (do decyzji orkiestratora): test R-WEB-AUDIO-WELCOME-TO-AUDIENCE-MUSIC-OVERLAP-Q1 (W2 przed zmianą) zakładał, że przywitanie tej samej cywilizacji gra dalej w audiencji („ta sama playlista — ciągłość”). Zgłoszenie właściciela 2026-12-04 wymaga odwrotnie. W2 zmieniono w tym samym pliku testu.
Nie zmieniono zachowania przy ponownym otwarciu audiencji bez ekranu poznania (nadal od przywitania, rewind — zgodnie z dotychczasowym projektem).

NASTĘPNY KROK: FC (Sonnet): mutacje (usunięcie prev.stop, brak callbacku, brak startWithFadeIn następczyni) w nowym teście; bramki z DODATKU; decyzja właściciela o FALI przed deployem.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

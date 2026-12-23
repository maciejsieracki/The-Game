# DISPATCH R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223 (dział D2 OKNO, pozycja D2-26)
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 (D2 poz. 26, po D2-21), kandydat 1 z FC tematu R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223; zwolnione miejsce po D2-21.

## KONTEKST
Web ma jedno okno, więc klawisze kamery działają niezależnie od tego, czy gracz kliknął panel czy mapę. Port ma dwa okna: main (panele) i map3d (mapa). Klawisze wysyła dziś tylko map3d (public/map3d/input.js), a Rust przyjmuje z main wyłącznie focusHex, saveFocus i restoreFocus (gpu3d/mod.rs). D2-10 dodał zwalnianie klawiszy, gdy fokus przejmuje main.

## NAJPIERW
Stan PRZED: gpu3d --lib, testy frontu, tsc. Potem przeczytaj tabela-klawisze.md z D2-10 (runs/R-CLAUDE-R3D-D2-KLAWIATURA-KAMERA-20261223/) i web, pin 07d2fbd72: na czym nasłuchuje kamera (okno czy płótno), kiedy klawisze są ignorowane (pole tekstowe, otwarty panel lub menu, kreator, ekran startowy, bitwa) i co robi przytrzymany klawisz przy zmianie aktywnego elementu.

## GOAL
Gdy trwa gra i aktywne jest okno main, klawisze kamery z webu ruszają kamerą 3D tak samo jak w web, z tymi samymi wyjątkami.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. runs/<ID>/tabela-klawisze-main.md: warunek → web (plik:linia) → port (plik:linia) → zgodne / różnica / brak źródła w porcie.
2. Klawisz naciśnięty i zwolniony w main na faktycznym main.ts → gpu3d_input → ruch kamery w Rust; test po obu stronach na wspólnym fixture.
3. Brak wysyłania w polu tekstowym, w kreatorze i na ekranie startowym oraz w innych przypadkach, w których web je ignoruje.
4. Klawisz przytrzymany podczas przejścia fokusu main → map3d i map3d → main nie zostaje wciśnięty na stałe i nie działa podwójnie (test obu kierunków).
5. Rust nadal odrzuca z main mysz i wszystko poza fokusem i klawiszami kamery (test); lista dozwolonych klawiszy jest zamknięta.
6. Tryb widoku 2D: klawisze nie psują przewijania ani mapy 2D; zachowanie opisane w tabeli.
7. Nowe testy czerwienieją po cofnięciu poprawki. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/mod.rs, src-tauri/src/gpu3d/camera.rs, src-tauri/src/gpu3d/testdata/** (fixture klawiszy), src-tauri/frontend-v2/src/main.ts (tylko podpięcie), nowy moduł w src-tauri/frontend-v2/src/controller/ i testy, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223/**.
NIE: runtime.rs, scene.rs, move_anim.rs, battle.rs, przeniesione panele src/ui, renderer, engine, .github, gra/. Spacja, Esc i N to D2-28, klawisz w bitwie D2-27, kamera bitwy D2-29: nie wykonuj.

## IZOLACJA
Worktree i gałąź claude-wip/d2-klawisze-main, baza f4e4568f0571c98c31e436061a2d9c23086a6b67 (wip). D2-21 (3f15e101f, rust-port-wip/claude-d2-montaz-main-fc) zmienia main.ts i dodaje nasłuch Spacji w controller/cameraFocusPanels.ts, a nie jest jeszcze w bazie: sprawdź próbne scalenie z nim i to, że oba nasłuchy sobie nie przeszkadzają.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib (bez filtra), clippy (znany incompatible_msrv engine/bridge.rs:34), cargo fmt --check. Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit. git diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test frontu z atrapą mostu nie dowodzi, że Rust przyjmie ładunek: ten sam plik fixture ma przejść przez prawdziwy filtr accept_input w Rust. Sam ruch po naciśnięciu nie dowodzi zatrzymania po zwolnieniu: testuj oba.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji (NIE_ZMIERZONO). Decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-klawisze-main-fc → integracja orkiestratora.

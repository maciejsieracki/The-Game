# Kwalifikacja zintegrowana — powtórka live

Data: 2026-12-03 UTC. Remote report branch: `codex/robocza-rations-integration`, SHA `91248cda2b09b7c8c2211bc9defd822d4ba80039`. Oceniany kod produktu: `2063cf0ae1e87626c52077f11bb9206df8cdee61`; baza `main`: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4`. Raport/runner są przygotowywane w lokalnej, odizolowanej gałęzi `codex/rations-live-qualification-local`; nie wykonano push.

## Zachowane poprzednie bramki

Poprzedni checkpoint potwierdza 304/304 asercji celowanych (213 bez Chromium + 91 Chromium), 66 asercji T60, TypeScript, Vite, diff check i ograniczony test serializacji. Utrzymuję te wyniki jako wcześniejsze dowody; ta powtórka nie liczy ich ponownie.

## Build i test przeglądarkowy

- Checkout z GitHub wskazanego remote branch na SHA `91248cda`; `git diff 2063cf0a..HEAD -- gra` jest pusty, więc zintegrowany kod produktu odpowiada dokładnie ocenianemu SHA `2063cf0a`.
- Build Vite z odizolowanego źródła zakończony PASS do `/dev/shm/ration-integration-output`: 4 pliki, 106,420,911 bajtów (HTML 15,061,813 B; audio-packi 39,803,262 / 39,999,512 / 11,556,324 B). Transkrypt: `32-vite-build.txt`.
- Test Chromium `autowyzywienie-stan-przycisku-test.cjs`: **91/91 PASS**, uruchomiony z `TMPDIR=/dev/shm/ration-integrated-browser-tmp`; log: `32-browser-91.txt`, zrzuty przed/po w `32-browser-shots/`.
- Runner `32-integrated-live-runner.cjs` wykonuje jeden produkcyjny Chromium, uruchamia build przez lokalny HTTP i używa UI produktu: wymaga checkboxa początkowo OFF, sprawdza kliknięcie OFF→ON, klika rzeczywisty HUD `button[data-act="end"]`, zapisuje i wczytuje grę przez menu pauzy, a po odczycie wymaga ustawienia ON i zerowych `pageerror`.

## Wynik powtórki produkcyjnej

Próba 1 na zintegrowanym buildzie osiągnęła działającą grę, otworzyła Spichlerz i potwierdziła, że checkbox startuje jako OFF. Playwright `locator.check()` przekroczył domyślne 30 s podczas rzeczywistego kliknięcia/odświeżania UI; bieg zakończył się przed potwierdzeniem ON, końcem tury i menu save/load. Log: `32-live-attempt-1.txt`.

Dozwolona próba diagnostyczna 2 zapisała jawne markery faz i wydłużyła timeout checkboxa do 120 s. Gra ponownie osiągnęła T1/8 miast (`GAME_READY`), ale kliknięcie rzeczywistego chipu Spichlerza przekroczyło domyślne 30 s, zanim panel się otworzył. Log etapów: `32-live-attempt-2.txt`; podsumowanie maszynowe: `32-integrated-live-result.json`. Po dwóch nieudanych interakcjach produkcyjnych nie wykonano kolejnych prób.

## Werdykt

Build i 91/91 asercji Chromium są PASS. Pełny live end-turn oraz menu save/load pozostają **BLOCKED/niezakwalifikowane**: gra startuje poprawnie, ale produktowa interakcja UI timeoutuje przed checkboxem w próbie 2 (w próbie 1 panel się otworzył, checkbox był OFF, ale jego kliknięcie timeoutowało). Brak dowodu ON po reloadzie, końca tury, zapisu i wczytania w tej powtórce. Nie twierdzę, że UI toggle lub zapis są zaliczone.

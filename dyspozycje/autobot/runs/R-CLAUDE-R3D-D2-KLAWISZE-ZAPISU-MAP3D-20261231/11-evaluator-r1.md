STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D-20261231
GOAL: Ctrl+S i Ctrl+L (Cmd na Macu) w oknie 3D robią dokładnie to co w web (pin 07d2fbd72), jeden raz na naciśnięcie, w tych samych stanach.
RUNDY: 1/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Oceniany commit: `4b056650c3cb71db854e7e0b3f6ef6fed18e4ae7` (kod `ec4d466e2`), baza `739b7ea5b`. Evaluator nie zmieniał kodu i nie commitował.

Zakres diffu (20 plików) mieści się w allowliście: `locales/{pl,en}`, `frontend-v2`, `gpu3d` (bez `scene.rs`), `runs/<ID>`. `lib.rs`, `capabilities`, `Cargo.toml`, `gra/` bez zmian.

## WERDYKT

Główny cel działa: Ctrl+S i Ctrl+L z okna 3D i z main zapisują i wczytują przez te same komendy, raz na zdarzenie, a litery bez Ctrl/Cmd działają jak dotąd. FAIL za jedną wadę stanu po szybkim zapisie, jedną różnicę wobec web opisaną jako ZROBIONE i jedną lukę w teście.

## USTALENIA

1. Po szybkim zapisie przycisk „Wczytaj grę” zostaje wyłączony, gdy wcześniej nie było „ostatniego zapisu”.
   - Miejsce: `src-tauri/frontend-v2/src/ui/saveLoadPanel.ts:47-59` i `controller/saveKeys.ts:79-90`.
   - `takeSave` ustawia magazyn, ale nic nie przelicza `loadButton.disabled`. `draw()` go nie dotyka.
   - Zmierzone w jsdom na prawdziwych `input.js` i `main.ts`: czysty `localStorage`, nowa gra, Ctrl+S z okna 3D. Log `save, write autosave, last autosave`, a potem `disabled=true`, `title="Brak zapisu"`. Klik nic nie robi.
   - Stan trwa do przebudowy widoku (np. koniec tury).
   - `tabela-klawisze.md:54-55` i raport Operatora twierdzą, że przycisk wczytuje ten zapis. W web „Wczytaj grę” w menu pauzy jest po szybkim zapisie aktywne.
   - Test `main.saveKeys.test.mjs:286-289` tego nie widzi: `localStorage` ma już zapis z wcześniejszych testów, a N przed klikiem przebudowuje widok.
   - Poprawka: po udanym `snapshot()` odświeżyć panel zapisu (`disabled` i `title`, z zachowaniem stanu zajętości) i dodać test: brak zapisu, Ctrl+S, od razu klik, `load N`.
2. Ctrl+L w bitwie nie zachowuje się jak w web, a tabela mówi ZROBIONE.
   - W web lista ma `z-index:520` (`gra/src/ui/saveLoadDialog.ts:63`), a scena bitwy to nieprzezroczysta warstwa na cały ekran z `zIndex:'9999'` (`gra/src/battle/battleScene.ts:2820-2830`). Lista powstaje pod bitwą i staje się widoczna dopiero po jej końcu.
   - Port w `controller/saveKeys.ts:100-101` zawsze wynosi main na wierzch, więc lista jest nad bitwą i można z niej przerwać bitwę.
   - `tabela-klawisze.md:42` (wiersz 17) opisuje web jako „lista nad bitwą”, co jest niezgodne ze źródłem.
   - Poprawka (dyspozycja „dokładnie jak w web”): w trakcie bitwy (`siegeEnd.active`) nie wynosić main, z testem; poprawić wiersz 17 i opisać to, co po końcu bitwy zostaje inne niż w web. Jeśli Obrona zostawia obecne zachowanie, wiersz 17 musi mieć RÓŻNICA z uzasadnieniem.
3. Zamknięcie kreatora po wczytaniu spod kreatora nie jest sprawdzone.
   - Miejsce: `main.ts:686` (`closeWizard()` w `showLoaded`).
   - Mutacja: usunięcie `closeWizard()` i `hideSaveLoadDialog()` z `showLoaded` daje 17/17 zielonych. W grze kreator (`z-index:500`, nieprzezroczysty) zasłoniłby wczytaną grę.
   - Poprawka: atrapa `hideNewGameFlow` (`main.saveKeys.test.mjs:26`) liczy wywołania, a test „Ctrl+L under the wizard” (`:234`) to sprawdza.

## KRYTERIA KOŃCA

1. Tabela: FAŁSZ (wiersz 17 i zdanie o przycisku „Wczytaj grę”, ustalenia 1 i 2).
2. Ta sama droga, brak podwójnego wykonania, S i L bez Ctrl/Cmd: PRAWDA. Ta sama para `save_game`/`load_game`; `from_payload` z `main` daje `None`.
3. Skróty webview w oknie 3D: PRAWDA dla zapisu strony i paska adresu (`preventDefault` po `key` i po `code`). Zachowanie WebView2: NIE_ZMIERZONO.
4. Test przez prawdziwe `input.js`, pętlę okna i `main.ts`, czerwienieje po cofnięciu: PRAWDA z luką z ustalenia 3. Dwie zmienione asercje (`main.cameraKeys.test.mjs`, `map3dInput.test.mjs`) są zaostrzone do zachowania z web, żadna nie osłabiona.

## TESTY

Własny świeży worktree na `4b056650c3`, Rust 1.100.1.

- `cargo test --features gpu3d --lib`: 402 passed, 0 failed, 14 ignored.
- `cargo clippy --all-targets -D warnings` z `gpu3d` i bez: 0. `cargo fmt --check`: 0. `git diff --check`: 0.
- `node --test` (90 plików): 879 testów, 873 pass, 0 fail, 6 skipped.
- `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: 0.
- `check-new-code-en.mjs --base 739b7ea5b --head HEAD`: 0 trafień.
- `bramki-przed-push.mjs --base 739b7ea5b`: kod 0, szybkie zielone; długie i tylko CI NIE URUCHOMIONO.
- Mutacje na `main.saveKeys.test.mjs` (17 testów): `input.js` z bazy 8 fail; bez `preventDefault` 1 fail; `mapWindowKeys.ts` z bazy 15 fail; bez wyjątku `KeyF`/`KeyM` 2 fail; bez `closeWizard`/`hideSaveLoadDialog` 0 fail.
- Nagłówek slotu z prawdziwego zapisu silnika (tymczasowy wydruk, cofnięty): tura 1, jednostki 3, miasta 2, `Standardowy`, seed 42.
- Próbne scalenie bez konfliktów: `origin/...d2-podpowiedzi-fc` (`d050e5928`), `origin/...d2-blokada-okien-fc` (`01c2b0bde`), `claude-wip/d2-lod-bryly` (`3a62ba222`), lokalna `rust-port-wip/civ3-claude-20261220` (`017eafde0`). Po scaleniu testów nie uruchamiano.

Porównanie z raportem Operatora: liczby testów i bramek się zgadzają. Nie zgadza się zdanie o przycisku „Wczytaj grę” i opis web w wierszu 17.

Sprawdzone i bez zastrzeżeń: komunikat pod kreatorem ma `z-index` 320 pod warstwą 500, ale w web jest tak samo (`main.ts:26246-26247` chowa menu przed kreatorem, `:17308` daje wtedy 320).

## BLOKADY

Brak. Natywne okno i Windows: NIE_ZMIERZONO.

## NASTĘPNY KROK

Obrona (ustalenia 1-3), potem Final Control.

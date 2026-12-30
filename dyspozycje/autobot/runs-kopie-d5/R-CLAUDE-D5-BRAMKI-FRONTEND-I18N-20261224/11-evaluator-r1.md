# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224
GOAL: kto zmienia frontend albo teksty (src-tauri/frontend-v2/**, locales/**), dowie się przed pushem o tym samym błędzie, który pokazałoby CI bez przeglądarki, w ok. 2 minuty.
RUNDA: 1/5
OCENIANY COMMIT: f29d16073d9d80b664ac7f6991592abd975be932 (gałąź claude-wip/d5-bramki-frontend; kod w 9a707c9b8, raport Operatora w f29d16073)
BAZA: 39b063ed51748ccc84115e3606d27e9b84abef4a
IZOLACJA EVALUATORA: świeży worktree --detach na f29d16073, usunięty po pomiarach (`git worktree remove --force`, `prune`). Worktree tematu (`wt-bramki-frontend`) czyste, bez zmian.

## ZMIANY/COMMIT (zakres diffu względem bazy)

Diff `39b063ed5..f29d16073` = 5 plików, zgodnie z allowlistą dispatchu:

- `tools/bramki-przed-push.map.json`
- `tools/bramki-przed-push.mjs`
- `tools/bramki-przed-push.test.mjs`
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224/00-dispatch.md`
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224/10-operator-r1.md`

Brak zmian w `gra/`, `src-tauri/frontend-v2/**` (poza node_modules lokalnie w worktree ewaluatora), `locales/**`, `.github/workflows/**`, `WERSJE.md`. Przeczytano cały diff `.mjs` i `.map.json`. `git diff --check 39b063ed5 HEAD`: exit 0. Zakres = allowlista.

## TESTY (własne pomiary w świeżym worktree)

- `node --test tools/bramki-przed-push.test.mjs`: 56/56 zielone (pass 56, fail 0).
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 238/238 zielone, 0 fail, 0 skipped (8 s). Zgodne z 10-operator-r1.
- `node tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5`: 0 trafień blokujących, 4 ostrzeżenia niebloking.
- `actionlint -no-color`: exit 0 (brak zmian w workflow).
- Dry-run planu `node tools/bramki-przed-push.mjs --plan --base 39b063ed5` na zmianie 5 plików: bramki `bramki-testy`, `git-diff-check`, `i18n-kod-en` (+ `frontend-v2` w pełnym planie po probe).

### B1 — wybór bramek i przebieg (zmierzone sam)

- Probe: dopisany komentarz do `src-tauri/frontend-v2/src/main.ts` i do `locales/en/common.ftl` (potem `git checkout --`, `git status` czysty).
- Plan: `frontend-v2-szybkie` (szybka) i `frontend-v2-testy-node` (długa, NIE URUCHOMIONO bez --pelne), plus `frontend-ci-sciezki-testy`, `bridge-contract-cjs`, `i18n-testy` (długie, NIE URUCHOMIONO). Zgodne z dispatchem (podział wg pola `szybka`).
- Prawdziwy bieg `node tools/bramki-przed-push.mjs --base 39b063ed5` (npm ci w worktree ewaluatora, 53 pakiety): exit 0, WYNIK: szybkie bramki zielone. `frontend-v2-szybkie` ZIELONA, real 124,4 s / user 126,5 s, przy obciążeniu 4,5 na 4 rdzeniach (Operator mierzył 99–102 s przy innym obciążeniu; w celu ok. 2 min, ale na zajętej maszynie to jest górna granica). Wynik: `/tmp/claude-0/s/978716030049/scratchpad/eval-r1-real-A.txt`.
- Długa bramka `frontend-v2-testy-node` uruchomiona poleceniem z mapy (dokładnie `bash -c` z mapy) w `src-tauri/frontend-v2`: exit 0, 79 plików, 732 testy, pass 731, fail 0, skipped 1 (real 137,6 s). Wynik: `/tmp/claude-0/s/978716030049/scratchpad/eval-testy-node.txt`.

### B2 — błąd typu K2 czerwieni lokalnie

- Kopia pliku `locales/en/common.ftl`, usunięty klucz `language-label` (`sed -i`), `npm run harness:i18n` w `src-tauri/frontend-v2`: exit 1, `klucz używany w src/ (ui/languageSwitch.ts) nieobecny w locales/en: language-label`, czas 3,6 s. Plik przywrócony `git checkout --`, `git status` czysty. Wynik: `/tmp/claude-0/s/978716030049/scratchpad/eval-b2.txt`.

### B3 — brak środowiska nie jest zielone

- Brak pinu weba: wywołanie `runGate` na żywo z fałszywym SHA (`0123456789ab…`) w `wymagaObiektowGit`: `status: NIE SPRAWDZONO`, powód `brak obiektow commitow: 012345678 (git fetch --no-tags --depth=1 origin <pelny sha>); co uruchomic: cd src-tauri/frontend-v2 && npm ci …`. Zielone nie jest. Testy B3 w pliku: 3/3 pass.
- Brak node_modules: pokryte testem `B3: missing node_modules is not checked…` oraz przebiegiem Operatora (exit 2, WYNIK: NIEPELNY). Nie powtarzano niszczenia node_modules.

### B4 — mapa zgodna z frontend-v2.yml

- Lista pinów w `wymagaObiektowGit` (oba bramki frontendowe) jest identyczna z pętlą `for pin in …` w kroku "Fetch web pin objects" w `.github/workflows/frontend-v2.yml` (5 SHA, w tej samej kolejności). Test `B4: the web pins…` pass. Wszystkie 5 obiektów obecne lokalnie (`git cat-file -e`).
- Komenda testów node z mapy wybiera te same 79 plików co `find src tools -name '*.test.mjs' | sort` w CI, bez `tools/check-frontend-ci-paths.test.mjs` (ma osobną bramkę).
- Brak osieroconych odwołań do `frontend-v2-typecheck` w repo (`grep` poza `dyspozycje/autobot/runs/`: 0 trafień).
- Rozbieżność `node --test "${files[@]}"` ma nowy powód; `node tools/check-frontend-ci-paths.mjs --dynamic` bez zmian.

### B5 — brak powtórzenia polecenia

- Plan dla mieszanej zmiany (frontend + plik strażnika + locales) nie zawiera dwóch identycznych argv (test `B5: …` pass). Sprawdzono też po nazwach pól: w mapie są duplikaty komend tylko między bramkami cargo, które nigdy nie są wybierane razem dla zmian frontendu/locales (nie dotyczy tematu).

### B6 — CI po pushu

Poza zakresem ewaluacji (dział). DEPLOY/PUSH: NIE WYKONANO.

## NALEZIENIA

1. Harness Start Rust kreatora (`harness:newgame-rust-path`) nie jest uruchamiany lokalnie, mimo że jest to krok `frontend-v2.yml` bez przeglądarki (jsdom) i mieści się w celu GOAL. Uzasadnienie w mapie (`workflowy["frontend-v2.yml"].tylkoCI`) podaje koszt („Pełne archiwum 425 MiB odrzucone jako koszt”, raport Operatora) i zasadę „mapa nie wiąże bramek z gra/”. Oba powody są słabe:
   - Zmierzone przez ewaluatora: `git archive edb8fb56… gra/src gra/data | tar -x` to 65 MB i 0,4 s; `npm run harness:newgame-rust-path -- --pin-dir <katalog>` to exit 0 w 1,5 s. Koszt jest pomijalny, a pełne 425 MiB nie jest potrzebne.
   - Zakaz „gra/” nie wynika z R-PROC-AUTOBOT §9 (tam: zakaz `npm run build/dev` w `gra/` oraz nie zmieniać `gra/`). To samoograniczenie testu: `tools/bramki-przed-push.test.mjs:415-418` odrzuca każdą bramkę, której `katalog` zaczyna się od `gra` albo której argv zawiera `gra/`. Odczyt przez `git archive <pin>` nie zmienia `gra/` ani nie uruchamia nic w `gra/`.
   Oczekiwana poprawka (wybrać jedną): (a) dodać bramkę krótką (np. `frontend-v2-newgame-rust-path`, szybka, `wymagaObiektowGit` z edb8fb56, polecenie `bash -c` z `git archive edb8fb56115e9dec0a58614dfb23ca6173d60c9a gra/src gra/data | tar -x -C "$(mktemp -d)"` i `npm run harness:newgame-rust-path -- --pin-dir <tmp>`), dodać ją do reguł `src-tauri/frontend-v2/**` i `locales/**` oraz do `workflowy["frontend-v2.yml"].lokalne`, a test granic zawęzić do `katalog` (cwd) i `build/dev`; albo (b) zostawić decyzję, ale poprawić uzasadnienie w `tylkoCI` i w commit message na prawdziwy powód (test granic argv), i zapisać to jako świadomą lukę w raporcie Final Control. Wariant (a) jest zgodny z GOAL.

2. Błędne twierdzenie o kolejności: frontend-szybka bramka i jej opis w mapie, komunikat commitu 9a707c9b8 i nazwa testu `tools/bramki-przed-push.test.mjs:757` mówią „w kolejności CI”. Kolejność bramki to `typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate` (zgodna z dispatchem B1). Kolejność w `.github/workflows/frontend-v2.yml` to `check → harness:i18n → typecheck:harness → mutate`, a `typecheck` jest na końcu. Oczekiwana poprawka: zmienić słowo „CI” na „z dispatchu” w opisie bramki w mapie, w nazwie testu (linia 757) i w komunikacie (lub, jeśli Operator woli, ustawić kolejność CI i dostosować test). Nie wpływa na wynik bramek.

3. Nit (niebloking, zgodne z konwencją): ostrzeżenie `check-new-code-en` dla polskiego literału `'SPRAWDZ'` w `tools/bramki-przed-push.test.mjs:817` (`assert.equal(result.status, 'NIE SPRAWDZONO')`). Mapa tego nie blokuje; opcjonalnie zostawić, jak zrobił Operator.

## BLOKADY

- Brak blokad w zakresie tematu. Kryteria B1–B5 spełnione zgodnie z dispatchem.
- Ustalenie 1 dotyczy zakresu GOAL (krok bez przeglądarki poza lokalnymi bramkami); decyzja po stronie Obrony/Final Control.
- Pomiar czasu szybkiej bramki na tej maszynie: 124 s przy obciążeniu 4,5 (Operator: 99–102 s). Mieści się w „ok. 2 minuty”, ale z małym zapasem.
- Niedziałający serwis w logu proxy (cdn.playwright.dev, 403) pojawił się w trakcie pomiarów; nie dotyczy bramek szybkich (żadna nie pobiera Playwright).

## ODCHYLENIA OD DISPATCHU (ocena)

- Trailery commitu: Operator użył `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z wytycznymi atrybucji sesji, zamiast `Claude <noreply@anthropic.com>` z dispatchu. Akceptowane.
- Podział bramek wg pola `szybka` zamiast jednej bramki: dozwolony dispatchem, bo pomiar (113 s + 128 s) przekracza 2 min.

## RUNDY

1/5. Brak powtórek. Werdykt: PASS-WITH-NOTES; defenseNeeded = true (ustalenia 1 i 2 do naprawy przez Obronę przed Final Control).

## NASTĘPNY KROK

Obrona (12-obrona-r1.md) decyduje o ustaleniach 1 i 2 (ustalenie 3 opcjonalne); potem Final Control (13-final-control-r1.md) na tym samym ID. Integracja i deploy wyłącznie po READY_FOR_DEPLOY i osobnej autoryzacji.

## DEPLOY/PUSH: NIE WYKONANO

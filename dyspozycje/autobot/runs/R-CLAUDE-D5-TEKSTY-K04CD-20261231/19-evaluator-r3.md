# 19-evaluator-r3 — R-CLAUDE-D5-TEKSTY-K04CD-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TEKSTY-K04CD-20261231
GOAL: D5-144b (orkiestrator): harnessy run-k04c-units i run-k04d-units zielone przez tabelę odstępstw z rejestru (poz. 44 = D5-41 → D5-44, wariant B; REJESTR-RUST.md:4233, pozycja 4), wpięte w CI, bez cofania decyzji właściciela. Ocena rundy 3 commita 4c80747fd6.
ZMIANY/COMMIT: oceniany commit 4c80747fd643c0177cc89a264a89115cd578ce25 (gałąź claude-wip/d5-k04cd), rodzic 07a2d80a81. Zmiana tej rundy: dwa pliki, oba w katalogu runu (`16-obrona-r2.md` poprawki liczb, `18-operator-r3.md` nowy). Brak zmian kodu, brak zmian w gra/, brak zmian WERSJE.md. Ocena bez commitów, bez poprawek kodu. `git diff --check 07a2d80a81 4c80747` czysty.

Zakres względem allowlisty (sprawdzone sam):
- `git diff --name-only 41ff601ac5 4c80747` = 16 plików: 9 w katalogu runu (00, 10–16, 18) i 7 poza nim (`.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json`, `.../tools/dom-harness/k-odstepstwa.mjs`, `.../run-k04c-units.mjs`, `.../run-k04d-units.mjs`, `src-tauri/frontend-v2/tools/i18n-web-divergence.json`, `tools/bramki-przed-push.map.json`). Wszystkie w allowliście (dispatch r1 + dopisek r2: tools/** korzeń, workflow, pliki z merge, katalog runu).
- `git diff --name-only 606850b355 4c80747` = 391 (operator podał 390 dla stanu 07a2d80a81 przed dodaniem pliku 18; różnica wynika z samego pliku 18, nie z kodu).
- Pliki `.rs`/`Cargo*` z merge hkbm-fc (`git diff --name-only 781a92dcba 2fa49e36d7`) = 45, zgodnie z pkt 5 obrony r2.

TESTY (świeży worktree na 4c80747fd6, `npm ci` w src-tauri/frontend-v2 rc=0; worktree usunięty po ocenie; brak CARGO_TARGET_DIR, bo cargo nie było w zakresie tej oceny):
- `node tools/dom-harness/run-k04c-units.mjs`: rc=0, wektory=85 zielone=85 bledne=0 jsdomErrors=0.
- `node tools/dom-harness/run-k04d-units.mjs`: rc=0, wektory=81 zielone=81 bledne=0 jsdomErrors=0.
- `mutate-k04c-units.mjs`: mutacje=37 wykryte=37 niewykryte=0, rc=0.
- `mutate-k04d-units.mjs`: mutacje=24 wykryte=24 niewykryte=0, rc=0.
- `npm run typecheck`: rc=0. `npm run test:i18n`: rc=0.
- `node tools/check-dom-harness-ci.mjs`: ok, harness files reached from CI: 61.
- `node --test tools/check-dom-harness-ci.test.mjs tools/k-odstepstwa.test.mjs tools/i18n-nazwy-z-kodu.test.mjs`: pass 37, fail 0.
- `node --test tools/i18n-plural*.test.mjs`: pass 31, fail 0.
- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- Pozostałe `run-k04-units*.mjs` / `run-k04b-units.mjs` wymagają `--pin-dir` i nie były uruchamiane w tej ocenie; ich pliki nie zmieniły się względem hkbm-fc (poza zakresem zmian tematu).

ANALIZA K1–K4 I DOPISKU r2 (zmierzone):
- K1: pięć pozycji z dispatchu ma wpisy w `tools/i18n-web-divergence.json` z `webValue` zgodnym z pinem 07d2fbd72: kult:zasieg = `k04c-kultura-borderradius-pierscieni` (web `gra/src/ui/cityPanel.ts:4072`, „+N pierścieni”); kult:granice = `k04d-kultura-borderradius-pierscieni-wokol` (web :6165); kult:brak-religii = `k04c-kultura-brak-danych-silnika-hak` (web :4161, „Brak danych silnika (hak getReligionState) — wartości z parametów powyżej.”); zam:wzor-rownowaga = `k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w` (web :5081); zam:szczescie-mechanika = `k04c-zamoznosc-w-0-karazero-dalej` (web :5103). Tabela `ODSTEPSTWA` w `k-odstepstwa.mjs` wiąże każdy z nich z kluczem rejestru (pin == webValue, port == value), harness rzuca błąd przy rozjeździe.
- Podstawa rejestrowa: dla „nazwy z kodu” (hak getReligionState, rownowaga(W), cap) — REJESTR-RUST.md:4233 pozycja 4 (D5-41 → D5-44, wariant B) potwierdzona w treści rejestru. Dla liczebników PL (kult:zasieg, kult:granice, pozostałe wpisy `kind: plural`) — REJESTR-RUST.md:4223 („odmiana liczebników PL poprawiona mimo webu”, ABC 2026-12-23). Oba źródła istnieją w pliku rejestru w worktree.
- K2: run-k04c i run-k04d EXIT 0; wpisy k04c/k04d nie występują w `dom-harness-ci-exceptions.json` (grep pusty dla kult/zam); harnessy wpięte w `frontend-v2.yml` i check-dom-harness-ci ok.
- K3: typecheck, test:i18n, strażniki odmiany i nazw-z-kodu zielone. Inne harnessy k04* nie uruchomione (patrz TESTY).
- K4: mutate-k04c 37/37 i mutate-k04d 24/24 wykryte.
- Przy odmianie en (ustalenie r1) przywrócone w r2: potwierdzone w raporcie 15, nie ponownie mierzone w całości poza testami odmiany (pass).

ZARZUTY OPERATORA r3 — WERYFIKACJA:
- Pkt 1 FC r2 (liczby w obronie): poprawione w 16-obrona-r2.md; drobna nieaktualność liczb, patrz ustalenie 1.
- Pkt 2 FC r2 (cargo, 45 plików .rs/Cargo*): dopisek w obronie r2 pkt 5 zgodny z faktami (45 potwierdzone). Bramka cargo NIE została tu uruchomiona i nie była wymagana przez kryteria K1–K4 tej rundy; pozostaje blokadą przed READY_FOR_DEPLOY (ustalenie 4).
- Pkt 3 FC r2 (raporty 14/15/16 nieśledzone): w 4c80747 są śledzone (`git ls-tree` pokazuje 14, 15, 16, 18).
- Pkt 4 FC r2 (90 wpisów divergence z przeredagowanym reason): nie dotyczy kluczy k04c/k04d i pochodzi ze scalenia hkbm-fc, nie z tej rundy (ustalenie 3).

USTALENIA:
1. `.../R-CLAUDE-D5-TEKSTY-K04CD-20261231/16-obrona-r2.md` (sekcja „Uzupełnienie”, pkt 4) oraz `.../18-operator-r3.md` (sekcja TESTY, pierwsza pozycja): podają „allowlista 15 plików (8 w katalogu runu, 7 poza nim)” oraz „baza 390”. Stan na 4c80747 to 16 plików (9 w katalogu runu, bo dochodzi 18) i 391 względem bazy 606850b355. Oczekiwana poprawka: zaktualizować liczby do stanu commita albo napisać wprost, że liczby dotyczą stanu przed dopisaniem 18. Nieblokujące (tylko dokumentacja).
2. `src-tauri/frontend-v2/tools/dom-harness/k-odstepstwa.mjs:4` — komentarz podaje pin `9b019a7d8`, a dispatch, raport 15 i wpisy rejestru zakładają pin `07d2fbd72`. Oczekiwana poprawka: ujednolicić pin w komentarzu do 07d2fbd72 (albo, jeśli 9b019a7d8 jest świadomym nowym pinem, odnotować to w raporcie i w dispatchu). Plik w allowliście tematu.
3. `src-tauri/frontend-v2/tools/i18n-web-divergence.json`: 90 wpisów (spoza kluczy k04c/k04d) ma przeredagowane `reason` z hkbm-fc (np. k04c-porzadek-*, k04d-gospodarka-*, k04b-*). Nie wpływa na K1–K4 i harnessy są zielone. Oczekiwana decyzja: Final Control/właściciel, czy przywrócić brzmienie sprzed merge (dispatch r2 pkt 2 mówi o przywróceniu „dla tych kluczy”). Nieblokujące dla tego tematu.
4. Cargo (45 plików `.rs`/`Cargo*` z merge hkbm-fc, `src-tauri/src/gpu3d/*.rs`, `src-tauri/src/lib.rs`, `src-tauri/src/render_payload.rs`, `rust-port/**`): bramka cargo nie była uruchomiona na scalonym SHA ani nie ma dowodu z hkbm-fc. Przed READY_FOR_DEPLOY wymagane: cargo na scalonym SHA albo dowód z gałęzi hkbm-fc. To blokada integracji, nie wada tej rundy (zgodnie z dopiskiem r2 pkt 1 i obroną r2 pkt 5).

BLOKADY: brak blokad technicznych w zakresie tematu. Cargo przed READY_FOR_DEPLOY (ustalenie 4).

RUNDY: 3/10 (r1: FAIL; r2: PASS-WITH-NOTES; r3: PASS-WITH-NOTES)
NASTĘPNY KROK: Obrona r3 (ustalenia 1 i 2 — drobne poprawki dokumentacji/komentarza w allowliście), następnie Final Control r3. Integracja orkiestratora dopiero po Final Control; przed READY_FOR_DEPLOY bramki cargo na scalonym SHA (ustalenie 4).
DEPLOY/PUSH: NIE WYKONANO

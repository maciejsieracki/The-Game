# 11-evaluator-r1 — R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230
GOAL: Kto zmienia gpu3d, przed pushem jednym poleceniem uruchamia testy gpu3d dotyczące zmienionych modułów na lavapipe; bez narzędzi dostaje NIE SPRAWDZONO z poleceniem, nigdy zielone.
OCENIANY COMMIT: 96760d6c37dd4dec7473f25dd7efcefcb2ade1fe (gałąź claude-wip/d5-gpu3d-lokalnie), baza 16de03b37dcaca03f83ebff04b1b4b1968194cd5

## ZMIANY/COMMIT

Diff względem bazy: 5 plików, wszystkie w allowliście (tools/ + katalog runu):

- `tools/bramki-przed-push.map.json` (+ bramki `gpu3d-lokalnie`, `gpu3d-filtr-testy`, reguły, wpis crate `src-tauri`, tekst `tylkoCI` dla `tauri-gpu3d.yml`)
- `tools/gpu3d-filtr.mjs` (nowy, 357 linii)
- `tools/gpu3d-filtr.test.mjs` (nowy, 210 linii)
- `dyspozycje/autobot/runs/R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230/00-dispatch.md` i `10-operator-r1.md`

Poza diffem: `src-tauri/**`, `gra/**`, `.github/**`, `tools/bramki-przed-push.mjs` nie zmienione. `git diff --check` czysto.

Uwaga o efekcie ubocznym (nie w commicie): wg raportu operatora wpis `.target/` dodano do `.git/info/exclude` wspólnego katalogu `.git` (zob. `git rev-parse --git-common-dir`), więc wpływa na wszystkie worktrees. Potwierdzono obecność wpisu; nie jest to część commita.

Worktree oceniający (`eval--GPU3D-LOKALNIE-20261230-r1`, detached na 96760d6c37) usunięto razem z `.target`. Nic nie commitowano ani nie pushowano.

## KRYTERIA — ZMIERZONE SAMODZIELNIE

- N2 (mapa i skrypt): wpis `gpu3d-lokalnie` ma `szybka: false`, `kodNieSprawdzono: 3`, polecenie `node tools/gpu3d-filtr.mjs --baza {BAZA}`; `--plan` bez `--pelne` nie uruchamia (status "uruchomi --pelne"). Reguła wyboru jawna w nagłówku skryptu i w `wybierzTesty` (`tools/gpu3d-filtr.mjs:65-106`). Zob. ustalenie 2 (zakres selekcji) i ustalenie 1 (cel cargo).
- N3 (brak adaptera): uruchomione z `VK_ICD_FILENAMES=/nonexistent/icd.json` na filtrze `gpu3d::e2e_tests::`: test padł na `GPU adapter required`, skrypt wypisał `NIE SPRAWDZONO: brak adaptera GPU (Mesa lavapipe)`, kod wyjścia 3. Potwierdzone.
- N4 (zielony i czerwony przebieg przez bramkę):
  - Zielony: komentarz-sonda w `src-tauri/src/gpu3d/e2e_tests.rs`, `--baza HEAD`, wybór `gpu3d::e2e_tests::`. Wynik: `e2e: name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan`, `uruchomionych testow: 1`, kod 0. Czas: kompilacja zimna 11 min 54 s, cały przebieg real 12 min 23 s, user 19 min 17 s.
  - Czerwony: mutacja `e2e_tests.rs:237` (`assert!(count > 0, ...)` → `assert!(count == 0, ...)`) w `assert_drawn`. Wynik: `test result: FAILED. 0 passed; 1 failed`, `czerwona: cargo test zakonczyl sie kodem 101`, kod 1. Plik przywrócony z kopii, `git diff` pusty.
- N5 (strażniki i kontrole):
  - `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 504/504 (w tym gpu3d-filtr 20/20, bramki-przed-push 66/66).
  - `actionlint -no-color`: exit 0.
  - `git diff --check 16de03b37d HEAD`: czysto.
  - KOD-EN (`tools/i18n/check-new-code-en.mjs --mode error --base 16de03b37d ...`): 0 trafień blokujących, 28 ostrzeżeń (polskie identyfikatory w `gpu3d-filtr.mjs` i testach). Patrz nit 3.
- N1 (pomiar): operator podał kompilację zimną 10 min 47 s (PRZED) i przebieg całego zestawu 12 min 30 s. Mój pomiar kompilacji zimnej przez bramkę (11 min 54 s) jest tego samego rzędu, więc liczby operatora są wiarygodne. Obciążenie maszyny podczas mojego biegu: load 6–9 na 4 rdzeniach, czasy nie są porównywalne 1:1 z CI.

## TESTY

Wszystkie uruchomienia z powyższego punktu wykonane w świeżym worktree na 96760d6c37, z `--cel-cargo` wskazującym na `.target` w scratchpadzie (usunięty po biegach).

Nie uruchamiałem całego zestawu gpu3d (ok. 12 min dodatkowo); wynik operatora 381 passed, 11 ignored nie został przeze mnie powtórzony.

## BLOKADY

Brak blokad technicznych dla zamkniętego zakresu bramki. Dwa ustalenia wymagają decyzji Obrony (poniżej).

## USTALENIA

1. `tools/gpu3d-filtr.mjs:220` oraz `:320`; `tools/bramki-przed-push.map.json:164`. Cel cargo jest ignorowany przez bramkę. `srodowiskoCargo` nadpisuje `CARGO_TARGET_DIR` wartością `celCargo` (linia 220), a `celCargo` to zawsze `opts.celCargo` albo nowy `mkdtemp` w `os.tmpdir()` (linia 320). Polecenie w mapie nie przekazuje `--cel-cargo`, a `bramki-przed-push.mjs` ustawia `CARGO_TARGET_DIR` w środowisku (`bramki-przed-push.mjs`, runGate ok. linia 474), które skrypt ignoruje. Sprawdzone: `srodowiskoCargo('/x/target', {CARGO_TARGET_DIR:'/worktree/.target'}).CARGO_TARGET_DIR` daje `/x/target`. Skutek: każda bramka przez `bramki-przed-push --pelne` robi zimną kompilację w `/tmp` (potwierdza to pomiar operatora: binarka testów 631–694 s), zamiast prywatnego `.target` w worktree wymaganego w dispatchu. Oczekiwana poprawka: użyć `opts.celCargo ?? process.env.CARGO_TARGET_DIR`, a `mkdtemp` tylko jako ostatni wybór; albo dodać `--cel-cargo` do polecenia w mapie i zostawić katalog do ręcznego usunięcia, zgodnie z dispatchem.

2. `tools/gpu3d-filtr.mjs:90-97` (reguła zależności przechodnich). Reguła jest bezpieczna, ale efektywnie wybiera cały zestaw dla 26 z 29 modułów. Zmierzone: `wybierzTesty` dla każdego modułu daje `all` dla 26, a filtr tylko dla `e2e_tests`, `resize_leak_tests`, `siege_tests`. `closure('scene')` ma 29 elementów. Dispatch N2 zakładał filtr modułu dla zmian niewspólnych (wspólne: scene, runtime, mod itd. = cały zestaw). Obecna reguła spełnia GOAL („testy dotyczące zmienionych modułów“) w sensie konserwatywnym, ale każda zmiana gpu3d kosztuje ok. 12 min. Do decyzji: (a) zaakceptować i zapisać w `tylkoCI`/opisie mapy, że lokalnie prawie zawsze działa cały zestaw; albo (b) zawęzić regułę z jawnym opisem ryzyka pomijanych zależności. Rekomendacja Evaluatora: (a) z jawną notą w opisie bramki, bo zawężenie bez domknięcia nie ma pokrycia dla zależności przez cechy i inferencję typów.

3. Nity (niebloczące):
   - `tools/gpu3d-filtr.mjs:218`: komentarz „Vulkan only, as on the CI runner“ jest nieprecyzyjny. `.github/workflows/tauri-gpu3d.yml` (linia 175) nie ustawia `WGPU_BACKEND`; CI ma po prostu tylko Vulkan z powodu zainstalowanych sterowników. Poprawić komentarz.
   - `tools/gpu3d-filtr.mjs:330`: `spawnSync` bez limitu czasu. CI ma `timeout-minutes: 30`. Rozważyć `timeout`.
   - `tools/gpu3d-filtr.mjs` i testy: polskie identyfikatory (`wybierzTesty`, `wczytajTeksty`, `klasyfikujWynik`, `powodPliku` i in.) dają 28 ostrzeżeń KOD-EN. Dispatch wymagał komentarzy po angielsku; komentarze w skrypcie są po angielsku, ale identyfikatory nie.
   - `.git/info/exclude` wspólnego katalogu git: wpis `.target/` poza commitem (zob. ZMIANY/COMMIT).
   - Ryzyko resztkowe reguły słowa (`\bX\b`): zależność przez implementację traita lub inferencję typu bez nazwania modułu nie jest wykrywana. Dotyczy tylko modułów niewspólnych i jest ograniczone do testów gpu3d.

## RUNDY

1/5

## NASTĘPNY KROK

Obrona R1: rozstrzygnąć ustalenie 1 (poprawka celu cargo; obowiązkowa zgodnie z dispatchem) i ustalenie 2 (decyzja o zakresie selekcji, z notą w opisie bramki). Nity 3 można poprawić w tym samym przebiegu. Po poprawce: Evaluator R2 (ten sam TEMAT).

DEPLOY/PUSH: NIE WYKONANO

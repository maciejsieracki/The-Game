STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-GPU3D-CZAS-20261225
GOAL: job(y) gpu3d w CI z zapasem co najmniej 10 min do limitu 30 min, ten sam zestaw testów, ta sama surowość (REQUIRE_GPU=1, --test-threads=1, strażnik po testach). Ocena Evaluatora r2: zapas PRZEWIDYWANY (14,4 min, zakres 12,9-15,2), nie zmierzony w CI; G1 częściowe; limit 30 min bez zmiany do decyzji właściciela.
ZMIANY/COMMIT: ocenione eedbc079a05a573b82f6285edf16424253f2c9fb (gałąź claude-wip/d5-gpu3d-czas; baza fa22f255a; commity cce64effc, 0654c619c, 2c03ed07f, eedbc079a). Uwaga procesowa: pełny SHA podany w dispatchu (eedbc079a8a6b6f6a1b5d6b0f8e5a1a3f4e2c0d1) nie istnieje w repozytorium; oceniony jest tip gałęzi o tym samym prefiksie 9 znaków (eedbc079a), zgodny z polem commit w raportach.
Diff względem bazy (git diff --stat): .github/workflows/tauri-gpu3d.yml (43 linie) oraz katalog runu: 00-dispatch.md, 10-operator-r1.md, 12-obrona-r1.md, 14-operator-r2.md. Allowlista zachowana: brak zmian w src-tauri/, rust-port/, gra/, tools/, Cargo.toml. Untracked 11-evaluator-r1.md w worktree tematu nie jest w commicie.
Zmiana w workflow (przeczytany cały diff): w env joba CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_PROFILE_TEST_OPT_LEVEL=1 (wartości identyczne jak w 0654c619c, późniejsze commity zmieniły tylko komentarze); blok Timing i komentarze przy timeout i env przepisane po angielsku. Kroki testów, strażnik (linie 125-152), triggery i timeout-minutes: 30 bez zmian.

TESTY (Evaluator r2, własny świeży worktree na eedbc079a05, usunięty po ocenie):
- git diff --check fa22f255a HEAD: rc 0.
- actionlint .github/workflows/tauri-gpu3d.yml: rc 0.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs: 272 pass, 0 fail, rc 0.
- node tools/rust-testy-po-lint.mjs: jobs=26, test-steps-after-lint=11, violations=0, rc 0.
- node tools/cargo-locked-check.mjs: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0, rc 0.
- node tools/i18n/check-new-code-en.mjs --base fa22f255a: 0 hit, 0 warning, 35 linii w zakresie w 1 pliku, mode=error, rc 0.
- G2 (lista testów): cargo test -- --list na moim buildzie: 322 linie (318 testów); posortowana lista identyczna z list-E0.txt operatora. Wynik testów: 308 passed + 10 ignored = 318, każdy test wykonany raz.
- G3 (strażnik): krok Guard (linie 128-152 workflow) uruchomiony na moim logu przebiegu 1: rc 0 i wypisał linię e2e: name. Ta sama procedura na kopii logu z „test result: FAILED.” zamiast „ok.”: rc 1 (strażnik działa).
- G4 (stabilność), moje przebiegi na lavapipe, env jak w jobie CI (cargo 1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, CARGO_TERM_COLOR=always, debuginfo 0, test opt-level 1), REQUIRE_GPU=1, --test-threads=1:
  - build (cold, prywatny CARGO_TARGET_DIR): real 406,2 s / user 718,6 s (operator E1: 403 s / 720 s, zgodnie).
  - przebieg 1: real 341,9 s / user 337,7 s; przebieg 2: real 349,0 s / user 344,0 s; przebieg 3: real 370,1 s / user 369,8 s.
  - każdy przebieg: 308 passed, 0 failed, 10 ignored, exit 0; 0 SKIPPED, 0 FAILED, 0 panicked; e2e name="llvmpipe (LLVM 20.1.2, 256 bits)".
  - Łącznie z operatorem (3 przebiegi E1) i Evaluatorem r1 (3 przebiegi): 9 zielonych przebiegów, bez awarii.
- Profil kompilacji z JSON cargo (--message-format=json na zbudowanych artefaktach): civ-engine opt_level=2 (zachowane przez [profile.dev.package.civ-engine] w src-tauri/Cargo.toml:46-47); civ-renderer, civ-view-model, civ-client, civ-i18n i tokio opt_level=1; debuginfo=0 wszędzie. Zgodne z komentarzem w workflow (linie 94-99).
- Odczyt CI (gh run view / gh api, tylko odczyt):
  - 51666097318 (fd892f9): job 21:02:01 -> 21:28:31 = 1590 s (26,5 min); kroki: checkout 39 s, apt 25 s, Rust 8 s, testy 21:03:15 -> 21:28:27 = 1512 s; log kroku testów: „287 passed; 0 failed; 9 ignored; finished in 1138.78s”, czyli build ok. 373 s.
  - 51664312003 (772bb221): job 20:50:16 -> 21:16:57 = 1601 s (26,7 min).
  - blob tauri-gpu3d.yml 7c98317f2 identyczny w fd892f9 i 772bb221 (potwierdzone git rev-parse).
- Przewidywanie (PREDICTED): z mojego pomiaru buildu (406 s zamiast 387 s) wychodzi 78 + 373 x 406/362 + 1224 x 374/995 = 78 + 418 + 460 = 956 s, czyli ok. 15,9 min. Mieści się w przedziale 14,8-17,1 min z komentarza; zapas ok. 14 min. Sprawdzono arytmetykę z komentarza (linie 43-46): 373 x 387/362 = 399; 1139 x 318/296 = 1224; 1224 x 374/995 = 460; przedziały 413-551 s są zgodne.

BLOKADY / USTALENIA:
1. [nie blokuje] G1 częściowe: warianty (a) podział na 2 procesy i (d) inne tanie nie zmierzone; wybrany (c) (+ b) zapisany wprost w 12-obrona-r1.md i w komentarzu. Evaluator r1 dopuścił tę ścieżkę (oznaczenie G1 jako częściowe), więc nie jest to wada, lecz otwarte ryzyko.
2. [decyzja właściciela, nie blokuje] G5: timeout-minutes: 30 bez zmiany (workflow linie 84-86); decyzja wprost zapisana w komentarzu. Zmiana progu jest w dispatchu wymieniona jako sprawa DECISION_REQUIRED, więc pozostaje dla właściciela albo Final Control.
3. [nie blokuje, inherentne] GOAL (zapas >= 10 min) niepotwierdzony: 15,6 min to przewidywanie. Potwierdzenie tylko po integracji przebiegiem CI na nowym kodzie (odczyt przez gh api). Evaluator nie pushuje ani nie uruchamia CI.
4. [uwaga o dowodzie G4] Sterownik na runnerze CI to llvmpipe LLVM 22.1.2 / Mesa 26.2.4 (log przebiegu 159706850953, kroki Tests i Guard, ubuntu 26.04). Lokalne przebiegi G4 są na LLVM 20.1.2 / Mesa 25.2.8 (ubuntu 24.04). Zmiana (env optymalizacji) nie zmienia sterownika, ale czas testów i wynik porównań float na runnerze potwierdzi dopiero pierwszy przebieg CI. Przewidywanie ma tę niepewność; nie jest to wada zmiany.

UWAGI (nit, bez wymogu poprawki przed FC):
- nit: .github/workflows/tauri-gpu3d.yml:25-27 — „CI runs of this job before the change ... same blob at both commits” jest prawdziwe dla fd892f9/772bb221 (blob 7c98317), ale baza fa22f255a ma blob 44f140a0, różniący się o 5 linii (id: rust na linii 112, if: na Guard na linii 126). Różnica jest poza ścieżką sukcesu i nie zmienia czasu. Opcjonalnie dopisać to jedno zdanie.
- nit: .github/workflows/tauri-gpu3d.yml:34-42 — lokalne pomiary nie wspominają, że lokalny lavapipe to LLVM 20.1.2, a runner ma LLVM 22.1.2 (patrz ustalenie 4). Opcjonalnie dopisać.
- Operator r2 (14-operator-r2.md) poprawnie usunął błędne twierdzenie o relacji przodek/potomek fd892f9 -> 772bb221 (git merge-base --is-ancestor daje rc 1); zweryfikowane, w workflow nie ma już tego zdania.

Poprzednie ustalenia Evaluatora r1 (11-evaluator-r1.md) sprawdzone: (1) porównanie par na tej samej konfiguracji i przewidywanie 15,6 min - naprawione; (2) G1 - przyjęta ścieżka „częściowe + decyzja wprost”; (3) komentarz o zakresie opt-level 1 - naprawiony i zgodny z profilem JSON; (4) decyzja o limicie 30 min - zapisana w komentarzu.

RUNDY: 2/5 (ocena Evaluatora, runda 2; wynik PASS-WITH-NOTES, defenseNeeded=false)
NASTĘPNY KROK: Final Control (runda 2) na commicie eedbc079a05a573b82f6285edf16424253f2c9fb; potem integracja przez orkiestrator. Po integracji jeden przebieg CI tauri-gpu3d na nowym kodzie, odczyt czasu przez gh api (tylko odczyt), z liczbą vCPU i wersją lavapipe z logu. Decyzja właściciela o limicie 30 min. Jeśli zapas < 10 min, kandydat: wariant (a) podziału na 2 procesy.
DEPLOY/PUSH: NIE WYKONANO

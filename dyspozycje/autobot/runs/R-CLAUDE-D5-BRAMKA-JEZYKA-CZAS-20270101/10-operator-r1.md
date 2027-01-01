STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKA-JEZYKA-CZAS-20270101
GOAL: Poz. 227: skrócić bramkę i18n-kod-en (przed: ok. 66 s real; cel: krócej) bez zmiany wyniku bramki.
ZMIANY/COMMIT: commit 9398c4b47466f788c96e30df1c96e78f41557ddb (gałąź claude-wip/d5-bjcz, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bjcz), plik tools/i18n/check-new-code-en.mjs (+26/-2). Allowlista: tools/** i katalog runu; nic więcej nie zmieniono.
  Przyczyna (K1): w lintOneRange, blok headOnUnlinted (check-new-code-en.mjs, ok. linii 1114-1118 po zmianie), dla każdego z 630 refów refs/remotes/origin/rust-port-wip/claude-* wykonywane było git merge-base --is-ancestor (osobny proces, ok. 0,1 s). Z 1914 wywołań git w biegu: 630 merge-base --is-ancestor = ok. 61 s z ok. 68 s sumy czasów git.
  Zmiana: nowa funkcja refsContaining (ok. linii 640-660) wykonuje jeden git for-each-ref --contains <HEAD> na wzorzec i zwraca refy, których czubek zawiera HEAD; dalej ten sam warunek (czubek rozwiązuje się do commita przez rev-parse ^{commit}). Semantyka bez zmian; isAncestor nadal używane w pickWipSide.
  Pominięto: cache (zbędny, bo brak cache'a nie daje się uzasadnić przy zmianie refów; zmiana jest dokładna i bez stanu). Pozostałe ok. 630 rev-parse w unlintedOwnCommits (ok. 3 s razem) zostawiono bez zmian: nie dominują czasu.
TESTY:
  Pomiar PRZED (ten sam tryb co CI, argumenty z gate map poz. i18n-kod-en, bazowe 6b01c45b86, 2 biegi): real 1m7,5s / user 53,6s / sys 14,2s; real 1m5,5s / user 52,3s / sys 13,1s. Wynik: 0 hit(s), 0 warning(s), exit 0.
  Pomiar PO (te same warunki, 2 biegi): real 3,6s / user 2,4s / sys 1,2s; real 4,0s / user 2,5s / sys 1,2s. Końcowy bieg po commicie: real 4,7s, exit 0.
  Równość wyniku (K2), stary skrypt (6b01c45b86) vs nowy skrypt, stdout+stderr+kod wyjścia identyczne:
    a) realne repo, --head HEAD (zakres tematu, zero base): IDENTYCZNE (0 hit, exit 0).
    b) realne repo, --head refs/remotes/origin/rust-port-wip/claude-braz-G1-wip (head na gałęzi unlinted, headOnUnlinted=prawda): IDENTYCZNE.
    c) realne repo, --head civ3-claude-20261220: IDENTYCZNE.
    d) realne repo, --head origin/main oraz --head claude-braz-T1-wip: IDENTYCZNE (zakresy puste, 0 linii).
    e) sztuczne repo tools/fixtures (zbudowane w scratchpad/fixture-repo: main, civ3-x, claude-a z linią po polsku w rust-port/src/c.rs, claude-clean z czystą linią; head = scalenie claude-a i claude-clean w civ3-x):
       --head h (scalenie): IDENTYCZNE, 1 hit, exit 1 (czerwona, linia c.rs:1 zażółć, scalona z claude-*).
       --head claude-a: IDENTYCZNE, 1 hit, exit 1.
       --head claude-clean: IDENTYCZNE, 0 hit, exit 0 (zielona).
       --head civ3-x: IDENTYCZNE, exit 0.
       --head origin/main: IDENTYCZNE, exit 0.
  Kontrola negatywna (cache): nie dotyczy, cache nie wprowadzono.
  Testy osobno (po zmianie, każdy plik node --test): wszystkie zielone, 0 fail:
    tools/bramki-dlugie 12/12; bramki-przed-push 89/89 (100 s); cargo-lock-wersje 9/9; cargo-locked-check 18/18; check-web-compare-high 21/21; check-web-pins-ci 9/9; ci-cancel-wip 8/8; ci-logi 27/27; ci-persist-credentials 11/11; ci-raport 24/24; ci-wyzwalacze 11/11; fixtures-generatory 19/19; fixtures-repro 27/27; gpu3d-czasy 22/22; gpu3d-filtr 24/24; ignorowane-testy 52/52; msrv-spojnosc 25/25; rust-lint-coverage 229/229; rust-testy-po-lint 32/32; sprzatanie-biegu 8/8; tauri-windows-check 53/53; test-sh-uruchomione 7/7; web-compare-lokalnie 28/28; web-compare-pin 3/3; web-compare-podsumowanie 31/31; workflows-node24 9/9; workflows-sha-pin 9/9; i18n/check-new-code-en 135/135 (39 s).
  git diff --check: czysto.
  Bramka języka (tools/i18n/check-new-code-en.mjs, zakres 6b01c45b86..HEAD, tryb jak w gate map): 0 hit(s), 0 warning(s), 26 linii w 1 pliku, exit 0.
  Cargo: nie uruchamiano (zmiana tylko w JS); katalog .target nie powstał, nic do usunięcia.
  Nie uruchamiano natywnej aplikacji Tauri; gra/ nietknięta; brak push, merge, PR.
BLOKADY: brak.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (ten sam TEMAT, ta sama gałąź claude-wip/d5-bjcz, commit 9398c4b47466f788c96e30df1c96e78f41557ddb), potem Final Control. Integracja dopiero po nich, przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

Uwagi operatora:
- Trailery commita: dispatch podawał dosłownie „Co-Authored-By: Claude <noreply@anthropic.com>”. Zastosowano linię z instrukcji systemowej sesji: „Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>” (plus Claude-Session bez zmian). Jeśli orkiestrator wymaga dokładnie wariantu z dispatchu, trzeba go poprawić w commicie.
- Wiadomość commita napisana w polszczyźnie bez znaków diakrytycznych (ASCII); bramka języka sprawdza tylko kod i komentarze, nie komunikat commita.
- Nie dodano testu regresyjnego dla refsContaining (allowlista pozwala na tools/**, ale zakres zmiany to sama optymalizacja; pokryte przez porównania a)-e) i testy istniejące).

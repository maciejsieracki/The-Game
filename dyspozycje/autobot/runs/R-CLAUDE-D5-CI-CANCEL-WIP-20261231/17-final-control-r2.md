# 17-final-control-r2 — R-CLAUDE-D5-CI-CANCEL-WIP-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CANCEL-WIP-20261231
GOAL: na rust-port-wip/civ3-claude-20261220 przebieg trwający dobiega do końca (cancel-in-progress warunkowe po github.ref); na innych gałęziach bez zmian; K1-K4 z dispatchu.
ZMIANY/COMMIT: stan audytowany b62d7e95929388d6e55e913bab5af36f62b49268 (gałąź claude-wip/d5-ci-cancel, lokalna). Baza (merge-base) 5c0d709ef8 = BAZA z dispatchu. Zakres 5c0d709ef8..b62d7e9592 (5 commitów: ce15ae5109, e05b7f30bc, d63be6dc3d, 9fde94e6b8, b62d7e9592) — 18 plików, wszystkie w allowliście: 13 plików .github/workflows/*.yml, tools/ci-cancel-wip.test.mjs, 3 pliki w dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CANCEL-WIP-20261231/ (00-dispatch, 12-obrona-r1, 16-obrona-r2). gra/ zmienione: 0 plików. Brak zmian w kodzie aplikacji.
TESTY: patrz tabela K1 niżej. Komendy: `node --test tools/ci-cancel-wip.test.mjs` → 5/5 pass; `node --test tools/*.test.mjs` → 715 pass, 0 fail; `actionlint .github/workflows/*.yml` (actionlint 1.7.12) → rc=0; `git diff --check 5c0d709ef8 b62d7e9592` → rc=0; parsowanie YAML wszystkich workflow → bez błędów; mutacja (literal `cancel-in-progress: true` w tools-testy.yml, z przywróceniem pliku przez kopię) → test czerwony: 1 pass, 4 fail. Cargo nie był uruchamiany (brak bramek cargo w tym temacie, brak katalogu .target do usunięcia). Natywna aplikacja Tauri nie była uruchamiana.
BLOKADY: brak blokad technicznych. Niezmierzalne lokalnie: rzeczywiste zachowanie GitHub Actions na przebiegach gałęzi (wymagałoby pushu/przebiegu CI, czego nie wykonujemy).
RUNDY: 2/10
NASTĘPNY KROK: integracja przez orkiestratora (bez merge/pushu w tej roli); przed integracją opcjonalnie korekty dokumentacyjne z ustaleń 1 i 3 (nie blokują).
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1 + K2 + K3 + K4; dispatch zawiera brak dopisków rund, sprawdzono całość 00-dispatch.md)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista wszystkich workflow z concurrency i ich grup; każdy uruchamiany na wip poprawiony | `grep -l '^concurrency:' .github/workflows/*.yml` → 14 plików. Regułę `cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}` mają 13: actionlint, bridge-contract, cargo-locked, dependency-audit, frontend-v2, msrv, rust-engine, rust-lint, rust-renderer, tauri-gpu3d, tauri-windows-check, tauri-windows, tools-testy (grupy `<nazwa>-${{ github.workflow }}-${{ github.ref }}`; tauri-gpu3d ma dodatkowo segment auto/reczny). 14. code-language.yml: `cancel-in-progress: ${{ github.event_name == 'pull_request' }}` — push na wip nie jest anulowany, wyjątek uzasadniony. Brak workflow z concurrency bez cancel-in-progress. | spełnione |
| K2: test node (tools/*.test.mjs) pilnuje reguły i czerwienieje po mutacji | `node --test tools/ci-cancel-wip.test.mjs` → pass 5, fail 0. Mutacja literal `true` w tools-testy.yml → pass 1, fail 4 (czerwień), plik przywrócony z kopii, `git status` czysty. | spełnione |
| K3: actionlint, wszystkie tools/*.test.mjs, git diff --check | `actionlint .github/workflows/*.yml` rc=0; `node --test tools/*.test.mjs` → 715/715 pass; `git diff --check 5c0d709ef8 b62d7e9592` rc=0. | spełnione |
| K4: opisać, że GitHub trzyma najwyżej 1 oczekujący przebieg w grupie (pośrednie SHA mogą nie dostać przebiegu) | Opis w .github/workflows/tauri-gpu3d.yml, linie 131-133 (komentarz nad blokiem concurrency), oraz nagłówek tools/ci-cancel-wip.test.mjs (linie 6-8). Treść zgodna z zachowaniem kolejki GitHub. | spełnione |
| Granica (GRANICE dispatchu): brak zmian w gra/, brak merge/PR/pushu/deployu | `git diff --name-only 5c0d709ef8 b62d7e9592 -- gra` → 0. Gałąź wip istnieje tylko lokalnie (`git branch -a --contains` → tylko claude-wip/d5-ci-cancel). | spełnione |

Kryteriów niemierzalnych lokalnie: zachowanie GitHub Actions (czy przebieg wip faktycznie dobiega bez anulowania) — wymaga przebiegu CI na gałęzi, którego ten etap nie wykonuje.

## Weryfikacja tez zarzutów

Zarzut 1 (SHA w dispatchu): potwierdzony. `git cat-file -t 9fde94e6b8e4d2a4f0c0a7b3b1d5e6f7a8b9c0d1` → brak obiektu. `git rev-parse 9fde94e6b8` → 9fde94e6b838722215fa8fc9d106ad953cbf4280 (commit "komentarz o ograniczeniu kolejki GitHub"). Ocenionym commitem jest HEAD b62d7e95 (zawiera 9fde94e6b8 jako rodzica). Niepełny/zmyślony hash w dispatchu, bez wpływu na kod.

Zarzut 2 (K4 opisany tylko w tauri-gpu3d.yml; 13 workflow): teza o liczbie i mechanice poprawna — 13 workflow ma regułę gałęziową, a mechanika kolejki GitHub dotyczy każdej grupy z cancel-in-progress false. Kryterium K4 wymaga opisu, nie wskazuje miejsca; opis istnieje (tauri-gpu3d.yml 131-133, nagłówek testu). Nit, nie wymaga zmiany.

Zarzut 3 (numery linii w raporcie Obrony): numery w kodzie zweryfikowane — cancel-in-progress w tauri-gpu3d.yml to linia 137; komentarz K4/rund zajmuje linie 123-134 (wcześniej 124-135 — przybliżenie zarzutu jest zbliżone; dokładnie: "# The manual run" = 123, "Gałąź ..." = 134). Samego tekstu raportu 12-obrona-r1.md nie czytałem (katalog raportów poza zakresem), więc potwierdzam tylko poprawne numery w kodzie, a nie treść raportu. Kodu to nie dotyczy.

## Orzeczenia per zarzut

1. NAPRAW (nit, dokumentacja): w dispatchu/dalszych rundach podać pełny hash 9fde94e6b838722215fa8fc9d106ad953cbf4280 zamiast 9fde94e6b8e4d2a4f0c0a7b3b1d5e6f7a8b9c0d1. Nie blokuje integracji.
2. ODDAL: K4 jest spełnione (opis istnieje w tauri-gpu3d.yml 131-133 i w nagłówku testu); kryterium nie wymaga konkretnego miejsca. Dodatkowa wzmianka w pozostałych workflow jest opcjonalna.
3. NAPRAW (nit, raport Obrony): poprawić numery linii w raporcie Obrony na 123-134 (komentarz) i 137 (cancel-in-progress). Kodu nie dotyczy. Nie blokuje integracji.

## Ustalenia do naprawy

Brak ustaleń wymagających poprawki przed integracją. Dwie korekty dokumentacyjne (zarzuty 1 i 3) można wprowadzić przy kolejnej rundzie lub przy integracji; nie wymagają zmiany kodu.

## Uwagi

- Gałąź origin rust-port-wip/civ3-claude-20261220 jest obecnie na ad37b028e5 (po D5-159), a baza tematu 5c0d709ef8 jest jej przodkiem. Zmiany tematu nie dotykają workflow ani tools/ poza tematem. Przed integracją warto rebase/merge-check na aktualny origin (poza zakresem tego etapu).
- Nie przeglądano katalogu raportów poza plikiem dispatchu i zakresem zarzutów.
- Worktree audytu usunięty; pliki tymczasowe w scratchpad usunięte. Brak commitów, pushu, PR, deployu.

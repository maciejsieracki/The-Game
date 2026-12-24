> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 33 — Final Control, runda 6 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: wolny domyślny serwer Ubuntu nie zużywa limitu czasu joba (GOAL z dopisku r5); kryteria N1–N6 i P1–P2 z dispatchu oraz dopisków r5/r6. Progi timeout-minutes bez zmian.
ZMIANY/COMMIT: stan 45fa53ef87f8f2ad9331829c103e2fc97b9187c8 (claude-wip/d5-ci-cache), merge-base z bazą afc919059a30c2ab43c7b0aade2661e4e3af0ca3. Zmiany własne tematu od wip-at-merge ab6576c9c: nowe .github/scripts/apt-install.sh, apt-install.test.sh, playwright-deps.sh; zmienione .github/workflows/actionlint.yml, bridge-contract.yml, msrv.yml, rust-lint.yml, rust-renderer.yml, tauri-gpu3d.yml; tools/bramki-przed-push.map.json (poza allowlistą fazy N, patrz ustalenie A); raporty w runs/. Brak zmian w gra/, src-tauri/, rust-port/. Nic nie commitowano, kodu nie poprawiano.
TESTY: (szczegóły w tabeli K1 poniżej)
- .github/scripts/apt-install.test.sh: "apt-install: all tests pass", rc=0.
- Mutacje (kopie skryptów w scratchpad, worktree nietknięty): M1 bez timeout na update → rc=1 (FAIL slow-update); M2 bez timeout na pobieranie → rc=1 (FAIL slow-download); M3 bez przełączenia mirrora → rc=1; M4 bez --kill-after → rc=0 (poza zakresem P2).
- actionlint (wszystkie .github/workflows/*.yml): rc=0. shellcheck (3 skrypty): rc=0.
- git diff --check ab6576c9c HEAD: rc=0.
- tools/cargo-locked-check.mjs: rc=0 (workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0).
- tools/rust-lint-coverage.mjs: rc=0 (pokryte=7, wyjatki=1, brak=0).
- tools/msrv-spojnosc.mjs: rc=0 (OK, 8 crates, 2 workflow files).
- tools/cargo-lock-wersje.mjs: rc=0 (wspolnych=4, rozjazdow=0).
- tools/i18n/check-new-code-en.mjs --base ab6576c9c: rc=0 (0 trafień, mode=warn).
- Testy jednostkowe node --test: cargo-lock-wersje 9/9; cargo-locked-check 18/18; msrv-spojnosc 11/11; rust-lint-coverage 13/13; bramki-przed-push 44/44.
- Cargo build/test nie uruchamiano: diff tematu nie zawiera kodu Rust; katalog CARGO_TARGET_DIR nie został utworzony.
BLOKADY: brak blokad technicznych. Do decyzji człowieka: zarzut 1 (trailery). Niemierzalne w tej bramce (wymagają przebiegu CI): N6 i GOAL w warunkach wolnego serwera.
RUNDY: 6/6 (runda 6 ponad limit 5 na zgodę właściciela zapisaną w dispatchu; po tej rundzie bez kolejnych rund bez nowej zgody).
NASTĘPNY KROK: integracja przez orkiestratora, po: (a) dowodzie N6 z przebiegu CI na gałęzi diagnostycznej (zbiera dział, dopisek pkt 5); (b) decyzji właściciela w sprawie trailerów (zarzut 1); (c) odnotowaniu w raporcie integracji wyjątku allowlisty dla tools/bramki-przed-push.map.json oraz braku 28-operator-r6.md (zarzut 6). Poz. 52 (frontend-v2.yml) zostaje osobno.
DEPLOY/PUSH: NIE WYKONANO

## Werdykty per zarzut

1. DO DECYZJI CZŁOWIEKA. Każdy commit tematu ma linię Claude-Session, więc zdanie „obie linie są prawidłowe" jest zgodne z tym, co dopisek pkt 1 rozstrzyga. Teza „we wszystkich commitach tematu" jest jednak nieprecyzyjna: pięć wcześniejszych commitów tematu (62077c6a8, aa63d81fa, b868cce85, 326bf2830, c1175fa01) ma w Co-Authored-By nazwę „Claude Haiku 5.5 <noreply@anthropic.com>”, a nie „Claude <noreply@anthropic.com>” z BRAMKI. Dopisek usunął nazwę modelu tylko z commitu Obrony. Wybór, czy trailer „wyłącznie” zmieniać w regule, czy przepisywać historię przed integracją, należy do właściciela. Nie blokuje to kryteriów kodu.
2. ODDAL. Nagłówek .github/scripts/apt-install.sh (linie 10–12) opisuje SIGTERM po APT_FAST_SECONDS i SIGKILL 10 s później, czyli krok trwa najwyżej APT_FAST_SECONDS + 10 s. Dopisek pkt 2 zmienia kryterium N1 właśnie na tę wartość i zostawia --kill-after. Literalne brzmienie N1 („najwyżej APT_FAST_SECONDS”) nie jest spełnione, a zmieniona treść jest spełniona. Test nie sprawdza --kill-after (mutacja M4 przechodzi), co odnotowuję jako ograniczenie, nie wadę.
3. ODDAL. Test „fast” ma limit 2 s (linia 29 apt-install.test.sh), a stuby działają w milisekundach. Przypadki slow-update i slow-download (sleep 5) nadal przekraczają limit, więc test je rozróżnia (M1, M2). Pozostałe ryzyko fałszywego czerwienienia na mocno przeciążonym runnerze jest niskie i nie wymaga poprawki przed integracją.
4. ODDAL. frontend-v2.yml:131 (`npx playwright install --with-deps chromium`) jest poza zakresem tej rundy. Dopisek r6 pkt 4 to wyłącza, a ZADANIA-DZIALOW.md:281 rejestruje tę pozycję jako „52. CI-PLAYWRIGHT-SERWER … ⏸ po poz. 5”.
5. ODDAL. Dowód N6 wymaga przebiegu CI, którego agenci nie wykonują (dispatch: agenci nie pushują i nie uruchamiają rerunów). Dopisek pkt 5 każe zebrać go przed integracją, a nie jako powód DECISION_REQUIRED. Ustalenie zostaje jako warunek integracji (patrz NASTĘPNY KROK).
6. ODDAL z zastrzeżeniem. Brak 28-operator-r6.md jest zgodny z dopiskiem pkt 3: rolę Operatora wykonał dział, a opis jest w sekcji „RUNDA 6” w 00-dispatch.md (potwierdzone). Ta sekcja nie ma jednak pól kontraktu raportu (STATUS/DOMAIN/…). Nie blokuje kodu; orkiestrator powinien to odnotować w raporcie integracji.

## K1: tabela kryteriów (pomiar na 45fa53ef8)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| N1 (wg dopisku r6 pkt 2: najwyżej APT_FAST_SECONDS + 10 s na krok) | `grep -n 'timeout --kill-after=10' .github/scripts/apt-install.sh` → linie 29–30 (update i pobieranie z limitem); linie 36–37 (fallback) i 40 (dpkg) bez limitu. `bash .github/scripts/apt-install.test.sh` → rc=0, przypadki slow-update/slow-download zielone. | spełnione wg zmienionej treści; literalnie niespełnione (zarzut 2) |
| N2 (nieudane pobranie czerwieni job; dpkg bez limitu; brak ponawiania testów) | przypadek `broken` → status 100 (zielony); „one mirror: no install after a failed download” zielony; linia 40 (`install -y "$@"`) bez timeout; brak pętli ponawiania testów w skrypcie. | spełnione |
| N3 (każde apt-get install z listy zmian idzie przez skrypt, ta sama lista pakietów) | `grep -rn 'apt-get' .github/workflows` w zmienionych plikach: brak bezpośredniego `apt-get install`. Listy pakietów porównane z ab6576c9c: identyczne w bridge-contract, msrv, rust-lint, tauri-gpu3d, rust-renderer (3 kroki: mesa-vulkan-drivers libvulkan1 oraz libegl1). `paths` zawiera `.github/scripts/apt-install.sh` w bridge-contract, msrv, rust-lint, rust-renderer, tauri-gpu3d (rust-renderer także playwright-deps.sh). | spełnione |
| N4 (test skryptu w CI actionlint.yml, czerwieni po zepsuciu przełączania) | actionlint.yml: `on.paths: .github/**` (linie 8–11); krok „Test apt-install.sh and playwright-deps.sh” (linie 80–83: shellcheck + bash test). Lokalnie: test zielony; M3 (bez przełączenia) → rc=1. Przebieg w CI nie został zmierzony. | spełnione lokalnie; w CI niezmierzone (patrz N6) |
| N5 (nic z pamięci podręcznej: skrypty, strażnik, kroki actions/cache) | `grep -rn 'actions/cache' .github` → brak. Dodane linie kodu (ab6576c9c..HEAD) bez słowa cache poza dokumentami dyspozycji. `cache: npm` w msrv.yml, rust-lint.yml, tauri-windows.yml jest już w bazie ab6576c9c (setup-node), nie dodał go ten temat. | spełnione |
| N6 (przebieg CI: zwykła ścieżka i wymuszone przełączenie zielone) | wymaga przebiegu na gałęzi diagnostycznej; agenci nie uruchamiają CI. | niemierzalne tutaj (lista osobno) |
| P1 (playwright-deps.sh zamiast --with-deps; `install chromium` bez --with-deps; nieznany format czerwieni) | rust-renderer.yml linie 183–184: `playwright-deps.sh …cli.js`, potem `cli.js install chromium` bez --with-deps. Format `install-deps --dry-run` sprawdzony w playwright-core 1.61.0 (wersja z gra/package-lock.json na HEAD; npm pack, lib/coreBundle.js linie 27444–27485): „All system dependencies are installed.” i „Missing system dependencies (N):” z liniami „  pakiet”, zgodnie z parsowaniem skryptu. Testy deps: 5 przypadków zielonych (w tym nieznany format → rc=1, liczba niezgodna → rc=1). | spełnione dla 1.61.0 (wersja pina 07d2fbd72 nie była sprawdzana) |
| P2 (osobny test limitu na update i na pobieranie; usunięcie któregokolwiek timeout czerwieni) | M1 → rc=1 (FAIL slow-update); M2 → rc=1 (FAIL slow-download). | spełnione |
| P-zakres (r6 pkt 4: poz. 52 poza zakresem) | frontend-v2.yml:131 nietknięty w diffie tematu; ZADANIA-DZIALOW.md:281 pozycja 52 ⏸. | spełnione |
| Dopisek r6 pkt 1 (trailery) | 5 commitów tematu z Haiku 5.5 w Co-Authored-By (patrz zarzut 1); Claude-Session obecny we wszystkich. | DO DECYZJI CZŁOWIEKA |
| Dopisek r6 pkt 3 (brak 28-operator-r6.md) | `git diff --name-status ab6576c9c HEAD` pokazuje 26, 27 i 32 dla r5/r6, brak 28; sekcja „RUNDA 6” obecna w 00-dispatch.md. | zgodne z dopiskiem (zarzut 6) |
| BRAMKI (actionlint, shellcheck, cargo-locked-check, rust-lint-coverage, msrv-spojnosc, cargo-lock-wersje, check-new-code-en, git diff --check, testy z listy) | patrz sekcja TESTY. | spełnione |
| GOAL (wolny serwer nie zużywa limitu joba) | Jakość przełączania wynika z kodu (krok ≤ APT_FAST_SECONDS + 10 s, potem drugi serwer bez limitu całkowitego). Realnego wolnego serwera nie da się wywołać bez CI. | niemierzalne tutaj (lista osobno) |

Niemierzalne tutaj, z powodem: N6 (wymaga CI, dopisek pkt 5), GOAL w warunkach wolnego serwera (wymaga CI lub wolnego mirrora).

## Ustalenia dodatkowe (nie-zarzuty)

A. tools/bramki-przed-push.map.json jest zmieniony poza allowlistą fazy N (allowlista: workflow, scripts, raporty). Zmiana jest konieczna: po przywróceniu mapy z ab6576c9c test bramki „map: every path of every workflow selects one of its local gates” pada (`bridge-contract.yml: path .github/scripts/apt-install.sh selects no local gate`). Mapa w HEAD została przywrócona bajt w bajt po teście. Trzeba to odnotować w raporcie integracji.

B. Kolejność kroków w rust-renderer.yml jest bezpieczna: krok Mesa/EGL z apt-install.sh (linia 176, z apt update) przed krokiem Chromium (linie 181–184), więc lista pakietów w dry-run nie korzysta z przestarzałego indeksu.

C. Log joba 158972462317 (run 51445199290, pobrano przez gh api) potwierdza: apt update 21:44:54–21:45:34 (ok. 40 s), pobranie 92,0 MB w 27 min 20 s (56,1 kB/s), anulowanie po 30 min. Nagłówek apt-install.sh pisze „28 z 30 minut” dla samego pobierania; dokładniej to update + pobieranie (sam archiwum 27:20). Różnica to uwaga redakcyjna, bez wpływu na kryteria.

D. Pozycja 52 pozostaje do zrobienia osobno. Dział powinien po niej sprawdzić, czy playwright w frontend-v2 wymaga tego samego skryptu.

## Ograniczenia

- Nie przeczytano katalogu raportów poza 00-dispatch.md (zgodnie z zleceniem).
- Nie sprawdzono wersji playwright z pina 07d2fbd72; format zweryfikowano na 1.61.0.
- Test w CI (N4) i dowód N6 nie zostały zmierzone.
- Worktree przeglądu (scratchpad/fc--CI-CACHE-CARGO-20261224-r6) usunięty po raporcie.

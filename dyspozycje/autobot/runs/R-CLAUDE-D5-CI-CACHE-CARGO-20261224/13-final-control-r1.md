# 13-final-control-r1 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch, sekcja GOAL).
ZMIANY/COMMIT: Final Control nic nie zmienił, nic nie commitował, nie pushował. Oceniany stan: 2f94ce2fb7e61cc0f10152b831f7da71506f4b5c (gałąź claude-wip/d5-ci-cache). Baza afc919059a30c2ab43c7b0aade2661e4e3af0ca3 jest przodkiem (merge-base = baza). Zakres diff baza..HEAD: .github/workflows/{cargo-locked,rust-lint,rust-renderer,tauri-gpu3d}.yml, .github/scripts/ci-cargo-cache-prune.sh, tools/ci-cache-guard.mjs, tools/ci-cache-guard.test.mjs, katalog runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/ (00, 10, 12). Allowlista zgodna. Bez zmian: gra/, timeout-minutes (tauri-gpu3d.yml:66 = 30), wyzwalaczy paths, zestawu testów. Nowe komentarze po angielsku (check-new-code-en: 0 trafień). Trailery: 886a57141, 2f94ce2fb i 338c31162 mają Claude-Session poza Co-Authored-By (zarzut 5).
RUNDA: 1/5

## TESTY (worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc--CI-CACHE-CARGO-20261224-r1, detached 2f94ce2fb)
- git diff --check afc919059..HEAD: rc=0.
- actionlint .github/workflows/*.yml: rc=0, bez uwag.
- node tools/cargo-locked-check.mjs: workflow=12 komend-cargo=51 Cargo.lock=8 naruszeń=0, rc=0; node --test: 18/18.
- node tools/rust-lint-coverage.mjs: pokryte=7 wyjatki=1 brak=0 nieaktualne=0, rc=0; testy 13/13.
- node tools/msrv-spojnosc.mjs: OK, 8 crates, 2 workflow files, rc=0; testy 11/11.
- node tools/cargo-lock-wersje.mjs: wspolnych=4 rozjazdow=0, rc=0; testy 9/9.
- node tools/ci-cache-guard.mjs: all cache rules hold, rc=0; node --test: 17/17.
- node tools/i18n/check-new-code-en.mjs --base afc919059...: 0 hit(s), 602 dodanych linii w 7 plikach, rc=0; testy 60/60.
- Test prune na prywatnym crate (katalog scratchpad/fc-toy-prune, CARGO_TARGET_DIR prywatny, cargo 1.97, zależność itoa): cargo clippy --locked --all-targets i cargo test --locked --no-run; po skrypcie ci-cargo-cache-prune.sh: "removed 74 files, 5.0MiB", zostało 18 plików, wyłącznie artefakty itoa (target/debug/.fingerprint/itoa-*, target/debug/deps/libitoa-*.rlib/.rmeta). Test negatywny z atrapą cargo clean (no-op): podrzucone target/debug/deps/validate-*, deps/unit_card_dto-*, debug/toy-pkg → skrypt exit 1 i wypisuje wszystkie trzy. Bez tego podrzucenia exit 0.
- Nie uruchamiano cold build src-tauri ani natywnej aplikacji (koszt 13–15 min na 2 rdzeniach przy obciążeniu innych tematów).

## KRYTERIA KOŃCA (K1–K7) — pomiar ponowny na 2f94ce2fb
| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 decyzja per job z liczbą z pomiaru; suma < 70% limitu (7 GB z 10 GB); polityka wypierania | gh api repos/maciejsieracki/The-Game/actions/cache/usage → HTTP 403 (proxy nie przepuszcza ścieżek Actions); brak dostępu do logów jobów i listy cache. Decyzje z kodu: rust-lint/src-tauri cargo TAK (rust-lint.yml:199–230); rust-renderer/linux cargo TAK (rust-renderer.yml:83–129); tauri-gpu3d apt TAK (tauri-gpu3d.yml:88–161), cargo NIE (brak kroku cache w pliku); cargo-locked NIE. Szacunek apt (lokalny indeks Ubuntu 24.04, apt-cache depends --recurse, 700 pakietów): górnie ok. 467 MiB; największe libllvm20 29,2 MiB, libwebkit2gtk-4.1-0 24,3 MiB, mesa-vulkan-drivers 16,7 MiB. Polityka wypierania nie jest opisana w wytworze. | NIESPEŁNIONE w tej sesji: liczby z pomiaru i suma cargo niemierzalne (patrz sekcja NIEMIERZALNE); decyzje per job obecne, politykę trzeba dopisać |
| K2 klucze: system, wersja Rust, hash Cargo.lock, nazwa joba; bez własnego kodu crate'ów | Klucze rust-lint.yml:202/230 i rust-renderer.yml:86/129: cargo-${runner.os}-${runner.arch}-${github.job}-${steps.rustc.outputs.version}-${hashFiles(.../Cargo.lock)}. Prune na próbce (toy): po skrypcie w target/ zostają tylko artefakty itoa (patrz TESTY). ci-cache-guard 17/17. | SPEŁNIONE (dla kluczy i na próbce; nie na src-tauri) |
| K3 apt: krótki limit na próbę i ponowienie, lista i wersje bez zmian, błąd pobrania czerwieni job, bez ponawiania testów | Update: tauri-gpu3d.yml:93 timeout 120 (kill-after 30), 3 próby. Install: :126 timeout 180 (kill-after 30), 3 próby, po 3. nieudanej próbie exit 1. Lista APT_PACKAGES (:75) zgodna z listą w afc919059 i 886a57141. Testy bez ponawiania (:171). Odporność: patrz ustalenia 1–3. | NIESPEŁNIONE (formalnie spełnione; odporność na wolne archiwum nie jest zapewniona: ustalenia 1–3) |
| K4 tylko oficjalne actions/* lub przypięty SHA; permissions contents: read; pull_request nie zapisuje | Nowe kroki używają wyłącznie actions/checkout@v4, actions/cache/restore@v4, actions/cache/save@v4. dtolnay/rust-toolchain@stable występuje w bazie afc919059 w 9 plikach (nie dodane tym tematem). permissions: contents: read obecne we wszystkich czterech zmienianych plikach. Każdy zapis cache ma github.event_name == 'push' (tauri-gpu3d.yml:146, :156; rust-lint.yml:222; rust-renderer.yml:121). | SPEŁNIONE dla zmian |
| K5 brak trafienia lub uszkodzona pamięć = zwykła kompilacja, nie błąd | Brak trafienia: restore bez fail-on-cache-miss; zapis continue-on-error: true (tauri-gpu3d.yml:147, :157; rust-lint.yml:221–222; rust-renderer.yml:115–121). Uszkodzona pamięć: nie przetestowano. Nie zweryfikowano, czy apt przy uszkodzonym .deb w archives weryfikuje hash (wymaga apt i sieci; na hoście nie odtwarzano). | CZĘŚCIOWO (brak trafienia i błąd zapisu: spełnione; uszkodzona pamięć: niezweryfikowana) |
| K6 plan pomiaru CI per dział; próg zysku 25% albo usunięcie pobierania apt | Plan porównań i progu nie występuje w plikach wytworu. Plan mógł być w raporcie operatora, którego FC nie czyta (zakres). Dla tauri-gpu3d zysk na trafieniu to usunięcie pobierania apt (kwalifikuje się wg K6), cold build cargo zostaje (wg komentarza 12 min 52 s–14 min 43 s, niezweryfikowane). | NIEMIERZALNE w tej sesji (plan poza wytworem) |
| K7 przebieg CI po pushu | Poza zakresem FC; dispatch: NIE WYKONANO. | NIE DOTYCZY |

NIEMIERZALNE w tej sesji (wymienione osobno, z powodem):
- Mediana i rozrzut czasów 3 ostatnich zielonych przebiegów (K1, dispatch sekcja 1): brak dostępu do API Actions (HTTP 403 przez proxy), nie da się pobrać logów jobów.
- Rozmiar cache cargo (K1): brak dostępu do listy cache; lokalny cold build src-tauri poza budżetem tej rundy.
- Suma rozmiarów względem limitu z zapasem 30% (K1): zależy od dwóch powyższych; apt szacowany górnie na ok. 0,47 GiB z lokalnego indeksu (nie pomiar CI).
- Plan pomiaru i próg (K6): nie w wytworze.

## ORZECZENIA PER ZARZUT
1. NAPRAW (częściowo). Zarzut opisuje wersję 886a57141 (APT_OPTS, brak limitu na próbę). W 2f94ce2fb limit na próbę jest (tauri-gpu3d.yml:93, :126), a linia 95 z APT_OPTS nie istnieje. Pozostają wady opisane w ustaleniach 1–3 (przerwanie dpkg, brak trwałości częściowych plików, budżet joba).
2. ODDAL. Klucz apt zawiera hash wyniku `apt-cache policy` po update (tauri-gpu3d.yml:88–104, :111), nie tylko plik workflow. Nowa wersja pakietu zmienia wynik, więc klucz się zmienia, trafienie nie występuje i zapis działa (:146–151). Scenariusz z zarzutu nie zachodzi.
3. ODDAL. Prune szuka nazw targetów (ci-cargo-cache-prune.sh:29–31, wzorce :41–51). Test z podrzuconymi plikami (TESTY) pokazuje, że validate-*, unit_card_dto-* i debug/toy-pkg są wykrywane. Komentarz „0 plików civ-*” nie został zweryfikowany (raport poza zakresem). Nit kosmetyczny: przy wielu wzorcach ten sam plik bywa wypisany dwa razy.
4. DO DECYZJI CZŁOWIEKA (orkiestrator). Teza potwierdzona: 886a57141, 2f94ce2fb i 338c31162 mają Claude-Session obok Co-Authored-By: Claude <noreply@anthropic.com>; dispatch wymaga wyłącznie Co-Authored-By. Konflikt z wymogiem atrybucji sesji rozstrzyga orkiestrator. Teza o sekcji 4 raportu operatora nie została sprawdzona (katalog raportów poza zakresem).
5. DO DECYZJI CZŁOWIEKA. Teza prawdziwa: cargo-locked.yml:12–24 (paths) nie obejmuje tools/ci-cache-guard*.mjs ani .github/scripts/**. Zmiana samego strażnika lub skryptu nie uruchamia strażnika w PR. Dodanie ścieżek to zmiana wyzwalaczy, poza allowlistą dispatchu. Ryzyko: zepsuty prune wykryje dopiero push, bo zapis cache jest continue-on-error i job pozostaje zielony.
6. NAPRAW (proces, teza niezweryfikowana). Nie sprawdziłem treści raportu operatora (katalog raportów poza zakresem) ani liczb z CI (brak dostępu do API Actions). Dispatch wymaga mediany i rozrzutu z 3 ostatnich zielonych przebiegów oraz numeru joba przy każdej liczbie z logu. Operator (z dostępem do logów) ma to uzupełnić.

## USTALENIA DO NAPRAWY PRZED FC (dla Obrony, ten sam ID, runda 2/5)
1. tauri-gpu3d.yml:126 (krok „Install Tauri system libraries and Mesa lavapipe”): timeout 180 obejmuje całe `apt-get install`, czyli pobieranie, rozpakowanie i konfigurację dpkg. Przerwanie w fazie dpkg zostawia dpkg w stanie przerwanym; apt wtedy wymaga ręcznego `dpkg --configure -a` (zachowanie apt zakładam, nie odtworzono w sandboksie), więc kolejne próby padają i job jest czerwony, mimo że pobieranie się udało. Poprawka: rozdzielić na (a) pobieranie `apt-get -d install -y ...` w pętli 3 prób, każda pod `timeout`, oraz (b) `apt-get install -y ...` bez timeoutu, bo pliki są już lokalnie. Zaktualizować komentarz nad krokiem.
2. tauri-gpu3d.yml:106–113 (restore), :139–143 (Keep, cp tylko *.deb) i :153–161 (partial save): częściowe pliki z /var/cache/apt/archives/partial giną między przebiegami. Budżet jednego przebiegu install to ok. 3 × 180 s. Przy 56 kB/s z zarzutu 1 (wartość niezweryfikowana) to ok. 28,8 MiB. Największy pakiet w lokalnym domknięciu, libllvm20 (29,2 MiB, zależność mesa-vulkan-drivers w tym indeksie), jest na tej granicy i może nie zakończyć się nigdy. Poprawka: zachować i przywracać katalog partial (kopia w always i w zapisie partial, restore obejmuje ten katalog). Wznowienie apt z partial zakładam (Range), nie zweryfikowano na CI.
3. tauri-gpu3d.yml:80–87 i nagłówek :25–32 oraz :88–135: budżet 30 min nie jest zagwarantowany. Wariant zwycięski apt: update ok. 2×120 s + 2×20 s + do 120 s ≈ 6,7 min; install ok. 2×180 s + 2×20 s + do 180 s ≈ 9,7 min; razem ok. 16,4 min. Dodać build i testy z komentarza (12 min 52 s–14 min 43 s i 4 min 35 s–5 min 48 s, niezweryfikowane) plus checkout, toolchain, restore i zapis (ok. 2 min). Wtedy job przekracza timeout-minutes: 30 przy apt dłuższym niż ok. 8–10 min. Komentarze „ends in about 19 min at most” i „Najgorszy pomiar razem ok. 23 min” zakładają apt 1–2 min. Zapis apt (:146) jest przed buildem, więc po przekroczeniu kolejny przebieg ma trafienie, co łagodzi, ale nie usuwa problemu (update nie jest cache'owany). Poprawka: zmniejszyć limity i liczbę prób tak, by suma apt, build i testy mieściła się w 30 min z zapasem, albo podnieść timeout-minutes. Zmiana progu wymaga DECISION_REQUIRED (dispatch). Poprawić oba komentarze.
4. Raport operatora: dopisać medianę i rozrzut z 3 zielonych przebiegów oraz numer joba przy każdej liczbie z logu (zarzut 6). Wpisać decyzję per job dla tauri-gpu3d (cargo: brak cache) z uzasadnieniem i politykę wypierania dla wielu gałęzi (K1). Liczby z API Actions wymagają operatora z dostępem.

## DECYZJE DLA ORKIESTRATORA (nie są poprawkami Obrony)
- Zarzut 4: trailer Claude-Session (sprzeczność dispatchu z wymogiem atrybucji sesji).
- Zarzut 5: zakres wyzwalaczy cargo-locked.yml (poza allowlistą).
- Ewentualna zmiana timeout-minutes (ustalenie 3).

## BLOKADY
- Brak dostępu do API GitHub Actions z tej sesji (HTTP 403 przez proxy): nie zmierzono medianach, logów jobów ani rozmiarów cache.
- Katalog raportów operatora i Evaluatora nie był czytany (zakres). Tezy opierające się na treści tych raportów nie zostały zweryfikowane (zarzut 4 część o sekcji 4, zarzut 6 w całości, komentarz „0 plików civ-*”).
- Cold build src-tauri poza budżetem tej rundy.
- Zachowanie apt (wznowienie z partial, stan dpkg po przerwaniu, weryfikacja hash przy uszkodzonym .deb) zakładane lub niezweryfikowane; wymaga testu na CI lub w kontrolowanym środowisku.

## NASTĘPNY KROK
Obrona runda 2/5 (ten sam ID, ta sama gałąź): ustalenia 1–4. Potem ponowny Final Control. Decyzje orkiestratora: zarzut 4, zarzut 5 i ewentualna zmiana timeout-minutes.

DEPLOY/PUSH: NIE WYKONANO

## PLIKI PRZECZYTANE
- Dispatch: git show claude-wip/d5-ci-cache:dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CACHE-CARGO-20261224/00-dispatch.md
- .github/workflows/tauri-gpu3d.yml, cargo-locked.yml, rust-lint.yml (src-tauri i cache), rust-renderer.yml (linux i cache) w 2f94ce2fb
- .github/scripts/ci-cargo-cache-prune.sh, tools/ci-cache-guard.mjs w 2f94ce2fb
- git show 886a57141:.github/workflows/tauri-gpu3d.yml (weryfikacja zarzutu 1)
- Nie czytano: katalog raportów (10-operator-r1.md, 12-obrona-r1.md, 11-evaluator-r1.md) poza ich nazwami w diff.

## SPRZĄTANIE
Worktree FC (fc--CI-CACHE-CARGO-20261224-r1) usunięty. Katalog prywatnego crate i atrapa cargo (scratchpad/fc-toy-prune) usunięte. Pliki tymczasowe w /tmp usunięte.

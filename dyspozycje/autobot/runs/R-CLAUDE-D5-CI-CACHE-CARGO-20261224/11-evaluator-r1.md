# 11-evaluator-r1 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI jest wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test.
ZMIANY/COMMIT: ocenione 886a57141b790622029e3c67d680aa9b5977c4a4 (gałąź claude-wip/d5-ci-cache, baza afc919059). Diff względem bazy: 9 plików, wszystkie w allowliście (`.github/workflows/{rust-lint,rust-renderer,tauri-gpu3d,cargo-locked}.yml`, `.github/scripts/ci-cargo-cache-prune.sh`, `tools/ci-cache-guard{,.test}.mjs`, raporty w runs/<ID>/). Brak zmian w `gra/`, progach timeout, wyzwalaczach `paths` i kodzie.
TESTY:
- actionlint `.github/workflows/*.yml`: exit 0.
- `node --test tools/ci-cache-guard.test.mjs`: 13/13 ok. `node tools/ci-cache-guard.mjs`: „all cache rules hold”, exit 0.
- `tools/cargo-locked-check.mjs`: workflow=12 komend-cargo=51 Cargo.lock=8 naruszeń=0 (testy 18/18).
- `tools/rust-lint-coverage.mjs`: pokryte=7 wyjatki=1 brak=0 (testy 13/13).
- `tools/msrv-spojnosc.mjs`: OK, 8 crates and 2 workflow files use MSRV 1.88 (testy 11/11).
- `tools/cargo-lock-wersje.mjs`: wspolnych=4 rozjazdow=0 (testy 9/9).
- `tools/i18n/check-new-code-en.mjs --base afc919059 --head 886a57141 --mode error`: 0 trafień, 464 dodanych linii w 7 plikach. Grep na polskie znaki w dodanych liniach `.github` i `tools`: 0.
- `git diff --check afc919059 886a57141`: exit 0.
- Pomiar własny (K2, prune): w świeżym worktree w `rust-port/view-model` `cargo test --locked --no-run` (CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0), potem `ci-cargo-cache-prune.sh Cargo.toml`: exit 0, „removed artifacts of 1 local packages: civ-view-model”. Po prune: 0 plików `civ-view-model`/`civ-engine` w `.fingerprint`, `deps`, `build`; usunięte też binarki testów integracyjnych (`deps/validate-*`, `deps/unit_card_dto-*`); 23 fingerprinty zależności rejestru i 11 artefaktów `serde*` zostają. Potwierdza mechanizm K2 na małym crate.
- Pomiar własny (CI, anonimowo przez `gh api`, bez GH_TOKEN): run 51459139334 job 159019717118 (bridge-contract): całość 23:02:06–23:11:41 = 9 min 35 s; krok 7 „Bridge contract” 506 s (obejmuje kompilację, stąd 436 s z tabeli operatora to kompilacja w tym kroku). Liczba z raportu operatora zgodna z logiem.
- NIE uruchamiano natywnej aplikacji Tauri; NIE wykonano pełnego `cargo build` src-tauri (poza zakresem tej bramki, operator podał pomiar).
BLOKADY:
- K3 niespełnione w zakresie scenariusza z dispatchu (ustalenie 1 poniżej).
- K3/K5 w części cache apt: pamięć pakietów zamraża się po pierwszym zapisie (ustalenie 2).
- Pomiar po pushu (K7) nie wykonany z założenia — nie jest blokadą oceny.
RUNDY: 1/5
NASTĘPNY KROK: Operator (ta sama gałąź, to samo ID) usuwa ustalenia 1–2 zgodnie z poprawkami poniżej; następnie Evaluator r2 i Final Control. Ustalenia 3–5 są niskiej wagi (do uwzględnienia albo odnotowania w raporcie).
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia

1. [wada w zakresie, K3, ważne] `.github/workflows/tauri-gpu3d.yml:95` (`APT_OPTS=(-o Acquire::Retries=3 -o Acquire::http::Timeout=30 -o Acquire::https::Timeout=30)`) oraz pętla `for attempt in 1 2 3` w kroku „Install Tauri system libraries and Mesa lavapipe”. Scenariusz: archiwum działa wolno, ale nie stoi (incydent z dispatchu: 56 kB/s, 28 min pobierania, run 51445199290). `Acquire::http::Timeout` w apt to limit bezczynności połączenia (zerowany przy każdym odebranym fragmencie), a nie limit całej próby. Wolny, ale żywy serwer go nie uruchamia, więc pierwsza próba trwa ok. 28 min. Job ma `timeout-minutes: 30` (linia 66), więc GitHub zabija job zanim pętla ponowień zrobi drugą próbę. Krok `Save apt package cache` ma `success()`, więc też nie zapisuje. Wynik: scenariusz z dispatchu wygląda identycznie jak przed zmianą. Komentarz nad krokiem („Timeouts and retries cover a stalled mirror”) jest prawdziwy tylko dla zawieszenia, nie dla wolnego pobierania. Oczekiwana poprawka: każda próba `apt-get update`/`install` owinięta limitem całej próby (np. `timeout 600 sudo apt-get …`, dobrany tak, by 3 próby mieściły się w limicie joba albo job dostał uzasadniony limit), a ponowienie kontynuuje, bo apt zachowuje już pobrane `.deb` w `/var/cache/apt/archives`. Opcjonalnie zapis pamięci także po nieudanej instalacji (`if: always()` z kopią częściowych `.deb`), żeby nieudana próba nie zerowała postępu. Uzasadnienie zmiany w komentarzu zaktualizować.

2. [wada w zakresie, K3, ważne] `.github/workflows/tauri-gpu3d.yml:83` (klucz `apt-debs-${{ runner.os }}-${{ runner.arch }}-${{ github.job }}-${{ hashFiles('.github/workflows/tauri-gpu3d.yml') }}`) oraz warunek zapisu `steps.apt-cache.outputs.cache-hit != 'true'` (`tauri-gpu3d.yml` w kroku „Save apt package cache”). Klucz zależy tylko od hasha pliku workflow, a zapis następuje tylko przy cache-miss. Po pierwszym zapisie każdy kolejny przebieg trafia w cache i nic go nie odświeża. Gdy archiwum Ubuntu wyda nowsze wersje któregokolwiek z 9 pakietów (libwebkit2gtk, mesa, ...), apt nie użyje starego `.deb` (inna wersja, inny hash), pobierze nowy z wolnego archiwum i pamięć przestaje dawać zysk, a cache nadal jest „trafiony”. Zysk znika po pierwszej aktualizacji pakietów i nic tego nie widać w logu jako błąd. Pomiar z K6 (oczekiwane „pomija pobieranie”) wypadnie negatywnie z przyczyny, której plan nie wykrywa. Oczekiwana poprawka: dołączyć do klucza składnik zmieniający się z wersjami w archiwum (np. tydzień ISO albo hash wyjścia `apt-cache policy` dla listy pakietów po `update`) i zapisywać przy zmianie klucza, albo dodać sprawdzenie w logu, że trafienie faktycznie pominęło pobieranie, z opisem w planie K6.

3. [nit, K2] `.github/scripts/ci-cargo-cache-prune.sh` (pętla `find` z wzorcami `*/.fingerprint/${name}-*`, `*/deps/*${underscored}-*`). Usuwanie działa (`cargo clean -p`, zweryfikowane na view-model), ale sprawdzenie „leftovers” obejmuje tylko fingerprinty i biblioteki po nazwie pakietu. Nie widzi binarek testów integracyjnych o nazwie pliku testu (`deps/validate-*`) ani finalnych binarek w `target/<profil>/`. Raport operatora mówi o „0 plików civ-* w .fingerprint, deps i build”, co jest prawdziwe dzięki `cargo clean -p`, ale strażnik nie sprawdza tego, co twierdzi. Poprawka opcjonalna: rozszerzyć wzorce o pliki testów z `cargo metadata` (`targets[].name`) albo zmienić komunikat na zakres faktycznie sprawdzany.

4. [nit, BRAMKI dispatchu] Commit `886a57141` ma trailer `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` poza `Co-Authored-By: Claude <noreply@anthropic.com>`. Dispatch w BRAMKACH wymaga trailera „wyłącznie” `Co-Authored-By`. Raport operatora (sekcja 4, „Uwaga o trailerach”) twierdzi, że oba trailery są „z dispatchu”, co nie jest prawdą dla `Claude-Session`. Wymagane wyjaśnienie w raporcie. Konflikt z wymogiem atrybucji sesji wymaga decyzji orkiestratora, nie zmiany przez Operatora.

5. [nit, zakres strażnika] `.github/workflows/cargo-locked.yml` (`on.push.paths` i `on.pull_request.paths`) nie obejmuje `tools/ci-cache-guard*.mjs` ani `.github/scripts/**`. Zmiana samego strażnika albo skryptu prune nie uruchomi strażnika w PR. Komentarz w pliku mówi „wszystkie workflow”. Poprawka: dopisać te ścieżki do `paths` (dotyczy tylko wyzwalaczy; decyzja w allowliście, bo dispatch zabrania zmian wyzwalaczy `paths` — trzeba potwierdzić, czy to zmiana wyzwalacza, czy tylko rozszerzenie tego samego workflow strażnika; w razie wątpliwości odnotować).

6. [nit, raport operatora] Sekcja 1 raportu: dispatch wymaga „mediany i rozrzutu” z 3 ostatnich zielonych przebiegów; tabela podaje zakresy/listy i nie podaje mediany. Część liczb (np. „Całość, min” dla `rust-engine`, `bridge-contract`) jest podana po ID runu, a nie po ID joba, mimo reguły „każda liczba z logu ma numer joba”. Nie wpływa na decyzje K1 (progi są spełnione z zapasem), ale raport należy uzupełnić.

## Ocena kryteriów (K1–K7)

- K1: spełnione co do formy (decyzje per job z liczbami, suma i polityka wypierania opisane). Rozmiary są pomiarem lokalnym (nie CI), a limit 10 GB pochodzi z dokumentacji, nie z API (403) — operator to zaznaczył. Bridge-contract (zysk ok. 80%) zablokowany allowlistą, decyzja NIE z powodem — dopuszczalne, do odnotowania dla właściciela.
- K2: spełnione. Klucz zawiera system, arch, job, wersję rustc i hash Cargo.lock; prune zweryfikowany na view-model (ustalenie 3 to nit).
- K3: NIE spełnione: brak limitu czasu na próbę przy wolnym archiwum (ustalenie 1) i zamrożona pamięć pakietów (ustalenie 2). Lista pakietów i wersji zachowana; błąd po 3 próbach czerwieni job; testy nie są ponawiane.
- K4: spełnione. Tylko `actions/cache/restore@v4` i `actions/cache/save@v4`; `permissions: contents: read` bez zmian; zapis tylko przy `push` (strażnik to sprawdza).
- K5: spełnione. Restore bez `fail-on-cache-miss`; zapis i prune z `continue-on-error`; brak trafienia to zwykła kompilacja.
- K6: plan obecny i z progiem 25%. Plan nie wykrywa przypadku z ustaleniem 2 (do poprawy razem z nim).
- K7: NIE WYKONANO (zgodnie z dispatchem, nie jest powodem DECISION_REQUIRED).

## Co wymaga decyzji właściciela

Nic z powyższego nie wymaga DECISION_REQUIRED. Ustalenie 5 (zakres wyzwalaczy workflow strażnika) i ustalenie 4 (trailer `Claude-Session` przeciw dispatchowi) warto zgłosić właścicielowi w głównym czacie, jeśli Operator nie rozstrzygnie ich sam.

## Stan po ocenie

Worktree oceny (`eval--CI-CACHE-CARGO-20261224-r1`) usunięty; prywatny target `.target-eval` w worktree tematu usunięty. Worktree tematu nie został zmieniony poza tym plikiem raportu (niezacommitowany). Nie commitowano, nie pushowano, nie tworzono PR, nie zmieniano `gra/`.

# 21-final-control-r3 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: powtórny przebieg CI wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test (dispatch 00-dispatch.md, GOAL).
ZMIANY/COMMIT: aa63d81fa75f2e185d3498e8dde55da999e6d13a (gałąź claude-wip/d5-ci-cache), baza afc919059 (merge-base potwierdzony, baza jest przodkiem celu). Diff względem bazy: 13 plików, +1416/−11, wszystkie w allowliście (.github/workflows/*.yml, .github/scripts/ci-cargo-cache-prune.sh, tools/ci-cache-guard.mjs + test, runs/<ID>/). Brak zmian w gra/. Nic nie commitowano i nie pushowano. Worktree FC: /tmp/claude-0/s/978716030049/scratchpad/fc--CI-CACHE-CARGO-20261224-r3 (usuwany na końcu).
TESTY:
- git diff --check afc919059 aa63d81: rc=0.
- actionlint .github/workflows/*.yml: rc=0, bez uwag.
- node --test tools/ci-cache-guard.test.mjs: 20/20 pass.
- node tools/ci-cache-guard.mjs: "all cache rules hold", rc=0.
- Kontrola negatywna: checkWorkflow na wersji tauri-gpu3d.yml z b868cce85 daje 1 problem (restore bez continue-on-error); mutacja usuwająca continue-on-error z aktualnego pliku daje 1 problem. Strażnik działa.
- node --test: cargo-locked-check 18/18, cargo-lock-wersje 9/9, rust-lint-coverage 13/13, msrv-spojnosc 11/11.
- node tools/cargo-locked-check.mjs: naruszeń=0. node tools/cargo-lock-wersje.mjs: rozjazdow=0. node tools/rust-lint-coverage.mjs: brak=0, nieaktualne=0. node tools/msrv-spojnosc.mjs: OK.
- node tools/i18n/check-new-code-en.mjs --base afc919059: 0 trafień, rc=0 (bez --base skrypt kończy się błędem, rc=2, uruchomiono z bazą).
- shellcheck .github/scripts/ci-cargo-cache-prune.sh: rc=0.
- Cargo nie uruchamiano (bramki nie wymagają kompilacji; CARGO_TARGET_DIR nie utworzono).

BLOKADY:
- GitHub Actions cache usage API (repos/maciejsieracki/The-Game/actions/cache/usage): 403 z proxy. Limity 10 GB i 7 dni nie są zweryfikowane.
- docs.github.com: błąd DNS (poza dozwolonymi domenami sesji). Limity nie zweryfikowane także z dokumentacji.
- Raporty w runs/ (w tym 18-operator-r3.md, 20-obrona-r3.md) NIE były czytane, zgodnie z zadaniem. Tabele K1 z raportu obrony zweryfikowano tylko w zakresie składników arytmetycznych podanych w odpowiedzi (patrz zarzut 2).
- Dopiski rund: 00-dispatch.md (jedyna wersja w gałęzi, dodana w 338c31162, +45 linii) nie zawiera dopisków rund. Kryteria zmierzono z dispatchu K1–K7. Jeśli dopiski istnieją wyłącznie w raportach, nie zostały ocenione.
- K7 (przebieg CI po pushu): NIE WYKONANO, zgodnie z dispatchem, nie jest powodem DECISION_REQUIRED.

RUNDY: 3/5 (kolejna runda wymagana, patrz NASTĘPNY KROK).

## Werdykty per zarzut

1. NAPRAW (zrealizowane w aa63d81). Cache civ-desktop wyłączony. W rust-lint.yml job src-tauri (linia 142) nie ma kroków Rust version / Restore / Prune / Save; grep cache/restore|cache/save w rust-lint.yml: 0. git diff afc919059 HEAD -- .github/workflows/rust-lint.yml: hunk @@ -183,6 +183,22 @@, +16, −0 (tylko komentarz z planem K6 i progiem 25%). Format check (202), Clippy (205, 210), permissions contents: read (28–29) bez zmian. Zarzut trafny i poprawka wykonana.

2. NAPRAW (częściowo). Zweryfikowane składniki:
   - Klucz apt (tauri-gpu3d.yml:119) nie zawiera hasha Cargo.lock: prawda.
   - 24 × 92 MB = 2,208 GB, czyli wynik „górna granica 2,21 GB" jest arytmetycznie poprawny dla 24 wpisów; zapas do 7 GB = 4,79 GB.
   - S4 6,88 GB przy progu 7 GB: zapas 7000 − 6876 = 124 MB = 1,8%; arytmetyka poprawna.
   - Założenia scenariuszy (liczba wpisów, partiali, pokoleń) są w raporcie obrony, którego nie czytano; nie mogę ich potwierdzić.
   Braki: (a) limit 10 GB i 7 dni nie są zweryfikowane (patrz BLOKADY), więc budżet 7 GB jest zależny od niepotwierdzonego założenia; odpowiedź to przyznaje, ale nie ma tego w repo; (b) w repo nie ma opisu polityki wypierania (grep „wypier|evict|LRU|7 dni|10 GB” w .github i tools/ci-cache-guard*: brak takiego opisu; jedyny trafiony wiersz to retencja 7 dni w frontend-v2.yml:142, niepowiązana); (c) brak limitu liczby partiali: każdy nieudany push zapisuje nowy wpis partial (do ok. 92 MB) i nic w workflow ich nie ogranicza. Wniosek: K1 nie jest spełnione jako „suma poniżej limitu z zapasem 30%" w sposób udokumentowany w repo.

3. NAPRAW (zrealizowane). continue-on-error: true na kroku Restore apt package cache (tauri-gpu3d.yml:115), linia komentarza 111–112 wyjaśnia K5. Restore w rust-lint.yml usunięty (patrz zarzut 1). Reguła 7 w tools/ci-cache-guard.mjs (linie 19–21, helper 30–37, sprawdzenie 103–105) i testy w tools/ci-cache-guard.test.mjs (linie 213, 221, 229) są obecne i przechodzą (20/20). Odpowiedź pisze „stary tauri-gpu3d.yml z HEAD daje 1 problem": zweryfikowano, że dotyczy wersji z b868cce85, nie HEAD; to tylko niedokładność słowna, bez wpływu na wynik.

## Weryfikacja kryteriów końca K1–K7 (pomiar na aa63d81)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 decyzja per job z liczbą z pomiaru | civ-desktop (cargo): cache wyłączony, grep 0; górna granica 27% = 56 s/208 s, job 159069206421 (run 51473768213, potwierdzone API), Finished 1m20s i 20,76 s w logu. Wartość 56 s przybliżona (zakres ok. 53–56 s, różnica kilku sekund). tauri-gpu3d (apt): wpis „Need to get 92.0 MB of archives" w logu 159083450876. tauri-gpu3d (cargo): brak decyzji z liczbą, komentarz w tauri-gpu3d.yml:30–31 mówi „gain is not measured yet". | NIESPEŁNIONE (brak decyzji z pomiarem dla cargo w tauri-gpu3d) |
| K1 suma rozmiarów poniżej limitu z zapasem 30%, polityka wypierania | Limit 10 GB i 7 dni niezweryfikowane (403, DNS). Składniki arytmetyczne poprawne (patrz zarzut 2). Brak opisu polityki wypierania w repo; brak limitu partiali. | NIESPEŁNIONE (niezweryfikowany limit, brak opisu polityki) |
| K2 klucze: system, rustc, hash Cargo.lock, job; własny kod nie z pamięci; pokazać w katalogu | Brak jakiegokolwiek klucza cargo w workflow (grep cache/restore|save: tylko tauri-gpu3d, klucze apt-debs/apt-partial). .github/scripts/ci-cargo-cache-prune.sh nie jest wywoływany przez żaden workflow (grep ci-cargo-cache-prune: tylko komentarz w rust-lint.yml:199 i strażnik). Strażnik cargo-reguł (3, 5) testowany wyłącznie fixturami. | NIESPEŁNIONE (cargo cache nie istnieje; prune martwy) |
| K3 apt: krótki limit próby i ponowienie, ta sama lista pakietów, błąd czerwieni job, bez ponawiania testów | APT_PACKAGES w tauri-gpu3d.yml:78 = lista z bazy afc919059 (porównano słowo po słowie). timeout 75 s, 3 próby, --kill-after=10 (linia 139); update 2 próby (linia 97); exit 1 przy wyczerpaniu (143–144, 102–104). Testy (linie 186–187) bez ponawiania. | SPEŁNIONE w YAML. „Odporny na wolny serwer" nie zmierzone (K7). Wznowienie partiali między runami niezweryfikowane (komentarz 125–126 sam to mówi). |
| K4 akcje tylko actions/*; contents: read; pull_request nie zapisuje | Użyte: actions/checkout@v4, actions/cache/restore@v4, actions/cache/save@v4 (tylko official). tauri-gpu3d.yml:58–59 contents: read. Oba save: `github.event_name == 'push'` (161, 172). | SPEŁNIONE |
| K5 brak trafienia lub uszkodzona pamięć = normalna kompilacja | restore continue-on-error (tauri-gpu3d.yml:115); guard reguła 7 OK; brak trafienia = pełne pobranie (kroki download bez warunku na cache-hit). | SPEŁNIONE (w YAML; zachowanie na CI niezmierzone) |
| K6 plan pomiaru per dział; próg 25% lub usunięcie pobierania apt; nie włączać przy mniejszym zysku | Plan dla civ-desktop jest w rust-lint.yml:186–200 (3 vs 3 przebiegów, czas joba i Finished, próg mediany −25% z restore/save). Dla tauri-gpu3d apt cache BRAK planu pomiaru. Dane: mediana kroku apt w 9 ostatnich przebiegach gpu3d to 0,4–0,5 min (wyjątki: 13,4 min w 159083450876, ≥29,6 min anulowany 159041785705), czyli zysk mediany ok. 3% joba (ok. 15 min). Zysk jest w ogonie. | CZĘŚCIOWO (brak planu dla apt) |
| K7 przebieg CI po pushu | NIE WYKONANO (zgodnie z dispatchem, nie jest powodem DECISION_REQUIRED) | poza zakresem |

Dodatkowo: wszystkie liczby z logów mają numer joba (reguła przeciw samooszukiwaniu). Zweryfikowano: czasy jobów 159083450876 (28,8 min), 159077704075 (15,2), 159069206820 (10,2), mediana 15,2 min; kroki apt 13,4 / 0,52 / 0,38 min; 159041785705 anulowany po ok. 30,3 min, apt od 23:41:21 do 00:10:55. Zob. ustalenie 1 dla wyjątku czasowego.

## Ustalenia do naprawy (defenseNeeded=true)

1. (important, fałszywa teza) .github/workflows/tauri-gpu3d.yml:25–26: „the three latest green runs" nie jest prawdą na chwilę commita aa63d81 (2026-12-24 02:13:25 UTC). Trzy najnowsze zielone przebiegi gpu3d: job 159091276696 (run 51480397617, 13,6 min, apt 0,5 min), 159087181923 (run 51479158940, 17,1 min, apt 0,4 min), 159079430812 (run 51476819095, 12,5 min, apt 0,5 min). Poprawka: zmienić zdanie na „trzy zielone przebiegi z 00:47–01:06 UTC: jobs 159083450876, 159077704075, 159069206820" albo dopisać te trzy nowe i przeliczyć mediany; zaktualizować też zakres apt („0.4–13.4 min") o wyjątki.

2. (important, K6) .github/workflows/tauri-gpu3d.yml, przy kroku Restore apt package cache: dodać plan pomiaru dla cache apt (które przebiegi porównać: trafienie vs pełne pobranie; metryka: czas kroku Install Tauri i czas joba; co jest zyskiem, skoro mediana kroku to 0,5 min, a zysk jest w ogonie: 13,4 min i ≥29,6 min). Bez tego K6 dla tego działu nie jest spełnione.

3. (important, K1) Opisać w repo (komentarz w tauri-gpu3d.yml przy kluczu apt, jako twardy zapis) politykę wypierania: limit repozytorium i retencja jako niezweryfikowane założenia (10 GB, 7 dni) z zaznaczeniem, że są do sprawdzenia na CI; wypieranie LRU po stronie GitHub; liczba wpisów partial (do ok. 92 MB na każdy nieudany push) i brak limitu w workflow. Bez tego K1 „suma poniżej limitu z zapasem 30%" nie jest udokumentowana.

4. (important, K1) Dla tauri-gpu3d cargo: brak decyzji z liczbą. Albo zapisać jawną decyzję „nie przechowywać" z pomiarem/szacunkiem (w tym przypadku plan z K6), albo oznaczyć ją jako odroczoną i wskazać, że K1/K2 dla cargo są poza zakresem tej iteracji.

5. (DO DECYZJI CZŁOWIEKA, K2) Temat zakłada cache cargo, a w aa63d81 cargo cache nie istnieje (wariant B). Właściciel musi zdecydować: (a) zamknąć temat jako apt-only, K2 i część K1 dla cargo odroczone do osobnego tematu; albo (b) wrócić do cache cargo po pomiarze. Skrypt .github/scripts/ci-cargo-cache-prune.sh jest martwy (nieużywany przez żaden workflow) i wymaga decyzji: zachować na przyszły temat czy usunąć. Bez decyzji K2 pozostaje niespełnione.

## Ustalenia niewchodzące do naprawy (NOTE)

- Zachowanie przy wolnym archiwum: przy ~122 kB/s 3 próby po 75 s pobierają ok. 27 MB z 92 MB, więc pojedynczy przebieg kończy się czerwienią po ok. 5 min. Wznowienie przez partial cache między przebiegami nie jest zweryfikowane. To zgodne z K3 („błąd pobrania nadal czerwieni job"), ale „odporny na wolny serwer" nie jest osiągnięty w jednym przebiegu.
- Założenie o apt: pozostawienie pobranych .deb po instalacji zależy od domyślnego Keep-Downloaded-Packages na runnerze GitHub. Sandbox FC ma docker-clean z wartością „0", więc nie da się tego potwierdzić lokalnie. Jeśli apt usuwa .deb po instalacji, zapis klucza dokładnego zachowa pusty katalog. Do sprawdzenia w pierwszym przebiegu CI (K7).
- cargo-locked.yml: paths nie obejmują tools/ci-cache-guard*.mjs ani .github/scripts/*, więc zmiana samego strażnika nie uruchomi jego self-testu (komentarz w pliku wskazuje to jako decyzję właściciela).
- Dispatch podaje run 51445199290 jako przekroczony limit 30 min. W API run 51445199290 ma jeden job 159019445246, anulowany po 23 s. Przekroczenie dotyczy joba 159041785705 (run 51465650488). Nie wpływa na wytwór, bo komentarz w repo cytuje 159041785705.
- Zarzut 3 w odpowiedzi: „stary tauri-gpu3d.yml z HEAD" — dotyczy b868cce85, patrz zarzut 3.

## NASTĘPNY KROK

Operator (runda 4/5): wykonać ustalenia 1–4; ustalenie 5 przekazać właścicielowi jako DECISION_REQUIRED, bez blokowania rund 1–4. Po zmianach Evaluator i Final Control ponownie mierzą K1–K6 na nowym SHA.

DEPLOY/PUSH: NIE WYKONANO

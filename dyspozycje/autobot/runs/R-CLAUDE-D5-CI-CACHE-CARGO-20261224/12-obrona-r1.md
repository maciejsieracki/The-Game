# 12-obrona-r1 — R-CLAUDE-D5-CI-CACHE-CARGO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-CARGO-20261224
GOAL: Powtórny przebieg CI jest wyraźnie krótszy i odporny na wolne archiwum Ubuntu, bez ryzyka, że stary wynik kompilacji zafałszuje test.
ZMIANY/COMMIT: baza 886a57141 (gałąź claude-wip/d5-ci-cache). Zmienione pliki (allowlista): `.github/workflows/tauri-gpu3d.yml` (krok apt, klucz, zapis), `.github/workflows/cargo-locked.yml` (tylko komentarz), `.github/scripts/ci-cargo-cache-prune.sh` (sprawdzenie celów), `tools/ci-cache-guard.mjs` i `tools/ci-cache-guard.test.mjs` (reguła częściowego zapisu apt), raport `runs/<ID>/12-obrona-r1.md`. SHA commita: pole `commit` wyniku etapu. Niezaładowany plik `11-evaluator-r1.md` pozostaje poza commitem (nie jest wytworem Obrony).
TESTY: patrz sekcja „Bramki i testy”.
BLOKADY: pozycje 4 i 5 zarzutów wymagają decyzji orkiestratora/właściciela (sekcja „Odpowiedzi”). K7 (przebieg CI po pushu) NIE WYKONANO, zgodnie z dispatchem.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator r2 na tej samej gałęzi i z tym samym ID, następnie Final Control. Decyzje właściciela do pozycji 4 i 5.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — każda próba apt ma limit czasu całej próby i ponowienie; plik `.github/workflows/tauri-gpu3d.yml`:
   - krok „Apt candidate versions (cache key)”, linia 93: `sudo timeout --kill-after=30 120 apt-get … update`, 3 próby, przerwa 20 s;
   - krok „Install Tauri system libraries and Mesa lavapipe”, linia 126: `sudo timeout --kill-after=30 180 apt-get … install -y "${apt_list[@]}"`, 3 próby, przerwa 20 s.
   Limit `timeout-minutes: 30` (linia 66) bez zmian. Obliczenie najgorszego czasu kroków apt: update ≤ 3×(120+30)+2×20 = 490 s; install ≤ 3×(180+30)+2×20 = 670 s; razem ok. 19 min, czyli część apt kończy się przed limitem joba i przed testami. `Acquire::http::Timeout=30` zostaje na wypadek zawieszenia.
   Zachowanie pamięci po nieudanej instalacji: krok „Keep downloaded apt packages” (linia 139, `if: always()`) kopiuje gotowe `.deb` z `/var/cache/apt/archives` do `$RUNNER_TEMP/apt-debs`. Zapis pełnego zestawu (linia 145–151) wymaga `success()`; zapis częściowy (linia 155–161) wymaga `failure()` i `steps.apt-install.outcome == 'failure'`, na kluczu unikalnym dla przebiegu (`apt-partial-…-${{ github.run_id }}-${{ github.run_attempt }}`). Klucz częściowy nie blokuje późniejszego zapisu pełnego, a następny przebieg przywraca najnowszy wpis częściowy o tych samych kandydatach (`restore-keys`, linia 112–113). Bez tego wpis częściowy pod kluczem dokładnym zamroziłby niepełny zestaw, bo trafienie nie zapisuje ponownie.
   Dowód (symulacja lokalna, nie CI): `apt-install` wyciągnięty z YAML i uruchomiony z atrapami `sudo`/`apt-get`/`apt-cache`. Pierwsza próba `install` zawiesza się (`sleep 30`), limit został zmniejszony tylko w kopii skryptu do 3 s: `timeout` zabił próbę, po 20 s druga próba zakończyła się kodem 0, nie zostały procesy `sleep`. Lista pakietów przekazana bez zmian (`build-essential file libssl-dev …`), argumenty `Acquire::…` zachowane.
   Ograniczenie uczciwie: scenariusz z dispatchu (56 kB/s, 92 MB ≈ 27 min) nie zmieści się w jednym przebiegu z testami. Postęp przenoszą wpisy częściowe, więc pobieranie zbiega się w kilku przebiegach. Do tego czasu job jest czerwony, zgodnie z K3 („błąd pobrania nadal czerwieni job”). Przebieg, który tego nie potwierdzi, pozostaje po stronie K7.

2. PRZYJMUJĘ — klucz apt zawiera teraz składnik zależny od wersji w archiwum: `steps.apt-keys.outputs.candidates` (linia 104), czyli skrót 16 znaków z `apt-cache policy` po `apt-get update`. Zmiana kandydata zmienia klucz (linia 111) i wymusza pełne pobranie, a warunek zapisu `cache-hit != 'true'` (linia 146) zapisuje nowy zestaw. Klucz nie zależy już tylko od pliku workflow. Przywracanie częściowe dopasowuje tylko ten sam skrót kandydatów (linia 113). Dodatek do planu K6 (sekcja 6 operatora): w przebiegu z trafieniem log kroku instalacji nie zawiera linii `Get:` i podsumowanie apt pokazuje pobranie 0 B. Taki przebieg jest kontrolą, że trafienie faktycznie pomija pobieranie.

3. PRZYJMUJĘ — `.github/scripts/ci-cargo-cache-prune.sh`: lista nazw obejmuje teraz nazwy pakietów i nazwy celów (`targets[].name` z `cargo metadata`). Sprawdzenie szuka `.fingerprint/<nazwa>-*`, `build/<nazwa>-*`, `deps/<nazwa>-*`, `deps/<nazwa_z_podkreśleniami>-*`, `deps/lib<nazwa>-*` oraz plików `target/<profil>/<nazwa>` (`-type f`). Wzorce są zakotwiczone, bo luźne `*…*` dawało fałszywe trafienia (np. `score-` dla `core`). Dowód na fixture (crate `civ-fx-prune`: biblioteka, bin, test `validate`; `cargo clean` zastąpiony atrapą, żeby zostawić artefakty):
   - stary skrypt, pozostałości: wykrywa tylko `.fingerprint` (exit 1), pomija `deps/validate-*` i `civ-fx-bin`;
   - nowy skrypt, te same pozostałości: exit 1, wykrywa `deps/validate-0000000000000000`, `target/debug/civ-fx-bin`, `deps/civ_fx_bin-*` i `deps/libciv_fx_prune-*`;
   - nowy skrypt, prawdziwy `cargo clean`: „removed artifacts of 1 local packages: civ-fx-prune”, exit 0, zero pozostałości;
   - nowy skrypt, obcy plik `deps/score-1234abcd` nie jest wykrywany, exit 0.
   Komunikat zmieniony na „local package or target”. Zdanie operatora „0 plików civ-* w .fingerprint, deps i build” jest teraz zgodne z tym, co sprawdza strażnik.

4. DO DECYZJI CZŁOWIEKA — konflikt jest w samych wymaganiach, nie w wytworze. Dispatch (sekcja BRAMKI) mówi: „Trailer commitu wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`”. Zadanie tej rundy i atrybucja sesji wymagają jednak także wiersza `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`. Commit 886a57141 ma oba wiersze (`git log -1 --format=%B 886a57141`). Atrybucja sesji podaje też inne imię współautora (`Claude Haiku 5.5`). Ta runda używa wierszy z zadania (`Co-Authored-By: Claude <noreply@anthropic.com>` i `Claude-Session: …`). Rozstrzygnięcie należy do orkiestratora. Korekta raportu operatora: sekcja 4 („oba trailery są z dispatchu”) jest nieprawdziwa dla `Claude-Session`, który nie występuje w dispatchu.

5. DO DECYZJI CZŁOWIEKA — naprawa wymaga dopisania `tools/ci-cache-guard*.mjs` i `.github/scripts/**` do `on.push.paths` i `on.pull_request.paths` w `cargo-locked.yml`. To zmiana wyzwalaczy `paths`, a dispatch ją wyraźnie wyklucza (sekcja ALLOWLISTA i GRANICE). Nie wprowadzono jej. W pliku dopisano komentarz, który odnotowuje lukę (`.github/workflows/cargo-locked.yml`, linie 8–10): zmiana samego strażnika lub skryptu prune nie uruchamia tego joba. Decyzja właściciela: dodać ścieżki (zmiana wyzwalaczy) albo zaakceptować lukę.

6. PRZYJMUJĘ — sekcja 1 operatora podawała zakresy bez mediany i część liczb po ID runu. Poniżej tabela uzupełniona o ID joba i mediany. ID joba pobrano przez `env -u GH_TOKEN gh api repos/maciejsieracki/the-game/actions/runs/<run>/jobs` (odczyt publiczny, bez zapisu). Czas całości liczono z `started_at`/`completed_at` każdego joba. Wszystkie liczby z tabeli zgadzają się z tabelą operatora (zaokrąglone w dół). Rozbicia na fazy (kompilacja, pobieranie) nie sprawdzano ponownie z logów, zostają liczby operatora.

| Job (ID joba) | Przebieg | Całość, 3 przebiegi | Mediana | Rozrzut |
|---|---|---|---|---|
| tauri-gpu3d, gpu3d (159019739398, 158929954975, 158903604207) | 51459139392, 51432787344, 51425184084 | 15m12s, 14m05s, 14m05s | 14m05s | 14m05s–15m12s |
| rust-lint, civ-desktop (158972462981, 158929776277, 158926010310) | 51445199281, 51432787355, 51431698928 | 3m48s, 11m29s, 3m05s | 3m48s | 3m05s–11m29s |
| rust-renderer, linux (159019716882, 158972462046, 158929775857) | 51459139278, 51445199260, 51432787428 | 12m45s, 16m45s, 11m32s | 12m45s | 11m32s–16m45s |
| rust-renderer, msrv (159019717161, 158972462593, 158929776503) | j.w. | 14m25s, 13m29s, 13m58s | 13m58s | 13m29s–14m25s |
| rust-renderer, web-compare (159019717190, 158972462764, 158929776268) | j.w. | 11m19s, 8m26s, 9m39s | 9m39s | 8m26s–11m19s |
| rust-engine, linux (159019717989, 158972517216, 158716031647) | 51459139628, 51445199194, 51371140340 | 58m53s, 59m00s, 54m25s | 58m53s | 54m25s–59m00s |
| rust-engine, windows (159019718145, 158972517379, 158716031762) | j.w. | 80m07s, 63m00s, 62m56s | 63m00s | 62m56s–80m07s |
| bridge-contract (159019717118, 158972462841, 158929939950) | 51459139334, 51445199313, 51432787366 | 9m35s, 12m42s, 15m46s | 12m42s | 9m35s–15m46s |
| tauri-windows-check, cargo check (159019717442, 158972463229, 158929775737) | 51459139540, 51445199266, 51432787383 | 4m56s, 3m57s, 4m41s | 4m41s | 3m57s–4m56s |

Decyzje K1 z sekcji 3 operatora nie zmieniają się: progi (co najmniej 25%) są spełnione z zapasem dla rust-lint/civ-desktop i rust-renderer/linux, a bridge-contract pozostaje poza zakresem allowlisty.

## Bramki i testy

- `actionlint .github/workflows/*.yml`: exit 0 (po zmianach).
- `node --test tools/ci-cache-guard.test.mjs`: 17/17 ok (w tym 4 nowe: poprawny job apt z częściowym zapisem; częściowy zapis na success() odrzucony; częściowy zapis bez warunku `steps.apt-install.outcome` odrzucony; zapis pełny bez success() odrzucony).
- `node tools/ci-cache-guard.mjs`: „all cache rules hold”, exit 0.
- `node --test tools/cargo-locked-check.test.mjs`: 18/18; `node tools/cargo-locked-check.mjs`: `workflow=12 komend-cargo=51 Cargo.lock=8 naruszeń=0`.
- `tools/rust-lint-coverage.mjs`: `pokryte=7 wyjatki=1 brak=0`; `tools/msrv-spojnosc.mjs`: OK, 8 crates and 2 workflow files use MSRV 1.88; `tools/cargo-lock-wersje.mjs`: `wspolnych=4 rozjazdow=0`.
- `bash -n` i `shellcheck` na `.github/scripts/ci-cargo-cache-prune.sh`: exit 0.
- Symulacja kroków apt (sekcja odpowiedzi 1): OK, opisana wyżej.
- Fixture prune (odpowiedź 3): OK, opisana wyżej. Prywatny `CARGO_TARGET_DIR` fixture usunięto po bramkach.
- `git diff --check` i `check-new-code-en` (po commicie): wynik w sekcji poniżej.
- NIE uruchamiano natywnej aplikacji Tauri. NIE uruchamiano CI (K7). NIE pushowano.

## Zmiany w pliku tematu względem rundy 1

- Krok `Apt candidate versions (cache key)` (nowy, linie 88–104) i `Keep downloaded apt packages` (nowy, linie 139–143). Krok `Restore apt package cache` ma klucz zależny od kandydatów i `restore-keys` (linie 106–113). Krok `Install …` ma limit próby i tablicę pakietów (linie 115–135). Zapis pełny (145–151) i częściowy (155–161). Zmienna `APT_PACKAGES` w `env` joba (linia 75) zawiera tę samą listę pakietów i wersje co wcześniej.
- Zmienione komentarze nad krokami apt (po angielsku), zgodnie z BRAMKAMI.

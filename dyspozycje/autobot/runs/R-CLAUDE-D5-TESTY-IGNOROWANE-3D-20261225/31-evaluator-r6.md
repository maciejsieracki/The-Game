STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225
GOAL: Ręcznie uruchamiany przebieg CI wykonuje wszystkie testy `#[ignore]` gpu3d i renderera, a strona przebiegu mówi, które działają, które nie i jakie wypisały pomiary.
ZMIANY/COMMIT: oceniony e1efae258ba9a8e7d55f01b1a151abeccc5d3c19. Nic nie poprawiano i nie commitowano; dodany tylko ten raport (niezacommitowany).

## Zakres diffu
- Względem dołączonego wip 3d6991d6a: tauri-gpu3d.yml, bramki-przed-push.map.json, ignorowane-testy-lista.json, ignorowane-testy.mjs, ignorowane-testy.test.mjs i katalog runu. Wszystko w allowliście, 0 plików w gra/, bez zmian w Rust, Cargo.toml i Cargo.lock.
- Runda 6 (062a426577..e1efae258): 6 plików. Przeczytany cały diff; w workflow zmienił się tylko komentarz joba `ignorowane`.

## TESTY (własny świeży worktree, lavapipe, ustawienia cargo jak w jobie CI)

G2, runner `--uruchom --tylko`, po jednym teście, wszystkie 16:

| id | wynik | real s | user s |
|---|---|---|---|
| T01 | OK | 40.3 | 40.6 |
| T02 | OK | 82.0 | 94.4 |
| T03 | OK | 57.1 | 56.6 |
| T04 | OK | 20.0 | 19.9 |
| T05 | OK | 21.4 | 20.8 |
| T06 | OK | 21.5 | 20.5 |
| T07 | OK | 21.6 | 21.4 |
| T08 | OK | 30.7 | 30.5 |
| T09 | OK | 35.3 | 36.5 |
| T10 | OK | 24.3 | 24.2 |
| T11 | OK | 390.6 | 389.3 |
| T12 | OK | 0.2 | 0.2 |
| T13 | OK | 4.9 | 4.8 |
| T14 | OK | 1.0 | 0.9 |
| T15 | OK | 21.3 | 21.2 |
| T16 | OK | 25.5 | 25.4 |

- Niedziałających testów: brak. Raport Operatora dla T15 i T16 (OK, ok. 22 i 25 s) się zgadza.
- `gpu: false` dla T15 i T16: bez adaptera (VK_ICD_FILENAMES=/dev/null, WGPU_BACKEND=vulkan) oba OK (24.2 s). Kontrola dodatnia: T02 w tych samych warunkach FAIL (kod 101), więc zmienne rzeczywiście zabierają adapter.

G7, mutacje na kopii źródeł:
- kopia bez zmian: exit 0,
- nowy `#[ignore]` spoza listy: exit 1, komunikat podaje plik listy i 15 pól (U4),
- zdjęty `#[ignore]` T16: exit 1,
- zmieniona nazwa funkcji T15: exit 1,
- goły `#[ignore]`: exit 1,
- wstawiona linia na początku runtime.rs: exit 0 (R1),
- `running 0 tests`: ocenWynik daje FAIL; `--tylko T99`: exit 2.

U1: 16 `#[ignore]` w źródle i 16 wpisów. T15 i T16 mają wszystkie pola; dział D2 zgodny z nagłówkiem sekcji D2 w ZADANIA-DZIALOW (src-tauri/src/gpu3d/**). Profil release dla T15 zgodny z komentarzem testu.

U3 i G8:
- strażnik: exit 0,
- `node --test tools/*.test.mjs tools/i18n/*.test.mjs`: 724 pass, 0 fail, 0 skipped (w tym mapa bramek),
- `ignorowane-testy.test.mjs`: 41 pass,
- actionlint: exit 0,
- rust-testy-po-lint: violations=0; rust-lint-coverage: missing=0, stale=0; cargo-locked-check: 0 naruszeń,
- KOD-EN `--mode error` z bazami 38e8e9e9, 7ba7443d2e i 3d6991d6a: 0 hit (od 38e8e9e9 i 3d6991d6a po 42 ostrzeżenia, nieblokujące),
- `git diff --check` dla tych trzech baz: exit 0,
- `git merge-tree` z bieżącym wip 0418d4df53: bez konfliktów.

G3: z pliku (wejście `testy_ignorowane` w istniejącym workflow z workflow_dispatch). Brak przebiegu na GitHubie to tylko uwaga zgodnie z dopiskiem rundy 2.

## USTALENIA (drobne, w zakresie tematu, nie zmieniają wyniku testów ani strażnika)
1. `.github/workflows/tauri-gpu3d.yml:121`: komentarz concurrency mówi „job ignorowane, up to 240 min”, a job ma `timeout-minutes: 360` (linia 291), przy najgorszym przypadku 540 min opisanym przy jobie. Poprawka: „up to 360 min (job timeout)”. Zdanie dodał ten temat (c5ff936366).
2. `tools/ignorowane-testy-lista.json` (linie 5-8, 80, 148, 164, 167, 200): odnośniki `plik:linia` są nieaktualne po dołączonym wip, a runda 6 edytowała linię 7 i je zostawiła. Zmierzone: msaa_env_override jest w runtime.rs:231 (nie 190), init_gpu 178 (nie 147), sync_antialias 256 (nie 214), thread_main 1453 (nie 1312); `PowerPreference::from_env` runtime.rs:183 (nie 152); mod.rs:283, 287, 769 (nie 267, 271, 690); siege_tests.rs: Window::new 209 (nie 199), Screen::new 513 (nie 480), CIV_GPU3D_E2E_DIR 530 (nie 514), env! 1596 (nie 1580); state_event.rs:175 (nie 153). Poprawka: zamiast numerów linii podać plik i nazwę funkcji (spójnie z R1/R2; same nowe numery znów się zdezaktualizują).
3. `tools/ignorowane-testy-lista.json:97` (T05, pole `opis`): zostało zadanie „potwierdzic przy VK_ICD_FILENAMES pustym”. Poprawka: po sprawdzeniu bez adaptera wpisać „potwierdzone przebiegiem bez adaptera” albo usunąć dopisek. Ja T05 bez adaptera nie uruchamiałem.

BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: Obrona (ustalenia 1-3, same teksty), potem Final Control. Ręczne uruchomienie CI z testy_ignorowane=true wykonuje dział po wypchnięciu gałęzi -fc.
DEPLOY/PUSH: NIE WYKONANO

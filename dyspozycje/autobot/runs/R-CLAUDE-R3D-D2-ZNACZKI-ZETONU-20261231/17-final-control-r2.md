# FINAL CONTROL, runda 2: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231
GOAL: okno map3d pokazuje znaczki żetonu 1:1 jak web (pin 07d2fbd72).

## Zarzuty
Lista zarzutów pusta, odpowiedzi nie ma. Nie ma więc werdyktów NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA per numer.
Katalogu raportów nie czytałem (zgodnie z poleceniem), więc nie weryfikuję, jak Evaluator przeszedł 10 punktów §16a.
Z tego katalogu otworzyłem tylko dispatch, `tabela.md` i `zrzuty/` (wytwór z kryteriów 1 i 2).

## Stan i zakres
- Stan oceniany: `8f769af7009ab0a965fe764102d0daf154436682`, w świeżym worktree (usunięty po kontroli).
- Merge-base z bazą dispatchu: `c2de6edf82`. Merge-base z `origin/rust-port-wip/civ3-claude-20261220`: `6ed99fdee8`.
- Diff `6ed99fdee8..HEAD` (13 plików):
  - w allowliście: `runs/<ID>/**`, `src-tauri/src/gpu3d/{mod,runtime,scene,sign_list}.rs`;
  - POZA allowlistą: `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs` i `repin-render3-scope.json` (uwaga 1).
- `rust-port/`, `gra/`, `.github/`, `siege_tests.rs`: bez zmian własnych tematu.
- `object_batches_with_units`: dopisane dwie linie na końcu, funkcja nieprzebudowana.
- Próbne scalenie z wip `3c146c6902`: bez konfliktów. Z `claude-wip/d2-kursor`, `d2-adapter-r6`, `claude-d2-ladowanie-fc`, `claude-d2-testy-adapter-fc`: tekstowo bez konfliktów (kompilacji scaleń nie sprawdzałem).
- Dispatch w HEAD nie różni się od `a67cba18`.

## Kryteria końca

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: `tabela.md`: znak, web plik:linia, port przed i po, ZROBIONE / RÓŻNICA / BRAK | Przeczytana. Wszystkie 6 rodzin `token_signs` (gwiazdki, dowódca, Koszary, Kuźnia, medalion, obwódka) plus LOD, widoczność i marsz. Odnośniki sprawdzone `git show 07d2fbd72:gra/src/...`: `units.ts` 5778-5791, 6209-6237, 6260-6262, 6498-6509, 6915-6932; `generalHexRing.ts` 24-26, 152, 204; `main.ts` 44291, 44293; `unitVeteranBadges.ts` 139-141, 256-301; stałe 0,072 / 0,158 / 1,30 / 0,80. Zgodne. Wiersze BRAK (×N, czaszka, moneta) należą do D1-27 (`ZADANIA-DZIALOW`, poz. 27) | spełnione |
| K2: zrzuty port (offscreen) i web (Chromium), z bliska i z daleka, różnice wypisane | Powtórzone od zera. `WEB_COMPARE_SCENES="token_signs general_ring general_ring_far" run.sh` daje świeże klatki web i PASS. Lista okna renderowana tymczasowym testem (626 / 427 / 421 partii) jest identyczna z panelami AFTER w `zrzuty/` (0,00% pikseli). `compare.mjs web.png okno.png --require-roi`: prostokąty ROI 28/28, 42/42, 42/42 PASS, klatka i referencja PASS. Udziały w ROI zgodne z tabelą (token_signs 0,1-0,8%, general_ring 0,4-1,0%, far 0,5-3,7%). Przed zmianą 15-57% | spełnione |
| K3a: test przez listę rysowaną przez okno, czerwienieje po cofnięciu | 18 testów (`window_list window_signs window_units window_owner_changes glide`): bez mutacji 18/0. Mutacje M1-M10 niżej: każda daje rc=101 | spełnione |
| K3b: znaki idą za jednostką w marszu i znikają z nią | `window_signs_follow_the_march_of_their_unit` i `window_list_draws_...` zielone; czerwone przy M2, M10, M5 | spełnione |
| K3c: jednostka ukryta we mgle się nie zdradza | Test obejmuje jednostkę spoza `visibleIds`, usuniętą z ramki i ukrytą w stosie. M9 (renderer rysuje ukryte) czerwieni `window_list_draws_every_token_sign_and_none_of_a_hidden_unit` | spełnione |
| K4a: trzymanie kamery nie przebudowuje list (zmierzone) | Kamera stojąca: test commitowany (eksporty i liczba list bez zmian, te same `Arc`). Przesuw celu przy stałej odległości (mój test tymczasowy): eksporty 0, listy 0, te same `Arc`. Zoom wewnątrz poziomu: 0 nowych list | spełnione |
| K4b: istniejące testy nie usunięte ani nie osłabione | `git diff c2de6edf82..0cd31331a6`: żaden test nie znika. Dwa testy rozszerzone o etykietę `owner:` na liście własnych partii, trzeci o asercję medalionu | spełnione |
| K4c: bramki zielone | tabela bramek niżej; jedna czerwień spoza tematu (uwaga 2) | spełnione w zakresie tematu, z uwagą |

Niezmierzalne w tym kontenerze: natywne okno i Windows (NIE_ZMIERZONO, dispatch zakazuje uruchamiania).

### Mutacje (przełączane zmienną środowiskową w jednym binarium, potem cofnięte; drzewo czyste)

| Mutacja | Czerwone testy |
|---|---|
| M1 znaki poza listą okna | 11, w tym `window_list_draws_...` |
| M2 brak `sync_signs` w marszu | 6, w tym `window_signs_follow_the_march_...` |
| M3 brak `set_sign_lod` | `..._camera_lod_without_rebuilding` |
| M4 brak synchronizacji wewnątrz poziomu zoomu | `..._camera_lod_without_rebuilding` |
| M5 brak obwódki | 3 |
| M6 klucz bez `overlays` | `window_owner_changes_make_only_the_batches_of_their_units` |
| M7 brak ponownego użycia `Arc` | 5 |
| M8 klucz bez odcięcia LOD | `..._camera_lod_without_rebuilding` |
| M9 renderer rysuje ukryte żetony | `window_list_draws_...` |
| M10 klucz bez macierzy świata | 7 |

Dodatkowo (test tymczasowy): podniesienie poziomu stojącej jednostki odświeża znaki. Po przeniesieniu generała obwódka dostaje szerokość z LOD przy następnej klatce kamery, która w `render()` poprzedza rysowanie.

## TESTY (bramki)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1) | 460 passed, 0 failed, 14 ignored |
| `cargo clippy --locked --features gpu3d --all-targets -- -D warnings` | rc 0 |
| `cargo clippy --locked --all-targets -- -D warnings` | rc 0 |
| `cargo fmt --check`, `git diff --check` | rc 0 |
| `check-new-code-en.mjs --base c2de6edf82` | 0 trafień |
| `node tools/bramki-przed-push.mjs` | rc 1: 6 bramek zielonych, 1 czerwona (`frontend-v2-testy-node`) |
| w tym `frontend-v2-szybkie` (typecheck, typecheck:harness, check, harness:i18n i mutacje) | zielona |
| `node --test` (104 pliki, jawna lista) | 1003 pass, 1 fail, 7 skipped |
| `verify-repin-render3-scope.mjs` i `--self-test` | OK; 42/42 mutacji, 7/7 negatywów |

`lib.rs` i `rust-port/client` bez zmian, więc `bridge_contract` i `--pelne` nie były wymagane.

## Uwagi (bez potrzeby kolejnej rundy)

1. **Dwa pliki poza allowlistą dispatchu** (strażnik RENDER3-SCOPE i jego manifest). Zmiana jest konieczna: strażnik w wersji z `6ed99fdee8` na tym stanie daje `FAIL C3: ... scene.rs references "small_part_cutoff"`. Jest wąska: jedno wywołanie, jeden plik, 2 referencje i wymagany caller; `unit_batches_lod` i `city_batches_lod` nadal zakazane. Orkiestrator powinien dopisać oba pliki do allowlisty integracji. Gdy D1-27 podłączy LOD brył, musi zaktualizować ten sam wpis.
2. **Czerwień spoza tematu, zależna od daty:** `src/i18n/perf-report-pl-en.test.mjs`, test `PL: header, pl-PL date and build stamp` wymaga `\d{2}\.\d{2}\.\d{4}`, a `pl-PL` daje `1.01.2027`. Plik nie jest zmieniany przez temat. Z datą przesuniętą o 14 dni przechodzi 4/4. Będzie czerwony w CI w dniach 1-9 każdego miesiąca: osobny temat (D5).
3. **Koszt pełnego eksportu znaków:** każda klatka marszu i każdy nowy kubełek LOD eksportuje znaki wszystkich żetonów. Przy 210 żetonach w buildzie debug: krok zoomu średnio 27 ms (5 eksportów na 10 kroków), kamera stojąca 0,13 ms, dla porównania `unit_object_batches` 4,7 ms. W release NIE_ZMIERZONO. Nie narusza kryteriów; warto zmierzyć na dużej mapie i ewentualnie zrobić pamięć per żeton.
4. Woda głęboka w oknie jest jaśniejsza niż w web (9-20% klatki w `general_ring*`), identycznie przed i po zmianie. Opisane w `tabela.md`; do zarejestrowania u D1, jeśli nie ma go w rejestrze (nie sprawdzałem).
5. Po integracji poz. 71 (WETERAN-PODPOWIEDZ-HOVER) traci blokadę.

## Podsumowanie kontraktu

ZMIANY/COMMIT: `0cd31331a6` (okno rysuje znaczki), `f53a565c3c` (scalenie wip), `b980087535` (strażnik), HEAD `8f769af7009ab0a965fe764102d0daf154436682`. Final Control nie zmieniał kodu i nie commitował; dodał tylko ten raport (niezacommitowany, w worktree tematu).
BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: push na `rust-port-wip/claude-d2-znaczki-fc` i integracja przez orkiestratora, z dwoma plikami strażnika w allowliście.
DEPLOY/PUSH: NIE WYKONANO.

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231
GOAL: Okno map3d pokazuje znaczki żetonu 1:1 jak web.

ZMIANY/COMMIT:
Commit kodu `0cd31331a6e50d2cf34a665e4f1f6f883b37321f` (gałąź lokalna `claude-wip/d2-znaczki`, baza `c2de6edf82`); raport w następnym commicie. Tylko `src-tauri/src/gpu3d/**` i katalog runu; `rust-port/`, `gra/`, `.github/` bez zmian; `object_batches_with_units` nieprzebudowana (tylko dopięcie ogona listy, uwaga 1).
- Nowy `sign_list.rs`: cache partii znaków. Partie robi wyłącznie renderer (`unit_sign_batches`, `general_ring_batches`); eksport znaków żetonów tylko po zmianie stanu żetonu albo odcięcia LOD; równa partia zostaje tym samym `SharedBatch`.
- `scene.rs`: znaki i obwódka jako ogon listy obiektów (po miastach), `sign_batches`, `set_sign_lod` (LOD gwiazdek i szerokość obwódki jak w pętli `main.ts:44289-44293`), `exported_batches` rozszerzony o te partie.
- `runtime.rs`: `set_zoom_lod` ustawia LOD znaków w każdej klatce i podmienia tylko ogon; `tick_move` robi to samo, więc znaki idą za jednostką.
- Znaki: gwiazdki weterana 1-3, gwiazda dowódcy, odznaki Koszar i Kuźni, medalion właściciela, obwódka 7 heksów generała. Spis z plik:linia: `tabela.md`.

POMIAR PRZED / PO:
- PRZED (baza `c2de6edf82`, lista okna, te same jednostki): 0 partii znaków w trzech scenach (591 / 405 / 405 partii razem).
- PO: token_signs 626 partii (gwiazdki 18, dowódca 2, Koszary 4, Kuźnia 4, medaliony 6, obwódka 1); general_ring 427 (12 / 4 / 0 / 0 / 4 / 2); general_ring_far 421 (6 / 4 / 0 / 0 / 4 / 2; część gwiazdek odcięta przez LOD).
- Zrzuty offscreen (web Chromium | okno przed | okno po), ta sama mapa, jednostki i kamera: `zrzuty/*-web-przed-po.png`. W ROI znaków okno po różni się od web o 0,1-3,7% pikseli (>16), tyle samo co klatka rendererera (0,1-3,7%); przed było 15-57%. Tabela w `tabela.md`.

TESTY:
- `cargo test --features gpu3d --lib`: 443 passed, 0 failed, 14 ignored, bez SKIPPED (adapter programowy).
- `cargo clippy --all-targets --features gpu3d -- -D warnings`: 0; bez cechy: 0; `cargo fmt --check`: 0; `git diff --check`: 0.
- `node tools/bramki-przed-push.mjs --base c2de6edf82` (bez `--pelne`): kod 0; zielone git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy. Długie pominięte; z nich gpu3d i clippy uruchomione ręcznie wyżej, testy node osobno. bridge-contract-cjs i kroki tylko-CI: NIE URUCHOMIONO.
- `node --test` frontend-v2 (101 plików, jawna lista): 980 testów, 973 pass, 0 fail, 7 skipped.
- `check-new-code-en.mjs --base c2de6edf82 --head 0cd31331a6`: 0 trafień, kod 0.
- `bridge_contract` rust-port/engine: nie dotyczy (`lib.rs` bez zmian).
- `web_compare` (renderer, medium) token_signs, general_ring, general_ring_far: PASS.

Nowe testy (przez listę rysowaną przez okno, bez adaptera GPU), w `runtime.rs`:
- `window_list_draws_every_token_sign_and_none_of_a_hidden_unit`: liczby partii na znak, lista == eksport bez cache; jednostka poza ramką (mgła) i poza `visibleIds` nie ma żadnego znaku ani obwódki.
- `window_signs_follow_the_march_of_their_unit`: prawdziwe `tick_move`; znaki i obwódka przesuwają się o przesunięcie żetonu, znaki stojących jednostek to te same `Arc`.
- `window_signs_follow_the_camera_lod_without_rebuilding`: stojąca kamera nie eksportuje i nie buduje listy (liczniki `sign_exports`, `list_builds`, te same `Arc`); oddalanie krokami: brak budowy listy wewnątrz poziomu zoomu, gwiazdki znikają w obrębie jednego poziomu, odznaki, medalion i obwódka zostają, obwódka szersza, po powrocie gwiazdki wracają.
Cofnięcia (mutacje, przywrócone z kopii): bez ogona w `object_batches_with_units`: 2 z 3 czerwone; bez `sync_signs` w `tick_move`: test marszu czerwony; bez `set_sign_lod`: test LOD czerwony.
Istniejące testy: nic nie usunięte ani nie osłabione. Trzy dostosowane, bo medalion to nowa partia żetonu: do dozwolonych etykiet doszło `owner:<id>/` (test listy przy marszu i test zmian właściciela), pomocnik `glide` odświeża ogon jak `tick_move`, a test emblematów dodatkowo wymaga medalionu w liście (wzmocniony).

PRÓBNE SCALENIA (`git merge-tree`, tekstowo, bez kompilacji wyniku): `claude-wip/d2-ladowanie@5670cf99d7`, `claude-wip/d2-kursor@f6ef4e8e77`, `origin/rust-port-wip/claude-d2-bitwa-dzwieki-fc@24d5ab54b8`: bez konfliktów.

UWAGI:
1. D1 prosił, by nowe grupy okna trafiały do `gpu/list_cache.rs`. To `rust-port/`, poza allowlistą, więc cache jest w `src-tauri/src/gpu3d/sign_list.rs`; test `exported_batches` je obejmuje. Zmiana w `object_batches_with_units` to dwie linie dopinające ogon; zakres części jednostek i kolejność reszty bez zmian.
2. Koszt w marszu (release, mediana): renderer nie ma publicznego eksportu per żeton, więc ruch jednego żetonu eksportuje znaki wszystkich widocznych: 60 jednostek / 340 partii 1,8 ms na klatkę; 640 jednostek / 3424 partie 23 ms (lista obiektów 17,6 ms). Stojąca klatka: 0,03 / 0,66 ms. Identyczność partii stojących jednostek jest zachowana (GPU wysyła tylko ruszone). Poprawka wymaga funkcji per żeton w `rust-port/renderer` (uzgodnienie z D1); nie blokuje kryteriów.
3. Poza `token_signs`, więc nie ruszone: znaczek stosu ×N, czaszka głodu i moneta deficytu nie są rysowane w oknie; LOD drobnych części modeli jednostek i miast też nie (D1-27).
4. Widoczne na zrzutach i niezależne od tej zmiany (identyczne przed i po): głęboka woda w oknie jest jaśniejsza niż w web. Przyczyny nie badałem (teren, dział D1).
5. Zrzuty zrobione tymczasowym testem i tymczasowym zrzutem DTO w teście rendererera; oba usunięte, nie ma ich w commicie.

BLOKADY: brak. Natywne okno i Windows: NIE_ZMIERZONO.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator. Po integracji odblokowana poz. 71 (WETERAN-PODPOWIEDZ-HOVER).
DEPLOY/PUSH: NIE WYKONANO

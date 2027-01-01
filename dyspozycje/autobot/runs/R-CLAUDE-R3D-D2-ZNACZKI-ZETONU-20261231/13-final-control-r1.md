# FINAL CONTROL, runda 1: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231

STATUS: PASS-WITH-NOTES (potrzebna krótka runda przed integracją, ustalenie 1)
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231
GOAL: Okno map3d pokazuje znaczki żetonu 1:1 jak web.

## ZMIANY/COMMIT
- Stan oceniany: `db7452aa1a7bb6df95dfa2439aa1620bd090e006`; `git merge-base` z bazą = `c2de6edf82bc32cdec9ed15ef4a711cd0f4e8623`.
- Commity: `a67cba18cb` (dispatch), `0cd31331a6` (kod), `db7452aa1a` (raport).
- Zakres (10 plików): `src-tauri/src/gpu3d/{mod.rs,runtime.rs,scene.rs,sign_list.rs}` i katalog runu (dispatch, raport, `tabela.md`, 3 PNG). Mieści się w allowliście; `siege_tests.rs`, `rust-port/`, `gra/` i `.github/` bez zmian.
- W `object_batches_with_units` (dziedzina D1) doszło tylko dopisanie znaków na końcu listy (2 linie), bez przebudowy funkcji.
- Cache znaków jest w `gpu3d/sign_list.rs`, a nie w `gpu/list_cache.rs` (ten leży w `rust-port/`, poza allowlistą). To nie wada; informacja dla D1.
- Katalogu raportów nie czytałem (poza `tabela.md` i zrzutami, które są wytworem z kryteriów 1 i 2).

## Zarzuty
Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: nie dotyczy).

## Kryteria końca (K1), zmierzone na db7452aa1a

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| 1. `tabela.md`: znak, web plik:linia, port przed i po, ZROBIONE / RÓŻNICA / BRAK | Odczyt pliku: komplet kolumn; znaki z `token_signs` plus 3 pozycje poza zakresem oznaczone BRAK / RÓŻNICA. Odnośniki sprawdzone wyrywkowo `git show 07d2fbd72:gra/src/...` (`unitVeteranBadges.ts:139-141,227-301`, `unitUpgradeBadges.ts:150-200,365-429`, `unitStatPlate.ts:154,803-810`, `units.ts:5778-5791,6204-6262,6498-6509,6915-6932`, `generalHexRing.ts:22-28,152,200-210`, `smallPartLod.ts`, `main.ts:44289-44293`): zgodne | spełnione |
| 2. Zrzuty port (offscreen) i web obok siebie, z bliska i z daleka; różnice wypisane | Obejrzane `zrzuty/{token_signs,general_ring,general_ring_far}-web-przed-po.png`: kolumna „po” ma te same znaki w tych samych miejscach co web, kolumna „przed” ich nie ma; różnica koloru wody jest w tabeli. Dodatkowo własny render listy okna (tymczasowy test, `World::render` na lavapipe, 1280x800, dystans 7 i 40): gwiazdki, gwiazda dowódcy, odznaki i medaliony są rysowane | spełnione |
| 3a. Test przez listę rysowaną przez okno, czerwieniejący po cofnięciu | 3 testy `window_*sign*` zielone. 6 mutacji (`cargo test ... runtime::tests::window_`), wszystkie czerwone: M1 bez znaków w liście okna (6 FAILED); M2 bez `sync_signs` w marszu (marsz FAILED); M3 bez `set_sign_lod` (LOD FAILED); M4 bez `sync_signs` wewnątrz poziomu zoomu (LOD FAILED); M5 bez obwódki (3 FAILED); M6 bez poszerzenia obwódki (LOD FAILED) | spełnione |
| 3b. Znaki idą za jednostką w marszu i znikają z nią | `window_signs_follow_the_march_of_their_unit` i `window_list_draws_every_token_sign_and_none_of_a_hidden_unit` (jednostka usunięta z ramki) zielone; M2 czerwieni marsz | spełnione |
| 3c. Jednostka ukryta we mgle się nie zdradza | Ten sam test: poza ramką i poza `visibleIds` (także generał 9305) zero znaków i zero obwódki; `unit_sign_batches` filtruje `t.visible()` | spełnione |
| 4a. Trzymanie kamery nie przebudowuje list (zmierzone) | `window_signs_follow_the_camera_lod_without_rebuilding`: po 5 klatkach ta sama liczba budów list i eksportów znaków, te same `Arc`; krok wewnątrz poziomu zoomu nie buduje listy | spełnione |
| 4b. Istniejące testy nieusunięte i nieosłabione | Linie usunięte w `git diff c2de6edf82..db7452aa1a -- src-tauri`: tylko importy, komentarze i rozszerzone listy prefiksów o `owner:<id>/` (medalion jest nową partią właściciela); 0 usuniętych testów, 3 nowe, 0 nowych `#[ignore]` | spełnione |
| 4c. Bramki zielone | Tabela TESTY niżej; jedna czerwień w `node --test` jest sprzed tematu (data) | spełnione |

### Czego nie da się zmierzyć albo nie zmierzyłem
- Natywne okno i Windows: NIE_ZMIERZONO (zakaz uruchamiania aplikacji, brak Windows).
- Procenty pikseli z `tabela.md`: nie odtworzone, bo narzędzia porównującego okno z web nie ma w repo. Ocena opiera się na obejrzanych obrazach i własnym renderze listy okna.
- CI (Windows, MSRV, `tauri-gpu3d.yml`): nie uruchomione.
- `bridge-contract-cjs`: nie uruchomiony (długi). `bridge_contract` silnika nie jest wymagany, bo `lib.rs` bez zmian.

## TESTY
Toolchain 1.100.1, pod blokadą cargo, w świeżym worktree.

| Bramka | Wynik |
| --- | --- |
| `cargo test --features gpu3d --lib` | 443 passed, 0 failed, 14 ignored |
| `cargo clippy --locked --all-targets -- -D warnings` (bez cechy i z `gpu3d`) | oba rc=0 |
| `cargo fmt --check`, `git diff --check c2de6edf82 HEAD` | rc=0 |
| `check-new-code-en.mjs --base c2de6edf82 --head HEAD` | 0 trafień |
| `typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate` | rc=0 |
| `node --test` (102 pliki) | 991 testów: 983 pass, 1 fail, 7 skipped |
| `node tools/bramki-przed-push.mjs --base c2de6edf82` | rc=0, szybkie bramki zielone |
| Próbne scalenie z wip `6ed99fdee8` (po ręcznym złączeniu importów), `REQUIRE_GPU=1` | 460 passed, 0 failed, 14 ignored; `npm run check` rc=0 |

- Jedyny fail: `src/i18n/perf-report-pl-en.test.mjs:68`. Wzorzec wymaga dwucyfrowego dnia, a dziś jest `1.01.2027`. Plik nie jest ruszany przez temat i ma ten sam wzorzec na wip.
- Próbne scalenia: z wip konflikt tylko w `src-tauri/src/gpu3d/scene.rs` (dwa sąsiednie `use`); z `claude-wip/d2-ladowanie`, `d2-kursor`, `d2-adapter-r6` bez konfliktów.

## Ustalenia do naprawy

1. Po scaleniu z obecnym wip (`6ed99fdee8`) strażnik `src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs` robi się czerwony.
   - Komunikat: `FAIL C3: L3 ODLOZONA, but src-tauri/src/gpu3d/scene.rs references "small_part_cutoff"`.
   - Przyczyna: `scene.rs` (`set_sign_lod`, linia 1369 na db7452aa1a) podpina `small_part_cutoff` w produkcji. Wpis L3 w `tools/repin-render3-scope.json:21` na wip (strażnik D1-RENDER3-SCOPE, dodany po bazie tematu) mówi, że ten port nie jest podpięty.
   - Pomiar: sam wip rc=0; scalone rc=1. Na samym db7452aa1a strażnik jest czerwony ze starego powodu (wcześniejsza wersja liczyła komentarze).
   - CI i `npm run check` go nie uruchamiają, więc nic samo tego nie zgłosi.
   - Poprawka: scalić wip (zostawić oba `use`: `siege_labels` przed `sign_list`). Zaktualizować wpis L3: odcięcie gwiazdek żetonu jest podpięte w oknie, `unit_batches_lod` i `city_batches_lod` nadal nie. W razie potrzeby poprawić przypadki `--self-test` w `verify-repin-render3-scope.mjs`. `node tools/verify-repin-render3-scope.mjs` i `--self-test` mają być zielone.
   - Oba pliki są poza allowlistą, więc orkiestrator musi je do niej dopisać. Nie obchodzić strażnika kopią wzoru ani zmianą nazwy. Podpięcie LOD jest zgodne z web (`main.ts:44291`), więc decyzja właściciela nie jest potrzebna.

## Uwagi bez wymogu poprawki w tym temacie
- Test `perf-report-pl-en.test.mjs:68` będzie czerwony w dniach 1-9 każdego miesiąca, także w CI. Osobne zadanie.
- Woda w oknie jest jaśniejsza niż w web (widoczne na zrzutach, przed i po tak samo). Do D1 (teren).
- `sync_signs` w każdej klatce zbiera klucze widocznych żetonów i eksportuje obwódki generałów, a klatka marszu eksportuje znaki wszystkich żetonów (niezmienione zostają tym samym `Arc`). Czasu CPU przy dużej liczbie jednostek nie mierzyłem.

BLOKADY: brak (ustalenie 1 wymaga rozszerzenia allowlisty przez orkiestratora).
RUNDY: 1/10.
NASTĘPNY KROK: Obrona naprawia ustalenie 1 (po dopisaniu dwóch plików do allowlisty), potem ponowna kontrola i integracja.
DEPLOY/PUSH: NIE WYKONANO.

Po pracy usunąłem własny worktree i `d2-99/.target`. Logi są w `/tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231/fc-r1/`.

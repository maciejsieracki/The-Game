# Obrona, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225
GOAL: Po marszu, który wyczerpał ruch, i po wyprodukowaniu jednostki okno 3D samo zaznacza właściwą armię i przenosi do niej kamerę dokładnie wtedy, gdy robi to web.

Gałąź jest scalona z wip 2f253ff38f (D2-52B+41, D3-42), a uruchomione bramki są zielone. Doszedł test szturmu, który otwiera się w trakcie marszu. `bridge_contract` jest zielony, choć dispatch zapowiadał czerwony.

## ODPOWIEDZI

1. PRZYJMUJĘ — wip scalony, obie strony zachowane, brakujący test dopisany; dowody niżej.

## ZMIANY/COMMIT

| Commit | Co |
|---|---|
| 078d5f6e65 | scalenie `--no-ff` 6634ddb48a z wip 2f253ff38f |
| 1415023986 | nowy test w `src-tauri/src/gpu3d/siege_tests.rs` |

Kod kończy się na 1415023986; ten raport jest osobnym commitem. Istniejących commitów nie przepisano.

Konflikty były dwa, oba w `src-tauri/src/gpu3d/runtime.rs`:
- importy: `canvas_of` jest (w. 24), `MarchPoint` nie wrócił (`git grep` w src-tauri i rust-port: 0 trafień);
- funkcje: `send_arrived` została (w. 1251). `panels_event` nie ma, bo wip ją usunął i wysyła panele wprost z `tick_frame`, po ruchu kamery bitwy (w. 1324-1329). To jest jej aktualna postać z wip.

## KOLEJNOŚĆ ZDARZEŃ W PĘTLI

| Sytuacja | Zdarzenia w jednym obiegu |
|---|---|
| Marsz dobiega końca | stan gry, dojście jednostki |
| Szturm otwiera się w trakcie marszu | panele bitwy, stan gry; bez dojścia |
| Szturm bez marszu | panele bitwy |

Panele idą przed stanem gry tak samo jak na wip; scalenie tego nie zmieniło. Trafiają do osobnego okna paneli, a stan i dojście do `main`.

## NOWY TEST

`a_storm_over_a_march_keeps_the_minimap_and_tells_no_arrival` (`siege_tests.rs:2929`): prawdziwy silnik, marsz rozkazany kliknięciem na mapie, prawdziwy szturm.
- Sam marsz: stan, potem dojście właściwej jednostki, raz.
- Szturm w trakcie marszu: dojścia nie ma ani przy otwarciu, ani po bitwie. `main` słyszy dwa razy o stanie (koniec drogi i wynik bitwy).
- Minimapa: ciąg stanów wysłanych do strony jest równy ciągowi ze szturmu bez marszu.

Okno testowe w `siege_tests.rs` wysyła teraz także dojście, jak `thread_main`, więc dotychczasowe testy bitew wykryłyby zbędne zdarzenie.

Mutacje, 2 z 2 czerwone (cofnięte przez kopię pliku):
- bez `set_marching(None)` przy otwartej bitwie: pojawia się `map3d://unit-arrived`;
- panele wysyłane po stanie gry: zmieniona kolejność.

## TESTY

Rust 1.100.1. Rust, KOD-EN i `bramki-przed-push` na 1415023986. Front mierzony tuż przed commitem scalenia, na tej samej treści plików frontu.

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 366 zielonych, 0 czerwonych, 11 pominiętych (`ignored`); w rundzie 2, przed scaleniem: 322 |
| clippy `--all-targets -D warnings` z `gpu3d` i bez | kod 0 |
| `cargo fmt --check`, `git diff --check` | kod 0 |
| rust-port/engine `cargo test --test bridge_contract` | 66 zielonych, 0 czerwonych |
| `node --test` (cały frontend-v2) | 803 zielone, 0 czerwonych, 1 pominięty; w rundzie 2: 781 |
| `tsc --noEmit`, `npm run check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate` | kod 0 |
| `check-new-code-en` od 479f0269ed i od wip | kod 0, 0 trafień, 2 ostrzeżenia (słowo z ID tematu) |
| `bramki-przed-push.mjs` | kod 0, 5 szybkich zielonych; długie i tylko-CI NIE URUCHOMIONO |
| `git merge-tree` z wip 2f253ff38f i 819244c75f | bez konfliktu |

**Usunięte testy.** Względem 6634ddb48a (runda 2): żaden. Względem wip brakuje tylko `only_a_march_of_the_same_unit_and_turn_focuses`, usuniętego w rundzie 2 razem z jego funkcją.

## BLOKADY

Brak. Pozycje BRAK ŹRÓDŁA z rundy 1 (D6) bez zmian.

## UWAGI

1. `bridge_contract`: zapowiedzianej czerwieni nie ma. Test na scalonym wip wymienia już sześć komend `save_slots` (`bridge_contract.rs:1722-1727`). `lib.rs` i `rust-port/` nie różnią się od 2f253ff38f, więc to stan wip, a nie skutek tego tematu.
2. W trakcie rundy lokalny wip przeszedł na 819244c75f (D4-33 i rejestry). Zmienia tylko `rust-port/engine` i dyspozycje. Sprawdziłem brak konfliktu; bramek na nim nie powtarzałem.
3. `siege_tests.rs` nie jest wymieniony z nazwy w allowliście. Zmieniłem go na podstawie dopisku rundy 3 („Brakujący test dopisz”); zmiana obejmuje tylko kod testów.
4. Błąd wykonania z mojej strony: pierwsze uruchomienie testów frontu ruszyło w głównym checkoucie `/home/user/The-Game`, bo plik ze zmiennymi środowiska jeszcze nie istniał. Poszło tam `node --test` bez listy plików. Trzy pliki w `gra/src` (`main.ts`, `ui/cityPanel.ts`, `data/wikiBundle.json`) mają datę zmiany z tego czasu, prawdopodobnie zapisały je na nowo te testy. `git status` jest tam czysty, więc treść się nie zmieniła. Wyniki tego uruchomienia odrzuciłem i powtórzyłem całość w worktree.
5. Po tym samym błędzie zostały dwa pliki logów: `/r3-node.log` (1 MB) i `/r3-x.log`. Zabezpieczenie środowiska zablokowało ich usunięcie; można je skasować ręcznie.
6. Natywne okno: NIE_ZMIERZONO (zakaz uruchamiania aplikacji).

RUNDY: 3/5
NASTĘPNY KROK: Evaluator, potem Final Control
DEPLOY/PUSH: NIE WYKONANO

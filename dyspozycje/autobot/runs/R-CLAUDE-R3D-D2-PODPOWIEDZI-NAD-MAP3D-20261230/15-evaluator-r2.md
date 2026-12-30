STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 2/10, rola: Evaluator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniony commit: `986e65b12be587ff22785fb374a3b403045d269f`. Kodu nie zmieniałem i nie commitowałem.

Zakres liczony względem bazy z dispatchu (`84bef022`) obejmuje scalony wip (318 plików), więc zakres tematu liczyłem od scalonego wip `aa0c21526c`: 27 plików, wszystkie w allowliście (rejestr testdata dopisany dispatchem). `scene.rs`, renderer, `rust-port/engine/src`, `.github/`, `gra/` bez zmian tematu. `git show --remerge-diff 90485118ac`: jedynie rozwiązanie konfliktu w `page.ts` (obie strony) i pięć pól `Panels` w teście `mod.rs`. Usuniętych asercji, testów ani `#[ignore]` w diffie tematu nie ma.

Trzy zarzuty Final Control r1 są załatwione (scalenie, pola `Panels`, napisy pauzy).

## Ustalenie do poprawy

1. `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230/tabela-podpowiedzi.md:3`: zdanie „Okno `main` też nie ma odpowiednika `#civ-hint-toast` (grep po `frontend-v2/src`)" jest fałszywe. `src-tauri/frontend-v2/src/controller/hintToast.ts` (`TOAST_ID = 'civ-hint-toast'`, `showHintMessage`) jest w bazie `84bef02256` i na ocenianym commicie, a `battlePanels/mapHint.ts` ma identyczną tablicę `STYLE` (porównane `diff`). Dispatch (NAJPIERW) wprost prosił o odnotowanie komunikatu, który już istnieje w oknie `main`. Oczekiwana poprawka: zastąpić zdanie prawdziwym, np. „Okno `main` ma już `#civ-hint-toast` (`frontend-v2/src/controller/hintToast.ts`, z D2-SZTURM-PRZYCISK); pokazuje komunikaty szturmu, panelu miasta i listy dyplomacji, żadnego z przypadków tej tabeli. `battlePanels/mapHint.ts` to drugi egzemplarz w oknie nad mapą." Opcjonalnie (nie wymagam): eksportować `STYLE` z `hintToast.ts` i użyć go w `mapHint.ts`.

Zachowanie gry jest zgodne z kryteriami; ustalenie dotyczy tylko wytworu z kryterium 1.

## Kryteria końca (pomiar na 986e65b12b)

| # | Wynik | Sprawdzenie |
|---|---|---|
| 1 tabela | PRAWDA z błędem w nagłówku (ustalenie 1) | Porównałem z handlerem `mouseup`, `planMarchTo`, odcinkiem marszu i listą `showHintMessage(` z pinu; teksty powodów z `cities.ts` i `first-player-city.ts` zgodne. Pominiętej gałęzi „sam komunikat" z kliknięcia nie znalazłem (znana uwaga A z Final Control r1 o `tryFoundPlayerCityAt`). Marsz przy zerowym ruchu: silnik daje `PlannedWithoutSegment` bez statusu „Marsz przerwany", więc port milczy jak web. |
| 2 teksty PL / EN | PRAWDA | `gen-map-hint.cjs` uruchomiony ponownie: `cmp` z `map-hint.json` zgodny. |
| 3 widoczność, mysz, fokus, czas, zastępowanie | PRAWDA w zakresie mierzalnym | Mutacje strony czerwienią (niżej). Natywne okno: NIE_ZMIERZONO. |
| 4 zrzuty | PRAWDA | `zrzuty.mjs` uruchomiony na ocenianym commicie (strona ma już warstwę bitwy), wyjście poza repo: 1280x800 i 640x480, `identicalPixels: true` 4/4; `pomiar.json` i 4 PNG bajtowo identyczne z zatwierdzonymi. |
| 5 test przez pętlę i silnik, bramki | PRAWDA | Mutacje Rust czerwienią (niżej); bramki zielone. |

Dodatkowa sonda w Chromium (prawdziwy `page.ts`): bitwa oblężnicza w pauzie z panelami, liczbą strat i kartą jednostki, potem stan, jaki daje `hint.rs` po bitwie (klucze `null` i komunikat). Zrzut jest identyczny piksel w piksel z samym komunikatem na świeżej stronie. Odwrotnie (komunikat, potem bitwa): identyczny z samą bitwą.

## Czerwienienie po cofnięciu (moje mutacje, cofnięte przez kopię pliku)

| Mutacja | Wynik |
|---|---|
| `battleLayer.ts` bez poprawki r2 | `src/battlePanels/*.test.mjs`: 34 pass, 2 fail (z poprawką 36/0) |
| `page.ts` nie zgłasza prostokąta komunikatu | 3 fail |
| `page.ts` bez `hint.update` | 6 fail |
| `mapHint.ts` bez sprawdzenia `id` | 1 fail |
| `mapHint.ts` `pointer-events:auto` | 3 fail |
| domknięcie `show_hint` w `ways_to_windows` nic nie robi | 1 fail (`a_refused_click_reaches_…`); filtr `map_click hint windows` nie obejmował drugiego testu z obrony r1 |
| `send_to_main` nie pokazuje komunikatu | 6 fail |
| brak komunikatu z odmowy silnika | 3 fail |
| brak komunikatu marszu bez ruchu | 1 fail |

## TESTY (własny świeży worktree, Rust 1.100.1, cargo pod wspólną blokadą)

- `cargo test --locked --features gpu3d --lib`: 406 passed, 0 failed, 13 ignored.
- `cargo clippy --locked --all-targets -- -D warnings` z cechą `gpu3d` i bez: kod 0. `cargo fmt --check`: kod 0.
- `git diff --check aa0c21526c HEAD` i `84bef02256 HEAD`: kod 0.
- frontend-v2: `typecheck`, `check`, `harness:i18n`, `typecheck:harness`, `harness:i18n:mutate`: kod 0. `node --test` (jawna lista 90 plików): 871, 865 pass, 0 fail, 6 skip.
- `rust-port/i18n`, `cargo test --locked --all-targets`: 6 passed.
- `check-new-code-en.mjs` z bazą `84bef022` i `aa0c21526c`: 0 trafień, kod 0 (10 ostrzeżeń nieblokujących).
- `node tools/bramki-przed-push.mjs --base aa0c21526c`: kod 0, szybkie bramki zielone; długich i tylko-CI nie uruchamia.
- Nie uruchamiałem: `gpu3d-filtr.mjs` z `REQUIRE_GPU=1` (zamiast niego pełny `--lib`), `bridge_contract` (temat nie zmienia `lib.rs`).

## Próbne scalenie z aktualnym wip

`origin/rust-port-wip/civ3-claude-20261220` przesunął się po rundzie Operatora na `62a2ddbdfd` (zmienia m.in. `runtime.rs` i `lib.rs`). `git merge-tree` z ocenianym commitem: czyste. Na drzewie scalonym (tymczasowy commit bez gałęzi): `cargo test --features gpu3d --lib -- map_click hint windows window_over` 47 passed, 0 failed, 1 ignored (kompiluje się cały cel testów); `tsc` 0; testy `battlePanels` 36/36. Pełnych bramek na drzewie scalonym nie uruchamiałem.

## Uwagi

- Natywne okno, Windows, brak fokusu i przepuszczanie myszy w prawdziwym oknie: NIE_ZMIERZONO (zakaz uruchamiania aplikacji natywnej).
- Trzy linie łączące z działającą aplikacją w `create_and_spawn` sprawdza asercja na tekst źródła (ujawnione w obronie r1).

BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Obrona (ustalenie 1, poprawka w raporcie tematu), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.

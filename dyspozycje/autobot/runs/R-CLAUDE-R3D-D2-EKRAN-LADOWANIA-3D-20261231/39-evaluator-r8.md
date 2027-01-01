STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania, a nie puste albo śmieciowe okno.

ZMIANY/COMMIT: oceniany b3d343eef92f69dbe28165689585f248c5aa4019 (claude-wip/d2-ladowanie), baza 0b7ffe755f8a45d4764771370e66576fc09bcab4 (merge-base zgodny). Evaluator nie zmieniał kodu i nie commitował.

## Zakres
- Wszystkie ścieżki w diffie 0b7ffe755f..HEAD mieszczą się w allowliście. Brak rust-port/, gra/, .github/, scene.rs, siege_tests.rs. lib.rs bez zmian.
- W plikach *.test.mjs nie usunięto żadnej linii.
- Runda 8 (faa286cada..HEAD) zmienia saveKeys.ts, main.ts, main.saveKeys.test.mjs, tabela.md i raporty. Rust, Cargo.toml i Cargo.lock bez zmian.

## Ustalenie Final Control rundy 7 (etykieta zapisu)
- Web (pin 07d2fbd72): `gra/src/main.ts` `loadGameFromSlot` liczy `saved.meta?.label || slotId` i podaje je jako `saveLabel`; `ui/mapLoadingOverlay.ts` pokazuje wtedy «etykietę».
- Port: `controller/saveKeys.ts` `loadSlot` → `showLoaded(outcome, label)` → `beginMap3dBoard('load', …, saveLabel)`. Zgodne z web. Przycisk bez slotu zostaje z rozmiarem.
- Lista autozapisów w powłoce jest zawsze pusta (`save_slots.rs`), więc szukanie etykiety tylko w `slots` nie gubi żadnego wpisu.
- Mutacje na main.saveKeys + main.map3dBoard (bez mutacji 36/36; pliki przywracane z kopii):

| Mutacja | pass / fail |
|---|---|
| brak `saveLabel` w opcjach planszy | 35 / 1 |
| `showLoaded(outcome)` bez etykiety w main.ts | 35 / 1 |
| `beginMap3dBoard('load', …)` bez etykiety | 35 / 1 |
| pusta etykieta w saveKeys.ts | 35 / 1 |
| `meta?.label ?? ""` (bez identyfikatora slotu) | 35 / 1 |

## Kryteria końca i dopiski
| Kryterium | Pomiar | Wynik |
|---|---|---|
| K1 tabela | tabela.md ma wiersze ze statusami, w tym nowy 5a | spełnione |
| K2 test przez prawdziwy main.ts | bez `reportMap3dBoard(true)` 2 fail; bez `reportMap3dBoard(false)` 2 fail; bez startu przy nowej grze 8 fail; bez startu przy wczytaniu 3 fail; bez zdjęcia po pierwszej klatce 8 fail | spełnione |
| R3 pętla okna | `first_frame_hook_is_called_from_the_render_loop` przechodzi; to kontrakt tekstowy, pętla GPU nie jest wykonywana (Rust bez zmian od r7, mutacji nie powtarzałem; FC r7 ją zmierzył) | spełnione w zakresie kontraktu |
| R3 nakładka map3d usunięta | `civ-map-load` w public/map3d/index.html: 0 | spełnione |
| R3 teksty Fluent PL i EN | `mlo-load-title`, `mlo-save-label` w obu językach; harness:i18n i mutate rc=0 | spełnione |
| R5 kolejność i fokus | testy `board_order::*` i `window_events_go_through_the_board_order` w zestawie 455 pass | spełnione dla decyzji i miejsc wywołań |
| K3 testy i bramki | niżej; jedyna czerwień spoza tematu | spełnione z uwagą 1 |

NIE_ZMIERZONO: widoczność, kolejność i fokus okien natywnych (Windows, Linux), zachowanie przy minimalizacji.

TESTY:
- node --test na wszystkich *.test.mjs: 989 testów, 981 pass, 1 fail, 7 skip. Czerwony: `src/i18n/perf-report-pl-en.test.mjs` „PL: header, pl-PL date and build stamp”. Z `TZ=Etc/GMT+12` plik daje 4/4; `src/i18n/` bez zmian względem bazy.
- typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate: rc=0.
- cargo 1.100.1: test --features gpu3d --lib 455 pass, 0 fail, 14 ignored; clippy -D warnings z cechą i bez: rc=0; fmt --check: rc=0. Katalog target usunięty.
- git diff --check: rc=0. check-new-code-en --base 0b7ffe755f --head HEAD: 0 trafień, rc=0.
- bramki-przed-push --base 0b7ffe755f: rc=0, szybkie zielone; długie i tylko-CI nie uruchomione.
- bridge_contract: nie dotyczy (lib.rs bez zmian).
- Liczby zgadzają się z raportem Operatora r8.

## Uwagi (bez wymaganej poprawki w tym temacie)
1. Test daty w `perf-report-pl-en.test.mjs` czerwienieje w dniach 1-9 miesiąca, także w CI. Poza zakresem tematu; wymaga osobnego zgłoszenia, bo może zablokować integrację.
2. `37-final-control-r7.md` leży w worktree tematu niezatwierdzony; orkiestrator powinien go dodać razem z tym raportem.
3. `tabela.md`, wiersz 4, podaje nieaktualny numer linii `main.ts:606` (wywołanie jest dziś około linii 806).

BLOKADY: brak.
RUNDY: 8/10
NASTĘPNY KROK: Final Control rundy 8.
DEPLOY/PUSH: NIE WYKONANO

# 34 Operator, runda 7/10: scalenie z wip (partia 7)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231 (D2-17)
GOAL: od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania; w tej rundzie wyłącznie scalenie wip 0b7ffe755f8a45d4764771370e66576fc09bcab4.

## ZMIANY/COMMIT

Commit scalenia: 70c2628dd99c8b5bc5eb3db5635d6c03befb6845 (`git merge --no-ff`, bez rebase; rodzice 018155ac42 i 0b7ffe755f). Raport jest w osobnym, następnym commicie.

- Jedyny konflikt: `src-tauri/src/gpu3d/mod.rs`. Zachowane obie strony:
  - z tematu: `first_frame_payload`, `notify_first_frame`;
  - z wip: `ShowHint`, `ToWindows`, `ways_to_windows` (komunikat kliknięcia i panele bitwy w oknie nad mapą).
- `git show --remerge-diff`: rozwiązanie to tylko usunięcie znaczników oraz dodanie klamry zamykającej `notify_first_frame` i pustej linii.
- `main.ts`, `runtime.rs` i pozostałe pliki scaliły się same. Innych zmian i dopasowań nie było.

## TESTY (na commicie scalenia 70c2628dd9)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1) | 455 passed, 0 failed, 14 ignored |
| clippy `--features gpu3d --lib --tests`, `--no-default-features --lib`, `--lib` (-D warnings) | 0 / 0 / 0 |
| `cargo fmt --check`, `git diff --check` | 0 |
| rust-port/engine `cargo test --test bridge_contract` | 0 |
| `node --test` (wszystkie 102 śledzone `*.test.mjs` frontend-v2, jawna lista) | 988 testów: 981 pass, 0 fail, 7 skipped |
| typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate, test:i18n | 0 |
| check-new-code-en `--base 0b7ffe755f --head 70c2628dd9` | 0 trafień (2 dopuszczone) |
| `bramki-przed-push.mjs --base 0b7ffe755f` | kod 0, szybkie bramki zielone |

Czerwień bazy z rundy 6 (`locale-format.test.mjs`, `perfReport.ts`) po scaleniu już nie występuje.

NIE URUCHOMIONO: `tests/bridge_contract.cjs` (bramka długa), harness mapa-duza i harness:newgame (Chromium), MSRV i Windows; robi je CI. Mutacji w tej rundzie nie powtarzano (kod tematu poza klamrą bez zmian).

NIE_ZMIERZONO: natywny z-order, fokus i widoczność planszy (Windows i Linux), także razem z nowym oknem komunikatu i paneli nad mapą z wip.

## UWAGI

- Uwaga a z Final Control rundy 6 (nieaktualne komentarze „payload: none” w `mod.rs` i „no payload” w `mapView.ts`) pozostaje: dopisek rundy 7 zakazuje zmian poza scaleniem.
- Próbne scalenie z `claude-wip/d2-gen-ekran` (poz. 33, `git merge-tree`): konflikty w `frontend-v2/src/main.ts` i w 5 plikach pod `frontend-v2/tools/` (`dom-harness/expected-newgame-diffs.json`, `dom-harness/expected-repin-ui3b-diffs.json`, `dom-harness/run-newgame-rust-path.mjs`, `repin-ui3-manifest.json`, `verify-repin-ui3-copies.test.mjs`). Do uwzględnienia przy integracji poz. 33.

## BLOKADY

Brak.

## RUNDY

7/10.

## NASTĘPNY KROK

Evaluator, Final Control, potem integracja orkiestratora.

## DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 2/10, rola: Obrona
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — zdanie było fałszywe. `git grep -n "showHintMessage\|civ-hint-toast" 84bef02256 -- src` (w `frontend-v2`) pokazuje w bazie `controller/hintToast.ts:6` (`const TOAST_ID = 'civ-hint-toast';`) i `:20` (`export function showHintMessage`). `diff` tablic `STYLE` z `hintToast.ts` i `battlePanels/mapHint.ts`: identyczne. Wywołania w `controller/` mają klucze `storm-*`, `city-panel-*`, `dlist-*` i wynik `refusal(..)` szturmu; kluczy `mh-*` w `controller/` i `main.ts` nie ma. Poprawka w `tabela-podpowiedzi.md:3`: „Okno `main` ma już w bazie `#civ-hint-toast` (`frontend-v2/src/controller/hintToast.ts`, z D2-SZTURM-PRZYCISK); pokazuje komunikaty szturmu, panelu miasta i listy dyplomacji, żadnego z przypadków tej tabeli. `frontend-v2/src/battlePanels/mapHint.ts` to drugi egzemplarz, w oknie nad mapą.” Opcjonalnego wspólnego `STYLE` nie robię: Evaluator go nie wymaga, a zarzut dotyczy tylko opisu.

## ZMIANY/COMMIT

Gałąź `claude-wip/d2-podpowiedzi`, początek `986e65b12b`.

- `2efb04321e`: poprawione jedno zdanie w `tabela-podpowiedzi.md`, dołączony `15-evaluator-r2.md` (bez zmian treści).
- Ten raport jest osobnym commitem nad powyższym.

Kodu nie zmieniałem.

## TESTY (na `2efb04321e`)

- `git diff --check 84bef02256 HEAD`: kod 0.
- `check-new-code-en.mjs --base 84bef022… --head HEAD`: 0 trafień, 10 ostrzeżeń nieblokujących, kod 0.
- `node tools/bramki-przed-push.mjs` (pod blokadą cargo, Rust 1.100.1): kod 0; zielone `git-diff-check`, `i18n-kod-en`, `frontend-v2-szybkie`, `frontend-v2-newgame-rust-path`, `frontend-ci-sciezki-testy`, `testdata-gen-testy`. Długich i tylko-CI narzędzie nie uruchamia.
- `cargo test`, clippy, `cargo fmt`, pełnego `node --test` i mutacji nie powtarzałem: zmiana jest tylko w raportach, więc obowiązują pomiary Evaluatora r2 na `986e65b12b` (`--lib` 406/0/13; `node --test` 865 pass, 0 fail, 6 skip).
- Próbne scalenie z `origin/rust-port-wip/civ3-claude-20261220` (`33664228b2`), `git merge-tree` przed tym commitem: czyste.

## Ograniczenia

Natywne okno, Windows, brak fokusu i przepuszczanie myszy: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 2/10.
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO.

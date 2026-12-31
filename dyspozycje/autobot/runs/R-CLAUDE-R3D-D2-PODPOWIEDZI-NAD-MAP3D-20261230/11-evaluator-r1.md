STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-PODPOWIEDZI-NAD-MAP3D-20261230 (D2-70), runda 1/10, rola: Evaluator
GOAL: po odrzuconym kliknięciu w oknie 3D gracz widzi nad mapą ten sam komunikat, w tym samym miejscu, wyglądzie i czasie co w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniony commit: `fb9c5491916563a6729b4b8cec7d53d9e0f153a6` (kod `d401bf7c29`, nad nim raport Operatora), baza `84bef02256986285d7963ea759a5a1bac8b1e146`. Kodu nie zmieniałem i nie commitowałem.

Zakres diffu: 22 pliki, wszystkie w allowliście. `scene.rs`, renderer, `rust-port/engine/src`, `.github/`, `gra/` nietknięte. W diffie `map_click.rs` nie usunięto żadnego testu. Dwa nowe wpisy `gory` w `i18n-visible-text.allow.json` to identyfikatory terenu; uzasadnienie przyjmuję.

## Ustalenie do poprawy

1. `src-tauri/src/gpu3d/mod.rs:391-397` (domknięcie `show_hint` w `create_and_spawn`): jedyne miejsce, które łączy komunikat z ekranem, nie ma żadnego testu. Mutacja (domknięcie nic nie robi: bez `hint_overlay.hint` i `panel_window::update`) daje `cargo test --features gpu3d --lib`: **389 passed, 0 failed**. Gracz nie widzi wtedy żadnego komunikatu, a bramki są zielone. Testy pętli kończą się na zastępczym `test_show_hint`, a `page.hint.test.mjs` sam buduje stan strony. To luka w kryterium 5 i w regule przeciw samooszukiwaniu z dispatchu. Oczekiwana poprawka: test, który czerwienieje po tej mutacji. Najlepiej wydzielić z `mod.rs` funkcję „komunikat → `Overlay` → aktualizacja okna” z wstrzykiwanym odbiorcą stanu i sprawdzić ją razem ze ścieżką `BattlePanels`. Minimum: asercja na treść `create_and_spawn` jak w istniejącym `a_failed_render_thread_ends_the_3d_view_of_the_session` (`mod.rs:~1109`).

## Kryteria końca

| # | Wynik | Sprawdzenie |
|---|---|---|
| 1 tabela | PRAWDA | Porównałem z handlerem `mouseup`, `planMarchTo`, `executeMarchSegmentForUnit`, `resolveEnemyCityClick`, `canFoundCity` na pinie. Pominiętej gałęzi „sam komunikat” z kliknięcia nie znalazłem. |
| 2 teksty PL / EN | PRAWDA | `gen-map-hint.cjs` uruchomiony ponownie daje identyczny `map-hint.json`; czasy zgodne z przeczytanymi wywołaniami. |
| 3 widoczność, mysz, fokus, czas, zastępowanie | PRAWDA w testach; natywnie NIE_ZMIERZONO | Mutacje strony powtórzone: bez `report()` po czasie 1 czerwony, bez sprawdzenia `id` 1 czerwony, bez `hint.update` 5 czerwonych. `take_change` w `battle_panels.rs` nie wysyła nic poza bitwą, więc nie kasuje komunikatu co klatkę. |
| 4 zrzuty | PRAWDA | 4 pary w dwóch rozmiarach, obejrzana 640x480 długi. Jednolite tło, po stronie weba wycięty kod toastu (ujawnione w raporcie Operatora). |
| 5 test przez pętlę i silnik, bramki | CZĘŚCIOWO | Test idzie przez `handle_cmd`, prawdziwy silnik i `send_to_main`, ale kończy się przed `mod.rs` (ustalenie 1). Bramki zielone. |

## TESTY (własny świeży worktree, `RUSTUP_TOOLCHAIN=1.100.1`)

- `cargo test --features gpu3d --lib`: 389 passed, 0 failed, 11 ignored.
- `cargo clippy --all-targets -- -D warnings` z cechą `gpu3d` i bez: czyste. `cargo fmt --check`: czyste. `git diff --check`: czyste.
- `rust-port/i18n`, `cargo test --locked --all-targets`: 6 passed.
- `node --test` (`src/**`): 560, 559 pass, 1 skip. `tools/*.test.mjs`: 207, 203 pass, 4 skip.
- `npm run typecheck`, `typecheck:harness`, `check`, `harness:i18n`, `harness:i18n:mutate`: kod 0.
- `check-new-code-en.mjs --base 84bef022… --head HEAD`: 0 trafień, 10 ostrzeżeń, kod 0.
- `node tools/bramki-przed-push.mjs --base 84bef022…`: kod 0 (szybkie bramki zielone; długich i tylko-CI nie uruchamia). `bridge_contract` NIE URUCHOMIONO (`lib.rs` bez zmian).
- Próbne scalenia (`git merge-tree`): `claude-wip/d2-pixelratio` czyste; `origin/rust-port-wip/claude-d2-warstwa-c-fc` (`a9618b9a04`) i `origin/rust-port-wip/civ3-claude-20261220` (`5577c10768`): konflikt tylko w `battlePanels/page.ts`. `claude-wip/d2-esc-nakladki` lokalnie już nie istnieje. Proponowanego przez Operatora rozwiązania konfliktu nie odtwarzałem.

## Uwagi nieblokujące

- `map_click.rs`, `refusal_outside_start`: `session_generated_map` działa na wątku renderu pod blokadą silnika. W nowej grze mapa jest w pamięci podręcznej (`FAITHFUL_MAP_CACHE`), pomiar w teście: 0,4 ms. Przy zimnej pamięci generowanie mapy „Standardowy” w release trwało u mnie 13,0 s („Malenki” 0,7 s). Z analizy kodu (NIE_ZMIERZONO w grze) zimna pamięć występuje po wczytaniu w nowym procesie zapisu sprzed pierwszego miasta: pierwszy klik poza kręgiem zatrzyma wtedy okno. Samo zakładanie miasta płaci ten koszt już w bazie, więc to przesunięcie istniejącego postoju, nie nowy koszt na sesję. Warto to dopisać do uwagi 5 Operatora.
- `hint.rs`, `of_march_stop`: nieznany powód z silnika trafia w „brak punktów ruchu”. Dziś nieosiągalne (wszystkie porażki marszu mają znany `detail`).
- Natywne okno, Windows, brak fokusu i przepuszczanie myszy: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Obrona (ustalenie 1), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO.

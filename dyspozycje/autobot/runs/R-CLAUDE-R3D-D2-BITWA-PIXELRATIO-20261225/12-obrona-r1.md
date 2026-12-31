# Raport Obrony, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-PIXELRATIO-20261225 (D2-92 i D2-23)
GOAL: Bitwa w oknie 3D jest rysowana w rozdzielczości wynikającej ze skali ekranu, takiej samej niezależnie od oddalenia mapy, jak w web.

Jedyny zarzut Evaluatora przyjęty i naprawiony: test wykrywa teraz limit pixel ratio dodany do bitwy. Kod gry się nie zmienił.

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ. Web nie ma limitu w bitwie (`battleScene.ts:3414` @ `07d2fbd72`: `this.renderer.setPixelRatio(window.devicePixelRatio);`), a test tego nie pilnował. Poprawka w `src-tauri/src/gpu3d/resize_leak_tests.rs:687-689`: `for scale in [1.0, 1.5, 2.0, 3.0_f64]` i `let near = scale.min(2.0);`. Mapa blisko ma oczekiwane `near`, bitwa nadal `scale`. Dowód:
   - mutacja `device_pixel_ratio.min(2.0)` w `BattleOverlay::pixel_ratio` (`battle.rs:365`): test czerwony tylko przy skali 3, bitwa 160x96 zamiast 240x144, mapa blisko i daleko;
   - kod bez mutacji: test zielony, bitwa 240x144, mapa 160x96 blisko i 60x36 daleko.

## ZMIANY/COMMIT

Commit testu i tabeli: 39810de385f1cf65b7884b08f24638ef7c809b8b; ten raport w następnym commicie. Baza rundy: df47c49bce.

- `resize_leak_tests.rs`: skala 3 w teście i jedno zdanie w jego komentarzu. Oczekiwania dla skali 1, 1,5 i 2 bez zmian.
- `tabela-pixelratio.md`: sześć wierszy dla skali 3. Kolumna „port przed” ma tam „nie mierzono”, bo kodu bazy przy tej skali nie uruchamiałem.

## TESTY (Rust 1.100.1)

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 324 zielone, 0 czerwonych, 12 pominiętych |
| clippy `--all-targets -D warnings`, z gpu3d i bez | kod 0, kod 0 |
| `cargo fmt --check`, `git diff --check` | czyste |
| `check-new-code-en.mjs` od bazy tematu | 0 trafień, kod 0 |
| `bramki-przed-push.mjs` | kod 0, w tym `bridge-contract-engine`; długich i tylko-CI nie uruchamia |

Mutacja cofnięta z kopii pliku; `battle.rs` nie ma różnic względem commita. `.target` usunięty.

## UWAGI

- `11-evaluator-r1.md` leży w worktree niezatwierdzony; to raport Evaluatora, nie dodawałem go do commita.
- Próbnych scaleń nie powtarzałem; obowiązują wyniki Evaluatora.
- NIE_ZMIERZONO, jak wcześniej: prawdziwy ekran o skali większej niż 1, przenoszenie okna między monitorami, natywna aplikacja.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

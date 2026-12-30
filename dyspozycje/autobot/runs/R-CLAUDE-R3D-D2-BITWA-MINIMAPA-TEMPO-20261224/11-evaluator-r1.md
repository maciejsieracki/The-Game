# 11-evaluator-r1: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-MINIMAPA-TEMPO-20261224 (D2-52 węzeł B, D2-41)
GOAL: w trakcie szturmu gracz widzi w oknie 3D minimapę bitwy z rzędem Tempo jak w web; klik i przeciągnięcie na minimapie przesuwają kamerę bitwy, a przyciski pauzują i zmieniają prędkość.

Nie znalazłem wady do naprawy w zakresie tematu. Obrona nie jest potrzebna. Samej gry nie uruchamiałem (zakaz), Windows jest niesprawdzony.

## ZMIANY/COMMIT

Oceniony commit: `0cb15c986d` (kod w `dea5bbd18a`), baza `79490b82b`. Zmian w kodzie i commitów nie robiłem.

Zakres: 33 pliki, wszystkie z allowlisty. `lib.rs`, `capabilities/`, `gra/`, `rust-port/`, `scene.rs`, `battle.rs`, `input.js` i `.github/` bez zmian. Przeczytałem cały diff kodu produkcyjnego i testów.

## KRYTERIA (własny pomiar w świeżym worktree)

| Kryterium | Ocena | Dowód |
|---|---|---|
| 1. Tabela | PRAWDA | Porównałem z pinem i z diffem; sprawdzone wyrywkowo odnośniki (24 w porcie, 12 w web) trafiają. AUTO wyłączone i opisane w podpowiedzi. |
| 2. Wygląd, położenie, DPI | PRAWDA | Chromium: 126/126 stanów zgodnych z panelem pinu, 0 różnic. `ui/battleMinimap.ts` różni się od pinu tylko komentarzem. |
| 3. Kamera | PRAWDA | Dane testu odtworzone od zera (szturm w Rust, potem generator z kodem pinu): plik identyczny co do bajtu. Brak ograniczenia celu zgodny z pinem. |
| 4. Tempo | PRAWDA | Pauza woła tę samą funkcję co klawisz P; prędkość idzie jedną kolejką z V do jednej komendy silnika. Test porównuje silnik, zegar i przyciski. |
| 5. Mysz i klawisze | PRAWDA na X11, NIE_ZMIERZONO na Windows | Własna próba okien pod Xvfb: te same trafienia co u Operatora. Uwaga 1. |
| 6. Bezpieczeństwo | PRAWDA | Własna próba ze strony paneli: 8 odmów, przyjęta tylko dozwolona pauza. Lista wejść zamknięta, numer bitwy i pole sprawdzane w Rust. |
| 7. Dane, koszt, zniknięcie | PRAWDA | Test pilnuje najwyżej jednego stanu na klatkę i braku powtórzeń; po końcu, nowej grze i przerwaniu wejście jest odrzucane. |
| 8. Testy i mutacje | PRAWDA | Dwie własne mutacje czerwone: odwrócony znak przeciągania w osi z oraz usunięte `use_panels`. |
| 9. Bramki | PRAWDA | Niżej. Żaden test nie usunięty ani osłabiony. |

## TESTY

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` (1.100.1, bez filtra) | 293 zielone, 0 czerwonych, 9 pominiętych |
| clippy `--all-targets -D warnings` z `gpu3d` i bez | 0 i 0 |
| `cargo fmt --check` | 0 |
| `node --test` (jawna lista) | 740 zielonych, 1 pominięty |
| `tsc --noEmit`, `npm run check`, `typecheck:harness`, `vite build` poza repo | 0 |
| `harness:i18n`, `harness:i18n:mutate` | 0 i 0 |
| `check-new-code-en` | 0 trafień; 6 ostrzeżeń, wszystkie z samego ID tematu |
| `git diff --check` | czysto |
| `tools/bramki-przed-push.mjs` | kod 0, trzy szybkie bramki zielone; długie i tylko-CI nie uruchomione |
| Próba okien (`proba/`, zbudowana od nowa) | zgodna z dziennikiem Operatora; różni się tylko liczba zdarzeń ruchu i szum fokusu na starcie |

Koszt okna w mojej próbie: wysłanie 46 us (mediana), p99 2,7 ms, najdłużej 9,9 ms. Aplikacja ze stroną zużywa ok. 72% jednego rdzenia przy ciągłych zmianach i ok. 10% bez zmian. To ten sam rząd wielkości co w raporcie Operatora. Kosztu w wątku renderera (`perf_battle_panels`) nie mierzyłem ponownie.

Próbne scalenie potwierdzone: `claude-wip/d2-mapa-ui` daje konflikt tylko w `siege_tests.rs`, `f1ae6b0abe` (mysz-przewijanie) żadnego.

## UWAGI (bez Obrony)

1. **Windows: bierne panele „mur” i „siły” zabiorą klik.** Region okna w `panel_window.rs` (`apply_shape` dla Windows) obejmuje wszystkie panele, gdy choć jeden bierze mysz. Operator to ujawnił. W web i na X11 klik przechodzi do pola bitwy. Tu nie da się tego zmierzyć, więc wymaga sprawdzenia na prawdziwym Windows i osobnej pozycji.
2. **DPI 2 i fokus.** W dzienniku Operatora przy DPI 2 klik w minimapę odbiera fokus oknu `map3d`, a raport tego nie wyjaśnia. Sprawdziłem: to skutek próby, która w tym wariancie nie ustawia fokusu (X11 miał `PointerRoot`). Po jawnym ustawieniu fokusu zostaje on w `map3d` po kliku i po przeciągnięciu, a klawisz V działa.
3. **V i przycisk ± w tej samej klatce:** port liczy najpierw V. Różnica od web tylko na krańcu drabiny. Ujawnione, bez znaczenia w grze.
4. **Stopka commitów `dea5bbd18a` i `0cb15c986d`** zawiera nazwę modelu, wbrew dispatchowi. Operator wyjaśnił, że wynika to z ustawień sesji. Decyzja należy do orkiestratora.

BLOKADY: brak. Kompilacja Windows NIESPRAWDZONA; sprawdzi ją `tauri-windows-check.yml`, krok `cargo check --locked --features gpu3d`.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

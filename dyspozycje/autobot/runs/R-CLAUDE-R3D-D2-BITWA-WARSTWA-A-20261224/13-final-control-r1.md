# FINAL CONTROL r1: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224
GOAL: w trakcie szturmu gracz widzi nad oknem 3D panele „mur” i „siły” takie jak w web, a klawisze i mysz poza nimi nadal sterują bitwą.
ZMIANY/COMMIT: oceniany stan `aa1b69503f9025c898dca8f65bb03679eff5923a`; Final Control nie zmienił kodu i nie commitował. Merge-base z bazą = `7559aa25dfb92596f373c56fb3b62827a83e8727`. 41 plików, wszystkie z allowlisty; brak zmian w `gra/`, `rust-port/`, `.github/`, `main.ts`, `scene.rs`, `battle.rs`, `input.js`.

## Zarzuty

1. **ODDAL (wada była, jest już naprawiona).** `npm run harness:i18n` na `aa1b69503f` i na czystym worktree bazy daje `WYNIK: FAIL (7)` z tymi samymi siedmioma pozycjami. `10-operator-r1.md:51` wymienia wszystkie siedem. Wniosek „czerwone już na bazie” jest prawdziwy.
2. **ODDAL (wada była, jest już naprawiona).** `siege_tests.rs:2166` brzmi „Two real storms”; `panel_storms()` zwraca tablicę o długości 2, a `battle-panels.json` ma sceny `ram` i `both`. `cargo fmt --check` i `git diff --check` czyste.

## Kryteria końca (świeży worktree na aa1b69503f)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela warstwy: pola i zdarzenia | Odczyt `tabela-warstwa.md`: część a (pola → wzór web → źródło → stan) i b (zdarzenia → zachowanie → sposób sprawdzenia, z oznaczeniem K/NZ, gdy nie zmierzono). Porównanie z pinem `battleScene.ts` :866-869, :3480-3487, :4125-4133, :7325-7335, :7545-7564, :7640-7647, :7757-7760, :7833-7886, :13846-13870: wzory i momenty odświeżania zgodne | spełnione |
| 2. Życie okna | Ponowna próba pod Xvfb (`zbuduj.sh`, `pomiar.sh`): przed bitwą okna nie ma; potem `transient_for=map3d`, `wmhints.input=0`, fokus zostaje w `map3d`; znika przy końcu bitwy, ukryciu i minimalizacji `map3d`; po zamknięciu `main` proces kończy się. `the_panels_live_as_long_as_the_fight` i `the_end_of_the_loop_takes_the_panels_away` zielone. Widok 2D: `apply_view` i `switch_to_2d` wywołują `map3d.hide()` oraz `sync_soon` (odczyt kodu) | spełnione |
| 3. Obszar wejścia | Web: `pointer-events: none`. Próba: klik i kółko w miejscu panelu, klik obok, przeciąganie i klawisz V docierają do `map3d`; panel z `pointer-events: auto` bierze mysz, obok niego dalej `map3d`. H i P: test pętli okna w Rust | spełnione |
| 4. Bez kompozytora i bez obsługi | Próba bez kompozytora: obraz 3D widoczny (`0000cc` obok paneli), także gdy kompozytor znika w trakcie bitwy. Nieudane utworzenie okna: jeden wpis `no battle panels` mimo trzech prób pokazania, klik w `map3d` działa. Gałąź Wayland: tylko odczyt kodu | spełnione |
| 5. HTML i CSS jak w web, PL/EN, progi, brak zmyślania | `diff` z pinem `siegeHud1E.ts`: tylko i18n, komentarze i `null` → „brak danych”. Próg 45/46 i `gateOpen`, zmiana języka i „brak danych” w `page.test.mjs`: zielone. `gen-battle-panels.cjs` odtwarza fixture bajt w bajt | spełnione |
| 6. Dane po zmianie, koszt, uprawnienia | `perf_battle_panels`: bez zmiany 0,05 us (p99 0,40), ze zmianą 13,98 us (p99 303). Wysłanie do okna, 21 prób: ok. 79-131 us, dwie dłuższe (556 i 804 us). Uprawnienia: tylko `core:event:allow-listen`. Próba: `engine_command`, `gpu3d_input`, `event emit`, `window hide` → ODMOWA. Maszyna: podana w raporcie operatora (Xeon 2,30 GHz, 4 rdzenie) | spełnione |
| 7. Testy i czerwienienie | Rust: stany z dwóch prawdziwych szturmów równe wynikowi `_updateSiegeHud` z pinu. Chromium: 5 rozmiarów × 11 stanów, 0 różnic (DOM, prostokąty, style, piksele). Mutacja `battle_panels.rs` (liczenie przed ustawieniem oddziałów i pominięty wyłom bramy): 2 testy czerwone. Mutacja progu 45 → 44 w `siegeHud1E.ts`: test czerwony. Obie cofnięte | spełnione |
| 8. Próba okien pod Xvfb | Prawdziwy `panel_window.rs` i zbudowana strona; wynik zgodny z zapisanym poza czasami. Zrzuty całego ekranu z kompozytorem i bez niego obejrzane: panele nad obrazem 3D, przy DPI 2 też. W katalogu runu jest tylko `proba-Cargo.toml` | spełnione |
| 9. Windows | `rustup target list --installed`: tylko Linux, więc zgodnie z kryterium NIESPRAWDZONE; wskazany krok istnieje: `tauri-windows-check.yml:103-105`. Sygnatury czterech wywołań GDI i konwersja `HRGN → HGDIOBJ` zgodne ze źródłem `windows 0.61.3`. Zachowanie i warunki przejścia na wgpu opisane w tabeli, część c | spełnione (wariant NIESPRAWDZONE) |
| 10. Wcześniejsze testy i bramki | Tabela TESTY niżej. Z testów usunięto jedną linię: starą wersję importu, zastąpioną rozszerzoną; testów w `siege_tests.rs` 31 → 36. `harness:i18n` czerwone tak samo jak na bazie | spełnione, z długiem bazy |

Nie da się tu zmierzyć: kompilacji i zachowania na Windows (brak celu i systemu), Wayland, prawdziwego menedżera okien i paska zadań (brak takiego pulpitu), wywołań w `mod.rs` w działającej grze (zakaz uruchamiania aplikacji).

TESTY:

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 280 zielonych, 0 czerwonych, 8 pominiętych |
| `clippy --all-targets -D warnings`, z `gpu3d` i bez | zielone |
| `cargo fmt --check`, `git diff --check` | zielone |
| `bridge_contract` | 66 zielonych |
| `node --test` (jawna lista plików) | 674 zielone, 0 czerwonych, 1 pominięty |
| `tsc --noEmit`, `npm run check` | zielone |
| `vite build` poza repo | zielone, powstają `index.html` i `battle-panels.html` |
| `harness:i18n` | FAIL (7), identycznie na bazie |
| `node tools/bramki-przed-push.mjs --base 7559aa25d` | kod 0; długie i tylko-CI nieuruchomione przez skrypt |

Próbne scalenie (`git merge-tree`) z `5071899771` (lista dyplomacji) i `7326f5754c` (nowa gra): bez konfliktów.

BLOKADY: brak. Uwagi, które nie wymagają poprawki przed integracją:

- Kompilacja na Windows nie była sprawdzona nigdzie. Po wypchnięciu trzeba poczekać na wynik `tauri-windows-check.yml`.
- `harness:i18n` jest czerwone od bazy; siedem wpisów wyjątków wymaga osobnego tematu.
- Do pierwszego trafienia w mur lub bramę panel „siły” pokazuje zera, dokładnie jak web (kandydat K1 w tabeli).

RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO

# 11-evaluator-r1: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224 (D2-52, węzeł A)
GOAL: w trakcie szturmu gracz widzi nad oknem 3D panele „mur” i „siły” takie jak w web, a klawisze i mysz nadal sterują bitwą.

Kod spełnia kryteria w zakresie, który da się tu zmierzyć. Do poprawy są dwa nieprawdziwe opisy (niżej), bez zmiany działania.

## ZMIANY/COMMIT

Oceniany commit: `6323fd0186`, baza `7559aa25d`. Evaluator nie zmieniał kodu i nie commitował.
Zakres: 40 plików, wszystkie na allowliście. `lib.rs` ma tylko owinięcie rejestracji komend; `Cargo.lock` dostał tylko dwa wpisy na liście zależności aplikacji (`gtk`, `windows 0.61.3`), bez nowych pakietów. `git diff --check` czysty, dispatch w commicie bez zmian.

## KRYTERIA

| # | Wynik | Dowód własny |
|---|---|---|
| 1 tabela | PRAWDA | Porównana z pinem: `_updateSiegeHud` ma dokładnie cztery wywołania (`:4131, 7331, 7560, 7760`). Mur powstaje przed oddziałami (`:3480`, `:3487`), więc zera do pierwszego trafienia są zachowaniem webu. Widoczność od startu walki: `:3598` → `:14449`. Położenie 16 / 88 / 114 px zgodne: bez ręcznego dowodzenia nie ma rosteru |
| 2 życie okna | PRAWDA | Próba: okna nie ma przed bitwą; należy do `map3d`, fokus zostaje w `map3d`; znika z końcem, ukryciem i minimalizacją; zamknięcie `main` kończy proces. Drogi z `mod.rs` (2D, zamknięcie `map3d`) sprawdzone tylko w kodzie |
| 3 wejście | PRAWDA | Klik, kółko, przeciąganie i V nad panelem dochodzą do `map3d`; panel z `pointer-events: auto` bierze mysz, obok niego nadal `map3d` |
| 4 bez kompozytora i awaria | PRAWDA | Obraz 3D widoczny bez kompozytora i po jego zniknięciu w trakcie bitwy; nieudane utworzenie: jeden wpis, `map3d` działa. Wayland tylko z kodu |
| 5 panele 1:1 | PRAWDA | Różnice `siegeHud1E.ts` z pinem to teksty i `null`; progi bez zmian; PL i EN działają |
| 6 dane i uprawnienia | PRAWDA | Wysłanie tylko po zmianie, raz na klatkę; cztery próby komend ze strony paneli odrzucone (widać na zrzucie) |
| 7 testy | PRAWDA | Chromium 55/55 zgodnych z webem; 5 własnych mutacji Rust, 5 czerwonych |
| 8 próba okien | PRAWDA | Zbudowana i uruchomiona od nowa ze źródeł runu; zrzuty całego ekranu obejrzane |
| 9 Windows | NIESPRAWDZONE (dopuszczone przez dispatch) | Brak celu Windows. Sygnatury czterech funkcji GDI i konwersja `HRGN` → `HGDIOBJ` zgodne ze źródłem `windows 0.61.3`. Krok CI istnieje: `tauri-windows-check.yml:105` |
| 10 wcześniejsze testy | PRAWDA | Żaden test nie został usunięty ani osłabiony; bramki niżej |

## TESTY

Własny świeży worktree, commit `6323fd0186`:

| Bramka | Wynik |
|---|---|
| `cargo test --features gpu3d --lib` | 280 zielonych, 0 czerwonych, 8 pominiętych |
| clippy `-D warnings`, z `gpu3d` i bez | zielone |
| `cargo fmt --check` | zielone |
| `bridge_contract` | 66 zielonych |
| `node --test` frontu | 674 zielone, 1 pominięty |
| `tsc`, `npm run check`, `vite build` poza repo (obie strony) | zielone |
| `npm run harness:i18n` | czerwone: 7 pozycji, identyczne na czystej bazie |
| `tools/bramki-przed-push.mjs --base 7559aa25d` | 8 szybkich bramek zielonych, długie nieuruchomione |
| `git merge-tree` z `d2-lista-dyplomacji` i `7326f5754c` | bez konfliktów |

- Mutacje: liczby od razu zamiast zer, brak zamknięcia po końcu walki, brak zamknięcia z pętlą, przyjęcie odpowiedzi z poprzedniej bitwy, ignorowanie ukrytego `map3d`.
- Próba okien, jeden przebieg: pierwsze pokazanie po 308 ms (operator: 353 i 623). Wysłanie zmiany: mediana 109 us, najdłużej 5,2 ms z 21 prób (operator: 81 us i 3,5 ms). Kontener był obciążony innymi zadaniami.
- Kosztu na klatkę (`perf_battle_panels`) nie mierzyłem ponownie; wartości 0,05 us i 14 us są z raportu operatora.

## USTALENIA

1. `10-operator-r1.md`, BLOKADY, uwaga 1: raport podaje trzy pozycje `stock-resource-*`, a `harness:i18n` zgłasza 7. Brakuje `hud-bottom-bar`, `city-section-title`, `city-build-list` i `city-build-list-rival`. Poprawka: wymienić wszystkie 7, żeby orkiestrator zlecił usunięcie kompletu wyjątków. Wniosek „czerwone już na bazie” jest prawdziwy.
2. `src-tauri/src/gpu3d/siege_tests.rs`, komentarz nad `the_panels_show_what_the_web_counts`: „Three real storms”, a `panel_storms()` i `battle-panels.json` mają dwa. Poprawka: „Two real storms”.

## BLOKADY

Brak. Pozostają ryzyka spoza tego środowiska:

- Windows: kompilacja czeka na CI, zachowanie NIE_ZMIERZONO.
- Wayland i prawdziwy menedżer okien: NIE_ZMIERZONO.
- Całej aplikacji gry nie uruchomiono (zakaz).
- Zera w panelu „siły” do pierwszego trafienia są zgodne z webem, ale gracz zobaczy je jako błąd. To kandydat K1 do osobnego tematu, najpierw w web.
- Stopka commita zawiera nazwę modelu wbrew dispatchowi; operator podał powód (ustawienia sesji). Do wiadomości orkiestratora.

RUNDY: 1/5
NASTĘPNY KROK: krótka Obrona (dwie poprawki opisów), potem Final Control
DEPLOY/PUSH: NIE WYKONANO

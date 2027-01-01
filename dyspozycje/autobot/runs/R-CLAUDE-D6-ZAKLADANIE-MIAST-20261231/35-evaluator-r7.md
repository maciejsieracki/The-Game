STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231
GOAL: Silnik sesji Rust zakłada kolejne miasta gracza 1:1 jak web (pin 07d2fbd72) i wystawia to komendą mostu.
ZMIANY/COMMIT: oceniany ebcedbbd1dd105480991fbbc46c60057992c0960 wobec bazy 5c4de4b83b (34 pliki). Całość mieści się w allowliście: bridge.rs tylko dodane linie, brak gra/, locales/, commands.ts; `git diff --check` kod 0. Evaluator nie zmieniał kodu i nie commitował.

## Kryteria końca (własny pomiar, świeży worktree)

| kryterium | pomiar | wynik |
|---|---|---|
| K1: tabela web -> port, luki z numerem linii | Nagłówek `found_city.rs` porównany z `main.ts:16139-16181` i `16451-16523`; jedyna tabela w runie to `12-obrona-r1.md` | niespełnione częściowo (pozycje 1-2) |
| K2: komenda, odmowy z kodem i kluczem tekstu, koszty, nazwa, brak zmian przy odmowie | Kod i testy: `BridgeError.refusal`, `FOUND_CITY_REFUSAL_TEXT_KEY`; mutacje dopiero po ostatniej odmowie; nazwa z puli po wszystkich miastach, jak web `collectAllUsedCityNames` | spełnione |
| K2: komunikat sukcesu, macierz B | `main.ts:16517-16522` przeniesione; `apply_city_founding_matrix` zgodne z `city-hex-clear.ts` (las czyści `push_city`, złoża zostają) | spełnione |
| K3: porównanie z uruchomionym webem | Oba generatory uruchomione ponownie na pinie: `cmp` z JSON w repo identyczne | spełnione |
| K4: zapis i wczytanie, testy, bridge_contract, typy TS | pełny zestaw i bramki mostu zielone; `npm run typecheck` i `npm run check` kod 0 | spełnione |
| K5: testy silnika | `cargo test --locked`: 6061 passed, 0 failed, 10 ignored (zgodne z raportem r7) | spełnione |
| K5: clippy | `cargo clippy --locked --all-targets -- -D warnings`: kod 0; `cargo fmt --check`: kod 0 | spełnione |
| K5: szybkie bramki | `node tools/bramki-przed-push.mjs --base 5c4de4b83b`: wszystkie szybkie zielone | spełnione |

## Pozycje Final Control r6
1-6 potwierdzone jako naprawione (bramki, macierz B z testem, kody maszynowe i klucze tekstu, komunikat z ludnością, listy kodów, numery linii).

## Ustalenia

1. `rust-port/engine/src/domain/playable/found_city.rs:36` - luka "religion/immunity at founding, fort takeover, wonder transfer" nie ma numerów linii, a K1 ich wymaga. Poprawka: dopisać `seedCityReligionAtFounding` `main.ts:16177`, `seedWealthImmunityAtFounding` `main.ts:16178`, `applyFortTakeoverAndEvacuation` `main.ts:16180` (def `16051`), `beginWonderTransferWatch`/`settleWonderTransfer` `main.ts:16142`/`16144`.
2. Tabela K1 (`12-obrona-r1.md`, do której odsyła `found_city.rs:16`) jest nieaktualna. Wiersze 3-5 podają limit miast i terytorium jako lukę, 18-19 macierz B jako nieprzeniesioną, 26-27 kolejki jako niesprawdzone testem, 31 komunikat jako częściowy; numery linii portu też są stare. Poprawka: w raporcie Obrony podać aktualną tabelę web -> port (plik:linia pinu i portu, stan) i w nagłówku wskazać ten plik.

## Uwagi (nie wymagają naprawy w tym temacie)
- Siedem kluczy tekstu nie ma wpisu w `locales/` (katalog poza allowlistą). Do czasu dopisania widok, który użyje `error.message`, pokaże graczowi przyrostek `[kod]` (`playable.rs`, Display `FoundCityRejected`), a dla `first_city_missing` i `no_start_plan` tekst techniczny. Do przekazania D2.
- `BridgeRefusal` w `commands.ts:173` (poza allowlistą) nie zawiera nowych wartości.
- Nie uruchomione: bramki długie i tylko CI (m.in. src-tauri-clippy, client-testy/clippy, gpu3d, bridge-contract-cjs, frontend-v2-testy-node). Natywnej aplikacji nie uruchamiano.

TESTY: jak w tabeli. Worktree Evaluatora i CARGO_TARGET_DIR tematu usunięte po bramkach.
BLOKADY: brak.
RUNDY: 7/10
NASTĘPNY KROK: Obrona (pozycje 1-2, tylko komentarz i raport), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

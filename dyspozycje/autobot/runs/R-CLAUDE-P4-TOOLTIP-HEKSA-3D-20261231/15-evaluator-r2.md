# R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231 — Evaluator, runda 2

STATUS: PASS-WITH-NOTES (1 wada kodu dla Obrony; 1 warunek przed integracją dla orkiestratora)
DOMAIN: GAME
TEMAT: R-CLAUDE-P4-TOOLTIP-HEKSA-3D-20261231
GOAL: informacje o heksie na mapie 3D jak w webie (pin `07d2fbd72`): treść, otwieranie, chowanie, mgła wojny, teksty PL i EN przez Fluent.
ZMIANY/COMMIT: oceniany `a01d5e462e9c5e2fd3bc1a2af20fccec1aa62a57`, baza `a1175ba4c`, 28 plików. Evaluator nie zmienił ani nie zacommitował kodu (dopisany tylko ten raport).
RUNDY: 2/10
DEPLOY/PUSH: NIE WYKONANO (`git branch -r --contains a01d5e462` — pusto)

## Ustalenie dla Obrony

1. `src-tauri/src/gpu3d/runtime.rs:768-773` (`World::click`) — lewy klik POZA MAPĄ zamyka kartę heksa, a w webie ją zostawia.
   - Port wysyła `hide` przy każdym lewym kliku bez przeciągnięcia, niezależnie od tego, czy klik trafił w heks.
   - Web (`gra/src/main.ts`, `mouseup`): `const hit = pickMapTarget(...); if (!hit) { ...; return; }` kończy obsługę PRZED `hexDetailHex = null` (:32421). `dismissMapOverlayModes` (:7154) i `clearPlayerUnitSelection` (:7090) na tej ścieżce nie wołają `hideHexContextPanel`.
   - Zmierzone własnym testem na `Window` z `map_click.rs` (otwarcie dwuklikiem, `aim_off_map()`, gest): `off-map click: [hide]`, `off-map right: [hide]`. PPM jest zgodny z webem (:32219-32231 chowa bez względu na trafienie), lewy klik nie jest.
   - Oczekiwana poprawka: wysyłać `hide` przy lewym kliku tylko, gdy klik trafia w cel na mapie (ten sam pick, którego używa `run_click`); PPM bez zmian; poprawić komentarz („every click which is no drag ... closes the panel” jest nieprawdziwy); dodać test w `map_click.rs`: otwarta karta, `aim_off_map()`, `click` → brak zdarzeń, `right` → `[hide]`.

## Warunek przed integracją (orkiestrator, nie Obrona)

A. Trzy pliki są poza allowlistą dispatchu: `locales/en/data.ftl`, `locales/en/session.ftl`, `locales/pl/session.ftl`. FC r1 wymagał dopisania `locales/**` do dispatchu; dopisku nie ma (`00-dispatch.md` ma tylko wersję z `5f67b59e5`). Allowlista wymienia `rust-port/i18n/**`, gdzie nie ma plików `.ftl`, więc kryterium „Teksty przez Fluent (PL z weba, EN)” nie da się spełnić bez `locales/**`. Przed integracją potrzebny jawny dopisek do dispatchu. Cofnięcie tych plików zepsułoby kryterium.

## Kryteria — pomiar własny

| Kryterium | Wynik |
|---|---|
| Kod web przeczytany, odnośniki plik:linia | spełnione |
| Treść karty jak web | spełnione w zakresie zmierzonym (test różnicowy niżej) |
| Otwieranie (dwuklik, bez opóźnienia) | spełnione; „najechanie i opóźnienie” z GOAL dispatchu nie istnieje w webie (dwuklik, `main.ts:32721-32732`), Operator słusznie poszedł za webem |
| Chowanie jak web | niespełnione w jednym przypadku (ustalenie 1) |
| Mgła wojny | jak web (brak bramki mgły); potwierdzone czytaniem kodu i testami zestawu |
| Plony z danych, rozbieżność web stałe vs `terrain-yields.json` opisana | spełnione |
| Teksty przez Fluent PL i EN | spełnione (naprawa zarzutu FC r1 potwierdzona: karta EN bez polskich słów i bez brakujących kluczy) |
| Nowy kod po angielsku | `check-new-code-en.mjs --base 5f67b59e5 --head a01d5e462`: rc 0, 0 trafień, 3 ostrzeżenia (nazwy danych/kluczy) |
| `cargo fmt` | `--check` rc 0 w `src-tauri` i `rust-port/engine`; `git diff --check` rc 0 |

## TESTY (świeży worktree na `a01d5e462`)

| Bramka | Wynik |
|---|---|
| `src-tauri`: `cargo test --no-fail-fast --features gpu3d` | rc 0, 404 passed, 0 failed, 14 ignored |
| `rust-port/engine`: `cargo test --no-fail-fast` | rc 0, 5992 passed, 0 failed, 8 ignored (w r2 Operator tego nie uruchomił) |
| frontend-v2 `node --test` (`src`, `tools`) | 907 testów, 901 pass, 0 fail, 6 skipped |
| `node --test tools/*.test.mjs` | 593/593 |
| `typecheck`, `typecheck:harness`, `npm run check`, `harness:i18n`, `npm run build` (frontend-v2) | wszystkie rc 0 |

Liczby zgodne z raportem Operatora r2.

## Dowód w przeglądarce (R-PROC-AUTOBOT §9 pkt 6a)

Żaden wcześniejszy raport nie miał zrzutu z żywej przeglądarki (FC r1 mierzył w jsdom). Wykonałem go sam.
- Chromium przez Playwright, prawdziwe `hexContext.ts`, `i18n` i katalogi `locales`, transport zastępczy z przykładową odpowiedzią `get_hex_context`. To izolowana karta, nie cała aplikacja Tauri.
- PL i EN: karta widoczna (270 x ok. 384 px po lewej), po `hide` znika, 0 błędów strony.
- Zrzuty (katalog tymczasowy, mogą zniknąć): `/tmp/claude-0/s/652261097068/scratchpad/ev2/shot/panel-pl.png`, `/tmp/claude-0/s/652261097068/scratchpad/ev2/shot/panel-en.png`.
- Nietautologiczność na `hexContext.test.mjs`: baza 10/10; bez `close()` przy `hide` 9 pass / 1 fail; bez `translateResourceNames` 7 pass / 3 fail. Źródło przywrócone.

## Test różnicowy treści web vs port

4800 scenariuszy (2 cywilizacje x 3 epoki x 4 tereny portu x rzeka x 10 złóż x 10 zestawów ulepszeń): web `buildHexContextTooltipHtml` z pina wobec `hex_context` silnika i karty portu, po polsku, porównanie tekstu linia po linii.
- Wynik: 4800/4800 identyczne po trzech wyrównaniach: (a) wiersze „las”/„rzeka” w rozbiciu pominięte (udokumentowana różnica stałe vs dane), (b) ikony usunięte z tekstu, (c) bonus `lodzie_rybackie` w kopii weba ustawiony jak w porcie.
- Poza zakresem pomiaru: miasta, pola obrabiane, wioski, złoża z minimalną erą, tereny spoza 4 wariantów `PlayableTerrain`.

## Uwagi (bez pracy dla Obrony w tym temacie)

- Dane silnika `lodzie_rybackie` to 2/3/3, web ma 6/6/6, więc karta pokaże inne liczby niż web. To stan sprzed tematu, znany: `dyspozycje/rust-port/REPIN-DRYFT-POMIAR-20261111.md` poz. 4.
- Drugie wejście weba do karty („Informacja” w oknie obcego miasta, `main.ts:13298` -> `showForeignCityHexContext`) nie ma ścieżki w porcie: `cityForeignPick.ts` istnieje, ale `showCityForeignPick` nie ma wywołania. To brak okna obcego miasta (klik), nie karty. Kandydat na osobny temat.
- Zmiany w silniku wykraczają poza „tylko DTO kafla” (`domain/hex_context_view.rs`, metody w `bridge.rs`, `tests/bridge_contract.rs`). Są potrzebne i tylko do odczytu; warto to ująć w tym samym dopisku co `locales/**`.
- Karta w oknie `main` nie jest wynoszona nad `map3d` (zgłoszone wcześniej, natywnie NIE_ZMIERZONO, osobny temat).
- Tekst weba „epoki epoki 8” zachowany 1:1 (ewentualny temat R-WEB).

## BLOKADY

- Integracja: dopisek `locales/**` w dispatchu (punkt A).
- Widok na prawdziwym Windows/GPU i w natywnej aplikacji: NIE_ZMIERZONO (nie uruchamiałem Tauri).

## NASTĘPNY KROK

Obrona: ustalenie 1. Orkiestrator: dopisek allowlisty. Potem Final Control.

Sprzątanie: mój worktree `eval-OOLTIP-HEKSA-3D-20261231-r2` i katalogi `target` usunięte.

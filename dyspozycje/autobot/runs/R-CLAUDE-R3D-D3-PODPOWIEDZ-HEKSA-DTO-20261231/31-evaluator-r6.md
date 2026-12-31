STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231 (D3-66)
GOAL: Ocena rundy 6 (Evaluator) commita 56accd401b21a381a85b08772bb6268b6c40f92a: zakres względem bazy 89691554c8, kryteria K1-K4, zgodność z webem (pin 07d2fbd72).

ZMIANY/COMMIT: brak zmian w kodzie i brak commitu. Zapisany tylko ten raport w wt-podp (untracked). Świeży worktree eval-...-r6 i katalog .target usunięte.
- Zakres 89691554c8..56accd401b mieści się w allowliście: bridge.rs, domain/hex_tooltip_view.rs, domain/mod.rs, tests/ (suites zgodne z generatorem: generate.py --check OK), frontend-v2/src/controller/, katalog runs tematu. Brak zmian w gra/, tools/, WERSJE.md, playbook.json, render_payload.rs, render_frame.rs, src-tauri/src/.
- Runda 6 względem 954b24561b: komentarz w hex_tooltip_view.rs oraz raporty 29 i 30.

TESTY (na 56accd401b):
- cargo +1.100.1 fmt --check (rust-port/engine): rc 0.
- cargo +1.100.1 test --test suite_g01 hex_tooltip: 8 passed, 0 failed.
- cargo +1.100.1 test --test bridge_contract: 70 passed, 0 failed.
- cargo +1.100.1 test --lib (engine): 270 passed, 0 failed.
- cargo +1.100.1 clippy --all-targets -- -D warnings (engine): rc 0.
- cargo +1.100.1 test (src-tauri): 85 passed, 0 failed.
- node --experimental-strip-types --test src/controller/*.test.mjs: 273 pass, 0 fail. npx tsc --noEmit: rc 0.
- node tools/i18n/check-new-code-en.mjs --base 89691554c8: 0 trafień, 2 ostrzeżenia (literał "brak", :201 i :303).
- git diff --check 89691554c8..HEAD: rc 0.
- node tools/bramki-przed-push.mjs --base 89691554c8: szybkie bramki zielone. Długie i tylko-CI NIE URUCHOMIONO (m.in. src-tauri-clippy, engine-testy).
- Mutacja mgły (CivEngineAdapter::hex_tooltip odmawia przy !reveal_all_land): bridge_contract hex_tooltip 3 FAILED, 1 passed. Cofnięta z kopii.
- Mutacja plonów (river_present = false): suite_g01 hex_tooltip 2 FAILED, 6 passed. Cofnięta z kopii.

KRYTERIA:
- K1: spełnione (tabela w 30-operator-r6.md, 8 luk zgodnych ze stałą GAPS).
- K2: spełnione.
- K3: spełnione w brzmieniu z dopisku rundy 2 (jak web: brak reguły mgły), poza mapą odrzucany, obie mutacje czerwone.
- K4: spełnione w zakresie uruchomionych bramek.

USTALENIA:
1. [nit, w zakresie tematu] Fałszywy komentarz kontraktu. rust-port/engine/src/domain/hex_tooltip_view.rs:89 mówi: "For a hex without a river this is the same answer as `GetTileYield`." Od rundy 5 (stałe FOREST_ROW_DELTA) to nieprawda dla heksu z lasem bez rzeki. Pomiar tymczasowym testem (cofniętym): wiersz Forest w podpowiedzi ma tax -1.0, w GetTileYield tax +2.0, a totale są równe (food 1, labor 5, tax 3); `a == b` daje false. Ten sam błąd jest w src-tauri/frontend-v2/src/controller/hexTooltip.ts:110 ("Yields: the same value as in `GetTileYield`"). D2-12 mógłby na tej podstawie użyć GetTileYield zamiast tego DTO. Oczekiwana poprawka: w obu miejscach napisać, że total i production są jak w GetTileYield dla heksu bez rzeki, a wiersze lasu i rzeki w parts to stałe webu i różnią się od GetTileYield. W TS: "the same shape as in GetTileYield (HexYieldDto)".
2. [nit] Luka lamaDeposit opisana myląco. hex_tooltip_view.rs:96-97 mówi, że deposit_of "makes no Inca lama row", jakby web taki wiersz pokazywał. Na pinie NAKLADKA_LABEL (gra/src/game/resource-access.ts) nie ma ZlozeLamy ("złoża zwierzęce usunięte z mapy"), więc labelForHex daje null z nakładki także dla Inków. Gałąź isLamaDepositVisibleForCiv w collectResourceLabels tylko tłumi wiersz. Dodatkowo build_terrain w porcie nie wytwarza nakładki ZlozeLamy. Oczekiwana poprawka: dopisać w komentarzu, że web nie tworzy wiersza lamy z nakładki, więc dziś żadnej linii nie brakuje (nazwę w GAPS można zostawić, bez zmiany kontraktu). To samo zdanie w tabeli K1 kolejnego raportu.

Sprawdzone bez uwag: brak reguły mgły zgodny z buildHexContextPanelMessage (main.ts:6788); wiersze las/rzeka zgodne z FOREST_BONUS i RIVER_BONUS; ignorowanie deposit_min_era nie zmienia wyniku dla map z generatora (wartości jawne pokrywają się z tabelą metali); zestaw i kolejność kluczy DTO/dekodera TS zgodne.

BLOKADY: brak.
RUNDY: 6/10
NASTĘPNY KROK: Obrona poprawia komentarze (ustalenia 1 i 2, bez zmian kodu wykonywalnego), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

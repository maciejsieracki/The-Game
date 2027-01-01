STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-EKRAN-LADOWANIA-3D-20261231
GOAL: Od otwarcia okna 3D do pierwszej klatki gracz widzi to, co w web widzi podczas ładowania, a nie puste albo śmieciowe okno.

ZMIANY/COMMIT: 447405296070f667205c280760c6872be691e2ba (claude-wip/d2-ladowanie); ten raport jest osobnym commitem na nim.
Ustalenie 1 (Final Control rundy 7): NAPRAWIONE.
- `controller/saveKeys.ts` (`loadSlot`): `const label = meta?.label || slot` idzie do `showLoaded(outcome, label)` i do podpowiedzi po wczytaniu. Wzorzec web: `gra/src/main.ts:46060` (`saved.meta?.label || slotId`), `gra/src/ui/mapLoadingOverlay.ts:173-176` @07d2fbd72.
- `main.ts`: `showLoaded(outcome, saveLabel?)` przekazuje etykietę do `beginMap3dBoard('load', …, saveLabel)` i opcji planszy. Przycisk wczytania ostatniego zapisu (bez slotu) nie podaje etykiety, więc zostaje rozmiar mapy.
- Test w `main.saveKeys.test.mjs` (przez prawdziwy main.ts, bo tam jest atrapa slotów): „the loading board of a slot load names the save; the load button keeps the map size” (etykieta, pusta etykieta jako identyfikator slotu, przycisk bez slotu).
- `tabela.md`: nowy wiersz 5a.
- `lib.rs`, Rust i `rust-port/` bez zmian.

TESTY:
- Przed poprawką (stan odtworzony mutacją, bez `saveLabel` w opcjach planszy): nowy test czerwony (oczekiwane «Rzym · tura 5», jest 6×4); 22 pass / 1 fail.
- Mutacja `showLoaded(outcome, '')` w saveKeys.ts: test czerwony, 22 / 1. Pliki przywrócone z kopii.
- Po poprawce: `main.saveKeys` + `main.map3dBoard`: 36 / 36.
- node --test na wszystkich plikach *.test.mjs: 989 testów, 981 pass, 1 fail, 7 skip. Czerwony: `src/i18n/perf-report-pl-en.test.mjs:68` („PL: header, pl-PL date and build stamp”). Test wymaga dnia dwucyfrowego, a dziś jest „1.01.2027”. Z `TZ=Etc/GMT+12` (31.12) ten plik daje 4 / 4. Temat nie zmienia `src/i18n/` względem bazy 0b7ffe755f.
- typecheck, check, harness:i18n, typecheck:harness, harness:i18n:mutate: rc=0.
- cargo (toolchain 1.100.1): test --features gpu3d --lib 455 pass, 0 fail, 14 ignored; clippy -D warnings z cechą i bez: rc=0; fmt --check: rc=0. Katalog .target usunięty.
- git diff --check 0b7ffe755f HEAD: rc=0. check-new-code-en --base 0b7ffe755f --head HEAD: 0 trafień.
- bramki-przed-push --base 0b7ffe755f: rc=0, szybkie bramki zielone; długich i tylko-CI to narzędzie nie uruchomiło.
- bridge_contract: nie dotyczy (lib.rs bez zmian).
- Natywne okno i Windows: NIE_ZMIERZONO.

UWAGI:
- Test daty w `perf-report-pl-en.test.mjs` będzie czerwony w dniach 1-9 każdego miesiąca, także w CI. Jest poza zakresem tematu; do osobnego zgłoszenia.
- `37-final-control-r7.md` leży w worktree niezatwierdzony; nie jest to plik Operatora i nie został ruszony.

BLOKADY: brak.
RUNDY: 8/10
NASTĘPNY KROK: Evaluator rundy 8.
DEPLOY/PUSH: NIE WYKONANO

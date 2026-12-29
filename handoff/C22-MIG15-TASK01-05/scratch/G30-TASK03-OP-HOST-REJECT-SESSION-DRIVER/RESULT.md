# C22/MIG15/TASK03/G30/OP/HOST-REJECT-SESSION-DRIVER/01 — BLOCK

- UTC wyniku: `2026-12-28 19:34:31 UTC`.
- Sesja Codex wykonawcy: `01a2bdf8-29e9-7f53-aef7-c95ee6e0cb4e`. Aktualna tura tego zadania nie występuje w dostępnym snapshotcie `scratch/host-nativeG30.json` (ostatni zapis hosta 19:32:40 UTC); tura zadania: UNKNOWN. Produktowa sesja/tura: UNKNOWN, bo nie uruchomiono produktu.
- Piny: publiczne kotwice `interHumanDiplomacyHud.ts`, `main.ts`, `diploListHud.ts`, commit lokalnego źródła `0168941e3d084207402bd8fc4c21457764b3f703`. Host command targetuje istniejący build `6d5853d1`, ale równoważność bajtów builda z lokalnym checkoutem ani runtime nie zostały tu potwierdzone.
- Sterownik publicznego UI: stan pary odczytuje z jednego widocznego wiersza `.civ-diplo-list-hud.open .dl-item` dopasowanego dokładną nazwą partnera; etykieta tieru i klasa `.dl-war` dają publiczny odczyt stanu. Po zwykłym przełączeniu toolbara do hot-seat inboxu wiąże odmowę z lokalnym `.ihd-reject` w jednym wierszu `data-id`. Po akcji wymaga usunięcia targetu, pozostania dokładnego drugiego ID i ponownie odczytuje ten sam publiczny wiersz pary.
- Runtime: **BLOCK**. Brak podłączonego hostowego Chrome/strony gry i konkretnych ID/etykiet dla bieżącej sesji. Nie uruchomiono Chrome, produktu, WSL ani 7787 WIP; nie kliknięto odmowy.
- Testy: `node --test scratch/G30-TASK03-OP-HOST-REJECT-SESSION-DRIVER/session-driver.test.cjs` PASS 4/4; `node --check scratch/G30-TASK03-OP-HOST-REJECT-SESSION-DRIVER/session-driver.cjs` PASS. Negatywy: błędny target/partner, podmiana drugiego ID oraz zniknięcie obu ofert są odrzucane. Testy są lokalne helpery, nie runtime produktu.
- Komenda hosta: szczegóły zmiennych i pełna komenda PowerShell w `README.md`; podstawowe uruchomienie: `node scratch/G30-TASK03-OP-HOST-REJECT-SESSION-DRIVER/session-driver.cjs` z `C22_CDP_ENDPOINT`, target/second IDs i widoczną nazwą pary ustawionymi przez hosta.
- Ograniczenia: status pary jest klasyfikowany z publicznego tieru/klasy war display. Nie dowodzi ukrytego modelu, zapisu/odczytu, wygaśnięcia ani akceptacji. Duplikat widocznej nazwy partnera powoduje BLOCK.

## Artefakty wejściowe

| Plik | bajty | SHA-256 |
|---|---:|---|
| `session-driver.cjs` | 10179 | `7DCEB6D62E46939196385AA40D288BCD3B6B93837298D88B7DCF584C1412265D` |
| `session-driver.test.cjs` | 2482 | `1CD51D0D0B903EAEA9EC5D7838DB624B31E9CECA7E2A45FF43A59ECF72D11E45` |
| `README.md` | 2331 | `D2F863FFC1B6CD1367A9C752AD7115676F5E599F8912E79C9BC87D1A726EB0E9` |

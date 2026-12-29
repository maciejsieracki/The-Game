# C22/MIG15/TASK03/G30/OP/PUBLIC-OFFER-EXPIRY-PROBE/01 — BLOCK

- UTC wyniku: `2026-12-28 18:59:22 UTC`.
- Źródło: F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703`. `diplomacyAudience.ts` renderuje widoczne karty z `data-negot-id` i countdownem; `bottomBarHud.ts` renderuje etykietę tury i zwykłe `[data-end]`.
- Runtime: **BLOCK**. Brak dostępnego hostowego Chrome CDP endpointu i otwartej strony produktu. Nie uruchomiono produktu ani Chrome. Runner wymaga hosta oraz dwóch rzeczywistych, różnych i widocznych ID ofert; target ma być przed granicą T-1.
- Testy: `node --test scratch/G30-TASK03-OP-OFFER-EXPIRY-PROBE/probe.test.cjs` PASS 3/3; `node --check scratch/G30-TASK03-OP-OFFER-EXPIRY-PROBE/probe.cjs` PASS. Obejmują helpery, odtworzenie callbacków z serializowanego źródła, ID ofert, countdown i etykietę N+1. Nie stanowią runtime produktu.
- Test runtime zaprojektowano jako exact ID targetu i osobne ID kontrolne: target ma pozostać widoczny na T-1 i T, zniknąć na T+1, podczas gdy odrębne ID pozostaje widoczne. To kontroluje zmianę tożsamości i nie myli innej oferty z tą, która wygasła.
- Ograniczenia: brak obserwacji produktu i brak PASS dla granicy; nie obejmuje resolvera akceptacji/odrzucenia, zapisu/odczytu ani ukrytego stanu. Bez modyfikacji wejść, bez powtórzenia obserwatora wojny.

## Artefakty runnera

| Plik | bajty | SHA-256 |
|---|---:|---|
| `probe.cjs` | 7230 | `A11E1FFB4D4B98F471DB91AA6172EE2DA95A435120EE2AB41360725E42FBC312` |
| `probe.test.cjs` | 1994 | `2BEB7B1CAC2DB89E722DDB625F229F19E2BE4DFDDDB7AD99EF512441DA6C44B8` |
| `README.md` | 1693 | `707517FC654EDED48812BBAD948CE225595CDBBB73E6D345CBDC92FC9E035CCE` |

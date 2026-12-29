# C22/MIG15/TASK03/G30/OP/PUBLIC-TURN-WAR-PROBE/01 — BLOCK

- Wynik zapisano: `2026-12-28 18:48:19 UTC`.
- Przypięte źródło: `The-Game` F1020, commit `0168941e3d084207402bd8fc4c21457764b3f703` (krótki SHA `0168941e3d08`). Publiczne kotwice potwierdzone w `gra/src/ui/bottomBarHud.ts` (`.et-turn-lbl`, `[data-end]`) i `gra/src/ui/diplomacyAudience.ts` (`.da-b-lbl`, `.da-abtn[data-aid="11"]`, `.cd-war-declare-only`).
- Runtime: **BLOCK**. Brak potwierdzonego hostowego Chrome CDP endpointu i otwartej strony gry dostępnej tej sesji. Nie uruchomiono produktu ani drugiego Chrome. Probe ma być wykonany przez hosta na gotowym buildzie.
- Zakres skryptu: widoczny stan `Tura N` i formalny stan rozmówcy, użycie zwykłego przycisku wojny, odczyt WOJNA na N, kliknięcie zwykłego końca tury i sprawdzenie widocznego N+1 oraz utrzymania WOJNA. Wymaga ręcznego, zwykłego otwarcia audiencji pokojowego przeciwnika; blokuje się przy braku obserwowalnych kontrolek.
- Testy lokalne: `node --test scratch/G30-TASK03-OP-PUBLIC-PROBE/probe.test.cjs` PASS 2/2; `node --check scratch/G30-TASK03-OP-PUBLIC-PROBE/probe.cjs` PASS. Testy obejmują rekonstrukcję samowystarczalnych callbacków po `toString()` i odczyt testowej widocznej etykiety N+1 w VM. Nie są testem produktu.
- Ograniczenia: brak obserwacji runtime, brak PASS dla granicy N/N+1; nie pokrywa kontraktu odmowy/wygaśnięcia, zapisu/odczytu ani ukrytego stanu. Nie powtarza zakresu `G30-TASK03-OP-EXPIRY`.

## Artefakty wejściowe runnera

| Plik | bajty | SHA-256 |
|---|---:|---|
| `probe.cjs` | 5684 | `BF4F9FCF700989498A494BA306F8E4FEF22ED14FCB2C3730ED8C9596C533BACB` |
| `probe.test.cjs` | 1501 | `6FF0F924F14174DECF80372DF2BCCEDAEC3CAAF8249F8F9C2B5A28306A782A98` |
| `README.md` | 1998 | `1D3D4BFAF1C7CA52C1A82D61ECE97BC4983CE14FC207BA8F9950BA7B5377BF22` |

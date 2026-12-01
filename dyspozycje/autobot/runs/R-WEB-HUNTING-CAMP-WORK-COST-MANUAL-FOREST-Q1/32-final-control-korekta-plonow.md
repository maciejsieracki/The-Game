# Final Control — korekta plonów Obozu łowieckiego

**Kandydat:** `a4004e7ddfe233538090c16d23f136caa5915623` (`codex/hunting-camp-cost-manual-forest`).
**Werdykt:** `PASS` dla korekty plonów i zamknięcia dwóch brakujących wejść CSV w agregującym teście kart. Bez push.

## Uzgodnienie modelu, poradnika i CivPedii

Model `gra/data/terrain-improvements.json` definiuje bazowy bonus Obozu: `zywnosc: 1`, `praca: 1`, `handel: 2`, `pieniadz: 1`. Skalowanie względem epoki właściciela daje odpowiednio mnożniki 1/2/3. Adapter `gra/src/ui/entityCards/improvementAdapter.ts` agreguje `handel` i `pieniadz` do podatku, więc końcowe plony wynoszą:

- Kamień: `+1 żywność, +1 praca, +3 podatek`.
- Brąz: `+2 żywności, +2 pracy, +5 podatku`.
- Żelazo: `+3 żywności, +3 pracy, +7 podatku`.

Wartości są zgodne w poradniku (`docs/PORADNIK-GRACZA/28-katalog-ulepszen.md`), haśle CivPedii (`docs/encyklopedia/ulepszenia/oboz_lowiecki.md`) i wygenerowanym `gra/src/data/wikiBundle.json`. Karta Łowiectwa również podaje dla bazowej epoki `+1 żywności, +1 Pracy, +3 podatku`. Stary skrót `+1/t` został usunięty z poradnika/hasła, a model i kod obliczeń nie były zmieniane w korekcie.

## Testy i wejścia

- `node gra/tools/card-resource-purpose-test.cjs` — **103 PASS, 0 FAIL**. Dwa wcześniejsze FAIL wynikały z braku `odkrycia-top5.csv` i `budynki-top5.csv`. Na czas uruchomienia skopiowano je z głównego repo `/workspace/The-Game` do brakujących ścieżek w worktree, bez ingerencji w pliki kandydata; kopie usunięto po teście. Hash źródeł: `odkrycia-top5.csv` `4d15292706f1dd0da711fb98c19eb5071523f5b7db70fa540313ca44e26fc18d`; `budynki-top5.csv` `d3a79d928f41761227afa8c3d753cfe4d96c08c0bf06a743ee62f2396635cc3d`.
- `node gra/tools/improvement-era-scaling-test.cjs` — **144 PASS, 0 FAIL**.
- `node gra/tools/oboz-lowiecki-wymaga-tartaku-test.cjs` — **33 PASS, 0 FAIL**.
- `git diff --check` — PASS.

Po sprzątnięciu kopii CSV `git status --short` pokazuje wyłącznie ten raport jako nieśledzony plik; zmiany operatora są w kandydacie. Testy generatorów kart w agregującym teście przeszły z tymi wejściami. Nie stwierdzono blokad dla tej korekty. Kontrola nie obejmowała live UI ani zgody na integrację/wydanie.

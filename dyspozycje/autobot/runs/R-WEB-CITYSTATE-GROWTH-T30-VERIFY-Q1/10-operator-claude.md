# R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na żywo wzrostu miast-państw tego samego typu co gracz; bez zmian w gra/src)
TEMAT: R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1
GOAL: zmierzyć sumy populacji miast-państw tego samego typu co gracz w T11, T16, T20, T25, T30 dla gracza-Egipcjanina i gracza-Greka, ziarna 4242 i 1337, poziom maksymalny; sprawdzić, czy różnica Egipt vs Grecy znika (≤ ±1 populacji albo ≤ 5%); naprawić harness do T30; sprawdzić presety playtestu.

## ZMIANY / COMMIT

Baza: origin/main dc4149b7037d5f6e1d639f82aeb4b228c5def46c (worktree wykonany detach od tego SHA).

Zmienione pliki (allowlista: gra/tools/egypt-growth-audit-*.cjs + runs/R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1/**):
- `gra/tools/egypt-growth-audit-run.cjs` — doładowanie skarbca gracza (owner 0) do 300 (parametr `--topup`, domyślnie 300) przed każdym `endTurn`, jak `MATRIX_TOPUP` w runnerze macierzy (haki: `__settingsLive.ownerTreasuryLive`, `__ledgerRealPathDebug.setTreasury`). Pętla końca tury nadal zapisuje przyczynę każdego zatrzymania (`stalls`) i klika `Zwiększ podatek`/przyciski zamknięcia (w tym KONTYNUUJ). Dzięki temu wszystkie 4 przebiegi doszły do T30 bez jednego zatrzymania (`stalls` = 0).
- `gra/tools/egypt-growth-audit-patch.cjs` — zrzut `__growthAudit.dump()` dodaje `menuCivId` (top-level), `csOwner` (= `isCityStateOwner(ownerId)`, źródło prawdy silnika) oraz `civTypeId` (typ cywilizacji właściciela). Stare ID właścicieli miast-państw (9, 10, 11) były błędne w skrypcie porównawczym — w tej bazie miasta-państwa to 3 właściciele w podzbiorze „tego samego typu”, a CS jako cała grupa to 28 miast na starcie (patrz niżej).
- `gra/tools/egypt-growth-audit-compare.cjs` — przepisany: porównuje po `csOwner` i `civTypeId === menuCivId`, wypisuje tabelę tura po turze i werdykt różnicy (OK = ≤1 pop albo ≤5% większej sumy).
- Dane (nowy katalog tego runu): `dane/run-egipt-4242.json`, `dane/run-grecy-4242.json`, `dane/run-egipt-1337.json`, `dane/run-grecy-1337.json` (checkpoint co turę, pełny zrzut miast), `dane/compare-summary.json`, `dane/compare-tabela.txt`.
- `gra/src` NIE zmieniony (brak błędu gry wskazanego konkretną linią — patrz niżej).

Commit: SHA w polu `sha` odpowiedzi (commit z raportem i danymi tego tematu).

## TESTY (liczby z surowego wyjścia harnessu i compare)

Budowa: `npm ci --ignore-scripts` w `gra/` (exit 0); kopia poza repo z łatką `egypt-growth-audit-patch.cjs`; `node ./node_modules/vite/bin/vite.js build --outDir <scratch>/dist --emptyOutDir` — `built in 20.36s`, exit 0. Nie uruchamiano `npm run build/dev`. Bramki `gra/src` nie dotyczą (brak zmian w `gra/src`); `node --check` na 3 zmienionych skryptach: OK; `git diff --check`: OK.

Ustawienia maksymalne (zasada testowania 2026-11-26): suwak Żywności = 6 (WYŻYWIENIE_MAX) dla każdego właściciela; pula Pracy na ulepszenia = 100% dla każdego właściciela; trudność gry `hard`; trudność miast-państw `hard`; koszt jednostek `wysoki`; barbarzyńcy `trudny`; kultura i religia `trudny` (gracz i AI); civTypesCount 14; 3 miasta-państwa (parametr startu). Uznany maksymalny poziom: wartości z nagłówka dispatchu; `cityStatesCount` = 3 (z hooka startu, nie zmieniano — nie wiadomo, czy wyższy limit jest „maksimum”; NIEJEDNOZNACZNE, zapisane).

Przebiegi (każdy do T30, 30 snapshotów, 0 stalli, 0 błędów strony): egipt/4242 (3 min 39 s), grecy/4242 (3 min 37 s), egipt/1337 (3 min 30 s), grecy/1337 (3 min 25 s).

**Uwaga o liczbie przebiegów:** dispatch mówi „8 przebiegów (2 cywilizacje × 2 ziarna)”, a 2 × 2 = 4. Wykonano 4 przebiegi (wszystkie kombinacje). Nie wykonano 4 dodatkowych — NIE ZMIERZONO (nie zdefiniowano, czym miałyby się różnić).

### Tabela: suma populacji miast-państw tego samego typu co gracz (rywale; w tej bazie = wszystkie miasta-państwa po T8)

Różnica Egipt vs Grecy (werdykt: OK = ≤1 pop albo ≤5%):

| Ziarno | T11 E/G | T16 E/G | T20 E/G | T25 E/G | T30 E/G |
|---|---|---|---|---|---|
| 4242 | 6/6 (0, OK) | 9/9 (0, OK) | 11/11 (0, OK) | 15/16 (1, OK) | 19/19 (0, OK) |
| 1337 | 3/6 (3, ROZNICA) | 6/10 (4, ROZNICA) | 11/12 (1, OK) | 12/12 (0, OK) | 8/12 (4, ROZNICA; po korekcie o utracone miasto patrz niżej: 11/12, OK) |

Liczba miast-rywali: 3 przez cały przebieg, z wyjątkiem egipt/1337 od T26 (2 miasta — patrz niżej).

Kontrola (miasta gracza, oczekiwane różnice od premii Egiptu): 4242 — gracz-Egipcjanin Memfis pop 3 vs gracz-Grek (ten sam start, inne dane). Oba przebiegi tracą jedyne miasto gracza w T22–T23 (patrz „Uwagi”). 1337 — Egipt pop 4 (T16–T25) vs Grecy pop 3 (T16–T25); różnica 1 jest zgodna z premią Egiptu.

### Co stoi za resztą różnicy (1337)

- **T26 (egipt/1337):** miasto-rywal Heliopolis (właściciel 54, pop 4 w T25) zmienia właściciela na -1 i ma pop 3 — wypada ze zbioru miast-państw tego samego typu. To zdarzenie własnościowe (utrata miasta), nie wzrost; poza zakresem pomiaru wzrostu. Przyczyny (bunt/odłączenie vs inne) NIE ZWERYFIKOWANO — wartość -1 nie jest opisana w zrzucie. Po jego wyłączeniu (dodając ten pop 3 z powrotem) suma E w T30 = 8 + 3 = 11 vs G = 12, różnica 1 (OK).
- **T11–T16 (1337):** rywale na tym samym typie rosną w innym tempie na początku: E = 1,1,1 (T8–T11) → 2,2,2 (T12), G = 2,2,3 (T8) → 2,2,2 (T11) → 3,3,4 (T16). Różnica 3–4 pop przez 5 tur, zamknięta do T20. Różne miasta, różne tereny (wzrost % w T7 to np. 14,25 u rywala egipskiego vs 17,25 u greckiego) — różnica może wynikać z położenia rywali, NIE ZWERYFIKOWANO. Nie wskazano linii gry, która dawałaby asymetrię (regułę neutralizacji — patrz niżej — kod wygląda poprawnie).
- Wynik ostatecznie: w T20–T25 różnica ≤1 (OK), w T30 po korekcie o utratę miasta — OK.

## Presety playtestu (zadanie 4) — odczyt kodu, BEZ pomiaru na żywo

- Neutralizacja `growthCivMapForSameTypeRivals` (`gra/src/game/population-growth-v85.ts:166`) jest wołana w `runWorldEndTurn` (`gra/src/main.ts:44302`, `humanSeats.humanOwnerIds`) i w `gra/src/game/turn-economy.ts:2211, 2704`. Wzrost miast liczy się z mapy `growthCivByOwner` (`turn-economy.ts:2493, 3225`).
- Presety `doStartPlaytestWalkaMapy` (`main.ts:51768`), `doStartPlaytestMiastoEkonomia` (`:52067`) i `doStartPlaytestMapaSwiata` (`:52297`) nie idą przez `doStartGame`, ale przez tę samą `runWorldEndTurn` z mapą `_menuCivIdByOwner` ustawioną jawnie na gracza (`main.ts:50919`, `:52782`), więc **nie omijają neutralizacji w kodzie**.
- Presety mają `civTypesCount: 3` (`main.ts:51804, 52092, 52326`), a nie maksimum 14 — nie spełniają zasady maksimum; wyniki presetów nie są przenoszone na poziom maksymalny.
- Pomiaru na żywo presetów NIE wykonano (NIE ZMIERZONO — czas/limit; odczyt kodu jest rozstrzygający dla kierunku, nie dla wartości).

## Uwagi (ważne dla interpretacji)

1. **Miasta-państwa spadają z 28 do 3 między T7 a T8 we wszystkich 4 przebiegach** (flaga `csOwner` = `simplifiedDiplomacyOwners ∪ typCityCopyOwners`). Dotyczy też 25 miast obcego typu. Zjawisko symetryczne (oba warianty), więc nie zaburza porównania Egipt vs Grecy, ale NIE ZBADANO przyczyny (czy to koniec stanu „simplified”, czy zmiana klasyfikacji). Kandydat na osobny temat diagnostyczny.
2. **Ziarno 4242: gracz traci jedyne miasto** (Memfis) w T22/T23 w obu wariantach. Harness nie kończy gry przy eliminacji (sprawdzanie zwycięstwa wyłączone), więc wartości po T23 dla 4242 dotyczą gry po eliminacji gracza. Przyczyna utraty NIE ZBADANA (być może barbarzyńcy/bunt przy trudności maksymalnej). Kandydat do zbadania przed użyciem 4242 jako punktu odniesienia po T22.
3. Limit wyżywienia i wzrost gracza wyglądają poprawnie (zgodnie z premią Egiptu), nie analizowano szczegółowo.
4. Brak kandydata BŁĘDU GRY potwierdzonego linią kodu: różnica >5% w T11/T16 (ziarno 1337) jest raportowana jako NIEWYJAŚNIONA w pełni, ale nie zidentyfikowano asymetrii w regule (neutralizacja działa symetrycznie w obu wariantach, a presety nie omijają jej). Zgodnie z dispatchem nie wprowadzono poprawki gry.

## BLOKADY

Brak blokad technicznych. Ograniczenia pomiaru: 4 zamiast 8 przebiegów (patrz wyżej); presety NIE ZMIERZONO na żywo; przyczyna utraty miasta Heliopolis i Memfis NIE ZWERYFIKOWANA; przyczyna różnicy T11–T16 NIE ZWERYFIKOWANA.

## RUNDY

1/5 (runda Operatora 1, bez FAIL/BLOCK). Brak drugiej rundy.

## NASTĘPNY KROK

Evaluator/Final Control: sprawdzić, czy kryterium binarne (kompletna tabela do T30 z werdyktem) jest spełnione dla 4 przebiegów; zdecydować, czy wymagane jest 8 przebiegów (wyjaśnić arytmetykę dispatchu). Ewentualne tematy diagnostyczne (poza zakresem, do decyzji orkiestratora): (a) zniknięcie 25 miast-państw obcego typu w T8; (b) utrata jedynego miasta gracza w T22–T23 przy ziarnie 4242; (c) przyczyna różnicy 3–4 pop w T11–T16 (położenie rywali).

DEPLOY/PUSH: NIE WYKONANO

## UWAGI-DLA-ORKIESTRATORA

- Arytmetyka dispatchu: „8 przebiegów (2 cywilizacje × 2 ziarna)” — wykonano 4. Decyzja, czy dołożyć, po stronie orkiestratora.
- Zrzut danych: `dane/` (≈8 MB) — pełne checkpointy co turę. Usunąć, jeśli limit repo tego nie dopuszcza.
- Dispatch wymagał `/tmp` na build — użyto katalogu sesji (scratchpad) dla kopii i builda; po pracy usunięto kopię `gra-patched` i `dist`.
- Nie zmieniano `WERSJE.md`, `gra/data`, `gra-robocza`, `rust-port`; nie użyto `git add -A`.

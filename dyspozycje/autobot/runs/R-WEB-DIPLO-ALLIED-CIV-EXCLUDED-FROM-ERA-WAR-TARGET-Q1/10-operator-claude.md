# R-WEB-DIPLO-ALLIED-CIV-EXCLUDED-FROM-ERA-WAR-TARGET-Q1 (ALLYEPOCH) — raport Operatora, runda 1/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (reguły wojny epoki)
TEMAT: R-WEB-DIPLO-ALLIED-CIV-EXCLUDED-FROM-ERA-WAR-TARGET-Q1 (decyzja Q119=A, 2026-12-09)
GOAL: cywilizacja z formalnym sojuszem (dowolna para: AI↔AI, AI↔gracz) nie może być celem wymuszonej wojny epoki (Kamień/Brąz/Żelazo); wojna epoki nie zrywa sojuszu z trzecią cywilizacją; wiki/poradnik zgodne.
BAZA: b2317acf574aae5a71c0527bb59efd19083965ab (origin/main, po FALI 984)

## ZMIANY / COMMIT

Commit: patrz pole `sha` w StructuredOutput (czubek pracy Operatora, zawiera kod, testy, wiki i ten raport).

Allowlista (wszystkie zmiany mieszczą się w niej):
- `gra/src/game/war-rules-multiwar.ts` — `isWarTreatyBlocked`: dla `eraWar=true` zwraca `hasAlliance` (było: `false`). Jedno wspólne miejsce reguły; dla zwykłego wypowiedzenia (`eraWar=false`) bez zmian (sojusz nadal zrywany przez breakTreatiesOnWar, nie blokuje).
- `gra/src/main.ts` — TYLKO komentarze (zmiana zachowania przychodzi z `isWarTreatyBlocked`; `isForcedWarPairBlocked` już przekazywał `hasAlliance`, a bramka wypowiedzenia `isWarTreatyBlocked({eraWar: gateForcedTagAny !== null, ..., hasAlliance})` już przekazywała sojusz).
- `gra/src/game/forced-war-common.ts` — komentarze (predykat pary = blokada sojuszem; `isAllied` pozostaje preferencją między pozostałymi parami i w fallbacku).
- `gra/src/game/ai.ts` — defensywny guard `&& !forcedRel.hasAllianceTreaty` w trzech wczesnych zwrotach wojny epoki (Brąz, Kamień, Żelazo); komentarz zaktualizowany. Cluster-branch bez zmian.
- `docs/encyklopedia/pojecia/wypowiedzenie-wojny.md` — nowy punkt w „Bramki wojen wymuszonych przez epokę”: sojusznik jest chroniony; wojna epoki nie zrywa sojuszu z trzecią cywilizacją.
- `gra/src/data/wikiBundle.json` — regeneracja NARZĘDZIEM `gra/tools/bundle-wiki-for-game.cjs` (nie ręcznie). Diff: 1 linia.
- `gra/tools/era-war-ally-protects-target-test.cjs` — NOWY test (esbuild na realnych modułach + 5 mutacji, 27/0).

### Tabela zmian testów (plik | było | jest | powód)

| Plik | Było | Jest | Powód |
|---|---|---|---|
| `era-war-pairing-alliance-test.cjs` | E0/E1/E2: mutant `return hasAlliance`, sojusz w wojnie epoki = nieblokowany | E1: sojusz = blokada; mutant `return false` musi dać czerwony; D1: reguła (sojusz blokuje parę) + mutacja usunięcia blokady; nagłówek | nowa reguła Q119=A; A/B/C (preferencja, `noBlock`) zostają bez zmian, bo testują moduł |
| `era-war-ignore-treaties-test.cjs` | sojusz w wojnie epoki = nie blokuje (2 asercje); B7 = 0 guardów z `hasAllianceTreaty`; C2 = wczesny zwrot zachodzi | sojusz = blokuje; B7 = 3 guardy; C2 = wczesny zwrot NIE zachodzi | Q119=A |
| `era-war-bronze-player-target-test.cjs` | S5: sojusz z każdą AI nie blokuje; 1 przydział AI1→gracz, bramka ok | S5: zero przydziałów na gracza, brak bramki | Q119=A |
| `forced-war-stone-test.cjs` | sojusz z celem nie blokuje DOW | sojusz blokuje DOW | Q119=A |
| `forced-war-iron-test.cjs` | sojusz z celem: dokładnie 1 DOW na cel 7 | zero DOW na cel sojuszniczy | Q119=A |
| `forced-war-bronze-test.cjs` | T10a: `hasAllianceTreaty` → DOW dostępne | T10a: DOW zablokowane | Q119=A |
| `forced-war-trojstronna-test.cjs` | domino gracz↔strona: sojusz nie blokuje DOW | sojusz blokuje DOW | Q119=A |
| `forced-war-bronze-main-guard-test.cjs` | guard Brązu NIE sprawdza sojuszu (asercja strukturalna) | guard Brązu SPRAWDZA `hasAllianceTreaty` | defensywny guard w ai.ts |
| `forced-war-iron-main-guard-test.cjs` | guard Żelaza bez `hasAllianceTreaty` | guard Żelaza z `hasAllianceTreaty` | j.w. |
| `alliance-war-join-loop-test.cjs` | E1: wojna epoki + sojusz nie blokowana (stan obecny) | E1: JEST blokowana | Q119=A |

Brak zmian w testach, które już testują to, co jest prawdą: A/B/C w `era-war-pairing-alliance-test.cjs` (preferencja modułu), `era-war-defer-not-cancel`, `era-war-all-eras`, `era-war-engine-scenario`, `era-war-start-at-entry`, `era-war-march-before-40`, `era-war-player-included`, `era-war-delays`, `forced-war-stone-main-guard`, `forced-war-relation-gate`, `forced-war-player-pre-contact-gate`, `forced-war-waves`, `forced-war-iron-era-enter-turn-save-load`, `forced-war-bronze-new-game-reset`, `forced-war-stone-test` (poza S-sojuszem), `alliance-war-*` (poza E1), `ai-ai-alliance-*`.

## TESTY

Bazowe wyniki (b2317acf5, przed zmianą) i po zmianie — wszystkie non-live testy war/alliance:
- Przed: 32 pliki, wszystkie zielone.
- Po: wszystkie zielone, poza wymienionymi w tabeli (zaktualizowanymi). Nowy `era-war-ally-protects-target-test.cjs`: 27 pass / 0 fail.
- Mutacje (wszystkie wykrywane, czerwony wynik): M1 (`isWarTreatyBlocked` eraWar→false), M2 (predykat pary bez sojuszu), M3 (fallback wolnego celu bez blokady, najbliższy = sojusznik 5), M4 (usunięte 3 guardy `hasAllianceTreaty` w ai.ts), M5 (usunięty guard tylko Żelaza).
- `node tools/ai-test.cjs`: 297 pass / 0 fail.
- `diplomacy-*` (non-live, lista w logu): wszystkie zielone POZA `diplomacy-lista-podglad-przed-wizyta-test.cjs` asercja 5b-3 (getState audiencji dla nie-kontaktu) — PRZEDISTNIEJĄCA: `main.ts` nie zmienia kodu poza komentarzami (git diff), asercja dotyczy audiencji, nie wojny. Nie naprawiano (poza allowlistą tematu).
- `npx tsc --noEmit -p tsconfig.json`: jedyny błąd to znany `src/ui/eventViewport.ts(38,24)`.
- `wiki-rules-text-guard-test.cjs`: GREEN, 18 fraz PASS, 3 zakazane nieobecne, 0 FAIL.
- Bramki referencyjne (5 bramek z R-PROC-AUTOBOT §Bramki): NIE ZMIERZONO — nie odnaleziono ich listy w dispatchu; uruchomiono zbiór non-live wymieniony wyżej.
- Live / pomiarowe testy (`*live*`, `*measure*`, `*sim*`): NIE URUCHAMIANO (brak przeglądarki w tej rundzie; nie dotykają reguły parowania bezpośrednio).

Zasada testowania maksimum (2026-11-26): testy wojny epoki nie mają suwaka; poziom trudności nie ma wpływu na tę regułę w testach jednostkowych. Pomiar w pełnej grze (Trudny, maksimum) — NIE ZMIERZONO (krok 4 pominięty, patrz niżej).

## KROK 1 — weryfikacja `breakTreatiesOnWar` (zerwania przy wojnie epoki)

Kod (main.ts ~26203): `breakTreatiesOnWar(a, b, …)` zrywa wyłącznie traktaty pary `(a, b)` przez `treatiesBrokenByWar(activeDeals, a, b)` = `dealsForPair(state, a, b)` filtrowane po `BREAK_ON_WAR`. Sojusz pary (a, c) z trzecią cywilizacją nie jest brany. Wniosek z czytania kodu: sojusz z trzecią cywilizacją przy wojnie epoki TRWA. Nie dodano osobnego testu wykonawczego tej własności (NIE ZMIERZONO testem; potwierdzone czytaniem kodu `treatiesBrokenByWar`). Brak poprawki.

## DECYZJE ZAŁOŻENIOWE (luki w dispatchu)

- Dispatch zakładał, że dziś `isForcedWarPairBlocked` blokuje NAP/pokój/sojusz. W bazie `isWarTreatyBlocked(eraWar=true)` zwracało `false` (decyzja z 2026-11-22), a predykat pary w main.ts przekazywał już `hasAlliance`. Zmiana sprowadziła się do jednej funkcji wspólnej (`isWarTreatyBlocked`), bez kopiowania warunku.
- NAP i blokada pokoju NADAL NIE blokują wojny epoki (R-WEB-ERA-WAR-IGNORE-TREATIES-Q1); zmieniony jest wyłącznie sojusz.
- Zwykłe (nie-epokowe) wypowiedzenie: bez zmian (`hasNap || peaceLocked`; sojusz zrywany przez breakTreatiesOnWar).
- Fallback bez kandydata: gdy jedyny możliwy cel jest sojusznikiem, wojna się nie zaczyna, bez błędu (test B3).

## BLOKADY

Brak blokad technicznych. Pozostałe ryzyka: pomiar częstości wojen epoki przy nowej regule (krok 4) NIE ZMIERZONO.

## KROK 4 — pomiar 40–60 tur (NIE ZMIERZONO)

Pominięto: „jeśli czas”. Brak pomiaru liczby wojen epoki, celów i ewentualnego wyczerpania puli (np. wszyscy sąsiedzi w sojuszach → brak wojny epoki). Rekomendacja orkiestratora: osobny temat pomiarowy po integracji (ziarna ≥3, Trudny, baza vs kandydat, determinizm ×2).

## UWAGI-DLA-ORKIESTRATORA

1. Wynik zmiany jest widoczny w grze dopiero po integracji: wojna epoki nie wybierze sojusznika ani przez pairing, ani przez fallback; AI-command guard jest tylko zabezpieczeniem.
2. Dług testowy poza zakresem: `diplomacy-lista-podglad-przed-wizyta-test.cjs` 5b-3 czerwony na bazie (przedistniejący).
3. Pomiar zasięgu reguły w pełnej grze (krok 4) do decyzji orkiestratora — nie zlecano w tej rundzie.

NASTĘPNY KROK: integracja orkiestratora (sprawdzić `git merge-base --is-ancestor <SHA operatora> <SHA integracji>`), potem FC; ewentualnie pomiar kroku 4 jako osobny temat.
RUNDY: 1/5
DEPLOY/PUSH: NIE WYKONANO

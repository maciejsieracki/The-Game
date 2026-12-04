# R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1 — Operator (Haiku), runda 1/5

STATUS: PASS-WITH-NOTES (pomocnik i selftest zielone; dwie partie 60 tur ukończone na bazie z logiem blokad; przepięcie harnessu zrobione flagą opt-in; regresja przeciw dotychczasowej ścieżce NIE ZMIERZONA)
DOMAIN: PROCESS (narzędzie pomiarowe; zero zmian gry)
TEMAT: R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1
GOAL: wspólny, zawodny pomocnik „przejdź do następnej tury” dla harnessu live, żeby partie 60-turowe nie urywały się na blokadach „Zakończ turę”.
BAZA: dc4149b7037d5f6e1d639f82aeb4b228c5def46c (origin/main, FALA 958; worktree detach na tej bazie).

## ZMIANY/COMMIT
- `gra/tools/live-harness-endturn.cjs` (NOWY): `advanceTurn(page, opts)`, `probeInPage`, selftest (`--selftest`, bez przeglądarki).
- `gra/tools/ai-economy-measure-run.cjs`: opt-in flaga `--endturn-helper 1` (domyślnie 0 = dotychczasowa ścieżka bez zmian) + funkcja `playOneTurnHelper`. Jedyne przepięcie wykonane w tej rundzie (jeden runner, nie dwa — patrz NIE ZROBIONE).
- `dyspozycje/autobot/runs/R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1/10-operator-claude.md` (ten plik) oraz `data/` (summary i logi blokad obu partii).
- ZERO zmian w `gra/src`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

## (a) LISTA BLOKAD KOŃCZENIA TURY (kod → źródło → obsługa)
| Kod | Co blokuje | Wykrycie (odczyt) | Obsługa (jak gracz / istniejący hak) |
|---|---|---|---|
| `offer` | wiszaca oferta AI→gracz (`responder=0`, `proposer≠0`), bramka hasBlockingAiTradeOfferForPlayer | `__aiTradeWiringTestDebug.state().entries` | `rejectAwaitingAiOffers` (measure-reject-offers.cjs) — odrzucenie hakiem `reject` |
| `forcedPeace` | wiszący pokój wymuszony (`pendingForcedPeaceTreaties`, canPlayerInitiateEndTurn=false) | `__truceTestDebug.pendingForcedPeaceForTest()` | `acceptForcedPeace` (measure-forced-peace.cjs) — klik `.cd-forced-peace-ok` |
| `nns` | bramka „Nie można zakończyć tury” (prognoza skarbca/spichlerza < 0, no-negative-stocks.ts) | `__aiTradeWiringTestDebug.nnsGateBlocked()` | dosypka `grantPlayerGold/grantPlayerFood` (hak civTest, liczona w wyniku). NIE zmieniono reguły. |
| `diploAudience` | audiencja dyplomatyczna (`.civ-diplo-aud`) | DOM | klik `.civ-diplo-aud-back` |
| `armyMerge` | panel łączenia armii (`#civ-amp-title`) | DOM | klik `.civ-amp-btn-sep` |
| `techNotice` | karta odkrycia technologii (`#civ-tech-discovery-notice-host`) | DOM | klik `.tdn-side-card .tdn-entity-close`, potem `[data-act="close"], .tdn-entity-close` (measure-close-modals.cjs) |
| `battle` | okno przed bitwą, odłożona auto-bitwa (`pendingAuto`), podsumowanie bitwy („Kontynuuj”) | `__aiTradeWiringTestDebug.battleState()` | klik `.pb-overlay [data-act="auto"]`, `closeBattleSummary()`, `flushBattles()` |

Uwaga: w kodzie gry nie ma osobnego „okna propozycji komputera” poza ofertą handlową (`offer`) — to ten sam mechanizm. Okno „Nie można zakończyć tury” (NNS) jest rejestrowane w dzienniku zdarzeń gry przez `sidePanelEventFilter.ts` (END_TURN_BLOCK_EVENT_TITLE); helper nie czyta tego wpisu, tylko stan `nnsGateBlocked()`.

## (b) advanceTurn + test
- `advanceTurn(page, opts)` → `{ advanced, turnBefore, turnAfter, attempts, reason, handled:[{type, turn, detail}] }`.
- Limity: `maxAttempts` (40, łącznie iteracji), `maxPerType` (25 obsłużeń typu), `turnTimeoutMs` (300 s) na czekanie na zmianę tury. Każda obsługa idzie do `opts.log` jako `{kind:'endturn-blocker', type, turn, detail}`, koniec: `{kind:'endturn-result', ...}`.
- Selftest `node gra/tools/live-harness-endturn.cjs --selftest` → **SELFTEST ZIELONY (6)**:
  - A: naiwne `endTurn` przy blokadach NIE przechodzi tury (tu pokazany stan „urwanej partii”; to jest asercja czerwona dla ścieżki bez pomocnika).
  - B: wszystkie typy blokad naraz (offer, forcedPeace, nns, diploAudience, battle) → tura 5→6, każda obsługa zalogowana z turą.
  - C: oferta, która nie znika po odrzuceniu → `limit-prob`, bez zawieszenia.
  - D: czysta tura przechodzi bez obsług.
  - E: brak haka → `brak-haka-__aiTradeWiringTestDebug`, bez klikania.
- NIE ZMIERZONO: czerwony bieg na prawdziwej grze „bez pomocnika” w tej rundzie (dwa bieg-y bez pomocnika na bazie nie były wykonywane; poprzednie dowody urwania T12–T19 pochodzą z R-WEB-AI-EMPTY-CITY…-Q1 r2).

## (c) DWIE PARTIE 60 TUR NA BAZIE dc4149b70 (z logiem blokad)
Komenda (z `gra/`, bundle zbudowany poza repo z tej bazy, vite exit 0):
```
node tools/ai-economy-measure-run.cjs --dist <scratch>/dist --profile <scratch>/profileSEED --out <scratch>/outSEED \
  --seed SEED --turns 60 --every 10 --pace wysoki --endturn-helper 1 --bypass 1 --hash 1
```
Ustawienia: ziarna 4242 i 1337; koszty jednostek = `wysoki` (`--pace wysoki`, maksimum dostępne w runnerze); domyślna cywilizacja harnessu; poziom trudności AI: NIE ZWERYFIKOWANO (runner nie ustawia `Trudny` jawnie w tym przebiegu — zapis do sprawdzenia przez Evaluatora).

| Ziarno | Wynik | Tury | Obsługy blokad (z logu) |
|---|---|---|---|
| 4242 | ukończona, `stop: null`, `endTurn: 60` | 59 przejść `advanced:true` | `nns` T23, `nns` T45 (dosypka 200/200, odblokowano=true) |
| 1337 | ukończona, `stop: null`, `endTurn: 60` | wszystkie przejścia `advanced:true` | `nns` T20, `battle` T23 (summary), `offer` T55 (odrzucono 1/1) |

Hash stanu (`--hash 1`, `stateHash` z jsonl, normalizacja wg runnera): 4242: T2 `05f1e457d24af013`, T60 `1d05ddf2c75f7b4f`; 1337: T2 `ed118a0bcd8d1abc`, T60 `05342b4476399b8a`.
Hash MAPY: NIE ZMIERZONO osobno (runner hashuje stan gry, nie `mapSnapshot`). Zgodnie z SEED1ND (#288) ten sam seed może dać inną mapę między przebiegami — obie partie zapisują stan startowy T2, nie porównywano map.
Dzienniki: `data/seed4242.events.txt`, `data/seed1337.events.txt`, podsumowania `data/*.summary.json`. Pełne jsonl (≈4 MB na partię) zostały poza repo w scratchpadzie.

Uwaga: w trybie helpera liczniki `counters` w summary (`bypassApplied`, `diploAudienceClosed` itd.) pozostają 0 — obsługi są liczone w `endTurnHelper` na rekordzie tury i w logu `endturn-blocker`. To świadoma różnica, nie błąd zliczania.

## (d) PRZEPIĘCIE BEZ REGRESJI
- Przepięty: `ai-economy-measure-run.cjs` (flaga opt-in, domyślnie stara ścieżka). Drugi harness (saveload-matrix runner) NIE występuje w repo (`gra/tools/saveload-matrix-q2-runner.cjs` nie istnieje w tej bazie) — NIE PRZEPIĘTO.
- Regresja: NIE ZMIERZONO. Nie wykonano porównania „stara ścieżka vs helper” na tych samych ziarnach (stara ścieżka i tak urywa się na T12–T19 wg poprzednich dowodów, a porównanie wymaga dwóch kolejnych partii na ziarno). Kolejność obsługi (modale → oferty → pokój → bitwy → NNS) różni się nieco od starej (NNS najpierw), więc wyniki w turach mogą się rozjechać mimo tego samego stanu — to do sprawdzenia.

## NIE ZROBIONE / OGRANICZENIA
- Brak przepięcia drugiego harnessu (saveload-matrix runner nieobecny w repo; `ai-*.cjs` przepinanie poza zakresem tej rundy — zrobiono jeden runner).
- Brak czerwonego biegu na prawdziwej grze bez pomocnika (kryterium „czerwony przed” spełnione tylko przez asercję A w selftest).
- `Trudny` nie jest jawnie ustawiony w runnerze dla tych partii (zapis: NIE ZWERYFIKOWANO).
- Hash mapy: NIE ZMIERZONO osobno.
- Helper nie obsługuje okna „Nie można zakończyć tury” jako osobnego wpisu dziennika gry — obsługuje stan bramki NNS.
- Brak czyszczenia `gra/node_modules` i profili przeglądarki w tym worktree — do sprzątania przez orkiestratora po integracji (scratch w `/tmp/claude-0/.../scratchpad/lh`).

## UWAGI-DLA-ORKIESTRATORA
- Blokady z tej rundy na bazie: `nns` (3 razy), `battle` (1), `offer` (1) — w obu partiach do T60. Dawne urwanie T12–T19 nie wystąpiło na tych ziarnach; być może dzięki wcześniejszemu odrzucaniu ofert (REJECT_OFFERS) i dosypkom NNS, które stara ścieżka też robiła — to wymaga porównania (patrz (d)).
- Dług testowy: `gra/tools/ai-general-war-campaign-live-test.cjs` (czerwony na gotowości sondy wg R-…-Q1 r2) — poza tym tematem.
- Zasada testowania (maksimum): tu użyto `--pace wysoki` (maksimum kosztów jednostek w runnerze). Maksimum trudności do potwierdzenia.

TESTY: `node gra/tools/live-harness-endturn.cjs --selftest` → SELFTEST ZIELONY (6); `node --check gra/tools/ai-economy-measure-run.cjs` → OK; `vite build` (baza) → exit 0; bramki gry (`tsc`, `ai-test`) nie uruchamiane (zero zmian w gra/src).
BLOKADY: brak blokad kodu. Harness: patrz (a)–(d) i NIE ZROBIONE.
RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: brak)
NASTĘPNY KROK: Evaluator (Sonnet): sprawdzić allowlistę, selftest, dane w `data/` i tabelę (a); zdecydować o drugim przebiegu porównawczym (stara ścieżka vs `--endturn-helper 1`) na ziarnach 4242/1337 przed uznaniem braku regresji (d); wskazać, czy przepiąć drugi harness.
DEPLOY/PUSH: NIE WYKONANO

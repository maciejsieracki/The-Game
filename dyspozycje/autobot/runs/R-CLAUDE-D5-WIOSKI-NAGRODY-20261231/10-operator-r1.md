# 10-operator-r1 — R-CLAUDE-D5-WIOSKI-NAGRODY-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WIOSKI-NAGRODY-20261231
GOAL: Poz. 154: nagrody wiosek port vs web na seedach (wektory z pinu 07d2fbd72): każdy rodzaj nagrody i warunek losowania, wejście AI i człowieka. Najpierw istniejące testy wektorowe (rozszerzyć, nie dublować).

## Wynik w skrócie

- Web (pin 07d2fbd72) ma pełny system nagród z wiosek: losowanie kategorii 50/30/20 (złoto / postęp nauki / jednostka), wykluczenie jednostki wojskowej na cudzym terenie, spawn jednostki, wejście gracza i AI. Wszystkie rozstrzygnięcia z kodu web, bez pytań do właściciela.
- Port (silnik Rust) NIE wykonuje nagrody z wioski. Nie ma odpowiednika `checkVillageRewardAt`, `pickVillageReward`, `villageGoldAmount`, `villageTechProgress`, `findVillageRewardSpawnHex`, `shouldExcludeUnitReward` ani `isVillageRewardUnitMilitary`. Port ma tylko rozmieszczenie chatek (mapgen) i flagę `villageRewardsEnabled` oznaczoną `NOT_IMPLEMENTED`. To jest różnica do zgłoszenia jako D6; naprawa silnika nie należy do tego tematu.
- Dodano wektory z pinu (generator z uruchomionego kodu web przez esbuild) i test Rust, który sprawdza je względem reguł pinu i względem portowych danych jednostek. Wszystkie 6 testów zielone, mutacje wektorów dają czerwień.

## K1 — rodzaje nagród z web (plik:linia, pin 07d2fbd72) i pokrycie

| Rodzaj / warunek | Web (plik:linia) | Pokrycie w teście |
|---|---|---|
| Wagi kategorii 0.5 / 0.3 / 0.2 | `gra/src/game/villageRewards.ts:33-35` | `vectors_pin_and_constants_are_web_values` |
| Losowanie kategorii z roll, progi [0,G) / [G,G+T) / reszta | `villageRewards.ts:79-88` (`pickVillageReward`), wywołanie `main.ts:31853` | `pick_table_follows_pinned_thresholds` (24 wektory, w tym brzegi 0.4999999, 0.5, 0.8, 1, 2, -0.5) |
| Wykluczenie „jednostka” (na cudzym terenie): pula 62,5% / 37,5% | `villageRewards.ts:66-72, 81-84` | ten sam test (gałąź `excludeUnit`) |
| Złoto: baza 20–50, mnożnik ery | `villageRewards.ts:37-39, 42, 133-138`; wypłata `main.ts:31816-31822` (`grantGold`) | `gold_tech_and_unit_for_era_follow_pinned_formulas` (eras 0–4, rand 0 / 0.5 / 0.999999) |
| Postęp nauki 25 × mnożnik ery | `villageRewards.ts:44-48, 141-144`; gałąź `tech` `main.ts:31857-31910` | ten sam test (`tech`, ery 0–4) |
| Brak aktywnych badań → złoto zamiast postępu | `main.ts:31861-31863` (`brak aktywnych badań, w zamian`) | NIEPOKRYTE wektorem (warunek w `main.ts`, nie w `villageRewards.ts`; wypłata złota z `gold` nie sprawdza warunku) |
| Jednostka-nagroda per era: era 1 Zwiadowca, era 2 Włócznik, era 3+ brak (fallback złoto) | `villageRewards.ts:57-60, 147-150`; fallback `main.ts:31916-31917` | `gold_tech_and_unit_for_era_follow_pinned_formulas` (`unitForEra`, także 2.7 → 2 i 0 → 1) oraz `reward_units_match_port_unit_data` |
| Predykat „jednostka wojskowa” = `Typ !== 'Civilian'` (Zwiadowca Civilian = nie; Włócznik Spearman = tak) | `main.ts:31764-31770`, `lookupUnitDef` `main.ts:33003` | `reward_units_match_port_unit_data` (dane z portowego `units.json`) |
| Wykluczenie jednostki wojskowej, gdy heks spawnu jest na cudzym terytorium (tabela prawdy 24 wierszy) | `villageRewards.ts:91-123` (`shouldExcludeUnitReward`); wywołanie `main.ts:31846-31851` | `exclude_truth_table_matches_pinned_rule` (dokładnie 2 wiersze wykluczone) |
| Spawn jednostki: promień 2, bliżej chatki → odkryty → (q,r); zajęte i stack-limit odrzucane; garnizon nie blokuje | `villageRewards.ts:157, 181-228` (`findVillageRewardSpawnHex`, blok zajętości `:202-208`) | `spawn_scenarios_follow_pinned_rule` (6 scenariuszy: wejścia zapisane w `vectors.json`, wynik pinu porównany z `spawn_reference` (reguła) i z wynikiem policzonym ręcznie; port nie ma funkcji spawnu, więc test nie uruchamia kodu portu) |
| Spawn jednostki, wpis do armii | `main.ts:31927` (`units.push`), komunikat `main.ts:31937` | brak w porcie (patrz K2) |
| Wejście gracza na ścieżkę marszu | `main.ts:31643` (`if (u.ownerId === humanOwnerId) ... checkVillageRewardsAlongPath(result.movePath)`) | NIEPOKRYTE wektorem (warunek w `main.ts`); brak w porcie (K2) |
| Wejście AI / miasta-państwa | `main.ts:42537` (`checkVillageRewardsAlongPath(path, u.ownerId)`); zapis do `ownerTreasury` / `runAiResearchForOwner` w `checkVillageRewardAt` (`main.ts:31816-31845`, gałąź AI `main.ts:31901-31909` przy `tech`), log `console.log` zamiast toastu (`main.ts:31965-31969`) | NIEPOKRYTE wektorem (warunek w `main.ts`); brak w porcie (K2) |
| Zwiadowca odkrywający chatkę | `main.ts:43693` (`checkVillageRewardAt(u.q, u.r)`) | NIEPOKRYTE wektorem (warunek w `main.ts`); brak w porcie (K2) |
| Wejście po zakończonym ruchu (animacja, cel marszu) | `main.ts:43644`, `main.ts:44148` | NIEPOKRYTE wektorem (warunek w `main.ts`); brak w porcie (K2) |

**Status K1: CZĘŚCIOWE.** Pokryte testami wektorowymi: wagi, losowanie kategorii, wykluczenie jednostki, złoto, postęp nauki, jednostka per era, predykat wojskowości, tabela wykluczenia, spawn. Niepokryte wektorem (6 wierszy powyżej z oznaczeniem NIEPOKRYTE): fallback złota bez aktywnych badań, wejście gracza, wejście AI, odkrycie przez zwiadowcę, wejście po animacji. Te warunki leżą w `main.ts` (nieuruchamialnym w node) i nie są wyciągnięte do `villageRewards.ts`; generator nie ma dla nich wektora. Port ich nie wykonuje (K2).

Rozstrzygnięcia web, bez pytań do człowieka: każdy warunek powyżej ma kod w pinie. Nie ma wątpliwości „czy jak w webie” do zgłoszenia.

## K2 — różnice port vs web

Web jest źródłem prawdy; port nie ma tej logiki.

1. Brak wykonania nagrody (cała ścieżka `checkVillageRewardAt`). Szukano w `rust-port/engine/src` i `rust-port/engine/tests` (oraz `rust-port/renderer`): zero trafień dla `pickVillageReward`, `villageGoldAmount`, `Odkryto chatkę`, `checkVillageReward`, `VILLAGE_UNIT_BY_ERA`. Stan: NIE ZAIMPLEMENTOWANE.
2. Flaga ustawień: `rust-port/engine/src/domain/playable.rs:437` (`village_rewards_enabled`), `:503` (domyślnie `true`), `:510` (`"villageRewardsEnabled:NOT_IMPLEMENTED"`). Web: `gra/src/main.ts:44963` (`params.villageRewardsEnabled ?? true`) i `gra/src/map/generator.ts:679` (`!== false` → cel chatek, inaczej 0). Port czyta flagę tylko przy generowaniu mapy (`domain/mapgen/generate.rs:1204`): jedyny jej wpływ w porcie to liczba chatek.
3. Rozmieszczenie chatek jest zgodne z webem (wcześniej zweryfikowane przez `mapgen/villages.rs` i testy `p6_d4_*`); ten temat tego nie zmienia.
4. Scouty AI idą do wiosek: `rust-port/engine/src/domain/ai_turn.rs:1258-1261`, `:1347-1349`, `pathfinding.rs:2852` (`pick_known_village_target`). Web: `ai.ts:5754` i `findNearestVillage`. Ruch jest, nagroda nie.
5. Dane jednostek nagrody zgodne: `rust-port/engine/data/units.json` jest bajt-w-bajt identyczny z `gra/data/units.json` w pinie (`cmp`). Zwiadowca: Epoka Kamień, Kultura null, Typ Civilian. Włócznik: Epoka Brąz, Kultura null, Typ Spearman. Test `reward_units_match_port_unit_data` to potwierdza.

Zgłoszenie dla D6: „Port: wykonanie nagrody z wioski (checkVillageRewardAt + villageRewards.ts + predykat wojskowości + wejście gracza/AI/scout) — brak; wektory do przyjęcia: `tests/village_rewards_web_vectors/vectors.json`, generator `tests/village_rewards_web_vectors/gen.mjs`.”

## Zmiany (allowlista: rust-port/engine/tests/**, katalog runu)

- `rust-port/engine/tests/village_rewards_web_vectors/gen.mjs` (nowy): generator; bundluje `gra/src/game/villageRewards.ts` z `git archive 07d2fbd72` przez esbuild (katalog tymczasowy poza repo, sprzątany); sprawdza kotwice tekstowe predykatu z `main.ts` i kończy EXIT 2 przy zmianie pinu.
- `rust-port/engine/tests/village_rewards_web_vectors/vectors.json` (nowy): wektory (pick 24, gold 15, tech 5, unitForEra 6, military 2, excludeTable 24, spawn 6).
- `rust-port/engine/tests/village_rewards_web_vectors.rs` (nowy): 6 testów; plik ładuje `units_combat.rs` przez `#[path]` (jak `data_units_combat.rs`), bez zmian w `src/`.
- `rust-port/engine/tests/suites/g06.rs` (wygenerowany przez `python3 tests/suites/generate.py`): +1 moduł. Cargo.toml i pozostałe grupy bez zmian.
- `dyspozycje/autobot/runs/R-CLAUDE-D5-WIOSKI-NAGRODY-20261231/10-operator-r1.md` (ten raport).

Nic w `gra/`, `src/`, `docs/`, `WERSJE.md` nie zmienione.

## TESTY

Środowisko: `CARGO_TARGET_DIR=/tmp/claude-0/s/978716030049/scratchpad/wt-wioski/.target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, Rust cargo 1.97.0 (stable), node v22.24.0, esbuild 0.25.10 w katalogu narzędzi poza repo. Uwaga: zadanie podawało „clippy/fmt 1.100.1”; zainstalowany toolchain to stable 1.97.0, więc wynik dotyczy tego toolchainu.

- PRZED (pomiar bazowy, przed zmianami): `cargo test --test suite_g08 --test suite_guard` (grupa g08 zawierająca testy danych jednostek, dla porównania) — ZIELONE: g08 493 passed, suite_guard 36 passed, EXIT 0. Czas: real 9m47s, user 12m39s (zawiera kompilację od zera).
- PO: `cargo test --test suite_g06 village_rewards` — 6 passed, 0 failed (EXIT 0; kompilacja g06 wliczona: real 2m36s, user 2m33s).
- PO po poprawce języka komentarzy (ten sam zestaw testów): `cargo test --test suite_g06 village_rewards` — 6 passed, EXIT 0; `cargo clippy --test suite_g06 -- -D warnings` — EXIT 0.
- PO: `cargo test --test suite_guard` — 36 passed, 0 failed (`real_tree_is_fully_registered` ok). Czas: real 0,07s.
- Wynik na toolchainie zadanego w dispatchu, 1.100.1 (dopisane w obronie r1, zarzut 6): `cargo +1.100.1 clippy --test suite_g06 -- -D warnings` — EXIT 0; `rustfmt +1.100.1 --edition 2021 --check` na pliku testu — EXIT 0 (shim `rustfmt` zgłasza 1.11.0). Wynik 1.97.0 (wyżej) dotyczy poprzedniego stanu kodu.
- PO (ten sam przebieg co PRZED, z filtrem na nowe testy, ponowna kompilacja z cache): `cargo test --test suite_g08 --test suite_guard --test suite_g06 village_rewards` — EXIT 0, real 1m17s, user 2m00s. Uwaga: filtr sprawia, że g08 nie uruchamia testów (0 passed); pełnego g08 po zmianie nie puszczono, bo zmiana nie dotyka g08.
- `python3 tests/suites/generate.py --check` — OK (grupy i Cargo.toml zgodne).
- `cargo clippy --test suite_g06 -- -D warnings` — EXIT 0, bez ostrzeżeń.
- `rustfmt --edition 2021 --check` na nowym pliku — OK (formatowanie wykonane na kopii z odtworzoną ścieżką `src/data/`, żeby rustfmt nie przeformatował `units_combat.rs`).
- Uzupełnienie po Final Control r1 (punkt 2), toolchain 1.100.1: `cargo +1.100.1 clippy --test suite_g06 -- -D warnings` — EXIT 0; `rustfmt +1.100.1 --edition 2021 --check rust-port/engine/tests/village_rewards_web_vectors.rs` — EXIT 0 (rustfmt zgłasza wersję 1.11.0 — shim, nie 1.100.1 bezpośrednio).
- Stan K1: CZĘŚCIOWE. Tabela K1 powyżej opisuje pokrycie wektorowe; ścieżki bez wektora (fallback złota przy braku badań `main.ts:31861-31863`, przy braku miejsca/jednostki `main.ts:31916-31917`, gałęzie ownerId 0 vs >0 `main.ts:31794`, odkrycie przez zwiadowcę `main.ts:43693`, wejście po animacji `main.ts:43644` i pojedynczy heks `main.ts:44148`, miasto obce `villageRewards.ts:200` / `gen.mjs:161`) są wymienione w nagłówku `village_rewards_web_vectors.rs`.
- `git diff --check` — OK (także po commicie).
- `node tools/i18n/check-new-code-en.mjs --mode error --base 8a8d6d0ba0 --fallback-base origin/main --own-branch claude-wip/d5-wioski` — EXIT 0, 0 trafień blokujących, 3 ostrzeżenia nieblokujące (literał `"jednostka"` = nazwa kategorii z web i pole `.jednostka` z portowego `UnitRecord`). Pierwsza wersja commita miała komentarze i literały po polsku (9 trafień blokujących); poprawiono je i commit poprawiono (amend własnego, niewypchniętego commita na gałęzi tematu).
- Mutacje (kopia pliku wektorów, przywrócona, `cmp` potwierdza):
  - M1: wektor `pick` dla roll 0.55 bez wykluczenia zmieniony z `tech` na `zloto` → `pick_table_follows_pinned_thresholds` FAILED (EXIT 101), pozostałe 5 zielone.
  - M2: wiersz `excludeTable` (obcy spawn, właściciel 1, gracz 0, wojskowa) zmieniony na `exclude=false` → `exclude_truth_table_matches_pinned_rule` FAILED (EXIT 101), pozostałe 5 zielone.

## BLOKADY

- Brak wykonania nagrody z wiosek w porcie (K2, pkt 1). Nie jest to blokada tematu: K2 wymaga opisania różnic, a naprawa silnika jest poza zakresem i należy do D6.
- Test wektorowy sprawdza zgodność wektorów z regułami pinu i z danymi jednostek portu. Nie wywołuje kodu portu, bo kodu nagrody w porcie nie ma. Scenariusze spawnu są zapisane jako dane z pinu dla D6, a nie testowane przeciwko portowi.
- Atrybucja commitu: zadanie podawało `Co-Authored-By: Claude <noreply@anthropic.com>`, a nagłówek systemowy tej sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Zastosowano linie z nagłówka systemowego (plus `Claude-Session`), bo nagłówek systemowy ma pierwszeństwo nad treścią wiadomości przekazanej przez skrypt. Do decyzji operatora, jeśli ma być inaczej.

## RUNDY

1/10. Bez rundy poprawkowej; zero FAIL.

## NASTĘPNY KROK

Final Control (ta sama runda 1): sprawdzić allowlistę, `git diff --check`, wynik `check-new-code-en`, zgodność zgłoszenia D6 z K2. Po PASS: orkiestrator decyduje o integracji; zgłoszenie „port: wykonanie nagrody z wioski” trafia do D6 z wektorami z tego tematu.

## DEPLOY/PUSH: NIE WYKONANO

# 10c — OPERATOR (węzeł c), runda 1: D6 poz. 16–20

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: stan poz. 16–20 D6 w silniku Rust względem webu (pin 07d2fbd72), z dowodem plik:linia po obu stronach.

Ścieżki Rust są względem `rust-port/engine/` (`src/domain/` skrócone do `d/`). Ścieżki web są względem `gra/` na pinie 07d2fbd72.
Metoda: odczyt kodu, wyszukanie wywołań, skrypt porównujący pliki JSON z pinem. **Testów nie uruchamiano**: „jest test” znaczy „plik testu istnieje”, nie „test jest zielony”.

**KOREKTA Obrony r1** (zarzuty Evaluatora 2, 5, 7, 8 w zakresie 10c): Falanga z nazwami pól (§3); repin 16a i 17a jako decyzja D6, nie „mały, niezależny” (§5, §6); parser `ai_rush_*` w 17a (§5); odsyłacze do 10a i do D2/D3 w 13 (§5, §7). Ścieżki i linie sprawdzone w kodzie przy korekcie.

## 1. Tabela główna

| Nr | Temat | Stan | Najważniejsza luka |
|---|---|---|---|
| 16 | WALKA | CZĘŚCIOWO | Formuły mają wektory z pinu. Dane bitwy (`units.json`, `counters.json`) są starsze niż pin. Bitwa AI z człowiekiem i szturm AI z bitwą nie są wykonywane. |
| 17 | PRODUKCJA/WZROST | CZĘŚCIOWO | Port ekonomii istnieje, ale nic go nie woła. W `advance_turn` miasta nie produkują i nie rosną. |
| 18 | NAUKA | CZĘŚCIOWO | Koszty zgodne z pinem (480/480). AI bada tylko z premii trudności. Badań gracza nie ma w turze ani w moście. |
| 19 | DYPLOMACJA AI | CZĘŚCIOWO | Tick relacji i hamulec wojny działają w turze, ale wojna z hamulca nie zmienia relacji na „wojna”. `decideAIDiplomacy` nie jest przeniesione. |
| 20 | SYMULACJA 100 TUR | OTWARTE | Nie znalazłem testu ani programu na 100 tur. Bez poz. 17 i 19 taki test zmierzyłby prawie nieruchomy świat. |

## 2. Co robi `advance_turn` (`d/playable.rs:2269`)

| Faza | Rust | Web |
|---|---|---|
| Diplomacy | `run_diplomacy_war_phase` (`:2301`): umowy, wiarygodność, rozejmy, daniny, tick relacji, hamulec | `src/main.ts:24229` |
| Economy | tylko tura oblężenia, `run_siege_turn` (`:2314`) | `advanceCityEconomy` `src/main.ts:38356`, badania gracza `:39013` |
| Production | **pusta** | `advanceProduction` `src/main.ts:39765`, wzrost `:39930` |
| Ai | badania, odbiór rekrutów, planista, wykonanie, skan oblężeń (`:2348`, `d/ai_turn_exec.rs:711-750`) | `src/main.ts:38990`, `:40305-43050` |
| Barbarians | **pusta** | `src/main.ts:43095`, `:43266` (poz. 8 i 9 D6) |
| Victory | `evaluate_victory` (`:2324`) | `src/main.ts:43441-43483` |

**Istnieje, ale nie jest wołane z sesji** (wyszukanie `modul::` w `src`, potem sprawdzenie wołających kluczowych funkcji):

| Moduł / funkcja | Dowód |
|---|---|
| `run_economy_tick_for_game` | definicja `d/turn_economy_wire.rs:234`, brak wołającego w `src` |
| `run_post_central_growth`, krok deficytu złota | `d/turn_economy_post.rs:245`, moduł bez wołających |
| `advance_production` | `d/production_queue.rs:394`, brak wołającego w `src` |
| `resolve_ranged_phase`, `resolve_melee_phase` | `d/combat.rs:1136`, `:1386`, wołane tylko z testów |
| `barbarians`, `diplomacy_basket`, `diplomacy_locks`, `diplomacy_rejection_cooldown`, `ai_peace_city_offer`, `war_turn_forced`, `diplomacy_player_war` | moduły bez wołających poza sobą i testami |
| komenda `DeclareWar` | `src/bridge.rs:1661` zwraca odrzucenie |

## 3. Dane wobec pinu

Porównano 29 plików, które istnieją po obu stronach: **18 identycznych bajtowo, 11 różnych**.
Identyczne są m.in. `buildings.json`, `wonders.json`, `diplomacy.json`, `diplomacy-acceptance-points.json`, `miasto-params.json`, `power-params.json`, `civ-*.json`.

| Plik | Różnica istotna dla zasad | Rust | Web |
|---|---|---|---|
| `units.json` | Falanga (59 kluczy po obu stronach, różnią się 10; zarzut 7): `meleeAttack` 5 zamiast 7, `meleeDefence` 10 zamiast 12, `piercing` 2 zamiast 4, `Bonus vs Spearman %` 0 zamiast 30; pola opisowe `Atak` 6 zamiast 7, `Obrona` 10 zamiast 12, `Przebicie` 2 zamiast 4; `fieldPower` 52,5 zamiast 58,5; `Tech` „Hutnictwo żelaza” zamiast „Sztuka wojenna” | `data/units.json:743` | `data/units.json:743` |
| `units.json` | Konnica i Jeździec chiński: Brąz zamiast Żelaza; wiele jednostek ma inną technologię (web „Sztuka wojenna”) | `data/units.json:595` | `data/units.json:595` |
| `units.json` | `fieldPower` 8 łuczników i procarzy oraz Falangi niższy niż w pinie | jw. | jw. |
| `counters.json` | brak wiersza Falangite → Spearman +30% (17 zamiast 18 wierszy) | `data/counters.json` | `data/counters.json:87`, `:94` |
| `combat-params.json` | milicja 0,2 zamiast 1,0; brak morale, składu i regeneracji milicji | `data/combat-params.json:56` | `data/combat-params.json:61` |
| `terrain-improvements.json` | łodzie rybackie 2/3/3 zamiast 6/6/6 | `data/terrain-improvements.json:234` | `data/terrain-improvements.json:237` |
| `econ-params.json` | brak przepustowości huty brązu dla epok 2 i 3 (50 i 75) | `data/econ-params.json` | `data/econ-params.json` |
| `ai-params.json` | 53 różnice, w tym skład armii cywilizacji i „armia szuka armii” | `data/ai-params.json` | `data/ai-params.json` |
| `tech.json` | poza `id` tylko opisy odblokowań i uwagi; koszty i wymagania bez różnic | `data/tech.json` | `data/tech.json` |
| `resources`, `society-params`, `terrain-yields`, `ui-params` | `id` dodane w Rust, teksty; `ui-params` ma 15 zamiast 17 ustawień nowej gry | `data/` | `data/` |

- Skutek dryfu jest łagodzony w dwóch miejscach. Milicja bierze stałe pinu z kodu (`d/siege_battle_adapter.rs:171`, `MilitiaParams::pin`), a „armia szuka armii” ma wartości domyślne równe pinowi (`d/ai_turn_core/overlays.rs:310-371`).
- Skutek nie jest łagodzony dla kontr. Bitwa oblężnicza czyta surowy `counters.json` (`d/siege_battle_session.rs:217`, `:235`), a poprawna tabela `data/derived/counter-multipliers.json` służy innej ścieżce (`d/combat.rs:205`).
- `tests/data_compliance.rs:1-3` pilnuje zgodności ze starym pinem edb8fb56, więc nie wykrywa tego dryfu.
- Wśród plików webu nieobecnych w `data/` są `city-administrator-params.json`, `siege-engine-params.json`, `war-rules-params.json` i `war-weariness-params.json`. Pięć innych leży w `data/derived/` i jest bajtowo zgodnych z pinem (`army-consolidation`, `diplomacy-aggressor`, `diplomacy-tick`, `diplomacy-war-peace`, `war-allin`).

## 4. Pokrycie testami porównującymi z webem

| Obszar | Moduł web → Rust | Test i pin |
|---|---|---|
| Walka: dystans i zwarcie | `combat.ts:842` → `d/combat.rs` | `p6_combat_harness`, `p6_combat_melee`, `p6_counter_falangita`: 07d2fbd72 |
| Walka: bitwa oblężnicza | `battle/battleScene.ts` → `d/siege_tactics_*`, `d/siege_battle_session.rs` | rodziny `p6_k5*`, `p6_siege_tactics_*`: przeważnie 07d2fbd72 (nie sprawdzono każdej) |
| Walka: auto-bitwa mocy AI | `auto-battle-power.ts:151` → `d/ai_turn_attack.rs:177` | `p6_tura_ai_c`: 07d2fbd72 |
| Walka: moc pola | `unit-power.ts:113` → `d/unit_power.rs` | `p6_repin_dystans_*`: wzory 638e90bea |
| Wzrost, żywność | `population-growth-v85.ts:494`, `empire-food.ts` → `d/city_growth.rs` | `p6_7a_*`: edb8fb56; `p6_repin_ekon_f_popcap`: 16c0509f6 |
| Ekonomia miast | `turn-economy.ts:2353` → `d/turn_economy_*` | `p6_adv_city_econ_*`: 4bbef081d; `p6_econ_post_e2e`: 23dd158e9; `p6_repin_d2_*`: 91dc998a |
| Produkcja | `production.ts:2016` → `d/production_queue.rs`, `d/production_units.rs` | `p6_8a_*`, `p6_repin_b2_production`: 91dc998a |
| Budynki | `buildings.json` | `data_buildings_tech`, `p6_repin_budynki_b_obrona_web`: 07d2fbd72 |
| Nauka: wybór i krok AI | `ai.ts:859`, `playerState.ts:375` → `d/ai_turn_research.rs`, `d/player.rs:604` | `p6_tura_ai_c`, `p6_tura_ai_d` (70 kroków puli): 07d2fbd72 |
| Nauka: stan gracza | `playerState.ts` → `d/player.rs` | `p6_1b_playerstate`: 638e90bea, edb8fb56 |
| Dyplomacja: tick, hamulec, blokady, wiarygodność | `diplomacy.ts:1810` i `diplomacy-*.ts` | `p6_tickdiplo`, `p6_wire_war_diplo`, `p6_w6s_*`, `p6_credibility`: 07d2fbd72 |
| Dyplomacja: ocena propozycji | `diplomacy-proposals.ts:1071` → `d/diplomacy.rs:3268` | `tests/diplomacy.rs`: w pliku tylko edb8fb56 |
| Dyplomacja: profil wojny i pokoju | `diplomacy-war-peace-profile.ts` | 23dd158e9 |

Starszych pinów nie ma w płytkim klonie. Nie dało się więc ustalić, czy moduły testowane na nich zmieniły się do 07d2fbd72: NIE_SPRAWDZONO.

**Bez śladu w Rust** (brak nazwy pliku webu w `src` i testach; możliwy port bez takiego odwołania):
- walka: `battle-loot`, `defenseBreakdown`, `map-rebels`, `siege-surrender-forecast`; `villageRewards` bez odwołania w `src`;
- miasta: `city-administrator` (web woła go tuż przed ekonomią, `src/main.ts:38355`; słowa „administrator” nie ma w `src`), `auto-manage`, `wonder-availability`;
- dyplomacja: `diplomacy-ai-balance`, `diplomacy-factors`, `diplomacy-currency-trade`, `diplomacy-deposit-trade`, `diplomacy-tech-trade`, `diplomacy-unit-transfer`, `diplomacy-sensible-deals`, `diplomacy-trade-validation`, `ai-trade-proposal`, `ai-cs-absorption`, `ai-major-absorb`. `diplomacy-ai-offer-balance` jest wspomniane w jednym pliku, zakres portu NIE_SPRAWDZONO.

## 5. Luki i podział na tematy

Wielkość: S do ok. 300 linii, M 300–800, L ponad 800 (kod i testy, szacunek).

**Odsyłacze do 10a (zarzut 5, te same tematy pod innymi numerami):** 16c = B4-C; 16d = B4-D; 19a = B4-A; 19c = B4-F; 19d-f = B4-G. Brak u 10c: B4-E (producent kontaktu, 10a §3) i B4-H/B4-I (10a §3). Jedna kolejność jest w `13-plan-zbiorczy.md` §2.

### Poz. 16 — WALKA
| Luka | Rust | Web |
|---|---|---|
| Dane jednostek i kontr starsze niż pin | `d/siege_battle_session.rs:217` | `data/counters.json:87`, `data/units.json:743` |
| Atak AI na jednostkę człowieka odkładany bez skutku | `d/ai_turn_attack.rs:492` | `src/main.ts:34046` |
| Atak AI na ufortyfikowane miasto odkładany | `d/ai_turn_attack.rs:474` | `src/main.ts:33802` |
| Cichy szturm AI z bitwą: `StormDeferred` | `d/ai_auto_siege.rs:17` (odstępstwo 1 w nagłówku) | `src/main.ts:36596`, `:36730` |
| Zdobycie miasta AI przez AI zwraca błąd D-ZMA-7 | `d/city_capture_apply.rs:1528-1531` | `src/main.ts:35986` |
| Łupy, odwrót, awans weterana, premia trudności w bitwie AI | `d/ai_turn_attack.rs:20-22` | `src/main.ts:33964` |

| Kolejność | Temat | Pliki | Wielkość |
|---|---|---|---|
| 16a | Repin `units.json`, `counters.json`, `combat-params.json` i tabel pochodnych jednostek | `data/`, `tests/data_*`, `tests/p6_1d_civ_bonuses.rs:161` i `tests/p6_1d_vectors/web-vectors.json` (`dataFnv.units` = `5049afb95122976d`, hash pinu `642eb20f6bd9e320`) | M; **nie startuje przed decyzją D6 w 13**: repin zmienia hash zapisany w wektorze |
| 16b | Test tabelaryczny jednostka × jednostka przez dane sesji bitwy | nowy test i generator | M |
| 16c | Zdobycie AI–AI z auto-pokojem (D-ZMA-7) | `d/city_capture_apply.rs` | M |
| 16d | Cichy szturm AI z bitwą | `d/ai_auto_siege.rs` | M/L |
| 16e | Premie struktur, łupy, odwrót, weteran | `d/ai_turn_attack.rs` | M |
| 16f | Atak AI na człowieka (po decyzji P1) | `d/ai_turn_attack.rs`, most | L |

### Poz. 17 — PRODUKCJA I WZROST
| Luka | Rust | Web |
|---|---|---|
| Ekonomia miast bez wołającego | `d/turn_economy_wire.rs:234` | `src/main.ts:38356` |
| Kolejki budynków się nie posuwają | `d/production_queue.rs:394` | `src/main.ts:39765` |
| Ludność nie rośnie | `d/turn_economy_post.rs:245` | `src/main.ts:39930` |
| Planista AI dostaje w adapterze uproszczony katalog produkcji | `d/ai_turn_exec.rs:206`, `:380` | `src/game/production.ts` |
| Most nie ma komend produkcji, budowy ani podziału pracy | `src/bridge.rs:49-183` | `src/main.ts:44574` (przykład: wykup) |
| Brak administratora miasta | brak | `src/game/city-administrator.ts` |

| Kolejność | Temat | Pliki | Wielkość |
|---|---|---|---|
| 17a | Repin `econ-params.json` i `terrain-improvements.json` oraz parser (zarzut 8): pola `ai_rush_jednostka_rezerwa_zlota` i `ai_rush_jednostka_max_na_ture` są w Rust (`rust-port/engine/data/econ-params.json:655,662`), w pinie ich nie ma, a pola struktury nie mają `#[serde(default)]` (`rust-port/engine/src/data/economy_society.rs:310-313`) | `data/`, `src/data/economy_society.rs`, testy | S/M; decyzja D6 jak 16a |
| 17b | Ponowne wygenerowanie wektorów ekonomii, wzrostu i produkcji na 07d2fbd72 | `tests/p6_7a_*`, `p6_8a_*`, `p6_adv_city_econ_*` | L, dzielić po module |
| 17c | Adapter stanu sesji na wejście ekonomii, bez zmiany tury | nowy moduł | L |
| 17d | Ekonomia i bankowanie w fazie Economy, sejw. To jest EKON-A (podtemat 17; zakres do rozstrzygnięcia przez orkiestratora, D7 w 13) | `d/playable.rs` | M |
| 17e | Kolejki i wzrost w fazie Production | `d/playable.rs`, `d/production_queue.rs` | M |
| 17f | Deficyt złota, utrzymanie, głód armii | `d/turn_economy_post.rs` | M |
| 17g | Administrator miasta | nowy moduł, dane | M |
| 17h | Komendy mostu: kolejka, wykup, podział pracy | `src/bridge.rs` | M |

Zależności: 17c wymaga ulepszeń, pól pracy i dróg w stanie sesji. Port jest stratny co do terenu: 4 typy zamiast 8 i lasu (`d/playable_map_gen.rs`, nagłówek „Luki wzgledem webu”), więc plony z mapy sesji nie będą równe webowi bez pracy z D4 i poz. 13.

### Poz. 18 — NAUKA
Koszty z `data/derived/research-costs.json` przeliczono wzorem `src/game/difficulty-cost.ts:86-101` na `tech.json` z pinu: 32 technologie × 15 wariantów, **0 różnic**, mimo że tabela deklaruje pin 638e90bea.

| Luka | Rust | Web |
|---|---|---|
| Nauka AI z miast stale równa 0 | `d/ai_turn_research.rs:414` | `src/main.ts:38981` |
| Gracz nie bada: brak kroku w turze i komendy mostu | `d/playable.rs:2314`, `src/bridge.rs:49-183` | `src/main.ts:39013` |
| Epoka AI nie wynika z badań | `d/ai_turn_research.rs` (opis `run_ai_research_selection`) | `src/main.ts:34917-34970` |

| Kolejność | Temat | Pliki | Wielkość |
|---|---|---|---|
| 18a | Test tabelaryczny kosztów i wymagań drzewa na pinie | nowy test | S |
| 18b | Nauka z miast do puli AI (po 17d) | `d/ai_turn_research.rs` | S |
| 18c | Badania gracza w turze i sejwie | `d/playable.rs` | M |
| 18d | Epoka właściciela z badań i cudu epoki | `d/turn_war_epoch.rs`, `d/ai_turn_research.rs` | M |
| 18e | Komendy mostu: wybór i kolejka badań | `src/bridge.rs` | S/M |

### Poz. 19 — DYPLOMACJA AI
| Luka | Rust | Web |
|---|---|---|
| Wojna z hamulca zapisuje tylko `brake_phase.at_war` | `d/ai_diplomacy_turn.rs:254`, `d/turn_war_pipeline.rs:415-425` | relacja, umowy i sojusze: `src/main.ts:11650-11732` |
| AI czyta wojnę z relacji, więc nie widzi wojny z hamulca | `d/ai_turn_core.rs:428-433`, `d/ai_auto_siege.rs:91-101` | `setDiploRelation` w `processDiploCrisisQueue`, `src/main.ts:11705-11710` |
| Brak `decideAIDiplomacy` (jest tylko blok oferty miasta za pokój, niepodłączony) | `d/ai_peace_city_offer.rs:5-9` | `src/game/ai.ts:6818`, `src/main.ts:41787` |
| Wojny wymuszone epoki niepodłączone | `d/war_turn_forced.rs` | `src/main.ts:41820` (rejon) |
| Handel, religia i dobra wola w ticku mają wartości domyślne | `d/turn_war_inputs.rs:104` | `src/main.ts:11734-11740` |
| Wypowiedzenie wojny przez gracza odrzucane | `src/bridge.rs:1661` | `src/main.ts:13152` |

Pierwsze dwa wiersze to wniosek z odczytu: w potoku tury nie znalazłem zapisu relacji po deklaracji. Nie potwierdziłem tego uruchomieniem.

| Kolejność | Temat | Pliki | Wielkość |
|---|---|---|---|
| 19a | Skutki wojny z hamulca: relacja, zerwanie umów, sojusze | `d/turn_war_pipeline.rs` | M |
| 19b | `DeclareWar` przez istniejące `declare_war_by_player` | `src/bridge.rs`, `d/diplomacy_player_war.rs:311` | S/M |
| 19c | Wojny wymuszone epoki w turze | `d/war_turn_forced.rs` | M |
| 19d | `decideAIDiplomacy`: pokój i wojna | nowy moduł | L |
| 19e | `decideAIDiplomacy`: umowy, handel, daniny; wykonanie AI–AI | nowy moduł | L, dzielić |
| 19f | Oferty AI dla gracza: skrzynka i most (D3) | most, stan | L |
| 19g | Test oceny propozycji na 07d2fbd72 | `tests/diplomacy.rs` | M |

### Poz. 20 — SYMULACJA 100 TUR
- **Co jest:** krótkie testy `advance_turn`, np. 3 tury (`tests/p6_tura_ai_a.rs`, `tests/p6_wire_war_pipeline.rs:291`) i do 6 kolejnych ticków oblężenia (`tests/p6_tura_ai_db3.rs:808`). 70 kroków w `tests/p6_tura_ai_d.rs:115` dotyczy samej puli nauki, nie całej gry.
- **Czego brakuje:**
  1. ekonomii i produkcji (17d, 17e);
  2. skutków wojny z hamulca (19a) i zdobyć AI–AI (16c);
  3. trybu bez człowieka: sesja zawsze tworzy gracza-człowieka (`d/playable.rs:1652`), `ai_owner_list` go pomija, a przy miastach AI jego brak daje błąd `NoHumanPlayer` (`d/turn_war_inputs.rs:830`);
  4. barbarzyńców (poz. 8 i 9);
  5. statystyk na turę.

| Źródło niedeterminizmu | Stan |
|---|---|
| Ziarno 0 → czas systemowy (`d/playable_map_gen.rs:590`) | realne; test musi podać ziarno różne od 0 |
| Los auto-bitwy AI | w Rust deterministyczny z tury i id (`d/ai_turn_attack.rs:243`); web używa `Math.random` (`src/game/auto-battle-power.ts:155`) |
| Iteracja po `HashMap`/`HashSet` | przegląd wzorcem tekstowym: w turze AI jedno miejsce (`d/ai_turn_core/overlays.rs:407`), wynik niezależny od kolejności; reszta trafień, głównie generator mapy: NIE_SPRAWDZONO |
| Id jednostek w webie | `Math.random` (`src/main.ts:39827`), więc porównanie 1:1 z webem wymaga podstawienia generatora losowego |

| Kolejność | Temat | Wielkość |
|---|---|---|
| 20a | Już teraz: 100 tur, kilka ziaren, brak paniki i błędu, dwa przebiegi z identycznym sejwem | S |
| 20b | Statystyki na turę: miasta, ludność, wojny, technologie, skarbce | S |
| 20c | Tryb widza bez człowieka (po decyzji P2) | M |
| 20d | Progi sensowności po 17, 18, 19 (np. ludność rośnie, są wojny) | S |

20a nie wymaga innych tematów i może wykryć błędy tury. Nie dowodzi parytetu.

## 6. Zalecana kolejność między pozycjami

1. 20a i 18a — małe, niezależne. 16a i 17a (repin) NIE są małe ani niezależne: zmieniają wektory webowe, więc czekają na decyzję D6 w 13 (zarzut 2).
2. 19a i 16c — AI zaczyna realnie prowadzić wojny.
3. 17b → 17c → 17d → 17e — największa luka; blokuje 18b, 18d i sens 20d.
4. 18b, 18c, 19c, 19d, 16d.
5. 17f–17h, 18d, 18e, 19b, 19e–19g, 16e, 16f, 20b–20d.

## 7. Decyzje produktowe (kandydaci na DECISION_REQUIRED)

- **P1.** Atak AI na jednostkę człowieka: ręczna bitwa jak w webie czy na razie auto-bitwa mocy? (To samo pytanie co 10a P2, zarzut 5; w 13 jako D2.)
- **P2.** Czy dopuszczamy sesję bez człowieka (tryb widza), czy symulacja ma bezczynnego gracza?
- **P3.** Los auto-bitwy: zachować deterministyczny los w Rust jako świadome odstępstwo od `Math.random`?

## 8. Znaleziska spoza przydziału

- **Z1.** `tests/data_compliance.rs` pilnuje pinu edb8fb56 i nie wykrywa dryfu 11 plików. Kandydat dla D5: bramka porównująca `data/` z pinem, z listą dozwolonych różnic (`id`).
- **Z2.** Nagłówek `d/ai_turn_research.rs` mówi, że sesja nie ma puli Nauki AI, a kod niżej ją prowadzi (`:419`). Komentarz jest nieaktualny.
- **Z3.** `ui-params.json` ma o 2 ustawienia nowej gry mniej niż pin (poz. 4–6 D6, D3).

## 9. NIE_SPRAWDZONO

- Czy testy przechodzą (cargo wyłączone z tematu).
- Zgodność tabel `data/derived/` z pinem poza kosztami badań i pięcioma plikami z §3; w `unit-gold-costs.json` potwierdzono tylko złą epokę Konnicy i Jeźdźca chińskiego.
- Pełny przebieg ataku gracza w polu; w moście nie ma osobnej komendy ataku poza szturmem oblężniczym.
- Zakres portu modułów, które wspominają plik webu, ale nie opisują pominięć.

ZMIANY: tylko ten plik raportu.
COMMIT: brak
TESTY: nie uruchamiano (temat tylko do odczytu); skrypt porównania danych i kosztów badań: wyniki w §3 i §5.
BLOKADY: brak; starsze piny niedostępne w płytkim klonie.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-A-20261221
GOAL: Czesc A tury AI jak web (pin 07d2fbd72): (1) pula Nauki AI (kumulacja i konczenie badan), (2) zakup jednostek AI za zloto w advance_turn.

ZMIANY/COMMIT (wszystko w rust-port/engine, allowlista zachowana; renderer/src-tauri/JSON budynkow nietkniete):
- src/domain/ai_turn_research.rs: pula Nauki per wlasciciel (`ai_science_pool_by_owner`), `run_owner_research` (PlayerRules::research_step na PlayerState z puli, jak runAiResearchForOwner main.ts:34917-34970), `difficulty_science_bonus` (0/1/2 wg ai-params trudnosc_poziom{1,2,3}_bonus_nauka), `run_ai_research_selection` (bank + research + zapis puli/zbadanych/biezacego).
- src/domain/ai_turn_purchase.rs (NOWY): `exec_ai_unit_purchase` (lancuch bramek jak purchaseRecruitmentUnit: skarbiec, wlasne miasto, oblezenie, limit stosu z kolejka, Siege odrzucone, limit Super-jednostek, Naval bez wody, manpower imperium, zapas miast; efekty: manpower, zloto, zapas, enqueue_recruitment), `unit_gold_cost` (replace_money_cost), `complete_ai_recruitment` (faza ECONOMY: kolejka -> jednostka w miescie, pojemnosc 1/ture * prod_szybkosc_jednostki_proc, blokada przy oblezeniu / pelnym stosie, pelny ruch).
- src/domain/ai_turn_exec.rs: gałąź Build jednostki wola exec_ai_unit_purchase (raport: purchased/purchase_declined zamiast deferred), faza: researched, recruited; kolejnosc: badania -> ukonczenie rekrutacji -> decyzje AI.
- src/domain/ai_turn_core.rs: `ai_param`/`difficulty_level` pub(crate), `owner_epoch`.
- src/domain/playable.rs: PlayableReplaceEconomy + `ai_science_pool_by_owner`, `manpower_by_city` (serde default, skip-if-empty => stare sejwy bez zmian).
- src/domain/mod.rs: `pub mod ai_turn_purchase;`.
- tests/p6_tura_ai_d.rs (20 testow), tests/p6_tura_ai_d_research_gen.ts + tests/p6_tura_ai_d_vectors/research_pool.json (wektory z prawdziwego researchStep/chooseAIResearch/difficultyScienceBonusPerTurn weba: 144 scenariusze, >=1000 ukonczen).
- Zaktualizowane istniejace testy: tests/p6_tura_ai_a.rs (deferred==0, purchase_declined==1: poprzednio zakup byl odroczony), tests/p6_r7k7c.rs (skarbiec AI: AI kupuje zwiadowce za 4 zlota -> 56/12/12 zamiast 60/20/20; web-parytet, cena 4 zmierzona unit_gold_cost).

TESTY:
- PRZED (HEAD 35c756a29): p6_tura_ai_a 13, p6_tura_ai_b 6, p6_tura_ai_c 13 passed (wszystkie OK).
- PO: lib 221 passed; p6_tura_ai_a 13, _b 6, _c 13, _d 20, p6_r7k7c 7: wszystkie OK. Pelny `cargo test --locked` wykonany per-target (592 targetow + doc, z powodu braku dysku): 0 regresji, jedyne czerwone: (1) bridge_contract — nie kompiluje sie w sparse-checkout (include_str! src-tauri/src/lib.rs poza checkoutem; bez zwiazku z tematem), (2) p6_m00_skeleton skeleton_headers_name_full_owner_ids_from_table — padl identycznie na HEAD bez moich zmian (znany P6-M00-SKELETON, rivers_e2.rs). Pierwotnie czerwony p6_r7k7c::trzy_tury... naprawiony (oczekiwany efekt zakupu, patrz wyzej).
- cargo fmt --check OK; git diff --check OK; clippy 1.100.1 `-D warnings` na lib + wszystkich targetach testowych poza bridge_contract: 0 ostrzezen (bridge_contract nie da sie skompilowac w sparse-checkout, dotyczy tylko brakujacego pliku).

BLOKADY: brak (dysk byl wąskim gardłem; rozwiazane per-target).

LUKI / UWAGI (odchylenia udokumentowane w naglowku ai_turn_purchase.rs):
- Port nie ma tiku ekonomii miast: zrodlo nauki miast = 0.0 (`ai_city_economy_science`), skarbiec AI ustawiany tylko z sejwu/setterow => w realnej grze zakup i badania AI sa nieaktywne az wejdzie ekonomia (mechanika i wektory gotowe, testowane z zasianymi wartosciami). Nauka ma tylko bonus trudnosci.
- Nie przeportowano syncOwnerEraFromResearch, ponownego sprawdzenia dostepnosci jednostki przy ukonczeniu rekrutacji, mergeCompletedAiRecruitment, isGeneral, wejscia rezerwy shouldAIPurchaseUnit (reserve None).
- Naval refuzowany spojnie z plannerem (cityHasCoastOrRiver=false). UNIT_POPULATION_COST = 0.0 (const).
- manpower_by_city: brak wpisu = pelna pula; materializowane przy dotknieciu.
- Nowy modul w domain/mod.rs, ai_param/difficulty_level pub(crate), pomiar zakupu na wektorach z calej gry weba: NIE_ZMIERZONO (wektory tylko dla puli Nauki).
- Cz. B (marchGuard, powerRank, civAiProfile, flanking, decideAIDiplomacy, siege) nie ruszana.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M08-A-20261221
GOAL: wierny port 1:1 pierwszej polowy zakresu M08 (gen-helpers.ts:11929-12474, pin 07d2fbd72) do rust-port/engine/src/domain/mapgen/deposits.rs
ZMIANY/COMMIT: 5c4ab25eec8f2a2f5cb1f033de8d1cb0d1d63937 (worktree /tmp/claude-0/s/652261097068/op-m8a-wt, galaz claude-wip/m08-a, baza 4d8a4a68e)
  - rust-port/engine/src/domain/mapgen/deposits.rs (~700 linii; mod.rs bez zmian - modul byl juz zadeklarowany)
  - rust-port/engine/tests/p6_m08_a.rs
  - rust-port/engine/tests/p6_m08_vectors/gen_m08_vectors.mjs (generator z uruchomionego weba)
  - rust-port/engine/tests/p6_m08_vectors/web-deposits-a.json (2,7 MB, 25 map, 4774 przypadki)
TESTY:
  PRZED: p6_m00_skeleton 5/5 ok; deposits.rs = 3-liniowy szkielet; testow p6_m08* = 0.
  PO: cargo test --locked --test 'p6_m08*' --test p6_m00_skeleton: skeleton 5/5 ok, p6_m08_a 3/3 ok (deposits_match_web_vectors, rules_constants_match_web, missing_rule_error_text_and_owce_bydlo).
  cargo fmt --check: czysto. cargo clippy --locked --all-targets -- -D warnings: czysto. git diff --check: czysto.
  Pokrycie wektorow (web uruchomiony na pinie): placeDeposits 104 (ziarna: 0, 1, 12345, 0xffffffff, -5, 2^33+7, 3e9, 1.5, 0x9e3779b9; mnozniki zasobow/bazowy; reguly niestandardowe; mapa 168x120: 2287 i 5601 zloz), predykaty regul 24 (allowedOn x8, isCoastalLandHex, hexCanAcceptDeposit, hexCarriesDepositType x10 z bledem dla owce/bydlo, nakladkaBlocksDepositSpawn x8), cellCarries+cellHasForest 138, prepareTerrainForDeposit 138 (10 id), pickDepositBootstrapHex/pickDepositForceHex/forceDepositInCell po 1380 (10 id), forceAllCells 6 (caly pakiet fair play po komorkach + ratio), depositGridCoverageRatio 224 (tryby default/custom/dups/dupsAll/owce(blad)/empty/before; cellSize 2..12). Porownania: dokladna liczba rand() (rc) dla placeDeposits i funkcji wymuszania, pelny diff terenu/nakladki/zloze/zlozeMinEra, floaty bitowo (to_bits), inwariant has_deposit <=> truthy zloze sprawdzany przy kazdym snapshocie. Generator deterministyczny (dwa przebiegi = ten sam MD5).
  Mutacje reczne (14, na deposits.rs, kazda przywrocona): ZABITE 11: sortowanie bootstrap rosnaco, ziarno xor, nakladka ruda nie blokuje, minEra zelazo 2, brak trim, brak dedup w ratio (po dodaniu trybu dupsAll i cellSize 2), teren cyny w prepare, brak warunku nadmorskiego (sol), brak bootstrapu w forceDepositInCell, kolejnosc sprawdzen w hexCarriesDepositType, brak pominiecia wody w bootstrap. PRZEZYLY 3 - rownowazne z konstrukcji: szum 0.2->0.3 (szum < 1 nigdy nie przekracza bonusow calkowitych), bonus rzeki gliny +2->+1 (kazdy kandydat gliny ma rzeke z definicji allowedOn, bonus stala), brak min(1, ...) (rand() < 1 wiec rzut >= 1 zawsze udany).
BLOKADY: brak.
UWAGI / ODSTEPSTWA (do oceny):
  1. PODZIAL A/B inny niz "pierwsza polowa wg kolejnosci pliku": topUpRiverGridCoverage (:11932-:12079, pierwsza w pliku) wola enforceMaxDryLowlandPatches (:10895) i ensureRiverGridAndProximity (:11172) z zakresu M07E2 (rivers_e2.rs to jeszcze 3-liniowy szkielet) - nie da sie jej wiernie przeniesc przed M07E2. Granica: A = :12080-:12474 (caly blok zloz: HexWithZloze, DepositRule, BASE_DEPOSIT_RULES/DEPOSIT_RULES, placeDeposits :12224, FAIR_PLAY_DEPOSIT_IDS :12286, depositRuleById .. forceDepositOnHex :12290-:12343, prepareTerrainForDeposit :12345, pickDepositBootstrapHex :12377, forceDepositInCell :12408, pickDepositForceHex :12423, cellHasForest :12447, depositGridCoverageRatio :12457-:12474). B = tylko topUpRiverGridCoverage (:11932-:12079), po integracji M07E2 (reszta zaleznosci - perf, cele masy, push*, finalize* - jest w rivers_e1/rivers_c/rivers_d). A jest wiec wieksze niz polowa; wszystko co dalo sie wiernie zrobic bez M07E2 jest zrobione.
  2. Model danych: TerrainHex (terrain_class.rs, poza allowlista) ma tylko flage has_deposit, bez nazwy zloza i zlozeMinEra. Nazwa i minEra leza w DepositMeta (HashMap klucz "q,r"), has_deposit utrzymywane w zgodzie (inwariant w testach). M18 musi przekazywac pare (HexRecord, DepositMeta) przez potok; alternatywa na pozniej: rozszerzyc TerrainHex (poza zakresem M08).
  3. Dodatkowe API poza webem: place_deposits_counted (zwraca licznik rand(), place_deposits deleguje) - do testow zgodnosci liczby losowan.
  4. mapGenAllDepositRarities: wartosci z danych (deposit_rules w map-gen-params.json; wg tych danych miedz 0.3, konie 0.025, cyna 0.06 - test constants porownuje z uruchomionym webem). owce/bydlo nie maja regul (jak w webie; depositRuleById zwraca blad "Brak reguły złoża: <id>").
RUNDY: 1/5
NASTEPNY KROK: Evaluator R1 (weryfikacja w worktree op-m8a-wt, commit 5c4ab25ee); po integracji M07E2 dispatch M08-B (topUpRiverGridCoverage).
DEPLOY/PUSH: NIE WYKONANO

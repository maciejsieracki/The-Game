# English translations of Polish DATA strings shown by frontend-v2 (R-CLAUDE-I18N-TEKSTY-UI-A-20261222).
# The Polish source of truth is the data itself (Rust catalog `uiParams`, web pin gra/data/ui-params.json),
# so there is no pl/data.ftl: in PL the data string is shown unchanged. Keys: `data-setting-<key>-…`,
# option/description ids = slug of the Polish option value (src/ui/dataText.ts). Difficulty descriptions
# are replaced by `ng-difficulty-desc-*` (newgame.ftl).

data-menu-stage-alfa = alpha

data-power-label-moc = Power

data-setting-difficulty-label = Difficulty level
data-setting-difficulty-opt-latwy = Easy
data-setting-difficulty-opt-normalny = Normal
data-setting-difficulty-opt-trudny = Hard

data-setting-map_size-label = Map size
data-setting-map_size-opt-malenki = Tiny
data-setting-map_size-opt-maly = Small
data-setting-map_size-opt-standardowy = Standard
data-setting-map_size-opt-duzy = Large
data-setting-map_size-opt-ogromny = Huge
data-setting-map_size-opt-super_huge = Super Huge
data-setting-map_size-desc-malenki = ~1000 hexes (38×26)
data-setting-map_size-desc-maly = ~2000 hexes (54×37)
data-setting-map_size-desc-standardowy = ~5000 hexes (84×60)
data-setting-map_size-desc-duzy = ~10000 hexes (120×84)
data-setting-map_size-desc-ogromny = ~20000 hexes (168×119)
data-setting-map_size-desc-super_huge = ~80000 hexes (336×238)

data-setting-world_type-label = World type
data-setting-world_type-opt-kontynenty = Continents
data-setting-world_type-opt-pangea = Pangaea
data-setting-world_type-opt-wyspy = Islands
data-setting-world_type-opt-ziemia = Earth
data-setting-world_type-desc-kontynenty = Several separate continents
data-setting-world_type-desc-pangea = One large landmass
data-setting-world_type-desc-wyspy = An archipelago of islands
data-setting-world_type-desc-ziemia = Earth layout preset

data-setting-game_speed-label = Game speed
data-setting-game_speed-opt-standardowa = Standard
data-setting-game_speed-opt-szybka = Fast
data-setting-game_speed-opt-dluga = Long
data-setting-game_speed-desc-standardowa = 2× research cost (slower science progress)
data-setting-game_speed-desc-szybka = Costs from the panel — fast pace
data-setting-game_speed-desc-dluga = 4× research cost (longest game)

data-setting-city_states_count-label = City-states

data-setting-deals_end_turn_gate-label = Require resolving trade offers before ending the turn
data-setting-deals_end_turn_gate-opt-wlaczona = Enabled
data-setting-deals_end_turn_gate-opt-wylaczona = Disabled
data-setting-deals_end_turn_gate-desc-wlaczona = While an AI trade offer is pending you cannot end the turn (accept, change or reject it)
data-setting-deals_end_turn_gate-desc-wylaczona = AI trade offers do not block the end of turn

data-setting-player_epoch_war-label = Epoch war involving the player
data-setting-player_epoch_war-opt-wlaczona = Enabled
data-setting-player_epoch_war-opt-wylaczona = Disabled
data-setting-player_epoch_war-desc-wlaczona = The player takes part in the epoch war (nearest civilization, even undiscovered)
data-setting-player_epoch_war-desc-wylaczona = The player is not a target of the epoch war (wars between AI only)

data-setting-civ_types_count-label = Number of civilizations

data-setting-resources_density-label = Resources on the map
data-setting-resources_density-opt-malo = Few
data-setting-resources_density-opt-normalnie = Normal
data-setting-resources_density-opt-duzo = Many
data-setting-resources_density-desc-malo = Rarer ore, cattle, clay…
data-setting-resources_density-desc-normalnie = Default deposit density
data-setting-resources_density-desc-duzo = A richer resource map

data-setting-rivers_density-label = Rivers
data-setting-rivers_density-opt-malo = Few
data-setting-rivers_density-opt-normalnie = Normal
data-setting-rivers_density-opt-duzo = Many
data-setting-rivers_density-desc-malo = Shorter river networks
data-setting-rivers_density-desc-normalnie = Standard number of rivers
data-setting-rivers_density-desc-duzo = More rivers on land

data-setting-desert_density-label = Deserts
data-setting-desert_density-opt-malo = Few
data-setting-desert_density-opt-normalnie = Normal
data-setting-desert_density-opt-duzo = Many
data-setting-desert_density-desc-malo = Fewer dry belts
data-setting-desert_density-desc-normalnie = Typical desert share
data-setting-desert_density-desc-duzo = More desert hexes

data-setting-map_quality-label = Map graphics quality
data-setting-map_quality-opt-niska = Low
data-setting-map_quality-opt-srednia = Medium
data-setting-map_quality-opt-wysoka = High
data-setting-map_quality-desc-niska = Less 3D detail — a faster map
data-setting-map_quality-desc-srednia = Default quality
data-setting-map_quality-desc-wysoka = Full trees and decorations

data-setting-forest_density-label = Forest
data-setting-forest_density-opt-malo = Few
data-setting-forest_density-opt-normalnie = Normal
data-setting-forest_density-opt-duzo = Many
data-setting-forest_density-desc-malo = Fewer forest hexes (sawmill, logging)
data-setting-forest_density-desc-normalnie = Standard forest on the map
data-setting-forest_density-desc-duzo = More forest on the map

data-setting-relief_density-label = Mountains and hills
data-setting-relief_density-opt-malo = Few
data-setting-relief_density-opt-normalnie = Normal
data-setting-relief_density-opt-duzo = Many
data-setting-relief_density-desc-malo = Flat lands — fewer river sources
data-setting-relief_density-desc-normalnie = Typical share of mountain belts
data-setting-relief_density-desc-duzo = More mountains and hills — more rivers

data-setting-village_rewards_enabled-label = Reward huts
data-setting-village_rewards_enabled-opt-wlaczone = Enabled
data-setting-village_rewards_enabled-opt-wylaczone = Disabled
data-setting-village_rewards_enabled-desc-wlaczone = Villages on the map give rewards (gold, units, technology)
data-setting-village_rewards_enabled-desc-wylaczone = No villages on the map

data-setting-auto_build_enabled-label = Build automation
data-setting-auto_build_enabled-opt-wlaczona = Enabled
data-setting-auto_build_enabled-opt-wylaczona = Disabled
data-setting-auto_build_enabled-desc-wlaczona = Auto-building in cities and auto tile improvements work for you (AI builds as before)
data-setting-auto_build_enabled-desc-wylaczona = You build buildings and tile improvements manually; the "Auto" buttons are unavailable

data-setting-fog_reveal_key_f-label = Reveal the map with the F key (test mode)
data-setting-fog_reveal_key_f-opt-wlaczone = Enabled
data-setting-fog_reveal_key_f-opt-wylaczone = Disabled
data-setting-fog_reveal_key_f-desc-wlaczone = The F key reveals the whole map (disables fog of war) — testing only
data-setting-fog_reveal_key_f-desc-wylaczone = The F key does nothing; fog of war works normally

# R-CLAUDE-D5-I18N-TEKSTY-SILNIK (runda 2, K2): dane cywilizacji z civs.json (PL = dane silnika). Klucz = dataSlug wartości PL.
data-civ-name-grecy = Greeks
data-civ-name-rzymianie = Romans
data-civ-name-chinczycy = Chinese
data-civ-name-inkowie = Incas
data-civ-name-zulusi = Zulu
data-civ-name-egipt = Egypt
data-civ-name-sumerowie = Sumerians
data-civ-name-celtowie = Celts
data-civ-name-germanie = Germanic tribes
data-civ-name-harappa = Harappa
data-civ-name-hetyci = Hittites
data-civ-name-slowianie = Slavs
data-civ-name-babilonia = Babylonia
data-civ-name-asyria = Assyria
data-civ-name-fenicjanie = Phoenicians
data-civ-style-defensywna_piechota = defensive infantry
data-civ-style-ofensywna_piechota_inzynieria = offensive infantry + engineering
data-civ-style-dystans_kawaleria = ranged + cavalry
data-civ-style-nauka_kultura_elitarna_piechota = science/culture + elite infantry
data-civ-style-szybka_agresywna_piechota = fast, aggressive infantry
data-civ-style-rydwany_lucznicy_dystansowi = chariots + ranged archers
data-civ-style-ciezka_piechota_lucznicy_mocne_rydwany = heavy infantry + archers + strong chariots
data-civ-style-agresywna_piechota_z_bronia_sieczna_brawurowa_szarza = aggressive infantry with slashing weapons; reckless charge
data-civ-style-piechota_lesna_zasadzki_i_furia_bojowa = forest infantry; ambushes and battle fury
data-civ-style-miasta_plan_handel_wewnetrzny_obrona_murow_niska_agresja_ekspansji = planned cities; domestic trade; wall defence; low expansionist aggression
data-civ-style-charyotycy_fortyfikacje_gorskie_traktaty_obrona = charioteers; mountain fortifications; treaties; defence
data-civ-style-osady_lesne_liczna_piechota_ekspansja_wschodnia = forest settlements; numerous infantry; eastward expansion
data-civ-style-prawo_astronomia_kaplani_nauka_i_dyplomacja = law, astronomy, priests; science and diplomacy
data-civ-style-imperium_obleznicze_lucznicy_podboj = siege empire; archers; conquest
data-civ-style-handel_morski_kolonie_barter = sea trade; colonies; barter
data-civ-unit-falanga_hoplita = Phalanx (Hoplite)
data-civ-unit-legion_legionista = Legion (Legionary)
data-civ-unit-jezdziec_chinski = Chinese horseman
data-civ-unit-chaska_maczuga_gwiazdzista_krolewska_gwardia_elita = Chaska (star club) + Royal Guard (elite)
data-civ-unit-impi = Impi
data-civ-unit-medzaj_gwardia_faraona = Medjay (Pharaoh's Guard)
data-civ-unit-gwardia_krolewska_sumeru = Royal Guard of Sumer
data-civ-unit-soldurii = Soldurii
data-civ-unit-wojownik_germanski_framea = Germanic warrior (framea)
data-civ-unit-straznik_bram_harappy = Gatekeeper of Harappa
data-civ-unit-rydwan_kapadokijski = Cappadocian chariot
data-civ-unit-druzynnik = Druzhinnik
data-civ-unit-gwardia_ishtar = Guard of Ishtar
data-civ-unit-lucznik_asyryjski = Assyrian archer
data-civ-unit-tyrski_miecznik = Tyrian swordsman

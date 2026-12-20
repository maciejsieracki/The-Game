//! R-CLAUDE-SESJA-AI-A-20261220: implementacja [`CityNamePicker`] nad pulami nazw (`city_names.rs`).
//!
//! Web (pin `07d2fbd72`, `gra/src/game/cluster-start.ts:195-230`, `R-WEB-CITY-NAME-UNIQUE-FOREVER-Q1`):
//! `acceptedNamesGlobal = new Set([spawnPlan.playerStartCityName])` - JEDEN globalny zbior uzytych
//! nazw (pule cywilizacji sie nakladaja), a nazwa slotu to
//! `pickNextCityName(pools, slot.typ, usedNames, slot.nazwaMiasta || 'Miasto')`; po wyborze nazwa
//! trafia do zbioru. `start_position::build_cluster_start_plan` (pin `edb8fb56`) liczy zbior uzytych
//! nazw per cywilizacje, wiec ten picker TRZYMA zbior globalny sam i ignoruje `used_names` z wywolania.

use std::collections::HashSet;

use super::city_names::{pick_next_city_name, CityNamesPoolsData};
use super::start_position::CityNamePicker;

/// Picker nazw z globalnym zbiorem uzytych nazw (zasiany nazwa miasta startowego gracza).
pub struct StartCityNamePicker<'a> {
    pools: &'a CityNamesPoolsData,
    used: HashSet<String>,
}

impl<'a> StartCityNamePicker<'a> {
    /// `player_start_city_name` = `spawnPlan.playerStartCityName` (web zasiewa nim zbior).
    pub fn new(pools: &'a CityNamesPoolsData, player_start_city_name: &str) -> Self {
        let mut used = HashSet::new();
        used.insert(player_start_city_name.to_owned());
        Self { pools, used }
    }

    /// Nazwy wybrane dotad (wraz z nazwa miasta gracza).
    pub fn used_names(&self) -> &HashSet<String> {
        &self.used
    }
}

impl CityNamePicker for StartCityNamePicker<'_> {
    fn pick_next_city_name(
        &mut self,
        civ_typ: &str,
        _used_names: &[String],
        fallback: &str,
    ) -> String {
        let name = pick_next_city_name(self.pools, civ_typ, &self.used, Some(fallback));
        self.used.insert(name.clone());
        name
    }
}

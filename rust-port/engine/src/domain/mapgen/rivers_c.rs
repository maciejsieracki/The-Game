//! P6.M07C (czesc A): rzeki C - dopływy średnie, finalizacja ścieżek, zawijanie przy ujściu.
//! Temat wlasciciel: R-RUSTPORT-P6-M07C-RZEKI-C-DOPLYWY-SREDNIE-Q1 (realizacja: R-CLAUDE-MAPGEN-M07C-A-20261221 (A), M07C-B (reszta zakresu)).
//! Zakres web (P6-25 §6): gen-helpers.ts:7250-8337 (numery linii wg pinu `07d2fbd72`;
//! nazwy funkcji jednoznacznie wskazuja kod, numery w komentarzach funkcji to linie pinu).
//!
//! PODZIAL A/B (odczytany z pinu, wg granic funkcji):
//! - A (to, co tu): `syncRiverEdgeBonusHexes` (:7405) .. `localMainFlowDirAt` (:7779-7787),
//!   bez funkcji juz portowanych w M07B (`canReceiveRiverYieldMark`..`markRiverTransitEdgesOnPath`
//!   :7273-7404 => `rivers_b::edges`) i P4-1B-Q2 (`trimMediumTailAlongMain` :7623,
//!   `trimMediumRenderPathAtMain` :8194 => `rivers_a::render_trim`).
//! - B (M07C-B, pin :7580 + :7789-:8484): `finalizeTributaryPath` i cala reszta do
//!   `addTributariesForMainRiver` (granica z M07D: komentarz sekcji :8485 "Rzeki - rownomierna
//!   siatka"; numery P6-25 :7250-8337 sa przesuniete o ok. +150 wzgledem pinu). Zaleznosci z M07D:
//!   `buildOceanReachableRiverHexKeys` + helpery w `rivers_d.rs`.

/// Etap 2/3: spawn sredniych doplywow od main, trasowanie, finalizacja (:8000-8247).
pub mod medium;
/// Sync bonusu krawedzi, znakowanie sciezki, przycinanie pierscieni, finalizacja nurtu glownego
/// i dopływu (czesc bez zaleznosci od B/D) - gen-helpers.ts:7405-7621.
pub mod path;
/// Wybor kierunku prostopadlego do nurtu i lokalny kierunek nurtu - gen-helpers.ts:7739-7787.
pub mod perp;
/// Czyszczenie znacznikow, A* do celu, zrodlo/slad doplywu, doplywy main (:8296-8484).
pub mod trib_trace;
/// Finalizacja doplywu, junction, wzrost sredniego doplywu od main (:7580-7997, :8249-8294).
pub mod tributary;
/// Zawijanie (oxbow 1-heks) przy ujsciu / odgalezieniu sredniej - gen-helpers.ts:7639-7737.
pub mod wrap;

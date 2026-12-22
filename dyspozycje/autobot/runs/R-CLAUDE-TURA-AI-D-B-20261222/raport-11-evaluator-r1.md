STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TURA-AI-D-B-20261222
GOAL: czesc B tury AI jak web; zakres rundy 1 = B1 (marchGuard + powerRank + civAiProfile), reszta jako B2 (dopuszczone przez dispatch)
ZMIANY/COMMIT: oceniany dc009442df29786470b77201b5869a9c819b32a3 (claude-wip/tura-ai-db), baza 201bef8b5. Diff = 9 plikow, wszystkie w allowliscie (engine/src/domain/{ai_march_guard,ai_turn_profile}.rs nowe; ai_turn_core.rs, ai_turn_exec.rs, ai_turn_purchase.rs (tylko pub(crate)), mod.rs; tests/p6_tura_ai_db.rs, _gen.mjs, _vectors/vectors.json). Brak gra/, mapgen, bridge/commands. git diff --check OK.
TESTY (zmierzone przeze mnie w swiezym worktree eval-UDE-TURA-AI-D-B-20261222-r1):
- cargo fmt --check OK; cargo clippy --lib --tests -D warnings OK (kompiluje tez wszystkie 596 celow testowych).
- lib 232/232; p6_tura_ai_a 13, b 6, c 13, d 24, db 12 (wszystkie zielone).
- Parytet z webem (wektory z wykonania kodu pinu przez generator): guard 14/14, guardrand 28/28, power 6/6, powerrand 24/24, profile 14/14, profilerand 36/36 = 122/122; bez opcji B1 87/122; statystyki strazy 41/41; 45 profili civAiProfileForTyp zgodne. Zgodne z raportem operatora.
- 74 pozostale cele dotykajace AI/wojny/sesji (ai_turn, p4_1h_move*, p4_364_render*, p6_kapitulacja, p6_r7k7c*, p6_sesja_ai_*, p6_unit_replace_l3_state, p6_victory_wiring, p6_wire_war_*, playable_slice, smoke, p6_repin_b2_production): wszystkie zielone, 0 FAILED.
- Sonda wlasna (plik tymczasowy, usuniety): AiPhaseInputs::new na stanie sesji daje power Some({1:185,2:253,3:235}), power_rank 1/2, profil Some(5/4/6/5/5) - potok rank/moc/profil dziala poza wektorami.
- NIE_ZMIERZONO: pelny `cargo test` calego silnika (596 celow; 4 rdzenie) - tak samo jak operator; kompilacja wszystkich celow potwierdzona przez clippy --tests.
PORONANIE Z WEBEM (czytane z pinu 07d2fbd72): ai-march-guard.ts, power-ranking.ts, ai.ts 1021-1117/1973-1980/3194/3867/4503/4611/5832, main.ts 9854/14611/35014/40940-41054, diplomacy-border-march.ts - logika zgodna (guardedMarchPath krok po kroku, prog objazdu 1,5x+3, wyjatek wyjscia, hasAuthorizedBorderCrossing, premie panelu (p-5)*15, +40 co 3 tury, skala zalozenia 1+0,1*ekspansywnosc, +25 przy interwale, skipPatrol >=4, +0,3 wagi). Wszystkie uzycia powerRank/civAiProfile/powerOfOwner w ai.ts poza klastrem (odstepstwo 7, udokumentowane) pokryte.
USTALENIA (do naprawy przez Obrone):
1. [maly, nieudokumentowane odstepstwo] ai_march_guard.rs `AiMarchGuard::for_owner` (~l.105-112): warunek straznika = wojna z DOWOLNYM graczem z state.players. Web `atWarWithCivFor` (main.ts:35014) liczy tylko wlascicieli POSIADAJACYCH MIASTA (`cities.map(c=>c.ownerId)`), bez barbarzyncy i bez wyeliminowanych. Gracz AI/czlowiek bez miast (zlikwidowany albo jeszcze bez pierwszego miasta) z trwajacym stanem 'wojna' wlacza w porcie straznika, w webie nie. Poprawka: liczyc tylko graczy, ktorzy maja co najmniej jedno miasto w state.cities (+ test), albo jawnie udokumentowac jako odstepstwo w naglowku modulu.
2. [nit] ai_march_guard.rs for_owner: martwy kod `known` + `let _ = &known;` - usunac.
3. [nit/luka testowa] brak testu integracyjnego, ze run_ai_phase_session wylicza (z realnego stanu) power_rank/power_of_owner/civ_profile (AiPhaseInputs::opts_for) i ze wplywa to na komendy; wektory wstrzykuja opcje recznie. Dodac maly test (np. stan z wektora g01 + sprawdzenie AiPhaseInputs::new(...).power.is_some() i power_rank(owner)==Some(..)). Moja sonda pokazala, ze dziala, ale nie ma tego w repo.
4. [nit] for_owner: `engine_territory_nodes(state).ok()?` po cichu wylacza straznika przy bledzie - rozwazyc udokumentowanie.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Obrona (naprawa pkt 1-3) -> Final Control; potem B2 (obrona domu 4b2/applyHomeWarPriorities/applyArmySeeksEnemyArmy = przyczyna warrand 20/30, flanking, decideAIDiplomacy, oblezenie/szturm AI, wykonanie requestAiMarchPassage, cele klastra).
DEPLOY/PUSH: NIE WYKONANO

# Tabela dźwięków bitwy — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231 (runda 1)

Źródło wzorca: web @07d2fbd72, wyłącznie `git show 07d2fbd72:gra/src/battle/battleScene.ts`
(kopia robocza poza worktree: `/tmp/claude-0/s/463370339795/scratchpad/web-battle.ts`).
Stan portu: worktree `claude-wip/d2-bitwa-dzwieki`, baza `ede04721a5`.

Ta tabela to kryterium 1 dispatchu. Runda 1 nie wdraża dźwięku; kolumna „port po” jest
świadomie pusta i wypełniana w kolejnych rundach.

## Wiersze

| # | Dźwięk | Web: miejsce wywołania | Web: synteza (parametry) | Port przed (runda 1) | Port po | Status |
|---|---|---|---|---|---|---|
| 1 | Klawisz M (wyciszenie sfx+muzyki, jeden przełącznik) | `battleScene.ts:10936-10949` (`_onKeyMute`), rejestracja `:3517`, zdjęcie `:3780` | pomija `isEditableTarget`, Ctrl/Meta/Alt; `preventDefault`; ustawia `_sfxMuted`, `_musicMuted`, `_audioMuted` | Brak obsługi. `mod.rs:1389` mapuje klawisz `m`/`KeyM` na `battleKey`, ale żaden handler audio go nie odbiera. `window_keys.rs` nie zawiera M. | — | RÓŻNICA (brak implementacji) |
| 2 | Przełączniki Muzyka/Efekty w zębatce | `battleScene.ts:10951-10965` (`_toggleSfx`, `_toggleMusic`), `:3280,3284` | ustawia gain master i ambient | Brak. Port nie ma `AudioContext` ani `GainNode` (grep po `frontend-v2/src`: zero trafień). | — | RÓŻNICA |
| 3 | Gest audio (pierwsze kliknięcie/klawisz) tworzy kontekst i startuje tło | `battleScene.ts:10991-10994`, rejestracja `:3523-3524`, `_ensureAudio` `:10997` | `AudioContext` przy pierwszym geście; `resume()` | Brak. | — | RÓŻNICA |
| 4 | Gain master i ambient | `_applyAudioGains` (`battleScene.ts:10975-10989`), `_ambBaseGain` `:11022` | master 0.25 (0 gdy wyciszone); ambient 0.05 | Brak. | — | RÓŻNICA |
| 5 | Szum (bufor) dla trafień i strzałów | `_noiseBuf` `:11025` | bufor szumu, współdzielony | Brak. | — | RÓŻNICA |
| 6 | Cios wręcz (clash) | `_sfxMelee` `:11043-11078`; wywołanie `:8812` w `_singleBlow` (`if (!ranged)`; cios dystansowy ma własny świst) | 3 parcjały 2100/3100/4500 Hz (triangle + 2×sine), losowe odstrojenie ±8%, obwiednia 0.003 s atak, zanik 0.18–0.30 s, szczyt 0.20/(1+i·0.2); szum HP 3000 Hz, szczyt 0.18, zanik 0.03 s. Limit: 40 ms; przy `speedMul>=16` przepuszcza 18% | Brak wywołań. Rust emituje `SceneCall::LungeStart` (`renderer/src/battle/playback.rs`), ale nikt nie zamienia go na dźwięk. | — | BRAK ŹRÓDŁA po stronie frontu; do rozstrzygnięcia w rundzie 2 |
| 7 | Strzał dystansowy (świst) | `_sfxShot` `:11080-11114`; wywołania `:4260` (wieża), `:9220` (`_doRangedAttack` 3D) | sine 1900→650 Hz (±7%) dur 0.18–0.22 s, szczyt 0.30; szum bandpass Q=3 2300→1500 Hz, szczyt 0.14. Limit 50 ms; `speedMul>=16` przepuszcza 25% | Brak wywołań. Rust: `SceneCall::UnitProjectile` / `TowerProjectile` — bez dźwięku. | — | BRAK ŹRÓDŁA po stronie frontu |
| 8 | Śmierć jednostki (uderzenie) | `_sfxDeath` `:11116-11132`; wywołanie `:9933` (ścieżka zdjęcia jednostki, nazwa funkcji do odczytu w rundzie 2) | sine 150–180 Hz → 55 Hz w 0.18 s, szczyt 0.8, zanik 0.22 s; `speedMul>=16` przepuszcza 30% | Brak wywołań. Rust: `SceneCall::KillUnit` — bez dźwięku. | — | BRAK ŹRÓDŁA po stronie frontu |
| 9 | Ucieczka (rout) | `_sfxRout` `:11134-11151`; wywołanie `:9801` (`_startRout`, `if (!this._autoBatchPlanning)`) | sawtooth 280–310 → 90 Hz w 0.45 s, LP 900 Hz, szczyt 0.45, zanik 0.5 s; `speedMul>=16` przepuszcza 40% | Rust: `SceneCall::RoutSfx` (`playback.rs:990`, `:217-218`) jest emitowany, ale nic go nie konsumuje. | — | BRAK ŹRÓDŁA po stronie frontu (zdarzenie istnieje w Rust) |
| 10 | Taran (uderzenie w bramę) | `_sfxRamImpact` `:7366`; wywołanie `:7324` (`_attackGate`) | ciężki boom sine ok. 60 Hz (`:7368`); obwiednia do odczytu w rundzie 2 | Rust: `SceneCall::RamStart` — bez dźwięku. | — | BRAK ŹRÓDŁA po stronie frontu |
| 11 | Katapulta (uderzenie w mur) | `_sfxCatapultImpact` `:7608`; wywołanie `:7598` | boom 80 Hz + szum (`:7608`); obwiednia do odczytu w rundzie 2 | Rust: `SceneCall::BoulderLaunch` / `WallHit` — bez dźwięku. | — | BRAK ŹRÓDŁA po stronie frontu |
| 12 | Zwycięstwo (fanfara 392/523/659 Hz, co 0.13 s) | `_sfxVictory` `:11153-11174`; wywołanie `:10673` | triangle, szczyt 0.5, zanik 0.28 s | Nie sprawdzono w tej rundzie, czy port ma zdarzenie końca bitwy dla frontu. | — | NIE SPRAWDZONO (runda 2) |
| 13 | Tło (drone + powolny bęben) | `_startAmbient` `:11176` (start po geście lub po M) | niski drone, okresowy bęben, przesunięcie wysokości wg `terrain` (epoka) | Brak. | — | RÓŻNICA |
| 14 | Limit kontekstu po końcu bitwy | `battleScene.ts:3780-3785` (zdjęcie listenerów) | — | Brak kontekstu, więc brak wycieku. | — | DO WERYFIKACJI po wdrożeniu |

## Wnioski z pomiaru PRZED

- Port nie ma żadnej warstwy dźwięku: zero `AudioContext`, zero `GainNode`, zero wywołań `_sfx*` i zero obsługi klawisza M w audio.
- Playback w `rust-port/renderer/src/battle/playback.rs` już emituje zdarzenia odpowiadające wierszom 6, 7, 8, 9, 10, 11 (`LungeStart`, `UnitProjectile`, `TowerProjectile`, `KillUnit`, `RoutSfx`, `RamStart`, `BoulderLaunch`/`WallHit`). Brakuje łącznika: zdarzenia nie wychodzą do frontu jako zdarzenia dźwiękowe.
- Wiersz 12 (zwycięstwo) wymaga sprawdzenia źródła końca bitwy w porcie.
- Parametry syntezy z weba są znane i kompletne dla wierszy 1–9 i 12–13. Dla 10–11 trzeba odczytać pełne bloki `:7366-7390` i `:7608-7625` w kolejnej rundzie.

## Kryteria dispatchu — stan

1. Tabela: wykonana (ta plik). Kolumna „port po” pusta: zgodnie z wykonanym zakresem rundy 1.
2. Parametry syntezy identyczne z webem: NIE ZROBIONE.
3. M w oknie main i 3D: NIE ZROBIONE.
4. Koniec bitwy milknie, brak dubli: NIE ZROBIONE.
5. Test przez prawdziwy kod frontu z atrapą AudioContext: NIE ZROBIONE.
   Odsłuch na sprzęcie: NIE_ZMIERZONO.

Zakres kodu zostaje na kolejne rundy. Zmian w kodzie w tej rundzie nie wprowadzono.

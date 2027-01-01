# Obrona — runda 3 — R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231
GOAL: Odpowiedzieć na zarzuty 1–6 Evaluatora rundy 3, naprawić zarzuty trafne (dowód w pliku i w teście), oznaczyć zarzuty zależne od decyzji człowieka, bez zmian w `gra/` i bez push/merge.
ZMIANY/COMMIT: worktree `/tmp/claude-0/s/463370339795/scratchpad/d2-81`, gałąź `claude-wip/d2-bitwa-dzwieki`, baza 4a1a4c65a326c9017d637fbfc45a214daecdf1f9. Allowlista rundy: `src-tauri/frontend-v2/src/battlePanels/battleAudio.ts` (komentarz), `src-tauri/src/gpu3d/battle_audio.rs` (komentarz nagłówkowy), `dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231/tabela-dzwieki.md`, `.../18-operator-r3.md` (jedna wartość SHA), `.../20-obrona-r3.md`. SHA końcowego commita: w polu `commit` wyniku (nie w tym pliku, bo commit nie może zawierać własnego SHA). Plik `19-evaluator-r3.md` (nieśledzony, należy do Evaluatora) NIE został dodany. Brak zmian w `gra/`.
TESTY:
- `cargo test --features gpu3d --lib battle_audio` (CARGO_TARGET_DIR w worktree, usunięty po bramce): 3 passed, 0 failed (`each_web_sound_has_its_call`, `new_calls_are_heard_once_and_in_order`, `mute_is_the_key_m_of_either_case_only`).
- `rustfmt --check --edition 2021 src/gpu3d/battle_audio.rs`: kod 0.
- `node --test src/battlePanels/battleAudio.test.mjs src/controller/battleAudio.test.mjs` (w `src-tauri/frontend-v2`): 27 pass, 0 fail.
- `git diff --check`: czysto.
- Zmiany są wyłącznie komentarzami w kodzie i treścią dokumentów; kod wykonywalny nie został zmieniony, więc wynik testów przed poprawką jest ten sam (runda 3 miała 404 passed w pełnym `cargo test`; ta runda go nie ruszała).
BLOKADY: brak blokad technicznych. Zarzuty 3 i 5 wymagają decyzji człowieka (patrz niżej).
RUNDY: 3/10
NASTĘPNY KROK: Evaluator (runda 4) weryfikuje odpowiedzi 1–6; Final Control rozstrzyga zarzuty 3 i 5.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

1. PRZYJMUJĘ — tabela `tabela-dzwieki.md`, kolumna Status:
   - wiersz 6 (cios wręcz): `RÓŻNICA (liczba wywołań: web gra przy każdym ciosie niedystansowym w `_singleBlow` `:8812`, port zapisuje `LungeStart` przy starcie wypadu; ...)`. Potwierdzenie źródła: `git show 07d2fbd72:gra/src/battle/battleScene.ts` wywołanie `_sfxMelee` przy `if (!ranged)` w `_singleBlow` (linia ~8812); port `sound_of` w `src-tauri/src/gpu3d/battle_audio.rs:65` mapuje `LungeStart` → `Melee` (raz na wypad).
   - wiersz 9 (ucieczka): `RÓŻNICA (web pomija Rout przy planowaniu klonów, `:9801`; port nie ma strażnika, `playback.rs:990` pushuje `RoutSfx` przy każdym Rout)`. Potwierdzenie: web `:9801` `if (!this._autoBatchPlanning) this._sfxRout(); // clone planning is silent`; port `rust-port/renderer/src/battle/playback.rs:990` `self.calls.push(SceneCall::RoutSfx { id: *id });` bez warunku.
   - wiersz 13 (tło wg terenu): `BRAK ŹRÓDŁA (wariant wg terenu: port nie ma nazwy terenu bitwy, grany jest wariant domyślny)`.
   Uzasadnienia zostały w komórkach; etykiety są dokładnie z dispatchu.

2. PRZYJMUJĘ — `src-tauri/frontend-v2/src/battlePanels/battleAudio.ts:386` (komentarz przy `sfxRout`) był nieprawdziwy. Zmieniony na opis stanu faktycznego: web gra w `_startRout` tylko poza planowaniem klonów (`:9801`); port nie ma planowania klonów i każdy Rout pushuje `RoutSfx` (`playback.rs:990`), więc każdy rout gra. Wybrano poprawienie komentarza (nie dodanie strażnika), bo strażnik zmieniłby zachowanie kodu poza zakresem rundy. Dodatkowo ten sam nieprawdziwy opis (`_startRout` bez zastrzeżenia) był w komentarzu nagłówkowym `src-tauri/src/gpu3d/battle_audio.rs:16`; poprawiony analogicznie. Dowód: `grep -n "clone planning\|9801" src-tauri/frontend-v2/src/battlePanels/battleAudio.ts src-tauri/src/gpu3d/battle_audio.rs` po zmianie wskazuje zapis o różnicy, a `sound_of` (`battle_audio.rs:63-68`) mapuje `RoutSfx` bezwarunkowo.

3. DO DECYZJI CZŁOWIEKA — stopka atrybucji. Fakty: commity `8a13d82d67` i `4a1a4c65a3` mają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: https://claude.ai/code/session_01Eq7NKF583cberr2XoJAVvf`. Dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Konflikt: w sesji obowiązuje reguła atrybucji wskazująca `Claude Haiku 5.5`, a dispatch (tekst z harnessu) żąda innej stopki. Ten commit (poprawki rundy 3) został podpisany według reguły sesji (Haiku 5.5), żeby nie łamać obowiązującej reguły; stopka dispatchu nie została użyta. Nie przepisywano historii: commity są lokalne i nie wypchnięte, ale ich SHA są przywoływane w raportach i zarzutach, więc zmiana stopki zmieniłaby SHA i unieważniła referencje. Decyzja: Final Control albo zaakceptuje stopkę Haiku, albo zleci `amend` obu commitów (wtedy zmienią się SHA i trzeba zaktualizować referencje).

4. ODRZUCAM — słowo „BITW” w pięciu nagłówkach to część pełnego ID tematu `R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231`, a nie polska proza. Pełne ID jest wymagane przez CLAUDE.md (`Każdy temat ma pełne ID`) i przez dispatch, więc skrócenie go w nagłówku złamałoby ten wymóg. Dowód: `head` nagłówków: `controller/battleAudio.ts:3`, `controller/battleAudio.test.mjs:1`, `battlePanels/battleAudio.ts:3`, `battlePanels/battleAudio.test.mjs:1`, `gpu3d/battle_audio.rs:1` — poza ID cały opis jest po angielsku. Narzędzie `tools/i18n/check-new-code-en.mjs` zgłasza to tylko jako ostrzeżenie niebloków (raport operatora, pozycja TESTY: „0 trafień błędów; 5 ostrzeżeń niebloków”). Jeśli FC uzna inaczej, zmiana jest mechaniczna i wymaga osobnego polecenia.

5. DO DECYZJI CZŁOWIEKA — zmienione istniejące testy. Fakty, bez zmiany kodu:
   - `src-tauri/src/gpu3d/battle_camera.rs:1266-1275`: przed `assert_eq!(told, [])` filtrowane są wyłącznie zdarzenia `MainEvent::BattleAudio(_)`; żadna inna asercja nie jest usunięta. Filtr zawęża asercję do zdarzeń, które nie są dźwiękiem bitwy (zakres zgodny z komentarzem nad filtrem).
   - `src-tauri/src/gpu3d/siege_tests.rs:273-280`: `BattleAudio` jest pomijany w `send_to_main` przed sprawdzeniem `told`; reszta asercji bez zmian.
   - `src-tauri/frontend-v2/src/main.cameraKeys.test.mjs:60-64`: mock `listen` wywołuje wszystkie wcześniej zarejestrowane nasłuchy danego zdarzenia (`both`), co odpowiada temu, że Tauri dostarcza zdarzenie każdemu nasłuchowi; komentarz w pliku to opisuje.
   Czy te zmiany są akceptowalne (w szczególności zawężenie asercji w `battle_camera.rs`, nit „rozważyć”), zależy od intencji FC co do zakresu testów; wytwór nie rozstrzyga tego sam. Propozycja, jeśli FC chce ostrzejszej asercji: osobny test, że w `battle_camera` poza dźwiękiem nie ma żadnych innych zdarzeń (już tak jest), bez zmiany istniejącej asercji.

6. PRZYJMUJĘ — `18-operator-r3.md`, BLOKADY 2: `8848e85f6e` to obiekt typu tree (`git cat-file -t 8848e85f6e` → `tree`), a tip gałęzi `claude-wip/d2-klawisze-zapisu` to `4b056650c3` (`git cat-file -t` → `commit`, „R-CLAUDE-R3D-D2-KLAWISZE-ZAPISU-MAP3D: raport Operatora r1”). Poprawiono wpis na `4b056650c3`. Konflikt potwierdzony: `git merge-tree --write-tree claude-wip/d2-klawisze-zapisu HEAD` → kod 1, jeden wiersz CONFLICT (main.ts). Scalenie z `origin/rust-port-wip/claude-d2-podpowiedzi-fc` czyste: `git merge-tree --write-tree HEAD origin/rust-port-wip/claude-d2-podpowiedzi-fc` → kod 0.

## Uwagi
- Zmiany w kodzie są wyłącznie komentarzami (`battleAudio.ts`, `battle_audio.rs`); zachowanie nie zmieniło się, co potwierdzają testy wymienione wyżej.
- Nie uruchamiano natywnej aplikacji Tauri. Odsłuch na sprzęcie: NIE_ZMIERZONO (bez zmian względem rundy 3).
- Nie wykonano push, merge, PR ani deploy.

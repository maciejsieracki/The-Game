# EVALUATOR r2 — R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101
GOAL: Marsz w oknie 3D brzmi i zachowuje się jak w web (pin 07d2fbd72).

## ZMIANY/COMMIT

Oceniony `9d5ccd994e535972a4d05e30f792c56444248fac` (`claude-wip/d2-marsz-r2`): scalenie `c4f4e17b00` (rodzice
`e309780f53` i `319f33ba49`) i raport Operatora. Kodu nie zmieniałem i nie commitowałem. Pomiary we własnym świeżym
worktree; worktree i `.target` usunięte.

- Zakres (`git diff origin/rust-port-wip/civ3-claude-20261220...HEAD`): 20 plików, 1950+/8-, wszystkie w
  allowliście. Bez `gra/`, `lib.rs`, `Cargo.toml`, `rust-port/engine`, `.github/`, `siege_tests.rs`. W `scene.rs`
  tylko nowa metoda `units_seen`. Usunięte linie względem wip to tylko import, widoczność `hex_visible`, dwa filtry
  testowe z komentarzem i zwrot z `reload`.
- Scalenie: automatyczne drzewo `merge-tree` różni się od `c4f4e17b00` wyłącznie importem `map_click` w
  `runtime.rs` (znaczniki konfliktu zastąpione sumą importów).
- Testy obu stron zachowane (nazwy testów i liczba asercji w zmienionych plikach względem obu rodziców). Trzy
  ubytki względem `e309780f53` (`perf-report-pl-en.test.mjs`, `hexInfoPanel.test.mjs`, `resize_leak_tests.rs`)
  pochodzą z wip: te pliki są identyczne z `319f33ba49`, a temat ich nie zmieniał.

## KRYTERIA KOŃCA

1. Tabela wywołań: PRAWDA. Sprawdziłem na pinie wywołania `startMarch` / `stopMarch` / `playMarchAccent` /
   `setMarchVolume`; wszystkie są w `tabela.md`.
2. Testy przez trasę okna: PRAWDA. Start i stop z liczbą jednostek, przerwanie, koniec pętli, akcent tylko dla
   widocznego ruchu, wyłączone odgłosy = cisza. Czerwienieją po cofnięciu (mutacje niżej).
3. Synteza liczbowo: PRAWDA. `marchSfx.test.mjs` wykonuje kod web z pinu obok portu; porównałem też ręcznie
   `marchSfx.ts` i `sfxPrefs.ts` z webem: stałe, wzory i kolejność losowań zgodne.
4. Testy istniejące i bramki: PRAWDA.

## TESTY (moje pomiary na scalonym drzewie, Rust 1.100.1)

- `cargo test --locked --features gpu3d --lib`: 504 passed, 0 failed, 14 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`: `--features gpu3d` kod 0, `--no-default-features` kod 0.
- `cargo fmt --all -- --check`: 0.
- `node --test` (115 plików, jawna lista): 1108 testów, 1101 pass, 0 fail, 7 skipped.
- `typecheck`, `check`, `typecheck:harness`, `harness:i18n`: 0.
- `git diff --check origin/...civ3-claude-20261220...HEAD`: 0.
- `check-new-code-en.mjs --base origin/...civ3-claude-20261220 --head HEAD`: kod 0, 0 trafień, 1 ostrzeżenie
  (`'bitwa'`, wartość z web, z `i18n-allow`).
- `node tools/bramki-przed-push.mjs --base 319f33ba49`: kod 0, 8 bramek zielonych (w tym
  `frontend-v2-szybkie` z mutacjami i18n). Długie i tylko-CI: NIE URUCHOMIONO przez skrypt. Pierwszy przebieg
  uciął mój limit 590 s (kod 124, równolegle szedł cargo); powtórzony z dłuższym limitem.
- `bridge_contract`: nie dotyczy, `lib.rs` bez zmian.
- Stanu „przed” (482 / 1074) nie mierzyłem ponownie.

Mutacje na scalonym drzewie (przywracane z kopii):

| Mutacja | Czerwone |
|---|---|
| okno bez `Start` | 3 z 6 testów `march_audio` |
| `tick_frame` bez `silence_march` | 1 |
| akcent bez filtra mgły | 1 |
| bez akcentu | 1 |
| `main` ignoruje wyłączone odgłosy | 1 (front) |
| `main.ts` bez `attachMarchAudio` | 1 |
| rytm 0,47 zamiast 0,46 | 4 |
| bez wyciszenia w bitwie | 2 |

Uwaga Operatora o prawym przycisku potwierdzona tymczasowym testem (usunięty): puszczenie prawego przycisku w
trakcie marszu daje dokładnie `[stop]`, animacja ucięta, zaznaczenie puste.

## UWAGI (bez wymaganej poprawki w tym temacie)

1. Prawy klik w trakcie marszu: web tylko odznacza i marsz trwa (`main.ts:32354-32356` → `:7138` → `:7090`),
   okno 3D ucina animację i dźwięk. Przyczyna to przeładowanie okna (`runtime.rs`, `reload`: `move_anim = None`),
   a nie dźwięk; dźwięk idzie zgodnie z obrazem. Opisane w R5. Escape idzie tą samą funkcją `clear_selection`
   (nie mierzyłem). Kandydat na osobny temat D2 „animacja ruchu przeżywa przeładowanie”.
2. Wip przesunął się po rundzie Operatora do `9d26067210` (tylko dokumenty); próbne scalenie `git merge-tree` z
   HEAD: czyste.
3. Uwagi z rundy 1 nadal aktualne: wywołania `marchAudio.newGame()` w `main.ts` bez testu; gracz nie ma jeszcze
   przełącznika ani suwaka odgłosów (R4).

NIE_ZMIERZONO: odsłuch w natywnym oknie, Windows (WebView2), autoodtwarzanie `AudioContext` w `main`.

BLOKADY: brak
RUNDY: 2/10
NASTĘPNY KROK: Final Control (Obrona niepotrzebna)
DEPLOY/PUSH: NIE WYKONANO

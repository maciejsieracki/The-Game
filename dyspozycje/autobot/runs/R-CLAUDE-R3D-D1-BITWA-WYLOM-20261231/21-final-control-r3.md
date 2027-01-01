# FINAL CONTROL r3: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-BITWA-WYLOM-20261231
GOAL: stan po wyłomie muru i po rozbiciu bramy (mur, palisada) wygląda w porcie jak w webie i pilnuje tego stała kontrola.

## Zarzuty
Brak zarzutów i brak odpowiedzi, więc nie ma czego orzekać numerami.

## ZMIANY/COMMIT
- Oceniany stan: `a2a4544e820d53648eed915c61866f3678076d69`. Nie poprawiałem kodu i nie commitowałem; dodałem tylko ten plik (niezacommitowany).
- `git merge-base ea830e90812dad0d618f6cfe6c821a3c3ff6fa00 a2a4544e82` = `ea830e9081` (baza z dispatchu jest przodkiem).
- Merge-base z `origin/rust-port-wip/civ3-claude-20261220` (`01a1ce7d82`) = `1481635c9c`.
- Diff `1481635c9c..a2a4544e82`: 34 pliki. Kod to 15 plików: `rust-renderer.yml`, `rust-port/renderer/tests/**` i `tools/web_compare/**`. Wszystkie mieszczą się w allowliście. `rust-port/renderer/src`, `gra/`, `engine`, `view-model`, `client` i `src-tauri` bez zmian.
- Własne commity tematu (`55a995b494`, `92ac44269c`, `c2db0d32e2`, `d676252485`, `aafcbaf60f`, `a2a4544e82`) zmieniają tylko pliki z allowlisty.
- W tym samym diffie są, wniesione merge'ami, dwa inne tematy: D1-BITWA-POCISKI i D1-TERENY-KOMPLET (kod testów i sceny oraz ich katalogi runów, poza allowlistą tego tematu). Zob. uwaga 1.
- Listy po scaleniu: `ROI_SCENES` i lista high nie straciły żadnej sceny względem wip; doszło 8 scen (104 -> 112).

## Kryteria końca (pomiar własny na a2a4544e82)

Polecenia web_compare: `WEB_COMPARE_SCENES=all WEB_COMPARE_OUT=<q> WEB_COMPARE_QUALITY=<q> bash tools/web_compare/run.sh <work>` w świeżym worktree.

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1. Sceny po wyłomie i po rozbitej bramie z ROI na gruz, brakujący odcinek, ukrytą bramę i zniszczoną wieżyczkę; run.sh medium i high rc 0; progi bez zmian | `run.sh` all: medium rc=0 (1031 s), high rc=0 (1284 s), 112/112 w progach. ROI upadłych części: wall 10 (`gap@`, `tower@74/82`, `rubble@`), gate 1 (`gate-gone`), palisade 11; wszystkie PASS. `compare.mjs`: `maeMax 8, badPctMax 12, ssimMin 0.9` bez zmian | spełnione |
| K2. Test danych: gruz (liczba, położenie, obrót, kolor) i ukryte elementy zgodne z webem | strona porównuje każdy rysowany obiekt (liczba wierzchołków, hash geometrii, kolor, materiał, hash `matrixWorld`, tylko widoczne) i `tilesAfter`; w trzech scenach bez różnic. Z `WEB_COMPARE_BATTLE_DATA=1` pięć negatywów daje czerwony wynik (np. `no-rubble`: 11603 w webie, 11575 w Rust, czyli 28 = 4 x 7). `cargo test` (w tym `battle3d_dynamics`, `repin3d_a3`) zielony | spełnione |
| K3. Negatywy czerwone: brak gruzu, segment nieukryty, brama nieukryta, inne ziarno | `WEB_COMPARE_BATTLE=no-rubble, rubble-seed, wall-kept, tower-kept` (wall, palisade) i `gate-kept` (gate, palisade), medium i high: 20/20 rc=1, w każdym `framePass=true`, `roiPass=false` | spełnione |
| K4. Różnice naprawione w rendererze z pomiarem przed i po | porównania obrazu i danych nie pokazują różnic; `git diff 1481635c9c..HEAD -- rust-port/renderer/src` pusty | nie dotyczy (brak różnic do naprawy) |
| K5. Dotychczasowe sceny medium i high: klatki identyczne bajtowo z bazą | `rust.png` 104 scen na `1481635c9c` (osobny worktree i target) wobec `a2a4544e82`, `cmp`: medium 104/104, high 104/104 identyczne | spełnione (baza: merge-base z wip) |
| Reguła przeciw samooszukiwaniu: różnica przed/po po obu stronach i obejrzane klatki | `assert_breach_shows` i `breachShows`: każdy ROI zmienia się o co najmniej 5 % (minimum `rubble@74` 8,6 %, `gate-gone` co najmniej 15 %). Obejrzałem montaż web przed, web po, Rust przed, Rust po dla 3 scen w medium i high: wyłom, brak wieżyczek, gruz i brak bramy widać po obu stronach, obrazy po są zgodne | spełnione |

Nie da się zmierzyć: K5 wobec bazy z dispatchu `ea830e9081`. Od niej wip zmienił `rust-port/renderer/src` (inne tematy), więc różnice klatek nie mówiłyby nic o tym temacie. Dlatego bazą pomiaru jest `1481635c9c`.

Metryki scen (masked MAE / SSIM; najgorszy ROI upadłej części), zgodne z README:

| scena | medium | high |
|---|---|---|
| battle_breach_wall | 0.36 / 0.9849; tower@74 0.9821 | 0.17 / 0.9901; tower@74 0.9845 |
| battle_breach_gate | 0.34 / 0.9854; gate-gone 0.9917 | 0.16 / 0.9907; gate-gone 0.9943 |
| battle_breach_palisade | 0.41 / 0.9843; gap@82 0.9755 | 0.22 / 0.9894; gap@82 0.9762 |

## Dodatkowa kontrola: czy stała kontrola łapie błąd w rendererze
Trzy mutacje `src/battle/dynamics.rs` w osobnym, jednorazowym worktree (kod tematu nietknięty):

| mutacja | web_compare | battle3d_dynamics / repin3d_a3 |
|---|---|---|
| segmenty muru nieukryte | czerwone (`rubble@74` 0 zmian) | czerwone |
| inne ziarno gruzu (`200` -> `201`) | czerwone (28 różnic obiektów) | czerwone |
| nadbudowa bramy nieukryta (tylko grupa bramy ukryta) | czerwone (673 różnice obiektów) | czerwone |

## Zmiany sceny przy wyłomie i rozbiciu: web, port, okno
| web (pin 07d2fbd72, `battleScene.ts`) | port | okno |
|---|---|---|
| `_breachWallTile` :7638: kafel Plains, segmenty ukryte, 7 brył gruzu | `breach_wall_tile` przez `BattlePlayback` (`WallBreach`) | tak (`src-tauri/src/gpu3d/battle.rs:227` wpycha akcje silnika) |
| `_destroyTowerAtRow` :4194 | `destroy_tower_at_row` (`TowerDestroyed`) | tak |
| napis `MUR WYBURZONY!` | `wall_labels` | tak (`battle_layer.rs:266`) |
| odwrót obrońców i zanik katapulty | `LeaveField`, `breach_fades` | tak (ta sama ścieżka) |
| `_breachGate` :7757: kafle Plains, grupa bramy i siatki nadbudowy ukryte | `breach_gate` (`GateBreach`) | tak |

## TESTY
| bramka | wynik |
|---|---|
| `cargo test -- --test-threads=1` | rc=0; 874 passed, 0 failed, 2 ignored |
| `cargo test --features gpu -- --test-threads=1` | rc=0; 1028 passed, 0 failed, 3 ignored |
| `cargo +1.100.1 clippy --all-targets -D warnings` (bez cech i gpu), `fmt --check` | rc=0 |
| `cargo +1.88 check --locked --all-targets` (bez cech i gpu) | rc=0 |
| `node tools/check-web-compare-high.mjs` | rc=0; 112 w SCENES, 112 w kroku high |
| `actionlint` (binarka ze scratchpadu) na `rust-renderer.yml` | rc=0 |
| `git diff --check` | rc=0 |
| `check-new-code-en.mjs --mode error` | 0 trafień, 3 ostrzeżenia (`BITW` z ID tematu w komentarzach) |
| `bramki-przed-push.mjs --plan` i bramki szybkie | wszystkie zielone po uwzględnieniu poniższego |

Pierwszy przebieg bramek szybkich dał czerwone `clean-test-binaries-testy` (77 ok, 8 FAIL). Przyczyną był mój niestandardowy `TMPDIR`: baza z tym `TMPDIR` daje te same 8 FAIL, a stan oceniany z domyślnym `TMPDIR` daje 85 ok, 0 FAIL.

Nie uruchomiono: `shellcheck` (brak narzędzia; w `run.sh` zmieniły się tylko komentarze i lista `ROI_SCENES`, skrypt przeszedł pełne przebiegi), długie bramki `src-tauri` i `client` (dispatch wymaga ich po zmianie `src`, a `src` się nie zmienił), kroki wyłącznie CI (m.in. web_compare w jakości low). Aplikacji Tauri nie uruchamiałem.

## Uwagi (nie wymagają poprawki przed integracją)
1. Gałąź niesie też D1-BITWA-POCISKI i D1-TERENY-KOMPLET. Scalenie jej do wip wniesie te trzy tematy naraz. Katalogów runów nie czytałem, więc orkiestrator powinien potwierdzić, że oba mają własne Final Control.
2. `node tools/verify-repin-render3-scope.mjs` (frontend-v2) jest czerwony (`smallPartLod` w `part_lod.rs` i `token_signs.rs`), tak samo na bazie `1481635c9c`. Temat tego nie powoduje i nie ma go w bramkach szybkich.
3. W webie segment ukrywa się w rzędzie lustrzanym względem kafla, który staje się przejezdny i na którym leży gruz (np. ROI `rubble@74` leży w obszarze dziury `gap@81`, nie `gap@74`). Port robi to samo, zgodnie z regułą "web rozstrzyga". Sceny używają par lustrzanych, co opisuje README. To informacja o możliwym błędzie gry webowej, nie pytanie blokujące.
4. Sceny wyłomu są bez jednostek. Odwrót obrońców i zanik katapulty sprawdzają testy danych, nie porównanie obrazu; kryteria końca tego nie wymagają.

BLOKADY: brak.
RUNDY: 3/10.
NASTĘPNY KROK: integracja przez orkiestratora (z uwagą 1).
DEPLOY/PUSH: NIE WYKONANO.

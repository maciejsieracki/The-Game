# Raport Obrony, runda 3

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224
GOAL: Okno 3D zna stan interfejsu mapy z main i pokazuje mapę tak jak web: przy otwartym panelu miasta chowa plakietki, inne miasta, szlaki i robotników, a przyciski granic i szlaków przy minimapie włączają i wyłączają te warstwy.

## Wynik

Reguła KOD-EN jest zielona: 0 trafień, kod 0. Trzy linie testu dostały dopuszczenie z powodem po angielsku; oczekiwane teksty i asercje są bez zmian. Bramki frontu na scalonym drzewie są zielone.

Do sprawdzenia przez orkiestratora: `main.newgame-error.test.mjs` (temat D2-62, już na wip) przerywa się z braku pamięci, gdy Node ma limit sterty 2 GB. Samo wip zachowuje się tak samo, więc ta gałąź tego nie wprowadza. Szczegóły w UWAGACH.

## Odpowiedź na zarzut 1: PRZYJMUJĘ

- Scalenie `--no-ff` z lokalnego `origin/rust-port-wip/civ3-claude-20261220` (67e559a14f), bez konfliktu: e5237aea74.
- Przed poprawką `check-new-code-en.mjs` dawał kod 1 i 3 trafienia, wszystkie w `src-tauri/frontend-v2/src/main.cityPanel.test.mjs`.
- Dopisany na końcu linii komentarz:
  - `:811`: `// i18n-allow: button label as the Polish UI shows it`
  - `:878` i `:882`: `// i18n-allow: expected Polish UI tooltips`
- Po poprawce: `0 hit(s); 1 warning(s); … allowed 3; mode=error`, kod 0. Ostrzeżenie nie blokuje: dotyczy klucza tłumaczenia `mhd-zasieg-panstwa-klik` w `cameraFocusPanels.ts:509`.

## ZMIANY/COMMIT

- e5237aea74: scalenie wip.
- Następny commit: trzy komentarze w `main.cityPanel.test.mjs`, nic więcej.
- Commit tego raportu jest ostatni na gałęzi claude-wip/d2-mapa-ui.

## TESTY

Na scalonym drzewie, baza 67e559a14f:

| Bramka | Wynik |
|---|---|
| `check-new-code-en.mjs --base <wip> --head HEAD` | kod 0 (przed: kod 1, 3 trafienia) |
| `node --test`, src i tools, sterta 8 GB (ustawienie kontenera) | 754 testy: 753 zielone, 0 czerwonych, 1 pominięty |
| `npm run check`, `typecheck`, `typecheck:harness` | kod 0 |
| `harness:i18n`, `harness:i18n:mutate` | kod 0 |
| `harness:newgame-rust-path` | kod 0 |
| `harness:mapa-duza`, `harness:newgame` (Chromium) | kod 0 |
| `check-frontend-ci-paths.mjs --dynamic` | kod 0, 239 plików, 0 poza `paths` |
| `git diff --check` | kod 0 |
| `tools/bramki-przed-push.mjs` | kod 0, 5 szybkich bramek zielonych, 0 niesprawdzonych; długich i tylko-CI skrypt nie uruchamia |

Rust: nie uruchamiałem. Scalenie było bez konfliktu, a dispatch zostawia `gpu3d --lib` Final Control.

## BLOKADY

Brak.

## UWAGI

**Limit pamięci w teście D2-62.** Dwa pierwsze pełne przebiegi frontu były czerwone (750 zielonych, 1 czerwony: `main.newgame-error.test.mjs`, `JavaScript heap out of memory`). Powód: podpinając sondę odczytów jak w CI, nadpisałem `NODE_OPTIONS` kontenera, w którym jest `--max-old-space-size=8192`. Sam ten plik, z sondą:

| Limit sterty | Ta gałąź | Czyste wip 67e559a14f |
|---|---|---|
| 2 GB (domyślny tutaj) | przerwany, 18 z 21 testów | przerwany, 18 z 21 testów |
| 4 GB | 21 z 21 | 21 z 21 |

Krok testów w `frontend-v2.yml` nie ustawia limitu, więc wynik w CI zależy od domyślnej wartości na runnerze; tej nie zmierzyłem. Wcześniejsze lokalne przebiegi mogły to ukrywać. Poprawka należy do osobnego tematu (zwalnianie pamięci między testami albo limit w CI), nie do tej rundy.

**Stopka commitów.** W obu commitach i w commicie raportu współautor to `Claude Opus 5.6`, a nie `Claude`, jak podaje prompt i dispatch. Tak nakazuje ustawienie sesji, które ustępuje tylko poleceniu właściciela.

NIE_ZMIERZONO: natywne okno Tauri (zakaz w dispatchu); testy i clippy Rust w tej rundzie; bramki tylko-CI poza krokami frontu z tabeli.

RUNDY: 3/5
NASTĘPNY KROK: Final Control (w tym `gpu3d --lib` raz, z RUSTUP_TOOLCHAIN=1.100.1)
DEPLOY/PUSH: NIE WYKONANO

# #422 / #417B · Evaluator r3/5

```text
STATUS: BLOCK
GAME: PASS — brak konkretnego zarzutu GAME
INFRA: BLOCK — Z1 osobno jako INFRA
DOMAIN: Rust/Tauri, aplikacja natywna
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
KANDYDAT: a406f23014f456d182d7791d7ad3a2963f38e006
PUNKT DIFFU: 15c0da58114730d7e663f3f8a8548bdace06ce17
```

## Zakres odczytu

Przeczytano `00-dispatch-r3.md`, `01-operator-r3.md`, `03-final-control-r2.md`,
skrypt `z7-active-unwalled.cjs` oraz izolowany diff od `15c0da581`. Kod
kandydata zmienia wyłącznie `src-tauri/frontend/main.js`: wspólna bramka
`SIEGE_WALL_BUILDINGS` jest wykonywana przed ścieżką istniejącego `oblegane`,
bez zmian silnika, serde, zależności, zapisu ani pakowania. `node --check` i
`git diff --check` zakończyły się EXIT 0.

## Niezależne świeże próby

Wszystkie poniższe próby użyły gotowej `/workspace/scratch/62ccd77a6698/422-r2/current-bridge`
(SHA-256 `f39710e93e7b5d67495eca5527308bf22de62a5082b798419a483282ac971458`),
frontendu kandydata i modułu jsdom z `422-r2/dom-deps`; nie uruchamiano Cargo.
Pełne komendy i ślady są w `422-r3-evaluator/verification-r3.md`.

| Bramka | Niezależny wynik |
| --- | --- |
| Z7 czerwony przed korektą | Frontend z `git show 15c0da581:src-tauri/frontend/main.js`: EXIT 1, przy aktywnym oblężeniu bez murów `offered=true`; most zwrócił `adapter/CityWithoutWall("900")`. |
| Z7 zielony po korekcie | Frontend `a406f23014`: EXIT 0, `offered=false`; kliknięcie nie wysłało `start_siege_storm`, wymuszona komenda przez most nadal zwróciła `CityWithoutWall("900")`, bitwa nie została otwarta. |
| Save/load + aktywna kotwica | EXIT 0; błędna 7001 odrzucona `not_siege_anchor`, właściwa 7002 przy ruchu 0 przyjęta. |
| Save/load + adiacencja i zakres | EXIT 0; 7001 przy ruchu 1 przyjęta, a pełny marsz 7004 przeszedł `(14,78) → (15,75)` czterema krokami (`done=1248`, `refreshCount=1`). |
| Save/load + stale war | EXIT 0; pozostawione `oblegane` bez relacji wojny ukryło akcję, wymuszenie zwróciło `not_at_war`, bitwa nie została otwarta. |

## Zarzuty GAME

Brak. Z7 naprawia dokładnie ujawnioną wadę r2 i nie ujawniłem nowej w
zakresie Rust/Tauri/aplikacji natywnej.

## Osobna blokada środowiska Z1

Z1: **BLOCK/INFRA**, bez klasyfikacji GAME. Własna próba `AF_UNIX/SOCK_STREAM`
zakończyła się `Operation not permitted` (errno 1), a środowisko nie ma
`gtk+-3.0` ani `webkit2gtk-4.1` (`pkg-config --exists` EXIT 1 dla obu).
Sonda DOM → stdio nie dowodzi faktycznego okna Tauri i żądania
`engine_command`. Szczegóły zapisano osobno w
`422-r3-evaluator/z1-infra-r3.md`. Nie publikowano i nie integrowano.

# #422 r3 — Final Control

```text
STATUS: BLOCK
GAME: PASS
INFRA: BLOCK (Z1)
DOMAIN: Rust/Tauri, aplikacja natywna
CANDIDATE: a406f23014f456d182d7791d7ad3a2963f38e006
DOCUMENTATION: 55b41a3bffe8e3bdb642c20f1c52f636c8e9e045
```

## Werdykt

Z7 zamknięte pozytywnie. Własna świeża sonda DOM → gotowy
`422-r2/current-bridge` przy aktywnym oblężeniu, prawidłowej kotwicy 7002,
ruchu 0 i usuniętych wyłącznie budynkach miasta 900 dała `offered=false`;
kliknięcie nie wysłało `start_siege_storm`, a wymuszona komenda została
odrzucona `adapter/CityWithoutWall("900")`; bitwa nie została otwarta.

Kontrole brzegowe również są zielone: prawidłowa kotwica przy ruchu 0 jest
akceptowana, niewłaściwa 7001 dostaje `not_siege_anchor`, legalne sąsiedztwo
i pełny marsz 7004 kończą się `(15,75)` po czterech krokach, a zapis z
aktywnym oblężeniem bez relacji wojny ukrywa akcję i zwraca `not_at_war`.
`node --check` i `git diff --check` zakończyły się kodem 0. Zmiana kandydata
pozostaje wąska: wyłącznie `src-tauri/frontend/main.js`, 3 dodane i 2 usunięte
linie.

Z1 pozostaje BLOCK/INFRA, bez zarzutu GAME: w środowisku nie ma faktycznego
okna/procesu Tauri, `gtk+-3.0` i `webkit2gtk-4.1` są niedostępne, a próba
kwalifikowanego AF_UNIX kończy się `EPERM`. DOM → stdio bridge nie dowodzi
granicy procesu Tauri ani żądania `engine_command` z natywnego okna.

Konsekwencja dispatchu: kandydat może zostać zaparkowany jako BLOCK/INFRA,
slot 3D można zwolnić; nie rozpoczynać kolejnej rundy i nie integrować do czasu
autoryzowanego wykonania Z1 w faktycznym oknie Tauri. Nie uruchamiano Cargo,
nie zmieniano repozytorium źródłowego ani nie publikowano.

## Dowody

- `z7-green.log` — świeża sonda Z7, EXIT 0.
- `z4-anchor.log` — kotwica i odmowa 7001, EXIT 0.
- `z4-adjacent.log` — sąsiedztwo i pełny marsz, EXIT 0.
- `z5-stale-war.log` — stale-war, EXIT 0.
- `z1-infra.log` — brak GUI/deps i AF_UNIX `EPERM`.
- `node-check.log`, `diff-check.log`, `diff-scope.log` — składnia, diff i zakres.

Most: SHA-256 `f39710e93e7b5d67495eca5527308bf22de62a5082b798419a483282ac971458`.
Kandydat frontend: SHA-256 `38b51515e6e142f157c99fac8df697d2816f4123492c257ec490089fdd2e2876`.

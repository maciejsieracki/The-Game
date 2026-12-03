# Operator (Claude, runda 1/5) — R-BITWA-DEAD-UNIT-DISAPPEARS-Q2

STATUS: PASS-WITH-NOTES (brak naruszeń w ZMIERZONYCH trybach; zgłoszony duch NIE_ODTWORZONO w zmierzonym zakresie; reczna bitwa BEZ skip i auto:siege NIE_ZMIERZONO)
DOMAIN: GAME
TEMAT: R-BITWA-DEAD-UNIT-DISAPPEARS-Q2
GOAL: Domknąć luki Codexa (auto:siege, _skipInstantFallback, etykiety DOM/roster, duch szyku, ręczna bitwa bez skip) i odpowiedzieć binarnie: czy zabita jednostka zostaje w grafie sceny/stanie gry po bitwie.
BAZA: origin/main `d6752ee5c` (detached worktree). Gałąź dispatchów: `claude/sprawdzenie-funkcjonalnosci-ek4ra0`. Commit: tylko ten raport (SHA w polu sha zwrotki).
ZMIANY/COMMIT: jedyny plik zmieniony: `dyspozycje/autobot/runs/R-BITWA-DEAD-UNIT-DISAPPEARS-Q2/10-operator-claude.md`. Brak zmian w `gra/src`, `gra/data`, `WERSJE.md`, `gra-robocza/`, `rust-port/`. Zapisane do repo tylko artefakty z istniejącego zestawu (evidence/*.json i *.png przywrócone do stanu git, bo harnessy je nadpisują). Nowy harness ręcznej bitwy został usunięty z drzewa (nie działał, patrz niżej).
Środowisko: `gra/node_modules` zainstalowane `npm ci --ignore-scripts` (bez `build`/`dev`); Chromium z Playwright (`/opt/pw-browsers/chromium-1243`), Vite serwowany przez harness (bez `vite build`). Poziom pomiarów: harnessy bitwy używają presetów `buildTestArmies` (`bitwa_duza_pole`, `oblezenie_duze`) i NIE wystawiają ustawień gry (trudność, koszty jednostek, kultura, dyplomacja, barbarzyńcy, rzeki, typy cywilizacji). Maksymalnych ustawień gry nie da się w tych harnessach ustawić — NIE_ZMIERZONO dla tego wymiaru; zmierzono jedynie preset bitwy.

## TESTY (liczby z surowego wyjścia)

Harness `gra/tools/battle-dead-unit-e2e-browser-test.cjs` (per-klatka: martwe/hp<=0 odłączone, niewidoczne, bez osieroconych modeli, zwolnione pole):

| tryb | zabicia | naruszenia | rundy | wynik | czas |
|---|---|---|---|---|---|
| skip | 42 | 0 | 18 | obrońca | 7,2 s |
| auto | 36 | 0 | 29 | atakujący | 75,4 s |
| manualskip | 33 | 0 | 28 | atakujący | — |
| midskip | 36 | 0 | 28 | atakujący | — |
| skip:siege | 9 | 0 | 150 (PAT, remis) | remis | — |
| auto:siege (E2E_SLOW=1, limit 500 s) | 0 | 0 | 13 | TIMEOUT, 2041 klatek, 0 zabić | 500 s |
| auto:siege + E2E_WEAK=1 (limit 120 s) | 0 | 0 | 5 | TIMEOUT, 626 klatek, 0 zabić | 120 s |

Uwaga: auto:siege nie zadał żadnego zabójstwa w ~5 klatek/s (swiftshader) przy limicie 500 s; wariant słaby (hp 12%) też nie. Przebieg 420 s z E2E_WEAK nie zwrócił wyniku (proces zakończony przez limit powłoki) — nie liczę go.

Harness `gra/tools/battle-dead-unit-disappearance-browser-test.cjs` (pola i oblężenie):
- field `melee-single-blow`: zabity, removed, odłączone ciało i pasek HP, ukryte, pole zwolnione — CZYSTO.
- field `missile-single-blow`, `multi-target-volley` x3: damage = 0, cel nie zginął — NIE ZMIERZONO (brak zabójstwa, nie ma czego oceniać).
- field `living-rout-control`, `mutation-no-detach` (wykryta: true), `replay-recreation` + `replay-fresh-unit-kill` (zabity czysto) — zaliczone przez harness.
- siege `missile-single-blow` — CZYSTO; `multi-target-volley` (1 z 3) — CZYSTO; `siege-wall-collapse-catapult` (zabity, removed, odłączone, pole zwolnione) — CZYSTO; `melee-single-blow` i 2 volley — damage 0, NIE ZMIERZONO.
- Wynik harnessu: exit 1, `browser audit failed` z 7 blowami o damage 0 (wszystkie `failures` to przypadki bez zabójstwa). Brak błędów strony (`errors: [[],[]]`).
- Zrzuty `field-after.png`/`siege-after.png` OBEJRZANE: scena w pikselach 0,1 (rozmazana), HUD roster 28/28 nieodświeżony — zrzut nie dowodzi braku ducha wizualnie; traktuję go tylko jako potwierdzenie, że scena się renderuje bez błędu.

Ręczna bitwa BEZ skip (wymóg dispatchu): NIE_ZMIERZONO. Próbnik na publicznej ścieżce ataku gracza `_doAttack` (bez AUTO i bez `skip()`):
- kilka wywołań zakończyło się jednym czystym zabójstwem (def0 hp 0, removed, odłączone, pole zwolnione, 0 naruszeń);
- kolejne ciosy nie zmieniały hp celu (wynik bez zmiany stanu), a raz renderer zginął ("Target page closed") przy 8 ciosach;
- wybór par sąsiadów na starcie: 0 par (armie rozdzielone), więc ręczny atak wymaga ruchu do kontaktu, którego ta ścieżka nie uruchamia sama.
Wniosek: ręcznego przebiegu z kliknięciami nie da się odtworzyć tym sposobem; wymaga to przejścia przez kolejkę rozkazów ręcznych (`manualBattle.ts`). Harness został usunięty z drzewa, nie jest częścią wyniku.

## Ocena binarna (zmierzone tryby)
- Naruszenie inwariantu (duch: model/pasek/etykieta/zajęte pole po śmierci) w zmierzonych trybach z zabójstwami: 0 (auto, skip, manualskip, midskip, skip:siege, field-melee, siege-missile, siege-volley, siege-wall-collapse, replay).
- Zgłoszenia właściciela NIE ODTWORZONO w zmierzonym zakresie. Niezmierzone: ręczna bitwa bez skip, auto:siege (0 zabójstw), `_skipInstantFallback` w przeglądarce, etykieta DOM/roster po śmierci w pełnej grze, duch szyku.

## BLOKADY / UWAGI-DLA-ORKIESTRATORA
1. **Regresja bramki (ważne):** `gra/tools/battle-dead-unit-disappearance-browser-test.cjs` na `d6752ee5c` kończy się exit 1 (7 blowów z damage 0). Codex na `95f075d24` zapisał wynik zielony. Nie zbadałem, czy zmieniła się mechanika ataku dystansowego/salwy (`_singleBlow` w `gra/src/battle/battleScene.ts`, ok. l. 9393+), czy tylko precondition harnessu (Math.random=0 i warunki zasięgu/amunicji). Kandydat do osobnego tematu R-WEB-*, decyzja orkiestratora.
2. **Ręczna bitwa bez skip** — potrzebny harness przez kolejkę rozkazów ręcznych (`gra/src/battle/manualBattle.ts`), osobny temat.
3. **auto:siege** — przy 2 fps w swiftshader bitwa oblężnicza nie daje zabójstw w 500 s; wymaga innego sposobu przyspieszenia (np. wyłączenie renderu lub dłuższy limit poza powłoką).
4. Ustawienia gry (trudność, koszty x4, kultura, rzeki itd.) nie są wystawione w harnessach bitwy; maksimum gry NIE_ZMIERZONO.
5. Nie wykryto wycieku po zabiciach w żadnym przebiegu z zabójstwami (orphanMax = 0 we wszystkich przebiegach e2e).
6. Lokalne procesy Chromium z innych sesji działały na maszynie w czasie pomiaru; nie zabijałem ich (nie moje).

## NASTĘPNY KROK
Warunek wznowienia z Codexa pozostaje aktualny: dokładny zapis/kroki właściciela (mapa, bitwa, tryb AUTO/ręczny/skip, moment, pozostały obiekt). Bez tego: NIE_ODTWORZONO w zmierzonym zakresie; osobne tematy: (1) regresja bramki disappearance (punkt 1), (2) harness ręcznej bitwy (punkt 2), (3) pomiar auto:siege (punkt 3).

RUNDY: 1/5 (ostatni werdykt: brak; decyzja wymagana: brak; zadanie ukończone w zakresie możliwym do zmierzenia).
DEPLOY/PUSH: NIE WYKONANO

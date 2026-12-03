# R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1 — raport Evaluatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1
GOAL: w oknie przedbitewnym ataku AI zapis (przycisk, Menu, Ctrl+S, autozapis) niedostępny; po rozstrzygnięciu bitwy działa (Q51=A).
ZMIANY-COMMIT: oceniany kandydat 4e7759dc5 (baza 269a985da). Allowlista OK: main.ts, ui/preBattle.ts, tools/save-block-ai-attack-window-test.cjs, runs/<ID>/** (JSON-y i PNG dowodowe). Brak zmian formatu zapisu, logiki tury AI, gra/data, WERSJE.md.

## TESTY (własne, surowe wyniki)
- tsc --noEmit: czysto. logic 213/213; tech-tree 20/0; research 33/0; unit-replace 51 OK/0; combat 6/6; unit-power 6/0.
- battle-save-disabled 8/0; pre-battle-save OK; save-block-pre-capital PASS=26 FAIL=0; save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0.
- Żywy Chromium (build kandydata, harness savestate-live-r3 tryb war, z własnym dodatkiem zapisu PO bitwie; battleAlwaysManual=true, Trudny, T0=5):
  - seed 4242: w oknie ataku AI saveRoundTrip saved=false, brak toastu; po rozstrzygnięciu bitwy saved=true, tura 6 -> 6, 80 jednostek, odcisk stanu identyczny.
  - seed 777: w oknie saved=false; po bitwie saved=true, tura 6, 79 jednostek, odcisk identyczny.
- Własna mutacja ŻYWA (predykat -> return false, rebuild): seed 4242 zapis w oknie przechodzi (toast "Zapisano · tura 6", saved=true) = czerwono; zmiana przywrócona (git checkout).

## ZARZUTY
1. (niższa waga, zakres testów) Test dowodowy w repo (save-block-ai-attack-window-test.cjs) jest wyłącznie strukturalny (regexy na źródle); dispatch wymagał testu żywego czerwony->zielony w repo. Harness savestate-live-r3.cjs nie został zacommitowany. Żywe dowody są tylko jako JSON/PNG w runs/. Regexy są kruche przy refaktorze (formatowanie).
2. (brak dowodu) Operator nie zmierzył na żywo: Menu->Zapis, Ctrl+S, (ii) zapis po bitwie + zgodność 6 tur z kontrolą, (iii) zapis poza oknem (A2, T5), (iv) tryb domyślny. Ja zmierzyłem tylko (ii) w wersji "zapis po bitwie zachowuje stan" (nie 6 tur względem kontroli); (iii), (iv), Menu i Ctrl+S nadal NIE_ZMIERZONO (pokryte tylko kodem/testem strukturalnym i istniejącymi testami save-block).
3. (uwaga projektowa) Autozapis w oknie ataku jest pomijany bez ponowienia (console.warn); do decyzji orkiestratora, czy przesunąć na po rozstrzygnięciu.
4. (uwaga) Stan wyszarzenia przycisku liczony jest przy budowie okna; w zmierzonych przypadkach flaga jest już ustawiona przy otwarciu. Predykat blokuje też krótkotrwale tury z bitwą auto (bez okna) — bez skutku dla gracza, nie mierzone.

Brak: osłabionych testów, zmian logiki poza zakresem, naruszeń allowlisty.

BLOKADY: brak. RUNDY: 1/5.
NASTĘPNY KROK: Obrona, potem Final Control; FC decyduje, czy zarzuty 1-2 wymagają dodatkowej rundy żywej (A2/tryb domyślny/Menu/Ctrl+S).
DEPLOY/PUSH: NIE WYKONANO

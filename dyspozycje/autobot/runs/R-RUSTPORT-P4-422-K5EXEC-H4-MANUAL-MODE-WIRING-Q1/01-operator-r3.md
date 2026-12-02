# #422 / #417B · Operator r3/5

```text
STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-RUSTPORT-P4-422-K5EXEC-H4-MANUAL-MODE-WIRING-Q1
GOAL: Zablokować ręczny szturm bez fortyfikacji także dla aktywnego oblężenia.
ZMIANY/COMMIT: wąski diff src-tauri/frontend/main.js; lokalny commit operatora (SHA przekazany koordynatorowi)
TESTY: Z7, Z4 (kotwica i sąsiedztwo), Z5, node --check, git diff --check — wszystkie EXIT 0
BLOKADA: Z1 — brak kwalifikowanego natywnego okna Tauri; dowód stdio nie zastępuje GUI
DEPLOY/PUSH: NIE WYKONANO
```

## Korekta

W `canOfferSiege` odczyt fortyfikacji (`mury`, `mury_kamienne`, `fort`, `palisada`) i wspólna odmowa bez muru są wykonywane przed ścieżką `state.oblegane`. Legalna aktywna kotwica nadal może wejść przy ruchu 0; zmiana dotyczy wyłącznie braku fortyfikacji.

Nie zmieniano silnika, zapisu, zależności ani pakowania. Użyto gotowej binarki `/workspace/scratch/62ccd77a6698/422-r2/current-bridge`; Cargo nie uruchamiano i niczego nie przebudowywano.

## Próby dispatchu

| Bramka | Wynik |
| --- | --- |
| Z7: aktywne oblężenie, usunięte wyłącznie `buildingsByCity[900]` | EXIT 0; akcja ukryta, kliknięcie bez `engine_command`, wymuszenie mostu `CityWithoutWall("900")`, bitwa nie otwarta |
| Z4: prawidłowa kotwica 7002 przy ruchu 0 + niewłaściwa 7001 | EXIT 0; 7001 `not_siege_anchor`, 7002 otwiera szturm |
| Z4: legalne sąsiedztwo bez `oblegane` | EXIT 0; pełny marsz 7004 `(14,78) → (15,75)`, `done=1200`, `refreshCount=1` |
| Z5: pozostawione `oblegane`, usunięta wojna | EXIT 0; akcja ukryta, most `not_at_war` |
| `node --check src-tauri/frontend/main.js` | EXIT 0 |
| `git diff --check` | EXIT 0 |

Ślady: `z7-active-unwalled-r3.log`, `z4-anchor-r3.log`, `z4-adjacent-r3.log`, `z5-stale-war-r3.log`, `dispatch-r3-status.log`. Przenośna sonda Z7: `z7-active-unwalled.cjs`; moduł jsdom można wskazać przez `CIV_JSDOM_MODULE`, a domyślne argumenty pozostają `bridge frontend scenario [js]`.

Czerwony odczyt starego JS jest zachowany w `fc-r2-active-unwalled.log` (SHA-256 `9469c022b8d591f9b6cdb7d86132a8b5a11ebe0ef6138efed754ca78e162d2c0`): `offered=true`, następnie asercja `offered unwalled active siege` i EXIT 1. Ten sam most po korekcie daje Z7 EXIT 0.

## Osobna blokada Z1

Z1 pozostaje **BLOCK/INFRA**. W tej rundzie nie było działającego natywnego okna Tauri ani uprawnień do odtworzenia kanału GUI; sonda wykonuje rzeczywisty DOM → stdio bridge, lecz nie dowodzi granicy procesu Tauri. Nie zmieniano kodu, aby obchodzić tę blokadę. Integracja wymaga autoryzowanego runnera z faktycznym oknem i żądaniem `engine_command`.

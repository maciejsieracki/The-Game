# 12 — Obrona, runda 1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-SCENY-MGLA-RUCH-20261225
GOAL: obiekty przy mgle oraz jednostki po ruchu stosu, zaokrętowaniu i wejściu do miasta wyglądają w porcie jak w webie i pilnują tego stałe sceny.

Wszystkie trzy zarzuty przyjęte i naprawione. Każdy cień przy mgle ma teraz ROI z czerwonym negatywem, a stany, w których nie ma gruntu, pokrywa test danych. Obraz portu okazał się zgodny z webem, więc kodu renderera nie zmieniałem.

## ZMIANY/COMMIT

Commit `5f7b4e61ed83ed61cfb6d38314c509f292e849ca` na `claude-wip/d1-sceny-mgla-ruch` (baza b61b83fca). Cztery pliki z allowlisty, bez `src/`:

- `tests/gpu_web_compare/session_move.rs`: scena `fog_sight`, ROI cieni, tryb `no-cast`;
- `tests/fog_object_states.rs`: test `shadow_casters_in_every_fog_state`;
- `tools/web_compare/README.md`, `tools/web_compare/run.sh`: opis.

## ODPOWIEDZI NA ZARZUTY

**1. PRZYJMUJĘ.** Pod miastami 9,5 i 6,10 nie było gruntu, więc ich ROI cienia nie mogły sczerwienieć.
- Ostia stoi teraz na 6,7 (`session_move.rs:158`). Ten heks był widoczny przed rozkazem, a po nim jest odkryty, więc ma przyciemniony grunt.
- W `fogless` high `shadow:city@6,7:hidden` daje SSIM 0,5332, cień web 0 px, port 353 px, FAIL. Czerwone są wszystkie ROI `:hidden`: 20 z 20 w high i 18 z 18 w medium.
- ROI cienia powstaje tylko na heksie, który był w zbiorze `visible` przed rozkazem lub po nim (`object_shadow_rois`, `session_move.rs:661`). Miasto 6,10 na heksie nieznanym nie ma więc ROI cienia; ten stan sprawdza test danych.
- README opisuje heksy odkryte tylko z trasy (akapit „Explored without ground", `:2206`): jednostka 7,8 i dżungla 8,4 stoją tam bez gruntu po obu stronach.
- Sprostowanie do raportu 10: zdanie „każdy ROI `:hidden`" było w high nieprawdziwe (18 z 20). Na nowym commicie jest prawdziwe. Raportu 10 nie zmieniałem.

**2. PRZYJMUJĘ.** Cień cudu nie miał żadnej kontroli. Ma teraz ROI i test danych:
- `shadow:wonder@13,5`: zielony 0,9961, cień 309 / 305 px. Bez rzucania cienia 0,2641, FAIL.
- `shadow:wonder@5,8:hidden`: zielony 1,0000. W `fogless` 0,1496, cień web 0 px, port 1026 px, FAIL.
- Mutacja kodu „`wonder:` nie rzuca cienia" czerwieni test danych (`fog_object_states.rs:315`).

**3. PRZYJMUJĘ.** Tabela pomijała cień lasu i dżungli. Dopisany wiersz (README `:2201`): widoczny tak, odkryty tak, nieznany nie; źródło `render/scene.ts:1884`, `:1896`, `:3315-3329`. Do sceny doszła dżungla 7,4 na odkrytym heksie z gruntem.

| ROI cienia (high) | stan heksu | zielony | bez rzucania cienia |
|---|---|---|---|
| las 14,7 | widoczny | 0,9881 | 0,7862 FAIL |
| dżungla 15,4 | widoczny | 0,9852 | 0,5428 FAIL |
| las 6,5 | odkryty | 0,9839 | 0,6260 FAIL |
| dżungla 7,4 | odkryty | 0,9850 | 0,5571 FAIL |

Stan nieznany sprawdza test danych. Mutacja „`las:` i `djungla:` bez cienia" czerwieni go (`fog_object_states.rs:312`).

## TABELA (a), WIERSZE CIENIA PO POPRAWCE

Zastępują wiersz „cień miasta i cudu" z raportu 10. Cienie są tylko w high.

| cień | widoczny | odkryty | nieznany | pilnuje |
|---|---|---|---|---|
| las, dżungla | tak | tak | nie | ROI, ROI, test danych |
| miasto własne | tak | tak | tak | ROI, test danych, test danych |
| miasto obce, cud | tak | nie | nie | ROI, ROI, test danych |
| jednostka | nie | nie | nie | test danych (web nie ustawia `castShadow` w `units.ts`) |

## NOWY NEGATYW

`WEB_COMPARE_MOVE=no-cast` (tylko high): lasy, miasta i cuda nie rzucają cienia, reszta klatki bez zmian. Czerwienieje wszystkie siedem ROI cienia narysowanych obiektów; miasta 0,3944 i 0,4268. ROI samych obiektów zostają przy tym zielone, więc bez nowych ROI cienia ten błąd by przeszedł.

## WYNIKI SCEN

MAE / BAD% / SSIM, progi bez zmian, rc 0 w obu jakościach:

| scena | ROI medium / high | medium | high |
|---|---|---|---|
| fog_sight | 41 / 50 | 0,12 / 0,07 / 0,9943 | 0,16 / 0,02 / 0,9960 |
| stack_moved | 17 / 19 | 0,28 / 0,25 / 0,9852 | 0,30 / 0,11 / 0,9882 |
| unit_embarked | 8 / 8 | 0,35 / 0,18 / 0,9926 | 0,28 / 0,07 / 0,9937 |
| city_entered | 19 / 21 | 0,57 / 0,28 / 0,9863 | 0,46 / 0,15 / 0,9871 |

Najgorsze ROI bez zmian względem raportu 10. Klatki obu stron `fog_sight` high obejrzane: zgodne.

Negatywy powtórzone na zmienionej scenie, każdy w medium i high, wszystkie rc 1:
- `undimmed` (medium / high): las 6,5 0,7445 / 0,7530; dżungla 7,4 0,7190 / 0,7201; dżungla 8,4 0,7329 / 0,7277;
- `fogless`: jak w odpowiedzi 1;
- pominięcie siedmiu obiektów (lasy 6,5 i 14,7; dżungle 7,4, 8,4 i 15,4; cud 13,5; miasto 13,9): każdy czerwieni swój ROI, a w high także ROI cienia, jeśli go ma.

## TESTY

| bramka | wynik |
|---|---|
| renderer cargo test bez cech / z gpu | 856 / 1002 zaliczonych, 0 błędów (z gpu o jeden test więcej) |
| fmt, clippy 1.100.1 (bez cech i gpu) | rc 0 |
| cargo +1.88 check renderer (gpu) | rc 0 |
| mutacje kodu: las i dżungla, cud, miasto bez cienia | test danych czerwony 3 z 3; plik przywrócony, zgodny z HEAD |
| check-web-compare-high.mjs, git diff --check | rc 0 |
| `bramki-przed-push.mjs` szybkie | 9 zielonych (w tym i18n-kod-en i clippy engine_inputs), 1 czerwona zastana |

Nie uruchomiono:
- `run.sh all` dla 66 dotychczasowych scen: zmiana nie dotyka `src/` ani kodu tych scen, więc zostaje pomiar Evaluatora (132 z 132 klatek identyczne z bazą);
- src-tauri i rust-port/client: `src/` bez zmian;
- actionlint: brak narzędzia, workflow bez zmian;
- frontend-v2: brak node_modules, diff go nie dotyka.

## BLOKADY

Brak blokad dla tematu. Uwagi:

1. **Czerwona bramka zastana:** `web-compare-high-testy`, `tools/check-web-compare-high.test.mjs:183`, plik poza allowlistą (jak w raportach 10 i 11).
2. **Cień lasu 14,7 jest bardzo słaby także w webie** (15 px powyżej progu cienia, port 17). Jego ROI czerwienieje, ale z mniejszym zapasem niż pozostałe.
3. **Sceny nie mają już miasta na heksie odkrytym tylko z trasy.** Miasta obce stoją na heksach: widocznym, odkrytym z gruntem i nieznanym.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator, runda 2
DEPLOY/PUSH: NIE WYKONANO

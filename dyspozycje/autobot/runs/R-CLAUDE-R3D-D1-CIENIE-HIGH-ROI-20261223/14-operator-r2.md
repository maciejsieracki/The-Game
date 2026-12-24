# OPERATOR r2: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną; runda 2: to samo po scaleniu z wip
ZMIANY/COMMIT: 93dc142897e3aa32e5b39effda61cd9d52e46700 (3 pliki z allowlisty: tests/gpu_shadow_flags.rs, tests/gpu_web_compare.rs, tools/web_compare/README.md)
TESTY: wszystkie bramki rc=0, szczegóły niżej
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
```

Kod po scaleniu spełnia kryteria R2-1 do R2-4. Renderer (`src/`) bez zmian w tej rundzie; doszły dwa zabezpieczenia w testach i poprawki README.

## R2-1. Warstwa cienia razem z checkDrawOrder

Pomiar w high na 6 scenach z ROI cienia (`cities`, `cities-size`, `units`, `units_era`, `_b`, `_c`):

- **Web:** ta sama scena z ROI cienia i bez nich daje `web.png` identyczny bajt w bajt i równy wynik `drawOrder` w 6 z 6.
- **Port:** `rust.png` zapisuje się przed klatkami dodatkowymi. Klatka narysowana ponownie po nich jest identyczna (38 scen, asercja tymczasowa, niezacommitowana).
- **Negatywy:** w każdym przebiegu `web.png` i lista `drawOrder` są takie same jak w pozytywie, web renderuje się bez błędu, cała klatka przechodzi progi, a FAIL pochodzi wyłącznie z ROI `shadow:*`. `WEB_COMPARE_SHADOW` nie ustawia `webOnlyAllowed`, więc kolejność jest nadal sprawdzana.

| negatyw | sceny | ROI cienia z FAIL | MAE | SSIM |
|---|---|---|---|---|
| `off` | cities, cities-size | 9 z 9 | 23,25-36,46 | 0,0340-0,2108 |
| `off` | cztery sceny jednostek | 1 z 16 (`units_era_b` 12,5) | 7,01 w tym ROI | 0,6796 |
| `units` | cztery sceny jednostek | 16 z 16 | 19,58-67,62 | 0,0401-0,2579 |
| `shift` 0,2, cztery kierunki | cities, cities-size | 9 z 9 w każdym | 11,01-32,01 | 0,3313-0,8766 |
| `shift` 0,1, cztery kierunki | cities, cities-size | 9 z 9 w każdym | 7,47-36,35 | 0,6060-0,9242 |

`off` na scenach jednostek przechodzi zgodnie z ustaleniem rundy 1: web nie rysuje cienia jednostek. Pozytywy i najsłabsze negatywy są takie same jak w tabelach rundy 1.

## R2-2. Flagi cienia nowych partii

- **Zgodność z webem:** porównałem liczbę trójkątów na parę flag w grafie sceny weba i w porcie dla wszystkich 38 scen w high (kod pomiaru poza repo). Pary „tylko rzuca", „tylko przyjmuje" i „żadna" są równe w każdej scenie, także w czterech nowych.
- **Para „rzuca i przyjmuje"** jest równa w 3 scenach (`rivers`, `labels_max`, `labels_max_icons`). W pozostałych web ma więcej trójkątów: 324 na mapie bazowej i 57 484 w `large`. W `terrain` i `large`, rozbitych na rodziny siatek, całą różnicę dają garby wzgórz. Port pomija garb na heksach z tarasami (`terrain/mod.rs:574`), a `map.json` nie przekazuje tarasów do weba. To różnica wejścia testu, nie flag; znana z rundy 1.
- **Nowy test** `overlay_batches_neither_cast_nor_receive`: nakładki `culture_religion_range`, `city_okolica` i `worker_fields` nie mają wiersza w `WEB_SHADOW_FLAGS`, bo go nie potrzebują. Web nie ustawia na nich żadnej flagi, a partie są nieoświetlane. `shore` rysuje warstwy `coast:`, które mają wiersz.
- **Nowa asercja** w `gpu_web_compare.rs`: scena z partią, która rzuca lub przyjmuje cień bez wiersza w tabeli, kończy się błędem. Jedyny wyjątek to `camp:`, etykieta używana tylko w tym teście. Web scala obóz (`main.ts:3410`), więc ma obie flagi, tak jak reguła domyślna.

Mutacje, każda cofnięta z kopii pliku:

| mutacja | wynik |
|---|---|
| usunięty wiersz `dune#` | FAILED: `desert_batches_keep_the_web_flags`, `flag_table_matches_web_pin` oraz scena `terrain` („no web shadow flags for dune#1") |
| nakładki jako oświetlone i nieprzezroczyste | FAILED: nowy test oraz scena `city_okolica` |

## R2-3. README, yml i liczby scen

- Lista high w `rust-renderer.yml` jest równa `run.sh --list-scenes` (38). Komentarze yml zgadzają się z pomiarem, więc pliku nie zmieniałem.
- README poprawione:
  - liczba scen w opisie kolejności rysowania: było 35 i 31, jest 38 w obu jakościach;
  - wartości high dla `rivers` (klatka i 2 ROI), `culture_religion_range` i `worker_fields`;
  - wiersze high tabel `shore` i `fog_edge`, razem z negatywami. Nie odpowiadały już stanowi wip przed tym tematem;
  - opis audytu flag, tabela etykiet bez wiersza oraz opis klatek dodatkowych.
- Główne tabele pozytywów medium i high oraz tabelę negatywów high porównałem z pomiarem. Inne niż poprawione rozbieżności nie wystąpiły.

## R2-4. Regresja

Medium: 38 z 38 klatek portu i plików `scene.json` identycznych bajt w bajt z wip c39a9cad384c7213439866ae983a59ca47547ad7.

High: `clouds_low`, `clouds_medium` i sześć scen `labels_*` identyczne z wip. Pozostałe 30 zmienione przez poprawkę flag z rundy 1. MASKED MAE / SSIM wobec tej samej klatki weba:

| scena | wip | po scaleniu |
|---|---|---|
| terrain, clouds | 0,7809 / 0,98623 | 0,7804 / 0,98624 |
| rivers | 0,4743 / 0,99054 | 0,4637 / 0,99058 |
| fog | 0,6383 / 0,98978 | 0,6382 / 0,98978 |
| fog_edge | 0,5457 / 0,98859 | 0,5438 / 0,98860 |
| cities | 0,6469 / 0,98795 | 0,6459 / 0,98796 |
| cities-size | 0,7111 / 0,98816 | 0,7100 / 0,98817 |
| units | 0,6322 / 0,98708 | 0,6315 / 0,98708 |
| units_era | 0,6305 / 0,98712 | 0,6298 / 0,98712 |
| units_era_b | 0,6254 / 0,98727 | 0,6247 / 0,98728 |
| units_era_c | 0,6268 / 0,98733 | 0,6261 / 0,98734 |
| large | 2,2445 / 0,96336 | 2,2446 / 0,96336 |
| improvements | 0,5838 / 0,98784 | 0,5831 / 0,98784 |
| resources | 0,5700 / 0,98813 | 0,5690 / 0,98814 |
| villages | 0,6050 / 0,98770 | 0,6039 / 0,98770 |
| coast | 0,6527 / 0,98836 | 0,6453 / 0,98839 |
| shore | 0,4999 / 0,99134 | 0,4971 / 0,99136 |
| selection | 0,6234 / 0,98813 | 0,6148 / 0,98817 |
| borders | 0,5930 / 0,98802 | 0,5904 / 0,98803 |
| metals | 0,5829 / 0,98783 | 0,5821 / 0,98783 |
| animals | 0,5683 / 0,98824 | 0,5673 / 0,98825 |
| camps | 0,5933 / 0,98804 | 0,5907 / 0,98805 |
| hills | 0,6911 / 0,98799 | 0,6907 / 0,98799 |
| wonders | 0,5288 / 0,98892 | 0,4544 / 0,98977 |
| wonders_b | 0,4946 / 0,98959 | 0,4581 / 0,98979 |
| wonders_c | 0,4618 / 0,98971 | 0,4600 / 0,98972 |
| wonders_d | 0,4683 / 0,98942 | 0,4584 / 0,98951 |
| culture_religion_range | 0,6471 / 0,98608 | 0,6445 / 0,98609 |
| city_okolica | 0,7646 / 0,98458 | 0,7558 / 0,98462 |
| worker_fields | 0,5809 / 0,98742 | 0,5697 / 0,98747 |

Pogorszenia, wszystkie daleko od progów; ich przyczyny osobno nie mierzyłem:

- `large`: MAE +0,0001 (znane z rundy 1);
- `wonders_b` wonder@10,8: SSIM 0,98203 → 0,98173, BAD% 0,063 → 0,122, przy MAE 2,012 → 1,210 (znane z rundy 1);
- `wonders_b` wonder@15,7: SSIM 0,98159 → 0,98143, MAE 1,120 → 1,122 (znane z rundy 1);
- `rivers` river@16,5: SSIM 0,98063 → 0,98054 (nowe, bo wip zmienił kamerę tej sceny).

## TESTY

| bramka | wynik |
|---|---|
| run.sh all, medium | rc=0, 38 scen, `webOnly` 0 i `wrong` 0 w każdej |
| run.sh all, high | rc=0, 38 scen, `webOnly` 0 i `wrong` 0 w każdej |
| check-reference.sh | rc=0 |
| cargo test bez cech | rc=0, 834 passed, 0 failed, 2 ignored |
| cargo test, cecha gpu, 1 wątek | rc=0, 961 passed, 0 failed, 3 ignored, 0 linii SKIPPED |
| clippy -D warnings, bez cech i z gpu | rc=0, rc=0 |
| cargo fmt --check, git diff --check, actionlint | rc=0 |
| src-tauri: cargo test --features gpu3d --lib, bez filtra | rc=0, 178 passed, 0 failed, 2 ignored |
| DROP_OBJECT high, 34 sceny z ROI obiektów | FAIL z ROI w każdej, bez błędu renderu weba |
| NO_RIVERS high, `rivers` | FAIL w 10 z 14 ROI |
| DROP_COAST high, 5 warstw na `coast` i `shore` | 8 z 10 FAIL; `waterLagoon` i `waterTongue` na `coast` przechodzą, tak jak opisuje README |

Negatywów w medium nie powtarzałem: klatki i `scene.json` portu są identyczne z wip.

## Uwagi

- Nowa asercja obejmie też sceny z tematów równoległych. Scena z nową oświetloną rodziną partii bez wiersza w `WEB_SHADOW_FLAGS` zatrzyma się na niej i trzeba będzie dopisać flagi z weba. To zamierzone.
- Notatki z rundy 1 obowiązują nadal: negatyw „bez cienia" dla jednostek jest niemierzalny, bo web tych cieni nie rysuje, a obóz oblężenia jest sprawdzony flagami partii, nie klatką wobec weba.
- `.target`, klatki, kopia wip i katalog roboczy weba usunięte. Logi zostały w `/tmp/claude-0/s/218333677448/scratchpad/tmp-cienie`.

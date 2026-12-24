# OBRONA r2: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223
GOAL: cienie miast i jednostek w high porównane z webem na poziomie ROI, ciemne pasy na cudach z dowiedzioną przyczyną i usunięte, wąski margines borders z dowiedzioną przyczyną; runda 2: to samo po scaleniu z wip
ZMIANY/COMMIT: 4ad9dce479d591a76f254fa20e1dd0b5669096b9 (tylko rust-port/renderer/tools/web_compare/README.md, 3 wiersze)
TESTY: README porównane skryptem z logami przebiegu Operatora, 0 rozbieżności; git diff --check rc=0; cargo i run.sh nie były uruchamiane ponownie
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
```

Wszystkie trzy zarzuty są trafne i poprawione. Kod, testy, progi i ROI bez zmian wobec 93dc142897e3aa32e5b39effda61cd9d52e46700.

## Odpowiedzi

Dowodem pomiaru jest log przebiegu high Operatora z rundy 2: `/tmp/claude-0/s/218333677448/scratchpad/tmp-cienie/high.log`.

1. PRZYJMUJĘ. README:180 ma teraz `| wonders | wonder@10,8 | 17.76 / 28.73 / 0.5908 | 0.9951 | 0.3092 |`. high.log:559: `ROI wonder@10,8 … SSIM=0.9951 … PASS`.
2. PRZYJMUJĘ. README:181 ma teraz `| wonders_b | wonder@10,8 | 19.86 / 27.07 / 0.4403 | 0.9817 | 0.4597 |`. high.log:585: `ROI wonder@10,8 … SSIM=0.9817 … PASS`.
3. PRZYJMUJĘ. README:636 ma teraz `` | `units_era_b` | high | 0.62 / 0.03 / 0.9873 | ``. Zgadza się z główną tabelą (README:155) i z high.tab:31 z tego samego katalogu.

Kolumna marginesu się nie zmienia, bo liczy się ją z SSIM negatywu, a nie z poprawionej kolumny.

## Sprostowanie raportu 14

Zdanie, że tabela negatywów high została porównana z pomiarem i nie ma innych rozbieżności, było nieprawdziwe. Raportu 14 nie zmieniam; obowiązuje to sprostowanie.

## TESTY

| sprawdzenie | wynik |
|---|---|
| Tabela negatywów, kolumna „high without the drop (SSIM)" i margines high wobec high.log | 20 z 20 wierszy zgodnych |
| Wiersze tabel z kolumnami scena i jakość (cuda, `units_era*`, `labels_*`): MASKED i najgorsze ROI wobec high.log i medium.log | 26 z 26 zgodnych |
| git diff --check | rc=0 |
| cargo, clippy, run.sh, check-reference.sh, src-tauri | nie uruchamiane: zmieniły się trzy liczby w README, którego kod ani testy nie wczytują; obowiązują wyniki z raportów 14 i 15 dla 93dc1428 |

Skrypt porównania: `/tmp/claude-0/s/218333677448/scratchpad/tmp-cienie/col.py`. Nie obejmuje wartości samych negatywów ani tabel w innym układzie.

## Uwagi

- Akapit README „Not every single object is caught" podaje SSIM w high z 2026-12-23, sprzed poprawki flag. Evaluator zapisał to jako uwagę, nie zarzut. Nie mierzyłem tych wartości ponownie i nie zmieniałem ich.

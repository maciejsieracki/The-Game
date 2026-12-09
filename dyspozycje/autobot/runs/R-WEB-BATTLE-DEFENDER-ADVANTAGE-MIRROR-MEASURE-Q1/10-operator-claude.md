# R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 (zadanie #363, DEFADV, kandydat K4)
GOAL: ustalić, co daje obrońcy przewagę w lustrzanych bitwach AUTO i czy jest zamierzona. Skutek dla gry: czy atakujący ma wbudowaną wadę.
BAZA: 3e81324e83d727dd4bacedaf045f3d95b5def0e5 (origin/main, detached)
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/**` (ten raport + `pomiary/`). gra/ bez zmian. Brak patchy.

## 1. Pytanie i krótka odpowiedź

Zgłoszenie (K4): „w lustrzanych bitwach obrońca wygrywa ok. 9 z 10”. Wynik:

- Ścieżka AUTO z mapy (przycisk Auto, `resolveAutoBattleByPower`): **dla czystego lustra (ten sam skład, bez bonusu strukturalnego obrony) wynik to REMIS w 100%**, nie wygrana obrońcy. Przewaga obrońcy pojawia się dopiero od bonusu strukturalnego (`structBonusPct`) w `effectiveDefenderM`. Zgłoszenia 9/10 NIE odtworzono w tej ścieżce.
- Scena bitwy (BattleScene, „Pomiń”/AUTO, prawdziwy silnik w Chromium): w **identycznej walce 1 na 1** (Wojownik vs Wojownik, równina, bez fortu) obrońca wygrywa **67% (tryb losowy)** i **100% (tryb pewny)**, niezależnie od tego, która strona jest barbarzyńcą/graczem. Obrońca zadaje pierwszy cios w rundzie 1 w **100%** przebiegów. To jest zgodne z wcześniejszym pomiarem R-WEB-BATTLE-FORTIFIED-WARRIOR-LOSES-TO-BARBARIAN-Q1 (`30-obrona-claude.md`).
- Przyczyna przewagi sceny: **zmierzony mechanizm** = pierwszy cios rundy 1 należy do obrońcy. **Przyczyna w kodzie: NIEUSTALONA** (nie przesledzono ruchu w rundzie 1; patrz §5).

Klasyfikacja wniosku: **KANDYDAT BŁĘDU GRY** (dla sceny: pierwszy cios obrońcy w identycznej walce 1 na 1, skutek: atakujący przegrywa z identyczną jednostką nawet przy 100% trafień w trybie pewnym) oraz **ZAMIERZONE** dla bonusu strukturalnego obrony w ścieżce mocy (patrz §3, komentarz C-COMBAT-Q1). Bez rekomendacji decyzji.

## 2. Ścieżka AUTO z mapy (moc) — pomiar na prawdziwych funkcjach

Metoda: bundel esbuild z `gra/src/game/auto-battle-power.ts` (`sumRosterFieldM`, `sumRosterFieldMSplit`, `resolveAutoBattleByPower`), dane z `gra/data/units.json`. Odtworzone `effectiveDefenderM` (mapFieldBattle.ts:244–272) z mnożnikiem terenu bez muru = 1 (`cityGatedTerrainMultiplier`, city-defense.ts:185), struct% jako parametr. 200 ziaren RNG na komórkę. Surowe dane: `pomiary/power-mirror.json`, skrypt `pomiary/power-mirror.cjs`.

| Skład (lustro: A vs A) | struct % | mAtk | mDef | stosunek | atak wygrywa % | obrona wygrywa % | remis % | upset % |
|---|---|---|---|---|---|---|---|---|
| A: 6× Wojownik | 0 | 162 | 162 | 1,00 | 0 | 0 | **100** | 0 |
| A: 6× Wojownik | 10 | 162 | 172,2 | 1,06 | 21,5 | **78,5** | 0 | 21,5 |
| A: 6× Wojownik | 20 | 162 | 182,4 | 1,13 | 21,5 | **78,5** | 0 | 21,5 |
| A: 6× Wojownik | 40 | 162 | 202,8 | 1,25 | 0 | **100** | 0 | 0 |
| B: 4× Wojownik + 2× Łucznik + 1× Konnica | 0 | 240 | 240 | 1,00 | 0 | 0 | **100** | 0 |
| B | 10 | 240 | 253 | 1,05 | 21,5 | **78,5** | 0 | 21,5 |
| B | 20 | 240 | 266 | 1,11 | 21,5 | **78,5** | 0 | 21,5 |
| B | 40 | 240 | 292 | 1,22 | 0 | **100** | 0 | 0 |
| C: 3× Łucznik + 3× Oszczepnik (dystansowy) | 0 | 75 | 75 | 1,00 | 0 | 0 | **100** | 0 |
| C | 10 | 75 | 78,9 | 1,05 | 21,5 | **78,5** | 0 | 21,5 |
| C | 20 | 75 | 82,8 | 1,10 | 21,5 | **78,5** | 0 | 21,5 |
| C | 40 | 75 | 90,6 | 1,21 | 0 | **100** | 0 | 0 |

Wnioski z tej ścieżki:
- Przy identycznych składach `isTie` (|ΔM|/max < 1%) zwraca `remis` przed jakimkolwiek losowaniem. Lustro bez bonusu strukturalnego jest więc remisem, a nie wygraną obrońcy.
- Obrońca wygrywa tu tylko przez bonus strukturalny (`structBonusPct`, np. fort/posterunek w polu bitwy), który mnoży wyłącznie część Obrony (`defense × (1 + struct%)`). Komentarz w kodzie (mapFieldBattle.ts:244–262) powołuje decyzję C-COMBAT-Q1 (Maciej, 2026-07-26): bonusy obronne podnoszą wyłącznie Obronę. Ta część wygląda więc na zamierzoną.
- Reguła „upset” (`UPSET_R_THRESHOLD = 1,15`, `UPSET_CHANCE = 0,2`, auto-battle-params.ts:40–41) działa symetrycznie: przy stosunku <1,15 wygrany losuje się z szansą 20%. Stąd 78,5% zamiast 100% przy struct 10–20%. Nie jest to asymetria stron.
- Dla struct 0 nie ma żadnej asymetrii atakujący/obrońca w tej ścieżce.

## 3. Scena bitwy (prawdziwy BattleScene w Chromium) — 1 na 1, identyczne jednostki

Narzędzie: istniejąca sonda `gra/tools/battle-scene-probe.cjs` (bez zmian; uruchomiona z gra/). Jednostka: Wojownik vs Wojownik, teren „Rownina”, bez fortu (FORTS=0), ziarna SEED0=1000+i, PAR=4. Ścieżki: `pomin` (skip() = ta sama symulacja co AUTO sceniczne) i `auto` (przełączenie w AUTO w czasie rzeczywistym). Dwie orientacje: barbarzyńca atakuje / gracz atakuje.

Wyniki (N=12 na komórkę; „pewne” = tryb trafień pewnych, `setActiveHitMode('pewne')`; „losowe” = tryb losowy; pliki `pomiary/probe-1v1.log`, `pomiary/probe-1v1-pewne.log`, `*.json`):

| Ścieżka | Tryb trafień | Kto atakuje | Atakujący wygrywa % | Obrońca wygrywa % | Obrońca zadaje pierwszy cios % |
|---|---|---|---|---|---|
| pomiń | losowe | barbarzyńca | 33,3 | 66,7 | 100 |
| pomiń | losowe | gracz | 33,3 | 66,7 | 100 |
| auto | losowe | barbarzyńca | 33,3 | 66,7 | 100 |
| auto | losowe | gracz | 33,3 | 66,7 | 100 |
| pomiń | pewne | barbarzyńca | 0 | **100** | 100 |
| pomiń | pewne | gracz | 0 | **100** | 100 |
| auto | pewne | barbarzyńca | 0 | **100** | 100 |
| auto | pewne | gracz | 0 | **100** | 100 |

Uwagi do tabeli:
- W trybie losowym 3 z 12 rozstrzygnięć przypisano przez rozbicie (`routed`), a nie przez wynik sceny (pole `inferred` w JSON). Nie zmienia to kierunku wyniku.
- Średnie ciosy (pomiń, losowe): atakujący 8,1 vs obrońca 11,8 (barbarzyńca atakuje). Pewne: atakujący 2 vs obrońca 7 — atakujący ginie po dwóch ciosach obrońcy.
- Wynik nie zależy od tego, która strona jest graczem: obrońca wygrywa w obu orientacjach. Zgadza się z wcześniejszym pomiarem (`30-obrona-claude.md`, tabela A: 60/40 losowe, 100/0 pewne).

## 4. Kontrole wariantów (zakres z dispatchu)

- ZAMIANA STRON (symetria ról): zrobiona — obie orientacje w tabeli §3. Wynik idzie za obrońcą, nie za graczem.
- ZERO TEREN / TEREN POLA: NIE ZMIERZONO w scenie (sonda przyjmuje `terrain`, ale nie uruchomiono wariantów). W ścieżce mocy teren miasta bez muru = mnożnik 1 (city-defense.ts:185), więc nie wpływa na lustro AUTO.
- TA SAMA INICJATYWA: NIE WYKONANO jako kontrola. Scena przeplata jednostki (`turnOrder`, battleScene.ts:5759–5772: atakujący przed obrońcą w każdej parze), ale kolejności nie zmieniano.
- SKŁADY MIESZANE I DYSTANSOWE W SCENIE (≥3 składy × ≥12 ziaren): NIE ZMIERZONO. Sonda obsługuje tylko 1 na 1 identyczne jednostki. Ścieżka mocy obejmuje 3 składy (§2), scena — tylko jeden.
- FORT (struct w scenie): NIE ZMIERZONO w tej rundzie (FORTS=0). Wcześniejszy pomiar: fort przesuwa wynik o około 3 pkt procentowe, czyli w szumie.
- Poziom maksymalny (zasada testowania z 2026-11-26): suwaki i trudność nie wpływają na lustro bitewne (tryb trafień jest parametrem, nie suwakiem). Tryby trafień użyte: losowe i pewne. Nie ustalono innego „maksimum”.

## 5. Mechanizm pierwszego ciosu — co wiadomo, czego nie

Zmierzone: w każdym przebiegu sceny (48/48 w trybie pewnym: 2 ścieżki × 2 orientacje × N=12; 48/48 w trybie losowym) obrońca wykonuje pierwszy cios rundy 1 (`blowSeq` zaczyna się od `d1`). Jedna sonda pojedyncza (`probe-one-auto-barb-pewne.json`, `probe-one-pomin-player-pewne.json`) pokazuje ten sam ciąg `d1 a1 a2 d2 d2 d3 d4 d5 d6`.

Kod (wiedza, nie pomiar): budowanie `turnOrder` w funkcji rozpoczynającej turę (battleScene.ts:5759–5772) wstawia w każdej parze najpierw jednostkę atakującą, potem obrońcę. Tura zaczyna się więc od atakującego. Melee `_doMeleeAttack` (battleScene.ts:9683–9745) zadaje cios przy „connect moment” i od razu pozwala obrońcy kontratakować (`_defenderCounters`), jeśli przeżył i ma budżet kontrataku.

Nieustalone (NIE_ZMIERZONO): dlaczego w rundzie 1 cios zadaje obrońca, a nie atakujący. Hipotezy do sprawdzenia w następnym temacie (bez przesądzania): (a) aktywacja atakującego w rundzie 1 kończy się ruchem bez ciosu, a obrońca w swojej aktywacji dochodzi i uderza; (b) kontrola kontrataku (`_counterBudget`, `engaged`) daje obrońcy pierwszy cios w pierwszym kontakcie. Nie zrobiono śladu pozycji i aktywacji w rundzie 1, więc nie rozstrzygnięto (a) ani (b). Pole `pos` w wynikach to pozycje końcowe po rozbiciu, nie dowód ruchu w rundzie 1.

## 6. Odpowiedź na pytanie właściciela (obrona vs atak)

- Lustro AUTO (mapa, moc): REMIS. Obrońca nie wygrywa wbudowanie. Przewaga obrony istnieje tylko od bonusu strukturalnego (zamierzony wzór C-COMBAT-Q1).
- Lustro w scenie (identyczne 1 na 1): obrońca wygrywa 67% (losowe) lub 100% (pewne) w obu rolach. Zgłoszenie „obrońca wygrywa 9 z 10” nie jest tym samym co wynik sceny, ale kierunek się zgadza. Zamierzenie pierwszego ciosu obrońcy NIE ZNALEZIONO: brak decyzji właściciela o kolejności ciosów w scenie. Jedyny cytat dotyczący „pierwszego ciosu” to cecha Wojownika germańskiego (DANE-DO-MASTERA.md:67, „zasadzka (pierwszy cios)”), a nie reguła ogólna.
- Pytanie do właściciela (bez rekomendacji tu): czy w scenie pierwszy cios ma należeć do atakującego (zgodnie z przeplotem tury), czy do obrońcy? Wariant obrońcy zostawia lustro na korzyść obrony; wariant atakującego wymaga przeprojektowania ruchu (wcześniejszy raport, O2).

## 7. NIE ZMIERZONO / ograniczenia

- Składy mieszane i dystansowe w scenie (§4) — tylko ścieżka mocy.
- Teren i inicjatywa jako kontrole (§4).
- Fort w scenie (§4).
- Ślad pozycji w rundzie 1 (§5) — przyczyna kodowa.
- Pomiar nie porównuje „scena pomiń vs computeInstantResult” (poza zakresem, ten sam wniosek co w poprzednim raporcie).
- Liczba ziaren: scena N=12, ścieżka mocy 200.

## 8. Pliki

- `pomiary/power-mirror.cjs`, `pomiary/power-entry.ts`, `pomiary/power-mirror.json` — ścieżka mocy (prawdziwe funkcje, bundel esbuild).
- `pomiary/probe-1v1.log`, `pomiary/probe-1v1-raw.json` — scena, tryb losowy (pomiń, auto), N=12.
- `pomiary/probe-1v1-pewne.log`, `pomiary/probe-1v1-pewne.json` — scena, tryb pewny (pomiń, auto), N=12.
- `pomiary/probe-one-auto-barb-pewne.json`, `pomiary/probe-one-pomin-player-pewne.json` — pojedyncze przebiegi z `blowSeq`.

## 9. Bramki i weryfikacja

- `gra/` nietknięte (git status: tylko katalog dyspozycji tematu; `gra/node_modules` z `npm ci --ignore-scripts`, nieśledzony).
- Nie uruchomiono `npm run build`/`dev`. Nie zmieniano `gra/`.
- Testy jednostkowe gry nie były celem pomiaru; nie uruchomiono `tsc`.

RUNDY: 1/5 (ostatni werdykt: brak; pierwsza runda)
NASTĘPNY KROK: (1) ślad aktywacji rundy 1 w scenie 1 na 1 (kolejność ruchu i ciosu) — osobny temat pomiarowy; (2) decyzja właściciela: pierwszy cios w scenie (obrońca czy atakujący) — pytanie ABC wg zasad orkiestratora, nie Operatora; (3) składy mieszane i dystansowe w scenie, jeśli właściciel potwierdzi, że wynik sceny ma być źródłem decyzji.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: zgłoszenie „9 z 10” nie wynika z ścieżki mocy (lustro = remis); wynika ze sceny (pierwszy cios obrońcy). Zadania poza zakresem (np. zgodność scena pomiń vs computeInstantResult w trybie pewnym, opisane wcześniej jako O3) nie są tu rozstrzygane.

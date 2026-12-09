# R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1 (zadanie #363, DEFADV, kandydat K4)
GOAL: ustalić, co daje obrońcy przewagę w lustrzanych bitwach AUTO i czy jest zamierzona. Skutek dla gry: czy atakujący ma wbudowaną wadę.
BAZA: 3e81324e83d727dd4bacedaf045f3d95b5def0e5 (origin/main); kandydat bb6765198 (runda 1)
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/**`. gra/ bez zmian. Brak patchy.

## 0. Zakres korekty

Ta runda nie dokłada nowych pomiarów. Odpowiada na 10 zarzutów Evaluatora (commit 511625e80). Większość zarzutów przyjęto i wprowadzono je do wniosków. Wniosek z rundy 1 („KANDYDAT BŁĘDU GRY" dla pierwszego ciosu obrońcy) jest **zawężony**: przyczyna sceny jest NIEUSTALONA, a klasyfikacja zmienia się na NIEUSTALONE dla mechanizmu sceny. Wniosek o ścieżce mocy (lustro AUTO = remis) obowiązuje tylko w zakresie, który zmierzono.

## 1. Odpowiedzi na zarzuty

**Zarzut 1 (mechanizm nieustalony, kod stawia atakującego pierwszego). PRZYJMUJĘ.**
Kod potwierdza zarzut: `gra/src/battle/battleScene.ts:5764–5776` buduje `order` przez przeplot `a[i]` przed `d[i]` (atakujący pierwszy w każdej parze). Pomiar pokazuje cios obrońcy w rundzie 1 w 100% przebiegów. Nie ustalono, dlaczego tak się dzieje. Hipoteza (a) z rundy 1 pozostaje otwarta: start jest w odległości 5 heksów (`startPos` w `pomiary/probe-1v1-pewne.json`: atk [31,77], def [36,77]). Atakujący w swojej aktywacji może dojść do kontaktu bez ciosu, a obrońca uderza w swojej aktywacji. Nie prześledzono `_activateUnit` w rundzie 1, więc hipotezy nie potwierdzono. Brak śladu aktywacji = NIE ZMIERZONO.

**Zarzut 2 (scena tylko 1 na 1, brak składów mieszanych i dystansowych). PRZYJMUJĘ.**
Scena zmierzona tylko dla Wojownik vs Wojownik. Składy 6× Wojownik, mieszany i dystansowy istnieją tylko w ścieżce mocy (tabela §2). W scenie NIE ZMIERZONO.

**Zarzut 3 (brak kontroli rozdzielających przyczyny). PRZYJMUJĘ.**
Wykonano tylko zamianę stron (§3). Nie wykonano: teren zerowy/pole, tę samą inicjatywę, symetryczne rozstawienie, fort w scenie, flankę/tył, zasięg pierwszego ciosu. Wszystko to NIE ZMIERZONO. Wniosek o przyczynie nie jest więc rozdzielony.

**Zarzut 4 (ścieżka mocy nie wywołuje realnej effectiveDefenderM; terrain=1, surowa Obrona). PRZYJMUJĘ.**
Odtworzenie w `pomiary/power-mirror.cjs` przyjmuje mnożnik terenu = 1, bez `structMult` i bez `combatPowerScaledDefFor` (+50% Obrony za fortyfikację/weterana, `gra/src/main.ts:39178–39250`). Wynik „lustro AUTO = remis 100%" dotyczy wyłącznie przypadku bez terenu, bez fortu i bez weterana. Dla bitwy w polu z terenem i fortyfikacją wniosek jest nieważny i nie wolno go przenosić na ten przypadek.

**Zarzut 5 (brak rozstępu; tryb pewny deterministyczny, efektywne n=1). PRZYJMUJĘ.**
W trybie pewnym 12 przebiegów dało identyczne wyniki (avgBlowsAtk 2, avgBlowsDef 7, straty obrońcy 27,3%). Efektywne n = 1 na komórkę dla sceny, a nie 12. Nie raportujemy rozstępu, bo nie jest on zmierzalny w tym trybie. W tabeli mocy (n=200) komórki struct 0 i 40 są rozstrzygane przed losowaniem (remis przez `isTie`, 100% obrony przy struct 40), więc też nie mają rozstępu. Zapis „n ≥ 12 na komórkę" z dispatchu NIE SPEŁNIONY dla trybu pewnego.

**Zarzut 6 (przyczynowość „pierwszego ciosu" nieudowodniona; 7 ciosów obrońcy vs 2 atakującego; rozbicie/pościg, Q107?). PRZYJMUJĘ.**
Dane (`pomiary/probe-1v1-pewne.json`): sampleSeq `d1 a1 a2 d2 d2 d3 d4 d5 d6`, avgBlowsAtk 2, avgBlowsDef 7. Sam pierwszy cios nie tłumaczy takiego rozkładu. Rozbicie i pościg (Q107 w `dyspozycje/PYTANIA-OTWARTE.md` / USTALENIA Z1, Z4, Z8) są równie prawdopodobne i nie zostały sprawdzone. Pojęcia „zmierzony mechanizm" dla pierwszego ciosu nie wolno już używać.

**Zarzut 7 (logi `probe-1v1.log` i `probe-1v1-pewne.log` cytowane, a nie zacommitowane). PRZYJMUJĘ.**
Sprawdzono: w `pomiary/` nie ma plików `.log` (`ls -la`: power-entry.ts, power-mirror.cjs/.json, probe-1v1-pewne.json, probe-1v1-raw.json, probe-one-*.json). Logi konsoli nie zostały zachowane. Odniesienia do nich w rundzie 1 są usunięte w §8 poniżej. Dane źródłowe są w `.json`.

**Zarzut 8 (brak udokumentowanego grepu USTALENIA-WLASCICIELA.md i PYTANIA-OTWARTE.md). PRZYJMUJĘ z uzupełnieniem dowodu.**
Wykonano w tej rundzie:
- `git show origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0:dyspozycje/autobot/runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/USTALENIA-WLASCICIELA.md | grep -n -iE 'pierwsz|inicjatyw|kolejno|cios'`: trafienia dotyczą wyłącznie zwarcia (Z1: zwarcie wzajemnie blokuje do śmierci lub rozbicia; Z3: wyjątek manipułów; Z7: blokowana jednostka bije tego, z którym zwarła się PIERWSZA). Brak reguły o tym, kto zadaje pierwszy cios w rundzie 1 lub o kolejności inicjatywy.
- `grep -n -iE 'pierwsz|inicjatyw|kolejno' dyspozycje/PYTANIA-OTWARTE.md`: trafienia dotyczą innych tematów (np. nazwy cywilizacji, handel, praca), bez wpisu o pierwszym ciosie w bitwie.
Wniosek „zamierzenia nie znaleziono" jest więc poparty grepem obu plików. Plik USTALENIA nie istnieje w drzewie `main`; jest tylko na gałęzi dispatchów (stąd cytowanie z `origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0`).

**Zarzut 9 (drift cytatów kodu). PRZYJMUJĘ, poprawiono.**
- Pełna ścieżka: `gra/src/battle/battleScene.ts`.
- Budowa `order` (przeplot atak/obrona): `battleScene.ts:5763–5776` (nie 5759–5772).
- `cityGatedTerrainMultiplier`: `gra/src/game/city-defense.ts:180` (nie `city-defense.ts:185` ani `city-defense.ts` bez ścieżki w `gra/src/battle/`).
- `effectiveDefenderM` w ścieżce mocy: `gra/src/game/mapFieldBattle.ts:244–272`, a nie `gra/src/battle/mapFieldBattle.ts`. Ten zapis wymaga jeszcze potwierdzenia przez `grep -rn effectiveDefenderM gra/src` przed użyciem w kolejnej rundzie; tutaj zostawiono go wyłącznie do odnotowania.

**Zarzut 10 (bramka tsc pominięta; 1 błąd TS2488 w `gra/src/ui/eventViewport.ts:38`). PRZYJMUJĘ jako odchylenie bazy.**
W tej rundzie tsc NIE URUCHOMIONO: w worktree nie ma `gra/node_modules` (`ls gra/node_modules/.bin/tsc` = brak), a instalacja nie była częścią korekty. Odtworzenie Evaluatora (exit 2, jedna linia TS2488 w `eventViewport.ts:38`) przyjęto jako wynik. Kandydat nie zmienia żadnego pliku w `gra/` (`git diff --name-only 3e81324e8 bb6765198` pokazuje wyłącznie `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/**`), więc błąd jest przedistniejący w bazie i nie jest regresją tematu.

## 2. Skorygowane wnioski

1. **Lustro AUTO z mapy, ścieżka mocy, terrain=1, bez fortu i weterana:** remis 100% przy struct 0 (zmierzone, n=200 ziaren, rozstęp niedostępny dla struct 0 i 40). Przewaga obrony pojawia się tylko od `structBonusPct`. Wzór wiąże się z komentarzem C-COMBAT-Q1 (bonusy obronne podnoszą wyłącznie Obronę). Wniosek „zamierzone" dotyczy tylko tego bonusu, a nie całej ścieżki.
2. **Scena, identyczne 1 na 1, równina, bez fortu:** obrońca wygrywa 67% (losowe, N=12) i 100% (pewne, efektywne n=1), w obu orientacjach ról. Cios obrońcy w rundzie 1: 100% przebiegów. Źródło kolejności nie ustalone (zarzut 1).
3. **Klasyfikacja:** scena = **NIEUSTALONE** (brak śladu aktywacji rundy 1, brak kontroli rozdzielających, brak składów mieszanych i dystansowych w scenie). Nie ma podstaw do klasyfikacji jako KANDYDAT BŁĘDU GRY ani ZAMIERZONE dla pierwszego ciosu. Bonus strukturalny w ścieżce mocy: ZAMIERZONE (C-COMBAT-Q1, wzór w kodzie).
4. **Odpowiedź na pytanie właściciela:** NIE MOŻNA JESZCZE odpowiedzieć, czy atakujący ma wbudowaną wadę w scenie. W ścieżce mocy przy terrain=1 bez fortu wady nie ma. Wada sceny wymaga ustalenia kolejności aktywacji (osobny temat) i pomiarów z §4 poniżej. Nie formułujemy rekomendacji decyzji.

## 3. Dane (tylko zmierzone)

| Ścieżka | Tryb trafień | Rola | Wynik | Źródło |
|---|---|---|---|---|
| moc, struct 0 | — | A vs A | remis 100% | `pomiary/power-mirror.json` |
| moc, struct 10–20 | — | A vs A | obrona 78,5%, upset 21,5% | `pomiary/power-mirror.json` |
| moc, struct 40 | — | A vs A | obrona 100% | `pomiary/power-mirror.json` |
| scena 1v1 | losowe, N=12 | barbarzyńca/gracz | obrona 66,7% (oba) | `pomiary/probe-1v1-raw.json` |
| scena 1v1 | pewne, N=12 (efektywne n=1) | barbarzyńca/gracz | obrona 100% (oba) | `pomiary/probe-1v1-pewne.json` |

## 4. NIE ZMIERZONO (lista zarzutów 2–4, nie wykonano w tej rundzie)

- Składy mieszane i dystansowe w scenie (≥3 składy × ≥12 ziaren).
- Teren zerowy i teren pola w scenie.
- Ta sama inicjatywa jako kontrola.
- Symetryczne rozstawienie, flanka/tył, zasięg pierwszego ciosu.
- Fort w scenie (struct).
- Ślad aktywacji rundy 1 (`_activateUnit`).
- Terrain i fortyfikacja w ścieżce mocy (realne `effectiveDefenderM` z `main.ts`).

## 5. Kroki zalecane (bez rekomendacji decyzji)

1. Osobny temat: ślad aktywacji rundy 1 w scenie 1v1 (kolejność ruchu i ciosu; hipotezy a/b z §5 rundy 1).
2. Osobny temat: kontrole z §4 (teren zerowy, symetria, składy mieszane i dystansowe) przy maksimum poziomów testowych.
3. Decyzja właściciela o pierwszym ciosie w scenie: zostawić jako pytanie ABC wg zasad orkiestratora (nie Operatora).

## 6. Bramki i weryfikacja

- `git diff --name-only 3e81324e8 bb6765198`: wyłącznie katalog dyspozycji tematu (bramka allowlisty spełniona).
- `gra/` nietknięte. Nie uruchomiono `npm run build`/`dev`.
- tsc: NIE URUCHOMIONO w tej rundzie (brak `gra/node_modules` w worktree); odtworzenie Evaluatora (TS2488, eventViewport.ts:38) przyjęto jako błąd bazy (zarzut 10).

## 7. Zakres zapisu w tej rundzie

Commit obejmuje wyłącznie ten plik raportu (`git add` tej ścieżki). Pliki `pomiary/*` bez zmian.

## 8. Pliki

- `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/10-operator-claude.md` (raport rundy 1, bez zmian).
- `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/pomiary/power-mirror.json`, `power-mirror.cjs`, `power-entry.ts`.
- `dyspozycje/autobot/runs/R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/pomiary/probe-1v1-pewne.json`, `probe-1v1-raw.json`, `probe-one-auto-barb-pewne.json`, `probe-one-pomin-player-pewne.json`.
- Kod: `gra/src/battle/battleScene.ts:5763–5776`, `gra/src/game/city-defense.ts:180`, `gra/src/game/mapFieldBattle.ts:244–272`.

## 9. Pytania poza zakresem (do orkiestratora)

Pytania ABC do właściciela nie są zadawane przez Operatora. Zapytanie „Pytania ABC zadaj mi ponownie" w relayu dotyczy orkiestratora i nie zmienia zakresu tej rundy.

RUNDY: 2/5 (ostatni werdykt: Evaluator, zarzuty 1–10; ta runda = obrona)
NASTĘPNY KROK: ponowna ocena Evaluatora (PASS/FAIL) na podstawie §1 i §2; ewentualnie osobne tematy z §5
UWAGI-DLA-ORKIESTRATORA: wniosek rundy 1 o pierwszym ciosie obrońcy jest wycofany jako KANDYDAT BŁĘDU GRY i zastąpiony NIEUSTALONE. Bonus strukturalny obrony pozostaje ZAMIERZONY wg C-COMBAT-Q1.
DEPLOY/PUSH: NIE WYKONANO

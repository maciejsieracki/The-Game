# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony. Skutek dla gracza: czy atakujący ma wbudowaną wadę pierwszego ciosu w bitwie ręcznej/scenie.
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/30-obrona-claude.md`. Kod gry, dane pomiarowe i raport 10-operator bez zmian.
BAZA: 1eee554c216780b43de11023ae8d418dd79f6d62 (kandydat obrony; runda 2 Operatora).
TESTY: nie uruchamiano nowych pomiarów (obrona = korekta wniosków i sprawdzenie cytatów). Sprawdzono ręcznie: `gra/src/battle/battleScene.ts` l.8755–8775 (ścieżka `_advanceStep`) oraz l.9326–9342 (`_fullMoveRuleActive`, `_strikeOnArrival`); `pomiary/dane-surowe-r2.json.gz` (72 rekordy, pola `blowEvents`, `ctl`, `swapState`, `startHp`). Nie uruchamiano `tsc` ani testów (brak zmian kodu).
BLOKADY: K3 (zerowy teren) NIE ZMIERZONO. K4 nie wykonano jako przełącznik. Tryb losowy z zatrzaskiem/zamianą fal NIE ZMIERZONO. Składy 3v3 NIE POWIĄZANE z mechanizmem. MP atakującego w chwili dojścia w B4 NIE ZALOGOWANO.
RUNDY: 2/5 (obrona)
NASTĘPNY KROK: decyzja zamierzoności należy do właściciela (pytanie wg ZASAD ABC zadaje orkiestrator). Przed pytaniem orkiestrator może zlecić K3 i tryb losowy z zatrzaskiem, jeśli pytanie ma dotyczyć składów.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

| Nr | Zarzut (skrót) | Decyzja | Dowód / zmiana |
|---|---|---|---|
| 1 | Teza „MP 1 w zapasie, mimo to nie uderza” w B4 nie zmierzona; MP atakującego zmierzono tylko w L4 | PRZYJMUJĘ (częściowo ODRZUCAM wniosek o braku wpływu MP) | Zgoda: w B4 nie zalogowano MP atakującego po dojściu (`blowEvents` zawiera tylko ciosy; w B4 pierwszy cios to obrońcy, `attMovLeft=4` dotyczy obrońcy). Stwierdzenie „MP 1 w zapasie” w B4 usunięte jako pomiar i zapisane jako wnioskowanie z trajektorii 32→35 (ta sama co w L4). Odrzucam jedynie tezę, że MP nie jest przyczyną: wynika to z kodu, nie z danych. `battleScene.ts:8767–8769`: gdy jednostka stoi na pozycji ciosu i zatrzasku nie ma, `_strikeOnArrival` zwraca false i następuje `done(); return;`. Ta gałąź kończy się PRZED sprawdzeniem `ru.moveLeft` (`:8772`). Zatem zatrzymanie przy dojściu nie zależy od pozostałego MP. To jest wniosek z kodu, a nie zmierzona wartość w B4. |
| 2 | Zakres cytatu 8765–8766 vs 8765–8769 | PRZYJMUJĘ | Komentarz stopu to `battleScene.ts:8765–8766`; gałąź zatrzymania to `:8767–8769`. Cytat poprawiony na 8765–8769. Dla ścieżki po zatrzasku: `:8768` (`_strikeOnArrival`). |
| 3 | K4 nie wykonano jako przełącznik; uzasadnienie danymi, nie dowodem niewykonalności | PRZYJMUJĘ | Zdanie „Morale i pościg nie mogą więc wywołać pierwszego ciosu” jest zbyt mocne i zostaje usunięte. Zmierzono tylko: pierwszy cios w 72/72 przebiegach przy morale 50/50 (`blowEvents[0].moraleAttBefore`=50, `moraleDefBefore`=50). Udział morale i pościgu w wyniku po pierwszym ciosie NIE ROZSTRZYGNIĘTY. |
| 4 | K3 (zerowy teren) NIE ZMIERZONO | PRZYJMUJĘ | Luka otwarta, bez zmian w wniosku. Wniosek dotyczy wyłącznie Równiny. |
| 5 | Tryb losowy nie powtórzony z zatrzaskiem ani zamianą fal | PRZYJMUJĘ | Wniosek ograniczony do trybu pewnego n=1 (jak w dispatchu). W §5 raportu 10-operator tryb losowy jest opisany jako luka. |
| 6 | Składy 3v3 nie powiązane z mechanizmem | PRZYJMUJĘ | Usunięto z wniosków zdanie łączące 1v1 ze składami. Dane 3v3 (`pomiary/comp-3v3.md`, tryb losowy, N=8, dane r1) są tylko kontekstem. Nie wiadomo, czy zatrzask lub zamiana fal zmienia wynik w składach. |

## 1. Wniosek (po obronie)

**Mechanizm: wniosek z kodu i śladu** (kontrole K1 i zatrzask rozdzielają przyczynę wyłącznie w zmierzonym układzie: 1 na 1, Wojownik vs Wojownik, Równina, bez fortu, tryb pewny, n=1 na konfigurację i seed, 12 przebiegów na konfigurację).

Zmierzone (dane: `pomiary/dane-surowe-r2.json.gz`, tabela 1 w `pomiary/trace-1v1-r2.md`):
- K1 (zamiana kolejności fal) przenosi pierwszy cios: D5 i D4 → 12/12 cios atakującego; B5 i B4 → 12/12 cios obrońcy. Kontrola potwierdzona w danych: `ctl` zawiera „BAP: atk -> ZAMIENIONO na def”, `swapState`=2 w 24/24 przebiegach D.
- Zatrzask wymuszony przenosi pierwszy cios niezależnie od kolejności: L5 i L4 → 12/12 cios atakującego.
- MP atakującego w L4 po dojściu = 1 (zmierzone). W B4 MP po dojściu nie zalogowano; brak ciosu atakującego w B4 wynika z gałęzi kodu `battleScene.ts:8767–8769`, która zatrzymuje ruch przed sprawdzeniem MP (`:8772`). Wniosek „MP nie jest przyczyną” opiera się na kodzie, nie na pomiarze B4.

Mechanizm (kod, z potwierdzeniem śladem):
1. Tura AUTO wykonuje dwie fale (`battleScene.ts:5792–5798` i `:6276`). Fala atakującego zbliża się, fala obrońcy uderza w swojej kolejce.
2. Bez zatrzasku dojście na pozycję ciosu kończy ruch (`battleScene.ts:8765–8769`; komentarz „Przed pierwszym zderzeniem wrecz: stop -- cios pada w nastepnej turze”). Cios w tej turze daje dopiero druga fala.
3. Po zatrzasku `_fullMoveRuleActive` (`:9328`) włącza `_strikeOnArrival` (`:9336–9339`): cios na dojściu.

Zamierzenie:
- ZAMIERZONE W KODZIE: komentarz `battleScene.ts:8765–8766` opisuje zatrzymanie przed pierwszym zderzeniem jako celowe dla ścieżki przed zatrzaskiem.
- BEZ POTWIERDZENIA WŁAŚCICIELA: w `USTALENIA-WLASCICIELA.md` (gałąź dispatchów) nie znaleziono pozycji o tym, kto uderza pierwszy przy pierwszym kontakcie.
- Zamiar nie jest dowodem, że gra ma tę przewagę świadomie w każdym układzie.

Skutek dla gracza (bez rekomendacji): w zmierzonej scenie 1 na 1 atakujący, który podchodzi z 4–5 kratek w pierwszej turze bez zatrzasku, nie zadaje ciosu w tej turze; pierwszy cios wykonuje obrońca w swojej fali. Zatrzask (pierwszy kontakt wrecz) znosi to dla atakującego.

## 2. Tabela kontroli (wynik r2, bez zmian względem raportu 10-operator)

| Konfiguracja | Odległość | K1 zamiana fal | Zatrzask | Pierwszy cios (atk/def) | Obrona/atak wygrywa |
|---|---|---|---|---|---|
| B5 baza | 5 | nie | nie | 0/12 | 12/0 |
| D5 K1 | 5 | tak | nie | 12/0 | 0/12 |
| L5 zatrzask | 5 | nie | tak | 12/0 | 0/12 |
| B4 baza | 4 | nie | nie | 0/12 | 12/0 |
| D4 K1 | 4 | tak | nie | 12/0 | 0/12 |
| L4 zatrzask | 4 | nie | tak | 12/0 | 0/12 |

## 3. Zakres (co jest, a czego nie ma)

- Zmierzono: wyłącznie Wojownik vs Wojownik, Równina, bez fortu, tryb pewny, starty 5 i 4 kratki, MP 4.
- Nie zmierzono: K3 (teren), K4 (morale i pościg jako przełącznik), tryb losowy z zatrzaskiem lub zamianą fal, składy 3v3 i mieszane z kontrolami, MP atakującego po dojściu w B4.
- Zdanie właściciela o zamierzeniu wymaga decyzji właściciela; ten raport nie rekomenduje wyboru.

## 4. Pliki

- `pomiary/trace-1v1-r2.md` — tabele kontroli, śladu i per seed.
- `pomiary/dane-surowe-r2.json.gz` — 72 surowe przebiegi.
- `pomiary/_trace-entry-r2.ts`, `pomiary/_trace-driver-r2.cjs` — sonda i driver r2 (kopie).
- `pomiary/comp-3v3.md`, `pomiary/trace-1v1.md` — artefakty r1 (kontrole K1 w `trace-1v1.md` nieaktualne, zastąpione r2).

## 5. Uwagi dla orkiestratora

- `gra/node_modules` z `npm ci --ignore-scripts` pozostaje w worktree do sprzątania.
- Wniosek z r1 o „ruchu zjadającym MP” jest odrzucony (zob. raport 10-operator §1).

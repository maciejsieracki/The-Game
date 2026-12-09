# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Operator (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony. Skutek dla gracza: czy atakujący (zwykle gracz) ma wbudowaną wadę w bitwie ręcznej/scenie.
ZMIANY/COMMIT: tylko `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/**` (dane, sonda, raport). gra/ bez zmian w commicie; sonda r2 była tymczasowa (gra/tools/_trace-entry.ts, .html, _trace-driver.cjs) i została usunięta z worktree po pomiarach — kopie w `pomiary/_trace-*-r2.*`.
BAZA: d0016dcce (kandydat runda 2; kod gry = d16e1d044 = origin/main, bez różnic w src).
TESTY: pomiar w Chromium (headless, vite programowo, `pomin`, hit=pewne). 72 przebiegi (6 konfiguracji × seedy 1–6 × orientacje barb/player). `npm ci --ignore-scripts` w gra/ (bez build/dev). `tsc` i zestaw testów NIE URUCHAMIANO (pomiar bez zmian kodu).
BLOKADY: brak blokad kryteriów. K3 (teren) NIE ZMIERZONO (scena na Równinie, bez zmiany terenu). K4 nie wykonano jako przełącznik — uzasadnienie w §3.
RUNDY: 2/5
NASTĘPNY KROK: decyzja, czy „pierwszy cios w scenie 1 na 1 przy zatrzasku/bez zatrzasku" jest zamierzony, należy do właściciela (pytanie wg ZASAD ABC zadaje orkiestrator; subagent nie zadaje). Wynik r2 zamyka kryterium „przyczyna rozdzielona” (K1 i zatrzask działają).
DEPLOY/PUSH: NIE WYKONANO

## 1. Wniosek (poprawiony względem r1)

**Mechanizm: wniosek z kodu i śladu** (nie „USTALONY”; kontrole K1 i zatrzask rozdzielają przyczynę w zmierzonym układzie, lecz nie ma pomiaru poza nim).

Zmierzone, ograniczone do: Wojownik vs Wojownik, Równina, bez fortu, tryb pewny (n=1 na konfigurację i seed; 12 przebiegów na konfigurację = 6 seedów × 2 orientacje), start 5 kratek (MP 4) oraz 4 kratki (MP 4):

- **K1 (zamiana kolejności fal AUTO) przenosi pierwszy cios.** Bez zmiany: atakujący wykonuje falę 1 (zbliża się, zatrzymuje się przy wrogu), obrońca falę 2 i zadaje pierwszy cios: 12/12 obrona. Z zamienioną kolejnością (obrońca pierwszy): obrońca zbliża się, atakujący w fali 2 uderza pierwszy: 12/12 atak (tabela 1, wiersze B5/D5, B4/D4).
- **Zatrzask wzwarcia przenosi pierwszy cios niezależnie od kolejności.** Wymuszony zatrzask (`_meleeLatched`) przy starcie 5 kratek: atakujący uderza po dojściu (`_strikeOnArrival`), 12/12 atak (wiersz L5). Ta sama reguła przy 4 kratkach: 12/12 atak (L4).
- **Ruch zjadający MP NIE jest przyczyną** (poprawka do r1, która ją wskazała). Przy 4 kratkach atakujący dochodzi do wroga z MP 1 w zapasie (ta sama trajektoria 32→35 co w L4, gdzie MP 1 zostaje w chwili ciosu) i mimo to nie uderza bez zatrzasku (B4: obrona 12/12). Brak ciosu na dojściu bez zatrzasku wynika z reguły zatrzymania, nie z wyczerpania puli ruchu.

Mechanizm (kod, z potwierdzeniem śladem):
1. Tura AUTO wykonuje dwie fale (`battleScene.ts:5792–5798`: `_beginTurn` → `_beginAutoBatchPhase('atk', a)`; `:6276` `_finishAutoBatchPhase` → fala `'def'`). Fala atakującego zbliża się do wroga, a fala obrońcy uderza w swojej kolejce.
2. Bez zatrzasku wzwarcia krok do pozycji ciosu kończy ruch: `battleScene.ts:8765–8766` („Przed pierwszym zderzeniem wrecz: stop -- cios pada w nastepnej turze”). Cios w tej turze daje dopiero druga fala, czyli obrońca.
3. Po zatrzasku (`_meleeLatched`, ustawiany przy pierwszym kontakcie wrecz, `_refreshMeleeLatch` l.8552–8554) reguła `_fullMoveRuleActive` (l.9328) włącza `_strikeOnArrival` (l.9336–9339): cios na dojściu, bez względu na pozostały MP.

Zamierzenie:
- **ZAMIERZONE W KODZIE**: komentarz `battleScene.ts:8765–8766` („Przed pierwszym zderzeniem wrecz: stop -- cios pada w nastepnej turze”) opisuje to zachowanie jako celowe dla ścieżki przed zatrzaskiem.
- **BEZ POTWIERDZENIA WŁAŚCICIELA**: `USTALENIA-WLASCICIELA.md` (gałąź dispatchów, `runs/R-WEB-BATTLE-RULES-OWNER-SPEC-Q1/`) nie zawiera reguły o tym, kto uderza pierwszy w rundzie 1 ani o zachowaniu przed zatrzaskiem (grep: Z1–Z9, D1–D5, H2, M1–M2, A1 — zwarcie wzajemne, ONE_STRIKE, pościg, konnica; żadnej pozycji o inicjatywie przy pierwszym kontakcie). Zamierzenie nie jest potwierdzone przez właściciela.

Skutek dla gracza (bez rekomendacji): w scenie 1 na 1 (Wojownik vs Wojownik, równina, tryb pewny) atakujący, który podchodzi do wroga z odległości 4–5 kratek w pierwszej turze bez zatrzasku, nie zadaje ciosu w tej turze; pierwszy cios wykonuje obrońca w swojej fali. Zatrzask (pierwszy kontakt wrecz w bitwie) znosi tę wadę dla atakującego.

## 2. Tabela kontroli (wynik r2)

| Konfiguracja | Odległość start | Zamiana fal (K1) | Zatrzask wymuszony | Pierwszy cios (atk/def) | Zwycięzca obrona/atak | Mediana rund |
|---|---|---|---|---|---|---|
| B5 baza | 5 | nie | nie | 0/12 | 12/0 | 6 |
| D5 K1 obrońca pierwszy | 5 | tak | nie | 12/0 | 0/12 | 7 |
| L5 zatrzask | 5 | nie | tak | 12/0 | 0/12 | 6 |
| B4 baza | 4 | nie | nie | 0/12 | 12/0 | 6 |
| D4 K1 obrońca pierwszy | 4 | tak | nie | 12/0 | 0/12 | 7 |
| L4 zatrzask | 4 | nie | tak | 12/0 | 0/12 | 6 |

Surowe dane: `pomiary/dane-surowe-r2.json.gz` (72 przebiegi, pola `phases`, `ctl`, `blowEvents`). Tabele: `pomiary/trace-1v1-r2.md` (tabela 1 kontroli, tabela 2 śladu rundy 1, tabela 3 per seed/orientacja).

Dowód, że K1 zadziałała: w każdym przebiegu D5/D4 pole `ctl` zawiera „BAP: atk -> ZAMIENIONO na def” i „FIN def -> BAP atk”, a `phases` pokazuje kolejność `def, atk, def[]`; `swapState` = 2 w 24/24 przebiegach. W r1 zamiana `turnOrder` nie działała, bo ścieżka AUTO (fale) nie czyta `turnOrder` (ustawianego w `_beginTurn` l.5780, używanego poza falami); r2 podmienia metody fal na instancji sceny.

## 3. Pozostałe kryteria

- **K2 (symetria rozstawienia)**: start atk (31,77) / def (36,77) — symetria kolumnowa względem kolumny 33,5, ten sam rząd, identyczny teren. Zamiana ról barb/player (orientacje) daje identyczne sekwencje we wszystkich 72 przebiegach (tabela 3). Spełnione przez konstrukcję i pomiar orientacji.
- **K4 (morale/pościg wyłączone)**: nie wykonano jako przełącznik. Uzasadnienie z danych: pierwszy cios rundy 1 we wszystkich 72 przebiegach pada przy morale 50/50 (przed jakimkolwiek ciosem morale nie zmienione); po pierwszym ciosie morale atakującego spada (27,3), a pościg wymaga rozbicia (`PURSUIT_REPLAN`, reguła Z4), które nie może wystąpić przed pierwszym ciosem. Morale i pościg nie mogą więc wywołać pierwszego ciosu.
- **Zatrzask wymuszony**: wykonany (L5, L4), 12/12 atak; efekt odwraca wynik, jak zarzucił Evaluator.
- **Seedy 1–6 w obu orientacjach**: wykonane dla wszystkich konfiguracji (tabela 3).
- **Pole startHp**: w r2 `startHp` brane z obiektu `BattleUnit` przed bitwą (22/22 we wszystkich przebiegach), nie z `RuntimeBattleUnit`.

## 4. Porównanie z r1 i poprawki raportu

- Nagłówek mechanizmu: „wniosek z kodu i śladu” (r1: „USTALONY” — zmienione).
- Klasyfikacja zamierzenia: „ZAMIERZONE W KODZIE (komentarz battleScene.ts:8765–8766 „Przed pierwszym zderzeniem wrecz: stop -- cios pada w nastepnej turze”), BEZ POTWIERDZENIA WŁAŚCICIELA”. Cytat poprawiony: 8765–8766 (przed zatrzaskiem); 8767–8769 to kod tej samej gałęzi. Zapis `battleScene.ts:6185` (`if (ru.moveLeft <= 0) { done(); return; }`) należy do `_resumeFullMoveLive` (ścieżka po zatrzasku), nie do ścieżki przed zatrzaskiem. Komentarz `:9335–9337` z r1 to `_strikeOnArrival` (poprawnie: `:9336–9339`).
- Wskazany w r1 mechanizm „ruch zjada cały MP” — odrzucony (§1, kontrola 4 kratek).
- Efektywne N składów 3v3 (`comp-3v3.md` r1): N=8 na komórkę × 2 orientacje dały identyczne wyniki, więc efektywne N = 8 (nie 16). Dane składów nie zostały ponownie zmierzone w r2 (poza zakresem tego kroku).
- `startHp` naprawione (§3).

## 5. Rozstęp z trybu losowego (n≥12, dla kontekstu)

Tryb losowy (pomiar DEFADV r1 z `R-WEB-BATTLE-DEFENDER-ADVANTAGE-MIRROR-MEASURE-Q1/pomiary/probe-1v1-raw.json`, N=12, obie orientacje): obrońca wygrywa 66,7%, obrońca zaczyna walkę 100%. W r2 tryb losowy nie był powtarzany z zatrzaskiem ani zamianą fal, więc nie wiadomo, jak te dwie kontrole zmieniają wynik w trybie losowym. To jest luka do zamknięcia osobnym pomiarem (nie wnioskowano poza tryb pewny).

## 6. Zasada testowania „maksimum”

Nie dotyczy tej sceny: brak suwaka poziomu w scenie 1 na 1. Tryb trafień „pewny” (hit=pewne) i ścieżka `pomin` są stałymi konfiguracjami sondy, zgodnie z dispatchem.

## 7. Pliki

- `pomiary/trace-1v1-r2.md` — tabele kontroli, śladu rundy 1 i per seed/orientacja.
- `pomiary/dane-surowe-r2.json.gz` — surowe wyniki 72 przebiegów.
- `pomiary/_trace-entry-r2.ts` — sonda r2 (kopia z worktree, z kontrolami `dist`, `ctrl: defFirst`, `latch`).
- `pomiary/_trace-driver-r2.cjs` — driver (uruchamiany przez vite programowo; bez `npm run`).
- `pomiary/trace-1v1.md`, `pomiary/instrumentacja.patch`, `pomiary/dane-surowe.json.gz`, `pomiary/comp-3v3.md`, `pomiary/trace-driver.cjs` — artefakty r1 (zachowane; wpisy K1 w `trace-1v1.md` są nieaktualne i zastąpione r2).

## 8. Uwagi dla orkiestratora

- Nie zadawano pytania do właściciela (rola orkiestratora). Zamierzenie wymaga decyzji właściciela (pytanie wg ZASAD ABC). Skutek do opisania w pytaniu: kto uderza pierwszy przy pierwszym kontakcie bez zatrzasku — obecnie obrońca, bo fala atakującego kończy się na kontakcie bez ciosu.
- `gra/node_modules` (z `npm ci --ignore-scripts`) pozostaje w worktree do sprzątania przez orkiestratora. Plików tymczasowych sondy nie ma już w `gra/tools/`.
- Nie mierzono: tryb losowy z zatrzaskiem/zamianą (§5); K3 (teren); składy 3v3 w r2.

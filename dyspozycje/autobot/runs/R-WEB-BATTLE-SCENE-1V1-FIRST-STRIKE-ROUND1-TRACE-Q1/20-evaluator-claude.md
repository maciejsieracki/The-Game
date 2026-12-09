# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Evaluator (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony (ocena kandydata r2).
ZMIERZONO NA: kandydat 1eee554c216780b43de11023ae8d418dd79f6d62 (baza d0016dcce763bb45b8b7945bb624dcd44133dfa1; kod gry bez różnic).
ZMIANY/COMMIT: tylko ten raport (`20-evaluator-claude.md`). Sonda i mutacja były w kopii roboczej i zostały usunięte/cofnięte (`git checkout`).
TESTY: patrz niżej. tsc i 5 bramek referencyjnych NIE URUCHAMIANO (diff kandydata nie dotyka gra/; zakres = pomiar).
BLOKADY: brak.
RUNDY: 2/5 (ocena r2). Evaluator nie wydaje werdyktu końcowego.
NASTĘPNY KROK: Obrona (Haiku) → Final Control.
DEPLOY/PUSH: NIE WYKONANO

## 1. Allowlista i zakres
`git diff --name-only d0016dcce..1eee554c2` = 5 plików, wszystkie pod `dyspozycje/autobot/runs/R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1/` (10-operator-claude.md, pomiary/_trace-driver-r2.cjs, _trace-entry-r2.ts, dane-surowe-r2.json.gz, trace-1v1-r2.md). gra/ bez zmian. Zero osłabionych testów (brak zmian testów). OK.

## 2. Odtworzenie pomiaru (własne, niezależne uruchomienie)
Sonda r2 uruchomiona na kandydacie (Chromium 1243, `npm ci --ignore-scripts`; wymagana zmiana wyłącznie ścieżki przeglądarki w sterowniku). Wojownik vs Wojownik, Równina, hit=pewne, `pomin`, seedy 1–6 × orientacje barb/player = 12 przebiegów na konfigurację:

| Konfiguracja | Pierwszy cios atk/def | Zwycięzca obrońca/atakujący | Mediana rund |
|---|---|---|---|
| B5 baza | 0/12 | 12/0 | 6 |
| D5 zamiana fal | 12/0 | 0/12 | 7 (swapState=2 w 12/12) |
| L5 zatrzask | 12/0 | 0/12 | 6 |
| B4 baza | 0/12 | 12/0 | 6 |
| L4 zatrzask | 12/0 | 0/12 | 6 |

Zgodne 1:1 z tabelą kontroli Operatora (D4 nie powtarzano). Surowe dane kandydata (72 wpisy): zgodne z raportem; startHp 22/22 poprawne we wszystkich 72.

## 3. Własna mutacja
W `battleScene.ts` `_fullMoveRuleActive` usunięto warunek `!this._meleeLatched` (kopia, cofnięte). Wynik: B5 (6 przebiegów) i B4 (6 przebiegów): pierwszy cios atakującego 6/6 i 6/6, zwycięzca atakujący 6/6 i 6/6 — czyli sama reguła zatrzasku (stop przed pierwszym zderzeniem, `_strikeOnArrival` tylko po zatrzasku) odpowiada za przewagę obrońcy w tym układzie. Potwierdza wniosek Operatora niezależnym przełącznikiem w kodzie gry (nie tylko podmianą fal w sondzie).

## 4. Sprawdzenie cytatów kodu
`battleScene.ts`: komentarz „Przed pierwszym zderzeniem wrecz: stop…” l.8765; `_fullMoveRuleActive` l.9328; `_strikeOnArrival` l.9336–9339; `_refreshMeleeLatch` l.8552–8554; `_beginAutoBatchPhase('atk')` ok. l.5798; `_finishAutoBatchPhase` → fala 'def' ok. l.6276. Zgodne. Poprawki r2 względem r1 (nagłówek „wniosek z kodu i śladu”, klasyfikacja „ZAMIERZONE W KODZIE, BEZ POTWIERDZENIA WŁAŚCICIELA”, N=8 dla 3v3, startHp) wprowadzone.

## 5. Zarzuty (wszystkie drobne, żaden nie unieważnia wniosku)
1. `10-operator-claude.md` §1, akapit „Ruch zjadający MP NIE jest przyczyną”: teza „przy 4 kratkach atakujący dochodzi z MP 1 w zapasie i mimo to nie uderza bez zatrzasku (B4)” NIE jest zmierzona w B4. W danych B4 pole `attMovLeft` pierwszego ciosu dotyczy obrońcy (=4), a MP atakującego po dojściu jest zmierzone tylko w L4 (=1). Wniosek o B4 to ekstrapolacja z L4 (ta sama trajektoria). Dowód: dane-surowe-r2.json.gz, wpisy b4|* (attMovLeft=4 przy ciosie def) vs l4|* (attMovLeft=1 przy ciosie atk). Mutacja (pkt 3) pośrednio wspiera tezę, ale raport powinien oznaczyć to jako wniosek, nie pomiar.
2. Cytat zamierzenia: dispatch r2 wymagał zakresu 8765–8769; raport podaje 8765–8766 (z dopiskiem, że 8767–8769 to ta sama gałąź). Różnica kosmetyczna; zakres w kodzie obejmuje 8765–8769 (komentarz + `_canAttackFrom` + `_strikeOnArrival` + `done()`).
3. K4 (wyłączone morale/pościg) nie wykonana jako przełącznik; uzasadnienie oparte na danych (pierwszy cios przy morale 50/50), nie na dowodzie niewykonalności z kodu, jak żądał dispatch. Wniosek o pierwszym ciosie jest wystarczająco poparty (zatrzask i mutacja odwracają wynik), ale nie rozstrzyga udziału morale/pościgu w SKUTKU końcowym (kto wygrywa po pierwszym ciosie).
4. K3 (zerowy teren) NIE ZMIERZONO (raport to jawnie przyznaje) — luka wobec pkt 2 zadania.
5. Tryb losowy nie powtórzony z zatrzaskiem/zamianą fal (raport przyznaje, §5); wniosek ograniczony do trybu pewnego n=1 — zgodnie z dispatchem, ale brak potwierdzenia, że w trybie losowym zatrzask też usuwa 67% obrońcy.
6. Składy 3v3 (`comp-3v3.md`): 3v3 wręcz 100% obrońca (N=8, tryb losowy) NIE zostały powiązane z mechanizmem; nie sprawdzono, czy zatrzask/zamiana fal zmienia wynik także w 3v3 — uogólnienie z 1v1 na składy nie jest dowiedzione (raport tego nie twierdzi; wniosek nadal ograniczony do 1v1).

## 6. Ocena
Wniosek raportu (mechanizm: stop przed pierwszym zderzeniem + dwie fale AUTO → pierwszy cios obrońcy przy starcie 4–5 kratek, ZAMIERZONE W KODZIE, BEZ POTWIERDZENIA WŁAŚCICIELA, ograniczony do 1v1/pewny/Równina) jest odtworzony i potwierdzony własną mutacją. Zarzuty 1–6 to luki dokumentacyjne/zakresu, nie błędy. PASS-WITH-NOTES.

## 7. UWAGI-DLA-ORKIESTRATORA
- Sterownik r2 ma zakodowaną ścieżkę `/opt/pw-browsers/chromium` (katalog, nie plik) — w tym środowisku wymaga `executablePath` do `chromium-1243/chrome-linux64/chrome` lub `_chrome-path.cjs`; dotyczy tylko powtórzenia pomiaru.
- Skutek dla gracza (do pytania ABC, rola orkiestratora): atakujący podchodzący z 4–5 kratek w turze 1 bez wcześniejszego kontaktu nie uderza w tej turze; obrońca zadaje pierwszy cios.

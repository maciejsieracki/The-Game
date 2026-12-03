# 30-obrona-claude — R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2 (runda 1/5, Obrona Operatora)

STATUS: NIE_ODTWORZONO (strona narodzin na żywo; zarzuty 1–5 przyjęte i poprawione w tej rundzie, zarzut 6 i 7 uwzględnione; scenariusz zapełnionego stosu daje realny stan „generał czeka”, zob. UWAGI)
DOMAIN: GAME (diagnostyka na żywej grze; bez zmian logiki gry)
TEMAT: R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2
GOAL: zmierzyć na żywo stronę narodzin drugiego generała w Żelazie i znaleźć scenariusz, w którym zamówiony generał się nie pojawia; przy braku — NIE_ODTWORZONO z tabelą.
BAZA/KANDYDAT: 108246343613a9e4519b89226d21f4dd3304b286 (origin/main) → kandydat d003c0a93 → poprawka tej rundy (SHA w polu sha odpowiedzi).
ZMIANY-COMMIT: tylko allowlista — `gra/tools/iron-commander-birth-live-measure.cjs` (harness: wynik bez doklejania starego pliku, nowy wariant a3/a4 z realnym stosem 500, zrzuty do `shots/`, usunięty b1), `runs/.../live-results.json` (świeży przebieg), `runs/.../shots/*.png` (15 zrzutów), ten raport. Bez zmian w `gra/src`, `gra/data`, `civ-test-hooks.ts`, `WERSJE.md`.
DEPLOY-PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora

1. **PRZYJĘTY.** Wariant „pełny stos 30” nie był pełnym stosem (limit `armyStackLimit()` = `BATTLE_MAX_PER_SIDE` = 500, gra/src/battle/battleScene.ts l. 742–744; gra/src/main.ts l. 4699–4701). Dodane warianty: **a3** (stos 500 PRZED zakupem) i **a4** (stos 500 PO zakupie, potem tury). a1 przemianowany na „stos 30 (nie pełny)”. Wynik: w a3 zakup odrzucony przez grę (toast „Armia nie może mieć więcej niż 500 jednostek (limit bitwy).”, zrzut `shots/zakup-zakup-2-przy-pe-nym-stosie-500-0.png`, obejrzany); w a4 zakup przyjęty, a generał nie rodzi się przez 4 tury (zob. tabelę).
2. **PRZYJĘTY.** Wariant b1 (oblężenie po zakupie) usunięty z harnessu i z tabeli pomiarów; wpisany jako NIE_ZMIERZONO (hak `setCityBesieged` zdejmowany przez grę po turze, brak realnego oblegającego). Wariant b2 (oblężona stolica przed zakupem) pozostaje: to pomiar bramki zakupu, nie narodzin.
3. **PRZYJĘTY.** Opcja `--shot` z nagłówka usunięta; zrzuty robi teraz `shot()` (page.screenshot) po każdym zakupie i w a3/a4 po turach. Zapisano 15 PNG w `runs/.../shots/`. **Obejrzane (Read) 2 z 15**: `a4-po-turach.png` (pasek „Wymaga decyzji”, Testpolis) i `zakup-zakup-2-przy-pe-nym-stosie-500-0.png` (toast limitu 500). Pozostałe 13 zapisane, NIE obejrzane w tej rundzie — NIE_ZMIERZONO co do treści wizualnej.
4. **PRZYJĘTY.** Harness nie dopisuje już do istniejącego `live-results.json` przy pierwszym przebiegu (`FRESH=1`); bieżący plik to jeden przebieg (dwa wywołania ONLY dopisujące warianty w tym samym przebiegu; jeden zapis na wariant). Niedeterminizm tury narodzin: **a1 w tym przebiegu rodzi generała w t3** (alive 1 w t2, alive 2 w t3), a w przebiegu d003c0a93 — w t2 (raport Operatora: gens=2 w t2). a2 w tym przebiegu: gens=2 w t2 (zgodnie z poprzednim). Wniosek: tura narodzin jest t2 lub t3 zależnie od przebiegu; podaję zakres, nie jedną wartość.
5. **PRZYJĘTY.** Liczba obserwowanych tur podana per wariant (tabela). Pętla urywa się przy braku postępu tury: a2 zatrzymana w t4 (adv=false, toast bannera playtestu), d1 w t4 (adv=false, toast „Konnica — osobno, wróciła na (48,31), ruch zwrócony”). Przyczyna blokady końca tury po narodzinach NIE zbadana — NIE_ZMIERZONO (kandydat do osobnej obserwacji).
6. **UWZGLĘDNIONY** (bez zmiany wniosku). Wariant c1 (zakup w innym mieście): NIE_ZMIERZONO, rozstrzygnięty kodem `attemptGeneralPurchase` (gra/src/game/generals.ts l. 87–93) — przyjmuje tylko stolicę.
7. **PRZYJĘTY (nit).** Pole `toast` w wynikach zakupu bywa bannerem „PLAYTEST MAPA…”. Dowód przyjęcia zakupu = wzrost kolejki (`accepted`, `after.queued > before.queued`); dowód odmowy = `btnDisabled` lub toast limitu/stosu. Tabela poniżej opiera się na tych polach.

## Bramki (surowe wyniki w tej rundzie)

- Build: `node ./node_modules/vite/bin/vite.js build --outDir /tmp/claude-0/obrona-birth-dist --emptyOutDir` — EXIT 0 (21,6 s). `npm ci --ignore-scripts` w gra/ — EXIT 0.
- Harness (Chromium headless, `?playtest=mapa&civTest=1`, era 3, Praca 100, 1 000 000 złota i ludzi, stolica z Koszarami): warianty a1, a2, a3, a4, b2, d1, e1, f1, g1 — **wszystkie zakończone bez `fatal`, `errs` = 0 we wszystkich wariantach** (liczby z `live-results.json`).
- Nie uruchamiano testów jednostkowych (zmiana tylko w harnessie narzędziowym, bez kodu gry; tsc nie dotyczy pliku .cjs).

## Tabela wariantów (żywa gra; świeży przebieg tej rundy; liczby z live-results.json)

| Wariant | Stan wejściowy | Zakup (accepted / btnDisabled / toast) | Obserwowane tury | Narodziny generała (alive / kolejka) | Wynik |
|---|---|---|---|---|---|
| a1 stos 30 PRZED zakupem (NIE pełny; limit 500), 1 żywy | stos na stolicy 30+2 | przyjęty (q 0→1) | 6 (t2–t7) | t2 alive 1 (q 0); **t3 alive 2** | rodzi się jako generał |
| a2 stos 30 PO zakupie, 1 żywy | zakup, potem +30 Hastati | przyjęty (q 0→1) | 4 (t2–t4), t4 zablokowane (adv=false) | t2 alive 2 (q 0) | rodzi się jako generał |
| a3 PEŁNY stos 500 PRZED zakupem, 1 żywy | stos 500 na stolicy (unitsAt=500) | **odrzucony** — toast „Armia nie może mieć więcej niż 500 jednostek (limit bitwy).”, q 0 | 4 (t2–t5) | alive 1 bez zmian (brak zakupu) | zakup blokowany limitem stosu (zamierzone) |
| a4 PEŁNY stos 500 PO zakupie, 1 żywy | zakup, potem stos 500 (unitsAt=500) | przyjęty (q 0→1) | 4 (t2–t5) | **alive 1, q 1 przez t2–t5** (generał nie rodzi się) | czeka na miejsce w stosie (zob. UWAGI) |
| b2 stolica oblężona PRZED zakupem | `setCityBesieged` | **odrzucony** — toast „Miasto jest oblężone — rekrutacja zablokowana” | — | — | zgodne z bramką |
| d1 zakup → zapis → tura → wczytanie w kolejce → tury | zapis `birth-live-slot` | przyjęty; zapis OK | przed wczytaniem t2; po wczytaniu t1→t4 | po wczytaniu: alive 1 q 1 (kolejka zachowana); potem t2 alive 2 | kolejka przeżywa wczytanie; narodziny działają |
| e1 2 zamówione naraz przy 1 żywym | 1/3 → kolejka 1 → 2 | #2 przyjęty, #3 przyjęty, #4 **odrzucony** (btnDisabled=true) | 6 (t2–t7) | t2 alive 1 q 1; **t3 alive 3 q 0** | oba rodzą się jako generałowie; limit 3 działa |
| g1 2 żywych + 1 zamówiony | 2/3 → kolejka 1 | #3 przyjęty, #4 **odrzucony** (btnDisabled=true) | 5 (t2–t6) | t2 alive 3 q 0 | zgodne z limitem |
| f1 zabity 1. generał, potem 2 zamówienia | 0/3 → kolejka 1 → 2 | przyjęte ×2 (toast „Generał rekrutujący zginął…” — bannery z poprzedniej śmierci) | 6 (t2–t7) | t2 alive 1 q 1; **t4 alive 2** | oba rodzą się jako generałowie |
| c1 zakup w innym mieście | — | NIE_ZMIERZONO (kod, zob. zarzut 6) | — | — | — |
| b1 oblężenie po zakupie | — | — | — | — | NIE_ZMIERZONO (zarzut 2) |
| poziomy trudności i kosztów, rzek, cywilizacji | — | — | — | — | NIE_ZMIERZONO (kreator nowej gry, brak hooka w biegu) |

Maksimum ustawień (zasada testowania): era 3 (`setPlayerEra(3)`, karta „Wódz: x / 3”), Praca na ulepszenia 100% (`setPraca(100)`), zasoby 1 000 000 (`setResources`). Trudność/koszty jednostek (kreator): NIE_ZMIERZONO — maksimum nieustalone w biegu.

## Zamknięcie pytania właściciela (zgłoszenie „nie da się zwerbować drugiego generała w Żelazie”)

- Limit generałów (alive + kolejka < 3) działa w każdym przebiegu z zakupem (e1, g1, f1): czwarty zakup odrzucany przyciskiem.
- **Nowa odtworzona przyczyna odrzucenia zakupu**: pełny stos 500 jednostek na heksie stolicy (a3) — gra odrzuca zakup toastem „Armia nie może mieć więcej niż 500 jednostek (limit bitwy).”. To jedyna odmowa zakupu z komunikatem, odtworzona w tej rundzie poza limitem generałów i oblężeniem. Czy właściciel miał stos 500 na stolicy — NIE wiadomo; wymaga stanu zgłoszenia (stan stosu na heksie stolicy w chwili zakupu).
- Dla zgłoszenia właściciela status pozostaje **NIE_ODTWORZONO** (odmowy zakupu, które odtworzono, są zgodne z limitem albo z bramką stosu; ani jedna nie daje „generał przepada”).

## UWAGI-DLA-ORKIESTRATORA

1. **a4 — generał czeka przy pełnym stosie bez komunikatu.** Zakupiony generał (kolejka 1) nie rodzi się przez 4 tury, gdy stos na stolicy = 500: bramka `recStackFree <= 0` (gra/src/main.ts l. 45817–45824) wstrzymuje całą kolejkę rekrutacji miasta. Komentarz kodu (R-WEB-ARMY-STACK-LIMIT-Q1: „reszta kolejki czeka, opłacone zostaje”) mówi, że to zamierzone; w logu i w toastach tury NIE ma komunikatu wyjaśniającego czekanie (logi t2–t5 bez wpisu o stosie). To zachowanie zamierzone, nie błąd logiki; możliwy temat UX (sygnał „czeka na miejsce w stosie”) — decyzja właściciela/orkiestratora, nie naprawiane tutaj.
2. **a3 — przycisk „Rekrutuj” aktywny mimo odmowy.** Przy stosie 500 przycisk (karta Rekrutacji) jest aktywny, a zakup odrzuca dopiero toast (zrzut zakup-…-przy-pe-nym-stosie-500-0.png). Obserwacja UX, nie zarzut blokujący.
3. **Nagłówek „Epoka brązu” przy „Wódz: 1 / 3”** (zrzut zakup-…-przy-pe-nym-stosie-500-0.png, przed pierwszą turą): górny pasek pokazuje epokę brązu, karta generała limit z epoki 3. Narodziny w e1 (3 żywych) i g1 potwierdzają, że bramka narodzin liczy epokę 3. Rozjazd etykiety nagłówka — NIE_ZMIERZONO co do przyczyny; zauważony, nie zbadany.
4. Blokada końca tury po narodzinach (toast „Konnica — osobno, wróciła na (48,31), ruch zwrócony”, wariant d1 t4) — NIE_ZMIERZONO co do przyczyny (kandydat do osobnej obserwacji).
5. Kandydat do wznowienia zgłoszenia właściciela: stan stosu na heksie stolicy w chwili zakupu (zapis gry z tej chwili albo liczba jednostek na heksie). Zob. warunek wznowienia w 10-operator-claude.md — uzupełniony o stos.

## TESTY

- Harness live: a1, a2, a3, a4, b2, d1, e1, f1, g1 — uruchomione w Chromium; `errs` = 0 (zero pageerror) w każdym wariancie; brak `fatal`.
- Build: EXIT 0 (21,6 s). `live-results.json`: świeży przebieg (FRESH=1, potem dopisania ONLY w tym samym pliku).
- Zrzuty: 15 zapisanych, 2 obejrzane (zob. zarzut 3).

## BLOKADY

- b1 (oblężenie narodzin): NIE_ZMIERZONO — brak realnego oblegającego.
- c1, trudność/koszty/rzeki/cywilizacje: NIE_ZMIERZONO (jak wyżej).
- Brak powtórzenia każdego wariantu w osobnym przebiegu (niedeterminizm tury zmierzony tylko dla a1/a2 porównaniem z d003c0a93).

RUNDY: 2/5 (runda 1 — 10-operator-claude.md; runda 2 — obrona, ten raport). Ostatni werdykt Evaluatora: FAIL (221c41c69), zarzuty 1–7 rozpatrzone wyżej.
NASTĘPNY KROK: Evaluator (runda 2) — weryfikacja nowego harnessu i tabeli (a3/a4 jako realne pomiary stosu 500); potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

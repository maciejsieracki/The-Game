# R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 — Operator, obrona rundy 4 (Claude, Haiku 5.5)

STATUS: PASS-WITH-NOTES (diagnoza: mechanizm zmierzony; werdykt ZAMIERZONE WYCOFANY, zastąpiony przez NIEROZSTRZYGNIĘTE → pytanie ABC; zero zmian w grze)
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1
GOAL: odpowiedzieć na zarzuty Evaluatora r4 (a2aaabb1e) — każdy PRZYJĘTY albo ODRZUCONY z dowodem; ustalić uczciwy werdykt rundy.
BAZA/KANDYDAT: 243532b6e021218342db6a5af7778df979e983d1 (checkout --detach; zmiany gra/src: zero)

## ODPOWIEDZI NA ZARZUTY

**Zarzut 1 (werdykt ZAMIERZONE ogłoszony mimo „częstość NIE ZMIERZONA”) — PRZYJMUJĘ.**
Zgoda z Evaluatorem: w 10-operator-claude-r4.md §3 werdykt „ZAMIERZONE” jest przedwczesny. Jedyna podstawa to komentarz projektowy `gra/src/game/ai.ts:4257-4258` („Active leader campaign owns this turn's military orders”), a nie decyzja właściciela; częstość sytuacji w grze naturalnej nie jest zmierzona. Werdykt poprawny: **mechanizm zmierzony; czy to błąd czy zamierzone — NIEROZSTRZYGNIĘTE, wymaga pytania ABC.** Ten raport zastępuje werdykt z r4 (pozycja „ZAMIERZONE” w 10-operator-claude-r4.md §3 jest nieaktualna).

**Zarzut 2 (parytet „gracz wchodzi w puste miasto AI” nie zmierzony na żywo) — PRZYJMUJĘ.**
Nie wykonano kontroli na żywo w tej rundzie (hak `?civTest=1` w main.ts nie został uruchomiony). Parytet pozostaje wnioskiem z kodu (`tryAutoCaptureEmptyCityAt`), bez pomiaru. Stan: **NIE ZMIERZONO**. Ponieważ to właśnie ta kontrola rozstrzygnęłaby, czy zachowanie AI odbiega od reguły dla gracza, jej brak jest powodem, dla którego werdykt nie może być zamknięty.

**Zarzut 3 (4242 T10–T12 niezmierzone; brak naturalnej wojny AI↔gracz ≥20 tur) — PRZYJMUJĘ.**
Dane `data/r4-scen-4242.json` kończą się na T8 (wiersz T9: meCities=None). Częstość sytuacji „AI przy pustym wrogim mieście w etapie zbiórki” w grze naturalnej NIE ZMIERZONA. Stan: **NIE ZMIERZONO**.

**Zarzut 4 (bundle esbuild zamiast vite build; poziom „maksymalny” bez uzasadnienia) — PRZYJMUJĘ.**
- Odstępstwo od dispatchu potwierdzam: bundle powstał z `test-hook-setcitylimit-live-bundle.cjs` (esbuild z repo) plus patch tekstowy r3/r4, a nie z `vite build` z hakiem `?civTest=1`. Haki są wyłącznie odczytowe (`__dbgPhaseLog`, `__dbgPushLog`), więc przebieg nie zmienia logiki gry; `git diff --stat 0381db02..243532b6` nie zawiera zmian `gra/src`. Ryzyko niskie, ale odstępstwo jest jawne i nie zostało uzasadnione w r4.
- Poziom „maksymalny”: `generals-max-level.cjs` (refs/keep/GENTESTDEBT-fc, 69ab52d2b) ustawia wyłącznie trudność Trudny i koszt jednostek Wysoki. Harness r4 (`MAX_PARAMS` w `gra/tools/ai-war-noattack-diag-live.cjs`) ustawia dodatkowo: mapę Mała, 9 rywali, rzeki Dużo, barbarzyńców trudnych, dyplomację i kulturę trudne, 14 typów cywilizacji. Nie sprawdzono, czy któryś z tych suwaków ma wyższy dopuszczalny poziom (np. inna wielkość mapy lub mniej rywali bez uwzględnienia gęstości); dlatego poziom uznaję za „maksymalny wg harnessu”, a nie za zweryfikowane maksimum ustawień. Zgodnie z ZASADĄ TESTOWANIA: rzeczywiście użyty poziom = wyżej wymieniony zestaw (Trudny, koszt jednostek Wysoki, mapa Mała, 9 rywali, rzeki Dużo, barbarzyńcy trudni, dyplomacja trudna, kultura trudna, 14 typów cywilizacji, miasta-państwa 2).

**Zarzut 5 (obserwacja: realna luka zachowania AI; kandydat ABC powinien przejść turniej C-018, nie być zamknięty jako „zamierzone”) — PRZYJMUJĘ.**
Zgoda. Dowód 4242 T4–T5 pokazuje: jednostka AI przy dystansie 1 od pustej stolicy gracza w stanie wojny nie dostaje rozkazu przejęcia, bo gałąź zbiórki kampanii (`ai.ts:5617-5631`) zwraca rozkazy przed krokiem 4/4b (`ai.ts:4258-4261`). To jest **pytanie o grę** (zachowanie AI w czasie zbioru armii) — kwalifikuje się do turnieju C-018 i do pytania ABC; nie jest „zamierzonym” zachowaniem ani błędem zamkniętym przez Operatora.

## WERDYKT PO OBRONIE

- **Zmierzone (dowód, plik:linia):** w ziarnie 4242 T3–T8 wszystkie rozkazy jednostek `civtest-*` pochodzą z `appendAiGeneralCampaignOrders` (ai.ts:5617-5631) wywołanego przez ai.ts:4258-4261; w T5 jednostka przy dystansie 1 od pustej stolicy (wojna, tgtOwner=0) dostaje `move` bez `targetCityId`. W ziarnie 777 (kampania nieaktywna, camp=null) ta sama sytuacja kończy się przejęciem (T3 move z targetCityId, T5 capOwner=1).
- **Nierozstrzygnięte:** czy odejście od pustej stolicy w zbiórce jest błędem gry, czy zamierzoną cechą kampanii wodza. Brak pomiaru częstości w grze naturalnej (zarzut 3) i brak kontroli parytetu na żywo (zarzut 2).
- **Nie jest:** „AI przestaje atakować po T3” — obalone dla 777 (ataki T4, przejęcie T5) i dla 4242 (atak T4).
- **Zmiana gry w tej rundzie: brak.** Naprawy nie wdrażam bez decyzji właściciela (zmiana zachowania AI = pytanie o grę).

## KANDYDAT DO PYTANIA ABC (DO TURNIEJU C-018 — NIE POKAZYWAĆ WŁAŚCICIELOWI BEZ PRZEJŚCIA BRAMKI)

Szkic (język skutków dla gry; mechanizm tylko w linii „Szczegóły”):
Sytuacja: gdy AI zbiera armię wokół swojego wodza i w pobliżu stoi jednostka, a obok niej jest puste miasto gracza, w czasie wojny, AI nie zajmuje tego miasta od razu — idzie dalej na zbiórkę i zajmuje je dopiero w marszu (lub wcale).
Cel: ustalić, czy AI ma wykorzystywać takie okazje od razu.
Wariant A: AI zajmuje puste miasto gracza od razu, gdy stoi obok — gracz szybciej traci miasta w czasie wojny; rośnie presja na gracza, by pilnować pustych miast.
Wariant B: obecne zachowanie — AI kończy zbiórkę i dopiero wtedy atakuje — gracz ma okno na reakcję; AI bywa mniej skuteczna przy pustych miastach.
Wariant C: AI zajmuje puste miasto tylko wtedy, gdy nie prowadzi zbiórki (bez zmiany zbiórki) — kompromis: przejęcie okazji poza fazą zbiórki.
Konsekwencja implementacyjna i testowa: do ustalenia przez orkiestratora po turnieju (dotyka `ai.ts` gałęzi zbiórki; test decideAITurn dla stanu ziarna 4242 T5).
Szczegóły (nie w pytaniu): ai.ts:4257-4261, ai.ts:5617-5631; data/r4-scen-4242.json T5.

## TESTY

Nie uruchamiano nowych bramek: w tej rundzie nie zmieniono kodu gry ani testów (tylko raport). Wyniki bramek z r4 (zweryfikowane przez Evaluatora na kandydacie 243532b6e): tsc exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; ai-test 297/0. NIE ZMIERZONO na żywo: kontrola parytetu gracz→puste miasto AI; 4242 T10–T12; naturalna wojna ≥20 tur.

## ZMIANY/COMMIT

- Tylko ten plik: `dyspozycje/autobot/runs/R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1/30-obrona-claude.md`.
- Zero zmian `gra/src`, `gra/data`, `WERSJE.md`, `gra-robocza`, narzędzi.

## BLOKADY

Brak blokad technicznych. Otwarte (NIE ZMIERZONO): zarzuty 2 i 3 — pomiar na żywo nie wykonany w tej rundzie; werdykt nie może być zamknięty bez decyzji właściciela (pytanie ABC).

## RUNDY

4/5 (obrona rundy 4; ta odpowiedź nie otwiera rundy 5 — kolejne działania wymagają decyzji orkiestratora).

## NASTĘPNY KROK

Final Control: ocenić ten raport jako obronę rundy 4 (werdykt NIEROZSTRZYGNIĘTE, nie ZAMIERZONE). Orkiestrator: przepuścić kandydat ABC przez turniej C-018 przed pokazaniem właścicielowi. Opcjonalnie osobny temat pomiarowy (parytet na żywo, 4242 T10–T12, naturalna wojna ≥20 tur) — tylko jeśli orkiestrator uzna, że rozstrzygnięcie wymaga tych danych.

DEPLOY/PUSH: NIE WYKONANO

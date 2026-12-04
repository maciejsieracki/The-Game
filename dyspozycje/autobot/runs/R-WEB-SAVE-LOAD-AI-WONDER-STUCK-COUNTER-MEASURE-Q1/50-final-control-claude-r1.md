# R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1 — Final Control (niezalezny werdykt)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-SAVE-LOAD-AI-WONDER-STUCK-COUNTER-MEASURE-Q1
GOAL: zmierzyc, czy brak zapisu licznika utykania cudu AI powoduje rozjazd miedzy gra ciagla a gra po wczytaniu.
ZMIANY/COMMIT: kandydat 0a48cef58 (integration_sha). Baza 91be0e0ea: `git merge-base --is-ancestor` = TAK. `git diff --name-only` baza..kandydat: 9 plikow, wszystkie w allowliscie (runs/<ID>/** oraz gra/tools/ai-wonder-stuck-measure.cjs); zero zmian w gra/src i gra/data (hook tylko jako .patch). Ten raport: osobny commit.

## Ocena zarzutow i odpowiedzi obrony

| Nr | Zarzut | Odpowiedz obrony | Ocena FC | Klasyfikacja |
|---|---|---|---|---|
| 1 | Zakres: tylko ziarno 4242, T=3 | przyjety, nierozwiazany | Dispatch wymaga ziaren 4242 i 1337 oraz tabeli (ziarno x tura zapisu x wlasciciel). Brak 1337 i innych tur zapisu = niespelnione kryterium binarne; to nie jest "NIE ZMIERZONO po realnej probie", tylko przebieg niedokonczony w rundzie. | NAPRAW (FAIL) |
| 2 | Skutek na decyzje o cudzie nierozstrzygniety | przyjety | W T2-T9 zadna kolejka nie zawiera cudu, wiec RÓWNE dotyczy tylko wartosci licznika. Cel (rozjazd decyzji o cudzie, skarbu, kolejki) niezmierzony; nie podjeto dluzszego horyzontu ani sytuacji z cudem w kolejce przy liczniku > 0. | NAPRAW (FAIL) |
| 3 | Mutacja odwrotna do zadania | odrzucony z dowodem | Obrona ma racje: zapis bez pola = pusta mapa (main.ts 53476-53479), mutacja-zero modeluje stary zapis. Baza juz odtwarza licznik (pre==post), wiec pkt 3 dispatchu w pierwotnej formie nie jest wykonany; mutacja pokazuje tylko, ze zerowanie zmienia licznik, nie skutek dla gry. | ODDAL (uwaga) |
| 4 | Maksimum ustawien | czesciowo przyjety | JSON: kosztJednostekPace=wysoki, difficulty=hard; buildingCostPace=wysoki ustawiony przez runner, nie odczytany zwrotnie. | ODDAL (uwaga) |
| 5 | civTypeId wlascicieli | odrzucony z dowodem | owner->civTypeId identyczne w kontrola/kontrola2/zapis/mutacja, tury 2-9. Zarzut nieaktualny. | ODDAL |
| 6 | Tabela, prog, tsc/bramki | przyjety | Tabela T3 (13 AI, licznik 2/2) i prog 30 (ai.ts:2727) podane. tsc i 5 bramek: NIE ODTWORZONO — kandydat nie zmienia gra/src. | ODDAL |

## TESTY (FC)
- Rodowod i allowlista: sprawdzone (powyzej), czyste.
- Ponowny pomiar na zywo, tsc, 5 bramek referencyjnych: NIE ODTWORZONO (kandydat nie dotyka gra/src; brak zmian kodu gry do zbramkowania). Ocena na podstawie surowych dowodow i raportow Operatora/obrony.
- Ziarno 1337: NIE ZMIERZONO. Ziarno 4242, T=3: licznik RÓWNE (13 wlascicieli, okno T2-T9).

## WERDYKT
FAIL. Dostarczony pomiar jest poprawny i uczciwie zawezony, ale temat wymaga ziaren 4242 i 1337 oraz pomiaru skutku na decyzje o cudzie. Obecny wynik uprawnia tylko do: "wartosc licznika po wczytaniu RÓWNA dla ziarna 4242, T=3". Na tej podstawie nie proponowac naprawy gry.

BLOKADY: brak blokady technicznej; brak kompletnosci pomiaru.
RUNDY: 3/5 (FC po Operatorze 1/5 i obronie 2/5). Wymagana runda naprawcza Operatora z tym samym ID.

NASTEPNY KROK (Operator, to samo ID):
1. Ziarno 1337, T=3: kontrola, zapis, kontrola2, maksimum ustawien; dopisac do evidence/.
2. Co najmniej jedna dodatkowa tura zapisu (np. T10 lub T25) i dluzszy horyzont do tury, w ktorej cud trafia do kolejki przy liczniku > 0; jesli cud nigdy nie trafia do kolejki, zapisac to jako wynik po realnej probie z zakresem tur.
3. Odczyt zwrotny buildingCostPace albo jawne uzasadnienie maksimum.
4. Tabela ziarno x tura zapisu x wlasciciel (licznik przed/po, decyzja o cudzie kontrola vs zapis).
Uwaga: kazdy przebieg ok. 3 min przy load ~6; dzielic na osobne wywolania.

DEPLOY/PUSH: NIE WYKONANO

# Obrona Operatora, runda 3 (zarzuty Evaluatora 555e33cd5) — R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza i pomiar; zero zmian kodu gry)
TEMAT: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1
GOAL: ustalić PRZYCZYNĘ różnicy wzrostu %/turę miasta gracza vs miasta AI tej samej wielkości; zero zmian w repo.
BAZA: a6529ed8a594f0304ee4c7dfcd59eb543f04f319 (origin/main). Kandydat (r3 Operatora): 671fb1188. Obrona: runda 3/5 (poprzednia treść obrony r2 = BLOCK, nadpisana, zachowana w historii git; obrona r1 w 30-obrona-claude-r1.md).
ZMIANY/COMMIT: poprawki tylko w: runs/<ID>/10-operator-claude.md, runs/<ID>/30-obrona-claude.md, runs/<ID>/pomiary/e3-r3/narzedzia/ODTWORZENIE.txt. Zero zmian w gra/, gra-robocza/, WERSJE.md, rust-port/. Nie wykonano nowych pomiarów (patrz BLOKADY).
TESTY: nie uruchamiano (brak zmian kodu gry). Sprawdzone ponownie w tej rundzie na surowych plikach: liczby z wyniki/BCDE-porownanie.md, wyniki/B-szczescie.md, pola settings w surowych JSON (gameDifficulty 'normal', wzrostLudnosciPace 'normalny' = etykieta), patch-build.py / patch-ctrl.py / patch-extra.py (asercje na pojedyncze wystąpienia; hardcode 'wysoki' dla tempa wzrostu).
BLOKADY:
  1. Zarzut 6 (maksimum): NIE PONOWIONO pomiaru przy maksimum kosztu jednostek dla całej serii. Powód: trzy z czterech ziaren blokują koniec tury od T18–22 przy 'wysoki' (skarbiec), więc pełnej serii przy maksimum nie da się zmierzyć bez zmiany reguł gry lub ustawień, a to decyzja właściciela (nie Operatora). Wynik główny jest opisany jako NIE przy maksimum.
  2. Gracz testowy pasywny (jedno miasto, nic nie buduje): gracz aktywny NIE ZMIERZONO (pkt 10 werdyktu).
  3. Przyczyna utraty jedynego miasta gracza: NIE ZMIERZONO (wpis do UWAG-DLA-ORKIESTRATORA).
RUNDY: 3/5 (obrona). Poprzednia obrona r2: BLOCK. Ostatni werdykt Evaluatora: PASS-WITH-NOTES (8 zarzutów).
NASTĘPNY KROK: Final Control (Sonnet) ocenia poprawki i decyduje, czy pytania P1–P3 mogą trafić do turnieju C-018 (poprawione poniżej, NIE zadane).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzuty Evaluatora

1. PRZYJMUJĘ (poprawione). (a) Streszczenie: „z 14,4 vs 5,5” to wartości wariantu B; w wariancie E jest gracz 6,90 vs komputer 13,00 (wiersz „Luka” w BCDE-porownanie.md). Poprawiono na: luka 8,9 → 6,1 pkt na turę (gracz 5,5 → 6,9; komputer 14,4 → 13,0). (b) Zapas: „105–193 vs 2–23” zamieniono na dane z tabel: zapas imperium AI 105 (miasta 2–4) i 193 (5+); gracz w B 22,8 (2–4) i 88,6 (5+), w E 1,6 i 5,2.

2. PRZYJMUJĘ (poprawione). Reszta luki nie jest już „artefaktem testu” jako ustalenie. Werdykt pkt 8 zmieniony na NIEUSTALONE: przyczynowo ustalone są tylko zamierzone/zmierzone części (racja jak u komputera: 0,98 pkt, 11 %; budynki komputera: 2,07 pkt, 23 %; razem C+D w E: 2,82 pkt, 32 %). Pozostałe 6,10 pkt (68 %) NIEUSTALONE; hipoteza „efekt pasywnego gracza z jednym miastem” jest wpisana jako hipoteza do sprawdzenia pomiarem gracza aktywnego. Kontrfaktyk „Racja 66 %” jest kontrfaktykiem jednoskładnikowym, nieaddytywnym; nie jest przyczyną całości.

3. PRZYJMUJĘ (poprawione). Zdanie „gracz podnosi podatek” usunięto. Dane: w serii B brak akcji podniesienia podatku (actions=0, stalls=0), wartość −7,78 jest już od T6. Linia jest NIEUSTALONE (różnica 2,22 pkt szczęścia, wkład ok. 0,47 pkt na turę). Do UWAG-DLA-ORKIESTRATORA dopisano kandydat diagnostyczny.

4. PRZYJMUJĘ (poprawione).
  (a) Metadane: settings.wzrostLudnosciPace = 'normalny' to etykieta argumentu --pace z run3.cjs (batch.sh przekazuje --pace normalny), a faktyczne tempo jest 'wysoki' (×1,5), bo patch-extra.py wpisuje je na stałe. Potwierdzone: total/paceBaseTotal = 1,5 (zarzut Evaluatora). Dopisano do ODTWORZENIE.txt i do BLOKAD (pkt 7 w 10-operator). Tabele liczone przy ×1,5 — opis w raporcie był poprawny, etykieta w danych nie.
  (b) ODTWORZENIE.txt: poprzednia wersja kroku 3b była błędna (C przez patch-build.py ctrl). Poprawna kolejność wg faktycznych skryptów: C = patch-ctrl.py (bez haka), D = patch-build.py (hak), E = patch-build.py ctrl (hak + wyłączenia). Każdy wariant startuje z migawki po kroku 2 (krok 2a). Uwaga: migawki po kroku 2 w r3 nie zachowano, więc odtworzenie wymaga wykonania kroku 2a przed wariantami; tego nie da się ponownie sprawdzić bez odtworzenia kopii.
  (c) Nagłówek run3.cjs: „--diff hard” i „egypt-growth-audit-run” to pozostałości wersji r1; batch.sh przekazuje --diff normal (settings.gameDifficulty = 'normal' w danych). Zapisano w ODTWORZENIE.txt.

5. PRZYJMUJĘ. Utrata jedynego miasta gracza: poprawiono fakty (B: ziarno 42 w T37, 123 w T36; C: 42 w T32, 123 w T31; D i E: 42 w T40). Przyczyna NIEUSTALONE; dopisano kandydat diagnostyczny do UWAG-DLA-ORKIESTRATORA (wpływ: selekcja obserwacji pop 5+).

6. PRZYJMUJĘ (zarzut uznany, bez ponownego pomiaru). Wynik główny B–E jest przy koszcie jednostek „normalny”. Dodano jawne zdanie: NIE ZMIERZONO przy maksimum dla wyniku głównego; jedyny pełny pomiar przy maksimum to ziarno 7 (n gracz = 36). Ponowny pomiar serii przy maksimum nie był wykonalny w tej rundzie (skarbiec blokuje koniec tury od T18–22 w 3 z 4 ziaren, patrz BLOKADY 1).

7. PRZYJMUJĘ (zarzut uznany). Pytania P1–P3 w 10-operator-claude.md oznaczono jako NIEAKTUALNE. Poprawione wersje w sekcji „Pytania (poprawione, NIE zadane)” poniżej, w strukturze ZASAD ABC (pełne ID, sytuacja, cel, dlaczego teraz, warianty A/B/C z dwoma za i dwoma przeciw, konsekwencja implementacyjna i testowa, rekomendacja). Żadnego pytania NIE zadano właścicielowi w tej rundzie.

8. PRZYJMUJĘ (jako wyjaśnienie). Premia trudności gracza +1 pkt na turę (poziom Normalna) dotyczy tylko człowieka: kod population-growth-v85.ts:123 i :333 (isHumanOwner). W tabeli jest zapisana jako składnik gracza, a AI ma 0. Dopisek r3 „trudność Normalna = 0 pp” dotyczył premii AI, nie gracza; rozbieżność uzgodniona tutaj. Nie jest to błąd pomiaru.

## Pytania (poprawione, NIE zadane)

Status: propozycje przed turniejem C-018. Każde pytanie ma pełne ID tematu. Żadne nie zostało zadane. P1 czeka na pomiar gracza aktywnego (NIE ZMIERZONO) i nie powinno być zadane przed nim.

### R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1 · P1 (CZEKA NA POMIAR, nie zadawać)
Sytuacja: gracz, który nie ustawi racji z zapasu, ma miasto wolniej rosnące niż komputer z tym samym zapasem; w testach z jednym miastem ustawienie „racja z zapasu” zmienia wzrost o około 0,8 punktu procentowego na turę, a zapas żywności spada z około 45 do 3.
Cel: decyzja, czy gracz ma mieć to ustawienie domyślnie włączone jak komputer.
Dlaczego teraz: nie — skutek dla aktywnego gracza jest niezmierzony; pomiar ma być wykonany najpierw.
A: domyślnie włączone. Za: wyrównanie z komputerem; mniej nieużywanego zapasu. Za: miasta rosną szybciej od pierwszej tury. Przeciw: gracz traci bufor na kryzys i na armię. Przeciw: zapas schodzi do zera, gracz musi go pilnować. Konsekwencja implementacyjna: zmiana wartości domyślnej ustawienia i zapisów (mała). Konsekwencja testowa: testy domyślnych ustawień i automatu racji.
B: domyślnie wyłączone (obecny stan). Za: bezpieczny bufor. Za: brak zmian. Przeciw: miasto może rosnąć wolniej przy pełnym magazynie. Przeciw: różnica z komputerem zostaje. Konsekwencja implementacyjna: brak. Konsekwencja testowa: bez zmian.
C: wyłączone, ale gra ostrzega, gdy zapas leży nieużyty, a miasto maleje. Za: gracz decyduje świadomie. Za: ostrzeżenie pokazuje problem. Przeciw: dodatkowy komunikat do utrzymania. Przeciw: nie zmienia wzrostu. Konsekwencja implementacyjna: komunikat w panelu miasta (średnia). Konsekwencja testowa: nowy test komunikatu.
Rekomendacja: C (Rekomendowane) — najmniejsze ryzyko przed pomiarem aktywnego gracza; zmiana wzrostu dopiero po pomiarze.
Szczegóły: tryb wymagania bilansu z przepływu i przełącznik „Korzystaj z zapasów”; pomiary B vs C, X vs Cw.

### R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1 · P2 (do zadania po turnieju)
Sytuacja: komputer dostaje +10 punktów zadowolenia z kultury i religii, gracz nie (decyzja z 2026-11-27). Komputer rośnie szybciej o około 1–1,5 punktu procentowego na turę.
Cel: decyzja, czy ta przewaga ma zostać.
Dlaczego teraz: decyzja właściciela z 2026-11-27 jest już podjęta; pytanie dotyczy tylko zmiany.
A: zostaje (obecne). Za: zgodne z decyzją z 2026-11-27. Za: komputer pozostaje wyraźnym przeciwnikiem. Przeciw: wzrost komputera zostaje szybszy o 1–1,5 punktu. Przeciw: luka z graczem nie zmaleje.
B: obniżyć do +5. Za: część luki zamknięta, komputer nadal lepszy. Za: wartość oparta na pomiarze. Przeciw: wartość +5 NIE ZMIERZONA (nowa liczba). Przeciw: zmiana decyzji właściciela bez pomiaru. Konsekwencja implementacyjna: zmiana granic w danych zadowolenia AI (mała). Konsekwencja testowa: testy kultury i religii komputera zmieniają oczekiwane wartości.
C: wyrównać do zera (usunąć). Za: uczciwy start obu stron. Za: prostota reguły. Przeciw: komputer słabszy, zmiana balansu całej gry. Przeciw: pomija decyzję z 2026-11-27. Konsekwencja implementacyjna: usunięcie przewagi w danych (mała). Konsekwencja testowa: testy kultury i religii komputera.
Rekomendacja: A (Rekomendowane) — decyzja właściciela już podjęta; zmiana wymaga najpierw pomiaru.
Szczegóły: granice G_ai w danych zadowolenia; linia Kultura w rozbiciu szczęścia.

### R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1 · P3 (do zadania po turnieju)
Sytuacja: komputer nie płaci za utrzymanie wojska (w tym żywności) do tury 40; gracz płaci od tury 16. Przy wysokim koszcie jednostek armia gracza zjada 16 żywności na turę, miasto gracza z 5+ mieszkańcami maleje mimo pełnego magazynu.
Cel: decyzja, czy okno bez opłat ma być takie samo dla obu stron.
Dlaczego teraz: skutek widać tylko przy wysokim koszcie jednostek, a ten koszt nie jest domyślny.
A: zostaje (obecne). Za: zgodne z decyzją z 2026-11-22. Za: komputer ma czas na rozwój armii. Przeciw: gracz z dużą armią może tracić miasto bez wyraźnej przyczyny. Przeciw: asymetria widoczna dla gracza.
B: gracz też nie płaci żywności za wojsko do tury 40. Za: symetria. Za: miasto gracza nie maleje w pierwszych turach. Przeciw: gracz zyskuje przewagę, której nie ma komputer po turze 40. Przeciw: zmiana decyzji z 2026-11-22. Konsekwencja implementacyjna: zmiana okna łaski gracza w danych (mała). Konsekwencja testowa: testy okna łaski gracza.
C: komputer płaci od tury 16 jak gracz. Za: pełna symetria. Za: prostota. Przeciw: komputer słabszy we wczesnej grze, zmiana balansu. Przeciw: zmiana decyzji z 2026-11-22 bez pomiaru. Konsekwencja implementacyjna: zmiana okna w danych komputera (mała). Konsekwencja testowa: testy okna darmowego utrzymania komputera.
Rekomendacja: A (Rekomendowane) — decyzja z 2026-11-22 już podjęta; zmiana wymaga pomiaru przy koszcie jednostek wysokim, którego nie ma w tej rundzie.
Szczegóły: plik ai-free-unit-upkeep.ts; okno łaski gracza w danych tury.

## Co zostało ustalone (po poprawkach)

- Komputer ma wyraźnie szybszy wzrost przy tej samej wielkości miasta: pop 3: gracz 4,78 % / komputer 16,31 %; pop 6: 0,51 % / 10,47 % (B, po tempie ×1,5).
- Zamierzone przewagi komputera (kultura +10, darmowe wojsko do tury 40) i zamierzona racja gracza (bilans z przepływu) dają ok. 2,8 punktu procentowego z luki 8,9 (32 %) w kontrolach C+D (E).
- Wartość premii trudności gracza (+1) jest zamierzona i działa tylko dla człowieka.
- NIEUSTALONE: pozostałe 6,1 punktu (68 %), wysokie podatki (różnica 2,2 punktu szczęścia), utrata jedynego miasta gracza.
- NIE ZMIERZONO: gracz aktywny, przy maksimum kosztu jednostek (poza ziarnem 7), wpływ premii produkcji AI.

## BLOKADY (zaktualizowane)

Lista z 10-operator-claude.md (pkt 1–7) pozostaje ważna. Ta runda nie dodała nowych pomiarów.

UWAGI-DLA-ORKIESTRATORA:
- Kandydat diagnostyczny: utrata jedynego miasta gracza przed T40 w 2 z 4 ziaren przy zdrowej racji (B: T37 i T36). Przyczyna NIEUSTALONE; wpływ na selekcję pop 5+.
- Kandydat diagnostyczny: różnica gracz/komputer w linii „wysokie podatki” (−7,8 vs −5,6) przy braku akcji podatkowej w harnessie; od T6. Przyczyna NIEUSTALONE.
- Kandydat (bez zmian z r3): gracz aktywny (wielu miast, budowa, ulepszenia, „Korzystaj z zapasów”) — jedyny pomiar, który rozstrzygnie 68 % luki. Zgodnie z zasadą 10 (priorytet) jest pomiarem przed decyzjami P1–P3.
- Kandydat błędu gry (z r3): przy wysokim koszcie jednostek gracz nie może zakończyć tury od T18–22 w 3 z 4 światów (skarbiec i utrzymanie jednostek). Warto osobnego tematu R-WEB-*, jeśli właściciel potwierdzi ten koszt jako scenariusz możliwy.
- Sprzątanie: kopie w scratchpadzie Evaluatora i Operatora (~1,7 GB) do usunięcia przez orkiestratora po integracji.

DEPLOY/PUSH: NIE WYKONANO

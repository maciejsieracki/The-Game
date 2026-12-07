STATUS: BLOCK
DOMAIN: GAME (diagnoza; zero zmian kodu gry)
TEMAT: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1
GOAL: ustalić PRZYCZYNĘ różnicy %/turę wzrostu miasta gracza vs miasta AI tej samej wielkości (kod + eksperyment kontrolowany).
KANDYDAT OBRONY: baza 76923301f (raport r1), zarzuty Evaluatora ed0976d28. Ta runda: 30-obrona-claude.md + pomiary/ (e1, e2). Zero zmian w gra/.
PODSTAWA KODOWA: origin/main 032cc1cc5 (przed Q95). Odniesienia do linii w gra/src/game/ i gra/src/main.ts dotyczą tego commita.

## 0. Streszczenie dla właściciela (bez nazw funkcji)

- Przy tej samej wielkości miasta wzrost gracza jest niższy, bo gracz dostaje niższą Rację (Wyżywienie) niż komputer. Gdy obie strony mają tyle samo żywności w zapasie, plan gracza liczy się tak, jakby jego tura musiała się sama bilansować, a komputer może brać na Racje z zapasu. W eksperymencie przy zapasie 200 jednostek gracz wychodzi na Racji 0,5 (wzrost −6%), a komputer na Racji 5,5 (wzrost +6%), mimo identycznego miasta i identycznej żywności.
- To nie jest zwykły błąd liczenia: reguła „gracz bilansuje turę, komputer może korzystać z zapasu” była świadomą decyzją właściciela (2026-08-10). Ale jej skutek na wzrost miast gracza prawdopodobnie nie był zamawiany. Dlatego to pytanie do właściciela, nie poprawka.
- Sama Racja tłumaczy tylko część różnicy z pomiaru r2 (ok. 0,5–3,5 pp z ok. 5,4 pp). Reszta prawdopodobnie leży w zaopatrzeniu obywateli, szczęściu lub zdrowiu, po stronie komputera jeszcze niezmierzonych.
- Gra nie została jeszcze uruchomiona na kopii, więc liczby 1,1–2,5 z r2 nie są jeszcze wyjaśnione w pełnej grze. Dlatego STATUS pozostaje BLOCK.

## 1. Odpowiedzi na zarzuty Evaluatora

1. Eksperyment kontrolowany (GOAL pkt 2) niewykonany. PRZYJMUJĘ, że w r1 go nie było. W tej rundzie wykonano eksperyment kontrolowany na funkcjach z repo (E1 i E2, niżej): ta sama wielkość, te same wejścia, zmienia się tylko czynnik zależny od właściciela. Pełny przebieg w grze na kopii (E3) nadal NIE WYKONANO, patrz BLOKADY.
2. Uzasadnienie braku eksperymentu było słabe. PRZYJMUJĘ. Dysk 4,6 GB i limit Bash nie blokowały pomiaru na funkcjach czystych, co zrobiono w tej rundzie. Pełna kopia gry nadal wymaga build (npm ci, vite) i harnessu r2 z refs/keep/GROWTH-r2-fc; to zostaje na następną rundę (patrz NASTĘPNY KROK).
3. Brak mechanizmu efektywnej Racji (budżet żywności, flaga auto). PRZYJMUJĘ i ODRZUCAM jako przyczynę wyłączną. Mechanizm został zbadany i potwierdzony kodem:
   - Kryterium celu dla gracza jest PRZEPŁYWOWE: tura musi się bilansować sama (`isRationBalanceTargetMet`, `requireFlowBalance`, gra/src/game/empire-food.ts ok. l. 749–770, ustawiane dla ownerId 0 w ok. l. 1024 i w l. 44591–44600 main.ts).
   - Kryterium dla AI jest ZAPASOWE: rezerwa `zapasyPrzed` może pokryć lokalny deficyt (ta sama funkcja, gałąź bez flagi). Wywołanie podnoszenia dla AI w main.ts ok. l. 44609–44620 przekazuje `requireProductionSurplus: false` (bo `isHuman` = fałsz), czyli kryterium zapasowe.
   - Gracz dodatkowo ma KLAMP każdą turę: każde miasto człowieka jest przycinane do `maxSafePoziomRacjiForCity` (main.ts ok. l. 44632–44665), niezależnie od flagi auto, chyba że działa tryb „Korzystaj z zapasów” razem z flagą miasta. AI klampu nie ma.
   - Efekt eksperymentu E2 (niżej) pokazuje, że przy zapasie > 0 kryterium przepływowe daje wyraźnie niższą wspólną Rację.
   - Wniosek: to jest najbardziej prawdopodobny nośnik różnicy 1,1–2,5 vs 2,8–3,3. Status: PRAWDOPODOBNE w kodzie i w funkcjach, NIE ZMIERZONO w pełnej grze (klamp dla gracza w grze nie został jeszcze przeliczony na liczby).
4. Sprzeczność domyślnej Racji (6, +7 pp) z pomiarem r2 (1,1–2,5). PRZYJMUJĘ jako sprzeczność nierozstrzygniętą. Rozstrzygnięcie: DEFAULT_POZIOM_RACJI=6 to ustawienie zamierzone (decyzja właściciela 2026-11-14, opisana w population-growth-v85.ts ok. l. 70–78) — zamierzone jest, że NOWE miasta gracza dostają 6. Różnica 1,1–2,5 między domyślną 6 a zmierzoną wartością jest więc skutkiem automatyki (klamp i kryterium przepływowe), a nie ustawienia. Dowód: E1 (wartości 6 vs 1,5–2,5 w tej samej formule), E2 (zachowanie planu). Ostateczne potwierdzenie na żywo: NIE ZMIERZONO.
5. Tabela „wejście | gracz | AI | różnica” niespełniona liczbowo. PRZYJMUJĘ. Składniki spichlerz, zdrowie, szczęście, zaopatrzenie i Porządek po stronie AI pozostają NIE ZMIERZONO. Tabela z r1 jest poprawiona w §3 (z E1/E2 i wskazaniami kodowymi), bez wpisywania wartości, których nie zmierzono.
6. Bramka fed. ODRZUCAM dla metryki %/turę, PRZYJMUJĘ dla realnego wzrostu ludności.
   - Metryka r2 to `tick.wzrostProcent = breakdown.total` (gra/src/game/population-growth-v85.ts, ok. l. 630–660). Ta wartość jest ustawiana bezwarunkowo, PRZED bramką `fed ? breakdown.total : 0`, która działa tylko w `applyFractionalGrowthV85` (ok. l. 640–648). Potwierdzenie: PATCH-R2.txt z refs/keep/GROWTH-r2-fc czyta `wzrostProcent`, a nie `wzrostUlamkowy`.
   - Bramka fed ma więc wpływ na realny przyrost (ułamek), NIE na %/turę. Niedokarmione miasta gracza mogłyby obniżać realną średnią, ale NIE ZMIERZONO (r2 nie logował `nakarmione`).
7. Premia AI bez zbadania toru pośredniego. PRZYJMUJĘ, że tor nie został zbadany. Zbadano (main.ts ok. l. 10371–10374, 24324, 45898):
   - Mnożnik produkcji AI (`difficultyProductionMultiplier`, bonusProdukcja, tylko AI, nie gracz) skaluje `doBudynkow` i `doPuli`, czyli Pracę na budynki i pulę imperium. NIE skaluje bezpośrednio zywnoscBrutto (żywność z kafelków) ani Racji.
   - Pośredni tor: Praca → budynki (irygacja, farmy) → zywnoscBrutto → bilans żywności → kryterium Racji. Ogniwa są w kodzie, ale ilościowo NIE ZMIERZONO. Werdykt: NIEUSTALONE, z kierunkiem: mnożnik AI podnosi żywność AI pośrednio, czyli zwiększa racje AI.
8. Warianty w treści pytania (nazwy plików, stałe) i brak struktury. PRZYJMUJĘ. Warianty przepisane w §5 bez nazw plików, z konsekwencją implementacyjną i testową. Wariant A z zarzutu nr 8 (racja gracza = racja AI) odrzucam jako rozwiązanie: obniża gracza do 4, czyli do tego samego kryterium przepływowego, więc NIE rozwiązuje problemu; zostaje jako wariant B w pytaniu.
9. Brak streszczenia skutku bez nazw funkcji. PRZYJMUJĘ. Streszczenie jest w §0.
10. Teza, że Q95 nie zmienia obrazu. PRZYJMUJĘ jako nieudowodnioną. Q95 zmienia premię AI (trudność) i tym samym mnożnik produkcji AI (pkt 7). Kandydat 7231e192a nie był badany. Wpływ na wzrost miast AI przez tor pośredni: NIE ZMIERZONO. Dla samego wzoru wzrostu (computeGrowthPercentV85) Q95 nie ma wpływu: premia AI nie jest składnikiem tego wzoru.

## 2. Eksperymenty kontrolowane (pomiary/)

Wszystkie skrypty w pomiary/ importują funkcje z gra/src (bez zmian w repo) i są bundlowane esbuild 0.24.0 poza repo. Wyniki w pomiary/e1-wynik.txt i pomiary/e2-wynik.txt.

### E1: dekompozycja wzoru wzrostu (pomiary/e1-dekompozycja.ts)
Stan miasta identyczny po obu stronach: pop 3, zdrowie 100, szczęście netto 50, cywilizacja egipt, era 1, bez spichlerza, zaopatrzenie 0. Zmienia się tylko czynnik zależny od właściciela.

| Scenariusz | Racja | Składnik trudności gracza | Wzrost (total, jednostki wzoru) | Różnica do AI na racji 3 |
|---|---|---|---|---|
| AI, racja 3 (środek pomiaru r2) | 3 | 0 | 23,5 | 0 |
| AI, racja 4 (domyślna AI) | 4 | 0 | 24,5 | +1,0 |
| Gracz, racja 1,5 (dolna granica r2) | 1,5 | +1 (Normalna) | 21 | −2,5 |
| Gracz, racja 2,5 (górna granica r2) | 2,5 | +1 | 24 | +0,5 |
| Gracz, racja 6 (domyślna gracza) | 6 | +1 | 28 | +4,5 |
| Gracz, racja 2,5 + zaopatrzenie −2 | 2,5 | +1 | 22 | −1,5 |

Wnioski E1:
- Jedyny składnik wzoru, który różni się między właścicielami z natury, to Racja (plus +1 pp trudności gracza na Normalnej, na korzyść gracza). Przy tych samych wejściach wzór NIE daje komputerowi przewagi bez racji.
- Racja tłumaczy tylko część pomiaru r2 (różnica 5,4 pp w r2 przy racji gracza 1,1–2,5 i AI 2,8–3,3 to ok. 0,5–3,5 pp z samego wzoru). Pozostałe ok. 2–5 pp muszą pochodzić z zaopatrzenia, szczęścia lub zdrowia po stronie AI, których nie zmierzono. Werdykt: część różnicy wyjaśniona (racja), część NIEUSTALONA.
- Skala wzoru z E1 (23–28) nie jest skalą r2 (5–11%/turę), bo wartości zdrowia i szczęścia są przykładowe. Liczby E1 służą do porównania składników, nie do odtwarzania r2.

### E2: wspólna Racja przy kryterium przepływowym vs zapasowym (pomiary/e2-kryterium-przeplyw.ts)
Cztery miasta po 5 obywateli, ta sama produkcja na miasto, ta sama wspólna pula zapasów. Funkcja planu wyrównania racji (`resolveEqualGrowthRationPlan`) z kryterium przepływowym (jak gracz) i zapasowym (jak AI).

| Zapas | Produkcja na miasto | Wspólna Racja: gracz (przepływ) | Wspólna Racja: AI (zapas) | Różnica poziomów |
|---|---|---|---|---|
| 0 | 6 | 0,5 | 0,5 | 0 |
| 0 | 22 | 2 | 2 | 0 |
| 40 | 6 | 0,5 | 1,5 | 1 |
| 40 | 22 | 2 | 3 | 1 |
| 200 | 6 | 0,5 | 5,5 | 5 |
| 200 | 14 | 1 | 6 | 5 |
| 200 | 22 | 2 | 6 | 4 |

Wnioski E2:
- Przy zapasie 0 kryteria są równe. Różnica pojawia się, gdy istnieje zapas: przy zapasie 200 i produkcji 6 gracz ma Rację 0,5 (wzrost −6%), a AI 5,5 (wzrost +6%), czyli różnicę 12 pp wzrostu przy identycznej żywności.
- To potwierdza kierunek z kodu: kryterium przepływowe nie liczy rezerwy, więc gracz jest trzymany na niższej Racji.
- Ograniczenia: E2 to syntetyczne miasta, bez klampu gracza, bez spichlerza, bez kosztu armii. Pełny skutek w grze wymaga E3 (kopia gry). Liczba 12 pp to wartość z funkcji, NIE z gry.

### E3 (pełny przebieg w grze na kopii): NIE WYKONANO
Powód: wymaga build kopii (npm ci --ignore-scripts, vite), harnessu r2 z refs/keep/GROWTH-r2-fc (poza bazą) i pomiaru z klampem gracza. Dysk przed rundą: 4,7 GB wolne. Patrz NASTĘPNY KROK.

## 3. Tabela „wejście | gracz | AI | różnica” (poprawiona)

| Wejście | Gracz | AI | Różnica | Źródło / status |
|---|---|---|---|---|
| Racja | Wspólna Racja po klampie i kryterium przepływowym (zmierzone w r2: 1,1–2,5); domyślna 6 | Wspólna Racja po kryterium zapasowym (zmierzone w r2: 2,8–3,3); domyślna 4 | Duża, zależna od zapasu; E2: do 5 poziomów | E1, E2, kod main.ts l. 44595–44665; w grze: częściowo |
| Składnik maleMiasto | max(0, 6 − pop) | tak samo | 0 | E1 |
| Spichlerz | wg budynków | wg budynków | NIE ZMIERZONO po stronie AI | kod |
| Zdrowie | floor(zdrowie/10) × mnożnik | tak samo | NIE ZMIERZONO po stronie AI | kod |
| Szczęście | floor(szczęście netto/10) | tak samo | NIE ZMIERZONO po stronie AI | kod |
| Cywilizacja | wg tabeli | wg tabeli (ten sam typ: wyzerowanie dla rywala tej samej cywilizacji) | 0 przy tym samym typie | E1, kod |
| Trudność gracza | +1 (Normalna) | 0 | +1 na korzyść gracza | E1 |
| Zaopatrzenie | −1 pkt na brakujący surowiec obywateli | wg magazynu AI | NIE ZMIERZONO po stronie AI | E1 (wpływ), kod |
| Porządek (mnożnik) | wg tieru | wg tieru | NIE ZMIERZONO | kod |
| Tempo | ×1 | ×1 | 0 | r2 |
| Administrator | brak wejścia we wzorze | brak wejścia | 0 (bezpośrednio) | kod (r1) |
| Premia AI (produkcja) | nie dotyczy | mnożnik Pracy → budynki/pula; pośrednio żywność | NIEUSTALONE | kod main.ts l. 10371, 24324, 45898 |
| Bramka żywności (fed) | działa na realny przyrost | działa na realny przyrost | nie wpływa na %/turę | kod population-growth-v85.ts ok. l. 640–648 |

## 4. Werdykty przyczyn (z dowodem)

- Tempo: zamierzone, wspólne, bez wkładu (r2). Werdykt: NIE JEST PRZYCZYNĄ.
- Administrator: nie jest wejściem wzrostu we wzorze. Werdykt: NIE JEST PRZYCZYNĄ bezpośrednią (pośredni wpływ przez produkcję i Porządek: NIE ZMIERZONO).
- Racja (kryterium przepływowe + klamp gracza): zamierzone reguły z decyzji właściciela (2026-08-10 kryterium, 2026-11-14 domyślna 6), ale z nieuwzględnionym skutkiem na wzrost. Werdykt: ZAMIERZONE REGUŁY, SKUTEK DO DECYZJI WŁAŚCICIELA (pytanie §5). Część różnicy zmierzona w funkcji (E2), w grze NIE ZMIERZONO.
- Premia AI produkcji: nie wchodzi do wzoru; pośredni tor przez Pracę i budynki NIEUSTALONY.
- Zaopatrzenie, szczęście, zdrowie, spichlerz po stronie AI: NIE ZMIERZONO. Werdykt: NIEUSTALONE; to jest najważniejsza luka na 2–5 pp.
- Zerowanie cywilizacji dla rywala tego samego typu: zamierzone, kierunek w stronę wolniejszego AI, nie wyjaśnia różnicy.

## 5. Pytanie do właściciela (do turnieju C-018, NIE zadane)

ID: R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1-A

Sytuacja w grze: gdy obie strony mają zapas żywności, miasto komputera dostaje wyższe Wyżywienie i szybciej rośnie niż miasto gracza tej samej wielkości. Przy zapasie 200 jednostek różnica wzrostu wynosi około 12 punktów procentowych na turę (gracz −6%, komputer +6%).

Cel: ustalić, czy miasto gracza ma rosnąć tak samo szybko jak miasto komputera przy takim samym zapasie żywności.

Dlaczego teraz: pomiar r2 pokazał, że gracz rośnie około dwa razy wolniej przy tej samej wielkości miasta. Bez tej decyzji nie wiadomo, czy to poprawić.

- A. Tak, gracz i komputer dostają tę samą Rację przy tym samym zapasie.
  - Gracz zobaczy: wzrost miast zbliżony do komputera; pod zapasem wyższe racje.
  - Za: wyrównane szanse; nie ma ukrytej kary dla gracza. Przeciw: gracz może szybciej zjadać zapas z tury na turę (ostrzeżenie zapisane w regułach); wymaga pilnowania spichlerza.
  - Konsekwencja implementacyjna: zmiana kryterium celu dla gracza w planie wyrównania Racji i w klampie tury (zapasowe zamiast przepływowego), zmiana warunku „Korzystaj z zapasów”. Średni nakład: mały do średniego, dotyczy jednej funkcji i jednego klampu.
  - Konsekwencja testowa: testy kryterium i auto-wyżywienia gracza zmienią oczekiwane wyniki; dodany test porównujący wzrost gracza i AI przy tym samym zapasie.
- B. Nie, gracz dalej musi bilansować turę (obecne zachowanie).
  - Gracz zobaczy: bez zmian; wolniejszy wzrost przy tym samym zapasie; stabilny spichlerz.
  - Za: zapas nie znika szybko; przewidywalny bilans. Przeciw: wzrost gracza zostaje niższy od komputera; trzeba wyjaśnić to w poradniku (tekst o wzroście do poprawy).
  - Konsekwencja implementacyjna: brak zmian kodu; korekta tekstów w poradniku i panelu miasta, żeby gracz wiedział, że wzrost zależy od bilansu tury.
  - Konsekwencja testowa: testy bez zmian; dodany test tekstu opisującego zasadę.
- C. Pośrednio: gracz korzysta z zapasu tylko powyżej progu, który właściciel wskaże (liczbę ustala właściciel, np. zapas na kilka tur).
  - Gracz zobaczy: przy małym zapasie jak w B; przy dużym jak w A.
  - Za: kompromis między stabilnością a wzrostem. Przeciw: dodatkowa reguła, trudniejsza do zrozumienia; próg trzeba wybrać.
  - Konsekwencja implementacyjna: nowy parametr progu w kryterium gracza i w klampie; średni nakład.
  - Konsekwencja testowa: testy na obu stronach progu; dodane testy granicy.

Rekomendacja: (Rekomendowane) A, po wcześniejszym pomiarze E3 w grze z klampem gracza, bo E2 pokazuje skutek w funkcji, a nie w grze. Gdyby właściciel chciał zachować obecny bilans, wybrać B i poprawić tekst.

Szczegóły (dla orkiestratora, nie do czytania przez właściciela): kryterium przepływowe i zapasowe w gra/src/game/empire-food.ts ok. l. 749–770 i 1024; klamp gracza w gra/src/main.ts ok. l. 44632–44665; wywołania w ok. l. 44591–44620; tabela Racji w gra/src/game/population-growth-v85.ts l. 56–72.

## 6. Streszczenie skutku dla gracza (bez nazw funkcji)

Miasto gracza rośnie wolniej, bo gra trzyma jego Racje na poziomie, który wystarcza, by tura się sama zbilansowała. Komputer może brać na Racje z zapasu, więc przy tym samym zapasie ma wyższe Racje i szybszy wzrost. Różnica w eksperymencie dochodzi do 12 punktów procentowych na turę przy zapasie 200. Decyzja, czy to ma zostać, należy do właściciela.

## 7. Blokady

1. Eksperyment w grze na kopii (E3) NIE WYKONANY: brak build kopii i harnessu r2 poza bazą; to zostaje na rundę 3.
2. Składniki zaopatrzenia, szczęścia, zdrowia i spichlerza po stronie AI: NIE ZMIERZONO.
3. Klamp gracza w grze: wpływ NIE ZMIERZONO (kod potwierdzony, liczby nie).
4. Pośredni tor premii AI przez Pracę i budynki do żywności: NIEUSTALONE.
5. Wpływ bramki fed na realny wzrost ludności: NIE ZMIERZONO.
6. Brak commita pracy w gra/ — zgodnie z dispatchem nie ma zmian kodu gry; zmiana tylko w runs/.

## 8. Co zostało zrobione w tej rundzie

- Dodany E1 (dekompozycja wzoru) i E2 (wspólna Racja przy dwóch kryteriach), wyniki w pomiary/.
- Ustalone kody dla kryteriów celu, klampu gracza i premii AI (§1 pkt 3, 7).
- Poprawiona tabela, werdykty i pytanie z wariantami bez nazw plików.

## TESTY
Brak uruchomionych testów gry (zero zmian kodu gry). Pomiary: e1-wynik.txt (33 linie), e2-wynik.txt (18 linii), wykonane na commicie 76923301f przez esbuild 0.24.0 i node 22.23.5. Liczby z surowego wyjścia.

## ZMIANY/COMMIT
Allowlista: runs/R-WEB-GROWTH-SAME-SIZE-CITY-PLAYER-VS-AI-CAUSE-DIAG-Q1/** (30-obrona-claude.md, pomiary/e1-dekompozycja.ts, pomiary/e2-kryterium-przeplyw.ts, pomiary/e1-wynik.txt, pomiary/e2-wynik.txt).

## UWAGI-DLA-ORKIESTRATORA
- Gałąź dispatchu origin/claude/sprawdzenie-funkcjonalnosci-ek4ra0 nadal nie ma pliku 00-dispatch-DODATEK-claude.md (sprawdzone: git show → fatal). Wykonano wg 00-dispatch.md i zadania obrony.
- Narzędzia r2/r3 (PATCH-R2/R3, analyze-r2/r3.py) są tylko w refs/keep/GROWTH-r2-fc; potrzebne do E3.
- Dysk: 4,7 GB wolne przed rundą; przed E3 zalecam sprzątanie worktree i node_modules (kopia gry ok. 1 GB).
- Pytanie §5 jeszcze NIE zadane; zgodnie z ZASADAMI ABC przejść turniej C-018 (dwa niezależne projekty + Sędzia), zanim trafi do właściciela.

## RUNDY
2/5 (obrona r1 → obrona r2). Ostatni werdykt Evaluatora: BLOCK (zarzuty 1–10). Limit 5/5 nie przekroczony.

## NASTĘPNY KROK
Runda 3 (Operator Haiku, Evaluator Sonnet): E3 — pełny pomiar na kopii gry (npm ci --ignore-scripts, build poza repo, harness r2 z refs/keep/GROWTH-r2-fc w pomiary/), z klampem gracza i rozbiciem składników per miasto (zaopatrzenie, szczęście, zdrowie, spichlerz po obu stronach); potem pytanie §5 przez turniej C-018.

DEPLOY/PUSH: NIE WYKONANO

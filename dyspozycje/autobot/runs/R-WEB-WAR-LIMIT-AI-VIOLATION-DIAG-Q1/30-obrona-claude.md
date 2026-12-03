# R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1
GOAL: Ustalić, czy na bazie 8e18496aa (kandydat) limit wojen AI (1 epoki + 1 naturalna per cywilizacja) jest łamany w turach 55–67; wskazać ścieżkę kodu, jeśli tak. Ta runda: odpowiedź na zarzuty Evaluatora 1–4 z dowodem.
ZMIANY/COMMIT: Tylko dane diagnostyczne w `dyspozycje/autobot/runs/R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1/` (evidence/ + ten raport). Zero zmian w gra/src i gra/data. Zero zmian w gra/tools (runner nietknięty). Bundle vite zbudowany poza repo (katalog w scratchpad).

## Odpowiedzi na zarzuty Evaluatora

**Zarzut 1 (ustawienia maksymalne nie zastosowane) — PRZYJMUJĘ, częściowo naprawione w tej rundzie.**
Moje twierdzenie z rundy 1 było błędne: runner MA flagi `--diplo-level` (gra/tools/diplomacy-harder-measure-run.cjs l.85), `--unit-pace` (l.88) i `--culture` (l.95); odczyt potwierdzający po starcie jest w logu. Biegi rundy 1 nie miały ich podanych (summary: `diploLevel: null`, unit-pace domyślnie niski). Zarzut o `barbariansLevel` jest trafny: l.198 `barbariansLevel: 'normalny'` na sztywno. Dodatkowo na sztywno: poziom trudności `difficulty: 'Normalny'` (l.192) i `civTypesCount: 15` (l.195, polecenie mówiło 14). Runner nie ma flag na te trzy pozycje, a zmiana runnera leży poza allowlistą tematu.
Co zrobiono w tej rundzie: bieg seed 4242 z `--all-flags 1 --diplo-level trudna --unit-pace wysoki --culture trudny` (flagi wszystkie ON). Odczyt potwierdzony w logu: `diplo-level=trudna`, `unit-pace=wysoki`, `culture=trudny`, `all-flags=1` z pełnym odczytem flag. Dowód: evidence/seed4242-max-lvl-trudna.summary.json (pole `diploLevel: "trudna"`) i evidence/seed4242-max-lvl-trudna.jsonl.gz (66 wierszy, tury 2–67).
Nadal NIE_ZMIERZONO na poziomie maksymalnym: barbarzyńcy Trudny, trudność Trudny, 14 typów cywilizacji. Co do „Koszty jednostek x4": zakładam, że `wysoki` to najwyższy poziom dostępny w runnerze (nie zmierzono mnożnika).
Bieg harnessu: ukończono 67 tur w czterech odcinkach. Dwa przerwania: bramka żywności `gate-blocked-after-bypass` w turze 35 (obejście przez `--gold 2000 --food 2000` w kolejnych odcinkach) i dwa padnięcia Chromium („Target page, context or browser has been closed”, znany problem wznowień), wznowione ze slotu bez utraty tur.

**Zarzut 2 (słabe pokrycie seedu 7) — PRZYJMUJĘ.** Seed 7 (ustawienia domyślne, maxWojnEpokiAI=0) nie testuje ścieżki wojna epoki + naturalna. Wniosek „NIE_ODTWORZONO" opiera się teraz na dwóch przebiegach: seed 4242 na ustawieniach maksymalnych (nowy) i seed 4242 + seed 7 na ustawieniach domyślnych (runda 1). Nie dodano trzeciego seedu w tej rundzie (koszt: kolejne ~4 odcinki harnessu, dwa padnięcia Chromium). Wniosek jest więc ograniczony do tych seedów.

**Zarzut 3 (ścieżka deklaracji nie zbadana nawet statycznie) — PRZYJMUJĘ i zbadano statycznie.**
- `ownerDeclareWarOn` (gra/src/main.ts l.14507): bramka limitu jest pod warunkiem `if (!force && !isMe(attackerId) && !warLimitAllowsDeclaration(attackerId, defenderId, 'naturalna')) return;` (l.14515). Przy `force = true` bramka jest POMIJANA.
- Jedyny wywołujący z `force = true`: `triggerRebelProtectionWarConsequence` (gra/src/main.ts l.14576), wywołanie `ownerDeclareWarOn(newOwner, rebelPrevOwnerId, true, 'wymuszona_inna')`. Ścieżka: miasto zbuntowane, w oknie ochrony (R-MIASTA-REBELIA-OCHRONA-20-TUR-Q1), zdobyte przez cywilizację inną niż poprzedni właściciel → wymuszona wojna zdobywcy z poprzednim właścicielem, bez sprawdzenia limitu. Po wypowiedzeniu wojna dostaje tag naturalna (linia po l.14580).
- Wniosek: to KANDYDAT BŁĘDU GRY (obejście limitu wojen naturalnych przez ścieżkę wymuszoną). Nie potwierdzono dynamicznie: w żadnym z przebiegów (default seed 4242/7, max seed 4242) nie wystąpiła para 22↔28 ani zdarzenie przejęcia miasta, które by to wywołało. Dlatego klasyfikacja poniżej to „kandydat statyczny”, nie „potwierdzony”. Gdyby jakikolwiek AI miał po wymuszeniu dwie wojny naturalne, oznaczałoby to łamanie limitu.
- Inne ścieżki deklaracji AI sprawdzone statycznie (wszystkie przechodzą przez `warLimitAllowsDeclaration`): l.12747 (`diploCrisisWarGateBlocked`), l.26594 (sojusznik dołączający do wojny), l.46463 (klaster państw-miast), l.48189 (wojna epoki AI). Gracz jako deklarujący nie jest ograniczany (zgodnie z komentarzem diplomacy-war-limit.ts).
- Nie sprawdzono: `declareWarAfterTruce` (l.13251, poza samym `ownerDeclareWarOn`) — czy nie przywraca wojny bez bramki limitu; zostaje do sprawdzenia.

**Zarzut 4 (a2: 3 jednoczesne wojny naturalne gracza, deklarant nieustalony; klasyfikacja „ZAMIERZONY WYJĄTEK” oparta tylko na komentarzu) — PRZYJMUJĘ.** Wycofuję klasyfikację „ZAMIERZONY WYJĄTEK” jako niepotwierdzoną. Nowy bieg na ustawieniach maksymalnych: `maxNatGracz = 1` i `maxEpGracz = 1` (evidence/analiza-seed4242-max.json). Trzy wojny naturalne gracza z biegu rundy 1 nie wystąpiły. Dane JSONL nie zawierają deklaranta, więc nie da się go ustalić z pomiaru; zamiar „gracz nieograniczony” wynika z kodu (l.12747, komentarz w diplomacy-war-limit.ts), nie z testu. Potwierdzenie w UI/wiki: NIE_ZMIERZONO.

## Wyniki pomiaru (surowe liczby z analizy)

Skrypt: evidence/an-war-limit.cjs (liczy na podstawie pola `status === 'wojna'`; patrz ograniczenie niżej).

| Przebieg | Ustawienia | Tury | maxEpAI | maxNatAI | naruszeniaAI | maxEpGracz | maxNatGracz |
|---|---|---|---|---|---|---|---|
| seed 4242, all-flags 1 (runda 1) | domyślne (diplo-level null) | 2–67 | 1 | 1 | 0 | 1 | 3 (wg runda 1) |
| seed 7, all-flags 1 (runda 1) | domyślne | 2–67 | 0 | 1 | 0 | 1 | 1 |
| seed 4242, all-flags 1 (runda 2) | diplo trudna, unit-pace wysoki, kultura trudny | 2–67 | 1 | 1 | 0 | 1 | 1 |

Naruszenie limitu u AI wg definicji „wojna = status wojna”: 0 wierszy w trzech przebiegach. Wojna AI 28 z tury 60 z rundy 1 (dwie naturalne) nie wystąpiła w biegu maksymalnym (w biegu maksymalnym para 7↔28 pojawia się od tury 63, 1↔22 od tury 60; AI 28 ma jedną wojnę).

## Tabela wojen AI w turach naruszenia

Brak naruszeń w przebiegu maksymalnym. Wynik: NIE_ODTWORZONO (3 przebiegi, 2 seedy: 4242 na ustawieniach maksymalnych i domyślnych, 7 na domyślnych). Kandydat statyczny (zarzut 3): main.ts:14515 pomija bramkę limitu przy `force=true`; wołający main.ts:14576 (`triggerRebelProtectionWarConsequence`). Status: kandydat do potwierdzenia dynamicznym testem (wymaga miasta zbuntowanego w oknie ochrony, czyli scenariusz zdarzeniowy).

## Ograniczenia pomiaru (jawnie)

- Analiza liczy wyłącznie status `wojna`. Według `isWarForLimit` (diplomacy-war-limit.ts) para w rozejmie (status `pokoj` z `truceUntilTurn`/`truceEndOffer`) też liczy się do limitu. Ta luka może ukrywać naruszenia; NIE_ZMIERZONO w tej rundzie.
- Dwa padnięcia Chromium i jedna bramka żywności w biegu maksymalnym; wznowienia ze slotu (wiersze nie są zduplikowane, weryfikacja liczby wierszy 66).
- Nie zbadano seedów innych niż 4242 i 7; nie zmierzono barbarzyńców Trudny, trudności Trudny, 14 typów cywilizacji.

## Klasyfikacja

- Naruszenie limitu wojen AI na bazie 8e18496aa: NIE_ODTWORZONO (dynamicznie).
- Kandydat BŁĘDU GRY (statycznie, niepotwierdzony): wymuszona wojna z `triggerRebelProtectionWarConsequence` omija bramkę limitu (gra/src/main.ts l.14515 vs l.14576). Minimalna ścieżka: zdobycie zbuntowanego miasta w oknie ochrony przez cywilizację inną niż poprzedni właściciel, gdy zdobywca ma już jedną naturalną wojnę.
- Wojny gracza ponad limit: nie stwierdzono (maxNatGracz=1 na maksymalnym). Klasyfikacja ZAMIERZONY WYJĄTEK wycofana (brak dowodu w UI/wiki).

## BLOKADY
- Barbarzyńcy i trudność nie zmienialne w runnerze (sztywne l.192, l.198); 14 typów nieosiągalne (l.195 = 15).
- Potwierdzenie dynamiczne ścieżki wymuszonej wymaga zdarzenia (miasto zbuntowane) — poza zakresem tego tematu bez zmian w grze/testach.
- `declareWarAfterTruce` (main.ts l.13251) nie zbadany do końca.

## RUNDY
2/5 (runda 1: ODPOWIEDŹ na pierwszą obronę; ta runda: obrona Operatora, odpowiedź na zarzuty 1–4).

## NASTĘPNY KROK
Orkiestrator decyduje: (1) osobny temat R-WEB-WAR-LIMIT-REBEL-FORCE-BYPASS-Q1 — test dynamiczny (scenariusz z miastem zbuntowanym i zdobytym przez trzecią cywilizację) albo poprawka bramki w `triggerRebelProtectionWarConsequence` (decyzja o grze → pytanie ABC: czy wymuszona wojna z ochrony rebeliantów ma respektować limit); (2) rozszerzyć analizę o pary w rozejmie (`isWarForLimit`); (3) rozszerzyć runner o barbarzyńców i trudność (poza tym tematem).

UWAGI-DLA-ORKIESTRATORA: Wznowienia Chromium nadal padają (dwa razy w biegu maksymalnym). Bramka żywności w turze 35 (`gate-blocked-after-bypass`) występuje przy ustawieniach maksymalnych; `--gold/--food 2000` pomaga tylko częściowo.

DEPLOY/PUSH: NIE WYKONANO
SHA: patrz pole sha w odpowiedzi (czubek commita tej rundy)

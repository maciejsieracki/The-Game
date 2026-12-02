# Niezależna ocena FALA949 — wzrost / irygacja

**Zakres:** przegląd bez zmian gry; checkout i archiwa traktowane jako read-only. Oceniono raport `10-operator.md`, dowody FALA949 oraz crossover zarchiwizowany w gałęzi `codex/ai-development-growth-irrigation-audit-q1` przy HEAD `51b7c341976fed0fc867998dbd6d8ddc2961fd57`.

## Werdykt

**BLOCK dla atrybucji pierwotnej obserwacji i dla hipotezy irygacji; LIMITED POSITIVE dla wąskiego sygnału wzrostu zależnego od ownera w syntetycznym crossoverze.** Dłuższy crossover poprawia dowód względem próby t1–t5: dwie wybrane lokacje rosną wtedy, gdy należą do ownera AI, w obu zamianach. Nie jest to jednak test AI kontra rzeczywisty gracz: `player-ai autopilot=true` w obu przebiegach. Próba nie zawiera irygacji, a więc nie bada jej zakupu ani przyczyn wcześniejszego dostępu do niej.

## Odtworzenie z archiwów

Odczytano `10-operator.md`, README crossoverów, `baseline.json`, `turns.jsonl.gz`, `growth-events.jsonl.gz`, `summary.json` i `comparison.json`. Niezależne odtworzenie danych z 24 wierszy każdego JSONL (tury 2–25) potwierdza:

- Control: city0 pozostaje populacja 1 jako owner 0; city12 rośnie z 1 do 7 jako owner 10 (pierwszy wzrost t8).
- Swapped: city12 pozostaje populacja 1 jako owner 0; city0 rośnie z 1 do 9 jako owner 10 (pierwszy wzrost t7).
- Czyli obserwowany efekt w tej jednej próbie przypada na ownera 10 po zmianie lokacji; wielkość wzrostu różni się między lokacjami (+6 oraz +8 mieszkańców wobec wyniku ownera 0).
- Nie ma niepustego odczytu `irrigation` w żadnej turze. Oba baseline'y pokazują `Gospodarka wodna` wśród 12 technologii ukończonych na starcie; w zdarzeniach nie ma ukończenia badań ani zdarzenia irygacji.
- Obie próby doszły do t25, bez stopu. Każda zastosowała wspólny grant 200 Gold / 200 Food na t23. To interwencja tej próby; brak irygacji nawet po jej zastosowaniu nie dowodzi zachowania w zwykłej grze.
- W obu próbach właściciele różnią się ekonomią i postępem badań: przykładowo t2 owner 0 ma pulę Nauki 5 i pulę Pracy 7 (control) / 6 (swapped), a owner 10 ma Nauki 56 / 6 przy Pracy 3.3. Właściciel AI ma własny cel „Wojskowość”; te pule, produkcja, zakupy i działania AI zmieniają się w toku gry. Są to możliwe mechanizmy efektu ownera, ale ten crossover nie rozdziela ich od siebie.

Skrzyżowanie dobrze trzyma seed, cywilizację Rzymian, tempo wzrostu „wysoki”, ID wybranych miast oraz ich sąsiedztwa między ramionami; assignment ownera city0/city12 jest zamieniony. To sensowny test eksploracyjny, że w tej konfiguracji owner AI może rozwinąć miasto szybciej. Ograniczeniem crossoveru jest pojedynczy seed, jedna para lokacji, autopilot gracza, asymetryczne ekonomie/postęp właścicieli oraz wspólny grant w t23. Zamiana ownerów nie jest pełnym eksperymentem naprawczym dla innych różnic systemowych, a jedna para nie daje oszacowania wariancji.

## Konkretna blokada atrybucji

Archiwalna obserwacja pierwotnej sesji nie zawiera pierwotnego save/seedu, wersji i pełnej konfiguracji startowej ani per-tura danych z przypisanymi stałymi ID miast, Pracą, Nauką/techami, zapasem żywności i zdarzeniami budowy ulepszeń. Nowy pomiar nie replikuje tej sesji, a jego obie strony sterowane są autopilotem i nie stawiają irygacji. Nie można zatem wskazać pierwszej rozbieżności w sesji zgłoszonej przez użytkownika ani przypisać jej wzrostowi, badaniom, auto-ulepszeniom czy irygacji. Sam fakt, że irygacja jest odblokowana na starcie w fixture, nie dowodzi, kiedy ani kto ją zbudował w oryginalnej grze.

## Następny eksperyment

Zamiast wydłużać te same przebiegi, przygotować fixture tylko-testowy, który kopiuje pełny stan jednej pary miast: te same teren/yieldy i food buffer, populację, budynki, technologię i postęp badań, pule/przychody Pracy, trudność/bonusy oraz tempo. Dodać zdarzeniowy log per tura dla decyzji lub odrzuceń auto-ulepszeń (powód, tech gate, koszt, saldo, współrzędne, owner i tura), technologii z turą ukończenia oraz faktycznego wzrostu. Uruchomić kontrolę i zamianę ownera w tym samym buildzie z jedyną zaplanowaną różnicą: polityka decyzyjna; bez mid-run grantów. Umieścić na obu mapach kwalifikujące się pole i równe zasoby/tech, tak by pierwsza okazja do irygacji była mierzalna, a wyniki powtórzyć na kilku seedach lub w deterministycznym replayu. Do atrybucji pierwotnego przypadku potrzebny jest jego oryginalny zapis lub powtarzalny seed i konfiguracja.

## Kontrole i integralność

- HEAD/gałąź z dowodami: `51b7c341976fed0fc867998dbd6d8ddc2961fd57` (`codex/ai-development-growth-irrigation-audit-q1`).
- Zweryfikowano SHA-256 wszystkich ośmiu głównych artefaktów crossover-long (control/swapped baseline, turns, growth-events, summary) i `comparison.json`; zgadzają się z sumami zadeklarowanymi w README. Sumy: control baseline `ab4b3642…ca6307c8`, turns `42ae1c9b…a861c409b`, events `6ea6b157…3babf10d`; swapped baseline `76fac0a6…1234676`, turns `3e72c90d…773a05b5`, events `5b45b232…bae57fbf`; comparison `0b9d82ca…3c4099e`.
- Kontrole wykonane: odczyt/przegląd archiwów, SHA-256, odtworzenie ścieżek populacji i wyszukiwanie irygacji/zdarzeń badań w skompresowanych JSONL.
- Testy gry/buildu: nie uruchamiano (brak zmian, audyt artefaktów). Brak push. Raport zapisano poza katalogiem danych read-only.

## Późniejszy, ograniczony pomiar helperów

Dodano odrębny deterministyczny test-only fixture po weryfikacji crossoveru: `30-controlled-measurement.md`. Wykorzystuje produkcyjne helpery wzrostu racji i pickera ulepszeń, bez zmian produktu, grantów ani zmian poprzednich wyników. Potwierdza tech gate przed/po `Gospodarka wodna` przy tej samej puli i 33% budżecie oraz osobno kontroluje nieosiągalny koszt przy mniejszej puli. Zakres pozostaje wąski — nie jest to pełna tura ani reprodukcja oryginalnego zapisu; **BLOCK** dla pierwotnej atrybucji utrzymuje się.
